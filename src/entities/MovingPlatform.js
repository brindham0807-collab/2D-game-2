window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Moving metallic platform that travels smoothly along predefined waypoints,
   * optionally blocking laser beams (as a moving shuttle barrier) or carrying
   * attached entities such as mirrors or receivers.
   */
  class MovingPlatform {
    constructor({
      id = "platform-1",
      x = 0,
      y = 0,
      width = 80,
      height = 50,
      waypoints = null,
      speed = 50,
      patrolPhase = 0,
      pauseAtStart = 0.8,
      pauseAtEnd = 0.8,
      blocksBeam = false,
      label = ""
    }) {
      this.id = id;
      this.spawnX = x;
      this.spawnY = y;
      this.x = x;
      this.y = y;
      this.prevX = x;
      this.prevY = y;
      this.dx = 0;
      this.dy = 0;
      this.width = width;
      this.height = height;
      this.waypoints = Array.isArray(waypoints) && waypoints.length >= 2
        ? waypoints.map((wp) => ({ x: wp.x, y: wp.y }))
        : [{ x, y }, { x, y }];
      this.speed = speed;
      this.patrolPhase = patrolPhase;
      this.pauseAtStart = Math.max(0, pauseAtStart);
      this.pauseAtEnd = Math.max(0, pauseAtEnd);
      this.blocksBeam = Boolean(blocksBeam);
      this.label = label;

      this.timer = 0;
      this.isPausedAtWaypoint = false;
      this.totalPathLength = this.computePathLength();
      this.updatePosition();
      this.prevX = this.x;
      this.prevY = this.y;
    }

    computePathLength() {
      let len = 0;
      for (let i = 1; i < this.waypoints.length; i += 1) {
        len += Geometry.distance(
          this.waypoints[i - 1].x,
          this.waypoints[i - 1].y,
          this.waypoints[i].x,
          this.waypoints[i].y
        );
      }
      return len;
    }

    reset() {
      this.timer = 0;
      this.x = this.spawnX;
      this.y = this.spawnY;
      this.dx = 0;
      this.dy = 0;
      this.isPausedAtWaypoint = false;
      this.updatePosition();
      this.prevX = this.x;
      this.prevY = this.y;
    }

    update(dt) {
      this.prevX = this.x;
      this.prevY = this.y;
      this.timer += dt;
      this.updatePosition();
      this.dx = this.x - this.prevX;
      this.dy = this.y - this.prevY;
    }

    updatePosition() {
      if (this.totalPathLength <= 0 || this.speed <= 0) return;

      const oneWaySec = this.totalPathLength / this.speed;
      const cycleSec = this.pauseAtStart + oneWaySec + this.pauseAtEnd + oneWaySec;
      const t = (this.timer + this.patrolPhase * cycleSec) % cycleSec;

      let eased = 0;
      if (t < this.pauseAtStart) {
        eased = 0;
        this.isPausedAtWaypoint = true;
      } else if (t < this.pauseAtStart + oneWaySec) {
        const u = (t - this.pauseAtStart) / oneWaySec;
        eased = 0.5 - 0.5 * Math.cos(u * Math.PI);
        this.isPausedAtWaypoint = false;
      } else if (t < this.pauseAtStart + oneWaySec + this.pauseAtEnd) {
        eased = 1;
        this.isPausedAtWaypoint = true;
      } else {
        const u = (t - this.pauseAtStart - oneWaySec - this.pauseAtEnd) / oneWaySec;
        eased = 0.5 - 0.5 * Math.cos((1 - u) * Math.PI);
        this.isPausedAtWaypoint = false;
      }

      let targetDist = eased * this.totalPathLength;
      for (let i = 1; i < this.waypoints.length; i += 1) {
        const p0 = this.waypoints[i - 1];
        const p1 = this.waypoints[i];
        const segLen = Geometry.distance(p0.x, p0.y, p1.x, p1.y);
        if (targetDist <= segLen || i === this.waypoints.length - 1) {
          const frac = segLen > 0 ? Geometry.clamp(targetDist / segLen, 0, 1) : 0;
          this.x = Geometry.lerp(p0.x, p1.x, frac);
          this.y = Geometry.lerp(p0.y, p1.y, frac);
          break;
        }
        targetDist -= segLen;
      }
    }

    render(ctx) {
      ctx.save();

      // Patrol guide track between center positions of endpoints
      if (this.waypoints.length >= 2 && this.totalPathLength > 2) {
        const p0 = this.waypoints[0];
        const p1 = this.waypoints[this.waypoints.length - 1];
        ctx.strokeStyle = "rgba(168, 116, 56, 0.28)";
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(p0.x + this.width * 0.5, p0.y + this.height * 0.5);
        ctx.lineTo(p1.x + this.width * 0.5, p1.y + this.height * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Drop shadow into chasm
      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.fillRect(this.x + 4, this.y + 6, this.width, this.height);

      // Platform deck or armored beam-blocking barrier
      if (this.blocksBeam) {
        const grad = ctx.createLinearGradient(this.x, this.y, this.x + this.width, this.y + this.height);
        grad.addColorStop(0, "#3b353e");
        grad.addColorStop(1, "#221e26");
        ctx.fillStyle = grad;
        ctx.fillRect(this.x, this.y, this.width, this.height);

        ctx.strokeStyle = "#d49b4b";
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

        // Caution stripes indicating solid barrier
        ctx.strokeStyle = "rgba(255, 138, 48, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sy = this.y + 8; sy < this.y + this.height - 4; sy += 12) {
          ctx.moveTo(this.x + 4, sy);
          ctx.lineTo(this.x + this.width - 4, sy + 4);
        }
        ctx.stroke();
      } else {
        const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
        grad.addColorStop(0, "#343b4a");
        grad.addColorStop(1, "#212632");
        ctx.fillStyle = grad;
        ctx.fillRect(this.x, this.y, this.width, this.height);

        ctx.strokeStyle = "#a87438";
        ctx.lineWidth = 2.2;
        ctx.strokeRect(this.x + 1, this.y + 1, this.width - 2, this.height - 2);

        // Corner rivets
        ctx.fillStyle = "#d49b4b";
        [
          [this.x + 5, this.y + 5],
          [this.x + this.width - 5, this.y + 5],
          [this.x + 5, this.y + this.height - 5],
          [this.x + this.width - 5, this.y + this.height - 5]
        ].forEach(([rx, ry]) => {
          ctx.beginPath();
          ctx.arc(rx, ry, 2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.restore();
    }
  }

  ns.MovingPlatform = MovingPlatform;
})(window.G1350);
