
import { useState, useRef, useEffect } from "react";
import {
  ScanSearch,
  Link,
  Mail,
  MessageSquare,
  ShieldCheck,
  Globe2,
  Activity,
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  ArrowUpRight,
  Trash2,
  BrainCircuit,
  Clock3,
  XCircle,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/scans";
const AGENT_API_URL = "http://localhost:5000/api/agents/runs";
const POLL_INTERVAL = 2500;

// --------------------------------------------------
// Security Globe
// --------------------------------------------------

function SecurityGlobe() {
  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[390px] items-center justify-center">
      <div className="absolute inset-[5%] rounded-full border border-[#D6A64D]/10 animate-[spin_30s_linear_infinite]" />
      <div className="absolute inset-[12%] rounded-full border border-dashed border-[#D6A64D]/25 animate-[spin_45s_linear_infinite_reverse]" />
      <div className="absolute inset-[20%] rounded-full border border-[#D6A64D]/20" />

      <div className="absolute h-[65%] w-[65%] rounded-full bg-[#D6A64D]/10 blur-[55px] animate-pulse" />

      <div className="globe-container relative z-10 flex h-[62%] w-[62%] items-center justify-center rounded-full border border-[#D6A64D]/40 bg-gradient-to-br from-[#382B16]/70 via-[#17140F]/90 to-[#080807] shadow-[0_0_45px_rgba(214,166,77,0.18)] transition duration-700 hover:scale-105 hover:shadow-[0_0_65px_rgba(214,166,77,0.35)]">
        <div className="absolute inset-[8%] rounded-full border border-[#D6A64D]/20" />
        <div className="absolute h-[28%] w-full rounded-[50%] border border-[#D6A64D]/40" />
        <div className="absolute h-[55%] w-full rounded-[50%] border border-[#D6A64D]/30" />
        <div className="absolute h-full w-[42%] rounded-[50%] border border-[#D6A64D]/35" />
        <div className="absolute h-full w-[75%] rounded-[50%] border border-[#D6A64D]/25" />

        <Globe2
          size={85}
          strokeWidth={0.8}
          className="relative z-10 text-[#E8B968] drop-shadow-[0_0_15px_rgba(232,185,104,0.65)] animate-[pulse_3s_ease-in-out_infinite]"
        />

        {[
          ["top-[19%]", "left-[34%]"],
          ["top-[35%]", "right-[20%]"],
          ["bottom-[28%]", "left-[23%]"],
          ["bottom-[19%]", "right-[33%]"],
          ["top-[50%]", "left-[12%]"],
          ["top-[17%]", "right-[36%]"],
        ].map((position, index) => (
          <span
            key={index}
            className={`absolute ${position[0]} ${position[1]} h-2 w-2 rounded-full bg-[#F5CD7C] shadow-[0_0_12px_#E8B968] animate-ping`}
            style={{ animationDelay: `${index * 0.35}s` }}
          />
        ))}
      </div>

      <div className="absolute inset-0 animate-[spin_12s_linear_infinite]">
        <span className="absolute left-1/2 top-[2%] h-2 w-2 rounded-full bg-[#F5CD7C] shadow-[0_0_16px_#E8B968]" />
      </div>

      <div className="absolute bottom-[4%] left-[3%] rounded-lg border border-[#D6A64D]/20 bg-[#15120D]/90 px-3 py-2 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#D6A64D]" />
          <span className="text-[10px] tracking-widest text-[#E8B968]">
            NETWORK ACTIVE
          </span>
        </div>
      </div>

      <div className="absolute right-[0%] top-[12%] rounded-lg border border-[#D6A64D]/20 bg-[#15120D]/90 px-3 py-2 backdrop-blur-xl">
        <p className="text-[9px] tracking-widest text-[#9B8B71]">
          GLOBAL MONITOR
        </p>
        <p className="mt-1 text-xs font-semibold text-[#E8B968]">
          LIVE SIGNALS
        </p>
      </div>
    </div>
  );
}

// --------------------------------------------------
// Safely handle JSON task results
// --------------------------------------------------

const normalizeTaskResult = (value) => {
  if (!value) return null;

  if (typeof value === "object") {
    return value;
  }

  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  return null;
};

