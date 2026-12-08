
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Globe,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Search,
  Filter,
  Activity,
  Clock3,
  Network,
  Fingerprint,
  Bug,
  Eye,
  ChevronRight,
  X,
  Radio,
  Crosshair,
  Database,
  ArrowUpRight,
  RefreshCw,
  BrainCircuit,
  LoaderCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/threat-intelligence";

const POLL_INTERVAL = 4000;
const MAX_POLL_ATTEMPTS = 45;

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const severityStyles = {
  Critical: "border-[#D98B70]/40 bg-[#D98B70]/10 text-[#E6A18A]",
  High: "border-[#D4A64F]/40 bg-[#D4A64F]/10 text-[#D4A64F]",
  Medium: "border-[#C7A77B]/40 bg-[#C7A77B]/10 text-[#C7A77B]",
  Low: "border-[#AFC58A]/40 bg-[#AFC58A]/10 text-[#AFC58A]",
  Unknown: "border-gray-500/40 bg-gray-500/10 text-gray-400",
};

const statusStyles = {
  Active: "border-[#D98B70]/30 bg-[#D98B70]/10 text-[#D98B70]",
  "Under Review": "border-[#D4A64F]/30 bg-[#D4A64F]/10 text-[#D4A64F]",
  Reviewed: "border-[#AFC58A]/30 bg-[#AFC58A]/10 text-[#AFC58A]",
  "False Positive": "border-gray-500/30 bg-gray-500/10 text-gray-400",
};

const typeLabels = {
  ip: "IP Address",
  ip_address: "IP Address",
  domain: "Domain",
  url: "URL",
  file_hash: "File Hash",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
};

const getIndicatorStatus = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "under_review":
      return "Under Review";

    case "reviewed":
      return "Reviewed";

    case "false_positive":
      return "False Positive";

    default:
      return "Active";
  }
};

const normalizeBoolean = (value) => {
  if (typeof value === "boolean") return value;

  if (typeof value === "number") return value !== 0;

  if (typeof value === "string") {
    return value.toLowerCase() === "true" || value === "1";
  }

  return false;
};

const normalizeArray = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return value.trim() ? [value] : [];
    }
  }

  return [];
};

const normalizeIndicator = (item = {}) => ({
  id: item.id || "",
  value: item.indicator_value || item.value || "",

  type:
    typeLabels[item.indicator_type] ||
    item.indicator_type ||
    item.type ||
    "Unknown",

  category: item.category || "Unclassified",

  severity: item.severity
    ? String(item.severity).charAt(0).toUpperCase() +
      String(item.severity).slice(1)
    : "Unknown",

  confidence: item.confidence ?? null,

  source:
    item.source_name ||
    item.source ||
    "Organization Scan",

  firstSeen: formatDate(
    item.first_seen || item.created_at
  ),

  lastSeen: formatDate(item.last_seen),

  description:
    item.description || "No description available.",

  status: getIndicatorStatus(item.status),

  latestAgentRunId: item.latest_agent_run_id || null,
});

// IMPORTANT:
// Preserve API history order.
// Do not invent safe / 0 / 0% defaults.
// Preserve valid numeric zero values.
const normalizeHistory = (records = []) => {
  if (!Array.isArray(records)) return [];

  return records
    .filter(
      (record) =>
        record &&
        typeof record === "object" &&
        !Array.isArray(record)
    )
    .map((record) => ({
      ...record,

      id:
        record.id ||
        record.history_id ||
        null,

      agent_run_id:
        record.agent_run_id ||
        record.agentRunId ||
        null,

      risk_level:
        record.risk_level ??
        record.riskLevel ??
        null,

      risk_score:
        record.risk_score ??
        record.riskScore ??
        null,

      confidence:
        record.confidence ??
        null,

      review_required: normalizeBoolean(
        record.review_required ??
        record.reviewRequired
      ),

      analysis_summary:
        record.analysis_summary ??
        record.summary ??
        "No analysis summary available.",

      findings: normalizeArray(record.findings),

      recommendations: normalizeArray(
        record.recommendations
      ),

      agent_status:
        record.agent_status ??
        record.agentStatus ??
        null,

      model: record.model || null,

      execution_time_ms:
        record.execution_time_ms ??
        record.executionTimeMs ??
        null,
    }));
};

const unwrapIndicatorResponse = (data = {}) => {
  return (
    data.indicator ||
    data.data?.indicator ||
    (data.data && !Array.isArray(data.data)
      ? data.data
      : null) ||
    null
  );
};

const unwrapHistoryResponse = (data = {}) => {
  if (Array.isArray(data.history)) {
    return data.history;
  }

  if (Array.isArray(data.data?.history)) {
    return data.data.history;
  }

  return null;
};

const extractQueuedRunId = (response = {}) => {
  return (
    response.agentRunId ||
    response.agent_run_id ||
    response.runId ||
    response.run_id ||
    response.run?.id ||
    response.task?.id ||
    response.data?.agentRunId ||
    response.data?.agent_run_id ||
    response.data?.runId ||
    response.data?.run_id ||
    response.data?.run?.id ||
    response.data?.task?.id ||
    null
  );
};

const isCompletedStatus = (status) => {
  if (!status) return true;

  return String(status).toLowerCase() === "completed";
};

const riskLevelColor = (level) => {
  switch (String(level || "").toLowerCase()) {
    case "critical":
      return "text-[#E6A18A] border-[#D98B70]/40 bg-[#D98B70]/10";

    case "high":
      return "text-[#D4A64F] border-[#D4A64F]/40 bg-[#D4A64F]/10";

    case "medium":
      return "text-[#C7A77B] border-[#C7A77B]/40 bg-[#C7A77B]/10";

    case "low":
      return "text-[#AFC58A] border-[#AFC58A]/40 bg-[#AFC58A]/10";

    case "safe":
      return "text-[#AFC58A] border-[#AFC58A]/40 bg-[#AFC58A]/10";

    default:
      return "text-gray-400 border-gray-500/40 bg-gray-500/10";
  }
};

