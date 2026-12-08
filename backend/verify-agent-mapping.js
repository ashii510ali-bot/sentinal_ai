import "dotenv/config";
import pool from "./src/config/db.js";

try {
  console.log("\n========== AUTOMATIC SCAN AGENT MAPPING ==========\n");

  const result = await pool.query(`
    SELECT
      ar.agent_key,
      sh.scan_type,
      ar.status,
      COUNT(*)::int AS total
    FROM ai_agent_runs ar
    INNER JOIN scan_history sh
      ON sh.id = ar.related_scan_id
    GROUP BY ar.agent_key, sh.scan_type, ar.status
    ORDER BY sh.scan_type, ar.agent_key, ar.status
  `);

  console.table(result.rows);

  console.log("\n========== INCORRECT SCAN MAPPINGS ==========\n");

  const mismatches = await pool.query(`
    SELECT
      ar.id,
      ar.agent_key,
      sh.scan_type,
      ar.status
    FROM ai_agent_runs ar
    INNER JOIN scan_history sh
      ON sh.id = ar.related_scan_id
    WHERE
      (
        sh.scan_type = 'url'
        AND ar.agent_key NOT IN ('threat_detection', 'incident_response')
      )
      OR
      (
        sh.scan_type IN ('email', 'message')
        AND ar.agent_key NOT IN ('phishing_detection', 'incident_response')
      )
  `);

  if (mismatches.rows.length === 0) {
    console.log("PASS: No incorrect scan-agent mappings found.");
  } else {
    console.log("WARNING: Incorrect mappings found:");
    console.table(mismatches.rows);
  }

  console.log("\n========== QUEUE STATUS ==========\n");

  const queue = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
      COUNT(*) FILTER (WHERE status = 'running')::int AS running,
      COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
      COUNT(*) FILTER (WHERE status = 'failed')::int AS failed
    FROM ai_agent_runs
  `);

  console.table(queue.rows);

  console.log("\n========== ALERT LINK VERIFICATION ==========\n");

  const alerts = await pool.query(`
    SELECT
      COUNT(*)::int AS linked_alert_runs,
      COUNT(*) FILTER (
        WHERE sa.id IS NULL
      )::int AS missing_alert_links
    FROM ai_agent_runs ar
    LEFT JOIN security_alerts sa
      ON sa.id = ar.related_alert_id
    WHERE ar.related_alert_id IS NOT NULL
  `);

  console.table(alerts.rows);

} catch (error) {
  console.error("VERIFICATION ERROR:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
