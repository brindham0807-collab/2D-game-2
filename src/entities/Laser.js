window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Traces and renders an ember optical beam emitted by a Theodolite,
   * supporting reflections off mirrors and hits on gears, hazards, and walls.
   */
  class Laser {
    constructor({ maxBounces = 6, maxDistance = 2000, color = "#ff6a2b" } = {}) {
      this.maxBounces = maxBounces;
      this.maxDistance = maxDistance;
      this.color = color;
      this.segments = [];
      this.hitGears = new Set();
      this.terminalPoint = null;
    }

    /**
     * Traces the beam path through the current level geometry.
     */
    trace(originX, originY, angle, context) {
      const { walls, mirrors = [], gears = [], hazards = [], bounds } = context;

      this.segments = [];
      this.hitGears.clear();
      this.terminalPoint = null;

      let ox = originX;
      let oy = originY;
      let dx = Math.cos(angle);
      let dy = Math.sin(angle);

      const boundWalls = [
        { x: -20, y: -20, width: bounds.width + 40, height: 20 },
        { x: -20, y: bounds.height, width: bounds.width + 40, height: 20 },
        { x: -20, y: 0, width: 20, height: bounds.height },
        { x: bounds.width, y: 0, width: 20, height: bounds.height }
      ];
      const allWalls = walls.concat(boundWalls);

      for (let bounce = 0; bounce <= this.maxBounces; bounce += 1) {
        let bestHit = null;
        let hitKind = null;
        let hitTarget = null;

        // 1. Check walls and chamber bounds
        for (let i = 0; i < allWalls.length; i += 1) {
          const hit = Geometry.rayRectIntersection(ox, oy, dx, dy, allWalls[i]);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "wall";
            hitTarget = allWalls[i];
          }
        }

        // 2. Check reflective mirrors/prisms (scalable for later levels)
        for (let i = 0; i < mirrors.length; i += 1) {
          const m = mirrors[i];
          const hit = Geometry.raySegmentIntersection(ox, oy, dx, dy, m.x1, m.y1, m.x2, m.y2);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "mirror";
            hitTarget = m;
          }
        }

        // 3. Check optical gears
        for (let i = 0; i < gears.length; i += 1) {
          const gear = gears[i];
          const hit = Geometry.rayCircleIntersection(ox, oy, dx, dy, gear.x, gear.y, gear.radius);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "gear";
            hitTarget = gear;
          }
        }

        // 4. Check opaque blocking hazards if configured to block beams
        for (let i = 0; i < hazards.length; i += 1) {
          const hazard = hazards[i];
          if (!hazard.blocksBeam || !hazard.isActive) continue;
          const hit = Geometry.rayCircleIntersection(ox, oy, dx, dy, hazard.x, hazard.y, hazard.radius);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "hazard";
            hitTarget = hazard;
          }
        }

        if (!bestHit || bestHit.t > this.maxDistance) {
          const ex = ox + dx * this.maxDistance;
          const ey = oy + dy * this.maxDistance;
          this.segments.push({ x1: ox, y1: oy, x2: ex, y2: ey });
          this.terminalPoint = { x: ex, y: ey, kind: "limit" };
          break;
        }

        this.segments.push({ x1: ox, y1: oy, x2: bestHit.x, y2: bestHit.y });

        if (hitKind === "gear" && hitTarget) {
          this.hitGears.add(hitTarget);
          this.terminalPoint = { x: bestHit.x, y: bestHit.y, kind: "gear" };
          break;
        }

        if (hitKind === "mirror") {
          const reflected = Geometry.reflectVector(dx, dy, bestHit.nx, bestHit.ny);
          ox = bestHit.x + reflected.dx * 0.5;
          oy = bestHit.y + reflected.dy * 0.5;
          dx = reflected.dx;
          dy = reflected.dy;
          continue;
        }

        this.terminalPoint = { x: bestHit.x, y: bestHit.y, kind: hitKind };
        break;
      }
    }

    render(ctx, elapsedTime) {
      if (this.segments.length === 0) return;

      const pulse = 0.88 + Math.sin(elapsedTime * 9) * 0.12;
      ctx.save();
      ctx.lineCap = "round";

      // Outer thermal aura
      ctx.strokeStyle = "rgba(255, 106, 43, 0.24)";
      ctx.lineWidth = 12 * pulse;
      this.strokePath(ctx);

      // Mid ember beam
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 5 * pulse;
      this.strokePath(ctx);

      // Inner white-gold filament
      ctx.strokeStyle = "#fff1c9";
      ctx.lineWidth = 1.9;
      this.strokePath(ctx);

      // Impact flare
      if (this.terminalPoint) {
        const { x, y } = this.terminalPoint;
        const flareRadius = 7 + Math.sin(elapsedTime * 14) * 2;
        const grad = ctx.createRadialGradient(x, y, 1, x, y, flareRadius * 2);
        grad.addColorStop(0, "rgba(255, 244, 204, 0.95)");
        grad.addColorStop(0.45, "rgba(255, 120, 48, 0.7)");
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, flareRadius * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    strokePath(ctx) {
      ctx.beginPath();
      for (let i = 0; i < this.segments.length; i += 1) {
        const seg = this.segments[i];
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      }
      ctx.stroke();
    }
  }

  ns.Laser = Laser;
})(window.G1350);
