window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  /**
   * Mechanical rotating platform controlled by a connected gear train.
   * Supports continuous rotation or bounded oscillation with endpoint dwells,
   * exact oriented-rectangle (OBB) beam blocking, and solid circle collision.
   */
  class RotatingPlatform {
    constructor({
      id = "rotplat-1",
      label = "Rotating Gate",
      pivotX = 0,
      pivotY = 0,
      orbitRadius = 48,
      width = 64,
      height = 22,
      angleDeg = 0,
      minAngleDeg = null,
      maxAngleDeg = null,
      bodyAngleOffsetDeg = 90,
      drivenByGearId = null,
      gearRatio = 0.45,
      baseSpeedDeg = 42,
      pauseAtStart = 0.9,
      pauseAtEnd = 1.2,
      openAngleDeg = null,
      openToleranceDeg = 28,
      blocksBeam = true,
      solidForPlayer = true
    }) {
      this.id = id;
      this.label = label;
      this.pivotX = pivotX;
      this.pivotY = pivotY;
      this.orbitRadius = orbitRadius;
      this.width = width;
      this.height = height;

      this.initialAngle = Geometry.degToRad(angleDeg);
      this.hasBounds = minAngleDeg !== null && maxAngleDeg !== null && maxAngleDeg > minAngleDeg;
      this.minAngle = this.hasBounds ? Geometry.degToRad(minAngleDeg) : null;
      this.maxAngle = this.hasBounds ? Geometry.degToRad(maxAngleDeg) : null;
      this.bodyAngleOffset = Geometry.degToRad(bodyAngleOffsetDeg);

      this.drivenByGearId = drivenByGearId;
      this.gearRatio = gearRatio;
      this.baseSpeedRad = Geometry.degToRad(baseSpeedDeg);
      this.pauseAtStart = Math.max(0, pauseAtStart);
      this.pauseAtEnd = Math.max(0, pauseAtEnd);
      this.openAngleRad = openAngleDeg !== null && openAngleDeg !== undefined
        ? Geometry.degToRad(openAngleDeg)
        : null;
      this.openToleranceRad = Geometry.degToRad(openToleranceDeg);
      this.blocksBeam = Boolean(blocksBeam);
      this.solidForPlayer = Boolean(solidForPlayer);

      this.angle = this.initialAngle;
      this.rectAngle = this.angle + this.bodyAngleOffset;
      this.angularVelocity = 0;
      this.direction = 1;
      this.pauseTimer = 0;
      this.isPowered = false;
      this.isPausedAtLimit = false;
      this.isOpenAligned = false;
      this.x = pivotX;
      this.y = pivotY;
      this.prevX = pivotX;
      this.prevY = pivotY;
      this.dx = 0;
      this.dy = 0;

      this.syncPose();
      this.prevX = this.x;
      this.prevY = this.y;
    }

    reset() {
      this.angle = this.initialAngle;
      this.angularVelocity = 0;
      this.direction = 1;
      this.pauseTimer = 0;
      this.isPowered = false;
      this.isPausedAtLimit = false;
      this.dx = 0;
      this.dy = 0;
      this.syncPose();
      this.prevX = this.x;
      this.prevY = this.y;
    }

    syncPose() {
      this.x = this.pivotX + Math.cos(this.angle) * this.orbitRadius;
      this.y = this.pivotY + Math.sin(this.angle) * this.orbitRadius;
      this.rectAngle = this.angle + this.bodyAngleOffset;
    }

    update(dt, sourceGear = null) {
      this.prevX = this.x;
      this.prevY = this.y;

      let omega = 0;
      if (this.drivenByGearId) {
        const gearSpinning = Boolean(sourceGear && Math.abs(sourceGear.angularVelocity) > 0.04);
        this.isPowered = gearSpinning;
        if (gearSpinning) {
          omega = sourceGear.angularVelocity * this.gearRatio;
        }
      } else {
        this.isPowered = true;
        omega = this.baseSpeedRad;
      }

      if (Math.abs(omega) > 0.001) {
        if (this.hasBounds) {
          if (this.pauseTimer > 0) {
            this.pauseTimer = Math.max(0, this.pauseTimer - dt);
            this.angularVelocity = 0;
            this.isPausedAtLimit = true;
          } else {
            this.isPausedAtLimit = false;
            const speedMag = Math.abs(omega);
            const signedOmega = this.direction * speedMag;
            this.angularVelocity = signedOmega;
            this.angle += signedOmega * dt;

            if (this.angle >= this.maxAngle) {
              this.angle = this.maxAngle;
              this.direction = -1;
              this.pauseTimer = this.pauseAtEnd;
              this.angularVelocity = 0;
            } else if (this.angle <= this.minAngle) {
              this.angle = this.minAngle;
              this.direction = 1;
              this.pauseTimer = this.pauseAtStart;
              this.angularVelocity = 0;
            }
          }
        } else {
          this.isPausedAtLimit = false;
          this.angularVelocity = omega;
          this.angle += omega * dt;
        }
      } else {
        this.angularVelocity = 0;
      }

      this.syncPose();
      this.dx = this.x - this.prevX;
      this.dy = this.y - this.prevY;
      if (this.openAngleRad !== null) {
        const diff = Math.abs(Geometry.shortestAngleDiff(this.angle, this.openAngleRad));
        this.isOpenAligned = diff <= this.openToleranceRad;
      } else {
        this.isOpenAligned = false;
      }
    }

    getCorners() {
      const hw = this.width * 0.5;
      const hh = this.height * 0.5;
      const cos = Math.cos(this.rectAngle);
      const sin = Math.sin(this.rectAngle);

      const local = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
      ];

      return local.map(([lx, ly]) => ({
        x: this.x + lx * cos - ly * sin,
        y: this.y + lx * sin + ly * cos
      }));
    }

    /**
     * Exact ray intersection against the rotated solid platform edges.
     */
    rayIntersect(ox, oy, dx, dy) {
      const corners = this.getCorners();
      let closest = null;
      for (let i = 0; i < 4; i += 1) {
        const a = corners[i];
        const b = corners[(i + 1) % 4];
        const hit = Geometry.raySegmentIntersection(ox, oy, dx, dy, a.x, a.y, b.x, b.y);
        if (hit && (!closest || hit.t < closest.t)) {
          closest = hit;
        }
      }
      return closest;
    }

    /**
     * Prevents circular entities (such as the player) from passing through this platform.
     */
    resolveCircleCollision(entity) {
      if (!this.solidForPlayer) return false;
      const cos = Math.cos(-this.rectAngle);
      const sin = Math.sin(-this.rectAngle);
      const rx = entity.x - this.x;
      const ry = entity.y - this.y;

      const localEntity = {
        x: rx * cos - ry * sin,
        y: rx * sin + ry * cos,
        radius: entity.radius
      };

      const localRect = {
        x: -this.width * 0.5,
        y: -this.height * 0.5,
        width: this.width,
        height: this.height
      };

      const hit = Geometry.resolveCircleRect(localEntity, localRect);
      if (!hit) return false;

      const wCos = Math.cos(this.rectAngle);
      const wSin = Math.sin(this.rectAngle);
      entity.x = this.x + localEntity.x * wCos - localEntity.y * wSin;
      entity.y = this.y + localEntity.x * wSin + localEntity.y * wCos;
      return true;
    }

    render(ctx, elapsedTime = 0) {
      ctx.save();

      // 1. Orbital sweep arc guide
      if (this.orbitRadius > 4) {
        ctx.strokeStyle = this.isPowered
          ? "rgba(255, 179, 71, 0.34)"
          : "rgba(154, 163, 178, 0.18)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        if (this.hasBounds) {
          ctx.arc(this.pivotX, this.pivotY, this.orbitRadius, this.minAngle, this.maxAngle);
        } else {
          ctx.arc(this.pivotX, this.pivotY, this.orbitRadius, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        if (this.openAngleRad !== null) {
          const ox = this.pivotX + Math.cos(this.openAngleRad) * this.orbitRadius;
          const oy = this.pivotY + Math.sin(this.openAngleRad) * this.orbitRadius;
          ctx.fillStyle = this.isOpenAligned ? "#7dffb3" : "rgba(125, 255, 179, 0.45)";
          ctx.beginPath();
          ctx.arc(ox, oy, this.isOpenAligned ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Mechanical rotating strut connecting pivot hub to platform body
      if (this.orbitRadius > 4) {
        ctx.strokeStyle = "#161922";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(this.pivotX, this.pivotY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        ctx.strokeStyle = this.isPowered ? "#c88d42" : "#5a6375";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(this.pivotX, this.pivotY);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }

      // 3. Pivot hub pedestal
      ctx.fillStyle = "#1c202a";
      ctx.strokeStyle = this.isPowered ? "#ffb347" : "#78839a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(this.pivotX, this.pivotY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.isPowered ? "#ffd27d" : "#667085";
      ctx.beginPath();
      ctx.arc(this.pivotX, this.pivotY, 4, 0, Math.PI * 2);
      ctx.fill();

      // 4. Solid rotating platform body
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rectAngle);

      const hw = this.width * 0.5;
      const hh = this.height * 0.5;

      // Cast chasm shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.fillRect(-hw + 3, -hh + 5, this.width, this.height);

      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, "#3d3540");
      grad.addColorStop(1, "#201e26");
      ctx.fillStyle = grad;
      ctx.fillRect(-hw, -hh, this.width, this.height);

      ctx.strokeStyle = this.isPowered ? "#ffb347" : "#9c6a32";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-hw + 1, -hh + 1, this.width - 2, this.height - 2);

      // Caution hazard diagonal stripes on solid blocking platforms
      if (this.blocksBeam) {
        ctx.strokeStyle = "rgba(255, 138, 48, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let sx = -hw + 8; sx < hw - 6; sx += 12) {
          ctx.moveTo(sx, -hh + 3);
          ctx.lineTo(sx + 6, hh - 3);
        }
        ctx.stroke();
      }

      // Corner rivets
      ctx.fillStyle = "#ffd27d";
      [
        [-hw + 4, -hh + 4],
        [hw - 4, -hh + 4],
        [-hw + 4, hh - 4],
        [hw - 4, hh - 4]
      ].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();

      // 5. Compact status label
      if (this.label) {
        const pulse = this.isPowered ? 0.8 + Math.sin(elapsedTime * 5) * 0.2 : 0.7;
        const gateText = this.openAngleRad !== null
          ? `${this.label.toUpperCase()} (${this.isOpenAligned ? "OPEN" : "BLOCK"})`
          : this.label.toUpperCase();
        ctx.font = "700 8.5px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = this.isOpenAligned
          ? "#7dffb3"
          : this.isPowered
            ? `rgba(255, 210, 125, ${pulse})`
            : "rgba(154, 163, 178, 0.72)";
        ctx.fillText(gateText, this.pivotX, this.pivotY + 20);
      }

      ctx.restore();
    }
  }

  ns.RotatingPlatform = RotatingPlatform;
})(window.G1350);
