import pool from "../config/db.js";

// ==========================================
// ALLOWED SOC ROLES
// ==========================================

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

// ==========================================
// SETTINGS CATEGORIES AND ALLOWED KEYS
// ==========================================

const ALLOWED_SETTINGS = {
  security_policies: [
    "alert_thresholds",
    "escalation_rules",
    "auto_isolation",
  ],

  ai_agents: [
    "enabled_agents",
  ],

  notifications: [
    "critical_alerts",
    "incident_updates",
    "phishing_alerts",
    "email_notifications",
    "weekly_reports",
  ],

  access_permissions: [
    "role_permissions",
  ],

  system_configuration: [
    "system_preferences",
  ],
};

// Only the SOC Manager can change organization settings.
const canUpdateSettings = (role) => role === "soc_manager";

// ==========================================
// GET AND VERIFY SOC MEMBER
// ==========================================

const getSocMember = async (userId) => {
  const result = await pool.query(
    `SELECT
       id,
       full_name,
       email,
       role,
       organization_id,
       is_active
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );

  if (!result.rows.length) {
    return {
      error: "SOC user account was not found.",
      status: 404,
    };
  }

  const member = result.rows[0];

  if (!member.is_active) {
    return {
      error: "Your account is inactive.",
      status: 403,
    };
  }

  if (
    !SOC_ROLES.includes(member.role) ||
    !member.organization_id
  ) {
    return {
      error: "SOC team access required.",
      status: 403,
    };
  }

  return { member };
};

// ==========================================
// GET ALL SOC SETTINGS
// ==========================================

export const getSocSettings = async (req, res) => {
  try {
    const result = await getSocMember(req.user.id);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    const { member } = result;

    const settingsResult = await pool.query(
      `SELECT
         id,
         setting_category,
         setting_key,
         setting_value,
         updated_by,
         created_at,
         updated_at
       FROM soc_settings
       WHERE organization_id = $1
       ORDER BY setting_category, setting_key`,
      [member.organization_id]
    );

    const auditResult = await pool.query(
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
      [member.organization_id]
    );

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
      message: "SOC settings loaded successfully.",
      data: {
        settings,
        auditLogs: auditResult.rows,
        permissions: {
          canView: true,
          canUpdate: canUpdateSettings(member.role),
          role: member.role,
        },
      },
    });
  } catch (error) {
    console.error("Get SOC settings error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load SOC settings.",
    });
  }
};

// ==========================================
// UPDATE ONE SOC SETTING
// ==========================================

export const updateSocSetting = async (req, res) => {
  const client = await pool.connect();

  try {
    const result = await getSocMember(req.user.id);

    if (result.error) {
      return res.status(result.status).json({
        success: false,
        message: result.error,
      });
    }

    const { member } = result;

    if (!canUpdateSettings(member.role)) {
      return res.status(403).json({
        success: false,
        message: "Only the SOC Manager can update SOC settings.",
      });
    }

    const { category, key } = req.params;
    const { value } = req.body;

    if (!ALLOWED_SETTINGS[category]) {
      return res.status(400).json({
        success: false,
        message: "Invalid settings category.",
      });
    }

    if (!ALLOWED_SETTINGS[category].includes(key)) {
      return res.status(400).json({
        success: false,
        message: "This setting key is not allowed.",
      });
    }

    if (value === undefined || value === null) {
      return res.status(400).json({
        success: false,
        message: "A setting value is required.",
      });
    }

    if (
      typeof value !== "object" ||
      Array.isArray(value)
    ) {
      return res.status(400).json({
        success: false,
        message: "Setting value must be a JSON object.",
      });
    }

    const serializedValue = JSON.stringify(value);

    if (serializedValue.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Setting value is too large.",
      });
    }

    await client.query("BEGIN");

    const existingResult = await client.query(
      `SELECT id, setting_value
       FROM soc_settings
       WHERE organization_id = $1
         AND setting_key = $2
       FOR UPDATE`,
      [member.organization_id, key]
    );

    const oldValue = existingResult.rows.length
      ? existingResult.rows[0].setting_value
      : null;

    const action = existingResult.rows.length
      ? "updated"
      : "created";

    const settingResult = await client.query(
      `INSERT INTO soc_settings (
         organization_id,
         setting_category,
         setting_key,
         setting_value,
         updated_by,
         updated_at
       )
       VALUES ($1, $2, $3, $4::jsonb, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (organization_id, setting_key)
       DO UPDATE SET
         setting_category = EXCLUDED.setting_category,
         setting_value = EXCLUDED.setting_value,
         updated_by = EXCLUDED.updated_by,
         updated_at = CURRENT_TIMESTAMP
       RETURNING
         id,
         setting_category,
         setting_key,
         setting_value,
         updated_by,
         created_at,
         updated_at`,
      [
        member.organization_id,
        category,
        key,
        serializedValue,
        member.id,
      ]
    );

    const savedSetting = settingResult.rows[0];

    await client.query(
      `INSERT INTO soc_settings_audit (
         organization_id,
         setting_id,
         changed_by,
         action,
         old_value,
         new_value,
         description
       )
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)`,
      [
        member.organization_id,
        savedSetting.id,
        member.id,
        action,
        oldValue === null ? null : JSON.stringify(oldValue),
        serializedValue,
        `${category}.${key} ${action} by ${member.full_name}`,
      ]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "SOC setting saved successfully.",
      data: savedSetting,
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update SOC setting error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to save SOC setting.",
    });
  } finally {
    client.release();
  }
};
