window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Coordinates interconnected gear trains, exact gear-ratio momentum transfer,
   * opposite CW/CCW external meshing, coupled Theodolite/Mirror/Ring mechanisms,
   * engagement sparks, and visual momentum feedback.
   */
  class GearSystem {
    constructor(gears = [], puzzleRings = [], { onGearEngage = null } = {}) {
      this.gears = gears;
      this.puzzleRings = puzzleRings;
      this.onGearEngage = onGearEngage;
      this.connections = [];
      this.sparks = [];
      this.sparkCooldown = 0;

      this.gearById = new Map();
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gearById.set(this.gears[i].id, this.gears[i]);
      }

      this.rebuildConnections();
    }

    reset() {
      this.sparks = [];
      this.sparkCooldown = 0;
      for (let i = 0; i < this.connections.length; i += 1) {
        this.connections[i].isEngaged = false;
        this.connections[i].feedbackTimer = 0;
      }
      for (let i = 0; i < this.puzzleRings.length; i += 1) {
        this.puzzleRings[i].reset();
      }
    }

    /**
     * Discovers all meshing gear pairs via explicit connectedGearIds
     * or physical pitch-circle proximity.
     */
    rebuildConnections() {
      this.connections = [];
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].connectedGears = [];
      }

      for (let i = 0; i < this.gears.length; i += 1) {
        const a = this.gears[i];
        for (let j = i + 1; j < this.gears.length; j += 1) {
          const b = this.gears[j];
          const explicit = a.connectedGearIds.includes(b.id) || b.connectedGearIds.includes(a.id);
          const dist = Geometry.distance(a.x, a.y, b.x, b.y);
          const pitchSum = a.radius + b.radius;
          const proximityMeshed = dist > 4 && Math.abs(dist - pitchSum) <= 10;

          if (!explicit && !proximityMeshed) continue;

          const t = pitchSum > 0 ? a.radius / pitchSum : 0.5;
          const contactX = Geometry.lerp(a.x, b.x, t);
          const contactY = Geometry.lerp(a.y, b.y, t);

          const edge = {
            gearA: a,
            gearB: b,
            contactX,
            contactY,
            isMeshed: proximityMeshed,
            isEngaged: false,
            feedbackTimer: 0
          };
          this.connections.push(edge);

          a.connectedGears.push({ gear: b, contactX, contactY, ratio: -(a.teeth / b.teeth) });
          b.connectedGears.push({ gear: a, contactX, contactY, ratio: -(b.teeth / a.teeth) });
        }
      }
    }

    /**
     * Propagates rotational velocity through all connected gear systems using
     * exact tooth ratios and opposite external directions:
     *   omega_B = -omega_A * (teeth_A / teeth_B)
     */
    update(dt, { theodolites = [], mirrors = [] } = {}) {
      const theoById = new Map();
      for (let i = 0; i < theodolites.length; i += 1) {
        theoById.set(theodolites[i].id, theodolites[i]);
      }

      const mirrorById = new Map();
      for (let i = 0; i < mirrors.length; i += 1) {
        if (mirrors[i].id) mirrorById.set(mirrors[i].id, mirrors[i]);
      }

      // 1. Reset instantaneous target velocities
      for (let i = 0; i < this.gears.length; i += 1) {
        const g = this.gears[i];
        g.targetAngularVelocity = 0;
        g.isReceivingMomentum = false;
      }

      // 2. Collect all active driver gears
      const driverQueue = [];
      const visited = new Set();

      for (let i = 0; i < this.gears.length; i += 1) {
        const g = this.gears[i];
        let driverVel = 0;

        if (g.role === "receptor") {
          if (g.isEnergized) {
            driverVel = g.driveDirection * g.driveSpeed;
          } else if (g.isLit && g.charge > 0.15) {
            driverVel = g.driveDirection * g.driveSpeed * (0.35 + 0.65 * g.charge);
          }
        } else if (g.role === "manual" && Math.abs(g.manualDriveVelocity) > 0.01) {
          driverVel = g.manualDriveVelocity;
        }

        if (driverVel === 0 && g.coupledTheodoliteId) {
          const theo = theoById.get(g.coupledTheodoliteId);
          if (theo && Math.abs(theo.angularVelocity) > 0.005) {
            driverVel = -theo.angularVelocity * g.couplingRatio;
          }
        }

        if (Math.abs(driverVel) > 0.005) {
          g.targetAngularVelocity = driverVel;
          g.isReceivingMomentum = true;
          visited.add(g);
          driverQueue.push(g);
        }
      }

      // 3. Breadth-first propagation of momentum across all connected gears
      let head = 0;
      while (head < driverQueue.length) {
        const current = driverQueue[head];
        head += 1;

        for (let i = 0; i < current.connectedGears.length; i += 1) {
          const link = current.connectedGears[i];
          const neighbor = link.gear;
          if (visited.has(neighbor)) continue;

          // External gear mesh: opposite direction and scaled by tooth ratio
          const nextVel = -current.targetAngularVelocity * (current.teeth / neighbor.teeth);
          neighbor.targetAngularVelocity = nextVel;
          neighbor.isReceivingMomentum = true;
          visited.add(neighbor);
          driverQueue.push(neighbor);
        }
      }

      // 4. Integrate smooth angular motion & update driven gear energization
      for (let i = 0; i < this.gears.length; i += 1) {
        const g = this.gears[i];
        g.stepRotation(dt);

        if (g.role !== "receptor") {
          g.updateCharge(dt, g.isReceivingMomentum);
        }

        // Apply mechanical momentum to coupled target mechanisms (Theodolites / Mirrors)
        if (Math.abs(g.angularVelocity) > 0.005) {
          const deltaRad = g.angularVelocity * g.couplingRatio * dt;
          if (g.targetTheodoliteId) {
            const targetTheo = theoById.get(g.targetTheodoliteId);
            if (targetTheo && typeof targetTheo.applyGearMomentum === "function") {
              targetTheo.applyGearMomentum(deltaRad);
            }
          }
          if (g.targetMirrorId) {
            const mirror = mirrorById.get(g.targetMirrorId);
            if (mirror) {
              this.rotateMirror(mirror, deltaRad);
            }
          }
        }
      }

      // 5. Update neighbouring puzzle rings
      for (let i = 0; i < this.puzzleRings.length; i += 1) {
        const ring = this.puzzleRings[i];
        const source = ring.drivenByGearId ? this.gearById.get(ring.drivenByGearId) : null;
        ring.update(dt, source);
      }

      // 6. Track engagement transitions, spawn mesh sparks, and trigger feedback
      this.sparkCooldown -= dt;
      const emitAmbientSpark = this.sparkCooldown <= 0;
      if (emitAmbientSpark) {
        this.sparkCooldown = 0.14;
      }

      for (let i = 0; i < this.connections.length; i += 1) {
        const edge = this.connections[i];
        const activeNow = Math.abs(edge.gearA.angularVelocity) > 0.08
          && Math.abs(edge.gearB.angularVelocity) > 0.08;

        edge.gearA.isEngaged = edge.gearA.isEngaged || activeNow;
        edge.gearB.isEngaged = edge.gearB.isEngaged || activeNow;

        if (activeNow && !edge.isEngaged) {
          edge.isEngaged = true;
          edge.feedbackTimer = 2.4;
          edge.gearA.triggerEngagementFeedback(1.8);
          edge.gearB.triggerEngagementFeedback(1.8);
          this.spawnMeshSparks(edge.contactX, edge.contactY, edge.gearA, edge.gearB, 12);
          if (typeof this.onGearEngage === "function") {
            this.onGearEngage(edge);
          }
        } else if (!activeNow) {
          edge.isEngaged = false;
        } else if (emitAmbientSpark) {
          this.spawnMeshSparks(edge.contactX, edge.contactY, edge.gearA, edge.gearB, 2);
        }

        if (edge.feedbackTimer > 0) {
          edge.feedbackTimer = Math.max(0, edge.feedbackTimer - dt);
        }
      }

      this.updateSparks(dt);
    }

    rotateMirror(mirror, deltaRad) {
      if (typeof mirror.rotateBy === "function") {
        mirror.rotateBy(deltaRad);
        return;
      }
      const cx = (mirror.x1 + mirror.x2) * 0.5;
      const cy = (mirror.y1 + mirror.y2) * 0.5;
      const cos = Math.cos(deltaRad);
      const sin = Math.sin(deltaRad);

      const dx1 = mirror.x1 - cx;
      const dy1 = mirror.y1 - cy;
      mirror.x1 = cx + dx1 * cos - dy1 * sin;
      mirror.y1 = cy + dx1 * sin + dy1 * cos;

      const dx2 = mirror.x2 - cx;
      const dy2 = mirror.y2 - cy;
      mirror.x2 = cx + dx2 * cos - dy2 * sin;
      mirror.y2 = cy + dx2 * sin + dy2 * cos;
    }

    spawnMeshSparks(cx, cy, gearA, gearB, count) {
      const axisAngle = Math.atan2(gearB.y - gearA.y, gearB.x - gearA.x);
      const tangentAngle = axisAngle + Math.PI * 0.5;

      for (let i = 0; i < count; i += 1) {
        const flip = Math.random() > 0.5 ? 1 : -1;
        const angle = tangentAngle + (flip > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.9;
        const speed = 35 + Math.random() * 85;
        this.sparks.push({
          x: cx + (Math.random() - 0.5) * 4,
          y: cy + (Math.random() - 0.5) * 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.25 + Math.random() * 0.25,
          size: 1.3 + Math.random() * 1.6,
          color: Math.random() > 0.35 ? "#ffd27d" : "#ff7b2e"
        });
      }
    }

    updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 1 - Math.min(1, dt * 4);
        s.vy *= 1 - Math.min(1, dt * 4);
      }
    }

    renderConnections(ctx, elapsedTime = 0) {
      ctx.save();

      // Suppress duplicate overlapping "MOMENTUM TRANSFERRED" labels on adjacent edges
      const shownLabelPoints = [];
      for (let i = 0; i < this.connections.length; i += 1) {
        const edge = this.connections[i];
        const { gearA, gearB, contactX, contactY, isEngaged, feedbackTimer } = edge;

        // Subtle mechanical axle bridge behind connected gears
        ctx.strokeStyle = isEngaged ? "rgba(255, 174, 77, 0.45)" : "rgba(120, 132, 156, 0.22)";
        ctx.lineWidth = isEngaged ? 5 : 3.5;
        ctx.beginPath();
        ctx.moveTo(gearA.x, gearA.y);
        ctx.lineTo(gearB.x, gearB.y);
        ctx.stroke();

        // Meshing contact glow when actively transferring momentum
        if (isEngaged) {
          const pulse = 0.85 + Math.sin(elapsedTime * 16 + i) * 0.15;
          const grad = ctx.createRadialGradient(contactX, contactY, 1, contactX, contactY, 13 * pulse);
          grad.addColorStop(0, "rgba(255, 238, 184, 0.95)");
          grad.addColorStop(0.5, "rgba(255, 138, 48, 0.55)");
          grad.addColorStop(1, "rgba(255, 106, 43, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(contactX, contactY, 13 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        // Visual feedback text when gears engage & transfer momentum
        if (feedbackTimer > 0) {
          const tooClose = shownLabelPoints.some(
            (pt) => Math.abs(pt.x - contactX) < 120 && Math.abs(pt.y - contactY) < 40
          );
          if (!tooClose) {
            shownLabelPoints.push({ x: contactX, y: contactY });
            const alpha = Math.min(1, feedbackTimer / 0.6);
            const labelY = Math.max(gearA.y, gearB.y) + Math.max(gearA.radius, gearB.radius) + 18;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = "700 9px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ffd27d";
            ctx.fillText("MOMENTUM TRANSFERRED", contactX, labelY);
            ctx.restore();
          }
        }
      }

      ctx.restore();
    }

    renderSparks(ctx) {
      if (this.sparks.length === 0) return;
      ctx.save();
      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        const alpha = 1 - s.life / s.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  ns.GearSystem = GearSystem;
})(window.G1350);
