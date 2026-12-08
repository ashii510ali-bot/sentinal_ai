
import {
  LayoutDashboard,
  ShieldAlert,
  Activity,
  Siren,
  Globe,
  Bot,
  FileText,
  Settings,
  Shield,
  ChevronRight,
  LockKeyhole,
  X,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const menuGroups = [
  {
    title: "MAIN MENU",
    items: [
      { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "SECURITY CENTER",
    items: [
      { name: "Phishing Detection", path: "/phishing", icon: ShieldAlert },
      { name: "Threat Detection", path: "/threats", icon: Activity },
      { name: "Incident Response", path: "/incidents", icon: Siren },
      { name: "Threat Intelligence", path: "/intelligence", icon: Globe },
    ],
  },
  {
    title: "AI INTELLIGENCE",
    items: [
      { name: "AI Assistant", path: "/assistant", icon: Bot },
      { name: "Reports", path: "/reports", icon: FileText },
    ],
  },
  {
    title: "PREFERENCES",
    items: [
      { name: "Settings", path: "/settings", icon: Settings },
    ],
  },
];

function Sidebar({ isOpen = false, onClose = () => {} }) {
  return (
    <aside
      className="
        group/sidebar relative flex
        h-full min-h-screen w-full
        flex-col overflow-hidden
        rounded-[22px]
        border border-[#665039]/35
        bg-[#211C17]
        text-[#F4EBDD]
        shadow-[10px_0_45px_rgba(0,0,0,0.30)]
        transition-all duration-300
        hover:border-[#D4A64F]/35
      "
    >
      {/* Background */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#30271E]/35 via-transparent to-[#17130F]/35" />

      {/* Logo Header */}
      <div className="relative z-10 flex h-[82px] shrink-0 items-center justify-between border-b border-[#725A3B]/25 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4A64F]/40 bg-[#D4A64F]/10 text-[#E0B86D] shadow-[0_0_18px_rgba(212,166,79,0.10)] transition-all duration-300 group-hover/sidebar:border-[#D4A64F]/60">
            <Shield size={24} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <h1 className="text-[19px] font-bold tracking-tight text-[#F4EBDD]">
              Sentinel<span className="text-[#E0B86D]">AI</span>
            </h1>

            <p className="mt-1 whitespace-nowrap text-[8px] font-semibold tracking-[2px] text-[#A69680]">
              SECURITY INTELLIGENCE
            </p>
          </div>
        </div>

        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4A64F]/20 text-[#CDBB9D] transition hover:bg-[#D4A64F]/10 hover:text-[#E8B65C] lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* System Status */}
      <div className="relative z-10 mx-4 mt-6 shrink-0 rounded-2xl border border-[#725A3B]/30 bg-gradient-to-br from-[#30271F] to-[#261F18] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-[#B7A58D]">
            SYSTEM STATUS
          </span>

          <span className="flex items-center gap-2 text-[11px] font-semibold text-[#DDB96F]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#DDB96F] shadow-[0_0_8px_rgba(221,185,111,0.7)]" />
            Online
          </span>
        </div>
      </div>

      {/* Main Menu Heading */}
      <div className="relative z-10 shrink-0 px-5 pb-3 pt-8">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4A64F]/80" />

          <p className="text-[10px] font-bold tracking-[0.22em] text-[#A18E73]">
            NAVIGATION
          </p>

          <span className="h-px flex-1 bg-gradient-to-r from-[#A9824B]/30 to-transparent" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 min-h-0 flex-1 space-y-7 overflow-y-auto px-4 pb-5 scrollbar-thin scrollbar-thumb-[#725A3B]/50 scrollbar-track-transparent">
        {menuGroups.map((group, groupIndex) => (
          <div
            key={group.title}
            className="animate-[sidebarFadeIn_0.45s_ease_both]"
            style={{
              animationDelay: `${groupIndex * 100}ms`,
            }}
          >
            {/* Section Heading */}
            <div className="mb-3 flex items-center gap-2">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4A64F]/75" />

              <p className="whitespace-nowrap text-[9px] font-bold tracking-[1.8px] text-[#A18E73]">
                {group.title}
              </p>

              <span className="h-px flex-1 bg-gradient-to-r from-[#A9824B]/30 to-transparent" />
            </div>

            {/* Menu Items */}
            <div className="space-y-1.5">
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/dashboard"}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group/item relative flex items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3.5 text-[12px] font-medium transition-all duration-300 ${
                        isActive
                          ? "border-[#D4A64F]/30 bg-gradient-to-r from-[#8B6737]/25 to-[#5D462B]/10 text-[#F0D39B] shadow-[0_0_18px_rgba(212,166,79,0.06)]"
                          : "border-transparent text-[#B8AA96] hover:translate-x-1 hover:border-[#A9824B]/25 hover:bg-[#34291F] hover:text-[#F0D39B]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* Active Indicator */}
                        {isActive && (
                          <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#D4A64F] shadow-[0_0_10px_#D4A64F]" />
                        )}

                        {/* Icon */}
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all duration-300 ${
                            isActive
                              ? "bg-[#D4A64F]/15 text-[#E5BD76]"
                              : "bg-[#3A2D21]/65 text-[#A99475] group-hover/item:scale-105 group-hover/item:bg-[#D4A64F]/15 group-hover/item:text-[#E5BD76]"
                          }`}
                        >
                          <Icon
                            size={18}
                            strokeWidth={isActive ? 2.2 : 1.8}
                          />
                        </span>

                        {/* Item Name */}
                        <span className="min-w-0 flex-1 truncate">
                          {item.name}
                        </span>

                        {/* Arrow */}
                        <ChevronRight
                          size={15}
                          className={`shrink-0 transition-all duration-300 ${
                            isActive
                              ? "translate-x-0 text-[#E5BD76] opacity-100"
                              : "-translate-x-2 text-[#D4A64F] opacity-0 group-hover/item:translate-x-0 group-hover/item:opacity-100"
                          }`}
                        />
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* AI Protection Card */}
      <div className="relative z-10 mx-4 mb-4 shrink-0 rounded-2xl border border-[#725A3B]/30 bg-gradient-to-br from-[#30271F] to-[#261F18] p-4 transition-all duration-300 hover:border-[#D4A64F]/40">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4A64F]/20 bg-[#D4A64F]/10 text-[#E0B86D]">
            <LockKeyhole size={17} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-[#F0E3CC]">
              AI Protection
            </p>

            <p className="mt-1 text-[9px] text-[#A69680]">
              Monitoring enabled
            </p>
          </div>

          <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#D4A64F]" />
        </div>

        {/* Protection Progress */}
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#19140F]">
          <div className="h-full w-[85%] rounded-full bg-gradient-to-r from-[#9A713A] to-[#DDB96F]" />
        </div>

        <div className="mt-2 flex justify-between text-[9px]">
          <span className="text-[#A69680]">
            Protection level
          </span>

          <span className="font-semibold text-[#DDB96F]">
            85%
          </span>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 shrink-0 border-t border-[#725A3B]/25 px-5 py-4">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold tracking-[1.5px] text-[#91816B]">
            SENTINELAI
          </span>

          <span className="rounded-md border border-[#725A3B]/35 bg-[#30271F] px-2 py-1 text-[8px] font-semibold text-[#DDB96F]">
            V1.0.0
          </span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
