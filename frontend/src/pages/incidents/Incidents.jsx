
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  Clock3,
  X,
  Bell,
  FileText,
  Users,
  UserCheck,
  ClipboardList,
  Send,
  CircleDot,
  Siren,
  CheckCircle2,
  MessageSquare,
  Loader2,
  UserRound,
  CalendarClock,
  ListChecks,
  ClipboardCheck,
} from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:5000"
).replace(/\/$/, "");

const getToken = () =>
  localStorage.getItem("sentinelai_token") ||
  localStorage.getItem("token") ||
  localStorage.getItem("accessToken");

const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error("Please login again. Authentication token not found.");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
};

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const lifecycleStatuses = [
  "new",
  "triaging",
  "investigating",
  "containment",
  "eradication",
  "recovery",
  "resolved",
  "closed",
];

const responseActions = [
  { value: "account_disabled", label: "Account disabled" },
  { value: "password_reset_requested", label: "Password reset requested" },
  { value: "malicious_url_blocked", label: "Malicious URL blocked" },
  { value: "user_notified", label: "Affected user notified" },
  { value: "escalated_to_security_team", label: "Escalated to security team" },
  { value: "access_review_requested", label: "Access review requested" },
  { value: "endpoint_isolated", label: "Endpoint isolation recorded" },
  { value: "other", label: "Other response action" },
];

const responseOutcomes = [
  { value: "planned", label: "Planned" },
  { value: "completed", label: "Completed" },
  { value: "not_applicable", label: "Not applicable" },
];

const severityStyles = {
  critical: "border-red-400/30 bg-red-500/10 text-red-300",
  high: "border-orange-400/30 bg-orange-500/10 text-orange-300",
  medium: "border-yellow-400/30 bg-yellow-500/10 text-yellow-200",
  low: "border-teal-400/30 bg-teal-500/10 text-teal-300",
};

const statusStyles = {
  new: "border-orange-400/30 bg-orange-500/10 text-orange-300",
  triaging: "border-yellow-400/30 bg-yellow-500/10 text-yellow-200",
  investigating: "border-blue-400/30 bg-blue-500/10 text-blue-300",
  containment: "border-red-400/30 bg-red-500/10 text-red-300",
  eradication: "border-orange-400/30 bg-orange-500/10 text-orange-300",
  recovery: "border-teal-400/30 bg-teal-500/10 text-teal-300",
  resolved: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
  closed: "border-gray-400/30 bg-gray-500/10 text-gray-300",
};

const priorityStyles = {
  P1: "border-red-400/30 bg-red-500/10 text-red-300",
  P2: "border-orange-400/30 bg-orange-500/10 text-orange-300",
  P3: "border-yellow-400/30 bg-yellow-500/10 text-yellow-200",
  P4: "border-teal-400/30 bg-teal-500/10 text-teal-300",
};

const formatLabel = (value) => {
  if (!value) return "Unknown";

  return String(value)
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Not available"
    : parsed.toLocaleString();
};

const getIncidentId = (incident) =>
  incident?.id || incident?.incident_id;

const getPersonName = (person) =>
  person?.full_name ||
  person?.name ||
  person?.email ||
  "Unassigned";

const getStatusClass = (status) =>
  statusStyles[String(status || "new").toLowerCase()] ||
  statusStyles.new;

