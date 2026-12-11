
import { useState } from "react";
import {
  Form,
  Input,
  Button,
  InputNumber,
  Typography,
  message,
  Segmented,
} from "antd";

import {
  UserOutlined,
  MailOutlined,
  LockOutlined,
  TeamOutlined,
} from "@ant-design/icons";

import { useNavigate } from "react-router-dom";
import "./Signup.css";

const { Title, Text } = Typography;

function Signup() {
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState("employee");
  const [loading, setLoading] = useState(false);

  const getAccounts = (key) => {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error(`Error reading ${key}:`, error);
      return [];
    }
  };

  const handleSignup = (values) => {
    setLoading(true);

    try {
      const email = values.email.trim().toLowerCase();

      // ==============================
      // ADMIN ACCOUNT CREATION
      // ==============================
      if (selectedRole === "admin") {
        let currentUser = null;

        try {
          currentUser = JSON.parse(
            localStorage.getItem("hrms_user")
          );
        } catch {
          currentUser = null;
        }

        // Only logged-in admin can create another admin
        if (!currentUser || currentUser.role !== "admin") {
          message.error(
            "Only an authorized Admin can create Admin accounts!"
          );
          return;
        }

        const admins = getAccounts("hrms_admin_accounts");

        const emailExists = admins.some(
          (admin) =>
            admin.email?.trim().toLowerCase() === email
        );

        if (email === "admin@example.com" || emailExists) {
          message.error("This Admin email is already registered!");
          return;
        }

        const newAdmin = {
          adminId: `ADM${Date.now()}`,
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          age: values.age,
          email,
          password: values.password,
          role: "admin",
        };

        localStorage.setItem(
          "hrms_admin_accounts",
          JSON.stringify([...admins, newAdmin])
        );

        message.success("Admin account created successfully!");

        navigate("/admin/dashboard", { replace: true });
        return;
      }

      // ==============================
      // EMPLOYEE ACCOUNT CREATION
      // ==============================
      const employees = getAccounts("hrms_employee_accounts");
      const admins = getAccounts("hrms_admin_accounts");

      const employeeExists = employees.some(
        (employee) =>
          employee.email?.trim().toLowerCase() === email
      );

      const adminExists = admins.some(
        (admin) =>
          admin.email?.trim().toLowerCase() === email
      );

      if (
        email === "admin@example.com" ||
        employeeExists ||
        adminExists
      ) {
        message.error("This email is already registered!");
        return;
      }

      const newEmployee = {
        employeeId: `EMP${Date.now()}`,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        age: values.age,
        email,
        password: values.password,
        role: "employee",
      };

      localStorage.setItem(
        "hrms_employee_accounts",
        JSON.stringify([...employees, newEmployee])
      );

      message.success("Employee account created successfully!");

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Signup error:", error);
      message.error("Unable to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-container">
      {/* LEFT SIDE */}
      <div className="signup-left">
        <div className="signup-brand">
          <TeamOutlined />
          <span>HRMS Portal</span>
        </div>

        <div className="signup-content">
          <Title level={1}>Join Our Team!</Title>

          <Text>
            Create your account and manage your
            professional activities in one place.
          </Text>

          <div className="signup-features">
            <p>✓ Manage your profile</p>
            <p>✓ Track attendance</p>
            <p>✓ Apply for leave</p>
            <p>✓ View leave history</p>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="signup-right">
        <div className="signup-form-wrapper">
          <Title level={2}>Create Account</Title>

          <Text type="secondary">
            Select your account type and enter your details
          </Text>

          {/* ROLE SELECTION */}
          <div className="signup-role-selection">
            <Text strong>Select Account Type</Text>

            <Segmented
              block
              size="large"
              value={selectedRole}
              onChange={setSelectedRole}
              options={[
                { label: "Admin", value: "admin" },
                { label: "Employee", value: "employee" },
              ]}
            />
          </div>

          {selectedRole === "admin" && (
            <div className="signup-admin-notice">
              <Text type="warning">
                Admin registration is restricted to an already
                logged-in Admin account.
              </Text>
            </div>
          )}

          <Form
            layout="vertical"
            onFinish={handleSignup}
            autoComplete="off"
            className="signup-form"
          >
            <Form.Item
              label="First Name"
              name="firstName"
              rules={[
                { required: true, message: "Enter your first name" },
                {
                  pattern: /^[A-Za-z]+$/,
                  message: "Only letters are allowed",
                },
              ]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                placeholder="First name"
              />
            </Form.Item>

            <Form.Item
              label="Last Name"
              name="lastName"
              rules={[
                { required: true, message: "Enter your last name" },
                {
                  pattern: /^[A-Za-z]+$/,
                  message: "Only letters are allowed",
                },
              ]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                placeholder="Last name"
              />
            </Form.Item>

            <Form.Item
              label="Age"
              name="age"
              rules={[
                { required: true, message: "Enter your age" },
                {
                  type: "number",
                  min: 18,
                  max: 120,
                  message: "Age must be between 18 and 120",
                },
              ]}
            >
              <InputNumber
                size="large"
                min={18}
                max={120}
                placeholder="Enter age"
                style={{ width: "100%" }}
              />
            </Form.Item>

            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Enter your email" },
                { type: "email", message: "Enter a valid email" },
              ]}
            >
              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="Email address"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Enter your password" },
                { min: 8, message: "Minimum 8 characters required" },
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
                placeholder="Create password"
              />
            </Form.Item>

            <Form.Item
              label="Confirm Password"
              name="confirmPassword"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Confirm your password" },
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
                placeholder="Confirm password"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={loading}
                className="signup-button"
              >
                Create {selectedRole === "admin" ? "Admin" : "Employee"} Account
              </Button>
            </Form.Item>
          </Form>

          <div className="signup-login-link">
            Already have an account?{" "}
            <span onClick={() => navigate("/login")}>
              Login
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Signup;
