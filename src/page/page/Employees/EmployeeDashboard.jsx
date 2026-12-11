
import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";

import {
  Row,
  Col,
  Card,
  Typography,
  Statistic,
  Table,
  Tag,
  Progress,
  Avatar,
  Space,
  Button,
  Empty,
} from "antd";

import {
  UserOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileTextOutlined,
  ReloadOutlined,
} from "@ant-design/icons";

import { useEmployees } from "../../../context/EmployeeContext";

import "./EmployeeDashboard.css";

const { Title, Text } = Typography;

const DEFAULT_POLICY = {
  Casual: 6,
  Sick: 6,
  Earned: 12,
  Maternity: 90,
};

function readStorage(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
}

function getDate(value) {
  if (!value) return null;

  const parsed = dayjs(value);

  if (parsed.isValid()) return parsed;

  const alternate = dayjs(value, "DD MMM YYYY");

  return alternate.isValid() ? alternate : null;
}

function EmployeeDashboard() {
  const { employees = [] } = useEmployees();

  const [user] = useState(() => readStorage("hrms_user", {}));

  const [leaveRequests, setLeaveRequests] = useState(() => readStorage("hrms_leave_requests", []));
  const [attendanceData, setAttendanceData] = useState(() => readStorage("hrms_attendance_data", []));
  const [leavePolicy, setLeavePolicy] = useState(() => readStorage("hrms_leave_policy", DEFAULT_POLICY));

  const employee = employees.find(
    (item) =>
      item.Email?.toLowerCase() === user.email?.toLowerCase() ||
      item.EmpId === user.employeeId ||
      item.EmpId === user.EmpId
  );

  const employeeId =
    user.employeeId ||
    user.EmpId ||
    user.empId ||
    employee?.EmpId ||
    "";

  const employeeName =
    user.name ||
    user.Name ||
    employee?.Name ||
    "Employee";

  const employeeEmail =
    user.email ||
    employee?.Email ||
    "Not available";

  const loadDashboardData = useCallback(() => {
    setLeaveRequests(readStorage("hrms_leave_requests", []));
    setAttendanceData(readStorage("hrms_attendance_data", []));
    setLeavePolicy(readStorage("hrms_leave_policy", DEFAULT_POLICY));
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (
        !event.key ||
        [
          "hrms_leave_requests",
          "hrms_attendance_data",
          "hrms_leave_policy",
          "hrms_user",
        ].includes(event.key)
      ) {
        loadDashboardData();
      }
    };

    const handleUpdate = () => loadDashboardData();

    window.addEventListener("storage", handleStorage);
    window.addEventListener("leaveDataUpdated", handleUpdate);
    window.addEventListener("attendanceDataUpdated", handleUpdate);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("leaveDataUpdated", handleUpdate);
      window.removeEventListener("attendanceDataUpdated", handleUpdate);
    };
  }, [loadDashboardData]);

  // Logged-in employee's leave requests
  const myLeaves = leaveRequests.filter((leave) => {
    const emailMatch =
      employeeEmail !== "Not available" &&
      leave.email?.toLowerCase() === employeeEmail.toLowerCase();

    const idMatch =
      employeeId &&
      leave.employeeId === employeeId;

    return emailMatch || idMatch;
  });

  // Logged-in employee's attendance records
  const myAttendance = attendanceData.filter((record) => {
    return (
      record.empId === employeeId ||
      record.employeeId === employeeId ||
      record.EmpId === employeeId
    );
  });

  // Current month attendance
  const currentMonthAttendance = myAttendance.filter((record) => {
    const recordDate = getDate(record.date);

    return (
      recordDate &&
      recordDate.format("YYYY-MM") === dayjs().format("YYYY-MM")
    );
  });

  const presentDays = currentMonthAttendance.filter(
    (record) => record.status?.toLowerCase() === "present"
  ).length;

  const absentDays = currentMonthAttendance.filter(
    (record) => record.status?.toLowerCase() === "absent"
  ).length;

  const lateDays = currentMonthAttendance.filter(
    (record) => record.status?.toLowerCase() === "late"
  ).length;

  const totalAttendanceDays = currentMonthAttendance.length;

  const attendancePercentage =
    totalAttendanceDays > 0
      ? Math.round((presentDays / totalAttendanceDays) * 100)
      : 0;

  // Leave statistics
  const pendingLeaves = myLeaves.filter(
    (leave) => leave.status?.toLowerCase() === "pending"
  ).length;

  const approvedLeaves = myLeaves.filter(
    (leave) => leave.status?.toLowerCase() === "approved"
  ).length;

  const rejectedLeaves = myLeaves.filter(
    (leave) => leave.status?.toLowerCase() === "rejected"
  ).length;

  // Calculate total leave balance
  const totalAllocatedLeaves = Object.values(leavePolicy).reduce(
    (total, value) => total + (Number(value) || 0),
    0
  );

  const approvedLeaveDays = myLeaves
    .filter(
      (leave) =>
        leave.status?.toLowerCase() === "approved" &&
        !leave.leaveType?.toLowerCase().includes("unpaid")
    )
    .reduce((total, leave) => {
      return total + (Number(leave.days) || 0);
    }, 0);

  const leaveBalance = Math.max(
    0,
    totalAllocatedLeaves - approvedLeaveDays
  );

  // Recent leave requests
  const recentLeaves = [...myLeaves]
    .sort((a, b) => {
      const dateA = getDate(a.appliedOn);
      const dateB = getDate(b.appliedOn);

      return (dateB?.valueOf() || 0) - (dateA?.valueOf() || 0);
    })
    .slice(0, 5);

  const columns = [
    {
      title: "Leave Type",
      dataIndex: "leaveType",
      key: "leaveType",
    },
    {
      title: "From",
      dataIndex: "fromDate",
      key: "fromDate",
      render: (date) =>
        getDate(date)?.format("DD MMM YYYY") || date || "-",
    },
    {
      title: "To",
      dataIndex: "toDate",
      key: "toDate",
      render: (date) =>
        getDate(date)?.format("DD MMM YYYY") || date || "-",
    },
    {
      title: "Days",
      dataIndex: "days",
      key: "days",
      render: (days) => days || "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const value = status?.toLowerCase();

        let color = "default";

        if (value === "approved") color = "success";
        if (value === "rejected") color = "error";
        if (value === "pending") color = "warning";

        return <Tag color={color}>{status || "Pending"}</Tag>;
      },
    },
  ];

  return (
    <div className="employee-dashboard">

      {/* Welcome Section */}
      <div className="employee-welcome">
        <div>
          <Text className="welcome-label">EMPLOYEE PORTAL</Text>

          <Title level={2}>
            Welcome, {employeeName}!
          </Title>

          <Text type="secondary">
            Here's an overview of your work activities.
          </Text>
        </div>

        <Avatar
          size={64}
          src={employee?.photo || user.photo}
          icon={<UserOutlined />}
          className="employee-avatar"
        />
      </div>

      {/* Statistics */}
      <Row gutter={[16, 16]} className="employee-stats">

        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Present Days"
              value={presentDays}
              prefix={<CheckCircleOutlined />}
              suffix={`/ ${totalAttendanceDays}`}
              valueStyle={{ color: "#0F766E" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Leave Balance"
              value={leaveBalance}
              prefix={<CalendarOutlined />}
              suffix="Days"
              valueStyle={{ color: "#2563EB" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Pending Requests"
              value={pendingLeaves}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: "#D97706" }}
            />
          </Card>
        </Col>

      </Row>

      {/* Attendance and Profile */}
      <Row gutter={[16, 16]} className="employee-details">

        <Col xs={24} lg={14}>
          <Card
            title={
              <Space>
                <CalendarOutlined />
                Attendance Overview
              </Space>
            }
            className="employee-card"
          >
            <div className="attendance-progress">
              <div>
                <Text strong>Monthly Attendance</Text>
                <Title level={3}>{attendancePercentage}%</Title>
              </div>

              <Progress
                type="circle"
                percent={attendancePercentage}
                strokeColor="#0F766E"
                size={110}
              />
            </div>

            <Row gutter={[12, 12]} className="attendance-info">
              <Col span={8}>
                <Text type="secondary">Present</Text>
                <Title level={4}>{presentDays}</Title>
              </Col>

              <Col span={8}>
                <Text type="secondary">Absent</Text>
                <Title level={4}>{absentDays}</Title>
              </Col>

              <Col span={8}>
                <Text type="secondary">Late</Text>
                <Title level={4}>{lateDays}</Title>
              </Col>
            </Row>

            {totalAttendanceDays === 0 && (
              <Text type="secondary">
                No attendance records available for this month.
              </Text>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <UserOutlined />
                My Information
              </Space>
            }
            className="employee-card"
          >
            <div className="profile-info">
              <Text type="secondary">Employee Name</Text>
              <Text strong>{employeeName}</Text>
            </div>

            <div className="profile-info">
              <Text type="secondary">Employee ID</Text>
              <Text strong>{employeeId || "Not assigned"}</Text>
            </div>

            <div className="profile-info">
              <Text type="secondary">Email</Text>
              <Text strong>{employeeEmail}</Text>
            </div>

            <div className="profile-info">
              <Text type="secondary">Department</Text>
              <Text strong>
                {employee?.Department || user.department || "Not assigned"}
              </Text>
            </div>

            <div className="profile-info">
              <Text type="secondary">Role</Text>
              <Tag color="cyan">Employee</Tag>
            </div>
          </Card>
        </Col>

      </Row>

      {/* Leave Summary */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Total Leave Requests"
              value={myLeaves.length}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Approved Requests"
              value={approvedLeaves}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: "#16A34A" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card className="employee-stat-card">
            <Statistic
              title="Rejected Requests"
              value={rejectedLeaves}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: "#DC2626" }}
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Leave Requests */}
      <Card
        title={
          <Space>
            <FileTextOutlined />
            Recent Leave Requests
          </Space>
        }
        extra={
          <Button
            type="text"
            icon={<ReloadOutlined />}
            onClick={loadDashboardData}
          >
            Refresh
          </Button>
        }
        className="employee-card leave-table-card"
      >
        <Table
          columns={columns}
          dataSource={recentLeaves}
          rowKey={(record) => record.key || record.id}
          pagination={false}
          scroll={{ x: 650 }}
          locale={{
            emptyText: (
              <Empty description="No leave requests found" />
            ),
          }}
        />
      </Card>

    </div>
  );
}

export default EmployeeDashboard;
