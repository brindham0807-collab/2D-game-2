window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Central registry for the planned 5-sector campaign.
   * Additional levels (2-5) can be registered here in later phases
   * without altering Level or GameManager.
   */
  const LEVEL_SUMMARIES = [
    {
      id: 1,
      title: "The First Alignment",
      description: "Establish a straight ember laser connection from the starting node to the receiving node across the chasm.",
      objective: "Align the Theodolite and connect the starting energy node to the receiving energy node across the chasm.",
      hint: "Rotate the Theodolite clockwise toward 000° along the straight viaduct across the chasm, then press Space (or Interact) to activate the laser into the receiving node."
    },
    {
      id: 2,
      title: "The Moving Ashes",
      description: "Synchronize coupled gears and puzzle rings while timing your ember beam past moving dying charcoal drafts.",
      objective: "Power the coupled gears to synchronize both puzzle rings, then align the laser past moving charcoal drafts to activate the main receiver.",
      hint: "First aim upward-right (~337°) at the bronze Drive Gear between Draft 1's sweeps until both Puzzle Rings lock into alignment. Then aim downward-right (~004°) past Draft 2 to charge the main Forge Receiver."
    },
    {
      id: 3,
      title: "The Mirror Foundry",
      description: "Rotate brass mirrors to bounce ember beams across moving platforms and activate three energy receivers.",
      objective: "Rotate the optical mirrors and time moving platforms to power all three energy receivers and coupled gears.",
      hint: "Click a Mirror (or press Tab / Control button) to rotate it with A/D or touch controls. Power Gear Drive (325°), bounce through M1 (~351°) -> M2 (~338°) to reach Receiver 2, then rotate M2 (~023°) -> M3 (~045°) to hit Receiver 3 on the moving platform."
    },
    {
      id: 4,
      title: "The Furnace of Trials",
      description: "Synchronize multiple gear trains, rotating gates, and dual laser paths around the blazing central furnace.",
      objective: "Synchronize both gear trains & puzzle rings, time rotating platforms and charcoal drafts, and converge dual laser paths on all receivers.",
      hint: "Power Gear Train A (NW, ~313°) & align M1 (~045°) when North Gate opens. Power Gear Train B (SW, ~047°) to steer South Emitter, set M2 (~337°) & M3 (~004°), then fire Theodolite (~343°) past Draft 3 while South Gate opens."
    },
    {
      id: 5,
      title: "The Ember Core",
      description: "Master every clockwork gear train, rotating gate, optical mirror, and charcoal hazard to awaken the central Ember Core.",
      objective: "Complete all four Ember Core stages: Awaken the Gears, Align the Mirrors, Survive the Embers, and Awaken the Ember Core.",
      hint: "Fire the dual-emitter Central Theodolite at 180° & 090° to synchronize all 3 Gear Rings (and turn M3), align M1 & M2 (~111°), set M4 (~045°) to charge both Condensers at ~221°, then converge M5 (~118°) & M6 (~062°) with both Wing Lances onto The Ember Core!"
    }
  ];

  const LevelRegistry = {
    TOTAL_PLANNED_LEVELS: 5,

    hasLevel(levelNumber) {
      return Boolean(ns.Levels && ns.Levels[levelNumber]);
    },

    getLevelConfig(levelNumber) {
      if (!this.hasLevel(levelNumber)) {
        return null;
      }
      return ns.Levels[levelNumber];
    },

    getImplementedCount() {
      return ns.Levels ? Object.keys(ns.Levels).length : 0;
    },

    getLevelSummaries() {
      return LEVEL_SUMMARIES.slice();
    }
  };

  ns.LevelRegistry = LevelRegistry;
})(window.G1350);
