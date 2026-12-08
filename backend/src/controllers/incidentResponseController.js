
import pool from "../config/db.js";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

const INCIDENT_STATUSES = [
  "new",
  "triaging",
  "investigating",
  "containment",
  "eradication",
  "recovery",
  "resolved",
  "closed",
];

const ACTIVE_STATUSES = [
  "new",
  "triaging",
  "investigating",
  "containment",
  "eradication",
  "recovery",
];

const SEVERITIES = ["critical", "high", "medium", "low"];

const RESPONSE_ACTIONS = {
  account_disabled: "Account disabled",
  password_reset_requested: "Password reset requested",
  malicious_url_blocked: "Malicious URL blocked",
  user_notified: "User notified",
  escalated_to_security_team: "Escalated to security team",
  access_review_requested: "Access review requested",
  endpoint_isolated: "Endpoint isolation",
  other: "Other response action",
};

const RESPONSE_ACTION_OUTCOMES = [
  "completed",
  "planned",
  "not_applicable",
];

// --------------------------------------------------
// VERIFY SOC MEMBER AND ORGANIZATION
// --------------------------------------------------

const getSocMember = async (userId) => {
  const result = await pool.query(
    `SELECT id, full_name, email, role, organization_id, is_active
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );

  const user = result.rows[0];

  if (!user || !user.is_active) {
    return null;
  }

  if (!SOC_ROLES.includes(user.role) || !user.organization_id) {
    return null;
  }

  return user;
};

// --------------------------------------------------
// INSERT INCIDENT AUDIT EVENT
// --------------------------------------------------

const insertIncidentEvent = async (
  client,
  {
    incidentId,
    organizationId,
    actorId,
    eventType,
    description,
    metadata = {},
  }
) => {
  const result = await client.query(
    `INSERT INTO soc_incident_events (
       incident_id,
       organization_id,
       actor_id,
       event_type,
       description,
       metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      incidentId,
      organizationId,
      actorId,
      eventType,
      description,
      JSON.stringify(metadata),
    ]
  );

  return result.rows[0];
};

// --------------------------------------------------
// SYNC ORGANIZATION ALERTS INTO SOC INCIDENTS
// --------------------------------------------------

const syncOrganizationAlerts = async (organizationId) => {
  await pool.query(
    `INSERT INTO soc_incidents (
       organization_id,
       alert_id,
       related_scan_id,
       source_user_id,
       title,
       description,
       incident_type,
       severity,
       priority,
       status,
       detected_at
     )
     SELECT
       u.organization_id,
       a.id,
       a.related_scan_id,
       a.user_id,
       a.title,
       a.description,
       a.alert_type,
       a.severity,
       CASE
         WHEN a.severity = 'critical' THEN 'P1'
         WHEN a.severity = 'high' THEN 'P2'
         WHEN a.severity = 'medium' THEN 'P3'
         ELSE 'P4'
       END,
       'new',
       a.created_at
     FROM security_alerts a
     INNER JOIN users u ON u.id = a.user_id
     WHERE u.organization_id = $1
     ON CONFLICT (alert_id) DO NOTHING`,
    [organizationId]
  );
};

// --------------------------------------------------
// GET SOC INCIDENTS
// --------------------------------------------------

