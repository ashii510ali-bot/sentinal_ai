import { Navigate, Outlet } from "react-router-dom";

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

export const getDashboardPath = (role) => {
  const normalizedRole = normalizeRole(role);

  if (normalizedRole === "super_admin") {
    return "/admin/dashboard";
  }

  if (normalizedRole === "user" || normalizedRole === "employee") {
    return "/user-dashboard";
  }

  if (SOC_ROLES.includes(normalizedRole)) {
    return "/soc-dashboard";
  }

  return "/login";
};

function ProtectedRoute({
  allowedRoles,
  allowPasswordChange = false,
  children,
}) {
  const token = localStorage.getItem("sentinelai_token");
  const storedUser = localStorage.getItem("sentinelai_user");

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    localStorage.removeItem("sentinelai_token");
    localStorage.removeItem("sentinelai_user");

    return <Navigate to="/login" replace />;
  }

  const role = normalizeRole(user.role);

  const mustChangePassword =
    user.mustChangePassword === true ||
    user.must_change_password === true;

  if (allowPasswordChange) {
    if (!mustChangePassword) {
      return (
        <Navigate
          to={getDashboardPath(role)}
          replace
        />
      );
    }

    return children || <Outlet />;
  }

  if (mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <Navigate
        to={getDashboardPath(role)}
        replace
      />
    );
  }

  return children || <Outlet />;
}

export default ProtectedRoute;