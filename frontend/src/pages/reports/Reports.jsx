
import { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Activity,
  AlertTriangle,
  FileText,
  Download,
  Plus,
  Search,
  RefreshCw,
  BrainCircuit,
  Clock,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  ChevronDown,
  X,
  FileSpreadsheet,
  FileCode2,
  Eye,
  Sparkles,
  Target,
  CalendarDays,
  BarChart3,
  ShieldAlert,
  Lightbulb,
  ArrowUpRight,
  ChartNoAxesCombined,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api";

const REPORT_CATEGORIES = [
  "Security",
  "Threat",
  "Phishing",
  "Incident",
  "Network",
];

// ==========================================
// API HELPER
// ==========================================

const getToken = () => localStorage.getItem("sentinelai_token");

const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error(
      "Authentication required. Please login with an authorized SOC account."
    );
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const contentType = response.headers.get("content-type") || "";

  let result;

  if (contentType.includes("application/json")) {
    result = await response.json();
  } else {
    result = await response.text();
  }

  if (response.status === 401) {
    throw new Error(
      "Your login session is invalid or expired. Please login again when SOC authentication is connected."
    );
  }

  if (response.status === 403) {
    throw new Error(
      "Access denied. An authorized SOC team account is required."
    );
  }

  if (!response.ok) {
    throw new Error(
      typeof result === "object"
        ? result.message || "Request failed."
        : result || "Request failed."
    );
  }

  return result;
};

// ==========================================
// FORMAT HELPERS
// ==========================================

const formatNumber = (value) =>
  Number(value || 0).toLocaleString();

