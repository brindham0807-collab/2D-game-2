window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry, Laser } = ns;

  /**
   * Reusable laser emitter assembly. Can be attached to a rotating Theodolite
   * or placed as a standalone gear-driven emitter in multi-beam levels.
   */
  class LaserEmitter {
    constructor({
      id = "emitter-1",
      x = 0,
      y = 0,
      angle = 0,
      angleDeg = null,
      activated = false,
      standalone = false,
      maxBounces = 6,
      maxDistance = 2000,
      color = "#ff6a2b",
      activatedByGearId = null,
      activatedAtStageIndex = null,
      drivenByGearId = null,
      gearRatio = 0.25,
      minAngleDeg = null,
      maxAngleDeg = null,
      lockAtTargetDeg = null,
      label = ""
    } = {}) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.initialAngle = angleDeg !== null && angleDeg !== undefined
        ? Geometry.degToRad(angleDeg)
        : angle;
      this.angle = this.initialAngle;
      this.initialActivated = Boolean(activated);
      this.isActivated = Boolean(activated);
      this.standalone = standalone;
      this.color = color;
      this.activationPulse = 0;

      this.activatedByGearId = activatedByGearId;
      this.activatedAtStageIndex = activatedAtStageIndex;
      this.drivenByGearId = drivenByGearId;
      this.gearRatio = gearRatio;
      this.hasLimits = minAngleDeg !== null && maxAngleDeg !== null && maxAngleDeg > minAngleDeg;
      this.minAngle = this.hasLimits ? Geometry.degToRad(minAngleDeg) : null;
      this.maxAngle = this.hasLimits ? Geometry.degToRad(maxAngleDeg) : null;
      this.lockAtTargetRad = lockAtTargetDeg !== null && lockAtTargetDeg !== undefined
        ? Geometry.degToRad(lockAtTargetDeg)
        : null;
      this.isLockedAtTarget = false;
      this.label = label;

      this.laser = new Laser({ maxBounces, maxDistance, color });
    }

    reset() {
      this.angle = this.initialAngle;
      this.isActivated = this.initialActivated;
      this.isLockedAtTarget = false;
      this.activationPulse = 0;
      this.laser.clear();
    }

    updateFromGear(dt, { activateGear = null, driveGear = null, currentStageIndex = 0 } = {}) {
      if (this.activatedAtStageIndex !== null && currentStageIndex >= this.activatedAtStageIndex && !this.isActivated) {
        this.setActivated(true);
      }
      if (this.activatedByGearId && activateGear && activateGear.isEnergized && !this.isActivated) {
        this.setActivated(true);
      }
      if (this.drivenByGearId && driveGear && Math.abs(driveGear.angularVelocity) > 0.04 && !this.isLockedAtTarget) {
        this.angle += driveGear.angularVelocity * this.gearRatio * dt;
        if (this.hasLimits) {
          this.angle = Geometry.clamp(this.angle, this.minAngle, this.maxAngle);
        }
        if (this.lockAtTargetRad !== null && Math.abs(this.angle - this.lockAtTargetRad) <= 0.015) {
          this.angle = this.lockAtTargetRad;
          this.isLockedAtTarget = true;
        }
      }
    }

    setPose(x, y, angle) {
      this.x = x;
      this.y = y;
      this.angle = angle;
    }

    setActivated(active) {
      const next = Boolean(active);
      if (next !== this.isActivated) {
        this.isActivated = next;
        this.activationPulse = 1;
      }
      return this.isActivated;
    }

    toggleActivated() {
      return this.setActivated(!this.isActivated);
    }

    update(dt, traceContext) {
      if (this.activationPulse > 0) {
        this.activationPulse = Math.max(0, this.activationPulse - dt * 3);
      }

      if (this.isActivated) {
        this.laser.trace(this.x, this.y, this.angle, traceContext);
      } else {
        this.laser.clearPath();
      }

      this.laser.updateParticles(dt, this.isActivated);
    }

    renderBeam(ctx, elapsedTime) {
      if (this.isActivated) {
        this.renderMuzzleGlow(ctx, elapsedTime);
      }
      this.laser.render(ctx, elapsedTime);
    }

    renderMuzzleGlow(ctx, elapsedTime) {
      const pulse = 0.85 + Math.sin(elapsedTime * 14) * 0.15;
      const glowR = (12 + this.activationPulse * 8) * pulse;
      const grad = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, glowR);
      grad.addColorStop(0, "rgba(255, 246, 214, 0.95)");
      grad.addColorStop(0.4, "rgba(255, 168, 64, 0.72)");
      grad.addColorStop(1, "rgba(255, 106, 43, 0)");

      ctx.save();
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /**
     * Renders a compact brass emitter turret when used standalone in future levels.
     */
    renderStandalone(ctx, elapsedTime) {
      if (!this.standalone) return;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);

      ctx.fillStyle = "#222733";
      ctx.strokeStyle = this.isActivated ? "#ff9843" : "#b87a3d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#c5873b";
      ctx.fillRect(0, -4, 16, 8);

      ctx.fillStyle = this.isActivated ? "#ffcb77" : "#5c667a";
      ctx.fillRect(14, -3, 4, 6);

      ctx.restore();
      if (this.isActivated) {
        this.renderMuzzleGlow(ctx, elapsedTime);
      }
      if (this.label) {
        ctx.save();
        ctx.font = "700 8.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.isActivated ? "#ffd27d" : "rgba(154, 163, 178, 0.72)";
        ctx.fillText(
          this.isActivated ? this.label : `${this.label} (OFF)`,
          this.x,
          this.y + 26
        );
        ctx.restore();
      }
    }
  }

  ns.LaserEmitter = LaserEmitter;
})(window.G1350);
