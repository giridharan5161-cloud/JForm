/* ==========================================================================
   Global Light / Dark Theme Manager (Electric Energy Palette)
   Persists in localStorage ("jf_ui_theme_v1") & syncs across all pages/tabs
   ========================================================================== */

(function () {
  const THEME_KEY = "jf_ui_theme_v1";

  const sunSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-14.07 7.07 1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`;
  const moonSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>`;

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") return saved;
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark";
      }
    } catch {}
    return "light";
  }

  function applyTheme(theme) {
    const mode = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", mode);
    try { localStorage.setItem(THEME_KEY, mode); } catch {}
    updateToggleButtons(mode);
  }

  function updateToggleButtons(mode) {
    const isDark = mode === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(isDark));
      btn.setAttribute("title", isDark ? "Switch to Light Theme" : "Switch to Dark Theme");
      btn.setAttribute("aria-label", isDark ? "Switch to Light Theme" : "Switch to Dark Theme");
      const iconSlot = btn.querySelector(".tt-icon");
      const labelSlot = btn.querySelector(".tt-label");
      if (iconSlot) iconSlot.innerHTML = isDark ? sunSvg : moonSvg;
      if (labelSlot) labelSlot.textContent = isDark ? "Light" : "Dark";
    });
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  // Apply immediately before paint (zero flash!)
  applyTheme(getSavedTheme());

  window.JFTheme = {
    get: () => document.documentElement.getAttribute("data-theme") || "light",
    set: applyTheme,
    toggle: toggleTheme,
    sunSvg,
    moonSvg
  };

  document.addEventListener("DOMContentLoaded", () => {
    // Hydrate button icons & click handlers
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      if (!btn.querySelector(".tt-icon")) {
        btn.innerHTML = `<span class="tt-icon"></span><span class="tt-label"></span>`;
      }
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleTheme();
      });
    });
    updateToggleButtons(window.JFTheme.get());
  });

  // Sync theme if user switches in another tab/page
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY && (e.newValue === "dark" || e.newValue === "light")) {
      applyTheme(e.newValue);
    }
  });
})();
