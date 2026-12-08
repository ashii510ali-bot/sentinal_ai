
import pool from "../../config/db.js";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

// ==========================================
// GET ADMIN DASHBOARD OVERVIEW
// ==========================================

export const getAdminDashboardStats = async (req, res) => {
  try {
    const organizationId = req.admin.organization_id;

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: "Admin is not assigned to an organization.",
      });
    }

    // ACCOUNT STATISTICS
    const statsResult = await pool.query(
      `SELECT
        COUNT(*) FILTER (
          WHERE role = 'user'
        )::int AS total_users,

        COUNT(*) FILTER (
          WHERE role = ANY($2::varchar[])
        )::int AS total_soc_members,

        COUNT(*) FILTER (
          WHERE is_active = TRUE
          AND role <> 'super_admin'
        )::int AS active_accounts,

        COUNT(*) FILTER (
          WHERE is_active = FALSE
          AND role <> 'super_admin'
        )::int AS inactive_accounts,

        COUNT(*) FILTER (
          WHERE role <> 'super_admin'
        )::int AS total_accounts

       FROM users
       WHERE organization_id = $1`,
      [organizationId, SOC_ROLES]
    );

    // RECENT ADMIN ACTIVITIES
    const activityResult = await pool.query(
      `SELECT
        logs.id,
        logs.action,
        logs.details,
        logs.created_at,
        target.full_name AS target_name,
        target.email AS target_email

       FROM admin_audit_logs logs

       LEFT JOIN users target
       ON logs.target_user_id = target.id

       WHERE logs.organization_id = $1

       ORDER BY logs.created_at DESC
       LIMIT 8`,
      [organizationId]
    );

    return res.status(200).json({
      success: true,
      stats: statsResult.rows[0],
      recent_activities: activityResult.rows,
    });

  } catch (error) {
    console.error("Admin dashboard statistics error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin dashboard statistics.",
    });
  }
};
