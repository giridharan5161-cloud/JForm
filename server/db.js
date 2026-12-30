/* ==========================================================================
   JForms (Chennai Techs Form) — SQLite Database Schema & Helpers
   Uses Node.js built-in node:sqlite (zero native C++ build tools required!)
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const { DatabaseSync } = require("node:sqlite");

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "jforms.db");
const db = new DatabaseSync(dbPath);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    whatsapp_masked TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','manager','user')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','inactive','rejected')),
    mfa_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS forms (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'form',
    description TEXT NOT NULL DEFAULT '',
    fields_json TEXT NOT NULL DEFAULT '[]',
    settings_json TEXT NOT NULL DEFAULT '{}',
    submissions_count INTEGER NOT NULL DEFAULT 0,
    trashed INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0,
    starred INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    form_id TEXT NOT NULL,
    entries_json TEXT NOT NULL,
    submitted_at TEXT NOT NULL,
    FOREIGN KEY (form_id) REFERENCES forms(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    category TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workspace_labels (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workspace_teams (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    emoji TEXT NOT NULL DEFAULT '🚀'
  );
`);

// Safe migrations for extended builder/workspace columns on forms
const formCols = new Set(db.prepare("PRAGMA table_info(forms)").all().map((c) => c.name));
const formMigrations = [
  ["label_ids_json", "TEXT NOT NULL DEFAULT '[]'"],
  ["team_id", "TEXT DEFAULT NULL"],
  ["theme", "TEXT NOT NULL DEFAULT 'default'"],
  ["custom_css", "TEXT NOT NULL DEFAULT ''"],
  ["form_width", "INTEGER NOT NULL DEFAULT 752"],
  ["accent_color", "TEXT NOT NULL DEFAULT '#0a1551'"],
  ["created_at", "INTEGER NOT NULL DEFAULT 0"]
];
for (const [col, def] of formMigrations) {
  if (!formCols.has(col)) {
    db.exec(`ALTER TABLE forms ADD COLUMN ${col} ${def}`);
  }
}

function logAudit(actor, action, category, ip) {
  db.prepare(
    `INSERT INTO audit_logs (actor, action, category, ip_address, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(actor || "system", action, category || "General", ip || "127.0.0.1", new Date().toISOString());
}

module.exports = { db, logAudit };
