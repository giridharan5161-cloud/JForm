/* ==========================================================================
   JForms (Chennai Techs Form) — Node.js + Express + SQLite Server
   Run: npm install && npm start
   Serves frontend on http://localhost:3004 + full REST API with RBAC
   ========================================================================== */
require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const { db, logAudit } = require("./db");

const app = express();
const PORT = Number(process.env.PORT || 3004);
const ROOT_DIR = path.join(__dirname, "..");

app.use(express.json({ limit: "2mb" }));

// In-memory session store (use Redis or SQLite sessions for multi-node prod)
const sessions = new Map();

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
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const sess = sessions.get(token);
  if (!sess) return res.status(401).json({ error: "Authentication required" });
  const user = db.prepare(`SELECT id, name, email, role, status, whatsapp_masked FROM users WHERE id = ?`).get(sess.userId);
  if (!user || user.status !== "approved") {
    sessions.delete(token);
    return res.status(403).json({ error: "Account not active or approved" });
  }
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

  const token = crypto.randomBytes(24).toString("hex");
  sessions.set(token, { userId: user.id, createdAt: Date.now() });
  logAudit(user.email, "Logged in", "Auth", clientIp(req));

  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, whatsappMasked: user.whatsapp_masked }
  });
});

// ---------- USERS & ROLES (Admin > Manager > User) ----------
app.get("/api/users", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const rows = db.prepare(`SELECT id, name, email, whatsapp_masked AS whatsappMasked, role, status, created_at AS createdAt FROM users ORDER BY created_at DESC`).all();
  res.json(rows);
});

app.patch("/api/users/:id", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const { role, status } = req.body || {};
  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.params.id);
  if (!target) return res.status(404).json({ error: "User not found" });

  if (role && req.user.role !== "admin") {
    return res.status(403).json({ error: "Only Administrators can change roles" });
  }
  const nextRole = role && ["admin", "manager", "user"].includes(role) ? role : target.role;
  const nextStatus = status && ["pending", "approved", "inactive", "rejected"].includes(status) ? status : target.status;

  db.prepare(`UPDATE users SET role = ?, status = ? WHERE id = ?`).run(nextRole, nextStatus, target.id);
  logAudit(req.user.email, `Updated user ${target.email} (${nextRole}, ${nextStatus})`, "Users", clientIp(req));
  res.json({ id: target.id, role: nextRole, status: nextStatus });
});

app.delete("/api/users/:id", requireAuth, requireRole("admin"), (req, res) => {
  const info = db.prepare(`DELETE FROM users WHERE id = ?`).run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: "User not found" });
  logAudit(req.user.email, `Deleted user ${req.params.id}`, "Users", clientIp(req));
  res.json({ ok: true });
});

// ---------- FORMS (Soft-delete to Trash; Admin-only permanent delete) ----------
app.get("/api/forms", requireAuth, (req, res) => {
  const rows = db.prepare(`SELECT * FROM forms ORDER BY updated_at DESC`).all();
  res.json(rows.map((r) => ({ ...r, fields: JSON.parse(r.fields_json), settings: JSON.parse(r.settings_json) })));
});

app.get("/api/public/forms/:id", (req, res) => {
  const r = db.prepare(`SELECT id, title, description, fields_json, settings_json FROM forms WHERE id = ? AND trashed = 0`).get(req.params.id);
  if (!r) return res.status(404).json({ error: "Form not found" });
  res.json({ id: r.id, title: r.title, description: r.description, fields: JSON.parse(r.fields_json), settings: JSON.parse(r.settings_json) });
});

app.post("/api/forms", requireAuth, requireRole("admin", "manager"), (req, res) => {
  const { id, title, type, description, fields, settings } = req.body || {};
  const formId = id || "ast_" + Date.now();
  db.prepare(`
    INSERT INTO forms (id, title, type, description, fields_json, settings_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title=excluded.title, description=excluded.description,
      fields_json=excluded.fields_json, settings_json=excluded.settings_json,
      updated_at=excluded.updated_at
  `).run(formId, title || "Untitled Form", type || "form", description || "", JSON.stringify(fields || []), JSON.stringify(settings || {}), Date.now());
  logAudit(req.user.email, `Saved form "${title || formId}"`, "Forms", clientIp(req));
  res.json({ id: formId, ok: true });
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

// ---------- SUBMISSIONS + OPTIONAL GREEN API FORWARD ----------
app.post("/api/public/forms/:id/submit", async (req, res) => {
  const form = db.prepare(`SELECT id, title FROM forms WHERE id = ? AND trashed = 0`).get(req.params.id);
  if (!form) return res.status(404).json({ error: "Form not found" });
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
  const subId = "sub_" + Date.now();
  db.prepare(`INSERT INTO submissions (id, form_id, entries_json, submitted_at) VALUES (?, ?, ?, ?)`).run(
    subId, form.id, JSON.stringify(entries), new Date().toISOString()
  );
  db.prepare(`UPDATE forms SET submissions_count = submissions_count + 1 WHERE id = ?`).run(form.id);

  // Server-side Green API forward (keeps token off the browser)
  const inst = process.env.GREEN_API_INSTANCE;
  const tok = process.env.GREEN_API_TOKEN;
  const grp = process.env.GREEN_API_GROUP_ID;
  if (inst && tok && grp) {
    try {
      const msg = `New Submission: ${form.title}\n` + entries.map((e) => `• ${e.label}: ${e.value}`).join("\n");
      await fetch(`https://api.green-api.com/waInstance${encodeURIComponent(inst)}/sendMessage/${encodeURIComponent(tok)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: grp, message: msg })
      });
    } catch {}
  }

  res.status(201).json({ id: subId, ok: true });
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

// Serve static frontend files
app.use(express.static(ROOT_DIR));

app.listen(PORT, () => {
  console.log(`JForms server running at http://localhost:${PORT}/ (SQLite: server/data/jforms.db)`);
});
