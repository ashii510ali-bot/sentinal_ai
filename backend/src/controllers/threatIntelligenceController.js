
import pool from "../config/db.js";
import { isIP } from "node:net";
import { createAgentRun } from "./agents/agentControllerHelper.js";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

// ==========================================
// AUTHORIZATION
// ==========================================

const getSocMember = async (userId) => {
  const result = await pool.query(
    `SELECT id, role, organization_id, is_active
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (!result.rows.length) {
    throw new Error("User account not found.");
  }

  const user = result.rows[0];

  if (!user.is_active) {
    throw new Error("Your account is inactive.");
  }

  if (!SOC_ROLES.includes(user.role) || !user.organization_id) {
    throw new Error("SOC team access is required.");
  }

  return user;
};

const getErrorStatus = (error) => {
  if (
    error.message.includes("SOC team access") ||
    error.message.includes("inactive") ||
    error.message.includes("not found")
  ) {
    return 403;
  }

  return 500;
};

// ==========================================
// NORMALIZATION HELPERS
// ==========================================

const normalizeIndicatorType = (type) => {
  const value = String(type || "").trim().toLowerCase();

  // Keep compatibility with the existing frontend's "ip" value.
  if (value === "ip") return "ip_address";

  return value;
};

const getSeverity = (riskLevel) => {
  const value = String(riskLevel || "").toLowerCase();

  if (value === "critical") return "critical";
  if (value === "high") return "high";
  if (value === "medium") return "medium";
  if (value === "low" || value === "safe") return "low";

  return "unknown";
};

const getValidScore = (value) => {
  const score = Number(value);

  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isInteger(score) ||
    score < 0 ||
    score > 100
  ) {
    return null;
  }

  return score;
};

const getValidRiskLevel = (value) => {
  const risk = String(value || "").toLowerCase();

  const allowed = [
    "safe",
    "low",
    "medium",
    "high",
    "critical",
  ];

  return allowed.includes(risk) ? risk : "unknown";
};

// ==========================================
// IOC EXTRACTION
// ==========================================

const extractIndicators = (input) => {
  const text = String(input || "");
  const found = new Map();

  const addIndicator = (type, value, category) => {
    if (!value) return;

    const normalizedValue = String(value).trim();

    if (!normalizedValue) return;

    const key = `${type}:${normalizedValue.toLowerCase()}`;

    found.set(key, {
      type,
      value: normalizedValue,
      category,
    });
  };

  // 1. Extract HTTP/HTTPS URLs and their hosts.
  const urlRegex = /https?:\/\/[^\s"'<>]+/gi;
  const urls = text.match(urlRegex) || [];

  for (const rawUrl of urls) {
    try {
      const cleanUrl = rawUrl.replace(/[),.;\]}]+$/, "");
      const parsed = new URL(cleanUrl);

      addIndicator(
        "url",
        cleanUrl,
        "URL Indicator"
      );

      const hostname = parsed.hostname
        .toLowerCase()
        .replace(/^\[|\]$/g, "");

      if (isIP(hostname)) {
        addIndicator(
          "ip_address",
          hostname,
          "IP Address"
        );
      } else if (
        hostname &&
        hostname !== "localhost" &&
        hostname.includes(".")
      ) {
        addIndicator(
          "domain",
          hostname,
          "Domain Indicator"
        );
      }
    } catch {
      // Ignore invalid URLs.
    }
  }

  // 2. Extract standalone IPv4 and IPv6 addresses.
  const ipv4Regex =
    /(?:^|[^\d.])((?:\d{1,3}\.){3}\d{1,3})(?=$|[^\d.])/g;

  let ipMatch;

  while ((ipMatch = ipv4Regex.exec(text)) !== null) {
    const candidate = ipMatch[1];

    if (isIP(candidate) === 4) {
      addIndicator(
        "ip_address",
        candidate,
        "IP Address"
      );
    }
  }

  // 3. Extract domain names.
  const domainRegex =
    /(?:^|[^a-z0-9@_-])((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,})(?=$|[^a-z0-9.-])/gi;

  let domainMatch;

  while ((domainMatch = domainRegex.exec(text)) !== null) {
    const domain = domainMatch[1].toLowerCase();

    if (
      domain !== "localhost" &&
      !isIP(domain)
    ) {
      addIndicator(
        "domain",
        domain,
        "Domain Indicator"
      );
    }
  }

  // 4. Extract common file hash formats.
  const hashRegex = /\b(?:[a-f0-9]{32}|[a-f0-9]{40}|[a-f0-9]{64})\b/gi;

  const hashes = text.match(hashRegex) || [];

  for (const hash of hashes) {
    addIndicator(
      "file_hash",
      hash.toLowerCase(),
      "File Hash"
    );
  }

  return [...found.values()];
};

// ==========================================
// SYNC EMPLOYEE SCANS INTO THREAT INDICATORS
// ==========================================

const syncOrganizationIndicators = async (organizationId) => {
  const scans = await pool.query(
    `SELECT
       sh.id,
       sh.user_id,
       sh.scan_type,
       sh.scan_input,
       sh.risk_level,
       sh.risk_score,
       sh.findings,
       sh.scanned_at
     FROM scan_history sh
     INNER JOIN users u ON u.id = sh.user_id
     WHERE u.organization_id = $1
       AND sh.scan_input IS NOT NULL
     ORDER BY sh.scanned_at DESC
     LIMIT 500`,
    [organizationId]
  );

  for (const scan of scans.rows) {
    const indicators = extractIndicators(scan.scan_input);

    for (const indicator of indicators) {
      const severity = getSeverity(scan.risk_level);

      await pool.query(
        `INSERT INTO threat_indicators (
           organization_id,
           indicator_type,
           indicator_value,
           category,
           severity,
           source_type,
           source_name,
           description,
           related_scan_id,
           first_seen,
           last_seen
         )
         VALUES ($1,$2,$3,$4,$5,'user_scan',$6,$7,$8,$9,$9)
         ON CONFLICT (
           organization_id,
           indicator_type,
           indicator_value
         )
         DO UPDATE SET
           last_seen = GREATEST(
             threat_indicators.last_seen,
             EXCLUDED.last_seen
           ),
           related_scan_id = EXCLUDED.related_scan_id,
           severity = CASE
             WHEN EXCLUDED.severity = 'unknown'
             THEN threat_indicators.severity
             ELSE EXCLUDED.severity
           END,
           updated_at = CURRENT_TIMESTAMP`,
        [
          organizationId,
          indicator.type,
          indicator.value,
          indicator.category,
          severity,
          "User Security Scan",
          `Collected from ${scan.scan_type} security scan.`,
          scan.id,
          scan.scanned_at,
        ]
      );
    }
  }
};

// ==========================================
// SAVE COMPLETED AI ANALYSES INTO HISTORY
// ==========================================

const syncCompletedAnalyses = async (organizationId) => {
  // Save completed Threat Intelligence analysis results.
  await pool.query(
    `INSERT INTO threat_intelligence_history (
       organization_id,
       indicator_id,
       agent_run_id,
       analyzed_by,
       analysis_summary,
       risk_level,
       risk_score,
       confidence,
       review_required,
       findings,
       recommendations
     )
     SELECT
       ar.organization_id,
       ti.id,
       ar.id,
       ar.user_id,
       ar.task_result->>'summary',
       CASE
         WHEN LOWER(ar.task_result->>'riskLevel')
           IN ('safe','low','medium','high','critical')
         THEN LOWER(ar.task_result->>'riskLevel')
         ELSE 'unknown'
       END,
       CASE
         WHEN ar.task_result->>'riskScore' ~ '^[0-9]+$'
           AND (ar.task_result->>'riskScore')::integer
             BETWEEN 0 AND 100
         THEN (ar.task_result->>'riskScore')::integer
         ELSE NULL
       END,
       CASE
         WHEN ar.task_result->>'confidence' ~ '^[0-9]+$'
           AND (ar.task_result->>'confidence')::integer
             BETWEEN 0 AND 100
         THEN (ar.task_result->>'confidence')::integer
         ELSE NULL
       END,
       COALESCE(
         (ar.task_result->>'reviewRequired')::boolean,
         TRUE
       ),
       COALESCE(ar.task_result->'findings', '[]'::jsonb),
       COALESCE(ar.task_result->'recommendations', '[]'::jsonb)
     FROM ai_agent_runs ar
     INNER JOIN threat_indicators ti
       ON ti.id::text = ar.task_input->>'indicatorId'
      AND ti.organization_id = ar.organization_id
     WHERE ar.organization_id = $1
       AND ar.agent_key = 'threat_detection'
       AND ar.task_type = 'threat_intelligence_analysis'
       AND ar.status = 'completed'
       AND NOT EXISTS (
         SELECT 1
         FROM threat_intelligence_history tih
         WHERE tih.agent_run_id = ar.id
       )`,
    [organizationId]
  );

  // Synchronize the latest AI assessment with each indicator.
  const updateResult = await pool.query(
    `UPDATE threat_indicators ti
     SET
       severity = CASE
         WHEN latest.risk_level = 'safe' THEN 'low'
         WHEN latest.risk_level IN (
           'critical','high','medium','low'
         )
         THEN latest.risk_level
         ELSE ti.severity
       END,

       confidence = COALESCE(
         latest.confidence,
         ti.confidence
       ),

       latest_agent_run_id = COALESCE(
         latest.agent_run_id,
         ti.latest_agent_run_id
       ),

       status = CASE
         WHEN latest.review_required = TRUE
           AND ti.status = 'active'
         THEN 'under_review'
         ELSE ti.status
       END,

       updated_at = CURRENT_TIMESTAMP

     FROM (
       SELECT DISTINCT ON (indicator_id)
         tih.indicator_id,
         tih.agent_run_id,
         tih.risk_level,
         tih.risk_score,
         tih.confidence,
         tih.review_required
       FROM threat_intelligence_history tih
       WHERE tih.organization_id = $1
       ORDER BY
         indicator_id,
         tih.created_at DESC,
         tih.id DESC
     ) latest

     WHERE ti.id = latest.indicator_id
       AND ti.organization_id = $1`,
    [organizationId]
  );

  return updateResult.rowCount;
};

// ==========================================
// GET THREAT INTELLIGENCE INDICATORS
// GET /api/threat-intelligence
// ==========================================

export const getThreatIndicators = async (req, res) => {
  try {
    const user = await getSocMember(req.user.id);

    await syncOrganizationIndicators(user.organization_id);
    await syncCompletedAnalyses(user.organization_id);

    const {
      search = "",
      type = "all",
      severity = "all",
      status = "all",
      page = 1,
      limit = 10,
    } = req.query;

    const pageNumber = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (pageNumber - 1) * pageSize;

    const values = [user.organization_id];
    const conditions = ["ti.organization_id = $1"];

    if (String(search).trim()) {
      values.push(`%${String(search).trim()}%`);

      conditions.push(
        `(ti.indicator_value ILIKE $${values.length}
          OR ti.category ILIKE $${values.length}
          OR ti.source_name ILIKE $${values.length})`
      );
    }

    if (type !== "all") {
      values.push(normalizeIndicatorType(type));
      conditions.push(`ti.indicator_type = $${values.length}`);
    }

    if (severity !== "all") {
      values.push(severity);
      conditions.push(`ti.severity = $${values.length}`);
    }

    if (status !== "all") {
      values.push(status);
      conditions.push(`ti.status = $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::integer AS total
       FROM threat_indicators ti
       WHERE ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;

    const listValues = [...values, pageSize, offset];

    const result = await pool.query(
      `SELECT
         ti.*,

         (
           SELECT tih.analysis_summary
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS latest_analysis,

         (
           SELECT tih.risk_level
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS latest_ai_risk,

         (
           SELECT tih.risk_score
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS latest_ai_risk_score,

         (
           SELECT tih.confidence
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS latest_ai_confidence,

         (
           SELECT tih.review_required
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS latest_review_required,

         (
           SELECT tih.created_at
           FROM threat_intelligence_history tih
           WHERE tih.indicator_id = ti.id
           ORDER BY tih.created_at DESC
           LIMIT 1
         ) AS last_analyzed_at

       FROM threat_indicators ti
       WHERE ${whereClause}
       ORDER BY ti.last_seen DESC
       LIMIT $${listValues.length - 1}
       OFFSET $${listValues.length}`,
      listValues
    );

    const summaryResult = await pool.query(
      `SELECT
         COUNT(*)::integer AS total,

         COUNT(*) FILTER (
           WHERE severity = 'critical'
         )::integer AS critical,

         COUNT(*) FILTER (
           WHERE status = 'active'
         )::integer AS active,

         COUNT(*) FILTER (
           WHERE status = 'reviewed'
         )::integer AS reviewed,

         COUNT(*) FILTER (
           WHERE indicator_type = 'ip_address'
         )::integer AS ip_count,

         COUNT(*) FILTER (
           WHERE indicator_type = 'domain'
         )::integer AS domain_count,

         COUNT(*) FILTER (
           WHERE indicator_type = 'url'
         )::integer AS url_count,

         COUNT(*) FILTER (
           WHERE indicator_type = 'file_hash'
         )::integer AS hash_count

       FROM threat_indicators
       WHERE organization_id = $1`,
      [user.organization_id]
    );

    return res.json({
      success: true,
      indicators: result.rows,
      summary: summaryResult.rows[0],
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
      feeds: {
        externalFeedsConnected: false,
        message: "No external threat intelligence feeds are configured.",
      },
    });
  } catch (error) {
    console.error("Get Threat Indicators Error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Unable to load threat indicators.",
    });
  }
};

