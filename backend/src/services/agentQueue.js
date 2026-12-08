
import pool from "../config/db.js";
import { executeAgent } from "./agentOrchestrator.js";

// --------------------------------------------------
// Queue state
// --------------------------------------------------

let queueStarted = false;
let workerRunning = false;
let wakeWorker = null;

// --------------------------------------------------
// Risk score helpers
// --------------------------------------------------

const getRiskLevel = (score) => {
  if (score >= 80) return "critical";
  if (score >= 55) return "high";
  if (score >= 35) return "medium";
  if (score >= 15) return "low";

  return "safe";
};

const getSeverityRank = (severity) => {
  const ranks = {
    safe: 0,
    low: 1,
    medium: 2,
    high: 3,
    critical: 4,
  };

  return (
    ranks[String(severity || "").toLowerCase()] ?? 0
  );
};

const getHighestSeverity = (first, second) => {
  return getSeverityRank(first) >= getSeverityRank(second)
    ? String(first || "low").toLowerCase()
    : String(second || "low").toLowerCase();
};

// --------------------------------------------------
// Deterministic Business Email Compromise detection
// --------------------------------------------------

const detectStrongBecPattern = (taskInput = {}) => {
  const message = String(
    taskInput?.scanInput || ""
  ).toLowerCase();

  if (!message) {
    return { detected: false };
  }

  const bankChange =
    /\b(new|updated|different|revised|changed|alternative)\s+(bank\s+)?(account|bank\s+details|payment\s+details|beneficiary)\b/i.test(message) ||
    /\b(change|update|replace)\s+(the\s+)?(bank\s+)?(account|bank\s+details|payment\s+details|beneficiary)\b/i.test(message);

  const ignoreOldDetails =
    /\b(ignore|disregard|do\s+not\s+use|don't\s+use|stop\s+using)\b.{0,70}\b(old|previous(?:ly)?|prior|original|existing)\b.{0,70}\b(bank|account|payment|details)\b/i.test(message) ||
    /\b(old|previous(?:ly)?|prior|original|existing)\b.{0,70}\b(bank|account|payment)\s+details\b.{0,70}\b(ignore|disregard|do\s+not\s+use|don't\s+use)\b/i.test(message);

  const paymentContext =
    /\b(payment|pay|transfer|invoice|bank|account|finance|funds|transaction)\b/i.test(message);

  const urgentPayment =
    paymentContext &&
    /\b(urgent|urgently|immediately|today|as\s+soon\s+as\s+possible|without\s+delay|avoid\s+delays|right\s+away|promptly)\b/i.test(message);

  const detected =
    bankChange &&
    ignoreOldDetails &&
    urgentPayment;

  return {
    detected,

    indicators: {
      bankChange,
      ignoreOldDetails,
      urgentPayment,
    },
  };
};

// --------------------------------------------------
// Normalize findings
// --------------------------------------------------

const cleanFindings = (items) => {
  if (!Array.isArray(items)) return [];

  return [
    ...new Set(
      items
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ].slice(0, 30);
};

const parseFindings = (value) => {
  if (Array.isArray(value)) {
    return cleanFindings(value);
  }

  if (typeof value === "string") {
    try {
      return cleanFindings(JSON.parse(value));
    } catch {
      return [];
    }
  }

  return [];
};

// --------------------------------------------------
// Validate AI risk level
// --------------------------------------------------

const validAIRiskLevel = (value) => {
  const allowed = [
    "safe",
    "low",
    "medium",
    "high",
    "critical",
  ];

  return allowed.includes(
    String(value || "").toLowerCase()
  )
    ? String(value).toLowerCase()
    : null;
};

// --------------------------------------------------
// Combined assessment
// Supports URL, Email and Message scans
// --------------------------------------------------

const buildCombinedAssessment = ({
  ruleScore,
  aiResult,
  taskInput,
  scanType,
}) => {
  const numericRuleScore = Number(ruleScore);

  if (
    !Number.isFinite(numericRuleScore) ||
    numericRuleScore < 0 ||
    numericRuleScore > 100
  ) {
    throw new Error(
      "Database contains an invalid Rule-Based risk score."
    );
  }

  const safeRuleScore = Math.round(numericRuleScore);

  const rawAIScore = Number(aiResult.riskScore);
  let confidence = Number(aiResult.confidence);

  if (
    !Number.isFinite(rawAIScore) ||
    rawAIScore < 0 ||
    rawAIScore > 100
  ) {
    throw new Error(
      "AI agent returned an invalid risk score."
    );
  }

  if (
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 100
  ) {
    throw new Error(
      "AI agent returned invalid confidence."
    );
  }

  // Support both 0-1 and 0-100 confidence formats.
  if (confidence > 0 && confidence <= 1) {
    confidence *= 100;
  }

  const aiScore = Math.round(rawAIScore);
  confidence = Math.round(confidence);

  // AI must meet the minimum confidence threshold.
  const aiUsed = confidence >= 50;

  // Original weighted assessment.
  const weightedScore = aiUsed
    ? Math.round(
        safeRuleScore * 0.45 +
        aiScore * 0.55
      )
    : safeRuleScore;

  // AI cannot downgrade existing Rule-Based risk.
  const baseFinalScore = Math.max(
    safeRuleScore,
    weightedScore
  );

  // BEC safeguard applies only to email/message scans.
  // It is independent of the numeric scoring formula.
  const isPhishingScan = [
    "email",
    "message",
  ].includes(String(scanType || "").toLowerCase());

  const becAssessment = isPhishingScan
    ? detectStrongBecPattern(taskInput)
    : { detected: false };

  // Safety Guard must NOT modify the numeric risk score.
  const finalScore = baseFinalScore;
  const finalRiskLevel = getRiskLevel(finalScore);

  // BEC detection independently requires manual review.
  const evidenceNeedsReview =
    Boolean(taskInput?.senderAnalysis?.reviewRequired) ||
    Boolean(taskInput?.headerAnalysis?.reviewRequired);

  const aiReviewRequired =
    aiResult.reviewRequired === true;

  const reviewRequired =
    aiReviewRequired ||
    evidenceNeedsReview ||
    !aiUsed ||
    becAssessment.detected;

  const scoringMethod = aiUsed
    ? "45% rule-based + 55% AI, with Rule-Based risk floor"
    : "Rule-based only because AI confidence is below 50";

  return {
    ruleBasedScore: safeRuleScore,

    aiScore,
    aiConfidence: confidence,

    ruleBasedWeight: 45,
    aiWeight: 55,

    weightedScore,
    aiUsed,

    // Separate BEC Safety Guard information.
    becPatternDetected: becAssessment.detected,
    becIndicators: becAssessment.indicators || null,

    // Kept at zero because BEC does not change scoring.
    becRiskFloor: 0,

    finalScore,
    finalRiskLevel,

    reviewRequired,

    scoringMethod,
  };
};

// --------------------------------------------------
// Identify supported scan task
// --------------------------------------------------

const getSupportedScanType = (task) => {
  if (!task?.related_scan_id) {
    return null;
  }

  if (
    task.agent_key === "phishing_detection" &&
    task.task_type === "phishing_analysis"
  ) {
    return "phishing";
  }

  if (
    task.agent_key === "threat_detection" &&
    task.task_type === "url_threat_analysis"
  ) {
    return "url";
  }

  return null;
};

// --------------------------------------------------
// Alert title helper
// --------------------------------------------------

const getAlertTitle = (scanType, riskLevel) => {
  const labels = {
    url: "URL threat",
    email: "phishing",
    message: "phishing",
  };

  const label = labels[scanType] || "security";

  if (riskLevel === "critical") {
    return `Critical ${label} risk detected`;
  }

  if (riskLevel === "high") {
    return `High ${label} risk detected`;
  }

  return `Potential ${label} detected`;
};

// --------------------------------------------------
// Alert type helper
// --------------------------------------------------

const getAlertType = (scanType) => {
  const types = {
    url: "suspicious_url",
    email: "suspicious_email",
    message: "suspicious_message",
  };

  return types[scanType] || "security_threat";
};

// --------------------------------------------------
// Wait for a new task or retry after a delay
// --------------------------------------------------

const waitForNextTask = (milliseconds = 3000) => {
  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;

      settled = true;
      clearTimeout(timeout);

      if (wakeWorker === finish) {
        wakeWorker = null;
      }

      resolve();
    };

    const timeout = setTimeout(
      finish,
      milliseconds
    );

    wakeWorker = finish;
  });
};

