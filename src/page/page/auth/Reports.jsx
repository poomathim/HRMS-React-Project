
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Card,
  Row,
  Col,
  Typography,
  Select,
  DatePicker,
  Button,
  Table,
  Tag,
  Statistic,
  Space,
  Empty,
  message,
} from "antd";

import {
  TeamOutlined,
  CalendarOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
  ReloadOutlined,
} from "@ant-design/icons";

import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { useEmployees } from "../../../context/EmployeeContext";
import "./Reports.css";

dayjs.extend(customParseFormat);

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const LEAVE_KEY = "hrms_leave_requests";
const ATTENDANCE_KEY = "hrms_attendance_data";

// Read localStorage safely
const readStorage = (key) => {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return [];
  }
};

// Parse different date formats
const parseDate = (date) => {
  if (!date) return null;

  const formats = [
    "YYYY-MM-DD",
    "DD MMM YYYY",
    "DD-MM-YYYY",
    "YYYY/MM/DD",
  ];

  const parsed = dayjs(date, formats, true);

  if (parsed.isValid()) return parsed;

  const fallback = dayjs(date);

  return fallback.isValid() ? fallback : null;
};

const formatDate = (date) => {
  const parsed = parseDate(date);
  return parsed ? parsed.format("DD MMM YYYY") : "-";
};

