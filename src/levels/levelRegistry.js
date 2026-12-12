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
      title: "Survey Bench",
      description: "Align the brass Theodolite through the basalt aperture and energize the first receptor gear."
    },
    {
      id: 2,
      title: "Crucible Mirror",
      description: "Redirect the ember beam across angled brass reflectors past twin steam vents."
    },
    {
      id: 3,
      title: "Foundry Crossfire",
      description: "Synchronize dual optical gears while weaving through timed thermal fissures."
    },
    {
      id: 4,
      title: "Slag Conduit",
      description: "Chain multi-bounce reflections around beam-blocking foundry hazards."
    },
    {
      id: 5,
      title: "Heart of G1350",
      description: "Calibrate the master array beneath the deep furnace to unseal the citadel core."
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
