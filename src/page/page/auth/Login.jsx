
import { useState } from "react";
import {
  Form,
  Input,
  Button,
  Checkbox,
  Typography,
  message,
  Segmented,
} from "antd";

import {
  TeamOutlined,
  MailOutlined,
  LockOutlined,
  BarChartOutlined,
  CalendarOutlined,
  SafetyCertificateOutlined,
  LoginOutlined,
  EyeTwoTone,
  EyeInvisibleOutlined,
} from "@ant-design/icons";

import { useNavigate } from "react-router-dom";
import "./Login.css";

const { Title, Text } = Typography;

function Login() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState("employee");

  const handleLogin = (values) => {
    setLoading(true);

    const email = values.email.trim().toLowerCase();
    const password = values.password;

    try {
      // ==============================
      // ADMIN LOGIN
      // ==============================
      if (selectedRole === "admin") {
        let admins = [];

        try {
          admins = JSON.parse(
            localStorage.getItem("hrms_admin_accounts") || "[]"
          );

          if (!Array.isArray(admins)) {
            admins = [];
          }
        } catch {
          admins = [];
        }

        // Default Admin
        const isDefaultAdmin =
          email === "admin@example.com" &&
          password ===
          (localStorage.getItem("hrms_admin_password") || "Admin@123")

        // Registered Admin
        const registeredAdmin = admins.find(
          (item) =>
            item.email?.trim().toLowerCase() === email &&
            item.password === password
        );

        if (!isDefaultAdmin && !registeredAdmin) {
          message.error("Invalid Admin credentials!");
          return;
        }

        const user = isDefaultAdmin
          ? {
            email,
            role: "admin",
            name: "Admin",
          }
          : {
            email: registeredAdmin.email,
            role: "admin",
            name: `${registeredAdmin.firstName || ""} ${registeredAdmin.lastName || ""
              }`.trim() || "Admin",
            adminId: registeredAdmin.adminId,
          };

        localStorage.setItem("hrms_user", JSON.stringify(user));
        localStorage.setItem("hrms_role", "admin");

        message.success("Admin login successful!");

        navigate("/admin/dashboard", { replace: true });
        return;
      }

      // ==============================
      // EMPLOYEE LOGIN
      // ==============================
      if (selectedRole === "employee") {
        let employees = [];

        try {
          employees = JSON.parse(
            localStorage.getItem("hrms_employee_accounts") || "[]"
          );

          if (!Array.isArray(employees)) {
            employees = [];
          }
        } catch {
          employees = [];
        }

        const employee = employees.find(
          (item) =>
            item.email?.trim().toLowerCase() === email &&
            item.password === password
        );

        if (!employee) {
          message.error("Invalid Employee credentials!");
          return;
        }

        const user = {
          email: employee.email,
          role: "employee",
          name: `${employee.firstName || ""} ${employee.lastName || ""
            }`.trim(),
          employeeId: employee.employeeId,
        };

        localStorage.setItem("hrms_user", JSON.stringify(user));
        localStorage.setItem("hrms_role", "employee");

        message.success("Employee login successful!");

        navigate("/employee/dashboard", { replace: true });
        return;
      }
    } catch (error) {
      console.error("Login error:", error);
      message.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* LEFT SIDE */}
      <div className="login-left">
        <div className="login-brand">
          <div className="brand-icon">
            <TeamOutlined />
          </div>

          <div>
            <h1>HRMS</h1>
            <span>Human Resource Management System</span>
          </div>
        </div>

        <div className="login-left-content">
          <span className="welcome-label">WELCOME BACK</span>

          <Title className="login-main-title">
            Manage Your Team
            <br />
            Smarter & Better.
          </Title>

          <Text className="login-description">
            Sign in to access your HRMS dashboard and manage
            your organization's workforce efficiently.
          </Text>

          <div className="login-features">
            <div className="login-feature">
              <div className="feature-icon">
                <BarChartOutlined />
              </div>
              <div>
                <h4>Employee Management</h4>
                <p>Manage employee details efficiently</p>
              </div>
            </div>

            <div className="login-feature">
              <div className="feature-icon">
                <CalendarOutlined />
              </div>
              <div>
                <h4>Attendance Tracking</h4>
                <p>Monitor attendance and working hours</p>
              </div>
            </div>

            <div className="login-feature">
              <div className="feature-icon">
                <SafetyCertificateOutlined />
              </div>
              <div>
                <h4>Leave Management</h4>
                <p>Handle employee leave requests easily</p>
              </div>
            </div>
          </div>
        </div>

        <div className="login-left-footer">
          © 2026 HRMS. All rights reserved.
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="login-right">
        <div className="login-form-wrapper">
          <div className="mobile-brand">
            <TeamOutlined />
            <span>HRMS</span>
          </div>

          <div className="login-heading">
            <Title level={1}>HRMS</Title>
            <Text>Employee Management System</Text>

            <div className="heading-line"></div>

            <Title level={3}>Login to Your Account</Title>
            <Text className="login-subtitle">
              Select your account type and continue
            </Text>
          </div>

          {/* ROLE SELECTION */}
          <div className="login-role-selection">
            <Segmented
              block
              size="large"
              value={selectedRole}
              onChange={setSelectedRole}
              options={[
                { label: "Admin Login", value: "admin" },
                { label: "Employee Login", value: "employee" },
              ]}
            />
          </div>

          <Form
            layout="vertical"
            onFinish={handleLogin}
            initialValues={{
              email: "",
              remember: false,
            }}
            className="login-form"
          >
            <Form.Item
              name="email"
              rules={[
                {
                  required: true,
                  message: "Please enter your email",
                },
                {
                  type: "email",
                  message: "Enter a valid email",
                },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="Enter your email address"
                className="login-input"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[
                {
                  required: true,
                  message: "Please enter your password",
                },
              ]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                placeholder="Enter your password"
                className="login-input"
                iconRender={(visible) =>
                  visible ? <EyeTwoTone /> : <EyeInvisibleOutlined />
                }
              />
            </Form.Item>

            <div className="login-options">
              <Form.Item
                name="remember"
                valuePropName="checked"
              >
                <Checkbox>Remember me</Checkbox>
              </Form.Item>

              <span
                className="forgot-password"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot password?
              </span>
            </div>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                block
                size="large"
                className="login-submit-btn"
                icon={<LoginOutlined />}
              >
                {selectedRole === "admin"
                  ? "Admin Login"
                  : "Employee Login"}
              </Button>
            </Form.Item>
          </Form>

          {selectedRole === "employee" && (
            <div className="login-signup">
              Don't have an account?
              <span onClick={() => navigate("/signup")}>
                Sign Up
              </span>
            </div>
          )}

          <div className="login-security">
            <SafetyCertificateOutlined />
            <span>Your account information is secure</span>
          </div>

          {selectedRole === "admin" && (
            <div className="login-demo">
              <strong>Admin Demo Credentials</strong>
              <p>Email: admin@example.com</p>
              <p>Password: Admin@123</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Login;
