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
  const workspaceAsset = Store.get().assets.find((a) => a.id === formId);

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

  function persistForm(pushToast = false) {
    allForms[formId] = formState;
    saveJson(FORMS_KEY, allForms);
    if (workspaceAsset) {
      Store.updateAsset(formId, { title: formState.title, updatedAt: Date.now() });
    }
    const status = document.getElementById("fb-save-status");
    status.textContent = `All changes saved at ${nowTimeLabel()} ↻`;
    if (pushToast) showToast("Form saved");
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

  /* ------------------------------------------------------------------------
     INITIALIZE
     ------------------------------------------------------------------------ */
  function init() {
    document.getElementById("fb-logo-slot").innerHTML = holidayTree + brandLogo;
    document.getElementById("fb-form-title").value = formState.title;
    document.getElementById("fb-canvas-title").textContent = formState.title;
    document.getElementById("fb-save-status").textContent = `Last edited at ${nowTimeLabel()} ↻`;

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
    renderPublishTab();
    bindEvents();

    // Auto-open Organization Settings modal on first load unless dismissed
    if (!orgSettings.dontShow) {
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

    // Bind field interaction
    zone.querySelectorAll(".fb-field").forEach((el) => {
      const id = el.dataset.fieldId;
      el.addEventListener("click", (e) => {
        if (isPreview) return;
        const btn = e.target.closest("[data-act]");
        if (btn) {
          e.stopPropagation();
          handleFieldAction(id, btn.dataset.act);
          return;
        }
        selectedFieldId = id;
        renderCanvas();
        if (document.getElementById("fb-right-drawer").classList.contains("is-open") &&
            document.getElementById("fb-drawer-title").textContent === "Field Properties") {
          openPropertiesDrawer(id);
        }
      });

      el.addEventListener("dragstart", (e) => {
        if (isPreview) { e.preventDefault(); return; }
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
      <div class="form-field"><label>Notification Email</label><input id="set-email" type="email" value="${esc(formState.settings.notifyEmail)}"></div>
      <div class="form-field"><label>Thank You Message</label><textarea id="set-ty" rows="3">${esc(formState.settings.thankYou)}</textarea></div>
      <button type="button" class="btn-orange" id="set-save-btn">Save Settings</button>
    `;
    host.querySelector("#set-save-btn").onclick = () => {
      formState.title = host.querySelector("#set-title").value.trim() || "Form";
      formState.settings.status = host.querySelector("#set-status").value;
      formState.settings.notifyEmail = host.querySelector("#set-email").value.trim();
      formState.settings.thankYou = host.querySelector("#set-ty").value;
      document.getElementById("fb-form-title").value = formState.title;
      document.getElementById("fb-canvas-title").textContent = formState.title;
      persistForm(true);
    };
  }

  function renderPublishTab() {
    persistForm();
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
          <a href="${esc(shareUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="height:30px;padding:0 12px;font-size:12px;display:inline-flex;align-items:center;text-decoration:none">Open Live Form</a>
          <button type="button" class="btn-orange" style="height:30px;padding:0 12px;font-size:12px" id="pub-copy-link">Copy Link</button>
        </div>
      </div>
      <div class="form-field" style="margin-top:18px">
        <label>Website Embed Code (iFrame)</label>
        <textarea rows="4" readonly style="font-family:monospace;font-size:12px;background:#f8f9fe">${esc(embedCode)}</textarea>
        <button type="button" class="btn-outline" style="align-self:flex-start;margin-top:6px" id="pub-copy-embed">Copy Embed Code</button>
      </div>
    `;
    host.querySelector("#pub-copy-link").onclick = () => {
      persistForm();
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      showToast("Published form link copied!");
    };
    host.querySelector("#pub-copy-embed").onclick = () => {
      persistForm();
      navigator.clipboard?.writeText(embedCode).catch(() => {});
      showToast("Embed code copied!");
    };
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
    document.getElementById("fb-avatar-btn").onclick = () => { window.location.href = "account.html#profile"; };
    document.getElementById("fb-collab-btn").onclick = () => {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      showToast("Collaboration link copied to clipboard!");
    };
    document.getElementById("fb-help-btn").onclick = () => document.getElementById("fb-copilot-drawer").classList.add("is-open");

    // Undo / Redo
    document.getElementById("fb-undo-btn").onclick = undo;
    document.getElementById("fb-redo-btn").onclick = redo;
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
        e.preventDefault(); undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault(); redo();
      }
    });

    // Top tabs BUILD / SETTINGS / PUBLISH
    document.querySelectorAll("[data-fb-tab]").forEach((btn) => {
      btn.onclick = () => {
        activeTopTab = btn.dataset.fbTab;
        document.querySelectorAll("[data-fb-tab]").forEach((x) => x.classList.toggle("is-active", x === btn));
        document.getElementById("fb-tab-build").style.display = activeTopTab === "build" ? "flex" : "none";
        document.getElementById("fb-tab-settings").style.display = activeTopTab === "settings" ? "block" : "none";
        document.getElementById("fb-tab-publish").style.display = activeTopTab === "publish" ? "block" : "none";
        if (activeTopTab === "settings") renderSettingsTab();
        if (activeTopTab === "publish") renderPublishTab();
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

    // Form submit in Preview mode
    document.getElementById("fb-form-card").onsubmit = (e) => {
      e.preventDefault();
      if (workspaceAsset) {
        Store.updateAsset(formId, { submissions: (workspaceAsset.submissions || 0) + 1 });
      }
      showToast(formState.settings.thankYou || "Submission recorded!");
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
      renderOrgLogo();
      document.getElementById("org-backdrop").classList.remove("is-open");
      showToast("Organization settings saved!");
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
