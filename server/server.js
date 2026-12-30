/* ==========================================================================
   JForms (Chennai Techs Form) — Node.js + Express + SQLite Server
   Run: npm install && npm start
   Serves frontend on http://localhost:3004 + full REST API with RBAC
   ========================================================================== */
require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const nodemailer = require("nodemailer");
const { db, logAudit } = require("./db");
const { generateSubmissionPdfBuffer } = require("./pdf");

const app = express();
const PORT = Number(process.env.PORT || 3004);
const ROOT_DIR = path.join(__dirname, "..");

app.use(express.json({ limit: "15mb" }));

// Persistent SQLite sessions (7-day expiry)
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function createSession(userId) {
  const token = crypto.randomBytes(24).toString("hex");
  const now = Date.now();
  db.prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(now);
  db.prepare(`INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`).run(
    token, userId, now, now + SESSION_TTL_MS
  );
  return token;
}

function getSession(token) {
  if (!token) return null;
  const row = db.prepare(`SELECT token, user_id AS userId, expires_at AS expiresAt FROM sessions WHERE token = ?`).get(token);
  if (!row) return null;
  if (row.expiresAt < Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
    return null;
  }
  return row;
}

function deleteSession(token) {
  if (!token) return;
  db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
}

function hashPassword(pw, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(pw, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, key] = stored.split(":");
  const derived = crypto.scryptSync(String(pw), salt, 64);
  return crypto.timingSafeEqual(Buffer.from(key, "hex"), derived);
}

function maskPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length <= 4) return "*".repeat(Math.max(4, digits.length));
  return digits.slice(0, 2) + "*".repeat(digits.length - 4) + digits.slice(-2);
}

function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (fwd ? String(fwd).split(",")[0].trim() : req.socket?.remoteAddress) || "127.0.0.1";
}

function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const sess = getSession(token);
  if (!sess) return res.status(401).json({ error: "Authentication required" });
  const user = db.prepare(`SELECT id, name, email, role, status, whatsapp_masked AS whatsappMasked FROM users WHERE id = ?`).get(sess.userId);
  if (!user || user.status !== "approved") {
    deleteSession(token);
    return res.status(403).json({ error: "Account not active or approved" });
  }
  req.authToken = token;
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions" });
    }
    next();
  };
}

// ---------- AUTH ----------
app.post("/api/auth/signup", (req, res) => {
  const { name, email, whatsapp, password } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!name || !cleanEmail || !whatsapp || String(whatsapp).replace(/\D/g, "").length < 10 || !password || password.length < 6) {
    return res.status(400).json({ error: "Name, Email, valid WhatsApp (10+ digits), and Password (6+ chars) are required." });
  }
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(cleanEmail);
  if (existing) return res.status(409).json({ error: "Email already registered." });

  const id = "usr_" + Date.now();
  const masked = maskPhone(whatsapp);
  const count = db.prepare(`SELECT COUNT(*) AS c FROM users`).get().c;
  const role = count === 0 ? "admin" : "user";
  const status = count === 0 ? "approved" : "pending";

  db.prepare(`
    INSERT INTO users (id, name, email, whatsapp_masked, password_hash, role, status, mfa_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '{}', ?)
  `).run(id, name.trim(), cleanEmail, masked, hashPassword(password), role, status, new Date().toISOString());

  logAudit(cleanEmail, `Registered (${status})`, "Auth", clientIp(req));
  res.status(201).json({ id, name, email: cleanEmail, whatsappMasked: masked, role, status });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  const user = db.prepare(`SELECT * FROM users WHERE email = ?`).get(cleanEmail);
  if (!user || !verifyPassword(password || "", user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  if (user.status === "pending") return res.status(403).json({ error: "Account awaiting Administrator approval" });
  if (user.status === "inactive") return res.status(403).json({ error: "Account is inactive" });
  if (user.status === "rejected") return res.status(403).json({ error: "Registration was rejected" });

  const token = createSession(user.id);
  logAudit(user.email, "Logged in", "Auth", clientIp(req));

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, whatsappMasked: user.whatsapp_masked }
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post("/api/auth/logout", (req, res) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (token) deleteSession(token);
  res.json({ ok: true });
});

app.post("/api/auth/change-password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters" });
  }
  const row = db.prepare(`SELECT id, email, password_hash FROM users WHERE id = ?`).get(req.user.id);
  if (!row || (currentPassword && !verifyPassword(currentPassword, row.password_hash))) {
    return res.status(401).json({ error: "Current password is incorrect" });
  }
  db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(newPassword), row.id);
  logAudit(row.email, "Changed password", "Auth", clientIp(req));
  res.json({ ok: true });
});

