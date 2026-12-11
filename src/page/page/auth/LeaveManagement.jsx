
import { useState, useEffect, useMemo, useCallback } from "react";
import {
    Typography, Card, Row, Col, Statistic, Table, Tag, Button,
    Input, Select, Space, DatePicker, Form, Modal, message,
    Popconfirm, Tooltip, InputNumber, Progress, Calendar, Badge, Empty
} from "antd";

import {
    CalendarOutlined, CheckCircleOutlined, CloseCircleOutlined,
    ClockCircleOutlined, PlusOutlined, SearchOutlined, EditOutlined,
    DeleteOutlined, FilePdfOutlined, DownloadOutlined
} from "@ant-design/icons";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import dayjs from "dayjs";

import { useEmployees } from "../../../context/EmployeeContext";

const { Title, Text } = Typography;

const DEFAULT_POLICY = {
    "Casual Leave": 6,
    "Sick Leave": 6,
    "Earned Leave": 12,
    "Maternity Leave": 90,
};


const getEmployeeId = (emp) =>
    String(
        emp?.EmpId ??
        emp?.empId ??
        emp?.employeeId ??
        emp?.id ??
        ""
    ).trim();

const getEmployeeName = (emp) =>
    emp?.Name ??
    emp?.name ??
    emp?.employeeName ??
    "";

const getEmployeeEmail = (emp) =>
    String(emp?.Email ?? emp?.email ?? "").trim().toLowerCase();

const getDepartment = (emp) =>
    emp?.Department ??
    emp?.department ??
    emp?.departmentName ??
    "";

const readPolicy = () => {
    try {
        const policy = JSON.parse(
            localStorage.getItem("hrms_leave_policy")
        );

        return {
            "Casual Leave": Number(policy?.casual ?? 6),
            "Sick Leave": Number(policy?.sick ?? 6),
            "Earned Leave": Number(policy?.earned ?? 12),
            "Maternity Leave": Number(policy?.maternity ?? 90),
        };
    } catch {
        return { ...DEFAULT_POLICY };
    }
};

// Convert Employee leave requests into Admin format
const normalizeLeave = (item) => {
    const fromDate = item.fromDate;
    const toDate = item.toDate;

    const calculatedDays =
        fromDate && toDate
            ? dayjs(toDate).diff(dayjs(fromDate), "day") + 1
            : 0;

    return {
        ...item,
        key: String(item.key ?? item.id ?? Date.now()),
        id: item.id ?? item.key,
        employeeId: String(item.employeeId ?? item.EmpId ?? item.empId ?? "").trim(),
        employeeName:
            item.employeeName ??
            item.Name ??
            item.name ??
            "Employee",
        department:
            item.department ??
            item.Department ??
            item.departmentName ??
            "",
        leaveType: item.leaveType || "Casual Leave",
        fromDate,
        toDate,
        days: Number(item.days) || calculatedDays,
        reason: item.reason || "",
        email: item.email || item.Email || "",
        appliedOn: item.appliedOn || "",
        status: item.status || "Pending",
    };
};

// Read both Admin and Employee leave data
const readLeaves = () => {
    try {
        const adminSaved = localStorage.getItem("hrms_leave_data");
        const employeeSaved = localStorage.getItem("hrms_leave_requests");

        const adminLeaves = adminSaved
            ? JSON.parse(adminSaved)
            : [];

        const employeeLeaves = employeeSaved
            ? JSON.parse(employeeSaved)
            : [];

        const adminList = Array.isArray(adminLeaves)
            ? adminLeaves.map(normalizeLeave)
            : [];

        const employeeList = Array.isArray(employeeLeaves)
            ? employeeLeaves.map(normalizeLeave)
            : [];

        const merged = new Map();

        adminList.forEach((item) => {
            merged.set(item.key, item);
        });

        employeeList.forEach((item) => {
            const existing = merged.get(item.key);

            // Keep Admin's latest status
            merged.set(
                item.key,
                existing
                    ? {
                        ...item,
                        ...existing,
                        department:
                            existing.department || item.department || "",
                        email: item.email || existing.email,
                    }
                    : item
            );
        });

        // Start with an empty list for new installations.
        // Demo rows should never be written into a user's real leave records.
        if (!adminSaved && !employeeSaved) {
            return [];
        }

        return Array.from(merged.values());
    } catch (error) {
        console.error("Unable to load leave data:", error);
        return [];
    }
};

