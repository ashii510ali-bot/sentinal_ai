
import pool from "../config/db.js";
import { notifyAgentQueue } from "../services/agentQueue.js";
import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";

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

const REPORT_CATEGORIES = [
  "Security",
  "Threat",
  "Phishing",
  "Incident",
  "Network",
];

const REPORT_FORMATS = ["PDF", "CSV", "XLSX"];

// ==========================================
// GET AUTHORIZED SOC USER
// ==========================================

const getSocUser = async (userId) => {
  const result = await pool.query(
    `SELECT id, full_name, organization_id, role, is_active
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rows.length) {
    throw new Error("USER_NOT_FOUND");
  }

  const user = result.rows[0];

  if (!user.is_active) {
    throw new Error("ACCOUNT_INACTIVE");
  }

  if (!SOC_ROLES.includes(String(user.role).toLowerCase())) {
    throw new Error("SOC_ACCESS_REQUIRED");
  }

  if (!user.organization_id) {
    throw new Error("ORGANIZATION_NOT_CONFIGURED");
  }

  return user;
};

// ==========================================
// REPORT PERIOD
// ==========================================

const getPeriodDays = (period) => {
  const days = Number(period || 7);

  return [7, 30, 90].includes(days) ? days : 7;
};

// ==========================================
// COLLECT REAL ORGANIZATION DATA
// ==========================================

const buildReportData = async (organizationId, days) => {
  const values = [organizationId, days];

  const [
    scanResult,
    alertResult,
    agentResult,
    incidentResult,
    trendResult,
    scanTypesResult,
  ] = await Promise.all([

    pool.query(
      `SELECT
         COUNT(*)::int AS total_scans,

         COUNT(*) FILTER (
           WHERE LOWER(COALESCE(risk_level, '')) IN ('critical', 'high')
         )::int AS high_risk_scans,

         COUNT(*) FILTER (
           WHERE LOWER(COALESCE(risk_level, '')) = 'critical'
         )::int AS critical_scans,

         COUNT(*) FILTER (
           WHERE LOWER(COALESCE(scan_status, '')) = 'completed'
         )::int AS completed_scans

       FROM scan_history sh
       INNER JOIN users u ON u.id = sh.user_id

       WHERE u.organization_id = $1
         AND sh.scanned_at >= NOW() - ($2 * INTERVAL '1 day')`,
      values
    ),

    pool.query(
      `SELECT
         COUNT(*)::int AS total_alerts,

         COUNT(*) FILTER (
           WHERE LOWER(severity) = 'critical'
         )::int AS critical,

         COUNT(*) FILTER (
           WHERE LOWER(severity) = 'high'
         )::int AS high,

         COUNT(*) FILTER (
           WHERE LOWER(severity) = 'medium'
         )::int AS medium,

         COUNT(*) FILTER (
           WHERE LOWER(severity) = 'low'
         )::int AS low,

         COUNT(*) FILTER (
           WHERE LOWER(status) = 'resolved'
         )::int AS resolved

       FROM security_alerts sa
       INNER JOIN users u ON u.id = sa.user_id

       WHERE u.organization_id = $1
         AND sa.created_at >= NOW() - ($2 * INTERVAL '1 day')`,
      values
    ),

    pool.query(
      `SELECT
         COUNT(*)::int AS total_runs,

         COUNT(*) FILTER (
           WHERE status = 'completed'
         )::int AS completed,

         COUNT(*) FILTER (
           WHERE status = 'failed'
         )::int AS failed,

         COUNT(*) FILTER (
           WHERE status = 'pending'
         )::int AS pending,

         COUNT(*) FILTER (
           WHERE status = 'running'
         )::int AS running

       FROM ai_agent_runs

       WHERE organization_id = $1
         AND created_at >= NOW() - ($2 * INTERVAL '1 day')`,
      values
    ),

    pool.query(
      `SELECT
         COUNT(*)::int AS total_incidents,

         COUNT(*) FILTER (
           WHERE LOWER(status) = 'resolved'
         )::int AS resolved,

         COUNT(*) FILTER (
           WHERE LOWER(status) NOT IN ('resolved', 'closed')
         )::int AS open

       FROM soc_incidents

       WHERE organization_id = $1
         AND created_at >= NOW() - ($2 * INTERVAL '1 day')`,
      values
    ),

    pool.query(
      `SELECT
         TO_CHAR(calendar.day, 'Dy') AS day,

         (
           SELECT COUNT(*)::int
           FROM scan_history sh
           INNER JOIN users u ON u.id = sh.user_id
           WHERE u.organization_id = $1
             AND sh.scanned_at >= calendar.day
             AND sh.scanned_at < calendar.day + INTERVAL '1 day'
         ) AS scans,

         (
           SELECT COUNT(*)::int
           FROM security_alerts sa
           INNER JOIN users u ON u.id = sa.user_id
           WHERE u.organization_id = $1
             AND sa.created_at >= calendar.day
             AND sa.created_at < calendar.day + INTERVAL '1 day'
         ) AS alerts

       FROM generate_series(
         CURRENT_DATE - (($2::int - 1) * INTERVAL '1 day'),
         CURRENT_DATE,
         INTERVAL '1 day'
       ) AS calendar(day)

       ORDER BY calendar.day`,
      values
    ),

    pool.query(
      `SELECT
         scan_type,
         COUNT(*)::int AS total

       FROM scan_history sh
       INNER JOIN users u ON u.id = sh.user_id

       WHERE u.organization_id = $1
         AND sh.scanned_at >= NOW() - ($2 * INTERVAL '1 day')

       GROUP BY scan_type
       ORDER BY total DESC`,
      values
    ),
  ]);

  const scans = scanResult.rows[0];
  const alerts = alertResult.rows[0];
  const agents = agentResult.rows[0];
  const incidents = incidentResult.rows[0];

  const totalRuns = Number(agents.total_runs || 0);
  const completedRuns = Number(agents.completed || 0);

  const agentSuccessRate =
    totalRuns > 0
      ? Number(((completedRuns / totalRuns) * 100).toFixed(1))
      : 0;

  return {
    generatedAt: new Date().toISOString(),
    periodDays: days,

    overview: {
      totalScans: Number(scans.total_scans || 0),
      highRiskScans: Number(scans.high_risk_scans || 0),
      criticalScans: Number(scans.critical_scans || 0),
      completedScans: Number(scans.completed_scans || 0),

      totalAlerts: Number(alerts.total_alerts || 0),
      criticalAlerts: Number(alerts.critical || 0),
      highAlerts: Number(alerts.high || 0),
      mediumAlerts: Number(alerts.medium || 0),
      lowAlerts: Number(alerts.low || 0),
      resolvedAlerts: Number(alerts.resolved || 0),

      totalAgentRuns: totalRuns,
      completedAgentRuns: completedRuns,
      failedAgentRuns: Number(agents.failed || 0),
      pendingAgentRuns: Number(agents.pending || 0),
      runningAgentRuns: Number(agents.running || 0),
      agentSuccessRate,

      totalIncidents: Number(incidents.total_incidents || 0),
      openIncidents: Number(incidents.open || 0),
      resolvedIncidents: Number(incidents.resolved || 0),
    },

    scanTypes: scanTypesResult.rows,

    dailyTrend: trendResult.rows.map((item) => ({
      day: item.day,
      scans: Number(item.scans || 0),
      alerts: Number(item.alerts || 0),
    })),
  };
};

// ==========================================
// AI RESULT HELPERS
// ==========================================

const getAIAnalysis = (report) => {
  const reportData =
    typeof report.report_data === "string"
      ? JSON.parse(report.report_data)
      : report.report_data || {};

  const taskResult =
    typeof report.ai_task_result === "string"
      ? JSON.parse(report.ai_task_result)
      : report.ai_task_result || {};

  return (
    reportData.aiAnalysis ||
    taskResult ||
    {}
  );
};

const getAIText = (value) => {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    return value.description || value.title || JSON.stringify(value);
  }

  return String(value ?? "");
};

const getFilename = (name, extension) => {
  const safeName = String(name || "Security-Report")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);

  return `${safeName || "Security-Report"}.${extension}`;
};

const escapeCSV = (value) => {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

// ==========================================
// GET REPORT DASHBOARD
// ==========================================

export const getReportsDashboard = async (req, res) => {
  try {
    const user = await getSocUser(req.user?.id);
    const days = getPeriodDays(req.query.period);

    const reportData = await buildReportData(
      user.organization_id,
      days
    );

    const historyResult = await pool.query(
      `SELECT
         COUNT(*)::int AS total_reports,

         COUNT(*) FILTER (
           WHERE report_status = 'Completed'
         )::int AS completed_reports,

         COUNT(*) FILTER (
           WHERE report_status IN ('Processing', 'AI Processing')
         )::int AS processing_reports,

         COUNT(*) FILTER (
           WHERE report_status = 'Failed'
         )::int AS failed_reports

       FROM security_reports
       WHERE organization_id = $1`,
      [user.organization_id]
    );

    return res.status(200).json({
      success: true,
      data: reportData,
      reportStats: historyResult.rows[0],
    });

  } catch (error) {
    console.error("Reports Dashboard Error:", error);

    const messages = {
      USER_NOT_FOUND: [404, "User not found."],
      ACCOUNT_INACTIVE: [403, "Your account is inactive."],
      SOC_ACCESS_REQUIRED: [403, "SOC team access required."],
      ORGANIZATION_NOT_CONFIGURED: [
        403,
        "Organization is not configured.",
      ],
    };

    const [status, message] =
      messages[error.message] || [
        500,
        "Unable to load reports dashboard.",
      ];

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// ==========================================
// GET REPORT HISTORY
// ==========================================

export const getReports = async (req, res) => {
  try {
    const user = await getSocUser(req.user?.id);

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const offset = (page - 1) * limit;

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const status = String(req.query.status || "").trim();

    const conditions = ["organization_id = $1"];
    const params = [user.organization_id];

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

    if (
      ["Processing", "AI Processing", "Completed", "Failed"].includes(status)
    ) {
      params.push(status);
      conditions.push(`report_status = $${params.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const [reportsResult, countResult] = await Promise.all([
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
    ]);

    return res.status(200).json({
      success: true,
      reports: reportsResult.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
        totalPages: Math.ceil(
          countResult.rows[0].total / limit
        ),
      },
    });

  } catch (error) {
    console.error("Get Reports Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load report history.",
    });
  }
};

