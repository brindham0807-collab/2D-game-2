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
      description: "Align the brass Theodolite through the basalt aperture and energize the first receptor gear.",
      objective: "Direct the ember beam through the basalt aperture to engage the forge gears.",
      hint: "Aim the Theodolite near 338° through the central wall gap, then press Space (or Interact) to fire the beam until both bronze and iron gears synchronize."
    },
    {
      id: 2,
      title: "Crucible Mirror",
      description: "Redirect the ember beam across angled brass reflectors past twin steam vents.",
      objective: "Reflect the ember laser off angled mirrors to power the coupled gears.",
      hint: "Angle the Theodolite toward the brass reflector so the bounced beam hits the receptor gear and drives the coupled gear train."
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
