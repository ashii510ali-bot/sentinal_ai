
import pool from "../../config/db.js";
import { createAgentRun } from "./agentControllerHelper.js";

// ==========================================
// SOC TEAM ROLES
// ==========================================

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

// ==========================================
// PHISHING ALERT FILTER
// Only Email and Message scans
// ==========================================

const PHISHING_ALERT_TYPES = [
  "phishing",
  "suspicious_email",
  "suspicious_message",
];

const PHISHING_SCAN_TYPES = ["email", "message"];

// ==========================================
// VERIFY SOC TEAM MEMBER
// ==========================================

const verifySocMember = async (userId) => {
  const result = await pool.query(
    `SELECT id, role, organization_id, is_active
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rows.length) {
    return { allowed: false, message: "User not found." };
  }

  const user = result.rows[0];

  if (!user.is_active) {
    return { allowed: false, message: "Account is inactive." };
  }

  if (!SOC_ROLES.includes(String(user.role).toLowerCase())) {
    return {
      allowed: false,
      message: "SOC Team access only.",
    };
  }

  if (!user.organization_id) {
    return {
      allowed: false,
      message: "SOC member has no organization assigned.",
    };
  }

  return { allowed: true, user };
};

// ==========================================
// RUN PHISHING DETECTION AGENT
// ==========================================

export const runPhishingDetection = async (req, res) => {
  return createAgentRun(
    req,
    res,
    "phishing_detection",
    "phishing_analysis"
  );
};

// ==========================================
// GET SOC PHISHING ALERTS
// Email + Message ONLY
// ==========================================

export const getSocPhishingAlerts = async (req, res) => {
  try {
    // 1. Verify SOC member

    const access = await verifySocMember(req.user.id);

    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: access.message,
      });
    }

    const organizationId = access.user.organization_id;

    // 2. Pagination

    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100
    );

    const offset = (page - 1) * limit;

    // 3. Filters

    const severity = String(
      req.query.severity || ""
    ).toLowerCase();

    const status = String(
      req.query.status || ""
    ).toLowerCase();

    const search = String(
      req.query.search || ""
    ).trim();

    // 4. Base conditions
    // Only email and message scans.
    // Standalone URL scans are excluded.

    const conditions = [
      "u.organization_id = $1",

      `LOWER(sh.scan_type) IN ('email', 'message')`,

      `LOWER(a.alert_type) IN (
        'phishing',
        'suspicious_email',
        'suspicious_message'
      )`,
    ];

    const values = [organizationId];

    // 5. Severity filter

    if (severity) {
      if (!["critical", "high", "medium", "low"].includes(severity)) {
        return res.status(400).json({
          success: false,
          message: "Invalid severity filter.",
        });
      }

      values.push(severity);

      conditions.push(
        `a.severity = $${values.length}`
      );
    }

    // 6. Status filter

    if (status) {
      if (!["active", "resolved"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter.",
        });
      }

      values.push(status);

      conditions.push(
        `a.status = $${values.length}`
      );
    }

    // 7. Search filter

    if (search) {
      values.push(`%${search}%`);

      conditions.push(`
        (
          a.title ILIKE $${values.length}
          OR a.description ILIKE $${values.length}
          OR u.email ILIKE $${values.length}
          OR sh.sender_email ILIKE $${values.length}
          OR sh.sender_domain ILIKE $${values.length}
          OR sh.scan_input ILIKE $${values.length}
        )
      `);
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    // ==========================================
    // 8. ORGANIZATION SUMMARY
    // Email + Message ONLY
    // ==========================================

    const summaryResult = await pool.query(
      `
      SELECT
        COUNT(*) AS total_alerts,

        COUNT(*) FILTER (
          WHERE a.status = 'active'
        ) AS active_alerts,

        COUNT(*) FILTER (
          WHERE a.status = 'resolved'
        ) AS resolved_alerts,

        COUNT(*) FILTER (
          WHERE a.severity = 'critical'
            AND a.status = 'active'
        ) AS critical_alerts,

        COUNT(*) FILTER (
          WHERE a.severity = 'high'
            AND a.status = 'active'
        ) AS high_alerts

      FROM security_alerts a

      INNER JOIN users u
        ON u.id = a.user_id

      INNER JOIN scan_history sh
        ON sh.id = a.related_scan_id

      WHERE u.organization_id = $1

        AND LOWER(sh.scan_type) IN (
          'email',
          'message'
        )

        AND LOWER(a.alert_type) IN (
          'phishing',
          'suspicious_email',
          'suspicious_message'
        )
      `,
      [organizationId]
    );

    // ==========================================
    // 9. TOTAL FILTERED ALERTS
    // ==========================================

    const countResult = await pool.query(
      `
      SELECT COUNT(*) AS total

      FROM security_alerts a

      INNER JOIN users u
        ON u.id = a.user_id

      INNER JOIN scan_history sh
        ON sh.id = a.related_scan_id

      ${whereClause}
      `,
      values
    );

    // ==========================================
    // 10. ALERTS + ORIGINAL SCAN + AI ANALYSIS
    // ==========================================

    const alertsResult = await pool.query(
      `
      SELECT
        a.id AS alert_id,
        a.user_id,
        a.related_scan_id,
        a.alert_type,
        a.title,
        a.description,
        a.severity,
        a.is_read,
        a.status,
        a.created_at AS alert_created_at,
        a.resolved_at,

        u.full_name AS submitted_by,
        u.email AS user_email,

        sh.scan_type,
        sh.scan_input,
        sh.risk_level,
        sh.risk_score,
        sh.scan_status,
        sh.findings,
        sh.sender_email,
        sh.sender_domain,
        sh.authentication_results,
        sh.url_analysis,
        sh.scanned_at,

        agent.id AS agent_run_id,
        agent.status AS agent_status,
        agent.risk_level AS agent_risk_level,
        agent.task_result AS agent_analysis,
        agent.error_message AS agent_error,
        agent.completed_at AS agent_completed_at

      FROM security_alerts a

      INNER JOIN users u
        ON u.id = a.user_id

      INNER JOIN scan_history sh
        ON sh.id = a.related_scan_id

      LEFT JOIN LATERAL (
        SELECT
          id,
          status,
          risk_level,
          task_result,
          error_message,
          completed_at

        FROM ai_agent_runs

        WHERE related_alert_id = a.id
          AND agent_key = 'phishing_detection'

        ORDER BY created_at DESC

        LIMIT 1
      ) agent ON TRUE

      ${whereClause}

      ORDER BY a.created_at DESC

      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
      `,
      [...values, limit, offset]
    );

    // ==========================================
    // 11. RESPONSE
    // ==========================================

    const totalRecords = Number(
      countResult.rows[0].total
    );

    return res.status(200).json({
      success: true,

      message: "SOC phishing alerts retrieved successfully.",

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
    console.error("SOC Phishing Alerts Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve SOC phishing alerts.",
    });
  }
};