function LeaveManagement() {
    const { employees = [] } = useEmployees();
    const [form] = Form.useForm();

    const [leaveData, setLeaveData] = useState(readLeaves);
    const [leavePolicy, setLeavePolicy] = useState(readPolicy);
    const [savedLeavePolicy, setSavedLeavePolicy] = useState(readPolicy);

    const [searchText, setSearchText] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("All");

    const [editingLeave, setEditingLeave] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [balanceSearch, setBalanceSearch] = useState("");
    const [selectedDepartment, setSelectedDepartment] = useState("All");
    const [selectedYear, setSelectedYear] = useState(dayjs().year());
    const [historyYear, setHistoryYear] = useState(dayjs().year());

    const [selectedLeaveEmployee, setSelectedLeaveEmployee] = useState(null);
    const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
    const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);

    const primary = "var(--primary-color, #0F766E)";
    const sidebar = "var(--sidebar-color, #073B3A)";
    const pageBg = "var(--page-bg, #F0FDFA)";
    const cardBg = "var(--card-bg, #FFFFFF)";
    const textColor = "var(--text-color, #1F2937)";

    // Find employee using Employee ID, Email or Name
    const findEmployeeForLeave = useCallback((leave) => {
        return employees.find((emp) => {
            const employeeId = getEmployeeId(emp);
            const leaveEmployeeId = String(leave.employeeId || "").trim();

            const employeeEmail = getEmployeeEmail(emp);
            const leaveEmail = String(leave.email || "").trim().toLowerCase();

            const employeeName = String(getEmployeeName(emp))
                .trim()
                .toLowerCase();

            const leaveName = String(leave.employeeName || "")
                .trim()
                .toLowerCase();

            if (
                leaveEmployeeId &&
                employeeId &&
                employeeId.toLowerCase() === leaveEmployeeId.toLowerCase()
            ) {
                return true;
            }

            if (
                leaveEmail &&
                employeeEmail &&
                employeeEmail === leaveEmail
            ) {
                return true;
            }

            if (
                leaveName &&
                employeeName &&
                employeeName === leaveName
            ) {
                return true;
            }

            return false;
        });
    }, [employees]);

    // FIX: Automatically fill missing Department from EmployeeContext
    useEffect(() => {
        if (!employees.length || !leaveData.length) return;

        const updatedLeaves = leaveData.map((leave) => {
            const existingDepartment = String(
                leave.department || ""
            ).trim();

            if (existingDepartment) {
                return leave;
            }

            const employee = findEmployeeForLeave(leave);
            const department = getDepartment(employee);

            if (!department) {
                return leave;
            }

            return {
                ...leave,
                department,
                employeeName:
                    leave.employeeName === "Employee"
                        ? getEmployeeName(employee) || leave.employeeName
                        : leave.employeeName,
            };
        });

        const hasChanges = updatedLeaves.some(
            (leave, index) =>
                leave.department !== leaveData[index].department ||
                leave.employeeName !== leaveData[index].employeeName
        );

        if (hasChanges) {
            // This effect performs one-time normalization when employee details become available.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setLeaveData(updatedLeaves);
        }
    }, [employees, leaveData, findEmployeeForLeave]);

    // Save Admin and Employee leave data together
    useEffect(() => {
        try {
            const normalized = leaveData.map(normalizeLeave);

            localStorage.setItem(
                "hrms_leave_data",
                JSON.stringify(normalized)
            );

            localStorage.setItem(
                "hrms_leave_requests",
                JSON.stringify(
                    normalized.map((item) => ({
                        ...item,
                        id: item.id ?? item.key,
                        key: String(item.key),
                    }))
                )
            );

            // Notify Employee Leave History / Apply Leave in this tab.
            window.dispatchEvent(new Event("leaveDataUpdated"));
        } catch (error) {
            console.error("Unable to save leave data:", error);
            message.error("Unable to save leave data");
        }
    }, [leaveData]);

    // Refresh Admin leave data when an employee submits a request in another tab.
    useEffect(() => {
        const handleStorageChange = (event) => {
            if (
                event.key === "hrms_leave_requests" ||
                event.key === "hrms_leave_data"
            ) {
                setLeaveData(readLeaves());
            }
        };

        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
    }, []);

    // Save leave policy
    useEffect(() => {
        try {
            localStorage.setItem(
                "hrms_leave_policy",
                JSON.stringify({
                    casual: savedLeavePolicy["Casual Leave"],
                    sick: savedLeavePolicy["Sick Leave"],
                    earned: savedLeavePolicy["Earned Leave"],
                    maternity: savedLeavePolicy["Maternity Leave"],
                })
            );
        } catch (error) {
            console.error("Unable to save leave policy:", error);
        }
    }, [savedLeavePolicy]);

    // Employee dropdown
    const employeeOptions = useMemo(
        () =>
            employees
                .filter((emp) => getEmployeeId(emp))
                .map((emp) => ({
                    value: getEmployeeId(emp),
                    label: `${getEmployeeId(emp)} - ${getEmployeeName(emp)}`,
                })),
        [employees]
    );

    const departmentOptions = useMemo(
        () => [
            { value: "All", label: "All Departments" },
            ...Array.from(
                new Set(employees.map(getDepartment).filter(Boolean))
            ).map((department) => ({
                value: department,
                label: department,
            })),
        ],
        [employees]
    );

    // Statistics
    const totalLeaves = leaveData.length;

    const pendingLeaves = leaveData.filter(
        (item) => item.status === "Pending"
    ).length;

    const approvedLeaves = leaveData.filter(
        (item) => item.status === "Approved"
    ).length;

    const rejectedLeaves = leaveData.filter(
        (item) => item.status === "Rejected"
    ).length;

    // Search and status filter
    const filteredData = leaveData.filter((item) => {
        const search = searchText.toLowerCase();

        const searchMatch =
            String(item.employeeName || "").toLowerCase().includes(search) ||
            String(item.employeeId || "").toLowerCase().includes(search) ||
            String(item.department || "").toLowerCase().includes(search);

        const statusMatch =
            selectedStatus === "All" || item.status === selectedStatus;

        return searchMatch && statusMatch;
    });

    // Leave balance
    const leaveBalanceData = employees.map((emp) => {
        const employeeId = getEmployeeId(emp);

        const employeeLeaves = leaveData.filter((leave) =>
            leave.employeeId === employeeId &&
            leave.status === "Approved" &&
            leave.leaveType !== "Unpaid Leave" &&
            dayjs(leave.fromDate).year() === selectedYear
        );

        const getUsedDays = (type) =>
            employeeLeaves
                .filter((leave) => leave.leaveType === type)
                .reduce((sum, leave) => sum + Number(leave.days || 0), 0);

        const casualUsed = getUsedDays("Casual Leave");
        const sickUsed = getUsedDays("Sick Leave");
        const earnedUsed = getUsedDays("Earned Leave");
        const maternityUsed = getUsedDays("Maternity Leave");

        const casualBalance = Math.max(
            0,
            Number(savedLeavePolicy["Casual Leave"] || 0) - casualUsed
        );

        const sickBalance = Math.max(
            0,
            Number(savedLeavePolicy["Sick Leave"] || 0) - sickUsed
        );

        const earnedBalance = Math.max(
            0,
            Number(savedLeavePolicy["Earned Leave"] || 0) - earnedUsed
        );

        const maternityBalance = Math.max(
            0,
            Number(savedLeavePolicy["Maternity Leave"] || 0) - maternityUsed
        );

        return {
            key: employeeId,
            employeeId,
            employeeName: getEmployeeName(emp),
            department: getDepartment(emp),
            casualUsed,
            casualBalance,
            sickUsed,
            sickBalance,
            earnedUsed,
            earnedBalance,
            maternityUsed,
            maternityBalance,
            totalUsed: casualUsed + sickUsed + earnedUsed + maternityUsed,
            totalBalance:
                casualBalance + sickBalance + earnedBalance + maternityBalance,
        };
    });

    const totalAvailableLeaves = leaveBalanceData.reduce(
        (sum, item) => sum + item.totalBalance + item.totalUsed,
        0
    );

    const totalUsedLeaves = leaveBalanceData.reduce(
        (sum, item) => sum + item.totalUsed,
        0
    );

    const totalRemainingLeaves = leaveBalanceData.reduce(
        (sum, item) => sum + item.totalBalance,
        0
    );

    const filteredBalanceData = leaveBalanceData.filter((item) => {
        const search = balanceSearch.toLowerCase();

        const searchMatch =
            String(item.employeeName).toLowerCase().includes(search) ||
            String(item.employeeId).toLowerCase().includes(search);

        return (
            searchMatch &&
            (selectedDepartment === "All" ||
                item.department === selectedDepartment)
        );
    });

    // Employee-wise details
    const selectedEmployeeLeaves = leaveData.filter(
        (leave) => leave.employeeId === selectedLeaveEmployee
    );

    const employeeLeaveSummary = {
        totalRequests: selectedEmployeeLeaves.length,

        approvedDays: selectedEmployeeLeaves
            .filter((leave) => leave.status === "Approved")
            .reduce((sum, leave) => sum + Number(leave.days || 0), 0),

        pendingRequests: selectedEmployeeLeaves.filter(
            (leave) => leave.status === "Pending"
        ).length,

        rejectedRequests: selectedEmployeeLeaves.filter(
            (leave) => leave.status === "Rejected"
        ).length,
    };

    // Modal handlers
    const handleOpenAddModal = () => {
        setEditingLeave(null);
        form.resetFields();
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        form.resetFields();
        setEditingLeave(null);
        setIsModalOpen(false);
    };

    const handleEditLeave = (record) => {
        setEditingLeave(record);

        form.setFieldsValue({
            employeeId: record.employeeId,
            employeeName: record.employeeName,
            department: record.department,
            leaveType: record.leaveType,
            fromDate: dayjs(record.fromDate),
            toDate: dayjs(record.toDate),
            reason: record.reason,
        });

        setIsModalOpen(true);
    };

    // Date overlap validation
    const hasDateOverlap = (
        employeeId,
        fromDate,
        toDate,
        excludeKey = null
    ) => {
        return leaveData.some((item) => {
            if (item.key === excludeKey) return false;
            if (item.employeeId !== employeeId) return false;
            if (item.status === "Rejected") return false;

            const existingFrom = dayjs(item.fromDate);
            const existingTo = dayjs(item.toDate);

            return (
                !dayjs(toDate).isBefore(existingFrom, "day") &&
                !dayjs(fromDate).isAfter(existingTo, "day")
            );
        });
    };

    const validateLeaveDates = (values, excludeKey = null) => {
        const from = values.fromDate;
        const to = values.toDate;

        if (!from || !to || to.isBefore(from, "day")) {
            message.error("To Date must be on or after From Date");
            return false;
        }

        if (
            hasDateOverlap(
                values.employeeId,
                from.format("YYYY-MM-DD"),
                to.format("YYYY-MM-DD"),
                excludeKey
            )
        ) {
            message.error(
                "This employee already has a leave request for overlapping dates."
            );
            return false;
        }

        return true;
    };

    // Add leave from Admin
    const handleAddLeave = (values) => {
        if (!validateLeaveDates(values)) return;

        const selectedEmployee = employees.find(
            (emp) => getEmployeeId(emp) === values.employeeId
        );

        const newLeave = {
            key: Date.now().toString(),
            id: Date.now(),
            employeeId: values.employeeId,
            employeeName:
                getEmployeeName(selectedEmployee) || values.employeeName,
            department:
                getDepartment(selectedEmployee) || values.department || "",
            email: getEmployeeEmail(selectedEmployee),
            leaveType: values.leaveType,
            fromDate: values.fromDate.format("YYYY-MM-DD"),
            toDate: values.toDate.format("YYYY-MM-DD"),
            days: values.toDate.diff(values.fromDate, "day") + 1,
            reason: values.reason,
            appliedOn: dayjs().format("YYYY-MM-DD"),
            status: "Pending",
        };

        setLeaveData((prev) => [...prev, newLeave]);

        message.success("Leave applied successfully!");
        handleCloseModal();
    };

    // Update leave
    const handleUpdateLeave = (values) => {
        if (!editingLeave || !validateLeaveDates(values, editingLeave.key)) {
            return;
        }

        const selectedEmployee = employees.find(
            (emp) => getEmployeeId(emp) === values.employeeId
        );

        const updatedLeave = {
            ...editingLeave,
            employeeId: values.employeeId,
            employeeName:
                getEmployeeName(selectedEmployee) || values.employeeName,
            department:
                getDepartment(selectedEmployee) || values.department || "",
            leaveType: values.leaveType,
            fromDate: values.fromDate.format("YYYY-MM-DD"),
            toDate: values.toDate.format("YYYY-MM-DD"),
            days: values.toDate.diff(values.fromDate, "day") + 1,
            reason: values.reason,
        };

        setLeaveData((prev) =>
            prev.map((item) =>
                item.key === editingLeave.key ? updatedLeave : item
            )
        );

        message.success("Leave updated successfully!");
        handleCloseModal();
    };

    // Admin Approve / Reject
    const handleUpdateStatus = (key, newStatus) => {
        const selectedLeave = leaveData.find(
            (item) => item.key === String(key)
        );

        if (!selectedLeave) {
            message.error("Leave record not found.");
            return;
        }

        if (newStatus === "Approved") {
            const overlap = leaveData.some((item) => {
                if (item.key === selectedLeave.key) return false;
                if (item.employeeId !== selectedLeave.employeeId) return false;
                if (item.status !== "Approved") return false;

                return (
                    !dayjs(selectedLeave.toDate).isBefore(
                        dayjs(item.fromDate), "day"
                    ) &&
                    !dayjs(selectedLeave.fromDate).isAfter(
                        dayjs(item.toDate), "day"
                    )
                );
            });

            if (overlap) {
                message.error(
                    "This employee already has an approved leave during these dates."
                );
                return;
            }

            if (selectedLeave.leaveType !== "Unpaid Leave") {
                const allowedDays = Number(
                    savedLeavePolicy[selectedLeave.leaveType] ?? 0
                );

                const alreadyUsedDays = leaveData
                    .filter((item) =>
                        item.key !== selectedLeave.key &&
                        item.employeeId === selectedLeave.employeeId &&
                        item.leaveType === selectedLeave.leaveType &&
                        item.status === "Approved" &&
                        dayjs(item.fromDate).year() ===
                        dayjs(selectedLeave.fromDate).year()
                    )
                    .reduce(
                        (sum, item) => sum + Number(item.days || 0), 0
                    );

                const remainingDays = Math.max(
                    0, allowedDays - alreadyUsedDays
                );

                if (Number(selectedLeave.days || 0) > remainingDays) {
                    message.error(
                        `Insufficient ${selectedLeave.leaveType} balance. Available: ${remainingDays} days.`
                    );
                    return;
                }
            }
        }

        setLeaveData((prev) =>
            prev.map((item) =>
                item.key === String(key)
                    ? { ...item, status: newStatus }
                    : item
            )
        );

        message.success(
            `Leave ${newStatus.toLowerCase()} successfully!`
        );
    };

    // Delete leave
    const handleDeleteLeave = (key) => {
        setLeaveData((prev) =>
            prev.filter((item) => item.key !== String(key))
        );

        message.success("Leave deleted successfully!");
    };

    // Status tag
    const statusTag = (status) => (
        <Tag
            color={
                status === "Approved"
                    ? "green"
                    : status === "Rejected"
                        ? "red"
                        : "orange"
            }
        >
            {status}
        </Tag>
    );

    // Main table columns
    const columns = [
        {
            title: "Employee ID",
            dataIndex: "employeeId",
            key: "employeeId",
            width: 120,
        },
        {
            title: "Employee Name",
            dataIndex: "employeeName",
            key: "employeeName",
            width: 150,
        },
        {
            title: "Department",
            dataIndex: "department",
            key: "department",
            width: 120,
            render: (department) => department || "-",
        },
        {
            title: "Leave Type",
            dataIndex: "leaveType",
            key: "leaveType",
            width: 140,
        },
        {
            title: "From Date",
            dataIndex: "fromDate",
            key: "fromDate",
            width: 120,
        },
        {
            title: "To Date",
            dataIndex: "toDate",
            key: "toDate",
            width: 120,
        },
        {
            title: "Days",
            dataIndex: "days",
            key: "days",
            width: 70,
            align: "center",
        },
        {
            title: "Reason",
            dataIndex: "reason",
            key: "reason",
            width: 150,
            ellipsis: true,
        },
        {
            title: "Status",
            dataIndex: "status",
            key: "status",
            width: 110,
            render: statusTag,
        },
        {
            title: "Action",
            key: "action",
            fixed: "right",
            width: 170,
            align: "center",
            render: (_, record) => (
                <Space size="small">
                    {record.status === "Pending" && (
                        <>
                            <Popconfirm
                                title="Approve Leave?"
                                description="Are you sure you want to approve?"
                                onConfirm={() =>
                                    handleUpdateStatus(record.key, "Approved")
                                }
                                okText="Yes"
                                cancelText="No"
                            >
                                <Tooltip title="Approve Leave">
                                    <Button
                                        type="text"
                                        icon={<CheckCircleOutlined />}
                                        style={{ color: primary }}
                                    />
                                </Tooltip>
                            </Popconfirm>

                            <Popconfirm
                                title="Reject Leave?"
                                description="Are you sure you want to reject?"
                                onConfirm={() =>
                                    handleUpdateStatus(record.key, "Rejected")
                                }
                                okText="Yes"
                                cancelText="No"
                            >
                                <Tooltip title="Reject Leave">
                                    <Button
                                        type="text"
                                        danger
                                        icon={<CloseCircleOutlined />}
                                    />
                                </Tooltip>
                            </Popconfirm>
                        </>
                    )}

                    <Tooltip title="Edit Leave">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            style={{ color: primary }}
                            onClick={() => handleEditLeave(record)}
                        />
                    </Tooltip>

                    <Popconfirm
                        title="Delete Leave?"
                        description="Are you sure you want to delete this leave?"
                        onConfirm={() => handleDeleteLeave(record.key)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Tooltip title="Delete Leave">
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    // Leave balance progress columns
    const progressColumn = (title, key, usedKey, balanceKey) => ({
        title,
        key,
        render: (_, record) => {
            const policyValue = Number(savedLeavePolicy[title] || 0);
            const used = record[usedKey];

            return (
                <div>
                    <Progress
                        percent={
                            policyValue > 0
                                ? Math.min(
                                    100,
                                    Math.round((used / policyValue) * 100)
                                )
                                : 0
                        }
                        format={() => `${used} Used`}
                        strokeColor={primary}
                    />

                    <Typography.Text type="secondary">
                        {record[balanceKey]} Days Left
                    </Typography.Text>
                </div>
            );
        },
    });

    const balanceColumns = [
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
        progressColumn("Casual Leave", "casual", "casualUsed", "casualBalance"),
        progressColumn("Sick Leave", "sick", "sickUsed", "sickBalance"),
        progressColumn("Earned Leave", "earned", "earnedUsed", "earnedBalance"),
        progressColumn(
            "Maternity Leave", "maternity", "maternityUsed", "maternityBalance"
        ),
        {
            title: "Total Used",
            dataIndex: "totalUsed",
            key: "totalUsed",
        },
        {
            title: "Total Balance",
            dataIndex: "totalBalance",
            key: "totalBalance",
            render: (value) => <Tag color="success">{value} Days</Tag>,
        },
    ];

    // Export balance Excel
    const handleExportBalanceExcel = () => {
        const exportData = filteredBalanceData.map((item) => ({
            "Employee ID": item.employeeId,
            "Employee Name": item.employeeName,
            Department: item.department,
            "Casual Leave Used": item.casualUsed,
            "Casual Leave Balance": item.casualBalance,
            "Sick Leave Used": item.sickUsed,
            "Sick Leave Balance": item.sickBalance,
            "Earned Leave Used": item.earnedUsed,
            "Earned Leave Balance": item.earnedBalance,
            "Maternity Leave Used": item.maternityUsed,
            "Maternity Leave Balance": item.maternityBalance,
            "Total Used": item.totalUsed,
            "Total Balance": item.totalBalance,
        }));

        const worksheet = XLSX.utils.json_to_sheet(exportData);
        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(workbook, worksheet, "Leave Balance");
        XLSX.writeFile(workbook, `Leave_Balance_${selectedYear}.xlsx`);

        message.success("Leave balance Excel exported successfully!");
    };

    // Export balance PDF
    const handleExportBalancePDF = () => {
        const doc = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4",
        });

        doc.setFontSize(16);
        doc.text(`Employee Leave Balance - ${selectedYear}`, 14, 16);

        autoTable(doc, {
            startY: 23,
            head: [[
                "Emp ID", "Name", "Department",
                "CL Used", "CL Left", "SL Used", "SL Left",
                "EL Used", "EL Left", "ML Used", "ML Left",
                "Total Used", "Total Left",
            ]],
            body: filteredBalanceData.map((item) => [
                item.employeeId, item.employeeName, item.department,
                item.casualUsed, item.casualBalance,
                item.sickUsed, item.sickBalance,
                item.earnedUsed, item.earnedBalance,
                item.maternityUsed, item.maternityBalance,
                item.totalUsed, item.totalBalance,
            ]),
            styles: { fontSize: 7, cellPadding: 2 },
            headStyles: { fillColor: [7, 59, 58] },
            margin: { left: 8, right: 8 },
            theme: "grid",
        });

        doc.save(`Leave_Balance_${selectedYear}.pdf`);
        message.success("Leave balance PDF exported successfully!");
    };

    // Save leave policy
    const handleSaveLeavePolicy = () => {
        const policyToSave = {
            "Casual Leave": Number(leavePolicy["Casual Leave"]) || 0,
            "Sick Leave": Number(leavePolicy["Sick Leave"]) || 0,
            "Earned Leave": Number(leavePolicy["Earned Leave"]) || 0,
            "Maternity Leave": Number(leavePolicy["Maternity Leave"]) || 0,
        };

        setLeavePolicy(policyToSave);
        setSavedLeavePolicy(policyToSave);
        message.success("Leave policy saved successfully!");
    };

    // Reset leave policy
    const handleResetLeavePolicy = () => {
        const defaults = { ...DEFAULT_POLICY };

        setLeavePolicy(defaults);
        setSavedLeavePolicy(defaults);
        message.success("Leave policy reset successfully!");
    };

    // Year-wise history
    const historyYearLeaves = leaveData.filter(
        (item) => dayjs(item.fromDate).year() === historyYear
    );

    const yearlyLeaveReport = Object.values(
        historyYearLeaves.reduce((groups, item) => {
            const groupKey = `${item.employeeId}-${item.leaveType}`;

            if (!groups[groupKey]) {
                groups[groupKey] = {
                    key: groupKey,
                    employeeId: item.employeeId,
                    employeeName: item.employeeName,
                    department: item.department,
                    leaveType: item.leaveType,
                    totalDays: 0,
                    approvedDays: 0,
                    pendingDays: 0,
                    rejectedDays: 0,
                    requestCount: 0,
                };
            }

            const group = groups[groupKey];
            const days = Number(item.days || 0);

            group.totalDays += days;
            group.requestCount += 1;

            if (item.status === "Approved") group.approvedDays += days;
            if (item.status === "Pending") group.pendingDays += days;
            if (item.status === "Rejected") group.rejectedDays += days;

            return groups;
        }, {})
    );

    const historyYearOptions = Array.from(
        new Set([
            dayjs().year(),
            ...leaveData.map((item) => dayjs(item.fromDate).year()),
        ])
    )
        .sort((a, b) => b - a)
        .map((year) => ({
            value: year,
            label: String(year),
        }));

    const yearlyReportColumns = [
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
            title: "Requests",
            dataIndex: "requestCount",
            key: "requestCount",
            align: "center",
        },
        {
            title: "Total Days",
            dataIndex: "totalDays",
            key: "totalDays",
            align: "center",
        },
        {
            title: "Approved",
            dataIndex: "approvedDays",
            key: "approvedDays",
            render: (value) => <Tag color="green">{value}</Tag>,
        },
        {
            title: "Pending",
            dataIndex: "pendingDays",
            key: "pendingDays",
            render: (value) => <Tag color="orange">{value}</Tag>,
        },
        {
            title: "Rejected",
            dataIndex: "rejectedDays",
            key: "rejectedDays",
            render: (value) => <Tag color="red">{value}</Tag>,
        },
    ];

    // Export yearly Excel
    const handleExportYearlyExcel = () => {
        if (!yearlyLeaveReport.length) {
            message.warning("No leave history available to export");
            return;
        }

        const worksheet = XLSX.utils.json_to_sheet(
            yearlyLeaveReport.map((item) => ({
                "Employee ID": item.employeeId,
                "Employee Name": item.employeeName,
                Department: item.department,
                "Leave Type": item.leaveType,
                Requests: item.requestCount,
                "Total Days": item.totalDays,
                "Approved Days": item.approvedDays,
                "Pending Days": item.pendingDays,
                "Rejected Days": item.rejectedDays,
            }))
        );

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Yearly Leave Report");
        XLSX.writeFile(workbook, `Leave_Report_${historyYear}.xlsx`);

        message.success("Excel report downloaded successfully");
    };

    // Export yearly PDF
    const handleExportYearlyPDF = () => {
        if (!yearlyLeaveReport.length) {
            message.warning("No leave history available to export");
            return;
        }

        const doc = new jsPDF("landscape");

        doc.setFontSize(16);
        doc.text(`Year-wise Leave Report - ${historyYear}`, 14, 15);

        autoTable(doc, {
            startY: 25,
            head: [[
                "Employee ID", "Employee Name", "Department",
                "Leave Type", "Requests", "Total Days",
                "Approved", "Pending", "Rejected",
            ]],
            body: yearlyLeaveReport.map((item) => [
                item.employeeId, item.employeeName, item.department,
                item.leaveType, item.requestCount, item.totalDays,
                item.approvedDays, item.pendingDays, item.rejectedDays,
            ]),
            styles: { fontSize: 8, cellPadding: 3 },
            headStyles: { fillColor: [15, 118, 110] },
        });

        doc.save(`Leave_Report_${historyYear}.pdf`);
        message.success("PDF report downloaded successfully");
    };

    // Calendar
    const getLeaveCalendarData = (value) => {
        return leaveData.filter((leave) => {
            const from = dayjs(leave.fromDate);
            const to = dayjs(leave.toDate);

            return (
                value.isSame(from, "day") ||
                value.isSame(to, "day") ||
                (value.isAfter(from, "day") && value.isBefore(to, "day"))
            );
        });
    };

    const dateCellRender = (value) => {
        const dayLeaves = getLeaveCalendarData(value);

        return (
            <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {dayLeaves.map((leave) => (
                    <li key={leave.key}>
                        <Badge
                            status={
                                leave.status === "Approved"
                                    ? "success"
                                    : leave.status === "Pending"
                                        ? "warning"
                                        : "error"
                            }
                            text={`${leave.employeeName} - ${leave.leaveType}`}
                        />
                    </li>
                ))}
            </ul>
        );
    };

    const selectedDateLeaves = selectedCalendarDate
        ? getLeaveCalendarData(selectedCalendarDate)
        : [];

    const inputRules = [
        { required: true, message: "This field is required" },
    ];

    return (
        <div
            style={{
                padding: 24,
                background: pageBg,
                minHeight: "100vh",
                color: textColor,
            }}
        >
            <Title level={3} style={{ color: sidebar }}>
                Leave Management
            </Title>

            <Text type="secondary">
                Manage employee leave requests and approvals
            </Text>

            {/* Statistics */}
            <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                <Col xs={24} sm={12} lg={6}>
                    <Card>
                        <Statistic
                            title="Total Leaves"
                            value={totalLeaves}
                            prefix={<CalendarOutlined />}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card>
                        <Statistic
                            title="Pending"
                            value={pendingLeaves}
                            prefix={<ClockCircleOutlined />}
                            styles={{ content: { color: "#D97706" } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card>
                        <Statistic
                            title="Approved"
                            value={approvedLeaves}
                            prefix={<CheckCircleOutlined />}
                            styles={{ content: { color: primary } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                    <Card>
                        <Statistic
                            title="Rejected"
                            value={rejectedLeaves}
                            prefix={<CloseCircleOutlined />}
                            styles={{ content: { color: "#DC2626" } }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Leave Records */}
            <Card
                title="Leave Records"
                style={{ marginTop: 24, background: cardBg }}
                extra={
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleOpenAddModal}
                        style={{ background: primary, borderColor: primary }}
                    >
                        Apply Leave
                    </Button>
                }
            >
                <Space wrap style={{ marginBottom: 20 }}>
                    <Input
                        placeholder="Search employee..."
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        style={{ width: 220 }}
                        allowClear
                    />

                    <Select
                        value={selectedStatus}
                        onChange={setSelectedStatus}
                        style={{ width: 150 }}
                        options={[
                            { value: "All", label: "All Status" },
                            { value: "Pending", label: "Pending" },
                            { value: "Approved", label: "Approved" },
                            { value: "Rejected", label: "Rejected" },
                        ]}
                    />
                </Space>

                <Table
                    columns={columns}
                    dataSource={filteredData}
                    rowKey="key"
                    bordered
                    size="middle"
                    pagination={{
                        pageSize: 5,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} records`,
                    }}
                    scroll={{ x: 1250 }}
                    locale={{ emptyText: "No leave records found" }}
                />
            </Card>

            {/* Leave Calendar */}
            <Card title="Employee Leave Calendar" style={{ marginTop: 24 }}>
                <Calendar
                    cellRender={dateCellRender}
                    onSelect={(date) => {
                        setSelectedCalendarDate(date);
                        setIsCalendarModalOpen(true);
                    }}
                />
            </Card>

            <Modal
                title={
                    selectedCalendarDate
                        ? `Leave Details - ${selectedCalendarDate.format("DD MMM YYYY")}`
                        : "Leave Details"
                }
                open={isCalendarModalOpen}
                onCancel={() => setIsCalendarModalOpen(false)}
                footer={[
                    <Button
                        key="close"
                        onClick={() => setIsCalendarModalOpen(false)}
                    >
                        Close
                    </Button>,
                ]}
            >
                {selectedDateLeaves.length > 0 ? (
                    <Table
                        rowKey="key"
                        dataSource={selectedDateLeaves}
                        pagination={false}
                        scroll={{ x: 500 }}
                        columns={[
                            {
                                title: "Employee",
                                dataIndex: "employeeName",
                                key: "employeeName",
                            },
                            {
                                title: "Leave Type",
                                dataIndex: "leaveType",
                                key: "leaveType",
                            },
                            {
                                title: "Status",
                                dataIndex: "status",
                                key: "status",
                                render: statusTag,
                            },
                        ]}
                    />
                ) : (
                    <Empty description="No leave records on this date" />
                )}
            </Modal>

            {/* Employee-wise Details */}
            <Card
                title="Employee-wise Leave Details"
                style={{ marginTop: 24 }}
            >
                <Select
                    showSearch
                    allowClear
                    placeholder="Select Employee"
                    style={{
                        width: 300,
                        maxWidth: "100%",
                        marginBottom: 20,
                    }}
                    options={employeeOptions}
                    value={selectedLeaveEmployee}
                    onChange={setSelectedLeaveEmployee}
                    optionFilterProp="label"
                />

                {selectedLeaveEmployee && (
                    <>
                        <Row gutter={[16, 16]}>
                            <Col xs={12} md={6}>
                                <Card size="small">
                                    <Statistic
                                        title="Total Requests"
                                        value={employeeLeaveSummary.totalRequests}
                                    />
                                </Card>
                            </Col>

                            <Col xs={12} md={6}>
                                <Card size="small">
                                    <Statistic
                                        title="Approved Days"
                                        value={employeeLeaveSummary.approvedDays}
                                        suffix="Days"
                                    />
                                </Card>
                            </Col>

                            <Col xs={12} md={6}>
                                <Card size="small">
                                    <Statistic
                                        title="Pending Requests"
                                        value={employeeLeaveSummary.pendingRequests}
                                    />
                                </Card>
                            </Col>

                            <Col xs={12} md={6}>
                                <Card size="small">
                                    <Statistic
                                        title="Rejected Requests"
                                        value={employeeLeaveSummary.rejectedRequests}
                                    />
                                </Card>
                            </Col>
                        </Row>

                        <Table
                            style={{ marginTop: 20 }}
                            rowKey="key"
                            dataSource={selectedEmployeeLeaves}
                            pagination={{ pageSize: 5 }}
                            scroll={{ x: 900 }}
                            columns={[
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
                                },
                                {
                                    title: "Status",
                                    dataIndex: "status",
                                    key: "status",
                                    render: statusTag,
                                },
                            ]}
                        />
                    </>
                )}
            </Card>

            {/* Year-wise Leave History */}
            <Card
                title={`Leave History & Year-wise Report - ${historyYear}`}
                style={{ marginTop: 24 }}
                extra={
                    <Space wrap>
                        <Select
                            value={historyYear}
                            onChange={setHistoryYear}
                            options={historyYearOptions}
                            style={{ width: 120 }}
                        />

                        <Button
                            icon={<DownloadOutlined />}
                            onClick={handleExportYearlyExcel}
                        >
                            Excel
                        </Button>

                        <Button
                            danger
                            icon={<FilePdfOutlined />}
                            onClick={handleExportYearlyPDF}
                        >
                            PDF
                        </Button>
                    </Space>
                }
            >
                <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                    <Col xs={24} sm={8}>
                        <Card size="small">
                            <Statistic
                                title="Leave Requests"
                                value={historyYearLeaves.length}
                            />
                        </Card>
                    </Col>

                    <Col xs={24} sm={8}>
                        <Card size="small">
                            <Statistic
                                title="Approved Days"
                                value={historyYearLeaves
                                    .filter((item) => item.status === "Approved")
                                    .reduce(
                                        (sum, item) => sum + Number(item.days || 0),
                                        0
                                    )}
                                suffix="Days"
                            />
                        </Card>
                    </Col>

                    <Col xs={24} sm={8}>
                        <Card size="small">
                            <Statistic
                                title="Pending Requests"
                                value={historyYearLeaves.filter(
                                    (item) => item.status === "Pending"
                                ).length}
                            />
                        </Card>
                    </Col>
                </Row>

                <Table
                    columns={yearlyReportColumns}
                    dataSource={yearlyLeaveReport}
                    rowKey="key"
                    bordered
                    size="middle"
                    pagination={{ pageSize: 5 }}
                    scroll={{ x: 1100 }}
                    locale={{
                        emptyText: `No leave history found for ${historyYear}`,
                    }}
                />
            </Card>

            {/* Overall Leave Statistics */}
            <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
                <Col xs={24} sm={8}>
                    <Card>
                        <Statistic
                            title="Total Available Leaves"
                            value={totalAvailableLeaves}
                            suffix="Days"
                            prefix={<CalendarOutlined />}
                            styles={{ content: { color: sidebar } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={8}>
                    <Card>
                        <Statistic
                            title="Total Used Leaves"
                            value={totalUsedLeaves}
                            suffix="Days"
                            prefix={<CheckCircleOutlined />}
                            styles={{ content: { color: "#D97706" } }}
                        />
                    </Card>
                </Col>

                <Col xs={24} sm={8}>
                    <Card>
                        <Statistic
                            title="Total Remaining Leaves"
                            value={totalRemainingLeaves}
                            suffix="Days"
                            prefix={<ClockCircleOutlined />}
                            styles={{ content: { color: primary } }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Leave Policy */}
            <Card title="Leave Policy Settings" style={{ marginTop: 24 }}>
                <Row gutter={[16, 16]}>
                    {Object.keys(DEFAULT_POLICY).map((type) => (
                        <Col xs={24} md={8} key={type}>
                            <Typography.Text strong>
                                {type} (Days)
                            </Typography.Text>

                            <InputNumber
                                min={0}
                                max={365}
                                value={leavePolicy[type]}
                                onChange={(value) =>
                                    setLeavePolicy((prev) => ({
                                        ...prev,
                                        [type]: value ?? 0,
                                    }))
                                }
                                style={{ width: "100%", marginTop: 8 }}
                            />
                        </Col>
                    ))}
                </Row>

                <Space style={{ marginTop: 20 }}>
                    <Button
                        type="primary"
                        onClick={handleSaveLeavePolicy}
                        style={{ background: primary, borderColor: primary }}
                    >
                        Save Policy
                    </Button>

                    <Button onClick={handleResetLeavePolicy}>
                        Reset Default
                    </Button>
                </Space>
            </Card>

            {/* Employee Leave Balance */}
            <Card
                title="Employee Leave Balance"
                style={{ marginTop: 24 }}
            >
                <Space
                    wrap
                    style={{ marginBottom: 20, display: "flex" }}
                >
                    <Input
                        placeholder="Search Employee..."
                        prefix={<SearchOutlined />}
                        value={balanceSearch}
                        onChange={(e) => setBalanceSearch(e.target.value)}
                        allowClear
                        style={{ width: 230 }}
                    />

                    <Select
                        value={selectedDepartment}
                        onChange={setSelectedDepartment}
                        options={departmentOptions}
                        style={{ width: 180 }}
                    />

                    <Select
                        value={selectedYear}
                        onChange={setSelectedYear}
                        options={[2025, 2026, 2027, 2028].map((year) => ({
                            value: year,
                            label: year,
                        }))}
                        style={{ width: 120 }}
                    />

                    <Button
                        type="primary"
                        icon={<DownloadOutlined />}
                        onClick={handleExportBalanceExcel}
                        style={{ background: primary, borderColor: primary }}
                    >
                        Export Excel
                    </Button>

                    <Button
                        danger
                        icon={<FilePdfOutlined />}
                        onClick={handleExportBalancePDF}
                    >
                        Export PDF
                    </Button>
                </Space>

                <Table
                    columns={balanceColumns}
                    dataSource={filteredBalanceData}
                    rowKey="key"
                    bordered
                    pagination={{ pageSize: 5 }}
                    scroll={{ x: 1200 }}
                    locale={{ emptyText: "No employee records found" }}
                />
            </Card>

            {/* Add / Edit Leave Modal */}
            <Modal
                title={editingLeave ? "Edit Leave" : "Apply Leave"}
                open={isModalOpen}
                onCancel={handleCloseModal}
                footer={null}
                destroyOnHidden
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={
                        editingLeave ? handleUpdateLeave : handleAddLeave
                    }
                >
                    <Form.Item
                        label="Select Employee"
                        name="employeeId"
                        rules={inputRules}
                    >
                        <Select
                            placeholder="Select Employee"
                            showSearch
                            optionFilterProp="label"
                            options={employeeOptions}
                            onChange={(value) => {
                                const emp = employees.find(
                                    (item) => getEmployeeId(item) === value
                                );

                                form.setFieldsValue({
                                    employeeName: getEmployeeName(emp),
                                    department: getDepartment(emp),
                                });
                            }}
                        />
                    </Form.Item>

                    <Form.Item name="employeeName" hidden>
                        <Input />
                    </Form.Item>

                    <Form.Item
                        label="Department"
                        name="department"
                        rules={inputRules}
                    >
                        <Input disabled placeholder="Department" />
                    </Form.Item>

                    <Form.Item
                        label="Leave Type"
                        name="leaveType"
                        rules={inputRules}
                    >
                        <Select placeholder="Select Leave Type">
                            <Select.Option value="Casual Leave">
                                Casual Leave
                            </Select.Option>
                            <Select.Option value="Sick Leave">
                                Sick Leave
                            </Select.Option>
                            <Select.Option value="Earned Leave">
                                Earned Leave
                            </Select.Option>
                            <Select.Option value="Maternity Leave">
                                Maternity Leave
                            </Select.Option>
                            <Select.Option value="Unpaid Leave">
                                Unpaid Leave
                            </Select.Option>
                        </Select>
                    </Form.Item>

                    <Row gutter={12}>
                        <Col span={12}>
                            <Form.Item
                                label="From Date"
                                name="fromDate"
                                rules={inputRules}
                            >
                                <DatePicker
                                    style={{ width: "100%" }}
                                    format="DD-MM-YYYY"
                                />
                            </Form.Item>
                        </Col>

                        <Col span={12}>
                            <Form.Item
                                label="To Date"
                                name="toDate"
                                dependencies={["fromDate"]}
                                rules={[
                                    ...inputRules,
                                    ({ getFieldValue }) => ({
                                        validator(_, value) {
                                            const from = getFieldValue("fromDate");

                                            if (
                                                !value ||
                                                !from ||
                                                !value.isBefore(from, "day")
                                            ) {
                                                return Promise.resolve();
                                            }

                                            return Promise.reject(
                                                new Error(
                                                    "To Date must be on or after From Date"
                                                )
                                            );
                                        },
                                    }),
                                ]}
                            >
                                <DatePicker
                                    style={{ width: "100%" }}
                                    format="DD-MM-YYYY"
                                    disabledDate={(current) => {
                                        const from = form.getFieldValue("fromDate");

                                        return (
                                            from &&
                                            current &&
                                            current.isBefore(from, "day")
                                        );
                                    }}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Form.Item
                        label="Reason"
                        name="reason"
                        rules={inputRules}
                    >
                        <Input.TextArea
                            rows={3}
                            placeholder="Enter reason for leave"
                        />
                    </Form.Item>

                    <Form.Item>
                        <Space>
                            <Button
                                type="primary"
                                htmlType="submit"
                                style={{
                                    background: primary,
                                    borderColor: primary
                                }}
                            >
                                {editingLeave ? "Update Leave" : "Submit Leave"}
                            </Button>

                            <Button onClick={handleCloseModal}>
                                Cancel
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}

export default LeaveManagement;
