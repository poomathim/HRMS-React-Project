
import { Menu } from "antd";
import {
  DashboardOutlined,
  TeamOutlined,
  CalendarOutlined,
  FileTextOutlined,
  BarChartOutlined,
  SettingOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import "./Sidebar.css";
function Sidebar({ open, onClose, role = "admin" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedTheme } = useTheme();

  const adminMenuItems = [
    {
      key: "/admin/dashboard",
      icon: <DashboardOutlined />,
      label: "Dashboard",
    },
    {
      key: "/admin/employees",
      icon: <TeamOutlined />,
      label: "Employees",
    },
    {
      key: "/admin/attendance",
      icon: <CalendarOutlined />,
      label: "Attendance",
    },
    {
      key: "/admin/leave-management",
      icon: <FileTextOutlined />,
      label: "Leave Management",
    },
    {
      key: "/admin/reports",
      icon: <BarChartOutlined />,
      label: "Reports",
    },
    {
      key: "/admin/settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
  ];

  const employeeMenuItems = [
    {
      key: "/employee/dashboard",
      icon: <DashboardOutlined />,
      label: "Dashboard",
    },
    {
      key: "/employee/profile",
      icon: <UserOutlined />,
      label: "My Profile",
    },
    {
      key: "/employee/attendance",
      icon: <CalendarOutlined />,
      label: "My Attendance",
    },
    {
      key: "/employee/apply-leave",
      icon: <FileTextOutlined />,
      label: "Apply Leave",
    },
    {
      key: "/employee/leave-history",
      icon: <FileTextOutlined />,
      label: "Leave History",
    },
    {
      key: "/employee/settings",
      icon: <SettingOutlined />,
      label: "Settings",
    },
  ];

  const menuItems =
    role === "admin" ? adminMenuItems : employeeMenuItems;

  const handleMenuClick = ({ key }) => {
    navigate(key);
    if (onClose) onClose();
  };

  return (
    <aside
      className={`sidebar ${open ? "sidebar-open" : ""}`}
      style={{
        background: selectedTheme.sidebar,
        color: "#FFFFFF",
      }}
    >
      <div className="sidebar-logo">
        <h2 style={{ color: "#FFFFFF" }}>HRMS</h2>
        <p style={{ color: "#CCFBF1" }}>
          {role === "admin" ? "Admin Portal" : "Employee Portal"}
        </p>
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
        className="sidebar-menu"
        style={{
          background: selectedTheme.sidebar,
          color: "#FFFFFF",
          borderInlineEnd: "none",
        }}
      />

      <style>
        {`
          .sidebar .ant-menu,
          .sidebar .ant-menu-dark,
          .sidebar .ant-menu-dark > .ant-menu {
            background: ${selectedTheme.sidebar} !important;
          }
        `}
      </style>
    </aside>
  );
}

export default Sidebar;
