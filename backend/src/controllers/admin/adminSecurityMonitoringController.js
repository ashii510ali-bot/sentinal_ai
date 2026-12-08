
import pool from "../../config/db.js";

const PAGE_MAX = 100;

const getOrganizationId = (req, res) => {
  const organizationId = req.admin?.organization_id;

  if (!organizationId) {
    res.status(403).json({
      success: false,
      message: "Admin account is not assigned to an organization.",
    });
    return null;
  }

  return organizationId;
};

// --------------------------------------------------
// Admin Security Monitoring Overview
// --------------------------------------------------

export const getSecurityMonitoringOverview = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const [scanStats, alertStats, recentAlerts, recentScans] =
      await Promise.all([
        pool.query(
          `SELECT
             COUNT(*) AS total_scans,
             COUNT(*) FILTER (WHERE sh.risk_level = 'safe') AS safe_scans,
             COUNT(*) FILTER (WHERE sh.risk_level = 'low') AS low_risk_scans,
             COUNT(*) FILTER (WHERE sh.risk_level = 'medium') AS medium_risk_scans,
             COUNT(*) FILTER (WHERE sh.risk_level = 'high') AS high_risk_scans,
             COUNT(*) FILTER (WHERE sh.risk_level = 'critical') AS critical_scans,
             COUNT(*) FILTER (
               WHERE sh.risk_level IN ('medium', 'high', 'critical')
             ) AS threats_found
           FROM scan_history sh
           INNER JOIN users u ON u.id = sh.user_id
           WHERE u.organization_id = $1`,
          [organizationId]
        ),

        pool.query(
          `SELECT
             COUNT(*) AS total_alerts,
             COUNT(*) FILTER (
               WHERE sa.severity = 'critical'
             ) AS critical_alerts,
             COUNT(*) FILTER (
               WHERE sa.severity = 'high'
             ) AS high_alerts,
             COUNT(*) FILTER (
               WHERE sa.severity = 'medium'
             ) AS medium_alerts,
             COUNT(*) FILTER (
               WHERE sa.severity = 'low'
             ) AS low_alerts,
             COUNT(*) FILTER (
               WHERE sa.status = 'active'
             ) AS active_alerts,
             COUNT(*) FILTER (
               WHERE sa.status = 'resolved'
             ) AS resolved_alerts,
             COUNT(*) FILTER (
               WHERE sa.is_read = FALSE
             ) AS unread_alerts
           FROM security_alerts sa
           INNER JOIN users u ON u.id = sa.user_id
           WHERE u.organization_id = $1`,
          [organizationId]
        ),

        pool.query(
          `SELECT
             sa.id,
             sa.related_scan_id,
             sa.alert_type,
             sa.title,
             sa.description,
             sa.severity,
             sa.is_read,
             sa.status,
             sa.created_at,
             u.full_name AS user_name,
             u.email AS user_email
           FROM security_alerts sa
           INNER JOIN users u ON u.id = sa.user_id
           WHERE u.organization_id = $1
           ORDER BY sa.created_at DESC
           LIMIT 5`,
          [organizationId]
        ),

        pool.query(
          `SELECT
             sh.id,
             sh.scan_type,
             sh.risk_level,
             sh.risk_score,
             sh.scan_status,
             sh.scanned_at,
             u.full_name AS user_name,
             u.email AS user_email
           FROM scan_history sh
           INNER JOIN users u ON u.id = sh.user_id
           WHERE u.organization_id = $1
           ORDER BY sh.scanned_at DESC
           LIMIT 5`,
          [organizationId]
        ),
      ]);

    return res.status(200).json({
      success: true,
      data: {
        scans: scanStats.rows[0],
        alerts: alertStats.rows[0],
        recentAlerts: recentAlerts.rows,
        recentScans: recentScans.rows,
      },
    });
  } catch (error) {
    console.error("Admin Security Overview Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve security monitoring overview.",
    });
  }
};

// --------------------------------------------------
// Organization-wide Security Alerts
// --------------------------------------------------

export const getAdminSecurityAlerts = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      PAGE_MAX
    );
    const offset = (page - 1) * limit;

    const severity = (req.query.severity || "").toLowerCase();
    const status = (req.query.status || "").toLowerCase();
    const filter = (req.query.filter || "").toLowerCase();
    const search = (req.query.search || "").trim();

    const conditions = ["u.organization_id = $1"];
    const values = [organizationId];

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

    if (filter === "unread") {
      conditions.push("sa.is_read = FALSE");
    } else if (filter && filter !== "all") {
      return res.status(400).json({
        success: false,
        message: "Invalid alert filter.",
      });
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(sa.title ILIKE $${values.length}
          OR sa.description ILIKE $${values.length}
          OR u.full_name ILIKE $${values.length}
          OR u.email ILIKE $${values.length})`
      );
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM security_alerts sa
       INNER JOIN users u ON u.id = sa.user_id
       ${whereClause}`,
      values
    );

    const totalRecords = Number(countResult.rows[0].total);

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
         u.id AS user_id,
         u.full_name AS user_name,
         u.email AS user_email
       FROM security_alerts sa
       INNER JOIN users u ON u.id = sa.user_id
       ${whereClause}
       ORDER BY sa.created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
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
    console.error("Admin Security Alerts Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve organization security alerts.",
    });
  }
};

// --------------------------------------------------
// Organization-wide Scan History
// --------------------------------------------------

export const getAdminScanHistory = async (req, res) => {
  try {
    const organizationId = getOrganizationId(req, res);
    if (!organizationId) return;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      PAGE_MAX
    );
    const offset = (page - 1) * limit;

    const search = (req.query.search || "").trim();
    const scanType = (req.query.scanType || "").toLowerCase();
    const riskLevel = (req.query.riskLevel || "").toLowerCase();

    const conditions = ["u.organization_id = $1"];
    const values = [organizationId];

    if (scanType) {
      if (!["url", "email", "message"].includes(scanType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid scan type filter.",
        });
      }

      values.push(scanType);
      conditions.push(`sh.scan_type = $${values.length}`);
    }

    if (riskLevel) {
      if (
        !["safe", "low", "medium", "high", "critical"].includes(riskLevel)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid risk level filter.",
        });
      }

      values.push(riskLevel);
      conditions.push(`sh.risk_level = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      conditions.push(
        `(sh.scan_input ILIKE $${values.length}
          OR u.full_name ILIKE $${values.length}
          OR u.email ILIKE $${values.length})`
      );
    }

    const whereClause = `WHERE ${conditions.join(" AND ")}`;

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM scan_history sh
       INNER JOIN users u ON u.id = sh.user_id
       ${whereClause}`,
      values
    );

    const totalRecords = Number(countResult.rows[0].total);

    const scansResult = await pool.query(
      `SELECT
         sh.id,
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
         u.id AS user_id,
         u.full_name AS user_name,
         u.email AS user_email
       FROM scan_history sh
       INNER JOIN users u ON u.id = sh.user_id
       ${whereClause}
       ORDER BY sh.scanned_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.status(200).json({
      success: true,
      scans: scansResult.rows,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages: Math.ceil(totalRecords / limit),
      },
    });
  } catch (error) {
    console.error("Admin Scan History Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve organization scan history.",
    });
  }
};
