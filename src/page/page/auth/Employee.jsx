
import { useState } from "react";
import {
  Table, Typography, Input, Button, InputNumber, Form, Space,
  Popconfirm, Select, Modal, Tag, Card, Statistic, Row, Col,
  Dropdown, Tooltip, Descriptions, Empty, Avatar, Upload, Tabs,
  Divider, Progress, message,
} from "antd";

import {
  PlusOutlined, SearchOutlined, FilterOutlined,
  SortAscendingOutlined, SortDescendingOutlined, EyeOutlined,
  EditOutlined, DeleteOutlined, TeamOutlined, CheckCircleOutlined,
  StopOutlined, UploadOutlined, UserOutlined, MailOutlined,
  PhoneOutlined, IdcardOutlined, FileExcelOutlined,
  FilePdfOutlined, DownloadOutlined,
} from "@ant-design/icons";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { useEmployees } from "../../../context/EmployeeContext";

const initialFormData = {
  EmpId: "", Name: "", Position: "", Department: "",
  Email: "", age: null, Phone: "", Status: "Active",
  photo: "", DOB: "", Gender: "", Address: "",
  JoiningDate: "", EmploymentType: "",
  ReportingManager: "", Salary: null,
};

const departmentOptions = [
  { value: "IT", label: "IT" },
  { value: "Product", label: "Product" },
  { value: "HR", label: "HR" },
  { value: "Finance", label: "Finance" },
  { value: "Marketing", label: "Marketing" },
  { value: "Sales", label: "Sales" },
];

const positionOptions = [
  { value: "Frontend Developer", label: "Frontend Developer" },
  { value: "Backend Developer", label: "Backend Developer" },
  { value: "Full Stack Developer", label: "Full Stack Developer" },
  { value: "UI/UX Designer", label: "UI/UX Designer" },
  { value: "HR Manager", label: "HR Manager" },
  { value: "Project Manager", label: "Project Manager" },
  { value: "Software Tester", label: "Software Tester" },
];

const createEmployee = (data) => ({
  ...initialFormData,
  ...data,
  key: String(Date.now()) + Math.random().toString(36).slice(2),
  age: Number(data.age),
  attendance: { present: 0, absent: 0, onLeave: 0, halfDay: 0 },
  leave: { allocated: 0, used: 0, pending: 0, approved: 0 },
  projects: [],
  tasks: { total: 0, completed: 0, pending: 0 },
});

