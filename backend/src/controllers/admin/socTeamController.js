
import pool from "../../config/db.js";
import bcrypt from "bcryptjs";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

// ==========================================
// CREATE SOC MEMBER
// ==========================================

export const createSocMember = async (req, res) => {
  let client;

  try {
    const {
      full_name,
      email,
      password,
      role,
    } = req.body;

    if (!full_name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Temporary password must be at least 8 characters.",
      });
    }

    if (!SOC_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid SOC role.",
      });
    }

    if (!req.admin.organization_id) {
      return res.status(400).json({
        success: false,
        message:
          "Admin must belong to an organization before creating SOC members.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await pool.connect();

    await client.query("BEGIN");

    const existingUser = await client.query(
      `SELECT id FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "This email is already registered.",
      });
    }

    const result = await client.query(
      `INSERT INTO users
       (
         full_name,
         email,
         password_hash,
         account_type,
         organization_id,
         role,
         is_active,
         must_change_password
       )
       VALUES ($1, $2, $3, 'organization', $4, $5, TRUE, TRUE)
       RETURNING
         id,
         full_name,
         email,
         role,
         organization_id,
         is_active,
         must_change_password,
         created_at`,
      [
        full_name.trim(),
        normalizedEmail,
        passwordHash,
        req.admin.organization_id,
        role,
      ]
    );

    const newMember = result.rows[0];

    await client.query(
      `INSERT INTO admin_audit_logs
       (admin_id, organization_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.admin.id,
        req.admin.organization_id,
        "SOC_MEMBER_CREATED",
        newMember.id,
        JSON.stringify({ email: normalizedEmail, role }),
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "SOC member created successfully.",
      member: newMember,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Create SOC member error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create SOC member.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// GET ALL SOC MEMBERS
// ==========================================

export const getSocMembers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         id,
         full_name,
         email,
         role,
         is_active,
         must_change_password,
         last_login_at,
         created_at
       FROM users
       WHERE organization_id = $1
       AND role = ANY($2::varchar[])
       ORDER BY created_at DESC`,
      [req.admin.organization_id, SOC_ROLES]
    );

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      members: result.rows,
    });
  } catch (error) {
    console.error("Get SOC members error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch SOC members.",
    });
  }
};

// ==========================================
// ACTIVATE / DEACTIVATE SOC MEMBER
// ==========================================

export const updateSocMemberStatus = async (req, res) => {
  let client;

  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_active must be true or false.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE users
       SET is_active = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       AND organization_id = $3
       AND role = ANY($4::varchar[])
       RETURNING id, full_name, email, role, is_active`,
      [
        is_active,
        id,
        req.admin.organization_id,
        SOC_ROLES,
      ]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "SOC member not found.",
      });
    }

    await client.query(
      `INSERT INTO admin_audit_logs
       (admin_id, organization_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.admin.id,
        req.admin.organization_id,
        is_active ? "SOC_MEMBER_ACTIVATED" : "SOC_MEMBER_DEACTIVATED",
        id,
        JSON.stringify({ is_active }),
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: is_active
        ? "SOC member activated successfully."
        : "SOC member deactivated successfully.",
      member: result.rows[0],
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Update SOC member status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update SOC member status.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// RESET SOC MEMBER TEMPORARY PASSWORD
// ==========================================

export const resetSocMemberPassword = async (req, res) => {
  let client;

  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.length < 8) {
      return res.status(400).json({
        success: false,
        message:
          "New temporary password must be at least 8 characters.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE users
       SET password_hash = $1,
           must_change_password = TRUE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       AND organization_id = $3
       AND role = ANY($4::varchar[])
       RETURNING id, full_name, email, role`,
      [
        passwordHash,
        id,
        req.admin.organization_id,
        SOC_ROLES,
      ]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "SOC member not found.",
      });
    }

    await client.query(
      `INSERT INTO admin_audit_logs
       (admin_id, organization_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        req.admin.id,
        req.admin.organization_id,
        "SOC_MEMBER_PASSWORD_RESET",
        id,
        JSON.stringify({ must_change_password: true }),
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Temporary password updated successfully.",
      member: result.rows[0],
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("SOC password reset error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset SOC member password.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};