// --------------------------------------------------
// Notify worker when a new task is added
// --------------------------------------------------

export const notifyAgentQueue = () => {
  if (wakeWorker) {
    wakeWorker();
  }
};

// --------------------------------------------------
// Claim next pending task
// --------------------------------------------------

const claimNextTask = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(`
      SELECT id
      FROM ai_agent_runs
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    `);

    if (!result.rows.length) {
      await client.query("COMMIT");
      return null;
    }

    const taskId = result.rows[0].id;

    const updateResult = await client.query(
      `UPDATE ai_agent_runs
       SET
         status = 'running',
         started_at = CURRENT_TIMESTAMP,
         completed_at = NULL,
         error_message = NULL
       WHERE id = $1
       RETURNING *`,
      [taskId]
    );

    await client.query("COMMIT");

    return updateResult.rows[0];

  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Queue transaction rollback failed:",
        rollbackError.message
      );
    }

    throw error;

  } finally {
    client.release();
  }
};

// --------------------------------------------------
// Update scan assessment and linked security alert
// Supports URL, Email and Message
// Incident Response is intentionally excluded.
// --------------------------------------------------

const updateScanAssessment = async (
  client,
  task,
  result
) => {
  const supportedType = getSupportedScanType(task);

  // Incident Response and other agents must not
  // overwrite the original scan assessment.
  if (!supportedType) {
    return result;
  }

  const scanResult = await client.query(
    `SELECT
       id,
       user_id,
       scan_type,
       risk_score,
       risk_level,
       findings
     FROM scan_history
     WHERE id = $1
     FOR UPDATE`,
    [task.related_scan_id]
  );

  if (!scanResult.rows.length) {
    throw new Error(
      "Related scan was not found."
    );
  }

  const scan = scanResult.rows[0];

  // Verify that the task belongs to the correct scan.
  if (
    supportedType === "url" &&
    scan.scan_type !== "url"
  ) {
    throw new Error(
      "Threat Detection URL analysis can only update URL scans."
    );
  }

  if (
    supportedType === "phishing" &&
    !["email", "message"].includes(scan.scan_type)
  ) {
    throw new Error(
      "Phishing analysis can only update email or message scans."
    );
  }

  // Rule-Based score comes from the original scan record.
  const assessment = buildCombinedAssessment({
    ruleScore: scan.risk_score,
    aiResult: result,
    taskInput: task.task_input,
    scanType: scan.scan_type,
  });

  const ruleFindings = parseFindings(
    scan.findings
  );

  const aiFindings = cleanFindings(
    result.findings
  );

  const becFinding = assessment.becPatternDetected
    ? [
        "Strong possible Business Email Compromise pattern detected: changed bank details, instructions to ignore previously shared details, and urgent payment pressure. Independently verify the change before transferring funds.",
      ]
    : [];

  const combinedFindings = cleanFindings([
    ...ruleFindings,
    ...aiFindings,
    ...becFinding,
  ]);

  const finalResult = {
    ...result,

    ruleBasedFindings: ruleFindings,
    aiFindings,

    finalAssessment: {
      ...assessment,
      scanType: scan.scan_type,
    },
  };

  // ----------------------------------------------
  // Combined assessment logging
  // ----------------------------------------------

  console.log("");
  console.log("========================================");
  console.log("COMBINED SCAN ASSESSMENT");
  console.log("========================================");
  console.log(`Scan Type: ${scan.scan_type}`);
  console.log(`Scan ID: ${scan.id}`);
  console.log(`Agent: ${task.agent_key}`);
  console.log(
    `Rule-Based Score: ${assessment.ruleBasedScore}`
  );
  console.log(
    `AI Risk Score: ${assessment.aiScore}`
  );
  console.log(
    `AI Confidence: ${assessment.aiConfidence}%`
  );
  console.log(
    `AI Used: ${assessment.aiUsed}`
  );
  console.log(
    `Weighted Score: ${assessment.weightedScore}`
  );
  console.log(
    `BEC Pattern Detected: ${assessment.becPatternDetected}`
  );
  console.log(
    `BEC Risk Floor: ${assessment.becRiskFloor}`
  );
  console.log(
    `BEC Indicators: ${JSON.stringify(assessment.becIndicators)}`
  );
  console.log(
    `Final Score: ${assessment.finalScore}`
  );
  console.log(
    `Final Risk: ${assessment.finalRiskLevel}`
  );
  console.log(
    `Review Required: ${assessment.reviewRequired}`
  );
  console.log(
    `Method: ${assessment.scoringMethod}`
  );
  console.log("========================================");
  console.log("");

  // ----------------------------------------------
  // Save final combined assessment
  // ----------------------------------------------

  await client.query(
    `UPDATE scan_history
     SET
       risk_score = $2,
       risk_level = $3,
       findings = $4::jsonb
     WHERE id = $1`,
    [
      scan.id,
      assessment.finalScore,
      assessment.finalRiskLevel,
      JSON.stringify(combinedFindings),
    ]
  );

  // ----------------------------------------------
  // Find existing alert for this scan
  // ----------------------------------------------

  const inputAlertId =
    task.task_input?.alert?.id || null;

  let alertResult = null;

  if (task.related_alert_id || inputAlertId) {
    alertResult = await client.query(
      `SELECT id, severity
       FROM security_alerts
       WHERE id = $1
         AND related_scan_id = $2
       FOR UPDATE`,
      [
        task.related_alert_id || inputAlertId,
        scan.id,
      ]
    );
  }

  if (!alertResult?.rows.length) {
    alertResult = await client.query(
      `SELECT id, severity
       FROM security_alerts
       WHERE related_scan_id = $1
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [scan.id]
    );
  }

  const existingAlert =
    alertResult?.rows[0] || null;

  const existingAlertId =
    existingAlert?.id || null;

  // ----------------------------------------------
  // Create or update alert for medium+ risk
  // ----------------------------------------------

  if (assessment.finalScore >= 35) {
    const alertTitle = getAlertTitle(
      scan.scan_type,
      assessment.finalRiskLevel
    );

    const alertDescription = [
      result.summary || "AI analysis completed.",
      `Final score: ${assessment.finalScore}/100.`,
      `Rule-based score: ${assessment.ruleBasedScore}/100.`,
      `AI score: ${assessment.aiScore}/100.`,
      `AI confidence: ${assessment.aiConfidence}%.`,
      assessment.becPatternDetected
        ? "A separate deterministic BEC Safety Guard detected a strong possible payment-redirection pattern. Verify banking changes independently."
        : "",
      assessment.reviewRequired
        ? "Additional review is recommended."
        : "",
    ]
      .filter(Boolean)
      .join(" ");

    if (existingAlertId) {
      // Never downgrade an existing alert's severity.
      const highestSeverity = getHighestSeverity(
        existingAlert.severity,
        assessment.finalRiskLevel
      );

      await client.query(
        `UPDATE security_alerts
         SET
           severity = $2,
           title = $3,
           description = $4
         WHERE id = $1`,
        [
          existingAlertId,
          highestSeverity,
          alertTitle,
          alertDescription,
        ]
      );

      finalResult.finalAssessment.alertId =
        existingAlertId;

    } else {
      const alertType = getAlertType(
        scan.scan_type
      );

      const newAlert = await client.query(
        `INSERT INTO security_alerts (
           user_id,
           related_scan_id,
           alert_type,
           title,
           description,
           severity
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          scan.user_id,
          scan.id,
          alertType,
          alertTitle,
          alertDescription,
          assessment.finalRiskLevel,
        ]
      );

      const newAlertId = newAlert.rows[0].id;

      finalResult.finalAssessment.alertId =
        newAlertId;

      await client.query(
        `UPDATE ai_agent_runs
         SET related_alert_id = $2
         WHERE id = $1`,
        [task.id, newAlertId]
      );
    }

  } else if (existingAlertId) {
    // Do not automatically downgrade severity.
    // Do not automatically resolve or close alerts.
    // SOC analysts control alert resolution.

    await client.query(
      `UPDATE security_alerts
       SET description = $2
       WHERE id = $1`,
      [
        existingAlertId,
        `Updated after AI analysis. Latest final score: ${assessment.finalScore}/100. Previous alert severity has been preserved. SOC review may still be required.`,
      ]
    );

    finalResult.finalAssessment.alertId =
      existingAlertId;
  }

  return finalResult;
};

