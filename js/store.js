/* ==========================================================================
   Reactive Workspace State Store (localStorage-persisted)
   ========================================================================== */

(function () {
  const STORAGE_KEY = "jf_workspace_replica_v1";
  const TOKEN_KEY = "jf_auth_token_v1";

  const defaultState = {
    assets: [],
    labels: [],
    teams: [],
    activeFolder: "all", // "all" | "favorites" | "archive" | "trash" | labelId | teamId
    activeApp: "all",    // matches JFData.appSwitcher id
    filterTypes: [],     // array of product ids
    sortBy: "last_activity",
    searchQuery: "",
    viewMode: "list",    // "list" | "grid"
    selectedIds: [],
    dontShowCreateModal: false,
    sidebarMyOpen: true,
    sidebarTeamsOpen: true,
    billingAnnual: true,
    user: null // null = guest
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const base = raw ? { ...structuredClone(defaultState), ...JSON.parse(raw), selectedIds: [] } : structuredClone(defaultState);
      if (!localStorage.getItem(TOKEN_KEY)) {
        base.user = null;
      }
      return base;
    } catch {
      return structuredClone(defaultState);
    }
  }

  function save(state) {
    try {
      const toSave = { ...state, selectedIds: [] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // Ignore storage quota errors
    }
  }

  const state = load();
  const listeners = new Set();

  function notify() {
    save(state);
    listeners.forEach((fn) => fn(state));
  }

  window.JFStore = {
    get: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    update(patch) {
      Object.assign(state, patch);
      notify();
    },
    addAsset({ title, type, description = "", fields = [], labelId = null, teamId = null }) {
      const now = Date.now();
      const asset = {
        id: "ast_" + now + "_" + Math.random().toString(36).slice(2, 6),
        title: title.trim() || "Untitled " + type,
        type,
        description,
        fields: fields.length ? fields : ["Full Name", "Email Address", "Notes"],
        submissions: 0,
        starred: false,
        archived: false,
        trashed: false,
        labelIds: labelId ? [labelId] : [],
        teamId: teamId || null,
        createdAt: now,
        updatedAt: now
      };
      state.assets.unshift(asset);
      notify();
      if (this.getToken()) {
        asset._savePromise = this.apiFetch("/api/forms", {
          method: "POST",
          keepalive: true,
          body: JSON.stringify(asset)
        }).catch(() => {});
      }
      return asset;
    },
    updateAsset(id, patch) {
      const item = state.assets.find((a) => a.id === id);
      if (!item) return;
      Object.assign(item, patch, { updatedAt: Date.now() });
      notify();
      if (this.getToken()) {
        this.apiFetch(`/api/forms/${encodeURIComponent(id)}`, {
          method: "PATCH",
          keepalive: true,
          body: JSON.stringify(patch)
        }).then((r) => {
          if (r.status === 404) {
            return this.apiFetch("/api/forms", { method: "POST", keepalive: true, body: JSON.stringify(item) });
          }
        }).catch(() => {});
      }
    },
    duplicateAsset(id) {
      const item = state.assets.find((a) => a.id === id);
      if (!item) return null;
      const now = Date.now();
      const copy = {
        ...structuredClone(item),
        id: "ast_" + now + "_" + Math.random().toString(36).slice(2, 6),
        title: item.title + " (Copy)",
        submissions: 0,
        createdAt: now,
        updatedAt: now
      };
      state.assets.unshift(copy);
      notify();
      if (this.getToken()) {
        this.apiFetch("/api/forms", { method: "POST", body: JSON.stringify(copy) }).catch(() => {});
      }
      return copy;
    },
    deleteForever(id) {
      if (!this.isAdmin()) return false;
      state.assets = state.assets.filter((a) => a.id !== id);
      state.selectedIds = state.selectedIds.filter((x) => x !== id);
      notify();
      if (this.getToken()) {
        this.apiFetch(`/api/forms/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      }
      return true;
    },
    async syncFromServer() {
      if (!this.getToken()) return false;
      try {
        const res = await this.apiFetch("/api/workspace");
        if (!res.ok) return false;
        const data = await res.json();
        if (Array.isArray(data.assets)) state.assets = data.assets;
        if (Array.isArray(data.labels)) state.labels = data.labels;
        if (Array.isArray(data.teams)) state.teams = data.teams;
        notify();
        return true;
      } catch {
        return false;
      }
    },
    getToken() {
      try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
    },
    setToken(token) {
      try {
        if (token) localStorage.setItem(TOKEN_KEY, String(token));
        else localStorage.removeItem(TOKEN_KEY);
      } catch {}
    },
    clearAuth() {
      this.setToken("");
      state.user = null;
      notify();
    },
    apiFetch(url, opts = {}) {
      const headers = new Headers(opts.headers || {});
      const tok = this.getToken();
      if (tok && !headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${tok}`);
      }
      if (opts.body && typeof opts.body === "string" && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      return fetch(url, { ...opts, headers });
    },
    getCurrentRole() {
      const u = state.user;
      if (!u || !u.email) return "user";
      if (u.role === "admin" || u.role === "manager" || u.role === "user") {
        return u.role;
      }
      try {
        const list = JSON.parse(localStorage.getItem("jf_registered_users_v1") || "[]");
        const found = list.find((x) => x.email && x.email.toLowerCase() === String(u.email).toLowerCase());
        if (found && (found.role === "admin" || found.role === "manager" || found.role === "user")) {
          return found.role;
        }
      } catch {}
      return "user";
    },
    isAdmin() {
      return this.getCurrentRole() === "admin";
    },
    addLabel(name, color) {
      const label = { id: "lbl_" + Date.now(), name: name.trim(), color };
      state.labels.push(label);
      notify();
      if (this.getToken()) {
        this.apiFetch("/api/labels", { method: "POST", body: JSON.stringify(label) }).catch(() => {});
      }
      return label;
    },
    deleteLabel(id) {
      if (!this.isAdmin()) return false;
      state.labels = state.labels.filter((l) => l.id !== id);
      state.assets.forEach((a) => {
        a.labelIds = (a.labelIds || []).filter((x) => x !== id);
      });
      if (state.activeFolder === id) state.activeFolder = "all";
      notify();
      if (this.getToken()) {
        this.apiFetch(`/api/labels/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
      }
      return true;
    },
    addTeam(name, emoji) {
      const team = { id: "tm_" + Date.now(), name: name.trim(), emoji: emoji || "🚀" };
      state.teams.push(team);
      notify();
      if (this.getToken()) {
        this.apiFetch("/api/teams", { method: "POST", body: JSON.stringify(team) }).catch(() => {});
      }
      return team;
    },
    getFilteredAssets() {
      let list = [...state.assets];
      const f = state.activeFolder;

      if (f === "trash") {
        list = list.filter((a) => a.trashed);
      } else if (f === "archive") {
        list = list.filter((a) => a.archived && !a.trashed);
      } else if (f === "favorites") {
        list = list.filter((a) => a.starred && !a.trashed && !a.archived);
      } else if (f.startsWith("lbl_")) {
        list = list.filter((a) => !a.trashed && !a.archived && (a.labelIds || []).includes(f));
      } else if (f.startsWith("tm_")) {
        list = list.filter((a) => !a.trashed && !a.archived && a.teamId === f);
      } else {
        list = list.filter((a) => !a.trashed && !a.archived);
      }

      if (state.activeApp && state.activeApp !== "all") {
        list = list.filter((a) => a.type === state.activeApp);
      }

      if (state.filterTypes.length > 0) {
        list = list.filter((a) => state.filterTypes.includes(a.type));
      }

      const q = state.searchQuery.trim().toLowerCase();
      if (q) {
        list = list.filter((a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.type.toLowerCase().includes(q)
        );
      }

      switch (state.sortBy) {
        case "title_asc":
          list.sort((a, b) => a.title.localeCompare(b.title));
          break;
        case "title_desc":
          list.sort((a, b) => b.title.localeCompare(a.title));
          break;
        case "created_desc":
          list.sort((a, b) => b.createdAt - a.createdAt);
          break;
        case "submissions_desc":
          list.sort((a, b) => b.submissions - a.submissions);
          break;
        case "last_activity":
        default:
          list.sort((a, b) => b.updatedAt - a.updatedAt);
          break;
      }

      return list;
    }
  };
})();
