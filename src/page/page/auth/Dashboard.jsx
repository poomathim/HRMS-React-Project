
import { useEffect, useState } from "react";
import dayjs from "dayjs";
import isBetween from "dayjs/plugin/isBetween";


import {
    Card,
    Row,
    Col,
    Statistic,
    Table,
    Tag,
    Avatar,
    Typography,
    Space,
    Empty,
    Progress
} from "antd";

import {
    TeamOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    ClockCircleOutlined,
    CoffeeOutlined,
    UserOutlined,
    CalendarOutlined
} from "@ant-design/icons";

import { useTheme } from "../../../context/ThemeContext";
import { useEmployees } from "../../../context/EmployeeContext";

dayjs.extend(isBetween);

const { Title, Text } = Typography;

const readStoredArray = (key) => {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
};

function Dashboard() {

    const { mode, selectedTheme } = useTheme();
    const { employees = [] } = useEmployees();

    const isDark = mode === "dark";

    // Current Date
    const today = dayjs().format("YYYY-MM-DD");

    // Attendance Data
    const [attendanceData, setAttendanceData] = useState(() =>
        readStoredArray("hrms_attendance_data")
    );

    // Leave Data
    const [leaveData, setLeaveData] = useState(() =>
        readStoredArray("hrms_leave_data")
    );

    // Refresh dashboard data when component mounts
    useEffect(() => {

        const loadDashboardData = () => {

            try {
                const attendance = readStoredArray("hrms_attendance_data");
                const leaves = readStoredArray("hrms_leave_data");

                setAttendanceData(attendance);
                setLeaveData(leaves);

            } catch (error) {
                console.error("Dashboard data loading error:", error);
            }
        };

        // Listen for changes from other browser tabs
        window.addEventListener("storage", loadDashboardData);

        return () => {
            window.removeEventListener("storage", loadDashboardData);
        };

    }, []);

    // Theme Colors
    const colors = {
        background: isDark ? "#111827" : selectedTheme.light,
        card: isDark ? "#1F2937" : "#FFFFFF",
        text: isDark ? "#F9FAFB" : "#073B3A",
        secondary: isDark ? "#D1D5DB" : "#64748B",
        border: isDark ? "#374151" : "#E5E7EB",
        primary: selectedTheme.primary,
        trail: isDark ? "#374151" : "#E5E7EB"
    };

    const cardStyles = {
        background: colors.card,
        borderColor: colors.border,
        borderRadius: 12
    };

    // Today's Attendance
    const todayAttendance = attendanceData.filter(
        (record) => record.date === today
    );

    // Attendance Counts
    const presentCount = todayAttendance.filter(
        (record) => record.status === "Present"
    ).length;

    const absentCount = todayAttendance.filter(
        (record) => record.status === "Absent"
    ).length;

    const lateCount = todayAttendance.filter(
        (record) => record.status === "Late"
    ).length;

    // Pending Leave Requests
    const pendingLeaves = leaveData.filter(
        (leave) =>
            String(leave.status || "").toLowerCase() === "pending"
    );

    // Approved Leaves Today
    const approvedLeavesToday = leaveData.filter((leave) => {

        const status = String(leave.status || "").toLowerCase();

        const fromDate =
            leave.fromDate ||
            leave.startDate ||
            leave.start_date;

        const toDate =
            leave.toDate ||
            leave.endDate ||
            leave.end_date ||
            fromDate;

        if (!fromDate) return false;

        return (
            status === "approved" &&
            dayjs(today).isBetween(
                dayjs(fromDate).startOf("day"),
                dayjs(toDate).endOf("day"),
                null,
                "[]"
            )
        );
    });

    // Active Employees
    const activeEmployees = employees.filter(
        (employee) =>
            String(employee.Status || "Active").toLowerCase() === "active"
    );

    // Attendance Percentage
    const attendancePercentage = employees.length > 0
        ? Math.round(
            ((presentCount + lateCount) / employees.length) * 100
        )
        : 0;

    // Department Count
    const departmentCount = new Set(
        employees.map((employee) => employee.Department).filter(Boolean)
    ).size;

    // Recent Employees
    const recentEmployees = [...employees].slice(-5).reverse();

    // Recent Attendance
    const recentAttendance = [...attendanceData]
        .sort((a, b) => dayjs(b.date).valueOf() - dayjs(a.date).valueOf())
        .slice(0, 5);

    // Employee Table Columns
    const employeeColumns = [
        {
            title: "Employee",
            dataIndex: "Name",
            key: "Name",
            render: (name, record) => (
                <Space>
                    <Avatar
                        src={record.photo || undefined}
                        icon={<UserOutlined />}
                        style={{ backgroundColor: colors.primary }}
                    />
                    <Text strong style={{ color: colors.text }}>
                        {name}
                    </Text>
                </Space>
            )
        },
        {
            title: "Employee ID",
            dataIndex: "EmpId",
            key: "EmpId"
        },
        {
            title: "Department",
            dataIndex: "Department",
            key: "Department"
        },
        {
            title: "Position",
            dataIndex: "Position",
            key: "Position"
        },
        {
            title: "Status",
            dataIndex: "Status",
            key: "Status",
            render: (status) => (
                <Tag color={status === "Active" ? "success" : "error"}>
                    {status || "Active"}
                </Tag>
            )
        }
    ];

    // Attendance Table Columns
    const attendanceColumns = [
        {
            title: "Employee ID",
            dataIndex: "empId",
            key: "empId"
        },
        {
            title: "Employee Name",
            dataIndex: "name",
            key: "name"
        },
        {
            title: "Date",
            dataIndex: "date",
            key: "date",
            render: (date) => dayjs(date).format("DD-MM-YYYY")
        },
        {
            title: "Check In",
            dataIndex: "checkIn",
            key: "checkIn"
        },
        {
            title: "Check Out",
            dataIndex: "checkOut",
            key: "checkOut"
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status) => {

                const statusColors = {
                    Present: "success",
                    Absent: "error",
                    Late: "warning"
                };

                return (
                    <Tag color={statusColors[status] || "default"}>
                        {status}
                    </Tag>
                );
            }
        }
    ];

    return (
        <div
            className="admin-dashboard"
            style={{
                minHeight: "100vh",
                padding: 24,
                background: colors.background,
                color: colors.text
            }}
        >

            <style>
                {`
                    .admin-dashboard .ant-card {
                        background: ${colors.card};
                        border-color: ${colors.border};
                    }

                    .admin-dashboard .ant-card-head {
                        border-bottom-color: ${colors.border};
                    }

                    .admin-dashboard .ant-card-head-title {
                        color: ${colors.text};
                    }

                    .admin-dashboard .ant-statistic-title {
                        color: ${colors.secondary};
                    }

                    .admin-dashboard .ant-statistic-content {
                        color: ${colors.text};
                    }

                    .admin-dashboard .ant-table,
                    .admin-dashboard .ant-table-container,
                    .admin-dashboard .ant-table-thead > tr > th,
                    .admin-dashboard .ant-table-tbody > tr > td {
                        background: ${colors.card};
                        color: ${colors.text};
                        border-color: ${colors.border};
                    }

                    .admin-dashboard .ant-table-thead > tr > th {
                        background: ${isDark ? "#273449" : selectedTheme.light} !important;
                        color: ${colors.text} !important;
                    }

                    .admin-dashboard .ant-table-tbody > tr:hover > td {
                        background: ${isDark ? "#374151" : "#F8FAFC"} !important;
                    }

                    .admin-dashboard .ant-pagination,
                    .admin-dashboard .ant-pagination-item a {
                        color: ${colors.text};
                    }

                    .admin-dashboard .ant-empty-description {
                        color: ${colors.secondary};
                    }

                    .admin-dashboard .dashboard-stat-card {
                        transition: transform 0.2s ease, box-shadow 0.2s ease;
                    }

                    .admin-dashboard .dashboard-stat-card:hover {
                        transform: translateY(-3px);
                        box-shadow: 0 6px 18px rgba(0,0,0,0.08);
                    }
                `}
            </style>

            {/* Heading */}
            <div style={{ marginBottom: 24 }}>

                <Title
                    level={3}
                    style={{
                        color: colors.text,
                        marginBottom: 5
                    }}
                >
                    Welcome back!
                </Title>

                <Text style={{ color: colors.secondary }}>
                    Here's your organization overview for today.
                </Text>

                <div style={{ marginTop: 8 }}>
                    <Text style={{ color: colors.secondary }}>
                        <CalendarOutlined /> {dayjs().format("dddd, DD MMMM YYYY")}
                    </Text>
                </div>

            </div>

            {/* Statistics Cards */}
            <Row gutter={[16, 16]}>

                <Col xs={24} sm={12} xl={4}>
                    <Card className="dashboard-stat-card" style={cardStyles}>
                        <Statistic
                            title="Total Employees"
                            value={employees.length}
                            prefix={<TeamOutlined />}
                            valueStyle={{ color: colors.primary }}
                        />
                        <Text style={{ color: colors.secondary }}>
                            {activeEmployees.length} Active Employees
                        </Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} xl={5}>
                    <Card className="dashboard-stat-card" style={cardStyles}>
                        <Statistic
                            title="Present Today"
                            value={presentCount}
                            prefix={<CheckCircleOutlined />}
                            valueStyle={{ color: "#16A34A" }}
                        />
                        <Text style={{ color: colors.secondary }}>
                            Today's attendance
                        </Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} xl={5}>
                    <Card className="dashboard-stat-card" style={cardStyles}>
                        <Statistic
                            title="Absent Today"
                            value={absentCount}
                            prefix={<CloseCircleOutlined />}
                            valueStyle={{ color: "#DC2626" }}
                        />
                        <Text style={{ color: colors.secondary }}>
                            Today's attendance
                        </Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} xl={5}>
                    <Card className="dashboard-stat-card" style={cardStyles}>
                        <Statistic
                            title="Late Today"
                            value={lateCount}
                            prefix={<ClockCircleOutlined />}
                            valueStyle={{ color: "#EA580C" }}
                        />
                        <Text style={{ color: colors.secondary }}>
                            Late check-ins
                        </Text>
                    </Card>
                </Col>

                <Col xs={24} sm={12} xl={5}>
                    <Card className="dashboard-stat-card" style={cardStyles}>
                        <Statistic
                            title="Pending Leaves"
                            value={pendingLeaves.length}
                            prefix={<CoffeeOutlined />}
                            valueStyle={{ color: "#D97706" }}
                        />
                        <Text style={{ color: colors.secondary }}>
                            Awaiting approval
                        </Text>
                    </Card>
                </Col>

            </Row>

            {/* Organization Overview */}
            <Row gutter={[16, 16]} style={{ marginTop: 20 }}>

                <Col xs={24} lg={12}>
                    <Card
                        title="Attendance Overview"
                        style={cardStyles}
                    >

                        <Row gutter={[16, 16]} align="middle">

                            <Col xs={24} sm={10}>
                                <div style={{ textAlign: "center" }}>
                                    <Statistic
                                        value={attendancePercentage}
                                        suffix="%"
                                        valueStyle={{
                                            color: colors.primary,
                                            fontSize: 32
                                        }}
                                    />

                                    <Progress
                                        percent={attendancePercentage}
                                        showInfo={false}
                                        strokeColor={colors.primary}
                                        trailColor={colors.trail}
                                    />

                                    <Text style={{ color: colors.secondary }}>
                                        Today's attendance rate
                                    </Text>
                                </div>
                            </Col>

                            <Col xs={24} sm={14}>

                                <Space
                                    direction="vertical"
                                    size="large"
                                    style={{ width: "100%" }}
                                >

                                    <div>
                                        <Text style={{ color: colors.secondary }}>
                                            Present
                                        </Text>
                                        <Title level={4} style={{ color: "#16A34A", margin: 0 }}>
                                            {presentCount}
                                        </Title>
                                    </div>

                                    <div>
                                        <Text style={{ color: colors.secondary }}>
                                            Absent
                                        </Text>
                                        <Title level={4} style={{ color: "#DC2626", margin: 0 }}>
                                            {absentCount}
                                        </Title>
                                    </div>

                                    <div>
                                        <Text style={{ color: colors.secondary }}>
                                            Late
                                        </Text>
                                        <Title level={4} style={{ color: "#EA580C", margin: 0 }}>
                                            {lateCount}
                                        </Title>
                                    </div>

                                </Space>

                            </Col>

                        </Row>

                        {todayAttendance.length === 0 && (
                            <Text
                                type="secondary"
                                style={{ display: "block", marginTop: 16 }}
                            >
                                No attendance records have been added for today.
                            </Text>
                        )}

                    </Card>
                </Col>

                <Col xs={24} lg={12}>
                    <Card
                        title="Organization Overview"
                        style={cardStyles}
                    >

                        <Row gutter={[16, 24]}>

                            <Col span={12}>
                                <Statistic
                                    title="Total Departments"
                                    value={departmentCount}
                                    prefix={<TeamOutlined />}
                                    valueStyle={{ color: colors.primary }}
                                />
                            </Col>

                            <Col span={12}>
                                <Statistic
                                    title="Approved Leaves Today"
                                    value={approvedLeavesToday.length}
                                    prefix={<CheckCircleOutlined />}
                                    valueStyle={{ color: "#16A34A" }}
                                />
                            </Col>

                            <Col span={12}>
                                <Statistic
                                    title="Active Employees"
                                    value={activeEmployees.length}
                                    prefix={<UserOutlined />}
                                    valueStyle={{ color: colors.primary }}
                                />
                            </Col>

                            <Col span={12}>
                                <Statistic
                                    title="Pending Requests"
                                    value={pendingLeaves.length}
                                    prefix={<ClockCircleOutlined />}
                                    valueStyle={{ color: "#D97706" }}
                                />
                            </Col>

                        </Row>

                    </Card>
                </Col>

            </Row>

            {/* Recent Employees */}
            <Card
                title="Recent Employees"
                style={{
                    ...cardStyles,
                    marginTop: 20
                }}
            >

                <Table
                    columns={employeeColumns}
                    dataSource={recentEmployees}
                    rowKey="EmpId"
                    pagination={false}
                    scroll={{ x: 700 }}
                    locale={{
                        emptyText: <Empty description="No employees found" />
                    }}
                />

            </Card>

            {/* Recent Attendance */}
            <Card
                title="Recent Attendance Records"
                style={{
                    ...cardStyles,
                    marginTop: 20
                }}
            >

                <Table
                    columns={attendanceColumns}
                    dataSource={recentAttendance}
                    rowKey="key"
                    pagination={false}
                    scroll={{ x: 800 }}
                    locale={{
                        emptyText: <Empty description="No attendance records found" />
                    }}
                />

            </Card>

        </div>
    );
}

export default Dashboard;
 