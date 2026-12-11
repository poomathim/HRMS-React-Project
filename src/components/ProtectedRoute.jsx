import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ allowedRole }) {
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("hrms_user"));
  } catch {
    localStorage.removeItem("hrms_user");
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    if (user.role === "admin") {
      return <Navigate to="/admin/dashboard" replace />;
    }

    if (user.role === "employee") {
      return <Navigate to="/employee/dashboard" replace />;
    }

    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;