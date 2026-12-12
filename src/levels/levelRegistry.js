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
      title: "Foundry Crossfire",
      description: "Synchronize dual optical gears while weaving through timed thermal fissures.",
      objective: "Align reflected beams across thermal vents to synchronize all forge gears.",
      hint: "Time your beam alignment between vent cycles and use the mirror reflections to energize every receiver node."
    },
    {
      id: 4,
      title: "Slag Conduit",
      description: "Chain multi-bounce reflections around beam-blocking foundry hazards.",
      objective: "Route multiple laser paths around blocking obstacles to activate all receivers.",
      hint: "Check where obstacles intercept the sightline and chain mirror bounces to energize each gear train."
    },
    {
      id: 5,
      title: "Heart of G1350",
      description: "Calibrate the master array beneath the deep furnace to unseal the citadel core.",
      objective: "Synchronize all laser emitters, gear trains, and puzzle rings in the master core.",
      hint: "Align every emitter to its target receiver so interconnected gear ratios lock the master puzzle rings into place."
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
