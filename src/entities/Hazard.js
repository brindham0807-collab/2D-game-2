window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Environmental hazard: static/timed Thermal Vent OR smooth patrolling
   * Moving Charcoal Draft along a predefined waypoint path with smoky/ember visuals,
   * beam blocking/disruption, and proximity warning indicators.
   */
  class Hazard {
    constructor({
      id = "hazard-1",
      kind = "vent", // "vent" | "charcoal_draft"
      x,
      y,
      radius = 24,
      cyclePeriod = 0,
      activeRatio = 1,
      phaseOffset = 0,
      blocksBeam = false,
      disruptsLaser = false,
      waypoints = null,
      loopPatrol = false,
      speed = 60,
      patrolPhase = 0,
      pauseAtStart = 0,
      pauseAtEnd = 0,
      preMoveWarningSec = 0.65,
      warningRadius = 68,
      label = "Thermal Vent"
    }) {
      this.id = id;
      this.kind = kind;
      this.spawnX = x;
      this.spawnY = y;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.cyclePeriod = cyclePeriod;
      this.activeRatio = activeRatio;
      this.phaseOffset = phaseOffset;
      this.blocksBeam = blocksBeam || kind === "charcoal_draft";
      this.disruptsLaser = disruptsLaser || kind === "charcoal_draft";
      this.waypoints = Array.isArray(waypoints) && waypoints.length >= 2
        ? waypoints.map((wp) => ({ x: wp.x, y: wp.y }))
        : null;
      this.loopPatrol = Boolean(loopPatrol && this.waypoints && this.waypoints.length >= 3);
      this.speed = speed;
      this.patrolPhase = patrolPhase;
      this.pauseAtStart = Math.max(0, pauseAtStart);
      this.pauseAtEnd = Math.max(0, pauseAtEnd);
      this.preMoveWarningSec = Math.max(0, preMoveWarningSec);
      this.warningRadius = warningRadius;
      this.label = label;

      this.timer = 0;
      this.isActive = true;
      this.isPausedAtWaypoint = false;
      this.isAboutToMove = false;
      this.moveHintDx = 0;
      this.moveHintDy = 0;
      this.isApproachingCritical = false;
      this.isInterceptingBeam = false;
      this.collisionPulse = 0;
      this.smokeParticles = [];
      this.smokeTimer = 0;

      this.totalPathLength = this.computePathLength();
      this.updatePatrolPosition();
    }

    computePathLength() {
      if (!this.waypoints) return 0;
      let len = 0;
      for (let i = 1; i < this.waypoints.length; i += 1) {
        len += Geometry.distance(
          this.waypoints[i - 1].x,
          this.waypoints[i - 1].y,
          this.waypoints[i].x,
          this.waypoints[i].y
        );
      }
      if (this.loopPatrol && this.waypoints.length >= 3) {
        const last = this.waypoints[this.waypoints.length - 1];
        const first = this.waypoints[0];
        len += Geometry.distance(last.x, last.y, first.x, first.y);
      }
      return len;
    }

    reset() {
      this.timer = 0;
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.isPausedAtWaypoint = false;
      this.isAboutToMove = false;
      this.moveHintDx = 0;
      this.moveHintDy = 0;
      this.isApproachingCritical = false;
      this.isInterceptingBeam = false;
      this.collisionPulse = 0;
      this.smokeParticles = [];
      this.smokeTimer = 0;
      this.updateActiveState();
      this.updatePatrolPosition();
    }

    triggerCollisionEffect() {
      this.collisionPulse = 1;
      for (let i = 0; i < 14; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 95;
        this.smokeParticles.push({
          x: this.x,
          y: this.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 2.2 + Math.random() * 2.4,
          life: 0,
          maxLife: 0.38 + Math.random() * 0.25,
          isEmber: true
        });
      }
    }

    update(dt) {
      this.timer += dt;
      this.updateActiveState();
      this.updatePatrolPosition();
      if (this.collisionPulse > 0) {
        this.collisionPulse = Math.max(0, this.collisionPulse - dt * 2.2);
      }

      if (this.kind === "charcoal_draft") {
        this.updateSmokeParticles(dt);
      }
    }

    updateActiveState() {
      if (this.cyclePeriod <= 0) {
        this.isActive = true;
        return;
      }
      const phase = ((this.timer + this.phaseOffset) % this.cyclePeriod) / this.cyclePeriod;
      this.isActive = phase < this.activeRatio;
    }

    /**
     * Deterministic smooth ping-pong or closed-loop movement along predefined waypoints
     * with pre-movement telegraph warnings at endpoint pauses.
     */
    updatePatrolPosition() {
      if (!this.waypoints || this.totalPathLength <= 0 || this.speed <= 0) return;

      this.isAboutToMove = false;
      this.moveHintDx = 0;
      this.moveHintDy = 0;

      if (this.loopPatrol && this.waypoints.length >= 3) {
        const cycleMoveSec = this.totalPathLength / this.speed;
        const cycleSec = this.pauseAtStart + cycleMoveSec;
        const t = (this.timer + this.patrolPhase * cycleSec) % cycleSec;

        let targetDist = 0;
        if (t < this.pauseAtStart) {
          this.isPausedAtWaypoint = true;
          if (this.pauseAtStart - t <= this.preMoveWarningSec) {
            this.isAboutToMove = true;
            const nx = this.waypoints[1].x - this.waypoints[0].x;
            const ny = this.waypoints[1].y - this.waypoints[0].y;
            const len = Math.hypot(nx, ny) || 1;
            this.moveHintDx = nx / len;
            this.moveHintDy = ny / len;
          }
        } else {
          this.isPausedAtWaypoint = false;
          const u = (t - this.pauseAtStart) / cycleMoveSec;
          targetDist = u * this.totalPathLength;
        }

        const loopPts = this.waypoints.concat([this.waypoints[0]]);
        for (let i = 1; i < loopPts.length; i += 1) {
          const p0 = loopPts[i - 1];
          const p1 = loopPts[i];
          const segLen = Geometry.distance(p0.x, p0.y, p1.x, p1.y);
          if (targetDist <= segLen || i === loopPts.length - 1) {
            const frac = segLen > 0 ? Geometry.clamp(targetDist / segLen, 0, 1) : 0;
            this.x = Geometry.lerp(p0.x, p1.x, frac);
            this.y = Geometry.lerp(p0.y, p1.y, frac);
            break;
          }
          targetDist -= segLen;
        }
        return;
      }

      const oneWaySec = this.totalPathLength / this.speed;
      const cycleSec = this.pauseAtStart + oneWaySec + this.pauseAtEnd + oneWaySec;
      const t = (this.timer + this.patrolPhase * cycleSec) % cycleSec;

      let eased = 0;
      if (t < this.pauseAtStart) {
        eased = 0;
        this.isPausedAtWaypoint = true;
        if (this.pauseAtStart - t <= this.preMoveWarningSec) {
          this.isAboutToMove = true;
          const nx = this.waypoints[1].x - this.waypoints[0].x;
          const ny = this.waypoints[1].y - this.waypoints[0].y;
          const len = Math.hypot(nx, ny) || 1;
          this.moveHintDx = nx / len;
          this.moveHintDy = ny / len;
        }
      } else if (t < this.pauseAtStart + oneWaySec) {
        const u = (t - this.pauseAtStart) / oneWaySec;
        eased = 0.5 - 0.5 * Math.cos(u * Math.PI);
        this.isPausedAtWaypoint = false;
      } else if (t < this.pauseAtStart + oneWaySec + this.pauseAtEnd) {
        eased = 1;
        this.isPausedAtWaypoint = true;
        const endPauseDone = t - (this.pauseAtStart + oneWaySec);
        if (this.pauseAtEnd - endPauseDone <= this.preMoveWarningSec) {
          this.isAboutToMove = true;
          const n = this.waypoints.length;
          const nx = this.waypoints[n - 2].x - this.waypoints[n - 1].x;
          const ny = this.waypoints[n - 2].y - this.waypoints[n - 1].y;
          const len = Math.hypot(nx, ny) || 1;
          this.moveHintDx = nx / len;
          this.moveHintDy = ny / len;
        }
      } else {
        const u = (t - this.pauseAtStart - oneWaySec - this.pauseAtEnd) / oneWaySec;
        eased = 0.5 - 0.5 * Math.cos((1 - u) * Math.PI);
        this.isPausedAtWaypoint = false;
      }

      let targetDist = eased * this.totalPathLength;

      for (let i = 1; i < this.waypoints.length; i += 1) {
        const p0 = this.waypoints[i - 1];
        const p1 = this.waypoints[i];
        const segLen = Geometry.distance(p0.x, p0.y, p1.x, p1.y);
        if (targetDist <= segLen || i === this.waypoints.length - 1) {
          const frac = segLen > 0 ? Geometry.clamp(targetDist / segLen, 0, 1) : 0;
          this.x = Geometry.lerp(p0.x, p1.x, frac);
          this.y = Geometry.lerp(p0.y, p1.y, frac);
          break;
        }
        targetDist -= segLen;
      }
    }

    updateSmokeParticles(dt) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.06;
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * (this.radius * 0.55);
        this.smokeParticles.push({
          x: this.x + Math.cos(a) * r,
          y: this.y + Math.sin(a) * r,
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 18,
          size: 3 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          isEmber: Math.random() > 0.52
        });
      }

      for (let i = this.smokeParticles.length - 1; i >= 0; i -= 1) {
        const p = this.smokeParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.smokeParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.isEmber) p.size += dt * 4;
      }
    }

    hitsPlayer(player) {
      if (!this.isActive) return false;
      return Geometry.circlesOverlap(player.x, player.y, player.radius * 0.8, this.x, this.y, this.radius * 0.82);
    }

    render(ctx, elapsedTime) {
      if (this.kind === "charcoal_draft") {
        this.renderCharcoalDraft(ctx, elapsedTime);
        return;
      }
      this.renderThermalVent(ctx, elapsedTime);
    }

    renderCharcoalDraft(ctx, elapsedTime) {
      ctx.save();

      // 1. Predefined patrol track so player can read the draft's path clearly
      if (this.waypoints && this.waypoints.length >= 2) {
        ctx.strokeStyle = this.isApproachingCritical || this.isInterceptingBeam
          ? "rgba(255, 110, 64, 0.32)"
          : "rgba(180, 110, 74, 0.2)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(this.waypoints[0].x, this.waypoints[0].y);
        for (let i = 1; i < this.waypoints.length; i += 1) {
          ctx.lineTo(this.waypoints[i].x, this.waypoints[i].y);
        }
        if (this.loopPatrol) {
          ctx.closePath();
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Endpoint anchors
        for (let i = 0; i < this.waypoints.length; i += 1) {
          ctx.fillStyle = "rgba(255, 128, 64, 0.35)";
          ctx.beginPath();
          ctx.arc(this.waypoints[i].x, this.waypoints[i].y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Smoky ash & glowing ember wake
      for (let i = 0; i < this.smokeParticles.length; i += 1) {
        const p = this.smokeParticles[i];
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha * (p.isEmber ? 0.9 : 0.42);
        ctx.fillStyle = p.isEmber ? "#ff8833" : "#221a1c";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.translate(this.x, this.y);

      const pulse = 0.85 + Math.sin(elapsedTime * 10 + this.patrolPhase * 6) * 0.15;

      // 3. Critical-area warning pulse ring & collision burst ring
      if (this.collisionPulse > 0.02) {
        const burstR = this.radius + (1 - this.collisionPulse) * 24;
        ctx.strokeStyle = `rgba(255, 84, 62, ${this.collisionPulse * 0.95})`;
        ctx.lineWidth = 3 * this.collisionPulse;
        ctx.beginPath();
        ctx.arc(0, 0, burstR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (this.isApproachingCritical || this.isInterceptingBeam || this.isAboutToMove) {
        const warnR = this.radius + 8 + Math.sin(elapsedTime * 14) * 3;
        ctx.strokeStyle = this.isInterceptingBeam
          ? "rgba(255, 72, 72, 0.9)"
          : this.isAboutToMove
            ? "rgba(255, 206, 86, 0.92)"
            : "rgba(255, 152, 56, 0.78)";
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, warnR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (this.isAboutToMove && (this.moveHintDx !== 0 || this.moveHintDy !== 0)) {
          const ax = this.moveHintDx * (this.radius + 17);
          const ay = this.moveHintDy * (this.radius + 17);
          const angle = Math.atan2(this.moveHintDy, this.moveHintDx);
          ctx.fillStyle = "#ffd27d";
          ctx.beginPath();
          ctx.moveTo(ax + Math.cos(angle) * 6, ay + Math.sin(angle) * 6);
          ctx.lineTo(ax + Math.cos(angle + 2.4) * 6, ay + Math.sin(angle + 2.4) * 6);
          ctx.lineTo(ax + Math.cos(angle - 2.4) * 6, ay + Math.sin(angle - 2.4) * 6);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 4. Outer smoky charcoal cloud aura
      const cloudGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, this.radius * 1.45);
      cloudGrad.addColorStop(0, `rgba(255, 128, 42, ${0.85 * pulse})`);
      cloudGrad.addColorStop(0.45, `rgba(214, 48, 34, ${0.65 * pulse})`);
      cloudGrad.addColorStop(0.75, "rgba(38, 22, 24, 0.72)");
      cloudGrad.addColorStop(1, "rgba(20, 12, 14, 0)");
      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // 5. Rotating dying-charcoal cinder ring
      ctx.save();
      ctx.rotate(elapsedTime * 2.2);
      ctx.fillStyle = "#2b1616";
      ctx.strokeStyle = this.isInterceptingBeam ? "#ff6854" : "#ff7b36";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing ember cracks inside charcoal core
      ctx.strokeStyle = "#ffb84d";
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k += 1) {
        const a = (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a) * (this.radius * 0.56), Math.sin(a) * (this.radius * 0.56));
        ctx.stroke();
      }
      ctx.restore();

      // 6. Warning label when approaching, about to surge, or blocking beam
      if (this.isInterceptingBeam || this.isApproachingCritical || this.isAboutToMove) {
        ctx.font = "700 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.isInterceptingBeam
          ? "#ff7b7b"
          : this.isAboutToMove
            ? "#ffd27d"
            : "#ffb870";
        ctx.fillText(
          this.isInterceptingBeam ? "BEAM BLOCKED" : this.isAboutToMove ? "MOVING SOON" : "DRAFT NEAR",
          0,
          -this.radius - 13
        );
      }

      ctx.restore();
    }

    renderThermalVent(ctx, elapsedTime) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Outer vent casing
      ctx.fillStyle = "#1d1a21";
      ctx.strokeStyle = this.isActive ? "#e84855" : "#4b5263";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (this.isActive) {
        const pulse = 0.8 + Math.sin(elapsedTime * 8 + this.phaseOffset) * 0.2;
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, this.radius * 0.95);
        grad.addColorStop(0, "rgba(255, 220, 140, 0.95)");
        grad.addColorStop(0.5, `rgba(232, 72, 85, ${0.72 * pulse})`);
        grad.addColorStop(1, "rgba(232, 72, 85, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.95, 0, Math.PI * 2);
        ctx.fill();

        // Cross warning grate
        ctx.strokeStyle = "rgba(25, 16, 18, 0.85)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-this.radius * 0.55, -this.radius * 0.55);
        ctx.lineTo(this.radius * 0.55, this.radius * 0.55);
        ctx.moveTo(this.radius * 0.55, -this.radius * 0.55);
        ctx.lineTo(-this.radius * 0.55, this.radius * 0.55);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#2b303d";
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  ns.Hazard = Hazard;
})(window.G1350);
