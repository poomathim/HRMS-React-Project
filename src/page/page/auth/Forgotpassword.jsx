
import { useState } from "react";
import { Form, Input, Button, Typography, message } from "antd";
import {
  MailOutlined,
  ArrowLeftOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./Forgotpassword.css";

const { Title, Text } = Typography;

function Forgotpassword() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSentOTP = (values) => {
    setLoading(true);

    try {
      const email = values.email.trim().toLowerCase();

      const employees = JSON.parse(
        localStorage.getItem("hrms_employee_accounts") || "[]"
      );

      const admins = JSON.parse(
        localStorage.getItem("hrms_admin_accounts") || "[]"
      );

      let role = "";

      if (email === "admin@example.com") {
        role = "default-admin";
      } else if (admins.some((item) => item.email?.toLowerCase() === email)) {
        role = "admin";
      } else if (employees.some((item) => item.email?.toLowerCase() === email)) {
        role = "employee";
      }

      if (!role) {
        message.error("This email is not registered!");
        return;
      }

      sessionStorage.setItem("hrms_reset_email", email);
      sessionStorage.setItem("hrms_reset_role", role);
      sessionStorage.removeItem("hrms_reset_verified");

      message.success("Demo OTP process started!");
      navigate("/otp-verification");
    } catch {
      message.error("Unable to process your request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-page">
      <div className="forgot-left">
        <div className="forgot-brand">
          <div className="forgot-brand-icon">
            <SafetyCertificateOutlined />
          </div>
          <div>
            <h2>HRMS</h2>
            <span>Human Resource Management System</span>
          </div>
        </div>

        <div className="forgot-left-content">
          <div className="forgot-illustration">
            <MailOutlined />
          </div>

          <h1>Forgot Your Password?</h1>
          <p>
            Don't worry! It happens to everyone.
            Follow a few simple steps to recover
            access to your account.
          </p>

          <div className="forgot-info">
            <SafetyCertificateOutlined />
            <span>Your account security is our priority.</span>
          </div>
        </div>

        <div className="forgot-footer">
          © 2026 HRMS. All rights reserved.
        </div>
      </div>

      <div className="forgot-right">
        <div className="forgot-card">
          <div className="forgot-card-icon">
            <MailOutlined />
          </div>

          <div className="forgot-heading">
            <Title level={2}>Reset Password</Title>
            <Text>
              Enter your registered email address.
              We'll guide you through the recovery process.
            </Text>
          </div>

          <Form
            layout="vertical"
            onFinish={handleSentOTP}
            requiredMark={false}
            className="forgot-form"
          >
            <Form.Item
              label="Email Address"
              name="email"
              rules={[
                { required: true, message: "Please enter your email address" },
                { type: "email", message: "Please enter a valid email address" },
                { max: 100, message: "Email must be less than 100 characters" },
              ]}
              normalize={(value) => value?.trim()}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="Enter your registered email"
                className="forgot-input"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading}
                icon={<SendOutlined />}
                className="forgot-submit"
              >
                Send OTP
              </Button>
            </Form.Item>
          </Form>

          <div className="forgot-back" onClick={() => navigate("/login")}>
            <ArrowLeftOutlined />
            <span>Back to Login</span>
          </div>

          <div className="forgot-security">
            <SafetyCertificateOutlined />
            <span>Secure account recovery</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Forgotpassword;
