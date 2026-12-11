
import { useEffect, useState } from "react";
import { Form, Input, Button, Typography, message } from "antd";
import {
  LockOutlined,
  SafetyCertificateOutlined,
  ArrowLeftOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./Resetpassword.css";

const { Title, Text } = Typography;

function Resetpassword() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const email = sessionStorage.getItem("hrms_reset_email");
  const role = sessionStorage.getItem("hrms_reset_role");
  const verified = sessionStorage.getItem("hrms_reset_verified");

  useEffect(() => {
    if (!email || !role || verified !== "true") {
      message.error("Please verify your OTP before resetting password.");
      navigate("/forgot-password", { replace: true });
    }
  }, [email, role, verified, navigate]);

  const handleResetPassword = (values) => {
    setLoading(true);

    try {
      const newPassword = values.password;

      if (role === "default-admin") {
        localStorage.setItem("hrms_admin_password", newPassword);
      } else if (role === "admin") {
        const admins = JSON.parse(
          localStorage.getItem("hrms_admin_accounts") || "[]"
        );

        const updatedAdmins = admins.map((admin) =>
          admin.email?.toLowerCase() === email
            ? { ...admin, password: newPassword }
            : admin
        );

        const accountExists = updatedAdmins.some(
          (admin) => admin.email?.toLowerCase() === email
        );

        if (!accountExists) {
          message.error("Admin account not found.");
          return;
        }

        localStorage.setItem(
          "hrms_admin_accounts",
          JSON.stringify(updatedAdmins)
        );
      } else if (role === "employee") {
        const employees = JSON.parse(
          localStorage.getItem("hrms_employee_accounts") || "[]"
        );

        const updatedEmployees = employees.map((employee) =>
          employee.email?.toLowerCase() === email
            ? { ...employee, password: newPassword }
            : employee
        );

        const accountExists = updatedEmployees.some(
          (employee) => employee.email?.toLowerCase() === email
        );

        if (!accountExists) {
          message.error("Employee account not found.");
          return;
        }

        localStorage.setItem(
          "hrms_employee_accounts",
          JSON.stringify(updatedEmployees)
        );
      } else {
        message.error("Invalid password recovery session.");
        return;
      }

      sessionStorage.removeItem("hrms_reset_email");
      sessionStorage.removeItem("hrms_reset_role");
      sessionStorage.removeItem("hrms_reset_verified");

      message.success("Password reset successfully! Please login.");
      navigate("/login", { replace: true });
    } catch {
      message.error("Unable to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!email || !role || verified !== "true") return null;

  return (
    <div className="reset-auth-page">
      <div className="reset-auth-card">
        <div className="reset-auth-left">
          <div className="reset-brand">
            <SafetyCertificateOutlined />
            <span>HRMS Portal</span>
          </div>

          <div className="reset-left-content">
            <div className="reset-icon">
              <LockOutlined />
            </div>

            <h1>Create a New Password</h1>
            <p>
              Secure your account with a strong password.
              Choose a password that you haven't used before.
            </p>
          </div>

          <div className="reset-left-footer">
            Secure Employee Management System
          </div>
        </div>

        <div className="reset-auth-right">
          <div className="reset-form-container">
            <Title level={2} className="reset-title">
              Reset Password
            </Title>

            <Text className="reset-subtitle">
              Enter your new password below.
            </Text>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleResetPassword}
              requiredMark={false}
              className="reset-form"
            >
              <Form.Item
                label="New Password"
                name="password"
                rules={[
                  { required: true, message: "Please enter your new password" },
                  { min: 8, message: "Password must contain at least 8 characters" },
                  {
                    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+-])[A-Za-z\d@$!%*?&#^()_+-]{8,}$/,
                    message:
                      "Include uppercase, lowercase, number and special character",
                  },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined />}
                  placeholder="Enter new password"
                />
              </Form.Item>

              <Form.Item
                label="Confirm Password"
                name="confirmPassword"
                dependencies={["password"]}
                rules={[
                  { required: true, message: "Please confirm your password" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("password") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(
                        new Error("Passwords do not match")
                      );
                    },
                  }),
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined />}
                  placeholder="Confirm new password"
                />
              </Form.Item>

              <div className="reset-password-hint">
                Password must contain at least 8 characters, including
                uppercase, lowercase, number and special character.
              </div>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={loading}
                  className="reset-submit-btn"
                >
                  Reset Password
                </Button>
              </Form.Item>
            </Form>

            <div
              className="reset-back-link"
              onClick={() => navigate("/login")}
            >
              <ArrowLeftOutlined />
              <span>Back to Login</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Resetpassword;
