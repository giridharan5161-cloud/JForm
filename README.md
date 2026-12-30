# Chennai Techs Form (JForm)

A fast, modern, responsive **Form Builder, Checklist Generator & Workspace** platform with Role-Based Access Control (**Admin → Manager → User**), **MFA (WhatsApp OTP, Email OTP & Google Authenticator TOTP with local QR code)**, **Green API WhatsApp Group Auto-Notifications**, **Excel/CSV Checklist Auto-Import**, and a ready-to-run **Node.js + Express + SQLite** backend.

---

## ✨ Key Features

- **Workspace & Live Form Builder** (`index.html`, `builder.html`, `view.html`)
  - Drag-and-drop Form Builder with Undo/Redo, Themes, Design controls, Custom CSS, Preview mode, Settings, and live Publish links (`view.html?id=<id>`).
  - Clean empty-state dashboard with a responsive **3D moving silk wave** background (`js/wave-bg.js`).
  - **Shiny Navy Blue** colorful theme with full **Light & Dark Mode** support.
  - **Trash-first soft delete**: deleting files moves them to **Trash**; only **Administrators** can empty Trash or permanently delete items.
- **Excel / CSV → Auto Checklist Form Generator** (`js/excel-importer.js`)
  - Upload `.xlsx`, `.xls`, `.csv`, or `.tsv` spreadsheets (or try the built-in sample checklist).
  - Automatically detects checklist rows vs. form columns, maps field types (`Checklist`, `Single Choice`, `Dropdown`, `Full Name`, `Email`, `Phone`, `Date Picker`, `Long Text`, etc.), and opens the generated form directly in the Builder.
- **Users & Role Management** (`account.html#users`)
  - Strict permission hierarchy: **Admin → Manager → User**.
  - Single & Bulk user creation with mandatory **Email**, **WhatsApp Number** (masked as `98******10`), and **Password** (hashed with SHA-256 in browser mode / `scrypt` in Node backend).
  - Admin Approval workflow for new sign-ups (`pending → approved / inactive / rejected`).
  - Individual **Edit Profile** modal (accessible from the top-right avatar) with Password Change, **MFA settings**, and **Clear Cache**.
- **Security, MFA & Integrations** (`account.html#security`)
  - **Zero-flash Login Gate**: only the Login / Sign Up screen is shown until authenticated.
  - **MFA (Any 1 Method)**: **WhatsApp OTP**, **Email OTP**, and **Google Authenticator (TOTP)** with **locally generated QR Code + Setup Key** and **real RFC 6238 HMAC-SHA1 verification**.
  - **Connected Authenticator Devices** tracking with Device Name & Model.
  - **Password Policy**: `Low` (6+ chars), `Medium` (8+ & number), `High` (12+, uppercase, number, symbol).
  - **SMTP Presets**: Google (Gmail/Workspace), GoDaddy, Outlook / Microsoft 365, and Custom SMTP.
  - **Green API**: WhatsApp Group discovery & automatic form-completion summaries.
- **Account History (Audit Log)** (`account.html#history`)
  - Aligned sticky-header table with smooth scrolling, pagination (`Prev` / `Next` / `Show More` / `10, 25, 50 per page`).
  - **Admin-only IP Address** visibility (completely hidden from Manager & User roles).
- **Node.js + Express + SQLite Backend** (`server/`)
  - Complete REST API with server-side RBAC, `scrypt` password hashing, SQLite database (`server/data/jforms.db`), Trash-first deletion, server-side IP audit stripping, and Green API forwarding.

---

## 📁 Project Structure

```text
JForm/
├── index.html             # Login Gate & main workspace dashboard
├── builder.html           # Form Builder editor
├── view.html              # Live standalone published form viewer
├── account.html           # Users & Roles, Settings, Security, History, Usage
├── css/                   # Theme, layout, modal, builder & responsive styles
├── js/                    # Frontend controllers, wave canvas, Excel importer
├── assets/                # Fonts, product icons, integration & template assets
├── server/                # Node.js + Express + SQLite backend
│   ├── server.js
│   ├── db.js
│   ├── package.json
│   ├── .env.example
│   └── README.md
├── Dockerfile             # Production container image (Node 20 Alpine)
├── docker-compose.yml     # One-command container + persistent SQLite volume
├── .dockerignore
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Option 1: Docker (Recommended)
```powershell
docker compose up --build -d
```
Open **`http://localhost:3004/`**. SQLite data is persisted safely inside the `jform_data` Docker volume.

### Option 2: Static Frontend Preview
Serve the project root over HTTP (e.g. VS Code Live Server or PowerShell HTTP listener) and open:
- **Dashboard / Login:** `http://localhost:3004/`
- **Users, Settings & Security:** `http://localhost:3004/account.html`
- **Form Builder:** `http://localhost:3004/builder.html`

### Option 2: Full Node.js + SQLite Backend
1. Install **Node.js LTS** from [https://nodejs.org/](https://nodejs.org/)
2. Configure environment variables:
   ```powershell
   cd server
   copy .env.example .env
   ```
   Fill in your SMTP and optional Green API credentials inside `server/.env`.
3. Install dependencies and start the server:
   ```powershell
   npm install
   npm start
   ```
4. Open **`http://localhost:3004/`**. The first user who signs up automatically receives the **`admin`** role.

---

## 🔒 Security Notes

- In **static/browser mode**, data is stored in `localStorage` for fast prototyping. Do not store real sensitive passwords or API tokens in browser storage.
- In **Node.js backend mode**, passwords are stored as salted `scrypt` hashes, IP addresses are returned **only** to `admin` users server-side, and SMTP / Green API secrets stay safely in `server/.env`.
- Google Authenticator QR codes are generated **100% locally in the browser** (`qrcode.min.js`), so TOTP secrets are never sent to external image servers.
- `.gitignore` excludes `node_modules/`, `.env`, and SQLite database files (`*.db`).