// ==========================================
// GET SINGLE REPORT
// ==========================================

export const getReportById = async (req, res) => {
  try {
    const user = await getSocUser(req.user?.id);

    const result = await pool.query(
      `SELECT
         r.*,
         a.status AS ai_status,
         a.task_result AS ai_task_result,
         a.error_message AS ai_error_message

       FROM security_reports r

       LEFT JOIN ai_agent_runs a
         ON a.id = r.ai_agent_run_id

       WHERE r.id = $1
         AND r.organization_id = $2`,
      [req.params.id, user.organization_id]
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
    console.error("Get Report Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load report details.",
    });
  }
};

// ==========================================
// DOWNLOAD REPORT
// ==========================================

export const downloadReport = async (req, res) => {
  try {
    const user = await getSocUser(req.user?.id);

    const result = await pool.query(
      `SELECT
         r.*,
         a.status AS ai_status,
         a.task_result AS ai_task_result,
         a.error_message AS ai_error_message

       FROM security_reports r

       LEFT JOIN ai_agent_runs a
         ON a.id = r.ai_agent_run_id

       WHERE r.id = $1
         AND r.organization_id = $2`,
      [req.params.id, user.organization_id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    const report = result.rows[0];

    if (report.report_status !== "Completed") {
      return res.status(409).json({
        success: false,
        message: "Report is not ready for download. AI processing must finish first.",
      });
    }

    const data =
      typeof report.report_data === "string"
        ? JSON.parse(report.report_data)
        : report.report_data || {};

    const overview = data.overview || {};
    const ai = getAIAnalysis(report);

    const findings = Array.isArray(ai.findings)
      ? ai.findings
      : [];

    const recommendations = Array.isArray(ai.recommendations)
      ? ai.recommendations
      : [];

    const extension = report.report_format.toLowerCase();

    const filename = getFilename(
      report.report_name,
      extension
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    // --------------------------------------
    // PDF EXPORT
    // --------------------------------------

    if (report.report_format === "PDF") {
      res.setHeader(
        "Content-Type",
        "application/pdf"
      );

      const doc = new PDFDocument({
        size: "A4",
        margins: {
          top: 50,
          bottom: 50,
          left: 50,
          right: 50,
        },
        bufferPages: true,
      });

      doc.pipe(res);

      const addHeading = (text) => {
        doc.moveDown(0.8);
        doc.fontSize(15)
          .fillColor("#9A6B20")
          .font("Helvetica-Bold")
          .text(text);

        doc.moveDown(0.4);
        doc.fillColor("#333333");
      };

      const addMetric = (label, value) => {
        doc.fontSize(10)
          .font("Helvetica-Bold")
          .text(`${label}: `, { continued: true });

        doc.font("Helvetica")
          .text(String(value ?? 0));

        doc.moveDown(0.3);
      };

      doc.fontSize(23)
        .fillColor("#8B6426")
        .font("Helvetica-Bold")
        .text("SENTINELAI");

      doc.moveDown(0.2);

      doc.fontSize(19)
        .fillColor("#222222")
        .text(report.report_name);

      doc.moveDown(0.5);

      doc.fontSize(10)
        .fillColor("#666666")
        .font("Helvetica")
        .text(`Category: ${report.report_category}`)
        .text(`Reporting Period: ${data.periodDays || "N/A"} days`)
        .text(`Generated: ${new Date(report.created_at).toLocaleString()}`);

      addHeading("1. Security Overview");

      addMetric("Total Security Scans", overview.totalScans);
      addMetric("Completed Scans", overview.completedScans);
      addMetric("High Risk Scans", overview.highRiskScans);
      addMetric("Critical Scans", overview.criticalScans);

      addMetric("Total Security Alerts", overview.totalAlerts);
      addMetric("Critical Alerts", overview.criticalAlerts);
      addMetric("High Alerts", overview.highAlerts);
      addMetric("Medium Alerts", overview.mediumAlerts);
      addMetric("Low Alerts", overview.lowAlerts);
      addMetric("Resolved Alerts", overview.resolvedAlerts);

      addHeading("2. AI Agent Activity");

      addMetric("Total Agent Runs", overview.totalAgentRuns);
      addMetric("Completed Runs", overview.completedAgentRuns);
      addMetric("Failed Runs", overview.failedAgentRuns);
      addMetric("Agent Success Rate", `${overview.agentSuccessRate || 0}%`);

      addHeading("3. Incident Overview");

      addMetric("Total Incidents", overview.totalIncidents);
      addMetric("Open Incidents", overview.openIncidents);
      addMetric("Resolved Incidents", overview.resolvedIncidents);

      addHeading("4. AI Security Analysis");

      doc.fontSize(10)
        .font("Helvetica-Bold")
        .fillColor("#333333")
        .text(`Overall Risk: ${ai.riskLevel || "Not available"}`);

      doc.moveDown(0.4);

      doc.font("Helvetica-Bold")
        .text("AI Summary");

      doc.moveDown(0.2);

      doc.font("Helvetica")
        .text(getAIText(ai.summary) || "AI summary is not available.");

      addHeading("5. AI Findings");

      if (findings.length) {
        findings.forEach((item, index) => {
          doc.font("Helvetica-Bold")
            .text(`${index + 1}. ${getAIText(item)}`);

          doc.moveDown(0.4);
        });
      } else {
        doc.font("Helvetica")
          .text("No AI findings were provided.");
      }

      addHeading("6. AI Recommendations");

      if (recommendations.length) {
        recommendations.forEach((item, index) => {
          doc.font("Helvetica")
            .text(`${index + 1}. ${getAIText(item)}`);

          doc.moveDown(0.4);
        });
      } else {
        doc.font("Helvetica")
          .text("No AI recommendations were provided.");
      }

      addHeading("7. Daily Security Trend");

      (data.dailyTrend || []).forEach((item) => {
        doc.font("Helvetica")
          .text(
            `${item.day}: ${item.scans} scans, ${item.alerts} alerts`
          );
      });

      addHeading("8. Scan Type Breakdown");

      (data.scanTypes || []).forEach((item) => {
        doc.font("Helvetica")
          .text(`${item.scan_type}: ${item.total}`);
      });

      doc.end();
      return;
    }

    // --------------------------------------
    // EXCEL EXPORT
    // --------------------------------------

    if (report.report_format === "XLSX") {
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      const workbook = new ExcelJS.Workbook();

      workbook.creator = "SentinelAI";
      workbook.created = new Date();

      const styleSheet = (sheet) => {
        sheet.views = [{ state: "frozen", ySplit: 1 }];

        sheet.getRow(1).font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
        };

        sheet.getRow(1).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF8B6426" },
        };

        sheet.columns.forEach((column) => {
          column.width = 24;
        });
      };

      const overviewSheet = workbook.addWorksheet("Overview");

      overviewSheet.addRow(["Metric", "Value"]);

      Object.entries(overview).forEach(([key, value]) => {
        overviewSheet.addRow([key, value]);
      });

      overviewSheet.addRow([]);
      overviewSheet.addRow(["Report Name", report.report_name]);
      overviewSheet.addRow(["Category", report.report_category]);
      overviewSheet.addRow(["Generated At", report.created_at]);

      styleSheet(overviewSheet);

      const trendSheet = workbook.addWorksheet("Daily Trend");

      trendSheet.addRow(["Day", "Scans", "Alerts"]);

      (data.dailyTrend || []).forEach((item) => {
        trendSheet.addRow([
          item.day,
          item.scans,
          item.alerts,
        ]);
      });

      styleSheet(trendSheet);

      const scanSheet = workbook.addWorksheet("Scan Types");

      scanSheet.addRow(["Scan Type", "Total"]);

      (data.scanTypes || []).forEach((item) => {
        scanSheet.addRow([
          item.scan_type,
          Number(item.total),
        ]);
      });

      styleSheet(scanSheet);

      const aiSheet = workbook.addWorksheet("AI Analysis");

      aiSheet.addRow(["AI Analysis", "Details"]);

      aiSheet.addRow([
        "Risk Level",
        ai.riskLevel || "Not available",
      ]);

      aiSheet.addRow([
        "Summary",
        getAIText(ai.summary),
      ]);

      aiSheet.addRow([]);
      aiSheet.addRow(["Findings"]);

      findings.forEach((item, index) => {
        aiSheet.addRow([
          `Finding ${index + 1}`,
          getAIText(item),
        ]);
      });

      aiSheet.addRow([]);
      aiSheet.addRow(["Recommendations"]);

      recommendations.forEach((item, index) => {
        aiSheet.addRow([
          `Recommendation ${index + 1}`,
          getAIText(item),
        ]);
      });

      styleSheet(aiSheet);

      const incidentSheet = workbook.addWorksheet("Incidents");

      incidentSheet.addRow(["Metric", "Value"]);

      incidentSheet.addRow([
        "Total Incidents",
        overview.totalIncidents || 0,
      ]);

      incidentSheet.addRow([
        "Open Incidents",
        overview.openIncidents || 0,
      ]);

      incidentSheet.addRow([
        "Resolved Incidents",
        overview.resolvedIncidents || 0,
      ]);

      styleSheet(incidentSheet);

      await workbook.xlsx.write(res);
      res.end();
      return;
    }

    // --------------------------------------
    // CSV EXPORT
    // --------------------------------------

    if (report.report_format === "CSV") {
      res.setHeader(
        "Content-Type",
        "text/csv; charset=utf-8"
      );

      const rows = [
        ["SENTINELAI SECURITY REPORT"],
        ["Report Name", report.report_name],
        ["Category", report.report_category],
        ["Generated At", report.created_at],
        ["Reporting Period", `${data.periodDays || "N/A"} days`],
        [],
        ["SECURITY OVERVIEW"],
        ["Metric", "Value"],
        ...Object.entries(overview),
        [],
        ["DAILY SECURITY TREND"],
        ["Day", "Scans", "Alerts"],
        ...(data.dailyTrend || []).map((item) => [
          item.day,
          item.scans,
          item.alerts,
        ]),
        [],
        ["SCAN TYPE BREAKDOWN"],
        ["Scan Type", "Total"],
        ...(data.scanTypes || []).map((item) => [
          item.scan_type,
          item.total,
        ]),
        [],
        ["AI SECURITY ANALYSIS"],
        ["Risk Level", ai.riskLevel || "Not available"],
        ["Summary", getAIText(ai.summary)],
        [],
        ["AI FINDINGS"],
        ...findings.map((item, index) => [
          `Finding ${index + 1}`,
          getAIText(item),
        ]),
        [],
        ["AI RECOMMENDATIONS"],
        ...recommendations.map((item, index) => [
          `Recommendation ${index + 1}`,
          getAIText(item),
        ]),
      ];

      const csv = [
        "\uFEFF",
        rows
          .map((row) => row.map(escapeCSV).join(","))
          .join("\r\n"),
      ].join("");

      return res.status(200).send(csv);
    }

    return res.status(400).json({
      success: false,
      message: "Unsupported report format.",
    });

  } catch (error) {
    console.error("Download Report Error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to download report.",
      });
    }

    if (!res.writableEnded) {
      res.end();
    }
  }
};

