
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Activity,
  Network,
  Bug,
  Fingerprint,
  Plus,
  Copy,
  Check,
  Trash2,
  ChevronRight,
  User,
  Cpu,
  MessageSquare,
  LoaderCircle,
  AlertTriangle,
  Lightbulb,
  ClipboardList,
  RefreshCw,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api";

const suggestedPrompts = [
  {
    title: "Investigate security alert",
    description: "Analyze alert evidence and severity",
    icon: ShieldAlert,
    topic: "alert_investigation",
    prompt:
      "Help me investigate a security alert. Explain the evidence I should collect, how to assess its severity, and the next investigation steps.",
  },
  {
    title: "Analyze phishing activity",
    description: "Investigate suspicious emails and messages",
    icon: Bug,
    topic: "phishing_investigation",
    prompt:
      "Help me investigate a suspected phishing attack. Explain the indicators, evidence, risk assessment, and response steps.",
  },
  {
    title: "Threat intelligence",
    description: "Understand suspicious indicators",
    icon: Network,
    topic: "threat_intelligence",
    prompt:
      "Explain how a SOC analyst should investigate suspicious IP addresses, domains, URLs, and other threat indicators.",
  },
  {
    title: "Incident response",
    description: "Get containment and recovery guidance",
    icon: Fingerprint,
    topic: "incident_response",
    prompt:
      "Give me a structured incident response workflow, including triage, containment, investigation, recovery, and lessons learned.",
  },
  {
    title: "Analyze security logs",
    description: "Find suspicious activity in logs",
    icon: ClipboardList,
    topic: "log_analysis",
    prompt:
      "Explain how to investigate suspicious activity in security logs and identify possible attack patterns.",
  },
  {
    title: "SOC recommendations",
    description: "Improve security operations",
    icon: Lightbulb,
    topic: "soc_recommendations",
    prompt:
      "Recommend practical improvements for SOC monitoring, threat detection, alert triage, and incident response.",
  },
];

// ==========================================
// API HELPER
// ==========================================

const getToken = () => localStorage.getItem("sentinelai_token");

async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  if (!token) {
    throw new Error(
      "SOC login is not connected yet. Please connect an authorized SOC session."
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
    throw new Error("Your SOC session is invalid or expired.");
  }

  if (response.status === 403) {
    throw new Error("Only authorized SOC team members can use this assistant.");
  }

  if (!response.ok) {
    throw new Error(
      typeof result === "object"
        ? result.message || "AI request failed."
        : result || "AI request failed."
    );
  }

  return result;
}

// ==========================================
// HELPERS
// ==========================================