function Employee() {
  const { Title, Text } = Typography;
  const { employees, setEmployees } = useEmployees();

  const [formData, setFormData] = useState(initialFormData);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [viewEmployee, setViewEmployee] = useState(null);
  const [editKey, setEditKey] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [empIdError, setEmpIdError] = useState("");

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const clearErrors = () => {
    setEmailError("");
    setPhoneError("");
    setEmpIdError("");
  };

  const openAddModal = () => {
    setEditKey(null);
    setFormData({ ...initialFormData });
    clearErrors();
    setIsFormModalOpen(true);
  };

  // Validate email format and prevent duplicate email addresses.
  const validateEmail = (email) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const validFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    if (!validFormat) {
      setEmailError("Please enter a valid email address");
      return false;
    }

    const duplicate = employees.some(
      (employee) =>
        String(employee.Email || "").trim().toLowerCase() === normalizedEmail &&
        employee.key !== editKey
    );

    setEmailError(duplicate ? "Email address already exists" : "");
    return !duplicate;
  };

  // Validate phone format and prevent duplicate phone numbers.
  const validatePhone = (phone) => {
    const normalizedPhone = String(phone || "").replace(/\D/g, "");
    const validFormat = /^[0-9]{10}$/.test(normalizedPhone);

    if (!validFormat) {
      setPhoneError("Enter a valid 10-digit phone number");
      return false;
    }

    const duplicate = employees.some(
      (employee) =>
        String(employee.Phone || "").replace(/\D/g, "") === normalizedPhone &&
        employee.key !== editKey
    );

    setPhoneError(duplicate ? "Phone number already exists" : "");
    return !duplicate;
  };

  const validateEmpId = (empId) => {
    const normalizedId = String(empId || "").trim().toLowerCase();

    const duplicate = employees.some(
      (employee) =>
        String(employee.EmpId || "").trim().toLowerCase() === normalizedId &&
        employee.key !== editKey
    );

    setEmpIdError(duplicate ? "Employee ID already exists" : "");
    return !duplicate;
  };

  const validateForm = () => {
    if (
      !String(formData.EmpId).trim() ||
      !String(formData.Name).trim() ||
      !formData.Position ||
      !formData.Department ||
      !String(formData.Email).trim() ||
      !formData.age ||
      !String(formData.Phone).trim()
    ) {
      Modal.warning({
        title: "Missing Details",
        content: "Please fill in all required fields.",
      });
      return false;
    }

    return (
      validateEmpId(formData.EmpId) &&
      validateEmail(formData.Email) &&
      validatePhone(formData.Phone)
    );
  };

  // Add Employee
  const handleSave = () => {
    if (!validateForm()) return;

    const newEmployee = createEmployee({
      ...formData,
      EmpId: formData.EmpId.trim(),
      Name: formData.Name.trim(),
      Email: formData.Email.trim().toLowerCase(),
    });

    setEmployees((prev) => [...prev, newEmployee]);
    setIsFormModalOpen(false);
    setFormData({ ...initialFormData });
    message.success("Employee added successfully");
  };

  // Edit Employee
  const handleEdit = (record) => {
    setEditKey(record.key);
    setFormData({ ...initialFormData, ...record });
    clearErrors();
    setIsFormModalOpen(true);
  };

  // Update Employee
  const handleUpdate = () => {
    if (!validateForm()) return;

    setEmployees((prev) =>
      prev.map((employee) =>
        employee.key === editKey
          ? {
              ...employee,
              ...formData,
              EmpId: formData.EmpId.trim(),
              Name: formData.Name.trim(),
              Email: formData.Email.trim().toLowerCase(),
              age: Number(formData.age),
            }
          : employee
      )
    );

    setIsFormModalOpen(false);
    setEditKey(null);
    setFormData({ ...initialFormData });
    message.success("Employee updated successfully");
  };

  const handleCancel = () => {
    setIsFormModalOpen(false);
    setEditKey(null);
    setFormData({ ...initialFormData });
    clearErrors();
  };

  // Delete Employee
  const handleDelete = (key) => {
    setEmployees((prev) => prev.filter((employee) => employee.key !== key));

    if (viewEmployee?.key === key) setViewEmployee(null);
    message.success("Employee deleted");
  };

  // Upload Profile Photo
  const handlePhotoUpload = (file) => {
    if (!file.type.startsWith("image/")) {
      message.error("Please choose an image file");
      return Upload.LIST_IGNORE;
    }

    if (file.size > 2 * 1024 * 1024) {
      message.error("Image size must be 2 MB or less");
      return Upload.LIST_IGNORE;
    }

    const reader = new FileReader();
    reader.onload = () => handleChange("photo", reader.result);
    reader.readAsDataURL(file);
    return false;
  };

  // Excel Template Download
  const handleDownloadTemplate = () => {
    const template = [{
      EmpId: "EMP003",
      Name: "Sample Employee",
      Position: "Frontend Developer",
      Department: "IT",
      Email: "sample@example.com",
      age: 25,
      Phone: "9876543210",
      Status: "Active",
      DOB: "2001-01-15",
      Gender: "Female",
      Address: "Chennai",
      JoiningDate: "2026-01-01",
      EmploymentType: "Full-time",
      ReportingManager: "Manager Name",
      Salary: 30000,
    }];

    const worksheet = XLSX.utils.json_to_sheet(template);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
    XLSX.writeFile(workbook, "Employee_Import_Template.xlsx");

    message.success("Excel template downloaded");
  };

  // Export Employees to Excel
  const handleExportExcel = () => {
    if (!filteredEmployees.length) {
      message.warning("No employees available to export");
      return;
    }

    const exportData = filteredEmployees.map((employee) => ({
      EmpId: employee.EmpId || "",
      Name: employee.Name || "",
      Position: employee.Position || "",
      Department: employee.Department || "",
      Email: employee.Email || "",
      Age: employee.age ?? "",
      Phone: employee.Phone || "",
      Status: employee.Status || "Active",
      DOB: employee.DOB || "",
      Gender: employee.Gender || "",
      Address: employee.Address || "",
      JoiningDate: employee.JoiningDate || "",
      EmploymentType: employee.EmploymentType || "",
      ReportingManager: employee.ReportingManager || "",
      Salary: employee.Salary ?? "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
    XLSX.writeFile(workbook, "Employee_Report.xlsx");

    message.success("Employee Excel downloaded");
  };

  // Export Employees to PDF
  const handleExportPDF = () => {
    if (!filteredEmployees.length) {
      message.warning("No employees available to export");
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });

    doc.setFontSize(18);
    doc.text("Employee Management Report", 14, 18);

    doc.setFontSize(10);
    doc.text(
      `Total Employees: ${filteredEmployees.length}`,
      14,
      26
    );

    autoTable(doc, {
      startY: 32,
      head: [[
        "Employee ID", "Name", "Position", "Department",
        "Email", "Phone", "Age", "Status",
      ]],
      body: filteredEmployees.map((employee) => [
        employee.EmpId || "-",
        employee.Name || "-",
        employee.Position || "-",
        employee.Department || "-",
        employee.Email || "-",
        employee.Phone || "-",
        employee.age ?? "-",
        employee.Status || "Active",
      ]),
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [15, 118, 110] },
      theme: "grid",
    });

    doc.save("Employee_Report.pdf");
    message.success("Employee PDF downloaded");
  };

  // Import Employees from Excel
  const handleImportExcel = (file) => {
    const isExcel =
      file.name.toLowerCase().endsWith(".xlsx") ||
      file.name.toLowerCase().endsWith(".xls");

    if (!isExcel) {
      message.error("Please upload an Excel file (.xlsx or .xls)");
      return Upload.LIST_IGNORE;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, {
          type: "array",
        });

        const firstSheet = workbook.SheetNames[0];

        if (!firstSheet) {
          message.error("Excel file has no worksheet");
          return;
        }

        const worksheet = workbook.Sheets[firstSheet];
        const rows = XLSX.utils.sheet_to_json(worksheet, {
          defval: "",
        });

        if (!rows.length) {
          message.warning("Excel file is empty");
          return;
        }

        const importedEmployees = [];
        let skipped = 0;

        const existingIds = new Set(
          employees.map((employee) =>
            String(employee.EmpId || "").trim().toLowerCase()
          )
        );
        const existingEmails = new Set(
          employees.map((employee) =>
            String(employee.Email || "").trim().toLowerCase()
          )
        );
        const existingPhones = new Set(
          employees.map((employee) =>
            String(employee.Phone || "").replace(/\D/g, "")
          )
        );

        rows.forEach((row) => {
          const getValue = (...names) => {
            const key = Object.keys(row).find((column) =>
              names.some(
                (name) => column.trim().toLowerCase() === name.toLowerCase()
              )
            );
            return key ? row[key] : "";
          };

          const employee = {
            EmpId: String(getValue("EmpId", "Employee ID")).trim(),
            Name: String(getValue("Name", "Full Name")).trim(),
            Position: String(getValue("Position")).trim(),
            Department: String(getValue("Department")).trim(),
            Email: String(getValue("Email")).trim(),
            age: Number(getValue("age", "Age")),
            Phone: String(getValue("Phone", "Mobile")).trim(),
            Status: String(getValue("Status") || "Active").trim(),
            DOB: String(getValue("DOB", "Date of Birth")).trim(),
            Gender: String(getValue("Gender")).trim(),
            Address: String(getValue("Address")).trim(),
            JoiningDate: String(
              getValue("JoiningDate", "Date of Joining")
            ).trim(),
            EmploymentType: String(getValue("EmploymentType")).trim(),
            ReportingManager: String(getValue("ReportingManager")).trim(),
            Salary: Number(getValue("Salary")) || null,
            photo: "",
          };

          const normalizedId = employee.EmpId.trim().toLowerCase();
          const normalizedEmail = employee.Email.trim().toLowerCase();
          const normalizedPhone = employee.Phone.replace(/\D/g, "");

          const valid =
            employee.EmpId &&
            employee.Name &&
            employee.Position &&
            employee.Department &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) &&
            Number.isFinite(employee.age) &&
            employee.age >= 18 &&
            employee.age <= 100 &&
            /^[0-9]{10}$/.test(normalizedPhone) &&
            ["Active", "Inactive"].includes(employee.Status);

          const hasDuplicate =
            existingIds.has(normalizedId) ||
            existingEmails.has(normalizedEmail) ||
            existingPhones.has(normalizedPhone);

          if (!valid || hasDuplicate) {
            skipped++;
            return;
          }

          existingIds.add(normalizedId);
          existingEmails.add(normalizedEmail);
          existingPhones.add(normalizedPhone);
          importedEmployees.push(
            createEmployee({ ...employee, Email: normalizedEmail, Phone: normalizedPhone })
          );
        });

        if (importedEmployees.length) {
          setEmployees((prev) => [...prev, ...importedEmployees]);
        }

        message.success(
          `${importedEmployees.length} employee(s) imported successfully. ${skipped} row(s) skipped.`
        );
      } catch (error) {
        console.error("Excel import error:", error);
        message.error("Unable to read this Excel file");
      }
    };

    reader.onerror = () => message.error("Unable to read the file");
    reader.readAsArrayBuffer(file);

    return false;
  };

  // Statistics
  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (employee) => (employee.Status || "Active") === "Active"
  ).length;

  const inactiveEmployees = employees.filter(
    (employee) => employee.Status === "Inactive"
  ).length;

  // Search, Filter and Sort
  const filteredEmployees = employees
    .filter((employee) => {
      const search = searchText.toLowerCase();

      return (
        (employee.Name || "").toLowerCase().includes(search) ||
        (employee.Email || "").toLowerCase().includes(search) ||
        (employee.Department || "").toLowerCase().includes(search) ||
        (employee.EmpId || "").toLowerCase().includes(search)
      );
    })
    .filter(
      (employee) =>
        selectedDepartment === "all" ||
        employee.Department === selectedDepartment
    )
    .filter(
      (employee) =>
        selectedStatus === "all" ||
        (employee.Status || "Active") === selectedStatus
    )
    .slice()
    .sort((a, b) => {
      if (sortOrder === "asc") return (a.Name || "").localeCompare(b.Name || "");
      if (sortOrder === "desc") return (b.Name || "").localeCompare(a.Name || "");
      return 0;
    });

  const filterItems = {
    items: [
      { key: "all", label: "All Status", onClick: () => setSelectedStatus("all") },
      { key: "Active", label: "Active Employees", onClick: () => setSelectedStatus("Active") },
      { key: "Inactive", label: "Inactive Employees", onClick: () => setSelectedStatus("Inactive") },
    ],
  };

  const sortItems = {
    items: [
      { key: "asc", label: "Name A - Z", onClick: () => setSortOrder("asc") },
      { key: "desc", label: "Name Z - A", onClick: () => setSortOrder("desc") },
      { key: "reset", label: "Reset Sort", onClick: () => setSortOrder("") },
    ],
  };

  // Table Columns
  const columns = [
    {
      title: "Employee",
      key: "employee",
      render: (_, record) => (
        <Space>
          <Avatar src={record.photo || undefined} icon={<UserOutlined />} />
          <div>
            <Text strong>{record.Name}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.EmpId}
            </Text>
          </div>
        </Space>
      ),
    },
    { title: "Position", dataIndex: "Position", key: "Position" },
    { title: "Department", dataIndex: "Department", key: "Department" },
    { title: "Email", dataIndex: "Email", key: "Email" },
    { title: "Phone", dataIndex: "Phone", key: "Phone" },
    {
      title: "Status",
      dataIndex: "Status",
      key: "Status",
      render: (status) => (
        <Tag color={status === "Inactive" ? "red" : "green"}>
          {status || "Active"}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      fixed: "right",
      width: 130,
      render: (_, record) => (
        <Space size="small">
          <Tooltip title="View Employee">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => setViewEmployee(record)}
            />
          </Tooltip>
          <Tooltip title="Edit Employee">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete Employee"
            description="Are you sure you want to delete this employee?"
            onConfirm={() => handleDelete(record.key)}
            okText="Delete"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="Delete Employee">
              <Button danger type="text" icon={<DeleteOutlined />} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Profile Details
  const renderProfileDetails = (employee) => (
    <Descriptions bordered column={{ xs: 1, sm: 2 }} size="small">
      <Descriptions.Item label="Employee ID">{employee.EmpId || "-"}</Descriptions.Item>
      <Descriptions.Item label="Full Name">{employee.Name || "-"}</Descriptions.Item>
      <Descriptions.Item label="Date of Birth">{employee.DOB || "-"}</Descriptions.Item>
      <Descriptions.Item label="Age">{employee.age ?? "-"}</Descriptions.Item>
      <Descriptions.Item label="Gender">{employee.Gender || "-"}</Descriptions.Item>
      <Descriptions.Item label="Phone">{employee.Phone || "-"}</Descriptions.Item>
      <Descriptions.Item label="Email">{employee.Email || "-"}</Descriptions.Item>
      <Descriptions.Item label="Address" span={2}>{employee.Address || "-"}</Descriptions.Item>
    </Descriptions>
  );

  const renderProfessionalDetails = (employee) => (
    <Descriptions bordered column={{ xs: 1, sm: 2 }} size="small">
      <Descriptions.Item label="Position">{employee.Position || "-"}</Descriptions.Item>
      <Descriptions.Item label="Department">{employee.Department || "-"}</Descriptions.Item>
      <Descriptions.Item label="Date of Joining">{employee.JoiningDate || "-"}</Descriptions.Item>
      <Descriptions.Item label="Employment Type">{employee.EmploymentType || "-"}</Descriptions.Item>
      <Descriptions.Item label="Reporting Manager">{employee.ReportingManager || "-"}</Descriptions.Item>
      <Descriptions.Item label="Employee Status">
        <Tag color={employee.Status === "Inactive" ? "red" : "green"}>
          {employee.Status || "Active"}
        </Tag>
      </Descriptions.Item>
      <Descriptions.Item label="Salary">
        {employee.Salary ? `₹${Number(employee.Salary).toLocaleString("en-IN")}` : "-"}
      </Descriptions.Item>
    </Descriptions>
  );

  const renderAttendance = (employee) => {
    const attendance = employee.attendance || {
      present: 0, absent: 0, onLeave: 0, halfDay: 0,
    };

    return (
      <Row gutter={[12, 12]}>
        {[
          ["Present", attendance.present, "green"],
          ["Absent", attendance.absent, "red"],
          ["On Leave", attendance.onLeave, "blue"],
          ["Half Day", attendance.halfDay, "orange"],
        ].map(([label, value, color]) => (
          <Col xs={12} sm={6} key={label}>
            <Card size="small">
              <Statistic title={label} value={value} styles={{ content: { color } }} />
            </Card>
          </Col>
        ))}
        <Col span={24}>
          <Text type="secondary">
            Attendance summary sample data. Daily attendance records can be connected in the Attendance module.
          </Text>
        </Col>
      </Row>
    );
  };

  const renderLeave = (employee) => {
    const leave = employee.leave || {
      allocated: 0, used: 0, pending: 0, approved: 0,
    };
    const remaining = Math.max(leave.allocated - leave.used, 0);

    return (
      <>
        <Row gutter={[12, 12]}>
          <Col xs={12} sm={6}><Card size="small"><Statistic title="Allocated" value={leave.allocated} /></Card></Col>
          <Col xs={12} sm={6}><Card size="small"><Statistic title="Used" value={leave.used} /></Card></Col>
          <Col xs={12} sm={6}><Card size="small"><Statistic title="Remaining" value={remaining} styles={{ content: { color: "#16a34a" } }} /></Card></Col>
          <Col xs={12} sm={6}><Card size="small"><Statistic title="Pending Requests" value={leave.pending} styles={{ content: { color: "#d97706" } }} /></Card></Col>
        </Row>
      </>
    );
  };

  const renderProjects = (employee) => {
    const projects = employee.projects || [];

    if (!projects.length) return <Empty description="No projects assigned yet" />;

    return (
      <Space direction="vertical" style={{ width: "100%" }} size="middle">
        {projects.map((project, index) => (
          <Card size="small" key={`${project.name}-${index}`}>
            <Row justify="space-between" align="middle">
              <Text strong>{project.name}</Text>
              <Tag color={project.status === "Completed" ? "green" : "blue"}>
                {project.status}
              </Tag>
            </Row>
            <Progress percent={project.progress} />
          </Card>
        ))}
      </Space>
    );
  };

  const renderTasks = (employee) => {
    const tasks = employee.tasks || { total: 0, completed: 0, pending: 0 };
    const percentage = tasks.total
      ? Math.round((tasks.completed / tasks.total) * 100)
      : 0;

    return (
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={8}><Card size="small"><Statistic title="Total Tasks" value={tasks.total} /></Card></Col>
        <Col xs={12} sm={8}><Card size="small"><Statistic title="Completed" value={tasks.completed} styles={{ content: { color: "#16a34a" } }} /></Card></Col>
        <Col xs={12} sm={8}><Card size="small"><Statistic title="Pending" value={tasks.pending} styles={{ content: { color: "#d97706" } }} /></Card></Col>
        <Col span={24}>
          <Text strong>Overall Task Progress</Text>
          <Progress percent={percentage} />
        </Col>
      </Row>
    );
  };

  const profileTabs = (employee) => [
    { key: "personal", label: "Personal Details", children: renderProfileDetails(employee) },
    { key: "professional", label: "Professional Details", children: renderProfessionalDetails(employee) },
    { key: "attendance", label: "Attendance", children: renderAttendance(employee) },
    { key: "leave", label: "Leave", children: renderLeave(employee) },
    { key: "projects", label: "Projects", children: renderProjects(employee) },
    { key: "tasks", label: "Tasks", children: renderTasks(employee) },
  ];

  return (
    <div
      style={{
        padding: 24,
        width: "100%",
        minWidth: 0,
        background: "var(--page-bg)",
        color: "var(--text-color)",
      }}
    >
      {/* Header */}
      <Row justify="space-between" align="middle" gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col>
          <Title
            level={2}
            style={{
              margin: 0,
              color: "var(--text-color)",
            }}
          >
            Employee Management
          </Title>
          <Text type="secondary">Manage your employee details efficiently</Text>
        </Col>
      </Row>

      {/* Statistics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-theme-card">
            <Statistic title="Total Employees" value={totalEmployees} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-theme-card">
            <Statistic title="Active Employees" value={activeEmployees} styles={{ content: { color: "#16a34a" } }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card className="employee-theme-card">
            <Statistic title="Inactive Employees" value={inactiveEmployees} styles={{ content: { color: "#dc2626" } }} prefix={<StopOutlined />} />
          </Card>
        </Col>
      </Row>

      {/* Search and Filters */}
      <Card className="employee-theme-card" style={{ marginBottom: 20 }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={9} lg={10}>
            <Input
              prefix={<SearchOutlined />}
              placeholder="Search by name, email or employee ID"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              size="large"
            />
          </Col>
          <Col xs={12} md={5} lg={4}>
            <Dropdown menu={filterItems} trigger={["click"]}>
              <Button icon={<FilterOutlined />} size="large" block>Filter</Button>
            </Dropdown>
          </Col>
          <Col xs={12} md={5} lg={4}>
            <Dropdown menu={sortItems} trigger={["click"]}>
              <Button
                icon={sortOrder === "desc" ? <SortDescendingOutlined /> : <SortAscendingOutlined />}
                size="large"
                block
              >
                Sort
              </Button>
            </Dropdown>
          </Col>
          <Col xs={12} md={5} lg={3}>
            <Select
              value={selectedDepartment}
              onChange={setSelectedDepartment}
              size="large"
              style={{ width: "100%" }}
              options={[{ value: "all", label: "All Departments" }, ...departmentOptions]}
            />
          </Col>
          <Col xs={12} md={5} lg={3}>
            <Select
              value={selectedStatus}
              onChange={setSelectedStatus}
              size="large"
              style={{ width: "100%" }}
              options={[
                { value: "all", label: "All Status" },
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
              ]}
            />
          </Col>
        </Row>
      </Card>

      {/* Employee Table */}
      <Card
        className="employee-theme-card"
        title="Employee List"
        extra={
          <Space wrap>
            <Text type="secondary">
              {filteredEmployees.length} employees
            </Text>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openAddModal}
              style={{
                background: "var(--primary-color)",
                borderColor: "var(--primary-color)",
              }}
            >
              Add Employee
            </Button>

            <Upload
              accept=".xlsx,.xls"
              showUploadList={false}
              beforeUpload={handleImportExcel}
            >
              <Button icon={<UploadOutlined />}>
                Import Excel
              </Button>
            </Upload>

            <Button
              icon={<FileExcelOutlined />}
              onClick={handleExportExcel}
            >
              Export Excel
            </Button>

            <Button
              icon={<FilePdfOutlined />}
              onClick={handleExportPDF}
            >
              Export PDF
            </Button>

            <Button
              icon={<DownloadOutlined />}
              onClick={handleDownloadTemplate}
            >
              Template
            </Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredEmployees}
          rowKey="key"
          scroll={{ x: 1000 }}
          pagination={{
            pageSize: 5,
            showSizeChanger: true,
            pageSizeOptions: ["5", "10", "20"],
            showTotal: (total) => `Total ${total} employees`,
          }}
          locale={{
            emptyText: <Empty description="No employees found" />,
          }}
        />
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        title={editKey !== null ? "Edit Employee" : "Add Employee"}
        open={isFormModalOpen}
        onCancel={handleCancel}
        footer={[
          <Button key="cancel" onClick={handleCancel}>Cancel</Button>,
          <Button
            key="submit"
            type="primary"
            onClick={editKey !== null ? handleUpdate : handleSave}
            style={{
              background: "var(--primary-color)",
              borderColor: "var(--primary-color)",
            }}
          >
            {editKey !== null ? "Update Employee" : "Save Employee"}
          </Button>,
        ]}
        width={800}
        destroyOnHidden
      >
        <Form layout="vertical">
          {/* Photo Upload */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
            <Avatar size={80} src={formData.photo || undefined} icon={<UserOutlined />} />
            <div>
              <Text strong>Employee Profile Photo</Text>
              <br />
              <Text type="secondary">JPG, PNG or other image format. Maximum 2 MB.</Text>
              <br />
              <Space style={{ marginTop: 8 }}>
                <Upload accept="image/*" showUploadList={false} beforeUpload={handlePhotoUpload}>
                  <Button icon={<UploadOutlined />}>Upload Photo</Button>
                </Upload>
                {formData.photo && (
                  <Button danger type="text" onClick={() => handleChange("photo", "")}>
                    Remove
                  </Button>
                )}
              </Space>
            </div>
          </div>

          <Divider orientation="left">Basic Information</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Employee ID" required validateStatus={empIdError ? "error" : ""} help={empIdError}>
                <Input
                  placeholder="Enter Employee ID"
                  value={formData.EmpId}
                  onChange={(e) => {
                    handleChange("EmpId", e.target.value);
                    if (e.target.value) validateEmpId(e.target.value);
                    else setEmpIdError("");
                  }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Full Name" required>
                <Input placeholder="Enter employee name" value={formData.Name} onChange={(e) => handleChange("Name", e.target.value)} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Position" required>
                <Select placeholder="Select Position" value={formData.Position || undefined} onChange={(value) => handleChange("Position", value)} options={positionOptions} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Department" required>
                <Select placeholder="Select Department" value={formData.Department || undefined} onChange={(value) => handleChange("Department", value)} options={departmentOptions} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Email" required validateStatus={emailError ? "error" : ""} help={emailError}>
                <Input
                  prefix={<MailOutlined />}
                  placeholder="Enter email address"
                  value={formData.Email}
                  onChange={(e) => {
                    const value = e.target.value;
                    handleChange("Email", value);
                    if (value) validateEmail(value);
                    else setEmailError("");
                  }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Age" required>
                <InputNumber min={18} max={100} placeholder="Enter age" value={formData.age} onChange={(value) => handleChange("age", value)} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Phone" required validateStatus={phoneError ? "error" : ""} help={phoneError}>
                <Input
                  prefix={<PhoneOutlined />}
                  placeholder="10-digit phone number"
                  maxLength={10}
                  value={formData.Phone}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, "");
                    handleChange("Phone", value);
                    if (value) validatePhone(value);
                    else setPhoneError("");
                  }}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Status" required>
                <Select value={formData.Status} onChange={(value) => handleChange("Status", value)} options={[
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                ]} />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">Personal Information</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Date of Birth">
                <Input type="date" value={formData.DOB} onChange={(e) => handleChange("DOB", e.target.value)} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Gender">
                <Select allowClear placeholder="Select Gender" value={formData.Gender || undefined} onChange={(value) => handleChange("Gender", value)} options={[
                  { value: "Female", label: "Female" },
                  { value: "Male", label: "Male" },
                  { value: "Other", label: "Other" },
                  { value: "Prefer not to say", label: "Prefer not to say" },
                ]} />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Address">
                <Input.TextArea rows={2} placeholder="Enter employee address" value={formData.Address} onChange={(e) => handleChange("Address", e.target.value)} />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">Professional Information</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item label="Date of Joining">
                <Input type="date" value={formData.JoiningDate} onChange={(e) => handleChange("JoiningDate", e.target.value)} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Employment Type">
                <Select allowClear placeholder="Select Employment Type" value={formData.EmploymentType || undefined} onChange={(value) => handleChange("EmploymentType", value)} options={[
                  { value: "Full-time", label: "Full-time" },
                  { value: "Part-time", label: "Part-time" },
                  { value: "Contract", label: "Contract" },
                  { value: "Intern", label: "Intern" },
                ]} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Reporting Manager">
                <Input placeholder="Enter reporting manager" value={formData.ReportingManager} onChange={(e) => handleChange("ReportingManager", e.target.value)} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Monthly Salary (₹)">
                <InputNumber min={0} placeholder="Enter salary" value={formData.Salary} onChange={(value) => handleChange("Salary", value)} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Employee Profile Modal */}
      <Modal
        title="Employee Profile"
        open={viewEmployee !== null}
        onCancel={() => setViewEmployee(null)}
        footer={<Button onClick={() => setViewEmployee(null)}>Close</Button>}
        width={950}
      >
        {viewEmployee && (
          <>
            <Card
              bordered={false}
              style={{
                background: "var(--card-bg)",
                color: "var(--text-color)",
                marginBottom: 16,
              }}
            >
              <Row align="middle" gutter={[16, 12]}>
                <Col>
                  <Avatar size={88} src={viewEmployee.photo || undefined} icon={<UserOutlined />} />
                </Col>
                <Col flex="auto">
                  <Title level={4} style={{ margin: 0, color: "var(--text-color)" }}>
                    {viewEmployee.Name}
                  </Title>
                  <Text type="secondary">{viewEmployee.Position} · {viewEmployee.Department}</Text>
                  <br />
                  <Space wrap style={{ marginTop: 8 }}>
                    <Tag color="blue"><IdcardOutlined /> {viewEmployee.EmpId}</Tag>
                    <Tag color={viewEmployee.Status === "Inactive" ? "red" : "green"}>
                      {viewEmployee.Status || "Active"}
                    </Tag>
                    {viewEmployee.Email && (
                      <Text type="secondary"><MailOutlined /> {viewEmployee.Email}</Text>
                    )}
                  </Space>
                </Col>
              </Row>
            </Card>
            <Tabs defaultActiveKey="personal" items={profileTabs(viewEmployee)} />
          </>
        )}
      </Modal>
    </div>
  );
}

export default Employee;
