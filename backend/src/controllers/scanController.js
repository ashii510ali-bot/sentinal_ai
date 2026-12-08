
import pool from "../config/db.js";
import getSenderAnalysis from "../utils/emailAnalyzer.js";
import analyzeEmailHeaders from "../utils/emailHeaderAnalyzer.js";
import { notifyAgentQueue } from "../services/agentQueue.js";

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const MAX_SCAN_LENGTH = 10000;
const MAX_EMAIL_HEADERS_LENGTH = 50000;

const BRAND_DOMAINS = {
  microsoft: "microsoft.com",
  google: "google.com",
  apple: "apple.com",
  amazon: "amazon.com",
  paypal: "paypal.com",
  facebook: "facebook.com",
  instagram: "instagram.com",
  netflix: "netflix.com",
  linkedin: "linkedin.com",
  dropbox: "dropbox.com",
  adobe: "adobe.com",
  docusign: "docusign.com",
};

// --------------------------------------------------
// Queue an AI agent for a user scan
// --------------------------------------------------

const queueScanAgent = async ({
  userId,
  organizationId,
  agentKey,
  taskType,
  taskInput,
  scanId,
  alertId = null,
}) => {
  try {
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
      VALUES ($1, $2, $3, $4, 'pending', $5::jsonb, $6, $7)
      RETURNING id, agent_key, task_type, status`,
      [
        userId,
        organizationId,
        agentKey,
        taskType,
        JSON.stringify(taskInput),
        scanId,
        alertId,
      ]
    );

    return result.rows[0];
  } catch (error) {
    console.error(
      `Unable to queue ${agentKey}:`,
      error.message
    );

    return null;
  }
};

// --------------------------------------------------
// URL validation
// --------------------------------------------------

const isValidHttpUrl = (value) => {
  try {
    const url = new URL(value);

    return (
      url.protocol === "http:" ||
      url.protocol === "https:"
    );
  } catch {
    return false;
  }
};

// --------------------------------------------------
// URL extraction from email/message
// --------------------------------------------------

const extractUrls = (value) => {
  const matches =
    value.match(/https?:\/\/[^\s<>"']+/gi) || [];

  return [
    ...new Set(
      matches
        .map((item) =>
          item.replace(/[),.;!?]+$/g, "")
        )
        .filter(isValidHttpUrl)
    ),
  ].slice(0, 20);
};

// --------------------------------------------------
// Rule-based URL analysis
// --------------------------------------------------

const checkURL = (value) => {
  const findings = [];
  let score = 0;

  const url = new URL(value);
  const hostname = url.hostname.toLowerCase();

  const usesIpAddress =
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);

  const isShortenedUrl =
    /bit\.ly|tinyurl\.com|t\.co|is\.gd|cutt\.ly/i.test(
      hostname
    );

  if (url.protocol === "http:") {
    score += 20;

    findings.push(
      "Website is not using HTTPS."
    );
  }

  if (usesIpAddress) {
    score += 30;

    findings.push(
      "Website uses an IP address instead of a domain name."
    );
  }

  if (hostname.includes("xn--")) {
    score += 30;

    findings.push(
      "Domain contains an internationalized/punycode name."
    );
  }

  if (isShortenedUrl) {
    score += 20;

    findings.push(
      "URL uses a shortened link."
    );
  }

  if (
    /login|verify|account|password|bank|secure|update/i.test(
      url.pathname + url.search
    )
  ) {
    score += 15;

    findings.push(
      "URL contains words commonly used in phishing links."
    );
  }

  if (hostname.length > 45) {
    score += 10;

    findings.push(
      "Website domain name is unusually long."
    );
  }

  return {
    score: Math.min(score, 100),
    findings,

    urlAnalysis: {
      hostname,
      protocol: url.protocol,
      pathname: url.pathname,
      usesHttps: url.protocol === "https:",
      usesIpAddress,
      isShortenedUrl,
    },
  };
};

// --------------------------------------------------
// Brand impersonation detection
// --------------------------------------------------

const detectBrandImpersonation = ({
  message,
  hostname,
}) => {
  const findings = [];
  const text = String(message || "").toLowerCase();
  const host = String(hostname || "").toLowerCase();

  for (const [brand, officialDomain] of Object.entries(
    BRAND_DOMAINS
  )) {
    const brandMentioned = new RegExp(
      `\\b${brand}\\b`,
      "i"
    ).test(text);

    const brandInHostname = host
      .split(".")
      .some((part) => part.includes(brand));

    if (!brandMentioned || !brandInHostname) {
      continue;
    }

    const isOfficialDomain =
      host === officialDomain ||
      host.endsWith(`.${officialDomain}`);

    if (!isOfficialDomain) {
      findings.push(
        `Possible ${brand} brand impersonation: the message mentions ${brand}, but the link uses ${host} instead of its official domain.`
      );
    }
  }

  return {
    detected: findings.length > 0,
    findings,
    score: findings.length > 0 ? 20 : 0,
  };
};

// --------------------------------------------------
// Analyze URLs embedded in email/message
// --------------------------------------------------

const analyzeEmbeddedUrls = (value) => {
  const urls = extractUrls(value);

  if (urls.length === 0) {
    return {
      score: 0,
      findings: [],
      urlAnalysis: {
        urls: [],
        totalUrls: 0,
        maximumUrlScore: 0,
      },
    };
  }

  const allFindings = [];
  const urlDetails = [];

  let maximumUrlScore = 0;

  for (const item of urls) {
    try {
      const analysis = checkURL(item);
      const hostname = analysis.urlAnalysis.hostname;

      const brandResult = detectBrandImpersonation({
        message: value,
        hostname,
      });

      const combinedUrlScore = Math.min(
        analysis.score + brandResult.score,
        100
      );

      maximumUrlScore = Math.max(
        maximumUrlScore,
        combinedUrlScore
      );

      allFindings.push(
        ...analysis.findings,
        ...brandResult.findings
      );

      urlDetails.push({
        url: item,
        hostname,
        score: combinedUrlScore,
        ...analysis.urlAnalysis,
        brandImpersonation: brandResult.detected,
        brandFindings: brandResult.findings,
      });
    } catch (error) {
      console.error(
        "Embedded URL Analysis Error:",
        error.message
      );
    }
  }

  return {
    score: maximumUrlScore,

    findings: [...new Set(allFindings)],

    urlAnalysis: {
      urls: urlDetails,
      totalUrls: urlDetails.length,
      maximumUrlScore,
    },
  };
};

// --------------------------------------------------
// Explicit credential request detection
// --------------------------------------------------

const detectCredentialRequest = (value) => {
  const sentences = String(value || "")
    .split(/[.!?\n]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const findings = [];
  const evidence = [];

  // Updated: detects "reply to this email with your password"
  // and "respond to this message with your OTP".
  const requestPattern =
    /\b(send|share|provide|submit|enter|tell us|confirm|give us|forward|type in|supply)\b|\b(reply|respond)\b.{0,60}\b(with|including)\b/i;

  const credentialPattern =
    /\b(password|passcode|otp|one[\s-]?time password|verification code|security code|recovery code|backup code|login credentials|banking credentials)\b/i;

  const financialCredentialPattern =
    /\b(credit card number|debit card number|card details|bank account number|cvv|cvc|pin number)\b/i;

  const negativePattern =
    /\b(never|don't|do not|dont|must not|should not|shouldn't|will never|never share|never send|never provide|never disclose)\b/i;

  for (const sentence of sentences) {
    const asksForCredentials =
      requestPattern.test(sentence) &&
      (
        credentialPattern.test(sentence) ||
        financialCredentialPattern.test(sentence)
      );

    if (!asksForCredentials) {
      continue;
    }

    // Avoid treating security warnings as credential theft.
    if (negativePattern.test(sentence)) {
      continue;
    }

    evidence.push(sentence);

    if (financialCredentialPattern.test(sentence)) {
      findings.push(
        "Message appears to request sensitive banking or payment card information."
      );
    } else {
      findings.push(
        "Message appears to request passwords, OTPs, verification codes or other login credentials."
      );
    }
  }

  return {
    detected: evidence.length > 0,
    evidence,
    findings: [...new Set(findings)],
    score: evidence.length > 0 ? 30 : 0,
  };
};

// --------------------------------------------------
// Rule-based email/message analysis
// --------------------------------------------------

const checkText = (value) => {
  const findings = [];
  let score = 0;

  const text = String(value || "");

  const credentialResult =
    detectCredentialRequest(text);

  if (credentialResult.detected) {
    score += credentialResult.score;

    findings.push(
      ...credentialResult.findings
    );
  }

  if (
    /\burgent\b|\bimmediately\b|\bact now\b|\baccount suspended\b|\blimited time\b|\bwithin 24 hours\b|\bwill be suspended\b|\bpermanently blocked\b/i.test(
      text
    )
  ) {
    score += 15;

    findings.push(
      "Message uses urgent or threatening language."
    );
  }

  if (
    /\b(send money|payment required|claim your prize|you have won|free reward|claim reward)\b/i.test(
      text
    )
  ) {
    score += 20;

    findings.push(
      "Message contains suspicious financial or reward claims."
    );
  }

  if (
    /\b(verify your account|confirm your identity|account verification|security verification)\b/i.test(
      text
    )
  ) {
    score += 8;

    findings.push(
      "Message requests account or identity verification."
    );
  }

  return {
    score: Math.min(score, 100),
    findings: [...new Set(findings)],
    credentialAnalysis: credentialResult,
  };
};

// --------------------------------------------------
// Consistent risk thresholds
// --------------------------------------------------

const getRiskLevel = (score) => {
  if (score >= 80) return "critical";
  if (score >= 55) return "high";
  if (score >= 35) return "medium";
  if (score >= 15) return "low";

  return "safe";
};

// --------------------------------------------------
// Create a new security scan
// --------------------------------------------------

export const createScan = async (req, res) => {
  try {
    const {
      scanType,
      scanInput,
      senderEmail,
      emailHeaders,
    } = req.body;

    if (!["url", "email", "message"].includes(scanType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid scan type.",
      });
    }

    if (
      typeof scanInput !== "string" ||
      !scanInput.trim() ||
      scanInput.length > MAX_SCAN_LENGTH
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter valid scan content (maximum 10,000 characters).",
      });
    }

    if (
      emailHeaders !== undefined &&
      (
        typeof emailHeaders !== "string" ||
        emailHeaders.length > MAX_EMAIL_HEADERS_LENGTH
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Email headers must be text and under 50,000 characters.",
      });
    }

    if (
      senderEmail !== undefined &&
      typeof senderEmail !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Sender email must be text.",
      });
    }

    const input = scanInput.trim();

    if (
      scanType === "url" &&
      !isValidHttpUrl(input)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter a valid HTTP or HTTPS URL.",
      });
    }

    let result = {
      score: 0,
      findings: [],
    };

    let senderResult = null;
    let headerResult = null;
    let urlResult = null;
    let textResult = null;

    // 1. Initial rule-based analysis

    if (scanType === "url") {
      urlResult = checkURL(input);

      result.score = urlResult.score;

      result.findings.push(
        ...urlResult.findings
      );
    } else {
      textResult = checkText(input);

      urlResult = analyzeEmbeddedUrls(input);

      result.score =
        textResult.score + urlResult.score;

      result.findings.push(
        ...textResult.findings,
        ...urlResult.findings
      );
    }

    // 2. Additional email checks

    if (scanType === "email") {
      senderResult = getSenderAnalysis(
        senderEmail || ""
      );

      headerResult = analyzeEmailHeaders(
        emailHeaders || ""
      );

      result.score +=
        (Number(senderResult.score) || 0) +
        (Number(headerResult.score) || 0);

      result.findings.push(
        ...(senderResult.findings || []),
        ...(headerResult.findings || [])
      );
    }

    result.score = Math.min(
      Math.max(Number(result.score) || 0, 0),
      100
    );

    result.findings = [
      ...new Set(result.findings),
    ];

    const riskLevel = getRiskLevel(
      result.score
    );

    // 3. Get user's organization

    const userResult = await pool.query(
      `SELECT
        id,
        organization_id,
        is_active
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (!userResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    const organizationId =
      user.organization_id || null;

    // 4. Save initial rule-based scan

    const savedScan = await pool.query(
      `INSERT INTO scan_history (
        user_id,
        scan_type,
        scan_input,
        risk_level,
        risk_score,
        scan_status,
        findings,
        sender_email,
        sender_domain,
        email_headers,
        authentication_results,
        url_analysis
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7::jsonb, $8, $9, $10,
        $11::jsonb, $12::jsonb
      )
      RETURNING
        id,
        scan_type,
        risk_level,
        risk_score,
        scan_status,
        findings,
        sender_email,
        sender_domain,
        authentication_results,
        url_analysis,
        scanned_at`,
      [
        req.user.id,
        scanType,
        input,
        riskLevel,
        result.score,
        "completed",
        JSON.stringify(result.findings),
        senderResult?.senderEmail || null,
        senderResult?.senderDomain || null,
        scanType === "email"
          ? emailHeaders || null
          : null,
        JSON.stringify(
          headerResult?.authentication || {}
        ),
        JSON.stringify(
          urlResult?.urlAnalysis || {}
        ),
      ]
    );

    const scan = savedScan.rows[0];
    const scanId = scan.id;

    // 5. Create initial security alert if needed

    let createdAlert = null;

    if (
      ["medium", "high", "critical"].includes(
        riskLevel
      )
    ) {
      const alertTypes = {
        url: "suspicious_url",
        email: "suspicious_email",
        message: "suspicious_message",
      };

      const alertType = alertTypes[scanType];

      const title = `${
        riskLevel.toUpperCase()
      } Security Alert: Suspicious ${
        scanType.charAt(0).toUpperCase() +
        scanType.slice(1)
      }`;

      const description =
        result.findings.length > 0
          ? result.findings.join(" ")
          : "Suspicious activity was detected during your security scan.";

      try {
        const alertResult = await pool.query(
          `INSERT INTO security_alerts (
            user_id,
            related_scan_id,
            alert_type,
            title,
            description,
            severity
          )
          VALUES ($1, $2, $3, $4, $5, $6)
          RETURNING *`,
          [
            req.user.id,
            scanId,
            alertType,
            title,
            description,
            riskLevel,
          ]
        );

        createdAlert = alertResult.rows[0];
      } catch (alertError) {
        console.error(
          "Security Alert Creation Error:",
          alertError.message
        );
      }
    }

    // 6. Prepare complete AI task evidence

    const agentTaskInput = {
      scanId,
      scanType,

      // Preserve the complete original content.
      scanInput: input,
      scanInputTruncated: false,

      senderEmail: senderEmail || null,

      emailHeaders:
        scanType === "email"
          ? emailHeaders || ""
          : null,

      riskLevel,
      riskScore: result.score,

      ruleBasedAnalysis: {
        score: result.score,
        riskLevel,
        findings: result.findings.slice(0, 30),
      },

      findings: result.findings.slice(0, 30),

      credentialAnalysis:
        textResult?.credentialAnalysis || null,

      senderAnalysis: senderResult
        ? {
            valid: senderResult.valid,
            status: senderResult.status || null,
            senderEmail: senderResult.senderEmail,
            senderDomain: senderResult.senderDomain,
            score: senderResult.score,
            reviewRequired:
              Boolean(senderResult.reviewRequired),
            findings: senderResult.findings || [],
          }
        : null,

      headerAnalysis: headerResult
        ? {
            authentication:
              headerResult.authentication || {},
            score: headerResult.score,
            reviewRequired:
              Boolean(headerResult.reviewRequired),
            findings: headerResult.findings || [],
            verified: headerResult.verified,
          }
        : null,

      urlAnalysis:
        urlResult?.urlAnalysis || null,

      alert: createdAlert
        ? {
            id: createdAlert.id,
            title: createdAlert.title,
            description: createdAlert.description,
            severity: createdAlert.severity,
          }
        : null,
    };

    // 7. Queue relevant AI agents

    const agentsQueued = [];

    if (scanType === "url") {
      const run = await queueScanAgent({
        userId: req.user.id,
        organizationId,
        agentKey: "threat_detection",
        taskType: "url_threat_analysis",
        taskInput: agentTaskInput,
        scanId,
      });

      if (run) {
        agentsQueued.push(run);
      }
    }

    if (
      scanType === "email" ||
      scanType === "message"
    ) {
      const run = await queueScanAgent({
        userId: req.user.id,
        organizationId,
        agentKey: "phishing_detection",
        taskType: "phishing_analysis",
        taskInput: agentTaskInput,
        scanId,
        alertId: createdAlert?.id || null,
      });

      if (run) {
        agentsQueued.push(run);
      }
    }

    if (
      createdAlert &&
      ["medium", "high", "critical"].includes(
        riskLevel
      )
    ) {
      const run = await queueScanAgent({
        userId: req.user.id,
        organizationId,
        agentKey: "incident_response",
        taskType: "incident_assessment",

        taskInput: {
          scanId,
          scanType,
          riskLevel,
          riskScore: result.score,
          findings: result.findings.slice(0, 10),

          alertId: createdAlert.id,
          alertTitle: createdAlert.title,
          alertDescription: createdAlert.description,
        },

        scanId,
        alertId: createdAlert.id,
      });

      if (run) {
        agentsQueued.push(run);
      }
    }

    if (agentsQueued.length > 0) {
      notifyAgentQueue();
    }

    // 8. Return initial scan result

    return res.status(201).json({
      success: true,

      message: "Security scan completed successfully.",

      analysisMethod:
        "Initial rule-based analysis with background AI verification",

      scan: {
        ...scan,

        senderAnalysis: senderResult,
        headerAnalysis: headerResult,

        urlAnalysis:
          urlResult?.urlAnalysis || null,

        credentialAnalysis:
          textResult?.credentialAnalysis || null,

        alert: createdAlert,

        aiAnalysis: null,
        finalAssessment: null,

        aiStatus:
          agentsQueued.length > 0
            ? "pending"
            : "not_required",

        agentsQueued,
      },
    });
  } catch (error) {
    console.error(
      "Security Scan Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to complete security scan.",
    });
  }
};

