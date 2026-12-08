
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  Clock3,
  Bot,
  BrainCircuit,
  Eye,
  Network,
  CheckCircle2,
  LockKeyhole,
  Siren,
  Radio,
  ArrowUpRight,
  ScanSearch,
  Zap,
  CircleAlert,
  LoaderCircle,
} from "lucide-react";

// --------------------------------------------------
// API CONFIGURATION
// --------------------------------------------------

const API_URL = "http://127.0.0.1:5000/api/soc/dashboard";

const EMPTY_DATA = {
  metrics: {},
  weeklyActivity: [],
  alertDistribution: [],
  recentAlerts: [],
  recentAgents: [],
};

const AGENT_INFO = {
  threat_detection: {
    name: "Threat Detection",
    detail: "Security threat analysis",
    icon: ShieldAlert,
  },
  phishing_detection: {
    name: "Phishing Detection",
    detail: "Email and phishing analysis",
    icon: Eye,
  },
  incident_response: {
    name: "Incident Response",
    detail: "Incident investigation",
    icon: Siren,
  },
  log_analysis: {
    name: "Log Analysis",
    detail: "Security log monitoring",
    icon: ScanSearch,
  },
  vulnerability_assessment: {
    name: "Vulnerability Assessment",
    detail: "Vulnerability analysis",
    icon: LockKeyhole,
  },
  soc_assistant: {
    name: "SOC Assistant",
    detail: "AI security assistance",
    icon: BrainCircuit,
  },
};

const ALERT_COLORS = {
  phishing: "#D9A85E",
  suspicious_url: "#B87961",
  suspicious_email: "#89976B",
  suspicious_message: "#A78B65",
  security_scan: "#8B8273",
};

const SEVERITY_STYLES = {
  critical: "text-[#F08E7B] bg-[#D87958]/10 border-[#D87958]/25",
  high: "text-[#E9B66C] bg-[#D6AD68]/10 border-[#D6AD68]/25",
  medium: "text-[#D9C17D] bg-[#C5A85F]/10 border-[#C5A85F]/25",
  low: "text-[#B9C99A] bg-[#89976B]/10 border-[#89976B]/25",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const numberFormat = (value) =>
  Number(value || 0).toLocaleString("en-US");

const getTimeAgo = (date) => {
  if (!date) return "Recently";

  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000
  );

  if (!Number.isFinite(seconds) || seconds < 0) {
    return "Recently";
  }

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;

  return `${Math.floor(seconds / 86400)} days ago`;
};

const readableName = (value = "") =>
  value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

// --------------------------------------------------
// COMMON GLASS CARD
// --------------------------------------------------

