window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Level 1: The First Alignment
   * Introductory beginner puzzle in a single-screen blacksmith bellows room.
   * Teaches Cinder-Hearth Theodolite rotation and straight-line laser
   * connection between the starting and receiving energy nodes across a chasm.
   */
  ns.Levels[1] = {
    id: 1,
    name: "The First Alignment",
    difficulty: "Beginner",
    parSeconds: 40,
    objective: "Align the Theodolite and connect the starting energy node to the receiving energy node across the chasm.",
    hint: "Rotate the Theodolite clockwise toward 000° along the straight viaduct across the chasm, then press Space (or Interact) to activate the laser into the receiving node.",
    completionMessage: "Straight laser connection established across the chasm! The receiving energy node is active.",
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 192, y: 270 },
    operatorMode: true,
    winOnForgeActivated: true,
    completionDelay: 0.9,
    hideExit: true,
    exit: { x: 745, y: 270, radius: 28 },
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 }
    ],
    obstacles: [],
    mirrors: [],
    targetAreas: [
      {
        id: "viaduct-1",
        x: 480,
        y: 270,
        radius: 30,
        label: "LASER VIADUCT"
      }
    ],
    sourceNodes: [
      {
        id: "node-start",
        x: 150,
        y: 270,
        radius: 20,
        label: "START NODE",
        targetTheodoliteId: "theo-1"
      }
    ],
    theodolites: [
      {
        id: "theo-1",
        name: "Cinder-Hearth Theodolite",
        x: 235,
        y: 270,
        angleDeg: 325,
        minAngleDeg: 295,
        maxAngleDeg: 425,
        targetAnglesDeg: [360],
        alignmentToleranceDeg: 3.8,
        rotationSpeedDeg: 75,
        activated: false
      }
    ],
    receivers: [
      {
        id: "node-receiver",
        x: 745,
        y: 270,
        radius: 28,
        toleranceRadius: 6,
        chargeRate: 1.4,
        decayRate: 0.4,
        requiredTargetAreaIds: ["viaduct-1"],
        label: "RECEIVER NODE"
      }
    ],
    gears: [],
    puzzleRings: [],
    hazards: []
  };
})(window.G1350);
