# GitHub Pre-upload Checklist

- [ ] Open this folder as the project root (the folder containing `package.json`).
- [ ] Run `npm install`.
- [ ] Run `npm run lint` and confirm it passes.
- [ ] Run `npm run build` and confirm it completes.
- [ ] Run `npm run dev` and open the app in a browser.
- [ ] Test default Admin login: `admin@example.com` / `Admin@123`.
- [ ] Create an Employee account and verify Employee login.
- [ ] Test Admin employee create, edit, delete, search, and export.
- [ ] Test Employee check-in and check-out; verify the record appears in Admin Attendance and Reports.
- [ ] Submit a leave request; approve/reject it in Admin Leave Management; verify Employee Leave History updates.
- [ ] Test profile/password settings and all theme options.
- [ ] Test Excel/PDF exports.
- [ ] Remove any real personal data or test accounts before publishing.
- [ ] Never commit real passwords, API keys, `.env` files, or private employee records.
- [ ] Remember: localStorage passwords and demo OTP are not production-secure.