export const getSocIncidents = async (req, res) => {
  try {
    const member = await getSocMember(req.user.id);

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    await syncOrganizationAlerts(member.organization_id);

    const {
      page = 1,
      limit = 10,
      search = "",
      severity = "",
      status = "",
      priority = "",
    } = req.query;

    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (currentPage - 1) * pageLimit;

    const values = [member.organization_id];
    const conditions = ["i.organization_id = $1"];

    const searchTerm = String(search).trim();

    if (searchTerm) {
      values.push(`%${searchTerm}%`);

      conditions.push(
        `(i.title ILIKE $${values.length}
          OR i.description ILIKE $${values.length}
          OR u.full_name ILIKE $${values.length}
          OR u.email ILIKE $${values.length})`
      );
    }

    if (SEVERITIES.includes(severity)) {
      values.push(severity);
      conditions.push(`i.severity = $${values.length}`);
    }

    if (INCIDENT_STATUSES.includes(status)) {
      values.push(status);
      conditions.push(`i.status = $${values.length}`);
    }

    if (["P1", "P2", "P3", "P4"].includes(priority)) {
      values.push(priority);
      conditions.push(`i.priority = $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM soc_incidents i
       LEFT JOIN users u ON u.id = i.source_user_id
       WHERE ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;

    const listValues = [...values, pageLimit, offset];

    const incidentsResult = await pool.query(
      `SELECT
         i.id,
         i.organization_id,
         i.alert_id,
         i.related_scan_id,
         i.source_user_id,
         i.assigned_to,
         i.created_by,
         i.title,
         i.description,
         i.incident_type,
         i.severity,
         i.priority,
         i.status,
         i.resolution_summary,
         i.user_resolution_summary,
         i.detected_at,
         i.first_response_at,
         i.resolved_at,
         i.closed_at,
         i.reopened_at,
         i.created_at,
         i.updated_at,

         source.full_name AS source_user_name,
         source.email AS source_user_email,

         assignee.full_name AS assigned_to_name,
         assignee.email AS assigned_to_email,

         scan.scan_type,
         scan.scan_input,
         scan.risk_level AS scan_risk_level,
         scan.risk_score

       FROM soc_incidents i

       LEFT JOIN users source
         ON source.id = i.source_user_id

       LEFT JOIN users assignee
         ON assignee.id = i.assigned_to

       LEFT JOIN scan_history scan
         ON scan.id = i.related_scan_id

       WHERE ${whereClause}

       ORDER BY
         CASE i.priority
           WHEN 'P1' THEN 1
           WHEN 'P2' THEN 2
           WHEN 'P3' THEN 3
           ELSE 4
         END,
         i.created_at DESC

       LIMIT $${listValues.length - 1}
       OFFSET $${listValues.length}`,
      listValues
    );

    const summaryResult = await pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'new')::int AS new,
         COUNT(*) FILTER (WHERE status = 'triaging')::int AS triaging,
         COUNT(*) FILTER (WHERE status = 'investigating')::int AS investigating,
         COUNT(*) FILTER (WHERE status = 'containment')::int AS containment,
         COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed,
         COUNT(*) FILTER (WHERE severity = 'critical')::int AS critical,
         COUNT(*) FILTER (WHERE severity = 'high')::int AS high
       FROM soc_incidents
       WHERE organization_id = $1`,
      [member.organization_id]
    );

    return res.json({
      success: true,
      incidents: incidentsResult.rows,
      summary: summaryResult.rows[0],
      pagination: {
        page: currentPage,
        limit: pageLimit,
        total,
        totalPages: Math.ceil(total / pageLimit),
      },
    });
  } catch (error) {
    console.error("Get SOC incidents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load SOC incidents.",
    });
  }
};

// --------------------------------------------------
// GET ONE INCIDENT WITH SOURCE CONTEXT AND ACTIVITY
// --------------------------------------------------

