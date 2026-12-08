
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
// VERIFY REQUESTING USER
// ==========================================

const getRequestingUser = async (userId) => {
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
      allowed: false,
      status: 404,
      message: "User not found.",
    };
  }

  const user = result.rows[0];

  if (!user.is_active) {
    return {
      allowed: false,
      status: 403,
      message: "Your account is inactive.",
    };
  }

  const role = String(user.role || "").toLowerCase();

  // Normal employee account
  if (role === "user") {
    return {
      allowed: true,
      user,
      isSocMember: false,
    };
  }

  // SOC team account
  if (SOC_ROLES.includes(role)) {
    if (!user.organization_id) {
      return {
        allowed: false,
        status: 403,
        message: "SOC organization access is not configured.",
      };
    }

    return {
      allowed: true,
      user,
      isSocMember: true,
    };
  }

  // All other roles are denied
  return {
    allowed: false,
    status: 403,
    message: "You are not authorized to run AI agents.",
  };
};

// ==========================================
// VERIFY RELATED SCAN ACCESS
// ==========================================

const verifyRelatedScan = async (
  scanId,
  user,
  isSocMember
) => {
  const result = await pool.query(
    `SELECT
       s.id,
       s.user_id,
       owner.organization_id

     FROM scan_history s

     INNER JOIN users owner
       ON owner.id = s.user_id

     WHERE s.id = $1

       AND (
         s.user_id = $2

         OR (
           $3 = TRUE
           AND owner.organization_id = $4
         )
       )`,
    [
      scanId,
      user.id,
      isSocMember,
      user.organization_id,
    ]
  );

  return result.rows.length > 0;
};

// ==========================================
// VERIFY RELATED ALERT ACCESS
// ==========================================

const verifyRelatedAlert = async (
  alertId,
  user,
  isSocMember,
  relatedScanId
) => {
  const result = await pool.query(
    `SELECT
       a.id,
       a.user_id,
       a.related_scan_id,
       owner.organization_id

     FROM security_alerts a

     INNER JOIN users owner
       ON owner.id = a.user_id

     WHERE a.id = $1

       AND (
         a.user_id = $2

         OR (
           $3 = TRUE
           AND owner.organization_id = $4
         )
       )`,
    [
      alertId,
      user.id,
      isSocMember,
      user.organization_id,
    ]
  );

  if (!result.rows.length) {
    return {
      valid: false,
      message: "Related alert not found or access denied.",
    };
  }

  const alert = result.rows[0];

  // Ensure scan and alert belong together
  if (
    relatedScanId &&
    alert.related_scan_id !== relatedScanId
  ) {
    return {
      valid: false,
      message:
        "The related alert does not belong to the supplied scan.",
    };
  }

  return {
    valid: true,
    alert,
  };
};

// ==========================================
// COMMON FUNCTION FOR ALL AI AGENTS
// ==========================================

export const createAgentRun = async (
  req,
  res,
  agentKey,
  defaultTaskType
) => {
  try {
    const {
      taskType,
      taskInput = {},
      relatedScanId,
      relatedAlertId,
    } = req.body || {};

    // --------------------------------------
    // Validate authenticated user
    // --------------------------------------

    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // --------------------------------------
    // Validate task input
    // --------------------------------------

    if (
      !taskInput ||
      typeof taskInput !== "object" ||
      Array.isArray(taskInput)
    ) {
      return res.status(400).json({
        success: false,
        message: "Task input must be a valid object.",
      });
    }

    // --------------------------------------
    // Validate task type
    // --------------------------------------

    if (
      taskType !== undefined &&
      (
        typeof taskType !== "string" ||
        !taskType.trim() ||
        taskType.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task type.",
      });
    }

    const finalTaskType = taskType
      ? taskType.trim()
      : defaultTaskType;

    if (
      typeof finalTaskType !== "string" ||
      !finalTaskType.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid default task type.",
      });
    }

    // --------------------------------------
    // Validate JSON input size
    // --------------------------------------

    let serializedInput;

    try {
      serializedInput = JSON.stringify(taskInput);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Task input could not be processed.",
      });
    }

    if (
      !serializedInput ||
      serializedInput.length > 6000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Task input exceeds the 6,000 character limit.",
      });
    }

    // --------------------------------------
    // Verify requesting user and role
    // --------------------------------------

    const access = await getRequestingUser(
      req.user.id
    );

    if (!access.allowed) {
      return res.status(access.status).json({
        success: false,
        message: access.message,
      });
    }

    const user = access.user;
    const isSocMember = access.isSocMember;

    const organizationId =
      user.organization_id || null;

    // --------------------------------------
    // Validate related scan
    // --------------------------------------

    if (relatedScanId) {
      if (!isValidUUID(relatedScanId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid related scan ID.",
        });
      }

      const scanExists = await verifyRelatedScan(
        relatedScanId,
        user,
        isSocMember
      );

      if (!scanExists) {
        return res.status(404).json({
          success: false,
          message:
            "Related scan not found or access denied.",
        });
      }
    }

    // --------------------------------------
    // Validate related alert
    // --------------------------------------

    if (relatedAlertId) {
      if (!isValidUUID(relatedAlertId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid related alert ID.",
        });
      }

      const alertAccess = await verifyRelatedAlert(
        relatedAlertId,
        user,
        isSocMember,
        relatedScanId
      );

      if (!alertAccess.valid) {
        return res.status(404).json({
          success: false,
          message: alertAccess.message,
        });
      }
    }

    // --------------------------------------
    // Save task in PostgreSQL
    // --------------------------------------

    const result = await pool.query(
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
        user_id,
        organization_id,
        agent_key,
        task_type,
        status,
        related_scan_id,
        related_alert_id,
        created_at`,
      [
        user.id,
        organizationId,
        agentKey,
        finalTaskType,
        serializedInput,
        relatedScanId || null,
        relatedAlertId || null,
      ]
    );

    // --------------------------------------
    // Notify sequential AI queue
    // --------------------------------------

    notifyAgentQueue();

    // --------------------------------------
    // Send response
    // --------------------------------------

    return res.status(202).json({
      success: true,
      message:
        "Agent task added to the processing queue.",
      run: result.rows[0],
    });

  } catch (error) {
    console.error(
      `${agentKey} Controller Error:`,
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to submit AI agent task.",
    });
  }
};
