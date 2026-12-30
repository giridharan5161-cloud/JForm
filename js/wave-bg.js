/* ==========================================================================
   Chennai Techs Form — 3D Flowing Cyan & Amber Silk Wave Canvas
   Renders a smooth, watermark-free, perspective-projected 3D wave mesh
   directly behind the main dashboard stage (supports Dark & Light themes).
   ========================================================================== */

(function () {
  function initWaveBackground() {
    const canvas = document.getElementById("dashboard-wave-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const host = canvas.parentElement;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = null;
    let lastTime = 0;
    let elapsed = 0;

    // Tuned 3D wave mesh grid (smooth 60fps on desktop, tablet & mobile)
    const ROWS = 34;
    const COLS = 62;
    const SPACING_X = 36;
    const SPACING_Z = 28;

    // Soft floating mist/spark particles around crests
    const PARTICLES = Array.from({ length: 48 }, (_, i) => ({
      x: Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1),
      z: Math.abs((Math.sin(i * 78.233) * 19283.123) % 1),
      size: 0.9 + (i % 4) * 0.55,
      speed: 0.08 + (i % 5) * 0.025,
      phase: i * 1.37,
      warm: i % 3 === 0
    }));

    function resize() {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Layered multi-harmonic height function mimicking fluid 3D mountain waves
    function waveHeight(nx, nz, t) {
      // Travelling swells
      const w1 = Math.sin(nx * 2.8 - t * 0.72 + nz * 1.9) * 0.52;
      const w2 = Math.cos(nx * 1.9 + nz * 3.1 - t * 0.54) * 0.42;
      const w3 = Math.sin((nx * 1.4 - nz * 2.2) + t * 0.91) * 0.28;
      const ripple = Math.sin(nx * 6.5 + nz * 5.2 - t * 1.35) * 0.08;

      // Sweeping left & right crest envelopes like glowing oceanic peaks
      const leftPeak =
        Math.exp(-Math.pow((nx + 0.62 - Math.sin(t * 0.25) * 0.08) * 2.6, 2)) *
        Math.exp(-Math.pow((nz - 0.58) * 2.2, 2)) *
        1.15;
      const rightPeak =
        Math.exp(-Math.pow((nx - 0.64 + Math.cos(t * 0.21) * 0.07) * 2.5, 2)) *
        Math.exp(-Math.pow((nz - 0.46) * 2.1, 2)) *
        1.32;
      const centerRidge =
        Math.exp(-Math.pow((nx - 0.05) * 2.2, 2)) *
        Math.exp(-Math.pow((nz - 0.68) * 2.8, 2)) *
        0.55;

      const base = w1 + w2 + w3 + ripple + leftPeak + rightPeak + centerRidge;
      // Gently taper edges so wave stays refined, low, and smooth
      const edgeFade = 0.25 + 0.75 * Math.sin(nz * Math.PI);
      return base * (34 + height * 0.042) * edgeFade;
    }

    function project(x, y, z) {
      const fov = Math.max(460, width * 0.48);
      const camZ = 720;
      const dz = camZ + z;
      const scale = fov / Math.max(90, dz);
      const horizonY = height * 0.70;
      return {
        sx: width * 0.5 + x * scale,
        sy: horizonY - (y - 95) * scale,
        scale
      };
    }

    function renderFrame(t) {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric crest glows behind the mesh
      if (isDark) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        const cyanGlow = ctx.createRadialGradient(
          width * 0.76, height * 0.72, 10,
          width * 0.76, height * 0.72, width * 0.28
        );
        cyanGlow.addColorStop(0, "rgba(44, 198, 232, 0.16)");
        cyanGlow.addColorStop(0.45, "rgba(25, 130, 168, 0.06)");
        cyanGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = cyanGlow;
        ctx.fillRect(0, 0, width, height);

        const amberGlow = ctx.createRadialGradient(
          width * 0.24, height * 0.84, 10,
          width * 0.24, height * 0.84, width * 0.28
        );
        amberGlow.addColorStop(0, "rgba(235, 118, 56, 0.15)");
        amberGlow.addColorStop(0.5, "rgba(180, 74, 34, 0.06)");
        amberGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = amberGlow;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      } else {
        const lightCyan = ctx.createRadialGradient(
          width * 0.78, height * 0.62, 10,
          width * 0.78, height * 0.62, width * 0.36
        );
        lightCyan.addColorStop(0, "rgba(61, 152, 180, 0.12)");
        lightCyan.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = lightCyan;
        ctx.fillRect(0, 0, width, height);

        const lightAmber = ctx.createRadialGradient(
          width * 0.24, height * 0.8, 10,
          width * 0.24, height * 0.8, width * 0.34
        );
        lightAmber.addColorStop(0, "rgba(235, 128, 66, 0.09)");
        lightAmber.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = lightAmber;
        ctx.fillRect(0, 0, width, height);
      }

      // Build projected grid points once per frame
      const grid = new Array(ROWS);
      const halfCols = (COLS - 1) / 2;
      const spreadX = Math.max(SPACING_X, (width * 1.65) / COLS);

      for (let r = 0; r < ROWS; r++) {
        const nz = r / (ROWS - 1); // 0 = near, 1 = far
        const zWorld = (nz - 0.15) * ROWS * SPACING_Z;
        const rowPts = new Array(COLS);

        for (let c = 0; c < COLS; c++) {
          const nx = (c - halfCols) / halfCols; // -1 .. +1
          const xWorld = (c - halfCols) * spreadX;
          const h = waveHeight(nx, nz, t);
          const p = project(xWorld, h, zWorld);
          rowPts[c] = { sx: p.sx, sy: p.sy, h, nx, nz, scale: p.scale };
        }
        grid[r] = rowPts;
      }

      ctx.save();
      if (isDark) ctx.globalCompositeOperation = "lighter";
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      // Precompute ONE reusable horizontal gradient per frame instead of ROWS allocations
      const rowGrad = ctx.createLinearGradient(0, 0, width, 0);
      const shift = Math.sin(t * 0.35) * 0.06;
      const warmStop = Math.max(0.05, Math.min(0.95, 0.36 + shift));
      const midStop = Math.max(0.08, Math.min(0.95, 0.56 + shift * 0.6));

      if (isDark) {
        rowGrad.addColorStop(0, "rgba(60, 196, 228, 0.85)");
        rowGrad.addColorStop(warmStop, "rgba(244, 132, 66, 1.0)");
        rowGrad.addColorStop(midStop, "rgba(252, 168, 96, 0.92)");
        rowGrad.addColorStop(0.76, "rgba(64, 212, 240, 1.0)");
        rowGrad.addColorStop(1, "rgba(48, 178, 220, 0.75)");
      } else {
        rowGrad.addColorStop(0, "rgba(45, 148, 178, 0.95)");
        rowGrad.addColorStop(warmStop, "rgba(218, 118, 60, 0.85)");
        rowGrad.addColorStop(0.76, "rgba(52, 158, 188, 1.0)");
        rowGrad.addColorStop(1, "rgba(61, 152, 180, 0.75)");
      }
      ctx.strokeStyle = rowGrad;

      // 1. Primary longitudinal flowing silk lines (back to front)
      for (let r = ROWS - 1; r >= 0; r--) {
        const row = grid[r];
        const depthFade = 1 - r / ROWS; // 0 far, 1 near
        ctx.globalAlpha = isDark
          ? 0.07 + Math.pow(depthFade, 0.78) * 0.30
          : 0.05 + Math.pow(depthFade, 0.8) * 0.18;

        ctx.beginPath();
        ctx.moveTo(row[0].sx, row[0].sy);
        for (let c = 1; c < COLS - 1; c++) {
          const xc = (row[c].sx + row[c + 1].sx) * 0.5;
          const yc = (row[c].sy + row[c + 1].sy) * 0.5;
          ctx.quadraticCurveTo(row[c].sx, row[c].sy, xc, yc);
        }
        const last = row[COLS - 1];
        ctx.lineTo(last.sx, last.sy);

        ctx.lineWidth = (isDark ? 0.85 : 0.75) + depthFade * 0.7;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 2. Subtle cross-contour wireframe ribs for true 3D depth perception
      const colStep = 3;
      for (let c = 0; c < COLS; c += colStep) {
        const nx = (c - halfCols) / halfCols;
        const isCyanSide = nx > 0.1 || nx < -0.55;
        ctx.beginPath();
        ctx.moveTo(grid[0][c].sx, grid[0][c].sy);
        for (let r = 1; r < ROWS - 1; r++) {
          const xc = (grid[r][c].sx + grid[r + 1][c].sx) * 0.5;
          const yc = (grid[r][c].sy + grid[r + 1][c].sy) * 0.5;
          ctx.quadraticCurveTo(grid[r][c].sx, grid[r][c].sy, xc, yc);
        }
        ctx.strokeStyle = isDark
          ? isCyanSide
            ? "rgba(72, 218, 248, 0.10)"
            : "rgba(246, 138, 72, 0.09)"
          : isCyanSide
            ? "rgba(56, 152, 180, 0.08)"
            : "rgba(218, 118, 60, 0.06)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      // 3. Soft shimmering crest particles drifting upward
      for (let i = 0; i < PARTICLES.length; i++) {
        const pt = PARTICLES[i];
        const px = pt.x * width;
        const baseY = height * (0.42 + pt.z * 0.44);
        const py = baseY - ((t * 14 * pt.speed + pt.phase * 18) % 90);
        const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + pt.phase));
        const alpha = (isDark ? 0.55 : 0.28) * twinkle;

        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.warm
          ? `rgba(255, 168, 102, ${alpha.toFixed(3)})`
          : `rgba(88, 224, 248, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      ctx.restore();

      // Smooth fade at very top so header area stays super clean
      const topFade = ctx.createLinearGradient(0, 0, 0, height * 0.28);
      const bgHex = isDark ? "6, 19, 52" : "246, 248, 252";
      topFade.addColorStop(0, `rgba(${bgHex}, 0.92)`);
      topFade.addColorStop(1, `rgba(${bgHex}, 0)`);
      ctx.fillStyle = topFade;
      ctx.fillRect(0, 0, width, height * 0.28);
    }

    function loop(ts) {
      if (!lastTime) lastTime = ts;
      const dt = Math.min(0.05, (ts - lastTime) / 1000);
      lastTime = ts;
      if (!document.hidden && !prefersReduced) {
        elapsed += dt;
        renderFrame(elapsed);
      }
      rafId = requestAnimationFrame(loop);
    }

    resize();
    renderFrame(0.8);

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        resize();
        renderFrame(elapsed || 0.8);
      }).observe(host);
    } else {
      window.addEventListener("resize", resize);
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener("beforeunload", () => {
      if (rafId) cancelAnimationFrame(rafId);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initWaveBackground);
  } else {
    initWaveBackground();
  }
})();
