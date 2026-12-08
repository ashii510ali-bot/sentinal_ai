
import { useLocation } from "react-router-dom";

const pageTitles = [
  {
    path: "/admin/dashboard",
    title: "Admin Dashboard",
    subtitle: "Platform overview and system analytics",
  },
  {
    path: "/admin/users",
    title: "User Management",
    subtitle: "Manage organization users and accounts",
  },
  {
    path: "/admin/roles",
    title: "Role & Permissions",
    subtitle: "Manage user roles and access levels",
  },
  {
    path: "/admin/soc-team",
    title: "SOC Team Management",
    subtitle: "Manage your security operations team",
  },
  {
    path: "/admin/security-monitoring",
    title: "Security Monitoring",
    subtitle: "Monitor organization-wide security activity",
  },
  {
    path: "/admin/ai-agents",
    title: "AI Agent Management",
    subtitle: "Monitor AI agents and execution activity",
  },
  {
    path: "/admin/reports",
    title: "Reports Management",
    subtitle: "Review organization security reports",
  },
  {
    path: "/admin/settings",
    title: "System Settings",
    subtitle: "Review system configuration and audit history",
  },
];

export default function AdminNavbar({ setSidebarOpen }) {
  const location = useLocation();

  const currentPage =
    pageTitles.find(
      (item) => item.path === location.pathname
    ) || {
      title: "Admin Dashboard",
      subtitle: "Manage your SentinelAI platform",
    };

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[#59452B] bg-[#17140F]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">

      {/* LEFT SECTION */}
      <div className="flex min-w-0 items-center gap-4">

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => setSidebarOpen(true)}
          className="shrink-0 rounded-lg border border-[#59452B] bg-[#30271D] px-3 py-2 text-lg text-[#E7B65F] transition hover:bg-[#403323] lg:hidden"
        >
          ☰
        </button>

        {/* PAGE TITLE */}
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-[#F5EBDD] sm:text-lg">
            {currentPage.title}
          </h2>

          <p className="mt-1 hidden truncate text-xs text-[#93836D] sm:block">
            {currentPage.subtitle}
          </p>
        </div>
      </div>

      {/* RIGHT SECTION */}
      <div className="ml-3 flex shrink-0 items-center gap-3">

        {/* ADMIN STATUS */}
        <div className="hidden items-center gap-2 rounded-full border border-[#276A58]/50 bg-[#087F78]/10 px-3 py-2 sm:flex">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />

          <span className="text-xs text-[#76C7A5]">
            Administration
          </span>
        </div>

        {/* ADMIN AVATAR */}
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#806333] bg-gradient-to-br from-[#D4A64F] to-[#806333] font-bold text-[#21180D]">
          A
        </div>
      </div>
    </header>
  );
}
