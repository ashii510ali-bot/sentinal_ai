
import { useEffect, useState } from "react";
import {
  Settings,
  Bell,
  ShieldCheck,
  LockKeyhole,
  Mail,
  ScanLine,
  Activity,
  Smartphone,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Info,
  Fingerprint,
  Eye,
  Clock3,
  ChevronRight,
} from "lucide-react";

const DEFAULT_SETTINGS = {
  securityAlerts: true,
  scanNotifications: true,
  emailNotifications: false,
  loginNotifications: true,
};

function UserSettings() {
  const [preferences, setPreferences] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedSettings = localStorage.getItem(
        "sentinelai_settings"
      );

      if (storedSettings) {
        const parsedSettings = JSON.parse(storedSettings);

        setPreferences({
          ...DEFAULT_SETTINGS,
          ...parsedSettings,
        });
      }
    } catch (error) {
      console.error("Unable to load settings:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const updatePreference = (key) => {
    setPreferences((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));

    setSaved(false);
  };

  const handleSave = () => {
    try {
      localStorage.setItem(
        "sentinelai_settings",
        JSON.stringify(preferences)
      );

      setSaved(true);
    } catch (error) {
      console.error("Unable to save settings:", error);
      setSaved(false);
    }
  };

  const handleReset = () => {
    setPreferences(DEFAULT_SETTINGS);
    localStorage.setItem(
      "sentinelai_settings",
      JSON.stringify(DEFAULT_SETTINGS)
    );
    setSaved(true);
  };

  const Toggle = ({ enabled, onClick }) => (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full p-1 transition-all duration-300 ${
        enabled
          ? "bg-[#D6A64D] shadow-[0_0_15px_rgba(214,166,77,0.2)]"
          : "bg-[#514B40]"
      }`}
    >
      <span
        className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
          enabled ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );

  const PreferenceItem = ({
    icon: Icon,
    title,
    description,
    settingKey,
  }) => (
    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] py-5 last:border-0">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D6A64D]/15 bg-[#D6A64D]/[0.07]">
          <Icon size={19} className="text-[#E8B968]" />
        </div>

        <div>
          <p className="text-sm font-medium text-[#F0E5D2]">
            {title}
          </p>
          <p className="mt-1 text-xs leading-5 text-[#938773]">
            {description}
          </p>
        </div>
      </div>

      <Toggle
        enabled={preferences[settingKey]}
        onClick={() => updatePreference(settingKey)}
      />
    </div>
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-sm text-[#D6A64D]">
          Loading preferences...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.25em] text-[#D6A64D]">
              ACCOUNT MANAGEMENT
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#F5EBD8] sm:text-4xl">
              Settings
            </h1>

            <p className="mt-2 text-sm text-[#A99A83]">
              Customize your preferences and manage account security.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-full border border-[#D6A64D]/20 bg-[#D6A64D]/5 px-4 py-2 sm:self-auto">
            <Settings size={15} className="text-[#D6A64D]" />
            <span className="text-xs text-[#E8C98F]">
              Personal Preferences
            </span>
          </div>
        </div>

        {/* Success Message */}
        {saved && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-300">
            <CheckCircle2 size={19} />
            <p className="text-sm">
              Your preferences have been saved successfully.
            </p>
          </div>
        )}

        {/* Main Layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Left Content */}
          <div className="space-y-6 lg:col-span-2">

            {/* Notifications */}
            <section className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:p-7">
              <div className="flex items-center gap-4 border-b border-white/[0.06] pb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                  <Bell size={22} className="text-[#E8B968]" />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBD8]">
                    Notification Preferences
                  </h2>
                  <p className="mt-1 text-xs text-[#938773]">
                    Choose which notifications you want to enable.
                  </p>
                </div>
              </div>

              <div className="mt-2">
                <PreferenceItem
                  icon={ShieldCheck}
                  title="Security Alerts"
                  description="Receive preferences for important security alerts."
                  settingKey="securityAlerts"
                />

                <PreferenceItem
                  icon={ScanLine}
                  title="Scan Notifications"
                  description="Notification preference for completed security scans."
                  settingKey="scanNotifications"
                />

                <PreferenceItem
                  icon={Mail}
                  title="Email Notifications"
                  description="Choose whether to enable email notification preferences."
                  settingKey="emailNotifications"
                />

                <PreferenceItem
                  icon={Activity}
                  title="Login Activity"
                  description="Enable preferences for account login activity notifications."
                  settingKey="loginNotifications"
                />
              </div>
            </section>

            {/* Security */}
            <section className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:p-7">
              <div className="flex items-center gap-4 border-b border-white/[0.06] pb-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                  <ShieldCheck size={22} className="text-[#E8B968]" />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBD8]">
                    Security & Privacy
                  </h2>
                  <p className="mt-1 text-xs text-[#938773]">
                    Important information about your account protection.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">

                <div className="flex items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <LockKeyhole
                    size={19}
                    className="mt-1 shrink-0 text-[#D6A64D]"
                  />

                  <div>
                    <p className="text-sm font-medium text-[#F0E5D2]">
                      Password Protection
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#938773]">
                      Use a strong and unique password to protect your
                      SentinelAI account.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <Fingerprint
                    size={19}
                    className="mt-1 shrink-0 text-[#D6A64D]"
                  />

                  <div>
                    <p className="text-sm font-medium text-[#F0E5D2]">
                      Account Authentication
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#938773]">
                      Your account uses authenticated API requests to
                      access protected resources.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <Eye
                    size={19}
                    className="mt-1 shrink-0 text-[#D6A64D]"
                  />

                  <div>
                    <p className="text-sm font-medium text-[#F0E5D2]">
                      Personal Information
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#938773]">
                      Keep your account credentials private and do not
                      share your login token with anyone.
                    </p>
                  </div>
                </div>

              </div>
            </section>

            {/* Session Preferences */}
            <section className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:p-7">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                  <Smartphone size={22} className="text-[#E8B968]" />
                </div>

                <div>
                  <h2 className="font-semibold text-[#F5EBD8]">
                    Session Preferences
                  </h2>
                  <p className="mt-1 text-xs text-[#938773]">
                    Information about your current login session.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-start gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <Clock3
                  size={19}
                  className="mt-1 shrink-0 text-[#D6A64D]"
                />

                <div>
                  <p className="text-sm font-medium text-[#F0E5D2]">
                    Authentication Session
                  </p>
                  <p className="mt-1 text-xs leading-6 text-[#938773]">
                    Your login session is managed by the authentication
                    system. If your session expires, you will need to
                    log in again.
                  </p>
                </div>
              </div>
            </section>

          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">

            {/* Settings Summary */}
            <section className="relative overflow-hidden rounded-2xl border border-[#D6A64D]/20 bg-gradient-to-br from-[#211C13] to-[#14120E] p-6">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#D6A64D]/10 blur-3xl" />

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D6A64D]/20 bg-[#D6A64D]/10">
                  <Settings size={23} className="text-[#E8B968]" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-[#F5EBD8]">
                  Preferences Overview
                </h3>

                <p className="mt-2 text-xs leading-6 text-[#A99A83]">
                  Your current notification configuration.
                </p>

                <div className="mt-6 space-y-4">
                  {Object.entries(preferences).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="text-xs capitalize text-[#C5B79F]">
                        {key.replace(/([A-Z])/g, " $1")}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-semibold ${
                          value
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-white/5 text-[#938773]"
                        }`}
                      >
                        {value ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Information Card */}
            <section className="rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5">
              <div className="flex items-center gap-3">
                <Info size={19} className="text-[#D6A64D]" />
                <h3 className="font-semibold text-[#F5EBD8]">
                  Important Information
                </h3>
              </div>

              <p className="mt-4 text-xs leading-6 text-[#938773]">
                Notification preferences are currently stored in this
                browser. They do not yet control actual email delivery
                or server-side push notifications.
              </p>

              <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-4 text-xs text-[#D6A64D]">
                <ShieldCheck size={15} />
                SentinelAI Security
              </div>
            </section>

            {/* Reset Card */}
            <section className="rounded-2xl border border-white/[0.07] bg-[#15130F] p-5">
              <h3 className="font-semibold text-[#F5EBD8]">
                Reset Preferences
              </h3>

              <p className="mt-2 text-xs leading-6 text-[#938773]">
                Restore all notification settings to their default values.
              </p>

              <button
                type="button"
                onClick={handleReset}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.06] px-4 py-3 text-xs font-semibold text-red-300 transition hover:bg-red-500/10"
              >
                <RotateCcw size={15} />
                Reset to Defaults
              </button>
            </section>

          </div>
        </div>

        {/* Bottom Actions */}
        <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-[#D6A64D]/15 bg-[#15130F] p-5 sm:flex-row sm:items-center sm:px-7">
          <div>
            <p className="text-sm font-semibold text-[#F5EBD8]">
              Save Your Preferences
            </p>
            <p className="mt-1 text-xs text-[#938773]">
              Save your changes to keep your selected settings.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D6A64D] to-[#A8782D] px-7 py-3 text-sm font-bold text-[#17120A] shadow-lg shadow-[#D6A64D]/10 transition hover:brightness-110"
          >
            <Save size={17} />
            Save Preferences
          </button>
        </div>

        {/* Footer */}
        <div className="mt-8 flex items-center justify-center gap-2 border-t border-white/5 py-5 text-[11px] text-[#817563]">
          <ShieldCheck size={14} className="text-[#D6A64D]" />
          SentinelAI Account Settings
          <span className="text-[#514839]">•</span>
          Secure Your Digital Experience
        </div>

      </div>
    </div>
  );
}

export default UserSettings;