function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`
        relative min-w-0 overflow-hidden rounded-2xl
        border border-white/[0.10]
        bg-gradient-to-br from-[#302B25]/90
        via-[#211E1A]/95 to-[#171512]/95
        backdrop-blur-xl
        shadow-[0_10px_30px_rgba(0,0,0,0.28)]
        transition-all duration-300
        hover:border-[#D6AD68]/30
        ${className}
      `}
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-[#D6AD68]/[0.045] blur-3xl" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

// --------------------------------------------------
// SECTION HEADING
// --------------------------------------------------

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="text-base font-semibold text-[#F0E9DC]">
          {title}
        </h3>

        {subtitle && (
          <p className="mt-1.5 text-xs text-[#A99F8D]">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

// --------------------------------------------------
// ANIMATED NETWORK GLOBE
// --------------------------------------------------

function NetworkGlobe() {
  const nodes = [
    [105, 72],
    [163, 42],
    [222, 78],
    [257, 133],
    [220, 193],
    [157, 220],
    [94, 185],
    [65, 128],
    [157, 112],
    [192, 145],
    [117, 157],
    [198, 95],
  ];

  const connections = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [4, 5], [5, 6], [6, 7], [7, 0],
    [0, 8], [1, 8], [2, 11], [11, 8],
    [8, 9], [9, 4], [9, 5], [10, 6],
    [10, 8], [7, 10], [3, 9], [2, 9],
  ];

  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[330px] items-center justify-center">
      <div className="absolute inset-[12%] rounded-full bg-[#C99A4D]/15 blur-[60px] animate-pulse" />

      <div className="absolute inset-[7%] rounded-full border border-[#D6AD68]/20 animate-[spin_35s_linear_infinite]" />

      <div className="absolute inset-[1%] rounded-full border border-dashed border-[#D6AD68]/20 animate-[spin_55s_linear_infinite_reverse]" />

      <svg
        viewBox="0 0 320 270"
        className="relative z-10 h-full w-full drop-shadow-[0_0_18px_rgba(214,173,104,0.25)]"
        fill="none"
      >
        <defs>
          <radialGradient id="dashboardGlobeFill">
            <stop offset="0%" stopColor="#B78A45" stopOpacity="0.22" />
            <stop offset="75%" stopColor="#70552F" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#151411" stopOpacity="0.01" />
          </radialGradient>
        </defs>

        <circle
          cx="160"
          cy="132"
          r="105"
          fill="url(#dashboardGlobeFill)"
          stroke="#D6AD68"
          strokeOpacity="0.6"
        />

        <ellipse cx="160" cy="132" rx="49" ry="105" stroke="#D6AD68" strokeOpacity="0.35" />
        <ellipse cx="160" cy="132" rx="83" ry="105" stroke="#D6AD68" strokeOpacity="0.22" />
        <ellipse cx="160" cy="132" rx="105" ry="38" stroke="#D6AD68" strokeOpacity="0.3" />
        <ellipse cx="160" cy="132" rx="105" ry="72" stroke="#D6AD68" strokeOpacity="0.2" />

        {connections.map(([start, end], index) => (
          <line
            key={index}
            x1={nodes[start][0]}
            y1={nodes[start][1]}
            x2={nodes[end][0]}
            y2={nodes[end][1]}
            stroke="#D6AD68"
            strokeOpacity="0.55"
            strokeWidth="0.8"
          />
        ))}

        {nodes.map(([x, y], index) => (
          <g key={index}>
            <circle cx={x} cy={y} r="5" fill="#E5BB73" fillOpacity="0.15" />
            <circle cx={x} cy={y} r="2.5" fill="#E9C27E" />
          </g>
        ))}

        <circle cx="160" cy="132" r="4" fill="#F2D39A" />
        <circle
          cx="160"
          cy="132"
          r="12"
          stroke="#D6AD68"
          strokeOpacity="0.6"
          className="animate-ping"
        />
      </svg>

      <div className="absolute right-0 top-[18%] flex items-center gap-2 rounded-lg border border-[#D6AD68]/25 bg-[#171612]/90 px-3 py-2 shadow-lg">
        <span className="h-1.5 w-1.5 rounded-full bg-[#AFC58A] animate-pulse" />
        <span className="text-[9px] text-[#E2D3B7]">
          Security Network
        </span>
      </div>

      <div className="absolute bottom-[12%] left-0 flex items-center gap-2 rounded-lg border border-white/10 bg-[#171612]/90 px-3 py-2 shadow-lg">
        <Activity size={12} className="text-[#E9C27E]" />
        <span className="text-[9px] text-[#E2D3B7]">
          Live Monitoring
        </span>
      </div>
    </div>
  );
}

// --------------------------------------------------
// HERO SECTION
// --------------------------------------------------

function HeroSection({ updatedAt, loading, onRefresh }) {
  return (
    <GlassCard className="rounded-3xl">
      <div className="grid items-center gap-5 p-5 sm:p-7 lg:grid-cols-[1.1fr_0.9fr] lg:px-9">
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D6AD68]/30 bg-[#D6AD68]/10 px-3 py-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D6AD68]" />

            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#E3C48F]">
              AI Powered Security Operations
            </span>
          </div>

          <h1 className="text-3xl font-semibold leading-tight text-[#F4EDE1] sm:text-4xl xl:text-5xl">
            Your Security.
            <br />
            <span className="bg-gradient-to-r from-[#F1D69E] via-[#D6AD68] to-[#A98243] bg-clip-text text-transparent">
              Always Protected.
            </span>
          </h1>

          <p className="mt-4 max-w-md text-xs leading-6 text-[#B8AD9B] sm:text-sm">
            Organization-wide security monitoring, real-time threat
            visibility and AI-assisted incident response in one unified
            Security Operations Center.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#D6AD68]/30 bg-[#D6AD68]/10 px-4 py-2.5">
              <ShieldCheck size={15} className="text-[#E9C27E]" />
              <span className="text-[11px] font-semibold text-[#EAD7B3]">
                SOC Monitoring
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5">
              <Radio size={14} className="text-[#AFC58A]" />
              <span className="text-[11px] text-[#C9BEAC]">
                Auto Refresh Active
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-white/10 pt-5">
            <div>
              <p className="text-lg font-semibold text-[#F0D49C]">
                24/7
              </p>
              <p className="mt-1 text-[9px] text-[#9E9484]">
                Monitoring
              </p>
            </div>

            <div className="h-8 w-px bg-white/10" />

            <div>
              <p className="text-lg font-semibold text-[#F0D49C]">
                AI
              </p>
              <p className="mt-1 text-[9px] text-[#9E9484]">
                Intelligence
              </p>
            </div>

            <div className="h-8 w-px bg-white/10" />

            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F0D49C]">
                {updatedAt ? getTimeAgo(updatedAt) : "Waiting"}
              </p>
              <p className="mt-1 text-[9px] text-[#9E9484]">
                Last updated
              </p>
            </div>
          </div>

          <button
            onClick={onRefresh}
            disabled={loading}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#D6AD68]/30 bg-[#D6AD68]/10 px-4 py-2.5 text-[11px] font-semibold text-[#EAD7B3] transition hover:bg-[#D6AD68]/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh Dashboard
          </button>
        </div>

        <div className="mx-auto w-full max-w-[360px]">
          <NetworkGlobe />
        </div>
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// METRIC CARD
// --------------------------------------------------

function MetricCard({ title, value, description, icon: Icon, color, iconBg }) {
  return (
    <GlassCard className="min-h-[155px]">
      <div className="flex h-full min-h-[155px] flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-xs font-medium leading-5 text-[#D1C7B7]">
            {title}
          </p>

          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 ${iconBg} ${color}`}>
            <Icon size={19} />
          </div>
        </div>

        <div>
          <h3 className="break-all text-2xl font-bold tracking-tight text-[#F5EFE3] sm:text-[28px]">
            {numberFormat(value)}
          </h3>

          <p className="mt-3 border-t border-white/[0.10] pt-3 text-[10px] leading-4 text-[#A99F8D]">
            {description}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// SECURITY OVERVIEW CHART
// --------------------------------------------------

function SecurityOverview({ data }) {
  const maxValue = Math.max(
    1,
    ...data.flatMap((item) => [
      Number(item.scans || 0),
      Number(item.alerts || 0),
    ])
  );

  return (
    <GlassCard className="h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] p-5">
        <div>
          <h3 className="text-sm font-semibold text-[#F0E9DC]">
            Security Overview
          </h3>
          <p className="mt-1 text-[10px] text-[#A99F8D]">
            Real scan and alert activity
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-[9px] text-[#BFB5A3]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#D5AD68]" />
            Scans
          </span>

          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#8D9670]" />
            Alerts
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-4 flex justify-between text-[9px] text-[#897F70]">
          <span>Activity count</span>
          <span>Last 7 days</span>
        </div>

        <div className="relative flex h-[190px] items-end justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.018] px-2 pb-2 pt-4 sm:gap-3 sm:px-3">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-3 pb-8 pt-4">
            {[1, 2, 3, 4].map((line) => (
              <div
                key={line}
                className="w-full border-t border-dashed border-white/[0.08]"
              />
            ))}
          </div>

          {data.map((item) => (
            <div
              key={item.date}
              className="relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
            >
              <div className="flex h-full w-full items-end justify-center gap-1">
                <div
                  title={`Scans: ${item.scans}`}
                  className="w-[38%] max-w-5 rounded-t-md bg-gradient-to-t from-[#8B693B] to-[#E4BD79] transition-all duration-500"
                  style={{
                    height: `${Math.max(
                      2,
                      (Number(item.scans || 0) / maxValue) * 100
                    )}%`,
                  }}
                />

                <div
                  title={`Alerts: ${item.alerts}`}
                  className="w-[38%] max-w-5 rounded-t-md bg-gradient-to-t from-[#596345] to-[#A5B77B] transition-all duration-500"
                  style={{
                    height: `${Math.max(
                      2,
                      (Number(item.alerts || 0) / maxValue) * 100
                    )}%`,
                  }}
                />
              </div>

              <span className="text-[9px] text-[#A99F8D]">
                {item.day}
              </span>
            </div>
          ))}
        </div>

        {!data.length && (
          <p className="mt-3 text-center text-xs text-[#A99F8D]">
            No activity data available yet.
          </p>
        )}
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// ALERT DISTRIBUTION
// --------------------------------------------------

function ThreatDistribution({ data }) {
  const total = data.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0
  );

  let currentPercent = 0;

  const gradientParts = data.map((item) => {
    const percent = total
      ? (Number(item.total || 0) / total) * 100
      : 0;

    const start = currentPercent;
    currentPercent += percent;

    return `${ALERT_COLORS[item.alert_type] || "#8B8273"} ${start}% ${currentPercent}%`;
  });

  const gradient = total
    ? `conic-gradient(${gradientParts.join(", ")})`
    : "conic-gradient(#51483B 0% 100%)";

  return (
    <GlassCard className="h-full">
      <div className="border-b border-white/[0.08] p-5">
        <h3 className="text-sm font-semibold text-[#F0E9DC]">
          Alert Distribution
        </h3>

        <p className="mt-1 text-[10px] text-[#A99F8D]">
          Organization-wide alert categories
        </p>
      </div>

      <div className="flex flex-col items-center gap-5 p-5">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <div
            className="absolute inset-0 rounded-full"
            style={{ background: gradient }}
          />

          <div className="absolute inset-[15px] flex flex-col items-center justify-center rounded-full border border-white/10 bg-[#211B13]">
            <span className="text-2xl font-semibold text-[#F3EBDD]">
              {numberFormat(total)}
            </span>

            <span className="mt-1 text-[8px] tracking-wide text-[#A99F8D]">
              TOTAL ALERTS
            </span>
          </div>
        </div>

        <div className="w-full space-y-3">
          {data.length ? (
            data.map((item) => {
              const color = ALERT_COLORS[item.alert_type] || "#8B8273";
              const percent = total
                ? (Number(item.total) / total) * 100
                : 0;

              return (
                <div key={item.alert_type}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
                    <span className="flex min-w-0 items-center gap-2 text-[#CFC5B3]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="truncate">
                        {readableName(item.alert_type)}
                      </span>
                    </span>

                    <span className="shrink-0 text-[#E8DECE]">
                      {numberFormat(item.total)}
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-center text-xs text-[#A99F8D]">
              No alert categories available.
            </p>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// RECENT ACTIVITY
// --------------------------------------------------

function RecentActivity({ alerts }) {
  return (
    <GlassCard className="h-full">
      <div className="flex items-center justify-between border-b border-white/[0.08] p-5">
        <div>
          <h3 className="text-sm font-semibold text-[#F0E9DC]">
            Recent Security Alerts
          </h3>

          <p className="mt-1 text-[10px] text-[#A99F8D]">
            Latest organization-wide events
          </p>
        </div>

        <Activity size={17} className="text-[#D6AD68]" />
      </div>

      <div className="space-y-3 p-4">
        {alerts.length ? (
          alerts.map((alert) => {
            const severity = (alert.severity || "low").toLowerCase();

            return (
              <div
                key={alert.id}
                className="flex min-w-0 items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:border-[#D6AD68]/30 hover:bg-white/[0.05]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.045]">
                  {severity === "critical" || severity === "high" ? (
                    <AlertTriangle size={16} className="text-[#E98B79]" />
                  ) : (
                    <ShieldAlert size={16} className="text-[#E7B66C]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="break-words text-[10px] font-semibold leading-4 text-[#E8DFD1]">
                    {alert.title}
                  </p>

                  <p className="mt-1 break-words text-[9px] leading-4 text-[#9F9585]">
                    {alert.description || "Security alert detected."}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2 py-1 text-[8px] font-semibold uppercase ${SEVERITY_STYLES[severity] || SEVERITY_STYLES.low}`}
                    >
                      {severity}
                    </span>

                    <span className="text-[9px] text-[#8E8475]">
                      {getTimeAgo(alert.created_at)}
                    </span>
                  </div>

                  {alert.source_user_name && (
                    <p className="mt-2 truncate text-[9px] text-[#A99F8D]">
                      Reported by: {alert.source_user_name}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-8 text-center">
            <ShieldCheck className="mx-auto mb-3 text-[#AFC58A]" size={28} />
            <p className="text-xs text-[#CFC5B3]">
              No security alerts found.
            </p>
          </div>
        )}
      </div>

      <div className="px-4 pb-4">
        <Link
          to="/threats"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.025] py-2.5 text-[10px] font-medium text-[#D8B575] transition hover:border-[#D6AD68]/30 hover:bg-[#D6AD68]/[0.07]"
        >
          View Threat Monitoring
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// AI AGENTS
// --------------------------------------------------

function AIAgents({ metrics, recentAgents }) {
  const agentSummary = useMemo(() => {
    const result = {};

    Object.keys(AGENT_INFO).forEach((key) => {
      result[key] = {
        total: 0,
        pending: 0,
        running: 0,
        completed: 0,
        failed: 0,
        latest: null,
      };
    });

    recentAgents.forEach((run) => {
      if (!result[run.agent_key]) return;

      result[run.agent_key].total += 1;
      result[run.agent_key][run.status] =
        (result[run.agent_key][run.status] || 0) + 1;

      if (
        !result[run.agent_key].latest ||
        new Date(run.created_at) >
          new Date(result[run.agent_key].latest)
      ) {
        result[run.agent_key].latest = run.created_at;
      }
    });

    return result;
  }, [recentAgents]);

  return (
    <GlassCard className="h-full">
      <div className="border-b border-white/[0.08] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F0E9DC]">
              AI Security Agents
            </h3>

            <p className="mt-1 text-[10px] text-[#A99F8D]">
              Actual AI task queue activity
            </p>
          </div>

          <Bot size={19} className="text-[#D6AD68]" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-white/[0.08] p-4 sm:grid-cols-4">
        {[
          {
            label: "Pending",
            value: metrics.pending_tasks,
            color: "text-[#E7B66C]",
          },
          {
            label: "Running",
            value: metrics.running_tasks,
            color: "text-[#D6AD68]",
          },
          {
            label: "Completed",
            value: metrics.completed_tasks,
            color: "text-[#AFC58A]",
          },
          {
            label: "Failed",
            value: metrics.failed_tasks,
            color: "text-[#E98B79]",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
          >
            <p className="text-[9px] text-[#A99F8D]">{item.label}</p>
            <p className={`mt-1 text-lg font-semibold ${item.color}`}>
              {numberFormat(item.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-3 p-4">
        {Object.entries(AGENT_INFO).map(([key, agent]) => {
          const Icon = agent.icon;
          const summary = agentSummary[key];

          return (
            <div
              key={key}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 transition hover:border-[#D6AD68]/30"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#D6AD68]/15 bg-[#A77C3D]/10 text-[#E6BD76]">
                <Icon size={17} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-[#E8DFD1]">
                  {agent.name}
                </p>

                <p className="mt-1 truncate text-[9px] text-[#9F9585]">
                  {agent.detail}
                </p>

                <p className="mt-1 text-[9px] text-[#B9C99A]">
                  {summary.total} recent tasks
                  {summary.running > 0 ? " · Running" : ""}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold text-[#F0D49C]">
                  {summary.completed}
                </p>

                <p className="text-[8px] text-[#9F9585]">
                  Completed
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 pb-4">
        <Link
          to="/reports"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.025] py-2.5 text-[10px] font-medium text-[#D8B575] transition hover:border-[#D6AD68]/30 hover:bg-[#D6AD68]/[0.07]"
        >
          View Reports
          <ArrowUpRight size={13} />
        </Link>
      </div>
    </GlassCard>
  );
}

// --------------------------------------------------
// MAIN DASHBOARD
// --------------------------------------------------

export default function Dashboard() {
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const loadDashboard = useCallback(async (manual = false) => {
    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setError("Login session not found. Please login again.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    if (manual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(API_URL, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (response.status === 401) {
        throw new Error("Your login session expired. Please login again.");
      }

      if (response.status === 403) {
        throw new Error(
          "SOC team access required. Your account must have an assigned SOC role."
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load dashboard.");
      }

      setData({
        metrics: result.metrics || {},
        weeklyActivity: result.weeklyActivity || [],
        alertDistribution: result.alertDistribution || [],
        recentAlerts: result.recentAlerts || [],
        recentAgents: result.recentAgents || [],
      });

      setUpdatedAt(result.updatedAt || new Date().toISOString());
      setError("");
    } catch (err) {
      setError(err.message || "Dashboard data could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load + automatic refresh every 15 seconds
  useEffect(() => {
    loadDashboard();

    const interval = setInterval(() => {
      loadDashboard(false);
    }, 15000);

    return () => clearInterval(interval);
  }, [loadDashboard]);

  const metrics = data.metrics || {};

  const cards = [
    {
      title: "Total Security Scans",
      value: metrics.total_scans,
      description: `${numberFormat(metrics.scans_today)} scans in the last 24 hours`,
      icon: Activity,
      color: "text-[#E9C27E]",
      iconBg: "bg-[#D6AD68]/10",
    },
    {
      title: "Active Security Alerts",
      value: metrics.active_alerts,
      description: `${numberFormat(metrics.critical_alerts)} critical · ${numberFormat(metrics.high_alerts)} high`,
      icon: ShieldAlert,
      color: "text-[#E99B83]",
      iconBg: "bg-[#D87958]/10",
    },
    {
      title: "Open SOC Incidents",
      value: metrics.open_incidents,
      description: `${numberFormat(metrics.new_incidents)} new · ${numberFormat(metrics.investigating_incidents)} investigating`,
      icon: Siren,
      color: "text-[#E7B66C]",
      iconBg: "bg-[#D6AD68]/10",
    },
    {
      title: "Completed AI Tasks",
      value: metrics.completed_tasks,
      description: `${numberFormat(metrics.pending_tasks)} pending · ${numberFormat(metrics.running_tasks)} running`,
      icon: BrainCircuit,
      color: "text-[#B9CF91]",
      iconBg: "bg-[#9DBB69]/10",
    },
  ];

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D6AD68]">
            Security Operations Center
          </p>

          <h2 className="mt-1 text-xl font-semibold text-[#F4EDE1] sm:text-2xl">
            SOC Dashboard
          </h2>

          <p className="mt-1 text-xs text-[#A99F8D]">
            Organization-wide security overview and monitoring.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#A5B77B]/20 bg-[#89976B]/10 px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-[#AFC58A] animate-pulse" />
          <span className="text-[9px] font-semibold text-[#C4D3A7]">
            AUTO REFRESH · 15 SEC
          </span>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex flex-wrap items-start gap-3 rounded-xl border border-[#D87958]/30 bg-[#D87958]/10 p-4">
          <CircleAlert size={18} className="mt-0.5 shrink-0 text-[#E99B83]" />

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#F0B09D]">
              Dashboard data unavailable
            </p>

            <p className="mt-1 break-words text-xs leading-5 text-[#D9B6A8]">
              {error}
            </p>
          </div>

          <button
            onClick={() => loadDashboard(true)}
            className="rounded-lg border border-[#D87958]/30 px-3 py-2 text-[10px] text-[#F0B09D] hover:bg-[#D87958]/10"
          >
            Retry
          </button>
        </div>
      )}

      {/* HERO */}

      <HeroSection
        updatedAt={updatedAt}
        loading={refreshing}
        onRefresh={() => loadDashboard(true)}
      />

      {/* LOADING */}

      {loading && !updatedAt && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#211B13]/80 py-8">
          <LoaderCircle size={19} className="animate-spin text-[#D6AD68]" />
          <span className="text-xs text-[#CFC5B3]">
            Loading organization security data...
          </span>
        </div>
      )}

      {/* METRICS */}

      <section>
        <SectionHeading
          title="Security Overview"
          subtitle="Live statistics from your organization's PostgreSQL database"
        />

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((item) => (
            <MetricCard key={item.title} {...item} />
          ))}
        </div>
      </section>

      {/* SECONDARY METRICS */}

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#D6AD68]/10 p-3 text-[#E9C27E]">
              <ScanSearch size={17} />
            </div>

            <div>
              <p className="text-[10px] text-[#A99F8D]">Completed Scans</p>
              <p className="mt-1 text-lg font-semibold text-[#F0E9DC]">
                {numberFormat(metrics.completed_scans)}
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#D87958]/10 p-3 text-[#E99B83]">
              <AlertTriangle size={17} />
            </div>

            <div>
              <p className="text-[10px] text-[#A99F8D]">Unread Alerts</p>
              <p className="mt-1 text-lg font-semibold text-[#F0E9DC]">
                {numberFormat(metrics.unread_alerts)}
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#89976B]/10 p-3 text-[#B9C99A]">
              <CheckCircle2 size={17} />
            </div>

            <div>
              <p className="text-[10px] text-[#A99F8D]">Resolved Incidents</p>
              <p className="mt-1 text-lg font-semibold text-[#F0E9DC]">
                {numberFormat(metrics.resolved_incidents)}
              </p>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#D6AD68]/10 p-3 text-[#E9C27E]">
              <Zap size={17} />
            </div>

            <div>
              <p className="text-[10px] text-[#A99F8D]">Total AI Tasks</p>
              <p className="mt-1 text-lg font-semibold text-[#F0E9DC]">
                {numberFormat(metrics.total_tasks)}
              </p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* CHARTS */}

      <section>
        <SectionHeading
          title="Security Analytics"
          subtitle="Live scan activity and alert category distribution"
        />

        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]">
          <SecurityOverview data={data.weeklyActivity} />

          <ThreatDistribution data={data.alertDistribution} />
        </div>
      </section>

      {/* ACTIVITY + AI AGENTS */}

      <section>
        <SectionHeading
          title="SOC Operations"
          subtitle="Recent security activity and AI agent execution status"
        />

        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
          <RecentActivity alerts={data.recentAlerts} />

          <AIAgents
            metrics={metrics}
            recentAgents={data.recentAgents}
          />
        </div>
      </section>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
        <p className="text-[9px] text-[#8E8475]">
          SentinelAI · Security Operations Center
        </p>

        <div className="flex items-center gap-2 text-[9px] text-[#A99F8D]">
          <Clock3 size={12} />
          {updatedAt
            ? `Updated ${new Date(updatedAt).toLocaleTimeString()}`
            : "Waiting for dashboard data"}
        </div>
      </div>
    </div>
  );
}
