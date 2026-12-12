window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Blueprints for the 5 underground blacksmith workshop environments.
   * Defines layered visual props, chasms, metallic walkways, furnaces,
   * background mechanical gears, pipes, and lighting palettes per sector.
   */
  const EnvironmentThemes = {
    1: {
      id: 1,
      title: "Introductory Blacksmith Bellows Room",
      palette: {
        cavernTop: "#09080b",
        cavernBottom: "#160e0a",
        floorBase: "#181920",
        floorAccent: "#22242d",
        stoneFill: "#2a2b35",
        stoneRim: "#545666",
        bronzeTrim: "#a87438",
        chasmGlow: "rgba(255, 108, 34, 0.36)"
      },
      chasms: [
        { x: 380, y: 58, width: 200, height: 424 }
      ],
      walkways: [
        { x: 372, y: 242, width: 216, height: 56, orientation: "horizontal", isViaduct: true }
      ],
      platforms: [
        { x: 118, y: 200, width: 174, height: 140, label: "START PLATFORM" },
        { x: 675, y: 200, width: 140, height: 140, label: "RECEIVER PLATFORM" }
      ],
      furnaces: [
        { x: 185, y: 58, width: 120, height: 42, orientation: "top" }
      ],
      props: [
        { type: "bellows", x: 100, y: 122 },
        { type: "trough", x: 280, y: 102 },
        { type: "anvil", x: 108, y: 428 },
        { type: "workbench", x: 745, y: 440 }
      ],
      bgGears: [
        { x: 480, y: 142, radius: 56, teeth: 12, speed: 0.22 },
        { x: 480, y: 398, radius: 62, teeth: 14, speed: -0.18 },
        { x: 26, y: 140, radius: 48, teeth: 10, speed: 0.16 },
        { x: 936, y: 280, radius: 58, teeth: 12, speed: -0.18 }
      ],
      pipes: [
        { points: [[185, 58], [185, 18], [520, 18], [520, 58]] },
        { points: [[640, 58], [640, 22], [935, 22], [935, 220]] },
        { points: [[60, 500], [60, 522], [380, 522]] },
        { points: [[580, 522], [890, 522], [890, 500]] }
      ],
      chains: [
        { x: 356, y1: 0, y2: 76 },
        { x: 604, y1: 0, y2: 76 },
        { x: 860, y1: 0, y2: 70 }
      ]
    },

    2: {
      id: 2,
      title: "Complex Forge — The Moving Ashes",
      palette: {
        cavernTop: "#0a080a",
        cavernBottom: "#1d1009",
        floorBase: "#19191f",
        floorAccent: "#24242d",
        stoneFill: "#2c2b34",
        stoneRim: "#5c5968",
        bronzeTrim: "#b57b3a",
        chasmGlow: "rgba(255, 96, 28, 0.44)"
      },
      chasms: [
        { x: 280, y: 58, width: 410, height: 424 }
      ],
      walkways: [
        { x: 272, y: 244, width: 426, height: 56, orientation: "horizontal", isViaduct: true }
      ],
      platforms: [
        { x: 74, y: 204, width: 170, height: 136, label: "EMITTER DECK" },
        { x: 368, y: 105, width: 236, height: 130, label: "GEAR TRAIN" },
        { x: 716, y: 256, width: 136, height: 136, label: "RECEIVER DECK" }
      ],
      furnaces: [
        { x: 165, y: 58, width: 112, height: 42, orientation: "top" },
        { x: 805, y: 58, width: 112, height: 42, orientation: "top" }
      ],
      props: [
        { type: "bellows", x: 92, y: 122 },
        { type: "anvil", x: 114, y: 422 },
        { type: "trough", x: 842, y: 145 },
        { type: "workbench", x: 785, y: 440 }
      ],
      bgGears: [
        { x: 360, y: 360, radius: 58, teeth: 12, speed: 0.24 },
        { x: 560, y: 370, radius: 66, teeth: 14, speed: -0.22 },
        { x: 470, y: 125, radius: 44, teeth: 10, speed: 0.18 }
      ],
      pipes: [
        { points: [[165, 58], [165, 20], [805, 20], [805, 58]] },
        { points: [[70, 500], [70, 522], [280, 522]] },
        { points: [[690, 522], [890, 522], [890, 500]] }
      ],
      chains: [
        { x: 265, y1: 0, y2: 72 },
        { x: 705, y1: 0, y2: 72 }
      ]
    },

    3: {
      id: 3,
      title: "The Mirror Foundry",
      palette: {
        cavernTop: "#08090d",
        cavernBottom: "#1b100b",
        floorBase: "#161922",
        floorAccent: "#202532",
        stoneFill: "#272c38",
        stoneRim: "#545f74",
        bronzeTrim: "#c88d42",
        chasmGlow: "rgba(255, 128, 38, 0.44)"
      },
      chasms: [
        { x: 255, y: 58, width: 495, height: 424 }
      ],
      walkways: [
        { x: 245, y: 244, width: 315, height: 52, orientation: "horizontal" }
      ],
      platforms: [
        { x: 64, y: 205, width: 146, height: 130, label: "EMITTER DECK" },
        { x: 345, y: 74, width: 200, height: 92, label: "GEAR TRAIN" },
        { x: 365, y: 350, width: 90, height: 90, label: "MIRROR 1" },
        { x: 600, y: 115, width: 90, height: 90, label: "MIRROR 2" },
        { x: 600, y: 350, width: 90, height: 90, label: "MIRROR 3" },
        { x: 780, y: 115, width: 90, height: 90, label: "RECEIVER 2" }
      ],
      furnaces: [
        { x: 145, y: 58, width: 118, height: 40, orientation: "top" },
        { x: 825, y: 58, width: 110, height: 40, orientation: "top" }
      ],
      props: [
        { type: "bellows", x: 86, y: 120 },
        { type: "anvil", x: 110, y: 420 },
        { type: "toolRack", x: 78, y: 348 },
        { type: "trough", x: 850, y: 242 }
      ],
      bgGears: [
        { x: 340, y: 270, radius: 66, teeth: 14, speed: 0.2 },
        { x: 485, y: 268, radius: 74, teeth: 16, speed: -0.18 },
        { x: 665, y: 270, radius: 62, teeth: 14, speed: 0.22 },
        { x: 938, y: 280, radius: 54, teeth: 12, speed: -0.16 }
      ],
      pipes: [
        { points: [[145, 58], [145, 20], [825, 20], [825, 58]] },
        { points: [[70, 500], [70, 522], [255, 522]] },
        { points: [[750, 522], [890, 522], [890, 500]] }
      ],
      chains: [
        { x: 275, y1: 0, y2: 75 },
        { x: 573, y1: 0, y2: 75 },
        { x: 745, y1: 0, y2: 75 }
      ]
    },

    4: {
      id: 4,
      title: "The Furnace of Trials",
      emberCount: 58,
      smokeCount: 22,
      palette: {
        cavernTop: "#090708",
        cavernBottom: "#251008",
        floorBase: "#18161c",
        floorAccent: "#242029",
        stoneFill: "#2e2830",
        stoneRim: "#6b5862",
        bronzeTrim: "#d28b3e",
        chasmGlow: "rgba(255, 92, 24, 0.56)"
      },
      chasms: [
        { x: 222, y: 58, width: 680, height: 424 }
      ],
      walkways: [
        { x: 210, y: 244, width: 120, height: 52, orientation: "horizontal" },
        { x: 604, y: 244, width: 196, height: 52, orientation: "horizontal" }
      ],
      platforms: [
        { x: 64, y: 205, width: 146, height: 130, label: "SURVEYOR DECK" },
        { x: 274, y: 74, width: 184, height: 82, label: "GEAR TRAIN A" },
        { x: 274, y: 384, width: 184, height: 86, label: "GEAR TRAIN B" },
        { x: 436, y: 142, width: 88, height: 64, label: "MIRROR BRIDGE" },
        { x: 416, y: 206, width: 128, height: 128, label: "CENTRAL HEARTH" },
        { x: 604, y: 74, width: 64, height: 64, label: "NORTH EMITTER" },
        { x: 778, y: 74, width: 96, height: 184, label: "UPPER CRUCIBLE" },
        { x: 604, y: 402, width: 64, height: 64, label: "SOUTH EMITTER" },
        { x: 704, y: 398, width: 72, height: 70, label: "SOUTH MIRROR" },
        { x: 790, y: 294, width: 92, height: 84, label: "HEART RELAY" }
      ],
      furnaces: [
        { x: 480, y: 270, width: 100, height: 100, orientation: "center" },
        { x: 145, y: 58, width: 112, height: 38, orientation: "top" },
        { x: 830, y: 58, width: 104, height: 38, orientation: "top" }
      ],
      props: [
        { type: "bellows", x: 88, y: 122 },
        { type: "anvil", x: 108, y: 418 },
        { type: "toolRack", x: 78, y: 348 },
        { type: "trough", x: 846, y: 440 }
      ],
      bgGears: [
        { x: 318, y: 268, radius: 68, teeth: 14, speed: 0.25 },
        { x: 480, y: 270, radius: 96, teeth: 18, speed: -0.15 },
        { x: 660, y: 175, radius: 60, teeth: 12, speed: 0.22 },
        { x: 660, y: 365, radius: 66, teeth: 14, speed: -0.2 }
      ],
      pipes: [
        { points: [[145, 58], [145, 18], [830, 18], [830, 58]] },
        { points: [[70, 500], [70, 522], [222, 522]] },
        { points: [[690, 522], [890, 522], [890, 500]] }
      ],
      chains: [
        { x: 256, y1: 0, y2: 75 },
        { x: 595, y1: 0, y2: 78 },
        { x: 760, y1: 0, y2: 75 }
      ]
    },

    5: {
      id: 5,
      title: "The Ember Core",
      emberCount: 72,
      smokeCount: 28,
      palette: {
        cavernTop: "#060509",
        cavernBottom: "#2a1108",
        floorBase: "#16141b",
        floorAccent: "#241f2a",
        stoneFill: "#2c2533",
        stoneRim: "#756072",
        bronzeTrim: "#e6a648",
        chasmGlow: "rgba(255, 118, 36, 0.62)"
      },
      chasms: [
        { x: 196, y: 58, width: 568, height: 424, hasLava: true }
      ],
      walkways: [
        { x: 186, y: 244, width: 224, height: 52, orientation: "horizontal" },
        { x: 550, y: 244, width: 224, height: 52, orientation: "horizontal" },
        { x: 454, y: 120, width: 52, height: 96, orientation: "vertical" },
        { x: 454, y: 324, width: 52, height: 108, orientation: "vertical" }
      ],
      platforms: [
        { x: 104, y: 122, width: 92, height: 184, label: "WEST GEARS" },
        { x: 106, y: 318, width: 88, height: 162, label: "SW CONDENSER" },
        { x: 764, y: 234, width: 96, height: 182, label: "EAST GEARS" },
        { x: 766, y: 66, width: 92, height: 168, label: "NE CONDENSER" },
        { x: 446, y: 344, width: 126, height: 74, label: "SOUTH DRIVE" },
        { x: 244, y: 66, width: 72, height: 62, label: "NW MIRROR" },
        { x: 644, y: 412, width: 72, height: 62, label: "SE MIRROR" },
        { x: 358, y: 116, width: 244, height: 60, label: "CROWN MIRRORS" },
        { x: 88, y: 64, width: 114, height: 60, label: "OVERFLOW TRAIN" },
        { x: 740, y: 420, width: 70, height: 58, label: "DEFLECTOR BAY" },
        { x: 714, y: 180, width: 56, height: 58, label: "HARMONIC RELAY" },
        { x: 406, y: 196, width: 148, height: 148, label: "EMBER CORE DAIS" }
      ],
      furnaces: [
        { x: 480, y: 270, width: 128, height: 128, orientation: "ember_core" },
        { x: 120, y: 58, width: 96, height: 36, orientation: "top" },
        { x: 840, y: 482, width: 96, height: 18, orientation: "top" }
      ],
      props: [
        { type: "bellows", x: 86, y: 215 },
        { type: "anvil", x: 88, y: 428 },
        { type: "trough", x: 874, y: 145 },
        { type: "toolRack", x: 882, y: 342 }
      ],
      bgGears: [
        { x: 480, y: 270, radius: 136, teeth: 22, speed: 0.14 },
        { x: 295, y: 190, radius: 64, teeth: 14, speed: -0.26 },
        { x: 665, y: 350, radius: 64, teeth: 14, speed: 0.26 },
        { x: 330, y: 365, radius: 52, teeth: 12, speed: 0.22 },
        { x: 630, y: 175, radius: 52, teeth: 12, speed: -0.22 }
      ],
      pipes: [
        { points: [[80, 18], [880, 18]] },
        { points: [[80, 522], [880, 522]] },
        { points: [[18, 90], [18, 450]] },
        { points: [[942, 90], [942, 450]] }
      ],
      chains: [
        { x: 220, y1: 0, y2: 75 },
        { x: 390, y1: 0, y2: 75 },
        { x: 570, y1: 0, y2: 75 },
        { x: 740, y1: 0, y2: 75 }
      ]
    }
  };

  ns.EnvironmentThemes = EnvironmentThemes;
})(window.G1350);
