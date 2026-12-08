import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { getDashboardPath } from "../../components/ProtectedRoute";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

function ForcePasswordChange() {
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from temporary password.");
      return;
    }

    const token = localStorage.getItem("sentinelai_token");
    const storedUser = localStorage.getItem("sentinelai_user");

    if (!token || !storedUser) {
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/change-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password change failed.");
      }

      const user = JSON.parse(storedUser);

      const updatedUser = {
        ...user,
        mustChangePassword: false,
        must_change_password: false,
      };

      localStorage.setItem(
        "sentinelai_user",
        JSON.stringify(updatedUser)
      );

      setMessage("Password changed successfully. Redirecting...");

      setTimeout(() => {
        navigate(getDashboardPath(updatedUser.role), {
          replace: true,
        });
      }, 700);
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#100D09] px-4 py-8 text-[#F4EBDD]">
      <div className="absolute inset-0">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover opacity-60"
        >
          <source src="/videos/bg.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[#100D09]/65" />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#C99B45]/30 bg-[#211A12]/90 p-7 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex justify-center">
          <div className="rounded-2xl border border-[#D4A64F]/40 bg-[#D4A64F]/10 p-4">
            <LockKeyhole className="h-8 w-8 text-[#D4A64F]" />
          </div>
        </div>

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#F4EBDD]">
            Change Your Password
          </h1>

          <p className="mt-2 text-sm leading-6 text-[#B9AA92]">
            Your administrator provided a temporary password.
            Create a new password before accessing SentinelAI.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm text-[#D8C7A8]">
              Temporary Password
            </label>

            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-[#806438]/50 bg-[#120F0B]/80 px-4 py-3 text-sm outline-none focus:border-[#D4A64F]"
              placeholder="Enter temporary password"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#D8C7A8]">
              New Password
            </label>

            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-xl border border-[#806438]/50 bg-[#120F0B]/80 px-4 py-3 text-sm outline-none focus:border-[#D4A64F]"
              placeholder="Create new password"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-[#D8C7A8]">
              Confirm New Password
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-xl border border-[#806438]/50 bg-[#120F0B]/80 px-4 py-3 text-sm outline-none focus:border-[#D4A64F]"
              placeholder="Confirm new password"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B88735] to-[#E0B85E] px-4 py-3 font-semibold text-[#21170A] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck size={18} />
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#9E907A]">
          SentinelAI Security Portal
        </p>
      </div>
    </div>
  );
}

export default ForcePasswordChange;