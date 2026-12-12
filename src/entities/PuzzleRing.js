window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Neighbouring mechanical puzzle ring that rotates in response to
   * connected gear momentum and provides synchronization alignment feedback.
   */
  class PuzzleRing {
    constructor({
      id = "ring-1",
      x,
      y,
      radius = 44,
      innerRadius = 32,
      teeth = 18,
      drivenByGearId = null,
      ratio = null, // If null, computed externally as -(gear.teeth / ring.teeth)
      angleDeg = 0,
      targetAngleDeg = 0,
      toleranceDeg = 8,
      latchOnAligned = false
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.innerRadius = innerRadius;
      this.teeth = teeth;
      this.drivenByGearId = drivenByGearId;
      this.ratio = ratio;

      this.initialAngle = Geometry.degToRad(angleDeg);
      this.angle = this.initialAngle;
      this.targetAngle = Geometry.degToRad(targetAngleDeg);
      this.toleranceRad = Geometry.degToRad(toleranceDeg);
      this.latchOnAligned = Boolean(latchOnAligned);

      this.angularVelocity = 0;
      this.isReceivingMomentum = false;
      this.isAligned = false;
      this.isLatched = false;
      this.glowIntensity = 0;
      this.alignFlash = 0;
    }

    reset() {
      this.angle = this.initialAngle;
      this.angularVelocity = 0;
      this.isReceivingMomentum = false;
      this.isAligned = false;
      this.isLatched = false;
      this.glowIntensity = 0;
      this.alignFlash = 0;
    }

    update(dt, sourceGear) {
      const wasAligned = this.isAligned;
      if (this.alignFlash > 0) {
        this.alignFlash = Math.max(0, this.alignFlash - dt * 2.2);
      }
      if (this.latchOnAligned && this.isLatched) {
        this.angle = this.targetAngle;
        this.angularVelocity = 0;
        this.isAligned = true;
        this.glowIntensity = Geometry.lerp(this.glowIntensity, 1, 1 - Math.exp(-8 * dt));
        return;
      }

      if (sourceGear && Math.abs(sourceGear.angularVelocity) > 0.01) {
        const effectiveRatio = this.ratio !== null
          ? this.ratio
          : -(sourceGear.teeth / this.teeth);
        this.angularVelocity = sourceGear.angularVelocity * effectiveRatio;
        this.isReceivingMomentum = true;
      } else {
        this.angularVelocity = Geometry.lerp(this.angularVelocity, 0, 1 - Math.exp(-9 * dt));
        this.isReceivingMomentum = false;
      }

      this.angle += this.angularVelocity * dt;
      const diff = Math.abs(Geometry.shortestAngleDiff(this.angle, this.targetAngle));
      this.isAligned = diff <= this.toleranceRad;
      if (!wasAligned && this.isAligned) {
        this.alignFlash = 1;
      }

      if (this.latchOnAligned && this.isAligned && this.isReceivingMomentum) {
        this.isLatched = true;
        this.angle = this.targetAngle;
        this.angularVelocity = 0;
      }

      const targetGlow = this.isAligned ? 1 : this.isReceivingMomentum ? 0.55 : 0;
      this.glowIntensity = Geometry.lerp(this.glowIntensity, targetGlow, 1 - Math.exp(-8 * dt));
    }

    render(ctx, elapsedTime = 0) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Calibration alignment lock flash wave
      if (this.alignFlash > 0.02) {
        const flashR = this.radius + 6 + (1 - this.alignFlash) * 18;
        ctx.strokeStyle = `rgba(125, 255, 179, ${this.alignFlash * 0.9})`;
        ctx.lineWidth = 2.8 * this.alignFlash;
        ctx.beginPath();
        ctx.arc(0, 0, flashR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Calibration target marker on the outer fixed bezel
      const tx = Math.cos(this.targetAngle) * (this.radius + 7);
      const ty = Math.sin(this.targetAngle) * (this.radius + 7);
      ctx.fillStyle = this.isAligned ? "#7dffb3" : "#ff9b3d";
      ctx.beginPath();
      ctx.arc(tx, ty, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Rotational direction indicator while spinning
      if (!this.isLatched && Math.abs(this.angularVelocity) > 0.05) {
        const dir = this.angularVelocity > 0 ? 1 : -1;
        const arcR = this.radius + 11;
        const a0 = -Math.PI * 0.72;
        const a1 = -Math.PI * 0.28;
        ctx.strokeStyle = "rgba(255, 198, 92, 0.75)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, a0, a1);
        ctx.stroke();

        const tipA = dir > 0 ? a1 : a0;
        const ax = Math.cos(tipA) * arcR;
        const ay = Math.sin(tipA) * arcR;
        const tanA = tipA + (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        ctx.fillStyle = "#ffc65c";
        ctx.beginPath();
        ctx.moveTo(ax + Math.cos(tanA) * 4, ay + Math.sin(tanA) * 4);
        ctx.lineTo(ax + Math.cos(tanA + 2.4) * 4, ay + Math.sin(tanA + 2.4) * 4);
        ctx.lineTo(ax + Math.cos(tanA - 2.4) * 4, ay + Math.sin(tanA - 2.4) * 4);
        ctx.closePath();
        ctx.fill();
      }

      // Rotating bronze/iron ring body
      ctx.save();
      ctx.rotate(this.angle);

      if (this.glowIntensity > 0.04) {
        ctx.strokeStyle = this.isAligned
          ? `rgba(125, 255, 179, ${0.42 * this.glowIntensity})`
          : `rgba(255, 155, 61, ${0.36 * this.glowIntensity})`;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(0, 0, (this.radius + this.innerRadius) * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = this.isAligned ? "#7dffb3" : this.isReceivingMomentum ? "#f0b44c" : "#6b5438";
      ctx.lineWidth = this.radius - this.innerRadius;
      ctx.beginPath();
      ctx.arc(0, 0, (this.radius + this.innerRadius) * 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Ring gear notches around outer circumference
      ctx.strokeStyle = "#161a23";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < this.teeth; i += 1) {
        const a = (i * Math.PI * 2) / this.teeth;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * this.innerRadius, Math.sin(a) * this.innerRadius);
        ctx.lineTo(Math.cos(a) * this.radius, Math.sin(a) * this.radius);
        ctx.stroke();
      }

      // Alignment index chevron at angle = 0 in ring-local space
      ctx.fillStyle = this.isAligned ? "#7dffb3" : "#ffe099";
      ctx.beginPath();
      ctx.arc(this.radius - 2, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ring synchronization status label
      ctx.font = "700 8.5px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = this.isAligned
        ? "#7dffb3"
        : this.isReceivingMomentum
          ? "#ffcb77"
          : "rgba(154, 163, 178, 0.55)";
      const ringState = this.isAligned
        ? "SYNCED"
        : this.isReceivingMomentum
          ? "SYNCING"
          : "UNSYNCED";
      ctx.fillText(ringState, 0, -this.radius - 10);

      ctx.restore();
    }
  }

  ns.PuzzleRing = PuzzleRing;
})(window.G1350);
