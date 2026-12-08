
import pool from "../../config/db.js";

const REPORT_CATEGORIES = [
  "Security",
  "Threat",
  "Phishing",
  "Incident",
  "Network",
];

const REPORT_STATUSES = [
  "Processing",
  "AI Processing",
  "Completed",
  "Failed",
];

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
// GET ORGANIZATION REPORTS
// GET /api/admin/reports
// ==========================================

export const getAdminReports = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const status = String(req.query.status || "").trim();

    const conditions = ["organization_id = $1"];
    const params = [organizationId];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(report_name ILIKE $${params.length}
          OR report_category ILIKE $${params.length})`
      );
    }

    if (REPORT_CATEGORIES.includes(category)) {
      params.push(category);
      conditions.push(`report_category = $${params.length}`);
    }

    if (REPORT_STATUSES.includes(status)) {
      params.push(status);
      conditions.push(`report_status = $${params.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const [reportsResult, countResult, statsResult] = await Promise.all([
      pool.query(
        `SELECT
           id,
           report_name,
           report_category,
           report_format,
           report_status,
           ai_agent_run_id,
           ai_completed_at,
           file_name,
           error_message,
           generated_by,
           created_at,
           completed_at
         FROM security_reports
         WHERE ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1}
         OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),

      pool.query(
        `SELECT COUNT(*)::int AS total
         FROM security_reports
         WHERE ${whereClause}`,
        params
      ),

      pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (
             WHERE report_status = 'Completed'
           )::int AS completed,
           COUNT(*) FILTER (
             WHERE report_status IN ('Processing', 'AI Processing')
           )::int AS processing,
           COUNT(*) FILTER (
             WHERE report_status = 'Failed'
           )::int AS failed
         FROM security_reports
         WHERE organization_id = $1`,
        [organizationId]
      ),
    ]);

    const total = countResult.rows[0].total;

    return res.status(200).json({
      success: true,
      reports: reportsResult.rows,
      stats: statsResult.rows[0],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin reports error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load organization reports.",
    });
  }
};

// ==========================================
// GET SINGLE REPORT DETAILS
// GET /api/admin/reports/:id
// ==========================================

export const getAdminReportById = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const result = await pool.query(
      `SELECT
         r.*,
         u.full_name AS generated_by_name,
         u.email AS generated_by_email,
         a.status AS ai_status,
         a.agent_key,
         a.task_type,
         a.task_result AS ai_task_result,
         a.error_message AS ai_error_message,
         a.started_at AS ai_started_at,
         a.completed_at AS ai_finished_at,
         a.execution_time_ms AS ai_execution_time_ms,
         a.model AS ai_model
       FROM security_reports r
       LEFT JOIN users u ON u.id = r.generated_by
       LEFT JOIN ai_agent_runs a ON a.id = r.ai_agent_run_id
       WHERE r.id = $1
         AND r.organization_id = $2
       LIMIT 1`,
      [req.params.id, organizationId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    return res.status(200).json({
      success: true,
      report: result.rows[0],
    });
  } catch (error) {
    console.error("Admin report details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load report details.",
    });
  }
};

// ==========================================
// GET ORGANIZATION SETTINGS
// GET /api/admin/settings
// ==========================================

export const getAdminSettings = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const [settingsResult, auditResult] = await Promise.all([
      pool.query(
        `SELECT
           s.id,
           s.setting_category,
           s.setting_key,
           s.setting_value,
           s.updated_by,
           s.created_at,
           s.updated_at,
           u.full_name AS updated_by_name,
           u.email AS updated_by_email
         FROM soc_settings s
         LEFT JOIN users u ON u.id = s.updated_by
         WHERE s.organization_id = $1
         ORDER BY s.setting_category, s.setting_key`,
        [organizationId]
      ),

      pool.query(
        `SELECT
           a.id,
           a.setting_id,
           a.action,
           a.old_value,
           a.new_value,
           a.description,
           a.created_at,
           u.full_name AS changed_by_name,
           u.email AS changed_by_email
         FROM soc_settings_audit a
         LEFT JOIN users u ON u.id = a.changed_by
         WHERE a.organization_id = $1
         ORDER BY a.created_at DESC
         LIMIT 50`,
        [organizationId]
      ),
    ]);

    const settings = {};

    for (const row of settingsResult.rows) {
      if (!settings[row.setting_category]) {
        settings[row.setting_category] = {};
      }

      settings[row.setting_category][row.setting_key] =
        row.setting_value;
    }

    return res.status(200).json({
      success: true,
      data: {
        settings,
        settingsCount: settingsResult.rows.length,
        auditLogs: auditResult.rows,
        permissions: {
          canView: true,
          canUpdate: false,
        },
      },
    });
  } catch (error) {
    console.error("Admin settings error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load organization settings.",
    });
  }
};

// ==========================================
// GET SETTINGS AUDIT HISTORY
// GET /api/admin/settings/audit
// ==========================================

export const getAdminSettingsAudit = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 50)
    );

    const result = await pool.query(
      `SELECT
         a.id,
         a.setting_id,
         a.action,
         a.old_value,
         a.new_value,
         a.description,
         a.created_at,
         u.full_name AS changed_by_name,
         u.email AS changed_by_email
       FROM soc_settings_audit a
       LEFT JOIN users u ON u.id = a.changed_by
       WHERE a.organization_id = $1
       ORDER BY a.created_at DESC
       LIMIT $2`,
      [organizationId, limit]
    );

    return res.status(200).json({
      success: true,
      auditLogs: result.rows,
    });
  } catch (error) {
    console.error("Admin settings audit error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load settings audit history.",
    });
  }
};