const displayRiskScore = (value) => {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  return `${value}/100`;
};

const displayConfidence = (value) => {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  return `${value}%`;
};

const displayRiskLevel = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Unknown";
  }

  return String(value);
};

const getFindingText = (finding) => {
  if (typeof finding === "string") return finding;

  if (finding && typeof finding === "object") {
    return (
      finding.description ||
      finding.message ||
      JSON.stringify(finding)
    );
  }

  return String(finding);
};

// --------------------------------------------------
// METRIC CARD
// --------------------------------------------------

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  color,
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#665137]/40 bg-[#29231C] p-5 transition-all duration-500 hover:-translate-y-1 hover:border-[#D4A64F]/70 hover:bg-[#33291F]">
      <div
        className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-[0.08] blur-2xl"
        style={{ backgroundColor: color }}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A69680]">
            {title}
          </p>

          <h3 className="mt-4 text-3xl font-bold text-[#F4EBDD]">
            {value}
          </h3>
        </div>

        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl border"
          style={{
            color,
            backgroundColor: `${color}12`,
            borderColor: `${color}45`,
          }}
        >
          <Icon size={22} />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-[#665137]/30 pt-4">
        <p className="text-xs text-[#8F806C]">
          {description}
        </p>

        <ArrowUpRight size={16} className="text-[#8F806C]" />
      </div>
    </div>
  );
}

// --------------------------------------------------
// THREAT NETWORK
// --------------------------------------------------

