
import { NavLink, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  LayoutDashboard,
  ScanSearch,
  History,
  Bell,
  Bot,
  UserRound,
  Settings,
  LogOut,
  X,
  ShieldAlert,
} from "lucide-react";

const menuItems = [
  {
    title: "Dashboard",
    path: "/user-dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  {
    title: "Security Scan",
    path: "/user-dashboard/scan",
    icon: ScanSearch,
  },
  {
    title: "Scan History",
    path: "/user-dashboard/history",
    icon: History,
  },
  {
    title: "Security Alerts",
    path: "/user-dashboard/alerts",
    icon: Bell,
  },
  {
    title: "AI Assistant",
    path: "/user-dashboard/assistant",
    icon: Bot,
  },
  {
    title: "My Profile",
    path: "/user-dashboard/profile",
    icon: UserRound,
  },
  {
    title: "Settings",
    path: "/user-dashboard/settings",
    icon: Settings,
  },
];

function UserSidebar({ isOpen, onClose }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("sentinelai_token");
    localStorage.removeItem("sentinelai_user");
    navigate("/login", { replace: true });
  };

  const getUser = () => {
    try {
      return JSON.parse(localStorage.getItem("sentinelai_user")) || {};
    } catch {
      return {};
    }
  };

  const user = getUser();
  const userName = user.fullName || user.full_name || "User";
  const firstLetter = userName.charAt(0).toUpperCase();

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-[270px] flex-col border-r border-[#D6A64D]/20 bg-[#100F0D] text-[#F5EBDD] shadow-[10px_0_45px_rgba(0,0,0,0.35)] transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="flex h-[82px] items-center justify-between border-b border-[#D6A64D]/15 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D6A64D]/50 bg-[#D6A64D]/10 shadow-[0_0_18px_rgba(214,166,77,0.15)]">
              <ShieldCheck size={24} className="text-[#E8B968]" />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-[0.13em]">
                SENTINEL<span className="text-[#E8B968]">AI</span>
              </h1>
              <p className="text-[9px] tracking-[0.19em] text-[#A99A83]">
                USER SECURITY PORTAL
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-[#B9AA94] hover:bg-white/5 lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        {/* User Profile */}
        <div className="mx-4 mt-6 rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#D6A64D]/10 to-transparent p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D6A64D]/60 bg-[#D6A64D]/15 text-lg font-bold text-[#E8B968]">
              {firstLetter}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#FFF7E9]">
                {userName}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[10px] text-[#B9AA94]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C9A45D]" />
                Normal User
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="px-5 pb-3 pt-8">
          <p className="text-[10px] font-bold tracking-[0.22em] text-[#8D806D]">
            MAIN MENU
          </p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 pb-4">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 overflow-hidden rounded-xl px-4 py-3.5 text-[13px] font-medium transition-all duration-300 ${
                    isActive
                      ? "border border-[#D6A64D]/30 bg-gradient-to-r from-[#D6A64D]/20 to-[#D6A64D]/5 text-[#F3CA83] shadow-[0_0_18px_rgba(214,166,77,0.08)]"
                      : "border border-transparent text-[#B7AA97] hover:border-[#D6A64D]/15 hover:bg-white/[0.04] hover:text-[#F5D49B]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#E8B968] shadow-[0_0_10px_#E8B968]" />
                    )}

                    <Icon
                      size={18}
                      className={`transition-all duration-300 ${
                        isActive
                          ? "text-[#E8B968]"
                          : "text-[#968773] group-hover:text-[#E8B968]"
                      }`}
                    />

                    <span>{item.title}</span>

                    {isActive && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#E8B968] shadow-[0_0_8px_#E8B968]" />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Security Status */}
        <div className="mx-4 mb-4 rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/[0.06] p-3">
          <div className="flex items-center gap-2">
            <ShieldAlert size={17} className="text-[#E8B968]" />
            <p className="text-xs font-semibold text-[#E8D2AD]">
              Security Center
            </p>
          </div>
          <p className="mt-2 text-[10px] leading-5 text-[#A99A83]">
            Stay alert. Scan suspicious links and messages before opening.
          </p>
        </div>

        {/* Logout */}
        <div className="border-t border-[#D6A64D]/15 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-3 text-sm font-medium text-[#C1AFA0] transition-all duration-300 hover:border-red-400/20 hover:bg-red-500/10 hover:text-red-300"
          >
            <LogOut size={18} />
            Logout
          </button>

          <p className="mt-3 text-center text-[9px] tracking-wider text-[#716657]">
            SENTINELAI SECURITY PORTAL
          </p>
        </div>
      </aside>
    </>
  );
}

export default UserSidebar;