// ==========================================
// GET SINGLE INDICATOR
// GET /api/threat-intelligence/:id
// ==========================================

export const getThreatIndicatorById = async (req, res) => {
  try {
    const user = await getSocMember(req.user.id);

    await syncCompletedAnalyses(user.organization_id);

    const result = await pool.query(
      `SELECT *
       FROM threat_indicators
       WHERE id = $1
         AND organization_id = $2`,
      [req.params.id, user.organization_id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Threat indicator not found.",
      });
    }

    const history = await pool.query(
      `SELECT
         tih.*,
         ar.status AS agent_status,
         ar.model,
         ar.execution_time_ms
       FROM threat_intelligence_history tih
       LEFT JOIN ai_agent_runs ar
         ON ar.id = tih.agent_run_id
       WHERE tih.indicator_id = $1
         AND tih.organization_id = $2
       ORDER BY tih.created_at DESC`,
      [req.params.id, user.organization_id]
    );

    return res.json({
      success: true,
      indicator: result.rows[0],
      history: history.rows,
    });
  } catch (error) {
    console.error("Get Threat Indicator Details Error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Unable to load indicator details.",
    });
  }
};

// ==========================================
// ADD INDICATOR MANUALLY
// POST /api/threat-intelligence
// ==========================================

export const createThreatIndicator = async (req, res) => {
  try {
    const user = await getSocMember(req.user.id);

    const {
      indicatorType,
      indicatorValue,
      category = "Manually Added",
      description = "",
      source = "SOC Analyst",
    } = req.body;

    const normalizedType = normalizeIndicatorType(indicatorType);

    const allowedTypes = [
      "ip_address",
      "domain",
      "url",
      "file_hash",
    ];

    if (
      !allowedTypes.includes(normalizedType) ||
      typeof indicatorValue !== "string" ||
      !indicatorValue.trim() ||
      indicatorValue.trim().length > 2048
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid indicator type and value.",
      });
    }

    const value = indicatorValue.trim();

    // Validate the supplied indicator according to its type.
    if (normalizedType === "ip_address" && !isIP(value)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid IPv4 or IPv6 address.",
      });
    }

    if (normalizedType === "domain") {
      const domainRegex =
        /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

      if (!domainRegex.test(value)) {
        return res.status(400).json({
          success: false,
          message: "Provide a valid domain name.",
        });
      }
    }

    if (normalizedType === "url") {
      try {
        const parsed = new URL(value);

        if (!["http:", "https:"].includes(parsed.protocol)) {
          throw new Error("Invalid URL protocol.");
        }
      } catch {
        return res.status(400).json({
          success: false,
          message: "Provide a valid HTTP or HTTPS URL.",
        });
      }
    }

    if (
      normalizedType === "file_hash" &&
      !/^(?:[a-f0-9]{32}|[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value)
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid MD5, SHA1 or SHA256 hash.",
      });
    }

    const result = await pool.query(
      `INSERT INTO threat_indicators (
         organization_id,
         indicator_type,
         indicator_value,
         category,
         source_type,
         source_name,
         description,
         created_by
       )
       VALUES ($1,$2,$3,$4,'manual',$5,$6,$7)

       ON CONFLICT (
         organization_id,
         indicator_type,
         indicator_value
       )
       DO UPDATE SET
         last_seen = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP

       RETURNING *`,
      [
        user.organization_id,
        normalizedType,
        value,
        category,
        source,
        description,
        user.id,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Threat indicator saved.",
      indicator: result.rows[0],
    });
  } catch (error) {
    console.error("Create Threat Indicator Error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Unable to create indicator.",
    });
  }
};

