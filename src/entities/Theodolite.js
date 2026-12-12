window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry, Laser } = ns;

  /**
   * Optical surveying turret that emits an ember Laser at a configurable bearing.
   * Players within interaction range can rotate the Theodolite.
   */
  class Theodolite {
    constructor({
      id = "theo-1",
      x,
      y,
      angleDeg = 0,
      radius = 20,
      interactRadius = 58,
      rotationSpeedDeg = 95,
      locked = false
    }) {
      this.id = id;
      this.x = x;
      this.y = y;
      this.initialAngle = Geometry.degToRad(angleDeg);
      this.angle = this.initialAngle;
      this.radius = radius;
      this.interactRadius = interactRadius;
      this.rotationSpeed = Geometry.degToRad(rotationSpeedDeg);
      this.locked = locked;
      this.isPlayerNear = false;
      this.laser = new Laser();
    }

    reset() {
      this.angle = this.initialAngle;
      this.isPlayerNear = false;
    }

    getBearingDegrees() {
      const deg = Math.round(Geometry.radToDeg(Geometry.normalizeAngle(this.angle))) % 360;
      return String(deg).padStart(3, "0");
    }

    update(dt, player, input, traceContext) {
      const dist = Geometry.distance(player.x, player.y, this.x, this.y);
      this.isPlayerNear = dist <= this.interactRadius + player.radius;

      if (this.isPlayerNear && !this.locked) {
        let spin = 0;
        if (input.rotateLeft) spin -= 1;
        if (input.rotateRight) spin += 1;

        if (spin !== 0) {
          this.angle = Geometry.normalizeAngle(this.angle + spin * this.rotationSpeed * dt);
        }
      }

      const muzzleOffset = this.radius + 4;
      const ox = this.x + Math.cos(this.angle) * muzzleOffset;
      const oy = this.y + Math.sin(this.angle) * muzzleOffset;
      this.laser.trace(ox, oy, this.angle, traceContext);
    }

    renderLaser(ctx, elapsedTime) {
      this.laser.render(ctx, elapsedTime);
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Interaction ring when player is nearby
      if (this.isPlayerNear && !this.locked) {
        ctx.strokeStyle = "rgba(255, 179, 71, 0.55)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, this.interactRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Tripod base legs
      ctx.strokeStyle = "#6c5230";
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        const legAngle = (i * Math.PI * 2) / 3 + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(legAngle) * (this.radius + 4), Math.sin(legAngle) * (this.radius + 4));
        ctx.stroke();
      }

      // Graduated brass azimuth ring
      ctx.fillStyle = "#252a36";
      ctx.strokeStyle = this.isPlayerNear ? "#ffb347" : "#d49b4b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Azimuth tick marks
      ctx.strokeStyle = "rgba(243, 234, 216, 0.45)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 12; i += 1) {
        const tick = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(tick) * (this.radius - 5), Math.sin(tick) * (this.radius - 5));
        ctx.lineTo(Math.cos(tick) * (this.radius - 1), Math.sin(tick) * (this.radius - 1));
        ctx.stroke();
      }

      // Rotating optical barrel
      ctx.rotate(this.angle);
      ctx.fillStyle = "#d49b4b";
      ctx.fillRect(-6, -6, this.radius + 10, 12);

      // Focusing lens tip
      ctx.fillStyle = "#ff7833";
      ctx.fillRect(this.radius - 1, -4, 6, 8);

      // Center pivot cap
      ctx.fillStyle = "#f3ead8";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  ns.Theodolite = Theodolite;
})(window.G1350);
