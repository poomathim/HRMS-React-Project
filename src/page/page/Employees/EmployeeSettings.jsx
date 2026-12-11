
import { useState } from "react";
import {
  Card,
  Form,
  Input,
  Button,
  Typography,
  Row,
  Col,
  Descriptions,
  message,
} from "antd";

import {
  UserOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";

import "./EmployeeSettings.css";

const { Title, Text } = Typography;

const readLoggedInUser = () => {
  try {
    return JSON.parse(localStorage.getItem("hrms_user") || "null");
  } catch {
    return null;
  }
};

function EmployeeSettings() {
  const [user] = useState(readLoggedInUser);
  const [form] = Form.useForm();

  const handlePasswordChange = (values) => {
    if (!user) {
      message.error("User information not found!");
      return;
    }

    let employees;

    try {
      const savedAccounts = JSON.parse(
        localStorage.getItem("hrms_employee_accounts") || "[]"
      );
      employees = Array.isArray(savedAccounts) ? savedAccounts : [];
    } catch {
      message.error("Unable to read employee account details.");
      return;
    }

    const employeeIndex = employees.findIndex(
      (employee) =>
        String(employee.email || "").trim().toLowerCase() ===
        String(user.email || "").trim().toLowerCase()
    );

    if (employeeIndex === -1) {
      message.error("Employee account not found!");
      return;
    }

    const employee = employees[employeeIndex];

    if (employee.password !== values.currentPassword) {
      message.error("Current password is incorrect!");
      return;
    }

    if (values.currentPassword === values.newPassword) {
      message.error("New password must be different!");
      return;
    }

    employees[employeeIndex] = {
      ...employee,
      password: values.newPassword,
    };

    try {
      localStorage.setItem(
        "hrms_employee_accounts",
        JSON.stringify(employees)
      );
    } catch {
      message.error("Unable to save the new password. Please try again.");
      return;
    }

    message.success("Password changed successfully!");

    form.resetFields();
  };

  if (!user) {
    return <div className="employee-settings-page">Loading...</div>;
  }

  return (
    <div className="employee-settings-page">

      {/* PAGE HEADER */}
      <div className="employee-settings-header">
        <Title level={3}>Settings</Title>
        <Text type="secondary">
          Manage your account information and password.
        </Text>
      </div>

      <Row gutter={[20, 20]}>

        {/* ACCOUNT INFORMATION */}
        <Col xs={24} lg={12}>
          <Card className="employee-settings-card">

            <div className="settings-card-title">
              <UserOutlined />
              <Title level={4}>Account Information</Title>
            </div>

            <Descriptions
              column={1}
              bordered
              size="middle"
              className="employee-account-details"
            >
              <Descriptions.Item label="Employee Name">
                {user.name || "-"}
              </Descriptions.Item>

              <Descriptions.Item label="Employee ID">
                {user.employeeId || "-"}
              </Descriptions.Item>

              <Descriptions.Item label="Email">
                {user.email || "-"}
              </Descriptions.Item>

              <Descriptions.Item label="Account Role">
                Employee
              </Descriptions.Item>
            </Descriptions>

            <div className="settings-info-note">
              <SafetyCertificateOutlined />
              <Text type="secondary">
                Your account information is currently read-only.
              </Text>
            </div>

          </Card>
        </Col>

        {/* CHANGE PASSWORD */}
        <Col xs={24} lg={12}>
          <Card className="employee-settings-card">

            <div className="settings-card-title">
              <LockOutlined />
              <Title level={4}>Change Password</Title>
            </div>

            <Text type="secondary">
              Enter your current password and create a new password.
            </Text>

            <Form
              form={form}
              layout="vertical"
              onFinish={handlePasswordChange}
              className="employee-password-form"
            >

              <Form.Item
                label="Current Password"
                name="currentPassword"
                rules={[
                  {
                    required: true,
                    message: "Enter your current password",
                  },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined />}
                  placeholder="Current password"
                />
              </Form.Item>

              <Form.Item
                label="New Password"
                name="newPassword"
                rules={[
                  {
                    required: true,
                    message: "Enter your new password",
                  },
                  {
                    min: 8,
                    message: "Minimum 8 characters required",
                  },
                  {
                    pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).+$/,
                    message:
                      "Include uppercase, lowercase, number and special character",
                  },
                ]}
              >
                <Input.Password
                  size="large"
                  prefix={<LockOutlined />}
                  placeholder="New password"
                />
              </Form.Item>

              <Form.Item
                label="Confirm New Password"
                name="confirmPassword"
                dependencies={["newPassword"]}
                rules={[
                  {
                    required: true,
                    message: "Confirm your new password",
                  },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (
                        !value ||
                        getFieldValue("newPassword") === value
                      ) {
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

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  className="change-password-btn"
                >
                  Update Password
                </Button>
              </Form.Item>

            </Form>

          </Card>
        </Col>

      </Row>
    </div>
  );
}

export default EmployeeSettings;