// ==========================================
// MARK INDICATOR AS REVIEWED
// PATCH /api/threat-intelligence/:id/review
// ==========================================

export const markThreatIndicatorReviewed = async (req, res) => {
  try {
    const user = await getSocMember(req.user.id);

    const result = await pool.query(
      `UPDATE threat_indicators
       SET
         status = 'reviewed',
         reviewed_by = $3,
         reviewed_at = CURRENT_TIMESTAMP,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
         AND organization_id = $2
       RETURNING *`,
      [
        req.params.id,
        user.organization_id,
        user.id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Threat indicator not found.",
      });
    }

    return res.json({
      success: true,
      message: "Indicator marked as reviewed.",
      indicator: result.rows[0],
    });
  } catch (error) {
    console.error("Review Threat Indicator Error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Unable to update indicator.",
    });
  }
};

// ==========================================
// RUN AI THREAT INTELLIGENCE ANALYSIS
// POST /api/threat-intelligence/:id/analyze
// ==========================================

export const runThreatIntelligenceAnalysis = async (req, res) => {
  try {
    const user = await getSocMember(req.user.id);

    const result = await pool.query(
      `SELECT *
       FROM threat_indicators
       WHERE id = $1
         AND organization_id = $2`,
      [req.params.id, user.organization_id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Threat indicator not found.",
      });
    }

    const indicator = result.rows[0];

    req.body = {
      taskType: "threat_intelligence_analysis",

      taskInput: {
        indicatorId: indicator.id,
        indicatorType: indicator.indicator_type,
        indicatorValue: indicator.indicator_value,
        category: indicator.category,
        currentSeverity: indicator.severity,
        currentConfidence: indicator.confidence,
        source: indicator.source_name,
        sourceType: indicator.source_type,
        description: indicator.description,
        firstSeen: indicator.first_seen,
        lastSeen: indicator.last_seen,

        instructions: [
          "Analyze this indicator using only the supplied evidence.",
          "Explain possible malicious behavior.",
          "Assess risk and confidence separately.",
          "Identify missing evidence.",
          "Provide investigation recommendations.",
          "Do not claim the indicator is malicious without sufficient evidence.",
          "Do not claim to block or remove the indicator.",
          "Do not invent DNS, WHOIS, SSL, reputation, redirect or external feed results.",
          "If external reputation evidence is unavailable, explicitly state that it is unverified.",
          "Return riskScore as an integer from 0 to 100.",
          "Return riskLevel using safe, low, medium, high or critical.",
          "Return confidence as an integer from 0 to 100.",
          "Return reviewRequired as a boolean.",
        ],
      },
    };

    return createAgentRun(
      req,
      res,
      "threat_detection",
      "threat_intelligence_analysis"
    );
  } catch (error) {
    console.error("Run Threat Intelligence Analysis Error:", error);

    return res.status(getErrorStatus(error)).json({
      success: false,
      message: error.message || "Unable to start AI analysis.",
    });
  }
};
