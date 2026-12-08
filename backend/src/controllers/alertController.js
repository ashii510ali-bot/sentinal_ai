
import pool from "../config/db.js";

// ==========================================
// GET LOGGED-IN USER'S SECURITY ALERTS
// WITH SAFE SOC INCIDENT STATUS
// ==========================================

export const getAlerts = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const offset = (page - 1) * limit;

    const severity = (req.query.severity || "").toLowerCase();
    const status = (req.query.status || "").toLowerCase();
    const filter = (req.query.filter || "").toLowerCase();
    const search = (req.query.search || "").trim();

    const conditions = ["sa.user_id = $1"];
    const values = [req.user.id];

    // Filter by severity
    if (severity) {
      if (!["critical", "high", "medium", "low"].includes(severity)) {
        return res.status(400).json({
          success: false,
          message: "Invalid severity filter.",
        });
      }

      values.push(severity);
      conditions.push(`sa.severity = $${values.length}`);
    }

    // Filter by original user alert status
    if (status) {
      if (!["active", "resolved"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter.",
        });
      }

      values.push(status);
      conditions.push(`sa.status = $${values.length}`);
    }

    // Filter unread alerts
    if (filter === "unread") {
      conditions.push("sa.is_read = FALSE");
    }

    // Search alert title and description
    if (search) {
      values.push(`%${search}%`);

      conditions.push(
        `(sa.title ILIKE $${values.length} OR sa.description ILIKE $${values.length})`
      );
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    // ======================================
    // ALERT SUMMARY
    // ======================================

    const summaryResult = await pool.query(
      `SELECT
        COUNT(*) AS total_alerts,

        COUNT(*) FILTER (
          WHERE severity = 'critical'
        ) AS critical_alerts,

        COUNT(*) FILTER (
          WHERE severity = 'high'
        ) AS high_alerts,

        COUNT(*) FILTER (
          WHERE is_read = FALSE
        ) AS unread_alerts,

        COUNT(*) FILTER (
          WHERE status = 'resolved'
        ) AS resolved_alerts

       FROM security_alerts
       WHERE user_id = $1`,
      [req.user.id]
    );

    // ======================================
    // TOTAL FILTERED ALERTS
    // ======================================

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM security_alerts sa
       ${whereClause}`,
      values
    );

    const totalRecords = Number(countResult.rows[0].total);

    // ======================================
    // ALERTS + PUBLIC SOC STATUS
    // ======================================

    const alertsResult = await pool.query(
      `SELECT
        sa.id,
        sa.related_scan_id,
        sa.alert_type,
        sa.title,
        sa.description,
        sa.severity,
        sa.is_read,
        sa.status,
        sa.read_at,
        sa.resolved_at,
        sa.created_at,

        -- Public SOC incident status
        si.status AS soc_status,

        CASE
          WHEN si.id IS NULL
            THEN NULL

          WHEN si.reopened_at IS NOT NULL
            AND si.status IN (
              'new',
              'triaging',
              'investigating',
              'containment',
              'eradication',
              'recovery'
            )
            THEN 'Reopened by SOC Team'

          WHEN si.status IN ('new', 'triaging')
            THEN 'Received by SOC Team'

          WHEN si.status = 'investigating'
            THEN 'Under Investigation'

          WHEN si.status IN (
            'containment',
            'eradication',
            'recovery'
          )
            THEN 'Response in Progress'

          WHEN si.status = 'resolved'
            THEN 'Resolved by SOC Team'

          WHEN si.status = 'closed'
            THEN 'Closed by SOC Team'

          ELSE NULL
        END AS soc_status_label,

        -- Only user-safe resolution summary
        si.user_resolution_summary
          AS soc_user_resolution_summary,

        -- Public update timestamp
        si.updated_at AS soc_updated_at

       FROM security_alerts sa

       LEFT JOIN soc_incidents si
         ON si.alert_id = sa.id

       ${whereClause}

       ORDER BY sa.created_at DESC

       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.status(200).json({
      success: true,
      message: "Security alerts retrieved successfully.",
      summary: summaryResult.rows[0],
      alerts: alertsResult.rows,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
      },
    });
  } catch (error) {
    console.error("Get Security Alerts Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve security alerts.",
    });
  }
};

// ==========================================
// MARK ONE ALERT AS READ
// ==========================================

export const markAlertAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE security_alerts
       SET is_read = TRUE,
           read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Alert not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert marked as read.",
      alert: result.rows[0],
    });
  } catch (error) {
    console.error("Mark Alert Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update alert.",
    });
  }
};

// ==========================================
// MARK ALL USER ALERTS AS READ
// ==========================================

export const markAllAlertsAsRead = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE security_alerts
       SET is_read = TRUE,
           read_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND is_read = FALSE
       RETURNING id`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: "All alerts marked as read.",
      updatedCount: result.rowCount,
    });
  } catch (error) {
    console.error("Mark All Alerts Read Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update alerts.",
    });
  }
};

// ==========================================
// RESOLVE USER ALERT
// SOC INCIDENT STATUS REMAINS INDEPENDENT
// ==========================================

export const resolveAlert = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE security_alerts
       SET status = 'resolved',
           resolved_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Alert not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert resolved successfully.",
      alert: result.rows[0],
    });
  } catch (error) {
    console.error("Resolve Alert Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to resolve alert.",
    });
  }
};

// ==========================================
// DELETE ONE USER ALERT
// ==========================================

export const deleteAlert = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM security_alerts
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Alert not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Alert Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete alert.",
    });
  }
};
