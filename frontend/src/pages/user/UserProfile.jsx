
import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  ShieldCheck,
  Building2,
  CalendarDays,
  Clock3,
  Pencil,
  Save,
  X,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Crown,
  Fingerprint,
  KeyRound,
  Activity,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/auth";

function UserProfile() {
  const [profile, setProfile] = useState({});
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const token = localStorage.getItem("sentinelai_token");

  const getHeaders = () => ({
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  });

  const getProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/profile`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load profile.");
      }

      const userData = data.user || data.profile || data;

      setProfile(userData);
      setFullName(userData.fullName || userData.full_name || "");
      setEmail(userData.email || "");

      localStorage.setItem(
        "sentinelai_user",
        JSON.stringify(userData)
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");

      try {
        const savedUser = JSON.parse(
          localStorage.getItem("sentinelai_user")
        ) || {};

        setProfile(savedUser);
        setFullName(savedUser.fullName || savedUser.full_name || "");
        setEmail(savedUser.email || "");
      } catch {
        setProfile({});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getProfile();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    if (fullName.trim().length < 2) {
      setError("Full name must contain at least 2 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          fullName: fullName.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile update failed.");
      }

      const updatedUser = {
        ...profile,
        ...(data.user || data.profile || {}),
        fullName: fullName.trim(),
        full_name: fullName.trim(),
      };

      setProfile(updatedUser);

      localStorage.setItem(
        "sentinelai_user",
        JSON.stringify(updatedUser)
      );

      setEditing(false);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setFullName(profile.fullName || profile.full_name || "");
    setEditing(false);
    setError("");
    setMessage("");
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();

    if (!passwordData.currentPassword || !passwordData.newPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/change-password`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password update failed.");
      }

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setShowPasswordForm(false);
      setMessage("Your password has been changed successfully.");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const accountType = profile.accountType || profile.account_type || "Standard";
  const role = profile.role || "User";
  const organization =
    profile.organizationName || profile.organization_name || "Not assigned";

  const isActive =
    profile.isActive !== undefined
      ? profile.isActive
      : profile.is_active;

  const initials = (fullName || "User")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={32}
            className="mx-auto animate-spin text-[#D6A64D]"
          />
          <p className="mt-4 text-sm text-[#A99A83]">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Page Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-[#D6A64D]">
              ACCOUNT MANAGEMENT
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5EBD8] sm:text-4xl">
              My Profile
            </h1>

            <p className="mt-2 text-sm text-[#A99A83]">
              Manage your personal information and account security.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-[#D6A64D]/20 bg-[#D6A64D]/5 px-4 py-2">
            <ShieldCheck size={16} className="text-[#D6A64D]" />
            <span className="text-xs font-medium text-[#E8C98F]">
              Secure Account
            </span>
          </div>
        </div>

        {/* Notifications */}
        {(message || error) && (
          <div
            className={`mb-6 flex items-center gap-3 rounded-xl border p-4 ${
              error
                ? "border-red-500/20 bg-red-500/10 text-red-300"
                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {error ? (
              <AlertCircle size={19} />
            ) : (
              <CheckCircle2 size={19} />
            )}

            <p className="text-sm">{error || message}</p>

            <button
              onClick={() => {
                setError("");
                setMessage("");
              }}
              className="ml-auto text-current opacity-70 hover:opacity-100"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Profile Hero */}
        <div className="relative mb-6 overflow-hidden rounded-3xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#211C13] via-[#171510] to-[#11110F] p-6 shadow-[0_15px_50px_rgba(0,0,0,0.25)] sm:p-8">

          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#D6A64D]/10 blur-[90px]" />

          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-[#B98A38]/10 blur-[80px]" />

          <div className="relative flex flex-col items-center gap-6 sm:flex-row">

            {/* Avatar */}
            <div className="relative">
              <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-[#D6A64D]/60 bg-gradient-to-br from-[#D6A64D]/30 to-[#5D431E]/30 text-3xl font-bold text-[#F5D28B] shadow-[0_0_35px_rgba(214,166,77,0.15)]">
                {initials || "U"}
              </div>

              <div className="absolute bottom-1 right-1 h-5 w-5 rounded-full border-[3px] border-[#211C13] bg-emerald-400" />
            </div>

            {/* User Details */}
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="text-2xl font-bold text-[#F5EBD8]">
                  {fullName || "User"}
                </h2>

                <span className="rounded-full border border-[#D6A64D]/30 bg-[#D6A64D]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#E8C98F]">
                  {role.replaceAll("_", " ")}
                </span>
              </div>

              <p className="mt-2 flex items-center justify-center gap-2 text-sm text-[#A99A83] sm:justify-start">
                <Mail size={15} />
                {email}
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-3 sm:justify-start">
                <span className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-[#D8CBB7]">
                  <Fingerprint size={15} className="text-[#D6A64D]" />
                  {accountType}
                </span>

                <span className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-[#D8CBB7]">
                  <Activity size={15} className="text-[#D6A64D]" />
                  {isActive === false ? "Inactive" : "Active"}
                </span>
              </div>
            </div>

            {/* Edit Button */}
            {!editing && (
              <button
                onClick={() => {
                  setEditing(true);
                  setMessage("");
                  setError("");
                }}
                className="flex items-center gap-2 rounded-xl border border-[#D6A64D]/40 bg-[#D6A64D]/10 px-5 py-3 text-sm font-semibold text-[#E8C98F] transition hover:bg-[#D6A64D]/20"
              >
                <Pencil size={16} />
                Edit Profile
              </button>
            )}
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Personal Information */}
          <div className="space-y-6 lg:col-span-2">

            <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-[#D6A64D]/10 p-3">
                  <UserRound size={21} className="text-[#E8B968]" />
                </div>

                <div>
                  <h3 className="font-semibold text-[#F5EBD8]">
                    Personal Information
                  </h3>
                  <p className="mt-1 text-xs text-[#8D806D]">
                    Your basic account information
                  </p>
                </div>
              </div>

              <form onSubmit={handleUpdateProfile}>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                  {/* Full Name */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#B9A98F]">
                      Full Name
                    </label>

                    <div className="relative">
                      <UserRound
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D6A64D]"
                      />

                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={!editing || saving}
                        className="w-full rounded-xl border border-white/10 bg-[#0F0E0C] py-3 pl-11 pr-4 text-sm text-[#F5EBD8] outline-none transition placeholder:text-[#6F6658] focus:border-[#D6A64D]/60 disabled:cursor-not-allowed disabled:opacity-70"
                        placeholder="Enter your full name"
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#B9A98F]">
                      Email Address
                    </label>

                    <div className="relative">
                      <Mail
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D6A64D]"
                      />

                      <input
                        type="email"
                        value={email}
                        disabled
                        className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#0F0E0C] py-3 pl-11 pr-4 text-sm text-[#F5EBD8]/70 outline-none"
                      />
                    </div>

                    <p className="mt-2 text-[10px] text-[#817563]">
                      Email address cannot be changed here.
                    </p>
                  </div>

                  {/* Account Type */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#B9A98F]">
                      Account Type
                    </label>

                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3">
                      <Crown size={17} className="text-[#D6A64D]" />
                      <span className="text-sm text-[#D8CBB7]">
                        {accountType}
                      </span>
                    </div>
                  </div>

                  {/* Role */}
                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#B9A98F]">
                      Account Role
                    </label>

                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3">
                      <ShieldCheck size={17} className="text-[#D6A64D]" />
                      <span className="text-sm capitalize text-[#D8CBB7]">
                        {role.replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>

                  {/* Organization */}
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-xs font-medium text-[#B9A98F]">
                      Organization
                    </label>

                    <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3">
                      <Building2 size={17} className="text-[#D6A64D]" />
                      <span className="text-sm text-[#D8CBB7]">
                        {organization}
                      </span>
                    </div>
                  </div>
                </div>

                {editing && (
                  <div className="mt-7 flex flex-wrap gap-3 border-t border-white/5 pt-6">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D6A64D] to-[#A8782D] px-6 py-3 text-sm font-bold text-[#17120A] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <Save size={16} />
                      )}
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      disabled={saving}
                      className="flex items-center gap-2 rounded-xl border border-white/10 px-6 py-3 text-sm text-[#B9A98F] transition hover:bg-white/5"
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Account Security */}
            <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-[#D6A64D]/10 p-3">
                    <LockKeyhole size={21} className="text-[#E8B968]" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#F5EBD8]">
                      Account Security
                    </h3>
                    <p className="mt-1 text-xs text-[#8D806D]">
                      Keep your account protected
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowPasswordForm(!showPasswordForm);
                    setError("");
                    setMessage("");
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#D6A64D]/30 bg-[#D6A64D]/10 px-4 py-2.5 text-xs font-semibold text-[#E8C98F] transition hover:bg-[#D6A64D]/20"
                >
                  <KeyRound size={15} />
                  {showPasswordForm ? "Close Form" : "Change Password"}
                </button>
              </div>

              {showPasswordForm && (
                <form
                  onSubmit={handlePasswordChange}
                  className="mt-6 space-y-4 border-t border-white/5 pt-6"
                >
                  {/* Current Password */}
                  <div>
                    <label className="mb-2 block text-xs text-[#B9A98F]">
                      Current Password
                    </label>

                    <div className="relative">
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            currentPassword: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3 pr-12 text-sm text-[#F5EBD8] outline-none focus:border-[#D6A64D]/60"
                        placeholder="Enter current password"
                        autoComplete="current-password"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowCurrentPassword(!showCurrentPassword)
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A99A83]"
                      >
                        {showCurrentPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="mb-2 block text-xs text-[#B9A98F]">
                      New Password
                    </label>

                    <div className="relative">
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData({
                            ...passwordData,
                            newPassword: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3 pr-12 text-sm text-[#F5EBD8] outline-none focus:border-[#D6A64D]/60"
                        placeholder="Enter new password"
                        autoComplete="new-password"
                      />

                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A99A83]"
                      >
                        {showNewPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>

                    <p className="mt-2 text-[10px] text-[#817563]">
                      Password must contain at least 8 characters.
                    </p>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="mb-2 block text-xs text-[#B9A98F]">
                      Confirm New Password
                    </label>

                    <input
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) =>
                        setPasswordData({
                          ...passwordData,
                          confirmPassword: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0F0E0C] px-4 py-3 text-sm text-[#F5EBD8] outline-none focus:border-[#D6A64D]/60"
                      placeholder="Confirm your new password"
                      autoComplete="new-password"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D6A64D] to-[#A8782D] px-6 py-3 text-sm font-bold text-[#17120A] transition hover:brightness-110 disabled:opacity-60"
                  >
                    <LockKeyhole size={16} />
                    {saving ? "Updating..." : "Update Password"}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Side Account Details */}
          <div className="space-y-6">

            {/* Account Overview */}
            <div className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5">
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-[#D6A64D]/10 p-3">
                  <Activity size={20} className="text-[#E8B968]" />
                </div>

                <div>
                  <h3 className="font-semibold text-[#F5EBD8]">
                    Account Overview
                  </h3>
                  <p className="mt-1 text-xs text-[#8D806D]">
                    Your account status
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#A99A83]">
                    Account Status
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                      isActive === false
                        ? "bg-red-500/10 text-red-400"
                        : "bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    {isActive === false ? "Inactive" : "Active"}
                  </span>
                </div>

                <div className="h-px bg-white/5" />

                <div>
                  <p className="text-xs text-[#A99A83]">
                    Account Created
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-sm text-[#E2D5C0]">
                    <CalendarDays size={16} className="text-[#D6A64D]" />
                    {formatDate(profile.createdAt || profile.created_at)}
                  </div>
                </div>

                <div className="h-px bg-white/5" />

                <div>
                  <p className="text-xs text-[#A99A83]">
                    Last Login
                  </p>
                  <div className="mt-2 flex items-center gap-2 text-sm text-[#E2D5C0]">
                    <Clock3 size={16} className="text-[#D6A64D]" />
                    {formatDate(
                      profile.lastLoginAt || profile.last_login_at
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Security Status */}
            <div className="relative overflow-hidden rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#211C13] to-[#14120E] p-5">
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#D6A64D]/10 blur-3xl" />

              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                  <ShieldCheck size={23} className="text-[#E8B968]" />
                </div>

                <h3 className="mt-4 font-semibold text-[#F5EBD8]">
                  Security Protection
                </h3>

                <p className="mt-2 text-xs leading-6 text-[#A99A83]">
                  Protect your SentinelAI account by using a strong,
                  unique password and keeping your login details private.
                </p>

                <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4">
                  <CheckCircle2 size={15} className="text-emerald-400" />
                  <span className="text-xs text-[#C9B99F]">
                    Account security settings available
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2 border-t border-white/5 py-5 text-center text-[11px] text-[#817563]">
          <ShieldCheck size={14} className="text-[#D6A64D]" />
          SentinelAI Account Center
          <span className="text-[#514839]">•</span>
          Your information is protected
        </div>

      </div>
    </div>
  );
}

export default UserProfile;
