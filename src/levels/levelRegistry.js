window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Central registry for the planned 5-sector campaign.
   * Additional levels (2-5) can be registered here in later phases
   * without altering Level or GameManager.
   */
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
    }
  };

  ns.LevelRegistry = LevelRegistry;
})(window.G1350);
