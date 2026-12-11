/* eslint-disable react-refresh/only-export-components */

import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

const EmployeeContext = createContext();

const initialEmployees = [
    {
        key: 1,
        EmpId: "EMP001",
        Name: "John Doe",
        Position: "Software Engineer",
        Department: "IT",
        Email: "employee@gmail.com",
        age: 25,
        Phone: "1234567890",
        Status: "Active",
        photo: "",
        DOB: "2001-02-15",
        Gender: "Male",
        Address: "Chennai, Tamil Nadu",
        JoiningDate: "2024-01-10",
        EmploymentType: "Full-time",
        ReportingManager: "Alex Morgan",
        Salary: 45000,
        attendance: {
            present: 20,
            absent: 1,
            onLeave: 2,
            halfDay: 1
        },
        leave: {
            allocated: 20,
            used: 5,
            pending: 1,
            approved: 4
        },
        projects: [
            {
                name: "HRMS Portal",
                status: "In Progress",
                progress: 70
            },
            {
                name: "Employee Dashboard",
                status: "Completed",
                progress: 100
            }
        ],
        tasks: {
            total: 24,
            completed: 18,
            pending: 6
        }
    },
    {
        key: 2,
        EmpId: "EMP002",
        Name: "Jane Smith",
        Position: "Product Manager",
        Department: "Product",
        Email: "jane.smith@gmail.com",
        age: 30,
        Phone: "0987654321",
        Status: "Active",
        photo: "",
        DOB: "1996-04-20",
        Gender: "Female",
        Address: "Coimbatore, Tamil Nadu",
        JoiningDate: "2023-06-01",
        EmploymentType: "Full-time",
        ReportingManager: "Robert Lee",
        Salary: 60000,
        leave: {
            allocated: 24,
            used: 6,
            pending: 0,
            approved: 6
        },
        projects: [
            {
                name: "Product Revamp",
                status: "In Progress",
                progress: 45
            }
        ],
        tasks: {
            total: 16,
            completed: 10,
            pending: 6
        }
    }
];

// Create employee record from Signup account
function createEmployeeFromAccount(account, index) {
    const fullName = [
        account.firstName,
        account.lastName
    ].filter(Boolean).join(" ");

    return {
        key: account.employeeId || `signup-${index}`,
        EmpId: account.employeeId || account.EmpId || "",
        Name: fullName || account.name || "Employee",
        Position: account.Position || account.position || "Employee",
        Department: account.Department || account.department || "",
        Email: account.email || account.Email || "",
        age: account.age || "",
        Phone: account.Phone || account.phone || "",
        Status: account.Status || "Active",
        photo: account.photo || "",
        DOB: account.DOB || "",
        Gender: account.Gender || "",
        Address: account.Address || "",
        JoiningDate: account.JoiningDate || "",
        EmploymentType: account.EmploymentType || "",
        ReportingManager: account.ReportingManager || "",
        Salary: account.Salary || 0,
        attendance: {
            present: 0,
            absent: 0,
            onLeave: 0,
            halfDay: 0
        },
        leave: {
            allocated: 0,
            used: 0,
            pending: 0,
            approved: 0
        },
        projects: [],
        tasks: {
            total: 0,
            completed: 0,
            pending: 0
        }
    };
}

function getInitialEmployees() {
    try {
        const savedEmployees = JSON.parse(
            localStorage.getItem("hrms_employees") || "null"
        );

        const accounts = JSON.parse(
            localStorage.getItem("hrms_employee_accounts") || "[]"
        );

        const baseEmployees = Array.isArray(savedEmployees)
            ? savedEmployees
            : initialEmployees;

        const mergedEmployees = [...baseEmployees];

        accounts.forEach((account, index) => {
            const accountId =
                account.employeeId ||
                account.EmpId ||
                account.empId;

            const accountEmail = (
                account.email ||
                account.Email ||
                ""
            ).toLowerCase();

            const existingIndex = mergedEmployees.findIndex((emp) => {
                const empId = emp.EmpId || emp.employeeId || "";

                const empEmail = (
                    emp.Email ||
                    emp.email ||
                    ""
                ).toLowerCase();

                return (
                    (accountId && empId === accountId) ||
                    (accountEmail && empEmail === accountEmail)
                );
            });

            if (existingIndex !== -1) {
                const existing = mergedEmployees[existingIndex];

                // Preserve existing employee/Admin details
                mergedEmployees[existingIndex] = {
                    ...createEmployeeFromAccount(account, index),
                    ...existing,
                    EmpId: existing.EmpId || accountId,
                    Email: existing.Email || accountEmail
                };
            } else {
                mergedEmployees.push(
                    createEmployeeFromAccount(account, index)
                );
            }
        });

        return mergedEmployees;

    } catch (error) {
        console.error("Employee loading error:", error);
        return initialEmployees;
    }
}

export function EmployeeProvider({ children }) {
    const [employees, setEmployees] = useState(getInitialEmployees);

    useEffect(() => {
        localStorage.setItem(
            "hrms_employees",
            JSON.stringify(employees)
        );
    }, [employees]);

    return (
        <EmployeeContext.Provider
            value={{ employees, setEmployees }}
        >
            {children}
        </EmployeeContext.Provider>
    );
}

export function useEmployees() {
    return useContext(EmployeeContext);
}