// --------------------------------------------------
// Save successful agent result
// --------------------------------------------------

const completeTask = async (task, result) => {
  if (!result || typeof result !== "object") {
    throw new Error(
      "Agent returned an invalid result."
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const finalResult = await updateScanAssessment(
      client,
      task,
      result
    );

    const taskResult = JSON.stringify(finalResult);

    if (!taskResult) {
      throw new Error(
        "Unable to serialize agent result."
      );
    }

    const executionTime = Math.max(
      0,
      Number(result.executionTimeMs) || 0
    );

    const aiRiskLevel = validAIRiskLevel(
      result.riskLevel
    );

    const updateResult = await client.query(
      `UPDATE ai_agent_runs
       SET
         status = 'completed',
         task_result = $2::jsonb,
         risk_level = $3,
         model = $4,
         execution_time_ms = $5,
         completed_at = CURRENT_TIMESTAMP,
         error_message = NULL
       WHERE id = $1
         AND status = 'running'
       RETURNING id`,
      [
        task.id,
        taskResult,
        aiRiskLevel,
        result.model || null,
        executionTime,
      ]
    );

    if (!updateResult.rows.length) {
      throw new Error(
        "Agent result could not be saved. Task is no longer running."
      );
    }

    // Update linked security report.
    // Report statuses use capitalized values to match
    // reportController.js and the Reports frontend.

    await client.query(
      `UPDATE security_reports
       SET
         report_data = COALESCE(report_data, '{}'::jsonb)
           || jsonb_build_object(
             'aiAnalysis',
             $2::jsonb
           ),
         report_status = 'Completed',
         ai_completed_at = CURRENT_TIMESTAMP,
         completed_at = CURRENT_TIMESTAMP,
         error_message = NULL
       WHERE ai_agent_run_id = $1`,
      [task.id, taskResult]
    );

    await client.query("COMMIT");

    console.log(
      `Agent task saved successfully: ${task.agent_key} (${task.id})`
    );

    if (finalResult.finalAssessment) {
      console.log(
        `Final ${finalResult.finalAssessment.scanType} assessment: ${finalResult.finalAssessment.finalScore}/100 (${finalResult.finalAssessment.finalRiskLevel})`
      );
    }

  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error(
        "Agent completion rollback failed:",
        rollbackError.message
      );
    }

    throw error;

  } finally {
    client.release();
  }
};

