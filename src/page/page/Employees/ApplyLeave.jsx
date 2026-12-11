
import { useState, useEffect } from "react";

import {
    Card,
    Form,
    Select,
    DatePicker,
    Input,
    Button,
    Typography,
    Row,
    Col,
    Table,
    Tag,
    message,
} from "antd";

import {
    CalendarOutlined,
    FileTextOutlined,
    SendOutlined,
} from "@ant-design/icons";

import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

import { useEmployees } from "../../../context/EmployeeContext";

import "./ApplyLeave.css";

dayjs.extend(customParseFormat);

const { Title, Text } = Typography;
const { TextArea } = Input;

const STORAGE_KEY = "hrms_leave_requests";

// Handles both YYYY-MM-DD and DD MMM YYYY
const parseLeaveDate = (date) => {
    if (!date) return null;

    const parsed = dayjs(
        date,
        ["YYYY-MM-DD", "DD MMM YYYY"],
        true
    );

    return parsed.isValid() ? parsed.startOf("day") : null;
};

function getLoggedInUser() {
    try {
        return JSON.parse(
            localStorage.getItem("hrms_user")
        ) || {};
    } catch {
        return {};
    }
}

function ApplyLeave() {
    const [form] = Form.useForm();

    const { employees = [] } = useEmployees();

    const user = getLoggedInUser();

    // Load leave requests
    const [leaveRequests, setLeaveRequests] = useState(() => {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(saved) ? saved : [];
        } catch {
            return [];
        }
    });

    // Find employee using Email or Employee ID
    const loggedInEmployee = employees.find((emp) => {
        const employeeEmail = String(
            emp.Email || emp.email || ""
        ).trim().toLowerCase();

        const loggedInEmail = String(
            user.email || user.Email || ""
        ).trim().toLowerCase();

        const employeeId =
            emp.EmpId ||
            emp.employeeId ||
            emp.empId;

        const userEmployeeId =
            user.employeeId ||
            user.EmpId ||
            user.empId;

        return (
            (employeeEmail &&
                loggedInEmail &&
                employeeEmail === loggedInEmail) ||
            (employeeId &&
                userEmployeeId &&
                String(employeeId) === String(userEmployeeId))
        );
    });

    // Employee ID
    const employeeId =
        loggedInEmployee?.EmpId ||
        loggedInEmployee?.employeeId ||
        loggedInEmployee?.empId ||
        user.employeeId ||
        user.EmpId ||
        user.empId ||
        "";

    // Employee Name
    const employeeName =
        loggedInEmployee?.Name ||
        loggedInEmployee?.name ||
        user.name ||
        user.Name ||
        "Employee";

    // Employee Department
    const employeeDepartment =
        loggedInEmployee?.Department ||
        loggedInEmployee?.department ||
        user.department ||
        user.Department ||
        "Not Assigned";

    // Employee Email
    const employeeEmail =
        loggedInEmployee?.Email ||
        loggedInEmployee?.email ||
        user.email ||
        user.Email ||
        "";

    // Listen for updates from other tabs
    useEffect(() => {
        const syncLeaveRequests = () => {
            try {
                const saved = JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "[]"
                );

                setLeaveRequests(
                    Array.isArray(saved) ? saved : []
                );
            } catch (error) {
                console.error(
                    "Unable to sync leave requests:",
                    error
                );
            }
        };

        window.addEventListener("storage", syncLeaveRequests);
        window.addEventListener("leaveDataUpdated", syncLeaveRequests);

        return () => {
            window.removeEventListener("storage", syncLeaveRequests);
            window.removeEventListener("leaveDataUpdated", syncLeaveRequests);
        };
    }, []);

    // Submit Leave Request
    const handleApplyLeave = (values) => {
        if (!employeeId) {
            message.error(
                "Employee ID not found. Please login again."
            );
            return;
        }

        if (!employeeEmail) {
            message.error(
                "Employee email not found. Please login again."
            );
            return;
        }

        if (
            !values.dateRange ||
            values.dateRange.length !== 2
        ) {
            message.error("Please select leave dates.");
            return;
        }

        const fromDate = values.dateRange[0].startOf("day");
        const toDate = values.dateRange[1].startOf("day");

        if (!fromDate.isValid() || !toDate.isValid()) {
            message.error("Please select valid dates.");
            return;
        }

        if (toDate.isBefore(fromDate, "day")) {
            message.error(
                "End date cannot be before start date."
            );
            return;
        }

        const startDate = fromDate.format("YYYY-MM-DD");
        const endDate = toDate.format("YYYY-MM-DD");

        // Check overlapping leave requests
        const hasOverlap = leaveRequests.some((leave) => {
            // Same employee only
            if (
                String(leave.employeeId) !== String(employeeId)
            ) {
                return false;
            }

            // Ignore Rejected and Cancelled requests
            const status = String(
                leave.status || ""
            ).trim().toLowerCase();

            if (
                status === "rejected" ||
                status === "cancelled"
            ) {
                return false;
            }

            // Parse existing dates safely
            const existingFrom = parseLeaveDate(leave.fromDate);
            const existingTo = parseLeaveDate(leave.toDate);

            // Ignore invalid date records
            if (!existingFrom || !existingTo) {
                return false;
            }

            // Inclusive overlap check
            return (
                !toDate.isBefore(existingFrom, "day") &&
                !fromDate.isAfter(existingTo, "day")
            );
        });

        if (hasOverlap) {
            message.error(
                "You already have a leave request for overlapping dates."
            );
            return;
        }

        const newId = Date.now();

        const newLeave = {
            id: newId,
            key: String(newId),

            employeeId: String(employeeId),
            employeeName: employeeName,

            department: employeeDepartment,

            email: employeeEmail,

            leaveType: values.leaveType,

            fromDate: startDate,
            toDate: endDate,

            days: toDate.diff(fromDate, "day") + 1,

            reason: values.reason.trim(),

            status: "Pending",

            appliedOn: dayjs().format("YYYY-MM-DD"),
        };

        try {
            // Read latest data before saving
            const latestRequests = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            const safeRequests = Array.isArray(latestRequests)
                ? latestRequests
                : [];

            const updatedRequests = [
                ...safeRequests,
                newLeave,
            ];

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(updatedRequests)
            );

            setLeaveRequests(updatedRequests);

            window.dispatchEvent(
                new Event("leaveDataUpdated")
            );

            message.success(
                "Leave request submitted successfully!"
            );

            form.resetFields();

        } catch (error) {
            console.error(
                "Leave submission error:",
                error
            );

            message.error(
                "Unable to submit leave request."
            );
        }
    };

    // My Leave Requests
    const myRequests = leaveRequests
        .filter((item) => {
            return (
                String(item.employeeId) === String(employeeId) ||
                String(item.email || "").trim().toLowerCase() ===
                    String(employeeEmail).trim().toLowerCase()
            );
        })
        .sort(
            (a, b) =>
                Number(b.id || b.key) -
                Number(a.id || a.key)
        );

    // Table columns
    const columns = [
        {
            title: "Leave Type",
            dataIndex: "leaveType",
            key: "leaveType",
        },
        {
            title: "From Date",
            dataIndex: "fromDate",
            key: "fromDate",
            render: (date) => {
                const parsed = parseLeaveDate(date);
                return parsed ? parsed.format("DD MMM YYYY") : "-";
            },
        },
        {
            title: "To Date",
            dataIndex: "toDate",
            key: "toDate",
            render: (date) => {
                const parsed = parseLeaveDate(date);
                return parsed ? parsed.format("DD MMM YYYY") : "-";
            },
        },
        {
            title: "Days",
            dataIndex: "days",
            key: "days",
        },
        {
            title: "Applied On",
            dataIndex: "appliedOn",
            key: "appliedOn",
            render: (date) => {
                const parsed = parseLeaveDate(date);
                return parsed ? parsed.format("DD MMM YYYY") : "-";
            },
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status) => (
                <Tag
                    color={
                        status === "Approved"
                            ? "success"
                            : status === "Rejected"
                                ? "error"
                                : "warning"
                    }
                >
                    {status}
                </Tag>
            ),
        },
    ];

    return (
        <div className="apply-leave-page">

            {/* Page Header */}
            <div className="apply-leave-header">
                <Title level={2}>
                    Apply Leave
                </Title>

                <Text type="secondary">
                    Submit and track your leave requests
                </Text>
            </div>

            {/* Leave Application Form */}
            <Card
                title={
                    <>
                        <CalendarOutlined /> Leave Application Form
                    </>
                }
                className="apply-leave-card"
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleApplyLeave}
                >
                    <Row gutter={16}>

                        {/* Leave Type */}
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="Leave Type"
                                name="leaveType"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select leave type",
                                    },
                                ]}
                            >
                                <Select
                                    size="large"
                                    placeholder="Select leave type"
                                    options={[
                                        {
                                            label: "Casual Leave",
                                            value: "Casual Leave",
                                        },
                                        {
                                            label: "Sick Leave",
                                            value: "Sick Leave",
                                        },
                                        {
                                            label: "Earned Leave",
                                            value: "Earned Leave",
                                        },
                                        {
                                            label: "Maternity Leave",
                                            value: "Maternity Leave",
                                        },
                                        {
                                            label: "Unpaid Leave",
                                            value: "Unpaid Leave",
                                        },
                                    ]}
                                />
                            </Form.Item>
                        </Col>

                        {/* Date Range */}
                        <Col xs={24} md={12}>
                            <Form.Item
                                label="Date Range"
                                name="dateRange"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select date range",
                                    },
                                ]}
                            >
                                <DatePicker.RangePicker
                                    size="large"
                                    style={{ width: "100%" }}
                                    format="DD-MM-YYYY"
                                    disabledDate={(current) =>
                                        current &&
                                        current < dayjs().startOf("day")
                                    }
                                />
                            </Form.Item>
                        </Col>

                        {/* Reason */}
                        <Col span={24}>
                            <Form.Item
                                label="Reason for Leave"
                                name="reason"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please enter leave reason",
                                    },
                                    {
                                        min: 10,
                                        message: "Please enter at least 10 characters",
                                    },
                                ]}
                            >
                                <TextArea
                                    rows={4}
                                    placeholder="Explain why you need leave..."
                                    maxLength={500}
                                    showCount
                                />
                            </Form.Item>
                        </Col>

                    </Row>

                    {/* Submit Button */}
                    <Button
                        type="primary"
                        htmlType="submit"
                        icon={<SendOutlined />}
                        size="large"
                        className="apply-leave-button"
                    >
                        Submit Leave Request
                    </Button>
                </Form>
            </Card>

            {/* My Leave Requests */}
            <Card
                title={
                    <>
                        <FileTextOutlined /> My Leave Requests
                    </>
                }
                className="my-leave-card"
            >
                <Table
                    columns={columns}
                    dataSource={myRequests}
                    rowKey="id"
                    pagination={{ pageSize: 5 }}
                    scroll={{ x: 750 }}
                    locale={{
                        emptyText: "No leave requests found",
                    }}
                />
            </Card>

        </div>
    );
}

export default ApplyLeave;