function Reports() {
  const { employees = [] } = useEmployees();

  const [reportType, setReportType] = useState("employees");
  const [department, setDepartment] = useState("all");
  const [status, setStatus] = useState("all");

  // Initially show all dates
  const [dateRange, setDateRange] = useState(null);

  // Keep report data in sync with localStorage.
  const [leaveRequests, setLeaveRequests] = useState(() => readStorage(LEAVE_KEY));
  const [attendanceRecords, setAttendanceRecords] = useState(() =>
    readStorage(ATTENDANCE_KEY)
  );

  const refreshReportData = useCallback(() => {
    setLeaveRequests(readStorage(LEAVE_KEY));
    setAttendanceRecords(readStorage(ATTENDANCE_KEY));
  }, []);

  useEffect(() => {
    // Refresh when another browser tab updates records or the page regains focus.
    const handleStorage = (event) => {
      if (!event.key || event.key === LEAVE_KEY || event.key === ATTENDANCE_KEY) {
        refreshReportData();
      }
    };
    const handleFocus = () => refreshReportData();

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("attendanceDataUpdated", handleFocus);
    window.addEventListener("leaveDataUpdated", handleFocus);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("attendanceDataUpdated", handleFocus);
      window.removeEventListener("leaveDataUpdated", handleFocus);
    };
  }, [refreshReportData]);

  // Normalize employee data
  const employeeData = useMemo(() => {
    return employees.map((emp, index) => ({
      key: emp.EmpId || emp.employeeId || index,
      employeeId:
        emp.EmpId || emp.employeeId || emp.empId || "-",
      employeeName:
        emp.Name || emp.name || "Employee",
      email: emp.Email || emp.email || "-",
      department:
        emp.Department || emp.department || "Not Assigned",
      position:
        emp.Position || emp.position || "Not Assigned",
      status: emp.Status || emp.status || "Active",
    }));
  }, [employees]);

  // Normalize leave records
  const normalizedLeaves = useMemo(() => {
    return leaveRequests.map((item, index) => ({
      ...item,
      key: item.id || item.key || index,
      employeeId:
        item.employeeId || item.empId || item.employeeID || "-",
      employeeName:
        item.employeeName || item.name || "Employee",
      department: item.department || "Not Assigned",
      leaveType: item.leaveType || "-",
      fromDate: item.fromDate || "-",
      toDate: item.toDate || "-",
      days: item.days || 0,
      status: item.status || "Pending",
    }));
  }, [leaveRequests]);

  // Normalize attendance records
  const normalizedAttendance = useMemo(() => {
    return attendanceRecords.map((item, index) => ({
      ...item,
      key: item.key || item.id || index,

      // Attendance.jsx uses empId
      employeeId:
        item.empId || item.employeeId || item.EmpId || "-",

      // Support records created by both admin and employee attendance pages.
      employeeName:
        item.name || item.employeeName || item.Name ||
        employeeData.find((emp) => emp.employeeId === (item.empId || item.employeeId || item.EmpId))?.employeeName ||
        "Employee",

      department:
        item.department || item.Department ||
        employeeData.find((emp) => emp.employeeId === (item.empId || item.employeeId || item.EmpId))?.department ||
        "Not Assigned",

      date:
        item.date || item.attendanceDate || "-",

      checkIn:
        item.checkIn || "-",

      checkOut:
        item.checkOut || "-",

      workingHours:
        item.workingHours || item.totalHours || "-",

      status:
        item.status || "-",
    }));
  }, [attendanceRecords, employeeData]);

  // Department filter
  const filterByDepartment = (item) => {
    if (department === "all") return true;

    return (
      String(item.department || "").toLowerCase() ===
      department.toLowerCase()
    );
  };

  // Status filter
  const filterByStatus = (item) => {
    if (status === "all") return true;

    return (
      String(item.status || "").toLowerCase() ===
      status.toLowerCase()
    );
  };

  // Date range filter
  const isWithinDateRange = (date) => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) {
      return true;
    }

    const parsed = parseDate(date);

    if (!parsed) return false;

    return (
      !parsed.isBefore(dateRange[0], "day") &&
      !parsed.isAfter(dateRange[1], "day")
    );
  };

  // Employee report
  const filteredEmployees = employeeData.filter(
    (item) =>
      filterByDepartment(item) &&
      filterByStatus(item)
  );

  // Leave report
  const filteredLeaves = normalizedLeaves.filter(
    (item) =>
      filterByDepartment(item) &&
      filterByStatus(item) &&
      isWithinDateRange(item.appliedOn || item.fromDate)
  );

  // Attendance report
  const filteredAttendance = normalizedAttendance.filter(
    (item) =>
      filterByDepartment(item) &&
      filterByStatus(item) &&
      isWithinDateRange(item.date)
  );

  // Department options
  const departmentOptions = [
    { label: "All Departments", value: "all" },
    ...Array.from(
      new Set(
        employeeData
          .map((emp) => emp.department)
          .filter(
            (value) => value && value !== "Not Assigned"
          )
      )
    ).map((value) => ({
      label: value,
      value,
    })),
  ];

  // Report data
  const reportData =
    reportType === "employees"
      ? filteredEmployees
      : reportType === "leaves"
      ? filteredLeaves
      : filteredAttendance;

  // Table columns
  const columns = useMemo(() => {
    if (reportType === "employees") {
      return [
        {
          title: "Employee ID",
          dataIndex: "employeeId",
          key: "employeeId",
        },
        {
          title: "Employee Name",
          dataIndex: "employeeName",
          key: "employeeName",
        },
        {
          title: "Email",
          dataIndex: "email",
          key: "email",
        },
        {
          title: "Department",
          dataIndex: "department",
          key: "department",
        },
        {
          title: "Position",
          dataIndex: "position",
          key: "position",
        },
        {
          title: "Status",
          dataIndex: "status",
          key: "status",
          render: (value) => (
            <Tag color={value === "Active" ? "success" : "default"}>
              {value}
            </Tag>
          ),
        },
      ];
    }

    if (reportType === "leaves") {
      return [
        {
          title: "Employee ID",
          dataIndex: "employeeId",
          key: "employeeId",
        },
        {
          title: "Employee Name",
          dataIndex: "employeeName",
          key: "employeeName",
        },
        {
          title: "Department",
          dataIndex: "department",
          key: "department",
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
          render: formatDate,
        },
        {
          title: "To Date",
          dataIndex: "toDate",
          key: "toDate",
          render: formatDate,
        },
        {
          title: "Days",
          dataIndex: "days",
          key: "days",
        },
        {
          title: "Status",
          dataIndex: "status",
          key: "status",
          render: (value) => (
            <Tag
              color={
                String(value).toLowerCase() === "approved"
                  ? "success"
                  : String(value).toLowerCase() === "rejected"
                  ? "error"
                  : "warning"
              }
            >
              {value}
            </Tag>
          ),
        },
      ];
    }

    return [
      {
        title: "Employee ID",
        dataIndex: "employeeId",
        key: "employeeId",
      },
      {
        title: "Employee Name",
        dataIndex: "employeeName",
        key: "employeeName",
      },
      {
        title: "Department",
        dataIndex: "department",
        key: "department",
      },
      {
        title: "Date",
        dataIndex: "date",
        key: "date",
        render: formatDate,
      },
      {
        title: "Check In",
        dataIndex: "checkIn",
        key: "checkIn",
      },
      {
        title: "Check Out",
        dataIndex: "checkOut",
        key: "checkOut",
      },
      {
        title: "Working Hours",
        dataIndex: "workingHours",
        key: "workingHours",
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (value) => {
          const currentStatus = String(value).toLowerCase();

          const color =
            currentStatus === "present"
              ? "success"
              : currentStatus === "absent"
              ? "error"
              : currentStatus === "late"
              ? "warning"
              : "default";

          return <Tag color={color}>{value}</Tag>;
        },
      },
    ];
  }, [reportType]);

  // Summary values
  const totalEmployees = filteredEmployees.length;
  const totalLeaves = filteredLeaves.length;

  const approvedLeaves = filteredLeaves.filter(
    (item) =>
      String(item.status).toLowerCase() === "approved"
  ).length;

  const pendingLeaves = filteredLeaves.filter(
    (item) =>
      String(item.status).toLowerCase() === "pending"
  ).length;

  const presentCount = filteredAttendance.filter(
    (item) =>
      String(item.status).toLowerCase() === "present"
  ).length;

  const absentCount = filteredAttendance.filter(
    (item) =>
      String(item.status).toLowerCase() === "absent"
  ).length;

  const lateCount = filteredAttendance.filter(
    (item) =>
      String(item.status).toLowerCase() === "late"
  ).length;

  // Export Excel
  const exportExcel = () => {
    if (!reportData.length) {
      message.warning("No report data available to export.");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(reportData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "HRMS Report"
    );

    XLSX.writeFile(
      workbook,
      `HRMS_${reportType}_Report.xlsx`
    );

    message.success("Excel report downloaded.");
  };

  // Export PDF
  const exportPDF = () => {
    if (!reportData.length) {
      message.warning("No report data available to export.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
    });

    doc.setFontSize(18);
    doc.setTextColor(7, 59, 58);
    doc.text("HRMS Report", 14, 15);

    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);

    doc.text(
      `Report Type: ${reportType.toUpperCase()}`,
      14,
      23
    );

    doc.text(
      `Generated On: ${dayjs().format("DD MMM YYYY")}`,
      14,
      29
    );

    const headers = columns.map((col) => col.title);

    const rows = reportData.map((item) =>
      columns.map((col) => {
        const value = item[col.dataIndex];

        if (value == null) return "-";

        if (col.dataIndex === "date" ||
            col.dataIndex === "fromDate" ||
            col.dataIndex === "toDate") {
          return formatDate(value);
        }

        return String(value);
      })
    );

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 35,
      styles: {
        fontSize: 8,
      },
      headStyles: {
        fillColor: [7, 59, 58],
      },
    });

    doc.save(`HRMS_${reportType}_Report.pdf`);

    message.success("PDF report downloaded.");
  };

  // Reset filters
  const resetFilters = () => {
    setDepartment("all");
    setStatus("all");
    setDateRange(null);
  };

  return (
    <div className="reports-page">

      {/* Header */}
      <div className="reports-header">
        <div>
          <Title level={2}>Reports</Title>
          <Text type="secondary">
            View, filter and export HRMS reports
          </Text>
        </div>

        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              refreshReportData();
              message.success("Report data refreshed.");
            }}
          >
            Refresh Data
          </Button>
          <Button
            icon={<FileExcelOutlined />}
            onClick={exportExcel}
          >
            Export Excel
          </Button>

          <Button
            type="primary"
            icon={<FilePdfOutlined />}
            onClick={exportPDF}
          >
            Export PDF
          </Button>
        </Space>
      </div>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} className="reports-summary">

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Employees"
              value={totalEmployees}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Leave Requests"
              value={totalLeaves}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Approved Leaves"
              value={approvedLeaves}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Pending Leaves"
              value={pendingLeaves}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>

      </Row>

      {/* Attendance Summary */}
      <Card className="reports-attendance-summary">
        <Title level={5}>Attendance Summary</Title>

        <Row gutter={[16, 16]}>
          <Col xs={12} md={8}>
            <Statistic
              title="Present"
              value={presentCount}
              valueStyle={{ color: "#0F766E" }}
            />
          </Col>

          <Col xs={12} md={8}>
            <Statistic
              title="Absent"
              value={absentCount}
              valueStyle={{ color: "#DC2626" }}
            />
          </Col>

          <Col xs={12} md={8}>
            <Statistic
              title="Late"
              value={lateCount}
              valueStyle={{ color: "#EA580C" }}
            />
          </Col>
        </Row>
      </Card>

      {/* Filters */}
      <Card className="reports-filter-card">
        <Title level={5}>Report Filters</Title>

        <Row gutter={[16, 16]} align="bottom">

          <Col xs={24} md={6}>
            <Text strong>Report Type</Text>

            <Select
              value={reportType}
              onChange={setReportType}
              style={{ width: "100%", marginTop: 8 }}
              options={[
                {
                  label: "Employee Report",
                  value: "employees",
                },
                {
                  label: "Attendance Report",
                  value: "attendance",
                },
                {
                  label: "Leave Report",
                  value: "leaves",
                },
              ]}
            />
          </Col>

          <Col xs={24} md={6}>
            <Text strong>Department</Text>

            <Select
              value={department}
              onChange={setDepartment}
              style={{ width: "100%", marginTop: 8 }}
              options={departmentOptions}
            />
          </Col>

          <Col xs={24} md={6}>
            <Text strong>Status</Text>

            <Select
              value={status}
              onChange={setStatus}
              style={{ width: "100%", marginTop: 8 }}
              options={[
                { label: "All Status", value: "all" },
                { label: "Active", value: "Active" },
                { label: "Present", value: "Present" },
                { label: "Absent", value: "Absent" },
                { label: "Late", value: "Late" },
                { label: "Pending", value: "Pending" },
                { label: "Approved", value: "Approved" },
                { label: "Rejected", value: "Rejected" },
              ]}
            />
          </Col>

          <Col xs={24} md={6}>
            <Text strong>Date Range</Text>

            <RangePicker
              value={dateRange}
              onChange={setDateRange}
              style={{
                width: "100%",
                marginTop: 8,
              }}
              format="DD-MM-YYYY"
            />
          </Col>

          <Col span={24}>
            <Button
              icon={<ReloadOutlined />}
              onClick={resetFilters}
            >
              Reset Filters
            </Button>
          </Col>

        </Row>
      </Card>

      {/* Report Table */}
      <Card className="reports-table-card">

        <div className="reports-table-header">
          <div>
            <Title level={4}>
              {reportType === "employees"
                ? "Employee Report"
                : reportType === "attendance"
                ? "Attendance Report"
                : "Leave Report"}
            </Title>

            <Text type="secondary">
              {reportData.length} records found
            </Text>
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={reportData}
          rowKey={(record) =>
            record.key ||
            record.id ||
            record.employeeId
          }
          pagination={{
            pageSize: 8,
            showSizeChanger: true,
          }}
          scroll={{ x: 1000 }}
          locale={{
            emptyText: (
              <Empty description="No report records found" />
            ),
          }}
        />

      </Card>

    </div>
  );
}

export default Reports;
