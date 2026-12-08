
import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:5000/api/admin/soc-team";

const SOC_ROLES = [
  { value: "soc_manager", label: "SOC Manager" },
  { value: "tier_1_analyst", label: "Tier 1 Analyst" },
  { value: "tier_2_analyst", label: "Tier 2 Analyst" },
  { value: "tier_3_analyst", label: "Tier 3 Analyst" },
  { value: "incident_responder", label: "Incident Responder" },
];

const initialForm = {
  full_name: "",
  email: "",
  password: "",
  role: "tier_1_analyst",
};

export default function SocTeamManagement() {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [passwordMember, setPasswordMember] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [resetting, setResetting] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem("sentinelai_token");

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to fetch SOC members.");
      }

      setMembers(data.members || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleCreateMember = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setSubmitting(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create SOC member.");
      }

      setMessage("SOC member created successfully.");
      setForm(initialForm);

      await fetchMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (member) => {
    const newStatus = !member.is_active;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${member.full_name}?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/${member.id}/status`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ is_active: newStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update account status.");
      }

      setMessage(data.message);
      await fetchMembers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setError("");
    setMessage("");

    try {
      setResetting(true);

      const response = await fetch(
        `${API_URL}/${passwordMember.id}/password`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ password: newPassword }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to reset password.");
      }

      setMessage(data.message);
      setPasswordMember(null);
      setNewPassword("");

      await fetchMembers();
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  };

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.full_name.toLowerCase().includes(search.toLowerCase()) ||
      member.email.toLowerCase().includes(search.toLowerCase());

    const matchesRole =
      roleFilter === "all" || member.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const activeMembers = members.filter((member) => member.is_active).length;
  const inactiveMembers = members.length - activeMembers;

  const getRoleLabel = (role) => {
    return (
      SOC_ROLES.find((item) => item.value === role)?.label || role
    );
  };

  return (
    <div className="min-h-screen bg-[#100F0C] p-4 text-[#F5EBDD] sm:p-6 lg:p-8">

      {/* PAGE HEADER */}
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#D4A64F]">
            Administration / Team Management
          </p>

          <h1 className="text-2xl font-bold sm:text-3xl">
            SOC Team Management
          </h1>

          <p className="mt-2 text-sm text-[#A99B88]">
            Create and manage your Security Operations Center team.
          </p>
        </div>

        <button
          onClick={fetchMembers}
          className="rounded-xl border border-[#806333] bg-[#2A2116] px-5 py-3 text-sm font-semibold text-[#E7B65F] transition hover:bg-[#3A2D1D]"
        >
          ↻ Refresh Members
        </button>
      </div>

      {/* ALERT MESSAGES */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
          <button
            onClick={() => setError("")}
            className="ml-3 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {message && (
        <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {message}
          <button
            onClick={() => setMessage("")}
            className="ml-3 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#30271D] to-[#211B13] p-5">
          <p className="text-sm text-[#B9A68C]">Total SOC Members</p>
          <h2 className="mt-3 text-3xl font-bold text-[#E7B65F]">
            {members.length}
          </h2>
          <p className="mt-2 text-xs text-[#8F806C]">
            Registered SOC team accounts
          </p>
        </div>

        <div className="rounded-2xl border border-[#276A58] bg-gradient-to-br from-[#25352B] to-[#211B13] p-5">
          <p className="text-sm text-[#B9A68C]">Active Members</p>
          <h2 className="mt-3 text-3xl font-bold text-[#72C9A2]">
            {activeMembers}
          </h2>
          <p className="mt-2 text-xs text-[#8F806C]">
            Currently active accounts
          </p>
        </div>

        <div className="rounded-2xl border border-[#806333] bg-gradient-to-br from-[#35291C] to-[#211B13] p-5">
          <p className="text-sm text-[#B9A68C]">Inactive Members</p>
          <h2 className="mt-3 text-3xl font-bold text-[#E7B65F]">
            {inactiveMembers}
          </h2>
          <p className="mt-2 text-xs text-[#8F806C]">
            Deactivated accounts
          </p>
        </div>

      </div>

      {/* CREATE MEMBER FORM */}
      <div className="mb-8 rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#2A2118] to-[#1C1813] p-5 sm:p-7">

        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A64F]">
            Team Registration
          </p>

          <h2 className="mt-2 text-xl font-bold">
            Create New SOC Member
          </h2>

          <p className="mt-1 text-sm text-[#A99B88]">
            Admin creates the account and provides temporary login credentials.
          </p>
        </div>

        <form onSubmit={handleCreateMember}>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <div>
              <label className="mb-2 block text-sm text-[#D7C5A9]">
                Full Name
              </label>

              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleFormChange}
                placeholder="Enter full name"
                required
                className="w-full rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#766B5C] focus:border-[#D4A64F]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#D7C5A9]">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleFormChange}
                placeholder="member@example.com"
                required
                className="w-full rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#766B5C] focus:border-[#D4A64F]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#D7C5A9]">
                Temporary Password
              </label>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleFormChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="w-full rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#766B5C] focus:border-[#D4A64F]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#D7C5A9]">
                Assign SOC Role
              </label>

              <select
                name="role"
                value={form.role}
                onChange={handleFormChange}
                className="w-full rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none focus:border-[#D4A64F]"
              >
                {SOC_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-[#D4A64F] to-[#E7B65F] px-6 py-3 text-sm font-bold text-[#21180D] shadow-lg shadow-[#D4A64F]/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Creating..." : "+ Create SOC Member"}
            </button>

            <p className="text-xs text-[#93836D]">
              New members must change their temporary password after login.
            </p>
          </div>
        </form>
      </div>

      {/* MEMBERS TABLE */}
      <div className="overflow-hidden rounded-2xl border border-[#59452B] bg-gradient-to-br from-[#292219] to-[#1C1813]">

        <div className="border-b border-[#59452B] p-5 sm:p-6">
          <h2 className="text-xl font-bold">SOC Team Members</h2>
          <p className="mt-1 text-sm text-[#A99B88]">
            View and manage registered SOC accounts.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none placeholder:text-[#766B5C] focus:border-[#D4A64F]"
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none focus:border-[#D4A64F]"
            >
              <option value="all">All SOC Roles</option>
              {SOC_ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>

          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#B9A68C]">
            Loading SOC members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-semibold text-[#E7B65F]">
              No SOC Members Found
            </p>
            <p className="mt-2 text-sm text-[#93836D]">
              Create a new SOC member or change your search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-[#17140F] text-xs uppercase tracking-wider text-[#B9A68C]">
                <tr>
                  <th className="px-5 py-4">Member</th>
                  <th className="px-5 py-4">SOC Role</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Last Login</th>
                  <th className="px-5 py-4">Password</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#59452B]/60">
                {filteredMembers.map((member) => (
                  <tr
                    key={member.id}
                    className="transition hover:bg-[#3A2D1D]/40"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#F5EBDD]">
                        {member.full_name}
                      </p>
                      <p className="mt-1 text-xs text-[#A99B88]">
                        {member.email}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg border border-[#806333] bg-[#D4A64F]/10 px-3 py-1.5 text-xs font-medium text-[#E7B65F]">
                        {getRoleLabel(member.role)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          member.is_active
                            ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border border-red-500/30 bg-red-500/10 text-red-300"
                        }`}
                      >
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-[#B9A68C]">
                      {member.last_login_at
                        ? new Date(member.last_login_at).toLocaleString()
                        : "Never logged in"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-[#B9A68C]">
                        {member.must_change_password
                          ? "Change required"
                          : "Updated"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleStatusChange(member)}
                          className="rounded-lg border border-[#806333] px-3 py-2 text-xs font-semibold text-[#E7B65F] transition hover:bg-[#D4A64F]/10"
                        >
                          {member.is_active ? "Deactivate" : "Activate"}
                        </button>

                        <button
                          onClick={() => {
                            setPasswordMember(member);
                            setNewPassword("");
                            setError("");
                          }}
                          className="rounded-lg border border-[#276A78] px-3 py-2 text-xs font-semibold text-[#76C7D3] transition hover:bg-[#087F78]/10"
                        >
                          Reset Password
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        <div className="border-t border-[#59452B] px-5 py-4 text-xs text-[#93836D]">
          Showing {filteredMembers.length} of {members.length} SOC members
        </div>

      </div>

      {/* RESET PASSWORD MODAL */}
      {passwordMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md rounded-2xl border border-[#806333] bg-gradient-to-br from-[#30271D] to-[#1C1813] p-6 shadow-2xl">

            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A64F]">
                Account Security
              </p>

              <h2 className="mt-2 text-xl font-bold">
                Reset Temporary Password
              </h2>

              <p className="mt-2 text-sm text-[#A99B88]">
                Set a new temporary password for{" "}
                <span className="font-semibold text-[#E7B65F]">
                  {passwordMember.full_name}
                </span>.
              </p>
            </div>

            <form onSubmit={handlePasswordReset}>
              <label className="mb-2 block text-sm text-[#D7C5A9]">
                New Temporary Password
              </label>

              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="w-full rounded-xl border border-[#5A4933] bg-[#17140F] px-4 py-3 text-sm text-white outline-none placeholder:text-[#766B5C] focus:border-[#D4A64F]"
              />

              <p className="mt-2 text-xs text-[#93836D]">
                Member will be required to change this password after login.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordMember(null);
                    setNewPassword("");
                  }}
                  className="rounded-xl border border-[#5A4933] px-4 py-2.5 text-sm text-[#D7C5A9] hover:bg-[#3A2D1D]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={resetting}
                  className="rounded-xl bg-[#D4A64F] px-5 py-2.5 text-sm font-bold text-[#21180D] hover:brightness-110 disabled:opacity-50"
                >
                  {resetting ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