// --------------------------------------------------
// Security Scan Component
// --------------------------------------------------

function SecurityScan() {
  const [scanType, setScanType] = useState("url");
  const [scanInput, setScanInput] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [emailHeaders, setEmailHeaders] = useState("");

  const [loading, setLoading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState("");

  // AI agent state
  const [agentRunId, setAgentRunId] = useState(null);
  const [aiStatus, setAiStatus] = useState("idle");
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [finalAssessment, setFinalAssessment] = useState(null);
  const [aiError, setAiError] = useState("");

  const resultRef = useRef(null);

  // --------------------------------------------------
  // Scroll to scan results
  // --------------------------------------------------

  useEffect(() => {
    if (scanResult && resultRef.current) {
      resultRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [scanResult]);

  // --------------------------------------------------
  // Automatically check AI agent status
  // --------------------------------------------------

  useEffect(() => {
    if (
      !agentRunId ||
      !["pending", "running"].includes(aiStatus)
    ) {
      return;
    }

    let cancelled = false;
    let timeoutId = null;
    let controller = null;

    const checkAgentStatus = async () => {
      if (cancelled) return;

      controller = new AbortController();

      try {
        const token = localStorage.getItem("sentinelai_token");

        if (!token) {
          setAiError("Session expired. Please login again.");
          setAiStatus("failed");
          return;
        }

        const response = await fetch(
          `${AGENT_API_URL}/${agentRunId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to check AI task status."
          );
        }

        if (cancelled) return;

        const run = data.run;

        if (!run) {
          throw new Error("AI agent response was empty.");
        }

        const status = String(run.status || "").toLowerCase();

        if (status === "completed") {
          const taskResult = normalizeTaskResult(
            run.task_result
          );

          if (!taskResult) {
            setAiError(
              "AI completed, but its result could not be read."
            );
            setAiStatus("failed");
            return;
          }

          setAiAnalysis(taskResult);
          setFinalAssessment(
            taskResult.finalAssessment || null
          );
          setAiStatus("completed");
          setAiError("");
          return;
        }

        if (status === "failed") {
          setAiError(
            run.error_message ||
              "AI analysis could not be completed."
          );
          setAiStatus("failed");
          return;
        }

        if (status === "pending" || status === "running") {
          setAiStatus(status);

          timeoutId = setTimeout(
            checkAgentStatus,
            POLL_INTERVAL
          );

          return;
        }

        setAiError("AI agent returned an unknown status.");
        setAiStatus("failed");
      } catch (err) {
        if (cancelled || err.name === "AbortError") return;

        setAiError(
          "Connection interrupted. Retrying AI status check..."
        );

        timeoutId = setTimeout(
          checkAgentStatus,
          POLL_INTERVAL
        );
      }
    };

    checkAgentStatus();

    return () => {
      cancelled = true;

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      if (controller) {
        controller.abort();
      }
    };
  }, [agentRunId, aiStatus]);

  // --------------------------------------------------
  // Clear all fields and results
  // --------------------------------------------------

  const handleClear = () => {
    if (loading) return;

    setScanInput("");
    setSenderEmail("");
    setEmailHeaders("");
    setScanResult(null);
    setError("");

    setAgentRunId(null);
    setAiStatus("idle");
    setAiAnalysis(null);
    setFinalAssessment(null);
    setAiError("");
  };

  // --------------------------------------------------
  // Scan types
  // --------------------------------------------------

  const scanTypes = [
    { id: "url", label: "Website URL", icon: Link },
    { id: "email", label: "Email", icon: Mail },
    { id: "message", label: "Message", icon: MessageSquare },
  ];

  // --------------------------------------------------
  // Start scan
  // --------------------------------------------------

  const handleScan = async (e) => {
    e.preventDefault();

    if (!scanInput.trim()) return;

    if (scanType === "email" && senderEmail.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(senderEmail.trim())) {
        setError("Please enter a valid sender email address.");
        return;
      }
    }

    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setError("Session expired. Please login again.");
      return;
    }

    setLoading(true);
    setError("");
    setScanResult(null);

    setAgentRunId(null);
    setAiStatus("idle");
    setAiAnalysis(null);
    setFinalAssessment(null);
    setAiError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          scanType,
          scanInput: scanInput.trim(),
          senderEmail:
            scanType === "email" ? senderEmail.trim() : "",
          emailHeaders:
            scanType === "email" ? emailHeaders.trim() : "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Scan failed.");
      }

      const scan = data.scan;

      if (!scan) {
        throw new Error("Scan result was not returned by server.");
      }

      setScanResult(scan);

      // Find the relevant AI agent run
      const expectedAgent =
        scanType === "url"
          ? "threat_detection"
          : "phishing_detection";

      const queuedAgents = Array.isArray(scan.agentsQueued)
        ? scan.agentsQueued
        : [];

      const relevantAgent = queuedAgents.find(
        (agent) => agent.agent_key === expectedAgent
      );

      if (relevantAgent?.id) {
        setAgentRunId(relevantAgent.id);
        setAiStatus(relevantAgent.status || "pending");
      } else {
        setAiStatus("unavailable");
        setAiError(
          "The scan was saved, but the AI agent could not be queued. This result is rule-based only."
        );
      }
    } catch (err) {
      setError(
        err.message || "Unable to connect to scan server."
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // Risk colors
  // --------------------------------------------------

  const getRiskColor = (level) => {
    const colors = {
      safe: "text-emerald-400 border-emerald-400/30 bg-emerald-400/10",
      low: "text-lime-400 border-lime-400/30 bg-lime-400/10",
      medium: "text-yellow-400 border-yellow-400/30 bg-yellow-400/10",
      high: "text-orange-400 border-orange-400/30 bg-orange-400/10",
      critical: "text-red-400 border-red-400/30 bg-red-400/10",
    };

    return (
      colors[String(level || "").toLowerCase()] ||
      "text-gray-400 border-white/10 bg-white/5"
    );
  };

  // --------------------------------------------------
  // Dynamic agent label
  // --------------------------------------------------

  const getAgentLabel = () => {
    return scanType === "url"
      ? "AI Threat Detection Agent"
      : "AI Phishing Detection Agent";
  };

  // --------------------------------------------------
  // AI status label
  // --------------------------------------------------

  const getStatusLabel = () => {
    if (aiStatus === "pending") return "Pending";
    if (aiStatus === "running") return "AI Analysis Running";
    if (aiStatus === "completed") return "Completed";
    if (aiStatus === "failed") return "Failed";
    if (aiStatus === "unavailable") return "Unavailable";

    return "Waiting";
  };

  // --------------------------------------------------
  // Combined findings
  // --------------------------------------------------

  const getCombinedFindings = () => {
    const ruleFindings = Array.isArray(scanResult?.findings)
      ? scanResult.findings
      : [];

    const agentFindings = Array.isArray(aiAnalysis?.findings)
      ? aiAnalysis.findings
      : [];

    return [
      ...new Set([
        ...ruleFindings,
        ...agentFindings,
      ]),
    ];
  };

  // --------------------------------------------------
  // Assessment values
  // --------------------------------------------------

  const isAiProcessing = ["pending", "running"].includes(aiStatus);

  const initialScore = Number(scanResult?.risk_score ?? 0);

  const ruleBasedScore = Number(
    finalAssessment?.ruleBasedScore ?? initialScore
  );

  const aiScore =
    finalAssessment?.aiScore ?? aiAnalysis?.riskScore;

  const aiConfidence =
    finalAssessment?.aiConfidence ?? aiAnalysis?.confidence;

  const finalScore = finalAssessment?.finalScore;

  const finalRiskLevel =
    finalAssessment?.finalRiskLevel;

  const allFindings = getCombinedFindings();

  // --------------------------------------------------
  // BEC Security Safeguard Detection
  // --------------------------------------------------

  const becSafeguardFinding = allFindings.find(
    (finding) =>
      typeof finding === "string" &&
      /safeguard.*(strong possible )?payment.?redirection|payment.?redirection.*safeguard/i.test(
        finding
      )
  );

  const hasBecSafeguard = Boolean(becSafeguardFinding);

  // Hide BEC safeguard finding from the ordinary findings list.
  // It is displayed separately in its own card.
  const combinedFindings = allFindings.filter(
    (finding) => finding !== becSafeguardFinding
  );

  const hasCombinedAssessment =
    aiStatus === "completed" &&
    finalAssessment &&
    Number.isFinite(Number(finalAssessment.finalScore));

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="min-h-screen overflow-hidden p-5 sm:p-8">
      <div className="mx-auto max-w-[1350px]">

        {/* Heading */}
        <div className="mb-8">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#D6A64D]" />
            <p className="text-[10px] font-semibold tracking-[0.25em] text-[#D6A64D]">
              PERSONAL SECURITY CENTER
            </p>
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#FFF7E9] sm:text-4xl">
            Security <span className="text-[#D6A64D]">Scan</span>
          </h1>

          <p className="mt-2 text-sm text-[#A99A83]">
            Analyze suspicious links, emails and messages.
          </p>
        </div>

        {/* Main layout */}
        <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">

          {/* Scan form */}
          <div className="relative rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#1D1912] to-[#100F0D] p-5 shadow-[0_15px_60px_rgba(0,0,0,0.25)] sm:p-8">

            <div className="absolute left-0 top-8 h-16 w-[2px] rounded-full bg-[#D6A64D] shadow-[0_0_12px_#D6A64D]" />

            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10 p-3">
                <ScanSearch size={23} className="text-[#E8B968]" />
              </div>

              <div>
                <h2 className="font-semibold text-[#FFF7E9]">
                  Start New Analysis
                </h2>
                <p className="mt-1 text-xs text-[#92836B]">
                  Select a target to inspect
                </p>
              </div>
            </div>

            {/* Scan types */}
            <div className="mt-7 grid grid-cols-3 gap-2 sm:gap-3">
              {scanTypes.map((item) => {
                const Icon = item.icon;
                const active = scanType === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScanType(item.id);
                      setScanResult(null);
                      setAgentRunId(null);
                      setAiStatus("idle");
                      setAiAnalysis(null);
                      setFinalAssessment(null);
                      setAiError("");
                      setError("");
                    }}
                    className={`group flex flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center text-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(214,166,77,0.12)] sm:p-4 ${
                      active
                        ? "border-[#D6A64D]/60 bg-[#D6A64D]/10 text-[#E8B968] shadow-[0_0_18px_rgba(214,166,77,0.08)]"
                        : "border-white/10 bg-black/20 text-[#A99A83] hover:border-[#D6A64D]/40 hover:text-[#E8B968]"
                    }`}
                  >
                    <Icon
                      size={21}
                      className="transition-transform duration-300 group-hover:scale-110"
                    />
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Form */}
            <form onSubmit={handleScan} className="mt-7">

              {scanType === "email" && (
                <div className="mb-5">
                  <label className="text-sm font-medium text-[#D8C8AE]">
                    Sender Email Address
                  </label>

                  <input
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    disabled={loading}
                    placeholder="example@company.com"
                    className="mt-3 w-full rounded-xl border border-[#D6A64D]/15 bg-[#0B0A08] p-4 text-sm text-white outline-none placeholder:text-[#665B4B] focus:border-[#D6A64D]/60 disabled:opacity-50"
                  />

                  <p className="mt-2 text-[10px] text-[#82745E]">
                    Optional: Enter the sender address for additional checks.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-[#D8C8AE]">
                  {scanType === "url"
                    ? "Website Address"
                    : scanType === "email"
                    ? "Email Content"
                    : "Message Content"}
                </label>

                <span className="text-[10px] tracking-wider text-[#82745E]">
                  MAX 10,000 CHARACTERS
                </span>
              </div>

              <textarea
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                required
                maxLength={10000}
                rows={5}
                disabled={loading}
                placeholder={
                  scanType === "url"
                    ? "https://example.com"
                    : scanType === "email"
                    ? "Paste suspicious email content here..."
                    : "Paste suspicious message here..."
                }
                className="mt-3 w-full resize-none rounded-xl border border-[#D6A64D]/15 bg-[#0B0A08] p-4 text-sm text-white outline-none transition-all duration-300 placeholder:text-[#665B4B] focus:border-[#D6A64D]/60 focus:shadow-[0_0_20px_rgba(214,166,77,0.08)] disabled:opacity-50"
              />

              <div className="mt-2 flex justify-between text-[10px] text-[#756A58]">
                <span>Analysis is performed on submitted content.</span>
                <span>{scanInput.length}/10000</span>
              </div>

              {scanType === "email" && (
                <div className="mt-5">
                  <label className="text-sm font-medium text-[#D8C8AE]">
                    Email Headers
                    <span className="ml-2 text-[10px] text-[#A58A5D]">
                      OPTIONAL
                    </span>
                  </label>

                  <textarea
                    value={emailHeaders}
                    onChange={(e) => setEmailHeaders(e.target.value)}
                    rows={4}
                    maxLength={50000}
                    disabled={loading}
                    placeholder="Paste original email headers here..."
                    className="mt-3 w-full resize-y rounded-xl border border-[#D6A64D]/15 bg-[#0B0A08] p-4 text-xs leading-6 text-white outline-none placeholder:text-[#665B4B] focus:border-[#D6A64D]/60 disabled:opacity-50"
                  />

                  <p className="mt-2 text-[10px] leading-5 text-[#82745E]">
                    Original headers can provide SPF, DKIM and DMARC results.
                    Pasted header results are not independently verified.
                  </p>
                </div>
              )}

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-300">
                  <AlertTriangle size={16} className="shrink-0" />
                  {error}
                </div>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#D6A64D]/30 bg-[#D6A64D]/5 px-5 py-4 text-sm font-semibold text-[#E8B968] transition-all duration-300 hover:border-[#D6A64D]/60 hover:bg-[#D6A64D]/10 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  <Trash2 size={17} />
                  Clear
                </button>

                <button
                  type="submit"
                  disabled={loading || !scanInput.trim()}
                  className="group relative flex flex-1 items-center justify-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#B98A3E] to-[#E8B968] px-6 py-4 text-sm font-bold text-[#17120A] shadow-[0_5px_25px_rgba(214,166,77,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(214,166,77,0.3)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="absolute inset-0 -translate-x-full bg-white/20 transition-transform duration-700 group-hover:translate-x-full" />

                  {loading ? (
                    <>
                      <LoaderCircle size={19} className="animate-spin" />
                      Analyzing Content...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={19} />
                      Start Security Scan
                      <ArrowUpRight size={17} />
                    </>
                  )}
                </button>
              </div>
            </form>

            <p className="mt-4 text-center text-[10px] leading-5 text-[#82745E]">
              Rule-based analysis • AI verification • Results are indicators, not a guarantee that content is safe.
            </p>
          </div>

          {/* Right side globe */}
          <div className="flex flex-col items-center justify-center py-4">
            <SecurityGlobe />

            <div className="mt-2 text-center">
              <p className="text-xs font-semibold tracking-[0.25em] text-[#E8B968]">
                THREAT INTELLIGENCE
              </p>

              <p className="mt-2 max-w-xs text-xs leading-6 text-[#92836B]">
                Visualizing a connected digital world through continuous security monitoring.
              </p>
            </div>

            <div className="mt-7 grid w-full max-w-sm grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D6A64D]/15 bg-[#15120D]/70 p-4 transition hover:border-[#D6A64D]/40">
                <Activity size={18} className="text-[#E8B968]" />
                <p className="mt-3 text-[10px] tracking-widest text-[#897B64]">
                  SCAN ENGINE
                </p>
                <p className="mt-1 text-sm font-semibold text-[#E8B968]">
                  Available
                </p>
              </div>

              <div className="rounded-xl border border-[#D6A64D]/15 bg-[#15120D]/70 p-4 transition hover:border-[#D6A64D]/40">
                <Globe2 size={18} className="text-[#E8B968]" />
                <p className="mt-3 text-[10px] tracking-widest text-[#897B64]">
                  NETWORK
                </p>
                <p className="mt-1 text-sm font-semibold text-[#E8B968]">
                  Connected
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Scan results */}
        {scanResult && (
          <div
            ref={resultRef}
            className="mt-8 scroll-mt-6 animate-[fadeIn_0.5s_ease-out] rounded-2xl border border-[#D6A64D]/20 bg-[#15130F] p-5 sm:p-7"
          >

            {/* Result heading */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {aiStatus === "completed" ? (
                  <CheckCircle2 size={23} className="text-emerald-400" />
                ) : aiStatus === "failed" || aiStatus === "unavailable" ? (
                  <AlertTriangle size={23} className="text-orange-400" />
                ) : (
                  <Clock3 size={23} className="text-[#D6A64D]" />
                )}

                <div>
                  <h2 className="font-semibold text-[#FFF7E9]">
                    {hasCombinedAssessment
                      ? "AI Verified Security Assessment"
                      : "Initial Security Scan Results"}
                  </h2>

                  <p className="mt-1 text-xs text-[#92836B]">
                    {hasCombinedAssessment
                      ? "Rule-based and AI analysis successfully combined."
                      : "Initial rule-based assessment. Final AI assessment is not available yet."}
                  </p>
                </div>
              </div>

              {hasCombinedAssessment ? (
                <span
                  className={`rounded-full border px-4 py-2 text-xs font-bold uppercase ${getRiskColor(finalRiskLevel)}`}
                >
                  Final: {finalRiskLevel} Risk
                </span>
              ) : (
                <span
                  className={`rounded-full border px-4 py-2 text-xs font-bold uppercase ${getRiskColor(scanResult.risk_level)}`}
                >
                  Initial: {scanResult.risk_level} Risk
                </span>
              )}
            </div>

            {/* AI status */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6A64D]/15 bg-black/20 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/10 p-2">
                  <BrainCircuit size={20} className="text-[#E8B968]" />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#FFF7E9]">
                    {getAgentLabel()}
                  </p>
                  <p className="mt-1 text-[10px] text-[#92836B]">
                    {getStatusLabel()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isAiProcessing ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin text-[#E8B968]" />
                    <span className="text-xs text-[#E8B968]">
                      Processing...
                    </span>
                  </>
                ) : aiStatus === "completed" ? (
                  <>
                    <CheckCircle2 size={15} className="text-emerald-400" />
                    <span className="text-xs text-emerald-400">
                      Analysis Complete
                    </span>
                  </>
                ) : aiStatus === "failed" || aiStatus === "unavailable" ? (
                  <>
                    <XCircle size={15} className="text-red-400" />
                    <span className="text-xs text-red-400">
                      AI Not Completed
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-[#92836B]">
                    Waiting for agent
                  </span>
                )}
              </div>
            </div>

            {aiError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-orange-400/20 bg-orange-400/5 p-3 text-xs text-orange-300">
                <AlertTriangle size={16} className="shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {/* Initial and final score cards */}
            {hasCombinedAssessment ? (
              <>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                  <div className="rounded-xl border border-[#D6A64D]/15 bg-black/20 p-4">
                    <p className="text-xs text-[#92836B]">
                      Rule-Based Risk Score
                    </p>
                    <p className="mt-2 text-3xl font-bold text-[#E8B968]">
                      {ruleBasedScore}
                      <span className="text-sm text-[#92836B]"> / 100</span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D6A64D]/15 bg-black/20 p-4">
                    <p className="text-xs text-[#92836B]">
                      AI Risk Score
                    </p>
                    <p className="mt-2 text-3xl font-bold text-[#E8B968]">
                      {aiScore ?? "N/A"}
                      <span className="text-sm text-[#92836B]">
                        {aiScore !== undefined && aiScore !== null ? " / 100" : ""}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D6A64D]/15 bg-black/20 p-4">
                    <p className="text-xs text-[#92836B]">
                      AI Confidence
                    </p>
                    <p className="mt-2 text-3xl font-bold text-[#E8B968]">
                      {aiConfidence ?? "N/A"}
                      <span className="text-sm text-[#92836B]">
                        {aiConfidence !== undefined && aiConfidence !== null ? "%" : ""}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#D6A64D]/30 bg-[#D6A64D]/5 p-4">
                    <p className="text-xs text-[#92836B]">
                      Combined Final Risk Score
                    </p>
                    <p className="mt-2 text-3xl font-bold text-[#F5CD7C]">
                      {finalScore}
                      <span className="text-sm text-[#92836B]"> / 100</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex justify-between text-xs">
                    <span className="text-[#92836B]">
                      Combined Risk Level
                    </span>
                    <span className="font-semibold uppercase text-[#E8B968]">
                      {finalRiskLevel}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B98A3E] to-[#E8B968] transition-all duration-700"
                      style={{
                        width: `${Math.max(0, Math.min(100, Number(finalScore)))}%`,
                      }}
                    />
                  </div>
                </div>

                {finalAssessment.reviewRequired && (
                  <div className="mt-5 flex items-start gap-2 rounded-xl border border-orange-400/20 bg-orange-400/5 p-4 text-xs leading-5 text-orange-300">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    This scan requires additional security review.
                  </div>
                )}

                <div className="mt-5 text-[10px] text-[#82745E]">
                  Scoring method: {finalAssessment.scoringMethod || "Combined rule-based and AI assessment"}
                  {" "}• Rule-based weight: {finalAssessment.ruleBasedWeight ?? 45}%
                  {" "}• AI weight: {finalAssessment.aiWeight ?? 55}%
                  {" "}• AI used: {finalAssessment.aiUsed ? "Yes" : "No"}
                </div>
              </>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2">

                <div>
                  <p className="text-xs text-[#92836B]">
                    Initial Rule-Based Risk Score
                  </p>

                  <p className="mt-2 text-4xl font-bold text-[#E8B968]">
                    {initialScore}
                    <span className="text-base text-[#92836B]"> / 100</span>
                  </p>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B98A3E] to-[#E8B968] transition-all duration-700"
                      style={{
                        width: `${Math.max(0, Math.min(100, initialScore))}%`,
                      }}
                    />
                  </div>

                  <p className="mt-3 text-[10px] leading-5 text-[#92836B]">
                    This is the initial rule-based score, not the combined final assessment.
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#92836B]">
                    Initial Rule-Based Findings
                  </p>

                  <div className="mt-3 space-y-2">
                    {Array.isArray(scanResult.findings) &&
                    scanResult.findings.length > 0 ? (
                      scanResult.findings.map((finding, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-2 text-xs leading-5 text-[#D8C8AE]"
                        >
                          <AlertTriangle
                            size={15}
                            className="mt-0.5 shrink-0 text-[#E8B968]"
                          />
                          {finding}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-emerald-400">
                        No suspicious patterns were detected by these rules.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* BEC Security Safeguard */}
            {hasBecSafeguard && (
              <div className="mt-7 rounded-xl border border-orange-400/30 bg-orange-400/5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg border border-orange-400/20 bg-orange-400/10 p-2">
                      <AlertTriangle
                        size={21}
                        className="text-orange-400"
                      />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-orange-300">
                        BEC Security Safeguard
                      </h3>

                      <p className="mt-1 text-[10px] uppercase tracking-wider text-orange-400">
                        Strong Payment-Redirection Pattern Detected
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full border border-orange-400/30 bg-orange-400/10 px-3 py-1 text-[10px] font-bold uppercase text-orange-300">
                    Detected
                  </span>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    "New or changed bank details",
                    "Instructions to ignore old details",
                    "Urgent payment pressure",
                  ].map((indicator, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2 rounded-lg border border-orange-400/15 bg-black/20 p-3"
                    >
                      <CheckCircle2
                        size={15}
                        className="mt-0.5 shrink-0 text-orange-400"
                      />

                      <p className="text-xs leading-5 text-[#D8C8AE]">
                        {indicator}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-lg border border-orange-400/10 bg-black/20 p-3">
                  <p className="text-xs font-semibold text-orange-200">
                    Recommended Security Action
                  </p>

                  <p className="mt-2 text-xs leading-5 text-[#D8C8AE]">
                    Do not transfer funds to new bank details until independently verified through a previously known and trusted supplier contact method.
                  </p>
                </div>

                <p className="mt-3 text-[10px] leading-5 text-[#92836B]">
                  Application-level safeguard. This indicator does not independently change the AI score or combined risk score.
                </p>
              </div>
            )}

            {/* Combined findings */}
            {aiStatus === "completed" && aiAnalysis && (
              <>
                <div className="mt-7 border-t border-white/10 pt-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#E8B968]">
                    <ShieldCheck size={17} />
                    Combined Security Findings
                  </h3>

                  <div className="mt-4 space-y-3">
                    {combinedFindings.length > 0 ? (
                      combinedFindings.map((finding, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-3 rounded-lg border border-[#D6A64D]/10 bg-black/20 p-3"
                        >
                          <AlertTriangle
                            size={16}
                            className="mt-0.5 shrink-0 text-[#E8B968]"
                          />
                          <p className="text-xs leading-5 text-[#D8C8AE]">
                            {finding}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-emerald-400">
                        No findings were reported by the rule-based or AI analysis.
                      </p>
                    )}
                  </div>
                </div>

                {/* AI recommendations */}
                <div className="mt-7 border-t border-white/10 pt-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#E8B968]">
                    <BrainCircuit size={17} />
                    AI Security Recommendations
                  </h3>

                  <div className="mt-4 space-y-3">
                    {Array.isArray(aiAnalysis.recommendations) &&
                    aiAnalysis.recommendations.length > 0 ? (
                      aiAnalysis.recommendations.map((recommendation, index) => (
                        <div
                          key={index}
                          className="flex items-start gap-3 rounded-lg border border-[#D6A64D]/10 bg-black/20 p-3"
                        >
                          <CheckCircle2
                            size={16}
                            className="mt-0.5 shrink-0 text-[#D6A64D]"
                          />
                          <p className="text-xs leading-5 text-[#D8C8AE]">
                            {recommendation}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[#92836B]">
                        No additional recommendations were provided.
                      </p>
                    )}
                  </div>
                </div>

                {aiAnalysis.summary && (
                  <div className="mt-6 rounded-xl border border-[#D6A64D]/15 bg-[#D6A64D]/5 p-4">
                    <p className="text-xs font-semibold text-[#E8B968]">
                      AI Analysis Summary
                    </p>
                    <p className="mt-2 text-xs leading-6 text-[#D8C8AE]">
                      {aiAnalysis.summary}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Email authentication results */}
            {scanResult.headerAnalysis && (
              <div className="mt-6 border-t border-white/10 pt-5">
                <h3 className="text-sm font-semibold text-[#E8B968]">
                  Email Authentication Results
                </h3>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  {Object.entries(
                    scanResult.headerAnalysis.authentication || {}
                  ).map(([name, status]) => (
                    <div
                      key={name}
                      className="rounded-xl border border-[#D6A64D]/15 bg-black/20 p-3"
                    >
                      <p className="text-[10px] uppercase text-[#92836B]">
                        {name}
                      </p>
                      <p className="mt-2 break-words text-xs font-bold uppercase text-[#E8B968]">
                        {String(status).replaceAll("_", " ")}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-[10px] leading-5 text-[#82745E]">
                  These are results reported in the supplied headers, not independently verified authentication checks.
                </p>
              </div>
            )}

            {/* AI execution information */}
            {aiStatus === "completed" && aiAnalysis && (
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-[10px] text-[#82745E]">
                {aiAnalysis.model && (
                  <span>AI Model: {aiAnalysis.model}</span>
                )}

                {aiAnalysis.executionTimeMs && (
                  <span>
                    Execution Time: {(
                      aiAnalysis.executionTimeMs / 1000
                    ).toFixed(2)}s
                  </span>
                )}
              </div>
            )}

            <p className="mt-6 border-t border-white/10 pt-4 text-[10px] text-[#82745E]">
              Scan ID: {scanResult.id}
              {agentRunId && (
                <span className="ml-4">
                  AI Run ID: {agentRunId}
                </span>
              )}
            </p>

            {aiStatus === "failed" && (
              <div className="mt-4 flex items-center gap-2 text-[10px] text-[#92836B]">
                <RefreshCw size={13} />
                You can retain this initial result. AI assessment was not completed.
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}

export default SecurityScan;
