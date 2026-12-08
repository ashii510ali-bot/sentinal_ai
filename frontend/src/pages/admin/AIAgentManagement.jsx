
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock3,
  XCircle,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  Cpu,
  Zap,
  AlertTriangle,
  PlayCircle,
  Server,
  Timer,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/admin/ai-agents";

const getToken = () => localStorage.getItem("sentinelai_token");

const authHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
  "Content-Type": "application/json",
});

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
};

const formatDuration = (value) => {
  if (value === null || value === undefined) return "—";

  const ms = Number(value);

  if (!Number.isFinite(ms)) return "—";
  if (ms < 1000) return `${ms} ms`;

  return `${(ms / 1000).toFixed(2)} sec`;
};

const statusStyles = {
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  running: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  failed: "bg-red-500/10 text-red-400 border-red-500/20",
};

const StatusBadge = ({ status }) => {
  const value = String(status || "unknown").toLowerCase();

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[value] ||
        "border-[#66543b]/40 bg-[#30271f] text-[#c9b99f]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          value === "completed"
            ? "bg-emerald-400"
            : value === "failed"
            ? "bg-red-400"
            : value === "running"
            ? "bg-sky-400"
            : "bg-amber-400"
        }`}
      />
      {value}
    </span>
  );
};

const MetricCard = ({ title, value, icon: Icon, color, description }) => (
  <div className="rounded-2xl border border-[#55432b]/50 bg-gradient-to-br from-[#30271f] to-[#211b14] p-5 shadow-lg shadow-black/10">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-[#b7a78f]">{title}</p>
        <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#f4ead9]">
          {value ?? 0}
        </h3>
        <p className="mt-2 text-xs text-[#8f806a]">{description}</p>
      </div>

      <div className={`rounded-xl border border-[#665137]/40 p-3 ${color}`}>
        <Icon size={21} />
      </div>
    </div>
  </div>
);

