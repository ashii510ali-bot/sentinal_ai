
import { useCallback, useEffect, useState } from "react";

const API = "http://127.0.0.1:5000/api";

const getToken = () => localStorage.getItem("sentinelai_token");

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
};

async function apiRequest(path) {
  const token = getToken();

  if (!token) {
    throw new Error("Session expired. Please login again.");
  }

  const response = await fetch(`${API}${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status}).`
    );
  }

  if (data.success === false) {
    throw new Error(data.message || "Unable to load data.");
  }

  return data;
}

const categoryLabels = {
  security_policies: "Security Policies",
  ai_agents: "AI Agents",
  notifications: "Notifications",
  access_permissions: "Access Permissions",
  system_configuration: "System Configuration",
};

function extractRows(response, keys) {
  if (Array.isArray(response)) return response;

  for (const key of keys) {
    if (Array.isArray(response?.[key])) {
      return response[key];
    }

    if (Array.isArray(response?.data?.[key])) {
      return response.data[key];
    }
  }

  return [];
}

function ValueDisplay({ value }) {
  if (typeof value === "boolean") {
    return (
      <span
        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
          value
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            : "border-stone-500/30 bg-stone-500/10 text-stone-400"
        }`}
      >
        {value ? "Enabled" : "Disabled"}
      </span>
    );
  }

  if (value === null || value === undefined || value === "") {
    return (
      <span className="text-sm text-stone-500">
        Not configured
      </span>
    );
  }

  if (typeof value === "object") {
    return (
      <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#59452A] bg-[#17130F] p-3 text-xs leading-6 text-stone-300">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  return (
    <span className="break-words text-sm text-stone-200">
      {String(value)}
    </span>
  );
}

export default function SystemSettings() {
  const [settings, setSettings] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("settings");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [settingsResponse, auditResponse] = await Promise.all([
        apiRequest("/admin/settings"),
        apiRequest("/admin/settings/audit"),
      ]);

      const settingsRows = extractRows(settingsResponse, [
        "settings",
        "data",
      ]);

      const auditRows = extractRows(auditResponse, [
        "audit",
        "logs",
        "data",
      ]);

      setSettings(
        Array.isArray(settingsRows) ? settingsRows : []
      );

      setAuditLogs(
        Array.isArray(auditRows) ? auditRows : []
      );
    } catch (err) {
      console.error("System Settings Error:", err);

      setError(
        err.message || "Unable to load system settings."
      );

      setSettings([]);
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const groupedSettings = settings.reduce((groups, setting) => {
    const category = setting.setting_category || "other";

    if (!groups[category]) {
      groups[category] = [];
    }

    groups[category].push(setting);

    return groups;
  }, {});

  const tabs = [
    {
      id: "settings",
      label: "Configuration",
      count: settings.length,
    },
    {
      id: "audit",
      label: "Audit History",
      count: auditLogs.length,
    },
  ];

  return (
    <div className="min-h-screen space-y-6 bg-[#100F0C] p-4 text-stone-100 sm:p-6">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#D4A64F]">
            Administration / Settings
          </p>

          <h1 className="text-2xl font-bold text-[#F4E8D0] sm:text-3xl">
            System Settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-stone-400">
            Review organization security configuration, AI settings,
            notifications and configuration change history.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSettings}
          disabled={loading}
          className="rounded-xl border border-[#80602D] bg-[#2A2116] px-4 py-2.5 text-sm font-semibold text-[#E7B65F] transition hover:bg-[#382B1B] disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "↻ Refresh Settings"}
        </button>
      </div>

      {/* ACCESS INFORMATION */}
      <div className="rounded-2xl border border-[#80602D]/50 bg-gradient-to-r from-[#30271F] to-[#211B13] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4A64F]/40 bg-[#D4A64F]/10 text-xl text-[#E7B65F]">
              ◈
            </span>

            <div>
              <h2 className="font-semibold text-[#F4E8D0]">
                Configuration Access
              </h2>

              <p className="mt-1 text-sm text-stone-400">
                Admin access is currently read-only for SOC settings.
              </p>
            </div>
          </div>

          <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
            Read Only
          </span>
        </div>

        <p className="mt-4 border-t border-[#59452A] pt-4 text-xs leading-6 text-stone-400">
          SOC configuration changes remain subject to the existing SOC
          Manager authorization policy. This Admin screen does not
          modify those permissions.
        </p>
      </div>

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-4 text-sm text-red-300">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Unable to load settings</p>
              <p className="mt-1">{error}</p>
            </div>

            <button
              type="button"
              onClick={loadSettings}
              className="shrink-0 rounded-lg border border-red-400/30 px-3 py-1.5 text-xs hover:bg-red-500/10"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* TABS */}
      <div className="flex flex-wrap gap-2 border-b border-[#59452A]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-t-xl border-b-2 px-4 py-3 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "border-[#D4A64F] bg-[#2A2116] text-[#E7B65F]"
                : "border-transparent text-stone-400 hover:text-stone-200"
            }`}
          >
            {tab.label}

            <span className="ml-2 rounded-full bg-[#59452A]/50 px-2 py-0.5 text-xs">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* LOADING */}
      {loading ? (
        <div className="rounded-2xl border border-[#59452A] bg-[#211B13] p-12 text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#59452A] border-t-[#D4A64F]" />

          <p className="text-sm text-stone-400">
            Loading system configuration...
          </p>
        </div>
      ) : activeTab === "settings" ? (

        /* CONFIGURATION */
        <div className="space-y-5">
          {settings.length === 0 ? (
            <div className="rounded-2xl border border-[#59452A] bg-[#211B13] p-12 text-center">
              <p className="text-lg font-semibold text-stone-300">
                No settings found
              </p>

              <p className="mt-2 text-sm text-stone-500">
                No organization settings are currently available from the API.
              </p>
            </div>
          ) : (
            Object.entries(groupedSettings).map(([category, items]) => (
              <section
                key={category}
                className="overflow-hidden rounded-2xl border border-[#59452A] bg-[#211B13]"
              >
                <div className="flex items-center justify-between border-b border-[#59452A] bg-[#30271F] px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-[#F4E8D0]">
                      {categoryLabels[category] ||
                        category.replaceAll("_", " ")}
                    </h2>

                    <p className="mt-1 text-xs text-stone-500">
                      {items.length} configuration item(s)
                    </p>
                  </div>

                  <span className="rounded-lg border border-[#80602D]/50 bg-[#D4A64F]/10 px-3 py-1 text-xs text-[#E7B65F]">
                    Read Only
                  </span>
                </div>

                <div className="divide-y divide-[#59452A]/50">
                  {items.map((setting) => (
                    <div
                      key={setting.id || setting.setting_key}
                      className="grid grid-cols-1 gap-3 p-5 md:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.5fr)]"
                    >
                      <div>
                        <p className="break-words text-sm font-semibold capitalize text-stone-200">
                          {(setting.setting_key || "Setting").replaceAll("_", " ")}
                        </p>

                        <p className="mt-1 text-xs text-stone-500">
                          Updated: {formatDate(setting.updated_at)}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <ValueDisplay value={setting.setting_value} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      ) : (

        /* AUDIT HISTORY */
        <section className="overflow-hidden rounded-2xl border border-[#59452A] bg-[#211B13]">
          <div className="border-b border-[#59452A] p-5">
            <h2 className="font-semibold text-[#F4E8D0]">
              Settings Audit History
            </h2>

            <p className="mt-1 text-xs text-stone-500">
              Recorded changes to organization settings.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#30271F] text-xs uppercase tracking-wider text-stone-400">
                <tr>
                  <th className="px-5 py-4 font-semibold">Setting</th>
                  <th className="px-5 py-4 font-semibold">Action</th>
                  <th className="px-5 py-4 font-semibold">Description</th>
                  <th className="px-5 py-4 font-semibold">Changed By</th>
                  <th className="px-5 py-4 font-semibold">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#59452A]/50">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="px-5 py-12 text-center text-stone-500"
                    >
                      No settings audit records found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log, index) => (
                    <tr
                      key={log.id || index}
                      className="hover:bg-[#30271F]/50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-stone-200">
                          {log.setting_key ||
                            log.setting_name ||
                            log.setting_id ||
                            "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full border border-[#80602D]/50 bg-[#D4A64F]/10 px-3 py-1 text-xs text-[#E7B65F]">
                          {log.action || "Updated"}
                        </span>
                      </td>

                      <td className="max-w-xs px-5 py-4 text-xs text-stone-400">
                        {log.description || "—"}
                      </td>

                      <td className="px-5 py-4 text-stone-300">
                        {log.changed_by_name ||
                          log.full_name ||
                          log.changed_by ||
                          "—"}
                      </td>

                      <td className="px-5 py-4 text-xs text-stone-400">
                        {formatDate(log.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
