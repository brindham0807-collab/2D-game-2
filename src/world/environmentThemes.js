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
      title: "Mirror Foundry",
      palette: {
        cavernTop: "#08090d",
        cavernBottom: "#171110",
        floorBase: "#161a22",
        floorAccent: "#202733",
        stoneFill: "#272d3a",
        stoneRim: "#526075",
        bronzeTrim: "#c28b45",
        chasmGlow: "rgba(255, 134, 48, 0.38)"
      },
      chasms: [
        { x: 410, y: 58, width: 140, height: 424 }
      ],
      walkways: [
        { x: 400, y: 120, width: 160, height: 68, orientation: "horizontal" },
        { x: 400, y: 350, width: 160, height: 68, orientation: "horizontal" }
      ],
      platforms: [],
      furnaces: [
        { x: 480, y: 58, width: 128, height: 40, orientation: "top" }
      ],
      props: [
        { type: "toolRack", x: 88, y: 120 },
        { type: "workbench", x: 830, y: 452 }
      ],
      bgGears: [
        { x: 480, y: 270, radius: 74, teeth: 16, speed: 0.2 }
      ],
      pipes: [
        { points: [[80, 20], [880, 20]] }
      ],
      chains: [
        { x: 410, y1: 0, y2: 75 },
        { x: 550, y1: 0, y2: 75 }
      ]
    },

    4: {
      id: 4,
      title: "Large Furnace Room",
      palette: {
        cavernTop: "#090708",
        cavernBottom: "#221008",
        floorBase: "#1a181d",
        floorAccent: "#26232a",
        stoneFill: "#2e2930",
        stoneRim: "#63555e",
        bronzeTrim: "#cc883d",
        chasmGlow: "rgba(255, 102, 24, 0.48)"
      },
      chasms: [
        { x: 240, y: 58, width: 480, height: 424 }
      ],
      walkways: [
        { x: 230, y: 230, width: 140, height: 80, orientation: "horizontal" },
        { x: 590, y: 230, width: 140, height: 80, orientation: "horizontal" }
      ],
      platforms: [
        { x: 370, y: 160, width: 220, height: 220, label: "FORGE DECK" }
      ],
      furnaces: [
        { x: 480, y: 58, width: 150, height: 44, orientation: "top" }
      ],
      props: [
        { type: "anvil", x: 480, y: 270 }
      ],
      bgGears: [
        { x: 300, y: 140, radius: 60, teeth: 12, speed: 0.25 },
        { x: 660, y: 390, radius: 68, teeth: 14, speed: -0.22 }
      ],
      pipes: [
        { points: [[120, 22], [840, 22]] }
      ],
      chains: [
        { x: 360, y1: 0, y2: 78 },
        { x: 600, y1: 0, y2: 78 }
      ]
    },

    5: {
      id: 5,
      title: "Grand Ember Core Chamber",
      palette: {
        cavernTop: "#070609",
        cavernBottom: "#261108",
        floorBase: "#17151b",
        floorAccent: "#252029",
        stoneFill: "#2c2633",
        stoneRim: "#6c5969",
        bronzeTrim: "#e09f45",
        chasmGlow: "rgba(255, 138, 42, 0.55)"
      },
      chasms: [
        { x: 180, y: 58, width: 600, height: 424 }
      ],
      walkways: [
        { x: 170, y: 235, width: 180, height: 70, orientation: "horizontal" },
        { x: 610, y: 235, width: 180, height: 70, orientation: "horizontal" },
        { x: 445, y: 58, width: 70, height: 140, orientation: "vertical" },
        { x: 445, y: 342, width: 70, height: 140, orientation: "vertical" }
      ],
      platforms: [
        { x: 350, y: 170, width: 260, height: 200, label: "EMBER CORE" }
      ],
      furnaces: [
        { x: 290, y: 58, width: 118, height: 42, orientation: "top" },
        { x: 670, y: 58, width: 118, height: 42, orientation: "top" }
      ],
      props: [
        { type: "anvil", x: 110, y: 135 },
        { type: "trough", x: 850, y: 135 }
      ],
      bgGears: [
        { x: 480, y: 270, radius: 130, teeth: 20, speed: 0.14 },
        { x: 260, y: 150, radius: 58, teeth: 12, speed: -0.26 },
        { x: 700, y: 390, radius: 58, teeth: 12, speed: 0.26 }
      ],
      pipes: [
        { points: [[80, 18], [880, 18]] },
        { points: [[80, 522], [880, 522]] }
      ],
      chains: [
        { x: 220, y1: 0, y2: 75 },
        { x: 480, y1: 0, y2: 75 },
        { x: 740, y1: 0, y2: 75 }
      ]
    }
  };

  ns.EnvironmentThemes = EnvironmentThemes;
})(window.G1350);
