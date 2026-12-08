
import { useEffect, useState, useCallback } from "react";
import {
  Users,
  ShieldCheck,
  UserCheck,
  UserX,
  Activity,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  Bot,
  ShieldAlert,
  Clock,
  CheckCircle2,
} from "lucide-react";

const API_URL = "http://localhost:5000";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("sentinelai_token");

      if (!token) {
        throw new Error("Authentication token not found. Please login again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/dashboard/stats`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `Dashboard API failed (${response.status}).`
        );
      }

      if (!data.success) {
        throw new Error(data.message || "Unable to load dashboard.");
      }

      setStats(data.stats || {});
      setActivities(data.recent_activities || []);
    } catch (err) {
      console.error("Admin dashboard error:", err);
      setError(err.message || "Dashboard loading failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString();

  const formatDate = (date) => {
    if (!date) return "Recently";

    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const cards = [
    {
      title: "Total Users",
      value: stats?.total_users,
      icon: Users,
      description: "Registered organization users",
    },
    {
      title: "SOC Members",
      value: stats?.total_soc_members,
      icon: ShieldCheck,
      description: "Security operations team",
    },
    {
      title: "Active Accounts",
      value: stats?.active_accounts,
      icon: UserCheck,
      description: "Currently active accounts",
    },
    {
      title: "Inactive Accounts",
      value: stats?.inactive_accounts,
      icon: UserX,
      description: "Deactivated accounts",
    },
  ];

  const totalAccounts = Number(stats?.total_accounts || 0);
  const activeAccounts = Number(stats?.active_accounts || 0);
  const inactiveAccounts = Number(stats?.inactive_accounts || 0);

  const activePercentage = totalAccounts
    ? Math.min(100, (activeAccounts / totalAccounts) * 100)
    : 0;

  const inactivePercentage = totalAccounts
    ? Math.min(100, (inactiveAccounts / totalAccounts) * 100)
    : 0;

  const getActionLabel = (action) => {
    if (!action) return "Admin activity";

    return action
      .replaceAll("_", " ")
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#100F0C] p-4 text-[#F5EBDD] sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#D4A64F]">
            <ShieldCheck size={15} />
            SentinelAI Administration
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#F5EBDD] sm:text-3xl">
            Admin Dashboard
          </h1>

          <p className="mt-2 text-sm text-[#A99B86]">
            Monitor organization accounts, security operations and AI activity.
          </p>
        </div>

        <button
          onClick={fetchStats}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#8B6935]/50 bg-gradient-to-r from-[#30271C] to-[#211B13] px-4 py-2.5 text-sm font-medium text-[#E7B65F] transition hover:border-[#D4A64F] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Data
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />

          <div className="flex-1">
            <p className="font-semibold">
              Dashboard data unavailable
            </p>

            <p className="mt-1">{error}</p>

            <button
              onClick={fetchStats}
              className="mt-3 font-semibold text-[#E7B65F] hover:underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}
      {loading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-2xl border border-[#6B512D]/30 bg-[#211B13]"
            />
          ))}
        </div>
      ) : (
        <>
          {/* STATISTICS CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.title}
                  className="group rounded-2xl border border-[#806137]/35 bg-gradient-to-br from-[#30271D] to-[#211B14] p-5 shadow-lg shadow-black/10 transition duration-300 hover:-translate-y-1 hover:border-[#D4A64F]/70"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-xl border border-[#B68A45]/25 bg-[#49351F]/60 p-3">
                      <Icon size={21} className="text-[#E7B65F]" />
                    </div>

                    <TrendingUp
                      size={17}
                      className="text-[#A58B60]"
                    />
                  </div>

                  <p className="mt-5 text-sm text-[#B8A991]">
                    {card.title}
                  </p>

                  <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#F5EBDD]">
                    {loading ? "..." : formatNumber(card.value)}
                  </h2>

                  <p className="mt-2 text-xs text-[#897B68]">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* ORGANIZATION OVERVIEW */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

            <div className="rounded-2xl border border-[#806137]/35 bg-gradient-to-br from-[#2B231A] to-[#1D1913] p-6 xl:col-span-2">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#49351F]/60 p-3">
                  <Activity
                    className="text-[#E7B65F]"
                    size={22}
                  />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBDD]">
                    Organization Overview
                  </h2>

                  <p className="mt-1 text-xs text-[#9F917C]">
                    Account distribution across SentinelAI
                  </p>
                </div>
              </div>

              <div className="mt-8 space-y-7">

                {/* ACTIVE ACCOUNTS */}
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#C8B99F]">
                      Active Accounts
                    </span>

                    <span className="font-semibold text-[#E7B65F]">
                      {formatNumber(activeAccounts)}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#100F0C]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#A87936] to-[#E7B65F] transition-all duration-700"
                      style={{ width: `${activePercentage}%` }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-[#897B68]">
                    {activePercentage.toFixed(1)}% of total accounts
                  </p>
                </div>

                {/* INACTIVE ACCOUNTS */}
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#C8B99F]">
                      Inactive Accounts
                    </span>

                    <span className="font-semibold text-[#D99B72]">
                      {formatNumber(inactiveAccounts)}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#100F0C]">
                    <div
                      className="h-full rounded-full bg-[#B87950] transition-all duration-700"
                      style={{ width: `${inactivePercentage}%` }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-[#897B68]">
                    {inactivePercentage.toFixed(1)}% of total accounts
                  </p>
                </div>

              </div>

              <div className="mt-8 border-t border-[#806137]/25 pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[#B8A991]">
                    Total Organization Accounts
                  </span>

                  <span className="text-xl font-bold text-[#E7B65F]">
                    {formatNumber(totalAccounts)}
                  </span>
                </div>
              </div>
            </div>

            {/* AI SECURITY SYSTEM */}
            <div className="rounded-2xl border border-[#806137]/35 bg-gradient-to-br from-[#30271D] to-[#211B14] p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#49351F]/60 p-3">
                  <Bot
                    className="text-[#E7B65F]"
                    size={22}
                  />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBDD]">
                    AI Security System
                  </h2>

                  <p className="mt-1 text-xs text-[#9F917C]">
                    Platform administration
                  </p>
                </div>
              </div>

              <div className="mt-7 flex items-center gap-3 rounded-xl border border-[#806137]/30 bg-[#17140F]/70 p-4">
                <ShieldAlert
                  className="shrink-0 text-[#D4A64F]"
                  size={24}
                />

                <div>
                  <p className="text-sm font-semibold text-[#F5EBDD]">
                    Admin API Connected
                  </p>

                  <p className="mt-1 text-xs text-[#A99B86]">
                    Dashboard statistics loaded from backend
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A99B86]">
                    Account Statistics
                  </span>

                  <CheckCircle2
                    size={16}
                    className="text-[#D4A64F]"
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#A99B86]">
                    Admin Authentication
                  </span>

                  <CheckCircle2
                    size={16}
                    className="text-[#D4A64F]"
                  />
                </div>
              </div>

              <p className="mt-5 text-xs leading-6 text-[#92836E]">
                AI agent execution history and security monitoring
                are available in their respective Admin modules.
              </p>
            </div>
          </div>

          {/* RECENT ADMIN ACTIVITIES */}
          <div className="overflow-hidden rounded-2xl border border-[#806137]/35 bg-gradient-to-br from-[#2B231A] to-[#1D1913]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#806137]/25 p-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#49351F]/60 p-3">
                  <Clock
                    className="text-[#E7B65F]"
                    size={21}
                  />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBDD]">
                    Recent Admin Activities
                  </h2>

                  <p className="mt-1 text-xs text-[#9F917C]">
                    Latest administrative actions
                  </p>
                </div>
              </div>

              <span className="rounded-lg border border-[#806137]/30 bg-[#211B14] px-3 py-1.5 text-xs text-[#D4A64F]">
                Latest 8 activities
              </span>
            </div>

            {activities.length > 0 ? (
              <div className="divide-y divide-[#806137]/20">
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex flex-col justify-between gap-3 p-5 transition hover:bg-[#49351F]/15 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1 rounded-lg bg-[#49351F]/60 p-2">
                        <Activity
                          size={17}
                          className="text-[#D4A64F]"
                        />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-[#F0E4D0]">
                          {getActionLabel(activity.action)}
                        </p>

                        <p className="mt-1 text-xs text-[#A99B86]">
                          {activity.target_name || "System activity"}
                          {activity.target_email
                            ? ` • ${activity.target_email}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs text-[#897B68] sm:text-right">
                      {formatDate(activity.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                <Activity
                  size={30}
                  className="mb-3 text-[#806137]"
                />

                <p className="text-sm font-medium text-[#C8B99F]">
                  No admin activities yet
                </p>

                <p className="mt-1 text-xs text-[#897B68]">
                  Administrative actions will appear here.
                </p>
              </div>
            )}
          </div>

        </>
      )}
    </div>
  );
};

export default AdminDashboard;
