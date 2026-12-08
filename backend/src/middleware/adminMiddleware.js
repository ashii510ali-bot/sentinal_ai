
import pool from "../config/db.js";

const adminMiddleware = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const result = await pool.query(
      `SELECT
         id,
         full_name,
         email,
         role,
         account_type,
         organization_id,
         is_active
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Admin account not found.",
      });
    }

    const admin = result.rows[0];

    if (!admin.is_active) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    if (admin.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Super Admin access only.",
      });
    }

    if (!admin.organization_id) {
      return res.status(403).json({
        success: false,
        message: "Admin organization is not configured.",
      });
    }

    req.admin = admin;

    next();
  } catch (error) {
    console.error("Admin middleware error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to verify admin permissions.",
    });
  }
};

export default adminMiddleware;
