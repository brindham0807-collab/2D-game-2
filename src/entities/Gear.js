window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Brass receptor gear that charges when struck by an ember Laser.
   * All gears in a level must be energized to unlock the sector exit.
   */
  class Gear {
    constructor({
      id = "gear-1",
      x,
      y,
      radius = 24,
      teeth = 10,
      chargeRate = 0.85,
      decayRate = 0.35
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.teeth = teeth;
      this.chargeRate = chargeRate;
      this.decayRate = decayRate;
      this.charge = 0;
      this.isLit = false;
      this.isEnergized = false;
      this.spinAngle = 0;
    }

    reset() {
      this.charge = 0;
      this.isLit = false;
      this.isEnergized = false;
      this.spinAngle = 0;
    }

    update(dt, isLit, syncedCharge = null, syncedEnergized = null) {
      this.isLit = isLit;
      if (syncedCharge !== null) {
        this.charge = syncedCharge;
        this.isEnergized = syncedEnergized !== null ? syncedEnergized : this.charge >= 0.99;
      } else {
        if (isLit) {
          this.charge = Geometry.clamp(this.charge + this.chargeRate * dt, 0, 1);
        } else {
          this.charge = Geometry.clamp(this.charge - this.decayRate * dt, 0, 1);
        }
        this.isEnergized = this.charge >= 0.99;
      }

      const spinSpeed = this.isEnergized ? 2.4 : isLit ? 1.5 : 0.12;
      this.spinAngle += spinSpeed * dt;
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Glow halo when energized or receiving beam
      if (this.charge > 0.05) {
        const glowAlpha = 0.18 + this.charge * 0.35;
        const grad = ctx.createRadialGradient(0, 0, this.radius * 0.3, 0, 0, this.radius * 1.65);
        grad.addColorStop(0, `rgba(255, 179, 71, ${glowAlpha})`);
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 1.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rotating gear teeth
      ctx.save();
      ctx.rotate(this.spinAngle);
      ctx.fillStyle = this.isEnergized ? "#f0b44c" : "#7c6546";
      ctx.strokeStyle = this.isEnergized ? "#ffe099" : "#b89661";
      ctx.lineWidth = 2;

      const innerR = this.radius - 4;
      const outerR = this.radius + 5;
      ctx.beginPath();
      for (let i = 0; i < this.teeth; i += 1) {
        const base = (i * Math.PI * 2) / this.teeth;
        const step = (Math.PI * 2) / this.teeth;
        ctx.lineTo(Math.cos(base) * innerR, Math.sin(base) * innerR);
        ctx.lineTo(Math.cos(base + step * 0.18) * outerR, Math.sin(base + step * 0.18) * outerR);
        ctx.lineTo(Math.cos(base + step * 0.52) * outerR, Math.sin(base + step * 0.52) * outerR);
        ctx.lineTo(Math.cos(base + step * 0.7) * innerR, Math.sin(base + step * 0.7) * innerR);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Core optical receptor ring
      ctx.fillStyle = "#181d27";
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.58, 0, Math.PI * 2);
      ctx.fill();

      // Charge progress arc
      if (this.charge > 0) {
        ctx.strokeStyle = this.isEnergized ? "#7dffb3" : "#ff884d";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.charge);
        ctx.stroke();
      }

      // Center jewel
      ctx.fillStyle = this.isEnergized ? "#7dffb3" : this.isLit ? "#ffb347" : "#445066";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  ns.Gear = Gear;
})(window.G1350);
