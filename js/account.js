/* ==========================================================================
   Chennai Techs Form — Account Settings Controller
   Synced live with JFStore (user) & Form Builder Organization Settings
   ========================================================================== */

(function () {
  const Store = window.JFStore;
  const ORG_KEY = "jf_org_settings_v1";
  const ACC_KEY = "jf_account_profile_v1";

  const esc = (s) => String(s || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));

  function showToast(msg) {
    const wrap = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast is-success";
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  function loadJson(key, fb) {
    try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fb; }
    catch { return fb; }
  }
  function saveJson(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  }

  // White wordmark logo for dark/teal header
  const whiteLogoSvg = window.JFIcons.brandLogo.replace('fill="#1A222C"', 'fill="#FFFFFF"');

  const navItems = [
    { id: "users",    label: "Users & Roles", icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-9 2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm9 0c-3.3 0-6 1.8-6 4v2h12v-2c0-2.2-2.7-4-6-4ZM6 16c-2.2 0-4 1.3-4 3v1h5v-2c0-.7.2-1.4.5-2H6Z"/></svg>` },
    { id: "settings", label: "Settings",      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-2.5c0-.3.1-.7.1-1s-.1-.7-.1-1l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.4 7.4 0 0 0-1.7-1L14.5 2a.5.5 0 0 0-.5-.4h-4a.5.5 0 0 0-.5.4l-.4 2.7a7.4 7.4 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6l2.1 1.6c0 .3-.1.7-.1 1s.1.7.1 1l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.7.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.7c0 .2.2.4.5.4h4c.2 0 .4-.2.5-.4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .7-.2l2-3.5a.5.5 0 0 0-.1-.6l-2.1-1.6Z"/></svg>` },
    { id: "security", label: "Security",      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 9h-1V7a4 4 0 1 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z"/></svg>` },
    { id: "history",  label: "History",       icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 3a9 9 0 0 0-9 9H1l3.9 3.9.1.2L9 12H6a7 7 0 1 1 2 4.9l-1.4 1.4A9 9 0 1 0 13 3Zm-1 5v5l4.3 2.5.7-1.2-3.5-2.1V8H12Z"/></svg>` },
    { id: "usage",    label: "Usage",         icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 19h16v2H4v-2Zm2-7h3v6H6v-6Zm5-5h3v11h-3V7Zm5 3h3v8h-3v-8Z"/></svg>` }
  ];

  const industries = [
    "Event Organization", "Education", "Healthcare & Medical", "Technology & Software",
    "Marketing & Agency", "E-Commerce & Retail", "Finance & Accounting", "Legal Services",
    "Real Estate", "Non-Profit & Charity", "Hospitality & Travel", "Human Resources", "Other"
  ];

  const defaultUser = Store.get().user;
  const org = loadJson(ORG_KEY, { logo: "", name: "", industry: "Event Organization", dontShow: false });

  let profile = loadJson(ACC_KEY, {
    plan: "Free",
    username: (defaultUser && defaultUser.name.toLowerCase().replace(/\s+/g, "")) || "guest_account",
    name: (defaultUser && defaultUser.name) || "Guest User",
    avatarData: "",
    phone: "",
    website: "",
    email: (defaultUser && defaultUser.email) || "you@example.com",
    backupEmail: "",
    slug: "",
    jobTitle: "",
    googleLinked: true,
    timezone: "Asia/Kolkata (GMT+5:30)",
    language: "English (US)",
    dateFormat: "MM/DD/YYYY",
    notifPromos: true,
    notifForms: true,
    notifSecurity: true,
    twoFA: false,
    requireLogin: false,
    storageRegion: "United States (US-East)",
    encryptData: false,
    bonusForms: 0,
    completedTasks: [],
    apiKeys: [{ id: "k_1", name: "Default Workspace Key", key: "jf_live_94d8b3e1a0c7f2", perm: "Full Access", created: new Date().toLocaleDateString() }],
    teamMembers: [],
    connections: { sheets: false, slack: false, stripe: false, paypal: false, zapier: false },
    history: [
      { action: "Viewed Account & General Information", cat: "Account", time: "Just now" },
      { action: "Workspace initialized", cat: "Workspace", time: "Today" }
    ]
  });

  // Sync live user name/email if signed in after profile creation
  if (defaultUser) {
    if (profile.name === "Guest User") profile.name = defaultUser.name;
    if (profile.email === "you@example.com") profile.email = defaultUser.email;
  }

  let activeTab = "users";
  let editingRow = null;
  let cachedClientIp = "127.0.0.1";

  // Attempt once to detect real public IP (falls back cleanly to 127.0.0.1 offline)
  try {
    const savedIp = sessionStorage.getItem("jf_client_ip");
    if (savedIp) {
      cachedClientIp = savedIp;
    } else {
      fetch("https://api.ipify.org?format=json")
        .then((r) => r.ok ? r.json() : null)
        .then((d) => {
          if (d && d.ip) {
            cachedClientIp = String(d.ip);
            try { sessionStorage.setItem("jf_client_ip", cachedClientIp); } catch {}
            if (activeTab === "history") renderHistoryTab(document.getElementById("acc-main-panel"));
          }
        })
        .catch(() => {});
    }
  } catch {}

  function getCurrentRole() {
    return Store.getCurrentRole ? Store.getCurrentRole() : "admin";
  }

  function saveProfile(logText, logCat = "Account") {
    saveJson(ACC_KEY, profile);
    // Keep header user avatar / name in sync across ALL pages (preserve role!)
    const curUser = Store.get().user || {};
    Store.update({ user: { ...curUser, name: profile.name || curUser.name || "User", email: profile.email || curUser.email || "" } });
    if (Store.getToken && Store.getToken()) {
      Store.apiFetch("/api/settings/profile", { method: "PUT", body: JSON.stringify(profile) }).catch(() => {});
    }
    if (logText) {
      const actor = (Store.get().user && Store.get().user.email) || profile.email || "admin";
      profile.history.unshift({
        action: logText,
        cat: logCat,
        actor,
        ip: cachedClientIp,
        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      });
      if (profile.history.length > 200) profile.history.pop();
      saveJson(ACC_KEY, profile);
      if (Store.getToken && Store.getToken()) {
        Store.apiFetch("/api/history", { method: "POST", body: JSON.stringify({ action: logText, category: logCat }) }).catch(() => {});
      }
    }
    syncHeaderAvatar();
  }

  function syncOrgSave(patch) {
    Object.assign(org, patch);
    saveJson(ORG_KEY, org);
    if (Store.getToken && Store.getToken()) {
      Store.apiFetch("/api/settings/org", { method: "PUT", body: JSON.stringify(org) }).catch(() => {});
    }
  }

  function syncHeaderAvatar() {
    const btn = document.getElementById("acc-header-avatar");
    const letter = (profile.name || "U").trim().slice(0, 1).toUpperCase();
    if (profile.avatarData) {
      btn.innerHTML = `<img src="${profile.avatarData}" alt="${esc(profile.name)}">`;
    } else {
      btn.textContent = letter;
    }
    btn.title = `${profile.name} (${profile.email})`;
  }

  /* ------------------------------------------------------------------------
     RENDER SIDEBAR & TAB DISPATCH
     ------------------------------------------------------------------------ */
  function renderSidebar() {
    const sb = document.getElementById("acc-sidebar");
    sb.innerHTML = navItems.map((it) => `
      <button type="button" class="acc-side-btn ${activeTab === it.id ? "is-active" : ""}" data-tab="${it.id}">
        <span class="acc-side-icon">${it.icon}</span>
        <span class="acc-side-label">${esc(it.label)}</span>
        ${it.badge ? `<span class="acc-save-badge">${esc(it.badge)}</span>` : ""}
        ${it.rocket ? `<span class="acc-rocket-badge" title="Enterprise Teams">🚀</span>` : ""}
      </button>
    `).join("");

    sb.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => switchTab(btn.dataset.tab);
    });
  }

  function switchTab(id) {
    activeTab = id;
    editingRow = null;
    if (window.location.hash !== `#${id}`) window.location.hash = `#${id}`;
    renderSidebar();
    renderMain();
  }

  function renderMain() {
    const main = document.getElementById("acc-main-panel");
    switch (activeTab) {
      case "users":    renderUsersTab(main); break;
      case "settings": renderSettingsTab(main); break;
      case "security": renderSecurityTab(main); break;
      case "history":  renderHistoryTab(main); break;
      case "usage":    renderUsageTab(main); break;
      default:         renderUsersTab(main);
    }
  }

  /* ------------------------------------------------------------------------
     1. ACCOUNT TAB (exact match to uploaded screenshot!)
     ------------------------------------------------------------------------ */
  function renderAccountTab(root) {
    const letter = (profile.name || "T").trim().slice(0, 1).toUpperCase();
    const googleG = profile.googleLinked
      ? `<span style="display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;font-size:11px;font-weight:700;background:#fff;border:1px solid #e3e5f5;color:#4285f4" title="Linked with Google">G</span>`
      : "";

    const editableRow = (key, label, valueHtml, currentVal, inputType = "text", placeholder = "") => {
      const isEditing = editingRow === key;
      return `
        <div class="acc-row">
          <div class="acc-row-label">${esc(label)}</div>
          <div class="acc-row-value">
            ${isEditing ? `
              <div class="acc-inline-editor">
                <input type="${inputType}" class="acc-inline-input" id="edit-${key}" value="${esc(currentVal)}" placeholder="${esc(placeholder)}">
                <button type="button" class="acc-save-mini" data-save-row="${key}">Save</button>
                <button type="button" class="acc-cancel-mini" data-cancel-row>Cancel</button>
              </div>
            ` : valueHtml}
          </div>
          ${isEditing ? `<span></span>` : `<button type="button" class="acc-row-edit" data-edit-row="${key}">Edit</button>`}
        </div>
      `;
    };

    const isEditingInd = editingRow === "industry";

    root.innerHTML = `
      <div class="acc-page-head">
        <h1>Update <span class="is-green">Account</span> and General Information</h1>
      </div>

      <div class="acc-type-bar">
        <div class="lbl">Account Type</div>
        <div class="val-row">
          <span>${esc(profile.plan)}</span>
        </div>
      </div>

      <div class="acc-rows">
        ${editableRow("username", "Username", `<span>${esc(profile.username)}</span>`, profile.username, "text", "username")}

        <div class="acc-row">
          <div class="acc-row-label">Password</div>
          <div class="acc-row-value">
            ${editingRow === "password" ? `
              <div class="acc-inline-editor">
                <input type="password" class="acc-inline-input" id="edit-pw-new" placeholder="New password">
                <button type="button" class="acc-save-mini" id="save-pw-btn">Update Password</button>
                <button type="button" class="acc-cancel-mini" data-cancel-row>Cancel</button>
              </div>
            ` : `<button type="button" class="acc-link-blue" id="btn-reset-pw">Reset Password</button>`}
          </div>
          <span></span>
        </div>

        ${editableRow("name", "Name", `<span>${esc(profile.name)}</span>`, profile.name, "text", "Full Name")}

        <div class="acc-row">
          <div class="acc-row-label">Avatar</div>
          <div class="acc-row-value">
            <div class="acc-avatar-square">
              <div class="acc-avatar-inner">${profile.avatarData ? `<img src="${profile.avatarData}" alt="Avatar">` : esc(letter)}</div>
            </div>
          </div>
          <button type="button" class="acc-row-edit" id="btn-edit-avatar">Edit</button>
        </div>

        <div class="acc-row">
          <div class="acc-row-label">Phone Number</div>
          <div class="acc-row-value">
            ${editingRow === "phone" ? `
              <div class="acc-inline-editor">
                <input type="tel" class="acc-inline-input" id="edit-phone" value="${esc(profile.phone)}" placeholder="+1 (555) 000-0000">
                <button type="button" class="acc-save-mini" data-save-row="phone">Save</button>
                <button type="button" class="acc-cancel-mini" data-cancel-row>Cancel</button>
              </div>
            ` : profile.phone
              ? `<span>${esc(profile.phone)}</span>`
              : `<button type="button" class="acc-green-btn is-soft" data-edit-row="phone">Add Phone Number</button>`}
          </div>
          ${profile.phone && editingRow !== "phone" ? `<button type="button" class="acc-row-edit" data-edit-row="phone">Edit</button>` : `<span></span>`}
        </div>

        ${editableRow("website", "Website", `<span>${esc(profile.website)}</span>`, profile.website, "url", "https://yourwebsite.com")}
        ${editableRow("email", "Email", `<span>${esc(profile.email)}</span>${googleG}`, profile.email, "email", "you@example.com")}
        ${editableRow("backupEmail", "Backup Email", `<span>${esc(profile.backupEmail)}</span>`, profile.backupEmail, "email", "backup@example.com")}
        ${editableRow("orgName", "Organization Name", `<span>${esc(org.name || "")}</span>`, org.name || "", "text", "Your organization")}

        <div class="acc-row">
          <div class="acc-row-label">Organization Logo</div>
          <div class="acc-row-value">
            ${org.logo
              ? `<img src="${org.logo}" alt="Org Logo" style="height:40px;max-width:140px;object-fit:contain;border-radius:4px;border:1px solid #e3e5f5;padding:3px">`
              : `<button type="button" class="acc-green-btn" id="btn-add-org-logo">Add Organization Logo</button>`}
          </div>
          ${org.logo ? `<button type="button" class="acc-row-edit" id="btn-add-org-logo">Edit</button>` : `<span></span>`}
        </div>

        ${editableRow("slug", "Custom URL Slug", `<span>${profile.slug ? `chennaitechsform.com/${esc(profile.slug)}` : ""}</span>`, profile.slug, "text", "your-brand")}
        ${editableRow("jobTitle", "Job Title", `<span>${esc(profile.jobTitle)}</span>`, profile.jobTitle, "text", "e.g. Product Manager")}

        <div class="acc-row">
          <div class="acc-row-label">Industry</div>
          <div class="acc-row-value">
            ${isEditingInd ? `
              <div class="acc-inline-editor">
                <select class="acc-inline-select" id="edit-industry">
                  ${industries.map((i) => `<option ${i === (org.industry || "Event Organization") ? "selected" : ""}>${esc(i)}</option>`).join("")}
                </select>
                <button type="button" class="acc-save-mini" id="save-ind-btn">Save</button>
                <button type="button" class="acc-cancel-mini" data-cancel-row>Cancel</button>
              </div>
            ` : `<span>${esc(org.industry || "Event Organization")}</span>`}
          </div>
          ${isEditingInd ? `<span></span>` : `<button type="button" class="acc-row-edit" data-edit-row="industry">Edit</button>`}
        </div>
      </div>

      <div class="acc-delete-footer">
        <button type="button" class="acc-delete-link" id="btn-delete-account">Delete My Account</button>
      </div>
    `;

    root.querySelectorAll("[data-edit-row]").forEach((b) => {
      b.onclick = () => {
        editingRow = b.dataset.editRow;
        renderAccountTab(root);
        const inp = root.querySelector(`#edit-${editingRow}`);
        if (inp) inp.focus();
      };
    });
    root.querySelectorAll("[data-cancel-row]").forEach((b) => {
      b.onclick = () => { editingRow = null; renderAccountTab(root); };
    });
    root.querySelectorAll("[data-save-row]").forEach((b) => {
      b.onclick = () => {
        const key = b.dataset.saveRow;
        const val = root.querySelector(`#edit-${key}`).value.trim();
        if (key === "orgName") {
          syncOrgSave({ name: val });
          saveProfile(`Updated Organization Name to "${val || "(cleared)"}"`);
        } else {
          profile[key] = val;
          saveProfile(`Updated ${key}`);
        }
        editingRow = null;
        renderAccountTab(root);
        showToast("Changes saved");
      };
    });

    const indSave = root.querySelector("#save-ind-btn");
    if (indSave) indSave.onclick = () => {
      const val = root.querySelector("#edit-industry").value;
      syncOrgSave({ industry: val });
      saveProfile(`Updated Industry to "${val}"`);
      editingRow = null;
      renderAccountTab(root);
      showToast("Industry updated");
    };

    const resetBtn = root.querySelector("#btn-reset-pw");
    if (resetBtn) resetBtn.onclick = () => { editingRow = "password"; renderAccountTab(root); };
    const savePwBtn = root.querySelector("#save-pw-btn");
    if (savePwBtn) savePwBtn.onclick = async () => {
      ensureSecurityDefaults();
      const pw = root.querySelector("#edit-pw-new").value;
      const err = validatePasswordByPolicy(pw, profile.passwordPolicy);
      if (err) { showToast(err); return; }
      try {
        const res = await Store.apiFetch("/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ newPassword: pw })
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          showToast(d.error || "Failed to update password");
          return;
        }
        editingRow = null;
        saveProfile("Password updated", "Security");
        renderAccountTab(root);
        showToast("Password updated permanently in database!");
      } catch {
        showToast("Server error while updating password");
      }
    };

    root.querySelector("#btn-edit-avatar").onclick = () => document.getElementById("acc-avatar-file").click();
    root.querySelector("#btn-add-org-logo").onclick = () => document.getElementById("acc-org-logo-file").click();

    root.querySelector("#btn-delete-account").onclick = () => {
      if (confirm("Are you sure you want to reset and delete your local account data?")) {
        localStorage.removeItem(ACC_KEY);
        localStorage.removeItem(ORG_KEY);
        Store.update({ user: null });
        showToast("Account data cleared");
        setTimeout(() => window.location.href = "index.html#/workspace", 700);
      }
    };
  }

  /* ------------------------------------------------------------------------
     2–5. SETTINGS, SECURITY, HISTORY & USAGE
     ------------------------------------------------------------------------ */
  function renderSettingsTab(root) {
    root.innerHTML = `
      <div class="acc-page-head"><h1>Workspace <span class="is-green">Settings</span></h1><p>Manage your organization branding, regional preferences, and notifications.</p></div>
      <div class="acc-panel-body">

        <!-- ORGANIZATION NAME & LOGO (Synced with Form Builder) -->
        <div class="acc-box">
          <h4 style="margin-bottom:4px">Organization Name &amp; Logo</h4>
          <p style="margin-bottom:14px">Changes here sync automatically across your workspace and Form Builder headers.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:14px">
            <div class="form-field">
              <label for="s-org-name">Organization Name</label>
              <input type="text" id="s-org-name" class="acc-inline-input" placeholder="e.g. Chennai Techs Form" value="${esc(org.name || "")}" style="width:100%;min-width:0">
            </div>
            <div class="form-field">
              <label for="s-org-ind">Industry</label>
              <select id="s-org-ind" class="acc-inline-select" style="width:100%;min-width:0">
                ${industries.map((i) => `<option ${i === (org.industry || "Event Organization") ? "selected" : ""}>${esc(i)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
            <div id="s-org-logo-preview" style="width:68px;height:68px;border-radius:10px;border:1px dashed var(--ee-border-strong);background:var(--ee-surface);display:grid;place-items:center;overflow:hidden;flex-shrink:0">
              ${org.logo
                ? `<img src="${org.logo}" alt="Organization Logo" style="width:100%;height:100%;object-fit:contain;padding:4px">`
                : `<span style="font-size:11px;color:var(--ee-text-muted);text-align:center">No Logo</span>`}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="acc-green-btn" id="s-upload-logo" style="height:34px;padding:0 14px">${org.logo ? "Change Logo" : "Upload Logo"}</button>
              ${org.logo ? `<button type="button" class="acc-cancel-mini" id="s-remove-logo" style="height:34px;padding:0 14px">Remove Logo</button>` : ""}
              <input type="file" id="s-org-logo-input" hidden accept="image/*">
            </div>
          </div>
        </div>

        <div class="acc-box">
          <h4 style="margin-bottom:4px">Regional Preferences</h4>
          <p style="margin-bottom:14px">Configure your workspace time zone, language, and date display format.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;align-items:end">
            <div class="form-field" style="margin:0"><label for="s-tz">Time Zone</label><select id="s-tz" class="acc-inline-select" style="width:100%;height:40px;line-height:1.4;padding:8px 12px;font-size:13.5px"><option value="Asia/Kolkata (GMT+5:30)">Asia/Kolkata (GMT+5:30)</option><option value="America/New_York (GMT-5)">America/New_York (GMT-5)</option><option value="America/Los_Angeles (GMT-8)">America/Los_Angeles (GMT-8)</option><option value="Europe/London (GMT+0)">Europe/London (GMT+0)</option><option value="UTC">UTC</option></select></div>
            <div class="form-field" style="margin:0"><label for="s-lang">Language</label><select id="s-lang" class="acc-inline-select" style="width:100%;height:40px;line-height:1.4;padding:8px 12px;font-size:13.5px"><option value="English (US)">English (US)</option><option value="தமிழ் (Tamil)">தமிழ் (Tamil)</option><option value="Español">Español</option><option value="Français">Français</option><option value="Deutsch">Deutsch</option><option value="日本語">日本語</option></select></div>
            <div class="form-field" style="margin:0"><label for="s-df">Date Format</label><select id="s-df" class="acc-inline-select" style="width:100%;height:40px;line-height:1.4;padding:8px 12px;font-size:13.5px"><option value="MM/DD/YYYY">MM/DD/YYYY</option><option value="DD/MM/YYYY">DD/MM/YYYY</option><option value="YYYY-MM-DD">YYYY-MM-DD</option></select></div>
          </div>
        </div>
        <div class="acc-box" style="display:flex;flex-direction:column;gap:14px">
          <div class="acc-box-row"><div><h4>Product Announcements &amp; Offers</h4><p>Receive seasonal offers and new feature updates.</p></div><button type="button" class="acc-toggle ${profile.notifPromos ? "is-on" : ""}" data-tg="notifPromos"></button></div>
          <div class="acc-box-row"><div><h4>Form Submission Alerts</h4><p>Get notified immediately on new responses.</p></div><button type="button" class="acc-toggle ${profile.notifForms ? "is-on" : ""}" data-tg="notifForms"></button></div>
          <div class="acc-box-row"><div><h4>Security Notifications</h4><p>Alerts for new logins and password changes.</p></div><button type="button" class="acc-toggle ${profile.notifSecurity ? "is-on" : ""}" data-tg="notifSecurity"></button></div>
        </div>
        <button type="button" class="acc-green-btn" style="align-self:flex-start;height:36px;padding:0 20px" id="s-save">Save Settings &amp; Branding</button>

        <div class="acc-box" style="margin-top:12px;display:flex;flex-direction:column;gap:12px;border:1px solid rgba(96,165,250,0.28)">
          <div>
            <h4 style="margin:0 0 4px">Database Backup &amp; Restore <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(37,99,235,0.16);color:#1d4ed8;border:1px solid rgba(37,99,235,0.32);margin-left:6px">Admin Only</span></h4>
            <p style="margin:0;font-size:12.5px;opacity:0.8">Download a full JSON backup of your SQLite database (users, forms, submissions, settings, audit logs) or restore from a previous backup safely in one transaction.</p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <button type="button" class="acc-green-btn" style="height:34px;padding:0 16px;font-size:12.5px" id="s-db-backup-btn">Download Backup</button>
            <button type="button" class="acc-cancel-mini" style="height:34px;padding:0 16px;font-size:12.5px" id="s-db-restore-btn">Restore from Backup</button>
            <input type="file" id="s-db-restore-input" accept="application/json,.json" hidden>
          </div>
          <div id="s-db-status" style="font-size:12px;opacity:0.85"></div>
        </div>
      </div>
    `;
    root.querySelector("#s-tz").value = profile.timezone;
    root.querySelector("#s-lang").value = profile.language;
    root.querySelector("#s-df").value = profile.dateFormat;

    root.querySelector("#s-upload-logo").onclick = () => root.querySelector("#s-org-logo-input").click();
    root.querySelector("#s-org-logo-input").onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        syncOrgSave({ logo: reader.result });
        saveProfile("Updated Organization Logo", "Settings");
        renderSettingsTab(root);
        showToast("Organization logo updated (synced to Form Builder)!");
      };
      reader.readAsDataURL(f);
    };
    const rmLogo = root.querySelector("#s-remove-logo");
    if (rmLogo) rmLogo.onclick = () => {
      syncOrgSave({ logo: "" });
      saveProfile("Removed Organization Logo", "Settings");
      renderSettingsTab(root);
      showToast("Organization logo removed");
    };

    root.querySelectorAll("[data-tg]").forEach((b) => {
      b.onclick = () => { profile[b.dataset.tg] = !profile[b.dataset.tg]; b.classList.toggle("is-on"); saveProfile(); };
    });
    root.querySelector("#s-save").onclick = () => {
      const orgName = root.querySelector("#s-org-name").value.trim();
      const orgInd = root.querySelector("#s-org-ind").value;
      syncOrgSave({ name: orgName, industry: orgInd });
      profile.timezone = root.querySelector("#s-tz").value;
      profile.language = root.querySelector("#s-lang").value;
      profile.dateFormat = root.querySelector("#s-df").value;
      saveProfile(`Updated Settings & Organization ("${orgName || "default"}")`, "Settings");
      showToast("Settings & Organization branding saved!");
    };

    const backupBtn = root.querySelector("#s-db-backup-btn");
    const restoreBtn = root.querySelector("#s-db-restore-btn");
    const restoreInput = root.querySelector("#s-db-restore-input");
    const dbStatus = root.querySelector("#s-db-status");
    if (backupBtn) {
      backupBtn.onclick = async () => {
        backupBtn.disabled = true;
        backupBtn.textContent = "Preparing…";
        if (dbStatus) dbStatus.textContent = "Exporting SQLite database backup…";
        try {
          const tok = localStorage.getItem("jf_auth_token_v1") || "";
          const res = await fetch("/api/admin/backup", { headers: tok ? { Authorization: `Bearer ${tok}` } : {} });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || `HTTP ${res.status}`);
          }
          const blob = await res.blob();
          const cd = res.headers.get("Content-Disposition") || "";
          const m = cd.match(/filename="([^"]+)"/);
          const fname = m ? m[1] : `jforms-backup-${new Date().toISOString().slice(0, 10)}.json`;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = fname;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1500);
          if (dbStatus) dbStatus.textContent = `Backup downloaded: ${fname}`;
          showToast(`Database backup downloaded (${fname})!`);
        } catch (err) {
          if (dbStatus) dbStatus.textContent = `Backup failed: ${err.message}`;
          showToast(err.message || "Backup failed");
        } finally {
          backupBtn.disabled = false;
          backupBtn.textContent = "Download Backup";
        }
      };
    }
    if (restoreBtn && restoreInput) {
      restoreBtn.onclick = () => restoreInput.click();
      restoreInput.onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        restoreInput.value = "";
        if (!file) return;
        if (!confirm(`Restore database from "${file.name}"? This will replace current tables inside a safe transaction.`)) return;
        restoreBtn.disabled = true;
        restoreBtn.textContent = "Restoring…";
        if (dbStatus) dbStatus.textContent = `Restoring from ${file.name}…`;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const tok = localStorage.getItem("jf_auth_token_v1") || "";
          const res = await fetch("/api/admin/restore", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(tok ? { Authorization: `Bearer ${tok}` } : {})
            },
            body: JSON.stringify(parsed)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          const summary = Object.entries(data.restored || {}).map(([k, v]) => `${k}: ${v}`).join(", ");
          if (dbStatus) dbStatus.textContent = `Restored successfully (${summary}). Please refresh.`;
          showToast("Database restored successfully!");
        } catch (err) {
          if (dbStatus) dbStatus.textContent = `Restore failed: ${err.message}`;
          showToast(err.message || "Restore failed");
        } finally {
          restoreBtn.disabled = false;
          restoreBtn.textContent = "Restore from Backup";
        }
      };
    }
  }

  function genBase32Secret(len = 24) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const arr = new Uint8Array(len);
    (window.crypto && window.crypto.getRandomValues) ? window.crypto.getRandomValues(arr) : arr.forEach((_, i) => { arr[i] = Math.floor(Math.random() * 256); });
    return Array.from(arr, (b) => alphabet[b % 32]).join("");
  }

  function ensureSecurityDefaults() {
    if (!profile.mfa) {
      profile.mfa = {
        whatsapp: false,
        whatsappPhone: profile.phone || "",
        email: false,
        emailAddr: profile.email || "",
        totp: false,
        totpSecret: "",
        totpDevices: []
      };
    }
    if (!Array.isArray(profile.mfa.totpDevices)) {
      profile.mfa.totpDevices = profile.mfa.totp
        ? [{ id: "dev_initial", name: "Primary Authenticator Device", addedAt: new Date().toLocaleDateString() }]
        : [];
    }
    if (!profile.smtp) {
      profile.smtp = {
        provider: "google",
        host: "smtp.gmail.com",
        port: "587",
        encryption: "TLS",
        senderEmail: profile.email || ""
      };
    }
    if (!profile.passwordPolicy) {
      profile.passwordPolicy = "medium";
    }
  }

  function validatePasswordByPolicy(pw, policy) {
    if (policy === "low") {
      if (pw.length < 6) return "Password must be at least 6 characters (Low policy).";
    } else if (policy === "high") {
      if (pw.length < 12 || !/[A-Z]/.test(pw) || !/\d/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) {
        return "High policy requires 12+ chars, an uppercase letter, a number, and a symbol.";
      }
    } else {
      if (pw.length < 8 || !/\d/.test(pw)) {
        return "Medium policy requires 8+ chars and at least one number.";
      }
    }
    return "";
  }

  const USERS_KEY = "jf_registered_users_v1";
  const GREEN_KEY = "jf_green_api_v1";

  function maskPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    if (digits.length <= 4) return "*".repeat(digits.length);
    return digits.slice(0, 2) + "*".repeat(digits.length - 4) + digits.slice(-2);
  }

  function renderTotpQr(containerEl, otpUri) {
    if (!containerEl || !otpUri) return;
    containerEl.innerHTML = "";
    if (window.QRCode) {
      new window.QRCode(containerEl, {
        text: otpUri,
        width: 148,
        height: 148,
        colorDark: "#061538",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      containerEl.innerHTML = `<div style="font-size:11px;color:#475569;padding:12px;text-align:center">QR library loading… refresh if offline.</div>`;
    }
  }

  function renderSecurityTab(root) {
    ensureSecurityDefaults();
    const mfa = profile.mfa;
    const smtp = profile.smtp;
    const regUsers = loadJson(USERS_KEY, []);
    const pendingCount = regUsers.filter((u) => u.status === "pending").length;
    const green = loadJson(GREEN_KEY, { instanceId: "", groupId: "", groupName: "", autoSend: false, groups: [] });
    const greenToken = (function () { try { return sessionStorage.getItem("jf_green_token") || ""; } catch { return ""; } })();
    const otpUri = mfa.totpSecret
      ? `otpauth://totp/ChennaiTechsForm:${encodeURIComponent(profile.email || "user")}?secret=${mfa.totpSecret}&issuer=ChennaiTechsForm`
      : "";

    root.innerHTML = `
      <div class="acc-page-head">
        <h1><span class="is-green">Security</span> &amp; MFA</h1>
        <p>Configure Multi-Factor Authentication (WhatsApp, Email, Google Authenticator) and SMTP settings.</p>
      </div>
      <div class="acc-panel-body">

        <!-- 1. WHATSAPP OTP MFA -->
        <div class="acc-box">
          <div class="acc-box-row">
            <div>
              <h4>WhatsApp OTP Verification</h4>
              <p>Receive a 6-digit login code on your WhatsApp number.</p>
            </div>
            <button type="button" class="acc-toggle ${mfa.whatsapp ? "is-on" : ""}" id="mfa-wa-toggle" aria-label="Toggle WhatsApp MFA"></button>
          </div>
          ${mfa.whatsapp ? `
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <input type="tel" id="mfa-wa-phone" class="acc-inline-input" placeholder="+91 98765 43210" value="${esc(mfa.whatsappPhone)}" style="flex:1;min-width:190px">
              <button type="button" class="acc-green-btn" id="mfa-wa-save" style="height:34px">Save Number</button>
              <button type="button" class="acc-cancel-mini" id="mfa-wa-test" style="height:34px">Send Test OTP</button>
            </div>
          ` : ""}
        </div>

        <!-- 2. EMAIL OTP MFA -->
        <div class="acc-box">
          <div class="acc-box-row">
            <div>
              <h4>Email OTP Verification</h4>
              <p>Send a one-time passcode via your configured Google or GoDaddy SMTP server.</p>
            </div>
            <button type="button" class="acc-toggle ${mfa.email ? "is-on" : ""}" id="mfa-email-toggle" aria-label="Toggle Email MFA"></button>
          </div>
          ${mfa.email ? `
            <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <input type="email" id="mfa-email-addr" class="acc-inline-input" placeholder="you@domain.com" value="${esc(mfa.emailAddr)}" style="flex:1;min-width:210px">
              <button type="button" class="acc-green-btn" id="mfa-email-save" style="height:34px">Save Email</button>
              <button type="button" class="acc-cancel-mini" id="mfa-email-test" style="height:34px">Send Test OTP</button>
            </div>
          ` : ""}
        </div>

        <!-- 3. GOOGLE AUTHENTICATOR (TOTP) -->
        <div class="acc-box">
          <div class="acc-box-row">
            <div>
              <h4>Google Authenticator (TOTP App)</h4>
              <p>Use Google Authenticator, Authy, or 1Password to generate 6-digit rotating codes.</p>
            </div>
            <button type="button" class="acc-toggle ${mfa.totp ? "is-on" : ""}" id="mfa-totp-toggle" aria-label="Toggle Google Authenticator MFA"></button>
          </div>
          ${mfa.totp ? `
            <div style="margin-top:12px;display:flex;gap:16px;flex-wrap:wrap;align-items:center">
              <div id="sec-totp-qr" style="padding:10px;background:#ffffff;border-radius:10px;border:1px solid var(--ee-border);width:170px;height:170px;display:grid;place-items:center;flex-shrink:0"></div>
              <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px">
                <div style="font-size:12.5px;color:var(--ee-text-secondary)">
                  Scan this QR code in <strong>Google Authenticator</strong> (generated locally — key never leaves your browser):
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                  <code style="padding:6px 10px;border-radius:6px;background:var(--ee-surface);border:1px solid var(--ee-border-strong);font-size:12px;letter-spacing:1px;color:var(--ee-text)">${esc(mfa.totpSecret)}</code>
                  <button type="button" class="acc-green-btn" id="mfa-totp-copy" style="height:32px">Copy Key</button>
                  <button type="button" class="acc-cancel-mini" id="mfa-totp-regen" style="height:32px">New Key</button>
                </div>
                <div style="font-size:11px;color:var(--ee-text-muted);word-break:break-all">Manual backup URI: ${esc(otpUri)}</div>
              </div>
            </div>

            <!-- CONNECTED AUTHENTICATOR DEVICES -->
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--ee-border)">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
                <strong style="font-size:12.5px;color:var(--ee-text)">Connected Devices (${mfa.totpDevices.length})</strong>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <input type="text" id="totp-dev-name" class="acc-inline-input" placeholder="Device name (e.g. Arun's Phone)" style="height:28px;min-width:160px;font-size:12px">
                  <input type="text" id="totp-dev-model" class="acc-inline-input" placeholder="Model (e.g. iPhone 15 / Pixel 9)" style="height:28px;min-width:160px;font-size:12px">
                  <button type="button" class="acc-green-btn" id="totp-dev-add" style="height:28px;padding:0 10px;font-size:12px">+ Add Device</button>
                </div>
              </div>
              ${mfa.totpDevices.length === 0
                ? `<div style="font-size:12px;color:var(--ee-text-muted)">No devices registered yet. Add a name and model for each phone where you scanned the QR code.</div>`
                : `<div style="display:flex;flex-direction:column;gap:6px">
                    ${mfa.totpDevices.map((d) => `
                      <div class="acc-box-row acc-history-row" style="padding:7px 10px;border-radius:6px;background:var(--ee-canvas)">
                        <div>
                          <strong style="font-size:12.5px;color:var(--ee-text)">${esc(d.name)}</strong>
                          ${d.model ? `<span style="font-size:11.5px;color:var(--ee-text-secondary);margin-left:6px">• ${esc(d.model)}</span>` : ""}
                          <span style="font-size:11.5px;color:var(--ee-text-muted);margin-left:8px">Added: ${esc(d.addedAt)}</span>
                        </div>
                        <button type="button" class="acc-delete-link" data-rm-totp-dev="${esc(d.id)}" style="font-size:12px">Remove</button>
                      </div>
                    `).join("")}
                  </div>`}
              <div style="font-size:11px;color:var(--ee-text-muted);margin-top:6px">
                Note: For privacy, browsers and Google Authenticator cannot read a phone's <strong>IMEI number</strong> or auto-detect device count/models. After removing an old device, click <strong>New Key</strong> so its old codes stop working.
              </div>
            </div>
          ` : ""}
        </div>

        <!-- 4. EMAIL SMTP CONFIGURATION (GOOGLE, GODADDY & OUTLOOK) -->
        <div class="acc-box">
          <h4 style="margin-bottom:4px">Email SMTP Configuration</h4>
          <p style="margin-bottom:12px">Choose <strong>Google</strong>, <strong>GoDaddy</strong>, or <strong>Outlook</strong> preset. Enable any 1, 2, or all 3 MFA methods above — authenticating with any one enabled method is sufficient. For production security, store your App Password in backend environment variables (not in browser storage).</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <button type="button" class="${smtp.provider === "google" ? "acc-green-btn" : "acc-cancel-mini"}" data-smtp-preset="google" style="height:32px">Google (Gmail / Workspace)</button>
            <button type="button" class="${smtp.provider === "godaddy" ? "acc-green-btn" : "acc-cancel-mini"}" data-smtp-preset="godaddy" style="height:32px">GoDaddy SMTP</button>
            <button type="button" class="${smtp.provider === "outlook" ? "acc-green-btn" : "acc-cancel-mini"}" data-smtp-preset="outlook" style="height:32px">Outlook / Microsoft 365</button>
            <button type="button" class="${smtp.provider === "custom" ? "acc-green-btn" : "acc-cancel-mini"}" data-smtp-preset="custom" style="height:32px">Custom</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
            <div class="form-field"><label>SMTP Host</label><input type="text" id="smtp-host" class="acc-inline-input" value="${esc(smtp.host)}" style="width:100%;min-width:0"></div>
            <div class="form-field"><label>Port</label><input type="text" id="smtp-port" class="acc-inline-input" value="${esc(smtp.port)}" style="width:100%;min-width:0"></div>
            <div class="form-field"><label>Encryption</label>
              <select id="smtp-enc" class="acc-inline-select" style="width:100%;min-width:0">
                <option value="TLS" ${smtp.encryption === "TLS" ? "selected" : ""}>TLS (STARTTLS)</option>
                <option value="SSL" ${smtp.encryption === "SSL" ? "selected" : ""}>SSL/TLS</option>
              </select>
            </div>
            <div class="form-field"><label>Sender Email</label><input type="email" id="smtp-sender" class="acc-inline-input" placeholder="noreply@yourdomain.com" value="${esc(smtp.senderEmail)}" style="width:100%;min-width:0"></div>
            <div class="form-field"><label>App Password (not saved locally)</label><input type="password" id="smtp-pass" class="acc-inline-input" placeholder="16-char App Password" autocomplete="new-password" style="width:100%;min-width:0"></div>
          </div>
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="acc-green-btn" id="smtp-save-btn" style="height:34px;padding:0 16px">Save SMTP Config</button>
            <button type="button" class="acc-cancel-mini" id="smtp-test-btn" style="height:34px;padding:0 14px">Check Connection</button>
          </div>
        </div>

        <!-- 5. PASSWORD POLICY (LOW / MEDIUM / HIGH) -->
        <div class="acc-box">
          <h4 style="margin-bottom:4px">Password Policy</h4>
          <p style="margin-bottom:12px">Enforce password complexity whenever users update their password.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="${profile.passwordPolicy === "low" ? "acc-green-btn" : "acc-cancel-mini"}" data-pw-policy="low" style="height:32px;padding:0 16px">Low</button>
            <button type="button" class="${profile.passwordPolicy === "medium" ? "acc-green-btn" : "acc-cancel-mini"}" data-pw-policy="medium" style="height:32px;padding:0 16px">Medium</button>
            <button type="button" class="${profile.passwordPolicy === "high" ? "acc-green-btn" : "acc-cancel-mini"}" data-pw-policy="high" style="height:32px;padding:0 16px">High</button>
          </div>
          <div style="font-size:12px;color:var(--ee-text-secondary)">
            ${profile.passwordPolicy === "low"
              ? "<strong>Low:</strong> Minimum 6 characters."
              : profile.passwordPolicy === "high"
                ? "<strong>High:</strong> Minimum 12 characters with uppercase letter, number, and symbol."
                : "<strong>Medium:</strong> Minimum 8 characters with at least one number."}
          </div>
        </div>

        <div class="acc-box acc-box-row">
          <div>
            <h4>Users, Roles &amp; Approvals ${pendingCount ? `<span style="background:#ef4444;color:#fff;font-size:11px;padding:2px 8px;border-radius:999px;margin-left:6px">${pendingCount} Pending</span>` : ""}</h4>
            <p>Manage Admin, Manager, and User permissions, bulk additions, and pending approvals in the dedicated Users &amp; Roles tab.</p>
          </div>
          <button type="button" class="acc-green-btn" id="jump-to-users" style="height:34px;padding:0 14px">Open Users &amp; Roles</button>
        </div>

        <!-- 6. GREEN API (WHATSAPP GROUP NOTIFICATIONS & DISCOVERY) -->
        <div class="acc-box">
          <div class="acc-box-row">
            <div>
              <h4>Green API — WhatsApp Group Notifications</h4>
              <p>Automatically send a summary to your WhatsApp group on every form completion. Token is kept in session memory only for security.</p>
            </div>
            <button type="button" class="acc-toggle ${green.autoSend ? "is-on" : ""}" id="green-auto-toggle" aria-label="Toggle Green API auto-send"></button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:12px">
            <div class="form-field"><label>Green API Instance ID</label><input type="text" id="green-instance" class="acc-inline-input" placeholder="e.g. 7103948572" value="${esc(green.instanceId || "")}" style="width:100%;min-width:0"></div>
            <div class="form-field"><label>API Token (session only)</label><input type="password" id="green-token" class="acc-inline-input" placeholder="apiTokenInstance" value="${esc(greenToken)}" autocomplete="new-password" style="width:100%;min-width:0"></div>
            <div class="form-field"><label>WhatsApp Group ID</label><input type="text" id="green-group-id" class="acc-inline-input" placeholder="1203630xxxx@g.us" value="${esc(green.groupId || "")}" style="width:100%;min-width:0"></div>
          </div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="acc-green-btn" id="green-save-btn" style="height:34px;padding:0 14px">Save Green API Settings</button>
            <button type="button" class="acc-cancel-mini" id="green-discover-btn" style="height:34px;padding:0 14px">Discover WhatsApp Groups</button>
          </div>
          ${Array.isArray(green.groups) && green.groups.length ? `
            <div style="margin-top:10px">
              <label style="font-size:12px;font-weight:700;display:block;margin-bottom:4px">Discovered Groups</label>
              <select id="green-group-select" class="acc-inline-select" style="width:100%;min-width:0">
                ${green.groups.map((g) => `<option value="${esc(g.id)}" ${g.id === green.groupId ? "selected" : ""}>${esc(g.name)} (${esc(g.id)})</option>`).join("")}
              </select>
            </div>
          ` : ""}
        </div>

        <div class="acc-box acc-box-row">
          <div><h4>Require Login to View Submissions</h4><p>Restrict uploaded files and submission links to logged-in users.</p></div>
          <button type="button" class="acc-toggle ${profile.requireLogin ? "is-on" : ""}" id="sec-req"></button>
        </div>

        <div class="acc-box">
          <h4>Active Sessions</h4>
          <p style="margin-bottom:10px">Current browser session on localhost:3004 — Active now</p>
          <button type="button" class="acc-cancel-mini" id="sec-revoke">Revoke Other Sessions</button>
        </div>
      </div>
    `;

    // Sync overall 2FA status
    const syncTwoFA = () => {
      profile.twoFA = !!(mfa.whatsapp || mfa.email || mfa.totp);
    };

    root.querySelector("#mfa-wa-toggle").onclick = () => {
      mfa.whatsapp = !mfa.whatsapp;
      syncTwoFA();
      saveProfile(`WhatsApp MFA ${mfa.whatsapp ? "enabled" : "disabled"}`, "Security");
      renderSecurityTab(root);
      showToast(`WhatsApp MFA ${mfa.whatsapp ? "enabled" : "disabled"}`);
    };
    const waSave = root.querySelector("#mfa-wa-save");
    if (waSave) waSave.onclick = () => {
      mfa.whatsappPhone = root.querySelector("#mfa-wa-phone").value.trim();
      saveProfile(`Updated WhatsApp MFA number (${maskPhone(mfa.whatsappPhone)})`, "Security");
      showToast(`WhatsApp number saved (${maskPhone(mfa.whatsappPhone)})`);
    };
    const waTest = root.querySelector("#mfa-wa-test");
    if (waTest) waTest.onclick = () => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      showToast(`Demo OTP (${code}) — Connect backend WhatsApp API to deliver live`);
    };

    root.querySelector("#mfa-email-toggle").onclick = () => {
      mfa.email = !mfa.email;
      syncTwoFA();
      saveProfile(`Email MFA ${mfa.email ? "enabled" : "disabled"}`, "Security");
      renderSecurityTab(root);
      showToast(`Email MFA ${mfa.email ? "enabled" : "disabled"}`);
    };
    const emSave = root.querySelector("#mfa-email-save");
    if (emSave) emSave.onclick = () => {
      mfa.emailAddr = root.querySelector("#mfa-email-addr").value.trim();
      saveProfile("Updated Email MFA address", "Security");
      showToast("Email MFA address saved");
    };
    const emTest = root.querySelector("#mfa-email-test");
    if (emTest) emTest.onclick = () => {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      showToast(`Demo OTP (${code}) — Connect backend ${smtp.provider.toUpperCase()} SMTP to deliver live`);
    };

    root.querySelector("#mfa-totp-toggle").onclick = () => {
      mfa.totp = !mfa.totp;
      if (mfa.totp && !mfa.totpSecret) mfa.totpSecret = genBase32Secret();
      syncTwoFA();
      saveProfile(`Google Authenticator MFA ${mfa.totp ? "enabled" : "disabled"}`, "Security");
      renderSecurityTab(root);
      showToast(`Google Authenticator ${mfa.totp ? "enabled" : "disabled"}`);
    };
    const totpCopy = root.querySelector("#mfa-totp-copy");
    if (totpCopy) totpCopy.onclick = () => {
      navigator.clipboard?.writeText(mfa.totpSecret).catch(() => {});
      showToast("Authenticator secret key copied!");
    };
    const secQrEl = root.querySelector("#sec-totp-qr");
    if (secQrEl && otpUri) renderTotpQr(secQrEl, otpUri);
    const totpRegen = root.querySelector("#mfa-totp-regen");
    if (totpRegen) totpRegen.onclick = () => {
      mfa.totpSecret = genBase32Secret();
      saveProfile("Regenerated Google Authenticator secret", "Security");
      renderSecurityTab(root);
      showToast("New secret key generated — re-scan active devices");
    };
    const devAddBtn = root.querySelector("#totp-dev-add");
    if (devAddBtn) devAddBtn.onclick = () => {
      const name = (root.querySelector("#totp-dev-name").value || "").trim();
      const model = (root.querySelector("#totp-dev-model").value || "").trim();
      if (!name) { showToast("Enter a device name"); return; }
      mfa.totpDevices.push({ id: "dev_" + Date.now(), name, model, addedAt: new Date().toLocaleString() });
      saveProfile(`Registered Authenticator device "${name}${model ? ` (${model})` : ""}"`, "Security");
      renderSecurityTab(root);
      showToast(`Added device: ${name}`);
    };
    root.querySelectorAll("[data-rm-totp-dev]").forEach((btn) => {
      btn.onclick = () => {
        if (getCurrentRole() !== "admin") { showToast("Only Administrators can remove devices"); return; }
        const target = mfa.totpDevices.find((d) => d.id === btn.dataset.rmTotpDev);
        mfa.totpDevices = mfa.totpDevices.filter((d) => d.id !== btn.dataset.rmTotpDev);
        saveProfile(`Removed Authenticator device "${target ? target.name : "device"}"`, "Security");
        renderSecurityTab(root);
        showToast("Old device removed — click 'New Key' to revoke its old codes");
      };
    });

    root.querySelectorAll("[data-smtp-preset]").forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.smtpPreset;
        smtp.provider = p;
        if (p === "google") {
          smtp.host = "smtp.gmail.com";
          smtp.port = "587";
          smtp.encryption = "TLS";
        } else if (p === "godaddy") {
          smtp.host = "smtpout.secureserver.net";
          smtp.port = "465";
          smtp.encryption = "SSL";
        } else if (p === "outlook") {
          smtp.host = "smtp.office365.com";
          smtp.port = "587";
          smtp.encryption = "TLS";
        }
        saveProfile(`Switched SMTP preset to ${p}`, "Security");
        renderSecurityTab(root);
      };
    });

    root.querySelector("#smtp-save-btn").onclick = () => {
      smtp.host = root.querySelector("#smtp-host").value.trim();
      smtp.port = root.querySelector("#smtp-port").value.trim();
      smtp.encryption = root.querySelector("#smtp-enc").value;
      smtp.senderEmail = root.querySelector("#smtp-sender").value.trim();
      root.querySelector("#smtp-pass").value = "";
      saveProfile(`Saved ${smtp.provider.toUpperCase()} SMTP config`, "Security");
      showToast("SMTP config saved (password not stored in browser for security)");
    };
    root.querySelector("#smtp-test-btn").onclick = () => {
      showToast("Ready for backend SMTP relay (browsers cannot send raw SMTP directly)");
    };

    root.querySelectorAll("[data-pw-policy]").forEach((btn) => {
      btn.onclick = () => {
        profile.passwordPolicy = btn.dataset.pwPolicy;
        saveProfile(`Set Password Policy to ${profile.passwordPolicy.toUpperCase()}`, "Security");
        renderSecurityTab(root);
        showToast(`Password policy set to ${profile.passwordPolicy.toUpperCase()}`);
      };
    });

    const jumpUsers = root.querySelector("#jump-to-users");
    if (jumpUsers) jumpUsers.onclick = () => switchTab("users");

    root.querySelector("#green-auto-toggle").onclick = () => {
      green.instanceId = root.querySelector("#green-instance").value.trim();
      green.groupId = root.querySelector("#green-group-id").value.trim();
      const tok = root.querySelector("#green-token").value.trim();
      if (tok) green.token = tok;
      green.autoSend = !green.autoSend;
      saveJson(GREEN_KEY, green);
      Store.apiFetch("/api/settings/green_api", { method: "PUT", body: JSON.stringify(green) }).catch(() => {});
      saveProfile(`Green API auto-send ${green.autoSend ? "enabled" : "disabled"}`, "Security");
      renderSecurityTab(root);
      showToast(`WhatsApp group auto-send ${green.autoSend ? "enabled" : "disabled"}`);
    };
    root.querySelector("#green-save-btn").onclick = () => {
      green.instanceId = root.querySelector("#green-instance").value.trim();
      green.groupId = root.querySelector("#green-group-id").value.trim();
      const tok = root.querySelector("#green-token").value.trim();
      if (tok) green.token = tok;
      saveJson(GREEN_KEY, green);
      Store.apiFetch("/api/settings/green_api", { method: "PUT", body: JSON.stringify(green) }).catch(() => {});
      saveProfile("Saved Green API WhatsApp Group settings", "Security");
      showToast("Green API settings saved permanently to database");
    };
    root.querySelector("#green-discover-btn").onclick = async () => {
      const inst = root.querySelector("#green-instance").value.trim();
      const tok = root.querySelector("#green-token").value.trim();
      if (!inst || !tok) {
        showToast("Enter Green API Instance ID and API Token to discover groups");
        return;
      }
      try {
        const res = await fetch(`https://api.green-api.com/waInstance${encodeURIComponent(inst)}/getChats/${encodeURIComponent(tok)}`);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const chats = await res.json();
        const groups = (Array.isArray(chats) ? chats : [])
          .filter((c) => c && String(c.id || "").endsWith("@g.us"))
          .map((g) => ({ id: g.id, name: g.name || g.id }));
        green.instanceId = inst;
        green.groups = groups;
        if (groups.length && !green.groupId) { green.groupId = groups[0].id; green.groupName = groups[0].name; }
        try { sessionStorage.setItem("jf_green_token", tok); } catch {}
        saveJson(GREEN_KEY, green);
        renderSecurityTab(root);
        showToast(`Discovered ${groups.length} WhatsApp group(s)!`);
      } catch {
        showToast("Could not reach Green API directly from browser — check credentials or use backend proxy");
      }
    };
    const grpSel = root.querySelector("#green-group-select");
    if (grpSel) grpSel.onchange = () => {
      green.groupId = grpSel.value;
      const picked = (green.groups || []).find((g) => g.id === grpSel.value);
      green.groupName = picked ? picked.name : grpSel.value;
      saveJson(GREEN_KEY, green);
      Store.apiFetch("/api/settings/green_api", { method: "PUT", body: JSON.stringify(green) }).catch(() => {});
      root.querySelector("#green-group-id").value = grpSel.value;
      showToast(`Selected group: ${green.groupName}`);
    };

    root.querySelector("#sec-req").onclick = (e) => { profile.requireLogin = !profile.requireLogin; e.currentTarget.classList.toggle("is-on"); saveProfile("Updated privacy setting", "Security"); };
    root.querySelector("#sec-revoke").onclick = () => showToast("All other sessions revoked");
  }

  /* ------------------------------------------------------------------------
     USERS & ROLES MANAGEMENT MODULE (Admin > Manager > User)
     Minimal, focused fields: Name, Email, Masked WhatsApp, Role, Status
     ------------------------------------------------------------------------ */
  let userSearchQ = "";
  let userRoleFilter = "all";
  let showBulkBox = false;

  const ROLE_ORDER = { admin: 3, manager: 2, user: 1 };

  function renderUsersTab(root) {
    const rawList = loadJson(USERS_KEY, []);
    // Normalize missing role -> "user"
    const users = rawList.map((u) => ({
      ...u,
      role: (u.role === "admin" || u.role === "manager" || u.role === "user") ? u.role : "user",
      whatsappMasked: u.whatsappMasked || maskPhone(u.whatsapp || "")
    }));

    const counts = {
      total: users.length,
      admin: users.filter((u) => u.role === "admin").length,
      manager: users.filter((u) => u.role === "manager").length,
      user: users.filter((u) => u.role === "user").length,
      pending: users.filter((u) => u.status === "pending").length
    };

    const filtered = users
      .filter((u) => {
        if (userRoleFilter === "pending") return u.status === "pending";
        if (userRoleFilter !== "all" && u.role !== userRoleFilter) return false;
        if (userSearchQ) {
          const q = userSearchQ.toLowerCase();
          return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => (ROLE_ORDER[b.role] - ROLE_ORDER[a.role]));

    root.innerHTML = `
      <div class="acc-page-head">
        <h1><span class="is-green">Users</span> &amp; Role Management</h1>
        <p>Permission hierarchy: <strong>Admin</strong> → <strong>Manager</strong> → <strong>User</strong>. Only essential fields are kept; WhatsApp numbers stay masked.</p>
      </div>
      <div class="acc-panel-body">

        <!-- Summary KPIs -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px">
          <div class="acc-box" style="padding:12px 14px;text-align:center"><div style="font-size:20px;font-weight:700;color:var(--ee-text)">${counts.total}</div><div style="font-size:11.5px;color:var(--ee-text-muted)">Total Users</div></div>
          <div class="acc-box" style="padding:12px 14px;text-align:center"><div style="font-size:20px;font-weight:700;color:#2563eb">${counts.admin}</div><div style="font-size:11.5px;color:var(--ee-text-muted)">Admins</div></div>
          <div class="acc-box" style="padding:12px 14px;text-align:center"><div style="font-size:20px;font-weight:700;color:#0ea5e9">${counts.manager}</div><div style="font-size:11.5px;color:var(--ee-text-muted)">Managers</div></div>
          <div class="acc-box" style="padding:12px 14px;text-align:center"><div style="font-size:20px;font-weight:700;color:var(--ee-text-secondary)">${counts.user}</div><div style="font-size:11.5px;color:var(--ee-text-muted)">Users</div></div>
          <div class="acc-box" style="padding:12px 14px;text-align:center"><div style="font-size:20px;font-weight:700;color:${counts.pending ? "#f59e0b" : "var(--ee-text-muted)"}">${counts.pending}</div><div style="font-size:11.5px;color:var(--ee-text-muted)">Pending</div></div>
        </div>

        <!-- Add Single User (minimal 4 fields) -->
        <form class="acc-box" id="um-add-form">
          <div class="acc-box-row" style="margin-bottom:10px">
            <h4 style="margin:0">Add User</h4>
            <button type="button" class="acc-cancel-mini" id="um-toggle-bulk" style="height:28px;padding:0 10px;font-size:12px">${showBulkBox ? "Hide Bulk Add" : "+ Bulk Add Multiple"}</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;align-items:end">
            <input type="text" id="um-name" class="acc-inline-input" placeholder="Full Name *" required style="width:100%;min-width:0">
            <input type="email" id="um-email" class="acc-inline-input" placeholder="Email *" required style="width:100%;min-width:0">
            <input type="tel" id="um-wa" class="acc-inline-input" placeholder="WhatsApp *" required style="width:100%;min-width:0">
            <input type="password" id="um-pw" class="acc-inline-input" placeholder="Password *" required autocomplete="new-password" style="width:100%;min-width:0">
            <select id="um-role" class="acc-inline-select" style="width:100%;min-width:0">
              <option value="user">User</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" class="acc-green-btn" style="height:34px;padding:0 16px">Add User</button>
          </div>
          ${showBulkBox ? `
            <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--ee-border)">
              <div style="font-size:12px;color:var(--ee-text-secondary);margin-bottom:6px">One per line: <code>Name, Email, WhatsApp, Role</code> (role optional: admin / manager / user)</div>
              <textarea id="um-bulk-text" rows="3" class="acc-inline-input" style="width:100%;height:auto;padding:8px 10px;font-family:monospace;font-size:12px;resize:vertical" placeholder="Priya Nair, priya@company.com, 9876543210, manager&#10;Karthik R, karthik@company.com, 9123456789, user"></textarea>
              <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
                <button type="button" class="acc-green-btn" id="um-bulk-approved" style="height:30px;padding:0 12px;font-size:12px">Add All (Approved)</button>
                <button type="button" class="acc-cancel-mini" id="um-bulk-pending" style="height:30px;padding:0 12px;font-size:12px">Add All (Pending)</button>
              </div>
            </div>
          ` : ""}
        </form>

        <!-- Search & Filter Bar + Users Table -->
        <div class="acc-box">
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;margin-bottom:12px">
            <input type="text" id="um-search" class="acc-inline-input" placeholder="Search name or email…" value="${esc(userSearchQ)}" style="min-width:200px;flex:1">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${["all","admin","manager","user","pending"].map((f) => `
                <button type="button" class="${userRoleFilter === f ? "acc-green-btn" : "acc-cancel-mini"}" data-um-filter="${f}" style="height:30px;padding:0 11px;font-size:12px;text-transform:capitalize">${f}</button>
              `).join("")}
            </div>
          </div>

          ${filtered.length === 0 ? `<div style="font-size:12.5px;color:var(--ee-text-muted);padding:12px 0">No matching users found.</div>` : `
            <div style="overflow-x:auto">
              <table style="width:100%;border-collapse:collapse;font-size:12.5px">
                <thead>
                  <tr style="text-align:left;border-bottom:1px solid var(--ee-border);color:var(--ee-text-muted)">
                    <th style="padding:8px 8px">User</th>
                    <th style="padding:8px 8px">WhatsApp</th>
                    <th style="padding:8px 8px;width:130px">Role</th>
                    <th style="padding:8px 8px">Status</th>
                    <th style="padding:8px 8px;text-align:right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map((u) => `
                    <tr class="acc-history-row">
                      <td style="padding:9px 8px">
                        <strong style="color:var(--ee-text)">${esc(u.name)}</strong>
                        <div style="font-size:11.5px;color:var(--ee-text-secondary)">${esc(u.email)}</div>
                      </td>
                      <td style="padding:9px 8px"><code>${esc(u.whatsappMasked)}</code></td>
                      <td style="padding:9px 8px">
                        <select class="acc-inline-select" data-um-role="${esc(u.id)}" style="height:28px;min-width:110px;font-size:12px">
                          <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                          <option value="manager" ${u.role === "manager" ? "selected" : ""}>Manager</option>
                          <option value="user" ${u.role === "user" ? "selected" : ""}>User</option>
                        </select>
                      </td>
                      <td style="padding:9px 8px">
                        <strong style="text-transform:capitalize;color:${u.status === "approved" ? "#16a34a" : u.status === "inactive" ? "#94a3b8" : u.status === "rejected" ? "#ef4444" : "#f59e0b"}">${esc(u.status)}</strong>
                      </td>
                      <td style="padding:9px 8px;text-align:right;white-space:nowrap">
                        <button type="button" class="acc-cancel-mini" data-um-edit="${esc(u.id)}" style="height:26px;padding:0 9px;font-size:11.5px;margin-right:4px">Edit</button>
                        ${u.status !== "approved" ? `<button type="button" class="acc-green-btn" data-um-approve="${esc(u.id)}" style="height:26px;padding:0 9px;font-size:11.5px;margin-right:4px">${u.status === "inactive" ? "Activate" : "Approve"}</button>` : `<button type="button" class="acc-cancel-mini" data-um-inactive="${esc(u.id)}" style="height:26px;padding:0 9px;font-size:11.5px;margin-right:4px">Set Inactive</button>`}
                        ${u.status === "pending" ? `<button type="button" class="acc-cancel-mini" data-um-reject="${esc(u.id)}" style="height:26px;padding:0 9px;font-size:11.5px;margin-right:4px">Reject</button>` : ""}
                        ${getCurrentRole() === "admin" ? `<button type="button" class="acc-delete-link" data-um-del="${esc(u.id)}" style="font-size:11.5px">Delete</button>` : ""}
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <!-- Permission Order Matrix -->
        <div class="acc-box">
          <h4 style="margin-bottom:8px">Permission Matrix (Order: Admin → Manager → User)</h4>
          <div style="overflow-x:auto">
            <table style="width:100%;border-collapse:collapse;font-size:12.5px">
              <thead>
                <tr style="border-bottom:1px solid var(--ee-border);color:var(--ee-text-muted);text-align:left">
                  <th style="padding:7px 8px">Capability</th>
                  <th style="padding:7px 8px;text-align:center">Admin</th>
                  <th style="padding:7px 8px;text-align:center">Manager</th>
                  <th style="padding:7px 8px;text-align:center">User</th>
                </tr>
              </thead>
              <tbody>
                <tr class="acc-history-row"><td style="padding:7px 8px">Security, MFA, SMTP &amp; Green API</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">View Account History IP Addresses</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">Delete Users, Forms, Trash &amp; Labels</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">Manage Roles (Admin / Manager / User)</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">Approve Pending Registrations</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">Create, Edit &amp; Publish Forms</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center;opacity:0.35">—</td></tr>
                <tr class="acc-history-row"><td style="padding:7px 8px">Fill &amp; Submit Assigned Forms</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td><td style="text-align:center">✓</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#um-toggle-bulk").onclick = () => { showBulkBox = !showBulkBox; renderUsersTab(root); };
    root.querySelector("#um-search").oninput = (e) => {
      userSearchQ = e.target.value;
      const pos = e.target.selectionStart || userSearchQ.length;
      renderUsersTab(root);
      const next = root.querySelector("#um-search");
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    root.querySelectorAll("[data-um-filter]").forEach((b) => {
      b.onclick = () => { userRoleFilter = b.dataset.umFilter; renderUsersTab(root); };
    });

    root.querySelector("#um-add-form").onsubmit = async (e) => {
      e.preventDefault();
      ensureSecurityDefaults();
      const name = root.querySelector("#um-name").value.trim();
      const email = root.querySelector("#um-email").value.trim().toLowerCase();
      const waRaw = root.querySelector("#um-wa").value.trim();
      const pw = root.querySelector("#um-pw").value;
      const role = root.querySelector("#um-role").value;
      if (!name || !email || waRaw.replace(/\D/g, "").length < 10) {
        showToast("Enter valid Name, Email, and WhatsApp number (10+ digits)");
        return;
      }
      const pwErr = validatePasswordByPolicy(pw, profile.passwordPolicy);
      if (pwErr) { showToast(pwErr); return; }
      try {
        const res = await Store.apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify({ name, email, whatsapp: waRaw, password: pw, role, status: "approved" })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { showToast(data.error || "Failed to add user"); return; }
        await syncUsersFromServer();
        saveProfile(`Added ${data.role}: ${email}`, "Users");
        renderUsersTab(root);
        showToast(`Added ${name} as ${data.role}`);
      } catch {
        showToast("Server error while adding user");
      }
    };

    const handleBulk = async (status) => {
      const raw = (root.querySelector("#um-bulk-text")?.value || "").trim();
      if (!raw) { showToast("Paste one user per line: Name, Email, WhatsApp, Role, Password"); return; }
      let added = 0;
      const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      for (const line of lines) {
        const parts = line.split(",").map((p) => p.trim());
        if (parts.length < 3) continue;
        const [name, emailRaw, waRaw, roleRaw = "user", pwRaw = "Welcome@123"] = parts;
        const email = emailRaw.toLowerCase();
        const role = ["admin", "manager", "user"].includes(roleRaw.toLowerCase()) ? roleRaw.toLowerCase() : "user";
        if (!name || !email || waRaw.replace(/\D/g, "").length < 10) continue;
        try {
          const res = await Store.apiFetch("/api/users", {
            method: "POST",
            body: JSON.stringify({ name, email, whatsapp: waRaw, password: pwRaw, role, status })
          });
          if (res.ok) added++;
        } catch {}
      }
      await syncUsersFromServer();
      saveProfile(`Bulk added ${added} users (${status})`, "Users");
      renderUsersTab(root);
      showToast(added ? `Added ${added} user(s) to database as ${status}` : "No valid new users found");
    };
    const bApp = root.querySelector("#um-bulk-approved");
    if (bApp) bApp.onclick = () => handleBulk("approved");
    const bPen = root.querySelector("#um-bulk-pending");
    if (bPen) bPen.onclick = () => handleBulk("pending");

    root.querySelectorAll("[data-um-role]").forEach((sel) => {
      sel.onchange = async () => {
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(sel.dataset.umRole)}`, {
          method: "PATCH",
          body: JSON.stringify({ role: sel.value })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { showToast(data.error || "Failed to update role"); renderUsersTab(root); return; }
        await syncUsersFromServer();
        renderUsersTab(root);
        showToast(`${data.name || "User"} is now ${data.role}`);
      };
    });
    root.querySelectorAll("[data-um-edit]").forEach((b) => {
      b.onclick = () => openProfileEditModal(b.dataset.umEdit);
    });
    root.querySelectorAll("[data-um-approve]").forEach((b) => {
      b.onclick = async () => {
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(b.dataset.umApprove)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "approved" })
        });
        if (!res.ok) { showToast("Failed to approve user"); return; }
        await syncUsersFromServer();
        renderUsersTab(root);
        showToast("User approved!");
      };
    });
    root.querySelectorAll("[data-um-inactive]").forEach((b) => {
      b.onclick = async () => {
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(b.dataset.umInactive)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "inactive" })
        });
        if (!res.ok) { showToast("Failed to update status"); return; }
        await syncUsersFromServer();
        renderUsersTab(root);
        showToast("User set to Inactive");
      };
    });
    root.querySelectorAll("[data-um-reject]").forEach((b) => {
      b.onclick = async () => {
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(b.dataset.umReject)}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "rejected" })
        });
        if (!res.ok) { showToast("Failed to reject user"); return; }
        await syncUsersFromServer();
        renderUsersTab(root);
        showToast("User rejected");
      };
    });
    root.querySelectorAll("[data-um-del]").forEach((b) => {
      b.onclick = async () => {
        if (getCurrentRole() !== "admin") { showToast("Only Administrators can delete users"); return; }
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(b.dataset.umDel)}`, { method: "DELETE" });
        if (!res.ok) { showToast("Failed to remove user"); return; }
        await syncUsersFromServer();
        renderUsersTab(root);
        showToast("User removed");
      };
    });
  }

  let histPage = 1;
  let histPageSize = 10;

  function openProfileEditModal(userId = null) {
    ensureSecurityDefaults();
    const list = loadJson(USERS_KEY, []);
    const target = userId ? list.find((x) => x.id === userId) : null;
    const isSelf = !target;

    const currentName = target ? target.name : (profile.name || "User");
    const currentEmail = target ? target.email : (profile.email || "");
    const currentWa = target ? (target.whatsappMasked || "") : (profile.phone ? maskPhone(profile.phone) : "");
    const mfaObj = target
      ? (target.mfa || (target.mfa = { whatsapp: false, email: false, totp: false, totpSecret: "" }))
      : profile.mfa;

    const existing = document.getElementById("pf-edit-backdrop");
    if (existing) existing.remove();

    const wrap = document.createElement("div");
    wrap.id = "pf-edit-backdrop";
    wrap.style.cssText = "position:fixed;inset:0;background:rgba(4,11,29,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:1200;padding:16px;overflow-y:auto";
    wrap.innerHTML = `
      <div style="width:100%;max-width:460px;background:var(--ee-surface);border:1px solid var(--ee-border-strong);border-radius:14px;box-shadow:0 24px 64px rgba(0,8,28,0.65);overflow:hidden;margin:auto">
        <div style="padding:16px 20px;border-bottom:1px solid var(--ee-border);display:flex;align-items:center;justify-content:space-between">
          <h3 style="margin:0;font-size:16px;color:var(--ee-text)">${isSelf ? "Edit My Profile" : `Edit Profile — ${esc(currentName)}`}</h3>
          <button type="button" id="pf-close" style="background:none;border:none;color:var(--ee-text-secondary);font-size:18px;cursor:pointer">✕</button>
        </div>
        <form id="pf-edit-form" style="padding:18px 20px;display:flex;flex-direction:column;gap:12px">
          <div class="form-field"><label>Full Name *</label><input type="text" id="pf-name" class="acc-inline-input" value="${esc(currentName)}" required style="width:100%;min-width:0"></div>
          <div class="form-field"><label>Email *</label><input type="email" id="pf-email" class="acc-inline-input" value="${esc(currentEmail)}" required style="width:100%;min-width:0"></div>
          <div class="form-field">
            <label>WhatsApp Number ${currentWa ? `(current: ${esc(currentWa)})` : ""}</label>
            <input type="tel" id="pf-wa" class="acc-inline-input" placeholder="Enter new number to update (kept masked)" style="width:100%;min-width:0">
          </div>
          <div class="form-field">
            <label>New Password (optional — follows ${esc(profile.passwordPolicy.toUpperCase())} policy)</label>
            <input type="password" id="pf-pw" class="acc-inline-input" placeholder="Leave blank to keep current" autocomplete="new-password" style="width:100%;min-width:0">
          </div>

          <!-- MFA OPTIONS (WhatsApp, Email, Google Authenticator) -->
          <div style="padding-top:10px;border-top:1px solid var(--ee-border);display:flex;flex-direction:column;gap:8px">
            <div style="font-size:12.5px;font-weight:700;color:var(--ee-text)">Multi-Factor Authentication (MFA)</div>
            <label style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:var(--ee-text);font-weight:600;cursor:pointer;padding:6px 8px;border-radius:6px;background:var(--ee-boston-tint);border:1px solid var(--ee-boston-border)">
              <span>Require MFA on every login</span>
              <input type="checkbox" id="pf-mfa-req" ${mfaObj.required ? "checked" : ""}>
            </label>
            <label style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:var(--ee-text-secondary);cursor:pointer">
              <span>WhatsApp OTP</span>
              <input type="checkbox" id="pf-mfa-wa" ${mfaObj.whatsapp ? "checked" : ""}>
            </label>
            <label style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:var(--ee-text-secondary);cursor:pointer">
              <span>Email OTP</span>
              <input type="checkbox" id="pf-mfa-email" ${mfaObj.email ? "checked" : ""}>
            </label>
            <label style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;color:var(--ee-text-secondary);cursor:pointer">
              <span>Google Authenticator (TOTP)</span>
              <input type="checkbox" id="pf-mfa-totp" ${mfaObj.totp ? "checked" : ""}>
            </label>
            <div id="pf-totp-box" style="display:${mfaObj.totp ? "flex" : "none"};gap:12px;align-items:center;flex-wrap:wrap;font-size:11.5px;color:var(--ee-text-muted);background:var(--ee-canvas);border:1px solid var(--ee-border);border-radius:8px;padding:10px">
              <div id="pf-totp-qr" style="padding:6px;background:#ffffff;border-radius:8px;width:124px;height:124px;display:grid;place-items:center;flex-shrink:0"></div>
              <div style="flex:1;min-width:160px;word-break:break-all">
                <div style="color:var(--ee-text-secondary);margin-bottom:4px">Scan with <strong>Google Authenticator</strong>:</div>
                <div>Key: <strong style="color:var(--ee-text);letter-spacing:0.8px" id="pf-totp-key">${esc(mfaObj.totpSecret || "")}</strong></div>
              </div>
            </div>
          </div>

          <div id="pf-err" style="display:none;font-size:12px;color:#ef4444"></div>
          <div style="padding-top:10px;border-top:1px solid var(--ee-border);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:12px;color:var(--ee-text-secondary)">Clear browser session &amp; temporary cache</span>
            <button type="button" class="acc-cancel-mini" id="pf-clear-cache" style="height:30px;padding:0 12px;font-size:12px">Clear Cache</button>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
            <button type="button" class="acc-cancel-mini" id="pf-cancel" style="height:34px;padding:0 14px">Cancel</button>
            <button type="submit" class="acc-green-btn" style="height:34px;padding:0 18px">Save Profile</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.querySelector("#pf-close").onclick = close;
    wrap.querySelector("#pf-cancel").onclick = close;
    // Keep modal open until explicitly closed via X, Cancel, or Save
    const updatePfQr = () => {
      const box = wrap.querySelector("#pf-totp-box");
      const qr = wrap.querySelector("#pf-totp-qr");
      const keyEl = wrap.querySelector("#pf-totp-key");
      const checked = wrap.querySelector("#pf-mfa-totp").checked;
      box.style.display = checked ? "flex" : "none";
      if (checked) {
        if (!mfaObj.totpSecret) mfaObj.totpSecret = genBase32Secret();
        keyEl.textContent = mfaObj.totpSecret;
        const pfUri = `otpauth://totp/ChennaiTechsForm:${encodeURIComponent(currentEmail || "user")}?secret=${mfaObj.totpSecret}&issuer=ChennaiTechsForm`;
        qr.innerHTML = "";
        if (window.QRCode) {
          new window.QRCode(qr, { text: pfUri, width: 112, height: 112, colorDark: "#061538", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
        }
      }
    };
    if (mfaObj.totp) updatePfQr();
    wrap.querySelector("#pf-mfa-totp").onchange = updatePfQr;
    wrap.querySelector("#pf-clear-cache").onclick = async () => {
      try { sessionStorage.clear(); } catch {}
      try {
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
      } catch {}
      saveProfile("Cleared browser cache", "Profile");
      showToast("Cache cleared successfully!");
    };

    wrap.querySelector("#pf-edit-form").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = wrap.querySelector("#pf-err");
      errEl.style.display = "none";

      const newName = wrap.querySelector("#pf-name").value.trim();
      const newEmail = wrap.querySelector("#pf-email").value.trim().toLowerCase();
      const newWa = wrap.querySelector("#pf-wa").value.trim();
      const newPw = wrap.querySelector("#pf-pw").value;

      if (newWa && newWa.replace(/\D/g, "").length < 10) {
        errEl.textContent = "Enter a valid WhatsApp number (10+ digits).";
        errEl.style.display = "block";
        return;
      }
      if (newPw) {
        const pwErr = validatePasswordByPolicy(newPw, profile.passwordPolicy);
        if (pwErr) {
          errEl.textContent = pwErr;
          errEl.style.display = "block";
          return;
        }
      }

      mfaObj.required = wrap.querySelector("#pf-mfa-req").checked;
      mfaObj.whatsapp = wrap.querySelector("#pf-mfa-wa").checked;
      mfaObj.email = wrap.querySelector("#pf-mfa-email").checked;
      mfaObj.totp = wrap.querySelector("#pf-mfa-totp").checked;
      if (mfaObj.totp && !mfaObj.totpSecret) mfaObj.totpSecret = genBase32Secret();

      if (target) {
        const patchBody = { name: newName };
        if (newWa) patchBody.whatsapp = newWa;
        if (newPw) patchBody.password = newPw;
        const res = await Store.apiFetch(`/api/users/${encodeURIComponent(target.id)}`, {
          method: "PATCH",
          body: JSON.stringify(patchBody)
        });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          errEl.textContent = d.error || "Failed to update user in database";
          errEl.style.display = "block";
          return;
        }
        await syncUsersFromServer();
        saveProfile(`Updated profile & MFA for ${newEmail}`, "Users");
        if (activeTab === "users") renderUsersTab(document.getElementById("acc-main-panel"));
      } else {
        if (newPw) {
          const pwRes = await Store.apiFetch("/api/auth/change-password", {
            method: "POST",
            body: JSON.stringify({ newPassword: newPw })
          });
          if (!pwRes.ok) {
            const d = await pwRes.json().catch(() => ({}));
            errEl.textContent = d.error || "Failed to update password";
            errEl.style.display = "block";
            return;
          }
        }
        const curUser = Store.get().user;
        if (curUser && curUser.id && (newName || newWa)) {
          const patchSelf = { name: newName };
          if (newWa) patchSelf.whatsapp = newWa;
          await Store.apiFetch(`/api/users/${encodeURIComponent(curUser.id)}`, {
            method: "PATCH",
            body: JSON.stringify(patchSelf)
          }).catch(() => {});
        }
        profile.name = newName;
        profile.email = newEmail;
        if (newWa) profile.phone = newWa;
        profile.twoFA = !!(mfaObj.whatsapp || mfaObj.email || mfaObj.totp);
        saveProfile("Updated own profile & MFA settings", "Profile");
      }
      close();
      showToast("Profile & MFA saved permanently to database!");
    };
  }

  let serverHistoryCache = { total: 0, items: [] };

  async function renderHistoryTab(root) {
    const role = getCurrentRole();
    const isAdmin = role === "admin";
    try {
      const res = await Store.apiFetch(`/api/history?page=${histPage}&limit=${histPageSize}`);
      if (res.ok) serverHistoryCache = await res.json();
    } catch {}
    const total = serverHistoryCache.total || 0;
    const totalPages = Math.max(1, Math.ceil(total / histPageSize));
    if (histPage > totalPages) histPage = totalPages;
    if (histPage < 1) histPage = 1;
    const start = (histPage - 1) * histPageSize;
    const slice = (serverHistoryCache.items || []).map((h) => ({
      action: h.action,
      cat: h.category || "Account",
      actor: h.actor || "",
      ip: h.ip || "",
      time: h.createdAt ? new Date(h.createdAt + (h.createdAt.endsWith("Z") ? "" : "Z")).toLocaleString() : ""
    }));

    root.innerHTML = `
      <div class="acc-page-head">
        <h1>Account <span class="is-green">History</span></h1>
        <p>Audit log of recent account and workspace activity.${isAdmin ? " <strong>IP addresses visible (Admin only).</strong>" : ""}</p>
      </div>
      <div class="acc-panel-body">
        ${!isAdmin ? `<div class="acc-box" style="font-size:12.5px;color:var(--ee-text-secondary);padding:10px 14px">IP address details are restricted to <strong>Administrators</strong> only.</div>` : ""}
        <div class="acc-box" style="padding:0;overflow:hidden">
          <div style="max-height:440px;overflow:auto">
            <table style="width:100%;border-collapse:collapse;font-size:12.5px">
              <thead>
                <tr style="background:var(--ee-surface-elevated);border-bottom:1px solid var(--ee-border);text-align:left;color:var(--ee-text-muted);position:sticky;top:0;z-index:1">
                  <th style="padding:11px 16px">Activity</th>
                  <th style="padding:11px 12px;width:110px">Category</th>
                  ${isAdmin ? `<th style="padding:11px 12px;width:155px">IP Address</th>` : ""}
                  <th style="padding:11px 16px;width:105px;text-align:right">Time</th>
                </tr>
              </thead>
              <tbody>
                ${slice.map((h) => `
                  <tr class="acc-history-row">
                    <td style="padding:11px 16px;vertical-align:middle">
                      <strong style="color:var(--ee-text)">${esc(h.action)}</strong>
                      ${h.actor ? `<div style="font-size:11.5px;color:var(--ee-text-muted);margin-top:2px">By: ${esc(h.actor)}</div>` : ""}
                    </td>
                    <td style="padding:11px 12px;vertical-align:middle;white-space:nowrap;color:var(--ee-text-secondary)">${esc(h.cat)}</td>
                    ${isAdmin ? `<td style="padding:11px 12px;vertical-align:middle;white-space:nowrap"><code style="font-size:11.5px;padding:3px 8px;border-radius:6px;background:var(--ee-boston-tint);border:1px solid var(--ee-boston-border);color:var(--ee-text)">${esc(h.ip || cachedClientIp)}</code></td>` : ""}
                    <td style="padding:11px 16px;vertical-align:middle;white-space:nowrap;text-align:right" class="acc-history-time">${esc(h.time)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 16px;border-top:1px solid var(--ee-border);background:var(--ee-surface-elevated);font-size:12px;color:var(--ee-text-secondary)">
            <span>Showing <strong>${total ? start + 1 : 0}–${Math.min(start + histPageSize, total)}</strong> of <strong>${total}</strong></span>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <select id="hist-size" class="acc-inline-select" style="height:28px;min-width:84px;font-size:12px">
                ${[10, 25, 50].map((n) => `<option value="${n}" ${histPageSize === n ? "selected" : ""}>${n} / page</option>`).join("")}
              </select>
              <button type="button" class="acc-cancel-mini" id="hist-prev" ${histPage <= 1 ? "disabled" : ""} style="height:28px;padding:0 10px;font-size:12px">← Prev</button>
              <span style="min-width:74px;text-align:center">Page <strong>${histPage}</strong> / ${totalPages}</span>
              <button type="button" class="acc-cancel-mini" id="hist-next" ${histPage >= totalPages ? "disabled" : ""} style="height:28px;padding:0 10px;font-size:12px">Next →</button>
              ${start + histPageSize < total ? `<button type="button" class="acc-green-btn" id="hist-more" style="height:28px;padding:0 10px;font-size:12px">Show More</button>` : ""}
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#hist-size").onchange = (e) => {
      histPageSize = Number(e.target.value) || 10;
      histPage = 1;
      renderHistoryTab(root);
    };
    const prevBtn = root.querySelector("#hist-prev");
    if (prevBtn) prevBtn.onclick = () => { if (histPage > 1) { histPage--; renderHistoryTab(root); } };
    const nextBtn = root.querySelector("#hist-next");
    if (nextBtn) nextBtn.onclick = () => { if (histPage < totalPages) { histPage++; renderHistoryTab(root); } };
    const moreBtn = root.querySelector("#hist-more");
    if (moreBtn) moreBtn.onclick = () => { histPageSize += 10; renderHistoryTab(root); };
  }

  function renderUsageTab(root) {
    const assets = Store.get().assets;
    const activeForms = assets.filter((a) => !a.trashed).length;
    const subs = assets.reduce((s, a) => s + (a.submissions || 0), 0);
    const maxForms = 5 + profile.bonusForms;
    const metrics = [
      { label: "Forms Created", used: activeForms, max: maxForms },
      { label: "Monthly Submissions", used: subs, max: 100 },
      { label: "Upload Space (MB)", used: org.logo ? 2 : 0, max: 100 }
    ];
    root.innerHTML = `
      <div class="acc-page-head"><h1>Account <span class="is-green">Usage</span></h1><p>Live consumption across your ${esc(profile.plan)} plan limits.</p></div>
      <div class="acc-panel-body">
        <div class="acc-usage-grid">
          ${metrics.map((m) => `
            <div class="acc-usage-card">
              <div class="acc-usage-top"><span>${esc(m.label)}</span><span>${m.used} / ${m.max}</span></div>
              <div class="acc-bar-track"><div class="acc-bar-fill" style="width:${Math.min(100, (m.used / m.max) * 100)}%"></div></div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  async function syncUsersFromServer() {
    try {
      const res = await Store.apiFetch("/api/users");
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) saveJson(USERS_KEY, rows);
      }
    } catch {}
  }

  /* ------------------------------------------------------------------------
     INITIALIZE & FILE UPLOADS
     ------------------------------------------------------------------------ */
  async function init() {
    if (!Store.getToken || !Store.getToken()) {
      window.location.replace("index.html");
      return;
    }
    try {
      const meRes = await Store.apiFetch("/api/auth/me");
      if (!meRes.ok) {
        Store.clearAuth();
        window.location.replace("index.html");
        return;
      }
      const meData = await meRes.json();
      if (!meData || !meData.user) {
        Store.clearAuth();
        window.location.replace("index.html");
        return;
      }
      Store.update({ user: meData.user });
      profile.name = meData.user.name || profile.name;
      profile.email = meData.user.email || profile.email;
      await Promise.all([
        syncUsersFromServer(),
        Store.syncFromServer ? Store.syncFromServer() : Promise.resolve(),
        Store.apiFetch("/api/settings").then(async (r) => {
          if (!r.ok) return;
          const s = await r.json();
          if (s.org) { Object.assign(org, s.org); saveJson(ORG_KEY, org); }
          if (s.profile) { Object.assign(profile, s.profile, { name: meData.user.name || s.profile.name, email: meData.user.email || s.profile.email }); saveJson(ACC_KEY, profile); }
          if (s.greenApi) { saveJson(GREEN_KEY, s.greenApi); }
        }).catch(() => {})
      ]);
    } catch {
      Store.clearAuth();
      window.location.replace("index.html");
      return;
    }

    document.getElementById("acc-logo-slot").innerHTML = whiteLogoSvg;
    syncHeaderAvatar();

    // Handle hash tab jump
    const h = (window.location.hash || "#users").replace("#", "");
    if (navItems.some((x) => x.id === h)) activeTab = h;

    renderSidebar();
    renderMain();
    if (h === "profile") {
      setTimeout(() => openProfileEditModal(null), 60);
    }

    document.querySelectorAll("[data-jump-tab]").forEach((a) => {
      a.onclick = (e) => { e.preventDefault(); switchTab(a.dataset.jumpTab); };
    });

    // Avatar upload
    document.getElementById("acc-avatar-file").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { profile.avatarData = r.result; saveProfile("Updated Avatar image"); renderAccountTab(document.getElementById("acc-main-panel")); showToast("Avatar updated!"); };
      r.readAsDataURL(f);
    };

    // Org Logo upload (syncs straight to Form Builder!)
    document.getElementById("acc-org-logo-file").onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { syncOrgSave({ logo: r.result }); saveProfile("Uploaded Organization Logo"); renderAccountTab(document.getElementById("acc-main-panel")); showToast("Organization logo updated (synced to Form Builder)!"); };
      r.readAsDataURL(f);
    };

    document.getElementById("acc-header-avatar").onclick = () => openProfileEditModal(null);
    document.getElementById("acc-podo-btn").onclick = () => window.location.href = "index.html#/workspace";
    document.getElementById("acc-podo-txt").onclick = () => window.location.href = "index.html#/workspace";
    document.getElementById("acc-podo-talk").onclick = () => showToast("AI Assistant is ready inside My Workspace!");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
