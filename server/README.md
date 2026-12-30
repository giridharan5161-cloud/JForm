# JForms — Node.js + SQLite Backend

This folder converts the JForms (Chennai Techs Form) app into a real **Node.js + Express + SQLite** backend while keeping your exact frontend UI.

## Setup (one-time)
1. Install **Node.js LTS** from https://nodejs.org/
2. Copy `.env.example` to `.env` and fill your SMTP / Green API values.
3. Run:
   ```powershell
   cd "d:\REVERSE ENGINERING\JOT_FORM\server"
   npm install
   npm start
   ```
4. Open **http://localhost:3004/**

## Database
SQLite database is created automatically at `server/data/jforms.db` with tables:
- `users` (RBAC: `admin`, `manager`, `user`, masked WhatsApp, scrypt password hash, approval status)
- `forms` (soft-delete to `Trash`, Admin-only permanent delete)
- `submissions`
- `audit_logs` (IP address returned **only** to `admin` role server-side)
- `settings`
