/* ==========================================================================
   Chennai Techs Form Builder — Complete Interactive Controller
   Supports: All 33 Basic Elements, Payments, Widgets, Drag/Drop Reorder,
   Undo/Redo, Organization Settings Modal, Properties/Themes/Design/CSS,
   Preview Form Mode, SETTINGS & PUBLISH Tabs, and AI Copilot
   ========================================================================== */

(function () {
  const { basicElements, paymentGateways, widgets, industries, themes, defaultFields, icons } = window.FBData;
  const { brandLogo, holidayTree, ui } = window.JFIcons;
  const Store = window.JFStore;

  const ORG_KEY = "jf_org_settings_v1";
  const FORMS_KEY = "jf_builder_forms_v1";

  const params = new URLSearchParams(window.location.search);
  const formId = params.get("id") || "default";

  // Helper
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

  function loadJson(key, fallback) {
    try {
      const r = localStorage.getItem(key);
      return r ? JSON.parse(r) : fallback;
    } catch { return fallback; }
  }

  function saveJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function nowTimeLabel() {
    return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  /* ------------------------------------------------------------------------
     STATE & UNDO/REDO HISTORY
     ------------------------------------------------------------------------ */
  const allForms = loadJson(FORMS_KEY, {});
  let workspaceAsset = Store.get().assets.find((a) => a.id === formId) || null;

  let formState = allForms[formId] || {
    id: formId,
    title: workspaceAsset ? workspaceAsset.title : "Form",
    fields: structuredClone(defaultFields),
    theme: "default",
    customCss: "",
    formWidth: 752,
    accentColor: "#0a1551",
    settings: {
      status: "Enabled",
      submitText: "Submit",
      notifyEmail: "team@example.com",
      thankYou: "Thank you! Your submission has been received."
    }
  };

  let orgSettings = loadJson(ORG_KEY, {
    logo: "",
    name: "",
    industry: "Event Organization",
    dontShow: false
  });

  let selectedFieldId = null;
  let activeElTab = "basic";
  let elSearch = "";
  let activeTopTab = "build";
  let isPreview = false;
  let undoStack = [];
  let redoStack = [];
  let dragFieldId = null;

  let dbSaveTimer = null;
  let dirtyPending = false;

  function buildFormPayload() {
    workspaceAsset = Store.get().assets.find((a) => a.id === formId) || workspaceAsset;
    return {
      id: formId,
      title: (formState.title || "").trim() || "Form",
      type: (workspaceAsset && workspaceAsset.type) || "form",
      description: (workspaceAsset && workspaceAsset.description) || "",
      fields: formState.fields,
      settings: formState.settings,
      theme: formState.theme,
      customCss: formState.customCss,
      formWidth: formState.formWidth,
      accentColor: formState.accentColor
    };
  }

  function saveFormToDbNow(opts = {}) {
    clearTimeout(dbSaveTimer);
    dirtyPending = false;
    allForms[formId] = formState;
    saveJson(FORMS_KEY, allForms);
    if (!Store || !Store.getToken || !Store.getToken()) return Promise.resolve();
    const payload = buildFormPayload();
    const fetchOpts = { method: "POST", body: JSON.stringify(payload) };
    if (opts.keepalive) fetchOpts.keepalive = true;
    return Store.apiFetch("/api/forms", fetchOpts)
      .then(async (r) => {
        if (r.ok) {
          const saved = await r.json().catch(() => null);
          const status = document.getElementById("fb-save-status");
          if (status) status.textContent = `Saved to database at ${nowTimeLabel()} ✓`;
          if (saved && saved.id) {
            const list = Store.get().assets;
            const idx = list.findIndex((a) => a.id === saved.id);
            if (idx >= 0) list[idx] = { ...list[idx], ...saved };
            else list.unshift(saved);
            Store.update({ assets: list });
            workspaceAsset = list.find((a) => a.id === saved.id) || saved;
          }
        } else {
          const status = document.getElementById("fb-save-status");
          if (status) status.textContent = "Save failed — click Save to retry";
        }
      })
      .catch(() => {
        const status = document.getElementById("fb-save-status");
        if (status) status.textContent = "Offline — saved locally";
      });
  }

  function persistForm(pushToast = false) {
    allForms[formId] = formState;
    saveJson(FORMS_KEY, allForms);
    dirtyPending = true;
    const status = document.getElementById("fb-save-status");
    if (status) status.textContent = "Saving to database…";
    clearTimeout(dbSaveTimer);
    if (pushToast) {
      saveFormToDbNow();
      showToast("Form saved permanently to database");
    } else {
      dbSaveTimer = setTimeout(() => saveFormToDbNow(), 300);
    }
  }

  function pushUndo() {
    undoStack.push(JSON.stringify(formState.fields));
    if (undoStack.length > 40) undoStack.shift();
    redoStack = [];
    updateUndoButtons();
  }

  function updateUndoButtons() {
    document.getElementById("fb-undo-btn").disabled = undoStack.length === 0;
    document.getElementById("fb-redo-btn").disabled = redoStack.length === 0;
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(formState.fields));
    formState.fields = JSON.parse(undoStack.pop());
    updateUndoButtons();
    renderCanvas();
    persistForm();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(formState.fields));
    formState.fields = JSON.parse(redoStack.pop());
    updateUndoButtons();
    renderCanvas();
    persistForm();
  }

  function normalizeBuilderFields(rawFields, title) {
    if (!Array.isArray(rawFields) || !rawFields.length) return structuredClone(defaultFields);
    if (typeof rawFields[0] === "object") return rawFields;
    const mapped = [
      { id: "f_head_" + Date.now(), type: "heading", label: title || "Form", sublabel: "", options: [], required: false }
    ];
    rawFields.forEach((lbl, idx) => {
      const s = String(lbl || "").trim();
      if (!s) return;
      const type = /email/i.test(s) ? "email"
        : /phone|mobile|whatsapp/i.test(s) ? "phone"
        : /date/i.test(s) ? "datepicker"
        : /note|comment|message|detail|bio|description/i.test(s) ? "longtext"
        : /count|number|qty|budget|guest|amount/i.test(s) ? "number"
        : "shorttext";
      mapped.push({ id: `f_${Date.now()}_${idx}`, type, label: s, sublabel: "", options: [], required: idx === 0 });
    });
    mapped.push({ id: "f_sub_" + Date.now(), type: "submit", label: "Submit", sublabel: "", options: [], required: false });
    return mapped;
  }

  /* ------------------------------------------------------------------------
     INITIALIZE
     ------------------------------------------------------------------------ */
  async function init() {
    // Hydrate permanent form & org settings from SQLite backend first
    let foundInDb = false;
    if (Store && Store.getToken && Store.getToken()) {
      try {
        const [formRes, setRes] = await Promise.all([
          Store.apiFetch(`/api/forms/${encodeURIComponent(formId)}`),
          Store.apiFetch("/api/settings")
        ]);
        if (formRes.ok) {
          const dbForm = await formRes.json();
          if (dbForm && dbForm.id) {
            foundInDb = true;
            workspaceAsset = dbForm;
            formState = {
              id: dbForm.id,
              title: dbForm.title || formState.title,
              fields: normalizeBuilderFields(dbForm.fields, dbForm.title || formState.title),
              theme: dbForm.theme || formState.theme,
              customCss: dbForm.customCss || "",
              formWidth: dbForm.formWidth || 752,
              accentColor: dbForm.accentColor || "#0a1551",
              settings: (dbForm.settings && Object.keys(dbForm.settings).length) ? dbForm.settings : formState.settings
            };
            allForms[formId] = formState;
            saveJson(FORMS_KEY, allForms);
          }
        }
        if (setRes.ok) {
          const sData = await setRes.json();
          if (sData && sData.org) {
            orgSettings = { ...orgSettings, ...sData.org };
            saveJson(ORG_KEY, orgSettings);
          }
        }
      } catch {}
    }

    if (!foundInDb && workspaceAsset && Array.isArray(workspaceAsset.fields) && workspaceAsset.fields.length) {
      formState.fields = normalizeBuilderFields(workspaceAsset.fields, formState.title);
      saveFormToDbNow();
    }

    document.getElementById("fb-logo-slot").innerHTML = holidayTree + brandLogo;
    document.getElementById("fb-form-title").value = formState.title;
    document.getElementById("fb-canvas-title").textContent = formState.title;
    document.getElementById("fb-save-status").textContent = foundInDb
      ? `Synced from database at ${nowTimeLabel()} ✓`
      : `Last edited at ${nowTimeLabel()} ↻`;

    // Populate Industry dropdown in Org Settings
    const indSel = document.getElementById("org-industry-select");
    indSel.innerHTML = industries.map((i) => `<option value="${esc(i)}">${esc(i)}</option>`).join("");

    // Avatar initial (synced with Account Profile & User)
    const accProf = loadJson("jf_account_profile_v1", null);
    const u = Store.get().user || (accProf ? { name: accProf.name, email: accProf.email } : null);
    const avBtn = document.getElementById("fb-avatar-btn");
    if (accProf && accProf.avatarData) {
      avBtn.innerHTML = `<img src="${accProf.avatarData}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    } else if (u && u.name) {
      avBtn.textContent = u.name.trim().slice(0, 1).toUpperCase();
    }

    applyThemeAndCss();
    renderOrgLogo();
    renderElementsSidebar();
    renderCanvas();
    renderSettingsTab();
    renderPublishTab(false);
    bindEvents();

    // Auto-open Organization Settings modal only if not configured and not dismissed
    if (!orgSettings.dontShow && !orgSettings.name) {
      openOrgModal();
    }
  }

  /* ------------------------------------------------------------------------
     RENDER LEFT "FORM ELEMENTS" SIDEBAR
     ------------------------------------------------------------------------ */
  function renderElementsSidebar() {
    const list = document.getElementById("fb-elements-list");
    const q = elSearch.trim().toLowerCase();

    if (activeElTab === "basic") {
      const items = basicElements.filter((el) => el.label.toLowerCase().includes(q));
      let lastSection = null;
      list.innerHTML = items.map((el) => {
        let header = "";
        if (el.section !== "top" && el.section !== lastSection && !q) {
          header = `<div class="fb-el-section-title">${esc(el.section)}</div>`;
        }
        lastSection = el.section;
        return `
          ${header}
          <button type="button" class="fb-el-item" draggable="true" data-add-type="${el.type}" data-add-label="${esc(el.label)}">
            <span class="fb-el-icon">${icons[el.icon] || icons.shorttext}</span>
            <span class="fb-el-name">${esc(el.label)}</span>
            ${el.isNew ? `<span class="fb-el-badge-new">NEW</span>` : ""}
          </button>
        `;
      }).join("") || `<div style="padding:20px;color:#aeb5cb;text-align:center;font-size:13px">No matching elements</div>`;
    } else if (activeElTab === "payments") {
      const items = paymentGateways.filter((p) => p.label.toLowerCase().includes(q));
      list.innerHTML = items.map((p) => `
        <button type="button" class="fb-el-item" draggable="true" data-add-type="${p.type}" data-add-label="${esc(p.label)}">
          <span class="fb-el-icon">${p.img ? `<img src="${p.img}" alt="" style="width:20px;height:20px">` : icons.coins}</span>
          <span class="fb-el-name">${esc(p.label)}</span>
        </button>
      `).join("");
    } else {
      const items = widgets.filter((w) => w.label.toLowerCase().includes(q));
      list.innerHTML = items.map((w) => `
        <button type="button" class="fb-el-item" draggable="true" data-add-type="${w.type}" data-add-label="${esc(w.label)}">
          <span class="fb-el-icon">${icons.star}</span>
          <span class="fb-el-name">${esc(w.label)}</span>
        </button>
      `).join("");
    }

    list.querySelectorAll("[data-add-type]").forEach((btn) => {
      btn.onclick = () => addField(btn.dataset.addType, btn.dataset.addLabel);
      btn.addEventListener("dragstart", (e) => {
        dragFieldId = null;
        e.dataTransfer.setData("application/x-fb-new", JSON.stringify({
          type: btn.dataset.addType,
          label: btn.dataset.addLabel
        }));
      });
    });
  }

  /* ------------------------------------------------------------------------
     FIELD FACTORY & RENDERING
     ------------------------------------------------------------------------ */
  function createFieldObj(type, label) {
    const id = "f_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5);
    const defaults = {
      phone: { label: "Phone Number", sublabel: "Please enter a valid phone number." },
      time: { label: "Time", sublabel: "Hour Minutes" },
      fileupload: { label: "File Upload", sublabel: "Drag and drop files here" },
      dropdown: { label: "Dropdown", options: ["Option 1", "Option 2", "Option 3"] },
      singlechoice: { label: "Single Choice", options: ["Option A", "Option B", "Option C"] },
      multiplechoice: { label: "Multiple Choice", options: ["Choice 1", "Choice 2", "Choice 3"] },
      checklist: { label: "Checklist", options: ["Task 1", "Task 2", "Task 3"] },
      submit: { label: formState.settings.submitText || "Submit" },
      paragraph: { label: "Add your descriptive text or instructions here." }
    };
    return {
      id,
      type,
      label: (defaults[type] && defaults[type].label) || label || type,
      sublabel: (defaults[type] && defaults[type].sublabel) || "",
      options: (defaults[type] && defaults[type].options) ? [...defaults[type].options] : [],
      required: false
    };
  }

  function addField(type, label, insertIndex = null) {
    pushUndo();
    const f = createFieldObj(type, label);
    if (insertIndex !== null && insertIndex >= 0 && insertIndex <= formState.fields.length) {
      formState.fields.splice(insertIndex, 0, f);
    } else {
      formState.fields.push(f);
    }
    selectedFieldId = f.id;
    renderCanvas();
    persistForm();
    showToast(`Added ${f.label}`);
  }

  function renderFieldInner(f) {
    const star = f.required ? `<span class="fb-req-star">*</span>` : "";
    const sub = f.sublabel ? `<span class="fb-sublabel">${esc(f.sublabel)}</span>` : "";

    switch (f.type) {
      case "heading":
        return `<div class="fb-heading-el"><h3>${esc(f.label)}</h3>${f.sublabel ? `<p style="margin:4px 0 0;font-size:13px;color:#6c73a8">${esc(f.sublabel)}</p>` : ""}</div>`;
      case "fullname":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label>
          <div class="fb-row-2"><div><input class="fb-input" placeholder="First Name"><span class="fb-sublabel">First Name</span></div><div><input class="fb-input" placeholder="Last Name"><span class="fb-sublabel">Last Name</span></div></div>`;
      case "email":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="email" class="fb-input" placeholder="example@example.com">${sub}`;
      case "address":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input class="fb-input" placeholder="Street Address" style="margin-bottom:8px"><div class="fb-row-2"><input class="fb-input" placeholder="City"><input class="fb-input" placeholder="State / Postal Code"></div>`;
      case "phone":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="tel" class="fb-input" style="max-width:280px" placeholder="(000) 000-0000">${sub}`;
      case "datepicker":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="date" class="fb-input" style="max-width:240px">${sub}`;
      case "appointment":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div class="fb-row-2"><input type="date" class="fb-input"><select class="fb-input"><option>09:00 AM</option><option>10:30 AM</option><option>02:00 PM</option><option>04:00 PM</option></select></div>`;
      case "signature":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="height:86px;border:1.5px solid #b8bfd6;border-radius:4px;background:#fafbff;display:flex;align-items:flex-end;justify-content:center;padding:8px;color:#8c94b8;font-size:12.5px;font-style:italic">Sign here</div>`;
      case "fillblank":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="font-size:14px;color:#343c6a;line-height:2.2">On <input style="border:0;border-bottom:1.5px solid #8c94b8;width:120px;outline:none;padding:2px 4px" placeholder="date">, I confirm <input style="border:0;border-bottom:1.5px solid #8c94b8;width:150px;outline:none;padding:2px 4px" placeholder="details">.</div>`;
      case "productlist":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="border:1px solid #e3e5f5;border-radius:6px;padding:12px;display:flex;justify-content:space-between;align-items:center"><div><strong>Sample Product</strong><div style="font-size:12px;color:#6c73a8">Quantity: 1</div></div><strong style="color:#0a1551">$25.00</strong></div>`;
      case "shorttext":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="text" class="fb-input" placeholder="Type answer here...">${sub}`;
      case "longtext":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><textarea class="fb-textarea" placeholder="Type here..."></textarea>${sub}`;
      case "paragraph":
        return `<p style="margin:0;font-size:14px;color:#343c6a;line-height:1.55">${esc(f.label)}</p>`;
      case "dropdown":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><select class="fb-input" style="max-width:300px"><option>Please Select</option>${(f.options || []).map((o) => `<option>${esc(o)}</option>`).join("")}</select>${sub}`;
      case "singlechoice":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="display:flex;flex-direction:column;gap:8px">${(f.options || []).map((o) => `<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#343c6a"><input type="radio" name="${f.id}"><span>${esc(o)}</span></label>`).join("")}</div>`;
      case "multiplechoice":
      case "checklist":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="display:flex;flex-direction:column;gap:8px">${(f.options || []).map((o) => `<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#343c6a"><input type="checkbox"><span>${esc(o)}</span></label>`).join("")}</div>`;
      case "number":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="number" class="fb-input" style="max-width:220px" placeholder="e.g., 23">${sub}`;
      case "image":
        return `<div style="border:1.5px dashed #b8bfd6;border-radius:6px;padding:28px;text-align:center;color:#6c73a8;font-size:13px">Image Element — choose image in Properties</div>`;
      case "fileupload":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div class="fb-upload-drop"><svg viewBox="0 0 24 24" fill="#9aa3be" width="32" height="32" style="margin:0 auto"><path d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13a5 5 0 0 0 .35-9.96ZM14 13v4h-4v-4H7l5-5 5 5h-3Z"/></svg><strong>Browse Files</strong><span>${esc(f.sublabel || "Drag and drop files here")}</span></div>`;
      case "time":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div class="fb-time-row"><input type="text" class="fb-input" style="width:94px;text-align:center" placeholder="HH : MM"><select class="fb-input" style="width:74px"><option>AM</option><option selected>PM</option></select></div>${sub}`;
      case "captcha":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="display:inline-flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid #d5daf0;border-radius:6px;background:#f8f9fe"><input type="checkbox" style="width:20px;height:20px"><span>I'm not a robot</span><span style="font-size:10px;color:#6c73a8">reCAPTCHA</span></div>`;
      case "spinner":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="number" value="0" class="fb-input" style="max-width:160px">`;
      case "submit":
        return `<div style="text-align:center;padding:6px 0"><button type="submit" class="fb-submit-btn">${esc(f.label || formState.settings.submitText || "Submit")}</button></div>`;
      case "inputtable":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#f3f3fe"><th></th><th style="padding:8px;border:1px solid #e3e5f5">Very Satisfied</th><th style="padding:8px;border:1px solid #e3e5f5">Neutral</th><th style="padding:8px;border:1px solid #e3e5f5">Dissatisfied</th></tr></thead><tbody><tr><td style="padding:8px;border:1px solid #e3e5f5">Quality</td><td style="text-align:center;border:1px solid #e3e5f5"><input type="radio" name="r1_${f.id}"></td><td style="text-align:center;border:1px solid #e3e5f5"><input type="radio" name="r1_${f.id}"></td><td style="text-align:center;border:1px solid #e3e5f5"><input type="radio" name="r1_${f.id}"></td></tr></tbody></table>`;
      case "starrating":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div class="fb-star-row">${[1,2,3,4,5].map((n) => `<button type="button" class="fb-star-btn ${n <= 4 ? "is-on" : ""}">★</button>`).join("")}</div>`;
      case "scalerating":
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><div class="fb-scale-row">${[1,2,3,4,5,6,7,8,9,10].map((n) => `<button type="button" class="fb-scale-num ${n === 8 ? "is-on" : ""}">${n}</button>`).join("")}</div>`;
      case "divider":
        return `<hr style="border:0;border-top:1px solid #d5daf0;margin:8px 0">`;
      case "collapse":
        return `<div style="padding:10px 14px;background:#eef0fa;border-radius:6px;font-weight:700;color:#343c6a;display:flex;justify-content:space-between"><span>${esc(f.label)}</span><span>▾</span></div>`;
      case "pagebreak":
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-top:2px dashed #c8ceed;border-bottom:2px dashed #c8ceed;color:#6c73a8;font-size:12px;font-weight:700"><span>PAGE BREAK</span><span>Next Page →</span></div>`;
      default:
        if (f.type.startsWith("pay_") || ["donation", "subscription", "customamount"].includes(f.type)) {
          return `<label class="fb-field-label">${esc(f.label)}${star}</label><div style="border:1px solid #d5daf0;border-radius:6px;padding:12px 14px;background:#f9faff;display:flex;align-items:center;justify-content:space-between"><span>Payment amount (USD)</span><input type="number" class="fb-input" style="width:120px" placeholder="0.00"></div>`;
        }
        return `<label class="fb-field-label">${esc(f.label)}${star}</label><input type="text" class="fb-input" placeholder="${esc(f.label)}">${sub}`;
    }
  }

  /* ------------------------------------------------------------------------
     RENDER CANVAS
     ------------------------------------------------------------------------ */
  function renderCanvas() {
    const zone = document.getElementById("fb-fields-dropzone");
    if (!formState.fields.length) {
      zone.innerHTML = `<div class="fb-empty-drop">Drag a field from <b>Form Elements</b> on the left, or click any element to add it here.</div>`;
      return;
    }

    zone.innerHTML = formState.fields.map((f, idx) => `
      <div class="fb-field ${selectedFieldId === f.id ? "is-selected" : ""} ${isPreview ? "is-preview" : ""}"
           data-field-id="${f.id}" draggable="${!isPreview}">
        <div class="fb-field-toolbar">
          <button type="button" class="fb-field-toolbtn" data-act="up" title="Move up" ${idx === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="fb-field-toolbtn" data-act="down" title="Move down" ${idx === formState.fields.length - 1 ? "disabled" : ""}>↓</button>
          <button type="button" class="fb-field-toolbtn" data-act="props" title="Properties">⚙</button>
          <button type="button" class="fb-field-toolbtn" data-act="dup" title="Duplicate">⧉</button>
          <button type="button" class="fb-field-toolbtn is-danger" data-act="del" title="Delete">🗑</button>
        </div>
        ${renderFieldInner(f)}
      </div>
    `).join("");

    // Bind field interaction (never re-render DOM on click so inputs stay focusable & typeable!)
    zone.querySelectorAll(".fb-field").forEach((el) => {
      const id = el.dataset.fieldId;
      const fObj = formState.fields.find((x) => x.id === id);

      // Inline label editing directly on canvas when not in Preview mode
      if (!isPreview && fObj) {
        const lblEl = el.querySelector(".fb-field-label, .fb-heading-el h3");
        if (lblEl) {
          lblEl.setAttribute("contenteditable", "true");
          lblEl.setAttribute("spellcheck", "false");
          lblEl.title = "Click to edit label directly";
          lblEl.addEventListener("input", () => {
            const clean = lblEl.textContent.replace(/\*$/, "").trim();
            fObj.label = clean || fObj.label;
            const propLbl = document.getElementById("prop-label");
            if (propLbl && selectedFieldId === id && document.activeElement !== propLbl) {
              propLbl.value = fObj.label;
            }
            persistForm();
          });
          lblEl.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") { ev.preventDefault(); lblEl.blur(); }
          });
        }
      }

      // Prevent draggable container from hijacking text selection or typing inside inputs
      el.querySelectorAll("input, textarea, select, [contenteditable='true']").forEach((inp) => {
        inp.addEventListener("mousedown", (ev) => {
          el.setAttribute("draggable", "false");
          ev.stopPropagation();
        });
        inp.addEventListener("blur", () => {
          if (!isPreview) el.setAttribute("draggable", "true");
        });
        inp.addEventListener("dragstart", (ev) => ev.preventDefault());
      });

      el.addEventListener("click", (e) => {
        if (isPreview) return;
        const btn = e.target.closest("[data-act]");
        if (btn) {
          e.stopPropagation();
          handleFieldAction(id, btn.dataset.act);
          return;
        }
        // Highlight selected field in-place WITHOUT calling renderCanvas() (preserves input focus!)
        if (selectedFieldId !== id) {
          selectedFieldId = id;
          zone.querySelectorAll(".fb-field").forEach((node) => {
            node.classList.toggle("is-selected", node.dataset.fieldId === id);
          });
        }
        if (document.getElementById("fb-right-drawer").classList.contains("is-open") &&
            document.getElementById("fb-drawer-title").textContent === "Field Properties") {
          openPropertiesDrawer(id);
        }
      });

      el.addEventListener("dragstart", (e) => {
        if (isPreview || e.target.closest("input, textarea, select, [contenteditable='true']")) {
          e.preventDefault();
          return;
        }
        dragFieldId = id;
        e.dataTransfer.effectAllowed = "move";
      });

      el.addEventListener("dragover", (e) => {
        if (isPreview) return;
        e.preventDefault();
      });

      el.addEventListener("drop", (e) => {
        if (isPreview) return;
        e.preventDefault();
        e.stopPropagation();
        const targetIdx = formState.fields.findIndex((x) => x.id === id);
        const newRaw = e.dataTransfer.getData("application/x-fb-new");
        if (newRaw) {
          const obj = JSON.parse(newRaw);
          addField(obj.type, obj.label, targetIdx);
        } else if (dragFieldId && dragFieldId !== id) {
          pushUndo();
          const fromIdx = formState.fields.findIndex((x) => x.id === dragFieldId);
          const [moved] = formState.fields.splice(fromIdx, 1);
          formState.fields.splice(targetIdx, 0, moved);
          dragFieldId = null;
          renderCanvas();
          persistForm();
        }
      });
    });

    // Interactive stars & scale inside preview
    zone.querySelectorAll(".fb-star-row").forEach((row) => {
      const btns = row.querySelectorAll(".fb-star-btn");
      btns.forEach((b, i) => b.onclick = () => btns.forEach((x, j) => x.classList.toggle("is-on", j <= i)));
    });
    zone.querySelectorAll(".fb-scale-row").forEach((row) => {
      const btns = row.querySelectorAll(".fb-scale-num");
      btns.forEach((b) => b.onclick = () => { btns.forEach((x) => x.classList.remove("is-on")); b.classList.add("is-on"); });
    });
  }

  function handleFieldAction(id, act) {
    const idx = formState.fields.findIndex((x) => x.id === id);
    if (idx < 0) return;
    if (act === "up" && idx > 0) {
      pushUndo();
      [formState.fields[idx - 1], formState.fields[idx]] = [formState.fields[idx], formState.fields[idx - 1]];
      renderCanvas(); persistForm();
    } else if (act === "down" && idx < formState.fields.length - 1) {
      pushUndo();
      [formState.fields[idx + 1], formState.fields[idx]] = [formState.fields[idx], formState.fields[idx + 1]];
      renderCanvas(); persistForm();
    } else if (act === "dup") {
      pushUndo();
      const copy = { ...structuredClone(formState.fields[idx]), id: "f_" + Date.now() };
      formState.fields.splice(idx + 1, 0, copy);
      selectedFieldId = copy.id;
      renderCanvas(); persistForm();
      showToast("Field duplicated");
    } else if (act === "del") {
      pushUndo();
      formState.fields.splice(idx, 1);
      selectedFieldId = null;
      renderCanvas(); persistForm();
      showToast("Field removed");
    } else if (act === "props") {
      openPropertiesDrawer(id);
    }
  }

  /* ------------------------------------------------------------------------
     RIGHT DRAWERS (Properties, Themes, Design, CSS)
     ------------------------------------------------------------------------ */
  function openDrawer(title, html) {
    document.getElementById("fb-drawer-title").textContent = title;
    document.getElementById("fb-drawer-body").innerHTML = html;
    document.getElementById("fb-right-drawer").classList.add("is-open");
  }

  function openPropertiesDrawer(id) {
    const f = formState.fields.find((x) => x.id === id);
    if (!f) return;
    openDrawer("Field Properties", `
      <div class="fb-prop-field"><label>Field Label</label><input id="prop-label" value="${esc(f.label)}"></div>
      <div class="fb-prop-field"><label>Sublabel / Helper text</label><input id="prop-sub" value="${esc(f.sublabel)}"></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer">
        <input type="checkbox" id="prop-req" ${f.required ? "checked" : ""} style="accent-color:#ff8218">
        <span>Required field</span>
      </label>
      ${["dropdown", "singlechoice", "multiplechoice", "checklist"].includes(f.type) ? `
        <div class="fb-prop-field"><label>Options (one per line)</label><textarea id="prop-opts" rows="5">${esc((f.options || []).join("\n"))}</textarea></div>
      ` : ""}
    `);
    const body = document.getElementById("fb-drawer-body");
    body.querySelector("#prop-label").oninput = (e) => { f.label = e.target.value; renderCanvas(); persistForm(); };
    body.querySelector("#prop-sub").oninput = (e) => { f.sublabel = e.target.value; renderCanvas(); persistForm(); };
    body.querySelector("#prop-req").onchange = (e) => { f.required = e.target.checked; renderCanvas(); persistForm(); };
    const optsEl = body.querySelector("#prop-opts");
    if (optsEl) optsEl.oninput = (e) => { f.options = e.target.value.split("\n").filter(Boolean); renderCanvas(); persistForm(); };
  }

  function openThemesDrawer() {
    openDrawer("Themes", themes.map((t) => `
      <button type="button" class="fb-theme-card ${formState.theme === t.id ? "is-active" : ""}" data-theme-id="${t.id}">
        <div class="fb-theme-swatch" style="background:${t.preview}"></div>
        <strong style="font-size:13.5px">${esc(t.name)}</strong>
      </button>
    `).join(""));
    document.getElementById("fb-drawer-body").querySelectorAll("[data-theme-id]").forEach((b) => {
      b.onclick = () => {
        formState.theme = b.dataset.themeId;
        const t = themes.find((x) => x.id === formState.theme);
        if (t) formState.accentColor = t.accent;
        applyThemeAndCss();
        persistForm();
        openThemesDrawer();
        showToast(`Theme applied: ${t.name}`);
      };
    });
  }

  function openDesignDrawer() {
    openDrawer("Form Designer", `
      <div class="fb-prop-field"><label>Form Width: <span id="w-val">${formState.formWidth}px</span></label><input type="range" id="des-width" min="520" max="960" value="${formState.formWidth}"></div>
      <div class="fb-prop-field"><label>Heading Accent Color</label><input type="color" id="des-accent" value="${formState.accentColor}" style="height:40px;padding:2px"></div>
      <button type="button" class="btn-orange" style="height:36px;width:100%" id="des-reset">Reset Default Design</button>
    `);
    const body = document.getElementById("fb-drawer-body");
    body.querySelector("#des-width").oninput = (e) => {
      formState.formWidth = Number(e.target.value);
      body.querySelector("#w-val").textContent = `${formState.formWidth}px`;
      applyThemeAndCss(); persistForm();
    };
    body.querySelector("#des-accent").oninput = (e) => {
      formState.accentColor = e.target.value;
      applyThemeAndCss(); persistForm();
    };
    body.querySelector("#des-reset").onclick = () => {
      formState.formWidth = 752; formState.accentColor = "#0a1551"; formState.theme = "default";
      applyThemeAndCss(); persistForm(); openDesignDrawer();
    };
  }

  function openCssDrawer() {
    openDrawer("Inject Custom CSS", `
      <div class="fb-prop-field">
        <label>Scoped CSS for Form Card</label>
        <textarea id="css-editor" rows="12" style="font-family:monospace;font-size:12px" placeholder=".fb-form-card { border-radius: 14px; }">${esc(formState.customCss || "")}</textarea>
      </div>
      <button type="button" class="btn-orange" style="height:36px" id="css-save-btn">Apply CSS</button>
    `);
    document.getElementById("css-save-btn").onclick = () => {
      formState.customCss = document.getElementById("css-editor").value;
      applyThemeAndCss(); persistForm(); showToast("Custom CSS applied");
    };
  }

  function applyThemeAndCss() {
    const t = themes.find((x) => x.id === formState.theme) || themes[0];
    document.documentElement.style.setProperty("--fb-canvas-bg", t.canvas);
    document.documentElement.style.setProperty("--fb-form-bg", t.card);
    document.documentElement.style.setProperty("--fb-form-width", `${formState.formWidth}px`);
    document.documentElement.style.setProperty("--fb-form-accent", formState.accentColor);
    document.getElementById("fb-custom-css-slot").textContent = formState.customCss || "";
  }

  /* ------------------------------------------------------------------------
     SETTINGS & PUBLISH TABS
     ------------------------------------------------------------------------ */
  function renderSettingsTab() {
    const host = document.getElementById("fb-tab-settings");
    host.innerHTML = `
      <h2>Form Settings</h2>
      <p class="sub">Configure form behavior, notifications, and thank-you message.</p>
      <div class="form-field"><label>Form Title</label><input id="set-title" value="${esc(formState.title)}"></div>
      <div class="form-field"><label>Form Status</label><select id="set-status"><option ${formState.settings.status === "Enabled" ? "selected" : ""}>Enabled</option><option ${formState.settings.status === "Disabled" ? "selected" : ""}>Disabled</option></select></div>
      <div class="form-field"><label>Notification Email</label><input id="set-email" type="email" value="${esc(formState.settings.notifyEmail || "")}" placeholder="e.g. team@company.com"></div>
      <div class="form-field">
        <label>WhatsApp Group ID / Number (Per-Form)</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input id="set-wa-group" type="text" value="${esc(formState.settings.whatsappGroupId || "")}" placeholder="e.g. 1203630xxxx@g.us or 919876543210@c.us" style="flex:1;min-width:220px">
          <button type="button" class="btn-outline" id="set-wa-discover-btn" style="height:38px;padding:0 14px;font-size:12.5px;white-space:nowrap">Discover Groups</button>
        </div>
        <div id="set-wa-picker-wrap" style="display:none;margin-top:8px">
          <select id="set-wa-group-select" style="width:100%">
            <option value="">Select a discovered WhatsApp group…</option>
          </select>
        </div>
        <div id="set-wa-status" style="font-size:11.5px;margin-top:4px;opacity:0.78">Optional — overrides the global Green API Group ID for this form only. Leave blank to use the default group from Account → Security.</div>
      </div>
      <div class="form-field"><label>Thank You Message</label><textarea id="set-ty" rows="3">${esc(formState.settings.thankYou)}</textarea></div>
      <button type="button" class="btn-orange" id="set-save-btn">Save Settings</button>
    `;
    const discBtn = host.querySelector("#set-wa-discover-btn");
    const pickerWrap = host.querySelector("#set-wa-picker-wrap");
    const groupSelect = host.querySelector("#set-wa-group-select");
    const waStatusEl = host.querySelector("#set-wa-status");
    const waInput = host.querySelector("#set-wa-group");
    if (groupSelect && waInput) {
      groupSelect.onchange = () => {
        if (groupSelect.value) {
          waInput.value = groupSelect.value;
          formState.settings.whatsappGroupId = groupSelect.value;
          showToast("WhatsApp group selected — click Save Settings to apply.");
        }
      };
    }
    if (discBtn) {
      discBtn.onclick = async () => {
        discBtn.disabled = true;
        discBtn.textContent = "Discovering…";
        if (waStatusEl) waStatusEl.textContent = "Fetching WhatsApp groups from Green API…";
        try {
          const tok = localStorage.getItem("jf_auth_token_v1") || "";
          const res = await fetch("/api/green-api/groups", {
            headers: tok ? { Authorization: `Bearer ${tok}` } : {}
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          const groups = Array.isArray(data.groups) ? data.groups : [];
          if (!groups.length) {
            if (waStatusEl) waStatusEl.textContent = "No WhatsApp groups found on this connected Green API account.";
            if (pickerWrap) pickerWrap.style.display = "none";
          } else {
            groupSelect.innerHTML = `<option value="">Select a WhatsApp group (${groups.length} found)…</option>` +
              groups.map((g) => `<option value="${esc(g.id)}" ${g.id === waInput.value ? "selected" : ""}>${esc(g.name)} (${esc(g.id)})</option>`).join("");
            if (pickerWrap) pickerWrap.style.display = "block";
            if (waStatusEl) waStatusEl.textContent = `Found ${groups.length} WhatsApp group(s). Pick one from the dropdown above, then click Save Settings.`;
            showToast(`Found ${groups.length} WhatsApp group(s)!`);
          }
        } catch (err) {
          if (waStatusEl) waStatusEl.textContent = `Discover failed: ${err.message}`;
          showToast(err.message || "Could not fetch WhatsApp groups");
        } finally {
          discBtn.disabled = false;
          discBtn.textContent = "Discover Groups";
        }
      };
    }

    host.querySelector("#set-save-btn").onclick = () => {
      formState.title = host.querySelector("#set-title").value.trim() || "Form";
      formState.settings.status = host.querySelector("#set-status").value;
      formState.settings.notifyEmail = host.querySelector("#set-email").value.trim();
      formState.settings.whatsappGroupId = host.querySelector("#set-wa-group").value.trim();
      formState.settings.thankYou = host.querySelector("#set-ty").value;
      document.getElementById("fb-form-title").value = formState.title;
      document.getElementById("fb-canvas-title").textContent = formState.title;
      persistForm(true);
    };
  }

  function renderPublishTab(syncNow = true) {
    if (syncNow) saveFormToDbNow();
    const baseDir = window.location.pathname.replace(/[^/]*$/, "");
    const shareUrl = `${window.location.origin}${baseDir}view.html?id=${encodeURIComponent(formId)}`;
    const embedCode = `<iframe src="${shareUrl}" title="${esc(formState.title)}" style="width:100%;height:680px;border:0;"></iframe>`;
    const host = document.getElementById("fb-tab-publish");
    host.innerHTML = `
      <h2>Publish &amp; Share</h2>
      <p class="sub">Share your live published form via direct link or embed it directly on your website.</p>
      <div class="form-field">
        <label>Direct Link</label>
        <div class="code-copy-box" style="gap:8px;flex-wrap:wrap">
          <code style="flex:1;min-width:200px">${esc(shareUrl)}</code>
          <a href="${esc(shareUrl)}" id="pub-open-live" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:30px;padding:0 12px;font-size:12px;display:inline-flex;align-items:center;text-decoration:none">Open Live Form</a>
          <button type="button" class="btn-orange" style="height:30px;padding:0 12px;font-size:12px" id="pub-copy-link">Copy Link</button>
        </div>
      </div>
      <div class="form-field" style="margin-top:18px">
        <label>Website Embed Code (iFrame)</label>
        <textarea rows="4" readonly style="font-family:monospace;font-size:12px;background:#f8f9fe">${esc(embedCode)}</textarea>
        <button type="button" class="btn-outline" style="align-self:flex-start;margin-top:6px" id="pub-copy-embed">Copy Embed Code</button>
      </div>
    `;
    host.querySelector("#pub-open-live").onclick = () => { saveFormToDbNow(); };
    host.querySelector("#pub-copy-link").onclick = () => {
      saveFormToDbNow();
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      showToast("Published form link copied!");
    };
    host.querySelector("#pub-copy-embed").onclick = () => {
      saveFormToDbNow();
      navigator.clipboard?.writeText(embedCode).catch(() => {});
      showToast("Embed code copied!");
    };
  }

  async function renderSubmissionsTab() {
    const host = document.getElementById("fb-tab-submissions");
    if (!host) return;
    host.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <h2 style="margin:0">Submissions</h2>
          <p class="sub" style="margin:4px 0 0">View all responses submitted for <strong>${esc(formState.title)}</strong>.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button type="button" class="btn-outline" id="sub-refresh-btn" style="height:32px;padding:0 12px;font-size:12px">Refresh</button>
          <button type="button" class="btn-orange" id="sub-export-btn" style="height:32px;padding:0 12px;font-size:12px">Export CSV</button>
        </div>
      </div>
      <div id="sub-table-wrap" style="margin-top:16px;font-size:13px;opacity:0.8">Loading submissions…</div>
    `;

    let rows = [];
    let sourceLabel = "SQLite Database";
    try {
      const tok = localStorage.getItem("jf_auth_token_v1") || "";
      const res = await fetch(`/api/forms/${encodeURIComponent(formId)}/submissions`, {
        headers: tok ? { Authorization: `Bearer ${tok}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        rows = Array.isArray(data) ? data : (data.submissions || []);
      } else {
        throw new Error("API unavailable");
      }
    } catch {
      sourceLabel = "Local Storage";
      try {
        const allSubs = JSON.parse(localStorage.getItem("jf_submissions_v1") || "{}");
        rows = Array.isArray(allSubs[formId]) ? allSubs[formId] : [];
      } catch {}
    }

    const wrap = host.querySelector("#sub-table-wrap");
    if (!wrap) return;

    const allLabels = [];
    rows.forEach((r) => {
      (r.entries || []).forEach((e) => {
        if (e && e.label && !allLabels.includes(e.label)) allLabels.push(e.label);
      });
    });

    if (!rows.length) {
      const baseDir = window.location.pathname.replace(/[^/]*$/, "");
      const shareUrl = `${window.location.origin}${baseDir}view.html?id=${encodeURIComponent(formId)}`;
      wrap.style.opacity = "1";
      wrap.innerHTML = `
        <div style="padding:36px 20px;text-align:center;border:1px dashed rgba(148,163,184,0.35);border-radius:10px">
          <div style="font-size:32px;margin-bottom:8px">📥</div>
          <div style="font-weight:700;font-size:15px">No submissions yet</div>
          <p style="font-size:12.5px;opacity:0.75;margin:6px 0 14px">Share or open your live form to collect responses.</p>
          <a href="${esc(shareUrl)}" target="_blank" rel="noopener noreferrer" class="btn-orange" style="display:inline-flex;align-items:center;height:32px;padding:0 14px;font-size:12.5px;text-decoration:none;border-radius:7px">Open Live Form</a>
        </div>
      `;
    } else {
      wrap.style.opacity = "1";
      wrap.innerHTML = `
        <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12px;opacity:0.82">
          <span>Total: <strong>${rows.length}</strong> submission${rows.length === 1 ? "" : "s"} · Source: ${esc(sourceLabel)}</span>
          <span id="sub-sel-count">0 selected</span>
        </div>
        <div style="overflow:auto;max-height:460px;border:1px solid rgba(148,163,184,0.28);border-radius:10px">
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;min-width:520px">
            <thead>
              <tr style="background:rgba(30,58,138,0.22);position:sticky;top:0;z-index:1">
                <th style="width:36px;text-align:center;padding:10px 8px;border-bottom:1px solid rgba(148,163,184,0.28)">
                  <input type="checkbox" id="sub-select-all" aria-label="Select all submissions" style="width:15px;height:15px;cursor:pointer">
                </th>
                <th style="text-align:left;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.28);white-space:nowrap">#</th>
                <th style="text-align:left;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.28);white-space:nowrap">Submitted At</th>
                ${allLabels.map((l) => `<th style="text-align:left;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.28);white-space:nowrap">${esc(l)}</th>`).join("")}
                <th style="text-align:center;padding:10px 12px;border-bottom:1px solid rgba(148,163,184,0.28);white-space:nowrap">Action</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, i) => {
                const map = {};
                (r.entries || []).forEach((e) => { if (e && e.label) map[e.label] = e.value || ""; });
                const dt = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "-";
                return `
                  <tr style="border-bottom:1px solid rgba(148,163,184,0.16)">
                    <td style="text-align:center;padding:9px 8px">
                      <input type="checkbox" class="sub-row-cb" data-idx="${i}" aria-label="Select submission ${rows.length - i}" style="width:15px;height:15px;cursor:pointer">
                    </td>
                    <td style="padding:9px 12px;opacity:0.75">${rows.length - i}</td>
                    <td style="padding:9px 12px;white-space:nowrap">${esc(dt)}</td>
                    ${allLabels.map((l) => `<td style="padding:9px 12px">${esc(map[l] || "—")}</td>`).join("")}
                    <td style="text-align:center;padding:9px 12px;white-space:nowrap">
                      <div style="display:inline-flex;gap:6px;align-items:center">
                        <button type="button" class="btn-outline sub-view-btn" data-idx="${i}" style="height:28px;padding:0 11px;font-size:12px;font-weight:600;border-radius:6px">View</button>
                        <button type="button" class="btn-orange sub-pdf-btn" data-idx="${i}" style="height:28px;padding:0 11px;font-size:12px;font-weight:600;border-radius:6px">PDF</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    function downloadSubmissionPdf(r, num) {
      const dt = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "-";
      const entries = Array.isArray(r.entries) ? r.entries : [];
      const titleText = `${formState.title || "Form"} — Submission #${num}`;
      const safeName = `${String(formState.title || "form").replace(/[^a-z0-9_-]+/gi, "_")}_submission_${num}.pdf`;

      if (window.jspdf && window.jspdf.jsPDF) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();

        // Branded navy header banner
        doc.setFillColor(11, 31, 82);
        doc.rect(0, 0, pageW, 88, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(17);
        doc.text(titleText, 40, 38);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10.5);
        doc.setTextColor(219, 234, 254);
        doc.text(`Submitted: ${dt}${r.id ? `   |   ID: ${r.id}` : ""}`, 40, 60);
        doc.text("Chennai Techs Form", pageW - 40, 60, { align: "right" });

        // Properly aligned table of entries
        const tableRows = entries.length
          ? entries.map((e) => [String(e.label || "Field"), String(e.value || "—")])
          : [["Status", "No field entries recorded."]];

        if (typeof doc.autoTable === "function") {
          doc.autoTable({
            startY: 112,
            head: [["Field", "Response"]],
            body: tableRows,
            margin: { left: 40, right: 40, bottom: 52 },
            theme: "grid",
            styles: {
              font: "helvetica",
              fontSize: 10.5,
              cellPadding: { top: 9, right: 12, bottom: 9, left: 12 },
              textColor: [15, 23, 42],
              lineColor: [203, 213, 225],
              lineWidth: 0.75,
              valign: "top",
              overflow: "linebreak"
            },
            headStyles: {
              fillColor: [22, 68, 168],
              textColor: [255, 255, 255],
              fontStyle: "bold",
              fontSize: 11
            },
            alternateRowStyles: {
              fillColor: [241, 245, 249]
            },
            columnStyles: {
              0: { cellWidth: 175, fontStyle: "bold", textColor: [30, 41, 59] },
              1: { cellWidth: "auto" }
            },
            didDrawPage: (data) => {
              const pCount = doc.internal.getNumberOfPages();
              doc.setFontSize(9);
              doc.setTextColor(100, 116, 139);
              doc.text(`Generated by Chennai Techs Form`, 40, pageH - 24);
              doc.text(`Page ${data.pageNumber} of ${pCount}`, pageW - 40, pageH - 24, { align: "right" });
            }
          });
        } else {
          let y = 120;
          doc.setTextColor(15, 23, 42);
          tableRows.forEach(([k, v]) => {
            doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.text(`${k}:`, 40, y);
            doc.setFont("helvetica", "normal"); doc.text(v, 200, y, { maxWidth: pageW - 240 });
            y += 26;
          });
        }

        doc.save(safeName);
        showToast(`Downloaded ${safeName}`);
        return;
      }

      // Fallback print-to-PDF if jsPDF CDN is unavailable
      const w = window.open("", "_blank", "width=760,height=680");
      if (!w) { showToast("Popup blocked — please allow popups to download PDF."); return; }
      w.document.write(`<!doctype html><html><head><title>${esc(titleText)}</title><style>body{font-family:sans-serif;margin:0;color:#0f172a}.hd{background:#0b1f52;color:#fff;padding:24px 32px}.hd h2{margin:0;font-size:20px}.hd p{margin:6px 0 0;font-size:12px;color:#dbeafe}.wrap{padding:24px 32px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:10px 12px;text-align:left;font-size:13.5px;vertical-align:top}thead th{background:#1644a8;color:#fff}tbody tr:nth-child(even){background:#f1f5f9}tbody td:first-child{font-weight:700;width:34%}</style></head><body><div class="hd"><h2>${esc(titleText)}</h2><p>Submitted: ${esc(dt)}${r.id ? ` | ID: ${esc(r.id)}` : ""}</p></div><div class="wrap"><table><thead><tr><th>Field</th><th>Response</th></tr></thead><tbody>${entries.map((e) => `<tr><td>${esc(e.label || "Field")}</td><td>${esc(e.value || "—")}</td></tr>`).join("")}</tbody></table></div></body></html>`);
      w.document.close();
      w.focus();
      w.print();
    }

    function openSubmissionModal(r, num) {
      const existing = document.getElementById("sub-view-modal-bd");
      if (existing) existing.remove();
      const dt = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "-";
      const entries = Array.isArray(r.entries) ? r.entries : [];
      const bd = document.createElement("div");
      bd.id = "sub-view-modal-bd";
      bd.style.cssText = "position:fixed;inset:0;background:rgba(2,6,23,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:18px;z-index:9999";
      bd.innerHTML = `
        <div role="dialog" aria-modal="true" style="width:100%;max-width:580px;max-height:86vh;display:flex;flex-direction:column;background:var(--ee-surface,#0b1736);color:var(--ee-text,#f8fafc);border:1px solid rgba(96,165,250,0.32);border-radius:14px;box-shadow:0 24px 64px rgba(0,0,0,0.55);overflow:hidden">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;border-bottom:1px solid rgba(148,163,184,0.22);background:linear-gradient(135deg,#061538 0%,#0e307a 100%);color:#fff">
            <div>
              <div style="font-size:16px;font-weight:700">${esc(formState.title)} — Submission #${num}</div>
              <div style="font-size:12px;opacity:0.82;margin-top:2px">Submitted at: ${esc(dt)}${r.id ? ` · ID: ${esc(r.id)}` : ""}</div>
            </div>
            <button type="button" id="sub-modal-close-x" aria-label="Close" style="width:32px;height:32px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);background:rgba(255,255,255,0.12);color:#fff;font-size:16px;cursor:pointer">✕</button>
          </div>
          <div style="padding:18px 20px;overflow:auto;display:flex;flex-direction:column;gap:12px">
            ${entries.length
              ? entries.map((e) => `
                <div style="padding:10px 14px;border-radius:8px;border:1px solid rgba(148,163,184,0.22);background:rgba(15,23,42,0.32)">
                  <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;opacity:0.72;margin-bottom:4px">${esc(e.label || "Field")}</div>
                  <div style="font-size:14px;white-space:pre-wrap;word-break:break-word">${esc(e.value || "—")}</div>
                </div>
              `).join("")
              : `<div style="opacity:0.75;font-size:13px">No field entries recorded.</div>`
            }
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px;padding:14px 20px;border-top:1px solid rgba(148,163,184,0.22)">
            <button type="button" class="btn-outline" id="sub-modal-print" style="height:34px;padding:0 14px;font-size:12.5px">Print</button>
            <button type="button" class="btn-orange" id="sub-modal-pdf" style="height:34px;padding:0 14px;font-size:12.5px">Download PDF</button>
            <button type="button" class="btn-outline" id="sub-modal-close-btn" style="height:34px;padding:0 16px;font-size:12.5px">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(bd);
      const closeModal = () => bd.remove();
      bd.querySelector("#sub-modal-close-x").onclick = closeModal;
      bd.querySelector("#sub-modal-close-btn").onclick = closeModal;
      bd.querySelector("#sub-modal-pdf").onclick = () => downloadSubmissionPdf(r, num);
      bd.querySelector("#sub-modal-print").onclick = () => {
        const w = window.open("", "_blank", "width=720,height=640");
        if (!w) return;
        w.document.write(`<!doctype html><html><head><title>${esc(formState.title)} - Submission #${num}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}h2{margin:0 0 6px}p{margin:0 0 18px;color:#475569;font-size:13px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:10px 12px;text-align:left;font-size:14px}th{background:#f1f5f9;width:34%}</style></head><body><h2>${esc(formState.title)} — Submission #${num}</h2><p>Submitted at: ${esc(dt)}</p><table>${entries.map((e) => `<tr><th>${esc(e.label || "Field")}</th><td>${esc(e.value || "—")}</td></tr>`).join("")}</table></body></html>`);
        w.document.close();
        w.focus();
        w.print();
      };
    }

    host.querySelectorAll(".sub-view-btn").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        openSubmissionModal(rows[idx], rows.length - idx);
      };
    });
    host.querySelectorAll(".sub-pdf-btn").forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.idx);
        downloadSubmissionPdf(rows[idx], rows.length - idx);
      };
    });

    const refBtn = host.querySelector("#sub-refresh-btn");
    if (refBtn) refBtn.onclick = () => renderSubmissionsTab();

    const expBtn = host.querySelector("#sub-export-btn");
    const selAllCb = host.querySelector("#sub-select-all");
    const rowCbs = Array.from(host.querySelectorAll(".sub-row-cb"));
    const selCountEl = host.querySelector("#sub-sel-count");

    function updateSelState() {
      const checked = rowCbs.filter((cb) => cb.checked);
      if (selCountEl) selCountEl.textContent = `${checked.length} selected`;
      if (selAllCb) {
        selAllCb.checked = rowCbs.length > 0 && checked.length === rowCbs.length;
        selAllCb.indeterminate = checked.length > 0 && checked.length < rowCbs.length;
      }
      if (expBtn) {
        expBtn.textContent = checked.length > 0 ? `Export Selected (${checked.length})` : "Export CSV";
      }
    }

    if (selAllCb) {
      selAllCb.onchange = () => {
        rowCbs.forEach((cb) => { cb.checked = selAllCb.checked; });
        updateSelState();
      };
    }
    rowCbs.forEach((cb) => { cb.onchange = updateSelState; });

    if (expBtn) {
      expBtn.onclick = () => {
        if (!rows.length) { showToast("No submissions to export."); return; }
        const checkedIdx = rowCbs.filter((cb) => cb.checked).map((cb) => Number(cb.dataset.idx));
        const targetRows = checkedIdx.length > 0
          ? checkedIdx.map((idx) => ({ row: rows[idx], num: rows.length - idx }))
          : rows.map((row, idx) => ({ row, num: rows.length - idx }));
        const csvEsc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const header = ["#", "Submitted At", ...allLabels].map(csvEsc).join(",");
        const lines = targetRows.map(({ row: r, num }) => {
          const map = {};
          (r.entries || []).forEach((e) => { if (e && e.label) map[e.label] = e.value || ""; });
          const dt = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "";
          return [num, dt, ...allLabels.map((l) => map[l] || "")].map(csvEsc).join(",");
        });
        const blob = new Blob([[header, ...lines].join("\r\n")], { type: "text/csv;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        const suffix = checkedIdx.length > 0 ? `_selected_${checkedIdx.length}` : "";
        a.download = `${String(formState.title || "form").replace(/[^a-z0-9_-]+/gi, "_")}_submissions${suffix}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        showToast(checkedIdx.length > 0 ? `Exported ${checkedIdx.length} selected submission(s)!` : "All submissions exported to CSV!");
      };
    }
  }

  /* ------------------------------------------------------------------------
     ORGANIZATION SETTINGS MODAL (Screenshot 1)
     ------------------------------------------------------------------------ */
  function openOrgModal() {
    const bd = document.getElementById("org-backdrop");
    document.getElementById("org-name-input").value = orgSettings.name || "";
    document.getElementById("org-industry-select").value = orgSettings.industry || "Event Organization";
    document.getElementById("org-dont-show-cb").checked = !!orgSettings.dontShow;
    updateOrgUploadPreview(orgSettings.logo);
    bd.classList.add("is-open");
    refreshOrgSaveBtn();
  }

  function refreshOrgSaveBtn() {
    const ready = document.getElementById("org-name-input").value.trim().length > 0 || !!pendingOrgLogo;
    document.getElementById("org-save-btn").classList.toggle("is-ready", ready);
  }

  let pendingOrgLogo = orgSettings.logo || "";

  function updateOrgUploadPreview(dataUrl) {
    const txt = document.getElementById("org-upload-text");
    if (dataUrl) {
      txt.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><img src="${dataUrl}" alt="Logo" style="height:40px;max-width:120px;object-fit:contain;border-radius:4px"><div><strong>Logo uploaded</strong><span>Click to replace (Max 10 MB)</span></div></div>`;
    } else {
      txt.innerHTML = `<strong>Drag logo image file or click here to upload</strong><span>Max. file size 10 MB</span>`;
    }
  }

  function renderOrgLogo() {
    const slot = document.getElementById("fb-logo-slot-area");
    const sub = document.getElementById("fb-canvas-org-sub");
    if (orgSettings.logo) {
      slot.innerHTML = `<button type="button" class="fb-logo-preview-wrap" id="fb-logo-edit-btn"><img src="${orgSettings.logo}" alt="Organization Logo"><span>Click to edit logo</span></button>`;
      slot.querySelector("#fb-logo-edit-btn").onclick = openOrgModal;
    } else {
      slot.innerHTML = `<button type="button" class="fb-add-logo-btn" id="fb-add-logo-btn">+ Add Logo</button>`;
      slot.querySelector("#fb-add-logo-btn").onclick = openOrgModal;
    }
    if (orgSettings.name) {
      sub.style.display = "block";
      sub.textContent = `${orgSettings.name}${orgSettings.industry ? " • " + orgSettings.industry : ""}`;
    } else {
      sub.style.display = "none";
    }
  }

  /* ------------------------------------------------------------------------
     COPILOT COMMANDS
     ------------------------------------------------------------------------ */
  function appendCopilotMsg(text, who) {
    const box = document.getElementById("fb-copilot-messages");
    const el = document.createElement("div");
    el.className = `podo-msg podo-msg--${who}`;
    el.textContent = text;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
  }

  function handleCopilotCommand(raw) {
    const q = raw.trim();
    if (!q) return;
    appendCopilotMsg(q, "user");
    const low = q.toLowerCase();
    setTimeout(() => {
      const matched = basicElements.find((el) => low.includes(el.label.toLowerCase()));
      if (matched) {
        addField(matched.type, matched.label);
        appendCopilotMsg(`Done! I added a "${matched.label}" field to your form.`, "bot");
      } else if (low.includes("navy") || low.includes("dark")) {
        formState.theme = "navy"; applyThemeAndCss(); persistForm();
        appendCopilotMsg("Applied the Corporate Navy theme!", "bot");
      } else if (low.includes("pastel") || low.includes("glow")) {
        formState.theme = "pastel"; applyThemeAndCss(); persistForm();
        appendCopilotMsg("Applied the Pastel Glow theme!", "bot");
      } else if (low.includes("logo") || low.includes("org")) {
        openOrgModal();
        appendCopilotMsg("Opened Organization Settings so you can upload your logo!", "bot");
      } else {
        appendCopilotMsg(`Try "Add Email", "Add Signature", "Add Star Rating", "Add Submit button", or "Navy theme".`, "bot");
      }
    }, 280);
  }

  /* ------------------------------------------------------------------------
     GLOBAL EVENTS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Mode switcher dropdown
    const modeBtn = document.getElementById("fb-mode-btn");
    const modeMenu = document.getElementById("fb-mode-menu");
    modeBtn.onclick = (e) => { e.stopPropagation(); modeMenu.classList.toggle("is-open"); };
    document.addEventListener("click", () => modeMenu.classList.remove("is-open"));

    // Title sync
    const topTitle = document.getElementById("fb-form-title");
    const canvasTitle = document.getElementById("fb-canvas-title");
    topTitle.oninput = () => {
      formState.title = topTitle.value;
      canvasTitle.textContent = formState.title || "Form";
      persistForm();
    };
    canvasTitle.oninput = () => {
      formState.title = canvasTitle.textContent;
      topTitle.value = formState.title;
      persistForm();
    };

    // Header actions
    const saveNowBtn = document.getElementById("fb-save-now-btn");
    if (saveNowBtn) saveNowBtn.onclick = () => persistForm(true);
    document.getElementById("fb-avatar-btn").onclick = () => {
      if (dirtyPending) saveFormToDbNow({ keepalive: true });
      window.location.href = "account.html#profile";
    };
    document.getElementById("fb-collab-btn").onclick = () => {
      saveFormToDbNow();
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      showToast("Collaboration link copied to clipboard!");
    };
    document.getElementById("fb-help-btn").onclick = () => document.getElementById("fb-copilot-drawer").classList.add("is-open");

    // Flush any pending unsaved changes before navigating away
    window.addEventListener("beforeunload", () => {
      if (dirtyPending) saveFormToDbNow({ keepalive: true });
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && dirtyPending) saveFormToDbNow({ keepalive: true });
    });

    // Undo / Redo (never hijack when typing inside inputs, textareas, or inline-editable labels)
    document.getElementById("fb-undo-btn").onclick = undo;
    document.getElementById("fb-redo-btn").onclick = redo;
    document.addEventListener("keydown", (e) => {
      const ae = document.activeElement;
      const inEditable = ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT" || ae.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        persistForm(true);
        return;
      }
      if (inEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault(); undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); redo();
      }
    });

    // Top tabs BUILD / SETTINGS / PUBLISH / SUBMISSIONS
    document.querySelectorAll("[data-fb-tab]").forEach((btn) => {
      btn.onclick = () => {
        activeTopTab = btn.dataset.fbTab;
        document.querySelectorAll("[data-fb-tab]").forEach((x) => x.classList.toggle("is-active", x === btn));
        document.getElementById("fb-tab-build").style.display = activeTopTab === "build" ? "flex" : "none";
        document.getElementById("fb-tab-settings").style.display = activeTopTab === "settings" ? "block" : "none";
        document.getElementById("fb-tab-publish").style.display = activeTopTab === "publish" ? "block" : "none";
        const subTab = document.getElementById("fb-tab-submissions");
        if (subTab) subTab.style.display = activeTopTab === "submissions" ? "block" : "none";
        const isBuild = activeTopTab === "build";
        const rail = document.getElementById("fb-right-rail");
        const elP = document.getElementById("fb-elements-panel");
        const pillP = document.getElementById("fb-add-element-pill");
        if (rail) rail.style.display = isBuild ? "" : "none";
        if (elP) elP.style.display = isBuild ? "" : "none";
        if (pillP) pillP.style.display = isBuild ? "" : "none";
        if (activeTopTab === "settings") renderSettingsTab();
        if (activeTopTab === "publish") renderPublishTab();
        if (activeTopTab === "submissions") renderSubmissionsTab();
      };
    });

    // Preview Form Toggle
    const prevToggle = document.getElementById("fb-preview-toggle");
    prevToggle.onclick = () => {
      isPreview = !isPreview;
      prevToggle.classList.toggle("is-on", isPreview);
      prevToggle.setAttribute("aria-pressed", String(isPreview));
      document.getElementById("fb-elements-panel").classList.toggle("is-collapsed", isPreview);
      document.getElementById("fb-add-element-pill").classList.toggle("is-visible", false);
      renderCanvas();
      showToast(isPreview ? "Preview Mode enabled — try filling the form!" : "Returned to Build Mode");
    };

    // Collapse / Expand Form Elements panel
    const elPanel = document.getElementById("fb-elements-panel");
    const addPill = document.getElementById("fb-add-element-pill");
    document.getElementById("fb-elements-close").onclick = () => {
      elPanel.classList.add("is-collapsed");
      addPill.classList.add("is-visible");
    };
    addPill.onclick = () => {
      elPanel.classList.remove("is-collapsed");
      addPill.classList.remove("is-visible");
    };

    // Form Elements tabs & search
    document.querySelectorAll("[data-el-tab]").forEach((b) => {
      b.onclick = () => {
        activeElTab = b.dataset.elTab;
        document.querySelectorAll("[data-el-tab]").forEach((x) => x.classList.toggle("is-active", x === b));
        renderElementsSidebar();
      };
    });
    document.getElementById("fb-el-search").oninput = (e) => {
      elSearch = e.target.value;
      renderElementsSidebar();
    };

    // Dropzone accept new elements from sidebar
    const dz = document.getElementById("fb-fields-dropzone");
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.classList.add("is-dragover"); });
    dz.addEventListener("dragleave", () => dz.classList.remove("is-dragover"));
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.classList.remove("is-dragover");
      const raw = e.dataTransfer.getData("application/x-fb-new");
      if (raw) {
        const obj = JSON.parse(raw);
        addField(obj.type, obj.label);
      }
    });

    // Form submit in Preview mode (saves real test submission to SQLite; ignored in Build mode)
    document.getElementById("fb-form-card").onsubmit = async (e) => {
      e.preventDefault();
      if (!isPreview) return;
      await saveFormToDbNow();
      const entries = [];
      document.querySelectorAll("#fb-fields-dropzone .fb-field").forEach((node) => {
        const f = formState.fields.find((x) => x.id === node.dataset.fieldId);
        if (!f || ["heading", "divider", "pagebreak", "paragraph", "submit"].includes(f.type)) return;
        const vals = [];
        node.querySelectorAll("input, textarea, select").forEach((inp) => {
          if (inp.type === "checkbox" || inp.type === "radio") {
            if (inp.checked) {
              const span = inp.closest("label")?.querySelector("span");
              vals.push(span ? span.textContent.trim() : inp.value);
            }
          } else if (inp.value && inp.value.trim()) {
            vals.push(inp.value.trim());
          }
        });
        if (vals.length) entries.push({ label: f.label || f.type, value: vals.join(", ") });
      });
      try {
        const res = await fetch(`/api/public/forms/${encodeURIComponent(formId)}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entries })
        });
        if (res.ok) {
          showToast(formState.settings.thankYou || "Submission saved to database!");
          e.currentTarget.reset();
        } else {
          const d = await res.json().catch(() => ({}));
          showToast(d.error || "Could not save preview submission");
        }
      } catch {
        showToast("Network error saving submission");
      }
    };

    // Add New Page
    document.getElementById("fb-add-page-btn").onclick = () => addField("pagebreak", "Page Break");
    const upBr = document.getElementById("fb-upgrade-branding");
    if (upBr) upBr.onclick = () => window.location.href = "index.html#/workspace";

    // Floating Right Tool Rail
    document.querySelectorAll("[data-drawer]").forEach((b) => {
      b.onclick = () => {
        const d = b.dataset.drawer;
        if (d === "themes") openThemesDrawer();
        else if (d === "design") openDesignDrawer();
        else if (d === "css") openCssDrawer();
      };
    });
    document.getElementById("fb-drawer-close").onclick = () => document.getElementById("fb-right-drawer").classList.remove("is-open");
    document.getElementById("fb-rail-podo").onclick = () => document.getElementById("fb-copilot-drawer").classList.add("is-open");

    // Organization Settings modal events
    const orgZone = document.getElementById("org-upload-zone");
    const orgFile = document.getElementById("org-logo-input");
    orgZone.onclick = () => orgFile.click();
    orgZone.addEventListener("dragover", (e) => { e.preventDefault(); orgZone.classList.add("is-dragover"); });
    orgZone.addEventListener("dragleave", () => orgZone.classList.remove("is-dragover"));
    orgZone.addEventListener("drop", (e) => {
      e.preventDefault(); orgZone.classList.remove("is-dragover");
      if (e.dataTransfer.files[0]) readLogoFile(e.dataTransfer.files[0]);
    });
    orgFile.onchange = () => { if (orgFile.files[0]) readLogoFile(orgFile.files[0]); };

    function readLogoFile(file) {
      if (file.size > 10 * 1024 * 1024) { showToast("Logo must be 10 MB or smaller"); return; }
      const r = new FileReader();
      r.onload = () => { pendingOrgLogo = r.result; updateOrgUploadPreview(pendingOrgLogo); refreshOrgSaveBtn(); };
      r.readAsDataURL(file);
    }

    document.getElementById("org-name-input").oninput = refreshOrgSaveBtn;
    document.getElementById("org-close-btn").onclick = () => document.getElementById("org-backdrop").classList.remove("is-open");
    document.getElementById("org-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "org-backdrop") e.target.classList.remove("is-open");
    });
    document.getElementById("org-save-btn").onclick = () => {
      orgSettings = {
        logo: pendingOrgLogo,
        name: document.getElementById("org-name-input").value.trim(),
        industry: document.getElementById("org-industry-select").value,
        dontShow: document.getElementById("org-dont-show-cb").checked
      };
      saveJson(ORG_KEY, orgSettings);
      if (Store && Store.getToken && Store.getToken()) {
        Store.apiFetch("/api/settings/org", { method: "PUT", body: JSON.stringify(orgSettings) }).catch(() => {});
      }
      renderOrgLogo();
      document.getElementById("org-backdrop").classList.remove("is-open");
      showToast("Organization settings saved to database!");
    };
    document.getElementById("org-acct-link").onclick = () => { window.location.href = "account.html#users"; };

    // Floating Copilot Pill & Drawer
    document.getElementById("fb-copilot-pill").onclick = () => document.getElementById("fb-copilot-drawer").classList.add("is-open");
    document.getElementById("fb-copilot-close").onclick = () => document.getElementById("fb-copilot-drawer").classList.remove("is-open");
    document.getElementById("fb-copilot-form").onsubmit = (e) => {
      e.preventDefault();
      const inp = document.getElementById("fb-copilot-input");
      handleCopilotCommand(inp.value);
      inp.value = "";
    };
    document.querySelectorAll("[data-cp]").forEach((b) => { b.onclick = () => handleCopilotCommand(b.dataset.cp); });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
