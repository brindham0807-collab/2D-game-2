window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  const MATERIAL_PALETTES = {
    bronze: {
      bodyDark: "#4e3518",
      bodyMid: "#8f5e24",
      bodyBright: "#d89b48",
      toothStroke: "#f3c778",
      rimDark: "#24190e",
      spoke: "#9d6a2d",
      rivet: "#f5d48e"
    },
    iron: {
      bodyDark: "#1c202a",
      bodyMid: "#363e4f",
      bodyBright: "#5e6a82",
      toothStroke: "#8e9bb3",
      rimDark: "#12151c",
      spoke: "#444d60",
      rivet: "#9aa8c0"
    }
  };

  /**
   * Mechanical bronze/iron gear supporting realistic tooth geometry,
   * clockwise/anticlockwise rotation, gear-ratio momentum transfer,
   * optical receptor charging, and subtle engagement vibration.
   */
  class Gear {
    constructor({
      id = "gear-1",
      x,
      y,
      radius = 26,
      teeth = null,
      material = "bronze",
      role = null, // "receptor" | "driven" | "theodolite_coupled" | "manual"
      driveDirection = 1, // 1 = clockwise, -1 = anticlockwise
      driveSpeed = 2.2,
      initialSpinAngle = 0,
      chargeRate = 1.0,
      decayRate = 0.35,
      connectedGearIds = [],
      coupledTheodoliteId = null,
      targetTheodoliteId = null,
      targetMirrorId = null,
      couplingRatio = 1,
      requiredTargetAreaIds = []
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.teeth = teeth !== null ? teeth : Math.max(8, Math.round(radius * 0.4));
      this.material = MATERIAL_PALETTES[material] ? material : "bronze";
      this.role = role || (coupledTheodoliteId ? "theodolite_coupled" : "receptor");
      this.driveDirection = driveDirection >= 0 ? 1 : -1;
      this.driveSpeed = driveSpeed;
      this.initialSpinAngle = initialSpinAngle;
      this.chargeRate = chargeRate;
      this.decayRate = decayRate;
      this.connectedGearIds = connectedGearIds.slice();
      this.coupledTheodoliteId = coupledTheodoliteId;
      this.targetTheodoliteId = targetTheodoliteId;
      this.targetMirrorId = targetMirrorId;
      this.couplingRatio = couplingRatio;
      this.requiredTargetAreaIds = requiredTargetAreaIds.slice();

      this.charge = 0;
      this.isLit = false;
      this.isEnergized = false;

      // Mechanical rotation & momentum state
      this.spinAngle = initialSpinAngle;
      this.angularVelocity = 0;
      this.targetAngularVelocity = 0;
      this.manualDriveVelocity = 0;
      this.isReceivingMomentum = false;
      this.isEngaged = false;
      this.momentum = 0;
      this.connectedGears = [];
      this.vibrationAmp = 0;
      this.engagementPulse = 0;
    }

    reset() {
      this.charge = 0;
      this.isLit = false;
      this.isEnergized = false;
      this.spinAngle = this.initialSpinAngle;
      this.angularVelocity = 0;
      this.targetAngularVelocity = 0;
      this.manualDriveVelocity = 0;
      this.isReceivingMomentum = false;
      this.isEngaged = false;
      this.momentum = 0;
      this.vibrationAmp = 0;
      this.engagementPulse = 0;
    }

    /**
     * Updates optical charge state (when acting as a laser receptor)
     * or mechanical energization state (when driven by momentum).
     */
    updateCharge(dt, isLit, syncedCharge = null, syncedEnergized = null) {
      this.isLit = isLit;
      if (syncedCharge !== null) {
        this.charge = syncedCharge;
        this.isEnergized = syncedEnergized !== null ? syncedEnergized : this.charge >= 0.99;
      } else if (this.role === "receptor") {
        if (isLit) {
          this.charge = Geometry.clamp(this.charge + this.chargeRate * dt, 0, 1);
        } else {
          this.charge = Geometry.clamp(this.charge - this.decayRate * dt, 0, 1);
        }
        this.isEnergized = this.charge >= 0.99;
      } else {
        // Driven mechanical gears energize smoothly from transferred momentum
        const receiving = this.isReceivingMomentum && Math.abs(this.angularVelocity) > 0.1;
        if (receiving) {
          this.charge = Geometry.clamp(this.charge + 2.2 * dt, 0, 1);
        } else {
          this.charge = Geometry.clamp(this.charge - 1.2 * dt, 0, 1);
        }
        this.isEnergized = this.charge >= 0.95;
      }
    }

    /**
     * Legacy-compatible update signature; delegates to updateCharge and integrates spin
     * when used standalone outside GearSystem.
     */
    update(dt, isLit, syncedCharge = null, syncedEnergized = null, integrateSelf = true) {
      this.updateCharge(dt, isLit, syncedCharge, syncedEnergized);

      if (integrateSelf) {
        const targetVel = this.isEnergized
          ? this.driveDirection * this.driveSpeed
          : this.isLit
            ? this.driveDirection * this.driveSpeed * 0.6
            : 0;
        this.targetAngularVelocity = targetVel;
        this.stepRotation(dt);
      }
    }

    stepRotation(dt) {
      const accelFactor = 1 - Math.exp(-9 * dt);
      this.angularVelocity = Geometry.lerp(this.angularVelocity, this.targetAngularVelocity, accelFactor);
      if (Math.abs(this.angularVelocity) < 0.002 && Math.abs(this.targetAngularVelocity) < 0.002) {
        this.angularVelocity = 0;
      }

      this.spinAngle += this.angularVelocity * dt;
      this.momentum = Geometry.clamp(Math.abs(this.angularVelocity) / Math.max(0.5, this.driveSpeed), 0, 1);

      if (this.vibrationAmp > 0) {
        this.vibrationAmp = Math.max(0, this.vibrationAmp - dt * 3.4);
      }
      if (this.engagementPulse > 0) {
        this.engagementPulse = Math.max(0, this.engagementPulse - dt * 2.1);
      }
    }

    triggerEngagementFeedback(strength = 1.6) {
      this.vibrationAmp = Math.max(this.vibrationAmp, strength);
      this.engagementPulse = 1;
    }

    getRotationDirection() {
      if (Math.abs(this.angularVelocity) < 0.03) return 0;
      return this.angularVelocity > 0 ? 1 : -1;
    }

    render(ctx, elapsedTime = 0) {
      const pal = MATERIAL_PALETTES[this.material] || MATERIAL_PALETTES.bronze;
      const isActive = this.isEnergized || this.momentum > 0.12;
      const vibX = this.vibrationAmp > 0.02 ? Math.sin(elapsedTime * 68 + this.x) * this.vibrationAmp : 0;
      const vibY = this.vibrationAmp > 0.02 ? Math.cos(elapsedTime * 62 + this.y) * this.vibrationAmp : 0;

      ctx.save();
      ctx.translate(this.x + vibX, this.y + vibY);

      // 1. Subtle ambient glow halo when energized or carrying momentum
      const glowLevel = Math.max(this.charge, this.momentum * 0.85);
      if (glowLevel > 0.05) {
        const glowAlpha = 0.16 + glowLevel * 0.34;
        const grad = ctx.createRadialGradient(0, 0, this.radius * 0.3, 0, 0, this.radius * 1.62);
        grad.addColorStop(0, `rgba(255, 166, 62, ${glowAlpha})`);
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.62, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Engagement shockwave ring when two gears connect
      if (this.engagementPulse > 0.01) {
        const ringR = this.radius + (1 - this.engagementPulse) * 16;
        ctx.strokeStyle = `rgba(255, 198, 92, ${this.engagementPulse * 0.75})`;
        ctx.lineWidth = 2.2 * this.engagementPulse;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Rotating mechanical body & sculpted gear teeth
      ctx.save();
      ctx.rotate(this.spinAngle);

      const rootR = this.radius - 3.5;
      const tipR = this.radius + 4.5;
      const step = (Math.PI * 2) / this.teeth;

      const bodyGrad = ctx.createRadialGradient(-this.radius * 0.25, -this.radius * 0.25, 4, 0, 0, tipR);
      if (isActive && this.material === "bronze") {
        bodyGrad.addColorStop(0, "#f2c36b");
        bodyGrad.addColorStop(0.65, "#c58235");
        bodyGrad.addColorStop(1, "#7b4c18");
      } else if (isActive && this.material === "iron") {
        bodyGrad.addColorStop(0, "#75829c");
        bodyGrad.addColorStop(0.65, "#464f63");
        bodyGrad.addColorStop(1, "#232834");
      } else {
        bodyGrad.addColorStop(0, pal.bodyBright);
        bodyGrad.addColorStop(0.65, pal.bodyMid);
        bodyGrad.addColorStop(1, pal.bodyDark);
      }

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = isActive ? "#ffd98c" : pal.toothStroke;
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      for (let i = 0; i < this.teeth; i += 1) {
        const base = i * step;
        ctx.lineTo(Math.cos(base) * rootR, Math.sin(base) * rootR);
        ctx.lineTo(Math.cos(base + step * 0.16) * tipR, Math.sin(base + step * 0.16) * tipR);
        ctx.lineTo(Math.cos(base + step * 0.48) * tipR, Math.sin(base + step * 0.48) * tipR);
        ctx.lineTo(Math.cos(base + step * 0.64) * rootR, Math.sin(base + step * 0.64) * rootR);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Recessed inner spoked wheel cutouts (makes rotation direction & speed clearly visible)
      const rimInner = this.radius * 0.72;
      const hubOuter = this.radius * 0.42;
      const spokeCount = this.radius >= 34 ? 5 : 4;

      ctx.fillStyle = pal.rimDark;
      ctx.beginPath();
      ctx.arc(0, 0, rimInner, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isActive ? pal.bodyBright : pal.spoke;
      ctx.lineWidth = Math.max(3, this.radius * 0.16);
      ctx.lineCap = "round";
      for (let i = 0; i < spokeCount; i += 1) {
        const sa = (i * Math.PI * 2) / spokeCount;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * (hubOuter * 0.6), Math.sin(sa) * (hubOuter * 0.6));
        ctx.lineTo(Math.cos(sa) * rimInner, Math.sin(sa) * rimInner);
        ctx.stroke();

        // Rim rivet
        ctx.fillStyle = isActive ? "#ffe3a3" : pal.rivet;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * (rimInner * 0.88), Math.sin(sa) * (rimInner * 0.88), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 4. Central bearing hub
      ctx.fillStyle = "#161a23";
      ctx.strokeStyle = isActive ? "#ffae4d" : pal.toothStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Charge / momentum progress ring (for non-mounted or driven gears)
      if (this.charge > 0.01) {
        ctx.strokeStyle = this.isEnergized ? "#7dffb3" : "#ff884d";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.charge);
        ctx.stroke();
      }

      // 5. Glowing orange center axle core
      const coreR = Math.max(5, this.radius * 0.2);
      if (isActive) {
        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, coreR * 1.4);
        coreGrad.addColorStop(0, "#fff2c6");
        coreGrad.addColorStop(0.5, "#ff9d3b");
        coreGrad.addColorStop(1, "#ff5c1c");
        ctx.fillStyle = coreGrad;
      } else {
        ctx.fillStyle = this.isLit ? "#ff9b3d" : "#493122";
      }
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, Math.PI * 2);
      ctx.fill();

      // 6. Subtle rotational direction indicator arc when spinning
      const dir = this.getRotationDirection();
      if (dir !== 0 && this.role !== "receptor") {
        const indR = this.radius + 9;
        const arcStart = -Math.PI * 0.65;
        const arcEnd = -Math.PI * 0.35;
        ctx.strokeStyle = "rgba(255, 198, 92, 0.65)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, indR, arcStart, arcEnd);
        ctx.stroke();

        const tipA = dir > 0 ? arcEnd : arcStart;
        const tx = Math.cos(tipA) * indR;
        const ty = Math.sin(tipA) * indR;
        const tanA = tipA + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        ctx.fillStyle = "#ffc65c";
        ctx.beginPath();
        ctx.moveTo(tx + Math.cos(tanA) * 4, ty + Math.sin(tanA) * 4);
        ctx.lineTo(tx + Math.cos(tanA + 2.4) * 4, ty + Math.sin(tanA + 2.4) * 4);
        ctx.lineTo(tx + Math.cos(tanA - 2.4) * 4, ty + Math.sin(tanA - 2.4) * 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  ns.Gear = Gear;
})(window.G1350);