// --------------------------------------------------
// Get logged-in user's scan history
// --------------------------------------------------

export const getScanHistory = async (req, res) => {
  try {
    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(
        parseInt(req.query.limit, 10) || 20,
        1
      ),
      100
    );

    const offset = (page - 1) * limit;

    const search = (
      req.query.search || ""
    ).trim();

    const scanType = (
      req.query.scanType || ""
    ).toLowerCase();

    const riskLevel = (
      req.query.riskLevel || ""
    ).toLowerCase();

    const conditions = ["s.user_id = $1"];
    const values = [req.user.id];

    if (search) {
      values.push(`%${search}%`);

      conditions.push(
        `s.scan_input ILIKE $${values.length}`
      );
    }

    if (scanType) {
      if (
        !["url", "email", "message"].includes(scanType)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid scan type filter.",
        });
      }

      values.push(scanType);

      conditions.push(
        `s.scan_type = $${values.length}`
      );
    }

    if (riskLevel) {
      if (
        ![
          "safe",
          "low",
          "medium",
          "high",
          "critical",
        ].includes(riskLevel)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid risk level filter.",
        });
      }

      values.push(riskLevel);

      conditions.push(
        `s.risk_level = $${values.length}`
      );
    }

    const whereClause = `
      WHERE ${conditions.join(" AND ")}
    `;

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM scan_history s
       ${whereClause}`,
      values
    );

    const totalRecords = Number(
      countResult.rows[0].total
    );

    const historyResult = await pool.query(
      `SELECT
        s.id,
        s.scan_type,
        s.scan_input,
        s.risk_level,
        s.risk_score,
        s.scan_status,
        s.findings,
        s.sender_email,
        s.sender_domain,
        s.authentication_results,
        s.url_analysis,
        s.scanned_at,

        ai.status AS ai_status,
        ai.task_result AS ai_analysis,
        ai.error_message AS ai_error

       FROM scan_history s

       LEFT JOIN LATERAL (
         SELECT
           ar.status,
           ar.task_result,
           ar.error_message
         FROM ai_agent_runs ar
         WHERE ar.related_scan_id = s.id
           AND ar.agent_key = CASE
             WHEN s.scan_type IN ('email', 'message')
               THEN 'phishing_detection'
             ELSE 'threat_detection'
           END
         ORDER BY ar.created_at DESC
         LIMIT 1
       ) ai ON TRUE

       ${whereClause}

       ORDER BY s.scanned_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.status(200).json({
      success: true,

      message:
        "Scan history retrieved successfully.",

      scans: historyResult.rows,

      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages: Math.ceil(
          totalRecords / limit
        ),
      },
    });
  } catch (error) {
    console.error(
      "Get Scan History Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve scan history.",
    });
  }
};

