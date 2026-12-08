
import { useEffect, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  UserCheck,
  UserX,
  ShieldCheck,
  Mail,
  CalendarDays,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/admin/users";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("sentinelai_token");

      const params = new URLSearchParams({
        search,
        status,
      });

      const response = await fetch(`${API_URL}?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to fetch users.");
      }

      setUsers(result.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, status]);

  const toggleUserStatus = async (user) => {
    const nextStatus = !user.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${user.full_name}'s account?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(user.id);
      setError("");
      setMessage("");

      const token = localStorage.getItem("sentinelai_token");

      const response = await fetch(
        `${API_URL}/${user.id}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: nextStatus,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update account.");
      }

      setMessage(result.message);
      await fetchUsers();
    } catch (err) {
      setError(err.message || "Unable to update account.");
    } finally {
      setUpdatingId(null);
    }
  };

  const activeUsers = users.filter((user) => user.is_active).length;
  const inactiveUsers = users.filter((user) => !user.is_active).length;

  const formatDate = (date) => {
    if (!date) return "Never";

    return new Date(date).toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-[#100F0C] p-4 text-[#F5EBDD] sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[#D4A64F]">
            <Users size={17} />
            <span>Administration / Users</span>
          </div>

          <h1 className="text-2xl font-bold sm:text-3xl">
            User Management
          </h1>

          <p className="mt-2 text-sm text-[#A99B87]">
            View and manage organization user accounts.
          </p>
        </div>

        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#80602F] bg-[#2A2116] px-4 py-3 text-sm font-medium text-[#E7B65F] transition hover:bg-[#382B1B] disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-[#594329] bg-gradient-to-br from-[#30271F] to-[#211B13] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#B9A68C]">Total Users</p>
            <Users className="text-[#E7B65F]" size={21} />
          </div>

          <h2 className="mt-3 text-3xl font-bold">
            {loading ? "..." : users.length}
          </h2>
          <p className="mt-2 text-xs text-[#92816B]">
            Users in current result
          </p>
        </div>

        <div className="rounded-2xl border border-[#594329] bg-gradient-to-br from-[#30271F] to-[#211B13] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#B9A68C]">Active Users</p>
            <UserCheck className="text-emerald-400" size={21} />
          </div>

          <h2 className="mt-3 text-3xl font-bold text-emerald-300">
            {loading ? "..." : activeUsers}
          </h2>
          <p className="mt-2 text-xs text-[#92816B]">
            Active in current result
          </p>
        </div>

        <div className="rounded-2xl border border-[#594329] bg-gradient-to-br from-[#30271F] to-[#211B13] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#B9A68C]">Inactive Users</p>
            <UserX className="text-[#D89B70]" size={21} />
          </div>

          <h2 className="mt-3 text-3xl font-bold text-[#D89B70]">
            {loading ? "..." : inactiveUsers}
          </h2>
          <p className="mt-2 text-xs text-[#92816B]">
            Inactive in current result
          </p>
        </div>

      </div>

      {/* MESSAGES */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 text-sm text-emerald-300">
          {message}
        </div>
      )}

      {/* FILTERS */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#594329] bg-gradient-to-br from-[#30271F] to-[#211B13] p-4 sm:flex-row">

        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A99B87]"
          />

          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-[#594329] bg-[#17130F] py-3 pl-11 pr-4 text-sm text-[#F5EBDD] outline-none placeholder:text-[#80715E] focus:border-[#D4A64F]"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-[#594329] bg-[#17130F] px-4 py-3 text-sm text-[#F5EBDD] outline-none focus:border-[#D4A64F]"
        >
          <option value="all">All Users</option>
          <option value="active">Active Users</option>
          <option value="inactive">Inactive Users</option>
        </select>

      </div>

      {/* USER TABLE */}
      <div className="overflow-hidden rounded-2xl border border-[#594329] bg-gradient-to-br from-[#30271F] to-[#211B13]">

        <div className="flex items-center justify-between border-b border-[#594329] px-5 py-4">
          <div>
            <h2 className="font-semibold">Organization Users</h2>
            <p className="mt-1 text-xs text-[#A99B87]">
              Maximum 100 users per request
            </p>
          </div>

          <span className="rounded-lg border border-[#80602F]/50 bg-[#3A2D1D] px-3 py-1.5 text-xs text-[#E7B65F]">
            {users.length} Results
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#A99B87]">
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={35} className="mx-auto mb-3 text-[#806333]" />
            <p className="font-medium">No users found</p>
            <p className="mt-2 text-xs text-[#92816B]">
              Try changing your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">

              <thead className="border-b border-[#594329] bg-[#211B13]/80">
                <tr className="text-xs uppercase tracking-wider text-[#A99B87]">
                  <th className="px-5 py-4">User</th>
                  <th className="px-5 py-4">Account Type</th>
                  <th className="px-5 py-4">Last Login</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#594329]/70">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="transition hover:bg-[#3A2D1D]/30"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#806333] bg-[#3A2D1D] font-semibold text-[#E7B65F]">
                          {user.full_name?.charAt(0)?.toUpperCase() || "U"}
                        </div>

                        <div>
                          <p className="text-sm font-medium">
                            {user.full_name}
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-[#A99B87]">
                            <Mail size={12} />
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 rounded-lg border border-[#80602F]/40 bg-[#3A2D1D]/60 px-3 py-1.5 text-xs text-[#E7B65F]">
                        <ShieldCheck size={13} />
                        {user.account_type || "Individual"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-[#B9A68C]">
                      <span className="flex items-center gap-2">
                        <CalendarDays size={14} />
                        {formatDate(user.last_login_at)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                          user.is_active
                            ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border border-red-500/30 bg-red-500/10 text-red-300"
                        }`}
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => toggleUserStatus(user)}
                        disabled={updatingId === user.id}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          user.is_active
                            ? "border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                            : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        }`}
                      >
                        {updatingId === user.id
                          ? "Updating..."
                          : user.is_active
                          ? "Deactivate"
                          : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>

      <p className="mt-4 text-xs text-[#766B5C]">
        Only normal organization user accounts are displayed. SOC and Super Admin accounts are protected.
      </p>

    </div>
  );
}
