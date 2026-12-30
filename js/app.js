/* ==========================================================================
   Chennai Techs Form Workspace — Main Interactive Controller
   ========================================================================== */

(function () {
  const { products, extraProducts, appSwitcher, creationOptions, templatesMenu,
          integrationCats, integrationsMenu, platforms, productsMenu,
          aiProductsMenu, featuresMenu, templateGallery,
          pricingPlans, labelColors } = window.JFData;
  const { brandLogo, holidayTree, aiSparkle, emptyEmblem, products: prodSvgs, ui } = window.JFIcons;
  const Store = window.JFStore;

  const allProducts = [...products, ...extraProducts];
  const findProduct = (id) => allProducts.find((p) => p.id === id) || products[0];

  // Utility helpers
  const esc = (s) => String(s || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));

  function formatRelative(ts) {
    const diff = Math.max(0, Date.now() - ts);
    const min = Math.floor(diff / 60000);
    if (min < 1) return "Just now";
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const d = Math.floor(hr / 24);
    return `${d}d ago`;
  }

  function showToast(msg) {
    const wrap = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = "toast is-success";
    el.innerHTML = `<span>${esc(msg)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "opacity 0.2s ease, transform 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function deriveTitleFromPrompt(prompt, product) {
    const clean = prompt.trim().replace(/^create\s+(a|an)\s+/i, "").replace(/^build\s+(a|an)\s+/i, "");
    if (!clean) return `Untitled ${product.shortName}`;
    const first = clean.split(/[.?!,]/)[0].trim();
    const trimmed = first.length > 42 ? first.slice(0, 42).trim() + "…" : first;
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }

  // Modal state
  let openMegaMenu = null;
  let activeIntCat = "Featured Integrations";
  let currentModalProductId = "form";

  /* ------------------------------------------------------------------------
     INITIALIZE STATIC SHELL
     ------------------------------------------------------------------------ */
  function initShell() {
    // Logos & clean geometric AI/empty icons (zero cat/teddy mascots)
    document.getElementById("header-logo").innerHTML = brandLogo;
    const emptyEmb = document.getElementById("empty-brand-emblem");
    if (emptyEmb) emptyEmb.innerHTML = emptyEmblem;
    const podoAv = document.getElementById("podo-avatar-btn");
    if (podoAv) podoAv.innerHTML = aiSparkle.replace('aria-hidden="true"', 'width="18" height="18" aria-hidden="true"');
    const podoDrAv = document.getElementById("podo-drawer-avatar");
    if (podoDrAv) podoDrAv.innerHTML = aiSparkle.replace('aria-hidden="true"', 'width="18" height="18" aria-hidden="true"');

    // Static icons injection
    document.getElementById("btn-hamburger").innerHTML = ui.hamburger;
    document.getElementById("btn-menu-toggle").innerHTML = ui.menuDouble + `<span class="folderToggleText">Menu</span>`;
    document.getElementById("search-icon-slot").innerHTML = ui.search;
    document.getElementById("search-clear-btn").innerHTML = ui.close;
    document.getElementById("view-list-btn").innerHTML = ui.listView;
    document.getElementById("view-grid-btn").innerHTML = ui.gridView;

    // Header Nav mega-menu carets
    document.querySelectorAll(".nav-caret").forEach((el) => {
      el.innerHTML = ui.chevronDown;
    });

    // Login Gate first so the login box always appears immediately without waiting for external scripts or workspace init
    const token = Store.getToken ? Store.getToken() : "";
    if (!token || !Store.get().user) {
      if (Store.clearAuth) Store.clearAuth();
      applyAuthGate(false);
    } else {
      Store.apiFetch("/api/auth/me")
        .then(async (res) => {
          if (!res.ok) throw new Error("Session expired");
          const data = await res.json();
          if (!data || !data.user) throw new Error("Invalid session");
          Store.update({ user: data.user });
          applyAuthGate(true);
          if (Store.syncFromServer) Store.syncFromServer();
          if (!Store.get().dontShowCreateModal) {
            openCreateModal("form");
          }
        })
        .catch(() => {
          if (Store.clearAuth) Store.clearAuth();
          applyAuthGate(false);
        });
    }

    try {
      renderFilterPopover();
      renderMegaMenus();
      renderEmptyStateCards();
      bindGlobalEvents();
      bindSidebarResize();
      bindEmptyEmblemClick();

      // Sync hash navigation
      applyHashRoute();
      window.addEventListener("hashchange", applyHashRoute);

      // Initial state render
      Store.subscribe(renderAll);
      renderAll(Store.get());
    } catch (err) {
      console.error("Workspace init error:", err);
      if (!Store.getToken || !Store.getToken() || !Store.get().user) {
        applyAuthGate(false);
      }
    }
  }

  function applyAuthGate(isLoggedIn) {
    document.documentElement.classList.toggle("auth-locked", !isLoggedIn);
    const shell = document.getElementById("app-shell");
    const podo = document.querySelector(".podo-float-anchor");
    if (shell) {
      shell.style.display = isLoggedIn ? "" : "none";
      shell.style.visibility = isLoggedIn ? "visible" : "hidden";
    }
    if (podo) podo.style.display = isLoggedIn ? "" : "none";
    if (!isLoggedIn) {
      openAuthModal("login", true);
    }
  }

  /* ------------------------------------------------------------------------
     HASH ROUTING (Internal Navigation across Workspace Sub-Pages)
     ------------------------------------------------------------------------ */
  function applyHashRoute() {
    const h = window.location.hash || "#/workspace";
    const found = appSwitcher.find((item) => item.hash === h);
    if (found && Store.get().activeApp !== found.id) {
      Store.update({ activeApp: found.id });
    }
  }

  function navigateToApp(appId) {
    const found = appSwitcher.find((item) => item.id === appId) || appSwitcher[0];
    if (window.location.hash !== found.hash) {
      window.location.hash = found.hash;
    }
    Store.update({ activeApp: found.id, selectedIds: [] });
    closeAllDropdowns();
  }

  /* ------------------------------------------------------------------------
     RENDER ALL (Reactive)
     ------------------------------------------------------------------------ */
  function renderAll(state) {
    // Header App Switcher pill
    const activeAppObj = appSwitcher.find((a) => a.id === state.activeApp) || appSwitcher[0];
    document.getElementById("current-app-label").textContent = activeAppObj.label;
    const dot = document.getElementById("current-app-icon");
    if (activeAppObj.img) {
      dot.innerHTML = `<img src="${activeAppObj.img}" alt="" width="18" height="18">`;
    } else {
      dot.innerHTML = `<span style="color:#0a1551">${ui.gridAll.replace('width="18" height="18"', 'width="16" height="16"')}</span>`;
    }
    renderAppSwitcherMenu(state);

    // Auth buttons in header (always includes clickable Account Avatar menu!)
    const rightSlot = document.getElementById("header-auth-slot");
    let accProfile = null;
    try { accProfile = JSON.parse(localStorage.getItem("jf_account_profile_v1") || "null"); } catch {}
    const activeUser = state.user || null;

    function openAccountQuickMenu(anchorEl) {
      let menu = document.getElementById("jf-account-quick-menu");
      if (!menu) {
        menu = document.createElement("div");
        menu.id = "jf-account-quick-menu";
        menu.className = "jf-account-menu";
        document.body.appendChild(menu);
      }
      const dispName = (activeUser && activeUser.name) || (accProfile && accProfile.name) || "Guest User";
      const dispEmail = (activeUser && activeUser.email) || (accProfile && accProfile.email) || "Click Account to configure";
      menu.innerHTML = `
        <div class="jf-acct-head">
          <strong>${esc(dispName)}</strong>
          <span>${esc(dispEmail)}</span>
        </div>
        <a href="account.html#profile" class="jf-acct-item" style="font-weight:700">Edit My Profile</a>
        <div style="height:1px;background:var(--ee-border);margin:6px 4px"></div>
        <a href="account.html#users" class="jf-acct-item">Users &amp; Roles</a>
        <a href="account.html#settings" class="jf-acct-item">Settings</a>
        <a href="account.html#security" class="jf-acct-item">Security</a>
        <a href="account.html#history" class="jf-acct-item">History</a>
        <a href="account.html#usage" class="jf-acct-item">Usage</a>
        <div style="height:1px;background:var(--ee-border);margin:6px 4px"></div>
        <a href="builder.html" class="jf-acct-item">Open Form Builder</a>
        ${activeUser ? `<button type="button" class="jf-acct-item is-danger" id="acct-menu-logout">Log Out</button>` : `<button type="button" class="jf-acct-item" id="acct-menu-login">Login / Switch Account</button>`}
      `;
      const rect = anchorEl.getBoundingClientRect();
      menu.style.top = `${rect.bottom + 8}px`;
      menu.style.right = `${Math.max(12, window.innerWidth - rect.right)}px`;
      menu.classList.toggle("is-open");

      const outBtn = menu.querySelector("#acct-menu-logout");
      if (outBtn) outBtn.onclick = () => {
        menu.classList.remove("is-open");
        if (Store.apiFetch) Store.apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        try { sessionStorage.removeItem("jf_auth_token"); } catch {}
        if (Store.clearAuth) Store.clearAuth();
        else Store.update({ user: null });
        showToast("Signed out of workspace");
        applyAuthGate(false);
      };
      const inBtn = menu.querySelector("#acct-menu-login");
      if (inBtn) inBtn.onclick = () => {
        menu.classList.remove("is-open");
        openAuthModal("login");
      };
    }

    if (activeUser) {
      const initial = activeUser.name.trim().slice(0, 1).toUpperCase();
      const avImg = accProfile && accProfile.avatarData ? `<img src="${accProfile.avatarData}" alt="${esc(activeUser.name)}">` : esc(initial);
      rightSlot.innerHTML = `
        <button type="button" class="jf-header-avatar-btn" id="user-account-btn" title="${esc(activeUser.name)} — Account Settings">${avImg}</button>
      `;
      document.getElementById("user-account-btn").onclick = (e) => {
        e.stopPropagation();
        openAccountQuickMenu(e.currentTarget);
      };
    } else {
      rightSlot.innerHTML = `
        <button type="button" class="jfRHeader-loginBtn" id="btn-login" data-testid="login-button">Login</button>
        <button type="button" class="jfRHeader-signupBtn" id="btn-signup" data-testid="signup-button">Sign Up for Free</button>
      `;
      document.getElementById("btn-login").onclick = () => openAuthModal("login");
      document.getElementById("btn-signup").onclick = () => openAuthModal("signup");
    }

    // Sidebar
    renderSidebar(state);

    // Toolbar
    renderToolbar(state);

    // Main Workspace Content
    renderMainContent(state);
  }

  /* ------------------------------------------------------------------------
     RENDER APP SWITCHER DROPDOWN
     ------------------------------------------------------------------------ */
  function renderAppSwitcherMenu(state) {
    const menu = document.getElementById("dropdown-appPicker");
    const itemsHtml = appSwitcher.map((a) => `
      <button type="button" class="appPicker-item ${state.activeApp === a.id ? "is-active" : ""}" data-app-id="${a.id}">
        ${a.img
          ? `<img src="${a.img}" alt="">`
          : `<span class="appPicker-badge" style="background:${a.badgeColor}">${ui.gridAll.replace('width="18" height="18"', 'width="14" height="14"')}</span>`}
        <span>${esc(a.label)}</span>
      </button>
    `).join("");

    const teamsHtml = state.teams.length
      ? state.teams.map((t) => `
          <button type="button" class="appPicker-item" data-team-jump="${t.id}">
            <span class="appPicker-badge" style="background:#ebedfa;color:#0a1551">${esc(t.emoji)}</span>
            <span>${esc(t.name)}</span>
          </button>`).join("")
      : `<div class="appPicker-teams-empty">You don't have any teams yet. Create your first team and start collaborating with your colleagues.</div>`;

    menu.innerHTML = `
      <div class="appPicker-grid">${itemsHtml}</div>
      <div class="appPicker-divider"></div>
      <div class="appPicker-teams-title">MY TEAMS</div>
      ${teamsHtml}
      <button type="button" class="appPicker-createTeamBtn" id="picker-create-team">+ CREATE A TEAM</button>
    `;

    menu.querySelectorAll("[data-app-id]").forEach((btn) => {
      btn.onclick = () => navigateToApp(btn.dataset.appId);
    });
    menu.querySelectorAll("[data-team-jump]").forEach((btn) => {
      btn.onclick = () => {
        Store.update({ activeFolder: btn.dataset.teamJump, activeApp: "all" });
        closeAllDropdowns();
      };
    });
    menu.querySelector("#picker-create-team").onclick = () => {
      closeAllDropdowns();
      openTeamModal();
    };
  }

  /* ------------------------------------------------------------------------
     RENDER MEGA-MENUS (Templates, Integrations, Products, Support)
     ------------------------------------------------------------------------ */
  function renderMegaMenus() {
    // Templates
    document.getElementById("dropdown-templates").innerHTML = `
      <div class="mega-heading">
        <span>TEMPLATES</span>
        <button type="button" id="mega-browse-all-tpl">Browse all templates →</button>
      </div>
      <div class="mega-templates-grid">
        ${templatesMenu.map((t) => `
          <button type="button" class="mega-template-card" data-tpl-type="${t.type}">
            <img src="${t.img}" alt="${esc(t.name)}" loading="lazy">
            <strong>${esc(t.name)}</strong>
            <span>${esc(t.desc)}</span>
          </button>`).join("")}
      </div>
    `;
    document.getElementById("dropdown-templates").querySelectorAll("[data-tpl-type]").forEach((b) => {
      b.onclick = () => { closeAllDropdowns(); openTemplateGallery(b.dataset.tplType); };
    });
    document.getElementById("mega-browse-all-tpl").onclick = () => { closeAllDropdowns(); openTemplateGallery("all"); };

    // Integrations & Support mega-menus removed per dashboard requirement
    const intDrop = document.getElementById("dropdown-integrations");
    if (intDrop) renderIntegrationsMega();

    // Products
    document.getElementById("dropdown-products").innerHTML = `
      <div class="mega-products-layout">
        <div>
          <div class="mega-heading"><span>PRODUCTS</span></div>
          <div class="mega-products-grid">
            ${productsMenu.map((p) => `
              <button type="button" class="mega-product-item" data-prod-create="${p.create}">
                <img src="${p.img}" alt="">
                <div><strong>${esc(p.name)}</strong><span>${esc(p.desc)}</span></div>
              </button>`).join("")}
          </div>
        </div>
        <div class="mega-products-side">
          <div>
            <div class="mega-heading"><span>AI PRODUCTS</span></div>
            ${aiProductsMenu.map((ai) => `
              <button type="button" class="mega-side-link w-full" data-prod-create="${ai.create}" style="width:100%">
                <img src="${ai.img}" alt=""><span>${esc(ai.name)}</span>
              </button>`).join("")}
          </div>
          <div>
            <div class="mega-heading"><span>FEATURES</span></div>
            <div class="mega-features-chips">
              ${featuresMenu.map((f) => `<button type="button" data-feature-name="${esc(f)}">${esc(f)}</button>`).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
    const prodDrop = document.getElementById("dropdown-products");
    prodDrop.querySelectorAll("[data-prod-create]").forEach((b) => {
      b.onclick = () => {
        closeAllDropdowns();
        if (b.dataset.prodCreate === "pricing") openPricingModal();
        else openCreateModal(b.dataset.prodCreate);
      };
    });
    prodDrop.querySelectorAll("[data-feature-name]").forEach((b) => {
      b.onclick = () => {
        closeAllDropdowns();
        showToast(`${b.dataset.featureName} is ready in your Chennai Techs Form Workspace`);
      };
    });

    // Support menu removed per dashboard requirement
    const suppDrop = document.getElementById("dropdown-support");
    if (suppDrop) {
      suppDrop.querySelectorAll("[data-supp-msg]").forEach((b) => {
        b.onclick = () => { closeAllDropdowns(); showToast(b.dataset.suppMsg); };
      });
      suppDrop.querySelectorAll("[data-supp-podo]").forEach((b) => {
        b.onclick = () => { closeAllDropdowns(); openPodoDrawer(); };
      });
      suppDrop.querySelectorAll("[data-supp-pricing]").forEach((b) => {
        b.onclick = () => { closeAllDropdowns(); openPricingModal(); };
      });
    }
  }

  function renderIntegrationsMega() {
    const filtered = activeIntCat === "Featured Integrations"
      ? integrationsMenu
      : integrationsMenu.filter((i) => i.cat === activeIntCat);

    const drop = document.getElementById("dropdown-integrations");
    drop.innerHTML = `
      <div class="mega-integrations-layout">
        <div class="mega-int-cats">
          <div class="mega-heading"><span>BROWSE</span></div>
          ${integrationCats.map((cat) => `
            <button type="button" class="mega-int-catBtn ${cat === activeIntCat ? "is-active" : ""}" data-int-cat="${esc(cat)}">${esc(cat)}</button>
          `).join("")}
          <button type="button" class="mega-int-catBtn" style="color:var(--jfv-blue-500);margin-top:6px" id="mega-see-all-int">See 200+ integrations →</button>
        </div>
        <div>
          <div class="mega-heading"><span>${esc(activeIntCat.toUpperCase())}</span></div>
          <div class="mega-int-grid">
            ${filtered.map((it) => `
              <button type="button" class="mega-int-item" data-int-name="${esc(it.name)}">
                <img src="${it.img}" alt="">
                <div><strong>${esc(it.name)}</strong><span>${esc(it.desc)}</span></div>
              </button>`).join("")}
          </div>
          <div class="mega-platforms-bar">
            <span style="font-size:11px;font-weight:700;letter-spacing:0.6px;color:var(--jfv-navy-300)">PLATFORMS</span>
            ${platforms.map((pl) => `
              <button type="button" class="mega-platform-pill">
                <img src="${pl.img}" alt=""><span>${esc(pl.name)}</span>
              </button>`).join("")}
          </div>
        </div>
      </div>
    `;
    drop.querySelectorAll("[data-int-cat]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        activeIntCat = b.dataset.intCat;
        renderIntegrationsMega();
      };
    });
    drop.querySelectorAll("[data-int-name]").forEach((b) => {
      b.onclick = () => { closeAllDropdowns(); showToast(`${b.dataset.intName} integration selected — create a form to connect it!`); };
    });
    drop.querySelector("#mega-see-all-int").onclick = () => {
      activeIntCat = "Featured Integrations";
      renderIntegrationsMega();
    };
  }

  /* ------------------------------------------------------------------------
     RENDER SIDEBAR
     ------------------------------------------------------------------------ */
  function renderSidebar(state) {
    const activeCount = state.assets.filter((a) => !a.trashed && !a.archived).length;
    const favCount = state.assets.filter((a) => a.starred && !a.trashed && !a.archived).length;
    const archCount = state.assets.filter((a) => a.archived && !a.trashed).length;
    const trashCount = state.assets.filter((a) => a.trashed).length;

    const container = document.getElementById("sidebar-nav-content");
    container.innerHTML = `
      <div class="sidebar-section">
        <div class="sidebar-section-header">
          <button type="button" class="sidebar-section-toggle" id="toggle-my-ws">
            <span>My Workspace</span>
          </button>
          <button type="button" class="sidebar-section-more" id="my-ws-more" aria-label="My Workspace options">${ui.moreVertical}</button>
        </div>
        ${state.sidebarMyOpen ? `
          <div class="sidebar-list">
            <button type="button" class="sidebar-item ${state.activeFolder === "all" ? "is-selected" : ""}" data-folder="all">
              <span class="sidebar-item-icon">${ui.gridAll}</span>
              <span class="sidebar-item-label">All</span>
              ${activeCount ? `<span class="sidebar-item-count">${activeCount}</span>` : ""}
            </button>
            ${state.labels.map((lbl) => {
              const cnt = state.assets.filter((a) => !a.trashed && !a.archived && (a.labelIds || []).includes(lbl.id)).length;
              return `
                <button type="button" class="sidebar-item ${state.activeFolder === lbl.id ? "is-selected" : ""}" data-folder="${lbl.id}">
                  <span class="sidebar-item-icon"><span class="sidebar-label-dot" style="background:${lbl.color}"></span></span>
                  <span class="sidebar-item-label">${esc(lbl.name)}</span>
                  ${cnt ? `<span class="sidebar-item-count">${cnt}</span>` : ""}
                  <span class="sidebar-item-delete" data-del-label="${lbl.id}" title="Delete label">${ui.close}</span>
                </button>`;
            }).join("")}
            <button type="button" class="sidebar-item sidebar-item-muted" id="btn-add-label">
              <span class="sidebar-item-icon">${ui.plusCircle}</span>
              <span class="sidebar-item-label">Add Label</span>
            </button>
          </div>
        ` : ""}
      </div>

      <div class="sidebar-section">
        <div class="sidebar-section-header">
          <button type="button" class="sidebar-section-toggle" id="toggle-teams-ws">
            <span>Team Workspaces</span>
          </button>
          <button type="button" class="sidebar-section-more" id="teams-ws-more" aria-label="Team options">${ui.moreVertical}</button>
        </div>
        ${state.sidebarTeamsOpen ? `
          <div class="sidebar-list">
            ${state.teams.map((tm) => {
              const cnt = state.assets.filter((a) => !a.trashed && !a.archived && a.teamId === tm.id).length;
              return `
                <button type="button" class="sidebar-item ${state.activeFolder === tm.id ? "is-selected" : ""}" data-folder="${tm.id}">
                  <span class="sidebar-item-icon" style="font-size:15px">${esc(tm.emoji)}</span>
                  <span class="sidebar-item-label">${esc(tm.name)}</span>
                  ${cnt ? `<span class="sidebar-item-count">${cnt}</span>` : ""}
                </button>`;
            }).join("")}
            <button type="button" class="sidebar-item sidebar-item-muted" id="btn-create-team">
              <span class="sidebar-item-icon">${ui.plusCircle}</span>
              <span class="sidebar-item-label">Create team</span>
            </button>
          </div>
        ` : ""}
      </div>

      <div class="sidebar-divider"></div>

      <div class="sidebar-system">
        <button type="button" class="sidebar-item ${state.activeFolder === "favorites" ? "is-selected" : ""}" data-folder="favorites">
          <span class="sidebar-item-icon">${ui.star}</span>
          <span class="sidebar-item-label">Favorites</span>
          ${favCount ? `<span class="sidebar-item-count">${favCount}</span>` : ""}
        </button>
        <button type="button" class="sidebar-item ${state.activeFolder === "archive" ? "is-selected" : ""}" data-folder="archive">
          <span class="sidebar-item-icon">${ui.archive}</span>
          <span class="sidebar-item-label">Archive</span>
          ${archCount ? `<span class="sidebar-item-count">${archCount}</span>` : ""}
        </button>
        <button type="button" class="sidebar-item ${state.activeFolder === "trash" ? "is-selected" : ""}" data-folder="trash">
          <span class="sidebar-item-icon">${ui.trash}</span>
          <span class="sidebar-item-label">Trash</span>
          ${trashCount ? `<span class="sidebar-item-count">${trashCount}</span>` : ""}
        </button>
      </div>
    `;

    // Bind sidebar events (guarded for collapsed sections)
    const toggleMy = container.querySelector("#toggle-my-ws");
    const toggleTeams = container.querySelector("#toggle-teams-ws");
    const myMore = container.querySelector("#my-ws-more");
    const teamsMore = container.querySelector("#teams-ws-more");
    const addLabelBtn = container.querySelector("#btn-add-label");
    const createTeamBtn = container.querySelector("#btn-create-team");

    if (toggleMy) toggleMy.onclick = () => Store.update({ sidebarMyOpen: !state.sidebarMyOpen });
    if (toggleTeams) toggleTeams.onclick = () => Store.update({ sidebarTeamsOpen: !state.sidebarTeamsOpen });
    if (myMore) myMore.onclick = openLabelModal;
    if (teamsMore) teamsMore.onclick = openTeamModal;
    if (addLabelBtn) addLabelBtn.onclick = openLabelModal;
    if (createTeamBtn) createTeamBtn.onclick = openTeamModal;

    container.querySelectorAll("[data-folder]").forEach((btn) => {
      btn.onclick = (e) => {
        if (e.target.closest("[data-del-label]")) return;
        Store.update({ activeFolder: btn.dataset.folder, selectedIds: [] });
        closeMobileSidebar();
      };
    });
    container.querySelectorAll("[data-del-label]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (!Store.isAdmin()) { showToast("Only Administrators can delete labels"); return; }
        Store.deleteLabel(btn.dataset.delLabel);
        showToast("Label removed");
      };
    });
  }

  /* ------------------------------------------------------------------------
     RENDER TOOLBAR
     ------------------------------------------------------------------------ */
  function renderFilterPopover() {
    const pop = document.getElementById("filter-popover");
    const state = Store.get();
    pop.innerHTML = `
      <div class="popover-heading">Asset Types</div>
      ${allProducts.map((p) => `
        <label class="popover-check">
          <input type="checkbox" value="${p.id}" ${state.filterTypes.includes(p.id) ? "checked" : ""}>
          <span class="popover-dot" style="background:${p.color}"></span>
          <span>${esc(p.name)}</span>
        </label>
      `).join("")}
      <div class="popover-footer">
        <button type="button" class="popover-clear-btn" id="filter-clear-btn">Clear filters</button>
      </div>
    `;
    pop.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.onchange = () => {
        const cur = new Set(Store.get().filterTypes);
        if (cb.checked) cur.add(cb.value);
        else cur.delete(cb.value);
        Store.update({ filterTypes: [...cur] });
      };
    });
    pop.querySelector("#filter-clear-btn").onclick = () => {
      Store.update({ filterTypes: [] });
      renderFilterPopover();
    };
  }

  function renderToolbar(state) {
    // Filter badge
    const filterBtn = document.getElementById("btn-filter");
    const count = state.filterTypes.length;
    filterBtn.classList.toggle("has-active", count > 0);
    filterBtn.innerHTML = `${ui.filter}<span>Filter</span>${count ? `<span class="filter-badge-count">${count}</span>` : ""}${ui.chevronDown}`;

    // Sort label
    const sortLabels = {
      last_activity: "Last Activity",
      title_asc: "Title (A–Z)",
      title_desc: "Title (Z–A)",
      created_desc: "Creation Date",
      submissions_desc: "Submissions"
    };
    const sortBtn = document.getElementById("btn-sort");
    sortBtn.innerHTML = `${ui.sort}<span>${sortLabels[state.sortBy] || "Last Activity"}</span>${ui.chevronDown}`;

    document.querySelectorAll("#sort-popover .popover-option").forEach((opt) => {
      opt.classList.toggle("is-active", opt.dataset.sort === state.sortBy);
    });

    // Search clear icon
    document.getElementById("search-clear-btn").classList.toggle("is-visible", state.searchQuery.length > 0);

    // View mode buttons
    document.getElementById("view-list-btn").classList.toggle("is-active", state.viewMode === "list");
    document.getElementById("view-grid-btn").classList.toggle("is-active", state.viewMode === "grid");

    // Bulk bar
    const bulkSlot = document.getElementById("bulk-actions-slot");
    if (state.selectedIds.length > 0) {
      const n = state.selectedIds.length;
      bulkSlot.innerHTML = `
        <div class="bulk-bar">
          <span>${n} selected</span>
          <button type="button" class="bulk-action-btn" id="bulk-star">Favorite</button>
          <button type="button" class="bulk-action-btn" id="bulk-archive">Archive</button>
          <button type="button" class="bulk-action-btn is-danger" id="bulk-trash">${state.activeFolder === "trash" ? "Delete Forever" : "Move to Trash"}</button>
          <button type="button" class="bulk-action-btn" id="bulk-clear">Cancel</button>
        </div>
      `;
      bulkSlot.querySelector("#bulk-star").onclick = () => {
        state.selectedIds.forEach((id) => Store.updateAsset(id, { starred: true }));
        Store.update({ selectedIds: [] });
        showToast(`${n} item(s) added to Favorites`);
      };
      bulkSlot.querySelector("#bulk-archive").onclick = () => {
        state.selectedIds.forEach((id) => Store.updateAsset(id, { archived: true }));
        Store.update({ selectedIds: [] });
        showToast(`${n} item(s) archived`);
      };
      bulkSlot.querySelector("#bulk-trash").onclick = () => {
        if (state.activeFolder === "trash") {
          if (!Store.isAdmin()) { showToast("Only Administrators can clear Trash permanently"); return; }
          state.selectedIds.forEach((id) => Store.deleteForever(id));
          showToast(`${n} item(s) permanently deleted`);
        } else {
          // Always move to Trash first (never direct permanent delete)
          state.selectedIds.forEach((id) => Store.updateAsset(id, { trashed: true }));
          Store.update({ selectedIds: [] });
          showToast(`${n} item(s) moved to Trash`);
        }
      };
      bulkSlot.querySelector("#bulk-clear").onclick = () => Store.update({ selectedIds: [] });
    } else {
      bulkSlot.innerHTML = "";
    }
  }

  /* ------------------------------------------------------------------------
     RENDER MAIN WORKSPACE (Empty State OR Populated Assets List/Grid)
     ------------------------------------------------------------------------ */
  function getCurrentFolderHeading(state) {
    if (state.activeFolder === "favorites") return "Favorites";
    if (state.activeFolder === "archive") return "Archive";
    if (state.activeFolder === "trash") return "Trash";
    if (state.activeFolder.startsWith("lbl_")) {
      const l = state.labels.find((x) => x.id === state.activeFolder);
      return l ? l.name : "Label";
    }
    if (state.activeFolder.startsWith("tm_")) {
      const t = state.teams.find((x) => x.id === state.activeFolder);
      return t ? `${t.emoji} ${t.name}` : "Team Workspace";
    }
    const appObj = appSwitcher.find((a) => a.id === state.activeApp);
    return appObj ? appObj.label : "My Workspace";
  }

  function renderMainContent(state) {
    const emptyView = document.getElementById("workspace-empty-view");
    const listView = document.getElementById("workspace-assets-view");
    const items = Store.getFilteredAssets();
    const hasSearchOrFilter = state.searchQuery.trim() !== "" || state.filterTypes.length > 0;
    const isSpecialFolder = ["favorites", "archive", "trash"].includes(state.activeFolder) ||
                            state.activeFolder.startsWith("lbl_") || state.activeFolder.startsWith("tm_");

    // Show exact reference Empty State whenever workspace has no assets for this view (and no active search/filter)
    if (items.length === 0 && !hasSearchOrFilter && !isSpecialFolder) {
      emptyView.style.display = "flex";
      listView.style.display = "none";
      return;
    }

    emptyView.style.display = "none";
    listView.style.display = "block";

    const heading = getCurrentFolderHeading(state);
    if (items.length === 0) {
      listView.innerHTML = `
        <div class="workspace-assets-wrap">
          <div class="workspace-view-header">
            <div class="workspace-view-title">
              <h1>${esc(heading)}</h1>
              <span class="workspace-view-count">0 items</span>
            </div>
          </div>
          <div class="workspace-no-results">
            <span style="width:68px;height:68px;display:inline-block">${emptyEmblem}</span>
            <h3>${hasSearchOrFilter ? "No matching items found" : `No items in ${esc(heading)} yet`}</h3>
            <p>${hasSearchOrFilter ? "Try adjusting your search or filter criteria." : "Create an asset or organize existing items here."}</p>
            ${hasSearchOrFilter
              ? `<button type="button" class="btn-outline" id="btn-reset-filters">Clear search &amp; filters</button>`
              : `<button type="button" class="btn-orange folder-empty-cta" id="btn-empty-create">+ CREATE</button>`}
          </div>
        </div>
      `;
      const resetBtn = listView.querySelector("#btn-reset-filters");
      if (resetBtn) resetBtn.onclick = () => {
        document.getElementById("workspace-search-input").value = "";
        Store.update({ searchQuery: "", filterTypes: [] });
        renderFilterPopover();
      };
      const createBtn = listView.querySelector("#btn-empty-create");
      if (createBtn) createBtn.onclick = () => openCreateModal("form");
      return;
    }

    // Build List or Grid markup
    const rowsHtml = state.viewMode === "grid"
      ? `<div class="asset-grid">${items.map((a) => renderAssetCard(a, state)).join("")}</div>`
      : `<div class="asset-list">${items.map((a) => renderAssetRow(a, state)).join("")}</div>`;

    listView.innerHTML = `
      <div class="workspace-assets-wrap">
        <div class="workspace-view-header">
          <div class="workspace-view-title">
            <h1>${esc(heading)}</h1>
            <span class="workspace-view-count">${items.length} ${items.length === 1 ? "item" : "items"}</span>
          </div>
          ${state.activeFolder === "trash"
            ? (Store.isAdmin() ? `<button type="button" class="btn-outline" style="height:36px;padding:0 14px;font-size:13px;border-color:#ef4444;color:#ef4444" id="view-empty-trash">Empty Trash (Admin)</button>` : `<span style="font-size:12px;color:var(--ee-text-muted)">Only Admin can clear Trash</span>`)
            : `<button type="button" class="btn-orange" style="height:36px;padding:0 14px;font-size:13px" id="view-quick-create">+ Create New</button>`}
        </div>
        ${rowsHtml}
      </div>
    `;

    const quickCreateBtn = listView.querySelector("#view-quick-create");
    if (quickCreateBtn) quickCreateBtn.onclick = openProductPicker;
    const emptyTrashBtn = listView.querySelector("#view-empty-trash");
    if (emptyTrashBtn) emptyTrashBtn.onclick = () => {
      if (!Store.isAdmin()) { showToast("Only Administrators can clear Trash"); return; }
      const trashedIds = Store.get().assets.filter((a) => a.trashed).map((a) => a.id);
      trashedIds.forEach((id) => Store.deleteForever(id));
      showToast(`Cleared ${trashedIds.length} item(s) from Trash`);
    };
    bindAssetItemEvents(listView);
  }

  function renderAssetRow(a, state) {
    const prod = findProduct(a.type);
    const checked = state.selectedIds.includes(a.id);
    const tags = (a.labelIds || []).map((lid) => {
      const l = state.labels.find((x) => x.id === lid);
      return l ? `<span class="asset-label-tag"><span class="sidebar-label-dot" style="background:${l.color};width:7px;height:7px"></span>${esc(l.name)}</span>` : "";
    }).join("");

    return `
      <div class="asset-row ${checked ? "is-selected" : ""}" data-asset-id="${a.id}">
        <input type="checkbox" class="asset-checkbox" data-check-id="${a.id}" ${checked ? "checked" : ""} aria-label="Select ${esc(a.title)}">
        <button type="button" class="asset-star-btn ${a.starred ? "is-starred" : ""}" data-star-id="${a.id}" title="${a.starred ? "Remove from Favorites" : "Add to Favorites"}">${ui.star}</button>
        <div class="asset-type-icon" style="background:${prod.color}">${prodSvgs[a.type] || prodSvgs.form}</div>
        <div class="asset-info" data-open-id="${a.id}">
          <div class="asset-title-line">
            <span class="asset-title">${esc(a.title)}</span>
            <span class="asset-type-pill">${esc(prod.shortName)}</span>
            ${tags}
          </div>
          <div class="asset-meta">
            <span>${a.submissions} ${a.submissions === 1 ? "submission" : "submissions"}</span>
            <span>•</span>
            <span>Updated ${formatRelative(a.updatedAt)}</span>
            ${a.description ? `<span>•</span><span style="max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(a.description)}</span>` : ""}
          </div>
        </div>
        <div class="asset-row-actions">
          ${a.trashed
            ? `<button type="button" class="asset-btn-open" data-restore-id="${a.id}">${ui.restore} Restore</button>
               <button type="button" class="asset-icon-btn is-danger" data-delete-forever="${a.id}" title="Delete permanently">${ui.trash}</button>`
            : `<button type="button" class="asset-btn-open" data-open-id="${a.id}">Open</button>
               <button type="button" class="asset-icon-btn" data-dup-id="${a.id}" title="Duplicate">${ui.copy}</button>
               <button type="button" class="asset-icon-btn" data-arch-id="${a.id}" title="${a.archived ? "Unarchive" : "Archive"}">${ui.archive}</button>
               <button type="button" class="asset-icon-btn is-danger" data-trash-id="${a.id}" title="Move to Trash">${ui.trash}</button>`}
        </div>
      </div>
    `;
  }

  function renderAssetCard(a, state) {
    const prod = findProduct(a.type);
    const checked = state.selectedIds.includes(a.id);
    return `
      <div class="asset-card ${checked ? "is-selected" : ""}" data-asset-id="${a.id}">
        <div class="asset-card-top">
          <div class="asset-type-icon" style="background:${prod.color}">${prodSvgs[a.type] || prodSvgs.form}</div>
          <div style="display:flex;align-items:center;gap:4px">
            <button type="button" class="asset-star-btn ${a.starred ? "is-starred" : ""}" data-star-id="${a.id}">${ui.star}</button>
            <input type="checkbox" class="asset-checkbox" data-check-id="${a.id}" ${checked ? "checked" : ""}>
          </div>
        </div>
        <div class="asset-info" data-open-id="${a.id}">
          <div class="asset-title">${esc(a.title)}</div>
          <div class="asset-meta" style="margin-top:6px">
            <span class="asset-type-pill">${esc(prod.shortName)}</span>
            <span>${a.submissions} submissions</span>
          </div>
          <div style="font-size:12px;color:var(--jfv-navy-300);margin-top:6px">Updated ${formatRelative(a.updatedAt)}</div>
        </div>
        <div class="asset-card-actions">
          ${a.trashed
            ? `<button type="button" class="asset-btn-open" data-restore-id="${a.id}">Restore</button>
               <button type="button" class="asset-icon-btn is-danger" data-delete-forever="${a.id}">${ui.trash}</button>`
            : `<button type="button" class="asset-btn-open" data-open-id="${a.id}">Open</button>
               <div style="display:flex;gap:4px">
                 <button type="button" class="asset-icon-btn" data-dup-id="${a.id}" title="Duplicate">${ui.copy}</button>
                 <button type="button" class="asset-icon-btn is-danger" data-trash-id="${a.id}" title="Trash">${ui.trash}</button>
               </div>`}
        </div>
      </div>
    `;
  }

  function bindAssetItemEvents(root) {
    root.querySelectorAll("[data-check-id]").forEach((cb) => {
      cb.onchange = () => {
        const set = new Set(Store.get().selectedIds);
        if (cb.checked) set.add(cb.dataset.checkId);
        else set.delete(cb.dataset.checkId);
        Store.update({ selectedIds: [...set] });
      };
    });
    root.querySelectorAll("[data-star-id]").forEach((btn) => {
      btn.onclick = () => {
        const a = Store.get().assets.find((x) => x.id === btn.dataset.starId);
        if (!a) return;
        Store.updateAsset(a.id, { starred: !a.starred });
        showToast(a.starred ? "Added to Favorites" : "Removed from Favorites");
      };
    });
    root.querySelectorAll("[data-dup-id]").forEach((btn) => {
      btn.onclick = () => {
        Store.duplicateAsset(btn.dataset.dupId);
        showToast("Asset duplicated");
      };
    });
    root.querySelectorAll("[data-arch-id]").forEach((btn) => {
      btn.onclick = () => {
        const a = Store.get().assets.find((x) => x.id === btn.dataset.archId);
        if (!a) return;
        Store.updateAsset(a.id, { archived: !a.archived });
        showToast(a.archived ? "Moved to Archive" : "Restored from Archive");
      };
    });
    root.querySelectorAll("[data-trash-id]").forEach((btn) => {
      btn.onclick = () => {
        Store.updateAsset(btn.dataset.trashId, { trashed: true });
        showToast("Moved to Trash (only Admin can permanently delete)");
      };
    });
    root.querySelectorAll("[data-restore-id]").forEach((btn) => {
      btn.onclick = () => {
        Store.updateAsset(btn.dataset.restoreId, { trashed: false, archived: false });
        showToast("Asset restored to My Workspace");
      };
    });
    root.querySelectorAll("[data-delete-forever]").forEach((btn) => {
      btn.onclick = () => {
        if (!Store.isAdmin()) { showToast("Only Administrators can delete items"); return; }
        Store.deleteForever(btn.dataset.deleteForever);
        showToast("Asset permanently deleted");
      };
    });
    root.querySelectorAll("[data-open-id]").forEach((el) => {
      el.onclick = () => {
        const a = Store.get().assets.find((x) => x.id === el.dataset.openId);
        if (a && a.type === "form") {
          window.location.href = `builder.html?id=${encodeURIComponent(a.id)}`;
        } else {
          openAssetPreviewModal(el.dataset.openId);
        }
      };
    });
  }

  /* ------------------------------------------------------------------------
     EMPTY STATE: Starting-Point Cards & Clickable Emblem
     ------------------------------------------------------------------------ */
  function renderEmptyStateCards() {
    // Inject the 6 starting point cards & orbiting badges
    const cardsGrid = document.getElementById("empty-cards-grid");
    const orbitHost = document.getElementById("empty-orbit-icons");
    cardsGrid.innerHTML = products.map((p) => `
      <button type="button" class="workspace-empty-card" data-product="${p.id}"
              style="--product-color:${p.color};--product-label-color:${p.labelColor}">
        <span class="workspace-empty-card-icon">${prodSvgs[p.id]}</span>
        <span class="workspace-empty-card-text">
          <span class="workspace-empty-card-name">${esc(p.name)}</span>
          <span class="workspace-empty-card-description">${esc(p.desc)}</span>
        </span>
        <span class="workspace-empty-card-chevron">${ui.chevronRight}</span>
      </button>
    `).join("");

    orbitHost.innerHTML = products.map((p) => `
      <button type="button" class="workspace-float-icon" data-product="${p.id}" title="Create ${esc(p.name)}">
        ${prodSvgs[p.id]}
      </button>
    `).join("");

    document.querySelectorAll(".workspace-empty-card, .workspace-float-icon").forEach((btn) => {
      btn.onclick = () => openCreateModal(btn.dataset.product);
    });
  }

  function bindEmptyEmblemClick() {
    const hit = document.getElementById("workspace-podo-hit");
    if (hit) hit.onclick = openPodoDrawer;
  }

  /* ------------------------------------------------------------------------
     HERO MODAL: "Describe your form" AI Creation Modal
     ------------------------------------------------------------------------ */
  function openCreateModal(productId = "form") {
    currentModalProductId = productId;
    const p = findProduct(productId);
    const backdrop = document.getElementById("modal-backdrop");
    const state = Store.get();

    backdrop.innerHTML = `
      <div class="tsm-wrapper" role="dialog" aria-modal="true" aria-label="${esc(p.modalTitle)}">
        <div class="templateSuggestionModal" data-theme="${esc(p.id)}">
          <button type="button" class="modal-close-btn" id="tsm-close" aria-label="Close">${ui.close}</button>

          <div class="tsm-ai-section">
            <div class="tsm-title-row" style="justify-content:center;padding-left:0;margin-bottom:18px;gap:14px;align-items:center">
              <span style="width:52px;height:52px;border-radius:16px;background:linear-gradient(135deg,#0b2a6f,#1d4ed8,#60a5fa);color:#fff;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,0.35),0 8px 22px rgba(29,78,216,0.4);flex-shrink:0">
                ${aiSparkle.replace('aria-hidden="true"', 'width="26" height="26" aria-hidden="true"')}
              </span>
              <div class="tsm-heading-wrap" style="flex:0 1 auto;padding:0;text-align:left;align-items:flex-start">
                <h2>${esc(p.modalTitle || "Describe your form")}</h2>
                <p>${esc(p.modalSubtitle || "Collect the information you need with a custom form")}</p>
              </div>
            </div>

            <div class="glow-wrapper">
              <div class="glow-inner">
                <textarea class="tsm-textarea" id="tsm-prompt-input" placeholder="${esc(p.placeholder || "Create an RSVP form for an event")}" aria-label="Describe what you want to create"></textarea>

                <div class="tsm-url-bar" id="tsm-url-bar">
                  ${ui.link}
                  <input type="url" id="tsm-url-input" placeholder="https://example.com/your-existing-form">
                  <button type="button" id="tsm-url-apply">Attach URL</button>
                </div>

                <div class="tsm-attachment-chip" id="tsm-attachment-chip">
                  <span id="tsm-attachment-name"></span>
                  <button type="button" id="tsm-attachment-clear" aria-label="Remove">${ui.close.replace('width="18" height="18"', 'width="13" height="13"')}</button>
                </div>

                <div class="tsm-actions-row">
                  <div class="tsm-actions-left">
                    <button type="button" class="tsm-pill-btn" id="tsm-upload-btn">${ui.paperclip}<span>Upload</span></button>
                    <input type="file" id="tsm-file-input" hidden accept=".pdf,.doc,.docx,.txt,.png,.jpg,.csv">
                    <button type="button" class="tsm-pill-btn" id="tsm-import-url-btn">${ui.link}<span>Import URL</span></button>
                    <button type="button" class="tsm-pill-btn" id="tsm-excel-btn"><span>Excel Checklist</span></button>
                  </div>
                  <div class="tsm-actions-right">
                    <button type="button" class="tsm-pill-btn tsm-talk-btn" id="tsm-talk-btn">${ui.waveform}<span>Talk</span></button>
                    <button type="button" class="tsm-create-btn" id="tsm-create-btn">${ui.arrowUp}<span>Create</span></button>
                  </div>
                </div>
              </div>
            </div>

            <div class="tsm-chips-row">
              ${(p.prompts || products[0].prompts).map((pr) => `
                <button type="button" class="tsm-chip-btn" data-prompt="${esc(pr.value)}">${esc(pr.label)}</button>
              `).join("")}
            </div>
          </div>

          <div class="tsm-options-grid">
            ${creationOptions.map((opt) => `
              <button type="button" class="tsm-option-card" data-opt-id="${opt.id}">
                <div class="tsm-option-art ${opt.blank ? "tsm-option-art--blank" : ""}">
                  ${opt.blank ? ui.plus : `<img src="${opt.img}" alt="${esc(opt.title)}">`}
                </div>
                <div class="tsm-option-title">${esc(opt.title)}</div>
                <div class="tsm-option-sub">${esc(opt.sub)}</div>
              </button>
            `).join("")}
          </div>
        </div>

        <label class="tsm-dont-show">
          <input type="checkbox" id="tsm-dont-show-cb" ${state.dontShowCreateModal ? "checked" : ""}>
          <span>Don't show this again</span>
        </label>
      </div>
    `;

    backdrop.classList.add("is-open");
    const textarea = backdrop.querySelector("#tsm-prompt-input");
    const fileInput = backdrop.querySelector("#tsm-file-input");
    const attachChip = backdrop.querySelector("#tsm-attachment-chip");
    const attachName = backdrop.querySelector("#tsm-attachment-name");
    const urlBar = backdrop.querySelector("#tsm-url-bar");
    const talkBtn = backdrop.querySelector("#tsm-talk-btn");
    let attachedFile = "";
    let listeningTimer = null;

    setTimeout(() => textarea.focus(), 60);

    // Close
    backdrop.querySelector("#tsm-close").onclick = closeModal;
    backdrop.querySelector("#tsm-dont-show-cb").onchange = (e) => {
      Store.update({ dontShowCreateModal: e.target.checked });
    };

    // Suggestion chips fill textarea
    backdrop.querySelectorAll(".tsm-chip-btn").forEach((chip) => {
      chip.onclick = () => {
        textarea.value = chip.dataset.prompt;
        textarea.focus();
      };
    });

    // Upload file
    const excelBtn = backdrop.querySelector("#tsm-excel-btn");
    if (excelBtn) excelBtn.onclick = () => { if (window.ExcelChecklist) window.ExcelChecklist.openModal(); };
    backdrop.querySelector("#tsm-upload-btn").onclick = () => fileInput.click();
    fileInput.onchange = () => {
      if (fileInput.files && fileInput.files[0]) {
        attachedFile = fileInput.files[0].name;
        attachName.textContent = "Attached: " + attachedFile;
        attachChip.classList.add("is-open");
        if (!textarea.value.trim()) {
          textarea.value = `Convert "${attachedFile}" into a clean online ${p.shortName.toLowerCase()}.`;
        }
      }
    };
    backdrop.querySelector("#tsm-attachment-clear").onclick = () => {
      attachedFile = "";
      fileInput.value = "";
      attachChip.classList.remove("is-open");
    };

    // Import URL
    backdrop.querySelector("#tsm-import-url-btn").onclick = () => {
      urlBar.classList.toggle("is-open");
      if (urlBar.classList.contains("is-open")) backdrop.querySelector("#tsm-url-input").focus();
    };
    backdrop.querySelector("#tsm-url-apply").onclick = () => {
      const u = backdrop.querySelector("#tsm-url-input").value.trim();
      if (!u) return;
      attachName.textContent = "Source URL: " + u;
      attachChip.classList.add("is-open");
      urlBar.classList.remove("is-open");
      textarea.value = `Import and recreate a ${p.shortName.toLowerCase()} based on ${u}`;
    };

    // Talk voice simulation
    talkBtn.onclick = () => {
      if (talkBtn.classList.contains("is-listening")) {
        clearTimeout(listeningTimer);
        talkBtn.classList.remove("is-listening");
        talkBtn.querySelector("span").textContent = "Talk";
        return;
      }
      talkBtn.classList.add("is-listening");
      talkBtn.querySelector("span").textContent = "Listening…";
      listeningTimer = setTimeout(() => {
        talkBtn.classList.remove("is-listening");
        talkBtn.querySelector("span").textContent = "Talk";
        textarea.value = p.placeholder || "Create an RSVP form for an event";
        showToast("Voice prompt transcribed!");
      }, 2100);
    };

    // Create button (actually creates the asset in workspace and persists to DB before redirecting!)
    backdrop.querySelector("#tsm-create-btn").onclick = async () => {
      const prompt = textarea.value.trim() || p.placeholder || `New ${p.shortName}`;
      const title = deriveTitleFromPrompt(prompt, p);
      const labelId = Store.get().activeFolder.startsWith("lbl_") ? Store.get().activeFolder : null;
      const teamId = Store.get().activeFolder.startsWith("tm_") ? Store.get().activeFolder : null;
      const created = Store.addAsset({
        title,
        type: p.id,
        description: prompt,
        fields: p.sampleFields,
        labelId,
        teamId
      });
      closeModal();
      showToast(`Created ${p.shortName}: "${created.title}"`);
      if (created._savePromise) await created._savePromise;
      if (p.id === "form") {
        window.location.href = `builder.html?id=${encodeURIComponent(created.id)}`;
      } else {
        openAssetPreviewModal(created.id);
      }
    };

    // Bottom 5 Option Cards
    backdrop.querySelectorAll(".tsm-option-card").forEach((card) => {
      card.onclick = async () => {
        const oid = card.dataset.optId;
        if (oid === "scratch") {
          const created = Store.addAsset({
            title: `Untitled ${p.shortName}`,
            type: p.id,
            description: "Created from scratch",
            fields: p.sampleFields
          });
          closeModal();
          if (created._savePromise) await created._savePromise;
          if (p.id === "form") {
            window.location.href = `builder.html?id=${encodeURIComponent(created.id)}`;
          } else {
            showToast(`Created blank ${p.shortName}`);
            openAssetPreviewModal(created.id);
          }
        } else if (oid === "import") {
          urlBar.classList.add("is-open");
          backdrop.querySelector("#tsm-url-input").focus();
        } else if (oid === "pdf") {
          fileInput.click();
        } else if (oid === "sign") {
          openCreateModal("sign");
        } else if (oid === "template") {
          openTemplateGallery(p.id);
        }
      };
    });
  }

  /* ------------------------------------------------------------------------
     SECONDARY MODALS (Product Picker, Templates, Labels, Teams, Connectors, Pricing, Auth, Preview)
     ------------------------------------------------------------------------ */
  function openProductPicker() {
    const backdrop = document.getElementById("modal-backdrop");
    backdrop.innerHTML = `
      <div class="jf-dialog jf-dialog--wide" role="dialog" aria-modal="true">
        <div class="jf-dialog-header">
          <h3>Create a new asset</h3>
          <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
        </div>
        <div class="jf-dialog-body">
          <div class="product-picker-grid">
            ${allProducts.map((p) => `
              <button type="button" class="product-picker-card" data-pick="${p.id}">
                <span class="icon-box" style="background:${p.color}">${prodSvgs[p.id] || prodSvgs.form}</span>
                <div><strong>${esc(p.name)}</strong><span>${esc(p.desc)}</span></div>
              </button>`).join("")}
          </div>
        </div>
      </div>
    `;
    backdrop.classList.add("is-open");
    backdrop.querySelector("#dlg-close").onclick = closeModal;
    backdrop.querySelectorAll("[data-pick]").forEach((b) => {
      b.onclick = () => openCreateModal(b.dataset.pick);
    });
  }

  function openTemplateGallery(filterType = "all") {
    const backdrop = document.getElementById("modal-backdrop");
    const render = (type) => {
      const list = type === "all" ? templateGallery : templateGallery.filter((t) => t.type === type);
      backdrop.innerHTML = `
        <div class="jf-dialog jf-dialog--wide" role="dialog" aria-modal="true">
          <div class="jf-dialog-header">
            <h3>Template Gallery</h3>
            <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
          </div>
          <div class="jf-dialog-body">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              ${["all", "form", "sign", "app", "workflow", "agent", "board", "table"].map((t) => `
                <button type="button" class="btn-outline" style="height:30px;padding:0 12px;font-size:12.5px;${t === type ? "background:#0a1551;color:#fff;border-color:#0a1551" : ""}" data-gf="${t}">
                  ${t === "all" ? "All" : findProduct(t).name}
                </button>`).join("")}
            </div>
            <div class="template-gallery-grid">
              ${(list.length ? list : templateGallery).map((tpl) => `
                <div class="template-gallery-card">
                  <div class="tmpl-thumb"><img src="${tpl.img}" alt="${esc(tpl.title)}"></div>
                  <strong>${esc(tpl.title)}</strong>
                  <p>${esc(tpl.desc)}</p>
                  <button type="button" class="btn-orange" style="height:34px;font-size:13px" data-use-tpl="${tpl.id}">Use Template</button>
                </div>`).join("")}
            </div>
          </div>
        </div>
      `;
      backdrop.querySelector("#dlg-close").onclick = closeModal;
      backdrop.querySelectorAll("[data-gf]").forEach((b) => { b.onclick = () => render(b.dataset.gf); });
      backdrop.querySelectorAll("[data-use-tpl]").forEach((b) => {
        b.onclick = () => {
          const tpl = templateGallery.find((x) => x.id === b.dataset.useTpl);
          if (!tpl) return;
          const created = Store.addAsset({
            title: tpl.title,
            type: tpl.type,
            description: tpl.desc,
            fields: tpl.fields
          });
          closeModal();
          showToast(`Added template "${created.title}" to My Workspace`);
          openAssetPreviewModal(created.id);
        };
      });
    };
    backdrop.classList.add("is-open");
    render(filterType);
  }

  function openLabelModal() {
    let selectedColor = labelColors[0];
    const backdrop = document.getElementById("modal-backdrop");
    backdrop.innerHTML = `
      <div class="jf-dialog" role="dialog" aria-modal="true">
        <div class="jf-dialog-header">
          <h3>Create a New Label</h3>
          <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
        </div>
        <form class="jf-dialog-body" id="label-form">
          <div class="form-field">
            <label for="lbl-name-in">Label Name</label>
            <input type="text" id="lbl-name-in" placeholder="e.g. Marketing, HR, Q1 Events" required maxlength="40">
          </div>
          <div class="form-field">
            <label>Color</label>
            <div class="color-swatches">
              ${labelColors.map((c, i) => `<button type="button" class="color-swatch ${i === 0 ? "is-selected" : ""}" style="background:${c}" data-c="${c}"></button>`).join("")}
            </div>
          </div>
        </form>
        <div class="jf-dialog-footer">
          <button type="button" class="btn-outline" id="dlg-cancel">Cancel</button>
          <button type="submit" form="label-form" class="btn-orange" style="height:36px">Create Label</button>
        </div>
      </div>
    `;
    backdrop.classList.add("is-open");
    setTimeout(() => backdrop.querySelector("#lbl-name-in").focus(), 40);
    backdrop.querySelector("#dlg-close").onclick = closeModal;
    backdrop.querySelector("#dlg-cancel").onclick = closeModal;
    backdrop.querySelectorAll(".color-swatch").forEach((sw) => {
      sw.onclick = () => {
        selectedColor = sw.dataset.c;
        backdrop.querySelectorAll(".color-swatch").forEach((x) => x.classList.remove("is-selected"));
        sw.classList.add("is-selected");
      };
    });
    backdrop.querySelector("#label-form").onsubmit = (e) => {
      e.preventDefault();
      const name = backdrop.querySelector("#lbl-name-in").value.trim();
      if (!name) return;
      const lbl = Store.addLabel(name, selectedColor);
      Store.update({ activeFolder: lbl.id });
      closeModal();
      showToast(`Label "${name}" created`);
    };
  }

  function openTeamModal() {
    const emojis = ["🚀", "💼", "🎨", "📣", "🛠️", "📊", "🤝", "⚡"];
    let selectedEmoji = emojis[0];
    const backdrop = document.getElementById("modal-backdrop");
    backdrop.innerHTML = `
      <div class="jf-dialog" role="dialog" aria-modal="true">
        <div class="jf-dialog-header">
          <h3>Create a Team Workspace</h3>
          <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
        </div>
        <form class="jf-dialog-body" id="team-form">
          <div class="form-field">
            <label for="tm-name-in">Team Name</label>
            <input type="text" id="tm-name-in" placeholder="e.g. Product Team, Operations" required maxlength="40">
          </div>
          <div class="form-field">
            <label>Workspace Icon</label>
            <div class="color-swatches">
              ${emojis.map((em, i) => `<button type="button" class="btn-outline ${i === 0 ? "is-selected" : ""}" style="width:38px;height:38px;padding:0;font-size:18px;${i === 0 ? "border-color:#0a1551;background:#ebedfa" : ""}" data-em="${em}">${em}</button>`).join("")}
            </div>
          </div>
        </form>
        <div class="jf-dialog-footer">
          <button type="button" class="btn-outline" id="dlg-cancel">Cancel</button>
          <button type="submit" form="team-form" class="btn-orange" style="height:36px">Create Team</button>
        </div>
      </div>
    `;
    backdrop.classList.add("is-open");
    setTimeout(() => backdrop.querySelector("#tm-name-in").focus(), 40);
    backdrop.querySelector("#dlg-close").onclick = closeModal;
    backdrop.querySelector("#dlg-cancel").onclick = closeModal;
    backdrop.querySelectorAll("[data-em]").forEach((b) => {
      b.onclick = () => {
        selectedEmoji = b.dataset.em;
        backdrop.querySelectorAll("[data-em]").forEach((x) => { x.style.borderColor = ""; x.style.background = ""; });
        b.style.borderColor = "#0a1551"; b.style.background = "#ebedfa";
      };
    });
    backdrop.querySelector("#team-form").onsubmit = (e) => {
      e.preventDefault();
      const name = backdrop.querySelector("#tm-name-in").value.trim();
      if (!name) return;
      const tm = Store.addTeam(name, selectedEmoji);
      Store.update({ activeFolder: tm.id });
      closeModal();
      showToast(`Team "${name}" created`);
    };
  }

  function openPricingModal() {
    const backdrop = document.getElementById("modal-backdrop");
    const render = () => {
      const annual = Store.get().billingAnnual;
      backdrop.innerHTML = `
        <div class="jf-dialog jf-dialog--pricing" role="dialog" aria-modal="true">
          <div class="jf-dialog-header">
            <h3>Plans &amp; Pricing</h3>
            <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
          </div>
          <div class="jf-dialog-body" style="text-align:center">
            <div class="billing-toggle">
              <button type="button" class="${!annual ? "is-active" : ""}" data-bill="monthly">Monthly</button>
              <button type="button" class="${annual ? "is-active" : ""}" data-bill="annual">Annual (Save up to 50%)</button>
            </div>
            <div class="pricing-grid" style="text-align:left">
              ${pricingPlans.map((pl) => `
                <div class="pricing-card ${pl.popular ? "is-popular" : ""}">
                  <div class="pricing-tier">${esc(pl.name)}${pl.popular ? " • Popular" : ""}</div>
                  <div class="pricing-price">$${annual ? pl.annual : pl.monthly}<small>/mo</small></div>
                  <div style="font-size:12px;color:var(--jfv-navy-300)">${esc(pl.desc)}</div>
                  <ul class="pricing-features">
                    ${pl.features.map((f) => `<li>✓ ${esc(f)}</li>`).join("")}
                  </ul>
                  <button type="button" class="${pl.popular ? "btn-orange" : "btn-outline"}" style="width:100%;height:38px" data-plan="${esc(pl.name)}">
                    ${pl.annual === 0 ? "Current Plan" : `Choose ${esc(pl.name)}`}
                  </button>
                </div>`).join("")}
            </div>
          </div>
        </div>
      `;
      backdrop.querySelector("#dlg-close").onclick = closeModal;
      backdrop.querySelectorAll("[data-bill]").forEach((b) => {
        b.onclick = () => { Store.update({ billingAnnual: b.dataset.bill === "annual" }); render(); };
      });
      backdrop.querySelectorAll("[data-plan]").forEach((b) => {
        b.onclick = () => { closeModal(); showToast(`Selected ${b.dataset.plan} plan`); };
      });
    };
    backdrop.classList.add("is-open");
    render();
  }

  const USERS_KEY = "jf_registered_users_v1";

  function maskPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length <= 4) return "*".repeat(Math.max(4, digits.length));
    return digits.slice(0, 2) + "*".repeat(digits.length - 4) + digits.slice(-2);
  }

  function loadRegisteredUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); }
    catch { return []; }
  }

  function saveRegisteredUsers(list) {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(list)); } catch {}
  }

  function checkPasswordPolicy(pw) {
    let policy = "medium";
    try {
      const prof = JSON.parse(localStorage.getItem("jf_account_profile_v1") || "{}");
      if (prof.passwordPolicy) policy = prof.passwordPolicy;
    } catch {}
    if (policy === "low") {
      return pw.length < 6 ? "Password must be at least 6 characters (Low policy)." : "";
    }
    if (policy === "high") {
      return (pw.length < 12 || !/[A-Z]/.test(pw) || !/\d/.test(pw) || !/[^A-Za-z0-9]/.test(pw))
        ? "High policy: 12+ chars, uppercase letter, number, and symbol required."
        : "";
    }
    return (pw.length < 8 || !/\d/.test(pw))
      ? "Medium policy: 8+ chars and at least one number required."
      : "";
  }

  function base32ToBytes(b32) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const clean = String(b32 || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
    let bits = "";
    for (let i = 0; i < clean.length; i++) {
      const idx = alphabet.indexOf(clean[i]);
      if (idx === -1) continue;
      bits += idx.toString(2).padStart(5, "0");
    }
    const out = new Uint8Array(Math.floor(bits.length / 8));
    for (let i = 0; i < out.length; i++) {
      out[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    }
    return out;
  }

  async function generateTotpAt(secret, counter) {
    const keyData = base32ToBytes(secret);
    const key = await window.crypto.subtle.importKey(
      "raw", keyData, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]
    );
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(4, counter >>> 0, false);
    const sig = new Uint8Array(await window.crypto.subtle.sign("HMAC", key, buf));
    const offset = sig[sig.length - 1] & 0x0f;
    const bin =
      ((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff);
    return String(bin % 1000000).padStart(6, "0");
  }

  async function verifyTotpCode(secret, code) {
    const cleanCode = String(code || "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) return false;
    const nowStep = Math.floor(Date.now() / 1000 / 30);
    for (const drift of [-1, 0, 1]) {
      const expected = await generateTotpAt(secret, nowStep + drift);
      if (expected === cleanCode) return true;
    }
    return false;
  }

  function openAuthModal(mode = "login", locked = false) {
    const backdrop = document.getElementById("modal-backdrop");
    const isLocked = locked || !Store.get().user;
    const isSignup = mode === "signup";
    const isReset = mode === "reset";

    if (isReset) {
      let resetMethod = "email";
      const renderReset = () => {
        backdrop.innerHTML = `
          <div class="jf-dialog" style="max-width:440px" role="dialog" aria-modal="true">
            <div class="jf-dialog-header">
              <h3>Reset your password</h3>
              ${isLocked ? "" : `<button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>`}
            </div>
            <form class="jf-dialog-body" id="reset-form">
              <p style="font-size:13px;color:var(--ee-text-secondary);margin:0 0 12px">Verify using <strong>either Email or WhatsApp</strong> to reset your password.</p>
              <div style="display:flex;gap:8px;margin-bottom:14px">
                <button type="button" id="rst-via-email" class="${resetMethod === "email" ? "btn-navy" : "btn-outline"}" style="flex:1;height:34px;border-radius:8px;font-size:12.5px;font-weight:600">Email OTP</button>
                <button type="button" id="rst-via-wa" class="${resetMethod === "whatsapp" ? "btn-navy" : "btn-outline"}" style="flex:1;height:34px;border-radius:8px;font-size:12.5px;font-weight:600">WhatsApp OTP</button>
              </div>
              ${resetMethod === "email"
                ? `<div class="form-field"><label for="reset-target">Registered Email *</label><input id="reset-target" type="email" placeholder="you@company.com" required></div>`
                : `<div class="form-field"><label for="reset-target">Registered WhatsApp Number *</label><input id="reset-target" type="tel" placeholder="+91 98765 43210" required><small style="font-size:11.5px;color:var(--ee-text-muted)">Number is masked for privacy (e.g. 98******10).</small></div>`}
              <button type="submit" class="btn-orange" style="width:100%;height:42px;margin-top:8px">Send Verification Code</button>
              <p style="text-align:center;font-size:13px;color:var(--jfv-navy-400);margin:14px 0 0">
                <button type="button" id="back-to-login" style="color:var(--jfv-blue-500);font-weight:600">Back to Log in</button>
              </p>
            </form>
          </div>
        `;
        backdrop.classList.add("is-open");
        const cb = backdrop.querySelector("#dlg-close");
        if (cb) cb.onclick = closeModal;
        backdrop.querySelector("#back-to-login").onclick = () => openAuthModal("login", isLocked);
        backdrop.querySelector("#rst-via-email").onclick = () => { resetMethod = "email"; renderReset(); };
        backdrop.querySelector("#rst-via-wa").onclick = () => { resetMethod = "whatsapp"; renderReset(); };
        backdrop.querySelector("#reset-form").onsubmit = (e) => {
          e.preventDefault();
          const val = backdrop.querySelector("#reset-target").value.trim();
          const shown = resetMethod === "whatsapp" ? maskPhone(val) : val;
          showToast(`Password reset OTP requested via ${resetMethod === "whatsapp" ? "WhatsApp" : "Email"} (${shown}) — connect backend to deliver live`);
          openAuthModal("login", isLocked);
        };
      };
      renderReset();
      return;
    }

    backdrop.innerHTML = `
      <div class="jf-dialog" style="max-width:450px" role="dialog" aria-modal="true">
        <div class="jf-dialog-header">
          <h3>${isSignup ? "Sign up (Admin approval required)" : "Log in to Chennai Techs Form"}</h3>
          ${isLocked ? "" : `<button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>`}
        </div>
        <form class="jf-dialog-body" id="auth-form">
          ${isSignup ? `<div class="form-field"><label for="auth-name">Full Name *</label><input id="auth-name" type="text" placeholder="Alex Morgan" required></div>` : ""}
          <div class="form-field"><label for="auth-email">Email *</label><input id="auth-email" type="email" placeholder="you@company.com" required></div>
          ${isSignup ? `<div class="form-field"><label for="auth-whatsapp">WhatsApp Number *</label><input id="auth-whatsapp" type="tel" placeholder="+91 98765 43210" required><small style="font-size:11.5px;color:var(--ee-text-muted)">Protected — only first 2 and last 2 digits are shown (e.g. 98******10).</small></div>` : ""}
          <div class="form-field">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <label for="auth-pw">Password *</label>
              ${!isSignup ? `<button type="button" id="forgot-pw-btn" style="font-size:12px;color:var(--jfv-blue-500);font-weight:600">Forgot Password?</button>` : ""}
            </div>
            <input id="auth-pw" type="password" placeholder="••••••••" required minlength="6">
          </div>
          <div id="auth-error" style="display:none;font-size:12.5px;color:#ef4444;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:8px 10px;margin:8px 0"></div>
          ${isSignup ? `<div style="font-size:11.5px;color:var(--ee-text-muted);margin:6px 0 8px">New accounts require Administrator approval before sign-in.</div>` : ""}
          <button type="submit" class="btn-orange" style="width:100%;height:42px;margin-top:6px">${isSignup ? "Request Registration" : "Log In"}</button>
          <p style="text-align:center;font-size:13px;color:var(--jfv-navy-400);margin:14px 0 0">
            ${isSignup ? 'Already have an account? <button type="button" id="switch-auth" style="color:var(--jfv-blue-500);font-weight:600">Log in</button>' : 'Don\'t have an account? <button type="button" id="switch-auth" style="color:var(--jfv-blue-500);font-weight:600">Sign up</button>'}
          </p>
        </form>
      </div>
    `;
    backdrop.style.display = "flex";
    backdrop.classList.add("is-open");
    const cb = backdrop.querySelector("#dlg-close");
    if (cb) cb.onclick = closeModal;
    backdrop.querySelector("#switch-auth").onclick = () => openAuthModal(isSignup ? "login" : "signup", isLocked);
    const forgotBtn = backdrop.querySelector("#forgot-pw-btn");
    if (forgotBtn) forgotBtn.onclick = () => openAuthModal("reset", isLocked);

    backdrop.querySelector("#auth-form").onsubmit = async (e) => {
      e.preventDefault();
      const errEl = backdrop.querySelector("#auth-error");
      const submitBtn = backdrop.querySelector("#auth-form button[type='submit']");
      errEl.style.display = "none";

      const email = backdrop.querySelector("#auth-email").value.trim().toLowerCase();
      const pw = backdrop.querySelector("#auth-pw").value;

      const sha256Hex = async (txt) => {
        if (window.crypto && window.crypto.subtle) {
          const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(txt));
          return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
        }
        return "";
      };

      if (isSignup) {
        const name = backdrop.querySelector("#auth-name").value.trim();
        const whatsappRaw = backdrop.querySelector("#auth-whatsapp").value.trim();
        const digits = whatsappRaw.replace(/\D/g, "");
        if (!email || digits.length < 10 || digits.length > 15) {
          errEl.textContent = "Valid Email and WhatsApp number (10–15 digits) are mandatory.";
          errEl.style.display = "block";
          return;
        }
        const pwErr = checkPasswordPolicy(pw);
        if (pwErr) {
          errEl.textContent = pwErr;
          errEl.style.display = "block";
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        try {
          const res = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, whatsapp: whatsappRaw, password: pw })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            errEl.textContent = data.error || "Registration failed.";
            errEl.style.display = "block";
            return;
          }
          const masked = data.whatsappMasked || maskPhone(whatsappRaw);
          backdrop.innerHTML = `
            <div class="jf-dialog" style="max-width:440px" role="dialog" aria-modal="true">
              <div class="jf-dialog-header">
                <h3>Registration Submitted</h3>
                <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
              </div>
              <div class="jf-dialog-body" style="text-align:center;padding:24px 22px">
                <div style="font-size:36px;margin-bottom:10px">${data.status === "approved" ? "✅" : "⏳"}</div>
                <strong style="font-size:15.5px;display:block;margin-bottom:8px;color:var(--ee-text)">${data.status === "approved" ? "Admin Account Ready" : "Awaiting Administrator Approval"}</strong>
                <p style="font-size:13px;color:var(--ee-text-secondary);margin:0 0 10px">
                  Hi <strong>${esc(name)}</strong>, your registration for <strong>${esc(email)}</strong> (WhatsApp: <code>${esc(masked)}</code>) has been submitted.
                </p>
                <p style="font-size:12px;color:var(--ee-text-muted);margin:0 0 16px">${data.status === "approved" ? "You can log in now." : "You can start using the workspace once an Administrator approves your account in <strong>Account → Users &amp; Roles</strong>."}</p>
                <button type="button" class="btn-navy" id="dlg-ok" style="height:38px;padding:0 22px;border-radius:8px;font-weight:600">Back to Login</button>
              </div>
            </div>
          `;
          backdrop.querySelector("#dlg-close").onclick = () => openAuthModal("login", isLocked);
          backdrop.querySelector("#dlg-ok").onclick = () => openAuthModal("login", isLocked);
          showToast(data.status === "approved" ? "Account created! Please log in." : "Registration sent for Admin approval");
        } catch {
          errEl.textContent = "Unable to reach authentication server. Please try again.";
          errEl.style.display = "block";
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
        return;
      }

      // Server-side authentication check against SQLite (/api/auth/login)
      if (submitBtn) submitBtn.disabled = true;
      let authData = null;
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password: pw })
        });
        authData = await res.json().catch(() => ({}));
        if (!res.ok || !authData.token || !authData.user) {
          errEl.textContent = authData.error || "Invalid email or password.";
          errEl.style.display = "block";
          return;
        }
      } catch {
        errEl.textContent = "Unable to reach authentication server. Please try again.";
        errEl.style.display = "block";
        return;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }

      const authedUser = authData.user;
      const authToken = authData.token;
      const name = authedUser.name || email.split("@")[0];
      const users = loadRegisteredUsers();
      const found = users.find((u) => u.email === email);
      const globalMfa = (() => {
        try { return (JSON.parse(localStorage.getItem("jf_account_profile_v1") || "{}")).mfa || {}; } catch { return {}; }
      })();
      const userMfa = (found && found.mfa) || {};
      const enabledMethods = [];
      if (userMfa.whatsapp || globalMfa.whatsapp) enabledMethods.push({ id: "whatsapp", label: "WhatsApp OTP" });
      if (userMfa.email || globalMfa.email) enabledMethods.push({ id: "email", label: "Email OTP" });
      if (userMfa.totp || globalMfa.totp) enabledMethods.push({ id: "totp", label: "Google Authenticator" });
      const requireMfa = !!(userMfa.required || globalMfa.required || enabledMethods.length > 0);

      if (requireMfa) {
        if (!enabledMethods.length) {
          enabledMethods.push({ id: "email", label: "Email OTP" });
        }
        let picked = enabledMethods[0].id;
        let expectedDemoCode = "";
        const renderMfaStep = () => {
          backdrop.innerHTML = `
            <div class="jf-dialog" style="max-width:450px" role="dialog" aria-modal="true">
              <div class="jf-dialog-header">
                <h3>MFA Verification (Any 1 Method)</h3>
              </div>
              <form class="jf-dialog-body" id="mfa-verify-form">
                <p style="font-size:13px;color:var(--ee-text-secondary);margin:0 0 12px">Choose <strong>any one</strong> enabled method to finish logging in:</p>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
                  ${enabledMethods.map((m) => `
                    <button type="button" data-mfa-pick="${m.id}" class="${picked === m.id ? "btn-navy" : "btn-outline"}" style="flex:1;min-width:110px;height:34px;border-radius:8px;font-size:12px;font-weight:600">${esc(m.label)}</button>
                  `).join("")}
                </div>
                ${picked === "totp" ? `
                  <div style="font-size:11.5px;color:var(--ee-text-muted);background:var(--ee-boston-tint);border:1px solid var(--ee-boston-border);border-radius:8px;padding:8px 10px;margin-bottom:12px">
                    Open <strong>Google Authenticator</strong> on your phone and enter the real 6-digit code. <em>(Google Authenticator supports 6-digit codes only — real phone Yes/No push requires a Push MFA backend like Firebase FCM / Duo / Microsoft Authenticator.)</em>
                  </div>
                ` : `<button type="button" id="mfa-send-demo" class="btn-outline" style="width:100%;height:34px;margin-bottom:10px;font-size:12.5px">Send ${esc(picked === "whatsapp" ? "WhatsApp" : "Email")} OTP</button>`}

                <div class="form-field">
                  <label for="mfa-code-inp">Enter 6-digit verification code (${esc(enabledMethods.find((m) => m.id === picked).label)})</label>
                  <input id="mfa-code-inp" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="123456" required style="letter-spacing:4px;font-size:16px;text-align:center">
                </div>
                <button type="submit" class="btn-orange" style="width:100%;height:42px;margin-top:8px">Verify &amp; Log In</button>

                <p style="text-align:center;font-size:12.5px;margin:12px 0 0">
                  <button type="button" id="mfa-back-login" style="color:var(--jfv-blue-500);font-weight:600">Back to Log in</button>
                </p>
              </form>
            </div>
          `;
          backdrop.style.display = "flex";
          backdrop.classList.add("is-open");
          backdrop.querySelectorAll("[data-mfa-pick]").forEach((b) => {
            b.onclick = () => {
              picked = b.dataset.mfaPick;
              expectedDemoCode = "";
              renderMfaStep();
            };
          });
          const finishLogin = (viaLabel) => {
            Store.setToken(authToken);
            Store.update({ user: authedUser });
            if (Store.syncFromServer) Store.syncFromServer();
            closeModal();
            applyAuthGate(true);
            showToast(`MFA verified via ${viaLabel} — Welcome, ${name}!`);
          };
          const sendBtn = backdrop.querySelector("#mfa-send-demo");
          if (sendBtn) sendBtn.onclick = () => {
            expectedDemoCode = String(Math.floor(100000 + Math.random() * 900000));
            showToast(`Demo ${picked.toUpperCase()} OTP: ${expectedDemoCode}`);
          };
          backdrop.querySelector("#mfa-back-login").onclick = () => openAuthModal("login", isLocked);
          backdrop.querySelector("#mfa-verify-form").onsubmit = async (ev) => {
            ev.preventDefault();
            const entered = (backdrop.querySelector("#mfa-code-inp").value || "").trim();
            if (picked === "totp") {
              const secret = (userMfa && userMfa.totpSecret) || (globalMfa && globalMfa.totpSecret) || "";
              if (secret && window.crypto && window.crypto.subtle) {
                const ok = await verifyTotpCode(secret, entered);
                if (!ok) {
                  showToast("Invalid Google Authenticator code (check phone clock & try latest 6 digits)");
                  return;
                }
              }
            } else if (expectedDemoCode && entered !== expectedDemoCode) {
              showToast("Invalid OTP code — please check and try again");
              return;
            }
            finishLogin(picked.toUpperCase());
          };
        };
        renderMfaStep();
        return;
      }

      Store.setToken(authToken);
      Store.update({ user: authedUser });
      if (Store.syncFromServer) Store.syncFromServer();
      closeModal();
      applyAuthGate(true);
      showToast(`Welcome, ${name}!`);
    };
  }

  function openAssetPreviewModal(id) {
    const asset = Store.get().assets.find((a) => a.id === id);
    if (!asset) return;
    const prod = findProduct(asset.type);
    const backdrop = document.getElementById("modal-backdrop");
    const labels = Store.get().labels;
    const rawFields = Array.isArray(asset.fields) && asset.fields.length ? asset.fields : ["Full Name", "Email Address"];
    const editableFields = rawFields
      .map((f, idx) => (typeof f === "string"
        ? { id: `pf_${idx}`, type: /email/i.test(f) ? "email" : "shorttext", label: f }
        : { id: f.id || `pf_${idx}`, type: f.type || "shorttext", label: f.label || f.type || "Field", options: f.options || [] }))
      .filter((f) => !["heading", "divider", "pagebreak", "paragraph", "submit"].includes(f.type));

    backdrop.innerHTML = `
      <div class="jf-dialog jf-dialog--wide" role="dialog" aria-modal="true">
        <div class="jf-dialog-header">
          <div style="display:flex;align-items:center;gap:12px">
            <span class="asset-type-icon" style="background:${prod.color};width:34px;height:34px">${prodSvgs[asset.type] || prodSvgs.form}</span>
            <input id="preview-title-input" value="${esc(asset.title)}" style="font-size:18px;font-weight:700;color:var(--ee-text);background:transparent;border:1px solid var(--ee-border);border-radius:6px;padding:3px 8px;outline:none" title="Click to rename">
          </div>
          <button type="button" class="modal-close-btn" style="position:static" id="dlg-close">${ui.close}</button>
        </div>
        <div class="jf-dialog-body">
          <p style="margin:0 0 14px;color:var(--ee-text-secondary);font-size:13.5px">${esc(asset.description || "Submit a response below — every response is saved permanently to the database.")}</p>
          ${labels.length ? `
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px">
              <span style="font-size:12px;font-weight:600;color:var(--ee-text-muted)">LABELS:</span>
              ${labels.map((l) => {
                const active = (asset.labelIds || []).includes(l.id);
                return `<button type="button" class="asset-label-tag" data-toggle-lbl="${l.id}" style="cursor:pointer;${active ? `background:${l.color};color:#fff;border-color:${l.color}` : ""}">${esc(l.name)}</button>`;
              }).join("")}
            </div>` : ""}
          <form class="asset-preview-sheet" id="preview-submit-form">
            ${editableFields.map((f, idx) => `
              <div class="preview-field">
                <label>${esc(f.label)}</label>
                ${f.type === "longtext"
                  ? `<textarea name="pf_${idx}" rows="3" placeholder="Enter ${esc(f.label.toLowerCase())}"></textarea>`
                  : f.type === "dropdown" && f.options.length
                    ? `<select name="pf_${idx}"><option value="">Select…</option>${f.options.map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join("")}</select>`
                    : `<input name="pf_${idx}" type="${f.type === "email" ? "email" : f.type === "number" ? "number" : f.type === "datepicker" ? "date" : "text"}" placeholder="Enter ${esc(f.label.toLowerCase())}">`}
              </div>`).join("")}
            <button type="submit" class="btn-orange" style="margin-top:8px">Submit &amp; Save Response</button>
          </form>
          <div id="preview-submissions-box" style="margin-top:16px">
            <div style="font-size:12.5px;font-weight:700;color:var(--ee-text-secondary);margin-bottom:8px">Saved Database Submissions</div>
            <div id="preview-submissions-list" style="font-size:12.5px;color:var(--ee-text-muted)">Loading saved submissions…</div>
          </div>
        </div>
        <div class="jf-dialog-footer">
          <span style="margin-right:auto;font-size:12.5px;color:var(--ee-text-muted)">${asset.submissions} total submissions</span>
          <a href="view.html?id=${encodeURIComponent(asset.id)}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="text-decoration:none;display:inline-flex;align-items:center">Open Public Form</a>
          <a href="builder.html?id=${encodeURIComponent(asset.id)}" class="btn-outline" style="text-decoration:none;display:inline-flex;align-items:center">Edit in Builder</a>
          <button type="button" class="btn-outline" id="btn-save-title">Save Name</button>
          <button type="button" class="btn-navy" id="btn-done-preview">Done</button>
        </div>
      </div>
    `;
    backdrop.style.display = "flex";
    backdrop.classList.add("is-open");
    backdrop.querySelector("#dlg-close").onclick = closeModal;
    backdrop.querySelector("#btn-done-preview").onclick = closeModal;
    backdrop.querySelector("#btn-save-title").onclick = () => {
      const val = backdrop.querySelector("#preview-title-input").value.trim();
      if (val) { Store.updateAsset(asset.id, { title: val }); showToast("Renamed & saved to database"); }
    };
    backdrop.querySelectorAll("[data-toggle-lbl]").forEach((btn) => {
      btn.onclick = () => {
        const lid = btn.dataset.toggleLbl;
        const set = new Set(asset.labelIds || []);
        if (set.has(lid)) set.delete(lid);
        else set.add(lid);
        Store.updateAsset(asset.id, { labelIds: [...set] });
        openAssetPreviewModal(asset.id);
      };
    });

    // Load saved submissions from SQLite
    Store.apiFetch(`/api/forms/${encodeURIComponent(asset.id)}/submissions`)
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        const listEl = backdrop.querySelector("#preview-submissions-list");
        if (!listEl) return;
        if (!Array.isArray(rows) || !rows.length) {
          listEl.textContent = "No submissions recorded yet.";
          return;
        }
        listEl.innerHTML = rows.slice(0, 10).map((s) => `
          <div style="border:1px solid var(--ee-border);border-radius:8px;padding:8px 10px;margin-bottom:6px;background:var(--ee-canvas)">
            <div style="font-size:11px;color:var(--ee-text-muted);margin-bottom:4px">${esc(new Date(s.submittedAt).toLocaleString())}</div>
            ${(s.entries || []).map((en) => `<div><strong>${esc(en.label)}:</strong> ${esc(en.value)}</div>`).join("") || "<em>(empty)</em>"}
          </div>
        `).join("");
      })
      .catch(() => {});

    backdrop.querySelector("#preview-submit-form").onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const entries = editableFields
        .map((f, idx) => ({ label: f.label, value: String(fd.get(`pf_${idx}`) || "").trim() }))
        .filter((x) => x.value);
      try {
        const res = await fetch(`/api/public/forms/${encodeURIComponent(asset.id)}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ entries })
        });
        if (!res.ok) { showToast("Failed to save response"); return; }
        await Store.syncFromServer();
        showToast("Response saved permanently to database!");
        openAssetPreviewModal(asset.id);
      } catch {
        showToast("Network error while saving response");
      }
    };
  }

  function closeModal() {
    if (!Store.get().user) return;
    const mb = document.getElementById("modal-backdrop");
    mb.classList.remove("is-open");
    mb.style.display = "";
  }

  /* ------------------------------------------------------------------------
     FLOATING PODO AI CHAT DRAWER
     ------------------------------------------------------------------------ */
  function openPodoDrawer(talkMode = false) {
    const drawer = document.getElementById("podo-drawer");
    drawer.classList.add("is-open");
    if (talkMode) {
      appendPodoMsg("Voice mode active! Say or type what you want to build — e.g. \"Create an RSVP form\".", "bot");
    }
    setTimeout(() => document.getElementById("podo-input").focus(), 60);
  }

  function appendPodoMsg(text, who) {
    const list = document.getElementById("podo-messages");
    const el = document.createElement("div");
    el.className = `podo-msg podo-msg--${who}`;
    el.textContent = text;
    list.appendChild(el);
    list.scrollTop = list.scrollHeight;
  }

  function handlePodoSend(raw) {
    const msg = raw.trim();
    if (!msg) return;
    appendPodoMsg(msg, "user");
    const low = msg.toLowerCase();
    setTimeout(() => {
      if (low.includes("form") || low.includes("rsvp") || low.includes("survey")) {
        appendPodoMsg("I can generate that form right away! Opening the Form AI Creator for you…", "bot");
        setTimeout(() => openCreateModal("form"), 700);
      } else if (low.includes("sign") || low.includes("nda") || low.includes("contract")) {
        appendPodoMsg("Sure! Let's build an e-signable document with Chennai Techs Form Sign.", "bot");
        setTimeout(() => openCreateModal("sign"), 700);
      } else if (low.includes("price") || low.includes("plan") || low.includes("upgrade")) {
        appendPodoMsg("Opening Plans & Pricing for you!", "bot");
        setTimeout(openPricingModal, 700);
      } else {
        appendPodoMsg("Great idea! Click '+ CREATE' anytime, or try asking me to \"create a form\" or \"create an NDA\".", "bot");
      }
    }, 350);
  }

  /* ------------------------------------------------------------------------
     DROPDOWNS, MOBILE SIDEBAR, RESIZE & GLOBAL EVENTS
     ------------------------------------------------------------------------ */
  function closeAllDropdowns() {
    openMegaMenu = null;
    document.querySelectorAll(".jf-dropdown.is-open, .toolbar-popover.is-open").forEach((el) => el.classList.remove("is-open"));
    document.querySelectorAll("[aria-expanded='true']").forEach((btn) => btn.setAttribute("aria-expanded", "false"));
  }

  function toggleDropdown(triggerBtn, panelEl) {
    const isOpen = panelEl.classList.contains("is-open");
    closeAllDropdowns();
    if (!isOpen) {
      panelEl.classList.add("is-open");
      triggerBtn.setAttribute("aria-expanded", "true");
      openMegaMenu = panelEl.id;
    }
  }

  function openMobileSidebar() {
    document.getElementById("lsApp-sidebar").classList.add("is-open");
    document.getElementById("sidebar-backdrop").classList.add("is-open");
  }

  function closeMobileSidebar() {
    document.getElementById("lsApp-sidebar").classList.remove("is-open");
    document.getElementById("sidebar-backdrop").classList.remove("is-open");
  }

  function bindSidebarResize() {
    const handle = document.getElementById("sidebar-resize");
    const sidebar = document.getElementById("lsApp-sidebar");
    let resizing = false;
    handle.addEventListener("pointerdown", (e) => {
      resizing = true;
      handle.classList.add("is-resizing");
      e.preventDefault();
    });
    window.addEventListener("pointermove", (e) => {
      if (!resizing) return;
      const w = Math.max(220, Math.min(380, e.clientX));
      document.documentElement.style.setProperty("--jf-sidebar-width", `${w}px`);
      sidebar.style.width = `${w}px`;
    });
    window.addEventListener("pointerup", () => {
      resizing = false;
      handle.classList.remove("is-resizing");
    });
  }

  function bindGlobalEvents() {
    // Global Excel Checklist button in header
    const headerExcelBtn = document.getElementById("btn-header-excel");
    if (headerExcelBtn) headerExcelBtn.onclick = () => { if (window.ExcelChecklist) window.ExcelChecklist.openModal(); };

    // Header App Switcher & Mega-Menus
    const appTrigger = document.getElementById("app-picker-trigger");
    appTrigger.onclick = (e) => { e.stopPropagation(); toggleDropdown(appTrigger, document.getElementById("dropdown-appPicker")); };

    document.querySelectorAll("[data-mega-target]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        toggleDropdown(btn, document.getElementById(btn.dataset.megaTarget));
      };
    });

    const entNav = document.getElementById("nav-enterprise");
    if (entNav) entNav.onclick = openPricingModal;
    const priNav = document.getElementById("nav-pricing");
    if (priNav) priNav.onclick = openPricingModal;

    // Mobile Hamburger
    const mobDrawer = document.getElementById("mobile-nav-drawer");
    document.getElementById("btn-hamburger").onclick = () => mobDrawer.classList.toggle("is-open");
    mobDrawer.querySelectorAll("[data-mob-action]").forEach((b) => {
      b.onclick = () => {
        mobDrawer.classList.remove("is-open");
        const act = b.dataset.mobAction;
        if (act === "templates") openTemplateGallery("all");
        else if (act === "pricing") openPricingModal();
        else if (act === "login") openAuthModal("login");
        else if (act === "signup") openAuthModal("signup");
        else if (act === "create") openProductPicker();
      };
    });

    // Sidebar + CREATE & mobile menu toggle
    document.getElementById("btn-sidebar-create").onclick = openProductPicker;
    document.getElementById("btn-menu-toggle").onclick = openMobileSidebar;
    document.getElementById("sidebar-backdrop").onclick = closeMobileSidebar;

    // Toolbar Filter & Sort
    const fBtn = document.getElementById("btn-filter");
    fBtn.onclick = (e) => {
      e.stopPropagation();
      renderFilterPopover();
      toggleDropdown(fBtn, document.getElementById("filter-popover"));
    };
    const sBtn = document.getElementById("btn-sort");
    sBtn.onclick = (e) => {
      e.stopPropagation();
      toggleDropdown(sBtn, document.getElementById("sort-popover"));
    };
    document.querySelectorAll("#sort-popover .popover-option").forEach((opt) => {
      opt.onclick = () => {
        Store.update({ sortBy: opt.dataset.sort });
        closeAllDropdowns();
      };
    });

    // Toolbar Search
    const searchIn = document.getElementById("workspace-search-input");
    searchIn.oninput = () => Store.update({ searchQuery: searchIn.value });
    document.getElementById("search-clear-btn").onclick = () => {
      searchIn.value = "";
      Store.update({ searchQuery: "" });
      searchIn.focus();
    };

    // View mode toggle
    document.getElementById("view-list-btn").onclick = () => Store.update({ viewMode: "list" });
    document.getElementById("view-grid-btn").onclick = () => Store.update({ viewMode: "grid" });

    // Keep all modals open until explicitly closed via X, Cancel, or action button

    // Floating Podo widget & drawer
    document.getElementById("podo-avatar-btn").onclick = () => openPodoDrawer(false);
    document.getElementById("podo-input-trigger").onclick = () => openPodoDrawer(false);
    document.getElementById("podo-talk-trigger").onclick = () => openPodoDrawer(true);
    document.getElementById("podo-drawer-close").onclick = () => document.getElementById("podo-drawer").classList.remove("is-open");
    document.getElementById("podo-composer-form").onsubmit = (e) => {
      e.preventDefault();
      const inp = document.getElementById("podo-input");
      handlePodoSend(inp.value);
      inp.value = "";
    };
    document.querySelectorAll(".podo-quick-btn").forEach((b) => {
      b.onclick = () => handlePodoSend(b.dataset.q);
    });

    // Outside click closes dropdowns
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".jf-dropdown") && !e.target.closest(".toolbar-popover") &&
          !e.target.closest(".jfRHeader-navItem") && !e.target.closest(".jfHeader-appPicker") &&
          !e.target.closest(".multipleAssetFilter-wrapper") && !e.target.closest(".sb-sortW")) {
        closeAllDropdowns();
      }
      if (!e.target.closest("#jf-account-quick-menu") && !e.target.closest("#user-account-btn")) {
        const qm = document.getElementById("jf-account-quick-menu");
        if (qm) qm.classList.remove("is-open");
      }
    });

    // Escape & '/' shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllDropdowns();
        closeModal();
        closeMobileSidebar();
        document.getElementById("podo-drawer").classList.remove("is-open");
        document.getElementById("mobile-nav-drawer").classList.remove("is-open");
      } else if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
        e.preventDefault();
        searchIn.focus();
      }
    });
  }

  if (document.getElementById("modal-backdrop")) {
    initShell();
  } else {
    document.addEventListener("DOMContentLoaded", initShell);
  }
})();