function parseJSON(value) {
  if (!value) return {};

  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function getRunFromResponse(result) {
  return result?.run || result?.data?.run || result?.data || result;
}

function getAIResult(run) {
  return parseJSON(
    run?.task_result ||
    run?.taskResult ||
    run?.result ||
    run?.output
  );
}

function getTopic(message) {
  const query = message.toLowerCase();

  if (query.includes("phishing") || query.includes("email")) {
    return "phishing_investigation";
  }

  if (
    query.includes("incident") ||
    query.includes("containment") ||
    query.includes("recovery")
  ) {
    return "incident_response";
  }

  if (
    query.includes("log") ||
    query.includes("event") ||
    query.includes("login")
  ) {
    return "log_analysis";
  }

  if (
    query.includes("ip") ||
    query.includes("domain") ||
    query.includes("indicator") ||
    query.includes("threat intelligence")
  ) {
    return "threat_intelligence";
  }

  if (
    query.includes("alert") ||
    query.includes("severity") ||
    query.includes("investigate")
  ) {
    return "alert_investigation";
  }

  return "soc_assistance";
}

function getRiskColor(risk) {
  const value = String(risk || "").toLowerCase();

  if (value === "critical") return "text-red-400";
  if (value === "high") return "text-orange-400";
  if (value === "medium") return "text-amber-400";
  if (value === "low" || value === "safe") return "text-emerald-400";

  return "text-[#A69680]";
}

function formatStatus(status) {
  if (!status) return "Unknown";

  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(run) {
  return (
    run?.error_message ||
    run?.errorMessage ||
    "The AI agent could not complete this task."
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // ----------------------------------------
  // AUTO SCROLL
  // ----------------------------------------

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  // ----------------------------------------
  // POLL PENDING AI RUNS
  // ----------------------------------------

  useEffect(() => {
    const pendingMessages = messages.filter(
      (message) =>
        message.role === "assistant" &&
        message.status === "pending" &&
        message.runId
    );

    if (!pendingMessages.length) return;

    let cancelled = false;
    let timer;

    const checkRuns = async () => {
      for (const message of pendingMessages) {
        if (cancelled) return;

        try {
          const result = await apiRequest(
            `/agents/runs/${message.runId}`
          );

          const run = getRunFromResponse(result);
          const status = String(run?.status || "").toLowerCase();

          if (status === "completed") {
            const analysis = getAIResult(run);

            setMessages((previous) =>
              previous.map((item) =>
                item.id === message.id
                  ? {
                      ...item,
                      status: "completed",
                      analysis,
                      content:
                        analysis.summary ||
                        "AI analysis completed.",
                    }
                  : item
              )
            );
          } else if (status === "failed") {
            setMessages((previous) =>
              previous.map((item) =>
                item.id === message.id
                  ? {
                      ...item,
                      status: "failed",
                      content: getErrorMessage(run),
                    }
                  : item
              )
            );
          }
        } catch (err) {
          if (
            err.message.includes("session") ||
            err.message.includes("authorized") ||
            err.message.includes("login")
          ) {
            setError(err.message);
            return;
          }

          // Temporary polling errors do not remove the queued task.
        }
      }

      if (!cancelled) {
        timer = window.setTimeout(checkRuns, 3000);
      }
    };

    timer = window.setTimeout(checkRuns, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [messages]);

  // ----------------------------------------
  // SEND MESSAGE TO REAL AI AGENT
  // ----------------------------------------

  const sendMessage = async (customMessage) => {
    const text = (customMessage || input).trim();

    if (!text || isSubmitting) return;

    if (text.length > 3000) {
      setError("Please keep your question under 3000 characters.");
      return;
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const assistantMessage = {
      id: `assistant-${Date.now()}`,
      role: "assistant",
      content: "Submitting your request to the SOC AI agent...",
      status: "submitting",
      createdAt: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      userMessage,
      assistantMessage,
    ]);

    setInput("");
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const topic = getTopic(text);

      const result = await apiRequest(
        "/agents/soc-assistant/run",
        {
          method: "POST",
          body: JSON.stringify({
            taskType: "soc_assistance",
            taskInput: {
              question: text,
              topic,
              severity: "not_provided",
              context:
                "You are assisting an authorized SentinelAI SOC team member. Focus on SOC operations, alert triage, evidence-based threat investigation, phishing analysis, security log analysis, incident response, containment, recovery, escalation, and defensive recommendations. Clearly distinguish confirmed evidence from assumptions. Never invent scan results, alert records, IP reputation, logs, or actions. If evidence is missing, ask for it. Provide practical and prioritized guidance. Do not claim that you performed a live scan or changed a system unless the supplied data confirms it.",
            },
          }),
        }
      );

      const run = getRunFromResponse(result);

      if (!run?.id) {
        throw new Error(
          "The backend did not return an AI task ID. Please check the SOC Assistant API response."
        );
      }

      setMessages((previous) =>
        previous.map((item) =>
          item.id === assistantMessage.id
            ? {
                ...item,
                runId: run.id,
                status: run.status || "pending",
                content:
                  "Your request has been added to the AI processing queue. Waiting for the SOC Assistant analysis...",
              }
            : item
        )
      );

      setNotice("Your question has been submitted to the SOC AI agent.");
    } catch (err) {
      setMessages((previous) =>
        previous.map((item) =>
          item.id === assistantMessage.id
            ? {
                ...item,
                status: "failed",
                content: err.message,
              }
            : item
        )
      );

      setError(err.message);
    } finally {
      setIsSubmitting(false);
      inputRef.current?.focus();
    }
  };

  // ----------------------------------------
  // CLEAR CHAT
  // ----------------------------------------

  const clearChat = () => {
    setMessages([]);
    setInput("");
    setError("");
    setNotice("");
  };

  // ----------------------------------------
  // COPY MESSAGE
  // ----------------------------------------

  const copyMessage = async (message) => {
    const analysis = message.analysis || {};

    const content = [
      analysis.summary || message.content,
      "",
      "Risk Level: " + (analysis.riskLevel || "Not provided"),
      "",
      "Findings:",
      ...(analysis.findings || []).map((item) =>
        typeof item === "string" ? item : JSON.stringify(item)
      ),
      "",
      "Recommendations:",
      ...(analysis.recommendations || []).map((item) =>
        typeof item === "string" ? item : JSON.stringify(item)
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError("Unable to copy this message.");
    }
  };

  // ----------------------------------------
  // ENTER TO SEND
  // ----------------------------------------

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  // ----------------------------------------
  // RENDER
  // ----------------------------------------

  return (
    <div className="min-h-screen pb-10 text-[#F4EBDD]">

      <style>{`
        @keyframes aiEntrance {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes aiFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }

        @keyframes aiOrbit {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes typingDot {
          0%, 60%, 100% { transform: translateY(0); opacity: .4; }
          30% { transform: translateY(-5px); opacity: 1; }
        }

        .ai-entrance {
          animation: aiEntrance .5s ease both;
        }

        .ai-float {
          animation: aiFloat 5s ease-in-out infinite;
        }

        .ai-orbit {
          animation: aiOrbit 14s linear infinite;
        }

        .typing-dot {
          animation: typingDot 1s infinite;
        }

        .typing-dot:nth-child(2) { animation-delay: .15s; }
        .typing-dot:nth-child(3) { animation-delay: .3s; }

        .ai-scroll::-webkit-scrollbar {
          width: 5px;
        }

        .ai-scroll::-webkit-scrollbar-thumb {
          background: #80653b;
          border-radius: 10px;
        }

        @media (prefers-reduced-motion: reduce) {
          .ai-entrance, .ai-float, .ai-orbit, .typing-dot {
            animation: none !important;
          }
        }
      `}</style>

      {/* HEADER */}

      <section className="relative overflow-hidden rounded-2xl border border-[#665137]/40 bg-[#29231C] p-6 lg:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#D4A64F]/10 blur-[90px]" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#AFC58A] animate-pulse" />
              <span className="text-xs font-semibold uppercase tracking-[2px] text-[#AFC58A]">
                SOC Intelligence Assistant
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              AI Security Assistant
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#A69680]">
              AI-powered assistance for SOC analysts, threat investigation,
              alert triage and incident response.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#AFC58A]/30 bg-[#AFC58A]/10 px-4 py-3">
              <Activity size={16} className="text-[#AFC58A]" />
              <span className="text-xs font-semibold text-[#AFC58A]">
                SOC AI AGENT
              </span>
            </div>

            <button
              onClick={clearChat}
              disabled={messages.length === 0}
              className="flex items-center gap-2 rounded-xl border border-[#665137]/50 px-4 py-3 text-sm font-semibold text-[#C8BBA8] transition hover:border-[#D98B70]/50 hover:bg-[#D98B70]/10 disabled:opacity-40"
            >
              <Trash2 size={15} />
              Clear Chat
            </button>
          </div>
        </div>
      </section>

      {/* STATUS CARDS */}

      <section className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        {[
          {
            title: "AI Agent",
            value: "SOC Assistant",
            detail: "Existing SentinelAI agent",
            icon: Bot,
            color: "#D4A64F",
          },
          {
            title: "Investigation",
            value: "SOC Workflows",
            detail: "Threats, alerts and incidents",
            icon: Shield,
            color: "#AFC58A",
          },
          {
            title: "Chat Messages",
            value: String(messages.length),
            detail: "Current conversation",
            icon: MessageSquare,
            color: "#D98B70",
          },
        ].map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="group relative overflow-hidden rounded-2xl border border-[#665137]/40 bg-[#29231C] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#D4A64F]/50"
              style={{
                animation: "aiEntrance .5s ease both",
                animationDelay: `${index * 100}ms`,
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A69680]">
                    {item.title}
                  </p>

                  <h3
                    className="mt-3 text-xl font-bold"
                    style={{ color: item.color }}
                  >
                    {item.value}
                  </h3>
                </div>

                <div
                  className="rounded-xl border p-3"
                  style={{
                    color: item.color,
                    borderColor: `${item.color}45`,
                    backgroundColor: `${item.color}12`,
                  }}
                >
                  <Icon size={22} />
                </div>
              </div>

              <p className="mt-5 border-t border-[#665137]/30 pt-4 text-xs text-[#8F806C]">
                {item.detail}
              </p>
            </div>
          );
        })}
      </section>

      {/* ERRORS */}

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-red-300">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold">SOC Assistant Error</p>
            <p className="mt-1 text-xs leading-5">{error}</p>
          </div>

          <button onClick={() => setError("")}>
            <Plus size={17} className="rotate-45" />
          </button>
        </div>
      )}

      {notice && (
        <div className="mt-4 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      {/* MAIN AREA */}

      <section className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-4">

        {/* CHAT */}

        <div className="flex min-h-[690px] flex-col overflow-hidden rounded-2xl border border-[#665137]/40 bg-[#29231C] xl:col-span-3">

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#665137]/35 bg-[#30271F] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4A64F]/35 bg-[#D4A64F]/10 text-[#D4A64F]">
                <Bot size={23} />
              </div>

              <div>
                <h2 className="font-semibold">Sentinel SOC Assistant</h2>
                <p className="mt-1 text-[10px] text-[#AFC58A]">
                  Connected to the existing SOC AI agent
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-[#665137]/40 bg-[#211C17] px-3 py-2">
              <Cpu size={13} className="text-[#D4A64F]" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A69680]">
                AI Processing Queue
              </span>
            </div>
          </div>

          {/* MESSAGES */}

          <div className="ai-scroll flex-1 space-y-6 overflow-y-auto p-5 lg:p-6">

            {messages.length === 0 && (
              <div className="flex min-h-[490px] flex-col items-center justify-center text-center">

                <div className="ai-float relative mb-7 flex h-28 w-28 items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-[#D4A64F]/20" />
                  <div className="ai-orbit absolute inset-[-10px] rounded-full border border-dashed border-[#D4A64F]/35" />
                  <div className="absolute inset-3 rounded-full border border-[#D4A64F]/30 bg-[#D4A64F]/[0.05]" />

                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D4A64F]/50 bg-[#D4A64F]/10 text-[#D4A64F]">
                    <Bot size={34} />
                  </div>
                </div>

                <span className="text-[10px] font-semibold uppercase tracking-[2px] text-[#D4A64F]">
                  SentinelAI SOC Operations
                </span>

                <h2 className="mt-3 text-2xl font-bold">
                  How can I assist your SOC team?
                </h2>

                <p className="mt-3 max-w-md text-sm leading-6 text-[#A69680]">
                  Ask the AI agent to help investigate alerts, analyze
                  threats, understand logs and prepare incident response steps.
                </p>

                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {[
                    "Alert Investigation",
                    "Threat Intelligence",
                    "Phishing",
                    "Incident Response",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#665137]/40 bg-[#211C17] px-3 py-2 text-[10px] text-[#C8BBA8]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => {
              const isUser = message.role === "user";
              const analysis = message.analysis || {};

              return (
                <div
                  key={message.id}
                  className={`ai-entrance flex items-start gap-3 ${
                    isUser ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                      isUser
                        ? "border-[#D98B70]/30 bg-[#D98B70]/10 text-[#D98B70]"
                        : "border-[#D4A64F]/30 bg-[#D4A64F]/10 text-[#D4A64F]"
                    }`}
                  >
                    {isUser ? <User size={18} /> : <Bot size={19} />}
                  </div>

                  <div
                    className={`max-w-[90%] rounded-2xl border p-4 ${
                      isUser
                        ? "border-[#D98B70]/25 bg-[#D98B70]/[0.08]"
                        : "border-[#665137]/40 bg-[#211C17]"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-5">
                      <div>
                        <span
                          className={`text-xs font-semibold ${
                            isUser ? "text-[#D98B70]" : "text-[#D4A64F]"
                          }`}
                        >
                          {isUser ? "SOC Analyst" : "Sentinel SOC Assistant"}
                        </span>

                        {!isUser && message.status && (
                          <span className="ml-2 text-[10px] text-[#8F806C]">
                            · {formatStatus(message.status)}
                          </span>
                        )}
                      </div>

                      {!isUser && (
                        <button
                          onClick={() => copyMessage(message)}
                          className="text-[#8F806C] hover:text-[#D4A64F]"
                          title="Copy response"
                        >
                          {copiedId === message.id ? (
                            <Check size={14} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      )}
                    </div>

                    <p className="whitespace-pre-line text-sm leading-7 text-[#D8CBB9]">
                      {message.content}
                    </p>

                    {/* PROCESSING */}

                    {(message.status === "pending" ||
                      message.status === "running" ||
                      message.status === "submitting") && (
                      <div className="mt-4 flex items-center gap-2 text-xs text-amber-300">
                        <LoaderCircle size={15} className="animate-spin" />
                        AI agent is processing your request...
                      </div>
                    )}

                    {/* FAILED */}

                    {message.status === "failed" && (
                      <div className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-xs text-red-300">
                        <AlertTriangle size={14} className="inline mr-2" />
                        This AI task failed. You can submit the question again.
                      </div>
                    )}

                    {/* COMPLETED AI RESULT */}

                    {message.status === "completed" && (
                      <div className="mt-5 space-y-4">

                        <div className="rounded-xl border border-[#D4A64F]/20 bg-[#D4A64F]/[0.05] p-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[10px] uppercase tracking-wider text-[#A69680]">
                              AI Risk Assessment
                            </span>

                            <span className={`text-xs font-bold uppercase ${getRiskColor(analysis.riskLevel)}`}>
                              {analysis.riskLevel || "Not provided"}
                            </span>
                          </div>
                        </div>

                        {Array.isArray(analysis.findings) &&
                          analysis.findings.length > 0 && (
                            <div>
                              <h4 className="mb-3 flex items-center gap-2 text-xs font-bold text-orange-300">
                                <ShieldAlert size={15} />
                                Investigation Findings
                              </h4>

                              <div className="space-y-2">
                                {analysis.findings.map((finding, index) => (
                                  <div
                                    key={index}
                                    className="rounded-lg border border-orange-400/10 bg-orange-400/[0.04] p-3 text-xs leading-6 text-[#C8BBA8]"
                                  >
                                    <span className="mr-2 text-orange-300">
                                      {index + 1}.
                                    </span>
                                    {typeof finding === "string"
                                      ? finding
                                      : finding?.description ||
                                        finding?.title ||
                                        JSON.stringify(finding)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                        {Array.isArray(analysis.recommendations) &&
                          analysis.recommendations.length > 0 && (
                            <div>
                              <h4 className="mb-3 flex items-center gap-2 text-xs font-bold text-emerald-300">
                                <Lightbulb size={15} />
                                SOC Recommendations
                              </h4>

                              <div className="space-y-2">
                                {analysis.recommendations.map((item, index) => (
                                  <div
                                    key={index}
                                    className="rounded-lg border border-emerald-400/10 bg-emerald-400/[0.04] p-3 text-xs leading-6 text-[#C8BBA8]"
                                  >
                                    <span className="mr-2 text-emerald-300">
                                      {index + 1}.
                                    </span>
                                    {typeof item === "string"
                                      ? item
                                      : item?.description ||
                                        item?.title ||
                                        JSON.stringify(item)}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                        <div className="border-t border-[#665137]/25 pt-3 text-[10px] text-[#8F806C]">
                          {analysis.model && (
                            <span>Model: {analysis.model} · </span>
                          )}
                          {analysis.executionTimeMs != null && (
                            <span>
                              Execution: {analysis.executionTimeMs} ms
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>

          {/* INPUT */}

          <div className="border-t border-[#665137]/35 bg-[#30271F] p-4 lg:p-5">
            <div className="rounded-xl border border-[#665137]/50 bg-[#211C17] p-3 transition focus-within:border-[#D4A64F]/70">

              <textarea
                ref={inputRef}
                rows={2}
                maxLength={3000}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask the SOC AI Assistant..."
                className="w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-[#F4EBDD] outline-none placeholder:text-[#756957]"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#665137]/25 pt-3">
                <span className="text-[10px] text-[#756957]">
                  Enter to send · Shift + Enter for new line · Max 3000 characters
                </span>

                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || isSubmitting}
                  className="flex items-center gap-2 rounded-xl border border-[#D4A64F]/40 bg-[#D4A64F] px-4 py-2.5 text-xs font-bold text-[#211C17] transition hover:bg-[#E5BC70] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSubmitting ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  Send to AI Agent
                </button>
              </div>
            </div>

            <p className="mt-3 text-center text-[10px] text-[#756957]">
              AI-generated guidance must be validated by the SOC analyst before taking action.
            </p>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}

        <div className="flex flex-col gap-6">

          {/* QUICK PROMPTS */}

          <div className="rounded-2xl border border-[#665137]/40 bg-[#29231C] p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#D4A64F]/30 bg-[#D4A64F]/10 p-2.5 text-[#D4A64F]">
                <Sparkles size={19} />
              </div>

              <div>
                <h3 className="font-semibold">SOC Quick Prompts</h3>
                <p className="mt-1 text-[10px] text-[#8F806C]">
                  Select an investigation task
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {suggestedPrompts.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.title}
                    onClick={() => sendMessage(item.prompt)}
                    disabled={isSubmitting}
                    className="group flex w-full items-center gap-3 rounded-xl border border-[#665137]/35 bg-[#211C17] p-3 text-left transition hover:-translate-y-1 hover:border-[#D4A64F]/50 hover:bg-[#30271F] disabled:opacity-40"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D4A64F]/20 bg-[#D4A64F]/10 text-[#D4A64F]">
                      <Icon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#E8DCC9] group-hover:text-[#D4A64F]">
                        {item.title}
                      </p>

                      <p className="mt-1 text-[10px] leading-4 text-[#8F806C]">
                        {item.description}
                      </p>
                    </div>

                    <ChevronRight
                      size={15}
                      className="shrink-0 text-[#756957] group-hover:text-[#D4A64F]"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* CAPABILITIES */}

          <div className="rounded-2xl border border-[#665137]/40 bg-[#29231C] p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#AFC58A]/30 bg-[#AFC58A]/10 p-2.5 text-[#AFC58A]">
                <Cpu size={19} />
              </div>

              <h3 className="font-semibold">SOC Capabilities</h3>
            </div>

            <div className="mt-6 space-y-4">
              {[
                "Alert Investigation",
                "Threat Intelligence",
                "Phishing Analysis",
                "Incident Response",
                "Security Log Analysis",
                "Risk Assessment",
                "Defensive Recommendations",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-xs text-[#C8BBA8]"
                >
                  <Shield size={15} className="text-[#AFC58A]" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* ANALYST GUIDANCE */}

          <div className="rounded-2xl border border-[#D4A64F]/25 bg-[#D4A64F]/[0.06] p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-[#D4A64F]/30 bg-[#D4A64F]/10 p-2 text-[#D4A64F]">
                <Lightbulb size={18} />
              </div>

              <h3 className="text-sm font-semibold text-[#E8C47C]">
                Analyst Guidance
              </h3>
            </div>

            <p className="mt-4 text-xs leading-6 text-[#A69680]">
              Provide relevant evidence, alert details, timestamps or log
              excerpts in your questions. The assistant will analyze the
              information supplied to it. It does not automatically inspect
              live systems.
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#665137]/30 pt-6">
        <p className="text-[10px] font-medium tracking-[2px] text-[#8F806C]">
          SENTINELAI · SOC INTELLIGENCE CENTER
        </p>

        <p className="text-xs text-[#756957]">
          Existing SOC Assistant Agent
        </p>
      </footer>
    </div>
  );
}
