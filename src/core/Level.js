window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry, Player, Theodolite, Gear, PuzzleRing, GearSystem, Hazard, EnergyReceiver, LaserEmitter, Mirror, MovingPlatform, RotatingPlatform } = ns;

  /**
   * Owns all entities, spatial geometry, beam simulation, receiver activation,
   * interconnected gear trains, and completion checks for a single playable sector.
   */
  class Level {
    constructor(config, {
      onReceiverActivate = null,
      onGearEngage = null,
      onStageComplete = null,
      onCoreUnstable = null,
      onRotateTick = null,
      onGearSpin = null,
      onGearSync = null,
      onMirrorReflect = null,
      onHazardWarning = null,
      onPuzzleFail = null,
      onCoreActivationStart = null
    } = {}) {
      this.config = config;
      this.id = config.id;
      this.name = config.name;
      this.bounds = { ...config.bounds };
      this.walls = config.walls.map((w) => ({ ...w }));
      this.obstacles = (config.obstacles || []).map((o) => ({ ...o }));
      this.movingPlatforms = (config.movingPlatforms || []).map((p) => new MovingPlatform(p));
      this.rotatingPlatforms = (config.rotatingPlatforms || []).map((p) => new RotatingPlatform(p));
      this.mirrors = (config.mirrors || []).map((m) => new Mirror(m));
      this.targetAreas = (config.targetAreas || []).map((a) => ({ ...a }));
      this.sourceNodes = (config.sourceNodes || []).map((n) => ({ ...n }));
      this.exit = { ...config.exit };
      this.onReceiverActivate = onReceiverActivate;
      this.onStageComplete = onStageComplete;
      this.onCoreUnstable = onCoreUnstable;
      this.onRotateTick = onRotateTick;
      this.onGearSpin = onGearSpin;
      this.onGearSync = onGearSync;
      this.onMirrorReflect = onMirrorReflect;
      this.onHazardWarning = onHazardWarning;
      this.onPuzzleFail = onPuzzleFail;
      this.onCoreActivationStart = onCoreActivationStart;
      this.selectedMirrorIndex = -1;

      this.player = new Player(config.playerSpawn);
      this.theodolites = config.theodolites.map((t) => new Theodolite(t));
      this.emitters = (config.emitters || []).map((e) => new LaserEmitter({ ...e, standalone: true }));
      this.gears = config.gears.map((g) => new Gear(g));
      this.puzzleRings = (config.puzzleRings || []).map((r) => new PuzzleRing(r));
      this.gearSystem = new GearSystem(this.gears, this.puzzleRings, { onGearEngage });
      this.receivers = this.buildReceivers(config);
      this.requiredSequence = Array.isArray(config.requiredSequence) ? config.requiredSequence.slice() : [];
      this.sequenceIndex = 0;
      this.sequenceMistakeCount = 0;
      this.syncReceiverSequenceMetadata();
      this.stages = Array.isArray(config.stages)
        ? config.stages.map((s) => ({ ...s, completed: false }))
        : [];
      this.currentStageIndex = 0;
      this.stageMistakeCount = 0;
      this.syncStageMetadata();
      this.hazards = (config.hazards || []).map((h) => new Hazard(h));
      this.environment = ns.Environment ? new ns.Environment(config) : null;
      this.operatorMode = config.operatorMode !== false;

      this.exitUnlocked = false;
      this.forgeActivated = false;
      this.winTriggered = false;
      this.isCoreUnstable = false;
      this.isFinalCoreActivating = false;
      this.coreShockwaveRadius = 0;
      this.victorySparks = [];
      this.completionTimer = 0;
      this.collisionRecoveryTimer = 0;
      this.collisionCount = 0;
      this.score = 0;
      this.awardedObjectives = new Set();
      this.laserMisalignmentCount = 0;
      this.gearSyncMistakeCount = 0;
      this.failedStageCount = 0;
      this.finalScoreAwarded = false;
      this.lastLockedWarningTime = -10;
      this.missedBeamHoldTimer = 0;
      this.missedSpellCounted = false;
      this.wasAllRingsAligned = false;
      this.feedbackMessage = "";
      this.feedbackKind = "info";
      this.feedbackTimer = 0;
      this.status = "playing"; // "playing" | "hazard_hit" | "complete"
      this.elapsedTime = 0;
    }

    buildReceivers(config) {
      if (Array.isArray(config.receivers) && config.receivers.length > 0) {
        return config.receivers.map((r) => {
          const linkedGear = this.gears.find((g) => g.id === r.linkedGearId);
          const samePos = Boolean(
            linkedGear && Geometry.distance(r.x, r.y, linkedGear.x, linkedGear.y) < 4
          );
          return new EnergyReceiver({
            ...r,
            isGearMounted: r.isGearMounted !== undefined ? r.isGearMounted : samePos
          });
        });
      }

      // Auto-pair an EnergyReceiver node with each optical receptor Gear
      return this.gears
        .filter((gear) => gear.role === "receptor")
        .map((gear) => new EnergyReceiver({
          id: `${gear.id}-receiver`,
          x: gear.x,
          y: gear.y,
          radius: gear.radius,
          toleranceRadius: 4,
          chargeRate: gear.chargeRate,
          decayRate: gear.decayRate,
          requiredTargetAreaIds: gear.requiredTargetAreaIds.length > 0
            ? gear.requiredTargetAreaIds
            : (config.requiredTargetAreaIds || []),
          linkedGearId: gear.id,
          isGearMounted: true
        }));
    }

    reset() {
      this.player.reset();
      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].reset();
      }
      for (let i = 0; i < this.emitters.length; i += 1) {
        this.emitters[i].reset();
      }
      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].reset();
      }
      this.gearSystem.reset();
      for (let i = 0; i < this.movingPlatforms.length; i += 1) {
        this.movingPlatforms[i].reset();
      }
      for (let i = 0; i < this.rotatingPlatforms.length; i += 1) {
        this.rotatingPlatforms[i].reset();
      }
      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.mirrors[i].reset();
      }
      this.selectedMirrorIndex = -1;
      for (let i = 0; i < this.receivers.length; i += 1) {
        this.receivers[i].reset();
      }
      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].reset();
      }
      if (this.environment) {
        this.environment.reset();
      }
      this.exitUnlocked = false;
      this.forgeActivated = false;
      this.winTriggered = false;
      this.isCoreUnstable = false;
      this.isFinalCoreActivating = false;
      this.coreShockwaveRadius = 0;
      this.victorySparks = [];
      this.completionTimer = 0;
      this.collisionRecoveryTimer = 0;
      this.collisionCount = 0;
      this.score = 0;
      this.awardedObjectives = new Set();
      this.laserMisalignmentCount = 0;
      this.gearSyncMistakeCount = 0;
      this.failedStageCount = 0;
      this.finalScoreAwarded = false;
      this.lastLockedWarningTime = -10;
      this.missedBeamHoldTimer = 0;
      this.missedSpellCounted = false;
      this.wasAllRingsAligned = false;
      this.feedbackMessage = "";
      this.feedbackKind = "info";
      this.feedbackTimer = 0;
      this.sequenceIndex = 0;
      this.sequenceMistakeCount = 0;
      this.syncReceiverSequenceMetadata();
      for (let i = 0; i < this.stages.length; i += 1) {
        this.stages[i].completed = false;
      }
      this.currentStageIndex = 0;
      this.stageMistakeCount = 0;
      this.syncStageMetadata();
      if (ns.Storage && typeof ns.Storage.clearLevelStageProgress === "function") {
        ns.Storage.clearLevelStageProgress(this.id);
      }
      this.status = "playing";
      this.elapsedTime = 0;
    }

    syncStageMetadata() {
      if (this.stages.length === 0) {
        for (let i = 0; i < this.receivers.length; i += 1) {
          this.receivers[i].isStageLocked = false;
        }
        return;
      }
      const unlockedReceivers = new Set();
      const limit = Math.min(this.currentStageIndex, this.stages.length - 1);
      for (let s = 0; s <= limit; s += 1) {
        const list = this.stages[s].allowedReceiverIds || [];
        for (let j = 0; j < list.length; j += 1) {
          unlockedReceivers.add(list[j]);
        }
      }
      const activeStage = this.stages[this.currentStageIndex] || null;
      const activeTargets = activeStage && Array.isArray(activeStage.allowedReceiverIds)
        ? activeStage.allowedReceiverIds
        : [];
      for (let i = 0; i < this.receivers.length; i += 1) {
        const rec = this.receivers[i];
        rec.isStageLocked = !rec.isActive && !unlockedReceivers.has(rec.id);
        rec.isNextInSequence = Boolean(activeTargets.includes(rec.id) && !rec.isActive);
      }
    }

    syncReceiverSequenceMetadata() {
      const expectedId = this.requiredSequence[this.sequenceIndex] || null;
      for (let i = 0; i < this.receivers.length; i += 1) {
        const rec = this.receivers[i];
        const idx = this.requiredSequence.indexOf(rec.id);
        rec.sequenceOrder = idx >= 0 ? idx + 1 : null;
        rec.isNextInSequence = Boolean(expectedId && rec.id === expectedId && !rec.isActive);
      }
    }

    update(dt, input) {
      if (this.environment) {
        this.environment.update(dt);
      }
      if (this.status !== "playing") return;

      this.elapsedTime += dt;
      if (this.collisionRecoveryTimer > 0) {
        this.collisionRecoveryTimer = Math.max(0, this.collisionRecoveryTimer - dt);
      }
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer <= 0) {
          this.feedbackMessage = "";
        }
      }

      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].update(dt);
      }

      // Update moving platforms & carry attached mirrors, receivers, or gears
      const platformDeltas = new Map();
      for (let i = 0; i < this.movingPlatforms.length; i += 1) {
        const plat = this.movingPlatforms[i];
        plat.update(dt);
        if (plat.dx !== 0 || plat.dy !== 0) {
          platformDeltas.set(plat.id, { dx: plat.dx, dy: plat.dy });
        }
      }
      if (platformDeltas.size > 0) {
        for (let i = 0; i < this.mirrors.length; i += 1) {
          const m = this.mirrors[i];
          const delta = m.attachedPlatformId ? platformDeltas.get(m.attachedPlatformId) : null;
          if (delta) m.setPosition(m.x + delta.dx, m.y + delta.dy);
        }
        for (let i = 0; i < this.receivers.length; i += 1) {
          const rec = this.receivers[i];
          const delta = rec.attachedPlatformId ? platformDeltas.get(rec.attachedPlatformId) : null;
          if (delta) {
            rec.x += delta.dx;
            rec.y += delta.dy;
          }
        }
        for (let i = 0; i < this.gears.length; i += 1) {
          const g = this.gears[i];
          const delta = g.attachedPlatformId ? platformDeltas.get(g.attachedPlatformId) : null;
          if (delta) {
            g.x += delta.dx;
            g.y += delta.dy;
          }
        }
      }

      // Update gear-controlled rotating platforms
      for (let i = 0; i < this.rotatingPlatforms.length; i += 1) {
        const rp = this.rotatingPlatforms[i];
        const srcGear = rp.drivenByGearId ? this.gearSystem.gearById.get(rp.drivenByGearId) : null;
        rp.update(dt, srcGear);
      }

      const theoInput = this.selectedMirrorIndex >= 0
        ? { ...input, rotateLeft: false, rotateRight: false }
        : input;

      const activeTheo = this.getActiveTheodolite();
      if (this.operatorMode && activeTheo) {
        this.player.updateOperator(dt, activeTheo, theoInput);
      } else {
        const solidObstacles = this.theodolites.concat(this.gears, this.obstacles, this.movingPlatforms, this.rotatingPlatforms);
        this.player.update(dt, theoInput, this.bounds, this.walls, solidObstacles);

        for (let i = 0; i < this.hazards.length; i += 1) {
          if (this.hazards[i].hitsPlayer(this.player)) {
            this.status = "hazard_hit";
            return;
          }
        }
      }

      const blockingPlatforms = this.movingPlatforms
        .filter((p) => p.blocksBeam)
        .concat(this.rotatingPlatforms.filter((p) => p.blocksBeam));
      const traceContext = {
        bounds: this.bounds,
        walls: this.walls,
        obstacles: this.obstacles.concat(blockingPlatforms),
        mirrors: this.mirrors,
        receivers: this.receivers,
        gears: this.gears,
        hazards: this.hazards,
        targetAreas: this.targetAreas
      };

      const receiverHitCounts = new Map();
      const litGears = new Set();
      const hitMirrorsSet = new Set();
      this.activeTargetAreas = new Set();

      for (let i = 0; i < this.theodolites.length; i += 1) {
        const theo = this.theodolites[i];
        theo.update(dt, this.player, theoInput, traceContext);
        if (Math.abs(theo.angularVelocity) > 0.25 && typeof this.onRotateTick === "function") {
          this.onRotateTick();
        }
        theo.laser.hitReceivers.forEach((rec) => {
          receiverHitCounts.set(rec, (receiverHitCounts.get(rec) || 0) + 1);
        });
        theo.laser.hitGears.forEach((gear) => litGears.add(gear));
        theo.laser.hitTargetAreas.forEach((id) => this.activeTargetAreas.add(id));
        theo.laser.hitMirrors.forEach((hm) => hitMirrorsSet.add(hm.mirror));
        for (let j = 0; j < theo.extraEmitters.length; j += 1) {
          const exLaser = theo.extraEmitters[j].emitter.laser;
          exLaser.hitReceivers.forEach((rec) => {
            receiverHitCounts.set(rec, (receiverHitCounts.get(rec) || 0) + 1);
          });
          exLaser.hitGears.forEach((gear) => litGears.add(gear));
          exLaser.hitTargetAreas.forEach((id) => this.activeTargetAreas.add(id));
          exLaser.hitMirrors.forEach((hm) => hitMirrorsSet.add(hm.mirror));
        }
      }

      for (let i = 0; i < this.emitters.length; i += 1) {
        const emitter = this.emitters[i];
        const activateGear = emitter.activatedByGearId ? this.gearSystem.gearById.get(emitter.activatedByGearId) : null;
        const driveGear = emitter.drivenByGearId ? this.gearSystem.gearById.get(emitter.drivenByGearId) : null;
        if (typeof emitter.updateFromGear === "function") {
          emitter.updateFromGear(dt, { activateGear, driveGear, currentStageIndex: this.currentStageIndex });
        }
        emitter.update(dt, traceContext);
        emitter.laser.hitReceivers.forEach((rec) => {
          receiverHitCounts.set(rec, (receiverHitCounts.get(rec) || 0) + 1);
        });
        emitter.laser.hitGears.forEach((gear) => litGears.add(gear));
        emitter.laser.hitTargetAreas.forEach((id) => this.activeTargetAreas.add(id));
        emitter.laser.hitMirrors.forEach((hm) => hitMirrorsSet.add(hm.mirror));
      }

      // Update interactive rotating mirrors
      const mirrorSpin = (input.rotateRight ? 1 : 0) - (input.rotateLeft ? 1 : 0);
      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        m.isSelected = i === this.selectedMirrorIndex;
        m.update(dt, m.isSelected ? mirrorSpin : 0, hitMirrorsSet.has(m));
        if (m.justReflected && typeof this.onMirrorReflect === "function") {
          this.onMirrorReflect(m);
        }
      }

      let allRingsAlignedNow = this.puzzleRings.length === 0 || this.puzzleRings.every((r) => r.isAligned);
      if (this.stages.length > 0 && this.puzzleRings.length > 0) {
        const activeRingIds = new Set();
        const limit = Math.min(this.currentStageIndex, this.stages.length - 1);
        for (let s = 0; s <= limit; s += 1) {
          const rIds = this.stages[s].requiredRingIds || [];
          for (let j = 0; j < rIds.length; j += 1) activeRingIds.add(rIds[j]);
        }
        if (activeRingIds.size > 0) {
          allRingsAlignedNow = this.puzzleRings
            .filter((r) => activeRingIds.has(r.id))
            .every((r) => r.isAligned);
        }
      }

      let activeReceiversCount = 0;
      const receiverByGearId = new Map();
      const expectedSeqId = this.requiredSequence.length > 0
        ? this.requiredSequence[this.sequenceIndex] || null
        : null;

      for (let i = 0; i < this.receivers.length; i += 1) {
        const rec = this.receivers[i];
        rec.isLocked = rec.requiresAlignedRings && !allRingsAlignedNow;
        let hits = receiverHitCounts.get(rec) || 0;

        // Enforce multi-stage puzzle progression so stages cannot be skipped
        if (this.stages.length > 0 && rec.isStageLocked && hits > 0 && !rec.isActive) {
          hits = 0;
          const freshWarning = rec.wrongOrderPulse < 0.25;
          rec.triggerWrongOrderWarning();
          if (freshWarning) {
            this.stageMistakeCount += 1;
            this.failedStageCount += 1;
            if (typeof this.onPuzzleFail === "function") this.onPuzzleFail();
            const activeStage = this.stages[this.currentStageIndex];
            this.setFeedback(
              activeStage
                ? `Stage locked! Complete '${activeStage.name}' before activating ${rec.label}.`
                : `Stage locked! Complete earlier stages before ${rec.label}.`,
              "danger",
              2.6
            );
          }
        }

        // Enforce required receiver activation sequence when configured
        if (this.requiredSequence.length > 0 && hits > 0 && !rec.isLatched && !rec.isActive) {
          const inSequence = rec.sequenceOrder !== null;
          if (inSequence && rec.id !== expectedSeqId) {
            hits = 0;
            const freshWarning = rec.wrongOrderPulse < 0.25;
            rec.triggerWrongOrderWarning();
            if (freshWarning) {
              this.sequenceMistakeCount += 1;
              this.failedStageCount += 1;
              if (typeof this.onPuzzleFail === "function") this.onPuzzleFail();
              const expectedRec = this.receivers.find((r) => r.id === expectedSeqId);
              this.setFeedback(
                `Wrong sequence order! Activate #${this.sequenceIndex + 1}${expectedRec ? ` (${expectedRec.label})` : ""} next.`,
                "danger",
                2.5
              );
            }
          }
        }

        const result = rec.update(dt, hits);
        if (result.newlyActivated) {
          this.awardObjective(`receiver:${rec.id}`, 150);
          if (this.requiredSequence.length > 0 && rec.id === expectedSeqId) {
            this.sequenceIndex += 1;
            this.syncReceiverSequenceMetadata();
            if (this.sequenceIndex < this.requiredSequence.length) {
              const nextRec = this.receivers.find((r) => r.id === this.requiredSequence[this.sequenceIndex]);
              this.setFeedback(
                `Sequence ${this.sequenceIndex}/${this.requiredSequence.length} activated! Next: #${this.sequenceIndex + 1}${nextRec ? ` (${nextRec.label})` : ""}.`,
                "success",
                2.8
              );
            } else {
              this.setFeedback(
                `Sequence ${this.sequenceIndex}/${this.requiredSequence.length} complete! All receivers activated in order.`,
                "success",
                2.8
              );
            }
          }
          if (typeof this.onReceiverActivate === "function") {
            this.onReceiverActivate(rec);
          }
        }
        if (rec.isActive) activeReceiversCount += 1;
        if (rec.linkedGearId) {
          receiverByGearId.set(rec.linkedGearId, rec);
        }
      }

      // Update hazard proximity warnings, laser interception, and stage collisions
      this.updateHazardWarnings();
      this.checkHazardCollisions(receiverHitCounts);

      // Provide clear feedback if player fires at a ring-locked receiver
      for (let i = 0; i < this.receivers.length; i += 1) {
        const rec = this.receivers[i];
        if (rec.isLocked && !rec.isStageLocked && (receiverHitCounts.get(rec) || 0) > 0) {
          if (this.elapsedTime - this.lastLockedWarningTime >= 1.5) {
            this.gearSyncMistakeCount += 1;
            this.lastLockedWarningTime = this.elapsedTime;
          }
          this.setFeedback(
            this.stages.length > 0
              ? "Incorrect gear synchronization! Lock all Puzzle Rings before engaging this receiver."
              : "Puzzle Rings are not synchronized yet! Power the Drive Gear first.",
            "warning",
            2.2
          );
          break;
        }
      }

      // Track sustained misaligned active laser attempts without counting brief sweeping transitions
      const activeScope = this.getActiveTheodolite();
      if (activeScope && activeScope.isActivated && activeScope.isMissingTarget && Math.abs(activeScope.angularVelocity) < 0.08) {
        this.missedBeamHoldTimer += dt;
        if (this.missedBeamHoldTimer >= 0.7 && !this.missedSpellCounted) {
          this.laserMisalignmentCount += 1;
          this.missedSpellCounted = true;
        }
      } else {
        this.missedBeamHoldTimer = 0;
        if (activeScope && (!activeScope.isMissingTarget || !activeScope.isActivated)) {
          this.missedSpellCounted = false;
        }
      }

      // Inform when an active beam or emitter is blocked by a rotating gate
      if (!this.feedbackMessage && this.rotatingPlatforms.length > 0) {
        const allSources = this.theodolites.concat(this.emitters);
        for (let i = 0; i < allSources.length; i += 1) {
          const src = allSources[i];
          const tp = src.laser && src.laser.terminalPoint;
          if (src.isActivated && tp && tp.kind === "obstacle" && src.laser.hitReceivers.size === 0) {
            const gateBlocking = this.rotatingPlatforms.find((rp) => rp.blocksBeam && rp.isPowered && !rp.isOpenAligned);
            if (gateBlocking) {
              this.setFeedback(`${gateBlocking.label} blocking beam — wait for GATE OPEN position!`, "warning", 1.5);
              break;
            }
          }
        }
      }

      // Provide warning when an active reflected beam misses or is blocked
      if (!this.feedbackMessage) {
        for (let i = 0; i < this.theodolites.length; i += 1) {
          const theo = this.theodolites[i];
          if (theo.isActivated && theo.laser.hitMirrors.length > 0 && theo.laser.hitReceivers.size === 0) {
            this.setFeedback(
              theo.isBlocked
                ? "Reflected beam blocked! Adjust the mirror or time the moving shutter."
                : "Reflected beam missed receiver — rotate the mirror to align.",
              "warning",
              1.6
            );
            break;
          }
        }
      }

      // Inform player when a multi-beam receiver needs a second simultaneous beam
      if (!this.feedbackMessage) {
        for (let i = 0; i < this.receivers.length; i += 1) {
          const rec = this.receivers[i];
          const hits = receiverHitCounts.get(rec) || 0;
          if (!rec.isLocked && !rec.isActive && rec.requiredBeamCount > 1 && hits > 0 && hits < rec.requiredBeamCount) {
            this.setFeedback(`${rec.label} requires ${rec.requiredBeamCount} simultaneous beams!`, "warning", 1.8);
            break;
          }
        }
      }

      // Update optical receptor gear charges before propagating mechanical momentum
      for (let i = 0; i < this.gears.length; i += 1) {
        const gear = this.gears[i];
        if (gear.role !== "receptor") continue;
        const pairedReceiver = receiverByGearId.get(gear.id);
        if (pairedReceiver) {
          gear.updateCharge(dt, pairedReceiver.isLit, pairedReceiver.charge, pairedReceiver.isActive);
        } else {
          gear.updateCharge(dt, litGears.has(gear));
        }
      }

      // Propagate mechanical rotation or gradually decelerate gears during Final Core Activation
      if (this.isFinalCoreActivating) {
        const brake = Math.max(0, 1 - dt * 1.55);
        for (let i = 0; i < this.gears.length; i += 1) {
          const g = this.gears[i];
          g.targetAngularVelocity = 0;
          g.angularVelocity *= brake;
          if (Math.abs(g.angularVelocity) < 0.02) g.angularVelocity = 0;
          g.spinAngle += g.angularVelocity * dt;
        }
        this.gearSystem.updateSparks(dt);
      } else {
        this.gearSystem.update(dt, {
          theodolites: this.theodolites,
          mirrors: this.mirrors
        });
      }

      this.updateStageProgression();

      let energizedCount = 0;
      let anyGearSpinningNow = false;
      for (let i = 0; i < this.gears.length; i += 1) {
        if (this.gears[i].isEnergized) energizedCount += 1;
        if (Math.abs(this.gears[i].angularVelocity) > 0.25) anyGearSpinningNow = true;
      }
      if (anyGearSpinningNow && !this.isFinalCoreActivating && typeof this.onGearSpin === "function") {
        this.onGearSpin();
      }

      const allReceiversActive = this.receivers.length === 0 || activeReceiversCount === this.receivers.length;
      if (allReceiversActive && this.receivers.length > 0) {
        this.awardObjective("bonus:all_receivers", 300);
      }
      const allGearsEnergized = this.gears.length === 0 || energizedCount === this.gears.length;
      const allRingsAligned = this.puzzleRings.length === 0 || this.puzzleRings.every((r) => r.isAligned);
      const allSequenceComplete = this.requiredSequence.length === 0 || this.sequenceIndex >= this.requiredSequence.length;
      const allStagesComplete = this.stages.length === 0 || this.currentStageIndex >= this.stages.length;
      if (allRingsAligned && !this.wasAllRingsAligned && this.puzzleRings.length > 0) {
        this.wasAllRingsAligned = true;
        this.awardObjective("rings:all", 200);
        if (typeof this.onGearSync === "function") this.onGearSync();
        this.setFeedback("Puzzle Rings synchronized! Main Forge Receiver unlocked.", "success", 2.6);
      }
      const hasObjectives = this.receivers.length > 0 || this.gears.length > 0 || this.puzzleRings.length > 0;

      this.forgeActivated = hasObjectives && allReceiversActive && allGearsEnergized && allRingsAligned && allSequenceComplete && allStagesComplete;
      this.exitUnlocked = this.forgeActivated;

      if (this.forgeActivated && this.config.winOnForgeActivated && !this.winTriggered) {
        this.winTriggered = true;
        if (this.config.finalVictoryOnComplete) {
          this.isCoreUnstable = false;
          this.isFinalCoreActivating = true;
          this.coreShockwaveRadius = 36;
          this.spawnVictorySparks(480, 270, 48);
          if (typeof this.onCoreActivationStart === "function") this.onCoreActivationStart();
          this.setFeedback("THE EMBER CORE IS RESTORED! Stabilizing chamber clockwork...", "success", 3.5);
        }
      }

      if (this.winTriggered && this.config.winOnForgeActivated) {
        this.forgeActivated = true;
        this.exitUnlocked = true;
        const delay = typeof this.config.completionDelay === "number" ? this.config.completionDelay : 0.85;
        this.completionTimer += dt;
        if (this.isFinalCoreActivating) {
          const p = Math.min(1, this.completionTimer / Math.max(0.1, delay));
          this.coreShockwaveRadius = 36 + p * 740;
          if (Math.random() < 0.75) this.spawnVictorySparks(480, 270, 3);
          this.updateVictorySparks(dt);
        }
        if (this.completionTimer >= delay) {
          this.status = "complete";
        }
      } else {
        this.completionTimer = 0;
      }

      if (this.exitUnlocked && !this.config.winOnForgeActivated) {
        const reachedExit = Geometry.circlesOverlap(
          this.player.x,
          this.player.y,
          this.player.radius,
          this.exit.x,
          this.exit.y,
          this.exit.radius * 0.75
        );
        if (reachedExit) {
          this.status = "complete";
        }
      }
    }

    updateStageProgression() {
      if (this.stages.length === 0 || this.currentStageIndex >= this.stages.length) return;

      const stage = this.stages[this.currentStageIndex];

      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.mirrors[i].isStageTargetAligned = false;
      }

      const recOk = (stage.requiredReceiverIds || []).every((id) => {
        const r = this.receivers.find((x) => x.id === id);
        return Boolean(r && r.isActive);
      });
      const gearOk = (stage.requiredGearIds || []).every((id) => {
        const g = this.gearSystem.gearById.get(id);
        return Boolean(g && g.isEnergized);
      });
      const ringOk = (stage.requiredRingIds || []).every((id) => {
        const ring = this.puzzleRings.find((x) => x.id === id);
        return Boolean(ring && ring.isAligned);
      });
      const emitterOk = (stage.requiredEmitterIds || []).every((id) => {
        const em = this.emitters.find((x) => x.id === id);
        return Boolean(em && em.isActivated && (em.lockAtTargetRad === null || em.isLockedAtTarget));
      });
      const mirrorOk = (stage.requiredMirrorTargets || []).every((target) => {
        const m = this.mirrors.find((x) => x.id === target.id);
        if (!m) return false;
        const targetRad = Geometry.degToRad(target.targetAngleDeg);
        const tolRad = Geometry.degToRad(target.toleranceDeg || 8);
        const diff = Math.abs(Geometry.shortestAngleDiff(m.angle * 2, targetRad * 2)) * 0.5;
        const aligned = diff <= tolRad;
        m.isStageTargetAligned = aligned;
        return aligned;
      });

      if (!recOk || !gearOk || !ringOk || !emitterOk || !mirrorOk) return;

      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.mirrors[i].isStageTargetAligned = false;
      }

      stage.completed = true;
      this.awardObjective(`stage:${stage.id}`, 250);
      this.currentStageIndex += 1;

      if (stage.onCompleteTriggerUnstableCore) {
        this.isCoreUnstable = true;
        const resetRecIds = Array.isArray(stage.unstableResetReceiverIds)
          ? stage.unstableResetReceiverIds
          : [];
        for (let i = 0; i < this.receivers.length; i += 1) {
          const rec = this.receivers[i];
          if (resetRecIds.includes(rec.id)) {
            rec.charge = 0;
            rec.isLatched = false;
            rec.isActive = false;
            rec.isLit = false;
            rec.state = "inactive";
          }
        }
        if (typeof this.onCoreUnstable === "function") {
          this.onCoreUnstable(stage);
        }
      } else if (typeof this.onStageComplete === "function") {
        this.onStageComplete(stage, this.currentStageIndex);
      }

      this.syncStageMetadata();

      for (let i = 0; i < this.emitters.length; i += 1) {
        const em = this.emitters[i];
        if (em.activatedAtStageIndex !== null && this.currentStageIndex >= em.activatedAtStageIndex && !em.isActivated) {
          em.setActivated(true);
        }
      }

      if (ns.Storage && typeof ns.Storage.saveLevelStageProgress === "function") {
        ns.Storage.saveLevelStageProgress(this.id, this.currentStageIndex, this.stages.length);
      }

      if (stage.onCompleteTriggerUnstableCore && this.currentStageIndex < this.stages.length) {
        this.setFeedback(
          `EMBER CORE UNSTABLE! Energy surging — ${this.stages[this.currentStageIndex].name}`,
          "danger",
          3.8
        );
      } else if (this.currentStageIndex < this.stages.length) {
        const nextStage = this.stages[this.currentStageIndex];
        this.setFeedback(`${stage.name} Complete! Unlocked: ${nextStage.name}`, "success", 3.2);
      } else {
        this.setFeedback(`All ${this.stages.length} trials complete! Forge synchronized.`, "success", 3.2);
      }
    }

    spawnVictorySparks(cx, cy, count) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 210;
        this.victorySparks.push({
          x: cx + (Math.random() - 0.5) * 20,
          y: cy + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.9,
          size: 1.8 + Math.random() * 2.8,
          color: Math.random() > 0.4 ? "#fff1b8" : Math.random() > 0.3 ? "#ffb347" : "#ff6a2b"
        });
      }
    }

    updateVictorySparks(dt) {
      for (let i = this.victorySparks.length - 1; i >= 0; i -= 1) {
        const s = this.victorySparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.victorySparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.max(0, 1 - dt * 1.6);
        s.vy *= Math.max(0, 1 - dt * 1.6);
      }
    }

    awardObjective(key, points) {
      if (this.awardedObjectives.has(key)) return false;
      this.awardedObjectives.add(key);
      this.score += Math.max(0, Math.round(points));
      return true;
    }

    getTotalMistakes() {
      return this.laserMisalignmentCount + this.gearSyncMistakeCount + this.failedStageCount;
    }

    finalizeScore(attempts = 1) {
      if (!this.finalScoreAwarded) {
        this.finalScoreAwarded = true;
        if (this.stages.length === 0) {
          this.awardObjective(`stage:sector-${this.id}`, 250);
        }
        const parSeconds = this.config.parSeconds || (this.id * 45 + 15);
        const speedBonus = Math.max(0, Math.round((parSeconds - Math.min(parSeconds, this.elapsedTime)) * 5));
        const precisionBonus = Math.max(
          0,
          350 - this.getTotalMistakes() * 45 - Math.max(0, (attempts || 1) - 1) * 75
        );
        this.score += speedBonus + precisionBonus;
      }
      const parSeconds = this.config.parSeconds || (this.id * 45 + 15);
      const totalMistakes = this.getTotalMistakes();
      const rating = ns.Storage && typeof ns.Storage.computePerformanceRating === "function"
        ? ns.Storage.computePerformanceRating({
          mistakes: totalMistakes,
          attempts,
          elapsedSeconds: this.elapsedTime,
          parSeconds
        })
        : "Gold";
      return { score: this.score, rating, parSeconds };
    }

    getEnergizedGearCount() {
      let count = 0;
      for (let i = 0; i < this.gears.length; i += 1) {
        if (this.gears[i].isEnergized) count += 1;
      }
      return count;
    }

    getActiveReceiverCount() {
      let count = 0;
      for (let i = 0; i < this.receivers.length; i += 1) {
        if (this.receivers[i].isActive) count += 1;
      }
      return count;
    }

    getActiveTheodolite() {
      return this.theodolites.find((t) => t.isPlayerNear) || this.theodolites[0] || null;
    }

    updateHazardWarnings() {
      const activeBeams = [];
      for (let i = 0; i < this.theodolites.length; i += 1) {
        const theo = this.theodolites[i];
        if (theo.isActivated) activeBeams.push(theo.laser);
        else activeBeams.push(theo.aimBeam);
        for (let j = 0; j < theo.extraEmitters.length; j += 1) {
          const ex = theo.extraEmitters[j];
          activeBeams.push(theo.isActivated ? ex.emitter.laser : ex.aimBeam);
        }
      }
      for (let i = 0; i < this.emitters.length; i += 1) {
        if (this.emitters[i].isActivated) activeBeams.push(this.emitters[i].laser);
      }

      for (let i = 0; i < this.hazards.length; i += 1) {
        const hazard = this.hazards[i];
        hazard.isInterceptingBeam = false;
        hazard.isApproachingCritical = false;
        if (!hazard.isActive) continue;

        // Check interception or proximity to active beams / sightlines
        for (let b = 0; b < activeBeams.length; b += 1) {
          const beam = activeBeams[b];
          if (beam.blockedByHazard === hazard) {
            hazard.isInterceptingBeam = true;
            hazard.isApproachingCritical = true;
            break;
          }
          for (let s = 0; s < beam.segments.length; s += 1) {
            const seg = beam.segments[s];
            const dist = Geometry.pointToSegmentDistance(hazard.x, hazard.y, seg.x1, seg.y1, seg.x2, seg.y2);
            if (dist <= (hazard.warningRadius || 68)) {
              hazard.isApproachingCritical = true;
            }
          }
        }

        // Also warn if approaching receivers or gears
        if (!hazard.isApproachingCritical) {
          for (let r = 0; r < this.receivers.length; r += 1) {
            const rec = this.receivers[r];
            if (Geometry.distance(hazard.x, hazard.y, rec.x, rec.y) <= hazard.radius + rec.radius + 36) {
              hazard.isApproachingCritical = true;
              break;
            }
          }
        }

        if ((hazard.isAboutToMove || hazard.isApproachingCritical) && typeof this.onHazardWarning === "function") {
          this.onHazardWarning(hazard);
        }
      }
    }

    setFeedback(message, kind = "info", duration = 2.2) {
      this.feedbackMessage = message;
      this.feedbackKind = kind;
      this.feedbackTimer = duration;
    }

    /**
     * Detects charcoal draft collisions against active beams and vulnerable
     * charging receivers, resetting only the active unlatched stage and entering
     * a short recovery period so repeated unfair resets cannot occur.
     */
    checkHazardCollisions(receiverHitCounts) {
      if (this.collisionRecoveryTimer > 0 || this.hazards.length === 0) return;

      for (let i = 0; i < this.hazards.length; i += 1) {
        const hazard = this.hazards[i];
        if (!hazard.isActive) continue;

        // 1. Beam interception collision (resets only the affected unlatched stage)
        if (hazard.disruptsLaser && hazard.isInterceptingBeam) {
          let resetAny = false;
          const activeStage = this.stages.length > 0 ? this.stages[this.currentStageIndex] : null;
          const scopedRecIds = activeStage && activeStage.resetOnHazard && Array.isArray(activeStage.resetOnHazard.receiverIds)
            ? activeStage.resetOnHazard.receiverIds
            : null;
          const scopedGearIds = activeStage && activeStage.resetOnHazard && Array.isArray(activeStage.resetOnHazard.gearIds)
            ? activeStage.resetOnHazard.gearIds
            : null;

          for (let r = 0; r < this.receivers.length; r += 1) {
            const rec = this.receivers[r];
            if (scopedRecIds && !scopedRecIds.includes(rec.id)) continue;
            if (!rec.isLatched && !rec.isActive && rec.charge > 0.04) {
              rec.charge = 0;
              rec.isLit = false;
              resetAny = true;
            }
          }
          if (scopedGearIds) {
            for (let g = 0; g < this.gears.length; g += 1) {
              const gear = this.gears[g];
              if (scopedGearIds.includes(gear.id) && !gear.isEnergized && gear.charge > 0.04) {
                gear.charge = 0;
              }
            }
          }

          hazard.triggerCollisionEffect();
          this.collisionRecoveryTimer = 1.5;
          this.collisionCount += 1;
          if (resetAny) {
            this.failedStageCount += 1;
          }
          if (typeof this.onPuzzleFail === "function") this.onPuzzleFail();
          const stageLabel = activeStage ? activeStage.name : "Stage";
          this.setFeedback(
            resetAny
              ? `${hazard.label} disrupted beam! ${stageLabel} reset — watch for pre-move warning.`
              : `${hazard.label} blocked the laser! Time your firing window.`,
            "danger",
            2.4
          );
          return;
        }

        // 2. Direct collision with a vulnerable component while it is charging
        if (hazard.kind === "charcoal_draft") {
          for (let r = 0; r < this.receivers.length; r += 1) {
            const rec = this.receivers[r];
            if (!rec.vulnerableToHazards || rec.isLatched || rec.isActive) continue;
            const activelyCharging = rec.charge > 0.08 || (receiverHitCounts.get(rec) || 0) > 0;
            if (!activelyCharging) continue;

            if (Geometry.circlesOverlap(hazard.x, hazard.y, hazard.radius, rec.x, rec.y, rec.radius)) {
              rec.charge = 0;
              rec.isLit = false;
              hazard.triggerCollisionEffect();
              this.collisionRecoveryTimer = 1.5;
              this.collisionCount += 1;
              this.failedStageCount += 1;
              if (typeof this.onPuzzleFail === "function") this.onPuzzleFail();
              this.setFeedback(
                `${hazard.label} struck ${rec.label}! Stage reset — pause firing while it sweeps past.`,
                "danger",
                2.5
              );
              return;
            }
          }
        }
      }
    }

    getHazardStatusLabel() {
      if (this.hazards.length === 0) return "NONE";
      if (this.collisionRecoveryTimer > 0) return "RECOVERING";
      for (let i = 0; i < this.hazards.length; i += 1) {
        if (this.hazards[i].isInterceptingBeam) return "BLOCKED";
      }
      for (let i = 0; i < this.hazards.length; i += 1) {
        if (this.hazards[i].isAboutToMove) return "SURGE SOON";
      }
      for (let i = 0; i < this.hazards.length; i += 1) {
        if (this.hazards[i].isApproachingCritical) return "WARNING";
      }
      return "CLEAR";
    }

    aimActiveTheodolite(worldX, worldY, isDragging = false) {
      if (this.selectedMirrorIndex >= 0 && isDragging) {
        const mirror = this.mirrors[this.selectedMirrorIndex];
        if (mirror) {
          mirror.aimSurfaceToward(worldX, worldY);
        }
        return;
      }
      if (this.selectedMirrorIndex >= 0) return;

      const theo = this.getActiveTheodolite();
      if (theo) {
        theo.setAimToward(worldX, worldY);
      }
    }

    selectControlTarget(worldX, worldY) {
      if (this.mirrors.length === 0) return false;

      for (let i = 0; i < this.mirrors.length; i += 1) {
        const m = this.mirrors[i];
        if (m.gearControlled) continue;
        if (Geometry.distance(worldX, worldY, m.x, m.y) <= m.length * 0.55 + 16) {
          this.selectedMirrorIndex = i;
          for (let j = 0; j < this.mirrors.length; j += 1) {
            this.mirrors[j].isSelected = j === i;
          }
          return true;
        }
      }

      const theo = this.getActiveTheodolite();
      if (theo && Geometry.distance(worldX, worldY, theo.x, theo.y) <= theo.radius + 28) {
        this.selectedMirrorIndex = -1;
        for (let i = 0; i < this.mirrors.length; i += 1) {
          this.mirrors[i].isSelected = false;
        }
        return true;
      }

      return false;
    }

    cycleControlTarget() {
      const hasInteractiveMirrors = this.mirrors.some((m) => !m.gearControlled);
      if (!hasInteractiveMirrors) return "SCOPE";
      for (let step = 0; step <= this.mirrors.length; step += 1) {
        this.selectedMirrorIndex += 1;
        if (this.selectedMirrorIndex >= this.mirrors.length) {
          this.selectedMirrorIndex = -1;
          break;
        }
        if (!this.mirrors[this.selectedMirrorIndex].gearControlled) {
          break;
        }
      }
      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.mirrors[i].isSelected = i === this.selectedMirrorIndex;
      }
      return this.getControlTargetLabel();
    }

    getControlTargetLabel() {
      if (this.selectedMirrorIndex >= 0 && this.mirrors[this.selectedMirrorIndex]) {
        const m = this.mirrors[this.selectedMirrorIndex];
        return `${m.label} ${m.getBearingDegrees()}°`;
      }
      return "SCOPE";
    }

    activateActiveTheodolite() {
      const theo = this.getActiveTheodolite();
      if (!theo) return null;
      const activated = theo.toggleActivated();
      if (activated && !theo.isAligned) {
        this.laserMisalignmentCount += 1;
        this.missedSpellCounted = true;
      }
      return { activated, isAligned: theo.isAligned };
    }

    getActiveBearingText() {
      const target = this.getActiveTheodolite();
      return target ? `${target.getBearingDegrees()}°` : "---°";
    }

    getActiveScopeStatus() {
      const target = this.getActiveTheodolite();
      if (!target) return { label: "OFFLINE", aligned: false, activated: false, misaligned: false };
      if (target.isAligned && target.isActivated) {
        return { label: "LOCKED ON", aligned: true, activated: true, misaligned: false };
      }
      if (target.isActivated && target.isBlocked) {
        return { label: "OBSTRUCTED", aligned: false, activated: true, misaligned: true };
      }
      if (target.isActivated && target.isMissingTarget) {
        return { label: "MISALIGNED", aligned: false, activated: true, misaligned: true };
      }
      if (target.isAligned) {
        return { label: "ALIGNED", aligned: true, activated: false, misaligned: false };
      }
      return { label: "AIMING", aligned: false, activated: false, misaligned: false };
    }

    /**
     * Computes live gameplay telemetry for the Phase 7 HUD.
     */
    getHudTelemetry() {
      const target = this.getActiveTheodolite();
      const scope = this.getActiveScopeStatus();
      const summary = ns.LevelRegistry
        ? ns.LevelRegistry.getLevelSummaries().find((s) => s.id === this.id)
        : null;

      // Theodolite rotation direction
      let rotationDirection = "HOLD";
      let rotationSymbol = "•";
      if (target) {
        if (target.angularVelocity > 0.04) {
          rotationDirection = "CW";
          rotationSymbol = "↻";
        } else if (target.angularVelocity < -0.04) {
          rotationDirection = "CCW";
          rotationSymbol = "↺";
        }
      }

      // Laser telemetry
      const activeReceivers = this.getActiveReceiverCount();
      const totalReceivers = this.receivers.length;
      let laserStatus = "STANDBY";
      if (target && target.isActivated) {
        if (target.isBlocked) {
          laserStatus = "BLOCKED";
        } else if (target.isMissingTarget) {
          laserStatus = "MISALIGNED";
        } else if (activeReceivers >= totalReceivers && totalReceivers > 0) {
          laserStatus = "LOCKED";
        } else {
          laserStatus = "CHARGING";
        }
      }

      // Gear telemetry
      const energizedGears = this.getEnergizedGearCount();
      const totalGears = this.gears.length;
      const gearEngaged = this.gearSystem.connections.some((edge) => edge.isEngaged)
        || this.gears.some((gear) => gear.isEngaged);
      const anyGearSpinning = this.gears.some((gear) => Math.abs(gear.angularVelocity) > 0.05);
      const alignedRings = this.puzzleRings.filter((r) => r.isAligned).length;
      const totalRings = this.puzzleRings.length;
      const gearSyncLabel = totalGears === 0
        ? "NONE"
        : totalRings > 0 && alignedRings === totalRings
          ? `SYNCHRONIZED (${alignedRings}/${totalRings})`
          : gearEngaged
            ? totalRings > 0 ? `ENGAGED (${alignedRings}/${totalRings})` : "ENGAGED"
            : anyGearSpinning
              ? "SPINNING"
              : totalRings > 0 ? `UNSYNCED (${alignedRings}/${totalRings})` : "IDLE";

      let gearChargeSum = 0;
      for (let i = 0; i < this.gears.length; i += 1) {
        gearChargeSum += this.gears[i].charge;
      }
      const mechanicalProgressPct = totalGears > 0
        ? Math.round((gearChargeSum / totalGears) * 100)
        : 0;

      // Puzzle objectives & overall progress
      let totalObjectives = 0;
      let completedObjectives = 0;
      const progressParts = [];

      if (totalReceivers > 0) {
        totalObjectives += 1;
        if (activeReceivers === totalReceivers) completedObjectives += 1;
        let recChargeSum = 0;
        for (let i = 0; i < totalReceivers; i += 1) {
          recChargeSum += this.receivers[i].charge;
        }
        progressParts.push(recChargeSum / totalReceivers);
      }

      if (totalGears > 0) {
        totalObjectives += 1;
        if (energizedGears === totalGears) completedObjectives += 1;
        progressParts.push(gearChargeSum / totalGears);
      }

      if (this.puzzleRings.length > 0) {
        totalObjectives += 1;
        const alignedRings = this.puzzleRings.filter((r) => r.isAligned).length;
        if (alignedRings === this.puzzleRings.length) completedObjectives += 1;
        progressParts.push(alignedRings / this.puzzleRings.length);
      }

      const stageTotal = this.stages.length;
      const stageDone = this.currentStageIndex;
      const activeStage = stageTotal > 0
        ? this.stages[Math.min(this.currentStageIndex, stageTotal - 1)]
        : null;

      if (stageTotal > 0) {
        totalObjectives = stageTotal;
        completedObjectives = stageDone;
      }

      const remainingObjectives = Math.max(0, totalObjectives - completedObjectives);
      const progressPct = this.forgeActivated
        ? 100
        : stageTotal > 0
          ? Math.round(((stageDone + (progressParts.length > 0 ? progressParts.reduce((a, b) => a + b, 0) / progressParts.length : 0) * 0.25) / stageTotal) * 100)
          : progressParts.length > 0
            ? Math.round((progressParts.reduce((a, b) => a + b, 0) / progressParts.length) * 100)
            : 0;

      const stageObjectiveText = activeStage
        ? (stageDone >= stageTotal
          ? `All ${stageTotal} Trials Complete! Forge Synchronized.`
          : `[${activeStage.name}] ${activeStage.objective}`)
        : null;

      return {
        levelNumber: this.id,
        levelName: this.name,
        objective: stageObjectiveText || this.config.objective || (summary && summary.objective) || "Align the ember beam to activate the forge.",
        hint: (activeStage && stageDone < stageTotal && activeStage.hint)
          || this.config.hint
          || (summary && summary.hint)
          || "Rotate the Theodolite and fire the laser beam to power every receiver.",
        bearingText: this.getActiveBearingText(),
        rotationDirection,
        rotationSymbol,
        isAligned: Boolean(target && target.isAligned),
        scopeLabel: scope.label,
        scopeActivated: scope.activated,
        scopeMisaligned: Boolean(scope.misaligned),
        laserStatus,
        activeReceivers,
        totalReceivers,
        energizedGears,
        totalGears,
        gearEngaged,
        gearSyncLabel,
        mechanicalProgressPct,
        alignedRings,
        totalRings,
        hazardStatus: this.getHazardStatusLabel(),
        hasMirrors: this.mirrors.length > 0,
        controlTargetLabel: this.getControlTargetLabel(),
        sequenceDone: this.sequenceIndex,
        sequenceTotal: this.requiredSequence.length,
        stageDone,
        stageTotal,
        currentStageName: activeStage ? activeStage.name : "",
        feedbackMessage: this.feedbackMessage,
        feedbackKind: this.feedbackKind,
        completedObjectives,
        totalObjectives,
        remainingObjectives,
        progressPct,
        elapsedSeconds: this.elapsedTime,
        score: this.score,
        mistakes: this.getTotalMistakes(),
        laserMisalignments: this.laserMisalignmentCount,
        gearSyncMistakes: this.gearSyncMistakeCount,
        failedStages: this.failedStageCount,
        stagesCompleted: stageTotal > 0 ? stageDone : (this.forgeActivated ? 1 : 0),
        stagesTotal: stageTotal > 0 ? stageTotal : 1,
        parSeconds: this.config.parSeconds || 90,
        forgeActivated: this.forgeActivated
      };
    }

    render(ctx) {
      if (this.environment) {
        this.environment.renderBackground(ctx);
      } else {
        this.renderFloorGrid(ctx);
      }

      if (!this.config.hideExit) {
        this.renderForgeConduits(ctx);
        this.renderExit(ctx);
      }

      if (this.environment) {
        this.environment.renderWalls(ctx, this.walls);
      } else {
        this.renderWalls(ctx);
      }

      this.renderObstacles(ctx);
      for (let i = 0; i < this.movingPlatforms.length; i += 1) {
        this.movingPlatforms[i].render(ctx);
      }
      for (let i = 0; i < this.rotatingPlatforms.length; i += 1) {
        this.rotatingPlatforms[i].render(ctx, this.elapsedTime);
      }
      this.renderTargetAreas(ctx);
      this.renderMirrors(ctx);
      this.renderSourceNodes(ctx);

      for (let i = 0; i < this.hazards.length; i += 1) {
        this.hazards[i].render(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.emitters.length; i += 1) {
        this.emitters[i].renderBeam(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].renderLaser(ctx, this.elapsedTime);
      }

      this.gearSystem.renderConnections(ctx, this.elapsedTime);

      for (let i = 0; i < this.puzzleRings.length; i += 1) {
        this.puzzleRings[i].render(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.gears.length; i += 1) {
        this.gears[i].render(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.receivers.length; i += 1) {
        this.receivers[i].render(ctx, this.elapsedTime);
      }

      this.gearSystem.renderSparks(ctx);

      for (let i = 0; i < this.emitters.length; i += 1) {
        this.emitters[i].renderStandalone(ctx, this.elapsedTime);
      }

      for (let i = 0; i < this.theodolites.length; i += 1) {
        this.theodolites[i].render(ctx, this.elapsedTime);
      }

      this.player.render(ctx);
      this.renderWorldHints(ctx);

      if (this.environment) {
        this.environment.renderForeground(ctx);
      }

      if (this.isCoreUnstable) {
        this.renderUnstableCoreOverlay(ctx);
      }

      if (this.forgeActivated) {
        this.renderSuccessEffect(ctx);
      }

      if (this.isFinalCoreActivating) {
        this.renderFinalCoreActivation(ctx);
      }
    }

    renderUnstableCoreOverlay(ctx) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 11);
      ctx.save();

      // Crimson-amber warning halo pulsing around unstable central core
      const r = 68 + pulse * 26;
      const grad = ctx.createRadialGradient(480, 270, 24, 480, 270, r);
      grad.addColorStop(0, `rgba(255, 86, 48, ${0.38 * pulse})`);
      grad.addColorStop(0.6, `rgba(255, 168, 48, ${0.22 * pulse})`);
      grad.addColorStop(1, "rgba(255, 60, 30, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(480, 270, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 92, 62, ${0.55 + 0.35 * pulse})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(480, 270, 56 + pulse * 8, this.elapsedTime * 2, this.elapsedTime * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff9d7a";
      ctx.fillText("CORE UNSTABLE — STABILIZE FLOW", 480, 206);

      ctx.restore();
    }

    renderFinalCoreActivation(ctx) {
      const delay = typeof this.config.completionDelay === "number" ? this.config.completionDelay : 2.8;
      const p = Math.min(1, this.completionTimer / Math.max(0.1, delay));
      ctx.save();

      // Room-wide furnace brightening warm radiance
      const screenGlow = Math.sin(p * Math.PI * 0.85) * 0.34;
      ctx.fillStyle = `rgba(255, 198, 96, ${screenGlow})`;
      ctx.fillRect(0, 0, this.bounds.width, this.bounds.height);

      // Spreading bright energy shockwave across the chamber
      const waveAlpha = Math.max(0, (1 - p * 0.72) * 0.85);
      ctx.strokeStyle = `rgba(255, 232, 160, ${waveAlpha})`;
      ctx.lineWidth = 6 * (1 - p * 0.65);
      ctx.beginPath();
      ctx.arc(480, 270, this.coreShockwaveRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 134, 42, ${waveAlpha * 0.8})`;
      ctx.lineWidth = 10 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(480, 270, Math.max(12, this.coreShockwaveRadius * 0.68), 0, Math.PI * 2);
      ctx.stroke();

      // Core restoration center bloom
      const bloomR = 90 + p * 120;
      const bloom = ctx.createRadialGradient(480, 270, 8, 480, 270, bloomR);
      bloom.addColorStop(0, "rgba(255, 250, 224, 0.72)");
      bloom.addColorStop(0.45, "rgba(255, 178, 66, 0.42)");
      bloom.addColorStop(1, "rgba(255, 106, 43, 0)");
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(480, 270, bloomR, 0, Math.PI * 2);
      ctx.fill();

      // Golden celebratory sparks radiating across chamber
      for (let i = 0; i < this.victorySparks.length; i += 1) {
        const s = this.victorySparks[i];
        const alpha = 1 - s.life / s.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    }

    renderSuccessEffect(ctx) {
      const pulse = 0.78 + Math.sin(this.elapsedTime * 10) * 0.22;
      ctx.save();

      // Radiant glowing orange success aura around each active receiver
      for (let i = 0; i < this.receivers.length; i += 1) {
        const rec = this.receivers[i];
        const r = rec.radius * 3.1 * pulse;
        const grad = ctx.createRadialGradient(rec.x, rec.y, rec.radius * 0.2, rec.x, rec.y, r);
        grad.addColorStop(0, "rgba(255, 224, 148, 0.42)");
        grad.addColorStop(0.45, "rgba(255, 118, 38, 0.28)");
        grad.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing orange energy surge along the active laser paths
      const surgeBeams = this.theodolites.concat(this.emitters);
      for (let i = 0; i < this.theodolites.length; i += 1) {
        for (let j = 0; j < this.theodolites[i].extraEmitters.length; j += 1) {
          surgeBeams.push(this.theodolites[i].extraEmitters[j].emitter);
        }
      }
      for (let i = 0; i < surgeBeams.length; i += 1) {
        const segs = surgeBeams[i].laser.segments;
        if (!segs || segs.length === 0) continue;
        ctx.strokeStyle = `rgba(255, 138, 46, ${0.26 * pulse})`;
        ctx.lineWidth = 22 * pulse;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let j = 0; j < segs.length; j += 1) {
          ctx.moveTo(segs[j].x1, segs[j].y1);
          ctx.lineTo(segs[j].x2, segs[j].y2);
        }
        ctx.stroke();
      }

      ctx.restore();
    }

    renderSourceNodes(ctx) {
      if (this.sourceNodes.length === 0) return;

      for (let i = 0; i < this.sourceNodes.length; i += 1) {
        const node = this.sourceNodes[i];
        const r = node.radius || 20;
        const targetTheo = node.targetTheodoliteId
          ? this.theodolites.find((t) => t.id === node.targetTheodoliteId)
          : null;
        const isFiring = Boolean(targetTheo && targetTheo.isActivated);
        const pulse = 0.86 + Math.sin(this.elapsedTime * 6) * 0.14;

        ctx.save();

        // Power conduit linking starting energy node to its Theodolite
        if (targetTheo) {
          ctx.strokeStyle = "#12151d";
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(targetTheo.x, targetTheo.y);
          ctx.stroke();

          ctx.strokeStyle = isFiring ? "#ff9843" : "rgba(255, 168, 72, 0.55)";
          ctx.lineWidth = isFiring ? 3.2 : 2.2;
          if (isFiring) {
            ctx.setLineDash([8, 6]);
            ctx.lineDashOffset = -this.elapsedTime * 55;
          }
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(targetTheo.x, targetTheo.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.translate(node.x, node.y);

        // Warm ember halo around starting energy node
        const haloR = r * (isFiring ? 2.0 : 1.65) * pulse;
        const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, haloR);
        halo.addColorStop(0, isFiring ? "rgba(255, 206, 108, 0.62)" : "rgba(255, 152, 62, 0.4)");
        halo.addColorStop(1, "rgba(255, 106, 43, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Brass/iron pedestal ring
        ctx.fillStyle = "#1b202b";
        ctx.strokeStyle = isFiring ? "#ffd27d" : "#d49b4b";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing amber source core
        const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 0.56);
        coreGrad.addColorStop(0, "#fff5d6");
        coreGrad.addColorStop(0.55, "#ffb347");
        coreGrad.addColorStop(1, "#ff6a2b");
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = "600 9px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffcb77";
        ctx.fillText(node.label || "START NODE", 0, r + 14);

        ctx.restore();
      }
    }

    renderForgeConduits(ctx) {
      const conduitSources = this.gears.length > 0
        ? [this.gears[this.gears.length - 1]]
        : this.receivers;
      if (conduitSources.length === 0) return;

      ctx.save();
      for (let i = 0; i < conduitSources.length; i += 1) {
        const src = conduitSources[i];
        const midX = src.x;
        const midY = this.exit.y;
        const active = Boolean(src.isActive || src.isEnergized);

        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Recessed brass floor conduit trench
        ctx.strokeStyle = "#11151d";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.lineTo(midX, midY);
        ctx.lineTo(this.exit.x, this.exit.y);
        ctx.stroke();

        // Active glowing energy flow along the forge conduit
        if (src.charge > 0.05) {
          ctx.strokeStyle = active
            ? "rgba(125, 255, 179, 0.72)"
            : `rgba(255, 155, 61, ${0.25 + src.charge * 0.45})`;
          ctx.lineWidth = active ? 3.5 : 2.5;
          if (active) {
            ctx.setLineDash([10, 8]);
            ctx.lineDashOffset = -this.elapsedTime * 48;
          }
          ctx.beginPath();
          ctx.moveTo(src.x, src.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(this.exit.x, this.exit.y);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = "rgba(168, 116, 56, 0.22)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(src.x, src.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(this.exit.x, this.exit.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    renderTargetAreas(ctx) {
      if (this.targetAreas.length === 0) return;
      ctx.save();

      for (let i = 0; i < this.targetAreas.length; i += 1) {
        const area = this.targetAreas[i];
        const isPassed = Boolean(this.activeTargetAreas && this.activeTargetAreas.has(area.id));
        const r = area.radius || 32;

        ctx.strokeStyle = isPassed
          ? "rgba(255, 198, 92, 0.48)"
          : "rgba(138, 183, 194, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(area.x, area.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    renderObstacles(ctx) {
      if (this.obstacles.length === 0) return;
      ctx.save();

      for (let i = 0; i < this.obstacles.length; i += 1) {
        const obs = this.obstacles[i];
        if (obs.isFurnaceCore) continue;
        ctx.fillStyle = "#2b2a34";
        ctx.strokeStyle = "#625d70";
        ctx.lineWidth = 2;

        if (typeof obs.radius === "number") {
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
          ctx.strokeRect(obs.x + 0.5, obs.y + 0.5, obs.width - 1, obs.height - 1);
        }
      }

      ctx.restore();
    }

    renderFloorGrid(ctx) {
      const { width, height } = this.bounds;
      ctx.fillStyle = "#11151e";
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural survey grid
      ctx.strokeStyle = "rgba(138, 183, 194, 0.06)";
      ctx.lineWidth = 1;
      const step = 40;
      ctx.beginPath();
      for (let x = step; x < width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = step; y < height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Sector watermark label
      ctx.fillStyle = "rgba(243, 234, 216, 0.16)";
      ctx.font = "600 12px 'Segoe UI', sans-serif";
      ctx.fillText(this.name.toUpperCase(), 72, 466);
    }

    renderWalls(ctx) {
      for (let i = 0; i < this.walls.length; i += 1) {
        const w = this.walls[i];
        ctx.fillStyle = "#262c3a";
        ctx.fillRect(w.x, w.y, w.width, w.height);

        ctx.strokeStyle = "#485266";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.width - 1, w.height - 1);
      }
    }

    renderMirrors(ctx) {
      for (let i = 0; i < this.mirrors.length; i += 1) {
        this.mirrors[i].render(ctx, this.elapsedTime);
      }
    }

    renderExit(ctx) {
      const { x, y, radius } = this.exit;
      ctx.save();
      ctx.translate(x, y);

      if (this.exitUnlocked) {
        const pulse = 0.85 + Math.sin(this.elapsedTime * 5) * 0.15;
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.55);
        grad.addColorStop(0, "rgba(125, 255, 179, 0.72)");
        grad.addColorStop(1, "rgba(77, 166, 169, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.55 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = this.exitUnlocked ? "#193637" : "#1a1f29";
      ctx.strokeStyle = this.exitUnlocked ? "#7dffb3" : "#566178";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.exitUnlocked ? "#7dffb3" : "#78839a";
      ctx.font = "700 10px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.exitUnlocked ? "FORGE ON" : "LOCKED", 0, 0);

      ctx.restore();
    }

    renderWorldHints(ctx) {
      for (let i = 0; i < this.theodolites.length; i += 1) {
        const theo = this.theodolites[i];
        if (theo.locked) continue;

        ctx.save();
        const isMiss = theo.isMissingTarget;
        const borderColor = theo.isAligned
          ? "#7dffb3"
          : isMiss
            ? "#ff8c52"
            : "#d49b4b";

        const stateTag = theo.isAligned && theo.isActivated
          ? "LOCKED ON"
          : theo.isBlocked
            ? "BLOCKED"
            : isMiss
              ? "MISALIGNED"
              : theo.isAligned
                ? "ALIGNED"
                : "STANDBY";

        const label = `${theo.getBearingDegrees()}°  •  ${stateTag}`;
        ctx.font = "600 11px 'Segoe UI', sans-serif";
        const boxW = ctx.measureText(label).width + 16;
        const boxX = theo.x - boxW / 2;
        const boxY = theo.y - theo.radius - 36;

        ctx.fillStyle = "rgba(14, 16, 21, 0.88)";
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1.2;
        ctx.fillRect(boxX, boxY, boxW, 20);
        ctx.strokeRect(boxX, boxY, boxW, 20);

        ctx.fillStyle = theo.isAligned ? "#7dffb3" : isMiss ? "#ffa06e" : "#ffcb77";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, theo.x, boxY + 10);

        // Subtle laser failure indication near impact point when active beam misses receiver
        if (isMiss && theo.laser.terminalPoint) {
          const tp = theo.laser.terminalPoint;
          const failLabel = theo.isBlocked ? "BLOCKED" : "MISS";
          ctx.font = "700 9px 'Segoe UI', sans-serif";
          const fw = ctx.measureText(failLabel).width + 12;
          const fx = Geometry.clamp(tp.x - fw / 2, 16, this.bounds.width - fw - 16);
          const fy = Geometry.clamp(tp.y - 24, 16, this.bounds.height - 24);

          ctx.fillStyle = "rgba(24, 14, 14, 0.82)";
          ctx.strokeStyle = "rgba(255, 118, 66, 0.72)";
          ctx.lineWidth = 1;
          ctx.fillRect(fx, fy, fw, 15);
          ctx.strokeRect(fx, fy, fw, 15);

          ctx.fillStyle = "#ff9d70";
          ctx.fillText(failLabel, fx + fw / 2, fy + 7.5);
        }

        ctx.restore();
      }
    }
  }

  ns.Level = Level;
})(window.G1350);
