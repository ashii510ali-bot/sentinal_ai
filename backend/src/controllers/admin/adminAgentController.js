
import pool from "../../config/db.js";
import { getAvailableAgents } from "../../services/agentOrchestrator.js";
import { getAgentQueueStatus } from "../../services/agentQueue.js";

const isValidUUID = (value) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const getOrganizationId = (req, res) => {
  const organizationId = req.admin?.organization_id;

  if (!organizationId) {
    res.status(403).json({
      success: false,
      message: "Admin organization is not configured.",
    });
    return null;
  }

  return organizationId;
};

// ==========================================
// ADMIN AI AGENT OVERVIEW
// ==========================================

export const getAdminAgentOverview = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const [summaryResult, agentStatsResult, recentRunsResult] =
      await Promise.all([
        pool.query(
          `SELECT
             COUNT(*) AS total_tasks,
             COUNT(*) FILTER (WHERE status = 'pending') AS pending_tasks,
             COUNT(*) FILTER (WHERE status = 'running') AS running_tasks,
             COUNT(*) FILTER (WHERE status = 'completed') AS completed_tasks,
             COUNT(*) FILTER (WHERE status = 'failed') AS failed_tasks,
             COALESCE(
               ROUND(AVG(execution_time_ms) FILTER (
                 WHERE status = 'completed'
               )),
               0
             ) AS average_execution_time
           FROM ai_agent_runs
           WHERE organization_id = $1`,
          [organizationId]
        ),

        pool.query(
          `SELECT
             agent_key,
             COUNT(*) AS total_tasks,
             COUNT(*) FILTER (WHERE status = 'pending') AS pending_tasks,
             COUNT(*) FILTER (WHERE status = 'running') AS running_tasks,
             COUNT(*) FILTER (WHERE status = 'completed') AS completed_tasks,
             COUNT(*) FILTER (WHERE status = 'failed') AS failed_tasks,
             MAX(created_at) AS last_activity,
             MAX(model) FILTER (WHERE model IS NOT NULL) AS last_model
           FROM ai_agent_runs
           WHERE organization_id = $1
           GROUP BY agent_key
           ORDER BY agent_key ASC`,
          [organizationId]
        ),

        pool.query(
          `SELECT
             ar.id,
             ar.agent_key,
             ar.task_type,
             ar.status,
             ar.risk_level,
             ar.model,
             ar.execution_time_ms,
             ar.error_message,
             ar.started_at,
             ar.completed_at,
             ar.created_at,
             u.full_name AS submitted_by,
             u.email AS user_email
           FROM ai_agent_runs ar
           LEFT JOIN users u ON u.id = ar.user_id
           WHERE ar.organization_id = $1
           ORDER BY ar.created_at DESC
           LIMIT 10`,
          [organizationId]
        ),
      ]);

    const summary = summaryResult.rows[0];

    const registeredAgents = getAvailableAgents();
    const queueStatus = getAgentQueueStatus();

    const agents = registeredAgents.map((agent) => {
      const stats = agentStatsResult.rows.find(
        (row) => row.agent_key === agent.agentKey
      );

      return {
        agentKey: agent.agentKey,
        name: agent.agentName,
        totalTasks: Number(stats?.total_tasks || 0),
        pendingTasks: Number(stats?.pending_tasks || 0),
        runningTasks: Number(stats?.running_tasks || 0),
        completedTasks: Number(stats?.completed_tasks || 0),
        failedTasks: Number(stats?.failed_tasks || 0),
        lastActivity: stats?.last_activity || null,
        lastModel: stats?.last_model || null,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalTasks: Number(summary.total_tasks || 0),
          pendingTasks: Number(summary.pending_tasks || 0),
          runningTasks: Number(summary.running_tasks || 0),
          completedTasks: Number(summary.completed_tasks || 0),
          failedTasks: Number(summary.failed_tasks || 0),
          averageExecutionTime: Number(
            summary.average_execution_time || 0
          ),
        },
        queue: queueStatus,
        agents,
        recentRuns: recentRunsResult.rows,
      },
    });
  } catch (error) {
    console.error("Admin Agent Overview Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve AI agent overview.",
    });
  }
};

// ==========================================
// ADMIN AGENT EXECUTION HISTORY
// ==========================================

export const getAdminAgentRuns = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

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

    const conditions = ["ar.organization_id = $1"];
    const values = [organizationId];

    const addFilter = (condition, value) => {
      values.push(value);
      conditions.push(condition.replace("?", `$${values.length}`));
    };

    if (req.query.status) {
      const allowedStatuses = [
        "pending",
        "running",
        "completed",
        "failed",
      ];

      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status.",
        });
      }

      addFilter("ar.status = ?", req.query.status);
    }

    if (req.query.agentKey) {
      if (typeof req.query.agentKey !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid agent filter.",
        });
      }

      addFilter("ar.agent_key = ?", req.query.agentKey);
    }

    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 100);

      if (search) {
        values.push(`%${search}%`);
        const searchParam = `$${values.length}`;

        conditions.push(
          `(ar.agent_key ILIKE ${searchParam}
            OR ar.task_type ILIKE ${searchParam}
            OR u.full_name ILIKE ${searchParam}
            OR u.email ILIKE ${searchParam})`
        );
      }
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM ai_agent_runs ar
       LEFT JOIN users u ON u.id = ar.user_id
       WHERE ${whereClause}`,
      values
    );

    const totalRecords = Number(countResult.rows[0].total);

    const dataValues = [...values, limit, offset];

    const result = await pool.query(
      `SELECT
         ar.id,
         ar.user_id,
         ar.agent_key,
         ar.task_type,
         ar.status,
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
       LEFT JOIN users u ON u.id = ar.user_id
       WHERE ${whereClause}
       ORDER BY ar.created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      dataValues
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
    console.error("Admin Agent History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve AI agent execution history.",
    });
  }
};

// ==========================================
// ADMIN AGENT EXECUTION DETAIL
// ==========================================

export const getAdminAgentRunById = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const { id } = req.params;

    if (!isValidUUID(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid agent task ID.",
      });
    }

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
       LEFT JOIN users u ON u.id = ar.user_id
       WHERE ar.id = $1
         AND ar.organization_id = $2
       LIMIT 1`,
      [id, organizationId]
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
    console.error("Admin Agent Run Detail Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve agent execution details.",
    });
  }
};
