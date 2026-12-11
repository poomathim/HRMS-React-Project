# HRMS Portal

A frontend-only Human Resource Management System built with React, Vite, React Router and Ant Design. The current demo stores accounts and HR records in the browser's `localStorage`; it does not use a backend or database.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Quality checks

```bash
npm run lint
npm run build
```

## Demo admin login

- Email: `admin@example.com`
- Password: `Admin@123`

The password-recovery flow is demo-only. Use OTP `123456`; no email/SMS service is connected.

## Main modules

- Admin: Dashboard, Employees, Attendance, Leave Management, Reports, Settings
- Employee: Dashboard, Profile, Attendance, Apply Leave, Leave History, Settings
- Shared: role-protected routes, layouts, theme preferences, local browser storage

## Important limitations

This project is a frontend demonstration, not a production HRMS. Passwords and records are stored in browser `localStorage` and are not securely protected. A real deployment needs a backend API, database, server-side authentication, password hashing, authorization checks, and a real OTP/email provider.
