window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry, Player, Theodolite, Gear, Hazard } = ns;

  /**
   * Owns all entities, spatial geometry, beam simulation, and completion checks
   * for a single playable sector.
   */
  class Level {
    constructor(config) {
      this.config = config;
      this.id = config.id;
      this.name = config.name;
      this.bounds = { ...config.bounds };
      this.walls = config.walls.map((w) => ({ ...w }));
      this.mirrors = (config.mirrors || []).map((m) => ({ ...m }));
      this.exit = { ...config.exit };

      this.player = new Player(config.playerSpawn);
      this.theodolites = config.theodolites.map((t) => new Theodolite(t));
      this.gears = config.gears.map((g) => new Gear(g));
      this.hazards = (config.hazards || []).map((h) => new Hazard(h));
      this.environment = ns.Environment ? new ns.Environment(config) : null;
      this.operatorMode = config.operatorMode !== false;

      this.exitUnlocked = false;
      this.status = "playing"; // "playing" | "hazard_hit" | "complete"
      this.elapsedTime = 0;
    }

    reset() {
      this.player.reset();
      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].reset();
      }
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].reset();
      }
      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].reset();
      }
      if (this.environment) {
        this.environment.reset();
      }
      this.exitUnlocked = false;
      this.status = "playing";
      this.elapsedTime = 0;
    }

    update(dt, input) {
      if (this.environment) {
        this.environment.update(dt);
      }
      if (this.status !== "playing") return;

      this.elapsedTime += dt;

      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].update(dt);
      }

      const activeTheo = this.getActiveTheodolite();
      if (this.operatorMode && activeTheo) {
        this.player.updateOperator(dt, activeTheo, input);
      } else {
        const solidObstacles = this.theodolites.concat(this.gears);
        this.player.update(dt, input, this.bounds, this.walls, solidObstacles);

        for (let i = 0; i < this.hazards.length; i += 1) {
          if (this.hazards[i].hitsPlayer(this.player)) {
            this.status = "hazard_hit";
            return;
          }
        }
      }

      const traceContext = {
        bounds: this.bounds,
        walls: this.walls,
        mirrors: this.mirrors,
        gears: this.gears,
        hazards: this.hazards
      };

      const litGears = new Set();
      for (let i = 0; i < this.theodolites.length; i += 1) {
        const theo = this.theodolites[i];
        theo.update(dt, this.player, input, traceContext);
        theo.laser.hitGears.forEach((gear) => litGears.add(gear));
      }

      let energizedCount = 0;
      for (let i = 0; i < this.gears.length; i += 1) {
        const gear = this.gears[i];
        gear.update(dt, litGears.has(gear));
        if (gear.isEnergized) energizedCount += 1;
      }

      this.exitUnlocked = this.gears.length > 0 && energizedCount === this.gears.length;

      if (this.exitUnlocked) {
        const reachedExit = Geometry.circlesOverlap(
          this.player.x,
          this.player.y,
          this.player.radius,
          this.exit.x,
          this.exit.y,
          this.exit.radius * 0.75
        );
        if (reachedExit) {
          this.status = "complete";
        }
      }
    }

    getEnergizedGearCount() {
      let count = 0;
      for (let i = 0; i < this.gears.length; i += 1) {
        if (this.gears[i].isEnergized) count += 1;
      }
      return count;
    }

    getActiveTheodolite() {
      return this.theodolites.find((t) => t.isPlayerNear) || this.theodolites[0] || null;
    }

    aimActiveTheodolite(worldX, worldY) {
      const theo = this.getActiveTheodolite();
      if (theo) {
        theo.setAimToward(worldX, worldY);
      }
    }

    activateActiveTheodolite() {
      const theo = this.getActiveTheodolite();
      if (!theo) return null;
      const activated = theo.toggleActivated();
      return { activated, isAligned: theo.isAligned };
    }

    getActiveBearingText() {
      const target = this.getActiveTheodolite();
      return target ? `${target.getBearingDegrees()}°` : "---°";
    }

    getActiveScopeStatus() {
      const target = this.getActiveTheodolite();
      if (!target) return { label: "OFFLINE", aligned: false, activated: false };
      if (target.isAligned && target.isActivated) {
        return { label: "LOCKED ON", aligned: true, activated: true };
      }
      if (target.isAligned) {
        return { label: "ALIGNED", aligned: true, activated: false };
      }
      if (target.isActivated) {
        return { label: "FIRING", aligned: false, activated: true };
      }
      return { label: "AIMING", aligned: false, activated: false };
    }

    render(ctx) {
      if (this.environment) {
        this.environment.renderBackground(ctx);
      } else {
        this.renderFloorGrid(ctx);
      }

      this.renderExit(ctx);

      if (this.environment) {
        this.environment.renderWalls(ctx, this.walls);
      } else {
        this.renderWalls(ctx);
      }

      this.renderMirrors(ctx);

      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].render(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].renderLaser(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx);
      }

      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].render(ctx, this.elapsedTime);
      }

      this.player.render(ctx);
      this.renderWorldHints(ctx);

      if (this.environment) {
        this.environment.renderForeground(ctx);
      }
    }

    renderFloorGrid(ctx) {
      const { width, height } = this.bounds;
      ctx.fillStyle = "#11151e";
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural survey grid
      ctx.strokeStyle = "rgba(138, 183, 194, 0.06)";
      ctx.lineWidth = 1;
      const step = 40;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Sector watermark label
      ctx.fillStyle = "rgba(243, 234, 216, 0.16)";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.fillText(this.name.toUpperCase(), 72, 466);
    }

    renderWalls(ctx) {
      for (let i = 0; i < this.walls.length; i += 1) {
        const w = this.walls[i];
        ctx.fillStyle = "#262c3a";
        ctx.fillRect(w.x, w.y, w.width, w.height);

        ctx.strokeStyle = "#485266";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.width - 1, w.height - 1);
      }
    }

    renderMirrors(ctx) {
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        ctx.strokeStyle = "#9de0ea";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
      }
    }

    renderExit(ctx) {
      const { x, y, radius } = this.exit;
      ctx.save();
      ctx.translate(x, y);

      if (this.exitUnlocked) {
        const pulse = 0.85 + Math.sin(this.elapsedTime * 5) * 0.15;
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.45);
        grad.addColorStop(0, "rgba(125, 255, 179, 0.7)");
        grad.addColorStop(1, "rgba(77, 166, 169, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.45 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = this.exitUnlocked ? "#193637" : "#1a1f29";
      ctx.strokeStyle = this.exitUnlocked ? "#7dffb3" : "#566178";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.exitUnlocked ? "#7dffb3" : "#78839a";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.exitUnlocked ? "EXIT" : "LOCKED", 0, 0);

      ctx.restore();
    }

    renderWorldHints(ctx) {
      for (let i = 0; i < this.theodolites.length; i += 1) {
        const theo = this.theodolites[i];
        if (theo.locked) continue;

        ctx.save();
        ctx.fillStyle = "rgba(14, 16, 21, 0.88)";
        ctx.strokeStyle = theo.isAligned ? "#7dffb3" : "#d49b4b";
        ctx.lineWidth = 1.2;

        const stateTag = theo.isAligned ? "ALIGNED" : theo.isActivated ? "ACTIVE" : "STANDBY";
        const label = `${theo.getBearingDegrees()}°  •  ${stateTag}`;
        ctx.font = "600 11px 'Segoe UI', sans-serif";
        const boxW = ctx.measureText(label).width + 16;
        const boxX = theo.x - boxW / 2;
        const boxY = theo.y - theo.radius - 36;
        ctx.fillRect(boxX, boxY, boxW, 20);
        ctx.strokeRect(boxX, boxY, boxW, 20);
        ctx.fillStyle = theo.isAligned ? "#7dffb3" : "#ffcb77";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, theo.x, boxY + 10);
        ctx.restore();
      }
    }
  }

  ns.Level = Level;
})(window.G1350);