// --------------------------------------------------
// Get User Dashboard statistics
// --------------------------------------------------

export const getDashboardStats = async (req, res) => {
  try {
    const statsResult = await pool.query(
      `SELECT
        COUNT(*) AS total_scans,

        COUNT(*) FILTER (
          WHERE risk_level = 'safe'
        ) AS safe_results,

        COUNT(*) FILTER (
          WHERE risk_level IN (
            'medium',
            'high',
            'critical'
          )
        ) AS threats_found,

        COUNT(*) FILTER (
          WHERE risk_level = 'low'
        ) AS low_risk_scans

       FROM scan_history
       WHERE user_id = $1`,
      [req.user.id]
    );

    const row = statsResult.rows[0];

    const totalScans = Number(row.total_scans);
    const safeResults = Number(row.safe_results);
    const threatsFound = Number(row.threats_found);
    const lowRiskScans = Number(row.low_risk_scans);

    const protectionScore =
      totalScans > 0
        ? Math.round(
            (safeResults / totalScans) * 100
          )
        : 0;

    const recentResult = await pool.query(
      `SELECT
        s.id,
        s.scan_type,
        s.risk_level,
        s.risk_score,
        s.scan_status,
        s.findings,
        s.scanned_at,

        ai.status AS ai_status,
        ai.task_result AS ai_analysis,
        ai.error_message AS ai_error

       FROM scan_history s

       LEFT JOIN LATERAL (
         SELECT
           ar.status,
           ar.task_result,
           ar.error_message
         FROM ai_agent_runs ar
         WHERE ar.related_scan_id = s.id
           AND ar.agent_key = CASE
             WHEN s.scan_type IN ('email', 'message')
               THEN 'phishing_detection'
             ELSE 'threat_detection'
           END
         ORDER BY ar.created_at DESC
         LIMIT 1
       ) ai ON TRUE

       WHERE s.user_id = $1
       ORDER BY s.scanned_at DESC
       LIMIT 3`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,

      message:
        "Dashboard data retrieved successfully.",

      stats: {
        totalScans,
        safeResults,
        threatsFound,
        lowRiskScans,
        protectionScore,
      },

      recentScans: recentResult.rows,
    });
  } catch (error) {
    console.error(
      "Dashboard Stats Error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve dashboard data.",
    });
  }
};
