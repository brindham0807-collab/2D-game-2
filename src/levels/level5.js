window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Level 5: The Ember Core (Final Level)
   * Massive underground ancient forge featuring a giant dual-emitter Central Theodolite,
   * 3 interconnected gear trains & puzzle rings (driving rotating platforms & Mirror M3),
   * 6 optical mirrors, 3 moving charcoal drafts with varied patrol patterns,
   * 6 energy receivers, and a 4-stage convergence onto The Ember Core.
   */
  ns.Levels[5] = {
    id: 5,
    name: "The Ember Core",
    difficulty: "Master",
    parSeconds: 260,
    objective: "Awaken the three gear systems, align the optical paths, charge both condensers, ignite the Ember Core, then stabilize the unstable Final Surge sequence.",
    hint: "Stages 1–4 awaken the Ember Core. When the Core turns unstable: Stage 5 fires at ~209° (Overflow Gear/Ring NW past Draft West), Stage 6 sets M7 (~147°) & fires at ~032° into Harmonic Relay, and Stage 7 fires back at ~236° through M5/M6 past Draft Crown to restore THE EMBER CORE!",
    completionMessage: "You stabilized the unstable Ember Core and completed every trial of G1350: Ember Theodolite!",
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 432, y: 270 },
    operatorMode: true,
    winOnForgeActivated: true,
    finalVictoryOnComplete: true,
    completionDelay: 2.8,
    hideExit: true,
    exit: { x: 480, y: 270, radius: 44 },
    stages: [
      {
        id: "l5-stage-1",
        name: "Stage 1: Awaken the Gears",
        objective: "Aim the Central Theodolite at 180° (West & East Drives) and 090° (South Drive) to lock all 3 Gear Rings & position Mirror M3.",
        hint: "Stage 1 – Awaken the Gears: Use the dual opposing emitters at ~180° (watch vertical Draft West) to charge West & East Gear Drives together, then aim ~090° down to energize South Gear Drive until all 3 Puzzle Rings lock and M3 turns to 045°.",
        allowedReceiverIds: ["rec-l5-gear-w", "rec-l5-gear-e", "rec-l5-gear-s"],
        requiredReceiverIds: ["rec-l5-gear-w", "rec-l5-gear-e", "rec-l5-gear-s"],
        requiredGearIds: [
          "gear-l5-1a", "gear-l5-1b", "gear-l5-1c",
          "gear-l5-2a", "gear-l5-2b", "gear-l5-2c",
          "gear-l5-3a", "gear-l5-3b"
        ],
        requiredRingIds: ["ring-l5-1", "ring-l5-2", "ring-l5-3"],
        resetOnHazard: {
          receiverIds: ["rec-l5-gear-w", "rec-l5-gear-e", "rec-l5-gear-s"],
          gearIds: ["gear-l5-1a", "gear-l5-2a", "gear-l5-3a"]
        }
      },
      {
        id: "l5-stage-2",
        name: "Stage 2: Align the Mirrors",
        objective: "Rotate Mirrors M1 and M2 to ~111° to establish horizontal cross-chamber optical paths.",
        hint: "Stage 2 – Align the Mirrors: Click M1 (NW) and M2 (SE) or cycle with Tab/M, rotating each to ~111° so both glow green OK to connect the dual opposing laser paths.",
        allowedReceiverIds: [],
        requiredReceiverIds: [],
        requiredGearIds: [],
        requiredRingIds: [],
        requiredMirrorTargets: [
          { id: "mirror-l5-1", targetAngleDeg: 110.5, toleranceDeg: 7.5 },
          { id: "mirror-l5-2", targetAngleDeg: 110.5, toleranceDeg: 7.5 }
        ],
        resetOnHazard: { receiverIds: [] }
      },
      {
        id: "l5-stage-3",
        name: "Stage 3: Survive the Embers",
        objective: "Rotate M4 (~045°), aim at ~221°, and time rotating gates & charcoal drafts to charge both North and South Condensers.",
        hint: "Stage 3 – Survive the Embers: Rotate M4 (SW) to ~045°, aim Central Theodolite at ~221° (into M1 & M2 simultaneously), and hold fire during clear gaps past Drafts N & S while North and South Rotating Gates open.",
        allowedReceiverIds: ["rec-l5-ne", "rec-l5-sw"],
        requiredReceiverIds: ["rec-l5-ne", "rec-l5-sw"],
        requiredGearIds: [],
        requiredRingIds: [],
        resetOnHazard: { receiverIds: ["rec-l5-ne", "rec-l5-sw"] }
      },
      {
        id: "l5-stage-4",
        name: "Stage 4: Ignite the Ember Core",
        objective: "Rotate M5 (~118°) and M6 (~062°), then fire at ~236° past Draft Crown as both rotating gates open to trigger Core Ignition.",
        hint: "Stage 4 – Ignite the Ember Core: Both Wing Lances are active through M1 & M2! Set Crown Mirrors M5 (~118°) and M6 (~062°), aim Central Theodolite at ~236°, and fire past Draft Crown when both rotating gates open.",
        allowedReceiverIds: ["rec-l5-core"],
        requiredReceiverIds: ["rec-l5-core"],
        requiredGearIds: [],
        requiredRingIds: [],
        onCompleteTriggerUnstableCore: true,
        unstableResetReceiverIds: ["rec-l5-core"],
        resetOnHazard: { receiverIds: ["rec-l5-core"] }
      },
      {
        id: "l5-stage-5",
        name: "Final 1/3: Stabilize Overflow Gears",
        objective: "Core Unstable! Aim Theodolite at ~209° past Draft West to charge Overflow Drive and lock the Overflow Ring.",
        hint: "Final Trial 1/3: Watch Charcoal Draft West's pre-move warning, aim Central Theodolite NW (~209°) into Overflow Drive (170, 98), and lock the final stabilizer gear train & ring!",
        allowedReceiverIds: ["rec-l5-fin-1"],
        requiredReceiverIds: ["rec-l5-fin-1"],
        requiredGearIds: ["gear-l5-fin-a", "gear-l5-fin-b"],
        requiredRingIds: ["ring-l5-fin"],
        resetOnHazard: { receiverIds: ["rec-l5-fin-1"], gearIds: ["gear-l5-fin-a"] }
      },
      {
        id: "l5-stage-6",
        name: "Final 2/3: Reroute Harmonic Deflector",
        objective: "Rotate Mirror M7 (SE) to ~147° and fire Central Theodolite at ~032° into Harmonic Relay.",
        hint: "Final Trial 2/3: Select Mirror M7 in the SE corner and rotate to ~147°, then aim Central Theodolite SE (~032°) so the reflected beam charges Harmonic Relay!",
        allowedReceiverIds: ["rec-l5-fin-2"],
        requiredReceiverIds: ["rec-l5-fin-2"],
        requiredGearIds: [],
        requiredRingIds: [],
        resetOnHazard: { receiverIds: ["rec-l5-fin-2"] }
      },
      {
        id: "l5-stage-7",
        name: "Final 3/3: Restore The Ember Core",
        objective: "Aim Central Theodolite back to ~236° through M5 & M6 past Draft Crown while both gates open to permanently restore THE EMBER CORE!",
        hint: "Final Trial 3/3: Aim Central Theodolite back to ~236° through M5 (~118°) & M6 (~062°) past Draft Crown while North & South Core Gates open so all 3 final beams stabilize THE EMBER CORE!",
        allowedReceiverIds: ["rec-l5-core"],
        requiredReceiverIds: ["rec-l5-core"],
        requiredGearIds: [],
        requiredRingIds: [],
        resetOnHazard: { receiverIds: ["rec-l5-core"] }
      }
    ],
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 },
      // Ancient basalt quadrant pillars blocking stray direct laser shortcuts
      { x: 248, y: 158, width: 22, height: 64 },
      { x: 690, y: 158, width: 22, height: 64 },
      { x: 248, y: 318, width: 22, height: 64 },
      { x: 690, y: 318, width: 22, height: 54 }
    ],
    obstacles: [],
    movingPlatforms: [],
    rotatingPlatforms: [
      {
        id: "rotplat-l5-1",
        label: "North Core Gate",
        pivotX: 640,
        pivotY: 136,
        orbitRadius: 40,
        width: 64,
        height: 22,
        angleDeg: 270,
        minAngleDeg: 270,
        maxAngleDeg: 450,
        bodyAngleOffsetDeg: 90,
        drivenByGearId: "gear-l5-1c",
        gearRatio: 0.56,
        pauseAtStart: 0.75,
        pauseAtEnd: 2.8,
        openAngleDeg: 90,
        openToleranceDeg: 36,
        blocksBeam: true,
        solidForPlayer: true
      },
      {
        id: "rotplat-l5-2",
        label: "South Core Gate",
        pivotX: 310,
        pivotY: 404,
        orbitRadius: 40,
        width: 64,
        height: 22,
        angleDeg: 90,
        minAngleDeg: 90,
        maxAngleDeg: 270,
        bodyAngleOffsetDeg: 90,
        drivenByGearId: "gear-l5-3b",
        gearRatio: 0.7,
        pauseAtStart: 0.75,
        pauseAtEnd: 2.8,
        openAngleDeg: 270,
        openToleranceDeg: 36,
        blocksBeam: true,
        solidForPlayer: true
      }
    ],
    mirrors: [
      {
        id: "mirror-l5-1",
        label: "M1",
        x: 280,
        y: 96,
        length: 64,
        angleDeg: 75,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l5-2",
        label: "M2",
        x: 680,
        y: 444,
        length: 64,
        angleDeg: 150,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l5-3",
        label: "M3",
        x: 810,
        y: 96,
        length: 62,
        angleDeg: 12,
        minAngleDeg: 10,
        maxAngleDeg: 45,
        gearControlled: true,
        rotationSpeedDeg: 45
      },
      {
        id: "mirror-l5-4",
        label: "M4",
        x: 150,
        y: 444,
        length: 62,
        angleDeg: 15,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l5-5",
        label: "M5",
        x: 395,
        y: 146,
        length: 56,
        angleDeg: 85,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l5-6",
        label: "M6",
        x: 565,
        y: 146,
        length: 56,
        angleDeg: 32,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l5-7",
        label: "M7",
        x: 775,
        y: 452,
        length: 62,
        angleDeg: 105,
        rotationSpeedDeg: 55
      }
    ],
    targetAreas: [],
    sourceNodes: [
      {
        id: "node-start-5",
        x: 480,
        y: 270,
        radius: 18,
        label: "CORE SOURCE",
        targetTheodoliteId: "theo-5"
      }
    ],
    theodolites: [
      {
        id: "theo-5",
        name: "Grand Central Theodolite",
        x: 480,
        y: 270,
        radius: 32,
        angleDeg: 270,
        minAngleDeg: 0,
        maxAngleDeg: 360,
        targetAnglesDeg: [180, 90, 221, 235.6, 209.0, 31.7],
        alignmentToleranceDeg: 3.2,
        rotationSpeedDeg: 70,
        activated: false,
        extraEmitters: [
          { angleOffsetDeg: 180, color: "#ff8c38", aimColor: "#ffcb77" }
        ]
      }
    ],
    emitters: [
      {
        id: "emitter-l5-core-a",
        x: 710,
        y: 96,
        angleDeg: 180,
        activated: false,
        activatedAtStageIndex: 3,
        label: "NORTH LANCE"
      },
      {
        id: "emitter-l5-core-b",
        x: 250,
        y: 444,
        angleDeg: 0,
        activated: false,
        activatedAtStageIndex: 3,
        label: "SOUTH LANCE"
      }
    ],
    gears: [
      // Gear Train 1 (West): 10T -> 14T -> 10T (drives North Core Gate)
      {
        id: "gear-l5-1a",
        x: 150,
        y: 270,
        radius: 22,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.3,
        chargeRate: 1.4,
        decayRate: 0.5
      },
      {
        id: "gear-l5-1b",
        x: 150,
        y: 214,
        radius: 34,
        teeth: 14,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-l5-1c",
        x: 150,
        y: 158,
        radius: 22,
        teeth: 10,
        material: "bronze",
        role: "driven"
      },
      // Gear Train 2 (East): 10T -> 16T -> 8T (turns Mirror M3 from 12° -> 45°)
      {
        id: "gear-l5-2a",
        x: 810,
        y: 270,
        radius: 22,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: -1,
        driveSpeed: 2.1,
        chargeRate: 1.4,
        decayRate: 0.5
      },
      {
        id: "gear-l5-2b",
        x: 810,
        y: 328,
        radius: 36,
        teeth: 16,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-l5-2c",
        x: 810,
        y: 382,
        radius: 18,
        teeth: 8,
        material: "bronze",
        role: "driven",
        targetMirrorId: "mirror-l5-3",
        couplingRatio: -0.22
      },
      // Gear Train 3 (South): 10T -> 12T (drives South Core Gate)
      {
        id: "gear-l5-3a",
        x: 480,
        y: 382,
        radius: 20,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.2,
        chargeRate: 1.45,
        decayRate: 0.5
      },
      {
        id: "gear-l5-3b",
        x: 528,
        y: 382,
        radius: 28,
        teeth: 12,
        material: "iron",
        role: "driven"
      },
      // Final Trial Overflow Gear Train (NW): 10T -> 14T
      {
        id: "gear-l5-fin-a",
        x: 170,
        y: 98,
        radius: 20,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.3,
        chargeRate: 1.45,
        decayRate: 0.45
      },
      {
        id: "gear-l5-fin-b",
        x: 122,
        y: 98,
        radius: 28,
        teeth: 14,
        material: "iron",
        role: "driven"
      }
    ],
    puzzleRings: [
      {
        id: "ring-l5-1",
        x: 150,
        y: 214,
        radius: 44,
        innerRadius: 36,
        teeth: 18,
        drivenByGearId: "gear-l5-1b",
        ratio: 0.72,
        angleDeg: 68,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      },
      {
        id: "ring-l5-2",
        x: 810,
        y: 328,
        radius: 46,
        innerRadius: 38,
        teeth: 20,
        drivenByGearId: "gear-l5-2b",
        ratio: 0.85,
        angleDeg: -72,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      },
      {
        id: "ring-l5-3",
        x: 528,
        y: 382,
        radius: 38,
        innerRadius: 31,
        teeth: 16,
        drivenByGearId: "gear-l5-3b",
        ratio: 0.78,
        angleDeg: 64,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      },
      {
        id: "ring-l5-fin",
        x: 122,
        y: 98,
        radius: 38,
        innerRadius: 31,
        teeth: 16,
        drivenByGearId: "gear-l5-fin-b",
        ratio: 0.72,
        angleDeg: -70,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      }
    ],
    receivers: [
      {
        id: "rec-l5-gear-w",
        x: 150,
        y: 270,
        radius: 22,
        toleranceRadius: 5,
        chargeRate: 1.4,
        decayRate: 0.5,
        linkedGearId: "gear-l5-1a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "WEST GEAR DRIVE"
      },
      {
        id: "rec-l5-gear-e",
        x: 810,
        y: 270,
        radius: 22,
        toleranceRadius: 5,
        chargeRate: 1.4,
        decayRate: 0.5,
        linkedGearId: "gear-l5-2a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "EAST GEAR DRIVE"
      },
      {
        id: "rec-l5-gear-s",
        x: 480,
        y: 382,
        radius: 20,
        toleranceRadius: 5,
        chargeRate: 1.45,
        decayRate: 0.5,
        linkedGearId: "gear-l5-3a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "SOUTH GEAR DRIVE"
      },
      {
        id: "rec-l5-ne",
        x: 810,
        y: 198,
        radius: 24,
        toleranceRadius: 6,
        chargeRate: 1.55,
        decayRate: 0.45,
        latchOnActivate: true,
        vulnerableToHazards: true,
        label: "NORTH CONDENSER"
      },
      {
        id: "rec-l5-sw",
        x: 150,
        y: 355,
        radius: 24,
        toleranceRadius: 6,
        chargeRate: 1.55,
        decayRate: 0.45,
        latchOnActivate: true,
        vulnerableToHazards: true,
        label: "SOUTH CONDENSER"
      },
      {
        id: "rec-l5-fin-1",
        x: 170,
        y: 98,
        radius: 20,
        toleranceRadius: 5,
        chargeRate: 1.45,
        decayRate: 0.45,
        linkedGearId: "gear-l5-fin-a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "OVERFLOW DRIVE"
      },
      {
        id: "rec-l5-fin-2",
        x: 742,
        y: 210,
        radius: 22,
        toleranceRadius: 6,
        chargeRate: 1.55,
        decayRate: 0.45,
        latchOnActivate: true,
        label: "HARMONIC RELAY"
      },
      {
        id: "rec-l5-core",
        x: 480,
        y: 270,
        radius: 44,
        toleranceRadius: 6,
        requiredBeamCount: 3,
        minBounceCount: 1,
        requiresAlignedRings: true,
        chargeRate: 1.5,
        decayRate: 0.45,
        latchOnActivate: true,
        vulnerableToHazards: true,
        label: "THE EMBER CORE"
      }
    ],
    hazards: [
      {
        id: "draft-l5-w",
        kind: "charcoal_draft",
        x: 320,
        y: 174,
        radius: 17,
        waypoints: [
          { x: 320, y: 174 },
          { x: 320, y: 320 }
        ],
        speed: 52,
        patrolPhase: 0.35,
        pauseAtStart: 1.15,
        pauseAtEnd: 1.15,
        preMoveWarningSec: 0.65,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft West"
      },
      {
        id: "draft-l5-n",
        kind: "charcoal_draft",
        x: 810,
        y: 150,
        radius: 17,
        waypoints: [
          { x: 810, y: 150 },
          { x: 862, y: 150 }
        ],
        speed: 64,
        patrolPhase: 0.35,
        pauseAtStart: 0.35,
        pauseAtEnd: 2.4,
        preMoveWarningSec: 0.65,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft North"
      },
      {
        id: "draft-l5-s",
        kind: "charcoal_draft",
        x: 150,
        y: 398,
        radius: 17,
        waypoints: [
          { x: 150, y: 398 },
          { x: 98, y: 398 }
        ],
        speed: 64,
        patrolPhase: 0.35,
        pauseAtStart: 0.35,
        pauseAtEnd: 2.4,
        preMoveWarningSec: 0.65,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft South"
      },
      {
        id: "draft-l5-c",
        kind: "charcoal_draft",
        x: 508,
        y: 108,
        radius: 16,
        waypoints: [
          { x: 508, y: 108 },
          { x: 536, y: 146 },
          { x: 508, y: 184 }
        ],
        loopPatrol: true,
        speed: 54,
        patrolPhase: 0.0,
        pauseAtStart: 1.5,
        preMoveWarningSec: 0.7,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 66,
        label: "Charcoal Draft Crown"
      }
    ]
  };
})(window.G1350);
