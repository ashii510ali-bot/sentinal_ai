
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck, User, Mail, LockKeyhole, Eye, EyeOff,
  Building2, UserRound, ArrowRight, LoaderCircle, Activity,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Register() {
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState("individual");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    organization: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setMessage("");
    setSuccess(false);

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (formData.password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (accountType === "organization" && !formData.organization.trim()) {
      setMessage("Enter your organization name.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim(),
          password: formData.password,
          accountType,
          organization:
            accountType === "organization"
              ? formData.organization.trim()
              : null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      setSuccess(true);
      setMessage("Account created successfully!");
      setTimeout(() => navigate("/login"), 1200);
    } catch (error) {
      setMessage(error.message || "Unable to connect to server.");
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
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .auth-light {
          position: absolute;
          height: 2px;
          background: linear-gradient(90deg, transparent, #F4CE8B, transparent);
          filter: blur(2px);
          animation: lightMove 5s ease-in-out infinite;
        }

        @keyframes lightMove {
          0%,100% { opacity: .25; transform: translateX(-12px); }
          50% { opacity: .9; transform: translateX(12px); }
        }

        @media (max-width: 1023px) {
          .auth-left { display: none; }
        }

        @media (prefers-reduced-motion: reduce) {
          .sentinel-auth *, .sentinel-auth *::before, .sentinel-auth *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className="auth-light left-0 top-[18%] z-0 w-1/2" />
      <div className="auth-light right-0 top-[78%] z-0 w-1/3" />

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
          Already registered?
          <Link to="/login" className="ml-2 font-bold text-[#F4C778] hover:text-white">
            Login →
          </Link>
        </p>
      </header>

      <main className="relative z-10 mx-auto grid min-h-[calc(100vh-85px)] max-w-[1450px] items-center gap-10 px-5 pb-8 pt-3 lg:grid-cols-[1fr_450px] lg:px-14 xl:grid-cols-[1fr_470px]">

        <section className="auth-left auth-enter flex min-h-[550px] flex-col justify-between py-8">
          <div className="max-w-xl pl-5">
            <p className="mb-3 text-xs font-semibold tracking-[.28em] text-[#F2C879]">
              NEXT GENERATION CYBER SECURITY
            </p>
            <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
              Create Your
              <span className="block text-[#F0BD68]">Secure Account</span>
            </h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[#FFF0D8]">
              Build a safer digital environment with intelligent threat
              monitoring and AI-powered security.
            </p>
          </div>

          <div className="grid max-w-[650px] grid-cols-3 gap-3">
            <div className="auth-feature rounded-2xl p-4 text-center">
              <ShieldCheck size={25} className="mx-auto mb-3 text-[#F1C477]" />
              <p className="text-xs font-semibold text-white">Threat Protection</p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">Stay protected</p>
            </div>

            <div className="auth-feature rounded-2xl p-4 text-center">
              <Activity size={25} className="mx-auto mb-3 text-[#F1C477]" />
              <p className="text-xs font-semibold text-white">AI Monitoring</p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">Smart detection</p>
            </div>

            <div className="auth-feature rounded-2xl p-4 text-center">
              <Building2 size={25} className="mx-auto mb-3 text-[#F1C477]" />
              <p className="text-xs font-semibold text-white">Cyber Intelligence</p>
              <p className="mt-1 text-[10px] text-[#E8D7BD]">Better insights</p>
            </div>
          </div>
        </section>

        <section className="auth-enter mx-auto w-full max-w-[470px]">
          <div className="auth-card relative overflow-hidden rounded-[26px] px-6 py-6 sm:px-9">
            <div className="absolute left-10 right-10 top-0 h-px bg-gradient-to-r from-transparent via-[#FFE0A5] to-transparent" />

            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#E4B15E]/70 bg-[#D49B45]/15 shadow-[0_0_22px_rgba(225,170,83,.25)]">
                <UserRound size={23} className="text-[#F0C477]" />
              </div>
              <h2 className="text-2xl font-bold">Create Account</h2>
              <p className="mt-1 text-sm text-[#E9D7BE]">
                Join the SentinelAI security platform
              </p>
            </div>

            <form onSubmit={handleRegister} className="space-y-3">

              <div className="grid grid-cols-2 rounded-full border border-[#D7B77E]/40 bg-black/30 p-1">
                <button
                  type="button"
                  onClick={() => setAccountType("individual")}
                  className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-xs transition ${
                    accountType === "individual"
                      ? "bg-gradient-to-r from-[#EAC47A] to-[#B77B32] font-bold text-[#24180D]"
                      : "text-[#E9DCCB] hover:text-white"
                  }`}
                >
                  <UserRound size={15} /> Individual
                </button>

                <button
                  type="button"
                  onClick={() => setAccountType("organization")}
                  className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-xs transition ${
                    accountType === "organization"
                      ? "bg-gradient-to-r from-[#EAC47A] to-[#B77B32] font-bold text-[#24180D]"
                      : "text-[#E9DCCB] hover:text-white"
                  }`}
                >
                  <Building2 size={15} /> Organization
                </button>
              </div>

              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]" />
                <input
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  autoComplete="name"
                  placeholder="Full Name"
                  className="auth-input w-full rounded-full px-11 py-3 text-sm"
                />
              </div>

              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]" />
                <input
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                  placeholder="Email Address"
                  className="auth-input w-full rounded-full px-11 py-3 text-sm"
                />
              </div>

              {accountType === "organization" && (
                <div className="relative">
                  <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]" />
                  <input
                    name="organization"
                    value={formData.organization}
                    onChange={handleChange}
                    required
                    placeholder="Organization Name"
                    className="auth-input w-full rounded-full px-11 py-3 text-sm"
                  />
                </div>
              )}

              <div className="relative">
                <LockKeyhole size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]" />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Password (minimum 8 characters)"
                  className="auth-input w-full rounded-full py-3 pl-11 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E9D5B8] hover:text-[#F4C778]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div className="relative">
                <LockKeyhole size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#E6B665]" />
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="Confirm Password"
                  className="auth-input w-full rounded-full py-3 pl-11 pr-11 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#E9D5B8] hover:text-[#F4C778]"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-2 px-1 pt-1 text-xs leading-5 text-[#F1E2CB]">
                <input type="checkbox" required className="mt-1 accent-[#D9A64F]" />
                <span>I agree to the Terms of Service and Privacy Policy.</span>
              </label>

              {message && (
                <p className={`rounded-xl border px-3 py-2.5 text-xs ${
                  success
                    ? "border-green-400/40 bg-green-500/15 text-green-200"
                    : "border-red-400/40 bg-red-500/15 text-red-200"
                }`}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="auth-gold-button flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create Secure Account
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#D8B77C]/30" />
              <span className="text-[10px] font-semibold tracking-[.18em] text-[#EBD6B8]">
                SECURE REGISTRATION
              </span>
              <div className="h-px flex-1 bg-[#D8B77C]/30" />
            </div>

            <p className="text-center text-xs text-[#F1E2CB]">
              Already have an account?
              <Link to="/login" className="ml-1 font-bold text-[#F4C778] hover:text-white">
                Login
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Register;
