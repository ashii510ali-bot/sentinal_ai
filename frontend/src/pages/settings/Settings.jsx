import { useEffect, useState } from "react";
import {
  Shield,
  Bot,
  Bell,
  LockKeyhole,
  Server,
  History,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Activity,
  Clock3,
  Settings2,
  Info,
} from "lucide-react";

const API_BASE_URL = "http://127.0.0.1:5000/api";

const DEFAULT_SETTINGS = {
  security_policies: {
    alert_thresholds: {
      medium: 40,
      high: 70,
      critical: 90,
    },
    escalation_rules: {
      critical: 5,
      high: 15,
      medium: 60,
    },
    auto_isolation: {
      enabled: false,
    },
  },
  ai_agents: {
    enabled_agents: {
      threat_detection: true,
      phishing_detection: true,
      incident_response: true,
      log_analysis: true,
      vulnerability_assessment: true,
      soc_assistant: true,
    },
  },
  notifications: {
    critical_alerts: { enabled: true },
    incident_updates: { enabled: true },
    phishing_alerts: { enabled: true },
    email_notifications: { enabled: false },
    weekly_reports: { enabled: true },
  },
  system_configuration: {
    system_preferences: {
      timezone: "Asia/Karachi",
      log_retention_days: 90,
      maintenance_mode: false,
    },
  },
};

const SECTIONS = [
  { id: "security", label: "Security Policies", icon: Shield },
  { id: "agents", label: "AI Agents", icon: Bot },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "access", label: "Access & Permissions", icon: LockKeyhole },
  { id: "system", label: "System Configuration", icon: Server },
  { id: "audit", label: "Audit Activity", icon: History },
];

const AGENTS = [
  ["threat_detection", "Threat Detection", "Identifies suspicious URLs and security threats."],
  ["phishing_detection", "Phishing Detection", "Analyzes phishing emails and messages."],
  ["incident_response", "Incident Response", "Assists with security incident investigations."],
  ["log_analysis", "Log Analysis", "Analyzes security logs and activity."],
  ["vulnerability_assessment", "Vulnerability Assessment", "Reviews potential system vulnerabilities."],
  ["soc_assistant", "SOC Assistant", "Provides SOC investigation guidance."],
];

const ROLES = [
  ["soc_manager", "SOC Manager", "Manage SOC operations and settings"],
  ["tier_1_analyst", "Tier 1 Analyst", "Monitor alerts and perform initial triage"],
  ["tier_2_analyst", "Tier 2 Analyst", "Investigate escalated security incidents"],
  ["tier_3_analyst", "Tier 3 Analyst", "Perform advanced threat investigations"],
  ["incident_responder", "Incident Responder", "Handle and resolve security incidents"],
];

