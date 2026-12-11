import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Row,
  Col,
  Typography,
  Statistic,
  Table,
  Tag,
  Button,
  Space,
  message,
  Empty,
} from "antd";
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CalendarOutlined,
  LoginOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useEmployees } from "../../../context/EmployeeContext";
import "./EmployeeAttendance.css";

dayjs.extend(customParseFormat);

const { Title, Text } = Typography;
const ATTENDANCE_KEY = "hrms_attendance_data";

const readArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("hrms_user") || "{}") || {};
  } catch {
    return {};
  }
};

const getRecordEmployeeId = (record) =>
  String(record.empId || record.employeeId || record.EmpId || "").trim();

function EmployeeAttendance() {
  const { employees = [] } = useEmployees();
  const [user] = useState(readUser);
  const [attendanceData, setAttendanceData] = useState(() =>
    readArray(ATTENDANCE_KEY)
  );

  const employee = useMemo(() => {
    const email = String(user.email || "").trim().toLowerCase();
    const id = String(user.employeeId || user.EmpId || user.empId || "").trim();

    return employees.find((item) => {
      const itemEmail = String(item.Email || item.email || "").trim().toLowerCase();
      const itemId = String(item.EmpId || item.employeeId || item.empId || "").trim();
      return (email && itemEmail === email) || (id && itemId === id);
    });
  }, [employees, user]);

  const employeeId = String(
    user.employeeId || user.EmpId || user.empId ||
    employee?.EmpId || employee?.employeeId || employee?.empId || ""
  ).trim();

  const employeeName =
    user.name || user.Name || employee?.Name || employee?.name || "Employee";

  const department =
    employee?.Department || employee?.department || user.department || "Not Assigned";

  const today = dayjs().format("YYYY-MM-DD");
  const todayRecord = attendanceData.find(
    (record) =>
      getRecordEmployeeId(record) === employeeId &&
      record.date === today
  );

  const saveAttendance = (nextRecords) => {
    try {
      localStorage.setItem(ATTENDANCE_KEY, JSON.stringify(nextRecords));
      setAttendanceData(nextRecords);
      window.dispatchEvent(new Event("attendanceDataUpdated"));
      return true;
    } catch (error) {
      console.error("Unable to save attendance:", error);
      message.error("Unable to save attendance. Please check browser storage.");
      return false;
    }
  };

  useEffect(() => {
    const refreshAttendance = (event) => {
      if (
        !event?.key ||
        event.key === ATTENDANCE_KEY
      ) {
        setAttendanceData(readArray(ATTENDANCE_KEY));
      }
    };

    window.addEventListener("storage", refreshAttendance);
    window.addEventListener("attendanceDataUpdated", refreshAttendance);

    return () => {
      window.removeEventListener("storage", refreshAttendance);
      window.removeEventListener("attendanceDataUpdated", refreshAttendance);
    };
  }, []);

  const handleCheckIn = () => {
    if (!employeeId) {
      message.error("Employee ID not found. Please log in again.");
      return;
    }

    if (todayRecord?.checkIn && todayRecord.checkIn !== "-") {
      message.warning("You have already checked in today.");
      return;
    }

    const now = dayjs();
    const checkIn = now.format("hh:mm A");
    const nextRecord = {
      key: todayRecord?.key || `${employeeId}-${today}`,
      empId: employeeId,
      employeeId,
      name: employeeName,
      department,
      date: today,
      checkIn,
      checkOut: todayRecord?.checkOut || "-",
      workingHours: todayRecord?.workingHours || "-",
      status: now.format("HH:mm") > "09:00" ? "Late" : "Present",
    };

    const nextRecords = todayRecord
      ? attendanceData.map((record) =>
          record.key === todayRecord.key ? nextRecord : record
        )
      : [...attendanceData, nextRecord];

    if (saveAttendance(nextRecords)) {
      message.success("Check-in recorded successfully!");
    }
  };

  const handleCheckOut = () => {
    if (!todayRecord?.checkIn || todayRecord.checkIn === "-") {
      message.warning("Please check in first!");
      return;
    }

    if (todayRecord.checkOut && todayRecord.checkOut !== "-") {
      message.warning("You have already checked out today.");
      return;
    }

    const now = dayjs();
    const checkInTime = dayjs(todayRecord.checkIn, "hh:mm A");
    let totalMinutes = now.diff(checkInTime, "minutes");

    if (totalMinutes < 0) totalMinutes += 24 * 60;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const updatedRecord = {
      ...todayRecord,
      checkOut: now.format("hh:mm A"),
      workingHours: `${hours} Hours ${minutes} Minutes`,
    };

    const nextRecords = attendanceData.map((record) =>
      record.key === todayRecord.key ? updatedRecord : record
    );

    if (saveAttendance(nextRecords)) {
      message.success("Check-out recorded successfully!");
    }
  };

  const myAttendance = useMemo(
    () =>
      attendanceData
        .filter((record) => getRecordEmployeeId(record) === employeeId)
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    [attendanceData, employeeId]
  );

  const presentDays = myAttendance.filter(
    (record) => record.status === "Present"
  ).length;
  const lateDays = myAttendance.filter(
    (record) => record.status === "Late"
  ).length;
  const absentDays = myAttendance.filter(
    (record) => record.status === "Absent"
  ).length;

  const columns = [
    {
      title: "Date",
      dataIndex: "date",
      key: "date",
      render: (date) => {
        const parsed = dayjs(date);
        return parsed.isValid() ? parsed.format("DD MMM YYYY") : date || "-";
      },
    },
    { title: "Check In", dataIndex: "checkIn", key: "checkIn", render: (value) => value || "-" },
    { title: "Check Out", dataIndex: "checkOut", key: "checkOut", render: (value) => value || "-" },
    { title: "Working Hours", dataIndex: "workingHours", key: "workingHours", render: (value) => value || "-" },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const color =
          status === "Present" ? "success" :
          status === "Late" ? "warning" :
          status === "Absent" ? "error" : "default";
        return <Tag color={color}>{status || "Pending"}</Tag>;
      },
    },
  ];

  return (
    <div className="employee-attendance">
      <div className="attendance-page-header">
        <div>
          <Title level={2}>My Attendance</Title>
          <Text type="secondary">
            Track your daily attendance and working hours
          </Text>
        </div>
        <Tag color="cyan">
          <CalendarOutlined /> {dayjs().format("DD MMM YYYY")}
        </Tag>
      </div>

      <Card className="checkin-card">
        <Title level={4}>Today's Attendance</Title>
        <Text type="secondary">
          Record your check-in and check-out time
        </Text>

        <Row gutter={[20, 20]} className="checkin-details">
          <Col xs={24} sm={12}>
            <div className="time-box">
              <ClockCircleOutlined />
              <Text type="secondary">Check In Time</Text>
              <Title level={3}>{todayRecord?.checkIn || "--:--"}</Title>
            </div>
          </Col>
          <Col xs={24} sm={12}>
            <div className="time-box">
              <ClockCircleOutlined />
              <Text type="secondary">Check Out Time</Text>
              <Title level={3}>{todayRecord?.checkOut || "--:--"}</Title>
            </div>
          </Col>
        </Row>

        <Space wrap>
          <Button
            type="primary"
            icon={<LoginOutlined />}
            onClick={handleCheckIn}
            disabled={!!todayRecord?.checkIn && todayRecord.checkIn !== "-"}
            className="checkin-button"
          >
            Check In
          </Button>
          <Button
            danger
            icon={<LogoutOutlined />}
            onClick={handleCheckOut}
            disabled={
              !todayRecord?.checkIn ||
              todayRecord.checkIn === "-" ||
              (!!todayRecord?.checkOut && todayRecord.checkOut !== "-")
            }
          >
            Check Out
          </Button>
        </Space>

        {todayRecord?.checkOut && todayRecord.checkOut !== "-" && (
          <div className="attendance-success">
            <CheckCircleOutlined /> Today's attendance completed!
          </div>
        )}
      </Card>

      <Row gutter={[16, 16]} className="attendance-statistics">
        <Col xs={24} sm={12} lg={8}>
          <Card className="attendance-stat-card">
            <Statistic title="Present Days" value={presentDays} prefix={<CheckCircleOutlined />} valueStyle={{ color: "#0F766E" }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="attendance-stat-card">
            <Statistic title="Absent Days" value={absentDays} valueStyle={{ color: "#DC2626" }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="attendance-stat-card">
            <Statistic title="Late Days" value={lateDays} valueStyle={{ color: "#D97706" }} />
          </Card>
        </Col>
      </Row>

      <Card title="Attendance History" className="attendance-history-card">
        <Table
          columns={columns}
          dataSource={myAttendance}
          rowKey={(record) => record.key || `${record.empId}-${record.date}`}
          pagination={{ pageSize: 5 }}
          scroll={{ x: 650 }}
          locale={{ emptyText: <Empty description="No attendance records yet" /> }}
        />
      </Card>
    </div>
  );
}

export default EmployeeAttendance;