export default function AIAgentManagement() {
  const [overview, setOverview] = useState(null);
  const [runs, setRuns] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    limit: 20,
    totalRecords: 0,
    totalPages: 0,
  });

  const [statusFilter, setStatusFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [selectedRun, setSelectedRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchOverview = useCallback(async () => {
    const response = await fetch(`${API_URL}/overview`, {
      headers: authHeaders(),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to load AI agent overview.");
    }

    setOverview(result.data);
  }, []);

  const fetchRuns = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const params = new URLSearchParams({
        page: String(pagination.currentPage),
        limit: String(pagination.limit),
      });

      if (statusFilter) params.set("status", statusFilter);
      if (agentFilter) params.set("agentKey", agentFilter);
      if (search) params.set("search", search);

      const response = await fetch(`${API_URL}/runs?${params.toString()}`, {
        headers: authHeaders(),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load execution history.");
      }

      setRuns(result.runs || []);
      setPagination((previous) => ({
        ...previous,
        ...(result.pagination || {}),
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  }, [
    pagination.currentPage,
    pagination.limit,
    statusFilter,
    agentFilter,
    search,
  ]);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    setError("");

    try {
      await Promise.all([fetchOverview(), fetchRuns()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchOverview, fetchRuns]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Refresh actual backend statistics periodically.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOverview().catch((err) => setError(err.message));
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchOverview]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPagination((previous) => ({ ...previous, currentPage: 1 }));
    setSearch(searchInput.trim());
  };

  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setPagination((previous) => ({ ...previous, currentPage: 1 }));
  };

  const openRunDetails = async (runId) => {
    setSelectedRun(null);
    setDetailLoading(true);

    try {
      const response = await fetch(`${API_URL}/runs/${runId}`, {
        headers: authHeaders(),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load task details.");
      }

      setSelectedRun(result.run);
    } catch (err) {
      setError(err.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const summary = overview?.summary || {};
  const agents = overview?.agents || [];
  const queue = overview?.queue || {};

  const totalPages = pagination.totalPages || 0;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-[#e7b65f]">
        <RefreshCw className="mr-3 animate-spin" size={22} />
        Loading AI Agent Management...
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-7 bg-[#100f0c] p-4 text-[#f3eadb] sm:p-6 lg:p-8">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#d4a64f]">
            <Bot size={15} />
            SentinelAI Administration
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">
            AI Agent Management
          </h1>

          <p className="mt-2 text-sm text-[#a99a84]">
            Monitor registered agents, background queue and actual execution
            activity.
          </p>
        </div>

        <button
          onClick={loadDashboard}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8a6939]/50 bg-[#30271f] px-5 py-3 text-sm font-semibold text-[#e7bd70] transition hover:bg-[#403222] disabled:opacity-50"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          <div className="flex-1">{error}</div>
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} />
          </button>
        </div>
      )}

      {/* QUEUE STATUS */}
      <div className="rounded-2xl border border-[#665137]/50 bg-gradient-to-r from-[#30271f] to-[#211b14] p-5">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-[#8a6939]/40 bg-[#3b2d1c] p-3 text-[#e7b65f]">
              <Server size={24} />
            </div>

            <div>
              <h2 className="font-semibold text-[#f3e7d2]">
                Background AI Processing Queue
              </h2>
              <p className="mt-1 text-xs text-[#a99a84]">
                Backend worker runtime status
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                queue.queueStarted
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-red-500/30 bg-red-500/10 text-red-400"
              }`}
            >
              {queue.queueStarted ? "Queue Started" : "Queue Stopped"}
            </span>

            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                queue.workerRunning
                  ? "border-sky-500/30 bg-sky-500/10 text-sky-400"
                  : "border-[#665137]/40 bg-[#211b14] text-[#b7a78f]"
              }`}
            >
              {queue.workerRunning ? "Worker Active" : "Worker Idle"}
            </span>

            <span className="rounded-full border border-[#8a6939]/40 bg-[#211b14] px-3 py-1.5 text-xs capitalize text-[#d4b77e]">
              {queue.processingMode || "Unknown"} processing
            </span>
          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          title="Total Tasks"
          value={summary.totalTasks}
          icon={Activity}
          color="bg-[#3b2d1c] text-[#e7b65f]"
          description="Organization-wide executions"
        />

        <MetricCard
          title="Pending Tasks"
          value={summary.pendingTasks}
          icon={Clock3}
          color="bg-amber-500/10 text-amber-400"
          description="Waiting in queue"
        />

        <MetricCard
          title="Running Tasks"
          value={summary.runningTasks}
          icon={PlayCircle}
          color="bg-sky-500/10 text-sky-400"
          description="Currently processing"
        />

        <MetricCard
          title="Completed Tasks"
          value={summary.completedTasks}
          icon={CheckCircle2}
          color="bg-emerald-500/10 text-emerald-400"
          description="Successfully completed"
        />

        <MetricCard
          title="Failed Tasks"
          value={summary.failedTasks}
          icon={XCircle}
          color="bg-red-500/10 text-red-400"
          description="Execution failures"
        />
      </div>

      {/* AGENT PERFORMANCE */}
      <section>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold">Registered AI Agents</h2>
            <p className="mt-1 text-xs text-[#95866f]">
              Agent registry and database execution statistics
            </p>
          </div>

          <span className="text-xs text-[#bba47b]">
            {agents.length} registered agents
          </span>
        </div>

        {agents.length === 0 ? (
          <div className="rounded-2xl border border-[#55432b]/50 bg-[#211b14] p-8 text-center text-sm text-[#a99a84]">
            No registered agents were returned by the backend.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {agents.map((agent) => (
              <div
                key={agent.agentKey}
                className="rounded-2xl border border-[#55432b]/50 bg-gradient-to-br from-[#30271f] to-[#211b14] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl border border-[#8a6939]/40 bg-[#3b2d1c] p-3 text-[#e7b65f]">
                      <Cpu size={21} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#f1e5d2]">
                        {agent.name || agent.agentKey}
                      </h3>
                      <p className="mt-1 break-all text-xs text-[#96866f]">
                        {agent.agentKey}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg border border-[#665137]/40 bg-[#211b14] px-2 py-1 text-xs text-[#d7b779]">
                    Registered
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  {[
                    ["Total", agent.totalTasks],
                    ["Pending", agent.pendingTasks],
                    ["Running", agent.runningTasks],
                    ["Completed", agent.completedTasks],
                    ["Failed", agent.failedTasks],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[#55432b]/40 bg-[#17130f]/70 p-3"
                    >
                      <p className="text-xs text-[#96866f]">{label}</p>
                      <p className="mt-1 text-xl font-bold text-[#f0dfc3]">
                        {value ?? 0}
                      </p>
                    </div>
                  ))}

                  <div className="rounded-xl border border-[#55432b]/40 bg-[#17130f]/70 p-3">
                    <p className="text-xs text-[#96866f]">Last Model</p>
                    <p className="mt-2 break-all text-xs font-semibold text-[#d9bb80]">
                      {agent.lastModel || "Not recorded"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[#55432b]/40 pt-4 text-xs text-[#9f9078]">
                  <Clock3 size={14} />
                  Last activity: {formatDate(agent.lastActivity)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* EXECUTION TIME */}
      <div className="rounded-2xl border border-[#55432b]/50 bg-gradient-to-r from-[#30271f] to-[#211b14] p-5">
        <div className="flex items-center gap-4">
          <div className="rounded-xl border border-[#8a6939]/40 bg-[#3b2d1c] p-3 text-[#e7b65f]">
            <Timer size={23} />
          </div>
          <div>
            <p className="text-sm text-[#a99a84]">
              Average Successful Execution Time
            </p>
            <h3 className="mt-1 text-2xl font-bold text-[#f2e5cf]">
              {formatDuration(summary.averageExecutionTime)}
            </h3>
          </div>
        </div>
      </div>

      {/* EXECUTION HISTORY */}
      <section className="overflow-hidden rounded-2xl border border-[#55432b]/50 bg-[#211b14]">
        <div className="border-b border-[#55432b]/50 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-bold">Agent Execution History</h2>
              <p className="mt-1 text-xs text-[#95866f]">
                Organization-wide AI task records from PostgreSQL
              </p>
            </div>

            <span className="text-xs text-[#c2a36c]">
              {pagination.totalRecords} total records
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
            <form
              onSubmit={handleSearch}
              className="flex gap-2 md:col-span-2"
            >
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-[#665137]/50 bg-[#17130f] px-3">
                <Search size={17} className="shrink-0 text-[#a58a5d]" />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search agent, task or user..."
                  className="w-full bg-transparent py-3 text-sm text-[#f2e5cf] outline-none placeholder:text-[#766a58]"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl border border-[#a27b3e]/50 bg-[#3b2d1c] px-4 text-sm font-semibold text-[#e7bd70] hover:bg-[#493720]"
              >
                Search
              </button>
            </form>

            <select
              value={statusFilter}
              onChange={changeFilter(setStatusFilter)}
              className="rounded-xl border border-[#665137]/50 bg-[#17130f] px-3 py-3 text-sm text-[#e7d7bd] outline-none"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="running">Running</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
            </select>

            <select
              value={agentFilter}
              onChange={changeFilter(setAgentFilter)}
              className="rounded-xl border border-[#665137]/50 bg-[#17130f] px-3 py-3 text-sm text-[#e7d7bd] outline-none"
            >
              <option value="">All agents</option>
              {agents.map((agent) => (
                <option key={agent.agentKey} value={agent.agentKey}>
                  {agent.name || agent.agentKey}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-[#30271f] text-xs uppercase tracking-wider text-[#bba47b]">
              <tr>
                <th className="px-5 py-4">Agent / Task</th>
                <th className="px-5 py-4">Submitted By</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Risk</th>
                <th className="px-5 py-4">Execution Time</th>
                <th className="px-5 py-4">Created</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#55432b]/40">
              {historyLoading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-[#bba47b]"
                  >
                    <RefreshCw className="mx-auto mb-3 animate-spin" size={20} />
                    Loading execution history...
                  </td>
                </tr>
              ) : runs.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-12 text-center text-[#9c8c74]"
                  >
                    No agent execution records found.
                  </td>
                </tr>
              ) : (
                runs.map((run) => (
                  <tr
                    key={run.id}
                    className="transition hover:bg-[#30271f]/60"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#eadcc5]">
                        {run.agent_key}
                      </p>
                      <p className="mt-1 text-xs text-[#96866f]">
                        {run.task_type || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-[#e3d4bd]">
                        {run.submitted_by || "Unknown user"}
                      </p>
                      <p className="mt-1 text-xs text-[#96866f]">
                        {run.user_email || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={run.status} />
                    </td>

                    <td className="px-5 py-4 capitalize text-[#d6bb8c]">
                      {run.risk_level || "—"}
                    </td>

                    <td className="px-5 py-4 text-[#c8b89e]">
                      {formatDuration(run.execution_time_ms)}
                    </td>

                    <td className="px-5 py-4 text-xs text-[#a99a84]">
                      {formatDate(run.created_at)}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openRunDetails(run.id)}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#8a6939]/40 bg-[#3b2d1c] px-3 py-2 text-xs font-semibold text-[#e7bd70] transition hover:bg-[#493720]"
                      >
                        <Eye size={14} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        <div className="flex flex-col justify-between gap-3 border-t border-[#55432b]/50 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-[#9f9078]">
            Page {pagination.currentPage} of {totalPages || 1}
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={pagination.currentPage <= 1 || historyLoading}
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  currentPage: previous.currentPage - 1,
                }))
              }
              className="rounded-lg border border-[#665137]/50 p-2 text-[#d8bd8a] hover:bg-[#30271f] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              disabled={
                !totalPages ||
                pagination.currentPage >= totalPages ||
                historyLoading
              }
              onClick={() =>
                setPagination((previous) => ({
                  ...previous,
                  currentPage: previous.currentPage + 1,
                }))
              }
              className="rounded-lg border border-[#665137]/50 p-2 text-[#d8bd8a] hover:bg-[#30271f] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {/* EXECUTION DETAILS MODAL */}
      {(selectedRun || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!detailLoading) setSelectedRun(null);
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#80613a]/60 bg-gradient-to-br from-[#30271f] to-[#17130f] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-[#665137]/50 bg-[#30271f] p-5">
              <div>
                <h2 className="text-lg font-bold text-[#f3e7d2]">
                  Execution Details
                </h2>
                <p className="mt-1 text-xs text-[#a99a84]">
                  Individual AI agent task information
                </p>
              </div>

              <button
                onClick={() => setSelectedRun(null)}
                disabled={detailLoading}
                className="rounded-lg border border-[#665137]/50 p-2 text-[#d7bd8c] hover:bg-[#493720]"
                aria-label="Close details"
              >
                <X size={19} />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 text-center text-[#d7bd8c]">
                <RefreshCw className="mx-auto mb-3 animate-spin" size={23} />
                Loading task details...
              </div>
            ) : selectedRun ? (
              <div className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    ["Agent", selectedRun.agent_key],
                    ["Task Type", selectedRun.task_type],
                    ["Status", selectedRun.status],
                    ["Risk Level", selectedRun.risk_level],
                    ["Model", selectedRun.model],
                    [
                      "Execution Time",
                      formatDuration(selectedRun.execution_time_ms),
                    ],
                    ["Submitted By", selectedRun.submitted_by],
                    ["Email", selectedRun.user_email],
                    ["Created At", formatDate(selectedRun.created_at)],
                    ["Started At", formatDate(selectedRun.started_at)],
                    ["Completed At", formatDate(selectedRun.completed_at)],
                    ["Task ID", selectedRun.id],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[#665137]/40 bg-[#17130f] p-4"
                    >
                      <p className="text-xs text-[#96866f]">{label}</p>
                      <p className="mt-2 break-all text-sm text-[#eadcc5]">
                        {value || "—"}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedRun.error_message && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-red-300">
                      <AlertTriangle size={16} />
                      Execution Error
                    </h3>
                    <pre className="whitespace-pre-wrap break-words text-xs leading-6 text-red-200">
                      {selectedRun.error_message}
                    </pre>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-[#e7bd70]">
                    Task Input
                  </h3>
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#665137]/40 bg-[#100e0b] p-4 text-xs leading-6 text-[#c8b89e]">
                    {JSON.stringify(selectedRun.task_input ?? {}, null, 2)}
                  </pre>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-[#e7bd70]">
                    Task Result
                  </h3>
                  <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[#665137]/40 bg-[#100e0b] p-4 text-xs leading-6 text-[#c8b89e]">
                    {JSON.stringify(selectedRun.task_result ?? {}, null, 2)}
                  </pre>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
