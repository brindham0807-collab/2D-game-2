window.G1350 = window.G1350 || {};

(function (ns) {
  ns.Levels = ns.Levels || {};

  /**
   * Sector 1: Survey Bench
   * Introduces movement, Theodolite aiming, optical Gear charging, and Thermal Vents.
   */
  ns.Levels[1] = {
    id: 1,
    name: "Sector 01: Survey Bench",
    objective: "Direct the ember beam through the basalt aperture to engage the forge gears.",
    hint: "Aim the Theodolite near 338° through the central wall gap, then press Space (or Interact) to fire the beam until both bronze and iron gears synchronize.",
    bounds: { width: 960, height: 540 },
    playerSpawn: { x: 200, y: 424 },
    operatorMode: true,
    exit: { x: 855, y: 425, radius: 28 },
    walls: [
      { x: 40, y: 40, width: 880, height: 18 },
      { x: 40, y: 482, width: 880, height: 18 },
      { x: 40, y: 58, width: 18, height: 424 },
      { x: 902, y: 58, width: 18, height: 424 },
      { x: 420, y: 58, width: 36, height: 152 },
      { x: 420, y: 315, width: 36, height: 167 }
    ],
    mirrors: [],
    targetAreas: [
      {
        id: "aperture-1",
        x: 438,
        y: 262,
        radius: 50,
        label: "Basalt Aperture"
      }
    ],
    requiredTargetAreaIds: ["aperture-1"],
    theodolites: [
      {
        id: "theo-1",
        name: "Cinder-Hearth Theodolite",
        x: 200,
        y: 370,
        angleDeg: 270,
        minAngleDeg: 265,
        maxAngleDeg: 385,
        targetAnglesDeg: [337.8],
        alignmentToleranceDeg: 2.5,
        rotationSpeedDeg: 90,
        activated: false
      }
    ],
    gears: [
      {
        id: "gear-1",
        x: 740,
        y: 150,
        radius: 26,
        teeth: 10,
        material: "bronze",
        role: "receptor",
        driveDirection: 1,
        driveSpeed: 2.2,
        chargeRate: 1.0
      },
      {
        id: "gear-2",
        x: 808,
        y: 150,
        radius: 39,
        teeth: 15,
        material: "iron",
        role: "driven"
      }
    ],
    hazards: [
      {
        id: "vent-1",
        x: 300,
        y: 230,
        radius: 24,
        cyclePeriod: 0,
        activeRatio: 1
      },
      {
        id: "vent-2",
        x: 615,
        y: 355,
        radius: 26,
        cyclePeriod: 4.0,
        activeRatio: 0.6,
        phaseOffset: 0.5
      }
    ]
  };
})(window.G1350);