// --------------------------------------------------
// Save failed agent task
// --------------------------------------------------

const failTask = async (taskId, error) => {
  const errorMessage = String(
    error?.message || "Agent execution failed"
  ).slice(0, 2000);

  await pool.query(
    `UPDATE ai_agent_runs
     SET
       status = 'failed',
       error_message = $2,
       completed_at = CURRENT_TIMESTAMP
     WHERE id = $1
       AND status = 'running'`,
    [taskId, errorMessage]
  );

  // Keep report status consistent with reportController.js.
  await pool.query(
    `UPDATE security_reports
     SET
       report_status = 'Failed',
       error_message = $2,
       completed_at = CURRENT_TIMESTAMP
     WHERE ai_agent_run_id = $1`,
    [taskId, errorMessage]
  );
};

// --------------------------------------------------
// Process one AI agent task
// --------------------------------------------------

const processTask = async (task) => {
  try {
    console.log(
      `Starting ${task.agent_key} agent task: ${task.id}`
    );

    const result = await executeAgent(
      task.agent_key,
      task.task_input
    );

    await completeTask(task, result);

    console.log(
      `Agent task completed: ${task.agent_key} (${task.id})`
    );

  } catch (error) {
    console.error(
      `Agent task failed: ${task.agent_key}`,
      error.message
    );

    try {
      await failTask(task.id, error);

      console.log(
        `Failed task status saved: ${task.id}`
      );

    } catch (databaseError) {
      console.error(
        "Unable to update failed agent task:",
        databaseError.message
      );
    }
  }
};