// ---------- USERS & ROLES (Admin > Manager > User) ----------
app.get("/api/users", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const rows = db.prepare(`SELECT id, name, email, whatsapp_masked AS whatsappMasked, role, status, created_at AS createdAt FROM users ORDER BY created_at DESC`).all();
  res.json(rows);
});

app.post("/api/users", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const { name, email, whatsapp, password, role, status } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!name || !cleanEmail || !whatsapp || String(whatsapp).replace(/\D/g, "").length < 10 || !password || String(password).length < 6) {
    return res.status(400).json({ error: "Name, Email, valid WhatsApp (10+ digits), and Password (6+ chars) are required." });
  }
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(cleanEmail);
  if (existing) return res.status(409).json({ error: "User with this email already exists." });

  const requestedRole = ["admin", "manager", "user"].includes(role) ? role : "user";
  const finalRole = req.user.role === "admin" ? requestedRole : "user";
  const finalStatus = ["pending", "approved", "inactive", "rejected"].includes(status) ? status : "approved";
  const id = "usr_" + Date.now() + "_" + crypto.randomBytes(2).toString("hex");
  const masked = maskPhone(whatsapp);
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (id, name, email, whatsapp_masked, password_hash, role, status, mfa_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '{}', ?)
  `).run(id, String(name).trim(), cleanEmail, masked, hashPassword(password), finalRole, finalStatus, createdAt);

  logAudit(req.user.email, `Added ${finalRole}: ${cleanEmail}`, "Users", clientIp(req));
  res.status(201).json({ id, name: String(name).trim(), email: cleanEmail, whatsappMasked: masked, role: finalRole, status: finalStatus, createdAt });
});

app.patch("/api/users/:id", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const { role, status, name, whatsapp, password } = req.body || {};
  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.params.id);
  if (!target) return res.status(404).json({ error: "User not found" });

  if (role && role !== target.role && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only Administrators can change roles" });
  }
  if (password && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only Administrators can reset another user's password" });
  }
  const nextRole = role && ["admin", "manager", "user"].includes(role) ? role : target.role;
  const nextStatus = status && ["pending", "approved", "inactive", "rejected"].includes(status) ? status : target.status;
  const nextName = name && String(name).trim() ? String(name).trim() : target.name;
  const nextWa = whatsapp && String(whatsapp).replace(/\D/g, "").length >= 10 ? maskPhone(whatsapp) : target.whatsapp_masked;
  const nextHash = password && String(password).length >= 6 ? hashPassword(password) : target.password_hash;

  db.prepare(`UPDATE users SET name = ?, whatsapp_masked = ?, password_hash = ?, role = ?, status = ? WHERE id = ?`).run(
    nextName, nextWa, nextHash, nextRole, nextStatus, target.id
  );
  if (nextStatus !== "approved") {
    db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(target.id);
  }
  logAudit(req.user.email, `Updated user ${target.email} (${nextRole}, ${nextStatus})`, "Users", clientIp(req));
  res.json({ id: target.id, name: nextName, email: target.email, whatsappMasked: nextWa, role: nextRole, status: nextStatus });
});

app.delete("/api/users/:id", requireAuth, requireRole("admin"), (req, res) => {
  const info = db.prepare(`DELETE FROM users WHERE id = ?`).run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: "User not found" });
  logAudit(req.user.email, `Deleted user ${req.params.id}`, "Users", clientIp(req));
  res.json({ ok: true });
});

function safeJsonParse(raw, fallback) {
  try { return JSON.parse(raw); } catch { return fallback; }
}

function mapFormRow(r) {
  return {
    id: r.id,
    title: r.title,
    type: r.type || "form",
    description: r.description || "",
    fields: safeJsonParse(r.fields_json || "[]", []),
    settings: safeJsonParse(r.settings_json || "{}", {}),
    theme: r.theme || "default",
    customCss: r.custom_css || "",
    formWidth: Number(r.form_width || 752),
    accentColor: r.accent_color || "#0a1551",
    submissions: Number(r.submissions_count || 0),
    starred: Boolean(r.starred),
    archived: Boolean(r.archived),
    trashed: Boolean(r.trashed),
    labelIds: safeJsonParse(r.label_ids_json || "[]", []),
    teamId: r.team_id || null,
    createdAt: Number(r.created_at || r.updated_at || Date.now()),
    updatedAt: Number(r.updated_at || Date.now())
  };
}

// ---------- WORKSPACE SNAPSHOT (Forms + Labels + Teams) ----------
app.get("/api/workspace", requireAuth, (req, res) => {
  const assets = db.prepare(`SELECT * FROM forms ORDER BY updated_at DESC`).all().map(mapFormRow);
  const labels = db.prepare(`SELECT id, name, color FROM workspace_labels ORDER BY rowid ASC`).all();
  const teams = db.prepare(`SELECT id, name, emoji FROM workspace_teams ORDER BY rowid ASC`).all();
  res.json({ assets, labels, teams });
});

// ---------- LABELS & TEAMS ----------
app.post("/api/labels", requireAuth, (req, res) => {
  const { id, name, color } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "Label name required" });
  const lid = id || ("lbl_" + Date.now());
  const cleanName = String(name).trim();
  const cleanColor = String(color || "#2563eb");
  db.prepare(`INSERT INTO workspace_labels (id, name, color) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, color=excluded.color`).run(lid, cleanName, cleanColor);
  logAudit(req.user.email, `Created label "${cleanName}"`, "Workspace", clientIp(req));
  res.status(201).json({ id: lid, name: cleanName, color: cleanColor });
});

app.delete("/api/labels/:id", requireAuth, requireRole("admin"), (req, res) => {
  const lid = req.params.id;
  db.prepare(`DELETE FROM workspace_labels WHERE id = ?`).run(lid);
  // Remove deleted label from any form's label_ids_json
  const rows = db.prepare(`SELECT id, label_ids_json FROM forms`).all();
  const upd = db.prepare(`UPDATE forms SET label_ids_json = ? WHERE id = ?`);
  for (const r of rows) {
    const arr = safeJsonParse(r.label_ids_json || "[]", []);
    if (arr.includes(lid)) {
      upd.run(JSON.stringify(arr.filter((x) => x !== lid)), r.id);
    }
  }
  logAudit(req.user.email, `Deleted label ${lid}`, "Workspace", clientIp(req));
  res.json({ ok: true });
});

app.post("/api/teams", requireAuth, (req, res) => {
  const { id, name, emoji } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: "Team name required" });
  const tid = id || ("tm_" + Date.now());
  const cleanName = String(name).trim();
  const cleanEmoji = String(emoji || "🚀");
  db.prepare(`INSERT INTO workspace_teams (id, name, emoji) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, emoji=excluded.emoji`).run(tid, cleanName, cleanEmoji);
  logAudit(req.user.email, `Created team "${cleanName}"`, "Workspace", clientIp(req));
  res.status(201).json({ id: tid, name: cleanName, emoji: cleanEmoji });
});

app.delete("/api/teams/:id", requireAuth, requireRole("admin"), (req, res) => {
  const tid = req.params.id;
  db.prepare(`DELETE FROM workspace_teams WHERE id = ?`).run(tid);
  db.prepare(`UPDATE forms SET team_id = NULL WHERE team_id = ?`).run(tid);
  logAudit(req.user.email, `Deleted team ${tid}`, "Workspace", clientIp(req));
  res.json({ ok: true });
});

// ---------- FORMS (Permanent SQLite persistence; Trash-first soft delete; Admin-only permanent delete) ----------
app.get("/api/forms", requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM forms ORDER BY updated_at DESC`).all();
  res.json(rows.map(mapFormRow));
});

