
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Search,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Globe,
  Mail,
  MessageSquare,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:5000/api/admin/security-monitoring";

const initialOverview = {
  scans: {
    total_scans: 0,
    safe_scans: 0,
    low_risk_scans: 0,
    medium_risk_scans: 0,
    high_risk_scans: 0,
    critical_scans: 0,
    threats_found: 0,
  },
  alerts: {
    total_alerts: 0,
    critical_alerts: 0,
    high_alerts: 0,
    medium_alerts: 0,
    low_alerts: 0,
    active_alerts: 0,
    resolved_alerts: 0,
    unread_alerts: 0,
  },
  recentAlerts: [],
  recentScans: [],
};

const severityStyles = {
  critical: "border-red-500/30 bg-red-500/10 text-red-300",
  high: "border-orange-500/30 bg-orange-500/10 text-orange-300",
  medium: "border-yellow-500/30 bg-yellow-500/10 text-yellow-300",
  low: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  safe: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
};

const formatCount = (value) => Number(value || 0).toLocaleString();

function SeverityBadge({ value }) {
  const severity = String(value || "unknown").toLowerCase();

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
        severityStyles[severity] ||
        "border-stone-500/30 bg-stone-500/10 text-stone-300"
      }`}
    >
      {severity}
    </span>
  );
}

function StatCard({ title, value, subtitle, icon: Icon, accent = "gold" }) {
  const accentStyles = {
    gold: "text-amber-300 bg-amber-400/10 border-amber-400/20",
    red: "text-red-300 bg-red-400/10 border-red-400/20",
    orange: "text-orange-300 bg-orange-400/10 border-orange-400/20",
    teal: "text-teal-300 bg-teal-400/10 border-teal-400/20",
  };

  return (
    <div className="rounded-2xl border border-[#57452b]/50 bg-gradient-to-br from-[#30271d] to-[#211a13] p-5 shadow-lg shadow-black/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[#b9a98f]">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#f4e8d2]">
            {formatCount(value)}
          </p>
          <p className="mt-2 text-xs text-[#a99a82]">{subtitle}</p>
        </div>
        <div className={`rounded-xl border p-3 ${accentStyles[accent]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <ShieldCheck size={35} className="mb-3 text-[#b99455]" />
      <p className="text-sm font-medium text-[#e7d7bc]">{message}</p>
    </div>
  );
}

