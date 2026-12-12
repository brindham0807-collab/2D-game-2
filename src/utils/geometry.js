window.G1350 = window.G1350 || {};

(function (ns) {
  const TAU = Math.PI * 2;
  const EPSILON = 1e-6;

  /**
   * Reusable 2D geometry, collision, and raycasting helpers.
   */
  const Geometry = {
    TAU,

    clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    normalizeAngle(radians) {
      const mod = radians % TAU;
      return mod < 0 ? mod + TAU : mod;
    },

    /**
     * Wraps a signed angle difference into [-PI, PI].
     */
    shortestAngleDiff(fromRad, toRad) {
      let diff = (toRad - fromRad) % TAU;
      if (diff > Math.PI) diff -= TAU;
      if (diff < -Math.PI) diff += TAU;
      return diff;
    },

    /**
     * Maps any angle into the nearest value inside [minRad, maxRad],
     * supporting arcs that cross 360 degrees.
     */
    clampAngleToArc(angleRad, minRad, maxRad) {
      const mid = (minRad + maxRad) * 0.5;
      const diff = this.shortestAngleDiff(mid, angleRad);
      return this.clamp(mid + diff, minRad, maxRad);
    },

    degToRad(degrees) {
      return (degrees * Math.PI) / 180;
    },

    radToDeg(radians) {
      return (radians * 180) / Math.PI;
    },

    distance(x1, y1, x2, y2) {
      return Math.hypot(x2 - x1, y2 - y1);
    },

    /**
     * Shortest Euclidean distance from point (px, py) to segment (x1,y1)-(x2,y2).
     */
    pointToSegmentDistance(px, py, x1, y1, x2, y2) {
      const vx = x2 - x1;
      const vy = y2 - y1;
      const lenSq = vx * vx + vy * vy;
      if (lenSq <= EPSILON) {
        return Math.hypot(px - x1, py - y1);
      }
      const t = this.clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
      const projX = x1 + vx * t;
      const projY = y1 + vy * t;
      return Math.hypot(px - projX, py - projY);
    },

    /**
     * Pushes a circle entity out of an axis-aligned rectangle if overlapping.
     */
    resolveCircleRect(entity, rect) {
      const closestX = this.clamp(entity.x, rect.x, rect.x + rect.width);
      const closestY = this.clamp(entity.y, rect.y, rect.y + rect.height);
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= entity.radius * entity.radius) {
        return false;
      }

      const dist = Math.sqrt(distSq);
      if (dist > EPSILON) {
        const overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap;
        entity.y += (dy / dist) * overlap;
        return true;
      }

      // Circle center is inside the rectangle; push out along shallowest axis.
      const leftPen = entity.x - rect.x;
      const rightPen = rect.x + rect.width - entity.x;
      const topPen = entity.y - rect.y;
      const bottomPen = rect.y + rect.height - entity.y;
      const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

      if (minPen === leftPen) entity.x = rect.x - entity.radius;
      else if (minPen === rightPen) entity.x = rect.x + rect.width + entity.radius;
      else if (minPen === topPen) entity.y = rect.y - entity.radius;
      else entity.y = rect.y + rect.height + entity.radius;

      return true;
    },

    /**
     * Pushes a movable circle out of a stationary circular obstacle.
     */
    resolveCircleObstacle(entity, cx, cy, obstacleRadius) {
      const dx = entity.x - cx;
      const dy = entity.y - cy;
      const minDist = entity.radius + obstacleRadius;
      const distSq = dx * dx + dy * dy;

      if (distSq >= minDist * minDist) {
        return false;
      }

      const dist = Math.sqrt(distSq) || EPSILON;
      const overlap = minDist - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
      return true;
    },

    /**
     * Checks circle-to-circle overlap.
     */
    circlesOverlap(x1, y1, r1, x2, y2, r2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const sum = r1 + r2;
      return dx * dx + dy * dy <= sum * sum;
    },

    /**
     * Intersects a ray (origin + t * dir, t >= 0) with a line segment.
     */
    raySegmentIntersection(ox, oy, dx, dy, x1, y1, x2, y2) {
      const sx = x2 - x1;
      const sy = y2 - y1;
      const denom = dx * sy - dy * sx;

      if (Math.abs(denom) < EPSILON) {
        return null;
      }

      const qpx = x1 - ox;
      const qpy = y1 - oy;
      const t = (qpx * sy - qpy * sx) / denom;
      const u = (qpx * dy - qpy * dx) / denom;

      if (t <= EPSILON || u < 0 || u > 1) {
        return null;
      }

      const segLen = Math.hypot(sx, sy) || 1;
      let nx = -sy / segLen;
      let ny = sx / segLen;
      if (nx * dx + ny * dy > 0) {
        nx = -nx;
        ny = -ny;
      }

      return {
        t,
        x: ox + dx * t,
        y: oy + dy * t,
        nx,
        ny
      };
    },

    /**
     * Intersects a ray with an axis-aligned rectangle.
     */
    rayRectIntersection(ox, oy, dx, dy, rect) {
      const x1 = rect.x;
      const y1 = rect.y;
      const x2 = rect.x + rect.width;
      const y2 = rect.y + rect.height;

      const edges = [
        [x1, y1, x2, y1],
        [x2, y1, x2, y2],
        [x2, y2, x1, y2],
        [x1, y2, x1, y1]
      ];

      let closest = null;
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        const hit = this.raySegmentIntersection(ox, oy, dx, dy, e[0], e[1], e[2], e[3]);
        if (hit && (!closest || hit.t < closest.t)) {
          closest = hit;
        }
      }
      return closest;
    },

    /**
     * Intersects a ray with a circle.
     */
    rayCircleIntersection(ox, oy, dx, dy, cx, cy, radius) {
      const fx = ox - cx;
      const fy = oy - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - radius * radius;
      const discriminant = b * b - 4 * c;

      if (discriminant < 0) {
        return null;
      }

      const sqrtDisc = Math.sqrt(discriminant);
      const t1 = (-b - sqrtDisc) / 2;
      const t2 = (-b + sqrtDisc) / 2;
      const t = t1 > EPSILON ? t1 : t2 > EPSILON ? t2 : -1;

      if (t <= EPSILON) {
        return null;
      }

      const hx = ox + dx * t;
      const hy = oy + dy * t;
      const nx = (hx - cx) / radius;
      const ny = (hy - cy) / radius;

      return { t, x: hx, y: hy, nx, ny };
    },

    /**
     * Reflects a unit direction vector across a surface normal.
     */
    reflectVector(dx, dy, nx, ny) {
      const dot = dx * nx + dy * ny;
      const rx = dx - 2 * dot * nx;
      const ry = dy - 2 * dot * ny;
      const len = Math.hypot(rx, ry) || 1;
      return { dx: rx / len, dy: ry / len };
    }
  };

  ns.Geometry = Geometry;
})(window.G1350);
