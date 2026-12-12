window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Level 3: The Mirror Foundry
   * Intermediate puzzle introducing interactive rotating mirrors, multi-bounce
   * laser reflections, moving platforms (barrier + entity carrier),
   * three energy receivers, coupled gears, and a patrolling charcoal draft.
   */
  ns.Levels[3] = {
    id: 3,
    name: "The Mirror Foundry",
    difficulty: "Intermediate",
    parSeconds: 115,
    objective: "Activate all three energy receivers in sequence (#1 Gear Drive → #2 Upper → #3 Carrier) using rotating mirrors.",
    hint: "Follow the receiver order (#1 → #2 → #3): first fire at #1 Gear Drive (325°). Then aim at M1 (~351°) → M2 (~338°) to activate #2 Upper Receiver past the moving shutter. Finally rotate M2 (~023°) → M3 (~045°) to activate #3 Carrier Receiver.",
    completionMessage: "Mirror Foundry sequence #1 → #2 → #3 completed! Sector 04 is now unlocked.",
    requiredSequence: ["rec-l3-1", "rec-l3-2", "rec-l3-3"],
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 132, y: 270 },
    operatorMode: true,
    winOnForgeActivated: true,
    completionDelay: 0.9,
    hideExit: true,
    exit: { x: 825, y: 160, radius: 26 },
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 },
      // Central basalt baffle walls forcing laser reflection through the upper-mid aperture
      { x: 560, y: 58, width: 26, height: 148 },
      { x: 560, y: 270, width: 26, height: 145 }
    ],
    obstacles: [],
    movingPlatforms: [
      {
        id: "plat-shutter",
        x: 720,
        y: 202,
        width: 24,
        height: 60,
        waypoints: [
          { x: 720, y: 80 },
          { x: 720, y: 202 }
        ],
        speed: 52,
        patrolPhase: 0.5,
        pauseAtStart: 1.0,
        pauseAtEnd: 1.35,
        blocksBeam: true,
        label: "Moving Shutter"
      },
      {
        id: "plat-carrier",
        x: 780,
        y: 354,
        width: 90,
        height: 82,
        waypoints: [
          { x: 780, y: 300 },
          { x: 780, y: 354 }
        ],
        speed: 38,
        patrolPhase: 0.5,
        pauseAtStart: 1.1,
        pauseAtEnd: 1.6,
        blocksBeam: false,
        label: "Carrier Platform"
      }
    ],
    mirrors: [
      {
        id: "mirror-1",
        label: "M1",
        x: 410,
        y: 395,
        length: 68,
        angleDeg: 335,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-2",
        label: "M2",
        x: 645,
        y: 160,
        length: 68,
        angleDeg: 320,
        rotationSpeedDeg: 55
      },
      {
        id: "mirror-3",
        label: "M3",
        x: 645,
        y: 395,
        length: 68,
        angleDeg: 30,
        rotationSpeedDeg: 55
      }
    ],
    targetAreas: [],
    sourceNodes: [
      {
        id: "node-start-3",
        x: 100,
        y: 270,
        radius: 20,
        label: "START NODE",
        targetTheodoliteId: "theo-3"
      }
    ],
    theodolites: [
      {
        id: "theo-3",
        name: "Cinder-Hearth Theodolite",
        x: 170,
        y: 270,
        angleDeg: 350,
        minAngleDeg: 295,
        maxAngleDeg: 425,
        targetAnglesDeg: [325.1, 387.5],
        alignmentToleranceDeg: 3.2,
        rotationSpeedDeg: 75,
        activated: false
      }
    ],
    gears: [
      {
        id: "gear-l3-1",
        x: 385,
        y: 120,
        radius: 24,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.2,
        chargeRate: 1.3,
        decayRate: 0.5
      },
      {
        id: "gear-l3-2",
        x: 445,
        y: 120,
        radius: 34,
        teeth: 14,
        material: "iron",
        role: "driven"
      },
      {
        id: "gear-l3-3",
        x: 502,
        y: 120,
        radius: 22,
        teeth: 9,
        material: "bronze",
        role: "driven"
      }
    ],
    puzzleRings: [],
    receivers: [
      {
        id: "rec-l3-1",
        x: 385,
        y: 120,
        radius: 24,
        toleranceRadius: 5,
        chargeRate: 1.3,
        decayRate: 0.5,
        linkedGearId: "gear-l3-1",
        isGearMounted: true,
        latchOnActivate: true,
        label: "GEAR DRIVE"
      },
      {
        id: "rec-l3-2",
        x: 825,
        y: 160,
        radius: 26,
        toleranceRadius: 6,
        chargeRate: 1.35,
        decayRate: 0.5,
        latchOnActivate: true,
        label: "UPPER RECEIVER"
      },
      {
        id: "rec-l3-3",
        x: 825,
        y: 395,
        radius: 26,
        toleranceRadius: 6,
        chargeRate: 1.35,
        decayRate: 0.5,
        latchOnActivate: true,
        attachedPlatformId: "plat-carrier",
        label: "CARRIER RECEIVER"
      }
    ],
    hazards: [
      {
        id: "draft-l3-1",
        kind: "charcoal_draft",
        x: 290,
        y: 120,
        radius: 21,
        waypoints: [
          { x: 290, y: 120 },
          { x: 290, y: 215 }
        ],
        speed: 48,
        patrolPhase: 0.0,
        pauseAtStart: 1.15,
        pauseAtEnd: 0.8,
        blocksBeam: true,
        disruptsLaser: true,
        warningRadius: 64,
        label: "Charcoal Draft"
      }
    ]
  };
})(window.G1350);