// ==========================================
// GENERATE REPORT + QUEUE SOC ASSISTANT
// ==========================================

export const generateReport = async (req, res) => {
  const client = await pool.connect();

  try {
    const user = await getSocUser(req.user?.id);

    const {
      reportName,
      reportCategory,
      reportFormat,
      period,
    } = req.body || {};

    const name = String(reportName || "").trim();
    const category = String(reportCategory || "Security").trim();
    const format = String(reportFormat || "PDF").toUpperCase();
    const days = getPeriodDays(period);

    if (!name || name.length > 200) {
      return res.status(400).json({
        success: false,
        message: "Report name is required and must be under 200 characters.",
      });
    }

    if (!REPORT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report category.",
      });
    }

    if (!REPORT_FORMATS.includes(format)) {
      return res.status(400).json({
        success: false,
        message: "Format must be PDF, CSV or XLSX.",
      });
    }

    const reportData = await buildReportData(
      user.organization_id,
      days
    );

    const taskInput = {
      question:
        "Analyze this organization's security report. Provide an executive security summary, identify confirmed findings and risk patterns, assess the overall risk level, and provide practical prioritized defensive recommendations. Do not invent events or claim actions were performed.",

      reportCategory: category,

      reportingPeriod: `${days} days`,

      context: {
        generatedAt: reportData.generatedAt,
        overview: reportData.overview,
        scanTypes: reportData.scanTypes,
        dailyTrend: reportData.dailyTrend,
      },
    };

    await client.query("BEGIN");

    const reportResult = await client.query(
      `INSERT INTO security_reports (
         organization_id,
         generated_by,
         report_name,
         report_category,
         report_format,
         report_status,
         report_data
       )

       VALUES (
         $1,
         $2,
         $3,
         $4,
         $5,
         'AI Processing',
         $6::jsonb
       )

       RETURNING *`,
      [
        user.organization_id,
        user.id,
        name,
        category,
        format,
        JSON.stringify(reportData),
      ]
    );

    const report = reportResult.rows[0];

    const agentResult = await client.query(
      `INSERT INTO ai_agent_runs (
         user_id,
         organization_id,
         agent_key,
         task_type,
         status,
         task_input
       )

       VALUES (
         $1,
         $2,
         'soc_assistant',
         'security_report_analysis',
         'pending',
         $3::jsonb
       )

       RETURNING id, agent_key, task_type, status, created_at`,
      [
        user.id,
        user.organization_id,
        JSON.stringify(taskInput),
      ]
    );

    const agentRun = agentResult.rows[0];

    await client.query(
      `UPDATE security_reports
       SET ai_agent_run_id = $1
       WHERE id = $2`,
      [agentRun.id, report.id]
    );

    await client.query("COMMIT");

    notifyAgentQueue();

    return res.status(202).json({
      success: true,
      message:
        "Security report created. AI analysis has been added to the queue.",
      report: {
        ...report,
        ai_agent_run_id: agentRun.id,
        report_status: "AI Processing",
      },
      aiTask: agentRun,
    });

  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Report transaction rollback error:",
        rollbackError.message
      );
    }

    console.error("Generate Report Error:", error);

    const messages = {
      USER_NOT_FOUND: [404, "User not found."],
      ACCOUNT_INACTIVE: [403, "Your account is inactive."],
      SOC_ACCESS_REQUIRED: [403, "SOC team access required."],
      ORGANIZATION_NOT_CONFIGURED: [
        403,
        "Organization is not configured.",
      ],
    };

    const [status, message] =
      messages[error.message] || [
        500,
        "Unable to generate security report.",
      ];

    return res.status(status).json({
      success: false,
      message,
    });

  } finally {
    client.release();
  }
};
