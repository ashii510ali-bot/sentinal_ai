import "dotenv/config";
import pool from "./src/config/db.js";

const expected = {
  users: ["id", "email", "organization_id", "role", "is_active"],
  scan_history: ["id", "user_id", "scan_type", "scan_input", "risk_level", "risk_score"],
  security_alerts: ["id", "user_id", "related_scan_id", "alert_type", "severity", "status"],
  assistant_conversations: ["id", "user_id", "title"],
  assistant_messages: ["id", "conversation_id", "role", "content", "model"],
  ai_agent_runs: [
    "id", "user_id", "organization_id", "agent_key", "task_type",
    "status", "task_input", "task_result", "risk_level",
    "model", "execution_time_ms", "related_scan_id",
    "related_alert_id", "error_message", "started_at",
    "completed_at", "created_at"
  ]
};

try {
  console.log("\n========== DATABASE SCHEMA CHECK ==========\n");

  let missingCount = 0;

  for (const [table, requiredColumns] of Object.entries(expected)) {
    const result = await pool.query(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`,
      [table]
    );

    const actualColumns = result.rows.map(row => row.column_name);
    const missing = requiredColumns.filter(
      column => !actualColumns.includes(column)
    );

    if (missing.length === 0) {
      console.log(`PASS: ${table} - All required columns exist`);
    } else {
      console.log(`FAIL: ${table} - Missing: ${missing.join(", ")}`);
      missingCount++;
    }
  }

  console.log("\n========== AGENT QUEUE STATUS ==========\n");

  const queue = await pool.query(`
    SELECT agent_key, status, COUNT(*)::int AS total
    FROM ai_agent_runs
    GROUP BY agent_key, status
    ORDER BY agent_key, status
  `);

  console.table(queue.rows);

  console.log("\n========== AUTOMATIC AGENT LINK CHECK ==========\n");

  const linked = await pool.query(`
    SELECT
      COUNT(*) FILTER (WHERE related_scan_id IS NOT NULL)::int
        AS scan_linked_runs,
      COUNT(*) FILTER (WHERE related_alert_id IS NOT NULL)::int
        AS alert_linked_runs,
      COUNT(*)::int AS total_agent_runs
    FROM ai_agent_runs
  `);

  console.table(linked.rows);

  console.log("\n========== RECENT SCAN RECORDS ==========\n");

  const scans = await pool.query(`
    SELECT id, scan_type, risk_level, scanned_at
    FROM scan_history
    ORDER BY scanned_at DESC
    LIMIT 5
  `);

  console.table(scans.rows);

  console.log("\nMissing tables/column groups:", missingCount);
  console.log("\n========== DATABASE CHECK FINISHED ==========");

} catch (error) {
  console.error("\nDATABASE CHECK ERROR:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
