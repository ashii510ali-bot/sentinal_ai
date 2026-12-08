import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Search,
  RefreshCw,
  Clock3,
  Globe,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  BrainCircuit,
  FileSearch,
  LoaderCircle,
  LockKeyhole,
  CheckCircle2,
  CircleAlert,
  ScanSearch,
  Eye,
  Play,
  RotateCcw,
  Mail,
  MessageSquare,
  Check,
} from "lucide-react";

const API_BASE = "http://127.0.0.1:5000/api";

const severityStyles = {
  critical: "border-red-500/30 bg-red-500/10 text-red-400",
  high: "border-orange-500/30 bg-orange-500/10 text-orange-400",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  low: "border-cyan-500/30 bg-cyan-500/10 text-cyan-400",
};

const severityDot = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-400",
  low: "bg-cyan-400",
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString();
};

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  return String(value);
};

const formatJson = (value) => {
  if (!value) return "No analysis available yet.";

  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }

  return JSON.stringify(value, null, 2);
};

const getScanIcon = (type) => {
  switch (String(type || "").toLowerCase()) {
    case "email":
      return Mail;
    case "message":
      return MessageSquare;
    case "url":
      return Globe;
    default:
      return FileSearch;
  }
};

function Panel({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-[#8e713d]/25 bg-gradient-to-br from-[#29231c]/95 via-[#211e19]/95 to-[#191916]/95 shadow-[0_12px_40px_rgba(0,0,0,0.18)] ${className}`}
    >
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="rounded-xl border border-[#c49a4a]/25 bg-[#c49a4a]/10 p-2.5">
          <Icon size={19} className="text-[#d6ae61]" />
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#f1e7d4]">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-1 text-xs text-[#9e9483]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#8e713d]/25 bg-gradient-to-br from-[#30271d] to-[#211d18] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#c49a4a]/60 hover:shadow-[0_12px_30px_rgba(196,154,74,0.09)]">
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#c49a4a]/5 blur-2xl transition-all group-hover:bg-[#c49a4a]/10" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-[#a99b85]">
            {title}
          </p>

          <h3 className="mt-3 text-3xl font-bold text-[#f5ead7]">
            {value ?? 0}
          </h3>

          <p className="mt-2 text-[11px] text-[#82796c]">
            {description}
          </p>
        </div>

        <div className={`rounded-xl border border-white/5 p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }) {
  const level = String(severity || "low").toLowerCase();

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
        severityStyles[level] || severityStyles.low
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          severityDot[level] || severityDot.low
        }`}
      />
      {level}
    </span>
  );
}

function StatusBadge({ status }) {
  const resolved = status === "resolved";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase ${
        resolved
          ? "border-cyan-500/25 bg-cyan-500/10 text-cyan-400"
          : "border-amber-500/25 bg-amber-500/10 text-amber-400"
      }`}
    >
      {resolved ? (
        <CheckCircle2 size={12} />
      ) : (
        <Activity size={12} />
      )}

      {status || "active"}
    </span>
  );
}

function AgentStatusBadge({ status }) {
  const current = String(status || "not_started").toLowerCase();

  const styles = {
    pending: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    running: "border-cyan-500/25 bg-cyan-500/10 text-cyan-400",
    completed: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
    failed: "border-red-500/25 bg-red-500/10 text-red-400",
    not_started: "border-[#8e713d]/30 bg-[#8e713d]/10 text-[#b5a58a]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase ${
        styles[current] || styles.not_started
      }`}
    >
      {current === "running" && (
        <LoaderCircle size={12} className="animate-spin" />
      )}

      {current === "completed" && <Check size={12} />}

      {current === "failed" && <CircleAlert size={12} />}

      {current === "pending" && <Clock3 size={12} />}

      {current === "not_started" ? "Not Started" : current}
    </span>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="border-b border-[#8e713d]/15 py-3 last:border-0">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8f826f]">
        {label}
      </p>

      <p className="break-all text-sm text-[#e5d9c6]">
        {formatValue(value)}
      </p>
    </div>
  );
}

