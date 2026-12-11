import { useState, useEffect } from "react";

import {
  Typography,
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Avatar,
  Row,
  Col,
  message,
  InputNumber,
  Space,
  Switch,
  Divider,
} from "antd";

import {
  UserOutlined,
  BankOutlined,
  CalendarOutlined,
  BellOutlined,
  LockOutlined,
  EditOutlined,
  SaveOutlined,
  BulbOutlined,
  BgColorsOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";

import { useTheme } from "../../../context/ThemeContext";

const { Title, Text } = Typography;

const loadSettings = (key, defaultValue) => {
  try {
    const savedData = localStorage.getItem(key);
    return savedData ? JSON.parse(savedData) : defaultValue;
  } catch {
    return defaultValue;
  }
};

const saveSettings = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to save ${key}:`, error);
    return false;
  }
};

function Settings() {
  const [activeTab, setActiveTab] = useState("profile");
  const currentAdmin = loadSettings("hrms_user", {});

  const {
    mode,
    setMode,
    colorTheme,
    setColorTheme,
    themes,
    selectedTheme,
  } = useTheme();

  const isDark = mode === "dark";

  const [isEditing, setIsEditing] = useState(false);
  const [isCompanyEditing, setIsCompanyEditing] = useState(false);
  const [isLeaveEditing, setIsLeaveEditing] = useState(false);

  const [form] = Form.useForm();
  const [companyForm] = Form.useForm();
  const [leaveForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  // =========================
  // PROFILE SETTINGS
  // =========================

  const [profile, setProfile] = useState(() =>
    loadSettings("hrms_profile", {
      name:
        currentAdmin.name ||
        [currentAdmin.firstName, currentAdmin.lastName].filter(Boolean).join(" ") ||
        "Admin User",
      email: currentAdmin.email || "admin@company.com",
      phone: currentAdmin.phone || "9876543210",
      department: currentAdmin.department || "Administration",
      position: currentAdmin.position || "HR Administrator",
    })
  );

  const handleEdit = () => {
    form.setFieldsValue(profile);
    setIsEditing(true);
  };

  const handleSave = (values) => {
    const oldEmail = String(
      currentAdmin.email || profile.email || ""
    ).trim().toLowerCase();
    const updatedProfile = {
      ...profile,
      ...values,
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: String(values.phone).trim(),
    };

    const adminAccounts = loadSettings("hrms_admin_accounts", []);
    const employeeAccounts = loadSettings("hrms_employee_accounts", []);
    const accounts = Array.isArray(adminAccounts) ? [...adminAccounts] : [];
    const employeeList = Array.isArray(employeeAccounts) ? employeeAccounts : [];

    const duplicateAdmin = accounts.some(
      (account) =>
        String(account.email || "").trim().toLowerCase() === updatedProfile.email &&
        String(account.email || "").trim().toLowerCase() !== oldEmail
    );
    const duplicateEmployee = employeeList.some(
      (account) =>
        String(account.email || "").trim().toLowerCase() === updatedProfile.email
    );

    if (duplicateAdmin || duplicateEmployee) {
      message.error("This email address is already used by another account.");
      return;
    }

    const accountIndex = accounts.findIndex(
      (account) =>
        String(account.email || "").trim().toLowerCase() === oldEmail
    );

    if (accountIndex !== -1) {
      accounts[accountIndex] = {
        ...accounts[accountIndex],
        name: updatedProfile.name,
        email: updatedProfile.email,
        phone: updatedProfile.phone,
        department: updatedProfile.department,
        position: updatedProfile.position,
      };
      if (!saveSettings("hrms_admin_accounts", accounts)) {
        message.error("Unable to save admin account details.");
        return;
      }
    } else if (
      oldEmail === "admin@example.com" &&
      updatedProfile.email !== oldEmail
    ) {
      // Migrate the built-in demo admin to a registered admin account
      // so changing the profile email does not lock the user out.
      const nameParts = updatedProfile.name.split(/\s+/);
      const migratedAccount = {
        adminId: `ADM${Date.now()}`,
        firstName: nameParts.shift() || "Admin",
        lastName: nameParts.join(" "),
        email: updatedProfile.email,
        password: localStorage.getItem("hrms_admin_password") || "Admin@123",
        role: "admin",
        phone: updatedProfile.phone,
        department: updatedProfile.department,
        position: updatedProfile.position,
      };
      if (!saveSettings("hrms_admin_accounts", [...accounts, migratedAccount])) {
        message.error("Unable to migrate the admin account.");
        return;
      }
    }

    const savedUser = loadSettings("hrms_user", {});
    if (!saveSettings("hrms_user", {
      ...savedUser,
      name: updatedProfile.name,
      email: updatedProfile.email,
      phone: updatedProfile.phone,
      department: updatedProfile.department,
      position: updatedProfile.position,
    })) {
      message.error("Unable to save your profile.");
      return;
    }

    setProfile(updatedProfile);
    setIsEditing(false);
    message.success("Profile updated successfully!");
  };

  // =========================
  // COMPANY SETTINGS
  // =========================

  const [company, setCompany] = useState(() =>
    loadSettings("hrms_company", {
      companyName: "E-Tribe Software Solutions",
      email: "info@company.com",
      phone: "9876543210",
      website: "www.company.com",
      address: "Coimbatore, Tamil Nadu",
      industry: "Information Technology",
    })
  );

  const handleCompanyEdit = () => {
    companyForm.setFieldsValue(company);
    setIsCompanyEditing(true);
  };

  const handleCompanySave = (values) => {
    setCompany(values);
    setIsCompanyEditing(false);
    message.success("Company details updated successfully!");
  };

  // =========================
  // LEAVE POLICY
  // =========================

  const [leavePolicy, setLeavePolicy] = useState(() =>
    loadSettings("hrms_leave_policy", {
      casual: 6,
      sick: 6,
      earned: 12,
      maternity: 90,
    })
  );

  const handleLeaveEdit = () => {
    leaveForm.setFieldsValue(leavePolicy);
    setIsLeaveEditing(true);
  };

  const handleLeaveSave = (values) => {
    setLeavePolicy(values);
    setIsLeaveEditing(false);
    message.success("Leave policy updated successfully!");
  };

  // =========================
  // NOTIFICATIONS
  // =========================

  const [notifications, setNotifications] = useState(() =>
    loadSettings("hrms_notifications", {
      leaveRequests: true,
      attendanceAlerts: true,
      employeeUpdates: true,
      payrollAlerts: false,
      systemUpdates: true,
    })
  );

  const handleNotificationChange = (key, checked) => {
    setNotifications((prev) => ({
      ...prev,
      [key]: checked,
    }));

    message.success("Notification preference updated!");
  };

  // =========================
  // LOCAL STORAGE
  // =========================

  useEffect(() => {
    saveSettings("hrms_profile", profile);
  }, [profile]);

  useEffect(() => {
    saveSettings("hrms_company", company);
  }, [company]);

  useEffect(() => {
    saveSettings("hrms_leave_policy", leavePolicy);
  }, [leavePolicy]);

  useEffect(() => {
    saveSettings("hrms_notifications", notifications);
  }, [notifications]);

  // =========================
  // THEME SETTINGS
  // =========================

  const handleThemeChange = (key) => {
    if (!themes[key]) return;

    setColorTheme(key);

    message.success(`${themes[key].name} theme selected!`);
  };

  const handleModeChange = (checked) => {
    setMode(checked ? "dark" : "light");

    message.success(
      checked ? "Dark mode enabled!" : "Light mode enabled!"
    );
  };

  // =========================
  // PASSWORD SETTINGS
  // =========================

  const handlePasswordChange = (values) => {
    const signedInUser = loadSettings("hrms_user", {});
    const signedInEmail = String(
      signedInUser.email || currentAdmin.email || profile.email || ""
    ).trim().toLowerCase();

    const adminAccounts = loadSettings("hrms_admin_accounts", []);
    const accounts = Array.isArray(adminAccounts) ? adminAccounts : [];
    const accountIndex = accounts.findIndex(
      (account) =>
        String(account.email || "").trim().toLowerCase() === signedInEmail
    );

    const storedDefaultPassword =
      localStorage.getItem("hrms_admin_password") || "Admin@123";
    const currentStoredPassword =
      accountIndex >= 0
        ? accounts[accountIndex].password
        : storedDefaultPassword;

    if (!currentStoredPassword || values.currentPassword !== currentStoredPassword) {
      message.error("Current password is incorrect!");
      return;
    }

    if (values.currentPassword === values.newPassword) {
      message.error("New password must be different from current password!");
      return;
    }

    if (accountIndex >= 0) {
      const updatedAccounts = [...accounts];
      updatedAccounts[accountIndex] = {
        ...updatedAccounts[accountIndex],
        password: values.newPassword,
      };
      if (!saveSettings("hrms_admin_accounts", updatedAccounts)) {
        message.error("Unable to save the new password. Please try again.");
        return;
      }
    } else {
      // Default demo admin account used by the Login page.
      try {
        localStorage.setItem("hrms_admin_password", values.newPassword);
      } catch {
        message.error("Unable to save the new password. Please try again.");
        return;
      }
    }

    message.success("Password updated successfully. Please use it next time you log in.");
    passwordForm.resetFields();
  };

  // =========================
  // COMMON BUTTON STYLE
  // =========================

  const primaryButton = {
    borderRadius: 8,
    fontWeight: 500,
  };

  const sectionTitle = {
    color: "var(--text-color)",
  };

  const cardStyle = {
    borderRadius: 12,
    background: "var(--card-bg)",
    borderColor: "var(--border-color)",
  };

  // =========================
  // TAB ITEMS
  // =========================

  const tabItems = [
    // PROFILE
    {
      key: "profile",
      label: (
        <span>
          <UserOutlined /> Personal Profile
        </span>
      ),

      children: (
        <div>
          <Row
            align="middle"
            gutter={16}
            style={{ marginBottom: 30 }}
          >
            <Col>
              <Avatar
                size={80}
                icon={<UserOutlined />}
                style={{
                  backgroundColor: selectedTheme.primary,
                }}
              />
            </Col>

            <Col>
              <Title
                level={4}
                style={{ margin: 0, ...sectionTitle }}
              >
                {profile.name}
              </Title>

              <Text type="secondary">
                {profile.position}
              </Text>

              <br />

              <Text type="secondary">
                {profile.email}
              </Text>
            </Col>
          </Row>

          <Row
            justify="space-between"
            align="middle"
            style={{ marginBottom: 20 }}
          >
            <Title level={5} style={sectionTitle}>
              Personal Information
            </Title>

            {!isEditing && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={handleEdit}
                style={primaryButton}
              >
                Edit Profile
              </Button>
            )}
          </Row>

          <Form
            form={form}
            layout="vertical"
            initialValues={profile}
            onFinish={handleSave}
            disabled={!isEditing}
          >
            <Row gutter={20}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Full Name"
                  name="name"
                  rules={[
                    {
                      required: true,
                      message: "Please enter your name",
                    },
                  ]}
                >
                  <Input placeholder="Enter full name" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Email Address"
                  name="email"
                  rules={[
                    {
                      required: true,
                      message: "Please enter email",
                    },
                    {
                      type: "email",
                      message: "Enter valid email",
                    },
                  ]}
                >
                  <Input placeholder="Enter email address" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Phone Number"
                  name="phone"
                  rules={[
                    {
                      required: true,
                      message: "Please enter phone number",
                    },
                    {
                      pattern: /^[0-9]{10}$/,
                      message: "Enter 10 digit number",
                    },
                  ]}
                >
                  <Input
                    maxLength={10}
                    placeholder="Enter phone number"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Department"
                  name="department"
                >
                  <Input placeholder="Enter department" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Position"
                  name="position"
                >
                  <Input placeholder="Enter position" />
                </Form.Item>
              </Col>
            </Row>

            {isEditing && (
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  style={primaryButton}
                >
                  Save Changes
                </Button>

                <Button
                  onClick={() => {
                    form.setFieldsValue(profile);
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </Button>
              </Space>
            )}
          </Form>
        </div>
      ),
    },

    // COMPANY
    {
      key: "company",
      label: (
        <span>
          <BankOutlined /> Company Profile
        </span>
      ),

      children: (
        <div>
          <Row
            justify="space-between"
            align="middle"
            style={{ marginBottom: 20 }}
          >
            <Title level={5} style={sectionTitle}>
              Company Information
            </Title>

            {!isCompanyEditing && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={handleCompanyEdit}
                style={primaryButton}
              >
                Edit Company
              </Button>
            )}
          </Row>

          <Form
            form={companyForm}
            layout="vertical"
            initialValues={company}
            onFinish={handleCompanySave}
            disabled={!isCompanyEditing}
          >
            <Row gutter={20}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Company Name"
                  name="companyName"
                  rules={[
                    {
                      required: true,
                      message: "Enter company name",
                    },
                  ]}
                >
                  <Input placeholder="Enter company name" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Company Email"
                  name="email"
                  rules={[
                    { required: true, message: "Enter email" },
                    {
                      type: "email",
                      message: "Enter valid email",
                    },
                  ]}
                >
                  <Input placeholder="Enter company email" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Phone Number"
                  name="phone"
                  rules={[
                    {
                      required: true,
                      message: "Enter phone number",
                    },
                    {
                      pattern: /^[0-9]{10}$/,
                      message: "Enter 10 digit number",
                    },
                  ]}
                >
                  <Input
                    maxLength={10}
                    placeholder="Enter phone number"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item label="Website" name="website">
                  <Input placeholder="Enter website" />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item label="Industry" name="industry">
                  <Input placeholder="Enter industry" />
                </Form.Item>
              </Col>

              <Col xs={24}>
                <Form.Item
                  label="Company Address"
                  name="address"
                >
                  <Input.TextArea
                    rows={3}
                    placeholder="Enter company address"
                  />
                </Form.Item>
              </Col>
            </Row>

            {isCompanyEditing && (
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  style={primaryButton}
                >
                  Save Changes
                </Button>

                <Button
                  onClick={() => {
                    companyForm.setFieldsValue(company);
                    setIsCompanyEditing(false);
                  }}
                >
                  Cancel
                </Button>
              </Space>
            )}
          </Form>
        </div>
      ),
    },

    // LEAVE POLICY
    {
      key: "leave",
      label: (
        <span>
          <CalendarOutlined /> Leave Policy
        </span>
      ),

      children: (
        <div>
          <Row
            justify="space-between"
            align="middle"
            style={{ marginBottom: 20 }}
          >
            <div>
              <Title level={5} style={sectionTitle}>
                Leave Policy Settings
              </Title>

              <Text type="secondary">
                Configure annual employee leave entitlements.
              </Text>
            </div>

            {!isLeaveEditing && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={handleLeaveEdit}
                style={primaryButton}
              >
                Edit Policy
              </Button>
            )}
          </Row>

          <Form
            form={leaveForm}
            layout="vertical"
            initialValues={leavePolicy}
            onFinish={handleLeaveSave}
            disabled={!isLeaveEditing}
            style={{ marginTop: 24 }}
          >
            <Row gutter={20}>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Casual Leave (Days / Year)"
                  name="casual"
                  rules={[
                    {
                      required: true,
                      message: "Enter casual leave days",
                    },
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={365}
                    precision={0}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Sick Leave (Days / Year)"
                  name="sick"
                  rules={[
                    {
                      required: true,
                      message: "Enter sick leave days",
                    },
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={365}
                    precision={0}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Earned Leave (Days / Year)"
                  name="earned"
                  rules={[
                    {
                      required: true,
                      message: "Enter earned leave days",
                    },
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={365}
                    precision={0}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  label="Maternity Leave (Days)"
                  name="maternity"
                  rules={[
                    {
                      required: true,
                      message: "Enter maternity leave days",
                    },
                  ]}
                >
                  <InputNumber
                    min={0}
                    max={365}
                    precision={0}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </Col>
            </Row>

            {isLeaveEditing && (
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  style={primaryButton}
                >
                  Save Policy
                </Button>

                <Button
                  onClick={() => {
                    leaveForm.setFieldsValue(leavePolicy);
                    setIsLeaveEditing(false);
                  }}
                >
                  Cancel
                </Button>
              </Space>
            )}
          </Form>
        </div>
      ),
    },

    // NOTIFICATIONS
    {
      key: "notification",
      label: (
        <span>
          <BellOutlined /> Notifications
        </span>
      ),

      children: (
        <div>
          <Title level={5} style={sectionTitle}>
            Notification Preferences
          </Title>

          <Text type="secondary">
            Manage which alerts you want to receive.
          </Text>

          <Card
            style={{
              ...cardStyle,
              marginTop: 20,
            }}
          >
            {[
              {
                key: "leaveRequests",
                title: "Leave Requests",
                description:
                  "Get notified when employees apply for leave.",
              },
              {
                key: "attendanceAlerts",
                title: "Attendance Alerts",
                description:
                  "Receive alerts for absent and late employees.",
              },
              {
                key: "employeeUpdates",
                title: "Employee Updates",
                description:
                  "Get notified when employee details are updated.",
              },
              {
                key: "payrollAlerts",
                title: "Payroll Alerts",
                description:
                  "Receive payroll-related notifications.",
              },
              {
                key: "systemUpdates",
                title: "System Updates",
                description:
                  "Receive application updates and announcements.",
              },
            ].map((item, index, arr) => (
              <div key={item.key}>
                <Row
                  justify="space-between"
                  align="middle"
                  style={{ padding: "14px 0" }}
                  gutter={12}
                >
                  <Col flex="1">
                    <Text strong>{item.title}</Text>

                    <br />

                    <Text
                      type="secondary"
                      style={{ fontSize: 13 }}
                    >
                      {item.description}
                    </Text>
                  </Col>

                  <Col>
                    <Switch
                      checked={notifications[item.key]}
                      onChange={(checked) =>
                        handleNotificationChange(
                          item.key,
                          checked
                        )
                      }
                      checkedChildren="ON"
                      unCheckedChildren="OFF"
                    />
                  </Col>
                </Row>

                {index !== arr.length - 1 && (
                  <Divider style={{ margin: 0 }} />
                )}
              </div>
            ))}
          </Card>
        </div>
      ),
    },

    // THEME SETTINGS
    {
      key: "theme",
      label: (
        <span>
          <BgColorsOutlined /> Theme Settings
        </span>
      ),

      children: (
        <div>
          <Title level={5} style={sectionTitle}>
            Appearance Settings
          </Title>

          <Text type="secondary">
            Customize your HRMS application appearance.
          </Text>

          <Divider />

          <Card style={{ ...cardStyle, marginBottom: 24 }}>
            <Row justify="space-between" align="middle">
              <Col>
                <Space>
                  <BulbOutlined
                    style={{
                      fontSize: 22,
                      color: selectedTheme.primary,
                    }}
                  />

                  <div>
                    <Text strong>Dark Mode</Text>

                    <br />

                    <Text type="secondary">
                      Switch between light and dark appearance.
                    </Text>
                  </div>
                </Space>
              </Col>

              <Col>
                <Switch
                  checked={isDark}
                  onChange={handleModeChange}
                  checkedChildren="Dark"
                  unCheckedChildren="Light"
                />
              </Col>
            </Row>
          </Card>

          <Title level={5} style={sectionTitle}>
            Choose Color Theme
          </Title>

          <Text type="secondary">
            Select your preferred application color.
          </Text>

          <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
            {Object.entries(themes).map(([key, theme]) => {
              const isSelected = colorTheme === key;

              return (
                <Col xs={24} sm={12} md={6} key={key}>
                  <Card
                    hoverable
                    onClick={() => handleThemeChange(key)}
                    style={{
                      borderRadius: 12,
                      cursor: "pointer",
                      background: "var(--card-bg)",
                      border: isSelected
                        ? `2px solid ${theme.primary}`
                        : "1px solid var(--border-color)",
                    }}
                  >
                    <div
                      style={{
                        height: 55,
                        borderRadius: 8,
                        background: theme.sidebar,
                        marginBottom: 12,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 65,
                          height: 25,
                          borderRadius: 5,
                          background: theme.primary,
                        }}
                      />
                    </div>

                    <Row
                      justify="space-between"
                      align="middle"
                    >
                      <Text strong>{theme.name}</Text>

                      {isSelected && (
                        <CheckCircleOutlined
                          style={{
                            color: theme.primary,
                            fontSize: 18,
                          }}
                        />
                      )}
                    </Row>

                    <Text
                      type="secondary"
                      style={{ fontSize: 12 }}
                    >
                      {isSelected
                        ? "Currently Selected"
                        : "Click to select"}
                    </Text>
                  </Card>
                </Col>
              );
            })}
          </Row>

          <Divider />

          <Title level={5} style={sectionTitle}>
            Live Preview
          </Title>

          <Card
            style={{
              borderRadius: 12,
              background: isDark ? "#111827" : selectedTheme.light,
              border: `1px solid ${selectedTheme.primary}`,
            }}
          >
            <div
              style={{
                background: selectedTheme.sidebar,
                color: "#FFFFFF",
                padding: 16,
                borderRadius: 8,
                marginBottom: 14,
                fontWeight: 600,
              }}
            >
              HRMS Dashboard
            </div>

            <div
              style={{
                background: isDark ? "#1F2937" : "#FFFFFF",
                padding: 18,
                borderRadius: 8,
              }}
            >
              <Text
                strong
                style={{
                  color: isDark
                    ? "#FFFFFF"
                    : selectedTheme.sidebar,
                }}
              >
                Welcome Admin!
              </Text>

              <br />

              <Text
                type="secondary"
                style={{ display: "block", marginTop: 5 }}
              >
                This is your selected application theme.
              </Text>

              <Button
                type="primary"
                style={{
                  marginTop: 14,
                  background: selectedTheme.primary,
                  borderColor: selectedTheme.primary,
                }}
              >
                Preview Button
              </Button>
            </div>
          </Card>
        </div>
      ),
    },

    // CHANGE PASSWORD
    {
      key: "password",
      label: (
        <span>
          <LockOutlined /> Change Password
        </span>
      ),

      children: (
        <div style={{ maxWidth: 550 }}>
          <Title level={5} style={sectionTitle}>
            Change Password
          </Title>

          <Text type="secondary">
            Update your password to keep your account secure.
          </Text>

          <Divider />

          <Form
            form={passwordForm}
            layout="vertical"
            onFinish={handlePasswordChange}
          >
            <Form.Item
              label="Current Password"
              name="currentPassword"
              rules={[
                {
                  required: true,
                  message: "Enter current password",
                },
              ]}
            >
              <Input.Password
                placeholder="Enter current password"
              />
            </Form.Item>

            <Form.Item
              label="New Password"
              name="newPassword"
              rules={[
                {
                  required: true,
                  message: "Enter new password",
                },
                {
                  min: 8,
                  message:
                    "Password must contain at least 8 characters",
                },
              ]}
            >
              <Input.Password
                placeholder="Enter new password"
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
                      new Error("Passwords do not match!")
                    );
                  },
                }),
              ]}
            >
              <Input.Password
                placeholder="Confirm your new password"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              icon={<LockOutlined />}
              style={primaryButton}
            >
              Update Password
            </Button>
          </Form>
        </div>
      ),
    },
  ];

  // =========================
  // MAIN UI
  // =========================

  return (
    <div
      style={{
        padding: 24,
        background: "var(--page-bg)",
        minHeight: "100vh",
        color: "var(--text-color)",
        transition: "all 0.3s ease",
      }}
    >
      <Title
        level={3}
        style={{ color: "var(--text-color)" }}
      >
        Settings
      </Title>

      <Text type="secondary">
        Manage your account and application preferences.
      </Text>

      <Card
        style={{
          marginTop: 24,
          borderRadius: 12,
          border: "1px solid var(--border-color)",
          background: "var(--card-bg)",
        }}
      >
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
          tabPosition="left"
        />
      </Card>
    </div>
  );
}

export default Settings;
