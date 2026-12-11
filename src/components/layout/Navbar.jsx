
import { useState } from "react";
import {
  Avatar,
  Badge,
  Dropdown,
  Button,
  Modal,
  message,
} from "antd";
import {
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import "./Navbar.css";

function Navbar({ onMenuClick, role = "admin" }) {
  const navigate = useNavigate();
  const { mode } = useTheme();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const textColor = mode === "dark" ? "#F9FAFB" : "#073B3A";
  const cardBg = mode === "dark" ? "#1F2937" : "#FFFFFF";

  const roleName = role === "admin" ? "Admin" : "Employee";

  const profilePath =
    role === "admin"
      ? "/admin/settings"
      : "/employee/profile";

  const profileItems = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "My Profile",
    },
    {
      key: "logout",
      icon: <LogoutOutlined />,
      label: "Logout",
    },
  ];

  const handleProfileClick = ({ key }) => {
    if (key === "profile") {
      navigate(profilePath);
    }

    if (key === "logout") {
      setLogoutOpen(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("hrms_role");
    localStorage.removeItem("hrms_user");
    sessionStorage.removeItem("hrms_reset_email");

    setLogoutOpen(false);
    message.success("Logged out successfully");
    navigate("/login", { replace: true });
  };

  return (
    <>
      <header
        className="navbar"
        style={{
          background: cardBg,
          color: textColor,
          borderBottom:
            mode === "dark"
              ? "1px solid #374151"
              : "1px solid #E5E7EB",
        }}
      >
        <div className="navbar-left">
          <Button
            className="mobile-menu-button"
            type="text"
            icon={<MenuOutlined />}
            onClick={onMenuClick}
            style={{ color: textColor }}
          />

          <h2 style={{ color: textColor }}>
            {roleName} Dashboard
          </h2>
        </div>

        <div className="navbar-right">
          <Badge count={3} size="small">
            <BellOutlined
              className="notification-icon"
              style={{
                color: textColor,
                fontSize: "20px",
                cursor: "pointer",
              }}
            />
          </Badge>

          <Dropdown
            menu={{
              items: profileItems,
              onClick: handleProfileClick,
            }}
            placement="bottomRight"
            trigger={["click"]}
          >
            <div
              className="profile-section"
              style={{
                color: textColor,
                cursor: "pointer",
              }}
            >
              <Avatar icon={<UserOutlined />} />
              <span>{roleName}</span>
            </div>
          </Dropdown>
        </div>
      </header>

      <Modal
        title="Confirm Logout"
        open={logoutOpen}
        onOk={handleLogout}
        onCancel={() => setLogoutOpen(false)}
        okText="Yes, Logout"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
      >
        <p>Are you sure you want to logout?</p>
      </Modal>
    </>
  );
}

export default Navbar;
