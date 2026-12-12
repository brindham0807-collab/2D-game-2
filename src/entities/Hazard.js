window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Environmental hazard (steam vent or ember fissure).
   * Can be static or cycle on a timer, and optionally block optical beams.
   */
  class Hazard {
    constructor({
      id = "hazard-1",
      x,
      y,
      radius = 24,
      cyclePeriod = 0,
      activeRatio = 1,
      phaseOffset = 0,
      blocksBeam = false,
      label = "Thermal Vent"
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.cyclePeriod = cyclePeriod;
      this.activeRatio = activeRatio;
      this.phaseOffset = phaseOffset;
      this.blocksBeam = blocksBeam;
      this.label = label;
      this.timer = 0;
      this.isActive = true;
    }

    reset() {
      this.timer = 0;
      this.updateActiveState();
    }

    update(dt) {
      this.timer += dt;
      this.updateActiveState();
    }

    updateActiveState() {
      if (this.cyclePeriod <= 0) {
        this.isActive = true;
        return;
      }
      const phase = ((this.timer + this.phaseOffset) % this.cyclePeriod) / this.cyclePeriod;
      this.isActive = phase < this.activeRatio;
    }

    hitsPlayer(player) {
      if (!this.isActive) return false;
      return Geometry.circlesOverlap(player.x, player.y, player.radius * 0.8, this.x, this.y, this.radius * 0.82);
    }

    render(ctx, elapsedTime) {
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