function Toggle({ checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${
        checked ? "bg-amber-500" : "bg-stone-700"
      } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      aria-checked={checked}
      role="switch"
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
          checked ? "left-6" : "left-1"
        }`}
      />
    </button>
  );
}

function SettingCard({ title, description, children }) {
  return (
    <div className="rounded-2xl border border-amber-900/40 bg-gradient-to-br from-[#29221b] to-[#211c17] p-5 shadow-lg shadow-black/10">
      <div className="mb-5">
        <h3 className="text-base font-semibold text-amber-100">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-stone-400">{description}</p>
        )}
      </div>
      <div className="space-y-5">{children}</div>
    </div>
  );
}

function SettingRow({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 border-b border-stone-700/50 pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-stone-200">{title}</p>
        {description && (
          <p className="mt-1 text-xs text-stone-500">{description}</p>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function NumberInput({ value, onChange, disabled, min = 0, max = 100 }) {
  return (
    <input
      type="number"
      min={min}
      max={max}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(Number(event.target.value))}
      className="w-24 rounded-lg border border-amber-900/50 bg-[#17130f] px-3 py-2 text-sm text-amber-100 outline-none focus:border-amber-500 disabled:opacity-50"
    />
  );
}

export default function Settings() {
  const [activeSection, setActiveSection] = useState("security");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [auditLogs, setAuditLogs] = useState([]);
  const [canUpdate, setCanUpdate] = useState(false);
  const [userRole, setUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () => localStorage.getItem("sentinelai_token");

  const request = async (url, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error("Your SOC session is missing. Please log in again when SOC login is connected.");
    }

    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Request failed.");
    }

    return result;
  };

  const loadSettings = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await request("/soc/settings");

      const saved = result.data?.settings || {};

      setSettings((previous) => ({
        ...previous,
        ...saved,
        security_policies: {
          ...previous.security_policies,
          ...(saved.security_policies || {}),
        },
        ai_agents: {
          ...previous.ai_agents,
          ...(saved.ai_agents || {}),
        },
        notifications: {
          ...previous.notifications,
          ...(saved.notifications || {}),
        },
        system_configuration: {
          ...previous.system_configuration,
          ...(saved.system_configuration || {}),
        },
      }));

      setAuditLogs(result.data?.auditLogs || []);
      setCanUpdate(Boolean(result.data?.permissions?.canUpdate));
      setUserRole(result.data?.permissions?.role || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateValue = (category, key, field, value) => {
    setSettings((previous) => ({
      ...previous,
      [category]: {
        ...previous[category],
        [key]: {
          ...previous[category][key],
          [field]: value,
        },
      },
    }));
  };

  const saveSetting = async (category, key) => {
    if (!canUpdate) {
      setError("Only the SOC Manager can update organization settings.");
      return;
    }

    const saveId = `${category}.${key}`;
    setSaving(saveId);
    setError("");
    setSuccess("");

    try {
      await request(`/soc/settings/${category}/${key}`, {
        method: "PUT",
        body: JSON.stringify({
          value: settings[category][key],
        }),
      });

      setSuccess("Setting saved successfully.");
      await loadSettings();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving("");
    }
  };

  const saveButton = (category, key) => {
    const saveId = `${category}.${key}`;

    return (
      <button
        type="button"
        onClick={() => saveSetting(category, key)}
        disabled={!canUpdate || saving === saveId}
        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-600 to-yellow-600 px-4 py-2 text-xs font-semibold text-[#21170d] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {saving === saveId ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Save size={14} />
        )}
        Save Changes
      </button>
    );
  };

  const currentSection = SECTIONS.find(
    (section) => section.id === activeSection
  );

  return (
    <div className="min-h-screen bg-[#17130f] p-4 text-stone-200 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-500">
              <Settings2 size={15} />
              SOC Administration
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-amber-50">
              Settings
            </h1>

            <p className="mt-2 text-sm text-stone-400">
              Configure security policies, SOC preferences and system settings.
            </p>
          </div>

          <button
            type="button"
            onClick={loadSettings}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-800/50 bg-[#29221b] px-4 py-3 text-sm text-amber-200 transition hover:border-amber-500"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh Settings
          </button>
        </div>

        {/* STATUS MESSAGES */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-900/50 bg-red-950/30 p-4 text-sm text-red-300">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4 text-sm text-emerald-300">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* SUMMARY */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-amber-900/40 bg-gradient-to-br from-[#332719] to-[#241c14] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-400">Access Level</span>
              <LockKeyhole className="text-amber-500" size={20} />
            </div>
            <p className="mt-3 text-xl font-bold text-amber-100">
              {userRole ? userRole.replaceAll("_", " ") : "Checking access"}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              {canUpdate ? "Settings editing enabled" : "Read-only access"}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/40 bg-gradient-to-br from-[#29251d] to-[#211c16] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-400">AI Agents</span>
              <Bot className="text-amber-500" size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-amber-100">6</p>
            <p className="mt-1 text-xs text-stone-500">
              Registered agent services
            </p>
          </div>

          <div className="rounded-2xl border border-amber-900/40 bg-gradient-to-br from-[#29251d] to-[#211c16] p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-400">Recent Changes</span>
              <History className="text-amber-500" size={20} />
            </div>
            <p className="mt-3 text-2xl font-bold text-amber-100">
              {auditLogs.length}
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Audit records returned
            </p>
          </div>
        </div>

        {/* SETTINGS LAYOUT */}
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* SIDEBAR */}
          <aside className="h-fit rounded-2xl border border-amber-900/40 bg-[#211c17] p-3">
            <p className="px-3 pb-3 pt-2 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-500">
              Configuration
            </p>

            <div className="space-y-1">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const active = activeSection === section.id;

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setActiveSection(section.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-amber-700/40 bg-gradient-to-r from-amber-600/20 to-yellow-600/5 text-amber-300"
                        : "text-stone-400 hover:bg-[#30271e] hover:text-amber-100"
                    }`}
                  >
                    <Icon size={17} />
                    <span className="flex-1">{section.label}</span>
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-amber-900/30 bg-[#191510] p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Activity size={14} />
                SOC Configuration
              </div>
              <p className="mt-2 text-xs leading-5 text-stone-500">
                Organization-level settings are stored in the shared PostgreSQL database.
              </p>
            </div>
          </aside>

          {/* CONTENT */}
          <main className="min-w-0 space-y-5">
            <div className="flex items-center gap-3 border-b border-amber-900/30 pb-4">
              {currentSection && (
                <>
                  <div className="rounded-xl border border-amber-800/40 bg-amber-500/10 p-3 text-amber-400">
                    <currentSection.icon size={21} />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-amber-50">
                      {currentSection.label}
                    </h2>
                    <p className="mt-1 text-xs text-stone-500">
                      Organization-wide SOC configuration
                    </p>
                  </div>
                </>
              )}
            </div>

            {loading ? (
              <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-amber-300">
                <Loader2 className="animate-spin" size={22} />
                Loading SOC settings...
              </div>
            ) : (
              <>
                {/* SECURITY POLICIES */}
                {activeSection === "security" && (
                  <>
                    <SettingCard
                      title="Alert Severity Thresholds"
                      description="Configure the risk score thresholds used as SOC policy preferences."
                    >
                      {["medium", "high", "critical"].map((level) => (
                        <SettingRow
                          key={level}
                          title={`${level.charAt(0).toUpperCase()}${level.slice(1)} Risk`}
                          description={`Risk score threshold for ${level} alerts`}
                        >
                          <NumberInput
                            value={settings.security_policies.alert_thresholds[level]}
                            disabled={!canUpdate}
                            onChange={(value) =>
                              updateValue(
                                "security_policies",
                                "alert_thresholds",
                                level,
                                value
                              )
                            }
                          />
                        </SettingRow>
                      ))}
                      {saveButton("security_policies", "alert_thresholds")}
                    </SettingCard>

                    <SettingCard
                      title="Incident Escalation Preferences"
                      description="Preferred escalation time in minutes for each severity."
                    >
                      {["critical", "high", "medium"].map((level) => (
                        <SettingRow
                          key={level}
                          title={`${level.charAt(0).toUpperCase()}${level.slice(1)} escalation`}
                          description="Target escalation time in minutes"
                        >
                          <NumberInput
                            min={1}
                            max={1440}
                            value={settings.security_policies.escalation_rules[level]}
                            disabled={!canUpdate}
                            onChange={(value) =>
                              updateValue(
                                "security_policies",
                                "escalation_rules",
                                level,
                                value
                              )
                            }
                          />
                        </SettingRow>
                      ))}
                      {saveButton("security_policies", "escalation_rules")}
                    </SettingCard>

                    <SettingCard
                      title="Automatic Isolation Preference"
                      description="Store the organization's preference for automatic isolation."
                    >
                      <SettingRow
                        title="Automatic isolation"
                        description="Preference only; automated isolation is not activated by this setting yet."
                      >
                        <Toggle
                          checked={settings.security_policies.auto_isolation.enabled}
                          disabled={!canUpdate}
                          onChange={(value) =>
                            updateValue(
                              "security_policies",
                              "auto_isolation",
                              "enabled",
                              value
                            )
                          }
                        />
                      </SettingRow>
                      {saveButton("security_policies", "auto_isolation")}
                    </SettingCard>
                  </>
                )}

                {/* AI AGENTS */}
                {activeSection === "agents" && (
                  <>
                    <SettingCard
                      title="Registered AI Agents"
                      description="The six existing agents connected to the SentinelAI agent system."
                    >
                      {AGENTS.map(([key, name, description]) => (
                        <SettingRow
                          key={key}
                          title={name}
                          description={description}
                        >
                          <span className="rounded-full border border-emerald-800/40 bg-emerald-950/30 px-3 py-1 text-xs text-emerald-300">
                            Registered
                          </span>
                        </SettingRow>
                      ))}
                    </SettingCard>

                    <SettingCard
                      title="AI Runtime Configuration"
                      description="Current shared AI processing configuration."
                    >
                      <SettingRow title="AI Model" description="Shared model used by all six agents">
                        <span className="rounded-lg border border-amber-900/40 bg-[#17130f] px-3 py-2 text-xs text-amber-200">
                          qwen2.5:3b
                        </span>
                      </SettingRow>

                      <SettingRow title="Queue Processing" description="One task is processed at a time">
                        <span className="rounded-full border border-emerald-800/40 bg-emerald-950/30 px-3 py-1 text-xs text-emerald-300">
                          Sequential
                        </span>
                      </SettingRow>

                      <SettingRow title="Concurrent Workers" description="Configured to protect available system memory">
                        <span className="text-sm font-semibold text-amber-200">1 worker</span>
                      </SettingRow>

                      <div className="flex gap-3 rounded-xl border border-amber-800/30 bg-amber-950/10 p-3 text-xs leading-5 text-amber-200/80">
                        <Info size={17} className="mt-0.5 shrink-0 text-amber-400" />
                        Agent enable/disable controls are not exposed here because the current queue and orchestrator do not yet enforce per-agent settings.
                      </div>
                    </SettingCard>
                  </>
                )}

                {/* NOTIFICATIONS */}
                {activeSection === "notifications" && (
                  <SettingCard
                    title="Notification Preferences"
                    description="Save organization notification preferences."
                  >
                    {[
                      ["critical_alerts", "Critical Security Alerts", "Preference for critical alert notifications."],
                      ["incident_updates", "Incident Updates", "Preference for incident status updates."],
                      ["phishing_alerts", "Phishing Alerts", "Preference for phishing detection notifications."],
                      ["email_notifications", "Email Notifications", "Preference for email delivery."],
                      ["weekly_reports", "Weekly Reports", "Preference for weekly security reports."],
                    ].map(([key, title, description]) => (
                      <SettingRow
                        key={key}
                        title={title}
                        description={description}
                      >
                        <Toggle
                          checked={settings.notifications[key].enabled}
                          disabled={!canUpdate}
                          onChange={(value) =>
                            updateValue("notifications", key, "enabled", value)
                          }
                        />
                      </SettingRow>
                    ))}

                    <div className="flex gap-3 rounded-xl border border-amber-800/30 bg-amber-950/10 p-3 text-xs leading-5 text-amber-200/80">
                      <Info size={17} className="mt-0.5 shrink-0 text-amber-400" />
                      These preferences are saved in PostgreSQL. Actual email delivery and notification filtering require integration with the notification services.
                    </div>

                    <div className="flex justify-end">
                      {saveButton("notifications", "critical_alerts")}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "incident_updates",
                        "phishing_alerts",
                        "email_notifications",
                        "weekly_reports",
                      ].map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => saveSetting("notifications", key)}
                          disabled={!canUpdate || saving === `notifications.${key}`}
                          className="rounded-lg border border-amber-800/40 px-3 py-2 text-xs text-amber-200 hover:bg-amber-900/20 disabled:opacity-40"
                        >
                          Save {key.replaceAll("_", " ")}
                        </button>
                      ))}
                    </div>
                  </SettingCard>
                )}

                {/* ACCESS PERMISSIONS */}
                {activeSection === "access" && (
                  <>
                    <SettingCard
                      title="SOC Role Structure"
                      description="Current SOC role categories. Role assignment is managed separately by Admin."
                    >
                      {ROLES.map(([role, title, description]) => (
                        <SettingRow
                          key={role}
                          title={title}
                          description={description}
                        >
                          <span className="rounded-lg border border-amber-900/40 bg-[#17130f] px-3 py-2 text-xs text-stone-300">
                            {role}
                          </span>
                        </SettingRow>
                      ))}
                    </SettingCard>

                    <div className="flex gap-3 rounded-xl border border-amber-800/30 bg-amber-950/10 p-4 text-sm leading-6 text-amber-200/80">
                      <Info size={19} className="mt-0.5 shrink-0 text-amber-400" />
                      SOC role assignment and permission changes are read-only here. Only the Admin dashboard will manage SOC account approvals and role assignments. Users cannot elevate their own access.
                    </div>
                  </>
                )}

                {/* SYSTEM CONFIGURATION */}
                {activeSection === "system" && (
                  <>
                    <SettingCard
                      title="Organization Preferences"
                      description="General organization-level preferences stored in PostgreSQL."
                    >
                      <SettingRow
                        title="Timezone"
                        description="Timezone preference for organization reports and displays"
                      >
                        <select
                          value={settings.system_configuration.system_preferences.timezone}
                          disabled={!canUpdate}
                          onChange={(event) =>
                            updateValue(
                              "system_configuration",
                              "system_preferences",
                              "timezone",
                              event.target.value
                            )
                          }
                          className="rounded-lg border border-amber-900/50 bg-[#17130f] px-3 py-2 text-sm text-amber-100 outline-none disabled:opacity-50"
                        >
                          <option value="Asia/Karachi">Asia/Karachi</option>
                          <option value="UTC">UTC</option>
                          <option value="Asia/Dubai">Asia/Dubai</option>
                          <option value="Europe/London">Europe/London</option>
                          <option value="America/New_York">America/New York</option>
                        </select>
                      </SettingRow>

                      <SettingRow
                        title="Log Retention"
                        description="Preferred retention period in days"
                      >
                        <NumberInput
                          min={7}
                          max={3650}
                          value={settings.system_configuration.system_preferences.log_retention_days}
                          disabled={!canUpdate}
                          onChange={(value) =>
                            updateValue(
                              "system_configuration",
                              "system_preferences",
                              "log_retention_days",
                              value
                            )
                          }
                        />
                      </SettingRow>

                      <SettingRow
                        title="Maintenance Mode"
                        description="Stored preference only; does not change server availability."
                      >
                        <Toggle
                          checked={settings.system_configuration.system_preferences.maintenance_mode}
                          disabled={!canUpdate}
                          onChange={(value) =>
                            updateValue(
                              "system_configuration",
                              "system_preferences",
                              "maintenance_mode",
                              value
                            )
                          }
                        />
                      </SettingRow>

                      {saveButton("system_configuration", "system_preferences")}
                    </SettingCard>

                    <SettingCard
                      title="Platform Information"
                      description="Current SentinelAI runtime architecture."
                    >
                      <SettingRow title="Backend" description="Node.js and Express">
                        <span className="text-xs text-emerald-300">Configured</span>
                      </SettingRow>
                      <SettingRow title="Database" description="Shared PostgreSQL database">
                        <span className="text-xs text-emerald-300">Configured</span>
                      </SettingRow>
                      <SettingRow title="AI Processing" description="Ollama local model">
                        <span className="text-xs text-amber-200">qwen2.5:3b</span>
                      </SettingRow>
                    </SettingCard>
                  </>
                )}

                {/* AUDIT LOGS */}
                {activeSection === "audit" && (
                  <SettingCard
                    title="Settings Audit History"
                    description="Recent changes recorded in the SOC settings audit table."
                  >
                    {auditLogs.length === 0 ? (
                      <div className="py-10 text-center">
                        <Clock3 size={30} className="mx-auto text-stone-600" />
                        <p className="mt-3 text-sm text-stone-400">
                          No settings activity recorded yet.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="rounded-xl border border-stone-700/50 bg-[#191510] p-4"
                          >
                            <div className="flex flex-col justify-between gap-2 sm:flex-row">
                              <div>
                                <p className="text-sm font-semibold text-amber-100">
                                  {log.description || `Setting ${log.action}`}
                                </p>
                                <p className="mt-1 text-xs text-stone-500">
                                  Changed by: {log.changed_by_name || "Unknown user"}
                                </p>
                              </div>

                              <span className="h-fit rounded-full border border-amber-800/40 bg-amber-950/20 px-3 py-1 text-xs text-amber-300">
                                {log.action}
                              </span>
                            </div>

                            <p className="mt-3 text-xs text-stone-500">
                              {log.created_at
                                ? new Date(log.created_at).toLocaleString()
                                : "Date unavailable"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </SettingCard>
                )}
              </>
            )}
          </main>
        </div>

        {/* FOOTER */}
        <div className="flex flex-col justify-between gap-2 border-t border-amber-900/30 pt-5 text-xs text-stone-600 sm:flex-row">
          <p>SentinelAI SOC Settings</p>
          <p>Organization-level configuration</p>
        </div>
      </div>
    </div>
  );
}