function PhishingDetection() {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({});

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 0,
  });

  const [page, setPage] = useState(1);
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [selectedAlert, setSelectedAlert] = useState(null);

  // Reference for automatic Investigation Details scrolling
  const investigationDetailsRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // Independent SOC investigation state
  const [socRun, setSocRun] = useState(null);
  const [socLoading, setSocLoading] = useState(false);
  const [socSubmitting, setSocSubmitting] = useState(false);
  const [socError, setSocError] = useState("");
  const [socMessage, setSocMessage] = useState("");

  // ==========================================
  // AUTOMATIC SCROLL TO INVESTIGATION DETAILS
  // ==========================================

  useEffect(() => {
    if (!selectedAlert) return;

    const scrollTimer = setTimeout(() => {
      investigationDetailsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);

    return () => clearTimeout(scrollTimer);
  }, [selectedAlert?.alert_id]);

  // ==========================================
  // FETCH SOC PHISHING ALERTS
  // ==========================================

  const fetchAlerts = useCallback(async (silent = false) => {
    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setError("Please login to access SOC phishing alerts.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (!silent) {
      setLoading(true);
    }

    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (severity) params.set("severity", severity);
      if (status) params.set("status", status);
      if (search) params.set("search", search);

      const response = await fetch(
        `${API_BASE}/agents/phishing-detection/alerts?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        throw new Error(
          "Your session has expired. Please login again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          "SOC Team access only. Your SOC account and role must be assigned by Admin."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to retrieve phishing alerts."
        );
      }

      const receivedAlerts = Array.isArray(data.alerts)
        ? data.alerts
        : [];

      setAlerts(receivedAlerts);
      setSummary(data.summary || {});

      setPagination(
        data.pagination || {
          currentPage: page,
          limit: 10,
          totalRecords: receivedAlerts.length,
          totalPages: 1,
        }
      );

      setSelectedAlert((previous) => {
        if (!previous) return null;

        return (
          receivedAlerts.find(
            (alert) => alert.alert_id === previous.alert_id
          ) || null
        );
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");

      if (!silent) {
        setAlerts([]);
        setSummary({});
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }

      setRefreshing(false);
    }
  }, [page, severity, status, search]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // ==========================================
  // SEARCH DEBOUNCE
  // ==========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // ==========================================
  // AUTOMATIC ORIGINAL AGENT STATUS REFRESH
  // Only GET requests are made here.
  // No AI agent is triggered by polling.
  // ==========================================

  useEffect(() => {
    const hasProcessingAgent = alerts.some((alert) =>
      ["pending", "running"].includes(
        String(alert.agent_status || "").toLowerCase()
      )
    );

    if (!hasProcessingAgent) return;

    const interval = setInterval(() => {
      fetchAlerts(true);
    }, 4000);

    return () => clearInterval(interval);
  }, [alerts, fetchAlerts]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(
    () => [
      {
        title: "Total Phishing Alerts",
        value: summary.total_alerts,
        icon: ShieldAlert,
        color: "bg-[#c49a4a]/10 text-[#d6ae61]",
        description: "All organization alerts",
      },
      {
        title: "Active Alerts",
        value: summary.active_alerts,
        icon: Activity,
        color: "bg-orange-500/10 text-orange-400",
        description: "Awaiting investigation",
      },
      {
        title: "Critical Alerts",
        value: summary.critical_alerts,
        icon: AlertTriangle,
        color: "bg-red-500/10 text-red-400",
        description: "Critical active threats",
      },
      {
        title: "Resolved Alerts",
        value: summary.resolved_alerts,
        icon: ShieldCheck,
        color: "bg-cyan-500/10 text-cyan-400",
        description: "Resolved security alerts",
      },
    ],
    [summary]
  );

  // ==========================================
  // REFRESH
  // ==========================================

  const handleRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  // ==========================================
  // FILTERS
  // ==========================================

  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  // ==========================================
  // SOC INVESTIGATION RESULT FETCH
  // Uses the separate SOC investigation agent.
  // The original User Dashboard agent is not triggered here.
  // ==========================================

  const fetchSocInvestigation = useCallback(async (silent = false) => {
    if (!selectedAlert?.alert_id) return;

    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setSocError("Your session has expired. Please login again.");
      return;
    }

    if (!silent) setSocLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/soc/phishing-investigation/${selectedAlert.alert_id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        throw new Error("Your session has expired. Please login again.");
      }

      if (response.status === 403) {
        throw new Error(
          "SOC team access is required to view this investigation."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to retrieve SOC investigation."
        );
      }

      setSocRun(data.run || null);
      setSocError("");
    } catch (err) {
      setSocError(
        err.message || "Unable to retrieve SOC investigation."
      );
    } finally {
      if (!silent) setSocLoading(false);
    }
  }, [selectedAlert?.alert_id]);

  useEffect(() => {
    if (!selectedAlert?.alert_id) {
      setSocRun(null);
      return;
    }

    fetchSocInvestigation();
  }, [selectedAlert?.alert_id, fetchSocInvestigation]);

  // Poll only while this SOC investigation is pending/running.
  useEffect(() => {
    const current = String(socRun?.status || "").toLowerCase();

    if (
      !selectedAlert?.alert_id ||
      !["pending", "running"].includes(current)
    ) {
      return;
    }

    const interval = setInterval(
      () => fetchSocInvestigation(true),
      3000
    );

    return () => clearInterval(interval);
  }, [socRun?.status, selectedAlert?.alert_id, fetchSocInvestigation]);

  // ==========================================
  // START / RETRY SOC INVESTIGATION
  // ==========================================

  const handleRunSocInvestigation = async () => {
    if (!selectedAlert?.alert_id) return;

    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setSocError("Please login again.");
      return;
    }

    const current = String(socRun?.status || "").toLowerCase();

    if (["pending", "running"].includes(current)) return;

    setSocSubmitting(true);
    setSocError("");
    setSocMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/soc/phishing-investigation/run`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            relatedAlertId: selectedAlert.alert_id,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        throw new Error("Your session has expired. Please login again.");
      }

      if (response.status === 403) {
        throw new Error(
          data.message || "SOC team access is required."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to start SOC investigation."
        );
      }

      setSocRun(data.run || { status: "pending" });

      setSocMessage(
        data.message ||
        "SOC investigation added to the processing queue."
      );

      await fetchSocInvestigation(true);
    } catch (err) {
      setSocError(
        err.message || "Unable to start SOC investigation."
      );
    } finally {
      setSocSubmitting(false);
    }
  };

  const socStatus = String(
    socRun?.status || "not_started"
  ).toLowerCase();

  const socIsProcessing = ["pending", "running"].includes(socStatus);

  const socResult =
    socRun?.task_result && typeof socRun.task_result === "string"
      ? (() => {
          try {
            return JSON.parse(socRun.task_result);
          } catch {
            return null;
          }
        })()
      : socRun?.task_result || null;

  const renderEvidenceList = (items, emptyText) => {
    if (!Array.isArray(items) || items.length === 0) {
      return (
        <p className="text-xs leading-5 text-[#9e927f]">
          {emptyText}
        </p>
      );
    }

    return (
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li
            key={index}
            className="flex gap-2 rounded-lg border border-[#8e713d]/15 bg-black/10 p-3 text-xs leading-5 text-[#d9cbb5]"
          >
            <span className="mt-0.5 text-[#d6ae61]">•</span>

            <span className="min-w-0 break-words">
              {typeof item === "string"
                ? item
                : item?.description ||
                  item?.indicator ||
                  JSON.stringify(item)}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen space-y-7 bg-[#171511] p-4 text-[#f1e7d4] md:p-6 lg:p-8">

      {/* HEADER */}
      <div className="relative overflow-hidden rounded-2xl border border-[#9b783e]/30 bg-gradient-to-r from-[#30261b] via-[#282119] to-[#1d201c] p-6 md:p-8">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#c49a4a]/10 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-cyan-500/5 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-[#c49a4a]/15 p-2">
                <ShieldAlert size={22} className="text-[#d6ae61]" />
              </div>

              <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#d6ae61]">
                Security Operations Center
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#f5ead7] md:text-3xl">
              Phishing Detection Center
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a99b85]">
              Monitor organization-wide phishing alerts, review original
              user scan evidence and run independent SOC investigations.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="flex items-center gap-2 rounded-xl border border-[#c49a4a]/40 bg-[#c49a4a]/10 px-4 py-3 text-sm font-semibold text-[#e1bd76] transition-all hover:bg-[#c49a4a]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing || loading ? "animate-spin" : ""}
            />

            Refresh Alerts
          </button>
        </div>

        <div className="relative mt-6 flex flex-wrap gap-3">
          <span className="flex items-center gap-2 rounded-full border border-[#c49a4a]/20 bg-black/15 px-3 py-1.5 text-[11px] text-[#cdbb9e]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
            Live API Connection
          </span>

          <span className="flex items-center gap-2 rounded-full border border-[#c49a4a]/20 bg-black/15 px-3 py-1.5 text-[11px] text-[#cdbb9e]">
            <LockKeyhole size={12} className="text-[#d6ae61]" />
            SOC Restricted Access
          </span>

          <span className="flex items-center gap-2 rounded-full border border-[#c49a4a]/20 bg-black/15 px-3 py-1.5 text-[11px] text-[#cdbb9e]">
            <BrainCircuit size={12} className="text-cyan-400" />
            AI Agent Integrated
          </span>
        </div>
      </div>

      {/* ERROR / ACCESS NOTICE */}
      {error && (
        <div className="rounded-2xl border border-orange-500/25 bg-orange-500/5 p-5">
          <div className="flex items-start gap-3">
            <LockKeyhole
              className="mt-0.5 shrink-0 text-orange-400"
              size={21}
            />

            <div>
              <h3 className="font-semibold text-orange-300">
                {error.includes("SOC Team access")
                  ? "SOC Access Required"
                  : "Connection Notice"}
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#c2b39b]">
                {error}
              </p>

              {error.includes("SOC Team access") && (
                <p className="mt-2 text-xs text-[#948775]">
                  Admin will assign SOC membership and the required role.
                  No account permissions are changed from this page.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      {/* ALERTS SECTION */}
      <Panel className="p-5 md:p-6">
        <SectionTitle
          icon={FileSearch}
          title="Incoming Security Alerts"
          subtitle="Organization-wide alerts generated from user security scans"
          action={
            <span className="rounded-lg border border-[#c49a4a]/20 bg-[#c49a4a]/10 px-3 py-1.5 text-xs text-[#d6ae61]">
              {pagination.totalRecords || 0} Records
            </span>
          }
        />

        {/* FILTERS */}
        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9b8b72]"
            />

            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search alerts, email, domain..."
              className="w-full rounded-xl border border-[#8e713d]/25 bg-[#171511] py-3 pl-10 pr-4 text-sm text-[#eadcc5] outline-none transition focus:border-[#c49a4a]/60"
            />
          </div>

          <select
            value={severity}
            onChange={handleFilterChange(setSeverity)}
            className="rounded-xl border border-[#8e713d]/25 bg-[#171511] px-4 py-3 text-sm text-[#d8c9b1] outline-none focus:border-[#c49a4a]/60"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={status}
            onChange={handleFilterChange(setStatus)}
            className="rounded-xl border border-[#8e713d]/25 bg-[#171511] px-4 py-3 text-sm text-[#d8c9b1] outline-none focus:border-[#c49a4a]/60"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {/* LOADING */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <LoaderCircle
              size={32}
              className="animate-spin text-[#d6ae61]"
            />

            <p className="mt-3 text-sm text-[#a99b85]">
              Loading SOC phishing alerts...
            </p>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && alerts.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#8e713d]/30 py-14 text-center">
            <div className="rounded-2xl border border-[#c49a4a]/20 bg-[#c49a4a]/10 p-4">
              <ScanSearch size={30} className="text-[#d6ae61]" />
            </div>

            <h3 className="mt-4 font-semibold text-[#e8dcc8]">
              No Security Alerts Found
            </h3>

            <p className="mt-2 max-w-sm text-xs leading-5 text-[#958875]">
              No records match your current filters, or no security alerts
              have been generated by users in this organization.
            </p>
          </div>
        )}

        {/* ALERT LIST */}
        {!loading && alerts.length > 0 && (
          <div className="space-y-3">
            {alerts.map((alert) => {
              const selected =
                selectedAlert?.alert_id === alert.alert_id;

              const ScanIcon = getScanIcon(alert.scan_type);

              return (
                <button
                  key={alert.alert_id}
                  onClick={() => {
                    setSelectedAlert(alert);
                    setSocRun(null);
                    setSocError("");
                    setSocMessage("");
                  }}
                  className={`group w-full rounded-xl border p-4 text-left transition-all duration-300 ${
                    selected
                      ? "border-[#c49a4a]/60 bg-[#c49a4a]/10"
                      : "border-[#8e713d]/20 bg-[#211e19]/70 hover:border-[#c49a4a]/45 hover:bg-[#30271d]/70"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="rounded-xl border border-[#c49a4a]/20 bg-[#c49a4a]/10 p-2.5">
                        <ScanIcon
                          size={19}
                          className="text-[#d6ae61]"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[#eee1cd]">
                          {alert.title || "Security Alert"}
                        </h3>

                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#9e927f]">
                          {alert.description || "No description provided."}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-[#8e826f]">
                          <span className="flex items-center gap-1.5">
                            <User size={12} />
                            {alert.submitted_by ||
                              alert.user_email ||
                              "Unknown user"}
                          </span>

                          <span className="flex items-center gap-1.5">
                            <Clock3 size={12} />
                            {formatDate(alert.alert_created_at)}
                          </span>

                          {alert.scan_type && (
                            <span className="rounded-md border border-[#8e713d]/20 px-2 py-1 uppercase">
                              {alert.scan_type}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <StatusBadge status={alert.status} />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#8e713d]/15 pt-3">
                    <div className="flex flex-wrap items-center gap-4 text-[10px] text-[#a99b85]">
                      <span>
                        Risk Score:{" "}
                        <strong className="text-[#e3bd72]">
                          {formatValue(alert.risk_score)}
                        </strong>
                      </span>

                      <span className="flex items-center gap-2">
                        AI Agent:
                        <AgentStatusBadge status={alert.agent_status} />
                      </span>
                    </div>

                    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#d6ae61] transition group-hover:gap-2">
                      <Eye size={13} />
                      View Investigation
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* PAGINATION */}
        {!loading && pagination.totalPages > 1 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#8e713d]/20 pt-5">
            <p className="text-xs text-[#968975]">
              Page {pagination.currentPage} of {pagination.totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() =>
                  setPage((current) => Math.max(1, current - 1))
                }
                className="rounded-lg border border-[#8e713d]/30 p-2 text-[#d6ae61] transition hover:bg-[#c49a4a]/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1)
                  )
                }
                className="rounded-lg border border-[#8e713d]/30 p-2 text-[#d6ae61] transition hover:bg-[#c49a4a]/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </Panel>

      {/* SELECTED ALERT DETAILS */}
      {selectedAlert && (
        <div
          ref={investigationDetailsRef}
          className="scroll-mt-8"
        >
          <Panel className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8e713d]/20 bg-[#c49a4a]/5 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-[#c49a4a]/25 bg-[#c49a4a]/10 p-2.5">
                  <Eye size={19} className="text-[#d6ae61]" />
                </div>

                <div>
                  <h2 className="font-semibold text-[#f0e4d0]">
                    Alert Investigation Details
                  </h2>

                  <p className="mt-1 text-[10px] text-[#958875]">
                    Original user scan and AI agent evidence
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedAlert(null);
                  setSocRun(null);
                  setSocError("");
                  setSocMessage("");
                }}
                className="rounded-lg border border-[#8e713d]/25 p-2 text-[#a99b85] transition hover:bg-[#c49a4a]/10 hover:text-[#e8dcc8]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-2">

              {/* ORIGINAL ALERT EVIDENCE */}
              <div>
                <SectionTitle
                  icon={AlertTriangle}
                  title="Original Alert Evidence"
                  subtitle="Information submitted through User Dashboard"
                />

                <div className="rounded-xl border border-[#8e713d]/20 bg-[#191713]/70 px-4">
                  <DetailRow
                    label="Alert Title"
                    value={selectedAlert.title}
                  />

                  <DetailRow
                    label="Alert Type"
                    value={selectedAlert.alert_type}
                  />

                  <DetailRow
                    label="Submitted By"
                    value={selectedAlert.submitted_by}
                  />

                  <DetailRow
                    label="User Email"
                    value={selectedAlert.user_email}
                  />

                  <DetailRow
                    label="Scan Type"
                    value={selectedAlert.scan_type}
                  />

                  <DetailRow
                    label="Sender Email"
                    value={selectedAlert.sender_email}
                  />

                  <DetailRow
                    label="Sender Domain"
                    value={selectedAlert.sender_domain}
                  />

                  <DetailRow
                    label="Risk Level"
                    value={selectedAlert.risk_level}
                  />

                  <DetailRow
                    label="Risk Score"
                    value={selectedAlert.risk_score}
                  />

                  <DetailRow
                    label="Alert Created"
                    value={formatDate(selectedAlert.alert_created_at)}
                  />

                  <DetailRow
                    label="Scan Time"
                    value={formatDate(selectedAlert.scanned_at)}
                  />

                  <DetailRow
                    label="Related Scan ID"
                    value={selectedAlert.related_scan_id}
                  />
                </div>

                {/* ORIGINAL INPUT */}
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8b72]">
                    Original Scan Input
                  </p>

                  <div className="break-all rounded-xl border border-[#8e713d]/20 bg-[#191713] p-4 text-xs leading-6 text-[#d9cbb5]">
                    {formatValue(selectedAlert.scan_input)}
                  </div>
                </div>

                {/* SCAN FINDINGS */}
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8b72]">
                    Scan Findings
                  </p>

                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#8e713d]/20 bg-[#191713] p-4 text-xs leading-6 text-[#d9cbb5]">
                    {formatJson(selectedAlert.findings)}
                  </pre>
                </div>

                {/* AUTHENTICATION RESULTS */}
                {selectedAlert.authentication_results && (
                  <div className="mt-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8b72]">
                      Email Authentication Results
                    </p>

                    <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#8e713d]/20 bg-[#191713] p-4 text-xs leading-6 text-[#d9cbb5]">
                      {formatJson(selectedAlert.authentication_results)}
                    </pre>
                  </div>
                )}

                {/* URL ANALYSIS */}
                {selectedAlert.url_analysis && (
                  <div className="mt-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9b8b72]">
                      URL Analysis
                    </p>

                    <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#8e713d]/20 bg-[#191713] p-4 text-xs leading-6 text-[#d9cbb5]">
                      {formatJson(selectedAlert.url_analysis)}
                    </pre>
                  </div>
                )}
              </div>

              {/* INDEPENDENT SOC INVESTIGATION */}
              <div>
                <SectionTitle
                  icon={BrainCircuit}
                  title="SOC Phishing Investigation"
                  subtitle="Independent SOC assessment based on the original alert evidence"
                  action={<AgentStatusBadge status={socStatus} />}
                />

                <div className="rounded-xl border border-[#c49a4a]/25 bg-gradient-to-br from-[#29231c] to-[#191713] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="rounded-lg bg-[#c49a4a]/10 p-2">
                        <BrainCircuit size={18} className="text-[#d6ae61]" />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#eee1cd]">
                          SOC Phishing Investigation Agent
                        </p>

                        <p className="mt-1 text-[10px] text-[#9e927f]">
                          Separate from the User Dashboard phishing agent
                        </p>
                      </div>
                    </div>

                    <AgentStatusBadge status={socStatus} />
                  </div>

                  <div className="mt-4 border-t border-[#8e713d]/15 pt-3">
                    <DetailRow
                      label="SOC Run ID"
                      value={socRun?.id}
                    />

                    <DetailRow
                      label="Started"
                      value={formatDate(socRun?.created_at)}
                    />

                    <DetailRow
                      label="Completed"
                      value={formatDate(socRun?.completed_at)}
                    />

                    <DetailRow
                      label="Original Alert Severity (unchanged)"
                      value={selectedAlert.severity || selectedAlert.risk_level}
                    />

                    <DetailRow
                      label="Original Risk Score (unchanged)"
                      value={selectedAlert.risk_score}
                    />
                  </div>

                  {/* RUN SOC INVESTIGATION */}
                  <button
                    onClick={handleRunSocInvestigation}
                    disabled={
                      socSubmitting ||
                      socLoading ||
                      socIsProcessing
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#c49a4a]/40 bg-gradient-to-r from-[#8b672f] to-[#b48a43] px-4 py-3 text-sm font-bold text-[#fff4dc] shadow-lg shadow-[#c49a4a]/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {socSubmitting || socIsProcessing ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : socStatus === "failed" ? (
                      <RotateCcw size={17} />
                    ) : (
                      <Play size={17} />
                    )}

                    {socSubmitting
                      ? "Submitting SOC Investigation..."
                      : socIsProcessing
                      ? "SOC Investigation Processing..."
                      : socStatus === "failed"
                      ? "Retry SOC Investigation"
                      : socRun
                      ? "Run SOC Investigation Again"
                      : "Run SOC Investigation"}
                  </button>

                  {/* SUCCESS MESSAGE */}
                  {socMessage && (
                    <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-5 text-emerald-300">
                      {socMessage}
                    </div>
                  )}

                  {/* ERROR MESSAGE */}
                  {socError && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs leading-5 text-red-300">
                      <CircleAlert size={15} className="mt-0.5 shrink-0" />
                      {socError}
                    </div>
                  )}

                  {socLoading && !socRun && (
                    <p className="mt-3 text-xs text-[#a99b85]">
                      Loading SOC investigation result...
                    </p>
                  )}

                  {socIsProcessing && (
                    <p className="mt-3 flex items-center gap-2 text-[10px] text-[#d6ae61]">
                      <LoaderCircle size={12} className="animate-spin" />
                      Checking SOC investigation status automatically...
                    </p>
                  )}

                  {socRun?.error_message && (
                    <p className="mt-3 text-xs text-red-300">
                      {socRun.error_message}
                    </p>
                  )}

                  {/* COMPLETED INVESTIGATION RESULT */}
                  {socStatus === "completed" && socResult && (
                    <div className="mt-5 space-y-4">

                      {/* SUMMARY */}
                      <div className="rounded-xl border border-[#c49a4a]/20 bg-black/15 p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#f0e4d0]">
                            Investigation Summary
                          </h3>

                          <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
                            Analyst Review Required
                          </span>
                        </div>

                        <p className="text-xs leading-6 text-[#d9cbb5]">
                          {socResult.investigationSummary ||
                            socResult.summary ||
                            "Investigation completed. Review the findings below."}
                        </p>
                      </div>

                      {/* CONFIRMED INDICATORS */}
                      <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                          Confirmed Indicators
                        </h3>

                        {renderEvidenceList(
                          socResult.confirmedIndicators,
                          "No confirmed indicators reported."
                        )}
                      </div>

                      {/* SUSPICIOUS INDICATORS */}
                      <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                          Suspicious Indicators
                        </h3>

                        {renderEvidenceList(
                          socResult.suspiciousIndicators,
                          "No suspicious indicators reported."
                        )}
                      </div>

                      {/* UNVERIFIED INFORMATION */}
                      <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#d6ae61]">
                          Unverified Information
                        </h3>

                        {renderEvidenceList(
                          socResult.unverifiedInformation,
                          "No unverified information reported."
                        )}
                      </div>

                      {/* POTENTIAL IMPACT */}
                      <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-orange-300">
                          Potential Impact
                        </h3>

                        {renderEvidenceList(
                          socResult.potentialImpact,
                          "No potential impact items reported."
                        )}
                      </div>

                      {/* RECOMMENDATIONS */}
                      <div>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#d6ae61]">
                          SOC Recommendations
                        </h3>

                        {renderEvidenceList(
                          socResult.recommendations,
                          "No recommendations were returned."
                        )}
                      </div>

                      <div className="rounded-lg border border-[#8e713d]/20 bg-black/10 p-3 text-[11px] leading-5 text-[#b9aa92]">
                        Original alert severity and risk score are not
                        changed by this investigation. The result is an
                        assessment for SOC analyst review; it does not
                        automatically resolve the alert.
                      </div>
                    </div>
                  )}

                  {socStatus === "completed" && !socResult && (
                    <p className="mt-4 text-xs text-amber-300">
                      The investigation completed, but no readable task
                      result was returned. Refresh or check the backend
                      run record.
                    </p>
                  )}
                </div>

                {/* ALERT STATUS */}
                <div className="mt-4 rounded-xl border border-[#8e713d]/20 bg-[#191713]/70 p-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      size={17}
                      className="text-[#d6ae61]"
                    />

                    <h3 className="text-sm font-semibold text-[#e8dcc8]">
                      Current Alert Status
                    </h3>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <SeverityBadge severity={selectedAlert.severity} />
                    <StatusBadge status={selectedAlert.status} />
                  </div>

                  <p className="mt-3 text-xs leading-5 text-[#948875]">
                    Alert status and AI analysis status are separate.
                    AI analysis does not automatically resolve an alert.
                    Investigation and resolution workflows will be handled
                    through their respective SOC modules.
                  </p>
                </div>
              </div>
            </div>
          </Panel>
        </div>
      )}

      {/* FOOTER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#8e713d]/20 pt-5">
        <div className="flex items-center gap-2 text-[10px] text-[#827766]">
          <ShieldCheck size={14} className="text-[#c49a4a]" />
          SentinelAI Security Operations Center
        </div>

        <div className="flex items-center gap-2 text-[10px] text-[#827766]">
          <Globe size={13} />
          Organization-scoped phishing monitoring
        </div>
      </div>
    </div>
  );
}

export default PhishingDetection;