const formatDate = (value) => {
  if (!value) return "N/A";

  return new Date(value).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatDateTime = (value) => {
  if (!value) return "N/A";

  return new Date(value).toLocaleString();
};

const getRiskColor = (risk) => {
  const value = String(risk || "").toLowerCase();

  if (value === "critical") return "text-red-400";
  if (value === "high") return "text-orange-400";
  if (value === "medium") return "text-amber-400";
  if (value === "low") return "text-emerald-400";

  return "text-slate-400";
};

const getStatusStyle = (status) => {
  switch (status) {
    case "Completed":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";

    case "Failed":
      return "text-red-400 bg-red-400/10 border-red-400/20";

    case "AI Processing":
    case "Processing":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    default:
      return "text-slate-400 bg-slate-400/10 border-slate-400/20";
  }
};

const getAIText = (value) => {
  if (typeof value === "string") return value;

  if (value && typeof value === "object") {
    return value.description || value.title || JSON.stringify(value);
  }

  return String(value ?? "");
};

const parseJSON = (value) => {
  if (!value) return {};

  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function Reports() {
  const [dashboard, setDashboard] = useState(null);
  const [reportStats, setReportStats] = useState({});
  const [reports, setReports] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [period, setPeriod] = useState("30");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showGenerate, setShowGenerate] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [selectedReport, setSelectedReport] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [formData, setFormData] = useState({
    reportName: "",
    reportCategory: "Security",
    reportFormat: "PDF",
    period: "30",
  });

  // ========================================
  // LOAD DASHBOARD
  // ========================================

  const loadDashboard = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) setRefreshing(true);

      const result = await apiRequest(
        `/reports/dashboard?period=${period}`
      );

      setDashboard(result.data || {});
      setReportStats(result.reportStats || {});
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  // ========================================
  // LOAD REPORT HISTORY
  // ========================================

  const loadReports = useCallback(async () => {
    try {
      const result = await apiRequest("/reports?page=1&limit=50");

      setReports(result.reports || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // ========================================
  // REFRESH ALL
  // ========================================

  const refreshAll = useCallback(async (showLoader = false) => {
    await Promise.all([
      loadDashboard(showLoader),
      loadReports(),
    ]);
  }, [loadDashboard, loadReports]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // ========================================
  // AUTO CHECK AI PROCESSING
  // ========================================

  useEffect(() => {
    const hasProcessing = reports.some(
      (report) =>
        report.report_status === "Processing" ||
        report.report_status === "AI Processing"
    );

    if (!hasProcessing) return;

    const timer = setInterval(() => {
      refreshAll();
    }, 5000);

    return () => clearInterval(timer);
  }, [reports, refreshAll]);

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const filteredReports = reports.filter((report) => {
    const matchesSearch =
      report.report_name
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      report.report_category
        ?.toLowerCase()
        .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" ||
      report.report_status === statusFilter;

    const matchesCategory =
      categoryFilter === "All" ||
      report.report_category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // ========================================
  // GENERATE REPORT
  // ========================================

  const handleGenerate = async (e) => {
    e.preventDefault();

    if (!formData.reportName.trim()) {
      setError("Please enter a report name.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setSuccess("");

      const result = await apiRequest("/reports/generate", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      setSuccess(
        result.message || "Report added to AI processing queue."
      );

      setShowGenerate(false);

      setFormData({
        reportName: "",
        reportCategory: "Security",
        reportFormat: "PDF",
        period: "30",
      });

      await refreshAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  // ========================================
  // VIEW REPORT DETAILS
  // ========================================

  const handleViewReport = async (reportId) => {
    try {
      setLoadingDetails(true);
      setSelectedReport(null);

      const result = await apiRequest(`/reports/${reportId}`);

      setSelectedReport(result.report);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDetails(false);
    }
  };

  // ========================================
  // DOWNLOAD REPORT
  // ========================================

  const handleDownload = async (report) => {
    try {
      setError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login before downloading reports.");
      }

      const response = await fetch(
        `${API_URL}/reports/${report.id}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        throw new Error("Your login session is invalid or expired.");
      }

      if (response.status === 403) {
        throw new Error("You do not have permission to download this report.");
      }

      if (!response.ok) {
        let message = "Unable to download report.";

        try {
          const result = await response.json();
          message = result.message || message;
        } catch {
          // Keep default message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      const extension = (report.report_format || "PDF").toLowerCase();

      const safeName = (report.report_name || "security-report")
        .replace(/[^a-zA-Z0-9-_]/g, "-");

      link.href = url;
      link.download =
        report.file_name || `${safeName}.${extension}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      setSuccess("Report downloaded successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  // ========================================
  // METRICS
  // ========================================

  const overview = dashboard?.overview || {};

  const metrics = [
    {
      title: "Total Security Scans",
      value: overview.totalScans,
      icon: ShieldCheck,
      color: "gold",
      description: "Organization-wide scans",
    },
    {
      title: "Security Alerts",
      value: overview.totalAlerts,
      icon: AlertTriangle,
      color: "orange",
      description: "Detected security alerts",
    },
    {
      title: "Critical Threats",
      value: overview.criticalAlerts,
      icon: ShieldAlert,
      color: "red",
      description: "Critical severity alerts",
    },
    {
      title: "Total Incidents",
      value: overview.totalIncidents,
      icon: Activity,
      color: "cyan",
      description: "SOC incident records",
    },
  ];

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#171511] text-amber-400">
        <div className="text-center">
          <LoaderCircle className="w-10 h-10 animate-spin mx-auto mb-4" />
          <p className="text-sm text-amber-100/60">
            Loading Security Analytics...
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen text-[#F4EDE0] pb-12">

      <style>{`
        @keyframes reportFade {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes reportGlow {
          0%, 100% { box-shadow: 0 0 12px rgba(205,157,75,.06); }
          50% { box-shadow: 0 0 25px rgba(205,157,75,.16); }
        }

        @keyframes reportPulse {
          0%, 100% { opacity: .5; }
          50% { opacity: 1; }
        }

        .report-fade {
          animation: reportFade .55s ease both;
        }

        .report-card {
          background: linear-gradient(145deg, #29251e, #211e19);
          border: 1px solid rgba(192,151,82,.16);
          box-shadow: 0 12px 35px rgba(0,0,0,.12);
          transition: all .3s ease;
        }

        .report-card:hover {
          border-color: rgba(218,173,94,.38);
          transform: translateY(-3px);
          box-shadow: 0 15px 40px rgba(0,0,0,.22);
        }

        .report-input {
          width: 100%;
          background: #211e19;
          border: 1px solid rgba(192,151,82,.22);
          border-radius: 12px;
          padding: 12px 14px;
          color: #f4ede0;
          outline: none;
          transition: .25s ease;
        }

        .report-input:focus {
          border-color: #c99a4b;
          box-shadow: 0 0 0 3px rgba(201,154,75,.10);
        }

        .report-input option {
          background: #252119;
        }

        .gold-button {
          background: linear-gradient(135deg, #d3a552, #98702e);
          color: #21190e;
          transition: all .25s ease;
        }

        .gold-button:hover {
          box-shadow: 0 0 22px rgba(211,165,82,.25);
          transform: translateY(-2px);
        }

        .report-scroll::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }

        .report-scroll::-webkit-scrollbar-thumb {
          background: #80653b;
          border-radius: 10px;
        }

        .report-progress {
          animation: reportPulse 2s infinite;
        }
      `}</style>

      {/* PAGE HEADER */}

      <div className="report-fade flex flex-col xl:flex-row xl:items-center justify-between gap-5 mb-8">

        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
              <ChartNoAxesCombined className="w-4 h-4 text-amber-400" />
            </div>

            <span className="text-[10px] uppercase tracking-[3px] text-amber-400 font-bold">
              SOC Intelligence Center
            </span>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Reports &{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-500 to-amber-600">
              Analytics
            </span>
          </h1>

          <p className="text-sm text-[#a99d89] mt-2 max-w-xl">
            Organization-wide security intelligence, threat analytics
            and AI-powered reporting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <button
            onClick={() => refreshAll(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-3 rounded-xl border border-[#80653b]/30 bg-[#29251e] text-[#d9cbb4] hover:border-amber-400/50 transition"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="text-sm">Refresh</span>
          </button>

          <button
            onClick={() => setShowGenerate(true)}
            className="gold-button flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm"
          >
            <Plus size={18} />
            Generate Report
          </button>

        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="report-fade flex items-center justify-between gap-3 mb-5 p-4 rounded-xl border border-red-400/20 bg-red-400/10 text-red-300">
          <div className="flex items-center gap-2 text-sm">
            <AlertTriangle size={17} />
            <span>{error}</span>
          </div>

          <button onClick={() => setError("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="report-fade flex items-center justify-between gap-3 mb-5 p-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
          <div className="flex items-center gap-2 text-sm">
            <CheckCircle2 size={17} />
            {success}
          </div>

          <button onClick={() => setSuccess("")}>
            <X size={17} />
          </button>
        </div>
      )}

      {/* PERIOD SELECTOR */}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

        <div>
          <h2 className="text-lg font-semibold">Security Overview</h2>
          <p className="text-xs text-[#988c79] mt-1">
            Organization security statistics for the selected period
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#29251e] border border-[#80653b]/25 rounded-xl px-3 py-2">
          <CalendarDays size={15} className="text-amber-400" />

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="bg-transparent text-sm outline-none text-[#e6d7bf] cursor-pointer"
          >
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
            <option value="90">Last 90 Days</option>
          </select>

          <ChevronDown size={14} className="text-amber-400" />
        </div>

      </div>

      {/* METRIC CARDS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">

        {metrics.map((metric, index) => {
          const Icon = metric.icon;

          const colors = {
            gold: "text-amber-400 bg-amber-400/10 border-amber-400/20",
            orange: "text-orange-400 bg-orange-400/10 border-orange-400/20",
            red: "text-red-400 bg-red-400/10 border-red-400/20",
            cyan: "text-cyan-400 bg-cyan-400/10 border-cyan-400/20",
          };

          return (
            <div
              key={metric.title}
              className="report-card report-fade rounded-2xl p-5"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="flex items-center justify-between mb-5">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${colors[metric.color]}`}>
                  <Icon size={21} />
                </div>

                <ArrowUpRight size={17} className="text-[#76684f]" />
              </div>

              <p className="text-3xl font-bold text-[#f5ebd9]">
                {formatNumber(metric.value)}
              </p>

              <h3 className="text-sm font-semibold text-[#d8c8ac] mt-2">
                {metric.title}
              </h3>

              <p className="text-xs text-[#8e826e] mt-1">
                {metric.description}
              </p>
            </div>
          );
        })}

      </div>

      {/* SECONDARY STATISTICS */}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">

        <div className="report-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BrainCircuit className="text-amber-400" size={19} />
              <h3 className="font-semibold text-sm">AI Agent Performance</h3>
            </div>
            <span className="text-xs text-[#8f826d]">AI Engine</span>
          </div>

          <p className="text-3xl font-bold text-amber-300">
            {overview.agentSuccessRate || 0}%
          </p>

          <p className="text-xs text-[#a19581] mt-1">
            Agent execution success rate
          </p>

          <div className="w-full h-2 rounded-full bg-[#171511] mt-5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-600 to-yellow-300 transition-all duration-700"
              style={{
                width: `${Math.min(100, overview.agentSuccessRate || 0)}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 mt-5">
            <div>
              <p className="text-lg font-bold text-emerald-400">
                {formatNumber(overview.completedAgentRuns)}
              </p>
              <p className="text-[10px] text-[#948873]">Completed</p>
            </div>

            <div>
              <p className="text-lg font-bold text-red-400">
                {formatNumber(overview.failedAgentRuns)}
              </p>
              <p className="text-[10px] text-[#948873]">Failed</p>
            </div>

            <div>
              <p className="text-lg font-bold text-amber-400">
                {formatNumber(
                  (overview.pendingAgentRuns || 0) +
                  (overview.runningAgentRuns || 0)
                )}
              </p>
              <p className="text-[10px] text-[#948873]">Pending</p>
            </div>
          </div>
        </div>

        <div className="report-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5">
            <ShieldAlert size={19} className="text-orange-400" />
            <h3 className="font-semibold text-sm">Alert Severity</h3>
          </div>

          {[
            { label: "Critical", value: overview.criticalAlerts, color: "bg-red-500" },
            { label: "High", value: overview.highAlerts, color: "bg-orange-500" },
            { label: "Medium", value: overview.mediumAlerts, color: "bg-amber-400" },
            { label: "Low", value: overview.lowAlerts, color: "bg-cyan-500" },
          ].map((item) => {
            const total = Number(overview.totalAlerts || 0);
            const percentage = total
              ? (Number(item.value || 0) / total) * 100
              : 0;

            return (
              <div key={item.label} className="mb-4">
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#c6b89f]">{item.label}</span>
                  <span className="font-semibold">{formatNumber(item.value)}</span>
                </div>

                <div className="h-2 rounded-full bg-[#171511] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-700`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="report-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5">
            <Target size={19} className="text-cyan-400" />
            <h3 className="font-semibold text-sm">Incident Management</h3>
          </div>

          <div className="flex items-center gap-4 mb-5">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#40382a"
                  strokeWidth="10"
                  fill="none"
                />

                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#c99a4b"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="251.2"
                  strokeDashoffset={
                    251.2 -
                    (251.2 *
                      (overview.totalIncidents
                        ? (overview.resolvedIncidents / overview.totalIncidents) * 100
                        : 0)) /
                      100
                  }
                  className="transition-all duration-1000"
                />
              </svg>

              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold">
                  {overview.totalIncidents
                    ? Math.round(
                        (overview.resolvedIncidents /
                          overview.totalIncidents) *
                          100
                      )
                    : 0}%
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs text-[#a1947e]">Resolution Rate</p>
              <p className="text-xl font-bold text-amber-300 mt-1">
                {formatNumber(overview.resolvedIncidents)}
              </p>
              <p className="text-xs text-[#a1947e]">Resolved incidents</p>
            </div>
          </div>

          <div className="flex justify-between border-t border-[#80653b]/20 pt-4">
            <span className="text-xs text-[#a1947e]">Open Incidents</span>
            <span className="text-sm font-bold text-orange-400">
              {formatNumber(overview.openIncidents)}
            </span>
          </div>
        </div>

      </div>

      {/* SECURITY TREND CHART */}

      <div className="report-card rounded-2xl p-5 md:p-6 mb-6">

        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={19} className="text-amber-400" />
              <h2 className="font-semibold">Security Activity Trend</h2>
            </div>

            <p className="text-xs text-[#928671] mt-1">
              Daily scans and alerts during selected reporting period
            </p>
          </div>

          <div className="flex gap-4 text-xs">
            <span className="flex items-center gap-2 text-[#c9b99d]">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              Scans
            </span>

            <span className="flex items-center gap-2 text-[#c9b99d]">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              Alerts
            </span>
          </div>
        </div>

        <TrendChart data={dashboard?.dailyTrend || []} />

      </div>

      {/* SCAN TYPE BREAKDOWN */}

      <div className="report-card rounded-2xl p-5 md:p-6 mb-8">

        <div className="flex items-center gap-2 mb-5">
          <BarChart3 size={19} className="text-amber-400" />
          <h2 className="font-semibold">Scan Type Distribution</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {(dashboard?.scanTypes || []).length ? (
            dashboard.scanTypes.map((item, index) => {
              const total = dashboard.scanTypes.reduce(
                (sum, row) => sum + Number(row.total || 0),
                0
              );

              const percentage = total
                ? (Number(item.total) / total) * 100
                : 0;

              const icons = {
                url: ShieldCheck,
                email: FileText,
                message: Activity,
              };

              const Icon = icons[item.scan_type] || Activity;

              return (
                <div
                  key={item.scan_type}
                  className="rounded-xl bg-[#1d1a15] border border-[#80653b]/15 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-400/10 flex items-center justify-center text-amber-400">
                        <Icon size={19} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold capitalize">
                          {item.scan_type} Scans
                        </p>
                        <p className="text-xs text-[#928671]">
                          {percentage.toFixed(1)}% of total
                        </p>
                      </div>
                    </div>

                    <p className="text-xl font-bold text-amber-300">
                      {formatNumber(item.total)}
                    </p>
                  </div>

                  <div className="h-1.5 bg-[#383023] rounded-full mt-4 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        index === 0
                          ? "bg-amber-400"
                          : index === 1
                            ? "bg-cyan-400"
                            : "bg-orange-400"
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-full text-center py-8 text-sm text-[#928671]">
              No scan type data available for this period.
            </div>
          )}

        </div>
      </div>

      {/* REPORT HISTORY */}

      <div className="report-card rounded-2xl overflow-hidden">

        <div className="p-5 md:p-6 border-b border-[#80653b]/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

            <div>
              <div className="flex items-center gap-2">
                <FileText size={19} className="text-amber-400" />
                <h2 className="font-semibold text-lg">Generated Reports</h2>
              </div>

              <p className="text-xs text-[#928671] mt-1">
                Report history, AI processing and downloadable files
              </p>
            </div>

            <div className="flex flex-wrap gap-2">

              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#897a61]"
                />

                <input
                  type="text"
                  placeholder="Search reports..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="report-input pl-9 py-2.5 text-xs w-full sm:w-48"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="report-input py-2.5 text-xs w-auto"
              >
                <option value="All">All Categories</option>

                {REPORT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="report-input py-2.5 text-xs w-auto"
              >
                <option value="All">All Status</option>
                <option value="AI Processing">AI Processing</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
              </select>

            </div>
          </div>
        </div>

        {/* REPORT TABLE */}

        <div className="overflow-x-auto report-scroll">
          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-[#211e19] text-[#a99b82] text-[10px] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-4 font-semibold">Report</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold">Format</th>
                <th className="px-5 py-4 font-semibold">Generated</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#80653b]/10">

              {filteredReports.map((report) => (
                <tr
                  key={report.id}
                  className="hover:bg-amber-400/[0.035] transition"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-amber-400/10 flex items-center justify-center text-amber-400 shrink-0">
                        <FileText size={17} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#e8dcc7]">
                          {report.report_name}
                        </p>

                        <p className="text-[10px] text-[#887b65]">
                          ID: {report.id?.slice(0, 8)}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="text-xs text-[#c7b99e]">
                      {report.report_category}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <FormatBadge format={report.report_format} />
                  </td>

                  <td className="px-5 py-4">
                    <p className="text-xs text-[#b2a48b]">
                      {formatDate(report.created_at)}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={report.report_status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleViewReport(report.id)}
                        title="View report details"
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#373023] text-[#cbb991] hover:bg-amber-400/15 hover:text-amber-300 transition"
                      >
                        <Eye size={15} />
                      </button>

                      {report.report_status === "Completed" && (
                        <button
                          onClick={() => handleDownload(report)}
                          title="Download report"
                          className="w-8 h-8 flex items-center justify-center rounded-lg bg-amber-400/10 text-amber-400 hover:bg-amber-400/20 transition"
                        >
                          <Download size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!filteredReports.length && (
                <tr>
                  <td colSpan="6" className="py-14 text-center">
                    <div className="flex flex-col items-center">
                      <FileText size={30} className="text-[#76664a] mb-3" />

                      <p className="text-sm text-[#c4b69d] font-semibold">
                        No reports found
                      </p>

                      <p className="text-xs text-[#897c66] mt-1">
                        Generate a report to see it here.
                      </p>
                    </div>
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>

        <div className="px-5 py-4 border-t border-[#80653b]/15 flex flex-wrap justify-between gap-2 text-xs text-[#958873]">
          <span>
            Showing {filteredReports.length} of {reports.length} reports
          </span>

          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            Report status refresh
          </span>
        </div>

      </div>

      {/* GENERATE REPORT MODAL */}

      {showGenerate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">

          <div className="report-fade report-card w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl">

            <div className="p-6 border-b border-[#80653b]/20 flex justify-between items-center bg-gradient-to-r from-[#30291d] to-[#242019]">

              <div>
                <div className="flex items-center gap-2 text-amber-400 mb-2">
                  <Sparkles size={18} />
                  <span className="text-[10px] uppercase tracking-[2px] font-bold">
                    AI Powered
                  </span>
                </div>

                <h2 className="text-xl font-bold">
                  Generate Security Report
                </h2>

                <p className="text-xs text-[#aa9c84] mt-1">
                  Create a report with SOC Assistant analysis.
                </p>
              </div>

              <button
                onClick={() => setShowGenerate(false)}
                className="w-9 h-9 rounded-lg bg-[#171511] flex items-center justify-center text-[#b6a88e] hover:text-white"
              >
                <X size={18} />
              </button>

            </div>

            <form onSubmit={handleGenerate} className="p-6 space-y-5">

              <div>
                <label className="text-xs text-[#c9b99d] font-semibold block mb-2">
                  Report Name
                </label>

                <input
                  type="text"
                  maxLength={200}
                  required
                  placeholder="e.g. Monthly Security Assessment"
                  value={formData.reportName}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      reportName: e.target.value,
                    })
                  }
                  className="report-input text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className="text-xs text-[#c9b99d] font-semibold block mb-2">
                    Report Category
                  </label>

                  <select
                    value={formData.reportCategory}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        reportCategory: e.target.value,
                      })
                    }
                    className="report-input text-sm"
                  >
                    {REPORT_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-[#c9b99d] font-semibold block mb-2">
                    Reporting Period
                  </label>

                  <select
                    value={formData.period}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        period: e.target.value,
                      })
                    }
                    className="report-input text-sm"
                  >
                    <option value="7">Last 7 Days</option>
                    <option value="30">Last 30 Days</option>
                    <option value="90">Last 90 Days</option>
                  </select>
                </div>

              </div>

              <div>
                <label className="text-xs text-[#c9b99d] font-semibold block mb-2">
                  Export Format
                </label>

                <div className="grid grid-cols-3 gap-3">

                  {[
                    { value: "PDF", label: "PDF", icon: FileText },
                    { value: "XLSX", label: "Excel", icon: FileSpreadsheet },
                    { value: "CSV", label: "CSV", icon: FileCode2 },
                  ].map((format) => {
                    const Icon = format.icon;
                    const active = formData.reportFormat === format.value;

                    return (
                      <button
                        type="button"
                        key={format.value}
                        onClick={() =>
                          setFormData({
                            ...formData,
                            reportFormat: format.value,
                          })
                        }
                        className={`rounded-xl border p-4 flex flex-col items-center gap-2 transition ${
                          active
                            ? "border-amber-400/70 bg-amber-400/10 text-amber-300"
                            : "border-[#80653b]/20 bg-[#211e19] text-[#a99b83] hover:border-amber-400/40"
                        }`}
                      >
                        <Icon size={22} />
                        <span className="text-xs font-bold">
                          {format.label}
                        </span>
                      </button>
                    );
                  })}

                </div>
              </div>

              <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.045] p-4">
                <div className="flex gap-3">
                  <BrainCircuit size={21} className="text-amber-400 shrink-0" />

                  <div>
                    <p className="text-sm font-semibold text-amber-200">
                      SOC Assistant Analysis
                    </p>

                    <p className="text-xs text-[#a99a80] leading-relaxed mt-1">
                      The existing AI agent will analyze actual report
                      statistics and provide a summary, findings,
                      risk assessment and defensive recommendations.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerate(false)}
                  className="flex-1 rounded-xl border border-[#80653b]/30 py-3 text-sm text-[#c4b69d] hover:bg-[#ffffff08]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={generating}
                  className="flex-1 gold-button rounded-xl py-3 text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {generating ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles size={17} />
                      Generate Report
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* REPORT DETAIL MODAL */}

      {(selectedReport || loadingDetails) && (
        <ReportDetailModal
          report={selectedReport}
          loading={loadingDetails}
          onClose={() => {
            setSelectedReport(null);
            setLoadingDetails(false);
          }}
          onDownload={handleDownload}
        />
      )}

      {/* REPORT FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 mt-7 px-1">
        <p className="text-[10px] text-[#786d5a]">
          SENTINELAI • SECURITY INTELLIGENCE & ANALYTICS
        </p>

        <div className="flex items-center gap-2 text-[10px] text-[#93846b]">
          <ShieldCheck size={13} className="text-amber-500" />
          Organization-scoped report data
        </div>
      </div>

    </div>
  );
}

// ==========================================
// TREND CHART
// ==========================================

function TrendChart({ data }) {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#928671]">
        No security activity data available.
      </div>
    );
  }

  const width = 900;
  const height = 240;
  const padding = { top: 20, right: 20, bottom: 35, left: 35 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const maxValue = Math.max(
    5,
    ...data.flatMap((item) => [
      Number(item.scans || 0),
      Number(item.alerts || 0),
    ])
  );

  const getPoint = (value, index) => {
    const x =
      padding.left +
      (index / Math.max(1, data.length - 1)) * chartWidth;

    const y =
      padding.top +
      chartHeight -
      (Number(value || 0) / maxValue) * chartHeight;

    return `${x},${y}`;
  };

  const scanPoints = data
    .map((item, index) => getPoint(item.scans, index))
    .join(" ");

  const alertPoints = data
    .map((item, index) => getPoint(item.alerts, index))
    .join(" ");

  return (
    <div className="w-full overflow-x-auto report-scroll">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[550px]"
      >
        {[0, 1, 2, 3, 4].map((line) => {
          const y = padding.top + (chartHeight / 4) * line;

          return (
            <g key={line}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#65563d"
                strokeOpacity=".25"
                strokeDasharray="4 5"
              />

              <text
                x="5"
                y={y + 4}
                fill="#8e8067"
                fontSize="10"
              >
                {Math.round(maxValue - (maxValue / 4) * line)}
              </text>
            </g>
          );
        })}

        <polyline
          points={scanPoints}
          fill="none"
          stroke="#d6a74e"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-700"
        />

        <polyline
          points={alertPoints}
          fill="none"
          stroke="#48bfd0"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="5 3"
        />

        {data.map((item, index) => {
          const x =
            padding.left +
            (index / Math.max(1, data.length - 1)) * chartWidth;

          const scanY =
            padding.top +
            chartHeight -
            (Number(item.scans || 0) / maxValue) * chartHeight;

          const alertY =
            padding.top +
            chartHeight -
            (Number(item.alerts || 0) / maxValue) * chartHeight;

          const showLabel =
            data.length <= 10 ||
            index % Math.ceil(data.length / 10) === 0 ||
            index === data.length - 1;

          return (
            <g key={`${item.day || index}-${index}`}>
              <circle
                cx={x}
                cy={scanY}
                r="4"
                fill="#d6a74e"
                stroke="#29251e"
                strokeWidth="2"
              />

              <circle
                cx={x}
                cy={alertY}
                r="3.5"
                fill="#48bfd0"
                stroke="#29251e"
                strokeWidth="2"
              />

              {showLabel && (
                <text
                  x={x}
                  y={height - 8}
                  fill="#a09278"
                  fontSize="10"
                  textAnchor="middle"
                >
                  {item.day || ""}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ==========================================
// FORMAT BADGE
// ==========================================

function FormatBadge({ format }) {
  const config = {
    PDF: {
      icon: FileText,
      color: "text-red-300 bg-red-400/10 border-red-400/15",
    },
    XLSX: {
      icon: FileSpreadsheet,
      color: "text-emerald-300 bg-emerald-400/10 border-emerald-400/15",
    },
    CSV: {
      icon: FileCode2,
      color: "text-cyan-300 bg-cyan-400/10 border-cyan-400/15",
    },
  };

  const item = config[format] || config.PDF;
  const Icon = item.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold ${item.color}`}>
      <Icon size={12} />
      {format || "PDF"}
    </span>
  );
}

// ==========================================
// STATUS BADGE
// ==========================================

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold ${getStatusStyle(status)}`}>
      {status === "Completed" && <CheckCircle2 size={12} />}

      {status === "Failed" && <XCircle size={12} />}

      {(status === "AI Processing" || status === "Processing") && (
        <LoaderCircle size={12} className="animate-spin" />
      )}

      {status || "Unknown"}
    </span>
  );
}

// ==========================================
// REPORT DETAIL MODAL
// ==========================================

function ReportDetailModal({
  report,
  loading,
  onClose,
  onDownload,
}) {
  if (loading || !report) {
    return (
      <div className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center">
        <div className="text-center text-amber-400">
          <LoaderCircle size={35} className="animate-spin mx-auto mb-3" />
          <p className="text-sm">Loading report details...</p>
        </div>
      </div>
    );
  }

  const data = parseJSON(report.report_data);
  const taskResult = parseJSON(report.ai_task_result);

  const ai = data.aiAnalysis || taskResult || {};

  const findings = Array.isArray(ai.findings)
    ? ai.findings
    : [];

  const recommendations = Array.isArray(ai.recommendations)
    ? ai.recommendations
    : [];

  const overview = data.overview || {};

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">

      <div className="report-fade w-full max-w-3xl max-h-[90vh] overflow-y-auto report-scroll rounded-2xl border border-[#a98242]/30 bg-[#242019] shadow-2xl">

        <div className="sticky top-0 z-10 flex items-center justify-between p-5 bg-[#30291f] border-b border-[#80653b]/20">

          <div>
            <p className="text-[10px] tracking-[2px] uppercase text-amber-400 font-bold">
              Report Intelligence
            </p>

            <h2 className="text-lg font-bold mt-1">
              {report.report_name}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#171511] flex items-center justify-center text-[#b6a88e] hover:text-white"
          >
            <X size={18} />
          </button>

        </div>

        <div className="p-5 md:p-6 space-y-6">

          <div className="flex flex-wrap gap-3 items-center">
            <StatusBadge status={report.report_status} />
            <FormatBadge format={report.report_format} />

            <span className="text-xs text-[#a09278]">
              {report.report_category} Report
            </span>
          </div>

          {report.report_status !== "Completed" && (
            <div className="rounded-xl p-4 border border-amber-400/20 bg-amber-400/5">
              <div className="flex items-center gap-2 text-amber-300">
                <BrainCircuit size={18} />
                <p className="text-sm font-semibold">
                  AI Analysis Status
                </p>
              </div>

              <p className="text-xs text-[#b0a187] mt-2">
                {report.report_status === "Failed"
                  ? report.error_message || "AI analysis failed."
                  : "SOC Assistant is processing this report. Reopen this window to check the updated result."}
              </p>
            </div>
          )}

          {/* OVERVIEW */}

          <section>
            <h3 className="flex items-center gap-2 font-semibold mb-4">
              <Activity size={17} className="text-amber-400" />
              Security Overview
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ["Total Scans", overview.totalScans],
                ["Total Alerts", overview.totalAlerts],
                ["Critical Alerts", overview.criticalAlerts],
                ["High Risk Scans", overview.highRiskScans],
                ["Total Incidents", overview.totalIncidents],
                ["Resolved Incidents", overview.resolvedIncidents],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl bg-[#1c1914] border border-[#80653b]/15 p-3"
                >
                  <p className="text-xl font-bold text-amber-300">
                    {formatNumber(value)}
                  </p>
                  <p className="text-[10px] text-[#9e917a] mt-1">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* AI SUMMARY */}

          <section className="rounded-xl border border-amber-400/20 bg-gradient-to-br from-amber-400/[0.07] to-transparent p-5">

            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={18} className="text-amber-400" />
              <h3 className="font-semibold">AI Security Assessment</h3>
            </div>

            <p className="text-xs text-[#b3a68e] mb-2">
              Overall Risk Level
            </p>

            <p className={`text-xl font-bold uppercase ${getRiskColor(ai.riskLevel)}`}>
              {ai.riskLevel || "Not available"}
            </p>

            <div className="mt-4">
              <p className="text-xs font-semibold text-[#d7c6a5] mb-2">
                Executive Summary
              </p>

              <p className="text-sm leading-7 text-[#c4b79f]">
                {getAIText(ai.summary) || "AI summary is not available yet."}
              </p>
            </div>

          </section>

          {/* FINDINGS */}

          <section>
            <h3 className="flex items-center gap-2 font-semibold mb-4">
              <AlertTriangle size={17} className="text-orange-400" />
              AI Findings
            </h3>

            {findings.length ? (
              <div className="space-y-2">
                {findings.map((finding, index) => (
                  <div
                    key={index}
                    className="flex gap-3 rounded-xl bg-[#1c1914] border border-[#80653b]/15 p-3"
                  >
                    <span className="w-6 h-6 rounded-lg bg-orange-400/10 text-orange-300 text-xs flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>

                    <p className="text-xs leading-6 text-[#c8baa2]">
                      {getAIText(finding)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#928671]">
                No AI findings available.
              </p>
            )}
          </section>

          {/* RECOMMENDATIONS */}

          <section>
            <h3 className="flex items-center gap-2 font-semibold mb-4">
              <Lightbulb size={17} className="text-amber-400" />
              AI Recommendations
            </h3>

            {recommendations.length ? (
              <div className="space-y-2">
                {recommendations.map((recommendation, index) => (
                  <div
                    key={index}
                    className="flex gap-3 rounded-xl bg-emerald-400/[0.045] border border-emerald-400/15 p-3"
                  >
                    <CheckCircle2
                      size={17}
                      className="text-emerald-400 shrink-0 mt-1"
                    />

                    <p className="text-xs leading-6 text-[#c5d0bb]">
                      {getAIText(recommendation)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#928671]">
                AI recommendations are not available yet.
              </p>
            )}
          </section>

          {/* DOWNLOAD */}

          <div className="flex flex-wrap justify-between items-center gap-3 border-t border-[#80653b]/20 pt-5">

            <div>
              <p className="text-xs text-[#a09278]">
                Generated
              </p>

              <p className="text-xs text-[#e0d1b6] mt-1">
                {formatDateTime(report.created_at)}
              </p>
            </div>

            {report.report_status === "Completed" && (
              <button
                onClick={() => onDownload(report)}
                className="gold-button px-5 py-3 rounded-xl text-sm font-bold flex items-center gap-2"
              >
                <Download size={17} />
                Download {report.report_format}
              </button>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