export const getSocIncidentById = async (req, res) => {
  try {
    const member = await getSocMember(req.user.id);

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    const incidentResult = await pool.query(
      `SELECT
         i.*,

         source.full_name AS source_user_name,
         source.email AS source_user_email,

         assignee.full_name AS assigned_to_name,
         assignee.email AS assigned_to_email,

         scan.scan_type,
         scan.scan_input,
         scan.risk_level AS scan_risk_level,
         scan.risk_score,
         scan.findings AS scan_findings,
         scan.sender_email,
         scan.sender_domain,
         scan.email_headers,
         scan.authentication_results,
         scan.url_analysis,
         scan.scanned_at,

         a.alert_type,
         a.is_read,
         a.status AS alert_status

       FROM soc_incidents i

       LEFT JOIN users source
         ON source.id = i.source_user_id

       LEFT JOIN users assignee
         ON assignee.id = i.assigned_to

       LEFT JOIN scan_history scan
         ON scan.id = i.related_scan_id

       LEFT JOIN security_alerts a
         ON a.id = i.alert_id

       WHERE i.id = $1
         AND i.organization_id = $2
       LIMIT 1`,
      [req.params.id, member.organization_id]
    );

    if (!incidentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Incident not found.",
      });
    }

    const eventsResult = await pool.query(
      `SELECT
         e.*,
         u.full_name AS actor_name,
         u.email AS actor_email
       FROM soc_incident_events e
       LEFT JOIN users u ON u.id = e.actor_id
       WHERE e.incident_id = $1
         AND e.organization_id = $2
       ORDER BY e.created_at DESC`,
      [req.params.id, member.organization_id]
    );

    return res.json({
      success: true,
      incident: incidentResult.rows[0],
      events: eventsResult.rows,
    });
  } catch (error) {
    console.error("Get SOC incident details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load incident details.",
    });
  }
};

// --------------------------------------------------
// GET SOC ANALYSTS FOR ASSIGNMENT
// --------------------------------------------------

export const getSocAnalysts = async (req, res) => {
  try {
    const member = await getSocMember(req.user.id);

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    const result = await pool.query(
      `SELECT id, full_name, email, role
       FROM users
       WHERE organization_id = $1
         AND is_active = TRUE
         AND role = ANY($2::varchar[])
       ORDER BY full_name`,
      [member.organization_id, SOC_ROLES]
    );

    return res.json({
      success: true,
      analysts: result.rows,
    });
  } catch (error) {
    console.error("Get SOC analysts error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load SOC analysts.",
    });
  }
};

// --------------------------------------------------
// ASSIGN OR REASSIGN INCIDENT TO SOC ANALYST
// --------------------------------------------------

export const assignSocIncident = async (req, res) => {
  const member = await getSocMember(req.user.id);

  if (!member) {
    return res.status(403).json({
      success: false,
      message: "SOC team access required.",
    });
  }

  const assignedTo = String(req.body.assignedTo || "").trim();

  if (!assignedTo) {
    return res.status(400).json({
      success: false,
      message: "Please select a SOC analyst.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const analystResult = await client.query(
      `SELECT id, full_name
       FROM users
       WHERE id = $1
         AND organization_id = $2
         AND is_active = TRUE
         AND role = ANY($3::varchar[])
       LIMIT 1`,
      [assignedTo, member.organization_id, SOC_ROLES]
    );

    if (!analystResult.rows.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Selected user is not an active SOC analyst.",
      });
    }

    const existingResult = await client.query(
      `SELECT id, assigned_to, status
       FROM soc_incidents
       WHERE id = $1
         AND organization_id = $2
       FOR UPDATE`,
      [req.params.id, member.organization_id]
    );

    if (!existingResult.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Incident not found.",
      });
    }

    const existing = existingResult.rows[0];

    if (["resolved", "closed"].includes(existing.status)) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Reopen the incident before assigning an analyst.",
      });
    }

    const updateResult = await client.query(
      `UPDATE soc_incidents
       SET assigned_to = $1,
           status = CASE
             WHEN status = 'new' THEN 'triaging'
             ELSE status
           END,
           first_response_at = COALESCE(
             first_response_at,
             CURRENT_TIMESTAMP
           )
       WHERE id = $2
         AND organization_id = $3
       RETURNING *`,
      [assignedTo, req.params.id, member.organization_id]
    );

    const analyst = analystResult.rows[0];

    const wasReassignment =
      existing.assigned_to &&
      existing.assigned_to !== assignedTo;

    await insertIncidentEvent(client, {
      incidentId: req.params.id,
      organizationId: member.organization_id,
      actorId: member.id,
      eventType: wasReassignment ? "reassigned" : "assigned",
      description: wasReassignment
        ? `Incident reassigned to ${analyst.full_name}.`
        : `Incident assigned to ${analyst.full_name}.`,
      metadata: {
        previousAssignee: existing.assigned_to,
        assignedTo,
        assignedToName: analyst.full_name,
      },
    });

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: wasReassignment
        ? "Incident reassigned successfully."
        : "Incident assigned successfully.",
      incident: updateResult.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Assign SOC incident error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to assign incident.",
    });
  } finally {
    client.release();
  }
};

