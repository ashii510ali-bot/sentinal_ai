
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  UserRound,
  ArrowRight,
  LoaderCircle,
  Activity,
  Building2,
  AlertCircle,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

const normalizeRole = (role) =>
  String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to login. Please try again.");
      }

      if (!data.success || !data.token || !data.user) {
        throw new Error("Invalid login response from server.");
      }

      const role = normalizeRole(data.user.role);

      const isSuperAdmin = role === "super_admin";
      const isNormalUser = ["user", "employee"].includes(role);
      const isSOCMember = SOC_ROLES.includes(role);

      if (!isSuperAdmin && !isNormalUser && !isSOCMember) {
        throw new Error(
          "Your account does not have access to any SentinelAI portal."
        );
      }

      const mustChangePassword =
        data.user.mustChangePassword === true ||
        data.user.must_change_password === true;

      const user = {
        ...data.user,
        role,
        mustChangePassword,
      };

      // Save authenticated session
      localStorage.setItem("sentinelai_token", data.token);
      localStorage.setItem("sentinelai_user", JSON.stringify(user));

      // Force temporary password change
      if (mustChangePassword) {
        navigate("/change-password", {
          replace: true,
        });
        return;
      }

      // Role-based dashboard navigation
      if (isSuperAdmin) {
        navigate("/admin/dashboard", {
          replace: true,
        });
      } else if (isNormalUser) {
        navigate("/user-dashboard", {
          replace: true,
        });
      } else if (isSOCMember) {
        navigate("/soc-dashboard", {
          replace: true,
        });
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sentinel-auth relative isolate min-h-screen overflow-hidden text-[#FFF8EC]">

      <style>{`
        .sentinel-auth {
          background: #100D0A;
        }

        .sentinel-auth::before {
          content: "";
          position: absolute;
          inset: -7px;
          z-index: -2;
          background-image: url("/videos/bg.jpg");
          background-size: cover;
          background-position: center;
          filter: brightness(1.18) blur(2px);
          transform: scale(1.02);
        }

        .sentinel-auth::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          background: linear-gradient(
            90deg,
            rgba(12, 9, 6, 0.24),
            rgba(12, 9, 6, 0.36)
          );
          pointer-events: none;
        }

        .auth-card {
          background: linear-gradient(
            145deg,
            rgba(29, 25, 21, 0.84),
            rgba(17, 15, 13, 0.82)
          );
          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);
          border: 1px solid rgba(239, 190, 111, 0.65);
          box-shadow:
            0 0 35px rgba(223, 160, 71, 0.20),
            0 25px 80px rgba(0, 0, 0, 0.55),
            inset 0 1px 0 rgba(255, 255, 255, 0.16);
        }

        .auth-input {
          background: rgba(15, 14, 13, 0.72) !important;
          color: #FFF8EC !important;
          border: 1px solid rgba(235, 204, 161, 0.35);
          outline: none;
          transition: 0.25s ease;
          color-scheme: dark;
        }

        .auth-input::placeholder {
          color: rgba(236, 220, 197, 0.70);
        }

        .auth-input:focus {
          border-color: #EFC477;
          box-shadow: 0 0 15px rgba(232, 178, 91, 0.22);
        }

        .auth-input:-webkit-autofill,
        .auth-input:-webkit-autofill:hover,
        .auth-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #FFF8EC !important;
          -webkit-box-shadow: 0 0 0 1000px #29221c inset !important;
        }

        .auth-gold-button {
          background: linear-gradient(100deg, #F1D08D, #C48B3C, #F4D28D);
          color: #24180D;
          box-shadow: 0 0 22px rgba(224, 168, 83, 0.25);
          transition: 0.3s ease;
        }

        .auth-gold-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 0 32px rgba(240, 184, 91, 0.48);
        }

        .auth-feature {
          background: rgba(20, 17, 13, 0.70);
          border: 1px solid rgba(232, 185, 104, 0.48);
          box-shadow: 0 8px 25px rgba(0,0,0,0.25);
          backdrop-filter: blur(12px);
          transition: 0.3s ease;
        }

        .auth-feature:hover {
          transform: translateY(-4px);
          border-color: rgba(255, 218, 151, 0.85);
          box-shadow: 0 0 20px rgba(220, 166, 83, 0.18);
        }

        .auth-enter {
          animation: authEnter 0.7s ease both;
        }

        @keyframes authEnter {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .auth-light {
          position: absolute;
          height: 2px;
          background: linear-gradient(
            90deg,
            transparent,
            #F4CE8B,
            transparent
          );
          filter: blur(2px);
          animation: lightMove 5s ease-in-out infinite;
        }

        @keyframes lightMove {
          0%, 100% {
            opacity: .25;
            transform: translateX(-12px);
          }
          50% {
            opacity: .9;
            transform: translateX(12px);
          }
        }

        @media (max-width: 1023px) {
          .auth-left {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .sentinel-auth *,
          .sentinel-auth *::before,
          .sentinel-auth *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className="auth-light left-0 top-[18%] z-0 w-1/2" />
      <div className="auth-light right-0 top-[78%] z-0 w-1/3" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-5 sm:px-10 lg:px-14">
        <Link to="/login" className="flex items-center gap-3">
          <ShieldCheck
            size={42}
            className="text-[#E8B968] drop-shadow-[0_0_12px_rgba(234,184,104,.55)]"
          />

          <div>
            <h1 className="text-xl font-bold tracking-[.13em]">
              SENTINEL<span className="text-[#E5B35F]">AI</span>
            </h1>

            <p className="text-[10px] tracking-[.18em] text-[#F0DEC4]">
              INTELLIGENT CYBER DEFENSE
            </p>
          </div>
        </Link>

        <p className="text-xs text-[#FFF1DC]">
          New to SentinelAI?
          <Link
            to="/register"
            className="ml-2 font-bold text-[#F4C778] hover:text-white"
          >
            Sign Up →
          </Link>
        </p>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-85px)] max-w-[1450px] items-center gap-10 px-5 pb-8 pt-3 lg:grid-cols-[1fr_450px] lg:px-14 xl:grid-cols-[1fr_470px]">

        {/* Left Information Section */}
        <section className="auth-left auth-enter flex min-h-[550px] flex-col justify-between py-8">
          <div className="max-w-xl pl-5">
            <p className="mb-3 text-xs font-semibold tracking-[.28em] text-[#F2C879]">
              NEXT GENERATION CYBER SECURITY
            </p>

            <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
              Welcome Back
              <span className="block text-[#F0BD68]">
                Secure Your Digital World
              </span>
            </h2>

            <p className="mt-4 max-w-md text-base leading-7 text-[#FFF0D8]">
              Access your intelligent security platform, monitor threats,
              investigate suspicious activity and protect your organization
              with AI-powered cyber defense.
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid max-w-[650px] grid-cols-3 gap-3">
            <div className="auth-feature rounded-2xl p-4 text-center">
              <ShieldCheck
                size={25}
                className="mx-auto mb-3 text-[#F1C477]"
              />
              <p className="text-xs font-semibold text-white">
                Threat Protection
              </p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">
                Stay protected
              </p>
            </div>

            <div className="auth-feature rounded-2xl p-4 text-center">
              <Activity
                size={25}
                className="mx-auto mb-3 text-[#F1C477]"
              />
              <p className="text-xs font-semibold text-white">
                AI Monitoring
              </p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">
                Smart detection
              </p>
            </div>

            <div className="auth-feature rounded-2xl p-4 text-center">
              <Building2
                size={25}
                className="mx-auto mb-3 text-[#F1C477]"
              />
              <p className="text-xs font-semibold text-white">
                Cyber Intelligence
              </p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">
                Better insights
              </p>
            </div>
          </div>
        </section>

        {/* Login Form */}
        <section className="auth-enter mx-auto w-full max-w-[470px]">
          <div className="auth-card relative overflow-hidden rounded-[26px] px-6 py-8 sm:px-9">

            <div className="absolute left-10 right-10 top-0 h-px bg-gradient-to-r from-transparent via-[#FFE0A5] to-transparent" />

            {/* Form Heading */}
            <div className="mb-7 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#E4B15E]/70 bg-[#D49B45]/15 shadow-[0_0_22px_rgba(225,170,83,.25)]">
                <UserRound size={23} className="text-[#F0C477]" />
              </div>

              <h2 className="text-2xl font-bold">
                Welcome Back
              </h2>

              <p className="mt-1 text-sm text-[#E9D7BE]">
                Sign in to your SentinelAI account
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">

              {/* Email */}
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]"
                />

                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  placeholder="Email Address"
                  disabled={loading}
                  className="auth-input w-full rounded-full px-11 py-3.5 text-sm disabled:opacity-60"
                />
              </div>

              {/* Password */}
              <div className="relative">
                <LockKeyhole
                  size={16}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]"
                />

                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  disabled={loading}
                  className="auth-input w-full rounded-full py-3.5 pl-11 pr-12 text-sm disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E9D5B8] transition hover:text-[#F4C778]"
                >
                  {showPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-2.5 text-xs text-red-200">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="auth-gold-button flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    Sign In to SentinelAI
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#D8B77C]/30" />

              <span className="text-[10px] font-semibold tracking-[.18em] text-[#EBD6B8]">
                SECURE LOGIN
              </span>

              <div className="h-px flex-1 bg-[#D8B77C]/30" />
            </div>

            <p className="text-center text-xs text-[#F1E2CB]">
              Don't have an account?
              <Link
                to="/register"
                className="ml-1 font-bold text-[#F4C778] hover:text-white"
              >
                Create Account
              </Link>
            </p>

            <p className="mt-5 text-center text-[10px] leading-5 text-[#D5C2A6]">
              Authorized access only. Your account permissions determine
              which SentinelAI portal you can access.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Login;
