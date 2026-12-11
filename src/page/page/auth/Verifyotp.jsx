
import { useEffect, useState } from "react";
import { Form, Input, Button, Typography, message } from "antd";
import {
  SafetyCertificateOutlined,
  ArrowLeftOutlined,
  MailOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./Verifyotp.css";

const { Title, Text } = Typography;

function Verifyotp() {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(30);
  const [loading, setLoading] = useState(false);

  const email = sessionStorage.getItem("hrms_reset_email");

  useEffect(() => {
    if (!email) {
      message.error("Please start the password recovery process first.");
      navigate("/forgot-password", { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerifyOtp = (values) => {
    setLoading(true);

    if (values.otp === "123456") {
      sessionStorage.setItem("hrms_reset_verified", "true");
      message.success("OTP verified successfully!");
      navigate("/reset-password", { replace: true });
    } else {
      message.error("Invalid OTP. Please try again.");
      setLoading(false);
    }
  };

  const handleResendOtp = () => {
    if (countdown > 0) return;

    setCountdown(30);
    message.success("Demo OTP resent successfully!");
  };

  if (!email) return null;

  return (
    <div className="otp-page">
      <div className="otp-left">
        <div className="otp-brand">
          <div className="otp-brand-icon">
            <SafetyCertificateOutlined />
          </div>
          <div>
            <h2>HRMS</h2>
            <span>Human Resource Management System</span>
          </div>
        </div>

        <div className="otp-left-content">
          <div className="otp-illustration">
            <MailOutlined />
          </div>

          <h1>Verify Your Identity</h1>
          <p>
            One more step to secure your account.
            Enter the verification code to continue
            resetting your password.
          </p>

          <div className="otp-security-info">
            <CheckCircleOutlined />
            <span>Secure verification process</span>
          </div>
        </div>

        <div className="otp-footer">
          © 2026 HRMS. All rights reserved.
        </div>
      </div>

      <div className="otp-right">
        <div className="otp-card">
          <div className="otp-card-icon">
            <SafetyCertificateOutlined />
          </div>

          <div className="otp-heading">
            <Title level={2}>Verify OTP</Title>
            <Text>Enter the verification code for your account.</Text>
            <Text type="secondary">
              Demo mode: use OTP 123456. No email service is connected.
            </Text>

            <div className="otp-email">
              <MailOutlined />
              <span>{email}</span>
            </div>
          </div>

          <Form
            layout="vertical"
            onFinish={handleVerifyOtp}
            requiredMark={false}
            className="otp-form"
          >
            <Form.Item
              label="Verification Code"
              name="otp"
              normalize={(value) => value?.replace(/[^0-9]/g, "").slice(0, 6)}
              rules={[
                { required: true, message: "Please enter the OTP" },
                {
                  pattern: /^[0-9]{6}$/,
                  message: "OTP must contain exactly 6 digits",
                },
              ]}
            >
              <Input
                size="large"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit OTP"
                className="otp-input"
              />
            </Form.Item>

            <div className="otp-resend">
              <Text>Didn't receive the OTP?</Text>
              <Button
                type="link"
                disabled={countdown > 0}
                onClick={handleResendOtp}
              >
                Resend OTP
              </Button>
            </div>

            {countdown > 0 && (
              <Text className="otp-timer">
                Resend available in 00:{String(countdown).padStart(2, "0")}
              </Text>
            )}

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={loading}
                className="otp-submit"
              >
                Verify OTP
              </Button>
            </Form.Item>
          </Form>

          <div
            className="otp-back"
            onClick={() => navigate("/forgot-password")}
          >
            <ArrowLeftOutlined />
            <span>Back to Forgot Password</span>
          </div>

          <div className="otp-security">
            <SafetyCertificateOutlined />
            <span>Your verification is secure</span>
          </div>

          <div className="otp-demo">
            <strong>Demo OTP</strong>
            <p>123456</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Verifyotp;