// --------------------------------------------------
// UPDATE INCIDENT LIFECYCLE STATUS
// FIXED: CONSISTENT POSTGRESQL PARAMETER TYPES
// --------------------------------------------------

export const updateSocIncidentStatus = async (req, res) => {
  const member = await getSocMember(req.user.id);

  if (!member) {
    return res.status(403).json({
      success: false,
      message: "SOC team access required.",
    });
  }

  const status = String(req.body.status || "").trim().toLowerCase();

  const resolutionSummary =
    typeof req.body.resolutionSummary === "string"
      ? req.body.resolutionSummary.trim()
      : "";

  const userResolutionSummary =
    typeof req.body.userResolutionSummary === "string"
      ? req.body.userResolutionSummary.trim()
      : "";

  if (!INCIDENT_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid incident status.",
    });
  }

  if (["resolved", "closed"].includes(status) && !resolutionSummary) {
    return res.status(400).json({
      success: false,
      message: "Internal resolution summary is required.",
    });
  }

  if (resolutionSummary.length > 10000) {
    return res.status(400).json({
      success: false,
      message: "Internal resolution summary cannot exceed 10000 characters.",
    });
  }

  if (userResolutionSummary.length > 3000) {
    return res.status(400).json({
      success: false,
      message: "User resolution summary cannot exceed 3000 characters.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT id, status, alert_id, reopened_at
       FROM soc_incidents
       WHERE id = $1
         AND organization_id = $2
       FOR UPDATE`,
      [req.params.id, member.organization_id]
    );

    if (!existingResult.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Incident not found.",
      });
    }

    const existing = existingResult.rows[0];

    const isReopening =
      ["resolved", "closed"].includes(existing.status) &&
      ACTIVE_STATUSES.includes(status);

    const result = await client.query(
      `UPDATE soc_incidents
       SET status = $1::text,

           resolution_summary = CASE
             WHEN $1::text IN ('resolved', 'closed') THEN $2::text
             ELSE resolution_summary
           END,

           user_resolution_summary = CASE
             WHEN $1::text IN ('resolved', 'closed') THEN
               NULLIF($3::text, '')
             ELSE user_resolution_summary
           END,

           reopened_at = CASE
             WHEN $5::boolean = TRUE THEN CURRENT_TIMESTAMP
             ELSE reopened_at
           END,

           resolved_at = CASE
             WHEN $1::text = 'resolved' THEN CURRENT_TIMESTAMP
             WHEN $1::text IN (
               'new',
               'triaging',
               'investigating',
               'containment',
               'eradication',
               'recovery'
             ) THEN NULL
             ELSE resolved_at
           END,

           closed_at = CASE
             WHEN $1::text = 'closed' THEN CURRENT_TIMESTAMP
             WHEN $1::text <> 'closed' THEN NULL
             ELSE closed_at
           END

       WHERE id = $4
         AND organization_id = $6
       RETURNING *`,
      [
        status,
        resolutionSummary,
        userResolutionSummary,
        req.params.id,
        isReopening,
        member.organization_id,
      ]
    );

    const incident = result.rows[0];

    if (!incident) {
      throw new Error("Incident status update returned no record.");
    }

    await insertIncidentEvent(client, {
      incidentId: incident.id,
      organizationId: member.organization_id,
      actorId: member.id,
      eventType: isReopening ? "reopened" : "status_changed",
      description: isReopening
        ? `Incident reopened and moved to ${status}.`
        : `Incident status changed from ${existing.status} to ${status}.`,
      metadata: {
        previousStatus: existing.status,
        status,
        resolutionSummary:
          ["resolved", "closed"].includes(status)
            ? resolutionSummary
            : undefined,
        userResolutionSummary:
          ["resolved", "closed"].includes(status)
            ? userResolutionSummary || null
            : undefined,
      },
    });

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: isReopening
        ? "Incident reopened successfully."
        : "Incident status updated successfully.",
      incident,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update SOC incident status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update incident status.",
    });
  } finally {
    client.release();
  }
};

// --------------------------------------------------
// ADD INTERNAL SOC NOTE
// --------------------------------------------------

export const addSocIncidentNote = async (req, res) => {
  try {
    const member = await getSocMember(req.user.id);

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    const note =
      typeof req.body.note === "string" ? req.body.note.trim() : "";

    if (!note) {
      return res.status(400).json({
        success: false,
        message: "Investigation note is required.",
      });
    }

    if (note.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Note cannot exceed 5000 characters.",
      });
    }

    const incidentResult = await pool.query(
      `SELECT id
       FROM soc_incidents
       WHERE id = $1
         AND organization_id = $2`,
      [req.params.id, member.organization_id]
    );

    if (!incidentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Incident not found.",
      });
    }

    const result = await pool.query(
      `INSERT INTO soc_incident_events (
         incident_id,
         organization_id,
         actor_id,
         event_type,
         description,
         metadata
       )
       VALUES ($1, $2, $3, 'investigation_note', $4, $5)
       RETURNING *`,
      [
        req.params.id,
        member.organization_id,
        member.id,
        note,
        JSON.stringify({ visibility: "soc_internal" }),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Internal SOC note added.",
      event: result.rows[0],
    });
  } catch (error) {
    console.error("Add SOC incident note error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to add incident note.",
    });
  }
};

// --------------------------------------------------
// RECORD SOC RESPONSE ACTION
// This records an analyst-reported action.
// It does NOT execute the action automatically.
// --------------------------------------------------

export const addSocIncidentResponseAction = async (req, res) => {
  try {
    const member = await getSocMember(req.user.id);

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "SOC team access required.",
      });
    }

    const actionKey = String(req.body.actionKey || "").trim();
    const outcome = String(req.body.outcome || "").trim();

    const notes =
      typeof req.body.notes === "string"
        ? req.body.notes.trim()
        : "";

    if (!Object.prototype.hasOwnProperty.call(RESPONSE_ACTIONS, actionKey)) {
      return res.status(400).json({
        success: false,
        message: "Invalid response action.",
      });
    }

    if (!RESPONSE_ACTION_OUTCOMES.includes(outcome)) {
      return res.status(400).json({
        success: false,
        message: "Invalid response action outcome.",
      });
    }

    if (notes.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Response action notes cannot exceed 3000 characters.",
      });
    }

    const incidentResult = await pool.query(
      `SELECT id, status
       FROM soc_incidents
       WHERE id = $1
         AND organization_id = $2`,
      [req.params.id, member.organization_id]
    );

    if (!incidentResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Incident not found.",
      });
    }

    const incident = incidentResult.rows[0];

    if (["resolved", "closed"].includes(incident.status)) {
      return res.status(400).json({
        success: false,
        message: "Reopen the incident before recording a response action.",
      });
    }

    const actionLabel = RESPONSE_ACTIONS[actionKey];

    const description = notes
      ? `${actionLabel} — ${outcome}. ${notes}`
      : `${actionLabel} — ${outcome}.`;

    const result = await pool.query(
      `INSERT INTO soc_incident_events (
         incident_id,
         organization_id,
         actor_id,
         event_type,
         description,
         metadata
       )
       VALUES ($1, $2, $3, 'response_action', $4, $5)
       RETURNING *`,
      [
        req.params.id,
        member.organization_id,
        member.id,
        description,
        JSON.stringify({
          actionKey,
          actionLabel,
          outcome,
          notes,
          executionMode: "analyst_recorded_only",
        }),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Response action recorded in the incident audit history.",
      event: result.rows[0],
    });
  } catch (error) {
    console.error("Add SOC response action error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to record response action.",
    });
  }
};
