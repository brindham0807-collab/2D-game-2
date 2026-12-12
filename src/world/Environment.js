window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Reusable multi-layer 2D Canvas environment renderer for the underground
   * blacksmith workshop rooms (Supports Sectors 1-5 via EnvironmentThemes).
   */
  class Environment {
    constructor(levelConfig) {
      const themeId = levelConfig.environmentTheme || levelConfig.id || 1;
      const baseTheme = (ns.EnvironmentThemes && ns.EnvironmentThemes[themeId]) || ns.EnvironmentThemes[1];

      this.bounds = { ...levelConfig.bounds };
      this.levelName = levelConfig.name || baseTheme.title;
      this.theme = baseTheme;
      this.palette = baseTheme.palette;
      this.elapsed = 0;

      this.embers = [];
      this.smoke = [];
      this.staticFloorCanvas = null;
      this.staticDeckCanvas = null;
      this.wallsCacheCanvas = null;
      this.wallsCacheKey = "";
      this.vignetteCanvas = null;
      this.seedParticles();
    }

    createOffscreenCanvas(width, height) {
      if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      return c;
    }

    buildStaticCaches() {
      const { width, height } = this.bounds;
      const p = this.palette;

      const floorCanvas = this.createOffscreenCanvas(width, height);
      if (floorCanvas) {
        const fctx = floorCanvas.getContext("2d");
        const cavGrad = fctx.createLinearGradient(0, 0, 0, height);
        cavGrad.addColorStop(0, p.cavernTop);
        cavGrad.addColorStop(1, p.cavernBottom);
        fctx.fillStyle = cavGrad;
        fctx.fillRect(0, 0, width, height);

        const outerGlow = fctx.createRadialGradient(width * 0.5, height * 0.55, 160, width * 0.5, height * 0.55, width * 0.65);
        outerGlow.addColorStop(0, "rgba(0, 0, 0, 0)");
        outerGlow.addColorStop(1, "rgba(255, 92, 26, 0.14)");
        fctx.fillStyle = outerGlow;
        fctx.fillRect(0, 0, width, height);

        this.renderPipes(fctx, this.theme.pipes || []);
        this.renderChamberFloor(fctx, 40, 40, width - 80, height - 80);
        this.staticFloorCanvas = floorCanvas;
      }

      const deckCanvas = this.createOffscreenCanvas(width, height);
      if (deckCanvas) {
        const dctx = deckCanvas.getContext("2d");
        this.renderWalkways(dctx, this.theme.walkways || []);
        this.renderPlatforms(dctx, this.theme.platforms || []);
        this.renderProps(dctx, this.theme.props || []);
        dctx.save();
        dctx.fillStyle = "rgba(243, 234, 216, 0.18)";
        dctx.font = "600 12px 'Segoe UI', sans-serif";
        dctx.fillText(this.levelName.toUpperCase(), 72, 468);
        dctx.restore();
        this.staticDeckCanvas = deckCanvas;
      }

      const vigCanvas = this.createOffscreenCanvas(width, height);
      if (vigCanvas) {
        const vctx = vigCanvas.getContext("2d");
        const vignette = vctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          height * 0.38,
          width * 0.5,
          height * 0.5,
          width * 0.68
        );
        vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
        vignette.addColorStop(1, "rgba(4, 4, 6, 0.36)");
        vctx.fillStyle = vignette;
        vctx.fillRect(0, 0, width, height);
        this.vignetteCanvas = vigCanvas;
      }
    }

    seedParticles() {
      const emberCount = this.theme.emberCount || 34;
      this.embers = [];
      for (let i = 0; i < emberCount; i += 1) {
        this.embers.push(this.createEmber(true));
      }

      const smokeCount = this.theme.smokeCount || 14;
      this.smoke = [];
      for (let i = 0; i < smokeCount; i += 1) {
        this.smoke.push(this.createSmoke(true));
      }
    }

    createEmber(randomLife = false) {
      const furnaces = this.theme.furnaces || [];
      const chasms = this.theme.chasms || [];
      let originX = this.bounds.width * (0.2 + Math.random() * 0.6);
      let originY = this.bounds.height * (0.3 + Math.random() * 0.6);

      if (furnaces.length > 0 && Math.random() < 0.68) {
        const f = furnaces[Math.floor(Math.random() * furnaces.length)];
        if (f.orientation === "center" || f.orientation === "ember_core") {
          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * (f.width * 0.42);
          originX = f.x + Math.cos(angle) * dist;
          originY = f.y + Math.sin(angle) * dist;
        } else {
          originX = f.x + (Math.random() - 0.5) * (f.width * 0.7);
          originY = f.y + f.height * 0.7;
        }
      } else if (chasms.length > 0) {
        const c = chasms[Math.floor(Math.random() * chasms.length)];
        originX = c.x + Math.random() * c.width;
        originY = c.y + Math.random() * c.height;
      }

      return {
        x: originX,
        y: originY,
        vx: (Math.random() - 0.5) * 26,
        vy: -(18 + Math.random() * 34),
        size: 1.2 + Math.random() * 2.3,
        life: randomLife ? Math.random() * 2.6 : 0,
        maxLife: 1.9 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.45 ? "#ff5e28" : Math.random() > 0.3 ? "#ff8c2e" : "#ffcb5c"
      };
    }

    createSmoke(randomLife = false) {
      const furnaces = this.theme.furnaces || [];
      const f = furnaces.length > 0
        ? furnaces[Math.floor(Math.random() * furnaces.length)]
        : { x: 150, y: 72, width: 100 };
      const isCenter = f.orientation === "center" || f.orientation === "ember_core";
      return {
        x: f.x + (Math.random() - 0.5) * (f.width * 0.45),
        y: isCenter ? f.y + (Math.random() - 0.5) * (f.height * 0.3) : f.y + 18,
        vx: (Math.random() - 0.5) * 12,
        vy: -(13 + Math.random() * 16),
        radius: 10 + Math.random() * 15,
        life: randomLife ? Math.random() * 3.0 : 0,
        maxLife: 2.5 + Math.random() * 1.6
      };
    }

    reset() {
      this.elapsed = 0;
      this.seedParticles();
    }

    update(dt) {
      const motionScale = ns.isReducedMotion ? 0.25 : 1;
      this.elapsed += dt * motionScale;

      for (let i = 0; i < this.embers.length; i += 1) {
        const e = this.embers[i];
        e.life += dt * motionScale;
        e.phase += dt * 3 * motionScale;
        e.x += (e.vx + Math.sin(e.phase) * 10) * dt * motionScale;
        e.y += e.vy * dt * motionScale;
        if (e.life >= e.maxLife) {
          this.embers[i] = this.createEmber(false);
        }
      }

      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        s.life += dt * motionScale;
        s.x += (s.vx + Math.sin(this.elapsed + i) * 5) * dt * motionScale;
        s.y += s.vy * dt * motionScale;
        s.radius += dt * 5 * motionScale;
        if (s.life >= s.maxLife) {
          this.smoke[i] = this.createSmoke(false);
        }
      }
    }

    /**
     * Background Layer: outer cavern abyss, recessed pipes/chains, main chamber deck,
     * chasms with deep mechanical gears, metallic walkways, furnaces, and props.
     */
    renderBackground(ctx) {
      if (!this.staticFloorCanvas) {
        this.buildStaticCaches();
      }
      const { width, height } = this.bounds;

      // 1. Static cavern, pipes & flagstone workshop floor (cached offscreen)
      if (this.staticFloorCanvas) {
        ctx.drawImage(this.staticFloorCanvas, 0, 0, width, height);
      }

      // 2. Animated cavern gears & deep interior chasms
      this.renderBackgroundGears(ctx, this.theme.bgGears || []);
      this.renderChasms(ctx, this.theme.chasms || []);

      // 3. Cached metallic walkways, raised machinery platforms & chamber props
      if (this.staticDeckCanvas) {
        ctx.drawImage(this.staticDeckCanvas, 0, 0, width, height);
      }

      // 4. Animated glowing furnace(s)
      this.renderFurnaces(ctx, this.theme.furnaces || []);
    }

    /**
     * Midground Structure Layer: dark stone walls with industrial bronze brackets (cached).
     */
    renderWalls(ctx, walls) {
      if (!walls || walls.length === 0) return;
      const key = `${this.bounds.width}x${this.bounds.height}:${walls.length}`;
      if (!this.wallsCacheCanvas || this.wallsCacheKey !== key) {
        const cache = this.createOffscreenCanvas(this.bounds.width, this.bounds.height);
        if (cache) {
          this.drawWallsUncached(cache.getContext("2d"), walls);
          this.wallsCacheCanvas = cache;
          this.wallsCacheKey = key;
        }
      }
      if (this.wallsCacheCanvas) {
        ctx.drawImage(this.wallsCacheCanvas, 0, 0);
      } else {
        this.drawWallsUncached(ctx, walls);
      }
    }

    drawWallsUncached(ctx, walls) {
      const p = this.palette;

      for (let i = 0; i < walls.length; i += 1) {
        const w = walls[i];

        // Drop shadow cast onto workshop floor
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(w.x + 4, w.y + 5, w.width, w.height);

        // Dark charcoal stone block body
        const grad = ctx.createLinearGradient(w.x, w.y, w.x + w.width, w.y + w.height);
        grad.addColorStop(0, p.stoneFill);
        grad.addColorStop(1, "#1b1c24");
        ctx.fillStyle = grad;
        ctx.fillRect(w.x, w.y, w.width, w.height);

        // Masonry block seams
        ctx.strokeStyle = "rgba(10, 11, 15, 0.55)";
        ctx.lineWidth = 1;
        if (w.width > w.height) {
          for (let sx = w.x + 44; sx < w.x + w.width - 12; sx += 44) {
            ctx.beginPath();
            ctx.moveTo(sx, w.y);
            ctx.lineTo(sx, w.y + w.height);
            ctx.stroke();
          }
        } else {
          for (let sy = w.y + 38; sy < w.y + w.height - 12; sy += 38) {
            ctx.beginPath();
            ctx.moveTo(w.x, sy);
            ctx.lineTo(w.x + w.width, sy);
            ctx.stroke();
          }
        }

        // Metallic edge bevel + bronze rivets at ends
        ctx.strokeStyle = p.stoneRim;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.width - 1, w.height - 1);

        ctx.fillStyle = p.bronzeTrim;
        ctx.fillRect(w.x + 2, w.y + 2, 4, 4);
        ctx.fillRect(w.x + w.width - 6, w.y + w.height - 6, 4, 4);
      }
    }

    /**
     * Foreground Layer: hanging chains, drifting embers, rising smoke, and warm lighting vignette.
     */
    renderForeground(ctx) {
      const { width, height } = this.bounds;

      // Overhead hanging chains along upper border
      this.renderChains(ctx, this.theme.chains || []);

      // Smoke plumes
      for (let i = 0; i < this.smoke.length; i += 1) {
        const s = this.smoke[i];
        const t = s.life / s.maxLife;
        const alpha = (1 - t) * 0.14;
        if (alpha <= 0) continue;

        const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.radius);
        grad.addColorStop(0, `rgba(110, 96, 92, ${alpha})`);
        grad.addColorStop(1, "rgba(25, 22, 24, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating glowing orange and golden embers (shadowBlur-free halo + core pass)
      if (this.embers.length > 0) {
        ctx.save();
        for (let i = 0; i < this.embers.length; i += 1) {
          const e = this.embers[i];
          const t = e.life / e.maxLife;
          const alpha = Math.sin(t * Math.PI) * 0.85;
          if (alpha <= 0.02) continue;

          ctx.globalAlpha = alpha * 0.25;
          ctx.fillStyle = "#ff7828";
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size * 2.35, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha;
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Cached atmospheric perimeter vignette
      if (this.vignetteCanvas) {
        ctx.drawImage(this.vignetteCanvas, 0, 0, width, height);
      }
    }

    renderChamberFloor(ctx, x, y, width, height) {
      const p = this.palette;
      ctx.fillStyle = p.floorBase;
      ctx.fillRect(x, y, width, height);

      // Flagstone grid tiles
      const tile = 40;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = x + tile; tx < x + width; tx += tile) {
        ctx.moveTo(tx, y);
        ctx.lineTo(tx, y + height);
      }
      for (let ty = y + tile; ty < y + height; ty += tile) {
        ctx.moveTo(x, ty);
        ctx.lineTo(x + width, ty);
      }
      ctx.stroke();

      // Subtle alternating stone tile variation
      ctx.fillStyle = p.floorAccent;
      for (let tx = x; tx < x + width; tx += tile * 2) {
        for (let ty = y; ty < y + height; ty += tile * 2) {
          ctx.globalAlpha = 0.22;
          ctx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
        }
      }
      ctx.globalAlpha = 1;
    }

    renderChasms(ctx, chasms) {
      const glowPulse = 0.85 + Math.sin(this.elapsed * 3.2) * 0.15;

      for (let i = 0; i < chasms.length; i += 1) {
        const c = chasms[i];
        ctx.save();
        ctx.beginPath();
        ctx.rect(c.x, c.y, c.width, c.height);
        ctx.clip();

        // Abyssal pit base
        ctx.fillStyle = "#060608";
        ctx.fillRect(c.x, c.y, c.width, c.height);

        // Deep subterranean molten glow
        const cx = c.x + c.width * 0.5;
        const cy = c.y + c.height * 0.5;
        const pitGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(c.width, c.height) * 0.62);
        pitGrad.addColorStop(0, this.palette.chasmGlow);
        pitGrad.addColorStop(0.6, "rgba(150, 42, 10, 0.14)");
        pitGrad.addColorStop(1, "rgba(5, 5, 7, 0.92)");
        ctx.globalAlpha = glowPulse;
        ctx.fillStyle = pitGrad;
        ctx.fillRect(c.x, c.y, c.width, c.height);
        ctx.globalAlpha = 1;

        // Recessed chasm gears visible below the floor plane
        this.renderBackgroundGears(
          ctx,
          (this.theme.bgGears || []).filter(
            (g) => g.x >= c.x - g.radius && g.x <= c.x + c.width + g.radius
          )
        );

        // Glowing animated lava rivers in ancient core chasms
        if (c.hasLava) {
          ctx.strokeStyle = `rgba(255, 118, 30, ${0.42 * glowPulse})`;
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.beginPath();
          for (let lx = c.x + 24; lx < c.x + c.width; lx += 140) {
            const wave = Math.sin(this.elapsed * 1.4 + lx * 0.02) * 28;
            ctx.moveTo(lx + wave, c.y);
            ctx.bezierCurveTo(lx - 40, c.y + c.height * 0.35, lx + 40, c.y + c.height * 0.65, lx - wave, c.y + c.height);
          }
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 224, 132, ${0.55 * glowPulse})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Cliff edge inner shadow
        ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
        ctx.lineWidth = 8;
        ctx.strokeRect(c.x, c.y, c.width, c.height);

        ctx.restore();

        // Metallic bronze rim framing the chasm opening
        ctx.strokeStyle = "#6c5234";
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x + 1, c.y + 1, c.width - 2, c.height - 2);
      }
    }

    renderWalkways(ctx, walkways) {
      for (let i = 0; i < walkways.length; i += 1) {
        const w = walkways[i];
        this.drawMetallicDeck(ctx, w.x, w.y, w.width, w.height, true);
        if (w.isViaduct) {
          this.drawLaserViaductChannel(ctx, w);
        }
      }
    }

    drawLaserViaductChannel(ctx, w) {
      const cy = w.y + w.height * 0.5;
      ctx.save();

      // Recessed optical beam guide channel spanning the chasm
      ctx.fillStyle = "rgba(12, 14, 20, 0.85)";
      ctx.fillRect(w.x + 6, cy - 8, w.width - 12, 16);

      ctx.strokeStyle = "rgba(212, 155, 75, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 6, cy - 8, w.width - 12, 16);

      // Subtle optical guide chevrons pointing from emitter to receiver
      ctx.strokeStyle = "rgba(255, 179, 71, 0.35)";
      ctx.lineWidth = 1.4;
      for (let x = w.x + 28; x < w.x + w.width - 20; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x - 5, cy - 4);
        ctx.lineTo(x + 2, cy);
        ctx.lineTo(x - 5, cy + 4);
        ctx.stroke();
      }

      ctx.restore();
    }

    renderPlatforms(ctx, platforms) {
      for (let i = 0; i < platforms.length; i += 1) {
        const pl = platforms[i];
        this.drawMetallicDeck(ctx, pl.x, pl.y, pl.width, pl.height, false);
      }
    }

    drawMetallicDeck(ctx, x, y, width, height, isBridge) {
      ctx.save();

      // Bridge cast shadow into chasm
      if (isBridge) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.fillRect(x + 4, y + 6, width, height);
      }

      // Metallic steel plate base
      const grad = ctx.createLinearGradient(x, y, x, y + height);
      grad.addColorStop(0, "#333946");
      grad.addColorStop(1, "#222630");
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, width, height);

      // Industrial diamond/grate tread lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = x + 10; gx < x + width; gx += 12) {
        ctx.moveTo(gx, y + 5);
        ctx.lineTo(gx, y + height - 5);
      }
      ctx.stroke();

      // Bronze border rails & corner bolts
      ctx.strokeStyle = isBridge ? this.palette.bronzeTrim : "#5e687d";
      ctx.lineWidth = isBridge ? 3 : 2;
      ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);

      const boltOffset = 6;
      ctx.fillStyle = "#d49b4b";
      [
        [x + boltOffset, y + boltOffset],
        [x + width - boltOffset, y + boltOffset],
        [x + boltOffset, y + height - boltOffset],
        [x + width - boltOffset, y + height - boltOffset]
      ].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
    }

    renderBackgroundGears(ctx, gears) {
      for (let i = 0; i < gears.length; i += 1) {
        const g = gears[i];
        this.drawMechanicalGear(
          ctx,
          g.x,
          g.y,
          g.radius,
          g.teeth,
          this.elapsed * g.speed
        );
      }
    }

    drawMechanicalGear(ctx, cx, cy, radius, teeth, angle) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = "#2b2420";
      ctx.strokeStyle = "#6c5236";
      ctx.lineWidth = 1.6;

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

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = "#141114";
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    renderPipes(ctx, pipes) {
      for (let i = 0; i < pipes.length; i += 1) {
        const pts = pipes[i].points;
        if (!pts || pts.length < 2) continue;

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Outer pipe casing
        ctx.strokeStyle = "#3a2e25";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j][0], pts[j][1]);
        }
        ctx.stroke();

        // Warm metallic highlight ridge
        ctx.strokeStyle = "#7a5b39";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Pipe joint collars
        ctx.fillStyle = "#9b7345";
        for (let j = 1; j < pts.length - 1; j += 1) {
          ctx.beginPath();
          ctx.arc(pts[j][0], pts[j][1], 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    renderChains(ctx, chains) {
      for (let i = 0; i < chains.length; i += 1) {
        const ch = chains[i];
        const sway = Math.sin(this.elapsed * 1.4 + i) * 2.5;
        ctx.save();
        ctx.strokeStyle = "#5a5e6b";
        ctx.lineWidth = 2.2;

        for (let y = ch.y1; y < ch.y2; y += 10) {
          const offset = sway * ((y - ch.y1) / Math.max(1, ch.y2 - ch.y1));
          ctx.beginPath();
          ctx.ellipse(ch.x + offset, y + 5, 3.2, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    renderFurnaces(ctx, furnaces) {
      const flicker = 0.88 + Math.sin(this.elapsed * 9.4) * 0.08 + Math.cos(this.elapsed * 15.1) * 0.04;

      for (let i = 0; i < furnaces.length; i += 1) {
        const f = furnaces[i];
        if (f.orientation === "ember_core") {
          this.renderEmberCoreShrine(ctx, f, flicker);
          continue;
        }
        if (f.orientation === "center") {
          this.renderCentralFurnace(ctx, f, flicker);
          continue;
        }
        const left = f.x - f.width / 2;
        const top = f.y;

        ctx.save();

        // Warm floor illumination pool cast from the furnace mouth
        const floorGlow = ctx.createRadialGradient(
          f.x,
          top + f.height + 16,
          10,
          f.x,
          top + f.height + 26,
          f.width * 1.65
        );
        floorGlow.addColorStop(0, `rgba(255, 134, 42, ${0.42 * flicker})`);
        floorGlow.addColorStop(0.55, `rgba(214, 72, 18, ${0.16 * flicker})`);
        floorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = floorGlow;
        ctx.beginPath();
        ctx.arc(f.x, top + f.height + 26, f.width * 1.65, 0, Math.PI * 2);
        ctx.fill();

        // Masonry furnace hood
        ctx.fillStyle = "#242228";
        ctx.strokeStyle = "#7a5832";
        ctx.lineWidth = 2.5;
        ctx.fillRect(left, top, f.width, f.height);
        ctx.strokeRect(left, top, f.width, f.height);

        // Glowing molten firebox aperture
        const mouthW = f.width * 0.64;
        const mouthH = f.height * 0.68;
        const mouthX = f.x - mouthW / 2;
        const mouthY = top + f.height - mouthH;

        const fireGrad = ctx.createRadialGradient(
          f.x,
          mouthY + mouthH * 0.8,
          4,
          f.x,
          mouthY + mouthH * 0.5,
          mouthW * 0.68
        );
        fireGrad.addColorStop(0, `rgba(255, 245, 192, ${0.98 * flicker})`);
        fireGrad.addColorStop(0.42, `rgba(255, 132, 34, ${0.9 * flicker})`);
        fireGrad.addColorStop(1, "rgba(110, 22, 8, 0.85)");

        ctx.fillStyle = fireGrad;
        ctx.fillRect(mouthX, mouthY, mouthW, mouthH);

        // Animated licking flame tongues
        for (let k = -2; k <= 2; k += 1) {
          const fx = f.x + k * (mouthW * 0.16);
          const fh = mouthH * (0.48 + Math.sin(this.elapsed * 11 + k * 1.7) * 0.18);
          ctx.fillStyle = k % 2 === 0 ? "#ffd875" : "#ff8833";
          ctx.beginPath();
          ctx.moveTo(fx - 5, mouthY + mouthH);
          ctx.quadraticCurveTo(fx + Math.sin(this.elapsed * 14 + k) * 3, mouthY + mouthH - fh, fx + 5, mouthY + mouthH);
          ctx.closePath();
          ctx.fill();
        }

        // Iron grate bars
        ctx.strokeStyle = "#171417";
        ctx.lineWidth = 3;
        for (let bx = mouthX + 10; bx < mouthX + mouthW; bx += 14) {
          ctx.beginPath();
          ctx.moveTo(bx, mouthY);
          ctx.lineTo(bx, mouthY + mouthH);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    renderEmberCoreShrine(ctx, f, flicker) {
      const outerR = Math.max(f.width, f.height) * 0.5;
      ctx.save();
      ctx.translate(f.x, f.y);

      // Colossal molten ember core aura illuminating the entire ancient forge
      const auraR = outerR * 2.5;
      const aura = ctx.createRadialGradient(0, 0, outerR * 0.2, 0, 0, auraR);
      aura.addColorStop(0, `rgba(255, 200, 92, ${0.46 * flicker})`);
      aura.addColorStop(0.42, `rgba(255, 96, 28, ${0.28 * flicker})`);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Ancient magma conduits radiating across the 4 cardinal bridges
      ctx.strokeStyle = `rgba(255, 138, 42, ${0.48 * flicker})`;
      ctx.lineWidth = 4;
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 2) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * outerR, Math.sin(a) * outerR);
        ctx.lineTo(Math.cos(a) * (outerR + 58), Math.sin(a) * (outerR + 58));
        ctx.stroke();
      }

      // Stepped obsidian & bronze ancient core dais
      ctx.fillStyle = "#19151c";
      ctx.strokeStyle = "#e09f45";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 198, 92, ${0.65 * flicker})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, outerR - 8, this.elapsed * 0.35, this.elapsed * 0.35 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
    }

    renderCentralFurnace(ctx, f, flicker) {
      const outerR = Math.max(f.width, f.height) * 0.5;
      const fireR = outerR * 0.72;
      ctx.save();
      ctx.translate(f.x, f.y);

      // Wide ambient inferno glow radiating over surrounding chasm & walkways
      const auraR = outerR * 2.4;
      const aura = ctx.createRadialGradient(0, 0, fireR * 0.3, 0, 0, auraR);
      aura.addColorStop(0, `rgba(255, 118, 34, ${0.52 * flicker})`);
      aura.addColorStop(0.42, `rgba(218, 52, 16, ${0.26 * flicker})`);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Cast stone shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.58)";
      ctx.beginPath();
      ctx.arc(4, 6, outerR + 3, 0, Math.PI * 2);
      ctx.fill();

      // Heavy cast-iron & basalt crucible casing
      const shellGrad = ctx.createRadialGradient(-outerR * 0.25, -outerR * 0.25, 8, 0, 0, outerR);
      shellGrad.addColorStop(0, "#3b3235");
      shellGrad.addColorStop(0.75, "#231e24");
      shellGrad.addColorStop(1, "#141216");
      ctx.fillStyle = shellGrad;
      ctx.strokeStyle = "#c87b36";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, outerR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Outer bronze bolt ring
      ctx.fillStyle = "#e09a48";
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (outerR - 7), Math.sin(a) * (outerR - 7), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Roaring molten pit inside central cauldron
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, fireR);
      coreGrad.addColorStop(0, `rgba(255, 246, 188, ${0.98 * flicker})`);
      coreGrad.addColorStop(0.45, `rgba(255, 134, 34, ${0.96 * flicker})`);
      coreGrad.addColorStop(0.78, "rgba(218, 42, 14, 0.94)");
      coreGrad.addColorStop(1, "rgba(68, 12, 8, 0.96)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, fireR, 0, Math.PI * 2);
      ctx.fill();

      // Swirling orange & red flame tongues inside cauldron
      for (let k = 0; k < 7; k += 1) {
        const baseA = (k * Math.PI * 2) / 7 + this.elapsed * 0.85;
        const wave = Math.sin(this.elapsed * 10 + k * 1.9);
        const tipR = fireR * (0.45 + Math.abs(wave) * 0.42);
        ctx.fillStyle = k % 2 === 0 ? "rgba(255, 212, 92, 0.78)" : "rgba(255, 76, 26, 0.8)";
        ctx.beginPath();
        ctx.moveTo(Math.cos(baseA - 0.3) * (fireR * 0.86), Math.sin(baseA - 0.3) * (fireR * 0.86));
        ctx.quadraticCurveTo(
          Math.cos(baseA + wave * 0.15) * (tipR * 0.35),
          Math.sin(baseA + wave * 0.15) * (tipR * 0.35),
          Math.cos(baseA + 0.3) * (fireR * 0.86),
          Math.sin(baseA + 0.3) * (fireR * 0.86)
        );
        ctx.closePath();
        ctx.fill();
      }

      // Heavy iron containment grate over central furnace
      ctx.strokeStyle = "#19151a";
      ctx.lineWidth = 3.5;
      for (let i = -1; i <= 1; i += 2) {
        const off = i * fireR * 0.36;
        ctx.beginPath();
        ctx.moveTo(-fireR * 0.85, off);
        ctx.lineTo(fireR * 0.85, off);
        ctx.moveTo(off, -fireR * 0.85);
        ctx.lineTo(off, fireR * 0.85);
        ctx.stroke();
      }

      ctx.strokeStyle = "#8a5c32";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, fireR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    renderProps(ctx, props) {
      for (let i = 0; i < props.length; i += 1) {
        const prop = props[i];
        if (prop.type === "anvil") this.drawAnvil(ctx, prop.x, prop.y);
        else if (prop.type === "trough") this.drawQuenchTrough(ctx, prop.x, prop.y);
        else if (prop.type === "toolRack") this.drawToolRack(ctx, prop.x, prop.y);
        else if (prop.type === "workbench") this.drawWorkbench(ctx, prop.x, prop.y);
        else if (prop.type === "bellows") this.drawBellows(ctx, prop.x, prop.y);
      }
    }

    drawBellows(ctx, x, y) {
      const pump = 0.88 + Math.sin(this.elapsed * 2.4) * 0.12;
      ctx.save();
      ctx.translate(x, y);

      // Iron nozzle pointing right toward the furnace
      ctx.fillStyle = "#484e5e";
      ctx.strokeStyle = "#8d96ab";
      ctx.lineWidth = 1.5;
      ctx.fillRect(10, -4, 18, 8);
      ctx.strokeRect(10, -4, 18, 8);

      // Pleated leather blacksmith bellows body
      ctx.fillStyle = "#3a251a";
      ctx.strokeStyle = "#a87438";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -16 * pump);
      ctx.lineTo(12, -8);
      ctx.lineTo(12, 8);
      ctx.lineTo(-22, 16 * pump);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brass pleat ribs
      ctx.strokeStyle = "#7a5328";
      ctx.lineWidth = 1.4;
      for (let rx = -14; rx <= 2; rx += 8) {
        const halfH = (12 - (rx + 14) * 0.28) * pump;
        ctx.beginPath();
        ctx.moveTo(rx, -halfH);
        ctx.lineTo(rx, halfH);
        ctx.stroke();
      }

      ctx.restore();
    }

    drawAnvil(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);

      // Timber stump base
      ctx.fillStyle = "#3c281c";
      ctx.strokeStyle = "#664631";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-16, -12, 32, 24);
      ctx.strokeRect(-16, -12, 32, 24);

      // Forged iron anvil silhouette
      ctx.fillStyle = "#484e5e";
      ctx.strokeStyle = "#8d96ab";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-19, -4);
      ctx.lineTo(-10, -9);
      ctx.lineTo(13, -9);
      ctx.lineTo(20, -2);
      ctx.lineTo(11, 5);
      ctx.lineTo(-11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Resting hammer handle
      ctx.strokeStyle = "#9c6d3b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(9, 8);
      ctx.stroke();

      ctx.restore();
    }

    drawQuenchTrough(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);

      ctx.fillStyle = "#2d2a2e";
      ctx.strokeStyle = "#7a5b3a";
      ctx.lineWidth = 2;
      ctx.fillRect(-22, -12, 44, 24);
      ctx.strokeRect(-22, -12, 44, 24);

      // Quenching water shimmer
      const shimmer = 0.75 + Math.sin(this.elapsed * 3.5) * 0.2;
      ctx.fillStyle = `rgba(66, 138, 150, ${0.65 * shimmer})`;
      ctx.fillRect(-18, -8, 36, 16);
      ctx.restore();
    }

    drawToolRack(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#2b2421";
      ctx.strokeStyle = "#6b5035";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-10, -26, 20, 52);
      ctx.strokeRect(-10, -26, 20, 52);

      // Tongs & hammers
      ctx.strokeStyle = "#8d95a8";
      ctx.lineWidth = 2;
      for (let ty = -16; ty <= 16; ty += 16) {
        ctx.beginPath();
        ctx.moveTo(-5, ty);
        ctx.lineTo(6, ty);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawWorkbench(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#3a291d";
      ctx.strokeStyle = "#7c5838";
      ctx.lineWidth = 2;
      ctx.fillRect(-34, -14, 68, 28);
      ctx.strokeRect(-34, -14, 68, 28);

      // Brass calipers & spare gear ring on bench
      ctx.strokeStyle = "#d49b4b";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-14, 0, 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#8a94a6";
      ctx.fillRect(6, -5, 18, 10);
      ctx.restore();
    }
  }

  ns.Environment = Environment;
})(window.G1350);
