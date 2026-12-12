window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Renders an animated dark-fantasy blacksmith workshop backdrop on a full-bleed canvas:
   * glowing furnace hearth, rotating mechanical gears, rising smoke plumes, and floating embers.
   */
  class WorkshopBackground {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;
      this.rafId = null;
      this.lastTimestamp = 0;
      this.elapsed = 0;

      this.embers = [];
      this.smoke = [];
      this.vignetteCanvas = null;
      this.gears = [
        { xRatio: 0.14, yRatio: 0.3, radius: 92, teeth: 14, speed: 0.18, color: "#3d2f22", rim: "#7a5832" },
        { xRatio: 0.25, yRatio: 0.44, radius: 56, teeth: 10, speed: -0.28, color: "#2d2520", rim: "#634729" },
        { xRatio: 0.86, yRatio: 0.27, radius: 104, teeth: 16, speed: -0.15, color: "#382b20", rim: "#825c31" },
        { xRatio: 0.77, yRatio: 0.43, radius: 60, teeth: 10, speed: 0.26, color: "#2a2320", rim: "#6b4b2a" },
        { xRatio: 0.11, yRatio: 0.76, radius: 74, teeth: 12, speed: -0.2, color: "#28211d", rim: "#5b4125" },
        { xRatio: 0.89, yRatio: 0.78, radius: 80, teeth: 12, speed: 0.19, color: "#2c241e", rim: "#634627" }
      ];

      this.handleResize = this.handleResize.bind(this);
      this.loop = this.loop.bind(this);
      this.seedParticles();
    }

    seedParticles() {
      this.embers = [];
      for (let i = 0; i < 48; i += 1) {
        this.embers.push(this.createEmber(true));
      }

      this.smoke = [];
      for (let i = 0; i < 20; i += 1) {
        this.smoke.push(this.createSmoke(true));
      }
    }

    createEmber(randomY = false) {
      const originX = this.width * (0.5 + (Math.random() - 0.5) * 0.58);
      return {
        x: originX,
        y: randomY ? Math.random() * this.height : this.height * (0.82 + Math.random() * 0.18),
        vx: (Math.random() - 0.5) * 24,
        vy: -(28 + Math.random() * 58),
        size: 1.4 + Math.random() * 2.8,
        alpha: 0.45 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.35 ? "#ff7a2f" : "#ffca58"
      };
    }

    createSmoke(randomY = false) {
      return {
        x: this.width * (0.5 + (Math.random() - 0.5) * 0.24),
        y: randomY ? Math.random() * this.height : this.height * 0.86,
        vx: (Math.random() - 0.5) * 14,
        vy: -(16 + Math.random() * 22),
        radius: 26 + Math.random() * 44,
        alpha: 0.04 + Math.random() * 0.06,
        grow: 5 + Math.random() * 7
      };
    }

    start() {
      if (this.rafId !== null) return;
      window.addEventListener("resize", this.handleResize);
      this.handleResize();
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    stop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      window.removeEventListener("resize", this.handleResize);
    }

    handleResize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 720;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.vignetteCanvas = null;
    }

    loop(timestamp) {
      if (typeof document !== "undefined" && document.hidden) {
        this.lastTimestamp = timestamp;
        this.rafId = requestAnimationFrame(this.loop);
        return;
      }
      const rawDt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = timestamp;
      const dt = ns.isReducedMotion ? rawDt * 0.2 : rawDt;
      this.elapsed += dt;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(this.loop);
    }

    update(dt) {
      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.phase += dt * 2.4;
        e.x += (e.vx + Math.sin(e.phase) * 18) * dt;
        e.y += e.vy * dt;
        if (e.y < -20 || e.x < -20 || e.x > this.width + 20) {
          this.embers[i] = this.createEmber(false);
        }
      }

      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        s.x += (s.vx + Math.sin(this.elapsed * 0.6 + i) * 8) * dt;
        s.y += s.vy * dt;
        s.radius += s.grow * dt;
        if (s.y < -s.radius * 2) {
          this.smoke[i] = this.createSmoke(false);
        }
      }
    }

    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const flicker = 0.88 + Math.sin(this.elapsed * 7.5) * 0.07 + Math.sin(this.elapsed * 13.2) * 0.05;

      // Deep workshop stone backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#0b0a0d");
      bgGrad.addColorStop(0.58, "#141115");
      bgGrad.addColorStop(1, "#1e130c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Warm furnace ambient wash
      const furnaceX = w * 0.5;
      const furnaceY = h * 0.92;
      const ambientGrad = ctx.createRadialGradient(furnaceX, furnaceY, 20, furnaceX, furnaceY, Math.max(w, h) * 0.72);
      ambientGrad.addColorStop(0, `rgba(255, 132, 42, ${0.34 * flicker})`);
      ambientGrad.addColorStop(0.35, `rgba(196, 68, 18, ${0.18 * flicker})`);
      ambientGrad.addColorStop(1, "rgba(12, 10, 12, 0)");
      ctx.fillStyle = ambientGrad;
      ctx.fillRect(0, 0, w, h);

      // Background mechanical gears
      for (let i = 0; i < this.gears.length; i += 1) {
        const g = this.gears[i];
        this.drawGear(
          ctx,
          w * g.xRatio,
          h * g.yRatio,
          g.radius,
          g.teeth,
          this.elapsed * g.speed,
          g.color,
          g.rim
        );
      }

      // Rising smoke plumes
      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        const fade = Math.max(0, Math.min(1, s.y / (h * 0.9)));
        const grad = ctx.createRadialGradient(s.x, s.y, s.radius * 0.15, s.x, s.y, s.radius);
        grad.addColorStop(0, `rgba(92, 78, 74, ${s.alpha * fade})`);
        grad.addColorStop(1, "rgba(25, 21, 22, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blacksmith furnace hearth silhouette at bottom center
      this.drawFurnace(ctx, furnaceX, h, flicker);

      // Floating glowing embers (zero-shadowBuffer two-pass glow)
      ctx.save();
      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        const glow = e.alpha * (0.75 + Math.sin(e.phase * 2) * 0.25);
        ctx.globalAlpha = glow * 0.24;
        ctx.fillStyle = "#ff7828";
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = glow;
        ctx.fillStyle = e.hue;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cached edge vignette for crisp UI readability
      if (!this.vignetteCanvas && typeof document !== "undefined") {
        const vc = document.createElement("canvas");
        vc.width = w;
        vc.height = h;
        const vctx = vc.getContext("2d");
        const vignette = vctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(4, 4, 6, 0.65)");
        vctx.fillStyle = vignette;
        vctx.fillRect(0, 0, w, h);
        this.vignetteCanvas = vc;
      }
      if (this.vignetteCanvas) {
        ctx.drawImage(this.vignetteCanvas, 0, 0, w, h);
      }
    }

    drawGear(ctx, cx, cy, radius, teeth, angle, fillColor, strokeColor) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;

      const innerR = radius * 0.84;
      const outerR = radius;
      ctx.beginPath();
      for (let i = 0; i < teeth; i += 1) {
        const base = (i * Math.PI * 2) / teeth;
        const step = (Math.PI * 2) / teeth;
        ctx.lineTo(Math.cos(base) * innerR, Math.sin(base) * innerR);
        ctx.lineTo(Math.cos(base + step * 0.2) * outerR, Math.sin(base + step * 0.2) * outerR);
        ctx.lineTo(Math.cos(base + step * 0.5) * outerR, Math.sin(base + step * 0.5) * outerR);
        ctx.lineTo(Math.cos(base + step * 0.7) * innerR, Math.sin(base + step * 0.7) * innerR);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner gear ring & spokes
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = "#120f10";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawFurnace(ctx, cx, bottomY, flicker) {
      const archW = Math.min(280, this.width * 0.42);
      const archH = Math.min(130, this.height * 0.2);

      ctx.save();
      // Stone hood
      ctx.fillStyle = "#181417";
      ctx.strokeStyle = "#3a2b24";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - archW * 0.65, bottomY);
      ctx.lineTo(cx - archW * 0.5, bottomY - archH);
      ctx.lineTo(cx + archW * 0.5, bottomY - archH);
      ctx.lineTo(cx + archW * 0.65, bottomY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing molten opening
      const coreGrad = ctx.createRadialGradient(cx, bottomY - 12, 8, cx, bottomY - 18, archW * 0.46);
      coreGrad.addColorStop(0, `rgba(255, 244, 186, ${0.95 * flicker})`);
      coreGrad.addColorStop(0.35, `rgba(255, 134, 38, ${0.88 * flicker})`);
      coreGrad.addColorStop(0.75, `rgba(176, 44, 12, ${0.55 * flicker})`);
      coreGrad.addColorStop(1, "rgba(24, 14, 12, 0)");

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, bottomY, archW * 0.36, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Iron grate bars across the furnace mouth
      ctx.strokeStyle = "#161112";
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i += 1) {
        const bx = cx + i * (archW * 0.1);
        ctx.beginPath();
        ctx.moveTo(bx, bottomY);
        ctx.lineTo(bx, bottomY - archH * 0.58);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ns.WorkshopBackground = WorkshopBackground;
})(window.G1350);
