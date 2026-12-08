
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Users,
  UserCog,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  LockKeyhole,
  AlertCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/admin/roles";

const ROLE_OPTIONS = [
  { value: "user", label: "Normal User" },
  { value: "soc_manager", label: "SOC Manager" },
  { value: "tier_1_analyst", label: "Tier 1 Analyst" },
  { value: "tier_2_analyst", label: "Tier 2 Analyst" },
  { value: "tier_3_analyst", label: "Tier 3 Analyst" },
  { value: "incident_responder", label: "Incident Responder" },
];

const roleLabel = (role) =>
  ROLE_OPTIONS.find((item) => item.value === role)?.label || role;

const getToken = () => localStorage.getItem("sentinelai_token");

export default function RoleManagement() {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({});
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const headers = {
        Authorization: `Bearer ${getToken()}`,
      };

      const [rolesResponse, usersResponse] = await Promise.all([
        fetch(API_URL, { headers }),
        fetch(`${API_URL}/users`, { headers }),
      ]);

      const rolesResult = await rolesResponse.json();
      const usersResult = await usersResponse.json();

      if (!rolesResponse.ok || !rolesResult.success) {
        throw new Error(rolesResult.message || "Unable to load roles.");
      }

      if (!usersResponse.ok || !usersResult.success) {
        throw new Error(usersResult.message || "Unable to load users.");
      }

      setCounts(rolesResult.data?.counts || {});
      setUsers(usersResult.data || []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        user.full_name?.toLowerCase().includes(term) ||
        user.email?.toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "all" || user.role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const totalManaged = Object.values(counts).reduce(
    (total, item) => total + (item.total || 0),
    0
  );

  const totalSoc = Object.entries(counts)
    .filter(([role]) => role !== "user")
    .reduce((total, [, item]) => total + (item.total || 0), 0);

  const handleRoleChange = async (user, newRole) => {
    if (user.role === newRole) return;

    const confirmed = window.confirm(
      `Change ${user.full_name}'s role from ${roleLabel(user.role)} to ${roleLabel(newRole)}?`
    );

    if (!confirmed) return;

    setUpdatingId(user.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/${user.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ role: newRole }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Role update failed.");
      }

      setSuccess(`${user.full_name}'s role updated successfully.`);
      await fetchData();
    } catch (err) {
      setError(err.message || "Unable to update role.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#100F0C] px-4 py-6 text-[#F5EBDD] sm:px-6 lg:px-8">

      {/* PAGE HEADER */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A64F]">
            <ShieldCheck size={15} />
            Administration / Access Control
          </div>

          <h1 className="text-2xl font-bold text-[#F5EBDD] sm:text-3xl">
            Role & Permission Management
          </h1>

          <p className="mt-2 text-sm text-[#A99B88]">
            Manage organization users and assign authorized system roles.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#806333] bg-[#30271D] px-4 py-3 text-sm font-semibold text-[#E7B65F] transition hover:bg-[#403321] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#30271D] to-[#211B13] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#B9A68C]">Managed Accounts</p>
              <h2 className="mt-3 text-3xl font-bold text-[#E7B65F]">
                {totalManaged}
              </h2>
            </div>
            <div className="rounded-xl border border-[#806333]/50 bg-[#D4A64F]/10 p-3 text-[#E7B65F]">
              <Users size={23} />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#8F806C]">
            Users and SOC members in this organization
          </p>
        </div>

        <div className="rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#30271D] to-[#211B13] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#B9A68C]">SOC Members</p>
              <h2 className="mt-3 text-3xl font-bold text-[#76C7D3]">
                {totalSoc}
              </h2>
            </div>
            <div className="rounded-xl border border-[#276A78]/50 bg-[#087F78]/10 p-3 text-[#76C7D3]">
              <ShieldCheck size={23} />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#8F806C]">
            Accounts assigned to SOC roles
          </p>
        </div>

        <div className="rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#30271D] to-[#211B13] p-5 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#B9A68C]">Available Roles</p>
              <h2 className="mt-3 text-3xl font-bold text-[#E7B65F]">
                {ROLE_OPTIONS.length}
              </h2>
            </div>
            <div className="rounded-xl border border-[#806333]/50 bg-[#D4A64F]/10 p-3 text-[#E7B65F]">
              <UserCog size={23} />
            </div>
          </div>
          <p className="mt-3 text-xs text-[#8F806C]">
            Configured manageable system roles
          </p>
        </div>
      </div>

      {/* ROLE DISTRIBUTION */}
      <section className="mb-8 rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#211B13] to-[#18140F] p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <LockKeyhole className="text-[#E7B65F]" size={20} />
          <div>
            <h2 className="font-semibold text-[#F5EBDD]">
              Role Distribution
            </h2>
            <p className="mt-1 text-xs text-[#93836D]">
              Current account distribution by assigned role
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROLE_OPTIONS.map((role) => (
            <div
              key={role.value}
              className="rounded-xl border border-[#59452B]/80 bg-[#30271D]/60 p-4"
            >
              <p className="text-sm font-medium text-[#D8C6A9]">
                {role.label}
              </p>
              <div className="mt-3 flex items-end justify-between">
                <span className="text-2xl font-bold text-[#E7B65F]">
                  {counts[role.value]?.total || 0}
                </span>
                <span className="text-xs text-[#8F806C]">
                  {counts[role.value]?.active || 0} active
                </span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#17140F]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#806333] to-[#E7B65F]"
                  style={{
                    width: `${
                      counts[role.value]?.total
                        ? (counts[role.value].active /
                            counts[role.value].total) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* USER ROLE TABLE */}
      <section className="overflow-hidden rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#211B13] to-[#18140F]">
        <div className="border-b border-[#59452B] p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#F5EBDD]">
            Account Role Assignment
          </h2>
          <p className="mt-1 text-xs text-[#93836D]">
            Assign or change roles for organization accounts
          </p>

          <div className="mt-5 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8F806C]"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-xl border border-[#59452B] bg-[#17140F] py-3 pl-11 pr-4 text-sm text-[#F5EBDD] outline-none placeholder:text-[#766B5C] focus:border-[#D4A64F]"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-[#59452B] bg-[#17140F] px-4 py-3 text-sm text-[#E7B65F] outline-none focus:border-[#D4A64F]"
            >
              <option value="all">All Roles</option>
              {ROLE_OPTIONS.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-[#B9A68C]">
            <RefreshCw size={18} className="animate-spin" />
            Loading role information...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={34} className="mx-auto text-[#806333]" />
            <p className="mt-3 font-medium text-[#D8C6A9]">
              No accounts found
            </p>
            <p className="mt-1 text-sm text-[#8F806C]">
              Try changing your search or role filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-[#30271D]/70 text-xs uppercase tracking-wider text-[#A99B88]">
                <tr>
                  <th className="px-6 py-4">Account</th>
                  <th className="px-6 py-4">Current Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Assign Role</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#59452B]/60">
                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition hover:bg-[#30271D]/40"
                  >
                    <td className="px-6 py-4">
                      <p className="font-medium text-[#F5EBDD]">
                        {user.full_name}
                      </p>
                      <p className="mt-1 text-xs text-[#93836D]">
                        {user.email}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <span className="rounded-lg border border-[#806333]/50 bg-[#D4A64F]/10 px-3 py-1.5 text-xs font-medium text-[#E7B65F]">
                        {roleLabel(user.role)}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      {user.is_active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                          <CheckCircle2 size={14} />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-red-300">
                          <XCircle size={14} />
                          Inactive
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <select
                        value={user.role}
                        disabled={!user.is_active || updatingId === user.id}
                        onChange={(e) =>
                          handleRoleChange(user, e.target.value)
                        }
                        className="min-w-[190px] rounded-lg border border-[#59452B] bg-[#17140F] px-3 py-2.5 text-xs text-[#E7B65F] outline-none transition focus:border-[#D4A64F] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>

                      {updatingId === user.id && (
                        <p className="mt-1 text-[10px] text-[#D4A64F]">
                          Updating...
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-[#59452B] px-5 py-4 text-xs text-[#8F806C]">
          Showing {filteredUsers.length} of {users.length} loaded accounts.
          Super Admin accounts are excluded from this list.
        </div>
      </section>

      {/* SECURITY NOTE */}
      <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#276A78]/30 bg-[#087F78]/10 p-4">
        <LockKeyhole size={18} className="mt-0.5 shrink-0 text-[#76C7D3]" />
        <p className="text-xs leading-6 text-[#B9A68C]">
          Security: Super Admin accounts cannot be modified through this
          module. Role changes are restricted to the current organization
          and recorded in the admin audit log.
        </p>
      </div>
    </div>
  );
}
