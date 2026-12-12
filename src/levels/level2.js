window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Level 2: The Moving Ashes
   * Medium difficulty blacksmith puzzle combining coupled gear ratios,
   * two neighbouring synchronized puzzle rings, moving dying charcoal drafts,
   * and dual-target Theodolite laser alignment.
   */
  ns.Levels[2] = {
    id: 2,
    name: "The Moving Ashes",
    difficulty: "Medium",
    parSeconds: 85,
    objective: "Power the coupled gears to synchronize both puzzle rings, then align the laser past moving charcoal drafts to activate the main receiver.",
    hint: "First aim upward-right (~336°) at the bronze Drive Gear between Draft 1's sweeps until both Puzzle Rings lock into alignment. Then aim slightly downward-right (~005°) past Draft 2 to charge the main Forge Receiver.",
    completionMessage: "Coupled gears synchronized and ember energy delivered past the moving ashes! Sector 03 is now unlocked.",
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 145, y: 272 },
    operatorMode: true,
    winOnForgeActivated: true,
    completionDelay: 0.9,
    hideExit: true,
    exit: { x: 782, y: 325, radius: 28 },
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 }
    ],
    obstacles: [],
    mirrors: [],
    targetAreas: [],
    sourceNodes: [
      {
        id: "node-start-2",
        x: 108,
        y: 272,
        radius: 20,
        label: "START NODE",
        targetTheodoliteId: "theo-2"
      }
    ],
    theodolites: [
      {
        id: "theo-2",
        name: "Cinder-Hearth Theodolite",
        x: 188,
        y: 272,
        angleDeg: 315,
        minAngleDeg: 295,
        maxAngleDeg: 425,
        targetAnglesDeg: [335.8, 5.1],
        alignmentToleranceDeg: 3.2,
        rotationSpeedDeg: 75,
        activated: false
      }
    ],
    gears: [
      {
        id: "gear-drive",
        x: 416,
        y: 170,
        radius: 24,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.2,
        chargeRate: 1.25,
        decayRate: 0.55
      },
      {
        id: "gear-mid",
        x: 476,
        y: 170,
        radius: 34,
        teeth: 14,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-out",
        x: 544,
        y: 170,
        radius: 30,
        teeth: 13,
        material: "bronze",
        role: "driven"
      }
    ],
    puzzleRings: [
      {
        id: "ring-1",
        x: 416,
        y: 170,
        radius: 38,
        innerRadius: 31,
        teeth: 16,
        drivenByGearId: "gear-mid",
        ratio: 0.75,
        angleDeg: 66,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      },
      {
        id: "ring-2",
        x: 544,
        y: 170,
        radius: 42,
        innerRadius: 35,
        teeth: 16,
        drivenByGearId: "gear-out",
        ratio: 0.72,
        angleDeg: -72,
        targetAngleDeg: 0,
        toleranceDeg: 14,
        latchOnAligned: true
      }
    ],
    receivers: [
      {
        id: "rec-drive",
        x: 416,
        y: 170,
        radius: 24,
        toleranceRadius: 5,
        chargeRate: 1.25,
        decayRate: 0.55,
        linkedGearId: "gear-drive",
        isGearMounted: true,
        latchOnActivate: true,
        label: "GEAR DRIVE"
      },
      {
        id: "rec-forge",
        x: 782,
        y: 325,
        radius: 28,
        toleranceRadius: 6,
        chargeRate: 1.35,
        decayRate: 0.55,
        requiresAlignedRings: true,
        latchOnActivate: true,
        vulnerableToHazards: true,
        label: "FORGE RECEIVER"
      }
    ],
    hazards: [
      {
        id: "draft-1",
        kind: "charcoal_draft",
        x: 278,
        y: 228,
        radius: 21,
        waypoints: [
          { x: 278, y: 228 },
          { x: 365, y: 228 }
        ],
        speed: 48,
        patrolPhase: 0.45,
        pauseAtStart: 0.65,
        pauseAtEnd: 1.35,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 66,
        label: "Charcoal Draft Alpha"
      },
      {
        id: "draft-2",
        kind: "charcoal_draft",
        x: 645,
        y: 225,
        radius: 25,
        waypoints: [
          { x: 645, y: 225 },
          { x: 645, y: 395 }
        ],
        speed: 62,
        patrolPhase: 0.0,
        pauseAtStart: 0.85,
        pauseAtEnd: 0.85,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 68,
        label: "Charcoal Draft Beta"
      },
      {
        id: "draft-3",
        kind: "charcoal_draft",
        x: 698,
        y: 362,
        radius: 22,
        waypoints: [
          { x: 698, y: 362 },
          { x: 858, y: 362 }
        ],
        speed: 74,
        patrolPhase: 0.0,
        pauseAtStart: 1.0,
        pauseAtEnd: 1.0,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft Gamma"
      }
    ]
  };
})(window.G1350);
