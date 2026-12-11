import React from "react";

import dayjs from "dayjs";

import {
    Typography,
    Card,
    Row,
    Col,
    Statistic,
    Table,
    Tag,
    Input,
    Select,
    DatePicker,
    Button,
    Modal,
    Form,
    TimePicker,
    message,
    Popconfirm,
    Progress,
    Space
} from "antd";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import {
    TeamOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    ClockCircleOutlined,
    ReloadOutlined,
    PlusOutlined,
    SearchOutlined,
    EditOutlined,
    DownloadOutlined,
    CalendarOutlined
} from "@ant-design/icons";

import { useEmployees } from "../../../context/EmployeeContext";

const { Title, Text } = Typography;

function Attendance() {

    const { employees } = useEmployees();

    const [form] = Form.useForm();
    const [editForm] = Form.useForm();

    // Filter States
    const [searchText, setSearchText] = React.useState("");
    const [selectedDepartment, setSelectedDepartment] = React.useState("All");
    const [selectedDate, setSelectedDate] = React.useState(null);
    const [selectedStatus, setSelectedStatus] = React.useState("All");

    // Modal States
    const [isModalOpen, setIsModalOpen] = React.useState(false);
    const [editModalOpen, setEditModalOpen] = React.useState(false);
    const [editRecord, setEditRecord] = React.useState(null);

    // Attendance Data from localStorage
    const [attendanceData, setAttendanceData] = React.useState(() => {

        try {
            const savedAttendance = localStorage.getItem("hrms_attendance_data");

            if (savedAttendance) {
                return JSON.parse(savedAttendance);
            }

        } catch (error) {
            console.error("Error loading attendance:", error);
        }

        return [
            {
                key: "1",
                empId: "E001",
                name: "John Doe",
                department: "IT",
                date: "2023-06-01",
                checkIn: "09:00 AM",
                checkOut: "05:00 PM",
                workingHours: "8 Hours 0 Minutes",
                status: "Present"
            },
            {
                key: "2",
                empId: "E002",
                name: "Jane Smith",
                department: "HR",
                date: "2023-06-01",
                checkIn: "08:45 AM",
                checkOut: "05:15 PM",
                workingHours: "8 Hours 30 Minutes",
                status: "Present"
            },
            {
                key: "3",
                empId: "E003",
                name: "Michael Johnson",
                department: "Finance",
                date: "2023-06-01",
                checkIn: "-",
                checkOut: "-",
                workingHours: "-",
                status: "Absent"
            }
        ];
    });

    // Save Attendance Data
    React.useEffect(() => {
        localStorage.setItem(
            "hrms_attendance_data",
            JSON.stringify(attendanceData)
        );
        window.dispatchEvent(new Event("attendanceDataUpdated"));
    }, [attendanceData]);

    React.useEffect(() => {
        const handleStorage = (event) => {
            if (!event.key || event.key === "hrms_attendance_data") {
                try {
                    const saved = JSON.parse(
                        localStorage.getItem("hrms_attendance_data") || "[]"
                    );
                    setAttendanceData(Array.isArray(saved) ? saved : []);
                } catch {
                    setAttendanceData([]);
                }
            }
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    // Employee Dropdown from EmployeeContext
    const employeeOptions = employees.map((employee) => ({
        value: employee.EmpId,
        label: `${employee.EmpId} - ${employee.Name}`
    }));

    // Department Dropdown
    const departmentOptions = [
        { value: "All", label: "All Departments" },
        ...Array.from(
            new Set(employees.map((employee) => employee.Department))
        ).filter(Boolean).map((department) => ({
            value: department,
            label: department
        }))
    ];

    // Calculate Working Hours
    const calculateWorkingHours = (checkIn, checkOut) => {

        let totalMinutes = checkOut.diff(checkIn, "minutes");

        if (totalMinutes < 0) {
            totalMinutes += 24 * 60;
        }

        if (totalMinutes === 0) {
            return null;
        }

        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;

        return `${hours} Hours ${minutes} Minutes`;
    };

    // Calculate Status
    const calculateStatus = (checkIn) => {
        return checkIn.format("HH:mm") > "09:00"
            ? "Late"
            : "Present";
    };

    // Add Attendance
    const handleAddAttendance = (values) => {

        const selectedEmployee = employees.find(
            (emp) => emp.EmpId === values.empId
        );

        if (!selectedEmployee) {
            message.error("Employee not found");
            return;
        }

        const attendanceDate = values.date.format("YYYY-MM-DD");

        const duplicateRecord = attendanceData.some(
            (record) =>
                record.empId === values.empId &&
                record.date === attendanceDate
        );

        if (duplicateRecord) {
            message.error(
                "Attendance already exists for this employee on this date"
            );
            return;
        }

        const workingHours = calculateWorkingHours(
            values.checkIn,
            values.checkOut
        );

        if (!workingHours) {
            message.error(
                "Check-out time must be different from check-in time"
            );
            return;
        }

        const newAttendance = {
            key: Date.now().toString(),
            empId: selectedEmployee.EmpId,
            name: selectedEmployee.Name,
            department: selectedEmployee.Department,
            date: attendanceDate,
            checkIn: values.checkIn.format("hh:mm A"),
            checkOut: values.checkOut.format("hh:mm A"),
            workingHours,
            status: calculateStatus(values.checkIn)
        };

        setAttendanceData((prevData) => [
            ...prevData,
            newAttendance
        ]);

        message.success("Attendance added successfully!");

        form.resetFields();
        setIsModalOpen(false);
    };

    // Edit Attendance
    const handleEdit = (record) => {

        setEditRecord(record);

        editForm.setFieldsValue({
            checkIn: record.checkIn !== "-"
                ? dayjs(record.checkIn, "hh:mm A")
                : null,

            checkOut: record.checkOut !== "-"
                ? dayjs(record.checkOut, "hh:mm A")
                : null
        });

        setEditModalOpen(true);
    };

    // Update Attendance
    const handleUpdateAttendance = (values) => {

        if (!editRecord) return;

        const workingHours = calculateWorkingHours(
            values.checkIn,
            values.checkOut
        );

        if (!workingHours) {
            message.error(
                "Check-out time must be different from check-in time"
            );
            return;
        }

        const updatedRecord = {
            ...editRecord,
            checkIn: values.checkIn.format("hh:mm A"),
            checkOut: values.checkOut.format("hh:mm A"),
            workingHours,
            status: calculateStatus(values.checkIn)
        };

        setAttendanceData((prevData) =>
            prevData.map((record) =>
                record.key === editRecord.key
                    ? updatedRecord
                    : record
            )
        );

        message.success("Attendance updated successfully!");

        editForm.resetFields();
        setEditModalOpen(false);
        setEditRecord(null);
    };

    // Cancel Edit
    const handleEditCancel = () => {
        setEditModalOpen(false);
        setEditRecord(null);
        editForm.resetFields();
    };

    // Delete Attendance
    const handleDeleteAttendance = (key) => {

        setAttendanceData((prevData) =>
            prevData.filter((record) => record.key !== key)
        );

        message.success("Attendance deleted successfully!");
    };

    // Reset Filters
    const handleReset = () => {
        setSearchText("");
        setSelectedDepartment("All");
        setSelectedDate(null);
        setSelectedStatus("All");
    };

    // Filter Data
    const filteredData = attendanceData.filter((employee) => {

        const matchesSearch =
            employee.name.toLowerCase().includes(searchText.toLowerCase()) ||
            employee.empId.toLowerCase().includes(searchText.toLowerCase());

        const matchesDepartment =
            selectedDepartment === "All" ||
            employee.department === selectedDepartment;

        const matchesDate =
            !selectedDate ||
            employee.date === selectedDate.format("YYYY-MM-DD");

        const matchesStatus =
            selectedStatus === "All" ||
            employee.status === selectedStatus;

        return (
            matchesSearch &&
            matchesDepartment &&
            matchesDate &&
            matchesStatus
        );
    });

    // Dashboard Counts
    const totalEmployees = new Set(
        attendanceData.map((employee) => employee.empId)
    ).size;

    const presentEmployees = attendanceData.filter(
        (employee) => employee.status === "Present"
    ).length;

    const absentEmployees = attendanceData.filter(
        (employee) => employee.status === "Absent"
    ).length;

    const lateEmployees = attendanceData.filter(
        (employee) => employee.status === "Late"
    ).length;

    const attendancePercentage = totalEmployees > 0
        ? Math.round(
            ((presentEmployees + lateEmployees) / totalEmployees) * 100
        )
        : 0;

    // Export Excel
    const handleExportExcel = () => {

        if (filteredData.length === 0) {
            message.warning("No attendance records to export");
            return;
        }

        const excelData = filteredData.map((record) => ({
            "Employee ID": record.empId,
            "Employee Name": record.name,
            "Department": record.department,
            "Date": record.date,
            "Check-In Time": record.checkIn,
            "Check-Out Time": record.checkOut,
            "Working Hours": record.workingHours,
            "Status": record.status
        }));

        const worksheet = XLSX.utils.json_to_sheet(excelData);
        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            worksheet,
            "Attendance"
        );

        XLSX.writeFile(workbook, "Attendance_Report.xlsx");

        message.success("Excel file downloaded successfully!");
    };

    // Export PDF
    const handleExportPDF = () => {

        if (filteredData.length === 0) {
            message.warning("No attendance records to export");
            return;
        }

        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.setTextColor(7, 59, 58);
        doc.text("Attendance Report", 14, 20);

        doc.setFontSize(10);
        doc.setTextColor(80, 80, 80);

        doc.text(
            `Generated Date: ${dayjs().format("DD-MM-YYYY")}`,
            14,
            30
        );

        const tableData = filteredData.map((record) => [
            record.empId,
            record.name,
            record.department,
            record.date,
            record.checkIn,
            record.checkOut,
            record.workingHours,
            record.status
        ]);

        autoTable(doc, {
            startY: 40,
            head: [[
                "Employee ID",
                "Name",
                "Department",
                "Date",
                "Check In",
                "Check Out",
                "Working Hours",
                "Status"
            ]],
            body: tableData,
            styles: {
                fontSize: 7
            },
            headStyles: {
                fillColor: [7, 59, 58]
            }
        });

        doc.save("Attendance_Report.pdf");

        message.success("PDF downloaded successfully!");
    };

    // Table Columns
    const columns = [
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
            title: "Department",
            dataIndex: "department",
            key: "department"
        },
        {
            title: "Date",
            dataIndex: "date",
            key: "date",
            render: (date) => dayjs(date).format("DD-MM-YYYY")
        },
        {
            title: "Check-In Time",
            dataIndex: "checkIn",
            key: "checkIn"
        },
        {
            title: "Check-Out Time",
            dataIndex: "checkOut",
            key: "checkOut"
        },
        {
            title: "Working Hours",
            dataIndex: "workingHours",
            key: "workingHours"
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            render: (status) => {

                let color = "success";

                if (status === "Absent") {
                    color = "error";
                } else if (status === "Late") {
                    color = "warning";
                }

                return (
                    <Tag color={color}>
                        {status.toUpperCase()}
                    </Tag>
                );
            }
        },
        {
            title: "Action",
            key: "action",
            render: (_, record) => (
                <Space>
                    <Button
                        type="primary"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                        style={{
                            background: "#0F766E",
                            borderColor: "#0F766E"
                        }}
                    >
                        Edit
                    </Button>

                    <Popconfirm
                        title="Delete Attendance"
                        description="Are you sure you want to delete this record?"
                        onConfirm={() => handleDeleteAttendance(record.key)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Button danger>
                            Delete
                        </Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div
            style={{
                minHeight: "100vh",
                padding: "24px",
                background: "#F0FDFA"
            }}
        >

            {/* Page Heading */}
            <div style={{ marginBottom: "24px" }}>

                <Title
                    level={3}
                    style={{
                        color: "#073B3A",
                        marginBottom: "5px"
                    }}
                >
                    Attendance Management
                </Title>

                <Text type="secondary">
                    Track and manage employee attendance
                </Text>

            </div>

            {/* Dashboard Cards */}
            <Row gutter={[16, 16]}>

                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} style={{ borderRadius: "12px" }}>
                        <Statistic
                            title="Total Employees"
                            value={employees.length}
                            prefix={<TeamOutlined />}
                            styles={{ content: { color: "#0F766E" } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} style={{ borderRadius: "12px" }}>
                        <Statistic
                            title="Present Employees"
                            value={presentEmployees}
                            prefix={<CheckCircleOutlined />}
                            styles={{ content: { color: "#16A34A" } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} style={{ borderRadius: "12px" }}>
                        <Statistic
                            title="Absent Employees"
                            value={absentEmployees}
                            prefix={<CloseCircleOutlined />}
                            styles={{ content: { color: "#DC2626" } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false} style={{ borderRadius: "12px" }}>
                        <Statistic
                            title="Late Employees"
                            value={lateEmployees}
                            prefix={<ClockCircleOutlined />}
                            styles={{ content: { color: "#EA580C" } }}
                        />
                    </Card>
                </Col>

            </Row>

            {/* Attendance Overview */}
            <Card
                title={<Text strong style={{ color: "#073B3A" }}>Attendance Overview</Text>}
                bordered={false}
                style={{ marginTop: "24px", borderRadius: "12px" }}
            >
                <Row gutter={[24, 16]} align="middle">

                    <Col xs={24} md={8}>
                        <div style={{ textAlign: "center" }}>
                            <Progress
                                type="circle"
                                percent={attendancePercentage}
                                strokeColor="#0F766E"
                                size={130}
                            />
                            <div style={{ marginTop: "12px" }}>
                                <Text strong>Attendance Rate</Text>
                            </div>
                        </div>
                    </Col>

                    <Col xs={24} md={16}>
                        <Row gutter={[16, 16]}>

                            <Col xs={24} sm={8}>
                                <Card size="small" style={{ background: "#ECFDF5", borderRadius: "10px" }}>
                                    <Text type="secondary">Present</Text>
                                    <Title level={3} style={{ color: "#16A34A", margin: 0 }}>
                                        {presentEmployees}
                                    </Title>
                                </Card>
                            </Col>

                            <Col xs={24} sm={8}>
                                <Card size="small" style={{ background: "#FEF2F2", borderRadius: "10px" }}>
                                    <Text type="secondary">Absent</Text>
                                    <Title level={3} style={{ color: "#DC2626", margin: 0 }}>
                                        {absentEmployees}
                                    </Title>
                                </Card>
                            </Col>

                            <Col xs={24} sm={8}>
                                <Card size="small" style={{ background: "#FFF7ED", borderRadius: "10px" }}>
                                    <Text type="secondary">Late</Text>
                                    <Title level={3} style={{ color: "#EA580C", margin: 0 }}>
                                        {lateEmployees}
                                    </Title>
                                </Card>
                            </Col>

                        </Row>
                    </Col>

                </Row>
            </Card>

            {/* Attendance Records */}
            <Card
                title={
                    <Text strong style={{ color: "#073B3A" }}>
                        <CalendarOutlined /> Attendance Records
                    </Text>
                }
                extra={
                    <Space wrap>
                        <Button icon={<DownloadOutlined />} onClick={handleExportExcel}>
                            Export Excel
                        </Button>

                        <Button danger icon={<DownloadOutlined />} onClick={handleExportPDF}>
                            Export PDF
                        </Button>

                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => setIsModalOpen(true)}
                            style={{ background: "#0F766E", borderColor: "#0F766E" }}
                        >
                            Add Attendance
                        </Button>
                    </Space>
                }
                bordered={false}
                style={{ marginTop: "24px", borderRadius: "12px" }}
            >

                {/* Filters */}
                <Row gutter={[12, 12]} style={{ marginBottom: "20px" }}>

                    <Col xs={24} sm={12} lg={6}>
                        <Input
                            placeholder="Search name or employee ID"
                            prefix={<SearchOutlined />}
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                        />
                    </Col>

                    <Col xs={24} sm={12} lg={5}>
                        <Select
                            value={selectedDepartment}
                            onChange={setSelectedDepartment}
                            style={{ width: "100%" }}
                            options={departmentOptions}
                        />
                    </Col>

                    <Col xs={24} sm={12} lg={5}>
                        <DatePicker
                            placeholder="Select Date"
                            format="DD-MM-YYYY"
                            value={selectedDate}
                            onChange={setSelectedDate}
                            style={{ width: "100%" }}
                        />
                    </Col>

                    <Col xs={24} sm={12} lg={4}>
                        <Select
                            value={selectedStatus}
                            onChange={setSelectedStatus}
                            style={{ width: "100%" }}
                            options={[
                                { value: "All", label: "All Status" },
                                { value: "Present", label: "Present" },
                                { value: "Absent", label: "Absent" },
                                { value: "Late", label: "Late" }
                            ]}
                        />
                    </Col>

                    <Col xs={24} lg={4}>
                        <Button icon={<ReloadOutlined />} onClick={handleReset} block>
                            Reset Filters
                        </Button>
                    </Col>

                </Row>

                {/* Table */}
                <Table
                    columns={columns}
                    dataSource={filteredData}
                    pagination={{
                        pageSize: 5,
                        showSizeChanger: true,
                        pageSizeOptions: ["5", "10", "20"]
                    }}
                    scroll={{ x: 1000 }}
                    locale={{ emptyText: "No attendance records found" }}
                />

            </Card>

            {/* Add Attendance Modal */}
            <Modal
                title="Add Attendance"
                open={isModalOpen}
                onCancel={() => {
                    setIsModalOpen(false);
                    form.resetFields();
                }}
                footer={null}
                destroyOnHidden
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleAddAttendance}
                >

                    <Form.Item
                        label="Employee"
                        name="empId"
                        rules={[{ required: true, message: "Please select Employee" }]}
                    >
                        <Select
                            placeholder="Select Employee"
                            options={employeeOptions}
                            showSearch
                            optionFilterProp="label"
                        />
                    </Form.Item>

                    <Form.Item
                        label="Date"
                        name="date"
                        rules={[{ required: true, message: "Please select date" }]}
                    >
                        <DatePicker style={{ width: "100%" }} format="YYYY-MM-DD" />
                    </Form.Item>

                    <Form.Item
                        label="Check In"
                        name="checkIn"
                        rules={[{ required: true, message: "Please select check-in time" }]}
                    >
                        <TimePicker
                            format="hh:mm A"
                            use12Hours
                            style={{ width: "100%" }}
                        />
                    </Form.Item>

                    <Form.Item
                        label="Check Out"
                        name="checkOut"
                        rules={[{ required: true, message: "Please select check-out time" }]}
                    >
                        <TimePicker
                            format="hh:mm A"
                            use12Hours
                            style={{ width: "100%" }}
                        />
                    </Form.Item>

                    <Button
                        type="primary"
                        htmlType="submit"
                        block
                        style={{ background: "#0F766E", borderColor: "#0F766E" }}
                    >
                        Save Attendance
                    </Button>

                </Form>
            </Modal>

            {/* Edit Attendance Modal */}
            <Modal
                title="Edit Attendance"
                open={editModalOpen}
                onCancel={handleEditCancel}
                footer={null}
                destroyOnHidden
            >
                {editRecord && (
                    <Form
                        form={editForm}
                        layout="vertical"
                        onFinish={handleUpdateAttendance}
                    >

                        <Form.Item label="Employee ID">
                            <Input value={editRecord.empId} disabled />
                        </Form.Item>

                        <Form.Item label="Employee Name">
                            <Input value={editRecord.name} disabled />
                        </Form.Item>

                        <Form.Item label="Date">
                            <Input value={editRecord.date} disabled />
                        </Form.Item>

                        <Form.Item
                            label="Check In"
                            name="checkIn"
                            rules={[{ required: true, message: "Please select check-in time" }]}
                        >
                            <TimePicker format="hh:mm A" use12Hours style={{ width: "100%" }} />
                        </Form.Item>

                        <Form.Item
                            label="Check Out"
                            name="checkOut"
                            rules={[{ required: true, message: "Please select check-out time" }]}
                        >
                            <TimePicker format="hh:mm A" use12Hours style={{ width: "100%" }} />
                        </Form.Item>

                        <Button
                            type="primary"
                            htmlType="submit"
                            block
                            style={{ background: "#0F766E", borderColor: "#0F766E" }}
                        >
                            Update Attendance
                        </Button>

                    </Form>
                )}
            </Modal>

        </div>
    );
}

export default Attendance;
