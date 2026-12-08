
import pool from "../../config/db.js";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

const MANAGEABLE_ROLES = ["user", ...SOC_ROLES];

export const getAdminRoles = async (req, res) => {
  try {
    const organizationId = req.admin?.organization_id;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    const result = await pool.query(
      `SELECT
         role,
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active,
         COUNT(*) FILTER (WHERE is_active = FALSE)::int AS inactive
       FROM users
       WHERE organization_id = $1
         AND role = ANY($2::varchar[])
       GROUP BY role
       ORDER BY role`,
      [organizationId, MANAGEABLE_ROLES]
    );

    const counts = Object.fromEntries(
      MANAGEABLE_ROLES.map((role) => [
        role,
        { total: 0, active: 0, inactive: 0 },
      ])
    );

    result.rows.forEach((row) => {
      counts[row.role] = {
        total: row.total,
        active: row.active,
        inactive: row.inactive,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        roles: MANAGEABLE_ROLES,
        counts,
      },
    });
  } catch (error) {
    console.error("Get admin roles error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load role information.",
    });
  }
};

export const updateUserRole = async (req, res) => {
  let client;

  try {
    const { id } = req.params;
    const { role: newRole } = req.body;
    const adminId = req.admin?.id;
    const organizationId = req.admin?.organization_id;

    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (!MANAGEABLE_ROLES.includes(newRole)) {
      return res.status(400).json({
        success: false,
        message: "This role is not allowed.",
      });
    }

    if (!organizationId || !adminId) {
      return res.status(400).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    if (id === adminId) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own admin role.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT id, full_name, email, role
       FROM users
       WHERE id = $1
         AND organization_id = $2
         AND role = ANY($3::varchar[])
       FOR UPDATE`,
      [id, organizationId, MANAGEABLE_ROLES]
    );

    if (existingResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "User not found or cannot be managed.",
      });
    }

    const existingUser = existingResult.rows[0];

    if (existingUser.role === newRole) {
      await client.query("ROLLBACK");

      return res.status(200).json({
        success: true,
        message: "User already has this role.",
        data: existingUser,
      });
    }

    const updateResult = await client.query(
      `UPDATE users
       SET role = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
         AND organization_id = $3
         AND role = ANY($4::varchar[])
       RETURNING id, full_name, email, role, is_active`,
      [newRole, id, organizationId, MANAGEABLE_ROLES]
    );

    const updatedUser = updateResult.rows[0];

    await client.query(
      `INSERT INTO admin_audit_logs
         (admin_id, organization_id, action, target_user_id, details)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        adminId,
        organizationId,
        "USER_ROLE_UPDATED",
        id,
        JSON.stringify({
          previous_role: existingUser.role,
          new_role: newRole,
          target_email: existingUser.email,
        }),
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: updatedUser,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Role update rollback error:", rollbackError);
      }
    }

    console.error("Update user role error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update user role.",
    });
  } finally {
    if (client) client.release();
  }
};

export const getRoleManagedUsers = async (req, res) => {
  try {
    const organizationId = req.admin?.organization_id;
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "").trim();

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    if (role && !MANAGEABLE_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role filter.",
      });
    }

    const values = [organizationId, MANAGEABLE_ROLES];
    let query = `
      SELECT id, full_name, email, role, is_active, created_at
      FROM users
      WHERE organization_id = $1
        AND role = ANY($2::varchar[])
    `;

    if (search) {
      values.push(`%${search}%`);
      query += ` AND (full_name ILIKE $${values.length} OR email ILIKE $${values.length})`;
    }

    if (role) {
      values.push(role);
      query += ` AND role = $${values.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT 200`;

    const result = await pool.query(query, values);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get role-managed users error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load users for role management.",
    });
  }
};
