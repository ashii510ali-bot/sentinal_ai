
import { useCallback, useEffect, useState } from "react";

const API = "http://127.0.0.1:5000/api";

const getToken = () => localStorage.getItem("sentinelai_token");

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

const statusStyle = (status) => {
  const value = String(status || "").toLowerCase();

  if (value === "completed") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  if (value === "failed") return "border-red-500/30 bg-red-500/10 text-red-300";
  if (value.includes("processing")) return "border-amber-500/30 bg-amber-500/10 text-amber-300";

  return "border-stone-500/30 bg-stone-500/10 text-stone-300";
};

async function apiRequest(path) {
  const response = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed.");
  }

  return data;
}

export default function ReportsManagement() {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({});
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        category,
        status,
      });

      const data = await apiRequest(`/admin/reports?${params.toString()}`);

      const rows = Array.isArray(data)
        ? data
        : data.reports || data.data?.reports || [];

      setReports(rows);

      const pagination = data.pagination || data.data?.pagination || {};
      setTotalPages(Number(pagination.totalPages || data.totalPages || 1));
      setTotal(Number(pagination.total || data.total || rows.length));

      setStats(data.stats || data.data?.stats || {});
    } catch (err) {
      setError(err.message || "Unable to load reports.");
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, category, status]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadReports();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadReports]);

  const openReport = async (id) => {
    setSelectedReport(null);
    setDetailLoading(true);
    setError("");

    try {
      const data = await apiRequest(`/admin/reports/${id}`);
      setSelectedReport(data.report || data.data?.report || data);
    } catch (err) {
      setError(err.message || "Unable to load report details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const statCards = [
    {
      label: "Total Reports",
      value: stats.total ?? stats.totalReports ?? total,
      icon: "▤",
    },
    {
      label: "Completed",
      value: stats.completed ?? stats.completedReports ?? "—",
      icon: "✓",
    },
    {
      label: "Processing",
      value: stats.processing ?? stats.processingReports ?? "—",
      icon: "◷",
    },
    {
      label: "Failed",
      value: stats.failed ?? stats.failedReports ?? "—",
      icon: "!",
    },
  ];

  return (
    <div className="min-h-screen space-y-6 bg-[#100F0C] p-4 text-stone-100 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#D4A64F]">
            Administration / Reports
          </p>
          <h1 className="text-2xl font-bold text-[#F4E8D0] sm:text-3xl">
            Reports Management
          </h1>
          <p className="mt-2 text-sm text-stone-400">
            Organization-wide security reports and AI-generated report activity.
          </p>
        </div>

        <button
          onClick={loadReports}
          disabled={loading}
          className="rounded-xl border border-[#80602D] bg-[#2A2116] px-4 py-2.5 text-sm font-semibold text-[#E7B65F] transition hover:bg-[#382B1B] disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "↻ Refresh Reports"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#59452A] bg-gradient-to-br from-[#30271F] to-[#211B13] p-5 shadow-lg shadow-black/10"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-stone-400">{item.label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#80602D]/50 bg-[#D4A64F]/10 text-lg text-[#E7B65F]">
                {item.icon}
              </span>
            </div>
            <p className="mt-4 text-3xl font-bold text-[#F4E8D0]">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#59452A] bg-[#211B13]">
        <div className="border-b border-[#59452A] p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-lg font-semibold text-[#F4E8D0]">
                Security Reports
              </h2>
              <p className="mt-1 text-xs text-stone-400">
                Search and inspect reports belonging to your organization.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search reports..."
                className="min-w-0 rounded-xl border border-[#59452A] bg-[#17130F] px-3 py-2.5 text-sm text-stone-200 outline-none placeholder:text-stone-600 focus:border-[#D4A64F]"
              />

              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#59452A] bg-[#17130F] px-3 py-2.5 text-sm text-stone-300 outline-none focus:border-[#D4A64F]"
              >
                <option value="">All Categories</option>
                <option value="Security">Security</option>
                <option value="Threat">Threat</option>
                <option value="Phishing">Phishing</option>
                <option value="Incident">Incident</option>
                <option value="Network">Network</option>
              </select>

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-[#59452A] bg-[#17130F] px-3 py-2.5 text-sm text-stone-300 outline-none focus:border-[#D4A64F]"
              >
                <option value="">All Statuses</option>
                <option value="Completed">Completed</option>
                <option value="Processing">Processing</option>
                <option value="AI Processing">AI Processing</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#30271F] text-xs uppercase tracking-wider text-stone-400">
              <tr>
                <th className="px-5 py-4 font-semibold">Report</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold">Format</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Created</th>
                <th className="px-5 py-4 text-right font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#59452A]/50">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center text-stone-400">
                    Loading reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center text-stone-500">
                    No reports found for the selected filters.
                  </td>
                </tr>
              ) : (
                reports.map((report) => (
                  <tr key={report.id} className="transition hover:bg-[#30271F]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-stone-200">
                        {report.report_name || "Untitled report"}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        ID: {String(report.id).slice(0, 8)}...
                      </p>
                    </td>
                    <td className="px-5 py-4 text-stone-300">
                      {report.report_category || "—"}
                    </td>
                    <td className="px-5 py-4 text-stone-300">
                      {report.report_format || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium ${statusStyle(report.report_status)}`}>
                        {report.report_status || "Unknown"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-stone-400">
                      {formatDate(report.created_at)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => openReport(report.id)}
                        className="rounded-lg border border-[#80602D]/70 px-3 py-2 text-xs font-semibold text-[#E7B65F] transition hover:bg-[#D4A64F]/10"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-[#59452A] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-stone-500">
            Showing {reports.length} of {total} reports
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-[#59452A] px-3 py-2 text-xs text-stone-300 hover:bg-[#30271F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 text-xs text-[#E7B65F]">
              Page {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              className="rounded-lg border border-[#59452A] px-3 py-2 text-xs text-stone-300 hover:bg-[#30271F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {(selectedReport || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !detailLoading && setSelectedReport(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#80602D] bg-[#211B13] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#59452A] p-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#D4A64F]">
                  Report Details
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[#F4E8D0]">
                  {selectedReport?.report_name || "Loading report..."}
                </h2>
              </div>
              <button
                onClick={() => setSelectedReport(null)}
                className="rounded-lg px-3 py-2 text-stone-400 hover:bg-[#30271F] hover:text-white"
              >
                ✕
              </button>
            </div>

            {detailLoading ? (
              <p className="p-8 text-center text-sm text-stone-400">
                Loading report details...
              </p>
            ) : selectedReport ? (
              <div className="space-y-5 p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    ["Category", selectedReport.report_category],
                    ["Format", selectedReport.report_format],
                    ["Status", selectedReport.report_status],
                    ["Created", formatDate(selectedReport.created_at)],
                    ["Completed", formatDate(selectedReport.completed_at)],
                    ["Generated By", selectedReport.generated_by_name || selectedReport.generated_by || "—"],
                    ["AI Agent", selectedReport.agent_key || "—"],
                    ["AI Task Status", selectedReport.ai_status || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-[#59452A] bg-[#17130F] p-4">
                      <p className="text-xs text-stone-500">{label}</p>
                      <p className="mt-2 break-words text-sm font-medium text-stone-200">
                        {value || "—"}
                      </p>
                    </div>
                  ))}
                </div>

                {selectedReport.error_message && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                    <p className="text-xs font-semibold uppercase text-red-300">
                      Report Error
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-red-200">
                      {selectedReport.error_message}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-[#E7B65F]">
                    Report Data
                  </h3>
                  <pre className="max-h-80 overflow-auto rounded-xl border border-[#59452A] bg-[#17130F] p-4 text-xs leading-6 text-stone-300">
                    {JSON.stringify(
                      selectedReport.report_data ?? selectedReport,
                      null,
                      2
                    )}
                  </pre>
                </div>

                {selectedReport.task_result && (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-[#E7B65F]">
                      AI Execution Result
                    </h3>
                    <pre className="max-h-64 overflow-auto rounded-xl border border-[#59452A] bg-[#17130F] p-4 text-xs leading-6 text-stone-300">
                      {JSON.stringify(selectedReport.task_result, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
