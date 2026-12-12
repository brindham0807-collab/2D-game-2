window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Traces and renders an ember optical beam emitted by a LaserEmitter / Theodolite,
   * supporting reflections off mirrors, obstacle/wall blocking, target area checks,
   * receiver activation detection, animated beam waves, and amber energy particles.
   */
  class Laser {
    constructor({ maxBounces = 6, maxDistance = 2000, color = "#ff6a2b" } = {}) {
      this.maxBounces = maxBounces;
      this.maxDistance = maxDistance;
      this.color = color;

      this.segments = [];
      this.hitGears = new Set();
      this.hitReceivers = new Set();
      this.hitTargetAreas = new Set();
      this.hitMirrors = [];
      this.blockedByHazard = null;
      this.terminalPoint = null;

      this.beamParticles = [];
      this.impactSparks = [];
      this.particleSpawnTimer = 0;
      this.impactSparkTimer = 0;
      this._boundWalls = null;
      this._boundWallsKey = "";
    }

    clearPath() {
      this.segments = [];
      this.hitGears.clear();
      this.hitReceivers.clear();
      this.hitTargetAreas.clear();
      this.hitMirrors = [];
      this.blockedByHazard = null;
      this.terminalPoint = null;
    }

    clear() {
      this.clearPath();
      this.beamParticles = [];
      this.impactSparks = [];
      this.particleSpawnTimer = 0;
      this.impactSparkTimer = 0;
      this._boundWalls = null;
      this._boundWallsKey = "";
    }

    /**
     * Traces the straight-line ray path (and reflections) through the level geometry.
     */
    trace(originX, originY, angle, context) {
      const {
        walls = [],
        obstacles = [],
        mirrors = [],
        receivers = [],
        gears = [],
        hazards = [],
        targetAreas = [],
        bounds
      } = context;

      this.clearPath();

      let ox = originX;
      let oy = originY;
      let dx = Math.cos(angle);
      let dy = Math.sin(angle);

      const bwKey = `${bounds.width}x${bounds.height}`;
      if (!this._boundWalls || this._boundWallsKey !== bwKey) {
        this._boundWallsKey = bwKey;
        this._boundWalls = [
          { x: -20, y: -20, width: bounds.width + 40, height: 20 },
          { x: -20, y: bounds.height, width: bounds.width + 40, height: 20 },
          { x: -20, y: 0, width: 20, height: bounds.height },
          { x: bounds.width, y: 0, width: 20, height: bounds.height }
        ];
      }
      const boundWalls = this._boundWalls;

      // Build set of gears already represented by a mounted EnergyReceiver so rays
      // use the receiver's calibrated hitRadius tolerance cleanly.
      const receiverLinkedGearIds = new Set();
      for (let i = 0; i < receivers.length; i += 1) {
        if (receivers[i].linkedGearId) {
          receiverLinkedGearIds.add(receivers[i].linkedGearId);
        }
      }

      for (let bounce = 0; bounce <= this.maxBounces; bounce += 1) {
        let bestHit = null;
        let hitKind = null;
        let hitTarget = null;

        // 1. Check walls and chamber bounds without allocating concatenated array
        for (let i = 0; i < walls.length; i += 1) {
          const hit = Geometry.rayRectIntersection(ox, oy, dx, dy, walls[i]);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "wall";
            hitTarget = walls[i];
          }
        }
        for (let i = 0; i < boundWalls.length; i += 1) {
          const hit = Geometry.rayRectIntersection(ox, oy, dx, dy, boundWalls[i]);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "wall";
            hitTarget = boundWalls[i];
          }
        }

        // 2. Check blocking obstacles (rectangular, circular, or rotating platforms)
        for (let i = 0; i < obstacles.length; i += 1) {
          const obs = obstacles[i];
          if (obs.blocksBeam === false) continue;
          const hit = typeof obs.rayIntersect === "function"
            ? obs.rayIntersect(ox, oy, dx, dy)
            : typeof obs.radius === "number"
              ? Geometry.rayCircleIntersection(ox, oy, dx, dy, obs.x, obs.y, obs.radius)
              : Geometry.rayRectIntersection(ox, oy, dx, dy, obs);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "obstacle";
            hitTarget = obs;
          }
        }

        // 3. Check reflective mirrors / prisms (prepared for Level 3+)
        for (let i = 0; i < mirrors.length; i += 1) {
          const m = mirrors[i];
          const hit = Geometry.raySegmentIntersection(ox, oy, dx, dy, m.x1, m.y1, m.x2, m.y2);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "mirror";
            hitTarget = m;
          }
        }

        // 4. Check energy receiver nodes (using hitRadius for fair alignment tolerance)
        for (let i = 0; i < receivers.length; i += 1) {
          const receiver = receivers[i];
          if (receiver.minBounceCount > 0 && bounce < receiver.minBounceCount) continue;
          const hitR = receiver.hitRadius || receiver.radius;
          const hit = Geometry.rayCircleIntersection(ox, oy, dx, dy, receiver.x, receiver.y, hitR);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "receiver";
            hitTarget = receiver;
          }
        }

        // 5. Check standalone optical gears without a paired EnergyReceiver
        for (let i = 0; i < gears.length; i += 1) {
          const gear = gears[i];
          if (receiverLinkedGearIds.has(gear.id)) continue;
          const hit = Geometry.rayCircleIntersection(ox, oy, dx, dy, gear.x, gear.y, gear.radius);
          if (hit && (!bestHit || hit.t < bestHit.t)) {
            bestHit = hit;
            hitKind = "gear";
            hitTarget = gear;
          }
        }

        // 6. Check opaque blocking hazards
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

        const segMaxT = bestHit ? Math.min(bestHit.t, this.maxDistance) : this.maxDistance;

        // 7. Record any required pass-through target areas crossed along this segment
        for (let i = 0; i < targetAreas.length; i += 1) {
          const area = targetAreas[i];
          const passHit = typeof area.radius === "number"
            ? Geometry.rayCircleIntersection(ox, oy, dx, dy, area.x, area.y, area.radius)
            : Geometry.rayRectIntersection(ox, oy, dx, dy, area);
          if (passHit && passHit.t <= segMaxT) {
            this.hitTargetAreas.add(area.id);
          }
        }

        if (!bestHit || bestHit.t > this.maxDistance) {
          const ex = ox + dx * this.maxDistance;
          const ey = oy + dy * this.maxDistance;
          this.segments.push({
            x1: ox,
            y1: oy,
            x2: ex,
            y2: ey,
            dx,
            dy,
            length: this.maxDistance
          });
          if (hitKind === "hazard") {
          this.blockedByHazard = hitTarget;
        }

        this.terminalPoint = { x: ex, y: ey, kind: "limit", nx: -dx, ny: -dy };
          break;
        }

        this.segments.push({
          x1: ox,
          y1: oy,
          x2: bestHit.x,
          y2: bestHit.y,
          dx,
          dy,
          length: bestHit.t
        });

        if (hitKind === "receiver" && hitTarget) {
          if (hitTarget.acceptsBeam(this.hitTargetAreas)) {
            this.hitReceivers.add(hitTarget);
          }
          if (hitKind === "hazard") {
          this.blockedByHazard = hitTarget;
        }

        this.terminalPoint = {
            x: bestHit.x,
            y: bestHit.y,
            kind: "receiver",
            nx: bestHit.nx,
            ny: bestHit.ny
          };
          break;
        }

        if (hitKind === "gear" && hitTarget) {
          this.hitGears.add(hitTarget);
          if (hitKind === "hazard") {
          this.blockedByHazard = hitTarget;
        }

        this.terminalPoint = {
            x: bestHit.x,
            y: bestHit.y,
            kind: "gear",
            nx: bestHit.nx,
            ny: bestHit.ny
          };
          break;
        }

        if (hitKind === "mirror") {
          this.hitMirrors.push({ mirror: hitTarget, x: bestHit.x, y: bestHit.y });
          const reflected = Geometry.reflectVector(dx, dy, bestHit.nx, bestHit.ny);
          ox = bestHit.x + reflected.dx * 0.5;
          oy = bestHit.y + reflected.dy * 0.5;
          dx = reflected.dx;
          dy = reflected.dy;
          continue;
        }

        if (hitKind === "hazard") {
          this.blockedByHazard = hitTarget;
        }

        this.terminalPoint = {
          x: bestHit.x,
          y: bestHit.y,
          kind: hitKind,
          nx: bestHit.nx,
          ny: bestHit.ny
        };
        break;
      }
    }

    /**
     * Updates subtle amber energy motes flowing along active segments
     * and impact sparks at the beam's terminal point.
     */
    updateParticles(dt, isActive = true) {
      if (isActive && this.segments.length > 0 && !ns.isReducedMotion) {
        this.particleSpawnTimer -= dt;
        if (this.particleSpawnTimer <= 0 && this.beamParticles.length < 48) {
          this.particleSpawnTimer = 0.045;
          const seg = this.segments[Math.floor(Math.random() * this.segments.length)];
          if (seg && seg.length > 18) {
            const dist = Math.random() * Math.max(4, seg.length - 16);
            const perpX = -seg.dy;
            const perpY = seg.dx;
            const offset = (Math.random() - 0.5) * 6;
            const speed = 150 + Math.random() * 140;

            this.beamParticles.push({
              x: seg.x1 + seg.dx * dist + perpX * offset,
              y: seg.y1 + seg.dy * dist + perpY * offset,
              vx: seg.dx * speed + perpX * (Math.random() - 0.5) * 14,
              vy: seg.dy * speed + perpY * (Math.random() - 0.5) * 14,
              life: 0,
              maxLife: Math.min(0.45, Math.max(0.16, (seg.length - dist) / speed)),
              size: 1.4 + Math.random() * 1.8,
              color: Math.random() > 0.4 ? "#ffd27d" : "#ff9b3d"
            });
          }
        }

        if (this.terminalPoint && this.terminalPoint.kind !== "limit") {
          this.impactSparkTimer -= dt;
          if (this.impactSparkTimer <= 0 && this.impactSparks.length < 36) {
            const isReceiverHit = this.terminalPoint.kind === "receiver" || this.terminalPoint.kind === "gear";
            this.impactSparkTimer = isReceiverHit ? 0.09 : 0.075;
            const baseAngle = Math.atan2(this.terminalPoint.ny || 0, this.terminalPoint.nx || -1);
            const spread = isReceiverHit ? Math.PI : 1.1;
            const sparkAngle = baseAngle + (Math.random() - 0.5) * spread;
            const speed = isReceiverHit ? 40 + Math.random() * 65 : 55 + Math.random() * 85;

            this.impactSparks.push({
              x: this.terminalPoint.x,
              y: this.terminalPoint.y,
              vx: Math.cos(sparkAngle) * speed,
              vy: Math.sin(sparkAngle) * speed,
              life: 0,
              maxLife: 0.22 + Math.random() * 0.2,
              size: 1.3 + Math.random() * 1.5,
              color: isReceiverHit ? "#ffe49e" : "#ff7e3d"
            });
          }
        }
      }

      for (let i = this.beamParticles.length - 1; i >= 0; i -= 1) {
        const p = this.beamParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.beamParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = this.impactSparks.length - 1; i >= 0; i -= 1) {
        const s = this.impactSparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.impactSparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 1 - Math.min(1, dt * 4);
        s.vy *= 1 - Math.min(1, dt * 4);
      }
    }

    render(ctx, elapsedTime) {
      this.renderParticles(ctx);
      if (this.segments.length === 0) return;

      const pulse = 0.9 + Math.sin(elapsedTime * 9) * 0.1;
      const hitsTarget = this.hitReceivers.size > 0 || this.hitGears.size > 0;

      ctx.save();
      ctx.lineCap = "round";

      // 1. Wide outer thermal bloom (ensures high visibility on dark stone)
      ctx.strokeStyle = hitsTarget
        ? "rgba(255, 166, 56, 0.26)"
        : "rgba(255, 106, 43, 0.24)";
      ctx.lineWidth = 15 * pulse;
      this.strokePath(ctx);

      // 2. Glowing orange main beam
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 6.2 * pulse;
      this.strokePath(ctx);

      // 3. Animated amber energy pulse flowing along the beam direction
      if (!ns.isReducedMotion) {
        ctx.strokeStyle = "rgba(255, 198, 92, 0.85)";
        ctx.lineWidth = 3.4;
        ctx.setLineDash([14, 18]);
        ctx.lineDashOffset = -elapsedTime * 190;
        this.strokePath(ctx);
        ctx.setLineDash([]);
      }

      // 4. Inner white-amber core filament
      ctx.strokeStyle = "#fff3cf";
      ctx.lineWidth = 1.9;
      this.strokePath(ctx);

      // 5. Mirror reflection node flares (prepared for Level 3)
      for (let i = 0; i < this.hitMirrors.length; i += 1) {
        const hm = this.hitMirrors[i];
        const r = 11 + Math.sin(elapsedTime * 14 + i) * 2;
        const grad = ctx.createRadialGradient(hm.x, hm.y, 1, hm.x, hm.y, r);
        grad.addColorStop(0, "rgba(255, 248, 224, 0.95)");
        grad.addColorStop(0.45, "rgba(255, 180, 72, 0.7)");
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(hm.x, hm.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Terminal impact flare (target absorption vs wall/obstacle block)
      if (this.terminalPoint) {
        const { x, y, kind } = this.terminalPoint;
        const isHit = kind === "receiver" || kind === "gear";
        const flareRadius = (isHit ? 10 : 7.5) + Math.sin(elapsedTime * 14) * 2;
        const grad = ctx.createRadialGradient(x, y, 1, x, y, flareRadius * 2);
        grad.addColorStop(0, "rgba(255, 246, 214, 0.95)");
        grad.addColorStop(0.45, isHit ? "rgba(255, 184, 68, 0.8)" : "rgba(255, 106, 43, 0.7)");
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, flareRadius * 2, 0, Math.PI * 2);
        ctx.fill();

        // Visual pulse on receiver hit vs distinct deflection/scatter effect when blocked
        if (isHit) {
          const hitPulseR = 9 + Math.abs(Math.sin(elapsedTime * 7)) * 10;
          ctx.strokeStyle = "rgba(255, 224, 130, 0.68)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(x, y, hitPulseR, 0, Math.PI * 2);
          ctx.stroke();
        } else if (kind === "wall" || kind === "obstacle" || kind === "hazard") {
          const blockR = 6.5 + Math.sin(elapsedTime * 11) * 2;
          ctx.strokeStyle = kind === "hazard" ? "rgba(255, 84, 72, 0.86)" : "rgba(255, 118, 64, 0.72)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, y, blockR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = "rgba(255, 148, 86, 0.55)";
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x - 5, y - 5);
          ctx.lineTo(x + 5, y + 5);
          ctx.moveTo(x + 5, y - 5);
          ctx.lineTo(x - 5, y + 5);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    renderParticles(ctx) {
      if (this.beamParticles.length === 0 && this.impactSparks.length === 0) return;
      ctx.save();

      for (let i = 0; i < this.beamParticles.length; i += 1) {
        const p = this.beamParticles[i];
        const alpha = Math.sin((p.life / p.maxLife) * Math.PI);
        ctx.globalAlpha = Math.max(0, alpha * 0.9);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < this.impactSparks.length; i += 1) {
        const s = this.impactSparks[i];
        const alpha = 1 - s.life / s.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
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