const getSeverityClass = (severity) =>
  severityStyles[String(severity || "low").toLowerCase()] ||
  severityStyles.low;

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function MetricCard({ title, value, description, icon: Icon, color }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[#856333]/30 bg-gradient-to-br from-[#342819] via-[#2A2117] to-[#211A13] p-5 shadow-[0_8px_25px_rgba(0,0,0,0.15)] transition-all duration-300 hover:-translate-y-1 hover:border-[#D4A64F]/60">
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-[0.08] blur-2xl"
        style={{ backgroundColor: color }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#C1B29A]">{title}</p>
          <h3 className="mt-4 text-3xl font-bold text-[#F8EEDC]">
            {value}
          </h3>
          <p className="mt-2 text-xs text-[#998B75]">{description}</p>
        </div>

        <div
          className="rounded-xl border p-3"
          style={{
            color,
            backgroundColor: `${color}12`,
            borderColor: `${color}45`,
          }}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function Badge({ children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[10px] font-semibold uppercase ${className}`}
    >
      {children}
    </span>
  );
}

function SectionTitle({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2">
        <Icon size={19} className="text-[#E7B65F]" />
        <h2 className="text-lg font-semibold text-[#F5EBDD]">{title}</h2>
      </div>

      {subtitle && (
        <p className="mt-1 text-sm text-[#A99A81]">{subtitle}</p>
      )}
    </div>
  );
}

function IncidentActivity({ incidents, onSelect }) {
  return (
    <div className="rounded-2xl border border-[#856333]/30 bg-gradient-to-br from-[#302417] via-[#261F16] to-[#1D1913] p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-[#E7B65F]" />
            <h3 className="font-semibold text-[#F5EBDD]">
              Recent Incident Activity
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#A99A81]">
            Latest organization incidents
          </p>
        </div>
        <CircleDot size={19} className="text-teal-400" />
      </div>

      {incidents.length > 0 ? (
        <div className="relative mt-6 space-y-5">
          <div className="absolute bottom-3 left-[7px] top-3 w-px bg-gradient-to-b from-[#D4A64F]/60 to-transparent" />

          {incidents.slice(0, 5).map((incident) => (
            <button
              type="button"
              key={getIncidentId(incident)}
              onClick={() => onSelect(incident)}
              className="relative flex w-full gap-3 text-left"
            >
              <div className="relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-[#D4A64F] bg-[#D4A64F]/20" />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#F0E5D2]">
                  {incident.title || "Security Incident"}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge className={getSeverityClass(incident.severity)}>
                    {incident.severity || "low"}
                  </Badge>
                  <span className="text-[10px] text-[#A99A81]">
                    {formatDate(incident.created_at)}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <Activity size={28} className="mx-auto text-[#8C795C]" />
          <p className="mt-3 text-sm text-[#C5B69E]">
            No recent incident activity
          </p>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// MAIN PAGE
// --------------------------------------------------

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState({});
  const [analysts, setAnalysts] = useState([]);

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [incidentDetails, setIncidentDetails] = useState(null);

  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
  });

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [assignedTo, setAssignedTo] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [resolutionSummary, setResolutionSummary] = useState("");
  const [userResolutionSummary, setUserResolutionSummary] = useState("");
  const [note, setNote] = useState("");

  const [responseAction, setResponseAction] = useState("");
  const [responseOutcome, setResponseOutcome] = useState("planned");
  const [responseDescription, setResponseDescription] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  // ------------------------------------------------
  // MODAL SCROLL AND KEYBOARD CONTROL
  // ------------------------------------------------

  useEffect(() => {
    if (!selectedIncident) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape" && !actionLoading) {
        setSelectedIncident(null);
        setIncidentDetails(null);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedIncident, actionLoading]);

  // ------------------------------------------------
  // LOAD INCIDENT LIST
  // ------------------------------------------------

  const loadIncidents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "8",
      });

      if (search.trim()) params.set("search", search.trim());
      if (severityFilter !== "all") params.set("severity", severityFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (priorityFilter !== "all") params.set("priority", priorityFilter);

      const data = await apiRequest(
        `/api/soc/incidents?${params.toString()}`
      );

      setIncidents(data.incidents || []);
      setSummary(data.summary || {});
      setPagination(
        data.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalRecords: 0,
        }
      );

      setApiConnected(true);
    } catch (err) {
      setApiConnected(false);
      setError(err.message || "Unable to load SOC incidents.");
      setIncidents([]);
      setSummary({});
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    severityFilter,
    statusFilter,
    priorityFilter,
    refreshKey,
  ]);

  useEffect(() => {
    const timer = setTimeout(loadIncidents, 350);
    return () => clearTimeout(timer);
  }, [loadIncidents]);

  // ------------------------------------------------
  // LOAD SOC ANALYSTS
  // ------------------------------------------------

  useEffect(() => {
    let active = true;

    const loadAnalysts = async () => {
      try {
        const data = await apiRequest("/api/soc/incidents/analysts");

        if (active) {
          setAnalysts(data.analysts || []);
        }
      } catch (err) {
        console.error("Unable to load SOC analysts:", err.message);
      }
    };

    loadAnalysts();

    return () => {
      active = false;
    };
  }, []);

  // ------------------------------------------------
  // LOAD INCIDENT DETAILS
  // ------------------------------------------------

  const openIncident = async (incident) => {
    setSelectedIncident(incident);
    setIncidentDetails(null);
    setNote("");
    setResolutionSummary(incident.resolution_summary || "");
    setUserResolutionSummary(
      incident.user_resolution_summary ||
      incident.userResolutionSummary ||
      ""
    );
    setResponseAction("");
    setResponseOutcome("planned");
    setResponseDescription("");
    setAssignedTo(incident.assigned_to || "");
    setNewStatus(incident.status || "new");
    setError("");
    setSuccess("");

    try {
      setDetailLoading(true);

      const id = getIncidentId(incident);
      const data = await apiRequest(`/api/soc/incidents/${id}`);

      const details = data.incident || data;

      setIncidentDetails({
        ...details,
        events: data.events || details.events || details.activity || [],
      });

      setAssignedTo(details.assigned_to || "");
      setNewStatus(details.status || "new");

      setResolutionSummary(
        details.resolution_summary ||
        details.resolutionSummary ||
        incident.resolution_summary ||
        ""
      );

      setUserResolutionSummary(
        details.user_resolution_summary ||
        details.userResolutionSummary ||
        incident.user_resolution_summary ||
        ""
      );
    } catch (err) {
      setError(err.message || "Unable to load incident details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeIncidentModal = () => {
    if (actionLoading) return;

    setSelectedIncident(null);
    setIncidentDetails(null);
  };

  const refreshIncidents = () => {
    setRefreshKey((previous) => previous + 1);
  };

  // ------------------------------------------------
  // ASSIGN INCIDENT
  // ------------------------------------------------

  const assignIncident = async () => {
    if (!selectedIncident || !assignedTo) {
      setError("Please select a SOC analyst first.");
      return;
    }

    if (
      ["resolved", "closed"].includes(
        String(currentIncident?.status || "").toLowerCase()
      )
    ) {
      setError("Reopen this incident before assigning an analyst.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/soc/incidents/${getIncidentId(selectedIncident)}/assign`,
        {
          method: "PATCH",
          body: JSON.stringify({ assignedTo }),
        }
      );

      setSuccess("Incident assigned successfully.");
      await openIncident(selectedIncident);
      refreshIncidents();
    } catch (err) {
      setError(err.message || "Unable to assign incident.");
    } finally {
      setActionLoading(false);
    }
  };

  // ------------------------------------------------
  // UPDATE INCIDENT STATUS
  // ------------------------------------------------

  const updateStatus = async () => {
    if (!selectedIncident || !newStatus) return;

    if (
      ["resolved", "closed"].includes(newStatus) &&
      !resolutionSummary.trim() &&
      !currentIncident?.resolution_summary
    ) {
      setError("Internal resolution summary is required.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/soc/incidents/${getIncidentId(selectedIncident)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: newStatus,
            resolutionSummary:
              resolutionSummary.trim() ||
              currentIncident?.resolution_summary ||
              "",
            userResolutionSummary:
              userResolutionSummary.trim() ||
              currentIncident?.user_resolution_summary ||
              currentIncident?.userResolutionSummary ||
              "",
          }),
        }
      );

      setSuccess(`Incident status updated to ${formatLabel(newStatus)}.`);

      await openIncident({
        ...selectedIncident,
        status: newStatus,
        resolution_summary:
          resolutionSummary.trim() ||
          currentIncident?.resolution_summary ||
          "",
        user_resolution_summary:
          userResolutionSummary.trim() ||
          currentIncident?.user_resolution_summary ||
          "",
      });

      refreshIncidents();
    } catch (err) {
      setError(err.message || "Unable to update incident status.");
    } finally {
      setActionLoading(false);
    }
  };

  // ------------------------------------------------
  // ADD INTERNAL NOTE
  // ------------------------------------------------

  const addNote = async () => {
    if (!selectedIncident || !note.trim()) {
      setError("Please enter an internal note.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/soc/incidents/${getIncidentId(selectedIncident)}/notes`,
        {
          method: "POST",
          body: JSON.stringify({ note: note.trim() }),
        }
      );

      setNote("");
      setSuccess("Internal note saved.");
      await openIncident(selectedIncident);
    } catch (err) {
      setError(err.message || "Unable to save internal note.");
    } finally {
      setActionLoading(false);
    }
  };

  // ------------------------------------------------
  // RECORD RESPONSE ACTION
  // ------------------------------------------------

  const addResponseAction = async () => {
    if (!selectedIncident || !responseAction) {
      setError("Please select a response action.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/soc/incidents/${getIncidentId(selectedIncident)}/response-actions`,
        {
          method: "POST",
          body: JSON.stringify({
            action: responseAction,
            outcome: responseOutcome,
            description: responseDescription.trim(),
          }),
        }
      );

      setResponseAction("");
      setResponseOutcome("planned");
      setResponseDescription("");
      setSuccess("Response action recorded in the incident timeline.");

      await openIncident(selectedIncident);
      refreshIncidents();
    } catch (err) {
      setError(err.message || "Unable to record response action.");
    } finally {
      setActionLoading(false);
    }
  };

  // ------------------------------------------------
  // FILTERS AND SUMMARY
  // ------------------------------------------------

  const resetFilters = () => {
    setSearch("");
    setSeverityFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
    setPage(1);
  };

  // Backend summary uses database field names:
  // total, new, investigating, resolved, critical, high.

  const totalIncidents = Number(
    summary.total ??
    summary.totalIncidents ??
    summary.total_incidents ??
    0
  );

  const newIncidents = Number(
    summary.new ??
    summary.newIncidents ??
    summary.new_incidents ??
    0
  );

  const investigatingIncidents = Number(
    summary.investigating ??
    summary.investigatingIncidents ??
    summary.investigating_incidents ??
    0
  );

  const resolvedIncidents = Number(
    summary.resolved ??
    summary.resolvedIncidents ??
    summary.resolved_incidents ??
    0
  );

  const closedIncidents = Number(
    summary.closed ??
    summary.closedIncidents ??
    summary.closed_incidents ??
    0
  );

  const criticalIncidents = Number(
    summary.critical ??
    summary.criticalIncidents ??
    summary.critical_incidents ??
    0
  );

  const highIncidents = Number(
    summary.high ??
    summary.highIncidents ??
    summary.high_incidents ??
    0
  );

  const activeIncidents = Math.max(
    0,
    totalIncidents - resolvedIncidents - closedIncidents
  );

  // ------------------------------------------------
  // CURRENT INCIDENT DATA
  // ------------------------------------------------

  const currentIncident =
    incidentDetails?.incident ||
    incidentDetails ||
    selectedIncident;

  const events =
    incidentDetails?.events ||
    incidentDetails?.activity ||
    [];

  const sourceUser =
    currentIncident?.source_user ||
    currentIncident?.user ||
    {};

  const scanEvidence =
    currentIncident?.scan ||
    currentIncident?.scan_evidence ||
    {};

  // ------------------------------------------------
  // PAGE UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen space-y-7 pb-12 text-[#F5EBDD]">

      {/* PAGE HEADER */}

      <section className="relative overflow-hidden rounded-2xl border border-[#856333]/35 bg-gradient-to-br from-[#302417] via-[#241D14] to-[#191610] p-6 shadow-[0_15px_45px_rgba(0,0,0,0.22)] sm:p-7">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#D4A64F]/10 blur-[90px]" />
        <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-teal-500/5 blur-[90px]" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D4A64F] opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#D4A64F]" />
              </span>

              <span className="text-xs font-semibold uppercase tracking-[2px] text-[#E7B65F]">
                Security Operations Center
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#FFF5E6] sm:text-4xl">
              Incident Management
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#B9AA92]">
              Manage SOC cases, assign analysts, track response actions,
              maintain internal records and update incident lifecycle status.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-lg border border-[#856333]/30 bg-[#D4A64F]/5 px-3 py-2 text-xs text-[#D8C7AA]">
                <ShieldCheck size={13} className="mr-1.5 inline text-[#E7B65F]" />
                SOC Case Management
              </span>

              <span className="rounded-lg border border-[#856333]/30 bg-[#D4A64F]/5 px-3 py-2 text-xs text-[#D8C7AA]">
                <ClipboardCheck size={13} className="mr-1.5 inline text-teal-400" />
                Auditable Response Records
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-3 ${
                apiConnected
                  ? "border-teal-500/30 bg-teal-500/10"
                  : "border-orange-400/30 bg-orange-500/10"
              }`}
            >
              <Activity
                size={16}
                className={apiConnected ? "text-teal-400" : "text-orange-300"}
              />
              <span
                className={`text-xs font-semibold ${
                  apiConnected ? "text-teal-300" : "text-orange-300"
                }`}
              >
                {apiConnected ? "SOC API CONNECTED" : "SOC API DISCONNECTED"}
              </span>
            </div>

            <button
              type="button"
              onClick={refreshIncidents}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-[#B58A49]/50 bg-[#B58A49]/15 px-4 py-3 text-sm font-semibold text-[#E7B65F] transition hover:bg-[#B58A49]/25 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* NOTIFICATIONS */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Request Error</p>
            <p className="mt-1 text-red-200/80">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-200 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-400/25 bg-teal-500/10 p-4 text-sm text-teal-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {success}
          </div>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="text-teal-200 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* OVERVIEW */}

      <section>
        <SectionTitle
          icon={ShieldAlert}
          title="Incident Overview"
          subtitle="Organization-wide incident metrics"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            title="Total Incidents"
            value={totalIncidents}
            description="All recorded SOC incidents"
            icon={ClipboardList}
            color="#E7B65F"
          />

          <MetricCard
            title="Active Incidents"
            value={activeIncidents}
            description="Incidents not yet resolved or closed"
            icon={AlertTriangle}
            color="#F0A64B"
          />

          <MetricCard
            title="Critical Incidents"
            value={criticalIncidents}
            description="Highest severity incidents"
            icon={Siren}
            color="#E76B5B"
          />

          <MetricCard
            title="High Severity"
            value={highIncidents}
            description="High severity incidents"
            icon={ShieldAlert}
            color="#F0A64B"
          />

          <MetricCard
            title="New Incidents"
            value={newIncidents}
            description="Waiting for initial triage"
            icon={Bell}
            color="#48B9AD"
          />

          <MetricCard
            title="Investigating"
            value={investigatingIncidents}
            description="Currently under investigation"
            icon={Search}
            color="#7CA9FF"
          />

          <MetricCard
            title="Resolved"
            value={resolvedIncidents}
            description="Successfully resolved incidents"
            icon={ShieldCheck}
            color="#53B9A2"
          />
        </div>
      </section>

      {/* RECENT ACTIVITY */}

      <section>
        <IncidentActivity incidents={incidents} onSelect={openIncident} />
      </section>

      {/* INCIDENT QUEUE */}

      <section className="overflow-hidden rounded-2xl border border-[#856333]/30 bg-gradient-to-br from-[#2D2418] via-[#241D15] to-[#1D1913] p-5 shadow-[0_10px_35px_rgba(0,0,0,0.15)] sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Bell size={19} className="text-[#E7B65F]" />
              <h2 className="text-lg font-semibold text-[#F5EBDD]">
                Organization Incidents
              </h2>
            </div>

            <p className="mt-1 text-sm text-[#A99A81]">
              Review security alerts and manage SOC case records.
            </p>
          </div>

          <div className="rounded-lg border border-[#B58A49]/30 bg-[#B58A49]/10 px-3 py-2">
            <span className="text-xs font-semibold text-[#E7B65F]">
              {pagination.totalRecords || 0} INCIDENTS
            </span>
          </div>
        </div>

        {/* FILTERS */}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A99A81]"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search incidents..."
              className="w-full rounded-xl border border-[#856333]/30 bg-[#1A1711] py-3 pl-11 pr-4 text-sm text-[#F5EBDD] outline-none placeholder:text-[#82745F] focus:border-[#D4A64F]/70"
            />
          </div>

          <div className="relative">
            <Filter
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A99A81]"
            />
            <select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-[#856333]/30 bg-[#1A1711] py-3 pl-11 pr-4 text-sm text-[#D8C7AA] outline-none focus:border-[#D4A64F]/70"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="relative">
            <Activity
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A99A81]"
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-[#856333]/30 bg-[#1A1711] py-3 pl-11 pr-4 text-sm text-[#D8C7AA] outline-none focus:border-[#D4A64F]/70"
            >
              <option value="all">All Lifecycle Statuses</option>
              {lifecycleStatuses.map((status) => (
                <option key={status} value={status}>
                  {formatLabel(status)}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Siren
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#A99A81]"
            />
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full appearance-none rounded-xl border border-[#856333]/30 bg-[#1A1711] py-3 pl-11 pr-4 text-sm text-[#D8C7AA] outline-none focus:border-[#D4A64F]/70"
            >
              <option value="all">All Priorities</option>
              <option value="P1">P1 - Critical</option>
              <option value="P2">P2 - High</option>
              <option value="P3">P3 - Medium</option>
              <option value="P4">P4 - Low</option>
            </select>
          </div>
        </div>

        {/* INCIDENT CARDS */}

        <div className="mt-6 space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <RefreshCw size={30} className="animate-spin text-[#E7B65F]" />
              <p className="mt-4 text-sm text-[#B9AA92]">
                Loading organization incidents...
              </p>
            </div>
          ) : incidents.length > 0 ? (
            incidents.map((incident) => {
              const id = getIncidentId(incident);
              const severity = String(incident.severity || "low").toLowerCase();
              const status = String(incident.status || "new").toLowerCase();
              const priority = incident.priority || "P3";

              return (
                <div
                  key={id}
                  className="group relative overflow-hidden rounded-xl border border-[#856333]/30 bg-gradient-to-r from-[#302619] to-[#241D14] p-5 transition-all duration-300 hover:border-[#D4A64F]/55 hover:shadow-[0_8px_25px_rgba(212,166,79,0.07)]"
                >
                  <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
                    <div className="flex min-w-0 gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B58A49]/35 bg-[#B58A49]/10 text-[#E7B65F]">
                        <AlertTriangle size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[#F5EBDD]">
                            {incident.title || "Security Incident"}
                          </h3>

                          <Badge className={getSeverityClass(severity)}>
                            {severity}
                          </Badge>

                          <Badge className={priorityStyles[priority] || priorityStyles.P3}>
                            {priority}
                          </Badge>
                        </div>

                        <p className="mt-2 text-sm leading-6 text-[#B9AA92]">
                          {incident.description ||
                            "No additional incident description is available."}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                          <span className="text-xs text-[#E7B65F]">
                            ID: {String(id || "").slice(0, 8)}
                          </span>

                          <span className="flex items-center gap-1.5 text-xs text-[#A99A81]">
                            <UserRound size={13} />
                            {incident.source_user_name ||
                              incident.user_email ||
                              getPersonName(incident.source_user)}
                          </span>

                          <span className="flex items-center gap-1.5 text-xs text-[#A99A81]">
                            <CalendarClock size={13} />
                            {formatDate(incident.created_at)}
                          </span>

                          <span className="flex items-center gap-1.5 text-xs text-[#A99A81]">
                            <UserCheck size={13} />
                            {incident.assigned_to_name ||
                              (incident.assigned_to ? "Assigned" : "Unassigned")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 xl:flex-col xl:items-end">
                      <Badge className={getStatusClass(status)}>
                        {formatLabel(status)}
                      </Badge>

                      <button
                        type="button"
                        onClick={() => openIncident(incident)}
                        className="flex items-center gap-2 rounded-lg border border-[#B58A49]/35 bg-[#B58A49]/10 px-4 py-2.5 text-xs font-semibold text-[#E7B65F] transition hover:bg-[#B58A49]/20"
                      >
                        <Eye size={14} />
                        Open Case
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-dashed border-[#856333]/35 bg-[#241D14]/50 py-16 text-center">
              <ShieldCheck size={34} className="mx-auto text-teal-400" />
              <h3 className="mt-4 font-semibold text-[#F0E5D2]">
                No Incidents Found
              </h3>
              <p className="mt-2 text-sm text-[#A99A81]">
                No organization incidents match your current filters.
              </p>

              {(search ||
                severityFilter !== "all" ||
                statusFilter !== "all" ||
                priorityFilter !== "all") && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 text-sm font-semibold text-[#E7B65F]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* PAGINATION */}

        {!loading && pagination.totalRecords > 0 && (
          <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#856333]/25 pt-5 sm:flex-row sm:items-center">
            <p className="text-xs text-[#A99A81]">
              Page {pagination.currentPage || page} of {pagination.totalPages || 1}
              {" · "}
              {pagination.totalRecords} total incidents
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-lg border border-[#856333]/35 px-3 py-2 text-xs text-[#D8C7AA] disabled:opacity-30"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <button
                type="button"
                onClick={() =>
                  setPage((previous) =>
                    Math.min(pagination.totalPages || 1, previous + 1)
                  )
                }
                disabled={page >= (pagination.totalPages || 1)}
                className="flex items-center gap-1 rounded-lg border border-[#856333]/35 px-3 py-2 text-xs text-[#D8C7AA] disabled:opacity-30"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* INCIDENT CASE MODAL - RENDERED OUTSIDE SIDEBAR */}

      {selectedIncident &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-start justify-center overflow-y-auto overscroll-contain bg-black/85 p-3 backdrop-blur-md sm:p-6"
            onClick={closeIncidentModal}
            role="presentation"
          >
            <div
              className="my-3 w-full max-w-5xl rounded-2xl border border-[#B58A49]/40 bg-gradient-to-br from-[#302417] via-[#251E15] to-[#1C1812] p-5 shadow-2xl sm:my-6 sm:p-7"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="incident-modal-title"
            >
              {/* MODAL HEADER */}

              <div className="flex items-start justify-between gap-4 border-b border-[#856333]/25 pb-5">
                <div className="min-w-0">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#E7B65F]">
                    SOC Case Management
                  </span>

                  <h2
                    id="incident-modal-title"
                    className="mt-2 break-words text-xl font-bold text-[#FFF5E6] sm:text-2xl"
                  >
                    {currentIncident?.title || "Incident Details"}
                  </h2>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge className={getSeverityClass(currentIncident?.severity)}>
                      {currentIncident?.severity || "Unknown"}
                    </Badge>

                    <Badge className={getStatusClass(currentIncident?.status)}>
                      {formatLabel(currentIncident?.status)}
                    </Badge>

                    <Badge className={priorityStyles[currentIncident?.priority] || priorityStyles.P3}>
                      {currentIncident?.priority || "P3"}
                    </Badge>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeIncidentModal}
                  disabled={actionLoading}
                  aria-label="Close incident details"
                  className="shrink-0 rounded-lg border border-[#856333]/35 p-2 text-[#B9AA92] transition hover:border-[#D4A64F]/50 hover:bg-[#D4A64F]/10 hover:text-white disabled:opacity-50"
                >
                  <X size={19} />
                </button>
              </div>

              {detailLoading ? (
                <div className="py-16 text-center">
                  <Loader2 size={30} className="mx-auto animate-spin text-[#E7B65F]" />
                  <p className="mt-3 text-sm text-[#B9AA92]">
                    Loading incident case...
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-7">

                  {/* INCIDENT INFORMATION */}

                  <section>
                    <SectionTitle
                      icon={FileText}
                      title="Incident Information"
                      subtitle="SOC case record and detection details"
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        ["Incident ID", currentIncident?.id || currentIncident?.incident_id],
                        ["Incident Type", currentIncident?.incident_type],
                        ["Detected At", formatDate(currentIncident?.detected_at)],
                        ["First Response", formatDate(currentIncident?.first_response_at)],
                        ["Created At", formatDate(currentIncident?.created_at)],
                        ["Updated At", formatDate(currentIncident?.updated_at)],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4"
                        >
                          <p className="text-xs text-[#A99A81]">{label}</p>
                          <p className="mt-2 break-words text-sm text-[#F0E5D2]">
                            {value || "Not available"}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <p className="text-xs text-[#A99A81]">Description</p>
                      <p className="mt-2 text-sm leading-6 text-[#E4D6BF]">
                        {currentIncident?.description || "No description available."}
                      </p>
                    </div>
                  </section>

                  {/* AFFECTED EMPLOYEE */}

                  <section>
                    <SectionTitle
                      icon={Users}
                      title="Affected Employee"
                      subtitle="Employee associated with the original security alert"
                    />

                    <div className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B58A49]/30 bg-[#B58A49]/10 text-[#E7B65F]">
                          <UserRound size={20} />
                        </div>

                        <div>
                          <p className="font-semibold text-[#F0E5D2]">
                            {sourceUser.full_name ||
                              currentIncident?.source_user_name ||
                              "Employee"}
                          </p>
                          <p className="mt-1 text-xs text-[#A99A81]">
                            {sourceUser.email ||
                              currentIncident?.user_email ||
                              "Email not available"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* ORIGINAL SCAN REFERENCE */}

                  <section>
                    <SectionTitle
                      icon={Search}
                      title="Related Scan Evidence"
                      subtitle="Read-only reference to the original scan. SOC case updates do not change scan results."
                    />

                    <div className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs text-[#A99A81]">Scan Type</p>
                          <p className="mt-2 text-sm text-[#F0E5D2]">
                            {scanEvidence.scan_type ||
                              currentIncident?.scan_type ||
                              "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[#A99A81]">Original Risk Level</p>
                          <p className="mt-2 text-sm text-[#F0E5D2]">
                            {scanEvidence.risk_level ||
                              currentIncident?.scan_risk_level ||
                              "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[#A99A81]">Original Risk Score</p>
                          <p className="mt-2 text-sm text-[#F0E5D2]">
                            {scanEvidence.risk_score ??
                              currentIncident?.scan_risk_score ??
                              currentIncident?.risk_score ??
                              "Not available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-[#A99A81]">Scan Status</p>
                          <p className="mt-2 text-sm text-[#F0E5D2]">
                            {scanEvidence.scan_status ||
                              currentIncident?.scan_status ||
                              "Not available"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#856333]/20 pt-4">
                        <p className="text-xs text-[#A99A81]">Original Scan Input</p>
                        <p className="mt-2 break-all text-sm text-[#E7B65F]">
                          {scanEvidence.scan_input ||
                            currentIncident?.scan_input ||
                            "No scan input available"}
                        </p>
                      </div>

                      <div className="mt-4 border-t border-[#856333]/20 pt-4">
                        <p className="text-xs text-[#A99A81]">Related Scan ID</p>
                        <p className="mt-2 break-all text-xs text-[#D8C7AA]">
                          {currentIncident?.related_scan_id || "No related scan"}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* ASSIGNMENT */}

                  <section>
                    <SectionTitle
                      icon={UserCheck}
                      title="Analyst Assignment"
                      subtitle="Assign or reassign this incident to an active SOC team member"
                    />

                    <div className="flex flex-col gap-3 rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4 sm:flex-row">
                      <select
                        value={assignedTo}
                        onChange={(e) => setAssignedTo(e.target.value)}
                        disabled={["resolved", "closed"].includes(
                          String(currentIncident?.status || "").toLowerCase()
                        )}
                        className="min-w-0 flex-1 rounded-xl border border-[#856333]/35 bg-[#17130F] px-4 py-3 text-sm text-[#E4D6BF] outline-none focus:border-[#D4A64F]/70 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="">Select SOC Analyst</option>
                        {analysts.map((analyst) => (
                          <option key={analyst.id} value={analyst.id}>
                            {getPersonName(analyst)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={assignIncident}
                        disabled={
                          actionLoading ||
                          !assignedTo ||
                          ["resolved", "closed"].includes(
                            String(currentIncident?.status || "").toLowerCase()
                          )
                        }
                        className="flex items-center justify-center gap-2 rounded-xl border border-[#B58A49]/40 bg-[#B58A49]/15 px-5 py-3 text-sm font-semibold text-[#E7B65F] hover:bg-[#B58A49]/25 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {actionLoading ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <UserCheck size={16} />
                        )}
                        Assign Analyst
                      </button>
                    </div>

                    {["resolved", "closed"].includes(
                      String(currentIncident?.status || "").toLowerCase()
                    ) && (
                      <p className="mt-3 text-xs text-orange-300">
                        Reopen this incident before assigning or reassigning an analyst.
                      </p>
                    )}
                  </section>

                  {/* LIFECYCLE */}

                  <section>
                    <SectionTitle
                      icon={ListChecks}
                      title="Incident Lifecycle"
                      subtitle="Update SOC case status independently of the user's original alert status"
                    />

                    <div className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <select
                          value={newStatus}
                          onChange={(e) => setNewStatus(e.target.value)}
                          className="rounded-xl border border-[#856333]/35 bg-[#17130F] px-4 py-3 text-sm text-[#E4D6BF] outline-none focus:border-[#D4A64F]/70"
                        >
                          {lifecycleStatuses.map((status) => (
                            <option key={status} value={status}>
                              {formatLabel(status)}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={updateStatus}
                          disabled={actionLoading || newStatus === currentIncident?.status}
                          className="flex items-center justify-center gap-2 rounded-xl border border-teal-500/25 bg-teal-500/10 px-5 py-3 text-sm font-semibold text-teal-300 hover:bg-teal-500/20 disabled:opacity-50"
                        >
                          {actionLoading ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                          Update Status
                        </button>
                      </div>

                      {["resolved", "closed"].includes(newStatus) && (
                        <div className="mt-4 space-y-3">
                          <div>
                            <label className="mb-2 block text-xs font-semibold text-[#E7B65F]">
                              Internal SOC Resolution Summary *
                            </label>
                            <textarea
                              value={resolutionSummary}
                              onChange={(e) => setResolutionSummary(e.target.value)}
                              rows={3}
                              placeholder="Enter internal resolution details for SOC records..."
                              className="w-full rounded-xl border border-[#856333]/35 bg-[#17130F] p-4 text-sm text-[#E4D6BF] outline-none placeholder:text-[#82745F] focus:border-[#D4A64F]/70"
                            />
                            <p className="mt-1 text-[11px] text-[#998B75]">
                              This summary is for authorized SOC staff only.
                            </p>
                          </div>

                          <div>
                            <label className="mb-2 block text-xs font-semibold text-teal-300">
                              User-Facing Resolution Summary
                            </label>
                            <textarea
                              value={userResolutionSummary}
                              onChange={(e) => setUserResolutionSummary(e.target.value)}
                              rows={3}
                              placeholder="Write a brief, safe update that can be shown to the owner of the original alert..."
                              className="w-full rounded-xl border border-teal-500/20 bg-[#17130F] p-4 text-sm text-[#E4D6BF] outline-none placeholder:text-[#82745F] focus:border-teal-400/50"
                            />
                            <p className="mt-1 text-[11px] text-[#998B75]">
                              Do not include internal notes, confidential evidence or analyst-only details.
                            </p>
                          </div>
                        </div>
                      )}

                      {["resolved", "closed"].includes(
                        String(currentIncident?.status || "").toLowerCase()
                      ) && (
                        <p className="mt-3 rounded-lg border border-orange-400/20 bg-orange-500/5 p-3 text-xs text-orange-200">
                          This incident is in a terminal status. Select an active
                          lifecycle status and update it to reopen the case.
                        </p>
                      )}
                    </div>
                  </section>

                  {/* RESPONSE ACTION RECORDS */}

                  <section>
                    <SectionTitle
                      icon={ClipboardCheck}
                      title="Response Actions"
                      subtitle="Record actions taken or planned by the SOC team. These entries do not execute technical changes."
                    />

                    <div className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-2 block text-xs text-[#A99A81]">
                            Response Action
                          </label>
                          <select
                            value={responseAction}
                            onChange={(e) => setResponseAction(e.target.value)}
                            className="w-full rounded-xl border border-[#856333]/35 bg-[#17130F] px-4 py-3 text-sm text-[#E4D6BF] outline-none focus:border-[#D4A64F]/70"
                          >
                            <option value="">Select response action</option>
                            {responseActions.map((action) => (
                              <option key={action.value} value={action.value}>
                                {action.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-xs text-[#A99A81]">
                            Action Outcome
                          </label>
                          <select
                            value={responseOutcome}
                            onChange={(e) => setResponseOutcome(e.target.value)}
                            className="w-full rounded-xl border border-[#856333]/35 bg-[#17130F] px-4 py-3 text-sm text-[#E4D6BF] outline-none focus:border-[#D4A64F]/70"
                          >
                            {responseOutcomes.map((outcome) => (
                              <option key={outcome.value} value={outcome.value}>
                                {outcome.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <textarea
                        value={responseDescription}
                        onChange={(e) => setResponseDescription(e.target.value)}
                        rows={3}
                        placeholder="Optional details: what was done, who approved it, or what remains pending..."
                        className="mt-3 w-full rounded-xl border border-[#856333]/35 bg-[#17130F] p-4 text-sm text-[#E4D6BF] outline-none placeholder:text-[#82745F] focus:border-[#D4A64F]/70"
                      />

                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-[11px] leading-5 text-[#998B75]">
                          Record keeping only. No account, endpoint, URL or network
                          operation will be performed by this form.
                        </p>

                        <button
                          type="button"
                          onClick={addResponseAction}
                          disabled={actionLoading || !responseAction}
                          className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#B58A49]/40 bg-[#B58A49]/15 px-5 py-3 text-sm font-semibold text-[#E7B65F] hover:bg-[#B58A49]/25 disabled:opacity-50"
                        >
                          <ClipboardCheck size={16} />
                          Record Action
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* INTERNAL NOTES */}

                  <section>
                    <SectionTitle
                      icon={MessageSquare}
                      title="Internal SOC Notes"
                      subtitle="Private analyst observations. These notes are not displayed on the user's dashboard."
                    />

                    <div className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        rows={3}
                        placeholder="Write an internal SOC note..."
                        className="w-full rounded-xl border border-[#856333]/35 bg-[#17130F] p-4 text-sm text-[#E4D6BF] outline-none placeholder:text-[#82745F] focus:border-[#D4A64F]/70"
                      />

                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={addNote}
                          disabled={actionLoading || !note.trim()}
                          className="flex items-center gap-2 rounded-xl border border-[#B58A49]/40 bg-[#B58A49]/15 px-5 py-3 text-sm font-semibold text-[#E7B65F] hover:bg-[#B58A49]/25 disabled:opacity-50"
                        >
                          <Send size={15} />
                          Save Internal Note
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* AUDIT TIMELINE */}

                  <section>
                    <SectionTitle
                      icon={Clock3}
                      title="Incident Audit Timeline"
                      subtitle="Recorded assignments, status changes, notes and response actions"
                    />

                    {events.length > 0 ? (
                      <div className="space-y-3">
                        {events.map((event, index) => (
                          <div
                            key={event.id || index}
                            className="flex gap-3 rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4"
                          >
                            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B58A49]/30 bg-[#B58A49]/10 text-[#E7B65F]">
                              <Activity size={15} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-[#F0E5D2]">
                                  {formatLabel(event.event_type || "Incident Event")}
                                </p>

                                {event.event_type === "response_action" && (
                                  <Badge className="border-teal-400/30 bg-teal-500/10 text-teal-300">
                                    Response Record
                                  </Badge>
                                )}

                                {event.event_type === "investigation_note" && (
                                  <Badge className="border-yellow-400/30 bg-yellow-500/10 text-yellow-200">
                                    Internal
                                  </Badge>
                                )}
                              </div>

                              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-5 text-[#B9AA92]">
                                {event.description || "No event description."}
                              </p>

                              <p className="mt-2 text-[10px] text-[#998B75]">
                                {formatDate(event.created_at)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-[#856333]/30 bg-[#1E1912]/50 py-10 text-center">
                        <Clock3 size={25} className="mx-auto text-[#8C795C]" />
                        <p className="mt-3 text-sm text-[#B9AA92]">
                          No incident events recorded yet.
                        </p>
                      </div>
                    )}
                  </section>

                  {/* INTERNAL RESOLUTION RECORD */}

                  {currentIncident?.resolution_summary && (
                    <section className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-4">
                      <div className="flex items-center gap-2">
                        <ShieldCheck size={17} className="text-teal-300" />
                        <h3 className="font-semibold text-teal-200">
                          Internal Resolution Summary
                        </h3>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#D8C7AA]">
                        {currentIncident.resolution_summary}
                      </p>
                    </section>
                  )}

                  {/* USER-FACING SUMMARY PREVIEW */}

                  {currentIncident?.user_resolution_summary && (
                    <section className="rounded-xl border border-[#856333]/25 bg-[#1E1912] p-4">
                      <div className="flex items-center gap-2">
                        <Bell size={17} className="text-[#E7B65F]" />
                        <h3 className="font-semibold text-[#F0E5D2]">
                          User-Facing Update
                        </h3>
                      </div>

                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#D8C7AA]">
                        {currentIncident.user_resolution_summary}
                      </p>
                      <p className="mt-2 text-[10px] text-[#998B75]">
                        This is the separate summary intended for the original alert owner.
                      </p>
                    </section>
                  )}

                  <div className="flex justify-end border-t border-[#856333]/25 pt-5">
                    <button
                      type="button"
                      onClick={closeIncidentModal}
                      disabled={actionLoading}
                      className="rounded-xl border border-[#856333]/35 px-5 py-3 text-sm font-semibold text-[#D8C7AA] transition hover:border-[#D4A64F]/40 hover:bg-[#D4A64F]/10 disabled:opacity-50"
                    >
                      Close Window
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#856333]/25 pt-5">
        <p className="text-[10px] font-medium tracking-[2px] text-[#998B75]">
          SENTINELAI SECURITY CENTER · SOC CASE MANAGEMENT
        </p>

        <p className="text-xs text-[#998B75]">
          Incident Lifecycle & Audit Records
        </p>
      </div>
    </div>
  );
}