function ThreatNetworkVisual({ total, critical }) {
  const nodes = [
    [35, 65],
    [105, 35],
    [175, 75],
    [245, 38],
    [310, 90],
    [65, 155],
    [155, 175],
    [245, 145],
    [320, 190],
  ];

  const connections = [
    [35, 65, 105, 35],
    [105, 35, 175, 75],
    [175, 75, 245, 38],
    [245, 38, 310, 90],
    [35, 65, 65, 155],
    [65, 155, 155, 175],
    [155, 175, 245, 145],
    [245, 145, 320, 190],
    [175, 75, 155, 175],
    [175, 75, 245, 145],
    [310, 90, 320, 190],
  ];

  return (
    <div className="network-panel relative h-[310px] overflow-hidden rounded-2xl border border-[#D4A64F]/30 bg-[#211C17]">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(#665137 1px, transparent 1px), linear-gradient(90deg, #665137 1px, transparent 1px)",
          backgroundSize: "25px 25px",
        }}
      />

      <div className="absolute -right-12 -top-10 h-40 w-40 rounded-full bg-[#D4A64F]/10 blur-[65px]" />

      <div className="absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-[#D98B70]/10 blur-[65px]" />

      <div className="relative z-10 flex items-center justify-between px-4 pt-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#AFC58A]" />

            <span className="text-[9px] font-bold uppercase tracking-[1.5px] text-[#AFC58A]">
              Network Visualization
            </span>
          </div>

          <h3 className="mt-2 text-base font-semibold text-[#F4EBDD]">
            Threat Network
          </h3>
        </div>

        <div className="rounded-lg border border-[#AFC58A]/30 bg-[#AFC58A]/10 p-2 text-[#AFC58A]">
          <Radio size={18} className="animate-pulse" />
        </div>
      </div>

      <div className="absolute inset-x-1 bottom-2 top-[65px]">
        <svg
          viewBox="0 0 350 220"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <radialGradient id="threatNodeGlow">
              <stop offset="0%" stopColor="#D4A64F" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#D4A64F" stopOpacity="0" />
            </radialGradient>
          </defs>

          {connections.map((line, index) => (
            <g key={index}>
              <line
                x1={line[0]}
                y1={line[1]}
                x2={line[2]}
                y2={line[3]}
                stroke="#A98A58"
                strokeOpacity="0.35"
                strokeWidth="1"
              />

              <line
                x1={line[0]}
                y1={line[1]}
                x2={line[2]}
                y2={line[3]}
                stroke="#E4BB6C"
                strokeWidth="2"
                strokeDasharray="5 13"
                className="threat-network-flow"
                style={{
                  animationDelay: `${index * 0.2}s`,
                }}
              />
            </g>
          ))}

          {nodes.map((node, index) => (
            <g key={index}>
              <circle
                cx={node[0]}
                cy={node[1]}
                r="13"
                fill="url(#threatNodeGlow)"
                className="threat-network-pulse"
                style={{
                  animationDelay: `${index * 0.25}s`,
                }}
              />

              <circle
                cx={node[0]}
                cy={node[1]}
                r="5"
                fill={index === 2 ? "#D98B70" : "#D4A64F"}
              />

              <circle
                cx={node[0]}
                cy={node[1]}
                r="9"
                fill="none"
                stroke={index === 2 ? "#D98B70" : "#D4A64F"}
                strokeOpacity="0.5"
              />
            </g>
          ))}

          <circle
            cx="175"
            cy="75"
            r="24"
            fill="none"
            stroke="#D4A64F"
            strokeOpacity="0.6"
            strokeDasharray="4 5"
            className="threat-radar-orbit"
          />

          <circle
            cx="175"
            cy="75"
            r="35"
            fill="none"
            stroke="#D4A64F"
            strokeOpacity="0.18"
          />
        </svg>

        <div className="absolute bottom-1 left-2 rounded-lg border border-[#665137]/50 bg-[#29231C]/95 px-3 py-2">
          <p className="text-[8px] uppercase tracking-wider text-[#8F806C]">
            Total Indicators
          </p>

          <p className="mt-1 text-sm font-bold text-[#D4A64F]">
            {total}
          </p>
        </div>

        <div className="absolute bottom-1 right-2 rounded-lg border border-[#D98B70]/30 bg-[#29231C]/95 px-3 py-2">
          <p className="text-[8px] uppercase tracking-wider text-[#8F806C]">
            Critical
          </p>

          <p className="mt-1 text-sm font-bold text-[#D98B70]">
            {critical}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes threatNetworkFlow {
          from { stroke-dashoffset: 80; }
          to { stroke-dashoffset: 0; }
        }

        @keyframes threatNetworkPulse {
          0%, 100% {
            opacity: 0.25;
            transform: scale(0.7);
            transform-origin: center;
          }
          50% {
            opacity: 1;
            transform: scale(1.5);
            transform-origin: center;
          }
        }

        @keyframes threatRadarOrbit {
          from {
            transform: rotate(0deg);
            transform-origin: 175px 75px;
          }
          to {
            transform: rotate(360deg);
            transform-origin: 175px 75px;
          }
        }

        .threat-network-flow {
          animation: threatNetworkFlow 3s linear infinite;
        }

        .threat-network-pulse {
          animation: threatNetworkPulse 2.5s ease-in-out infinite;
        }

        .threat-radar-orbit {
          animation: threatRadarOrbit 12s linear infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .threat-network-flow,
          .threat-network-pulse,
          .threat-radar-orbit {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

// --------------------------------------------------
// CATEGORY CARD
// --------------------------------------------------

function CategoryCard({
  title,
  subtitle,
  count,
  icon: Icon,
  color,
}) {
  return (
    <div className="group rounded-2xl border border-[#665137]/40 bg-[#29231C] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#D4A64F]/60">
      <div className="flex items-center justify-between">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl border"
          style={{
            color,
            backgroundColor: `${color}13`,
            borderColor: `${color}45`,
          }}
        >
          <Icon size={22} />
        </div>

        <span className="text-[10px] uppercase tracking-wider text-[#8F806C]">
          Indicator
        </span>
      </div>

      <h3 className="mt-5 font-semibold text-[#F4EBDD]">
        {title}
      </h3>

      <p className="mt-1 text-xs text-[#8F806C]">
        {subtitle}
      </p>

      <p className="mt-5 text-3xl font-bold" style={{ color }}>
        {count}
      </p>
    </div>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function ThreatIntelligence() {
  const [indicators, setIndicators] = useState([]);
  const [summary, setSummary] = useState({});

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedIndicator, setSelectedIndicator] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [aiMessage, setAiMessage] = useState("");

  // Every new selection/close invalidates older detail requests.
  const requestSequence = useRef(0);

  // Holds the currently selected indicator ID.
  const selectedIndicatorIdRef = useRef(null);

  // --------------------------------------------------
  // API REQUEST
  // --------------------------------------------------

  const apiRequest = useCallback(async (url, options = {}) => {
    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      throw new Error("Authentication required. Please login.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error(
          "Session expired or invalid. Please login again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          "SOC Team access required. Your account needs an approved SOC role."
        );
      }

      throw new Error(
        data.message ||
        data.error ||
        `Request failed with status ${response.status}.`
      );
    }

    return data;
  }, []);

  // --------------------------------------------------
  // LOAD INDICATORS
  // --------------------------------------------------

  const loadIndicators = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(API_URL);

      const rows = Array.isArray(data.indicators)
        ? data.indicators
        : Array.isArray(data.data?.indicators)
          ? data.data.indicators
          : Array.isArray(data.data)
            ? data.data
            : [];

      setIndicators(rows.map(normalizeIndicator));

      setSummary(
        data.summary ||
        data.data?.summary ||
        {}
      );
    } catch (err) {
      setError(err.message);
      setIndicators([]);
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadIndicators();

    return () => {
      requestSequence.current += 1;
      selectedIndicatorIdRef.current = null;
    };
  }, [loadIndicators]);

  // --------------------------------------------------
  // FILTERS
  // --------------------------------------------------

  const filteredIndicators = useMemo(() => {
    const query = search.toLowerCase().trim();

    return indicators.filter((item) => {
      const matchesSearch =
        item.value.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      const matchesType =
        typeFilter === "All" ||
        item.type === typeFilter;

      const matchesSeverity =
        severityFilter === "All" ||
        item.severity === severityFilter;

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      return (
        matchesSearch &&
        matchesType &&
        matchesSeverity &&
        matchesStatus
      );
    });
  }, [
    indicators,
    search,
    typeFilter,
    severityFilter,
    statusFilter,
  ]);

  const criticalCount =
    summary.critical ??
    indicators.filter(
      (item) => item.severity === "Critical"
    ).length;

  const activeCount =
    summary.active ??
    indicators.filter(
      (item) => item.status === "Active"
    ).length;

  const reviewedCount =
    summary.reviewed ??
    indicators.filter(
      (item) => item.status === "Reviewed"
    ).length;

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("All");
    setSeverityFilter("All");
    setStatusFilter("All");
  };

  // --------------------------------------------------
  // OPEN INDICATOR
  // --------------------------------------------------

  const openInvestigation = async (item) => {
    const requestId = ++requestSequence.current;

    selectedIndicatorIdRef.current = item.id;

    setSelectedIndicator(item);
    setHistory([]);
    setAiMessage("");
    setError("");
    setSuccessMessage("");

    try {
      const data = await apiRequest(
        `${API_URL}/${item.id}`
      );

      if (
        requestId !== requestSequence.current ||
        selectedIndicatorIdRef.current !== item.id
      ) {
        return;
      }

      const record = unwrapIndicatorResponse(data);
      const historyRecords = unwrapHistoryResponse(data);

      if (record?.id) {
        setSelectedIndicator(
          normalizeIndicator(record)
        );
      }

      if (historyRecords !== null) {
        setHistory(normalizeHistory(historyRecords));
      } else {
        setHistory([]);
      }
    } catch (err) {
      if (
        requestId === requestSequence.current &&
        selectedIndicatorIdRef.current === item.id
      ) {
        setError(err.message);
      }
    }
  };

  // --------------------------------------------------
  // CLOSE MODAL
  // --------------------------------------------------

  const closeInvestigation = () => {
    requestSequence.current += 1;
    selectedIndicatorIdRef.current = null;

    setSelectedIndicator(null);
    setHistory([]);
    setAiMessage("");
    setError("");
    setSuccessMessage("");
    setActionLoading(false);
  };

  // --------------------------------------------------
  // REFRESH SELECTED HISTORY
  // --------------------------------------------------

  const refreshSelectedHistory = useCallback(async () => {
    const indicatorId = selectedIndicatorIdRef.current;

    if (!indicatorId) return null;

    const requestId = requestSequence.current;

    const detail = await apiRequest(
      `${API_URL}/${indicatorId}`
    );

    if (
      requestId !== requestSequence.current ||
      selectedIndicatorIdRef.current !== indicatorId
    ) {
      return null;
    }

    const record = unwrapIndicatorResponse(detail);
    const historyRecords = unwrapHistoryResponse(detail);

    if (record?.id) {
      setSelectedIndicator(
        normalizeIndicator(record)
      );
    }

    if (historyRecords !== null) {
      setHistory(normalizeHistory(historyRecords));
    }

    return detail;
  }, [apiRequest]);

  // --------------------------------------------------
  // MARK INDICATOR REVIEWED
  // --------------------------------------------------

  const markReviewed = async () => {
    const indicatorId = selectedIndicatorIdRef.current;

    if (!indicatorId || actionLoading) return;

    const requestId = requestSequence.current;

    setActionLoading(true);
    setError("");
    setSuccessMessage("");

    try {
      await apiRequest(
        `${API_URL}/${indicatorId}/review`,
        {
          method: "PATCH",
        }
      );

      if (
        requestId !== requestSequence.current ||
        selectedIndicatorIdRef.current !== indicatorId
      ) {
        return;
      }

      setSuccessMessage(
        "Indicator successfully marked as reviewed."
      );

      await loadIndicators();

      if (
        requestId !== requestSequence.current ||
        selectedIndicatorIdRef.current !== indicatorId
      ) {
        return;
      }

      const detail = await apiRequest(
        `${API_URL}/${indicatorId}`
      );

      if (
        requestId !== requestSequence.current ||
        selectedIndicatorIdRef.current !== indicatorId
      ) {
        return;
      }

      const record = unwrapIndicatorResponse(detail);
      const historyRecords = unwrapHistoryResponse(detail);

      if (record?.id) {
        setSelectedIndicator(
          normalizeIndicator(record)
        );
      }

      if (historyRecords !== null) {
        setHistory(normalizeHistory(historyRecords));
      }
    } catch (err) {
      if (
        requestId === requestSequence.current &&
        selectedIndicatorIdRef.current === indicatorId
      ) {
        setError(err.message);
      }
    } finally {
      if (
        requestId === requestSequence.current &&
        selectedIndicatorIdRef.current === indicatorId
      ) {
        setActionLoading(false);
      }
    }
  };

  // --------------------------------------------------
  // AI ANALYSIS WITH SAFE POLLING
  // --------------------------------------------------

  const analyzeWithAI = async () => {
    const indicatorId = selectedIndicatorIdRef.current;

    if (!indicatorId || actionLoading) return;

    const requestId = requestSequence.current;

    setActionLoading(true);
    setError("");
    setSuccessMessage("");
    setAiMessage("Preparing AI analysis...");

    const isCurrentRequest = () =>
      requestId === requestSequence.current &&
      selectedIndicatorIdRef.current === indicatorId;

    try {
      // STEP 1:
      // Fetch fresh history before creating a new AI task.
      // This prevents stale React state from being used as baseline.

      const baselineDetail = await apiRequest(
        `${API_URL}/${indicatorId}`
      );

      if (!isCurrentRequest()) return;

      const baselineHistory = normalizeHistory(
        unwrapHistoryResponse(baselineDetail) || []
      );

      setHistory(baselineHistory);

      const previousRunIds = new Set(
        baselineHistory
          .map((record) => record.agent_run_id)
          .filter(Boolean)
      );

      // STEP 2:
      // Queue the AI task.

      setAiMessage(
        "Submitting the indicator for AI analysis..."
      );

      const queueResponse = await apiRequest(
        `${API_URL}/${indicatorId}/analyze`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      if (!isCurrentRequest()) return;

      const queuedRunId = extractQueuedRunId(
        queueResponse
      );

      setAiMessage(
        queueResponse.message ||
        "AI analysis queued successfully. Waiting for the agent..."
      );

      // STEP 3:
      // Poll the detail endpoint.
      // The existing sequential backend queue is preserved.

      let analysisCompleted = false;

      for (
        let attempt = 1;
        attempt <= MAX_POLL_ATTEMPTS;
        attempt++
      ) {
        await new Promise((resolve) =>
          setTimeout(resolve, POLL_INTERVAL)
        );

        if (!isCurrentRequest()) return;

        const detail = await apiRequest(
          `${API_URL}/${indicatorId}`
        );

        if (!isCurrentRequest()) return;

        const historyRecords = unwrapHistoryResponse(detail);
        const record = unwrapIndicatorResponse(detail);

        if (record?.id) {
          setSelectedIndicator(
            normalizeIndicator(record)
          );
        }

        if (historyRecords === null) {
          if (attempt % 5 === 0) {
            setAiMessage(
              `AI agent is processing the task... ${attempt * 4} seconds elapsed.`
            );
          }

          continue;
        }

        const updatedHistory = normalizeHistory(
          historyRecords
        );

        // Always display the latest actual API history.
        setHistory(updatedHistory);

        // Find the queued run if the API returned its ID.
        // Otherwise, identify a new run compared with baseline.

        const newAnalysis = updatedHistory.find(
          (item) => {
            if (!item.agent_run_id) return false;

            if (queuedRunId) {
              return (
                item.agent_run_id === queuedRunId &&
                isCompletedStatus(item.agent_status)
              );
            }

            return (
              !previousRunIds.has(item.agent_run_id) &&
              isCompletedStatus(item.agent_status)
            );
          }
        );

        if (newAnalysis) {
          analysisCompleted = true;

          setAiMessage(
            "AI analysis completed successfully. The latest assessment is now available in history."
          );

          // Refresh the main indicator list.
          await loadIndicators();

          break;
        }

        if (attempt % 5 === 0) {
          setAiMessage(
            `AI agent is analyzing the indicator... ${attempt * 4} seconds elapsed.`
          );
        }
      }

      // STEP 4:
      // Handle polling timeout without inventing a result.

      if (!analysisCompleted && isCurrentRequest()) {
        setAiMessage(
          "The AI task is still processing, or its result has not been synchronized yet. Refresh the history to check again."
        );

        await refreshSelectedHistory();
      }
    } catch (err) {
      if (isCurrentRequest()) {
        setError(err.message);
      }
    } finally {
      if (isCurrentRequest()) {
        setActionLoading(false);
      }
    }
  };

  // --------------------------------------------------
  // CATEGORY COUNTS
  // --------------------------------------------------

  const categoryCounts = [
    {
      title: "IP Intelligence",
      subtitle: "Suspicious network addresses",
      count: indicators.filter(
        (item) => item.type === "IP Address"
      ).length,
      icon: Globe,
      color: "#D4A64F",
    },
    {
      title: "Malicious Domains",
      subtitle: "Suspicious website indicators",
      count: indicators.filter(
        (item) => item.type === "Domain"
      ).length,
      icon: Bug,
      color: "#D98B70",
    },
    {
      title: "File Hashes",
      subtitle: "Suspicious file fingerprints",
      count: indicators.filter(
        (item) => item.type === "File Hash"
      ).length,
      icon: Fingerprint,
      color: "#AFC58A",
    },
  ];

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen pb-12 text-[#F4EBDD]">
      <style>{`
        @keyframes cardEntrance {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .metric-card,
        .category-card {
          animation: cardEntrance 0.6s ease both;
        }
      `}</style>

      {/* PAGE HEADER */}

      <section className="relative overflow-hidden rounded-2xl border border-[#665137]/40 bg-[#29231C] p-6 lg:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#D4A64F]/10 blur-[85px]" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#AFC58A]" />

              <span className="text-xs font-semibold uppercase tracking-[2px] text-[#AFC58A]">
                Security Intelligence Center
              </span>
            </div>

            <h1 className="text-3xl font-bold text-[#F4EBDD]">
              Threat Intelligence
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#A69680]">
              Investigate organization indicators, analyze suspicious
              activity and monitor security intelligence using AI agents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#AFC58A]/30 bg-[#AFC58A]/10 px-4 py-3">
              <Activity size={17} className="text-[#AFC58A]" />

              <span className="text-xs font-semibold text-[#AFC58A]">
                INTELLIGENCE CENTER
              </span>
            </div>

            <button
              onClick={loadIndicators}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-[#D4A64F]/40 bg-[#D4A64F]/10 px-4 py-3 text-sm font-semibold text-[#D4A64F] transition hover:bg-[#D4A64F]/20 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* ERROR AND SUCCESS */}

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#D98B70]/40 bg-[#D98B70]/10 p-4">
          <AlertTriangle
            className="mt-0.5 shrink-0 text-[#D98B70]"
            size={19}
          />

          <div>
            <p className="text-sm font-semibold text-[#E6A18A]">
              Request Notice
            </p>

            <p className="mt-1 text-sm text-[#C8BBA8]">
              {error}
            </p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="mt-6 rounded-xl border border-[#AFC58A]/30 bg-[#AFC58A]/10 p-4 text-sm text-[#AFC58A]">
          {successMessage}
        </div>
      )}

      {/* OVERVIEW */}

      <section className="mt-10">
        <div className="mb-6">
          <h2 className="text-xl font-semibold">
            Intelligence Overview
          </h2>

          <p className="mt-2 text-sm text-[#A69680]">
            Live indicator statistics from the organization database
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total Indicators"
            value={loading ? "..." : indicators.length}
            description="Recorded database indicators"
            icon={Fingerprint}
            color="#D4A64F"
          />

          <MetricCard
            title="Critical Threats"
            value={loading ? "..." : criticalCount}
            description="Critical severity indicators"
            icon={ShieldAlert}
            color="#D98B70"
          />

          <MetricCard
            title="Active Indicators"
            value={loading ? "..." : activeCount}
            description="Currently active indicators"
            icon={Globe}
            color="#C7A77B"
          />

          <MetricCard
            title="Reviewed"
            value={loading ? "..." : reviewedCount}
            description="Reviewed database indicators"
            icon={ShieldCheck}
            color="#AFC58A"
          />
        </div>
      </section>

      {/* SOURCES AND NETWORK */}

      <section className="mt-10 grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <div className="h-full rounded-2xl border border-[#665137]/40 bg-[#29231C] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A69680]">
                  Intelligence Sources
                </p>

                <h3 className="mt-2 text-lg font-semibold">
                  Data Source Status
                </h3>
              </div>

              <Database size={22} className="text-[#D4A64F]" />
            </div>

            <div className="mt-8 space-y-6">
              <div className="flex items-center justify-between gap-3 border-b border-[#665137]/25 pb-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#AFC58A]/10 p-2 text-[#AFC58A]">
                    <Globe size={18} />
                  </div>

                  <span className="text-sm text-[#C8BBA8]">
                    Organization URL Scans
                  </span>
                </div>

                <span className="text-xs font-semibold text-[#AFC58A]">
                  Database
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-[#665137]/25 pb-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#AFC58A]/10 p-2 text-[#AFC58A]">
                    <Network size={18} />
                  </div>

                  <span className="text-sm text-[#C8BBA8]">
                    Domain Indicators
                  </span>
                </div>

                <span className="text-xs font-semibold text-[#AFC58A]">
                  Database
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#D4A64F]/10 p-2 text-[#D4A64F]">
                    <Radio size={18} />
                  </div>

                  <span className="text-sm text-[#C8BBA8]">
                    External Threat Feeds
                  </span>
                </div>

                <span className="text-xs font-semibold text-[#D4A64F]">
                  Not Connected
                </span>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-[#665137]/25 bg-[#211C17] p-4">
              <p className="text-xs leading-5 text-[#8F806C]">
                Organization scan indicators are collected from the existing
                database. External intelligence providers have not yet been
                configured.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 xl:col-span-2">
          <ThreatNetworkVisual
            total={indicators.length}
            critical={criticalCount}
          />

          <div className="rounded-2xl border border-[#D98B70]/25 bg-[#D98B70]/[0.06] p-5">
            <div className="flex items-center gap-3">
              <Crosshair size={22} className="text-[#D98B70]" />

              <h3 className="font-semibold text-[#E6A18A]">
                Critical Indicators
              </h3>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <p className="text-3xl font-bold text-[#E6A18A]">
                {criticalCount}
              </p>

              <span className="text-xs text-[#A69680]">
                Require investigation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}

      <section className="mt-10">
        <div className="mb-6">
          <h2 className="text-xl font-semibold">
            Threat Categories
          </h2>

          <p className="mt-2 text-sm text-[#A69680]">
            Distribution of recorded indicator types
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {categoryCounts.map((category) => (
            <CategoryCard
              key={category.title}
              {...category}
            />
          ))}
        </div>
      </section>

      {/* INDICATOR DATABASE */}

      <section className="mt-10 rounded-2xl border border-[#665137]/40 bg-[#29231C] p-6 lg:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Network size={21} className="text-[#D4A64F]" />

              <h2 className="text-lg font-semibold">
                Threat Indicator Database
              </h2>
            </div>

            <p className="mt-3 text-sm text-[#A69680]">
              Search and investigate organization threat indicators
            </p>
          </div>

          <span className="rounded-lg border border-[#D4A64F]/30 bg-[#D4A64F]/10 px-3 py-2 text-xs font-semibold text-[#D4A64F]">
            {filteredIndicators.length} INDICATORS
          </span>
        </div>

        {/* FILTERS */}

        <div className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8F806C]"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search indicators..."
              className="w-full rounded-xl border border-[#665137]/40 bg-[#211C17] py-3 pl-11 pr-4 text-sm text-[#F4EBDD] outline-none placeholder:text-[#756957] focus:border-[#D4A64F]/70"
            />
          </div>

          <div className="relative">
            <Filter
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A69680]"
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-xl border border-[#665137]/40 bg-[#211C17] py-3 pl-11 pr-4 text-sm text-[#F4EBDD] outline-none"
            >
              <option value="All">All Indicator Types</option>
              <option value="IP Address">IP Address</option>
              <option value="Domain">Domain</option>
              <option value="URL">URL</option>
              <option value="File Hash">File Hash</option>
            </select>
          </div>

          <div className="relative">
            <AlertTriangle
              size={16}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A69680]"
            />

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full rounded-xl border border-[#665137]/40 bg-[#211C17] py-3 pl-11 pr-4 text-sm text-[#F4EBDD] outline-none"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
              <option value="Unknown">Unknown</option>
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-[#665137]/40 bg-[#211C17] px-4 py-3 text-sm text-[#F4EBDD] outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Under Review">Under Review</option>
            <option value="Reviewed">Reviewed</option>
            <option value="False Positive">False Positive</option>
          </select>
        </div>

        {/* INDICATORS */}

        <div className="mt-8 flex flex-col gap-5">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-[#D4A64F]">
              <LoaderCircle className="animate-spin" size={22} />

              <span className="text-sm">
                Loading database indicators...
              </span>
            </div>
          ) : filteredIndicators.length > 0 ? (
            filteredIndicators.map((item) => (
              <div
                key={item.id}
                className="group rounded-xl border border-[#665137]/35 bg-[#211C17] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#D4A64F]/60 hover:bg-[#282118]"
              >
                <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
                  <div className="flex min-w-0 gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4A64F]/25 bg-[#D4A64F]/10 text-[#D4A64F]">
                      {item.type === "IP Address" ? (
                        <Globe size={21} />
                      ) : item.type === "Domain" ||
                        item.type === "URL" ? (
                        <Bug size={21} />
                      ) : (
                        <Fingerprint size={21} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="break-all font-semibold text-[#F4EBDD]">
                          {item.value}
                        </h3>

                        <span
                          className={`rounded-md border px-2.5 py-1 text-[10px] font-semibold ${
                            severityStyles[item.severity] ||
                            severityStyles.Unknown
                          }`}
                        >
                          {item.severity}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#8F806C]">
                        <span>{item.type}</span>
                        <span>{item.category}</span>
                        <span>{item.id.slice(0, 8)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <span
                      className={`rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                        statusStyles[item.status] ||
                        statusStyles.Active
                      }`}
                    >
                      {item.status}
                    </span>

                    <button
                      onClick={() => openInvestigation(item)}
                      className="flex items-center gap-1 rounded-lg border border-[#665137]/50 px-3 py-2 text-xs font-semibold text-[#C8BBA8] transition hover:border-[#D4A64F]/60 hover:bg-[#D4A64F]/10 hover:text-[#D4A64F]"
                    >
                      Investigate
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#665137]/25 pt-4">
                  <div className="flex items-center gap-2 text-xs text-[#8F806C]">
                    <Clock3 size={14} />
                    First seen: {item.firstSeen}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#A69680]">
                    <Eye size={14} />
                    Indicator Confidence: {displayConfidence(item.confidence)}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-[#665137]/40 py-14 text-center">
              <Search size={28} className="mx-auto text-[#8F806C]" />

              <p className="mt-3 text-sm text-[#C8BBA8]">
                No indicators found
              </p>

              <p className="mt-1 text-xs text-[#8F806C]">
                No matching records are available in the database.
              </p>
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#665137]/30 pt-5">
          <span className="text-xs text-[#8F806C]">
            Showing {filteredIndicators.length} of {indicators.length} database records
          </span>

          <button
            onClick={resetFilters}
            className="text-xs font-medium text-[#D4A64F] hover:text-[#E8C47C]"
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* INVESTIGATION MODAL */}

      {selectedIndicator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onClick={closeInvestigation}
        >
          <div
            className="my-8 w-full max-w-2xl rounded-2xl border border-[#D4A64F]/35 bg-[#29231C] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}

            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold tracking-wider text-[#D4A64F]">
                  INDICATOR INVESTIGATION
                </span>

                <h2 className="mt-2 break-all text-xl font-semibold text-[#F4EBDD]">
                  {selectedIndicator.value}
                </h2>
              </div>

              <button
                onClick={closeInvestigation}
                className="rounded-lg border border-[#665137]/40 p-2 text-[#A69680] hover:border-[#D98B70]/50 hover:text-[#D98B70]"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-5 text-sm leading-6 text-[#A69680]">
              {selectedIndicator.description}
            </p>

            {/* INDICATOR DETAILS */}

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ["Indicator Type", selectedIndicator.type],
                ["Category", selectedIndicator.category],
                ["Severity", selectedIndicator.severity],
                ["Indicator Status", selectedIndicator.status],
                [
                  "Indicator Confidence",
                  displayConfidence(selectedIndicator.confidence),
                ],
                ["Intelligence Source", selectedIndicator.source],
                ["First Observed", selectedIndicator.firstSeen],
                ["Last Observed", selectedIndicator.lastSeen],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-[#665137]/30 bg-[#211C17] p-4"
                >
                  <p className="text-xs text-[#8F806C]">
                    {label}
                  </p>

                  <p className="mt-2 break-words text-sm text-[#E8DCC9]">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {/* AI ANALYSIS */}

            <div className="mt-6 rounded-xl border border-[#D4A64F]/30 bg-[#211C17] p-5">
              <div className="flex items-center gap-3">
                <BrainCircuit
                  size={22}
                  className="text-[#D4A64F]"
                />

                <div>
                  <h3 className="font-semibold text-[#F4EBDD]">
                    AI Threat Analysis
                  </h3>

                  <p className="mt-1 text-xs text-[#8F806C]">
                    Existing Threat Detection Agent
                  </p>
                </div>
              </div>

              {aiMessage && (
                <p className="mt-4 rounded-lg border border-[#AFC58A]/30 bg-[#AFC58A]/10 p-3 text-sm text-[#AFC58A]">
                  {aiMessage}
                </p>
              )}

              <button
                onClick={analyzeWithAI}
                disabled={actionLoading}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4A64F]/40 bg-[#D4A64F]/10 px-4 py-3 text-sm font-semibold text-[#D4A64F] transition hover:bg-[#D4A64F]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {actionLoading ? (
                  <LoaderCircle
                    size={17}
                    className="animate-spin"
                  />
                ) : (
                  <BrainCircuit size={17} />
                )}

                {actionLoading
                  ? "AI Agent Processing..."
                  : "Analyze Indicator with AI"}
              </button>

              <button
                onClick={async () => {
                  try {
                    setError("");

                    await refreshSelectedHistory();

                    if (selectedIndicatorIdRef.current) {
                      setAiMessage(
                        "Analysis history refreshed from the server."
                      );
                    }
                  } catch (err) {
                    setError(err.message);
                  }
                }}
                disabled={actionLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#665137]/40 px-4 py-2.5 text-xs font-semibold text-[#C8BBA8] transition hover:border-[#D4A64F]/50 hover:text-[#D4A64F] disabled:opacity-50"
              >
                <RefreshCw size={14} />
                Refresh Analysis History
              </button>
            </div>

            {/* ANALYSIS HISTORY */}

            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#F4EBDD]">
                    Previous Analysis History
                  </h3>

                  <p className="mt-1 text-[10px] text-[#8F806C]">
                    Historical AI assessments for this indicator
                  </p>
                </div>

                <span className="rounded-md border border-[#665137]/40 bg-[#211C17] px-2.5 py-1 text-[10px] text-[#A69680]">
                  {history.length} RECORDS
                </span>
              </div>

              {history.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {history.map((record, index) => (
                    <div
                      key={
                        record.id ||
                        record.agent_run_id ||
                        index
                      }
                      className="rounded-xl border border-[#665137]/30 bg-[#211C17] p-4"
                    >
                      {/* HISTORY HEADER */}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase ${riskLevelColor(
                            record.risk_level
                          )}`}
                        >
                          {displayRiskLevel(record.risk_level)}
                        </span>

                        <span className="text-xs text-[#8F806C]">
                          {formatDate(record.created_at)}
                        </span>
                      </div>

                      {/* SUMMARY */}

                      <p className="mt-3 text-sm leading-6 text-[#C8BBA8]">
                        {record.analysis_summary}
                      </p>

                      {/* RISK METRICS */}

                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border border-[#665137]/30 bg-[#29231C] p-3">
                          <p className="text-[10px] uppercase text-[#8F806C]">
                            Risk Level
                          </p>

                          <p className="mt-2 font-semibold capitalize text-[#D4A64F]">
                            {displayRiskLevel(record.risk_level)}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[#665137]/30 bg-[#29231C] p-3">
                          <p className="text-[10px] uppercase text-[#8F806C]">
                            Risk Score
                          </p>

                          <p className="mt-2 font-semibold text-[#F4EBDD]">
                            {displayRiskScore(record.risk_score)}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[#665137]/30 bg-[#29231C] p-3">
                          <p className="text-[10px] uppercase text-[#8F806C]">
                            AI Confidence
                          </p>

                          <p className="mt-2 font-semibold text-[#F4EBDD]">
                            {displayConfidence(record.confidence)}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[#665137]/30 bg-[#29231C] p-3">
                          <p className="text-[10px] uppercase text-[#8F806C]">
                            Review Status
                          </p>

                          <p
                            className={`mt-2 text-xs font-semibold ${
                              record.review_required
                                ? "text-[#D4A64F]"
                                : "text-[#AFC58A]"
                            }`}
                          >
                            {record.review_required
                              ? "Review Required"
                              : "Not Required"}
                          </p>
                        </div>
                      </div>

                      {/* AGENT INFORMATION */}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-[#8F806C]">
                        {record.agent_status && (
                          <span>
                            Agent Status: {record.agent_status}
                          </span>
                        )}

                        {record.model && (
                          <span>
                            Model: {record.model}
                          </span>
                        )}

                        {record.execution_time_ms != null && (
                          <span>
                            Execution:{" "}
                            {(
                              Number(record.execution_time_ms) / 1000
                            ).toFixed(1)}
                            s
                          </span>
                        )}

                        {record.agent_run_id && (
                          <span className="break-all">
                            Run: {record.agent_run_id}
                          </span>
                        )}
                      </div>

                      {/* FINDINGS */}

                      {record.findings.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-semibold text-[#D4A64F]">
                            Findings
                          </p>

                          <ul className="mt-2 list-disc space-y-2 pl-5 text-xs leading-5 text-[#A69680]">
                            {record.findings.map((finding, findingIndex) => (
                              <li key={findingIndex}>
                                {getFindingText(finding)}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* RECOMMENDATIONS */}

                      {record.recommendations.length > 0 && (
                        <div className="mt-4">
                          <p className="text-xs font-semibold text-[#AFC58A]">
                            Recommendations
                          </p>

                          <ul className="mt-2 list-disc space-y-2 pl-5 text-xs leading-5 text-[#A69680]">
                            {record.recommendations.map(
                              (recommendation, recommendationIndex) => (
                                <li key={recommendationIndex}>
                                  {getFindingText(recommendation)}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                      {/* REVIEW NOTICE */}

                      {record.review_required && (
                        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#D4A64F]/25 bg-[#D4A64F]/[0.06] p-3">
                          <AlertTriangle
                            size={15}
                            className="mt-0.5 shrink-0 text-[#D4A64F]"
                          />

                          <p className="text-xs leading-5 text-[#D4A64F]">
                            This AI assessment requires SOC analyst review.
                            The indicator's review status is managed separately.
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-[#665137]/40 p-5 text-center text-xs text-[#8F806C]">
                  No previous AI analysis records available.
                </p>
              )}
            </div>

            {/* ACTIONS */}

            <div className="mt-7 flex flex-wrap justify-end gap-3">
              {selectedIndicator.status !== "Reviewed" && (
                <button
                  onClick={markReviewed}
                  disabled={actionLoading}
                  className="flex items-center gap-2 rounded-xl border border-[#AFC58A]/30 bg-[#AFC58A]/10 px-4 py-3 text-sm font-semibold text-[#AFC58A] transition hover:bg-[#AFC58A]/20 disabled:opacity-50"
                >
                  <ShieldCheck size={16} />
                  Mark as Reviewed
                </button>
              )}

              <button
                onClick={closeInvestigation}
                className="rounded-xl border border-[#665137]/40 px-4 py-3 text-sm font-semibold text-[#C8BBA8] transition hover:border-[#D4A64F]/50 hover:bg-[#211C17]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#665137]/30 pt-6">
        <p className="text-[10px] font-medium tracking-[2px] text-[#8F806C]">
          SENTINELAI SECURITY CENTER · THREAT INTELLIGENCE
        </p>

        <p className="text-xs text-[#756957]">
          Organization Database · AI-Assisted Investigation
        </p>
      </div>
    </div>
  );
}
