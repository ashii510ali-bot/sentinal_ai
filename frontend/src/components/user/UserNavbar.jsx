
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Bell,
  Search,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
  ShieldCheck,
  X,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Clock3,
  ExternalLink,
} from "lucide-react";

const API_URL = "http://localhost:5000/api";

function UserNavbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const [user, setUser] = useState({});

  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const pageLinks = [
    {
      title: "Dashboard",
      path: "/user-dashboard",
      keywords: "home overview main",
    },
    {
      title: "Security Scan",
      path: "/user-dashboard/scan",
      keywords: "scan phishing email url message",
    },
    {
      title: "Scan History",
      path: "/user-dashboard/history",
      keywords: "history previous scans records",
    },
    {
      title: "Security Alerts",
      path: "/user-dashboard/alerts",
      keywords: "alerts warnings threats critical",
    },
    {
      title: "AI Security Assistant",
      path: "/user-dashboard/assistant",
      keywords: "ai chatbot assistant help",
    },
    {
      title: "My Profile",
      path: "/user-dashboard/profile",
      keywords: "profile account personal information",
    },
    {
      title: "Settings",
      path: "/user-dashboard/settings",
      keywords: "settings preferences configuration",
    },
  ];

  const pageTitles = {
    "/user-dashboard": "Dashboard",
    "/user-dashboard/scan": "Security Scan",
    "/user-dashboard/history": "Scan History",
    "/user-dashboard/alerts": "Security Alerts",
    "/user-dashboard/assistant": "AI Security Assistant",
    "/user-dashboard/profile": "My Profile",
    "/user-dashboard/settings": "Settings",
  };

  const currentTitle = pageTitles[location.pathname] || "Dashboard";

  const userName =
    user.fullName || user.full_name || "User";

  const userEmail = user.email || "User Account";

  const userRole = (user.role || "user").replaceAll("_", " ");

  const firstLetter = userName.trim().charAt(0).toUpperCase() || "U";

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("sentinelai_token")}`,
    "Content-Type": "application/json",
  });

  // Load user information
  useEffect(() => {
    try {
      const savedUser = JSON.parse(
        localStorage.getItem("sentinelai_user")
      ) || {};

      setUser(savedUser);
    } catch {
      setUser({});
    }
  }, [location.pathname]);

  // Load real security alerts from backend
  const loadNotifications = async () => {
    try {
      setLoadingNotifications(true);
      setNotificationError("");

      const response = await fetch(
        `${API_URL}/alerts?page=1&limit=10`,
        {
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load notifications."
        );
      }

      const alertList = Array.isArray(data.alerts)
        ? data.alerts
        : [];

      setNotifications(alertList);

      const unread =
        data.summary?.unread_alerts ??
        alertList.filter((alert) => !alert.is_read).length;

      setUnreadCount(Number(unread) || 0);
    } catch (error) {
      console.error("Notification error:", error);
      setNotificationError(error.message);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Load notifications when navbar opens and when page changes
  useEffect(() => {
    loadNotifications();
  }, [location.pathname]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfile(false);
      }

      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSearch(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("sentinelai_token");
    localStorage.removeItem("sentinelai_user");
    localStorage.removeItem("sentinelai_settings");

    navigate("/login", { replace: true });
  };

  // Navigate to a page
  const navigateTo = (path) => {
    setShowNotifications(false);
    setShowProfile(false);
    setShowSearch(false);
    setSearchQuery("");

    navigate(path);
  };

  // Search pages
  const filteredPages = pageLinks.filter((page) => {
    const searchText = searchQuery.toLowerCase().trim();

    if (!searchText) return true;

    return (
      page.title.toLowerCase().includes(searchText) ||
      page.keywords.toLowerCase().includes(searchText)
    );
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();

    if (filteredPages.length > 0) {
      navigateTo(filteredPages[0].path);
    }
  };

  // Mark notification as read and open Alerts page
  const handleNotificationClick = async (alert) => {
    try {
      if (!alert.is_read) {
        const response = await fetch(
          `${API_URL}/alerts/${alert.id}/read`,
          {
            method: "PATCH",
            headers: getHeaders(),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to mark notification as read."
          );
        }
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === alert.id
            ? { ...item, is_read: true }
            : item
        )
      );

      if (!alert.is_read) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      navigateTo("/user-dashboard/alerts");
    } catch (error) {
      console.error(error);
      setNotificationError(error.message);
    }
  };

  const getSeverityColor = (severity) => {
    switch ((severity || "").toLowerCase()) {
      case "critical":
        return "text-red-400 bg-red-500/10 border-red-500/20";

      case "high":
        return "text-orange-400 bg-orange-500/10 border-orange-500/20";

      case "medium":
        return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";

      default:
        return "text-blue-400 bg-blue-500/10 border-blue-500/20";
    }
  };

  const formatTime = (date) => {
    if (!date) return "Recently";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Recently";
    }

    return parsedDate.toLocaleString();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#D6A64D]/15 bg-[#11100E]/95 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">

      <div className="flex items-center justify-between gap-3">

        {/* LEFT SECTION */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">

          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10 p-2.5 text-[#E8B968] transition hover:bg-[#D6A64D]/20 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={15}
                className="shrink-0 text-[#D6A64D]"
              />

              <span className="text-[9px] font-semibold tracking-[0.2em] text-[#B49B72] sm:text-[10px]">
                USER SECURITY PORTAL
              </span>
            </div>

            <h2 className="mt-1 truncate text-lg font-bold text-[#FFF7E9] sm:text-2xl">
              {currentTitle}
            </h2>
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* SEARCH */}
          <div className="relative" ref={searchRef}>
            <button
              type="button"
              onClick={() => {
                setShowSearch(!showSearch);
                setShowNotifications(false);
                setShowProfile(false);
              }}
              title="Search pages"
              className={`rounded-xl border p-2.5 transition ${
                showSearch
                  ? "border-[#D6A64D]/50 bg-[#D6A64D]/10 text-[#E8B968]"
                  : "border-[#D6A64D]/15 bg-white/[0.03] text-[#BDAF99] hover:border-[#D6A64D]/40 hover:text-[#E8B968]"
              }`}
            >
              {showSearch ? <X size={19} /> : <Search size={19} />}
            </button>

            {showSearch && (
              <div className="absolute right-0 top-14 z-50 w-[280px] overflow-hidden rounded-2xl border border-[#D6A64D]/25 bg-[#191714] shadow-2xl sm:w-[350px]">

                <form
                  onSubmit={handleSearchSubmit}
                  className="border-b border-[#D6A64D]/15 p-3"
                >
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0F0E0C] px-3">
                    <Search size={17} className="text-[#D6A64D]" />

                    <input
                      autoFocus
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search pages..."
                      className="w-full bg-transparent py-3 text-xs text-[#F5EBD8] outline-none placeholder:text-[#776D5D]"
                    />

                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-[#A99A83] hover:text-white"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </form>

                <div className="max-h-72 overflow-y-auto p-2">
                  <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#817563]">
                    Available Pages
                  </p>

                  {filteredPages.length > 0 ? (
                    filteredPages.map((page) => (
                      <button
                        key={page.path}
                        type="button"
                        onClick={() => navigateTo(page.path)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-xs text-[#D7C8B0] transition hover:bg-[#D6A64D]/10 hover:text-[#E8B968]"
                      >
                        <span>{page.title}</span>
                        <ExternalLink size={14} />
                      </button>
                    ))
                  ) : (
                    <p className="px-3 py-6 text-center text-xs text-[#968A78]">
                      No matching pages found.
                    </p>
                  )}
                </div>

                <div className="border-t border-white/5 px-4 py-3">
                  <p className="text-[10px] text-[#817563]">
                    Search and navigate your security portal.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* NOTIFICATIONS */}
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={() => {
                const nextState = !showNotifications;

                setShowNotifications(nextState);
                setShowProfile(false);
                setShowSearch(false);

                if (nextState) {
                  loadNotifications();
                }
              }}
              title="Security Notifications"
              className="relative rounded-xl border border-[#D6A64D]/15 bg-white/[0.03] p-2.5 text-[#BDAF99] transition hover:border-[#D6A64D]/40 hover:text-[#E8B968]"
            >
              <Bell size={19} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-[#11100E] bg-red-500 px-1 text-[9px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-14 z-50 w-[300px] overflow-hidden rounded-2xl border border-[#D6A64D]/25 bg-[#191714] shadow-2xl sm:w-[370px]">

                {/* Notification Header */}
                <div className="flex items-center justify-between border-b border-[#D6A64D]/15 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#FFF3DE]">
                      Security Notifications
                    </h3>

                    <p className="mt-1 text-[10px] text-[#968A78]">
                      {unreadCount} unread notifications
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={loadNotifications}
                      disabled={loadingNotifications}
                      title="Refresh notifications"
                      className="text-[#A99A83] transition hover:text-[#E8B968] disabled:opacity-50"
                    >
                      <RefreshCw
                        size={16}
                        className={
                          loadingNotifications ? "animate-spin" : ""
                        }
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="text-[#A99A83] hover:text-white"
                    >
                      <X size={17} />
                    </button>
                  </div>
                </div>

                {/* Notification Content */}
                <div className="max-h-[370px] overflow-y-auto">

                  {loadingNotifications && notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <RefreshCw
                        size={23}
                        className="mx-auto animate-spin text-[#D6A64D]"
                      />
                      <p className="mt-3 text-xs text-[#968A78]">
                        Loading notifications...
                      </p>
                    </div>
                  ) : notificationError && notifications.length === 0 ? (
                    <div className="p-6 text-center">
                      <AlertTriangle
                        size={25}
                        className="mx-auto text-red-400"
                      />

                      <p className="mt-3 text-xs text-red-300">
                        {notificationError}
                      </p>

                      <button
                        type="button"
                        onClick={loadNotifications}
                        className="mt-4 text-xs font-semibold text-[#E8B968] hover:underline"
                      >
                        Try Again
                      </button>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-8 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                        <CheckCircle2
                          size={23}
                          className="text-[#D6A64D]"
                        />
                      </div>

                      <p className="mt-4 text-sm font-semibold text-[#E8DCC8]">
                        All caught up!
                      </p>

                      <p className="mt-2 text-xs leading-5 text-[#968A78]">
                        No security notifications are available.
                      </p>
                    </div>
                  ) : (
                    notifications.map((alert) => (
                      <button
                        type="button"
                        key={alert.id}
                        onClick={() => handleNotificationClick(alert)}
                        className={`w-full border-b border-white/[0.05] p-4 text-left transition hover:bg-white/[0.04] ${
                          !alert.is_read ? "bg-[#D6A64D]/[0.04]" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">

                          <div className="mt-1 shrink-0">
                            <AlertTriangle
                              size={18}
                              className={
                                alert.severity === "critical"
                                  ? "text-red-400"
                                  : alert.severity === "high"
                                  ? "text-orange-400"
                                  : alert.severity === "medium"
                                  ? "text-yellow-400"
                                  : "text-blue-400"
                              }
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-xs font-semibold text-[#F1E5D1]">
                                {alert.title || "Security Alert"}
                              </p>

                              {!alert.is_read && (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[#E8B968]" />
                              )}
                            </div>

                            <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-[#968A78]">
                              {alert.description || "Security alert detected."}
                            </p>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <span
                                className={`rounded-md border px-2 py-1 text-[9px] font-semibold uppercase ${getSeverityColor(
                                  alert.severity
                                )}`}
                              >
                                {alert.severity || "Info"}
                              </span>

                              <span className="flex items-center gap-1 text-[9px] text-[#817563]">
                                <Clock3 size={11} />
                                {formatTime(alert.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>

                {/* Notification Footer */}
                <button
                  type="button"
                  onClick={() => navigateTo("/user-dashboard/alerts")}
                  className="flex w-full items-center justify-center gap-2 border-t border-[#D6A64D]/15 py-3 text-xs font-semibold text-[#E8B968] transition hover:bg-white/[0.03]"
                >
                  View All Security Alerts
                  <ExternalLink size={13} />
                </button>
              </div>
            )}
          </div>

          {/* PROFILE DROPDOWN */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setShowProfile(!showProfile);
                setShowNotifications(false);
                setShowSearch(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-[#D6A64D]/20 bg-white/[0.03] p-1.5 transition hover:border-[#D6A64D]/50 sm:gap-3 sm:px-2"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D6A64D]/50 bg-[#D6A64D]/15 text-sm font-bold text-[#E8B968]">
                {firstLetter}
              </div>

              <div className="hidden text-left sm:block">
                <p className="max-w-[110px] truncate text-xs font-semibold text-[#FFF2DE]">
                  {userName}
                </p>

                <p className="text-[10px] capitalize text-[#A99A83]">
                  {userRole}
                </p>
              </div>

              <ChevronDown
                size={15}
                className="hidden text-[#BDAF99] sm:block"
              />
            </button>

            {showProfile && (
              <div className="absolute right-0 top-14 z-50 w-[260px] overflow-hidden rounded-2xl border border-[#D6A64D]/25 bg-[#191714] shadow-2xl">

                {/* Profile Information */}
                <div className="border-b border-[#D6A64D]/15 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D6A64D]/40 bg-[#D6A64D]/10 font-bold text-[#E8B968]">
                      {firstLetter}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#FFF3DE]">
                        {userName}
                      </p>

                      <p className="mt-1 truncate text-[11px] text-[#A99A83]">
                        {userEmail}
                      </p>

                      <span className="mt-2 inline-block rounded-full border border-[#D6A64D]/20 bg-[#D6A64D]/10 px-2 py-1 text-[9px] capitalize text-[#E8C98F]">
                        {userRole}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Profile Actions */}
                <div className="p-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo("/user-dashboard/profile")
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#D7C8B0] transition hover:bg-white/[0.05] hover:text-[#E8B968]"
                  >
                    <UserRound size={16} />
                    My Profile
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigateTo("/user-dashboard/settings")
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#D7C8B0] transition hover:bg-white/[0.05] hover:text-[#E8B968]"
                  >
                    <Settings size={16} />
                    Account Settings
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigateTo("/user-dashboard/alerts")
                    }
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs text-[#D7C8B0] transition hover:bg-white/[0.05] hover:text-[#E8B968]"
                  >
                    <Bell size={16} />
                    Security Alerts
                  </button>

                  <div className="my-2 h-px bg-white/[0.06]" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-xs text-red-300 transition hover:bg-red-500/10"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default UserNavbar;
