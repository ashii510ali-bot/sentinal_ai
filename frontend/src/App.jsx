import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Layouts
import MainLayout from "./layouts/MainLayout";
import UserLayout from "./layouts/UserLayout";
import AdminLayout from "./layouts/AdminLayout";

// Route Protection
import ProtectedRoute, {
  getDashboardPath,
} from "./components/ProtectedRoute";

// SOC Pages
import Dashboard from "./pages/dashboard/Dashboard";
import PhishingDetection from "./pages/phishing/PhishingDetection";
import ThreatDetection from "./pages/threats/ThreatDetection";
import Incidents from "./pages/incidents/Incidents";
import ThreatIntelligence from "./pages/intelligence/ThreatIntelligence";
import AIAssistant from "./pages/assistant/AIAssistant";
import Reports from "./pages/reports/Reports";
import Settings from "./pages/settings/Settings";

// User Pages
import UserDashboard from "./pages/user/UserDashboard";
import SecurityScan from "./pages/user/SecurityScan";
import ScanHistory from "./pages/user/ScanHistory";
import SecurityAlerts from "./pages/user/SecurityAlerts";
import UserAIAssistant from "./pages/user/AIAssistant";
import UserProfile from "./pages/user/UserProfile";
import UserSettings from "./pages/user/UserSettings";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import UserManagement from "./pages/admin/UserManagement";
import RoleManagement from "./pages/admin/RoleManagement";
import SocTeamManagement from "./pages/admin/SocTeamManagement";
import SecurityMonitoring from "./pages/admin/SecurityMonitoring";
import AIAgentManagement from "./pages/admin/AIAgentManagement";
import ReportsManagement from "./pages/admin/ReportsManagement";
import SystemSettings from "./pages/admin/SystemSettings";

// Authentication
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForcePasswordChange from "./pages/auth/ForcePasswordChange";

const USER_ROLES = ["user", "employee"];

const ADMIN_ROLES = ["super_admin"];

const SOC_ROLES = [
  "soc_manager",
  "tier_1_analyst",
  "tier_2_analyst",
  "tier_3_analyst",
  "incident_responder",
];

function App() {
  const getDefaultRoute = () => {
    const token = localStorage.getItem("sentinelai_token");
    const storedUser = localStorage.getItem("sentinelai_user");

    if (!token || !storedUser) {
      return "/login";
    }

    try {
      const user = JSON.parse(storedUser);

      if (
        user.mustChangePassword === true ||
        user.must_change_password === true
      ) {
        return "/change-password";
      }

      return getDashboardPath(user.role);
    } catch {
      localStorage.removeItem("sentinelai_token");
      localStorage.removeItem("sentinelai_user");

      return "/login";
    }
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Default Route */}
        <Route
          path="/"
          element={<Navigate to={getDefaultRoute()} replace />}
        />

        {/* Public Authentication */}
        <Route
          path="/login"
          element={
            localStorage.getItem("sentinelai_token") ? (
              <Navigate to={getDefaultRoute()} replace />
            ) : (
              <Login />
            )
          }
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Mandatory Password Change */}
        <Route
          path="/change-password"
          element={
            <ProtectedRoute allowPasswordChange>
              <ForcePasswordChange />
            </ProtectedRoute>
          }
        />

        {/* USER PORTAL */}
        <Route
          element={
            <ProtectedRoute allowedRoles={USER_ROLES}>
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/user-dashboard"
            element={<UserDashboard />}
          />

          <Route
            path="/user-dashboard/scan"
            element={<SecurityScan />}
          />

          <Route
            path="/user-dashboard/history"
            element={<ScanHistory />}
          />

          <Route
            path="/user-dashboard/alerts"
            element={<SecurityAlerts />}
          />

          <Route
            path="/user-dashboard/assistant"
            element={<UserAIAssistant />}
          />

          <Route
            path="/user-dashboard/profile"
            element={<UserProfile />}
          />

          <Route
            path="/user-dashboard/settings"
            element={<UserSettings />}
          />
        </Route>

        {/* ADMIN PORTAL */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={ADMIN_ROLES}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />

          <Route
            path="dashboard"
            element={<AdminDashboard />}
          />

          <Route
            path="users"
            element={<UserManagement />}
          />

          <Route
            path="roles"
            element={<RoleManagement />}
          />

          <Route
            path="soc-team"
            element={<SocTeamManagement />}
          />

          <Route
            path="security-monitoring"
            element={<SecurityMonitoring />}
          />

          <Route
            path="ai-agents"
            element={<AIAgentManagement />}
          />

          <Route
            path="reports"
            element={<ReportsManagement />}
          />

          <Route
            path="settings"
            element={<SystemSettings />}
          />
        </Route>

        {/* SOC PORTAL */}
        <Route
          element={
            <ProtectedRoute allowedRoles={SOC_ROLES}>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/soc-dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/phishing"
            element={<PhishingDetection />}
          />

          <Route
            path="/threats"
            element={<ThreatDetection />}
          />

          <Route
            path="/incidents"
            element={<Incidents />}
          />

          <Route
            path="/intelligence"
            element={<ThreatIntelligence />}
          />

          <Route
            path="/assistant"
            element={<AIAssistant />}
          />

          <Route
            path="/reports"
            element={<Reports />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />
        </Route>

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;