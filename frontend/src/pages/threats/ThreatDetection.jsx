
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Eye,
  Globe,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000";

const getToken = () => localStorage.getItem("sentinelai_token");

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleString();
};

const normalizeRisk = (risk) =>
  String(risk || "unknown").toLowerCase();

const riskClasses = (risk) => {
  switch (normalizeRisk(risk)) {
    case "critical":
      return "bg-red-500/15 text-red-400 border-red-500/30";
    case "high":
      return "bg-orange-500/15 text-orange-400 border-orange-500/30";
    case "medium":
      return "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";
    case "low":
      return "bg-blue-500/15 text-blue-400 border-blue-500/30";
    case "safe":
    case "low risk":
      return "bg-green-500/15 text-green-400 border-green-500/30";
    default:
      return "bg-white/5 text-gray-400 border-white/10";
  }
};

const statusClasses = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "completed":
      return "bg-green-500/15 text-green-400";
    case "failed":
      return "bg-red-500/15 text-red-400";
    case "running":
      return "bg-blue-500/15 text-blue-400";
    case "pending":
      return "bg-yellow-500/15 text-yellow-400";
    default:
      return "bg-white/10 text-gray-400";
  }
};

const parseResult = (value) => {
  if (!value) return {};

  if (typeof value === "object") return value;

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return { summary: value };
    }
  }

  return {};
};

const getArray = (value) => {
  if (Array.isArray(value)) return value;
  return [];
};

const getErrorMessage = (data, fallback) =>
  data?.message || data?.error || fallback;

const Detail = ({ label, value }) => (
  <div className="min-w-0">
    <p className="text-xs text-gray-500 mb-1">{label}</p>
    <p className="text-sm text-gray-200 break-words">
      {value === null || value === undefined || value === ""
        ? "Not available"
        : String(value)}
    </p>
  </div>
);

const RiskBadge = ({ risk }) => (
  <span
    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${riskClasses(
      risk
    )}`}
  >
    {risk || "Unknown"}
  </span>
);

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(
      status
    )}`}
  >
    {status || "Not started"}
  </span>
);

