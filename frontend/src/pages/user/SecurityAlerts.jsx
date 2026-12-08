
import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  ShieldCheck,
  Activity,
  Clock,
  Filter,
  Zap,
  BellRing,
  CircleDot,
  ArrowUpRight,
  Search,
  RefreshCw,
  Check,
  Trash2,
  Eye,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ClipboardCheck,
  SearchCheck,
  Radio,
  RotateCcw,
  UserCheck,
  FileCheck2,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/alerts";

function SecurityAlerts() {
  const [activeFilter, setActiveFilter] = useState("all");
  const [alerts, setAlerts] = useState([]);

  const [summary, setSummary] = useState({
    total_alerts: 0,
    critical_alerts: 0,
    high_alerts: 0,
    unread_alerts: 0,
    resolved_alerts: 0,
  });

  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const filters = [
    { id: "all", label: "All Alerts" },
    { id: "critical", label: "Critical" },
    { id: "high", label: "High" },
    { id: "medium", label: "Medium" },
    { id: "unread", label: "Unread" },
  ];

  const getToken = () => {
    return localStorage.getItem("sentinelai_token");
  };

  // ==========================================
  // FETCH ALERTS
  // ==========================================

  const fetchAlerts = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const params = new URLSearchParams();

      params.append("page", pagination.currentPage);
      params.append("limit", pagination.limit);

      if (["critical", "high", "medium"].includes(activeFilter)) {
        params.append("severity", activeFilter);
      }

      if (activeFilter === "unread") {
        params.append("filter", "unread");
      }

      if (search.trim()) {
        params.append("search", search.trim());
      }

      const response = await fetch(`${API_URL}?${params.toString()}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load security alerts.");
      }

      setAlerts(data.alerts || []);

      setSummary({
        total_alerts: Number(data.summary?.total_alerts || 0),
        critical_alerts: Number(data.summary?.critical_alerts || 0),
        high_alerts: Number(data.summary?.high_alerts || 0),
        unread_alerts: Number(data.summary?.unread_alerts || 0),
        resolved_alerts: Number(data.summary?.resolved_alerts || 0),
      });

      setPagination((previous) => ({
        ...previous,
        ...data.pagination,
      }));
    } catch (err) {
      console.error("Fetch Alerts Error:", err);
      setError(err.message || "Something went wrong.");
      setAlerts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    activeFilter,
    pagination.currentPage,
    pagination.limit,
    search,
  ]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  // ==========================================
  // FILTER AND SEARCH
  // ==========================================

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);

    setPagination((previous) => ({
      ...previous,
      currentPage: 1,
    }));
  };

  const handleSearch = (value) => {
    setSearch(value);

    setPagination((previous) => ({
      ...previous,
      currentPage: 1,
    }));
  };

  // ==========================================
  // API ACTION HELPER
  // ==========================================

  const performAction = async (alertId, action, method = "PATCH") => {
    try {
      setActionLoading(alertId);
      setError("");
      setMessage("");

      const token = getToken();

      if (!token) {
        throw new Error("Login session not found. Please login again.");
      }

      const response = await fetch(`${API_URL}${action}`, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Action could not be completed.");
      }

      setMessage(data.message || "Action completed successfully.");

      await fetchAlerts(true);
    } catch (err) {
      console.error("Alert Action Error:", err);
      setError(err.message || "Action failed.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkAllRead = async () => {
    await performAction("all", "/read-all");
  };

  const handleMarkRead = async (id) => {
    await performAction(id, `/${id}/read`);
  };

  const handleResolve = async (id) => {
    await performAction(id, `/${id}/resolve`);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this security alert?"
    );

    if (!confirmed) return;

    await performAction(id, `/${id}`, "DELETE");
  };

  // ==========================================
  // DATE FORMATTING
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "Unknown date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unknown date";
    }

    return parsedDate.toLocaleString("en-PK", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // ==========================================
  // SEVERITY STYLING
  // ==========================================

  const getSeverityStyle = (severity) => {
    const styles = {
      critical: "border-red-400/30 bg-red-400/10 text-red-400",
      high: "border-orange-400/30 bg-orange-400/10 text-orange-400",
      medium: "border-yellow-400/30 bg-yellow-400/10 text-yellow-400",
      low: "border-blue-400/30 bg-blue-400/10 text-blue-400",
    };

    return styles[severity] || styles.low;
  };

  // ==========================================
  // SOC STATUS STYLING
  // ==========================================

  const getSocStatusConfig = (status, label) => {
    if (!status) {
      return {
        label: "Awaiting SOC Review",
        icon: Clock,
        style: "border-white/10 bg-white/[0.04] text-[#A99A83]",
        dot: "bg-[#827762]",
      };
    }

    if (label === "Reopened by SOC Team") {
      return {
        label,
        icon: RotateCcw,
        style: "border-orange-400/25 bg-orange-400/10 text-orange-300",
        dot: "bg-orange-400",
      };
    }

    const configs = {
      new: {
        label: "Received by SOC Team",
        icon: UserCheck,
        style: "border-blue-400/25 bg-blue-400/10 text-blue-300",
        dot: "bg-blue-400",
      },
      triaging: {
        label: "Received by SOC Team",
        icon: UserCheck,
        style: "border-blue-400/25 bg-blue-400/10 text-blue-300",
        dot: "bg-blue-400",
      },
      investigating: {
        label: "Under Investigation",
        icon: SearchCheck,
        style: "border-yellow-400/25 bg-yellow-400/10 text-yellow-300",
        dot: "bg-yellow-400",
      },
      containment: {
        label: "Response in Progress",
        icon: Radio,
        style: "border-orange-400/25 bg-orange-400/10 text-orange-300",
        dot: "bg-orange-400",
      },
      eradication: {
        label: "Response in Progress",
        icon: Radio,
        style: "border-orange-400/25 bg-orange-400/10 text-orange-300",
        dot: "bg-orange-400",
      },
      recovery: {
        label: "Response in Progress",
        icon: Radio,
        style: "border-orange-400/25 bg-orange-400/10 text-orange-300",
        dot: "bg-orange-400",
      },
      resolved: {
        label: "Resolved by SOC Team",
        icon: ClipboardCheck,
        style: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
        dot: "bg-emerald-400",
      },
      closed: {
        label: "Closed by SOC Team",
        icon: FileCheck2,
        style: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
        dot: "bg-emerald-400",
      },
    };

    const config = configs[status];

    if (!config) {
      return {
        label: label || "SOC Status Unavailable",
        icon: Activity,
        style: "border-white/10 bg-white/[0.04] text-[#A99A83]",
        dot: "bg-[#827762]",
      };
    }

    return {
      ...config,
      label: label || config.label,
    };
  };

  // ==========================================
  // OVERVIEW CARDS
  // ==========================================

  const overview = [
    {
      title: "Total Alerts",
      value: summary.total_alerts,
      description: "All security notifications",
      icon: Bell,
      color: "text-[#E8B968]",
      background: "bg-[#D6A64D]/10",
      border: "border-[#D6A64D]/20",
    },
    {
      title: "Critical Alerts",
      value: summary.critical_alerts,
      description: "Immediate attention required",
      icon: ShieldAlert,
      color: "text-red-400",
      background: "bg-red-400/10",
      border: "border-red-400/20",
    },
    {
      title: "Unread Alerts",
      value: summary.unread_alerts,
      description: "Waiting for your review",
      icon: BellRing,
      color: "text-orange-400",
      background: "bg-orange-400/10",
      border: "border-orange-400/20",
    },
    {
      title: "Resolved Alerts",
      value: summary.resolved_alerts,
      description: "Your alert records resolved",
      icon: CheckCircle,
      color: "text-emerald-400",
      background: "bg-emerald-400/10",
      border: "border-emerald-400/20",
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="relative min-h-screen overflow-hidden p-5 sm:p-8">

      <div className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-[#D6A64D]/[0.06] blur-[110px]" />

      <div className="pointer-events-none absolute bottom-20 -left-32 h-80 w-80 rounded-full bg-[#A97932]/[0.06] blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

          <div className="animate-[fadeIn_0.6s_ease-out]">

            <div className="mb-3 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E8B968] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D6A64D]" />
              </span>

              <p className="text-xs font-semibold tracking-[0.25em] text-[#D6A64D]">
                SECURITY CENTER / NOTIFICATIONS
              </p>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#FFF7E9] sm:text-4xl">
              Security{" "}
              <span className="bg-gradient-to-r from-[#F5D28B] via-[#D6A64D] to-[#A97932] bg-clip-text text-transparent">
                Alerts
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#A99A83]">
              Monitor security notifications, review detected threats and
              track updates from the SentinelAI SOC Team.
            </p>

          </div>

          <div className="flex items-center gap-3 self-start rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/[0.07] px-4 py-3 sm:self-auto">
            <Activity size={17} className="animate-pulse text-[#E8B968]" />

            <div>
              <p className="text-[10px] font-semibold tracking-wider text-[#A99A83]">
                ALERT MONITOR
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#E8B968]">
                Live Notification Center
              </p>
            </div>
          </div>

        </div>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-xs text-emerald-300">
            <div className="flex items-center gap-2">
              <CheckCircle size={16} />
              {message}
            </div>

            <button onClick={() => setMessage("")}>
              <XCircle size={16} />
            </button>
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-xs text-red-300">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} />
              {error}
            </div>

            <button onClick={() => setError("")}>
              <XCircle size={16} />
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {overview.map((item, index) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                style={{ animationDelay: `${index * 100}ms` }}
                className="group animate-[fadeIn_0.6s_ease-out_both] rounded-2xl border border-[#D6A64D]/15 bg-gradient-to-br from-[#201B13] to-[#14120E] p-5 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#D6A64D]/35 hover:shadow-[0_10px_35px_rgba(214,166,77,0.07)]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#A99A83]">
                      {item.title}
                    </p>

                    <h2 className="mt-3 text-3xl font-bold tabular-nums text-[#FFF7E9]">
                      {loading ? "..." : item.value}
                    </h2>

                    <p className="mt-2 text-[10px] text-[#827762]">
                      {item.description}
                    </p>
                  </div>

                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${item.background} ${item.border} transition-transform duration-300 group-hover:scale-110`}>
                    <Icon size={21} className={item.color} />
                  </div>
                </div>

                <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-[#A97932] to-[#E8B968] opacity-60" />
                </div>
              </div>
            );
          })}

        </div>

        {/* NOTIFICATION PANEL */}
        <div className="overflow-hidden rounded-2xl border border-[#D6A64D]/20 bg-[#171510]/90 shadow-[0_15px_50px_rgba(0,0,0,0.25)] backdrop-blur-xl">

          {/* PANEL HEADER */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#D6A64D]/15 p-5 sm:flex-row sm:items-center sm:p-6">

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/25 bg-[#D6A64D]/10">
                <Bell size={23} className="text-[#E8B968]" />
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#FFF7E9]">
                  Your Notifications
                </h2>

                <p className="mt-1 text-xs text-[#A99A83]">
                  Security alerts and SOC progress updates
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">

              <div className="flex items-center gap-2 rounded-lg border border-[#D6A64D]/15 bg-[#D6A64D]/[0.06] px-3 py-2">
                <CircleDot size={13} className="text-[#D6A64D]" />
                <span className="text-[11px] text-[#D8C6A7]">
                  {pagination.totalRecords} Notifications
                </span>
              </div>

              <button
                onClick={() => fetchAlerts(true)}
                disabled={refreshing}
                className="flex items-center gap-2 rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/[0.07] px-3 py-2 text-[11px] text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:opacity-50"
              >
                <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
                Refresh
              </button>

              {summary.unread_alerts > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={actionLoading !== null}
                  className="flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2 text-[11px] text-emerald-300 transition hover:bg-emerald-400/15 disabled:opacity-50"
                >
                  <Check size={13} />
                  Mark All Read
                </button>
              )}

            </div>

          </div>

          {/* SEARCH */}
          <div className="border-b border-white/[0.06] p-5">
            <div className="relative max-w-md">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#827762]"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search alerts by title or description..."
                className="w-full rounded-xl border border-[#D6A64D]/15 bg-[#0F0E0B] py-3 pl-10 pr-4 text-xs text-[#FFF7E9] outline-none transition placeholder:text-[#746A58] focus:border-[#D6A64D]/50"
              />
            </div>
          </div>

          {/* FILTERS */}
          <div className="flex flex-col gap-4 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-2">
              <Filter size={15} className="text-[#D6A64D]" />

              <span className="text-xs font-semibold text-[#E5D8C2]">
                Filter Notifications
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => handleFilterChange(filter.id)}
                  className={`rounded-lg border px-3 py-2 text-[10px] font-medium transition-all duration-300 ${
                    activeFilter === filter.id
                      ? "border-[#D6A64D]/40 bg-[#D6A64D]/15 text-[#F5D28B] shadow-[0_0_15px_rgba(214,166,77,0.08)]"
                      : "border-white/[0.07] bg-white/[0.02] text-[#A99A83] hover:border-[#D6A64D]/25 hover:text-[#E8B968]"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>

          </div>

          {/* ALERTS */}
          <div className="min-h-[340px] p-5 sm:p-6">

            {loading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center">
                <Loader2 size={35} className="animate-spin text-[#D6A64D]" />

                <p className="mt-4 text-xs text-[#A99A83]">
                  Loading security notifications...
                </p>
              </div>
            ) : alerts.length === 0 ? (
              <div className="relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden px-5 py-14 text-center">

                <div className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#D6A64D]/[0.05] blur-[80px]" />

                <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl border border-[#D6A64D]/25 bg-gradient-to-br from-[#D6A64D]/15 to-[#D6A64D]/[0.03]">
                  <BellRing size={34} className="animate-[bellFloat_3s_ease-in-out_infinite] text-[#E8B968]" />
                </div>

                <h3 className="relative mt-6 text-lg font-semibold text-[#FFF7E9]">
                  {error ? "Unable to Load Alerts" : "No Alerts Found"}
                </h3>

                <p className="relative mt-2 max-w-sm text-xs leading-6 text-[#A99A83]">
                  {error
                    ? "Please check your login session and backend connection, then try again."
                    : "No notifications match your current filter. Try another filter or scan an email to detect suspicious activity."}
                </p>

                <button
                  onClick={() => {
                    setActiveFilter("all");
                    setSearch("");

                    setPagination((previous) => ({
                      ...previous,
                      currentPage: 1,
                    }));
                  }}
                  className="relative mt-6 rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/10 px-4 py-2 text-xs font-medium text-[#E8B968] transition hover:bg-[#D6A64D]/20"
                >
                  Show All Alerts
                </button>

              </div>
            ) : (
              <div className="space-y-4">

                {alerts.map((alert, index) => {
                  const soc = getSocStatusConfig(
                    alert.soc_status,
                    alert.soc_status_label
                  );

                  const SocIcon = soc.icon;

                  return (
                    <div
                      key={alert.id}
                      style={{ animationDelay: `${index * 80}ms` }}
                      className={`group animate-[fadeIn_0.5s_ease-out_both] rounded-xl border p-4 transition-all duration-300 sm:p-5 ${
                        alert.is_read
                          ? "border-white/[0.07] bg-white/[0.015] hover:border-[#D6A64D]/20"
                          : "border-[#D6A64D]/25 bg-[#D6A64D]/[0.045] hover:border-[#D6A64D]/40"
                      }`}
                    >

                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                        {/* ALERT INFORMATION */}
                        <div className="flex min-w-0 gap-3">

                          <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${getSeverityStyle(alert.severity)}`}>
                            <ShieldAlert size={19} />
                          </div>

                          <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-[#FFF7E9]">
                                {alert.title}
                              </h3>

                              {!alert.is_read && (
                                <span
                                  className="h-2 w-2 rounded-full bg-[#E8B968]"
                                  title="Unread"
                                />
                              )}
                            </div>

                            <p className="mt-2 break-words text-xs leading-6 text-[#A99A83]">
                              {alert.description}
                            </p>

                            <div className="mt-3 flex flex-wrap items-center gap-3">

                              <span className={`rounded-md border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider ${getSeverityStyle(alert.severity)}`}>
                                {alert.severity}
                              </span>

                              <span className={`rounded-md border px-2.5 py-1 text-[9px] font-medium ${
                                alert.status === "resolved"
                                  ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                                  : "border-[#D6A64D]/20 bg-[#D6A64D]/10 text-[#E8B968]"
                              }`}>
                                Your Alert: {alert.status}
                              </span>

                              <span className="flex items-center gap-1.5 text-[10px] text-[#827762]">
                                <Clock size={12} />
                                {formatDate(alert.created_at)}
                              </span>

                            </div>

                            <p className="mt-2 text-[9px] text-[#746A58]">
                              Type: {alert.alert_type?.replaceAll("_", " ")}
                            </p>

                          </div>

                        </div>

                        {/* ALERT ACTIONS */}
                        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">

                          {!alert.is_read && (
                            <button
                              onClick={() => handleMarkRead(alert.id)}
                              disabled={actionLoading !== null}
                              title="Mark as read"
                              className="flex items-center gap-1.5 rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/[0.06] px-3 py-2 text-[10px] text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:opacity-50"
                            >
                              {actionLoading === alert.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Eye size={13} />
                              )}

                              Mark Read
                            </button>
                          )}

                          {alert.status !== "resolved" && (
                            <button
                              onClick={() => handleResolve(alert.id)}
                              disabled={actionLoading !== null}
                              title="Resolve alert"
                              className="flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-3 py-2 text-[10px] text-emerald-300 transition hover:bg-emerald-400/15 disabled:opacity-50"
                            >
                              <CheckCircle size={13} />
                              Resolve
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(alert.id)}
                            disabled={actionLoading !== null}
                            title="Delete alert"
                            className="flex items-center gap-1.5 rounded-lg border border-red-400/20 bg-red-400/[0.06] px-3 py-2 text-[10px] text-red-300 transition hover:bg-red-400/15 disabled:opacity-50"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>

                        </div>

                      </div>

                      {/* SOC TRACKING */}
                      <div className="mt-5 rounded-xl border border-[#D6A64D]/15 bg-[#0F0E0B]/70 p-4">

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                          <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                              <ShieldCheck size={17} className="text-[#E8B968]" />
                            </div>

                            <div>
                              <p className="text-[10px] font-semibold tracking-wider text-[#D6A64D]">
                                SOC TEAM TRACKING
                              </p>

                              <p className="mt-1 text-[10px] text-[#827762]">
                                Security operations case progress
                              </p>
                            </div>
                          </div>

                          <div className={`flex w-fit items-center gap-2 rounded-lg border px-3 py-2 ${soc.style}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${soc.dot}`} />

                            <SocIcon size={13} />

                            <span className="text-[10px] font-semibold">
                              {soc.label}
                            </span>
                          </div>

                        </div>

                        {/* PUBLIC RESOLUTION SUMMARY */}
                        {alert.soc_user_resolution_summary && (
                          <div className="mt-4 rounded-lg border border-emerald-400/15 bg-emerald-400/[0.045] p-3">

                            <div className="flex items-center gap-2">
                              <ClipboardCheck size={15} className="shrink-0 text-emerald-300" />

                              <p className="text-[10px] font-semibold text-emerald-300">
                                SOC Resolution Update
                              </p>
                            </div>

                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-6 text-[#C7BCA8]">
                              {alert.soc_user_resolution_summary}
                            </p>

                          </div>
                        )}

                        {/* SOC UPDATE TIME */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                          <p className="text-[9px] text-[#746A58]">
                            {alert.soc_updated_at
                              ? `Last SOC update: ${formatDate(alert.soc_updated_at)}`
                              : alert.soc_status
                                ? "SOC case created"
                                : "Your alert has not yet been received by the SOC Team."}
                          </p>

                          {alert.soc_status && (
                            <span className="flex items-center gap-1 text-[9px] text-[#A99A83]">
                              <CheckCircle size={11} className="text-emerald-400" />
                              SOC case linked
                            </span>
                          )}

                        </div>

                      </div>

                      {/* RELATED SCAN */}
                      {alert.related_scan_id && (
                        <div className="mt-4 border-t border-white/[0.06] pt-3">
                          <p className="break-all text-[9px] text-[#746A58]">
                            Related Scan ID: {alert.related_scan_id}
                          </p>
                        </div>
                      )}

                    </div>
                  );
                })}

              </div>
            )}

          </div>

          {/* PAGINATION */}
          {!loading && pagination.totalRecords > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4 sm:flex-row">

              <p className="text-[10px] text-[#827762]">
                Showing {alerts.length} of {pagination.totalRecords} alerts
              </p>

              <div className="flex items-center gap-3">

                <button
                  onClick={() =>
                    setPagination((previous) => ({
                      ...previous,
                      currentPage: Math.max(previous.currentPage - 1, 1),
                    }))
                  }
                  disabled={pagination.currentPage <= 1}
                  className="flex items-center gap-1 rounded-lg border border-[#D6A64D]/20 px-3 py-2 text-[10px] text-[#E8B968] transition hover:bg-[#D6A64D]/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={13} />
                  Previous
                </button>

                <span className="text-[10px] text-[#A99A83]">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>

                <button
                  onClick={() =>
                    setPagination((previous) => ({
                      ...previous,
                      currentPage: Math.min(
                        previous.currentPage + 1,
                        previous.totalPages
                      ),
                    }))
                  }
                  disabled={pagination.currentPage >= pagination.totalPages}
                  className="flex items-center gap-1 rounded-lg border border-[#D6A64D]/20 px-3 py-2 text-[10px] text-[#E8B968] transition hover:bg-[#D6A64D]/10 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next
                  <ChevronRight size={13} />
                </button>

              </div>

            </div>
          )}

          {/* FOOTER */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4">

            <div className="flex items-center gap-2 text-[10px] text-[#827762]">
              <Clock size={13} />
              {summary.unread_alerts} unread notifications
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-[#D6A64D]">
              <Zap size={13} />
              SentinelAI Protection
              <ArrowUpRight size={12} />
            </div>

          </div>

        </div>

        {/* BOTTOM MESSAGE */}
        <div className="mt-6 flex items-center justify-center gap-2 text-center text-[10px] text-[#746A58]">
          <ShieldCheck size={13} className="text-[#D6A64D]/70" />
          Your security matters. Stay informed, stay protected.
        </div>

      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes bellFloat {
          0%, 100% {
            transform: translateY(0) rotate(0deg);
          }
          25% {
            transform: translateY(-3px) rotate(-5deg);
          }
          75% {
            transform: translateY(-3px) rotate(5deg);
          }
        }
      `}</style>

    </div>
  );
}

export default SecurityAlerts;
