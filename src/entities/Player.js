window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Represents the player-controlled surveyor navigating the chamber
   * and aligning Theodolites.
   */
  class Player {
    constructor({ x, y, radius = 15, speed = 220 } = {}) {
      this.spawnX = x;
      this.spawnY = y;
      this.x = x;
      this.y = y;
      this.radius = radius;
      this.speed = speed;
      this.facing = 0;
      this.vx = 0;
      this.vy = 0;
      this.walkPhase = 0;
    }

    reset() {
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.vx = 0;
      this.vy = 0;
      this.facing = 0;
      this.walkPhase = 0;
    }

    /**
     * Positions the surveyor at the active Theodolite's eyepiece station
     * so the character visibly operates and tracks the rotating scope.
     */
    updateOperator(dt, theodolite, input) {
      const stationDist = theodolite.radius + this.radius + 4;
      const targetX = theodolite.x - Math.cos(theodolite.angle) * stationDist;
      const targetY = theodolite.y - Math.sin(theodolite.angle) * stationDist;

      const smooth = 1 - Math.exp(-14 * dt);
      this.x = Geometry.lerp(this.x, targetX, smooth);
      this.y = Geometry.lerp(this.y, targetY, smooth);
      this.facing = theodolite.angle;

      if (input.rotateLeft || input.rotateRight) {
        this.walkPhase += dt * 10;
      }
    }

    update(dt, input, bounds, walls, solidObstacles) {
      let moveX = 0;
      let moveY = 0;

      if (input.left) moveX -= 1;
      if (input.right) moveX += 1;
      if (input.up) moveY -= 1;
      if (input.down) moveY += 1;

      const length = Math.hypot(moveX, moveY);
      if (length > 0) {
        moveX /= length;
        moveY /= length;
        this.facing = Math.atan2(moveY, moveX);
        this.walkPhase += dt * 11;
      }

      this.vx = moveX * this.speed;
      this.vy = moveY * this.speed;

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      this.x = Geometry.clamp(this.x, this.radius, bounds.width - this.radius);
      this.y = Geometry.clamp(this.y, this.radius, bounds.height - this.radius);

      for (let i = 0; i < walls.length; i += 1) {
        Geometry.resolveCircleRect(this, walls[i]);
      }

      for (let i = 0; i < solidObstacles.length; i += 1) {
        const obs = solidObstacles[i];
        if (typeof obs.resolveCircleCollision === "function") {
          obs.resolveCircleCollision(this);
        } else if (typeof obs.radius === "number") {
          Geometry.resolveCircleObstacle(this, obs.x, obs.y, obs.radius);
        } else if (typeof obs.width === "number" && typeof obs.height === "number") {
          Geometry.resolveCircleRect(this, obs);
        }
      }
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Soft contact shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 5, this.radius * 0.95, this.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(this.facing);

      // Surveyor satchel / cloak shoulders
      const bob = Math.sin(this.walkPhase) * 1.4;
      ctx.fillStyle = "#314957";
      ctx.strokeStyle = "#8ab7c2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, bob * 0.35, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Brass surveyor goggles / visor pointing along facing
      ctx.fillStyle = "#d49b4b";
      ctx.beginPath();
      ctx.arc(this.radius * 0.42, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffcb77";
      ctx.beginPath();
      ctx.arc(this.radius * 0.52, 0, 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  ns.Player = Player;
})(window.G1350);
