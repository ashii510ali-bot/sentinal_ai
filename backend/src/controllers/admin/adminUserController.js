
import pool from "../../config/db.js";

// ==========================================
// GET ALL ORGANIZATION USERS
// ==========================================

export const getAdminUsers = async (req, res) => {
  try {
    const organizationId = req.admin.organization_id;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    const { search = "", status = "all" } = req.query;

    const searchTerm = `%${search.trim()}%`;

    let statusCondition = "";

    if (status === "active") {
      statusCondition = "AND is_active = TRUE";
    } else if (status === "inactive") {
      statusCondition = "AND is_active = FALSE";
    }

    const result = await pool.query(
      `SELECT
        id,
        full_name,
        email,
        role,
        account_type,
        is_active,
        last_login_at,
        created_at
      FROM users
      WHERE organization_id = $1
        AND role = 'user'
        AND (
          full_name ILIKE $2
          OR email ILIKE $2
        )
        ${statusCondition}
      ORDER BY created_at DESC
      LIMIT 100`,
      [organizationId, searchTerm]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error("Admin users fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch users.",
    });
  }
};

// ==========================================
// UPDATE USER ACCOUNT STATUS
// ==========================================

export const updateAdminUserStatus = async (req, res) => {
  try {
    const organizationId = req.admin.organization_id;
    const { id } = req.params;
    const { is_active } = req.body;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_active must be true or false.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET is_active = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
         AND organization_id = $3
         AND role = 'user'
       RETURNING
         id,
         full_name,
         email,
         role,
         is_active`,
      [is_active, id, organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found or cannot be managed.",
      });
    }

    return res.status(200).json({
      success: true,
      message: is_active
        ? "User account activated successfully."
        : "User account deactivated successfully.",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Admin user status update error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update user status.",
    });
  }
};
