window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Optical energy receiver node that absorbs ember laser energy,
   * transitions between inactive/charging/active states, plays activation
   * glow & spark animations, and powers linked forge mechanisms.
   */
  class EnergyReceiver {
    constructor({
      id = "receiver-1",
      x,
      y,
      radius = 26,
      toleranceRadius = 4,
      chargeRate = 1.25,
      decayRate = 0.35,
      requiredBeamCount = 1,
      minBounceCount = 0,
      requiredTargetAreaIds = [],
      linkedGearId = null,
      isGearMounted = false,
      requiresAlignedRings = false,
      latchOnActivate = false,
      vulnerableToHazards = false,
      label = "FORGE RECEIVER"
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.toleranceRadius = toleranceRadius;
      this.hitRadius = radius + toleranceRadius;
      this.chargeRate = chargeRate;
      this.decayRate = decayRate;
      this.requiredBeamCount = requiredBeamCount;
      this.minBounceCount = minBounceCount;
      this.requiredTargetAreaIds = requiredTargetAreaIds.slice();
      this.linkedGearId = linkedGearId;
      this.isGearMounted = isGearMounted;
      this.requiresAlignedRings = Boolean(requiresAlignedRings);
      this.latchOnActivate = Boolean(latchOnActivate);
      this.vulnerableToHazards = Boolean(vulnerableToHazards);
      this.isLocked = this.requiresAlignedRings;
      this.isStageLocked = false;
      this.isLatched = false;
      this.sequenceOrder = null;
      this.isNextInSequence = false;
      this.wrongOrderPulse = 0;
      this.label = label;

      this.charge = 0;
      this.isLit = false;
      this.isActive = false;
      this.state = "inactive"; // "inactive" | "charging" | "active"
      this.beamHits = 0;
      this.glowIntensity = 0;
      this.activationAnim = 0;
      this.transferFeedbackTimer = 0;
      this.sparkCooldown = 0;
      this.sparks = [];
    }

    reset() {
      this.charge = 0;
      this.isLit = false;
      this.isActive = false;
      this.isLocked = this.requiresAlignedRings;
      this.isStageLocked = false;
      this.isLatched = false;
      this.isNextInSequence = false;
      this.wrongOrderPulse = 0;
      this.state = "inactive";
      this.beamHits = 0;
      this.glowIntensity = 0;
      this.activationAnim = 0;
      this.transferFeedbackTimer = 0;
      this.sparkCooldown = 0;
      this.sparks = [];
    }

    /**
     * Checks whether a laser hit passing through `passedTargetAreaIds`
     * satisfies this receiver's path requirements.
     */
    acceptsBeam(passedTargetAreaIds) {
      if (this.requiredTargetAreaIds.length === 0) return true;
      for (let i = 0; i < this.requiredTargetAreaIds.length; i += 1) {
        if (!passedTargetAreaIds || !passedTargetAreaIds.has(this.requiredTargetAreaIds[i])) {
          return false;
        }
      }
      return true;
    }

    update(dt, beamCount = 0) {
      const wasActive = this.isActive;
      const gated = this.isLocked || this.isStageLocked;
      this.beamHits = gated ? 0 : beamCount;
      this.isLit = !gated && beamCount >= this.requiredBeamCount;

      if (this.latchOnActivate && this.isLatched) {
        this.charge = 1;
        this.isLit = true;
      } else if (this.isLit) {
        this.charge = Geometry.clamp(this.charge + this.chargeRate * dt, 0, 1);
      } else {
        this.charge = Geometry.clamp(this.charge - this.decayRate * dt, 0, 1);
      }

      this.isActive = this.charge >= 0.99;
      if (this.latchOnActivate && this.isActive) {
        this.isLatched = true;
      }

      if (this.isActive) {
        this.state = "active";
      } else if (this.isLit || this.charge > 0.05) {
        this.state = "charging";
      } else {
        this.state = "inactive";
      }

      const newlyActivated = !wasActive && this.isActive;
      if (newlyActivated) {
        this.activationAnim = 1;
        this.transferFeedbackTimer = 2.6;
        this.spawnSparks(18, true);
      }

      // Emit subtle continuous energy sparks while receiving a beam
      if (this.isLit) {
        this.sparkCooldown -= dt;
        if (this.sparkCooldown <= 0) {
          this.sparkCooldown = this.isActive ? 0.14 : 0.1;
          this.spawnSparks(this.isActive ? 2 : 1, false);
        }
      }

      const targetGlow = this.isActive ? 1 : this.isLit ? 0.45 + this.charge * 0.45 : this.charge * 0.35;
      this.glowIntensity = Geometry.lerp(this.glowIntensity, targetGlow, 1 - Math.exp(-10 * dt));

      if (this.activationAnim > 0) {
        this.activationAnim = Math.max(0, this.activationAnim - dt * 1.7);
      }
      if (this.transferFeedbackTimer > 0) {
        this.transferFeedbackTimer = Math.max(0, this.transferFeedbackTimer - dt);
      }
      if (this.wrongOrderPulse > 0) {
        this.wrongOrderPulse = Math.max(0, this.wrongOrderPulse - dt * 2.2);
      }

      this.updateSparks(dt);
      return { newlyActivated };
    }

    triggerWrongOrderWarning() {
      this.wrongOrderPulse = 1;
    }

    spawnSparks(count, isBurst = false) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = isBurst ? 55 + Math.random() * 115 : 22 + Math.random() * 55;
        const startR = isBurst ? this.radius * 0.45 : this.radius * 0.72;
        this.sparks.push({
          x: Math.cos(angle) * startR,
          y: Math.sin(angle) * startR,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: isBurst ? 0.45 + Math.random() * 0.35 : 0.3 + Math.random() * 0.25,
          size: isBurst ? 1.8 + Math.random() * 2.2 : 1.3 + Math.random() * 1.5,
          color: Math.random() > 0.35 ? "#ffd27d" : "#ff8c32"
        });
      }
    }

    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 1 - Math.min(1, dt * 3.5);
        s.vy *= 1 - Math.min(1, dt * 3.5);
      }
    }

    render(ctx, elapsedTime = 0) {
      ctx.save();
      ctx.translate(this.x, this.y);

      const pulse = 0.85 + Math.sin(elapsedTime * 6.5) * 0.15;

      // 1. Ambient / active radiant halo
      if (this.glowIntensity > 0.03) {
        const haloR = this.radius * (this.isActive ? 2.15 : 1.75);
        const halo = ctx.createRadialGradient(0, 0, this.radius * 0.25, 0, 0, haloR);
        if (this.isActive) {
          halo.addColorStop(0, `rgba(255, 214, 118, ${0.58 * this.glowIntensity * pulse})`);
          halo.addColorStop(0.5, `rgba(255, 128, 42, ${0.38 * this.glowIntensity})`);
          halo.addColorStop(1, "rgba(255, 106, 43, 0)");
        } else {
          halo.addColorStop(0, `rgba(255, 179, 71, ${0.46 * this.glowIntensity})`);
          halo.addColorStop(1, "rgba(255, 106, 43, 0)");
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Subtle optical capture tolerance ring (helps player read target area)
      ctx.strokeStyle = this.isActive
        ? "rgba(125, 255, 179, 0.55)"
        : this.isLit
          ? "rgba(255, 186, 82, 0.65)"
          : this.isNextInSequence
            ? `rgba(255, 210, 125, ${0.42 + Math.sin(elapsedTime * 5) * 0.2})`
            : "rgba(148, 163, 184, 0.24)";
      ctx.lineWidth = this.isNextInSequence && !this.isActive ? 2 : 1.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.hitRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (this.wrongOrderPulse > 0.02) {
        ctx.strokeStyle = `rgba(255, 92, 92, ${this.wrongOrderPulse * 0.9})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, this.hitRadius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Standalone receiver housing when not co-mounted on a Gear
      if (!this.isGearMounted) {
        ctx.fillStyle = this.isActive ? "#2a2318" : "#151922";
        ctx.strokeStyle = this.isActive ? "#ffcf70" : this.isLit ? "#ff9843" : "#444e63";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Dim / active collector prongs
        for (let i = 0; i < 4; i += 1) {
          const prongAngle = (i * Math.PI) / 2 + (this.isActive ? elapsedTime * 0.8 : 0);
          ctx.save();
          ctx.rotate(prongAngle);
          ctx.strokeStyle = this.isActive ? "#ffe099" : this.isLit ? "#ffb347" : "#4d576d";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(this.radius * 0.52, 0);
          ctx.lineTo(this.radius * 0.92, 0);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Inner receptor aperture & charge ring
      ctx.fillStyle = this.isActive ? "#281b10" : "#12161f";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.46, 0, Math.PI * 2);
      ctx.fill();

      // Charge arc around the receptor core
      if (this.charge > 0.01) {
        ctx.strokeStyle = this.isActive ? "#7dffb3" : "#ff9b3d";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.charge);
        ctx.stroke();
      } else {
        // Dim inactive core ring
        ctx.strokeStyle = "rgba(105, 118, 145, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.48, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. Center crystal emitter/receiver jewel (dim when inactive, radiant when active)
      const jewelR = this.isActive ? 7.2 * (0.95 + Math.sin(elapsedTime * 8) * 0.08) : 5.8;
      if (this.isActive) {
        const jewelGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, jewelR * 1.4);
        jewelGrad.addColorStop(0, "#ffffff");
        jewelGrad.addColorStop(0.5, "#ffe08a");
        jewelGrad.addColorStop(1, "#ff7b29");
        ctx.fillStyle = jewelGrad;
      } else if (this.isLit) {
        ctx.fillStyle = "#ffb347";
      } else {
        ctx.fillStyle = "#364054";
      }
      ctx.beginPath();
      ctx.arc(0, 0, jewelR, 0, Math.PI * 2);
      ctx.fill();

      // 6. Expanding activation shockwave ring
      if (this.activationAnim > 0) {
        const progress = 1 - this.activationAnim;
        const ringR = this.radius * (0.8 + progress * 2.1);
        ctx.strokeStyle = `rgba(255, 222, 138, ${this.activationAnim * 0.9})`;
        ctx.lineWidth = 3.5 * this.activationAnim;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(125, 255, 179, ${this.activationAnim * 0.65})`;
        ctx.lineWidth = 2 * this.activationAnim;
        ctx.beginPath();
        ctx.arc(0, 0, ringR * 0.78, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 7. Energy transfer sparks
      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        const alpha = 1 - s.life / s.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Sequence order pip (#1, #2, #3) when part of a required sequence
      if (this.sequenceOrder !== null) {
        const px = this.radius * 0.85;
        const py = -this.radius * 0.85;
        ctx.fillStyle = this.isActive
          ? "#1b4332"
          : this.isNextInSequence
            ? "#3d2810"
            : "#161a24";
        ctx.strokeStyle = this.isActive
          ? "#7dffb3"
          : this.isNextInSequence
            ? "#ffd27d"
            : "#566178";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = "700 9.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = this.isActive ? "#7dffb3" : this.isNextInSequence ? "#ffd27d" : "#9aa3b2";
        ctx.fillText(String(this.sequenceOrder), px, py + 0.5);
        ctx.textBaseline = "alphabetic";
      }

      // 9. Visual feedback badge ("ENERGY TRANSFERRED" / "WRONG ORDER" / "ACTIVE" / "SYNC RINGS" / dim "INACTIVE")
      if (this.wrongOrderPulse > 0.1) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.wrongOrderPulse * 1.3);
        ctx.font = "700 9.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff8585";
        ctx.fillText(
          this.sequenceOrder !== null ? `ACTIVATE #${this.sequenceOrder} IN ORDER` : "STAGE LOCKED",
          0,
          -this.hitRadius - 14
        );
        ctx.restore();
      } else if (this.transferFeedbackTimer > 0) {
        const fade = Math.min(1, this.transferFeedbackTimer / 0.6);
        const rise = (2.6 - this.transferFeedbackTimer) * 6;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.font = "700 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe29a";
        ctx.fillText("ENERGY TRANSFERRED", 0, -this.hitRadius - 14 - Math.min(10, rise));
        ctx.restore();
      } else {
        ctx.font = "600 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.isActive
          ? "#7dffb3"
          : this.isLocked
            ? "rgba(255, 168, 92, 0.72)"
            : this.isLit
              ? "#ffcb77"
              : "rgba(154, 163, 178, 0.58)";
        const statusText = this.isActive
          ? "ACTIVE"
          : this.isStageLocked
            ? "STAGE LOCK"
            : this.isLocked
              ? "SYNC RINGS"
              : this.isLit
                ? `${Math.round(this.charge * 100)}%`
                : this.requiredBeamCount > 1 && this.beamHits > 0
                  ? `${this.beamHits}/${this.requiredBeamCount} BEAMS`
                  : this.requiredBeamCount > 1
                    ? `0/${this.requiredBeamCount} BEAMS`
                    : "INACTIVE";
        ctx.fillText(statusText, 0, this.hitRadius + 13);
      }

      ctx.restore();
    }
  }

  ns.EnergyReceiver = EnergyReceiver;
})(window.G1350);
