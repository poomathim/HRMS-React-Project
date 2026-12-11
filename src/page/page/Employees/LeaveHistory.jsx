
import { useCallback, useEffect, useState } from "react";
import {
  Card,
  Table,
  Tag,
  Typography,
  Row,
  Col,
  Statistic,
  Empty,
  Button,
  Space,
} from "antd";

import {
  CalendarOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
} from "@ant-design/icons";

import "./LeaveHistory.css";

const { Title, Text } = Typography;

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("hrms_user")) || {};
  } catch {
    return {};
  }
}

function LeaveHistory() {
  const [user] = useState(readUser);
  const [leaveRequests, setLeaveRequests] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("hrms_leave_requests") || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter((request) => {
        const emailMatch = user.email &&
          request.email?.toLowerCase() === user.email.toLowerCase();
        const employeeId = user.employeeId || user.EmpId || user.empId;
        const idMatch = employeeId && request.employeeId === employeeId;
        return emailMatch || idMatch;
      });
    } catch {
      return [];
    }
  });

  const loadLeaveRequests = useCallback(() => {
    try {
      const allRequests =
        JSON.parse(
          localStorage.getItem("hrms_leave_requests")
        ) || [];

      const employeeRequests = allRequests.filter((request) => {
        const emailMatch =
          user.email &&
          request.email?.toLowerCase() === user.email.toLowerCase();

        const employeeId =
          user.employeeId || user.EmpId || user.empId;

        const idMatch =
          employeeId &&
          request.employeeId === employeeId;

        return emailMatch || idMatch;
      });

      setLeaveRequests(employeeRequests);
    } catch (error) {
      console.error("Error loading leave requests:", error);
      setLeaveRequests([]);
    }
  }, [user.email, user.employeeId, user.EmpId, user.empId]);

  useEffect(() => {
    // Refresh when another tab updates localStorage
    const handleStorageChange = (event) => {
      if (
        event.key === "hrms_leave_requests" ||
        event.key === "hrms_user"
      ) {
        loadLeaveRequests();
      }
    };

    // Refresh when Admin updates leave status in the same tab
    const handleLeaveUpdate = () => {
      loadLeaveRequests();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("leaveDataUpdated", handleLeaveUpdate);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("leaveDataUpdated", handleLeaveUpdate);
    };
  }, [loadLeaveRequests]);

  const getCount = (status) =>
    leaveRequests.filter(
      (leave) =>
        leave.status?.toLowerCase() === status.toLowerCase()
    ).length;

  const columns = [
    {
      title: "S.No",
      key: "sno",
      width: 70,
      render: (_, __, index) => index + 1,
    },
    {
      title: "Leave Type",
      dataIndex: "leaveType",
      key: "leaveType",
    },
    {
      title: "From Date",
      dataIndex: "fromDate",
      key: "fromDate",
    },
    {
      title: "To Date",
      dataIndex: "toDate",
      key: "toDate",
    },
    {
      title: "Days",
      dataIndex: "days",
      key: "days",
      width: 80,
      render: (days) => days || "-",
    },
    {
      title: "Reason",
      dataIndex: "reason",
      key: "reason",
      ellipsis: true,
    },
    {
      title: "Applied On",
      dataIndex: "appliedOn",
      key: "appliedOn",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const normalizedStatus = status?.toLowerCase();

        let color = "default";

        if (normalizedStatus === "approved") color = "success";
        if (normalizedStatus === "rejected") color = "error";
        if (normalizedStatus === "pending") color = "warning";

        return (
          <Tag color={color}>
            {status || "Pending"}
          </Tag>
        );
      },
    },
  ];

  return (
    <div className="leave-history-page">
      <div className="leave-history-header">
        <div>
          <Title level={3}>Leave History</Title>
          <Text type="secondary">
            View all your leave requests and their current status.
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={loadLeaveRequests}
        >
          Refresh
        </Button>
      </div>

      <Row gutter={[16, 16]} className="leave-history-stats">
        <Col xs={12} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Requests"
              value={leaveRequests.length}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Pending"
              value={getCount("Pending")}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: "#d48806" }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Approved"
              value={getCount("Approved")}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: "#16a34a" }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Rejected"
              value={getCount("Rejected")}
              prefix={<CloseCircleOutlined />}
              valueStyle={{ color: "#dc2626" }}
            />
          </Card>
        </Col>
      </Row>

      <Card className="leave-history-table-card">
        <Space direction="vertical" size={4}>
          <Title level={4}>My Leave Requests</Title>
          <Text type="secondary">
            Your submitted leave application details.
          </Text>
        </Space>

        <Table
          className="leave-history-table"
          columns={columns}
          dataSource={leaveRequests}
          rowKey={(record) => record.key || record.id}
          pagination={{ pageSize: 5 }}
          scroll={{ x: 1000 }}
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

export default LeaveHistory;
