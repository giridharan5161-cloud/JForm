/* ==========================================================================
   Chennai Techs Form — Smart Excel / CSV Checklist Form Generator
   Reads .xlsx, .xls, .csv, .tsv files, automatically detects whether the
   sheet is a Checklist (rows) or Form Schema (columns), maps every field
   to the right Form Builder element type, and saves straight to Builder.
   ========================================================================== */

(function () {
  const FORMS_KEY = "jf_builder_forms_v1";

  const FIELD_TYPES = [
    { value: "checklist", label: "Checklist" },
    { value: "singlechoice", label: "Single Choice (Yes/No/N/A)" },
    { value: "multiplechoice", label: "Multiple Choice" },
    { value: "dropdown", label: "Dropdown" },
    { value: "shorttext", label: "Short Text" },
    { value: "longtext", label: "Long Text" },
    { value: "fullname", label: "Full Name" },
    { value: "email", label: "Email" },
    { value: "phone", label: "Phone" },
    { value: "datepicker", label: "Date Picker" },
    { value: "time", label: "Time" },
    { value: "number", label: "Number" },
    { value: "starrating", label: "Star Rating" },
    { value: "signature", label: "Signature" },
    { value: "fileupload", label: "File Upload" }
  ];

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));

  // Lightweight built-in CSV/TSV parser (always works offline)
  function parseDelimitedText(text, delimiter) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          row.push(cell.trim());
          cell = "";
        } else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && next === "\n") i++;
          row.push(cell.trim());
          if (row.some((c) => c !== "")) rows.push(row);
          row = [];
          cell = "";
        } else {
          cell += ch;
        }
      }
    }
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
    return rows;
  }

  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/)[0] || "";
    const tabs = (firstLine.match(/\t/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const semis = (firstLine.match(/;/g) || []).length;
    if (tabs > commas && tabs > semis) return "\t";
    if (semis > commas) return ";";
    return ",";
  }

  async function parseSpreadsheetFile(file) {
    const name = file.name || "Imported Checklist";
    const ext = name.split(".").pop().toLowerCase();

    if (ext === "csv" || ext === "tsv" || ext === "txt") {
      const text = await file.text();
      const rows = parseDelimitedText(text, ext === "tsv" ? "\t" : detectDelimiter(text));
      return {
        sheetName: name.replace(/\.[^.]+$/, ""),
        rows
      };
    }

    if (window.XLSX) {
      const buf = await file.arrayBuffer();
      const wb = window.XLSX.read(buf, { type: "array" });
      const firstSheet = wb.SheetNames[0];
      const ws = wb.Sheets[firstSheet];
      const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
      const cleanRows = rows
        .map((r) => r.map((c) => String(c ?? "").trim()))
        .filter((r) => r.some((c) => c !== ""));
      return {
        sheetName: firstSheet && firstSheet !== "Sheet1" ? firstSheet : name.replace(/\.[^.]+$/, ""),
        rows: cleanRows
      };
    }

    throw new Error(
      "Excel (.xlsx/.xls) parser is unavailable offline. Please save the sheet as CSV (.csv) and upload again."
    );
  }

  // Smart field type inference from header name + sample values
  function inferFieldType(header, samples = []) {
    const h = String(header || "").toLowerCase();
    const vals = samples.map((v) => String(v || "").trim()).filter(Boolean);
    const uniqueVals = [...new Set(vals)];

    if (/e-?mail/.test(h)) return { type: "email", options: [] };
    if (/phone|mobile|tel|contact\s*(no|num|#)|whatsapp/.test(h)) return { type: "phone", options: [] };
    if (/sign|signature|approved\s*by|verified\s*by/.test(h)) return { type: "signature", options: [] };
    if (/date|dob|deadline|due|scheduled/.test(h)) return { type: "datepicker", options: [] };
    if (/\btime\b|hour/.test(h)) return { type: "time", options: [] };
    if (/file|attach|photo|image|document|upload|proof/.test(h)) return { type: "fileupload", options: [] };
    if (/rating|score|stars?/.test(h)) return { type: "starrating", options: [] };
    if (/full\s*name|employee\s*name|inspector|technician|owner|assignee|^name$/.test(h)) {
      return { type: "fullname", options: [] };
    }
    if (/check|done|completed?|pass|fail|ok|compliant|verified|status\s*check|yes\/?no/.test(h)) {
      const opts = uniqueVals.length >= 2 && uniqueVals.length <= 6
        ? uniqueVals
        : ["Yes", "No", "N/A"];
      return { type: "singlechoice", options: opts };
    }
    if (/note|remark|comment|feedback|reason|description|detail|issue|action\s*taken/.test(h)) {
      return { type: "longtext", options: [] };
    }
    if (/status|priority|category|department|type|result|level|shift|location|severity/.test(h)) {
      const opts = uniqueVals.length >= 2 && uniqueVals.length <= 10
        ? uniqueVals
        : h.includes("priority")
          ? ["Low", "Medium", "High", "Critical"]
          : ["Pending", "In Progress", "Completed"];
      return { type: "dropdown", options: opts };
    }
    if (/qty|quantity|count|amount|price|cost|total|age|number|\bno\.\b|num/.test(h)) {
      return { type: "number", options: [] };
    }

    // Value-based inference if header is generic
    if (vals.length && vals.every((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) {
      return { type: "email", options: [] };
    }
    if (vals.length && vals.every((v) => /^(yes|no|n\/a|pass|fail|done|true|false|ok|✓|✗)$/i.test(v))) {
      return { type: "singlechoice", options: ["Yes", "No", "N/A"] };
    }
    if (vals.length && vals.every((v) => /^\d+(\.\d+)?$/.test(v))) {
      return { type: "number", options: [] };
    }
    if (uniqueVals.length >= 2 && uniqueVals.length <= 6 && vals.length >= 3) {
      return { type: "dropdown", options: uniqueVals };
    }

    return { type: "shorttext", options: [] };
  }

  // Detect whether spreadsheet is a Checklist (rows = checklist items) or Columns = form fields
  function analyzeSheet(rows) {
    if (!rows || rows.length < 1) return { mode: "columns", fields: [], checklistCol: 0 };

    const headers = rows[0].map((h, i) => h || `Column ${i + 1}`);
    const body = rows.slice(1);

    const checklistColIdx = headers.findIndex((h) =>
      /task|checklist|item|check|activity|step|requirement|criteria|question|parameter|point|inspection|description/i.test(h)
    );

    const hasCheckRows =
      checklistColIdx !== -1 &&
      body.length >= 2 &&
      body.filter((r) => (r[checklistColIdx] || "").trim().length > 2).length >= 2;

    const detectedMode = hasCheckRows ? "checklist" : "columns";
    return {
      mode: detectedMode,
      headers,
      body,
      checklistCol: checklistColIdx !== -1 ? checklistColIdx : 0
    };
  }

  function buildFieldsFromAnalysis(analysis, mode) {
    const { headers, body, checklistCol } = analysis;
    const fields = [];

    if (mode === "checklist") {
      // Group non-empty checklist items cleanly
      const items = [];
      body.forEach((row) => {
        const label = (row[checklistCol] || "").trim();
        if (!label) return;
        const catCol = headers.findIndex((h) => /category|section|group|area|dept/i.test(h));
        const category = catCol !== -1 ? (row[catCol] || "").trim() : "";
        items.push({ label, category });
      });

      // Add a single grouped Checklist widget if short, or individual Yes/No/N/A rows if detailed
      const hasMetaCols = headers.some((h) => /status|remark|note|date|priority|done|pass/i.test(h));
      if (items.length > 0) {
        fields.push({
          id: "xl_chk_summary",
          label: "Checklist Overview",
          type: "checklist",
          required: false,
          options: items.slice(0, 18).map((it) => (it.category ? `[${it.category}] ${it.label}` : it.label)),
          sample: `${items.length} checklist items auto-imported`
        });
      }

      if (hasMetaCols || items.length <= 12) {
        items.slice(0, 20).forEach((it, idx) => {
          fields.push({
            id: `xl_item_${idx}`,
            label: it.category ? `${it.category}: ${it.label}` : it.label,
            type: "singlechoice",
            required: true,
            options: ["Yes", "No", "N/A"],
            sample: "Checklist item"
          });
        });
      }

      // Add detected Sign-off / Metadata fields at the bottom
      headers.forEach((h, i) => {
        if (i === checklistCol) return;
        if (/inspector|owner|name|date|time|remark|note|sign|location|shift|priority/i.test(h)) {
          const samples = body.map((r) => r[i]).filter(Boolean).slice(0, 12);
          const inferred = inferFieldType(h, samples);
          fields.push({
            id: `xl_meta_${i}`,
            label: h,
            type: inferred.type,
            required: /name|date|sign/i.test(h),
            options: inferred.options,
            sample: samples.slice(0, 2).join(", ")
          });
        }
      });
    } else {
      headers.forEach((h, i) => {
        const samples = body.map((r) => r[i]).filter(Boolean).slice(0, 12);
        const inferred = inferFieldType(h, samples);
        fields.push({
          id: `xl_col_${i}`,
          label: h,
          type: inferred.type,
          required: /name|email|phone|date|check|item/i.test(h),
          options: inferred.options,
          sample: samples.slice(0, 2).join(", ")
        });
      });
    }

    return fields;
  }

  function createBuilderForm(title, fields) {
    const Store = window.JFStore;
    const cleanTitle = (title || "Excel Checklist Form").trim();
    const asset = Store.addAsset({
      title: cleanTitle,
      type: "form",
      description: `Auto-generated checklist form from Excel (${fields.length} fields detected)`,
      fields: fields.map((f) => f.label)
    });

    const builderFields = fields.map((f, idx) => {
      const bf = {
        id: `f_xl_${Date.now()}_${idx}`,
        type: f.type,
        label: f.label,
        sublabel: f.type === "singlechoice" ? "Select verification status" : "",
        required: !!f.required
      };
      if (f.options && f.options.length) bf.options = f.options;
      return bf;
    });

    // Always append a clean heading at top & Submit button at bottom
    builderFields.unshift({
      id: `f_xl_head_${Date.now()}`,
      type: "heading",
      label: cleanTitle,
      sublabel: "Auto-generated from uploaded Excel checklist",
      required: false
    });
    builderFields.push({
      id: `f_xl_sub_${Date.now()}`,
      type: "submit",
      label: "Submit Checklist",
      sublabel: "",
      required: false
    });

    const formPayload = {
      id: asset.id,
      title: cleanTitle,
      type: "form",
      description: asset.description || "Checklist form imported from Excel/CSV",
      fields: builderFields,
      theme: "navy",
      customCss: "",
      formWidth: 752,
      accentColor: "#0f3278",
      settings: {
        status: "Enabled",
        submitText: "Submit Checklist",
        notifyEmail: "team@example.com",
        thankYou: "Checklist submitted successfully!"
      }
    };
    let allForms = {};
    try { allForms = JSON.parse(localStorage.getItem(FORMS_KEY) || "{}"); } catch {}
    allForms[asset.id] = formPayload;
    try { localStorage.setItem(FORMS_KEY, JSON.stringify(allForms)); } catch {}

    const goBuilder = () => { window.location.href = `builder.html?id=${encodeURIComponent(asset.id)}`; };
    if (window.JFStore && window.JFStore.getToken && window.JFStore.getToken()) {
      window.JFStore.apiFetch("/api/forms", { method: "POST", body: JSON.stringify(formPayload) })
        .finally(goBuilder);
    } else {
      goBuilder();
    }
  }

  function openModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (!backdrop) return;

    let currentAnalysis = null;
    let currentTitle = "Excel Checklist Form";
    let currentMode = "checklist";
    let mappedFields = [];

    function render() {
      const hasData = !!currentAnalysis;
      backdrop.innerHTML = `
        <div class="jf-dialog jf-dialog--wide" role="dialog" aria-modal="true" aria-label="Excel Checklist Generator">
          <div class="jf-dialog-header">
            <div>
              <h3 style="margin:0">Excel to Checklist Form</h3>
              <p style="margin:3px 0 0;font-size:12.5px;color:var(--ee-text-secondary)">Upload .xlsx, .xls, or .csv — fields and checklist items are detected automatically.</p>
            </div>
            <button type="button" class="modal-close-btn" style="position:static" id="xl-close" aria-label="Close">✕</button>
          </div>
          <div class="jf-dialog-body">
            ${!hasData ? `
              <div id="xl-dropzone" style="border:2px dashed var(--ee-boston-border);border-radius:12px;padding:38px 24px;text-align:center;background:var(--ee-boston-tint);cursor:pointer;transition:all 0.18s ease">
                <div style="font-size:36px;margin-bottom:10px">📊</div>
                <strong style="font-size:15px;display:block;margin-bottom:6px;color:var(--ee-text)">Drop your Excel or CSV checklist here</strong>
                <span style="font-size:12.5px;color:var(--ee-text-secondary);display:block;margin-bottom:16px">Supports .xlsx, .xls, .csv, and .tsv spreadsheets</span>
                <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
                  <button type="button" class="btn-navy" id="xl-pick-btn" style="height:36px;padding:0 18px;border-radius:8px;font-weight:600;cursor:pointer">Choose Excel / CSV File</button>
                  <button type="button" class="btn-outline" id="xl-demo-btn" style="height:36px;padding:0 16px;border-radius:8px;font-weight:600;cursor:pointer">Try Sample Checklist</button>
                </div>
                <input type="file" id="xl-file-input" hidden accept=".xlsx,.xls,.csv,.tsv,.txt">
              </div>
              <div id="xl-error" style="color:#ef4444;font-size:12.5px;margin-top:10px;display:none"></div>
            ` : `
              <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:end;margin-bottom:14px">
                <div style="flex:1;min-width:220px">
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--ee-text)">Form Title</label>
                  <input type="text" id="xl-title-input" value="${esc(currentTitle)}" style="width:100%;height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--ee-border-strong);background:var(--ee-surface);color:var(--ee-text);font-size:13.5px">
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:700;margin-bottom:5px;color:var(--ee-text)">Detection Mode</label>
                  <div style="display:flex;gap:6px">
                    <button type="button" class="${currentMode === "checklist" ? "btn-navy" : "btn-outline"}" data-xl-mode="checklist" style="height:36px;padding:0 12px;border-radius:8px;font-size:12.5px;cursor:pointer">Checklist Rows</button>
                    <button type="button" class="${currentMode === "columns" ? "btn-navy" : "btn-outline"}" data-xl-mode="columns" style="height:36px;padding:0 12px;border-radius:8px;font-size:12.5px;cursor:pointer">Form Columns</button>
                  </div>
                </div>
              </div>

              <div style="font-size:12px;color:var(--ee-text-secondary);margin-bottom:8px">
                Detected <strong>${mappedFields.length}</strong> fields automatically. Adjust any field type below if needed:
              </div>

              <div style="max-height:300px;overflow-y:auto;border:1px solid var(--ee-border);border-radius:10px;background:var(--ee-canvas)">
                <table style="width:100%;border-collapse:collapse;font-size:13px">
                  <thead>
                    <tr style="background:var(--ee-surface-elevated);text-align:left;position:sticky;top:0;z-index:1">
                      <th style="padding:9px 12px;border-bottom:1px solid var(--ee-border)">Field / Checklist Item</th>
                      <th style="padding:9px 12px;border-bottom:1px solid var(--ee-border);width:205px">Auto-Detected Type</th>
                      <th style="padding:9px 12px;border-bottom:1px solid var(--ee-border);width:76px;text-align:center">Required</th>
                      <th style="padding:9px 12px;border-bottom:1px solid var(--ee-border);width:48px"></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${mappedFields.map((f, idx) => `
                      <tr style="border-bottom:1px solid var(--ee-border)">
                        <td style="padding:8px 12px">
                          <input type="text" data-xl-lbl="${idx}" value="${esc(f.label)}" style="width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--ee-border);background:var(--ee-surface);color:var(--ee-text);font-size:12.5px">
                          ${f.sample ? `<div style="font-size:11px;color:var(--ee-text-muted);margin-top:2px">${esc(f.sample)}</div>` : ""}
                        </td>
                        <td style="padding:8px 12px">
                          <select data-xl-type="${idx}" style="width:100%;height:30px;padding:0 6px;border-radius:6px;border:1px solid var(--ee-border);background:var(--ee-surface);color:var(--ee-text);font-size:12.5px">
                            ${FIELD_TYPES.map((t) => `<option value="${t.value}" ${f.type === t.value ? "selected" : ""}>${esc(t.label)}</option>`).join("")}
                          </select>
                        </td>
                        <td style="padding:8px 12px;text-align:center">
                          <input type="checkbox" data-xl-req="${idx}" ${f.required ? "checked" : ""}>
                        </td>
                        <td style="padding:8px 10px;text-align:center">
                          <button type="button" data-xl-del="${idx}" title="Remove field" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:14px">✕</button>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;gap:10px;flex-wrap:wrap">
                <button type="button" class="btn-outline" id="xl-reset-btn" style="height:36px;padding:0 14px;border-radius:8px;cursor:pointer">Upload Different File</button>
                <button type="button" class="btn-navy" id="xl-generate-btn" style="height:38px;padding:0 22px;border-radius:8px;font-weight:700;cursor:pointer">Create Checklist Form</button>
              </div>
            `}
          </div>
        </div>
      `;

      backdrop.classList.add("is-open");
      backdrop.querySelector("#xl-close").onclick = () => {
        backdrop.classList.remove("is-open");
        backdrop.innerHTML = "";
      };

      if (!hasData) {
        const dz = backdrop.querySelector("#xl-dropzone");
        const fi = backdrop.querySelector("#xl-file-input");
        const errBox = backdrop.querySelector("#xl-error");

        const handleFile = async (file) => {
          if (!file) return;
          errBox.style.display = "none";
          try {
            const parsed = await parseSpreadsheetFile(file);
            if (!parsed.rows.length) throw new Error("No rows found in the uploaded sheet.");
            currentAnalysis = analyzeSheet(parsed.rows);
            currentTitle = parsed.sheetName || "Excel Checklist Form";
            currentMode = currentAnalysis.mode;
            mappedFields = buildFieldsFromAnalysis(currentAnalysis, currentMode);
            render();
          } catch (err) {
            errBox.textContent = err.message || "Could not read file.";
            errBox.style.display = "block";
          }
        };

        backdrop.querySelector("#xl-pick-btn").onclick = (e) => {
          e.stopPropagation();
          fi.click();
        };
        dz.onclick = () => fi.click();
        fi.onchange = () => handleFile(fi.files && fi.files[0]);

        dz.ondragover = (e) => { e.preventDefault(); dz.style.borderColor = "#3b82f6"; };
        dz.ondragleave = () => { dz.style.borderColor = ""; };
        dz.ondrop = (e) => {
          e.preventDefault();
          dz.style.borderColor = "";
          handleFile(e.dataTransfer.files && e.dataTransfer.files[0]);
        };

        backdrop.querySelector("#xl-demo-btn").onclick = (e) => {
          e.stopPropagation();
          const demoRows = [
            ["Category", "Checklist Item", "Status", "Inspector Name", "Inspection Date", "Remarks"],
            ["Safety", "Fire extinguisher inspected and accessible", "Yes", "Arun", "2026-12-30", "OK"],
            ["Safety", "Emergency exit lights working properly", "Yes", "Arun", "2026-12-30", ""],
            ["IT", "Server room temperature within range", "No", "Arun", "2026-12-30", "AC check needed"],
            ["IT", "Daily backup completed successfully", "Yes", "Arun", "2026-12-30", ""],
            ["Office", "First aid kit fully stocked", "Yes", "Arun", "2026-12-30", ""],
            ["Office", "Security cameras recording normally", "Yes", "Arun", "2026-12-30", ""]
          ];
          currentAnalysis = analyzeSheet(demoRows);
          currentTitle = "Daily Facility Inspection Checklist";
          currentMode = "checklist";
          mappedFields = buildFieldsFromAnalysis(currentAnalysis, currentMode);
          render();
        };
      } else {
        backdrop.querySelector("#xl-title-input").oninput = (e) => { currentTitle = e.target.value; };

        backdrop.querySelectorAll("[data-xl-mode]").forEach((btn) => {
          btn.onclick = () => {
            currentMode = btn.dataset.xlMode;
            mappedFields = buildFieldsFromAnalysis(currentAnalysis, currentMode);
            render();
          };
        });

        backdrop.querySelectorAll("[data-xl-lbl]").forEach((inp) => {
          inp.oninput = () => { mappedFields[Number(inp.dataset.xlLbl)].label = inp.value; };
        });
        backdrop.querySelectorAll("[data-xl-type]").forEach((sel) => {
          sel.onchange = () => { mappedFields[Number(sel.dataset.xlType)].type = sel.value; };
        });
        backdrop.querySelectorAll("[data-xl-req]").forEach((cb) => {
          cb.onchange = () => { mappedFields[Number(cb.dataset.xlReq)].required = cb.checked; };
        });
        backdrop.querySelectorAll("[data-xl-del]").forEach((btn) => {
          btn.onclick = () => {
            mappedFields.splice(Number(btn.dataset.xlDel), 1);
            render();
          };
        });

        backdrop.querySelector("#xl-reset-btn").onclick = () => {
          currentAnalysis = null;
          mappedFields = [];
          render();
        };
        backdrop.querySelector("#xl-generate-btn").onclick = () => {
          if (!mappedFields.length) return;
          createBuilderForm(currentTitle, mappedFields);
        };
      }
    }

    render();
  }

  window.ExcelChecklist = { openModal };
})();
