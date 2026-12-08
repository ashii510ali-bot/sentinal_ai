
import pool from "../../config/db.js";
import { notifyAgentQueue } from "../../services/agentQueue.js";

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
// UUID VALIDATION
// ==========================================

const isValidUUID = (value) => {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value
    )
  );
};

// ==========================================
// GET AUTHORIZED SOC USER
// ==========================================

const getAuthorizedSocUser = async (userId) => {
  const result = await pool.query(
    `SELECT id, role, organization_id, is_active
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rows.length) {
    return { error: "User not found.", status: 404 };
  }

  const user = result.rows[0];

  if (!user.is_active) {
    return { error: "Your account is inactive.", status: 403 };
  }

  const role = String(user.role || "").toLowerCase();

  if (!SOC_ROLES.includes(role)) {
    return {
      error: "Only SOC team members can access threat investigations.",
      status: 403,
    };
  }

  if (!user.organization_id) {
    return {
      error: "SOC organization access is not configured.",
      status: 403,
    };
  }

  return { user };
};

// ==========================================
// GET ORGANIZATION URL ALERTS
// ==========================================

export const getSocThreatAlerts = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const authorization = await getAuthorizedSocUser(req.user.id);

    if (authorization.error) {
      return res.status(authorization.status).json({
        success: false,
        message: authorization.error,
      });
    }

    const user = authorization.user;

    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const offset = (page - 1) * limit;

    const values = [user.organization_id];

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM security_alerts a
       INNER JOIN users owner
         ON owner.id = a.user_id
       WHERE owner.organization_id = $1
         AND a.alert_type = 'suspicious_url'
         AND a.status = 'active'`,
      values
    );

    const totalRecords = Number(countResult.rows[0].total);

    const alertsResult = await pool.query(
      `SELECT
         a.id,
         a.user_id,
         a.related_scan_id,
         a.alert_type,
         a.title,
         a.description,
         a.severity,
         a.is_read,
         a.status,
         a.created_at,
         owner.organization_id,
         owner.full_name AS submitted_by,
         owner.email AS submitted_by_email,
         s.scan_type,
         s.risk_score,
         s.risk_level,
         s.findings

       FROM security_alerts a

       INNER JOIN users owner
         ON owner.id = a.user_id

       LEFT JOIN scan_history s
         ON s.id = a.related_scan_id

       WHERE owner.organization_id = $1
         AND a.alert_type = 'suspicious_url'
         AND a.status = 'active'

       ORDER BY a.created_at DESC

       LIMIT $2 OFFSET $3`,
      [user.organization_id, limit, offset]
    );

    return res.status(200).json({
      success: true,
      alerts: alertsResult.rows,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
      },
    });
  } catch (error) {
    console.error("Get SOC Threat Alerts Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve SOC URL alerts.",
    });
  }
};

// ==========================================
// RUN SOC THREAT INVESTIGATION
// ==========================================

