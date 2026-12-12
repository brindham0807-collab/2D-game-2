window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry, Laser, LaserEmitter } = ns;

  /**
   * Mechanical transit scope ("Cinder-Hearth Theodolite") with constrained
   * rotation limits, smooth damping, live aiming line & reticle indicator,
   * alignment feedback, and Spacebar/Interact activation for the ember beam.
   */
  class Theodolite {
    constructor({
      id = "theo-1",
      name = "Cinder-Hearth Theodolite",
      x,
      y,
      angleDeg = 270,
      minAngleDeg = 0,
      maxAngleDeg = 360,
      targetAnglesDeg = [],
      alignmentToleranceDeg = 2.5,
      radius = 24,
      interactRadius = 64,
      rotationSpeedDeg = 90,
      activated = false,
      locked = false,
      extraEmitters = []
    }) {
      this.id = id;
      this.name = name;
      this.x = x;
      this.y = y;

      this.hasLimits = maxAngleDeg - minAngleDeg < 360;
      this.minAngle = Geometry.degToRad(minAngleDeg);
      this.maxAngle = Geometry.degToRad(maxAngleDeg);

      const initRad = Geometry.degToRad(angleDeg);
      this.initialAngle = this.hasLimits
        ? Geometry.clamp(initRad, this.minAngle, this.maxAngle)
        : Geometry.normalizeAngle(initRad);

      this.angle = this.initialAngle;
      this.targetAngle = this.initialAngle;

      this.targetAnglesRad = targetAnglesDeg.map((d) => Geometry.degToRad(d));
      this.alignmentToleranceRad = Geometry.degToRad(alignmentToleranceDeg);

      this.radius = radius;
      this.interactRadius = interactRadius;
      this.rotationSpeed = Geometry.degToRad(rotationSpeedDeg);

      this.initialActivated = activated;
      this.isActivated = activated;
      this.locked = locked;
      this.isPlayerNear = true;
      this.angularVelocity = 0;
      this.isAligned = false;
      this.isBlocked = false;
      this.isMissingTarget = false;
      this.alignmentGlow = 0;
      this.alignSnapPulse = 0;
      this.activationPulse = 0;

      this.aimBeam = new Laser({ maxBounces: 6, color: "#ff9f43" });
      this.emitter = new LaserEmitter({
        id: `${id}-emitter`,
        x,
        y,
        angle: this.angle,
        activated,
        standalone: false,
        maxBounces: 6,
        color: "#ff6a2b"
      });
      this.laser = this.emitter.laser;
      this.extraEmitters = (Array.isArray(extraEmitters) ? extraEmitters : []).map((cfg, idx) => {
        const offsetRad = Geometry.degToRad(cfg.angleOffsetDeg || 180);
        return {
          offsetRad,
          aimBeam: new Laser({ maxBounces: 6, color: cfg.aimColor || "#ff9f43" }),
          emitter: new LaserEmitter({
            id: `${id}-extra-${idx + 1}`,
            x,
            y,
            angle: this.angle + offsetRad,
            activated,
            standalone: false,
            maxBounces: 6,
            color: cfg.color || "#ff6a2b"
          })
        };
      });
    }

    reset() {
      this.angle = this.initialAngle;
      this.targetAngle = this.initialAngle;
      this.angularVelocity = 0;
      this.emitter.reset();
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        this.extraEmitters[i].emitter.reset();
        this.extraEmitters[i].aimBeam.clear();
      }
      this.isActivated = this.emitter.isActivated;
      this.isAligned = false;
      this.isBlocked = false;
      this.isMissingTarget = false;
      this.alignmentGlow = 0;
      this.alignSnapPulse = 0;
      this.activationPulse = 0;
    }

    toggleActivated() {
      if (this.locked) return this.isActivated;
      this.isActivated = this.emitter.toggleActivated();
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        this.extraEmitters[i].emitter.setActivated(this.isActivated);
      }
      this.activationPulse = 1;
      return this.isActivated;
    }

    setAimToward(worldX, worldY) {
      if (this.locked) return;
      const pointerAngle = Math.atan2(worldY - this.y, worldX - this.x);
      if (this.hasLimits) {
        this.targetAngle = Geometry.clampAngleToArc(pointerAngle, this.minAngle, this.maxAngle);
      } else {
        const diff = Geometry.shortestAngleDiff(this.targetAngle, pointerAngle);
        this.targetAngle += diff;
      }
    }

    applyGearMomentum(deltaAngleRad) {
      if (!deltaAngleRad) return;
      this.targetAngle += deltaAngleRad;
      this.angle += deltaAngleRad;
      if (this.hasLimits) {
        this.targetAngle = Geometry.clamp(this.targetAngle, this.minAngle, this.maxAngle);
        this.angle = Geometry.clamp(this.angle, this.minAngle, this.maxAngle);
      }
      const muzzleOffset = this.radius + 7;
      this.emitter.setPose(
        this.x + Math.cos(this.angle) * muzzleOffset,
        this.y + Math.sin(this.angle) * muzzleOffset,
        this.angle
      );
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        const ex = this.extraEmitters[i];
        const a = this.angle + ex.offsetRad;
        ex.emitter.setPose(
          this.x + Math.cos(a) * muzzleOffset,
          this.y + Math.sin(a) * muzzleOffset,
          a
        );
      }
    }

    getBearingDegrees() {
      const deg = Math.round(Geometry.radToDeg(Geometry.normalizeAngle(this.angle))) % 360;
      return String(deg).padStart(3, "0");
    }

    getSignedAngleDegrees() {
      return Math.round(Geometry.radToDeg(this.angle));
    }

    getDirectionVector() {
      return {
        dx: Math.cos(this.angle),
        dy: Math.sin(this.angle)
      };
    }

    isAtMinLimit() {
      return this.hasLimits && this.angle <= this.minAngle + 0.002;
    }

    isAtMaxLimit() {
      return this.hasLimits && this.angle >= this.maxAngle - 0.002;
    }

    update(dt, player, input, traceContext) {
      const dist = Geometry.distance(player.x, player.y, this.x, this.y);
      this.isPlayerNear = dist <= this.interactRadius + player.radius + 16;

      if (!this.locked) {
        let spin = 0;
        if (input.rotateLeft) spin -= 1;
        if (input.rotateRight) spin += 1;

        if (spin !== 0) {
          this.targetAngle += spin * this.rotationSpeed * dt;
          if (this.hasLimits) {
            this.targetAngle = Geometry.clamp(this.targetAngle, this.minAngle, this.maxAngle);
          }
        }
      }

      // Smooth damped rotation toward targetAngle
      const prevAngle = this.angle;
      const smoothFactor = 1 - Math.exp(-16 * dt);
      this.angle = Geometry.lerp(this.angle, this.targetAngle, smoothFactor);
      if (this.hasLimits) {
        this.angle = Geometry.clamp(this.angle, this.minAngle, this.maxAngle);
      }
      this.angularVelocity = dt > 0 ? (this.angle - prevAngle) / dt : 0;

      if (this.activationPulse > 0) {
        this.activationPulse = Math.max(0, this.activationPulse - dt * 2.8);
      }

      // Always trace the aiming sightline immediately from the emitter muzzle
      const muzzleOffset = this.radius + 7;
      const ox = this.x + Math.cos(this.angle) * muzzleOffset;
      const oy = this.y + Math.sin(this.angle) * muzzleOffset;
      this.aimBeam.trace(ox, oy, this.angle, traceContext);

      // Update connected laser emitter position, angle, trace, and beam particles
      this.emitter.setPose(ox, oy, this.angle);
      this.emitter.update(dt, traceContext);

      let extraAimHit = false;
      let extraActiveHit = false;
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        const ex = this.extraEmitters[i];
        const ea = this.angle + ex.offsetRad;
        const eox = this.x + Math.cos(ea) * muzzleOffset;
        const eoy = this.y + Math.sin(ea) * muzzleOffset;
        ex.aimBeam.trace(eox, eoy, ea, traceContext);
        ex.emitter.setPose(eox, eoy, ea);
        ex.emitter.setActivated(this.isActivated);
        ex.emitter.update(dt, traceContext);
        if (ex.aimBeam.hitReceivers.size > 0 || ex.aimBeam.hitGears.size > 0) extraAimHit = true;
        if (ex.emitter.laser.hitReceivers.size > 0 || ex.emitter.laser.hitGears.size > 0) extraActiveHit = true;
      }

      // Alignment requires an unobstructed traced ray hitting a receiver or optical gear
      const wasAligned = this.isAligned;
      const hitsTarget = this.aimBeam.hitReceivers.size > 0 || this.aimBeam.hitGears.size > 0 || extraAimHit;
      this.isAligned = hitsTarget;
      if (!wasAligned && this.isAligned) {
        this.alignSnapPulse = 1;
      }
      if (this.alignSnapPulse > 0) {
        this.alignSnapPulse = Math.max(0, this.alignSnapPulse - dt * 2.8);
      }

      const activeHitsTarget = this.laser.hitReceivers.size > 0 || this.laser.hitGears.size > 0 || extraActiveHit;
      const tp = this.laser.terminalPoint;
      const termKind = tp ? tp.kind : null;
      const bounds = traceContext && traceContext.bounds ? traceContext.bounds : { width: 960, height: 540 };
      const isInteriorWall = termKind === "wall" && tp
        && tp.x > 64 && tp.x < bounds.width - 64
        && tp.y > 64 && tp.y < bounds.height - 64;
      this.isBlocked = this.isActivated && !activeHitsTarget && (isInteriorWall || termKind === "obstacle" || termKind === "hazard");
      this.isMissingTarget = this.isActivated && !activeHitsTarget;

      const targetGlow = this.isAligned ? 1 : 0;
      this.alignmentGlow = Geometry.lerp(this.alignmentGlow, targetGlow, 1 - Math.exp(-10 * dt));
    }

    renderLaser(ctx, elapsedTime) {
      this.renderAimingLine(ctx, elapsedTime, this.aimBeam);
      this.emitter.renderBeam(ctx, elapsedTime);
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        this.renderAimingLine(ctx, elapsedTime, this.extraEmitters[i].aimBeam);
        this.extraEmitters[i].emitter.renderBeam(ctx, elapsedTime);
      }
    }

    renderAimingLine(ctx, elapsedTime, beam = this.aimBeam) {
      const segments = beam.segments;
      if (!segments || segments.length === 0) return;

      ctx.save();

      // Subtle dashed optical sightline
      const lineColor = this.isAligned
        ? "rgba(125, 255, 179, 0.72)"
        : "rgba(255, 203, 119, 0.45)";
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = this.isAligned ? 2.2 : 1.5;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -elapsedTime * 28;

      ctx.beginPath();
      for (let i = 0; i < segments.length; i += 1) {
        const seg = segments[i];
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Aiming reticle indicator at terminal hit point
      const tip = beam.terminalPoint;
      if (tip) {
        const reticleR = this.isAligned ? 11 + Math.sin(elapsedTime * 8) * 1.5 : 8;
        ctx.translate(tip.x, tip.y);

        if (this.isAligned) {
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, reticleR * 2);
          glow.addColorStop(0, "rgba(125, 255, 179, 0.5)");
          glow.addColorStop(1, "rgba(125, 255, 179, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, reticleR * 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = this.isAligned ? "#7dffb3" : "#ffcb77";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, reticleR, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        const tick = reticleR + 4;
        ctx.beginPath();
        ctx.moveTo(-tick, 0);
        ctx.lineTo(-reticleR + 3, 0);
        ctx.moveTo(reticleR - 3, 0);
        ctx.lineTo(tick, 0);
        ctx.moveTo(0, -tick);
        ctx.lineTo(0, -reticleR + 3);
        ctx.moveTo(0, reticleR - 3);
        ctx.lineTo(0, tick);
        ctx.stroke();
      }

      ctx.restore();
    }

    render(ctx, elapsedTime = 0) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Subtle glowing alignment / activation aura
      const auraStrength = Math.max(this.alignmentGlow * 0.65, this.isActivated ? 0.35 : 0) + this.activationPulse * 0.4;
      if (auraStrength > 0.02) {
        const auraColor = this.isAligned
          ? `rgba(125, 255, 179, ${0.42 * auraStrength})`
          : `rgba(255, 132, 42, ${0.38 * auraStrength})`;
        const grad = ctx.createRadialGradient(0, 0, this.radius * 0.5, 0, 0, this.radius * 2.1);
        grad.addColorStop(0, auraColor);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Permitted rotation arc & mechanical stop pins
      if (this.hasLimits) {
        const arcR = this.radius + 14;
        ctx.strokeStyle = "rgba(212, 155, 75, 0.32)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, this.minAngle, this.maxAngle);
        ctx.stroke();

        [this.minAngle, this.maxAngle].forEach((stopAngle) => {
          const px = Math.cos(stopAngle) * arcR;
          const py = Math.sin(stopAngle) * arcR;
          ctx.fillStyle = "#b87a3d";
          ctx.strokeStyle = "#2b1e12";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }

      // Heavy cast-bronze tripod legs
      ctx.strokeStyle = "#6e4e2a";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i += 1) {
        const legAngle = (i * Math.PI * 2) / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(legAngle) * (this.radius + 7), Math.sin(legAngle) * (this.radius + 7));
        ctx.stroke();
      }

      // Alignment lock pulse ring when reaching target bearing
      if (this.alignSnapPulse > 0.02) {
        const lockR = this.radius + (1 - this.alignSnapPulse) * 18;
        ctx.strokeStyle = `rgba(125, 255, 179, ${this.alignSnapPulse * 0.85})`;
        ctx.lineWidth = 2.6 * this.alignSnapPulse;
        ctx.beginPath();
        ctx.arc(0, 0, lockR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Outer graduated vernier ring
      ctx.fillStyle = "#1c2029";
      ctx.strokeStyle = this.isAligned ? "#7dffb3" : this.isActivated ? "#ff9843" : "#d49b4b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner brass degree dial ticks
      ctx.strokeStyle = "rgba(243, 234, 216, 0.5)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 24; i += 1) {
        const tick = (i * Math.PI) / 12;
        const inner = i % 2 === 0 ? this.radius - 7 : this.radius - 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(tick) * inner, Math.sin(tick) * inner);
        ctx.lineTo(Math.cos(tick) * (this.radius - 1), Math.sin(tick) * (this.radius - 1));
        ctx.stroke();
      }

      // Rotating transit scope assembly
      ctx.rotate(this.angle);

      // Rear eyepiece & counterweight
      ctx.fillStyle = "#5c4328";
      ctx.strokeStyle = "#d49b4b";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-this.radius + 2, -4.5, 12, 9);
      ctx.strokeRect(-this.radius + 2, -4.5, 12, 9);

      // Main brass transit tube
      const barrelGrad = ctx.createLinearGradient(0, -7, 0, 7);
      barrelGrad.addColorStop(0, "#f0c27b");
      barrelGrad.addColorStop(0.5, "#c5873b");
      barrelGrad.addColorStop(1, "#7c5120");
      ctx.fillStyle = barrelGrad;
      ctx.fillRect(-8, -6.5, this.radius + 14, 13);

      // Side elevation wheel detail (spins mechanically with barrel angle)
      ctx.save();
      ctx.rotate(this.angle * 3);
      ctx.fillStyle = "#343b4a";
      ctx.strokeStyle = "#d49b4b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 203, 119, 0.7)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(0, -6);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.restore();

      // Objective focusing lens & directional aiming chevron
      const lensPulse = this.isActivated ? 0.85 + Math.sin(elapsedTime * 10) * 0.15 : 0.7;
      ctx.fillStyle = this.isAligned
        ? `rgba(125, 255, 179, ${lensPulse})`
        : this.isActivated
          ? `rgba(255, 120, 44, ${lensPulse})`
          : "#ffcb77";
      ctx.fillRect(this.radius + 2, -4.5, 6, 9);

      // Render secondary connected emitter nozzles on multi-beam central theodolites
      for (let i = 0; i < this.extraEmitters.length; i += 1) {
        const offsetRad = this.extraEmitters[i].offsetRad;
        ctx.save();
        ctx.rotate(offsetRad);
        ctx.fillStyle = "#9c6a32";
        ctx.fillRect(6, -5, this.radius - 2, 10);
        ctx.fillStyle = this.isActivated ? "#ff9843" : "#ffcb77";
        ctx.fillRect(this.radius + 2, -4, 6, 8);
        ctx.restore();
      }

      // Center vernier cap
      ctx.fillStyle = "#f3ead8";
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  ns.Theodolite = Theodolite;
})(window.G1350);
