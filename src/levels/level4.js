window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Level 4: The Furnace of Trials
   * Advanced forge chamber combining two multi-ratio gear trains & puzzle rings,
   * gear-driven rotating platforms, a gear-steered laser emitter, vertical and
   * horizontal moving charcoal drafts, and dual-beam furnace convergence.
   */
  ns.Levels[4] = {
    id: 4,
    name: "The Furnace of Trials",
    difficulty: "Hard",
    parSeconds: 165,
    objective: "Synchronize both gear trains & puzzle rings, time rotating platforms and charcoal drafts, and converge dual laser paths on all receivers.",
    hint: "1) Time past Draft 1 (NW, ~313°) to power Gear Train A & North Emitter, align M1 (~045°), and wait for North Rotating Gate to open into Upper Crucible. 2) Time past horizontal Draft 2 (SW, ~047°) to power Gear Train B & align South Emitter, and set M2 (~337°) + M3 (~004°). 3) Fire Theodolite (~343°) through M3 past Draft 3 while South Rotating Gate opens so both beams converge on Heart of Trials!",
    completionMessage: "The Furnace of Trials is calibrated! All gear trains, rotating platforms, and dual ember beams are synchronized. Sector 05 is now unlocked.",
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 132, y: 270 },
    operatorMode: true,
    winOnForgeActivated: true,
    completionDelay: 0.95,
    hideExit: true,
    exit: { x: 835, y: 336, radius: 28 },
    stages: [
      {
        id: "stage-1",
        name: "Stage 1: Ignite Gear Train A",
        objective: "Dodge vertical Charcoal Draft North (~313°) to power Gear Drive A and lock Puzzle Ring 1.",
        hint: "Watch Charcoal Draft North's pre-move warning. Aim Theodolite at ~313° and fire during the clear gap until Gear Train A (10T → 14T → 9T) locks Puzzle Ring 1 and ignites North Emitter.",
        allowedReceiverIds: ["rec-l4-1"],
        requiredReceiverIds: ["rec-l4-1"],
        requiredGearIds: ["gear-l4-1a", "gear-l4-1b", "gear-l4-1c"],
        requiredRingIds: ["ring-l4-1"],
        resetOnHazard: { receiverIds: ["rec-l4-1"], gearIds: ["gear-l4-1a"] }
      },
      {
        id: "stage-2",
        name: "Stage 2: North Gate & Upper Crucible",
        objective: "Align Mirror M1 (~045°) and wait for North Rotating Gate (OPEN) to charge Upper Crucible.",
        hint: "Click Mirror M1 (or press Tab/M) and rotate to ~045°. Wait for the gear-driven North Rotating Gate to reach its green OPEN position so North Emitter powers Upper Crucible.",
        allowedReceiverIds: ["rec-l4-2"],
        requiredReceiverIds: ["rec-l4-2"],
        requiredGearIds: [],
        requiredRingIds: [],
        resetOnHazard: { receiverIds: ["rec-l4-2"] }
      },
      {
        id: "stage-3",
        name: "Stage 3: Sync Gear Train B",
        objective: "Time past horizontal Charcoal Draft West (~047°) to power Gear Drive B, sync Ring 2, and steer South Emitter.",
        hint: "Observe horizontal Charcoal Draft West's sweep and pre-move telegraph. Fire Theodolite at ~047° during the clear window until Gear Train B (10T → 16T → 8T) aligns Ring 2 and locks South Emitter to 000°.",
        allowedReceiverIds: ["rec-l4-3"],
        requiredReceiverIds: ["rec-l4-3"],
        requiredGearIds: ["gear-l4-2a", "gear-l4-2b", "gear-l4-2c"],
        requiredRingIds: ["ring-l4-2"],
        requiredEmitterIds: ["emitter-l4-south"],
        resetOnHazard: { receiverIds: ["rec-l4-3"], gearIds: ["gear-l4-2a"] }
      },
      {
        id: "stage-4",
        name: "Stage 4: Dual Furnace Convergence",
        objective: "Align M2 (~337°) and M3 (~004°), wait for South Gate OPEN, and fire (~343°) past Draft East to converge dual beams.",
        hint: "Set M2 to ~337° so South Emitter routes through South Rotating Gate's OPEN window, set M3 to ~004°, and fire Theodolite (~343°) past triangular Charcoal Draft East so both beams strike Heart of Trials simultaneously!",
        allowedReceiverIds: ["rec-l4-4"],
        requiredReceiverIds: ["rec-l4-4"],
        requiredGearIds: [],
        requiredRingIds: [],
        resetOnHazard: { receiverIds: ["rec-l4-4"] }
      }
    ],
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 },
      // Basalt furnace buttress walls separating East chambers (only upper mirror path bypasses)
      { x: 585, y: 58, width: 22, height: 147 },
      { x: 585, y: 334, width: 22, height: 148 }
    ],
    obstacles: [
      {
        id: "obs-central-furnace",
        x: 480,
        y: 270,
        radius: 50,
        blocksBeam: true,
        isFurnaceCore: true,
        label: "Central Furnace"
      }
    ],
    movingPlatforms: [],
    rotatingPlatforms: [
      {
        id: "rotplat-1",
        label: "North Rotating Gate",
        pivotX: 725,
        pivotY: 152,
        orbitRadius: 46,
        width: 72,
        height: 24,
        angleDeg: 270,
        minAngleDeg: 270,
        maxAngleDeg: 430,
        bodyAngleOffsetDeg: 90,
        drivenByGearId: "gear-l4-1c",
        gearRatio: 0.44,
        pauseAtStart: 0.9,
        pauseAtEnd: 1.85,
        openAngleDeg: 70,
        openToleranceDeg: 34,
        blocksBeam: true,
        solidForPlayer: true
      },
      {
        id: "rotplat-2",
        label: "South Rotating Gate",
        pivotX: 826,
        pivotY: 415,
        orbitRadius: 52,
        width: 54,
        height: 22,
        angleDeg: 224,
        minAngleDeg: 135,
        maxAngleDeg: 224,
        bodyAngleOffsetDeg: 90,
        drivenByGearId: "gear-l4-2c",
        gearRatio: 0.36,
        pauseAtStart: 2.2,
        pauseAtEnd: 1.0,
        openAngleDeg: 135,
        openToleranceDeg: 30,
        blocksBeam: true,
        solidForPlayer: true
      }
    ],
    mirrors: [
      {
        id: "mirror-l4-1",
        label: "M1",
        x: 825,
        y: 106,
        length: 64,
        angleDeg: 18,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l4-2",
        label: "M2",
        x: 740,
        y: 434,
        length: 66,
        angleDeg: 300,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-l4-3",
        label: "M3",
        x: 480,
        y: 174,
        length: 68,
        angleDeg: 325,
        rotationSpeedDeg: 55
      }
    ],
    targetAreas: [],
    sourceNodes: [
      {
        id: "node-start-4",
        x: 96,
        y: 270,
        radius: 20,
        label: "START NODE",
        targetTheodoliteId: "theo-4"
      }
    ],
    theodolites: [
      {
        id: "theo-4",
        name: "Cinder-Hearth Theodolite",
        x: 168,
        y: 270,
        angleDeg: 355,
        minAngleDeg: 290,
        maxAngleDeg: 430,
        targetAnglesDeg: [313.3, 342.9, 406.7],
        alignmentToleranceDeg: 3.2,
        rotationSpeedDeg: 75,
        activated: false
      }
    ],
    emitters: [
      {
        id: "emitter-l4-north",
        x: 625,
        y: 106,
        angleDeg: 0,
        activated: false,
        activatedByGearId: "gear-l4-1c",
        label: "NORTH EMITTER"
      },
      {
        id: "emitter-l4-south",
        x: 625,
        y: 434,
        angleDeg: -26,
        minAngleDeg: -28,
        maxAngleDeg: 0,
        lockAtTargetDeg: 0,
        activated: false,
        activatedByGearId: "gear-l4-2c",
        drivenByGearId: "gear-l4-2c",
        gearRatio: -0.24,
        label: "SOUTH EMITTER"
      }
    ],
    gears: [
      // Gear Train A (NW): 10T -> 14T -> 9T (drives North Gate + North Emitter + Ring 1)
      {
        id: "gear-l4-1a",
        x: 315,
        y: 114,
        radius: 22,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.4,
        chargeRate: 1.35,
        decayRate: 0.55
      },
      {
        id: "gear-l4-1b",
        x: 369,
        y: 114,
        radius: 32,
        teeth: 14,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-l4-1c",
        x: 421,
        y: 114,
        radius: 20,
        teeth: 9,
        material: "bronze",
        role: "driven"
      },
      // Gear Train B (SW): 10T -> 16T -> 8T (drives South Gate + South Emitter + Ring 2)
      {
        id: "gear-l4-2a",
        x: 315,
        y: 426,
        radius: 22,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: -1,
        driveSpeed: 2.0,
        chargeRate: 1.35,
        decayRate: 0.55
      },
      {
        id: "gear-l4-2b",
        x: 375,
        y: 426,
        radius: 38,
        teeth: 16,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-l4-2c",
        x: 429,
        y: 426,
        radius: 16,
        teeth: 8,
        material: "bronze",
        role: "driven"
      }
    ],
    puzzleRings: [
      {
        id: "ring-l4-1",
        x: 369,
        y: 114,
        radius: 42,
        innerRadius: 35,
        teeth: 18,
        drivenByGearId: "gear-l4-1b",
        ratio: 0.72,
        angleDeg: 70,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      },
      {
        id: "ring-l4-2",
        x: 375,
        y: 426,
        radius: 48,
        innerRadius: 40,
        teeth: 20,
        drivenByGearId: "gear-l4-2b",
        ratio: 0.85,
        angleDeg: -75,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      }
    ],
    receivers: [
      {
        id: "rec-l4-1",
        x: 315,
        y: 114,
        radius: 22,
        toleranceRadius: 5,
        chargeRate: 1.35,
        decayRate: 0.55,
        linkedGearId: "gear-l4-1a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "GEAR DRIVE A"
      },
      {
        id: "rec-l4-2",
        x: 825,
        y: 224,
        radius: 25,
        toleranceRadius: 6,
        chargeRate: 1.45,
        decayRate: 0.5,
        latchOnActivate: true,
        label: "UPPER CRUCIBLE"
      },
      {
        id: "rec-l4-3",
        x: 315,
        y: 426,
        radius: 22,
        toleranceRadius: 5,
        chargeRate: 1.35,
        decayRate: 0.55,
        linkedGearId: "gear-l4-2a",
        isGearMounted: true,
        latchOnActivate: true,
        label: "GEAR DRIVE B"
      },
      {
        id: "rec-l4-4",
        x: 835,
        y: 336,
        radius: 27,
        toleranceRadius: 6,
        requiredBeamCount: 2,
        requiresAlignedRings: true,
        chargeRate: 1.5,
        decayRate: 0.45,
        latchOnActivate: true,
        vulnerableToHazards: true,
        label: "HEART OF TRIALS"
      }
    ],
    hazards: [
      {
        id: "draft-l4-1",
        kind: "charcoal_draft",
        x: 245,
        y: 114,
        radius: 19,
        waypoints: [
          { x: 245, y: 114 },
          { x: 245, y: 210 }
        ],
        speed: 52,
        patrolPhase: 0.25,
        pauseAtStart: 0.7,
        pauseAtEnd: 1.25,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft North"
      },
      {
        id: "draft-l4-2",
        kind: "charcoal_draft",
        x: 225,
        y: 365,
        radius: 19,
        waypoints: [
          { x: 225, y: 365 },
          { x: 355, y: 365 }
        ],
        speed: 58,
        patrolPhase: 0.0,
        pauseAtStart: 0.7,
        pauseAtEnd: 1.2,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft West"
      },
      {
        id: "draft-l4-3",
        kind: "charcoal_draft",
        x: 650,
        y: 196,
        radius: 18,
        waypoints: [
          { x: 650, y: 196 },
          { x: 705, y: 270 },
          { x: 650, y: 344 }
        ],
        loopPatrol: true,
        speed: 58,
        patrolPhase: 0.0,
        pauseAtStart: 1.25,
        pauseAtEnd: 0.9,
        preMoveWarningSec: 0.7,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 68,
        label: "Charcoal Draft East"
      }
    ]
  };
})(window.G1350);
