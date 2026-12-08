
import { useState, useEffect, useCallback } from "react";
import {
  History,
  Search,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  XCircle,
  Globe,
  Mail,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock,
  Filter,
  Activity,
  ScanSearch,
  CalendarDays,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/scans/history";

function ScanHistory() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [scanType, setScanType] = useState("");
  const [riskLevel, setRiskLevel] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
  });

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("sentinelai_token");

      if (!token) {
        setError("Please login again to view your scan history.");
        setScans([]);
        return;
      }

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (search) params.append("search", search);
      if (scanType) params.append("scanType", scanType);
      if (riskLevel) params.append("riskLevel", riskLevel);

      const response = await fetch(`${API_URL}?${params.toString()}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load scan history.");
      }

      setScans(data.scans || []);
      setPagination(
        data.pagination || {
          currentPage: 1,
          totalPages: 1,
          totalRecords: 0,
        }
      );
    } catch (err) {
      console.error("Scan History Error:", err);
      setError(err.message || "Something went wrong.");
      setScans([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, scanType, riskLevel]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const getRiskStyle = (level) => {
    switch ((level || "").toLowerCase()) {
      case "safe":
        return {
          color: "text-emerald-400",
          border: "border-emerald-400/20",
          background: "bg-emerald-400/10",
          icon: ShieldCheck,
        };
      case "low":
        return {
          color: "text-sky-400",
          border: "border-sky-400/20",
          background: "bg-sky-400/10",
          icon: ShieldCheck,
        };
      case "medium":
        return {
          color: "text-yellow-400",
          border: "border-yellow-400/20",
          background: "bg-yellow-400/10",
          icon: AlertTriangle,
        };
      case "high":
        return {
          color: "text-orange-400",
          border: "border-orange-400/20",
          background: "bg-orange-400/10",
          icon: ShieldAlert,
        };
      case "critical":
        return {
          color: "text-red-400",
          border: "border-red-400/20",
          background: "bg-red-400/10",
          icon: XCircle,
        };
      default:
        return {
          color: "text-gray-400",
          border: "border-gray-400/20",
          background: "bg-gray-400/10",
          icon: ShieldAlert,
        };
    }
  };

  const getScanIcon = (type) => {
    switch ((type || "").toLowerCase()) {
      case "url":
        return Globe;
      case "email":
        return Mail;
      case "message":
        return MessageSquare;
      default:
        return ScanSearch;
    }
  };

  const getFindings = (findings) => {
    if (Array.isArray(findings)) return findings;

    if (typeof findings === "string") {
      try {
        const parsed = JSON.parse(findings);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    return [];
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setScanType("");
    setRiskLevel("");
    setPage(1);
  };

  const hasFilters = search || scanType || riskLevel;

  return (
    <div className="relative min-h-screen overflow-hidden p-5 sm:p-8">

      {/* Background Effects */}
      <div className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-[#D6A64D]/[0.06] blur-[110px]" />
      <div className="pointer-events-none absolute bottom-20 -left-32 h-80 w-80 rounded-full bg-[#B8863B]/[0.05] blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="animate-[fadeIn_0.6s_ease-out]">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E8B968]" />
              <p className="text-xs font-semibold tracking-[0.25em] text-[#D6A64D]">
                SECURITY CENTER / ACTIVITY
              </p>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#FFF7E9] sm:text-4xl">
              Scan <span className="bg-gradient-to-r from-[#F5D28B] via-[#D6A64D] to-[#A97932] bg-clip-text text-transparent">History</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#A99A83]">
              Track your security scans, review detected threats and monitor
              your previous scan activity.
            </p>
          </div>

          <button
            onClick={fetchHistory}
            disabled={loading}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-[#D6A64D]/25 bg-[#D6A64D]/[0.08] px-4 py-3 text-sm font-medium text-[#E8B968] transition-all duration-300 hover:border-[#D6A64D]/50 hover:bg-[#D6A64D]/15 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh History
          </button>
        </div>

        {/* Overview Card */}
        <div className="mb-7 overflow-hidden rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#211C13] via-[#17140F] to-[#12110E] p-5 shadow-[0_15px_50px_rgba(0,0,0,0.25)] sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D6A64D]/30 bg-[#D6A64D]/10">
                <History size={27} className="text-[#E8B968]" />
                <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-[#D6A64D]/70" />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-[#FFF7E9]">
                  Your Security Activity
                </h2>
                <p className="mt-1 text-xs text-[#A99A83]">
                  Your personal scan records, stored securely.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#D6A64D]/20 bg-black/20 px-5 py-3">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#A99A83]">
                TOTAL SCAN RECORDS
              </p>
              <div className="mt-1 flex items-center gap-2">
                <Activity size={17} className="text-[#E8B968]" />
                <span className="text-2xl font-bold tabular-nums text-[#FFF7E9]">
                  {pagination.totalRecords}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 h-px bg-gradient-to-r from-transparent via-[#D6A64D]/30 to-transparent" />

          <div className="mt-4 flex items-center gap-2 text-xs text-[#A99A83]">
            <ShieldCheck size={15} className="text-[#D6A64D]" />
            Showing only scans associated with your account.
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 rounded-2xl border border-[#D6A64D]/15 bg-[#171510]/90 p-4 shadow-lg backdrop-blur-xl sm:p-5">

          <div className="mb-4 flex items-center gap-2">
            <Filter size={17} className="text-[#D6A64D]" />
            <h2 className="text-sm font-semibold text-[#FFF7E9]">
              Search & Filter Activity
            </h2>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row">
            <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A99A83]"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search scanned URL, email or message..."
                  className="h-12 w-full rounded-xl border border-[#D6A64D]/15 bg-[#0F0E0B] pl-11 pr-4 text-sm text-[#FFF7E9] outline-none transition-all placeholder:text-[#746A58] focus:border-[#D6A64D]/50 focus:ring-2 focus:ring-[#D6A64D]/10"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-[#C99A4A] to-[#A97830] px-5 text-sm font-semibold text-[#17120A] shadow-lg shadow-[#D6A64D]/10 transition-all hover:brightness-110"
              >
                Search
              </button>
            </form>

            <div className="grid grid-cols-2 gap-3 lg:w-[360px]">
              <select
                value={scanType}
                onChange={(e) =>
                  handleFilterChange(setScanType, e.target.value)
                }
                className="h-12 min-w-0 rounded-xl border border-[#D6A64D]/15 bg-[#0F0E0B] px-3 text-xs text-[#E9D9BC] outline-none focus:border-[#D6A64D]/50"
              >
                <option value="">All Scan Types</option>
                <option value="url">URL</option>
                <option value="email">Email</option>
                <option value="message">Message</option>
              </select>

              <select
                value={riskLevel}
                onChange={(e) =>
                  handleFilterChange(setRiskLevel, e.target.value)
                }
                className="h-12 min-w-0 rounded-xl border border-[#D6A64D]/15 bg-[#0F0E0B] px-3 text-xs text-[#E9D9BC] outline-none focus:border-[#D6A64D]/50"
              >
                <option value="">All Risk Levels</option>
                <option value="safe">Safe</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          {hasFilters && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={clearFilters}
                className="flex items-center gap-1.5 text-xs text-[#D6A64D] transition hover:text-[#F5D28B]"
              >
                <XCircle size={14} />
                Clear all filters
              </button>
            </div>
          )}
        </div>

        {/* History List */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#FFF7E9]">
              Recent Scans
            </h2>
            <p className="mt-1 text-xs text-[#A99A83]">
              Your latest security scan records
            </p>
          </div>

          <span className="rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/[0.07] px-3 py-2 text-xs text-[#D6A64D]">
            {scans.length} records
          </span>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#171510]/80 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D6A64D]/25 bg-[#D6A64D]/10">
              <LoaderCircle size={27} className="animate-spin text-[#E8B968]" />
            </div>
            <p className="mt-5 text-sm font-medium text-[#FFF7E9]">
              Loading scan history...
            </p>
            <p className="mt-2 text-xs text-[#A99A83]">
              Retrieving your security records.
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.05] px-5 py-12 text-center">
            <AlertTriangle size={30} className="mx-auto text-red-400" />
            <h3 className="mt-4 font-semibold text-[#FFF7E9]">
              Unable to Load History
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-[#A99A83]">
              {error}
            </p>
            <button
              onClick={fetchHistory}
              className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 px-5 py-2.5 text-xs font-semibold text-red-300 transition hover:bg-red-400/20"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && scans.length === 0 && (
          <div className="relative overflow-hidden rounded-2xl border border-dashed border-[#D6A64D]/25 bg-[#171510]/70 px-5 py-16 text-center">
            <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-40 -translate-x-1/2 rounded-full bg-[#D6A64D]/[0.07] blur-[65px]" />

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D6A64D]/25 bg-[#D6A64D]/10">
              <ScanSearch size={30} className="text-[#E8B968]" />
            </div>

            <h3 className="relative mt-5 text-base font-semibold text-[#FFF7E9]">
              {hasFilters ? "No Matching Scans Found" : "No Scan History Yet"}
            </h3>

            <p className="relative mx-auto mt-2 max-w-sm text-xs leading-6 text-[#A99A83]">
              {hasFilters
                ? "Try changing your search or filters to find other scan records."
                : "Your completed URL, email and message security scans will appear here."}
            </p>

            {hasFilters && (
              <button
                onClick={clearFilters}
                className="relative mt-5 rounded-xl border border-[#D6A64D]/30 bg-[#D6A64D]/10 px-5 py-2.5 text-xs font-semibold text-[#E8B968] transition hover:bg-[#D6A64D]/20"
              >
                Clear Filters
              </button>
            )}

            <ShieldCheck size={20} className="relative mx-auto mt-6 text-[#D6A64D]/50" />
          </div>
        )}

        {/* Scan Records */}
        {!loading && !error && scans.length > 0 && (
          <div className="space-y-4">
            {scans.map((scan, index) => {
              const risk = getRiskStyle(scan.risk_level);
              const RiskIcon = risk.icon;
              const ScanIcon = getScanIcon(scan.scan_type);
              const findings = getFindings(scan.findings);

              return (
                <div
                  key={scan.id}
                  style={{ animationDelay: `${index * 80}ms` }}
                  className="group animate-[fadeIn_0.5s_ease-out_both] overflow-hidden rounded-2xl border border-[#D6A64D]/15 bg-gradient-to-br from-[#1B1812] to-[#13110E] p-5 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#D6A64D]/35 hover:shadow-[0_12px_35px_rgba(214,166,77,0.07)] sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

                    {/* Scan Information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                          <ScanIcon size={19} className="text-[#E8B968]" />
                        </div>

                        <div>
                          <h3 className="text-sm font-semibold capitalize text-[#FFF7E9]">
                            {scan.scan_type || "Unknown"} Scan
                          </h3>
                          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#A99A83]">
                            <CalendarDays size={12} />
                            {formatDate(scan.scanned_at)}
                          </p>
                        </div>

                        <span className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${risk.color} ${risk.border} ${risk.background}`}>
                          {scan.risk_level || "Unknown"} Risk
                        </span>
                      </div>

                      {/* Scan Input */}
                      <div className="mt-5 rounded-xl border border-white/[0.06] bg-black/20 p-3 sm:p-4">
                        <p className="mb-2 text-[10px] font-semibold tracking-[0.15em] text-[#A99A83]">
                          SCANNED CONTENT
                        </p>

                        <p className="break-all text-xs leading-6 text-[#E5D8C2]">
                          {scan.scan_input || "No scan content available"}
                        </p>
                      </div>

                      {/* Findings */}
                      {findings.length > 0 && (
                        <div className="mt-4">
                          <p className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[0.13em] text-[#A99A83]">
                            <Activity size={13} className="text-[#D6A64D]" />
                            DETECTED INDICATORS
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {findings.slice(0, 3).map((finding, i) => (
                              <span
                                key={i}
                                className="max-w-full break-words rounded-lg border border-[#D6A64D]/15 bg-[#D6A64D]/[0.06] px-3 py-1.5 text-[10px] text-[#D8C6A7]"
                              >
                                {typeof finding === "string"
                                  ? finding
                                  : finding.description || finding.name || JSON.stringify(finding)}
                              </span>
                            ))}

                            {findings.length > 3 && (
                              <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] text-[#A99A83]">
                                +{findings.length - 3} more
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Risk Score */}
                    <div className="flex items-center justify-between gap-5 border-t border-white/[0.07] pt-4 lg:min-w-[170px] lg:flex-col lg:items-end lg:justify-center lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[0.15em] text-[#A99A83]">
                          RISK SCORE
                        </p>

                        <div className="mt-2 flex items-center gap-2">
                          <span className={`text-3xl font-bold tabular-nums ${risk.color}`}>
                            {Number(scan.risk_score) || 0}
                          </span>
                          <span className="text-xs text-[#827762]">/ 100</span>
                        </div>
                      </div>

                      <div className="w-28 lg:w-full">
                        <div className="mb-2 flex justify-between text-[9px] text-[#827762]">
                          <span>Risk level</span>
                          <span>{Number(scan.risk_score) || 0}%</span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${
                              (scan.risk_score || 0) >= 70
                                ? "bg-red-400"
                                : (scan.risk_score || 0) >= 40
                                ? "bg-orange-400"
                                : (scan.risk_score || 0) >= 16
                                ? "bg-yellow-400"
                                : "bg-emerald-400"
                            }`}
                            style={{
                              width: `${Math.min(
                                Math.max(Number(scan.risk_score) || 0, 0),
                                100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-[#A99A83]">
                        <Clock size={12} />
                        <span>{scan.scan_status || "Completed"}</span>
                        <ArrowUpRight size={13} className="text-[#D6A64D]" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && scans.length > 0 && (
          <div className="mt-7 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#D6A64D]/15 bg-[#171510]/80 p-4 sm:flex-row">
            <p className="text-xs text-[#A99A83]">
              Page <span className="font-semibold text-[#E8B968]">{pagination.currentPage}</span>
              {" "}of{" "}
              <span className="font-semibold text-[#E8B968]">{pagination.totalPages || 1}</span>
              {" "}·{" "}
              <span className="text-[#FFF7E9]">{pagination.totalRecords}</span> total records
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                className="flex items-center gap-1 rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/[0.06] px-4 py-2.5 text-xs text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((prev) => prev + 1)}
                className="flex items-center gap-1 rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/[0.06] px-4 py-2.5 text-xs text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:cursor-not-allowed disabled:opacity-30"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-[10px] text-[#746A58]">
          <ShieldCheck size={13} className="text-[#D6A64D]/70" />
          SentinelAI Security Monitoring
          <span className="text-[#D6A64D]/40">•</span>
          Personal Scan Records
        </div>

      </div>

      {/* Page Animations */}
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

export default ScanHistory;
