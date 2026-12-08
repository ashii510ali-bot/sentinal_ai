
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Bell,
  ChevronDown,
  ShieldCheck,
  Menu,
  Command,
  X,
  LogOut,
  UserCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
   Settings,
} from "lucide-react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

const API_BASE = "http://127.0.0.1:5000/api";

const searchPages = [
  { name: "Dashboard", path: "/", keywords: "home overview statistics" },
  { name: "Phishing Detection", path: "/phishing", keywords: "email phishing detection" },
  { name: "Threat Detection", path: "/threats", keywords: "threat scan security" },
  { name: "Incident Response", path: "/incidents", keywords: "incidents alerts response" },
  { name: "Threat Intelligence", path: "/intelligence", keywords: "intelligence indicators ip domain" },
  { name: "AI Assistant", path: "/assistant", keywords: "assistant ai chatbot" },
  { name: "Reports", path: "/reports", keywords: "reports analytics export" },
  { name: "Settings", path: "/settings", keywords: "settings preferences configuration" },
];

function getStoredUser() {
  try {
    const savedUser = localStorage.getItem("sentinelai_user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
}

function Navbar({ onMenuClick = () => {} }) {
  const navigate = useNavigate();
  const location = useLocation();

  const searchRef = useRef(null);
  const searchPanelRef = useRef(null);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState(getStoredUser);

  const [notificationError, setNotificationError] = useState("");

  const currentPage =
    searchPages.find((page) => page.path === location.pathname)?.name ||
    "Security Dashboard";

  const searchResults = searchPages.filter((page) => {
    const query = searchText.trim().toLowerCase();

    if (!query) return true;

    return (
      page.name.toLowerCase().includes(query) ||
      page.keywords.toLowerCase().includes(query)
    );
  });

  const unreadCount = notifications.filter(
    (item) => item.is_read === false || item.is_read === 0
  ).length;

  const displayName =
    user?.full_name ||
    user?.name ||
    user?.fullName ||
    "SOC Member";

  const displayRole = String(
    user?.role || user?.accountType || "SOC Team"
  )
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const displayEmail = user?.email || "Account information unavailable";

  // Keep profile information updated if localStorage changes.
  useEffect(() => {
    const updateUser = () => setUser(getStoredUser());

    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  // Global keyboard shortcut: Ctrl + K / Cmd + K.
  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setNotificationsOpen(false);
        setProfileOpen(false);

        setTimeout(() => searchRef.current?.focus(), 0);
      }

      if (event.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => {
      window.removeEventListener("keydown", handleShortcut);
    };
  }, []);

  // Close dropdowns when clicking outside.
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!searchPanelRef.current?.contains(event.target)) {
        setSearchOpen(false);
      }

      if (!notificationRef.current?.contains(event.target)) {
        setNotificationsOpen(false);
      }

      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Load real alerts from the existing backend.
  const loadNotifications = async () => {
    const token = localStorage.getItem("sentinelai_token");

    if (!token) {
      setNotifications([]);
      setNotificationError("Please log in to view notifications.");
      return;
    }

    setNotificationsLoading(true);
    setNotificationError("");

    try {
      const response = await fetch(`${API_BASE}/alerts`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.status === 401) {
        setNotificationError("Your session has expired. Please log in again.");
        setNotifications([]);
        return;
      }

      if (!response.ok) {
        throw new Error("Unable to load alerts.");
      }

      const result = await response.json();

      const alertList = Array.isArray(result)
        ? result
        : Array.isArray(result.alerts)
          ? result.alerts
          : Array.isArray(result.data)
            ? result.data
            : [];

      setNotifications(alertList);
    } catch (error) {
      console.error("Notification loading error:", error);
      setNotificationError("Notifications could not be loaded.");
      setNotifications([]);
    } finally {
      setNotificationsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const openPage = (path) => {
    navigate(path);
    setSearchText("");
    setSearchOpen(false);
    setNotificationsOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("sentinelai_token");
    localStorage.removeItem("sentinelai_user");

    sessionStorage.removeItem("sentinelai_token");
    sessionStorage.removeItem("sentinelai_user");

    setUser(null);
    setProfileOpen(false);

    navigate("/login", { replace: true });
  };

  const openAlert = (alert) => {
    // Alert details are handled in the Incident Response module.
    const alertId = alert.id || alert.alert_id;

    setNotificationsOpen(false);

    if (alertId) {
      navigate(`/incidents?alert=${encodeURIComponent(alertId)}`);
    } else {
      navigate("/incidents");
    }
  };

  return (
    <div className="relative flex min-h-[82px] w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4A64F]/20 bg-[#29241E]/90 px-5 py-4 shadow-[0_12px_35px_rgba(0,0,0,0.3)] backdrop-blur-2xl transition-all duration-300 hover:border-[#D4A64F]/35 sm:px-7 lg:px-8">

      {/* Left Section */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Toggle sidebar"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D4A64F]/15 bg-white/[0.04] text-[#D8C7A8] transition-all duration-300 hover:border-[#E8B65C]/40 hover:bg-[#E8B65C]/10 hover:text-[#E8B65C] lg:hidden"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <p className="text-[9px] font-semibold tracking-[2px] text-[#A99A84]">
            SECURITY OPERATIONS
          </p>

          <h2 className="mt-1 truncate text-[17px] font-semibold tracking-tight text-[#F3EBDD]">
            {currentPage}
          </h2>
        </div>
      </div>

      {/* Right Section */}
      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">

        {/* Search */}
        <div ref={searchPanelRef} className="relative">
          <div className="group/search hidden h-10 w-[210px] items-center gap-2.5 rounded-xl border border-[#D4A64F]/15 bg-black/20 px-3 transition-all duration-300 focus-within:w-[250px] focus-within:border-[#E8B65C]/50 focus-within:bg-[#E8B65C]/[0.05] focus-within:shadow-[0_0_18px_rgba(232,182,92,0.08)] md:flex">
            <Search
              size={16}
              className="shrink-0 text-[#A99A84] transition-colors duration-300 group-focus-within/search:text-[#E8B65C]"
            />

            <input
              ref={searchRef}
              type="text"
              value={searchText}
              onFocus={() => {
                setSearchOpen(true);
                setNotificationsOpen(false);
                setProfileOpen(false);
              }}
              onChange={(event) => {
                setSearchText(event.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search security..."
              className="min-w-0 flex-1 bg-transparent text-[11px] text-[#F3EBDD] outline-none placeholder:text-[#827969]"
            />

            {searchText ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="text-[#A99A84] hover:text-[#E8B65C]"
              >
                <X size={14} />
              </button>
            ) : (
              <span className="flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5 text-[8px] text-[#9D927F]">
                <Command size={9} />
                K
              </span>
            )}
          </div>

          {searchOpen && (
            <div className="absolute right-0 top-12 z-50 w-[280px] overflow-hidden rounded-xl border border-[#D4A64F]/25 bg-[#241E18] shadow-[0_18px_45px_rgba(0,0,0,0.55)] sm:w-[320px]">
              <div className="border-b border-[#725A3B]/25 px-4 py-3">
                <p className="text-[9px] font-bold tracking-[1.5px] text-[#A69680]">
                  {searchText ? "SEARCH RESULTS" : "QUICK NAVIGATION"}
                </p>
              </div>

              <div className="max-h-[300px] overflow-y-auto p-2">
                {searchResults.length > 0 ? (
                  searchResults.map((page) => (
                    <button
                      key={page.path}
                      type="button"
                      onClick={() => openPage(page.path)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-[11px] text-[#D9CBB5] transition hover:bg-[#D4A64F]/10 hover:text-[#E8B65C]"
                    >
                      <span>{page.name}</span>
                      <ExternalLink size={13} className="opacity-60" />
                    </button>
                  ))
                ) : (
                  <p className="px-3 py-5 text-center text-[11px] text-[#A69680]">
                    No matching pages found.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* System Status */}
        <div className="hidden items-center gap-2 rounded-xl border border-[#D4A64F]/15 bg-[#E8B65C]/[0.05] px-3 py-2 xl:flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#D6AF65] shadow-[0_0_8px_#D6AF65]" />

          <span className="text-[10px] font-medium text-[#D5C4A5]">
            System Online
          </span>
        </div>

        {/* Notifications */}
        <div ref={notificationRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((previous) => !previous);
              setSearchOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="group/bell relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A64F]/15 bg-black/20 text-[#BDAF99] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E8B65C]/40 hover:bg-[#E8B65C]/10 hover:text-[#E8B65C] hover:shadow-[0_0_18px_rgba(232,182,92,0.1)]"
          >
            <Bell
              size={17}
              className="transition-transform duration-300 group-hover/bell:rotate-[-12deg]"
            />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border border-[#29241E] bg-[#D4A64F] px-1 text-[8px] font-bold text-[#211C17]">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-12 z-50 w-[300px] overflow-hidden rounded-xl border border-[#D4A64F]/25 bg-[#241E18] shadow-[0_18px_45px_rgba(0,0,0,0.55)] sm:w-[360px]">
              <div className="flex items-center justify-between border-b border-[#725A3B]/25 px-4 py-4">
                <div>
                  <p className="text-[12px] font-semibold text-[#F0E3CC]">
                    Notifications
                  </p>
                  <p className="mt-1 text-[9px] text-[#A69680]">
                    Security alerts from your organization
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadNotifications}
                  disabled={notificationsLoading}
                  className="text-[9px] font-semibold text-[#DDB96F] hover:text-[#F0D39B] disabled:opacity-50"
                >
                  Refresh
                </button>
              </div>

              <div className="max-h-[340px] overflow-y-auto p-2">
                {notificationsLoading ? (
                  <div className="px-4 py-8 text-center text-[11px] text-[#A69680]">
                    Loading notifications...
                  </div>
                ) : notificationError ? (
                  <div className="px-4 py-8 text-center">
                    <AlertTriangle
                      size={22}
                      className="mx-auto mb-2 text-[#DDB96F]"
                    />
                    <p className="text-[10px] text-[#BDAF99]">
                      {notificationError}
                    </p>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <CheckCircle2
                      size={24}
                      className="mx-auto mb-2 text-[#DDB96F]"
                    />
                    <p className="text-[11px] font-medium text-[#E4D5BC]">
                      No notifications
                    </p>
                    <p className="mt-1 text-[9px] text-[#A69680]">
                      No alerts were returned by the server.
                    </p>
                  </div>
                ) : (
                  notifications.slice(0, 20).map((alert, index) => (
                    <button
                      key={alert.id || alert.alert_id || index}
                      type="button"
                      onClick={() => openAlert(alert)}
                      className="flex w-full gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-[#D4A64F]/10"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D4A64F]/20 bg-[#D4A64F]/10 text-[#DDB96F]">
                        <AlertTriangle size={15} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-[#E9DDC9]">
                          {alert.title || alert.alert_type || "Security Alert"}
                        </span>

                        <span className="mt-1 block line-clamp-2 text-[9px] leading-4 text-[#A69680]">
                          {alert.description || "Open Incident Response to view this alert."}
                        </span>

                        <span className="mt-1 block text-[8px] text-[#DDB96F]">
                          {alert.severity || "Alert"}
                        </span>
                      </span>

                      {(alert.is_read === false || alert.is_read === 0) && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#DDB96F]" />
                      )}
                    </button>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => openPage("/incidents")}
                className="w-full border-t border-[#725A3B]/25 px-4 py-3 text-center text-[10px] font-semibold text-[#DDB96F] transition hover:bg-[#D4A64F]/10"
              >
                View Incident Response
              </button>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="hidden h-9 w-px bg-[#D4A64F]/15 sm:block" />

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((previous) => !previous);
              setSearchOpen(false);
              setNotificationsOpen(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="group/profile flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 transition-all duration-300 hover:border-[#D4A64F]/20 hover:bg-white/[0.035]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8B65C]/35 bg-gradient-to-br from-[#E8B65C]/25 to-[#8A642D]/20 text-[#F0CC86] shadow-[0_0_14px_rgba(232,182,92,0.08)] transition-all duration-300 group-hover/profile:scale-105 group-hover/profile:shadow-[0_0_18px_rgba(232,182,92,0.2)]">
              <ShieldCheck size={18} />
            </div>

            <div className="hidden max-w-[130px] text-left sm:block">
              <p className="truncate text-[11px] font-semibold text-[#F0E6D6]">
                {displayName}
              </p>

              <p className="mt-0.5 truncate text-[9px] text-[#A99A84]">
                {displayRole}
              </p>
            </div>

            <ChevronDown
              size={14}
              className={`hidden text-[#A99A84] transition-transform duration-300 sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 z-50 w-[260px] overflow-hidden rounded-xl border border-[#D4A64F]/25 bg-[#241E18] shadow-[0_18px_45px_rgba(0,0,0,0.55)]">
              <div className="border-b border-[#725A3B]/25 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4A64F]/30 bg-[#D4A64F]/10 text-[#E0B86D]">
                    <UserCircle size={22} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-[#F0E3CC]">
                      {displayName}
                    </p>

                    <p className="mt-1 truncate text-[9px] text-[#A69680]">
                      {displayEmail}
                    </p>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-[#725A3B]/25 bg-[#30271F] px-3 py-2">
                  <p className="text-[8px] font-semibold tracking-[1px] text-[#A69680]">
                    ACCOUNT ROLE
                  </p>
                  <p className="mt-1 text-[10px] font-medium capitalize text-[#DDB96F]">
                    {displayRole}
                  </p>
                </div>
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={() => openPage("/settings")}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[10px] text-[#D9CBB5] transition hover:bg-[#D4A64F]/10 hover:text-[#E8B65C]"
                >
                  <Settings size={15} />
                  Settings
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-[10px] text-[#D9CBB5] transition hover:bg-red-500/10 hover:text-red-300"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Navbar;