app.get("/api/forms/:id", requireAuth, (req, res) => {
  const r = db.prepare(`SELECT * FROM forms WHERE id = ?`).get(req.params.id);
  if (!r) return res.status(404).json({ error: "Form not found" });
  res.json(mapFormRow(r));
});

app.get("/api/forms/:id/submissions", requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT id, form_id AS formId, entries_json, submitted_at AS submittedAt FROM submissions WHERE form_id = ? ORDER BY submitted_at DESC`).all(req.params.id);
  res.json(rows.map((r) => ({ id: r.id, formId: r.formId, submittedAt: r.submittedAt, entries: safeJsonParse(r.entries_json || "[]", []) })));
});

app.get("/api/public/forms/:id", (req, res) => {
  const r = db.prepare(`SELECT * FROM forms WHERE id = ? AND trashed = 0`).get(req.params.id);
  if (!r) return res.status(404).json({ error: "Form not found" });
  const mapped = mapFormRow(r);
  res.json({
    id: mapped.id,
    title: mapped.title,
    description: mapped.description,
    fields: mapped.fields,
    settings: mapped.settings,
    theme: mapped.theme,
    customCss: mapped.customCss,
    formWidth: mapped.formWidth,
    accentColor: mapped.accentColor,
    submissions: mapped.submissions
  });
});

app.post("/api/forms", requireAuth, (req, res) => {
  const body = req.body || {};
  const formId = body.id || ("ast_" + Date.now() + "_" + crypto.randomBytes(2).toString("hex"));
  const existing = db.prepare(`SELECT * FROM forms WHERE id = ?`).get(formId);
  const now = Date.now();
  const title = body.title !== undefined ? String(body.title).trim() || "Untitled Form" : (existing?.title || "Untitled Form");
  const type = body.type !== undefined ? String(body.type) : (existing?.type || "form");
  const description = body.description !== undefined ? String(body.description) : (existing?.description || "");
  const fieldsJson = body.fields !== undefined ? JSON.stringify(body.fields) : (existing?.fields_json || "[]");
  const settingsJson = body.settings !== undefined ? JSON.stringify(body.settings) : (existing?.settings_json || "{}");
  const theme = body.theme !== undefined ? String(body.theme) : (existing?.theme || "default");
  const customCss = body.customCss !== undefined ? String(body.customCss) : (existing?.custom_css || "");
  const formWidth = body.formWidth !== undefined ? Number(body.formWidth) || 752 : (existing?.form_width || 752);
  const accentColor = body.accentColor !== undefined ? String(body.accentColor) : (existing?.accent_color || "#0a1551");
  const starred = body.starred !== undefined ? (body.starred ? 1 : 0) : (existing?.starred || 0);
  const archived = body.archived !== undefined ? (body.archived ? 1 : 0) : (existing?.archived || 0);
  const trashed = body.trashed !== undefined ? (body.trashed ? 1 : 0) : (existing?.trashed || 0);
  const labelIdsJson = body.labelIds !== undefined ? JSON.stringify(Array.isArray(body.labelIds) ? body.labelIds : []) : (existing?.label_ids_json || "[]");
  const teamId = body.teamId !== undefined ? (body.teamId || null) : (existing?.team_id || null);
  const createdAt = existing ? (existing.created_at || now) : (Number(body.createdAt) || now);
  const submissionsCount = body.submissions !== undefined ? Number(body.submissions) || 0 : (existing?.submissions_count || 0);

  db.prepare(`
    INSERT INTO forms (
      id, title, type, description, fields_json, settings_json,
      submissions_count, trashed, archived, starred,
      label_ids_json, team_id, theme, custom_css, form_width, accent_color,
      created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title=excluded.title,
      type=excluded.type,
      description=excluded.description,
      fields_json=excluded.fields_json,
      settings_json=excluded.settings_json,
      submissions_count=excluded.submissions_count,
      trashed=excluded.trashed,
      archived=excluded.archived,
      starred=excluded.starred,
      label_ids_json=excluded.label_ids_json,
      team_id=excluded.team_id,
      theme=excluded.theme,
      custom_css=excluded.custom_css,
      form_width=excluded.form_width,
      accent_color=excluded.accent_color,
      updated_at=excluded.updated_at
  `).run(
    formId, title, type, description, fieldsJson, settingsJson,
    submissionsCount, trashed, archived, starred,
    labelIdsJson, teamId, theme, customCss, formWidth, accentColor,
    createdAt, now
  );
  if (!existing) {
    logAudit(req.user.email, `Created ${type} "${title}"`, "Forms", clientIp(req));
  }
  const saved = db.prepare(`SELECT * FROM forms WHERE id = ?`).get(formId);
  res.json(mapFormRow(saved));
});

app.patch("/api/forms/:id", requireAuth, (req, res) => {
  const formId = req.params.id;
  const existing = db.prepare(`SELECT * FROM forms WHERE id = ?`).get(formId);
  if (!existing) return res.status(404).json({ error: "Form not found" });
  const body = req.body || {};
  const now = Date.now();
  const title = body.title !== undefined ? String(body.title).trim() || existing.title : existing.title;
  const description = body.description !== undefined ? String(body.description) : existing.description;
  const fieldsJson = body.fields !== undefined ? JSON.stringify(body.fields) : existing.fields_json;
  const settingsJson = body.settings !== undefined ? JSON.stringify(body.settings) : existing.settings_json;
  const theme = body.theme !== undefined ? String(body.theme) : existing.theme;
  const customCss = body.customCss !== undefined ? String(body.customCss) : existing.custom_css;
  const formWidth = body.formWidth !== undefined ? Number(body.formWidth) || 752 : existing.form_width;
  const accentColor = body.accentColor !== undefined ? String(body.accentColor) : existing.accent_color;
  const starred = body.starred !== undefined ? (body.starred ? 1 : 0) : existing.starred;
  const archived = body.archived !== undefined ? (body.archived ? 1 : 0) : existing.archived;
  const trashed = body.trashed !== undefined ? (body.trashed ? 1 : 0) : existing.trashed;
  const labelIdsJson = body.labelIds !== undefined ? JSON.stringify(Array.isArray(body.labelIds) ? body.labelIds : []) : existing.label_ids_json;
  const teamId = body.teamId !== undefined ? (body.teamId || null) : existing.team_id;
  const submissionsCount = body.submissions !== undefined ? Number(body.submissions) || 0 : existing.submissions_count;

  db.prepare(`
    UPDATE forms SET
      title=?, description=?, fields_json=?, settings_json=?,
      submissions_count=?, trashed=?, archived=?, starred=?,
      label_ids_json=?, team_id=?, theme=?, custom_css=?, form_width=?, accent_color=?, updated_at=?
    WHERE id=?
  `).run(
    title, description, fieldsJson, settingsJson,
    submissionsCount, trashed, archived, starred,
    labelIdsJson, teamId, theme, customCss, formWidth, accentColor, now, formId
  );
  const saved = db.prepare(`SELECT * FROM forms WHERE id = ?`).get(formId);
  res.json(mapFormRow(saved));
});

app.post("/api/forms/:id/trash", requireAuth, (req, res) => {
  db.prepare(`UPDATE forms SET trashed = 1, updated_at = ? WHERE id = ?`).run(Date.now(), req.params.id);
  logAudit(req.user.email, `Moved form ${req.params.id} to Trash`, "Forms", clientIp(req));
  res.json({ ok: true });
});

app.delete("/api/forms/:id", requireAuth, requireRole("admin"), (req, res) => {
  db.prepare(`DELETE FROM forms WHERE id = ? AND trashed = 1`).run(req.params.id);
  logAudit(req.user.email, `Permanently deleted form ${req.params.id}`, "Trash", clientIp(req));
  res.json({ ok: true });
});

// ---------- PERSISTENT SETTINGS (Org, Profile, Security/MFA, Green API) ----------
function readSetting(key, fallback) {
  const row = db.prepare(`SELECT value_json FROM settings WHERE key = ?`).get(key);
  return row ? safeJsonParse(row.value_json, fallback) : fallback;
}

function writeSetting(key, value) {
  db.prepare(`INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json`).run(
    key, JSON.stringify(value)
  );
}

app.get("/api/settings", requireAuth, (req, res) => {
  const org = readSetting("org", null);
  const profile = readSetting(`profile_${req.user.id}`, readSetting("profile_global", null));
  const greenRaw = readSetting("green_api", null);
  const greenApi = req.user.role === "admin"
    ? greenRaw
    : (greenRaw ? { ...greenRaw, token: undefined } : null);
  res.json({ org, profile, greenApi });
});

app.put("/api/settings/:key", requireAuth, (req, res) => {
  const k = String(req.params.key || "").trim();
  const val = req.body;
  if (k === "org") {
    writeSetting("org", val || {});
    logAudit(req.user.email, "Updated Organization settings", "Settings", clientIp(req));
    return res.json({ ok: true });
  }
  if (k === "profile") {
    const clean = { ...(val || {}) };
    delete clean.history; // audit_logs table is the authoritative history store
    writeSetting(`profile_${req.user.id}`, clean);
    if (req.user.role === "admin") writeSetting("profile_global", clean);
    return res.json({ ok: true });
  }
  if (k === "green_api") {
    if (req.user.role !== "admin") return res.status(403).json({ error: "Only Administrators can update Green API settings" });
    writeSetting("green_api", val || {});
    logAudit(req.user.email, "Updated Green API WhatsApp settings", "Security", clientIp(req));
    return res.json({ ok: true });
  }
  if (k === "smtp") {
    if (req.user.role !== "admin") return res.status(403).json({ error: "Only Administrators can update SMTP settings" });
    writeSetting("smtp", val || {});
    logAudit(req.user.email, "Updated Email SMTP settings", "Security", clientIp(req));
    return res.json({ ok: true });
  }
  return res.status(400).json({ error: "Unknown settings key" });
});

app.get("/api/green-api/groups", requireAuth, async (req, res) => {
  const savedGreen = readSetting("green_api", {}) || {};
  const inst = savedGreen.instanceId || process.env.GREEN_API_INSTANCE || "";
  const tok = savedGreen.token || process.env.GREEN_API_TOKEN || "";
  if (!inst || !tok) {
    return res.status(400).json({ error: "Green API Instance ID and API Token are not configured in Account → Security (or server/.env)." });
  }
  try {
    const r = await fetch(`https://api.green-api.com/waInstance${encodeURIComponent(inst)}/getChats/${encodeURIComponent(tok)}`);
    if (!r.ok) {
      return res.status(502).json({ error: `Green API returned HTTP ${r.status}` });
    }
    const chats = await r.json();
    const groups = (Array.isArray(chats) ? chats : [])
      .filter((c) => c && typeof c.id === "string" && c.id.endsWith("@g.us"))
      .map((c) => ({ id: c.id, name: c.name || c.id }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return res.json({ groups });
  } catch (err) {
    return res.status(502).json({ error: err.message || "Failed to contact Green API" });
  }
});

// ---------- SUBMISSIONS + OPTIONAL GREEN API FORWARD ----------
app.post("/api/public/forms/:id/submit", async (req, res) => {
  const form = db.prepare(`SELECT id, title, settings_json FROM forms WHERE id = ? AND trashed = 0`).get(req.params.id);
  if (!form) return res.status(404).json({ error: "Form not found" });
  const settings = safeJsonParse(form.settings_json || "{}", {});
  if (settings && settings.status === "Disabled") {
    return res.status(403).json({ error: "This form is currently closed and not accepting responses." });
  }
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
  const subId = "sub_" + Date.now() + "_" + crypto.randomBytes(2).toString("hex");
  const submittedAt = new Date().toISOString();
  db.prepare(`INSERT INTO submissions (id, form_id, entries_json, submitted_at) VALUES (?, ?, ?, ?)`).run(
    subId, form.id, JSON.stringify(entries), submittedAt
  );
  db.prepare(`UPDATE forms SET submissions_count = submissions_count + 1, updated_at = ? WHERE id = ?`).run(Date.now(), form.id);
  logAudit("public", `Form submission on "${form.title}"`, "Submissions", clientIp(req));

  // Generate aligned PDF buffer once (reused for both WhatsApp & Email attachments)
  const pdfFileName = `${String(form.title || "form").replace(/[^a-z0-9_-]+/gi, "_")}_${subId}.pdf`;
  let pdfBuffer = null;
  try {
    pdfBuffer = generateSubmissionPdfBuffer({
      title: form.title,
      subId,
      submittedAt,
      entries
    });
  } catch {}

  // Server-side Green API forward AS PDF (per-form override first, then global SQLite settings, then env vars)
  const savedGreen = readSetting("green_api", {}) || {};
  const inst = (savedGreen.autoSend && savedGreen.instanceId) || process.env.GREEN_API_INSTANCE || "";
  const tok = (savedGreen.autoSend && savedGreen.token) || process.env.GREEN_API_TOKEN || "";
  let grp = String(settings.whatsappGroupId || (savedGreen.autoSend && savedGreen.groupId) || process.env.GREEN_API_GROUP_ID || "").trim();
  if (grp && !grp.includes("@")) {
    const digits = grp.replace(/\D/g, "");
    if (digits.length >= 10) grp = `${digits}@c.us`;
  }
  let waStatus = "";
  if (inst && tok && grp) {
    const caption = `✅ New Submission: ${form.title} (${subId})`;
    let sentPdf = false;
    if (pdfBuffer) {
      try {
        const fd = new FormData();
        fd.append("chatId", grp);
        fd.append("caption", caption);
        fd.append("fileName", pdfFileName);
        fd.append("file", new Blob([pdfBuffer], { type: "application/pdf" }), pdfFileName);
        const r = await fetch(`https://api.green-api.com/waInstance${encodeURIComponent(inst)}/sendFileByUpload/${encodeURIComponent(tok)}`, {
          method: "POST",
          body: fd
        });
        if (r.ok) {
          sentPdf = true;
          waStatus = `WhatsApp PDF sent (${settings.whatsappGroupId ? grp : (savedGreen.groupName || grp)})`;
        }
      } catch {}
    }
    if (!sentPdf) {
      try {
        const msg = `${caption}\n` + entries.map((e) => `• ${e.label}: ${e.value}`).join("\n");
        const r = await fetch(`https://api.green-api.com/waInstance${encodeURIComponent(inst)}/sendMessage/${encodeURIComponent(tok)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chatId: grp, message: msg })
        });
        waStatus = r.ok
          ? `WhatsApp notified (${settings.whatsappGroupId ? grp : (savedGreen.groupName || grp)})`
          : "";
      } catch {}
    }
  }

  // Server-side Email (Nodemailer / SMTP) auto-notify
  const savedSmtp = readSetting("smtp", {}) || {};
  const smtpHost = savedSmtp.host || process.env.SMTP_HOST || "";
  const smtpPort = Number(savedSmtp.port || process.env.SMTP_PORT || 587);
  const smtpUser = savedSmtp.user || process.env.SMTP_USER || "";
  const smtpPass = savedSmtp.pass || process.env.SMTP_PASS || "";
  const notifyTo = String(settings.notifyEmail || savedSmtp.toEmail || process.env.SMTP_TO || smtpUser || "").trim();
  let emailStatus = "";
  if (smtpHost && smtpUser && smtpPass && notifyTo) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass }
      });
      const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
      const textBody = `New Submission: ${form.title}\nSubmitted At: ${submittedAt}\n\n` + entries.map((e) => `• ${e.label}: ${e.value}`).join("\n");
      const htmlBody = `<h2>New Submission: ${escHtml(form.title)}</h2><p style="color:#64748b;font-size:13px">Submitted at ${escHtml(submittedAt)}</p><table style="border-collapse:collapse;width:100%;max-width:560px;font-family:sans-serif;font-size:14px">${entries.map((e) => `<tr><th style="text-align:left;padding:8px 10px;border:1px solid #cbd5e1;background:#f1f5f9">${escHtml(e.label)}</th><td style="padding:8px 10px;border:1px solid #cbd5e1">${escHtml(e.value)}</td></tr>`).join("")}</table>`;
      await transporter.sendMail({
        from: `"Chennai Techs Form" <${smtpUser}>`,
        to: notifyTo,
        subject: `New Submission: ${form.title}`,
        text: textBody,
        html: htmlBody,
        attachments: pdfBuffer ? [{ filename: pdfFileName, content: pdfBuffer, contentType: "application/pdf" }] : []
      });
      emailStatus = `Email notified (${notifyTo})`;
      logAudit("public", `Email notification sent for "${form.title}" to ${notifyTo}`, "Submissions", clientIp(req));
    } catch (err) {
      emailStatus = `Email notification failed (${err.message || "SMTP error"})`;
    }
  }

  res.status(201).json({ id: subId, ok: true, submittedAt, waStatus, emailStatus });
});

// ---------- DATABASE BACKUP & RESTORE (ADMIN ONLY) ----------
const BACKUP_TABLES = ["users", "forms", "submissions", "workspace_labels", "workspace_teams", "settings", "audit_logs"];

app.get("/api/admin/backup", requireAuth, requireRole("admin"), (req, res) => {
  const tables = {};
  const counts = {};
  for (const t of BACKUP_TABLES) {
    const rows = db.prepare(`SELECT * FROM ${t}`).all();
    tables[t] = rows;
    counts[t] = rows.length;
  }
  const exportedAt = new Date().toISOString();
  const payload = {
    format: "jforms-sqlite-backup",
    version: 1,
    exportedAt,
    counts,
    tables
  };
  logAudit(req.user.email, "Downloaded SQLite database backup", "Security", clientIp(req));
  const fname = `jforms-backup-${exportedAt.slice(0, 10)}.json`;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${fname}"`);
  res.send(JSON.stringify(payload, null, 2));
});

app.post("/api/admin/restore", requireAuth, requireRole("admin"), (req, res) => {
  const body = req.body;
  if (!body || body.format !== "jforms-sqlite-backup" || !body.tables || typeof body.tables !== "object") {
    return res.status(400).json({ error: "Invalid backup file format. Expected a JForms SQLite backup JSON." });
  }
  const restored = {};
  try {
    db.exec("PRAGMA foreign_keys = OFF;");
    db.exec("BEGIN TRANSACTION;");
    for (const t of BACKUP_TABLES) {
      if (!Array.isArray(body.tables[t])) continue;
      const validCols = new Set(db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name));
      db.exec(`DELETE FROM ${t};`);
      const rows = body.tables[t];
      for (const row of rows) {
        if (!row || typeof row !== "object") continue;
        const cols = Object.keys(row).filter((k) => validCols.has(k));
        if (!cols.length) continue;
        const placeholders = cols.map(() => "?").join(", ");
        const stmt = db.prepare(`INSERT OR REPLACE INTO ${t} (${cols.join(", ")}) VALUES (${placeholders})`);
        stmt.run(...cols.map((c) => row[c] === undefined ? null : row[c]));
      }
      restored[t] = rows.length;
    }
    db.exec("COMMIT;");
    db.exec("PRAGMA foreign_keys = ON;");
  } catch (err) {
    try { db.exec("ROLLBACK;"); } catch {}
    try { db.exec("PRAGMA foreign_keys = ON;"); } catch {}
    return res.status(500).json({ error: `Restore failed (rolled back safely): ${err.message || err}` });
  }
  logAudit(req.user.email, "Restored SQLite database from backup", "Security", clientIp(req));
  return res.json({ ok: true, restored });
});

// ---------- AUDIT HISTORY (IP stripped for non-Admin!) ----------
app.get("/api/history", requireAuth, (req, res) => {
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 10)));
  const offset = (page - 1) * limit;
  const total = db.prepare(`SELECT COUNT(*) AS c FROM audit_logs`).get().c;
  const rows = db.prepare(`SELECT id, actor, action, category, ip_address, created_at FROM audit_logs ORDER BY id DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const isAdmin = req.user.role === "admin";
  res.json({
    total,
    page,
    limit,
    items: rows.map((r) => ({
      id: r.id,
      actor: r.actor,
      action: r.action,
      category: r.category,
      ...(isAdmin ? { ip: r.ip_address } : {}),
      createdAt: r.created_at
    }))
  });
});

app.post("/api/history", requireAuth, (req, res) => {
  const { action, category } = req.body || {};
  if (!action) return res.status(400).json({ error: "Action required" });
  logAudit(req.user.email, String(action).slice(0, 300), String(category || "Account").slice(0, 60), clientIp(req));
  res.status(201).json({ ok: true });
});

// Seed initial default Admin from server/.env when database has no users yet
(function seedInitialAdmin() {
  const adminEmail = String(process.env.DEFAULT_ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPass = String(process.env.DEFAULT_ADMIN_PASSWORD || "");
  if (!adminEmail || !adminPass) return;
  const count = db.prepare(`SELECT COUNT(*) AS c FROM users`).get().c;
  if (count > 0) return;
  const adminName = String(process.env.DEFAULT_ADMIN_NAME || "Administrator").trim();
  const adminWa = String(process.env.DEFAULT_ADMIN_WHATSAPP || "0000000000");
  db.prepare(`
    INSERT INTO users (id, name, email, whatsapp_masked, password_hash, role, status, mfa_json, created_at)
    VALUES (?, ?, ?, ?, ?, 'admin', 'approved', '{}', ?)
  `).run("usr_admin_seed", adminName, adminEmail, maskPhone(adminWa), hashPassword(adminPass), new Date().toISOString());
  logAudit("system", `Seeded default Admin (${adminEmail})`, "Auth", "127.0.0.1");
  console.log(`Seeded default Admin account: ${adminEmail}`);
})();

// Security: block direct access to backend files & dotfiles
app.use((req, res, next) => {
  if (/^\/(server(\/|$)|\.|Dockerfile|docker-compose\.yml)/i.test(req.path)) {
    return res.status(403).end("Forbidden");
  }
  next();
});

// Serve static frontend files (no-store for HTML/JS/CSS to avoid stale CDN caches)
app.use(express.static(ROOT_DIR, {
  setHeaders(res, filePath) {
    if (/\.(html|js|css|json)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    }
  }
}));

app.listen(PORT, () => {
  console.log(`JForms server running at http://localhost:${PORT}/ (SQLite: server/data/jforms.db)`);
});