function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#57452b]/40 px-5 py-4">
      <p className="text-xs text-[#a99a82]">
        Page {pagination.currentPage} of {pagination.totalPages} ·{" "}
        {formatCount(pagination.totalRecords)} records
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.currentPage <= 1}
          onClick={() => onPageChange(pagination.currentPage - 1)}
          className="rounded-lg border border-[#665237]/60 p-2 text-[#e5c88f] transition hover:bg-[#443522] disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft size={17} />
        </button>

        <button
          type="button"
          disabled={pagination.currentPage >= pagination.totalPages}
          onClick={() => onPageChange(pagination.currentPage + 1)}
          className="rounded-lg border border-[#665237]/60 p-2 text-[#e5c88f] transition hover:bg-[#443522] disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default function SecurityMonitoring() {
  const [overview, setOverview] = useState(initialOverview);
  const [activeTab, setActiveTab] = useState("overview");

  const [alerts, setAlerts] = useState([]);
  const [scans, setScans] = useState([]);

  const [alertPagination, setAlertPagination] = useState(null);
  const [scanPagination, setScanPagination] = useState(null);

  const [alertPage, setAlertPage] = useState(1);
  const [scanPage, setScanPage] = useState(1);

  const [alertSearch, setAlertSearch] = useState("");
  const [alertSeverity, setAlertSeverity] = useState("");
  const [alertStatus, setAlertStatus] = useState("");
  const [alertFilter, setAlertFilter] = useState("all");

  const [scanSearch, setScanSearch] = useState("");
  const [scanType, setScanType] = useState("");
  const [scanRisk, setScanRisk] = useState("");

  const [loadingOverview, setLoadingOverview] = useState(true);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [loadingScans, setLoadingScans] = useState(false);
  const [error, setError] = useState("");

  const [selectedAlert, setSelectedAlert] = useState(null);
  const [selectedScan, setSelectedScan] = useState(null);

  const getHeaders = () => {
    const token = localStorage.getItem("sentinelai_token");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const request = async (url) => {
    const response = await fetch(url, {
      method: "GET",
      headers: getHeaders(),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result.message || `Request failed with status ${response.status}`
      );
    }

    return result;
  };

  const fetchOverview = useCallback(async () => {
    setLoadingOverview(true);

    try {
      const result = await request(`${API_BASE}/overview`);
      setOverview({
        ...initialOverview,
        ...(result.data || {}),
      });
    } catch (err) {
      setError(err.message || "Unable to load security overview.");
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const fetchAlerts = useCallback(async () => {
    setLoadingAlerts(true);

    try {
      const params = new URLSearchParams({
        page: String(alertPage),
        limit: "10",
        filter: alertFilter,
      });

      if (alertSearch.trim()) params.set("search", alertSearch.trim());
      if (alertSeverity) params.set("severity", alertSeverity);
      if (alertStatus) params.set("status", alertStatus);

      const result = await request(
        `${API_BASE}/alerts?${params.toString()}`
      );

      setAlerts(result.alerts || []);
      setAlertPagination(result.pagination || null);
      setError("");
    } catch (err) {
      setAlerts([]);
      setError(err.message || "Unable to load security alerts.");
    } finally {
      setLoadingAlerts(false);
    }
  }, [alertPage, alertSearch, alertSeverity, alertStatus, alertFilter]);

  const fetchScans = useCallback(async () => {
    setLoadingScans(true);

    try {
      const params = new URLSearchParams({
        page: String(scanPage),
        limit: "10",
      });

      if (scanSearch.trim()) params.set("search", scanSearch.trim());
      if (scanType) params.set("scanType", scanType);
      if (scanRisk) params.set("riskLevel", scanRisk);

      const result = await request(
        `${API_BASE}/scans?${params.toString()}`
      );

      setScans(result.scans || []);
      setScanPagination(result.pagination || null);
      setError("");
    } catch (err) {
      setScans([]);
      setError(err.message || "Unable to load scan history.");
    } finally {
      setLoadingScans(false);
    }
  }, [scanPage, scanSearch, scanType, scanRisk]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeTab === "alerts") fetchAlerts();
  }, [activeTab, fetchAlerts]);

  useEffect(() => {
    if (activeTab === "scans") fetchScans();
  }, [activeTab, fetchScans]);

  const refreshCurrentTab = () => {
    setError("");

    if (activeTab === "overview") {
      fetchOverview();
    } else if (activeTab === "alerts") {
      fetchAlerts();
    } else {
      fetchScans();
    }
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "alerts", label: "Security Alerts", icon: AlertTriangle },
    { id: "scans", label: "Scan History", icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen space-y-6 bg-[#100f0c] p-4 text-[#f2e6d1] sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#c39b58]">
            <span className="h-2 w-2 rounded-full bg-[#d9ad61]" />
            Admin Control Center
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#f4e8d2] sm:text-3xl">
            Security Monitoring
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#a99a82]">
            Organization-wide visibility into security scans, threats and
            alerts.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshCurrentTab}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#8a6a39]/50 bg-[#302519] px-4 py-2.5 text-sm font-semibold text-[#edcf96] transition hover:bg-[#443522]"
        >
          <RefreshCw
            size={16}
            className={
              loadingOverview || loadingAlerts || loadingScans
                ? "animate-spin"
                : ""
            }
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">{error}</div>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-[#57452b]/50 pb-3">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setError("");
              setActiveTab(id);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === id
                ? "border border-[#b68b48]/50 bg-gradient-to-r from-[#6d5028]/50 to-[#3b2c1b] text-[#f5d99e]"
                : "border border-transparent text-[#a99a82] hover:border-[#57452b]/60 hover:bg-[#211a13]"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          {loadingOverview ? (
            <div className="rounded-2xl border border-[#57452b]/50 bg-[#211a13] p-10 text-center text-sm text-[#b9a98f]">
              Loading organization security data...
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Scans"
                  value={overview.scans.total_scans}
                  subtitle="Organization scan activity"
                  icon={Activity}
                  accent="gold"
                />
                <StatCard
                  title="Threats Found"
                  value={overview.scans.threats_found}
                  subtitle="Medium, high and critical scans"
                  icon={ShieldAlert}
                  accent="red"
                />
                <StatCard
                  title="Active Alerts"
                  value={overview.alerts.active_alerts}
                  subtitle="Alerts requiring attention"
                  icon={AlertTriangle}
                  accent="orange"
                />
                <StatCard
                  title="Unread Alerts"
                  value={overview.alerts.unread_alerts}
                  subtitle="Alerts not yet marked as read"
                  icon={Eye}
                  accent="teal"
                />
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="rounded-2xl border border-[#57452b]/50 bg-gradient-to-br from-[#2b2319] to-[#201911] p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold text-[#f0dfc1]">
                        Scan Risk Distribution
                      </h2>
                      <p className="mt-1 text-xs text-[#a99a82]">
                        Risk levels across organization scans
                      </p>
                    </div>
                    <ShieldCheck className="text-[#d6ad68]" size={21} />
                  </div>

                  <div className="space-y-4">
                    {[
                      ["Safe", overview.scans.safe_scans, "bg-emerald-400"],
                      ["Low", overview.scans.low_risk_scans, "bg-sky-400"],
                      ["Medium", overview.scans.medium_risk_scans, "bg-yellow-400"],
                      ["High", overview.scans.high_risk_scans, "bg-orange-400"],
                      ["Critical", overview.scans.critical_scans, "bg-red-400"],
                    ].map(([label, value, color]) => {
                      const total = Number(overview.scans.total_scans || 0);
                      const percentage = total
                        ? Math.min((Number(value || 0) / total) * 100, 100)
                        : 0;

                      return (
                        <div key={label}>
                          <div className="mb-2 flex justify-between text-xs">
                            <span className="text-[#c9b99e]">{label}</span>
                            <span className="font-semibold text-[#ead9bb]">
                              {formatCount(value)}{" "}
                              <span className="text-[#96866e]">
                                ({percentage.toFixed(1)}%)
                              </span>
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#17130f]">
                            <div
                              className={`h-full rounded-full ${color}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#57452b]/50 bg-gradient-to-br from-[#2b2319] to-[#201911] p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold text-[#f0dfc1]">
                        Alert Summary
                      </h2>
                      <p className="mt-1 text-xs text-[#a99a82]">
                        Current organization alert breakdown
                      </p>
                    </div>
                    <AlertTriangle className="text-[#d6ad68]" size={21} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ["Critical", overview.alerts.critical_alerts, "text-red-300"],
                      ["High", overview.alerts.high_alerts, "text-orange-300"],
                      ["Medium", overview.alerts.medium_alerts, "text-yellow-300"],
                      ["Low", overview.alerts.low_alerts, "text-sky-300"],
                      ["Active", overview.alerts.active_alerts, "text-amber-300"],
                      ["Resolved", overview.alerts.resolved_alerts, "text-teal-300"],
                    ].map(([label, value, color]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-[#57452b]/40 bg-[#19140f]/70 p-4"
                      >
                        <p className="text-xs text-[#a99a82]">{label}</p>
                        <p className={`mt-2 text-2xl font-bold ${color}`}>
                          {formatCount(value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className="overflow-hidden rounded-2xl border border-[#57452b]/50 bg-[#211a13]">
                  <div className="flex items-center justify-between border-b border-[#57452b]/40 p-5">
                    <h2 className="font-semibold text-[#f0dfc1]">
                      Recent Security Alerts
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("alerts")}
                      className="text-xs font-semibold text-[#d6ad68] hover:text-[#f4d99e]"
                    >
                      View all
                    </button>
                  </div>

                  {overview.recentAlerts.length === 0 ? (
                    <EmptyState message="No security alerts found." />
                  ) : (
                    <div className="divide-y divide-[#57452b]/30">
                      {overview.recentAlerts.map((alert) => (
                        <button
                          type="button"
                          key={alert.id}
                          onClick={() => {
                            setSelectedAlert(alert);
                            setActiveTab("alerts");
                          }}
                          className="flex w-full items-start justify-between gap-3 p-4 text-left transition hover:bg-[#302519]/60"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#ead9bb]">
                              {alert.title}
                            </p>
                            <p className="mt-1 text-xs text-[#a99a82]">
                              {alert.user_name || alert.user_email || "Unknown user"}
                            </p>
                            <p className="mt-1 text-xs text-[#82745f]">
                              {formatDate(alert.created_at)}
                            </p>
                          </div>
                          <SeverityBadge value={alert.severity} />
                        </button>
                      ))}
                    </div>
                  )}
                </section>

                <section className="overflow-hidden rounded-2xl border border-[#57452b]/50 bg-[#211a13]">
                  <div className="flex items-center justify-between border-b border-[#57452b]/40 p-5">
                    <h2 className="font-semibold text-[#f0dfc1]">
                      Recent Scans
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("scans")}
                      className="text-xs font-semibold text-[#d6ad68] hover:text-[#f4d99e]"
                    >
                      View all
                    </button>
                  </div>

                  {overview.recentScans.length === 0 ? (
                    <EmptyState message="No scans found." />
                  ) : (
                    <div className="divide-y divide-[#57452b]/30">
                      {overview.recentScans.map((scan) => (
                        <button
                          type="button"
                          key={scan.id}
                          onClick={() => {
                            setSelectedScan(scan);
                            setActiveTab("scans");
                          }}
                          className="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-[#302519]/60"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium capitalize text-[#ead9bb]">
                              {scan.scan_type} scan
                            </p>
                            <p className="mt-1 truncate text-xs text-[#a99a82]">
                              {scan.user_name || scan.user_email || "Unknown user"}
                            </p>
                            <p className="mt-1 text-xs text-[#82745f]">
                              {formatDate(scan.scanned_at)}
                            </p>
                          </div>
                          <SeverityBadge value={scan.risk_level} />
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === "alerts" && (
        <section className="overflow-hidden rounded-2xl border border-[#57452b]/50 bg-gradient-to-br from-[#2b2319] to-[#201911]">
          <div className="border-b border-[#57452b]/40 p-5">
            <div className="mb-4">
              <h2 className="font-semibold text-[#f0dfc1]">
                Organization Security Alerts
              </h2>
              <p className="mt-1 text-xs text-[#a99a82]">
                Read-only monitoring of alerts generated by organization users.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative sm:col-span-2">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18b69]"
                />
                <input
                  value={alertSearch}
                  onChange={(event) => {
                    setAlertSearch(event.target.value);
                    setAlertPage(1);
                  }}
                  placeholder="Search title, description or user..."
                  className="w-full rounded-xl border border-[#665237]/50 bg-[#17130f] py-2.5 pl-10 pr-3 text-sm text-[#f0dfc1] outline-none placeholder:text-[#796c58] focus:border-[#c49a55]"
                />
              </div>

              <select
                value={alertSeverity}
                onChange={(event) => {
                  setAlertSeverity(event.target.value);
                  setAlertPage(1);
                }}
                className="rounded-xl border border-[#665237]/50 bg-[#17130f] px-3 py-2.5 text-sm text-[#e8d7b9] outline-none focus:border-[#c49a55]"
              >
                <option value="">All severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                value={alertStatus}
                onChange={(event) => {
                  setAlertStatus(event.target.value);
                  setAlertPage(1);
                }}
                className="rounded-xl border border-[#665237]/50 bg-[#17130f] px-3 py-2.5 text-sm text-[#e8d7b9] outline-none focus:border-[#c49a55]"
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="resolved">Resolved</option>
              </select>

              <select
                value={alertFilter}
                onChange={(event) => {
                  setAlertFilter(event.target.value);
                  setAlertPage(1);
                }}
                className="rounded-xl border border-[#665237]/50 bg-[#17130f] px-3 py-2.5 text-sm text-[#e8d7b9] outline-none focus:border-[#c49a55]"
              >
                <option value="all">All alerts</option>
                <option value="unread">Unread only</option>
              </select>
            </div>
          </div>

          {loadingAlerts ? (
            <div className="p-12 text-center text-sm text-[#b9a98f]">
              Loading security alerts...
            </div>
          ) : alerts.length === 0 ? (
            <EmptyState message="No alerts match the selected filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-[#17130f]/70 text-xs uppercase tracking-wider text-[#a99a82]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Alert</th>
                    <th className="px-5 py-4 font-semibold">User</th>
                    <th className="px-5 py-4 font-semibold">Severity</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Read</th>
                    <th className="px-5 py-4 font-semibold">Created</th>
                    <th className="px-5 py-4 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#57452b]/30">
                  {alerts.map((alert) => (
                    <tr key={alert.id} className="transition hover:bg-[#3a2c1c]/30">
                      <td className="max-w-[280px] px-5 py-4">
                        <p className="truncate text-sm font-medium text-[#ead9bb]">
                          {alert.title}
                        </p>
                        <p className="mt-1 truncate text-xs text-[#94846c]">
                          {alert.alert_type}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[#ddcdb0]">
                          {alert.user_name || "Unknown"}
                        </p>
                        <p className="mt-1 text-xs text-[#94846c]">
                          {alert.user_email || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <SeverityBadge value={alert.severity} />
                      </td>
                      <td className="px-5 py-4 text-xs capitalize text-[#c9b99e]">
                        {alert.status}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#c9b99e]">
                        {alert.is_read ? "Read" : "Unread"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#a99a82]">
                        {formatDate(alert.created_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAlert(alert)}
                          className="rounded-lg border border-[#8a6a39]/40 p-2 text-[#d6ad68] hover:bg-[#443522]"
                          title="View alert details"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loadingAlerts && (
            <Pagination
              pagination={alertPagination}
              onPageChange={setAlertPage}
            />
          )}
        </section>
      )}

      {activeTab === "scans" && (
        <section className="overflow-hidden rounded-2xl border border-[#57452b]/50 bg-gradient-to-br from-[#2b2319] to-[#201911]">
          <div className="border-b border-[#57452b]/40 p-5">
            <div className="mb-4">
              <h2 className="font-semibold text-[#f0dfc1]">
                Organization Scan History
              </h2>
              <p className="mt-1 text-xs text-[#a99a82]">
                Review URL, email and message scans submitted by organization users.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative sm:col-span-2">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18b69]"
                />
                <input
                  value={scanSearch}
                  onChange={(event) => {
                    setScanSearch(event.target.value);
                    setScanPage(1);
                  }}
                  placeholder="Search scan input or user..."
                  className="w-full rounded-xl border border-[#665237]/50 bg-[#17130f] py-2.5 pl-10 pr-3 text-sm text-[#f0dfc1] outline-none placeholder:text-[#796c58] focus:border-[#c49a55]"
                />
              </div>

              <select
                value={scanType}
                onChange={(event) => {
                  setScanType(event.target.value);
                  setScanPage(1);
                }}
                className="rounded-xl border border-[#665237]/50 bg-[#17130f] px-3 py-2.5 text-sm text-[#e8d7b9] outline-none focus:border-[#c49a55]"
              >
                <option value="">All scan types</option>
                <option value="url">URL</option>
                <option value="email">Email</option>
                <option value="message">Message</option>
              </select>

              <select
                value={scanRisk}
                onChange={(event) => {
                  setScanRisk(event.target.value);
                  setScanPage(1);
                }}
                className="rounded-xl border border-[#665237]/50 bg-[#17130f] px-3 py-2.5 text-sm text-[#e8d7b9] outline-none focus:border-[#c49a55]"
              >
                <option value="">All risk levels</option>
                <option value="safe">Safe</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          {loadingScans ? (
            <div className="p-12 text-center text-sm text-[#b9a98f]">
              Loading scan history...
            </div>
          ) : scans.length === 0 ? (
            <EmptyState message="No scans match the selected filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-[#17130f]/70 text-xs uppercase tracking-wider text-[#a99a82]">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Scan</th>
                    <th className="px-5 py-4 font-semibold">Submitted By</th>
                    <th className="px-5 py-4 font-semibold">Risk</th>
                    <th className="px-5 py-4 font-semibold">Score</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#57452b]/30">
                  {scans.map((scan) => (
                    <tr key={scan.id} className="transition hover:bg-[#3a2c1c]/30">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm capitalize text-[#ead9bb]">
                          {scan.scan_type === "url" ? (
                            <Globe size={15} className="text-[#d6ad68]" />
                          ) : scan.scan_type === "email" ? (
                            <Mail size={15} className="text-[#d6ad68]" />
                          ) : (
                            <MessageSquare size={15} className="text-[#d6ad68]" />
                          )}
                          {scan.scan_type}
                        </div>
                        <p className="mt-1 max-w-[220px] truncate text-xs text-[#94846c]">
                          {scan.scan_input}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[#ddcdb0]">
                          {scan.user_name || "Unknown"}
                        </p>
                        <p className="mt-1 text-xs text-[#94846c]">
                          {scan.user_email || "—"}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <SeverityBadge value={scan.risk_level} />
                      </td>
                      <td className="px-5 py-4 text-sm font-semibold tabular-nums text-[#e6c58d]">
                        {scan.risk_score ?? "—"}/100
                      </td>
                      <td className="px-5 py-4 text-xs capitalize text-[#c9b99e]">
                        {scan.scan_status || "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-[#a99a82]">
                        {formatDate(scan.scanned_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedScan(scan)}
                          className="rounded-lg border border-[#8a6a39]/40 p-2 text-[#d6ad68] hover:bg-[#443522]"
                          title="View scan details"
                        >
                          <Eye size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loadingScans && (
            <Pagination
              pagination={scanPagination}
              onPageChange={setScanPage}
            />
          )}
        </section>
      )}

      {(selectedAlert || selectedScan) && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            setSelectedAlert(null);
            setSelectedScan(null);
          }}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#8a6a39]/50 bg-gradient-to-br from-[#30271d] to-[#1d1711] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#57452b]/50 p-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#b99455]">
                  Security Record
                </p>
                <h3 className="mt-1 font-semibold text-[#f2e4cc]">
                  {selectedAlert ? "Alert Details" : "Scan Details"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedAlert(null);
                  setSelectedScan(null);
                }}
                className="rounded-lg p-2 text-[#c7b18b] hover:bg-[#493721]"
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {selectedAlert && (
                <>
                  <h4 className="text-lg font-semibold text-[#f0dfc1]">
                    {selectedAlert.title}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <SeverityBadge value={selectedAlert.severity} />
                    <span className="rounded-full border border-[#8a6a39]/40 px-3 py-1 text-xs capitalize text-[#e5c88f]">
                      {selectedAlert.status}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-[#c9b99e]">
                    {selectedAlert.description || "No description available."}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Detail label="Alert Type" value={selectedAlert.alert_type} />
                    <Detail label="User" value={selectedAlert.user_name || selectedAlert.user_email} />
                    <Detail label="Created" value={formatDate(selectedAlert.created_at)} />
                    <Detail label="Read Status" value={selectedAlert.is_read ? "Read" : "Unread"} />
                    <Detail label="Related Scan ID" value={selectedAlert.related_scan_id} />
                    <Detail label="Alert ID" value={selectedAlert.id} />
                  </div>
                </>
              )}

              {selectedScan && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-lg font-semibold capitalize text-[#f0dfc1]">
                      {selectedScan.scan_type} Scan
                    </h4>
                    <SeverityBadge value={selectedScan.risk_level} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Detail label="Submitted By" value={selectedScan.user_name || selectedScan.user_email} />
                    <Detail label="Risk Score" value={`${selectedScan.risk_score ?? "—"}/100`} />
                    <Detail label="Scan Status" value={selectedScan.scan_status} />
                    <Detail label="Scan Date" value={formatDate(selectedScan.scanned_at)} />
                    <Detail label="Scan ID" value={selectedScan.id} />
                    <Detail label="Sender Email" value={selectedScan.sender_email} />
                    <Detail label="Sender Domain" value={selectedScan.sender_domain} />
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b99455]">
                      Scan Input
                    </p>
                    <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#57452b]/50 bg-[#17130f] p-3 text-xs leading-5 text-[#d5c4a7]">
                      {selectedScan.scan_input || "No input available."}
                    </pre>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b99455]">
                      Findings
                    </p>
                    <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#57452b]/50 bg-[#17130f] p-3 text-xs leading-5 text-[#d5c4a7]">
                      {JSON.stringify(selectedScan.findings || [], null, 2)}
                    </pre>
                  </div>

                  {selectedScan.authentication_results && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b99455]">
                        Email Authentication Results
                      </p>
                      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#57452b]/50 bg-[#17130f] p-3 text-xs leading-5 text-[#d5c4a7]">
                        {JSON.stringify(selectedScan.authentication_results, null, 2)}
                      </pre>
                    </div>
                  )}

                  {selectedScan.url_analysis && (
                    <div>
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#b99455]">
                        URL Analysis
                      </p>
                      <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#57452b]/50 bg-[#17130f] p-3 text-xs leading-5 text-[#d5c4a7]">
                        {JSON.stringify(selectedScan.url_analysis, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-[#57452b]/40 bg-[#17130f]/70 p-3">
      <p className="text-[11px] uppercase tracking-wider text-[#9f8c6e]">
        {label}
      </p>
      <p className="mt-1 break-words text-sm text-[#e2d1b3]">
        {value || "—"}
      </p>
    </div>
  );
}