// --------------------------------------------------
// Sequential background worker
// --------------------------------------------------

const runWorker = async () => {
  if (workerRunning) return;

  workerRunning = true;

  try {
    while (queueStarted) {
      let task = null;

      try {
        task = await claimNextTask();

      } catch (error) {
        console.error(
          "Agent Queue Database Error:",
          error.message
        );

        await waitForNextTask(5000);
        continue;
      }

      if (!task) {
        await waitForNextTask(3000);
        continue;
      }

      await processTask(task);
    }

  } catch (error) {
    console.error(
      "Agent Worker Unexpected Error:",
      error.message
    );

  } finally {
    workerRunning = false;

    if (queueStarted) {
      setTimeout(() => {
        runWorker();
      }, 3000);
    }
  }
};

// --------------------------------------------------
// Start AI agent queue
// --------------------------------------------------

export const startAgentQueue = async () => {
  if (queueStarted) return;

  queueStarted = true;

  try {
    const recoveryResult = await pool.query(
      `UPDATE ai_agent_runs
       SET
         status = 'pending',
         started_at = NULL,
         completed_at = NULL,
         error_message = NULL
       WHERE status = 'running'
       RETURNING id`
    );

    console.log(
      `Previous running agent tasks restored: ${recoveryResult.rowCount}`
    );

  } catch (error) {
    console.error(
      "Agent Queue Recovery Error:",
      error.message
    );
  }

  console.log(
    "AI Agent Queue started. Sequential processing enabled."
  );

  runWorker();
};

// --------------------------------------------------
// Queue status for admin dashboard
// --------------------------------------------------

export const getAgentQueueStatus = () => ({
  queueStarted,
  workerRunning,
  processingMode: "sequential",
});