export const runSocThreatInvestigation = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const alertId =
      req.body?.relatedAlertId ||
      req.body?.alertId;

    if (!isValidUUID(alertId)) {
      return res.status(400).json({
        success: false,
        message: "A valid alert ID is required.",
      });
    }

    const authorization = await getAuthorizedSocUser(req.user.id);

    if (authorization.error) {
      return res.status(authorization.status).json({
        success: false,
        message: authorization.error,
      });
    }

    const user = authorization.user;

    // Load an organization-owned URL alert only.
    const alertResult = await pool.query(
      `SELECT
         a.*,
         owner.organization_id AS owner_organization_id

       FROM security_alerts a

       INNER JOIN users owner
         ON owner.id = a.user_id

       WHERE a.id = $1
         AND owner.organization_id = $2
         AND a.alert_type = 'suspicious_url'`,
      [alertId, user.organization_id]
    );

    if (!alertResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "URL alert not found or access denied.",
      });
    }

    const alert = alertResult.rows[0];

    if (!alert.related_scan_id) {
      return res.status(400).json({
        success: false,
        message: "This URL alert has no related original scan.",
      });
    }

    // Load the original URL scan from the same organization.
    const scanResult = await pool.query(
      `SELECT s.*
       FROM scan_history s

       INNER JOIN users owner
         ON owner.id = s.user_id

       WHERE s.id = $1
         AND owner.organization_id = $2
         AND s.scan_type = 'url'`,
      [alert.related_scan_id, user.organization_id]
    );

    if (!scanResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Original URL scan not found or access denied.",
      });
    }

    const originalScan = scanResult.rows[0];

    // Prepare independent SOC investigation evidence.
    const taskInput = {
      investigationType: "soc_threat_investigation",

      alert: {
        ...alert,
      },

      originalScan,

      originalEvidence: {
        alert,
        scan: originalScan,
      },

      initialAssessment: {
        riskLevel:
          alert.severity ||
          originalScan.risk_level ||
          null,

        riskScore:
          originalScan.final_risk_score ??
          originalScan.risk_score ??
          null,

        findings: originalScan.findings || [],
      },
    };

    const serializedInput = JSON.stringify(taskInput);

    if (serializedInput.length > 50000) {
      return res.status(413).json({
        success: false,
        message: "Investigation evidence is too large to process.",
      });
    }

    // Create a separate SOC agent run.
    const runResult = await pool.query(
      `INSERT INTO ai_agent_runs (
         user_id,
         organization_id,
         agent_key,
         task_type,
         status,
         task_input,
         related_scan_id,
         related_alert_id
       )

       VALUES (
         $1,
         $2,
         $3,
         $4,
         'pending',
         $5::jsonb,
         $6,
         $7
       )

       RETURNING
         id,
         agent_key,
         task_type,
         status,
         related_scan_id,
         related_alert_id,
         created_at`,
      [
        user.id,
        user.organization_id,
        "soc_threat_investigation",
        "soc_threat_investigation",
        serializedInput,
        alert.related_scan_id,
        alert.id,
      ]
    );

    notifyAgentQueue();

    return res.status(202).json({
      success: true,
      message: "SOC threat investigation added to the AI queue.",
      run: runResult.rows[0],
    });
  } catch (error) {
    console.error("SOC Threat Investigation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to start SOC threat investigation.",
    });
  }
};

// ==========================================
// GET LATEST SOC THREAT INVESTIGATION
// ==========================================

export const getSocThreatInvestigation = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const { alertId } = req.params;

    if (!isValidUUID(alertId)) {
      return res.status(400).json({
        success: false,
        message: "A valid alert ID is required.",
      });
    }

    const authorization = await getAuthorizedSocUser(req.user.id);

    if (authorization.error) {
      return res.status(authorization.status).json({
        success: false,
        message: authorization.error,
      });
    }

    const user = authorization.user;

    const result = await pool.query(
      `SELECT
         r.id,
         r.agent_key,
         r.task_type,
         r.status,
         r.task_result,
         r.error_message,
         r.related_scan_id,
         r.related_alert_id,
         r.created_at,
         r.completed_at

       FROM ai_agent_runs r

       INNER JOIN security_alerts a
         ON a.id = r.related_alert_id

       INNER JOIN users owner
         ON owner.id = a.user_id

       WHERE r.agent_key = 'soc_threat_investigation'
         AND r.related_alert_id = $1
         AND r.organization_id = $2
         AND owner.organization_id = $2
         AND a.alert_type = 'suspicious_url'

       ORDER BY r.created_at DESC
       LIMIT 1`,
      [alertId, user.organization_id]
    );

    if (!result.rows.length) {
      return res.status(200).json({
        success: true,
        run: null,
        message: "No SOC threat investigation has been started for this alert.",
      });
    }

    return res.status(200).json({
      success: true,
      run: result.rows[0],
    });
  } catch (error) {
    console.error("Get SOC Threat Investigation Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve SOC threat investigation.",
    });
  }
};
