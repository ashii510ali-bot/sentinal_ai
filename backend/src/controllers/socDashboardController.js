import pool from "../config/db.js";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

export const getSocDashboard = async (req, res) => {
  try {
    // Verify active SOC member and get organization
    const memberResult = await pool.query(
      `SELECT id, role, organization_id
       FROM users
       WHERE id = $1
         AND is_active = TRUE
       LIMIT 1`,
      [req.user.id]
    );

    const member = memberResult.rows[0];

    if (
      !member ||
      !SOC_ROLES.includes(member.role) ||
      !member.organization_id
    ) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    const organizationId = member.organization_id;

    const [
      scanStats,
      alertStats,
      incidentStats,
      agentStats,
      weeklyActivity,
      alertDistribution,
      recentAlerts,
      recentAgents,
    ] = await Promise.all([
      // Security scans
      pool.query(
        `SELECT
           COUNT(*)::int AS total_scans,
           COUNT(*) FILTER (
             WHERE scanned_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours'
           )::int AS scans_today,
           COUNT(*) FILTER (
             WHERE scan_status = 'completed'
           )::int AS completed_scans,
           COUNT(*) FILTER (
             WHERE scan_status = 'pending'
           )::int AS pending_scans
         FROM scan_history s
         INNER JOIN users u ON u.id = s.user_id
         WHERE u.organization_id = $1`,
        [organizationId]
      ),

      // Organization-wide security alerts
      pool.query(
        `SELECT
           COUNT(*)::int AS total_alerts,
           COUNT(*) FILTER (
             WHERE a.status = 'active'
           )::int AS active_alerts,
           COUNT(*) FILTER (
             WHERE a.status = 'resolved'
           )::int AS resolved_alerts,
           COUNT(*) FILTER (
             WHERE a.severity = 'critical'
               AND a.status = 'active'
           )::int AS critical_alerts,
           COUNT(*) FILTER (
             WHERE a.severity = 'high'
               AND a.status = 'active'
           )::int AS high_alerts,
           COUNT(*) FILTER (
             WHERE a.is_read = FALSE
               AND a.status = 'active'
           )::int AS unread_alerts
         FROM security_alerts a
         INNER JOIN users u ON u.id = a.user_id
         WHERE u.organization_id = $1`,
        [organizationId]
      ),

      // SOC incident lifecycle
      pool.query(
        `SELECT
           COUNT(*)::int AS total_incidents,
           COUNT(*) FILTER (
             WHERE status NOT IN ('resolved', 'closed')
           )::int AS open_incidents,
           COUNT(*) FILTER (
             WHERE status = 'new'
           )::int AS new_incidents,
           COUNT(*) FILTER (
             WHERE status = 'investigating'
           )::int AS investigating_incidents,
           COUNT(*) FILTER (
             WHERE status = 'resolved'
                OR status = 'closed'
           )::int AS resolved_incidents
         FROM soc_incidents
         WHERE organization_id = $1`,
        [organizationId]
      ),

      // AI agent queue summary
      pool.query(
        `SELECT
           COUNT(*)::int AS total_tasks,
           COUNT(*) FILTER (
             WHERE status = 'pending'
           )::int AS pending_tasks,
           COUNT(*) FILTER (
             WHERE status = 'running'
           )::int AS running_tasks,
           COUNT(*) FILTER (
             WHERE status = 'completed'
           )::int AS completed_tasks,
           COUNT(*) FILTER (
             WHERE status = 'failed'
           )::int AS failed_tasks
         FROM ai_agent_runs
         WHERE organization_id = $1`,
        [organizationId]
      ),

      // Last seven days of real scan and alert activity
      pool.query(
        `WITH days AS (
           SELECT generate_series(
             CURRENT_DATE - INTERVAL '6 days',
             CURRENT_DATE,
             INTERVAL '1 day'
           )::date AS day
         ),
         scans AS (
           SELECT
             DATE(s.scanned_at) AS day,
             COUNT(*)::int AS total
           FROM scan_history s
           INNER JOIN users u ON u.id = s.user_id
           WHERE u.organization_id = $1
             AND s.scanned_at >= CURRENT_DATE - INTERVAL '6 days'
           GROUP BY DATE(s.scanned_at)
         ),
         alerts AS (
           SELECT
             DATE(a.created_at) AS day,
             COUNT(*)::int AS total
           FROM security_alerts a
           INNER JOIN users u ON u.id = a.user_id
           WHERE u.organization_id = $1
             AND a.created_at >= CURRENT_DATE - INTERVAL '6 days'
           GROUP BY DATE(a.created_at)
         )
         SELECT
           TO_CHAR(d.day, 'Dy') AS day,
           d.day AS date,
           COALESCE(s.total, 0)::int AS scans,
           COALESCE(a.total, 0)::int AS alerts
         FROM days d
         LEFT JOIN scans s ON s.day = d.day
         LEFT JOIN alerts a ON a.day = d.day
         ORDER BY d.day`,
        [organizationId]
      ),

      // Real alert type distribution
      pool.query(
        `SELECT
           a.alert_type,
           COUNT(*)::int AS total
         FROM security_alerts a
         INNER JOIN users u ON u.id = a.user_id
         WHERE u.organization_id = $1
         GROUP BY a.alert_type
         ORDER BY total DESC`,
        [organizationId]
      ),

      // Latest organization alerts
      pool.query(
        `SELECT
           a.id,
           a.title,
           a.description,
           a.alert_type,
           a.severity,
           a.status,
           a.is_read,
           a.created_at,
           u.full_name AS source_user_name,
           u.email AS source_user_email
         FROM security_alerts a
         INNER JOIN users u ON u.id = a.user_id
         WHERE u.organization_id = $1
         ORDER BY a.created_at DESC
         LIMIT 6`,
        [organizationId]
      ),

      // Latest AI agent tasks
      pool.query(
        `SELECT
           id,
           agent_key,
           task_type,
           status,
           risk_level,
           created_at,
           completed_at
         FROM ai_agent_runs
         WHERE organization_id = $1
         ORDER BY created_at DESC
         LIMIT 8`,
        [organizationId]
      ),
    ]);

    return res.json({
      success: true,
      updatedAt: new Date().toISOString(),

      metrics: {
        ...scanStats.rows[0],
        ...alertStats.rows[0],
        ...incidentStats.rows[0],
        ...agentStats.rows[0],
      },

      weeklyActivity: weeklyActivity.rows,
      alertDistribution: alertDistribution.rows,
      recentAlerts: recentAlerts.rows,
      recentAgents: recentAgents.rows,
    });
  } catch (error) {
    console.error("SOC dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load SOC dashboard data.",
    });
  }
};