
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
    `SELECT
       id,
       role,
       organization_id,
       is_active
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rows.length) {
    return {
      error: "User not found.",
      status: 404,
    };
  }

  const user = result.rows[0];

  if (!user.is_active) {
    return {
      error: "Your account is inactive.",
      status: 403,
    };
  }

  const role = String(user.role || "").toLowerCase();

  if (!SOC_ROLES.includes(role)) {
    return {
      error: "Only SOC team members can access phishing investigations.",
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
// RUN SOC PHISHING INVESTIGATION
// ==========================================

export const runSocPhishingInvestigation = async (req, res) => {
  try {
    // 1. Authentication

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // 2. Validate alert ID

    const alertId =
      req.body?.relatedAlertId ||
      req.body?.alertId;

    if (!isValidUUID(alertId)) {
      return res.status(400).json({
        success: false,
        message: "A valid alert ID is required.",
      });
    }

    // 3. Verify SOC user

    const authorization = await getAuthorizedSocUser(
      req.user.id
    );

    if (authorization.error) {
      return res.status(authorization.status).json({
        success: false,
        message: authorization.error,
      });
    }

    const user = authorization.user;

    // 4. Load organization-owned alert

    const alertResult = await pool.query(
      `SELECT
         a.*,
         owner.organization_id AS owner_organization_id

       FROM security_alerts a

       INNER JOIN users owner
         ON owner.id = a.user_id

       WHERE a.id = $1
         AND owner.organization_id = $2`,
      [alertId, user.organization_id]
    );

    if (!alertResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Alert not found or access denied.",
      });
    }

    const alert = alertResult.rows[0];

    // 5. Load original scan

    let originalScan = null;

    if (alert.related_scan_id) {
      const scanResult = await pool.query(
        `SELECT
           s.*

         FROM scan_history s

         INNER JOIN users owner
           ON owner.id = s.user_id

         WHERE s.id = $1
           AND owner.organization_id = $2`,
        [alert.related_scan_id, user.organization_id]
      );

      if (!scanResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Original scan not found or access denied.",
        });
      }

      originalScan = scanResult.rows[0];
    }

    // 6. Prepare investigation evidence

    const taskInput = {
      investigationType: "soc_phishing_investigation",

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
          alert.risk_level ||
          null,

        riskScore:
          originalScan?.final_risk_score ??
          originalScan?.risk_score ??
          null,

        findings:
          originalScan?.findings || [],
      },
    };

    const serializedInput = JSON.stringify(taskInput);

    if (serializedInput.length > 50000) {
      return res.status(413).json({
        success: false,
        message: "Investigation evidence is too large to process.",
      });
    }

    // 7. Create independent SOC agent run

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
        "soc_phishing_investigation",
        "soc_phishing_investigation",
        serializedInput,
        alert.related_scan_id || null,
        alert.id,
      ]
    );

    // 8. Notify queue

    notifyAgentQueue();

    return res.status(202).json({
      success: true,
      message: "SOC phishing investigation added to the AI queue.",
      run: runResult.rows[0],
    });

  } catch (error) {
    console.error(
      "SOC Phishing Investigation Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to start SOC phishing investigation.",
    });
  }
};

// ==========================================
// GET LATEST SOC PHISHING INVESTIGATION
// ==========================================

export const getSocPhishingInvestigation = async (req, res) => {
  try {
    // 1. Authentication

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // 2. Validate alert ID

    const { alertId } = req.params;

    if (!isValidUUID(alertId)) {
      return res.status(400).json({
        success: false,
        message: "A valid alert ID is required.",
      });
    }

    // 3. Verify SOC user

    const authorization = await getAuthorizedSocUser(
      req.user.id
    );

    if (authorization.error) {
      return res.status(authorization.status).json({
        success: false,
        message: authorization.error,
      });
    }

    const user = authorization.user;

    // 4. Retrieve latest investigation for this alert
    // Organization ownership is checked through the original alert.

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

       WHERE r.agent_key = 'soc_phishing_investigation'
         AND r.related_alert_id = $1
         AND r.organization_id = $2
         AND owner.organization_id = $2

       ORDER BY r.created_at DESC

       LIMIT 1`,
      [alertId, user.organization_id]
    );

    // 5. No investigation has been started yet

    if (!result.rows.length) {
      return res.status(200).json({
        success: true,
        run: null,
        message: "No SOC investigation has been started for this alert.",
      });
    }

    // 6. Return latest investigation

    return res.status(200).json({
      success: true,
      run: result.rows[0],
    });

  } catch (error) {
    console.error(
      "Get SOC Phishing Investigation Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve SOC phishing investigation.",
    });
  }
};
