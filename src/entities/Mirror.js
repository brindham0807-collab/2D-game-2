window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Interactive rotating optical mirror mounted on a brass pedestal or moving platform.
   * Exposes live segment endpoints (x1, y1, x2, y2) for exact mathematical ray reflection.
   */
  class Mirror {
    constructor({
      id = "mirror-1",
      label = "M1",
      x = 0,
      y = 0,
      length = 68,
      angleDeg = 0,
      minAngleDeg = null,
      maxAngleDeg = null,
      rotationSpeedDeg = 60,
      attachedPlatformId = null,
      gearControlled = false,
      locked = false
    }) {
      this.id = id;
      this.label = label;
      this.spawnX = x;
      this.spawnY = y;
      this.x = x;
      this.y = y;
      this.length = length;
      this.initialAngle = Geometry.degToRad(angleDeg);
      this.hasLimits = minAngleDeg !== null && maxAngleDeg !== null && (maxAngleDeg - minAngleDeg < 360);
      this.minAngle = this.hasLimits ? Geometry.degToRad(minAngleDeg) : null;
      this.maxAngle = this.hasLimits ? Geometry.degToRad(maxAngleDeg) : null;
      this.rotationSpeed = Geometry.degToRad(rotationSpeedDeg);
      this.attachedPlatformId = attachedPlatformId;
      this.gearControlled = Boolean(gearControlled);
      this.locked = Boolean(locked);
      this.isStageTargetAligned = false;

      this.angle = this.initialAngle;
      this.targetAngle = this.initialAngle;
      this.isSelected = false;
      this.isHit = false;
      this.hitPulse = 0;
      this.reflectionFlash = 0;

      this.x1 = x;
      this.y1 = y;
      this.x2 = x;
      this.y2 = y;
      this.syncEndpoints();
    }

    reset() {
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.angle = this.initialAngle;
      this.targetAngle = this.initialAngle;
      this.isSelected = false;
      this.isHit = false;
      this.isStageTargetAligned = false;
      this.hitPulse = 0;
      this.reflectionFlash = 0;
      this.syncEndpoints();
    }

    setPosition(nx, ny) {
      this.x = nx;
      this.y = ny;
      this.syncEndpoints();
    }

    setAngleDeg(deg) {
      if (this.locked) return;
      const rad = Geometry.degToRad(deg);
      this.angle = this.hasLimits ? Geometry.clamp(rad, this.minAngle, this.maxAngle) : rad;
      this.targetAngle = this.angle;
      this.syncEndpoints();
    }

    rotateBy(deltaRad) {
      if (this.locked || !deltaRad) return;
      this.targetAngle += deltaRad;
      this.angle += deltaRad;
      if (this.hasLimits) {
        this.targetAngle = Geometry.clamp(this.targetAngle, this.minAngle, this.maxAngle);
        this.angle = Geometry.clamp(this.angle, this.minAngle, this.maxAngle);
      }
      this.syncEndpoints();
    }

    aimSurfaceToward(worldX, worldY) {
      if (this.locked) return;
      const a = Math.atan2(worldY - this.y, worldX - this.x);
      if (this.hasLimits) {
        this.targetAngle = Geometry.clampAngleToArc(a, this.minAngle, this.maxAngle);
      } else {
        const diff = Geometry.shortestAngleDiff(this.targetAngle, a);
        this.targetAngle += diff;
      }
    }

    getBearingDegrees() {
      const deg = Math.round(Geometry.radToDeg(Geometry.normalizeAngle(this.angle))) % 360;
      return String(deg).padStart(3, "0");
    }

    syncEndpoints() {
      const half = this.length * 0.5;
      const dx = Math.cos(this.angle) * half;
      const dy = Math.sin(this.angle) * half;
      this.x1 = this.x - dx;
      this.y1 = this.y - dy;
      this.x2 = this.x + dx;
      this.y2 = this.y + dy;
    }

    update(dt, spinInput = 0, isHit = false) {
      const wasHit = this.isHit;
      this.isHit = isHit;
      this.justReflected = !wasHit && isHit;
      if (this.justReflected) {
        this.reflectionFlash = 1;
      }
      if (this.reflectionFlash > 0) {
        this.reflectionFlash = Math.max(0, this.reflectionFlash - dt * 3.2);
      }
      if (!this.locked && spinInput !== 0) {
        this.targetAngle += spinInput * this.rotationSpeed * dt;
        if (this.hasLimits) {
          this.targetAngle = Geometry.clamp(this.targetAngle, this.minAngle, this.maxAngle);
        }
      }

      const smooth = 1 - Math.exp(-18 * dt);
      this.angle = Geometry.lerp(this.angle, this.targetAngle, smooth);
      if (this.hasLimits) {
        this.angle = Geometry.clamp(this.angle, this.minAngle, this.maxAngle);
      }
      this.syncEndpoints();

      const targetHit = isHit ? 1 : 0;
      this.hitPulse = Geometry.lerp(this.hitPulse, targetHit, 1 - Math.exp(-10 * dt));
    }

    render(ctx, elapsedTime = 0) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Selection ring when active
      if (this.isSelected) {
        const pulse = 0.8 + Math.sin(elapsedTime * 7) * 0.2;
        ctx.strokeStyle = `rgba(255, 198, 92, ${0.75 * pulse})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, this.length * 0.54, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Reflection aura & crisp flash ripple when struck by laser
      if (this.reflectionFlash > 0.02 && !ns.isReducedMotion) {
        const flashR = this.length * (0.45 + (1 - this.reflectionFlash) * 0.45);
        ctx.strokeStyle = `rgba(180, 248, 255, ${this.reflectionFlash * 0.85})`;
        ctx.lineWidth = 2.4 * this.reflectionFlash;
        ctx.beginPath();
        ctx.arc(0, 0, flashR, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (this.hitPulse > 0.04) {
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, this.length * 0.6);
        grad.addColorStop(0, `rgba(170, 240, 255, ${0.38 * this.hitPulse})`);
        grad.addColorStop(0.5, `rgba(255, 179, 71, ${0.28 * this.hitPulse})`);
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.length * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cast-bronze rotary stand base
      ctx.fillStyle = "#1c202a";
      ctx.strokeStyle = this.isSelected ? "#ffd27d" : "#a87438";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating mirror assembly
      ctx.save();
      ctx.rotate(this.angle);

      const half = this.length * 0.5;

      // Brass backing spine
      ctx.strokeStyle = this.isSelected ? "#f0c27b" : "#9c6a32";
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.lineTo(half, 0);
      ctx.stroke();

      // Polished reflective optical crystal blade with subtle glowing edges
      ctx.save();
      ctx.shadowColor = this.isHit ? "#ffffff" : "#67d7e8";
      ctx.shadowBlur = this.isHit ? 10 : 5;
      ctx.strokeStyle = this.isHit ? "#ffffff" : "#9de0ea";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-half + 2, 0);
      ctx.lineTo(half - 2, 0);
      ctx.stroke();
      ctx.restore();

      // Orientation normal ticks on both sides to communicate tilt clearly
      ctx.strokeStyle = "rgba(255, 203, 119, 0.7)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -5);
      ctx.moveTo(0, 5);
      ctx.lineTo(0, 10);
      ctx.stroke();

      // End caps
      ctx.fillStyle = "#d49b4b";
      ctx.beginPath();
      ctx.arc(-half, 0, 3.6, 0, Math.PI * 2);
      ctx.arc(half, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Pivot cap
      ctx.fillStyle = this.isHit ? "#fff1c9" : "#d49b4b";
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Angle & label tag
      const tag = this.isStageTargetAligned
        ? `${this.label} OK`
        : this.gearControlled
          ? `${this.label} (GEAR)`
          : `${this.label} ${this.getBearingDegrees()}°`;
      ctx.font = "700 9.5px 'Segoe UI', sans-serif";
      const tw = ctx.measureText(tag).width + 10;
      const ty = this.length * 0.5 + 8;
      ctx.fillStyle = "rgba(14, 16, 21, 0.86)";
      ctx.strokeStyle = this.isStageTargetAligned
        ? "#7dffb3"
        : this.isSelected
          ? "#ffd27d"
          : "rgba(168, 116, 56, 0.65)";
      ctx.lineWidth = 1;
      ctx.fillRect(-tw / 2, ty, tw, 15);
      ctx.strokeRect(-tw / 2, ty, tw, 15);
      ctx.fillStyle = this.isStageTargetAligned ? "#7dffb3" : this.isSelected ? "#ffd27d" : "#9de0ea";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, 0, ty + 7.5);

      ctx.restore();
    }
  }

  ns.Mirror = Mirror;
})(window.G1350);
