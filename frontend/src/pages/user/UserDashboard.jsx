
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  ScanSearch,
  ShieldAlert,
  Activity,
  ArrowUpRight,
  ArrowRight,
  Link2,
  Mail,
  MessageSquare,
  Clock,
  LockKeyhole,
  Sparkles,
  AlertTriangle,
  History,
  RefreshCw,
  Bell,
  Radar,
  Shield,
  CircleCheck,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

const initialStats = {
  totalScans: 0,
  safeResults: 0,
  threatsFound: 0,
  lowRiskScans: 0,
  protectionScore: 0,
};

const scanIcons = {
  url: Link2,
  email: Mail,
  message: MessageSquare,
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatScanType = (type) => {
  const names = {
    url: "URL Scan",
    email: "Email Scan",
    message: "Message Scan",
  };

  return names[type] || "Security Scan";
};

const getRiskStyle = (risk) => {
  const styles = {
    safe: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    low: "border-blue-500/20 bg-blue-500/10 text-blue-400",
    medium: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    high: "border-orange-500/20 bg-orange-500/10 text-orange-400",
    critical: "border-red-500/20 bg-red-500/10 text-red-400",
  };

  return styles[risk?.toLowerCase()] ||
    "border-white/10 bg-white/5 text-gray-400";
};

function CyberRadar() {
  return (
    <div className="relative flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">

      {/* Outer glow */}
      <div className="absolute inset-4 rounded-full bg-[#D6A64D]/10 blur-[55px] animate-pulse" />

      {/* Outer rotating ring */}
      <div className="absolute inset-2 rounded-full border border-[#D6A64D]/20 animate-[spin_25s_linear_infinite]" />

      {/* Dashed ring */}
      <div className="absolute inset-7 rounded-full border border-dashed border-[#E8B968]/30 animate-[spin_35s_linear_infinite_reverse]" />

      {/* Middle ring */}
      <div className="absolute inset-12 rounded-full border border-[#D6A64D]/30 shadow-[0_0_25px_rgba(214,166,77,0.08)]" />

      {/* Inner ring */}
      <div className="absolute inset-[72px] rounded-full border border-[#00C8D7]/30 animate-pulse" />

      {/* Radar scanning line */}
      <div className="absolute inset-7 overflow-hidden rounded-full">
        <div className="absolute left-1/2 top-0 h-1/2 w-1/2 origin-bottom-left animate-[spin_5s_linear_infinite] bg-gradient-to-r from-transparent via-[#E8B968]/20 to-[#E8B968]/50" />
      </div>

      {/* Center shield */}
      <div className="relative z-10 flex h-28 w-28 items-center justify-center rounded-full border border-[#E8B968]/50 bg-gradient-to-br from-[#332719] to-[#11100E] shadow-[0_0_45px_rgba(214,166,77,0.22)] sm:h-32 sm:w-32">
        <ShieldCheck
          size={65}
          strokeWidth={1.2}
          className="text-[#E8B968] drop-shadow-[0_0_15px_rgba(232,185,104,0.65)]"
        />
      </div>

      {/* Orbiting dots */}
      <span className="absolute left-[48%] top-0 h-3 w-3 rounded-full bg-[#E8B968] shadow-[0_0_15px_#E8B968] animate-pulse" />

      <span className="absolute bottom-9 right-5 h-2.5 w-2.5 rounded-full bg-[#00C8D7] shadow-[0_0_12px_#00C8D7] animate-ping" />

      <span className="absolute bottom-12 left-7 h-2 w-2 rounded-full bg-[#E8B968] shadow-[0_0_12px_#E8B968] animate-pulse" />

      <span className="absolute right-5 top-14 h-1.5 w-1.5 rounded-full bg-[#00C8D7] animate-ping" />

      {/* Floating labels */}
      <div className="absolute -right-5 top-10 rounded-lg border border-[#D6A64D]/20 bg-[#15130F]/90 px-3 py-2 shadow-lg backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[9px] font-bold tracking-wider text-[#E8B968]">
            ACTIVE
          </span>
        </div>
      </div>

      <div className="absolute -bottom-1 left-3 rounded-lg border border-[#00C8D7]/20 bg-[#111719]/90 px-3 py-2 shadow-lg backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <Radar size={13} className="text-[#00C8D7]" />
          <span className="text-[9px] font-semibold text-[#B8DDE0]">
            LIVE MONITORING
          </span>
        </div>
      </div>
    </div>
  );
}

function UserDashboard() {
  const [stats, setStats] = useState(initialStats);
  const [recentScans, setRecentScans] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [alertSummary, setAlertSummary] = useState({
    total_alerts: 0,
    critical_alerts: 0,
    high_alerts: 0,
    unread_alerts: 0,
    resolved_alerts: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchDashboardData = useCallback(async (showLoader = false) => {
    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setError("Please login again to view your dashboard.");
      setLoading(false);
      return;
    }

    if (showLoader) {
      setRefreshing(true);
    }

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [dashboardResponse, alertsResponse] = await Promise.all([
        fetch(`${API_URL}/scans/dashboard-stats`, { headers }),
        fetch(`${API_URL}/alerts?limit=3`, { headers }),
      ]);

      const dashboardData = await dashboardResponse.json();
      const alertsData = await alertsResponse.json();

      if (!dashboardResponse.ok || !dashboardData.success) {
        throw new Error(
          dashboardData.message || "Unable to load dashboard statistics."
        );
      }

      if (!alertsResponse.ok || !alertsData.success) {
        throw new Error(
          alertsData.message || "Unable to load security alerts."
        );
      }

      setStats({
        totalScans: Number(dashboardData.stats?.totalScans || 0),
        safeResults: Number(dashboardData.stats?.safeResults || 0),
        threatsFound: Number(dashboardData.stats?.threatsFound || 0),
        lowRiskScans: Number(dashboardData.stats?.lowRiskScans || 0),
        protectionScore: Number(dashboardData.stats?.protectionScore || 0),
      });

      setRecentScans(
        Array.isArray(dashboardData.recentScans)
          ? dashboardData.recentScans
          : []
      );

      setAlerts(
        Array.isArray(alertsData.alerts) ? alertsData.alerts : []
      );

      setAlertSummary({
        total_alerts: Number(alertsData.summary?.total_alerts || 0),
        critical_alerts: Number(alertsData.summary?.critical_alerts || 0),
        high_alerts: Number(alertsData.summary?.high_alerts || 0),
        unread_alerts: Number(alertsData.summary?.unread_alerts || 0),
        resolved_alerts: Number(alertsData.summary?.resolved_alerts || 0),
      });

      setLastUpdated(new Date());
      setError("");
    } catch (err) {
      console.error("Dashboard loading error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchDashboardData();

    // Automatically refresh after every 15 seconds
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchDashboardData();
      }
    }, 15000);

    // Refresh when user returns to dashboard tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchDashboardData();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [fetchDashboardData]);

  const statCards = [
    {
      title: "Total Scans",
      value: stats.totalScans,
      detail: "All saved security checks",
      icon: ScanSearch,
    },
    {
      title: "Safe Results",
      value: stats.safeResults,
      detail: "Scans with safe results",
      icon: ShieldCheck,
    },
    {
      title: "Threats Found",
      value: stats.threatsFound,
      detail: "Medium, high and critical",
      icon: ShieldAlert,
    },
    {
      title: "Protection Score",
      value: `${stats.protectionScore}%`,
      detail: "Safe scans / total scans",
      icon: Activity,
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden p-5 sm:p-7 lg:p-8">

      <div className="mx-auto max-w-7xl space-y-7">

        {/* Welcome Section */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D6A64D]/25 bg-gradient-to-br from-[#292015] via-[#17140F] to-[#100F0D] p-6 shadow-[0_15px_50px_rgba(0,0,0,0.3)] sm:p-9">

          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[#D6A64D]/10 blur-[90px]" />

          <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 rounded-full bg-[#E8B968]/10 blur-[70px]" />

          <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">

            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D6A64D]/30 bg-[#D6A64D]/10 px-3 py-1.5">
                <Sparkles size={13} className="text-[#E8B968]" />
                <span className="text-[10px] font-semibold tracking-wider text-[#E8B968]">
                  PERSONAL SECURITY CENTER
                </span>
              </div>

              <h1 className="text-2xl font-bold leading-tight text-[#FFF7E9] sm:text-4xl">
                Welcome to Your
                <span className="block text-[#E8B968]">
                  Security Dashboard
                </span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-7 text-[#B9AA94]">
                Monitor your security activity, check suspicious links and
                keep your digital information protected.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/user-dashboard/scan"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#B98A3E] to-[#E8B968] px-5 py-3 text-xs font-bold text-[#17120A] shadow-[0_5px_25px_rgba(214,166,77,0.18)] transition hover:-translate-y-1 hover:brightness-110"
                >
                  <ScanSearch size={17} />
                  Start Security Scan
                  <ArrowUpRight size={15} />
                </Link>

                <Link
                  to="/user-dashboard/assistant"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D6A64D]/30 bg-white/[0.04] px-5 py-3 text-xs font-semibold text-[#E8C98E] transition hover:bg-[#D6A64D]/10"
                >
                  <Sparkles size={16} />
                  AI Assistant
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3 text-[10px] text-[#A99A83]">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  Dashboard monitoring active
                </span>

                {lastUpdated && (
                  <span>
                    Last updated: {lastUpdated.toLocaleTimeString()}
                  </span>
                )}
              </div>
            </div>

            {/* Animated Cybersecurity Visual */}
            <div className="flex justify-center lg:pr-8">
              <CyberRadar />
            </div>

          </div>
        </section>

        {/* Stats */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#FFF7E9]">
                Security Overview
              </h2>
              <p className="mt-1 text-xs text-[#968A78]">
                Live statistics from your security activity
              </p>
            </div>

            <button
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/[0.06] px-3 py-2 text-[10px] font-semibold text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:opacity-50"
            >
              <RefreshCw
                size={13}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.06] p-4 text-xs text-red-300">
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((item, index) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  style={{ animationDelay: `${index * 100}ms` }}
                  className="group animate-[fadeIn_0.6s_ease-out_both] rounded-2xl border border-[#D6A64D]/15 bg-gradient-to-br from-[#1B1915] to-[#11100E] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#D6A64D]/40 hover:shadow-[0_10px_35px_rgba(214,166,77,0.08)]"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10 p-3">
                      <Icon size={21} className="text-[#E8B968]" />
                    </div>

                    <ArrowUpRight
                      size={17}
                      className="text-[#756A59] transition group-hover:text-[#E8B968]"
                    />
                  </div>

                  <h3 className="mt-5 text-3xl font-bold text-[#FFF7E9]">
                    {loading ? "..." : item.value}
                  </h3>

                  <p className="mt-1 text-sm font-semibold text-[#D8C8AE]">
                    {item.title}
                  </p>

                  <p className="mt-2 text-[11px] text-[#8D806D]">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Main Content Grid */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

          {/* Quick Scan */}
          <div className="rounded-2xl border border-[#D6A64D]/20 bg-[#15130F] p-6 xl:col-span-2">

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#FFF7E9]">
                  Quick Security Scan
                </h2>
                <p className="mt-1 text-xs text-[#968A78]">
                  Choose what you want to check.
                </p>
              </div>

              <ScanSearch size={23} className="text-[#E8B968]" />
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: "Website URL",
                  description: "Check suspicious links",
                  icon: Link2,
                },
                {
                  title: "Email",
                  description: "Check email threats",
                  icon: Mail,
                },
                {
                  title: "Message",
                  description: "Analyze suspicious text",
                  icon: MessageSquare,
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.title}
                    to="/user-dashboard/scan"
                    className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-5 transition duration-300 hover:border-[#D6A64D]/40 hover:bg-[#D6A64D]/[0.06]"
                  >
                    <Icon
                      size={25}
                      className="text-[#D6A64D] transition group-hover:scale-110"
                    />

                    <h3 className="mt-4 text-sm font-semibold text-[#F5EBDD]">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-[11px] text-[#968A78]">
                      {item.description}
                    </p>

                    <div className="mt-4 flex items-center gap-1 text-[11px] font-semibold text-[#E8B968]">
                      Open Scanner
                      <ArrowRight size={13} />
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col justify-between gap-3 rounded-xl border border-[#D6A64D]/15 bg-[#D6A64D]/[0.05] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <LockKeyhole size={20} className="text-[#E8B968]" />
                <div>
                  <p className="text-xs font-semibold text-[#E8D2AD]">
                    Stay protected online
                  </p>
                  <p className="mt-1 text-[10px] text-[#968A78]">
                    Check suspicious content before interacting with it.
                  </p>
                </div>
              </div>

              <Link
                to="/user-dashboard/scan"
                className="text-xs font-bold text-[#E8B968] hover:text-white"
              >
                Scan Now →
              </Link>
            </div>
          </div>

          {/* Security Tip */}
          <div className="relative overflow-hidden rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#292015] to-[#15120D] p-6">

            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#D6A64D]/10 blur-[60px]" />

            <div className="relative">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/30 bg-[#D6A64D]/10">
                <Sparkles size={23} className="text-[#E8B968]" />
              </div>

              <p className="mt-6 text-[10px] font-bold tracking-[0.2em] text-[#D6A64D]">
                SECURITY TIP
              </p>

              <h2 className="mt-3 text-xl font-bold leading-8 text-[#FFF2DE]">
                Think Before You Click.
              </h2>

              <p className="mt-3 text-xs leading-7 text-[#B9AA94]">
                Phishing links can look like real websites. Always verify
                website addresses before entering your personal information.
              </p>

              <Link
                to="/user-dashboard/assistant"
                className="mt-7 inline-flex items-center gap-2 text-xs font-bold text-[#E8B968] hover:text-white"
              >
                Learn More
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* Recent Activity and Alerts */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

          {/* Recent Scans */}
          <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-6">

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#FFF7E9]">
                  Recent Scans
                </h2>
                <p className="mt-1 text-[11px] text-[#968A78]">
                  Latest saved security scan records
                </p>
              </div>

              <Link
                to="/user-dashboard/history"
                className="text-[11px] font-semibold text-[#E8B968] hover:text-white"
              >
                View All →
              </Link>
            </div>

            <div className="mt-5 space-y-3">
              {loading ? (
                <div className="py-8 text-center text-xs text-[#968A78]">
                  Loading recent scans...
                </div>
              ) : recentScans.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D6A64D]/20 py-8 text-center">
                  <History
                    size={25}
                    className="mx-auto text-[#D6A64D]/60"
                  />
                  <p className="mt-3 text-xs font-semibold text-[#D8C8AE]">
                    No scans available yet
                  </p>
                  <p className="mt-2 text-[10px] text-[#968A78]">
                    Your saved scans will appear here.
                  </p>
                  <Link
                    to="/user-dashboard/scan"
                    className="mt-4 inline-block text-[11px] font-bold text-[#E8B968]"
                  >
                    Start your first scan →
                  </Link>
                </div>
              ) : (
                recentScans.map((scan) => {
                  const Icon = scanIcons[scan.scan_type] || ScanSearch;

                  return (
                    <div
                      key={scan.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-[#D6A64D]/20"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="rounded-lg bg-[#D6A64D]/10 p-2.5">
                          <Icon size={18} className="text-[#E8B968]" />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#F5EBDD]">
                            {formatScanType(scan.scan_type)}
                          </p>
                          <p className="mt-1 text-[10px] text-[#968A78]">
                            {formatDate(scan.scanned_at)}
                          </p>
                          <p className="mt-1 text-[10px] text-[#968A78]">
                            Risk score: {scan.risk_score ?? 0}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-3 py-1 text-[9px] font-bold uppercase ${getRiskStyle(scan.risk_level)}`}
                      >
                        {scan.risk_level || "Unknown"}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Actual Security Alerts */}
          <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-6">

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#FFF7E9]">
                  Security Alerts
                </h2>
                <p className="mt-1 text-[11px] text-[#968A78]">
                  Your actual security notifications
                </p>
              </div>

              <Link
                to="/user-dashboard/alerts"
                className="text-[11px] font-semibold text-[#E8B968] hover:text-white"
              >
                View All →
              </Link>
            </div>

            {/* Alert Summary */}
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#D6A64D]/15 bg-white/[0.02] p-3">
                <p className="text-lg font-bold text-[#FFF7E9]">
                  {loading ? "..." : alertSummary.total_alerts}
                </p>
                <p className="mt-1 text-[9px] text-[#968A78]">
                  Total Alerts
                </p>
              </div>

              <div className="rounded-xl border border-red-500/15 bg-red-500/[0.04] p-3">
                <p className="text-lg font-bold text-red-400">
                  {loading ? "..." : alertSummary.critical_alerts}
                </p>
                <p className="mt-1 text-[9px] text-[#968A78]">
                  Critical
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/15 bg-amber-500/[0.04] p-3">
                <p className="text-lg font-bold text-amber-400">
                  {loading ? "..." : alertSummary.unread_alerts}
                </p>
                <p className="mt-1 text-[9px] text-[#968A78]">
                  Unread
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {loading ? (
                <div className="py-6 text-center text-xs text-[#968A78]">
                  Loading alerts...
                </div>
              ) : alerts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D6A64D]/20 py-7 text-center">
                  <CircleCheck
                    size={27}
                    className="mx-auto text-emerald-400"
                  />
                  <p className="mt-3 text-xs font-semibold text-[#D8C8AE]">
                    No security alerts
                  </p>
                  <p className="mt-1 text-[10px] text-[#968A78]">
                    Your latest security alerts will appear here.
                  </p>
                </div>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition hover:border-[#D6A64D]/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <div className="rounded-lg bg-amber-500/10 p-2">
                          <Bell size={17} className="text-amber-400" />
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F5EBDD]">
                            {alert.title}
                          </p>
                          <p className="mt-2 line-clamp-2 text-[10px] leading-5 text-[#968A78]">
                            {alert.description}
                          </p>
                          <p className="mt-2 text-[9px] text-[#756A59]">
                            {formatDate(alert.created_at)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-bold uppercase ${getRiskStyle(alert.severity)}`}
                      >
                        {alert.severity}
                      </span>
                    </div>

                    {!alert.is_read && (
                      <div className="mt-3 flex items-center gap-2 text-[9px] font-semibold text-[#E8B968]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E8B968]" />
                        Unread alert
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col justify-between gap-2 border-t border-[#D6A64D]/10 py-5 text-[10px] text-[#716657] sm:flex-row">
          <p>© 2026 SentinelAI. Personal Security Portal.</p>
          <p className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-[#D6A64D]" />
            Your Security Matters
          </p>
        </footer>

      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}

export default UserDashboard;
