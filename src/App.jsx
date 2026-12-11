
import { Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider, theme as antdTheme } from "antd";

// Auth pages
import Login from "./page/page/auth/Login";
import Signup from "./page/page/auth/Signup";
import Forgotpassword from "./page/page/auth/Forgotpassword";
import Verifyotp from "./page/page/auth/Verifyotp";
import Resetpassword from "./page/page/auth/Resetpassword";

// Admin pages
import Dashboard from "./page/page/auth/Dashboard";
import Employee from "./page/page/auth/Employee";
import Attendance from "./page/page/auth/Attendance";
import LeaveManagement from "./page/page/auth/LeaveManagement";
import Settings from "./page/page/auth/Setting";

// Layouts
import AdminLayout from "./components/layout/AdminLayout";
import EmployeeLayout from "./components/layout/EmployeeLayout";
import ProtectedRoute from "./components/ProtectedRoute";

// Employee pages
import EmployeeDashboard from "./page/page/Employees/EmployeeDashboard";
import EmployeeProfile from "./page/page/Employees/EmployeeProfile";
import EmployeeAttendance from "./page/page/Employees/EmployeeAttendance";
import ApplyLeave from "./page/page/Employees/ApplyLeave";
import LeaveHistory from "./page/page/Employees/LeaveHistory";
import EmployeeSettings from "./page/page/Employees/EmployeeSettings";

// Context
import { EmployeeProvider } from "./context/EmployeeContext";
import {
  ThemeProvider,
  useTheme,
} from "./context/ThemeContext";
import Reports from "./page/page/auth/Reports";

function AppContent() {
  const { selectedTheme, mode } = useTheme();

  const isDark = mode === "dark";

  return (
    <ConfigProvider
      theme={{
        algorithm: isDark
          ? antdTheme.darkAlgorithm
          : antdTheme.defaultAlgorithm,

        token: {
          colorPrimary: selectedTheme.primary,
          colorInfo: selectedTheme.primary,
          colorLink: selectedTheme.primary,
          colorLinkHover: selectedTheme.hover,
          colorPrimaryHover: selectedTheme.hover,
          colorPrimaryActive: selectedTheme.hover,

          colorBgBase: isDark ? "#111827" : "#FFFFFF",
          colorBgContainer: isDark ? "#1F2937" : "#FFFFFF",
          colorBgElevated: isDark ? "#1F2937" : "#FFFFFF",

          colorText: isDark ? "#F9FAFB" : "#073B3A",
          colorTextSecondary: isDark ? "#D1D5DB" : "#64748B",

          colorBorder: isDark ? "#374151" : "#E5E7EB",

          borderRadius: 8,
          fontFamily: "Inter, Arial, sans-serif",
        },

        components: {
          Button: {
            colorPrimary: selectedTheme.primary,
            colorPrimaryHover: selectedTheme.hover,
            colorPrimaryActive: selectedTheme.hover,
            primaryShadow: "none",
            defaultShadow: "none",
            borderRadius: 8,
          },

          Input: {
            activeBorderColor: selectedTheme.primary,
            hoverBorderColor: selectedTheme.hover,
            activeShadow: `0 0 0 2px ${selectedTheme.light}`,
          },

          Select: {
            optionSelectedBg: selectedTheme.light,
            activeBorderColor: selectedTheme.primary,
            hoverBorderColor: selectedTheme.hover,
          },

          Checkbox: {
            colorPrimary: selectedTheme.primary,
            colorPrimaryHover: selectedTheme.hover,
          },

          Radio: {
            colorPrimary: selectedTheme.primary,
            colorPrimaryHover: selectedTheme.hover,
          },

          Switch: {
            colorPrimary: selectedTheme.primary,
            colorPrimaryHover: selectedTheme.hover,
          },

          Tabs: {
            itemSelectedColor: selectedTheme.primary,
            itemHoverColor: selectedTheme.hover,
            inkBarColor: selectedTheme.primary,
          },

          Table: {
            headerBg: isDark ? "#374151" : selectedTheme.light,
            headerColor: isDark ? "#F9FAFB" : "#073B3A",
            rowHoverBg: isDark ? "#374151" : selectedTheme.light,
          },

          Pagination: {
            itemActiveBg: selectedTheme.light,
          },

          DatePicker: {
            activeBorderColor: selectedTheme.primary,
            hoverBorderColor: selectedTheme.hover,
          },

          Progress: {
            defaultColor: selectedTheme.primary,
          },

          Menu: {
            itemSelectedColor: "#FFFFFF",
            itemSelectedBg: selectedTheme.primary,
            itemHoverColor: "#FFFFFF",
            itemHoverBg: selectedTheme.hover,
          },

          Card: {
            headerBg: "transparent",
          },
        },
      }}
    >
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/forgot-password"
          element={<Forgotpassword />}
        />

        <Route
          path="/otp-verification"
          element={<Verifyotp />}
        />

        <Route
          path="/reset-password"
          element={<Resetpassword />}
        />

        {/* Admin Protected Routes */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route element={<AdminLayout />}>
            <Route
              path="/admin/dashboard"
              element={<Dashboard />}
            />

            <Route
              path="/admin/employees"
              element={<Employee />}
            />

            <Route
              path="/admin/attendance"
              element={<Attendance />}
            />

            <Route
              path="/admin/leave-management"
              element={<LeaveManagement />}
            />
            <Route
              path="/admin/reports"
              element={<Reports />}
            />
            <Route
              path="/admin/settings"
              element={<Settings />}
            />
          </Route>
        </Route>

        {/* Employee Protected Routes */}
        <Route element={<ProtectedRoute allowedRole="employee" />}>
          <Route element={<EmployeeLayout />}>
            <Route
              path="/employee/dashboard"
              element={<EmployeeDashboard />}
            />

            <Route
              path="/employee/profile"
              element={<EmployeeProfile />}
            />

            <Route
              path="/employee/attendance"
              element={<EmployeeAttendance />}
            />

            <Route
              path="/employee/apply-leave"
              element={<ApplyLeave />}
            />

            <Route
              path="/employee/leave-history"
              element={<LeaveHistory />}
            />

            <Route
              path="/employee/settings"
              element={<EmployeeSettings />}
            />
          </Route>
        </Route>

        {/* Unknown Route */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </ConfigProvider>
  );
}

function App() {
  return (
    <ThemeProvider>
      <EmployeeProvider>
        <AppContent />
      </EmployeeProvider>
    </ThemeProvider>
  );
}

export default App;
