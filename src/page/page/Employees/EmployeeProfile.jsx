
import { useState } from "react";

import {
    Avatar,
    Card,
    Col,
    Descriptions,
    Row,
    Typography,
    Button,
    Modal,
    Form,
    Input,
    Select,
    DatePicker,
    Upload,
    Space,
    Tag,
    message,
    Divider,
} from "antd";

import {
    UserOutlined,
    EditOutlined,
    SaveOutlined,
    CloseOutlined,
    CameraOutlined,
    MailOutlined,
    PhoneOutlined,
    IdcardOutlined,
    TeamOutlined,
} from "@ant-design/icons";

import dayjs from "dayjs";

import { useEmployees } from "../../../context/EmployeeContext";

import "./EmployeeProfile.css";

const { Title, Text } = Typography;
const { TextArea } = Input;

function readUser() {
    try {
        return JSON.parse(localStorage.getItem("hrms_user")) || {};
    } catch {
        return {};
    }
}

function EmployeeProfile() {
    const [user, setUser] = useState(readUser);

    const { employees = [], setEmployees } = useEmployees();

    const [form] = Form.useForm();

    const [editOpen, setEditOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [photo, setPhoto] = useState("");

    // Find logged-in employee
    const userEmail = String(
        user.email || user.Email || ""
    ).trim().toLowerCase();

    const userId = String(
        user.employeeId ||
        user.EmpId ||
        user.empId ||
        ""
    );

    const employee = employees.find((item) => {
        const email = String(
            item.Email || item.email || ""
        ).trim().toLowerCase();

        const id = String(
            item.EmpId ||
            item.employeeId ||
            item.empId ||
            ""
        );

        return (
            (userEmail && email === userEmail) ||
            (userId && id === userId)
        );
    });

    // Employee details
    const name =
        employee?.Name ||
        employee?.name ||
        user.name ||
        user.Name ||
        "Employee";

    const employeeId =
        employee?.EmpId ||
        employee?.employeeId ||
        employee?.empId ||
        user.employeeId ||
        user.EmpId ||
        "-";

    const email =
        employee?.Email ||
        employee?.email ||
        user.email ||
        user.Email ||
        "-";

    const phone =
        employee?.Phone ||
        employee?.phone ||
        "";

    const gender =
        employee?.Gender ||
        employee?.gender ||
        "";

    const dob =
        employee?.DOB ||
        employee?.dob ||
        "";

    const address =
        employee?.Address ||
        employee?.address ||
        "";

    const department =
        employee?.Department ||
        employee?.department ||
        "-";

    const position =
        employee?.Position ||
        employee?.position ||
        "Employee";

    const joiningDate =
        employee?.JoiningDate ||
        employee?.joiningDate ||
        "";

    const employmentType =
        employee?.EmploymentType ||
        employee?.employmentType ||
        "-";

    const reportingManager =
        employee?.ReportingManager ||
        employee?.reportingManager ||
        "-";

    const salary =
        employee?.Salary ??
        employee?.salary ??
        null;

    const status =
        employee?.Status ||
        employee?.status ||
        "Active";

    const profilePhoto =
        employee?.photo ||
        employee?.profilePhoto ||
        "";

    // Open Edit Profile
    const handleEdit = () => {
        if (!employee) {
            message.error(
                "Employee details not found. Please contact administrator."
            );
            return;
        }

        form.setFieldsValue({
            name: name === "Employee" ? "" : name,
            phone: phone,
            gender: gender,
            dob: dob ? dayjs(dob) : null,
            address: address,
        });

        setPhoto(profilePhoto);
        setEditOpen(true);
    };

    // Profile photo upload
    const handlePhotoChange = (info) => {
        const file =
            info.file.originFileObj || info.file;

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            message.error("Please select a valid image.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            message.error(
                "Image size should be less than 2 MB."
            );
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setPhoto(reader.result);
        };

        reader.onerror = () => {
            message.error("Unable to read image.");
        };

        reader.readAsDataURL(file);
    };

    // Save Employee Profile
    const handleSave = async () => {
        try {
            const values = await form.validateFields();

            if (!employee) {
                message.error("Employee not found.");
                return;
            }

            setSaving(true);

            const updatedName = values.name.trim();

            const updatedEmployee = {
                ...employee,

                // Employee editable information
                Name: updatedName,
                Phone: values.phone,
                Gender: values.gender,
                DOB: values.dob
                    ? values.dob.format("YYYY-MM-DD")
                    : "",
                Address: values.address,
                photo: photo,
            };

            // Update EmployeeContext
            const updatedEmployees = employees.map((item) =>
                item === employee
                    ? updatedEmployee
                    : item
            );

            setEmployees(updatedEmployees);

            // Save employees in Local Storage
            localStorage.setItem(
                "hrms_employees",
                JSON.stringify(updatedEmployees)
            );

            // Update logged-in user
            const updatedUser = {
                ...user,
                name: updatedName,
            };

            localStorage.setItem(
                "hrms_user",
                JSON.stringify(updatedUser)
            );

            setUser(updatedUser);

            // Update signup account if matching account exists
            try {
                const accounts = JSON.parse(
                    localStorage.getItem(
                        "hrms_employee_accounts"
                    )
                ) || [];

                const updatedAccounts = accounts.map((item) => {
                    const accountEmail = String(
                        item.email || item.Email || ""
                    ).trim().toLowerCase();

                    if (accountEmail !== userEmail) {
                        return item;
                    }

                    return {
                        ...item,
                        firstName: updatedName.split(" ")[0],
                        lastName: updatedName
                            .split(" ")
                            .slice(1)
                            .join(" "),
                        phone: values.phone,
                        gender: values.gender,
                        dob: values.dob
                            ? values.dob.format("YYYY-MM-DD")
                            : "",
                        address: values.address,
                        photo: photo,
                    };
                });

                localStorage.setItem(
                    "hrms_employee_accounts",
                    JSON.stringify(updatedAccounts)
                );
            } catch (error) {
                console.error(
                    "Account sync error:",
                    error
                );
            }

            message.success(
                "Your profile has been updated successfully!"
            );

            setEditOpen(false);

        } catch (error) {
            if (error?.errorFields) {
                return;
            }

            console.error(
                "Profile update error:",
                error
            );

            message.error("Unable to update profile.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="employee-profile">

            {/* Page Heading */}
            <div className="profile-heading">
                <Title level={2}>My Profile</Title>

                <Text type="secondary">
                    View and manage your personal information.
                </Text>
            </div>

            {/* Profile Header */}
            <Card className="profile-main-card">

                <Row
                    gutter={[20, 20]}
                    align="middle"
                >
                    <Col>
                        <Avatar
                            size={90}
                            src={profilePhoto}
                            icon={<UserOutlined />}
                        />
                    </Col>

                    <Col flex="1">
                        <Title level={3}>
                            {name}
                        </Title>

                        <Text type="secondary">
                            {position}
                        </Text>

                        <br />

                        <Space
                            wrap
                            style={{ marginTop: 10 }}
                        >
                            <Tag color="success">
                                {status}
                            </Tag>

                            <Tag color="cyan">
                                {department}
                            </Tag>
                        </Space>
                    </Col>

                    <Col>
                        <Button
                            type="primary"
                            size="large"
                            icon={<EditOutlined />}
                            onClick={handleEdit}
                        >
                            Edit Profile
                        </Button>
                    </Col>
                </Row>

            </Card>

            {/* Personal Information */}
            <Card
                title={
                    <>
                        <UserOutlined /> Personal Information
                    </>
                }
                className="profile-details-card"
            >

                <Descriptions
                    bordered
                    column={{ xs: 1, sm: 2 }}
                    size="middle"
                >
                    <Descriptions.Item label="Employee Name">
                        {name}
                    </Descriptions.Item>

                    <Descriptions.Item label="Employee ID">
                        <IdcardOutlined /> {employeeId}
                    </Descriptions.Item>

                    <Descriptions.Item label="Email">
                        <MailOutlined /> {email}
                    </Descriptions.Item>

                    <Descriptions.Item label="Phone">
                        <PhoneOutlined /> {phone || "-"}
                    </Descriptions.Item>

                    <Descriptions.Item label="Date of Birth">
                        {dob
                            ? dayjs(dob).format("DD MMM YYYY")
                            : "-"}
                    </Descriptions.Item>

                    <Descriptions.Item label="Gender">
                        {gender || "-"}
                    </Descriptions.Item>

                    <Descriptions.Item label="Address" span={2}>
                        {address || "-"}
                    </Descriptions.Item>
                </Descriptions>

            </Card>

            {/* Professional Information */}
            <Card
                title={
                    <>
                        <TeamOutlined /> Professional Information
                    </>
                }
                className="profile-details-card"
            >

                <Descriptions
                    bordered
                    column={{ xs: 1, sm: 2 }}
                    size="middle"
                >
                    <Descriptions.Item label="Department">
                        <Tag color="processing">
                            {department}
                        </Tag>
                    </Descriptions.Item>

                    <Descriptions.Item label="Position">
                        {position}
                    </Descriptions.Item>

                    <Descriptions.Item label="Joining Date">
                        {joiningDate
                            ? dayjs(joiningDate).format("DD MMM YYYY")
                            : "-"}
                    </Descriptions.Item>

                    <Descriptions.Item label="Employment Type">
                        {employmentType}
                    </Descriptions.Item>

                    <Descriptions.Item label="Reporting Manager">
                        {reportingManager}
                    </Descriptions.Item>

                    <Descriptions.Item label="Salary">
                        {salary !== null
                            ? `₹${Number(salary).toLocaleString("en-IN")}`
                            : "-"}
                    </Descriptions.Item>

                </Descriptions>

                <Divider />

                <Text type="secondary">
                    Department, Position, Salary and other official
                    employment details are managed by the Admin.
                </Text>

            </Card>

            {/* Edit Profile Modal */}
            <Modal
                title={
                    <>
                        <EditOutlined /> Edit My Profile
                    </>
                }
                open={editOpen}
                onCancel={() => setEditOpen(false)}
                footer={null}
                width={650}
                destroyOnClose
            >

                <Form
                    form={form}
                    layout="vertical"
                >

                    {/* Profile Photo */}
                    <div
                        style={{
                            textAlign: "center",
                            marginBottom: 24,
                        }}
                    >
                        <Avatar
                            size={100}
                            src={photo}
                            icon={<UserOutlined />}
                        />

                        <div style={{ marginTop: 12 }}>
                            <Upload
                                accept="image/*"
                                showUploadList={false}
                                beforeUpload={() => false}
                                onChange={handlePhotoChange}
                            >
                                <Button icon={<CameraOutlined />}>
                                    Change Profile Photo
                                </Button>
                            </Upload>
                        </div>
                    </div>

                    <Divider />

                    <Row gutter={16}>

                        {/* Name */}
                        <Col span={24}>
                            <Form.Item
                                label="Employee Name"
                                name="name"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please enter your name.",
                                    },
                                    {
                                        min: 3,
                                        message: "Name must contain at least 3 characters.",
                                    },
                                ]}
                            >
                                <Input
                                    size="large"
                                    placeholder="Enter your full name"
                                />
                            </Form.Item>
                        </Col>

                        {/* Phone */}
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="Phone Number"
                                name="phone"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please enter phone number.",
                                    },
                                    {
                                        pattern: /^[0-9]{10}$/,
                                        message: "Enter a valid 10-digit phone number.",
                                    },
                                ]}
                            >
                                <Input
                                    size="large"
                                    maxLength={10}
                                    placeholder="Enter phone number"
                                />
                            </Form.Item>
                        </Col>

                        {/* DOB */}
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="Date of Birth"
                                name="dob"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select date of birth.",
                                    },
                                ]}
                            >
                                <DatePicker
                                    size="large"
                                    style={{ width: "100%" }}
                                    format="DD-MM-YYYY"
                                    placeholder="Select date of birth"
                                    disabledDate={(current) =>
                                        current &&
                                        current > dayjs().endOf("day")
                                    }
                                />
                            </Form.Item>
                        </Col>

                        {/* Gender */}
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="Gender"
                                name="gender"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select gender.",
                                    },
                                ]}
                            >
                                <Select
                                    size="large"
                                    placeholder="Select gender"
                                    options={[
                                        {
                                            label: "Male",
                                            value: "Male",
                                        },
                                        {
                                            label: "Female",
                                            value: "Female",
                                        },
                                        {
                                            label: "Other",
                                            value: "Other",
                                        },
                                    ]}
                                />
                            </Form.Item>
                        </Col>

                        {/* Address */}
                        <Col span={24}>
                            <Form.Item
                                label="Address"
                                name="address"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please enter your address.",
                                    },
                                ]}
                            >
                                <TextArea
                                    rows={3}
                                    maxLength={300}
                                    showCount
                                    placeholder="Enter your address"
                                />
                            </Form.Item>
                        </Col>

                    </Row>

                    <Divider />

                    <Text type="secondary">
                        Email, Employee ID, Department, Position,
                        Salary and Joining Date can only be updated
                        by the Administrator.
                    </Text>

                    <Divider />

                    {/* Actions */}
                    <Row justify="end">
                        <Space>

                            <Button
                                icon={<CloseOutlined />}
                                onClick={() => setEditOpen(false)}
                            >
                                Cancel
                            </Button>

                            <Button
                                type="primary"
                                icon={<SaveOutlined />}
                                loading={saving}
                                onClick={handleSave}
                            >
                                Save Changes
                            </Button>

                        </Space>
                    </Row>

                </Form>

            </Modal>

        </div>
    );
}

export default EmployeeProfile;
