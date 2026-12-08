
import pool from "../config/db.js";
import { getAvailableAgents } from "../services/agentOrchestrator.js";
import { createAgentRun } from "./agents/agentControllerHelper.js";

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
// VERIFY USER AND GET ACCESS SCOPE
// ==========================================

const getAgentAccess = async (userId) => {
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
  const role = String(user.role || "").toLowerCase();

  if (!user.is_active) {
    return {
      allowed: false,
      status: 403,
      message: "Your account is inactive.",
    };
  }

  // Normal employee: own records only
  if (role === "user") {
    return {
      allowed: true,
      scope: "user",
      userId: user.id,
    };
  }

  // SOC team: organization-wide records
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
      scope: "organization",
      organizationId: user.organization_id,
    };
  }

  return {
    allowed: false,
    status: 403,
    message: "You are not authorized to access agent activity.",
  };
};

// ==========================================
// RUN ANY SELECTED AI AGENT
// ==========================================

export const runAgent = async (req, res) => {
  try {
    const { agentKey, taskType } = req.body || {};

    if (
      typeof agentKey !== "string" ||
      !agentKey.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid AI agent.",
      });
    }

    const selectedAgent = getAvailableAgents().find(
      (agent) => agent.agentKey === agentKey.trim()
    );

    if (!selectedAgent) {
      return res.status(400).json({
        success: false,
        message: "Invalid agent selected.",
      });
    }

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

    return createAgentRun(
      req,
      res,
      selectedAgent.agentKey,
      taskType?.trim() || selectedAgent.agentKey
    );

  } catch (error) {
    console.error("Run Agent Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to submit agent task.",
    });
  }
};

// ==========================================
// GET AGENT TASK HISTORY
// User: Own records
// SOC: Organization records
// ==========================================

export const getAgentRuns = async (req, res) => {
  try {
    const access = await getAgentAccess(req.user.id);

    if (!access.allowed) {
      return res.status(access.status).json({
        success: false,
        message: access.message,
      });
    }

    const pageValue = Number(req.query.page || 1);
    const limitValue = Number(req.query.limit || 20);

    if (
      !Number.isInteger(pageValue) ||
      !Number.isInteger(limitValue) ||
      pageValue < 1 ||
      limitValue < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination values.",
      });
    }

    const page = pageValue;
    const limit = Math.min(limitValue, 100);
    const offset = (page - 1) * limit;

    const isSoc = access.scope === "organization";

    const whereCondition = isSoc
      ? "ar.organization_id = $1"
      : "ar.user_id = $1";

    const scopeValue = isSoc
      ? access.organizationId
      : access.userId;

    const result = await pool.query(
      `SELECT
         ar.id,
         ar.user_id,
         ar.organization_id,
         ar.agent_key,
         ar.task_type,
         ar.status,
         ar.task_input,
         ar.task_result,
         ar.risk_level,
         ar.model,
         ar.execution_time_ms,
         ar.related_scan_id,
         ar.related_alert_id,
         ar.error_message,
         ar.started_at,
         ar.completed_at,
         ar.created_at,
         u.full_name AS submitted_by,
         u.email AS user_email

       FROM ai_agent_runs ar

       LEFT JOIN users u
         ON u.id = ar.user_id

       WHERE ${whereCondition}

       ORDER BY ar.created_at DESC

       LIMIT $2 OFFSET $3`,
      [scopeValue, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM ai_agent_runs ar
       WHERE ${whereCondition}`,
      [scopeValue]
    );

    const totalRecords = Number(
      countResult.rows[0].total
    );

    return res.status(200).json({
      success: true,
      runs: result.rows,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
      },
    });

  } catch (error) {
    console.error("Get Agent Runs Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve agent activity.",
    });
  }
};

// ==========================================
// GET ONE AGENT TASK BY ID
// ==========================================

export const getAgentRunById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid agent task ID.",
      });
    }

    const access = await getAgentAccess(req.user.id);

    if (!access.allowed) {
      return res.status(access.status).json({
        success: false,
        message: access.message,
      });
    }

    const isSoc = access.scope === "organization";

    const whereCondition = isSoc
      ? "ar.organization_id = $2"
      : "ar.user_id = $2";

    const scopeValue = isSoc
      ? access.organizationId
      : access.userId;

    const result = await pool.query(
      `SELECT
         ar.id,
         ar.user_id,
         ar.organization_id,
         ar.agent_key,
         ar.task_type,
         ar.status,
         ar.task_input,
         ar.task_result,
         ar.risk_level,
         ar.model,
         ar.execution_time_ms,
         ar.related_scan_id,
         ar.related_alert_id,
         ar.error_message,
         ar.started_at,
         ar.completed_at,
         ar.created_at,
         u.full_name AS submitted_by,
         u.email AS user_email

       FROM ai_agent_runs ar

       LEFT JOIN users u
         ON u.id = ar.user_id

       WHERE ar.id = $1
         AND ${whereCondition}`,
      [id, scopeValue]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Agent task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      run: result.rows[0],
    });

  } catch (error) {
    console.error("Get Agent Run Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve agent task.",
    });
  }
};

// ==========================================
// GET AGENT STATISTICS
// User: Own statistics
// SOC: Organization-wide statistics
// ==========================================

export const getAgentOverview = async (req, res) => {
  try {
    const access = await getAgentAccess(req.user.id);

    if (!access.allowed) {
      return res.status(access.status).json({
        success: false,
        message: access.message,
      });
    }

    const isSoc = access.scope === "organization";

    const whereCondition = isSoc
      ? "organization_id = $1"
      : "user_id = $1";

    const scopeValue = isSoc
      ? access.organizationId
      : access.userId;

    const result = await pool.query(
      `SELECT
         agent_key,

         COUNT(*) AS total_tasks,

         COUNT(*) FILTER (
           WHERE status = 'completed'
         ) AS completed_tasks,

         COUNT(*) FILTER (
           WHERE status = 'failed'
         ) AS failed_tasks,

         COUNT(*) FILTER (
           WHERE status = 'running'
         ) AS running_tasks,

         COUNT(*) FILTER (
           WHERE status = 'pending'
         ) AS pending_tasks,

         MAX(created_at) AS last_activity

       FROM ai_agent_runs

       WHERE ${whereCondition}

       GROUP BY agent_key`,
      [scopeValue]
    );

    const agents = getAvailableAgents();

    return res.status(200).json({
      success: true,

      agents: agents.map((agent) => {
        const stats = result.rows.find(
          (row) => row.agent_key === agent.agentKey
        );

        return {
          agentKey: agent.agentKey,
          name: agent.agentName,

          totalTasks: Number(
            stats?.total_tasks || 0
          ),

          completedTasks: Number(
            stats?.completed_tasks || 0
          ),

          failedTasks: Number(
            stats?.failed_tasks || 0
          ),

          runningTasks: Number(
            stats?.running_tasks || 0
          ),

          pendingTasks: Number(
            stats?.pending_tasks || 0
          ),

          lastActivity: stats?.last_activity || null,
        };
      }),
    });

  } catch (error) {
    console.error("Agent Overview Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve agent overview.",
    });
  }
};