const ResultList = ({ title, items, emptyText }) => (
  <div className="rounded-xl border border-white/10 bg-black/20 p-4">
    <h4 className="text-sm font-semibold text-white mb-3">{title}</h4>

    {items.length === 0 ? (
      <p className="text-sm text-gray-500">
        {emptyText || "No information available."}
      </p>
    ) : (
      <ul className="space-y-2">
        {items.map((item, index) => {
          const value =
            typeof item === "string"
              ? item
              : item?.description ||
                item?.title ||
                item?.indicator ||
                JSON.stringify(item);

          return (
            <li
              key={index}
              className="flex items-start gap-2 text-sm text-gray-300"
            >
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D6AD68]" />
              <span className="break-words">{value}</span>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

export default function ThreatDetection() {
  const [alerts, setAlerts] = useState([]);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [investigation, setInvestigation] = useState(null);

  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [loadingInvestigation, setLoadingInvestigation] = useState(false);
  const [runningInvestigation, setRunningInvestigation] = useState(false);

  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // Scroll reference
  const investigationSectionRef = useRef(null);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
  });

  const request = useCallback(async (path, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error("Authentication token not found. Please login again.");
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    let data = {};

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        getErrorMessage(data, `Request failed (${response.status})`)
      );
    }

    return data;
  }, []);

  // ==========================================
  // LOAD ORGANIZATION URL ALERTS
  // ==========================================

  const loadAlerts = useCallback(
    async (page = 1, showLoader = true) => {
      if (showLoader) setLoadingAlerts(true);

      setError("");

      try {
        const data = await request(
          `/api/soc/threat-investigations/alerts?page=${page}&limit=100`
        );

        const nextAlerts = getArray(data.alerts);

        setAlerts(nextAlerts);

        setPagination(
          data.pagination || {
            currentPage: page,
            totalPages: 1,
            totalRecords: nextAlerts.length,
          }
        );

        setSelectedAlert((current) => {
          if (!current) return null;

          const updated = nextAlerts.find(
            (alert) => alert.id === current.id
          );

          return updated || null;
        });
      } catch (err) {
        setError(err.message || "Unable to load URL alerts.");
      } finally {
        if (showLoader) setLoadingAlerts(false);
      }
    },
    [request]
  );

  // ==========================================
  // LOAD LATEST INVESTIGATION
  // ==========================================

  const loadInvestigation = useCallback(
    async (alertId, showLoader = true) => {
      if (!alertId) return null;

      if (showLoader) setLoadingInvestigation(true);

      try {
        const data = await request(
          `/api/soc/threat-investigations/${alertId}`
        );

        setInvestigation(data.run || null);

        return data.run || null;
      } catch (err) {
        setError(err.message || "Unable to load investigation.");
        setInvestigation(null);

        return null;
      } finally {
        if (showLoader) setLoadingInvestigation(false);
      }
    },
    [request]
  );

  // ==========================================
  // VIEW INVESTIGATION + AUTO SCROLL
  // ==========================================

  const handleViewInvestigation = async (alert) => {
    setSelectedAlert(alert);
    setInvestigation(null);
    setError("");
    setActionMessage("");

    // Scroll to investigation section
    setTimeout(() => {
      investigationSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 150);

    await loadInvestigation(alert.id);
  };

  // ==========================================
  // RUN INVESTIGATION
  // ==========================================

  const handleRunInvestigation = async () => {
    if (!selectedAlert?.id || runningInvestigation) return;

    setRunningInvestigation(true);
    setError("");
    setActionMessage("");

    try {
      const data = await request(
        "/api/soc/threat-investigations/run",
        {
          method: "POST",
          body: JSON.stringify({
            relatedAlertId: selectedAlert.id,
          }),
        }
      );

      if (data.run) {
        setInvestigation(data.run);
      }

      setActionMessage(
        data.message ||
          "Investigation successfully added to the AI queue."
      );

      await loadInvestigation(selectedAlert.id, false);
    } catch (err) {
      setError(err.message || "Unable to start investigation.");
    } finally {
      setRunningInvestigation(false);
    }
  };

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    loadAlerts(1);
  }, [loadAlerts]);

  // ==========================================
  // POLL ACTIVE INVESTIGATION
  // ==========================================

  useEffect(() => {
    if (!selectedAlert?.id) return;

    const status = String(investigation?.status || "").toLowerCase();

    if (!["pending", "running"].includes(status)) return;

    const alertId = selectedAlert.id;

    const interval = setInterval(() => {
      loadInvestigation(alertId, false);
    }, 4000);

    return () => clearInterval(interval);
  }, [
    selectedAlert?.id,
    investigation?.status,
    loadInvestigation,
  ]);

  // ==========================================
  // RESULT DATA
  // ==========================================

  const result = parseResult(investigation?.task_result);

  const confirmedFindings = getArray(
    result.confirmedFindings || result.findings
  );

  const suspiciousIndicators = getArray(result.suspiciousIndicators);
  const unverifiedEvidence = getArray(result.unverifiedEvidence);
  const recommendations = getArray(result.recommendations);
  const potentialImpact = getArray(result.potentialImpact);

  const investigationRisk =
    result.riskLevel ||
    result.risk_level ||
    result.finalAssessment?.riskLevel;

  const riskScore =
    result.riskScore ??
    result.finalAssessment?.riskScore ??
    result.finalAssessment?.risk_score;

  const confidence =
    result.confidence ??
    result.finalAssessment?.confidence;

  const isRunning = ["pending", "running"].includes(
    String(investigation?.status || "").toLowerCase()
  );

  return (
    <div className="min-h-screen bg-[#171411] text-white p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* HEADER */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#D6AD68]/20 bg-[#D6AD68]/10 p-3">
                <Globe className="h-6 w-6 text-[#D6AD68]" />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  URL Threat Detection
                </h1>

                <p className="mt-1 text-sm text-gray-400">
                  SOC URL alert investigation and AI analysis
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => loadAlerts(pagination.currentPage)}
            disabled={loadingAlerts}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D6AD68]/30 bg-[#D6AD68]/10 px-4 py-2.5 text-sm font-semibold text-[#E8B968] transition hover:bg-[#D6AD68]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loadingAlerts ? "animate-spin" : ""
              }`}
            />
            Refresh Alerts
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {/* ALERT LIST */}

        <section className="rounded-2xl border border-white/10 bg-[#211D18]">
          <div className="flex flex-col gap-2 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                URL Security Alerts
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                Organization URL alerts requiring SOC investigation
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-gray-300">
              {pagination.totalRecords ?? alerts.length} Alerts
            </span>
          </div>

          <div className="p-4 md:p-5">
            {loadingAlerts ? (
              <div className="flex min-h-40 items-center justify-center gap-3 text-gray-400">
                <LoaderCircle className="h-5 w-5 animate-spin text-[#D6AD68]" />
                Loading URL alerts...
              </div>
            ) : alerts.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <ShieldAlert className="mb-3 h-10 w-10 text-gray-600" />

                <h3 className="font-semibold text-gray-300">
                  No URL Alerts Found
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  There are currently no active suspicious URL alerts in your organization.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => {
                  const isSelected = selectedAlert?.id === alert.id;

                  return (
                    <div
                      key={alert.id}
                      className={`rounded-xl border p-4 transition ${
                        isSelected
                          ? "border-[#D6AD68]/50 bg-[#D6AD68]/5"
                          : "border-white/10 bg-black/15 hover:border-white/20"
                      }`}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-white">
                              {alert.title || "Suspicious URL Detected"}
                            </h3>

                            <RiskBadge risk={alert.severity} />
                          </div>

                          <p className="mb-3 line-clamp-2 text-sm text-gray-400">
                            {alert.description ||
                              "No alert description available."}
                          </p>

                          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                            <span>
                              Submitted by:{" "}
                              <span className="text-gray-300">
                                {alert.submitted_by || "Unknown"}
                              </span>
                            </span>

                            <span>
                              Scan type:{" "}
                              <span className="text-gray-300">
                                {alert.scan_type || "URL"}
                              </span>
                            </span>

                            <span>{formatDate(alert.created_at)}</span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <button
                            type="button"
                            onClick={() => handleViewInvestigation(alert)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D6AD68]/40 bg-[#D6AD68]/10 px-4 py-2.5 text-sm font-semibold text-[#E8B968] transition hover:bg-[#D6AD68]/20 lg:w-auto"
                          >
                            <Eye className="h-4 w-4" />
                            View Investigation
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* SELECTED ALERT INVESTIGATION */}

        {selectedAlert && (
          <section
            ref={investigationSectionRef}
            className="scroll-mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#211D18]"
          >
            <div className="flex flex-col gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5 text-[#D6AD68]" />

                  <h2 className="text-lg font-semibold">
                    SOC Threat Investigation
                  </h2>
                </div>

                <p className="mt-1 text-sm text-gray-400">
                  Investigation for selected URL alert
                </p>
              </div>

              {investigation && (
                <StatusBadge status={investigation.status} />
              )}
            </div>

            <div className="space-y-5 p-5">

              {/* ORIGINAL ALERT */}

              <div>
                <h3 className="mb-4 text-sm font-semibold text-[#E8B968]">
                  Original Alert Evidence
                </h3>

                <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-black/20 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Detail label="Alert Title" value={selectedAlert.title} />
                  <Detail label="Alert Type" value={selectedAlert.alert_type} />
                  <Detail label="Severity" value={selectedAlert.severity} />
                  <Detail label="Submitted By" value={selectedAlert.submitted_by} />
                  <Detail label="User Email" value={selectedAlert.submitted_by_email} />
                  <Detail label="Scan Type" value={selectedAlert.scan_type} />
                  <Detail label="Risk Score" value={selectedAlert.risk_score} />
                  <Detail label="Risk Level" value={selectedAlert.risk_level} />
                  <Detail label="Alert Date" value={formatDate(selectedAlert.created_at)} />
                  <Detail label="Alert ID" value={selectedAlert.id} />
                  <Detail label="Related Scan ID" value={selectedAlert.related_scan_id} />
                </div>

                {selectedAlert.description && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
                    <p className="mb-2 text-xs text-gray-500">
                      Original Alert Description
                    </p>

                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-300">
                      {selectedAlert.description}
                    </p>
                  </div>
                )}
              </div>

              {/* INVESTIGATION ACTION */}

              <div className="flex flex-col gap-3 rounded-xl border border-[#D6AD68]/20 bg-[#D6AD68]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-semibold text-white">
                    AI Threat Investigation
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    Run an independent SOC AI investigation for this URL alert.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRunInvestigation}
                  disabled={runningInvestigation || isRunning}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#D6AD68] px-5 py-3 text-sm font-bold text-[#211D18] transition hover:bg-[#E8B968] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {runningInvestigation || isRunning ? (
                    <>
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Investigation Running
                    </>
                  ) : (
                    <>
                      <BrainCircuit className="h-4 w-4" />
                      Run Investigation
                    </>
                  )}
                </button>
              </div>

              {actionMessage && (
                <div className="flex items-start gap-2 rounded-lg border border-green-500/20 bg-green-500/10 p-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-400" />

                  <p className="text-sm text-green-300">
                    {actionMessage}
                  </p>
                </div>
              )}

              {/* INVESTIGATION LOADING */}

              {loadingInvestigation && (
                <div className="flex min-h-24 items-center justify-center gap-3 text-sm text-gray-400">
                  <LoaderCircle className="h-5 w-5 animate-spin text-[#D6AD68]" />
                  Loading investigation...
                </div>
              )}

              {/* INVESTIGATION NOT STARTED */}

              {!loadingInvestigation && !investigation && (
                <div className="rounded-xl border border-dashed border-white/15 bg-black/15 p-6 text-center">
                  <Activity className="mx-auto mb-3 h-8 w-8 text-gray-500" />

                  <h3 className="font-semibold text-gray-300">
                    Investigation Not Started
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    No SOC AI investigation exists for this alert yet.
                    Select Run Investigation to begin.
                  </p>
                </div>
              )}

              {/* INVESTIGATION RESULT */}

              {!loadingInvestigation && investigation && (
                <div className="space-y-5">

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-base font-semibold text-white">
                      Investigation Results
                    </h3>

                    <StatusBadge status={investigation.status} />
                  </div>

                  {/* RUN INFORMATION */}

                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-black/20 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Detail label="Investigation ID" value={investigation.id} />
                    <Detail label="Agent" value={investigation.agent_key} />
                    <Detail label="Created At" value={formatDate(investigation.created_at)} />
                    <Detail label="Completed At" value={formatDate(investigation.completed_at)} />
                  </div>

                  {/* RUNNING */}

                  {isRunning && (
                    <div className="flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                      <LoaderCircle className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-blue-400" />

                      <div>
                        <h4 className="font-semibold text-blue-300">
                          AI Investigation In Progress
                        </h4>

                        <p className="mt-1 text-sm text-blue-200/70">
                          The SOC AI agent is analyzing the original URL evidence. Results will update automatically.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* FAILED */}

                  {String(investigation.status).toLowerCase() === "failed" && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                      <XCircle className="mt-0.5 h-5 w-5 text-red-400" />

                      <div>
                        <h4 className="font-semibold text-red-300">
                          Investigation Failed
                        </h4>

                        <p className="mt-1 whitespace-pre-wrap text-sm text-red-200/80">
                          {investigation.error_message ||
                            "The investigation could not be completed."}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* COMPLETED RESULT */}

                  {String(investigation.status).toLowerCase() === "completed" && (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                          <p className="mb-2 text-xs text-gray-500">
                            AI Risk Level
                          </p>

                          <RiskBadge risk={investigationRisk} />
                        </div>

                        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                          <p className="mb-2 text-xs text-gray-500">
                            Risk Score
                          </p>

                          <p className="text-2xl font-bold text-white">
                            {riskScore ?? "N/A"}

                            {riskScore !== undefined && riskScore !== null && (
                              <span className="ml-1 text-sm font-normal text-gray-500">
                                / 100
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                          <p className="mb-2 text-xs text-gray-500">
                            AI Confidence
                          </p>

                          <p className="text-2xl font-bold text-white">
                            {confidence !== undefined && confidence !== null
                              ? `${confidence}%`
                              : "N/A"}
                          </p>
                        </div>
                      </div>

                      {/* SUMMARY */}

                      <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                        <h4 className="mb-3 text-sm font-semibold text-white">
                          AI Investigation Summary
                        </h4>

                        <p className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
                          {result.summary ||
                            result.analysis ||
                            result.assessment ||
                            "The investigation completed without a summary."}
                        </p>
                      </div>

                      {/* FINDINGS */}

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ResultList
                          title="Confirmed Findings"
                          items={confirmedFindings}
                        />

                        <ResultList
                          title="Suspicious Indicators"
                          items={suspiciousIndicators}
                        />

                        <ResultList
                          title="Unverified Evidence"
                          items={unverifiedEvidence}
                        />

                        <ResultList
                          title="Potential Impact"
                          items={potentialImpact}
                        />

                        <div className="lg:col-span-2">
                          <ResultList
                            title="AI Recommendations"
                            items={recommendations}
                          />
                        </div>
                      </div>

                      {result.reviewRequired !== undefined && (
                        <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                          <p className="text-sm text-gray-400">
                            Manual Review Required
                          </p>

                          <p className="mt-1 font-semibold text-white">
                            {result.reviewRequired ? "Yes" : "No"}
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
