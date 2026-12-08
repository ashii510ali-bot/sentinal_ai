
import { NavLink, useNavigate } from "react-router-dom";

const navigation = [
  {
    name: "Dashboard Overview",
    path: "/admin/dashboard",
    icon: "📊",
  },
  {
    name: "User Management",
    path: "/admin/users",
    icon: "👤",
  },
  {
    name: "Role & Permissions",
    path: "/admin/roles",
    icon: "🛡️",
  },
  {
    name: "SOC Team Management",
    path: "/admin/soc-team",
    icon: "👥",
  },
  {
    name: "Security Monitoring",
    path: "/admin/security-monitoring",
    icon: "🔐",
  },
  {
    name: "AI Agent Management",
    path: "/admin/ai-agents",
    icon: "🤖",
  },
  {
    name: "Reports Management",
    path: "/admin/reports",
    icon: "📑",
  },
  {
    name: "System Settings",
    path: "/admin/settings",
    icon: "⚙️",
  },
];

export default function AdminSidebar({
  sidebarOpen,
  setSidebarOpen,
}) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("sentinelai_token");
    localStorage.removeItem("sentinelai_user");

    setSidebarOpen(false);
    navigate("/login", { replace: true });
  };

  const handleNavigation = () => {
    setSidebarOpen(false);
  };

  return (
    <>
      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-black/70 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 flex-col
          border-r border-[#59452B]
          bg-gradient-to-b from-[#211B13] to-[#15120E]
          transition-transform duration-300 ease-in-out
          ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full"
          }
          lg:translate-x-0
        `}
      >
        {/* BRAND */}
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-[#59452B] px-6">
          <div>
            <h1 className="text-xl font-bold tracking-wide text-[#E7B65F]">
              SENTINEL
              <span className="text-[#F5EBDD]">AI</span>
            </h1>

            <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#A99B88]">
              Administration Portal
            </p>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg px-2 py-1 text-2xl text-[#B9A68C] transition hover:bg-[#30271D] hover:text-[#E7B65F] lg:hidden"
          >
            ×
          </button>
        </div>

        {/* ADMIN PROFILE */}
        <div className="mx-4 mt-6 shrink-0 rounded-xl border border-[#59452B] bg-[#30271D]/70 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#806333] bg-gradient-to-br from-[#D4A64F] to-[#806333] text-lg font-bold text-[#21180D]">
              A
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F5EBDD]">
                Super Admin
              </p>

              <p className="mt-1 text-xs text-[#B9A68C]">
                System Administrator
              </p>
            </div>
          </div>
        </div>

        {/* NAVIGATION */}
        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#8F806C]">
            Administration
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={handleNavigation}
                className={({ isActive }) =>
                  `
                    flex items-center gap-3
                    rounded-xl border px-4 py-3
                    text-sm font-medium
                    transition-all duration-200
                    ${
                      isActive
                        ? "border-[#806333] bg-gradient-to-r from-[#D4A64F]/20 to-[#806333]/10 text-[#E7B65F] shadow-lg shadow-[#D4A64F]/5"
                        : "border-transparent text-[#B9A68C] hover:border-[#59452B] hover:bg-[#30271D] hover:text-[#F5EBDD]"
                    }
                  `
                }
              >
                <span className="flex w-6 shrink-0 items-center justify-center text-lg">
                  {item.icon}
                </span>

                <span className="truncate">
                  {item.name}
                </span>
              </NavLink>
            ))}
          </nav>

          {/* SYSTEM STATUS */}
          <div className="mt-8 rounded-xl border border-[#276A78]/40 bg-[#087F78]/10 p-4">
            <p className="text-xs font-semibold text-[#76C7D3]">
              System Status
            </p>

            <div className="mt-3 flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

              <span className="text-xs text-[#B9A68C]">
                Admin Portal
              </span>
            </div>
          </div>
        </div>

        {/* SIDEBAR FOOTER */}
        <div className="shrink-0 border-t border-[#59452B] p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#C9A18C] transition hover:bg-red-500/10 hover:text-red-300"
          >
            <span className="text-lg">↪</span>
            Logout
          </button>

          <p className="mt-3 text-center text-[10px] text-[#766B5C]">
            SentinelAI Administration
          </p>
        </div>
      </aside>
    </>
  );
}
