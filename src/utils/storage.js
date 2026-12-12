window.G1350 = window.G1350 || {};

(function (ns) {
  const SETTINGS_KEY = "g1350_settings_v1";
  const PROGRESS_KEY = "g1350_progress_v1";
  const STAGE_PROGRESS_KEY = "g1350_stage_progress_v1";

  const DEFAULT_SETTINGS = {
    soundEnabled: true,
    masterVolume: 1.0,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    reducedMotion: false
  };

  const DEFAULT_PROGRESS = {
    highestUnlocked: 1,
    completedLevels: [],
    levelStats: {},
    victoryCompleted: false,
    victoryTimestamp: null,
    finalScore: 0
  };

  /**
   * Safe localStorage wrapper for persisting user settings and level progression.
   */
  const Storage = {
    loadSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw);
        return {
          soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
          masterVolume: typeof parsed.masterVolume === "number" ? Math.max(0, Math.min(1, parsed.masterVolume)) : DEFAULT_SETTINGS.masterVolume,
          musicVolume: typeof parsed.musicVolume === "number" ? Math.max(0, Math.min(1, parsed.musicVolume)) : DEFAULT_SETTINGS.musicVolume,
          sfxVolume: typeof parsed.sfxVolume === "number" ? Math.max(0, Math.min(1, parsed.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
          reducedMotion: typeof parsed.reducedMotion === "boolean" ? parsed.reducedMotion : DEFAULT_SETTINGS.reducedMotion
        };
      } catch (_err) {
        return { ...DEFAULT_SETTINGS };
      }
    },

    saveSettings(settings) {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      } catch (_err) {
        // Ignore storage quota/security errors in restricted contexts.
      }
    },

    loadProgress() {
      try {
        const raw = window.localStorage.getItem(PROGRESS_KEY);
        if (!raw) return { ...DEFAULT_PROGRESS };
        const parsed = JSON.parse(raw);
        const completed = Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5)
          : [];
        const highest = typeof parsed.highestUnlocked === "number"
          ? Math.max(1, Math.min(5, Math.floor(parsed.highestUnlocked)))
          : 1;
        const levelStats = parsed.levelStats && typeof parsed.levelStats === "object"
          ? parsed.levelStats
          : {};
        return {
          highestUnlocked: highest,
          completedLevels: completed,
          levelStats,
          victoryCompleted: Boolean(parsed.victoryCompleted),
          victoryTimestamp: parsed.victoryTimestamp || null,
          finalScore: typeof parsed.finalScore === "number" ? parsed.finalScore : 0
        };
      } catch (_err) {
        return { ...DEFAULT_PROGRESS };
      }
    },

    markLevelCompleted(levelNumber, maxLevels = 5, stats = null) {
      const progress = this.loadProgress();
      if (!progress.completedLevels.includes(levelNumber)) {
        progress.completedLevels.push(levelNumber);
        progress.completedLevels.sort((a, b) => a - b);
      }
      if (levelNumber >= progress.highestUnlocked && levelNumber < maxLevels) {
        progress.highestUnlocked = levelNumber + 1;
      }

      if (stats && typeof stats === "object") {
        const key = String(levelNumber);
        const prev = progress.levelStats[key] || {};
        const sec = Math.max(1, Math.round(stats.elapsedSeconds || 0));
        const att = Math.max(1, Number(stats.attempts) || 1);
        progress.levelStats[key] = {
          levelNumber,
          elapsedSeconds: sec,
          bestSeconds: prev.bestSeconds ? Math.min(prev.bestSeconds, sec) : sec,
          attempts: att,
          collisions: Number(stats.collisions) || 0,
          mistakes: Number(stats.mistakes) || 0,
          completed: true
        };
      }

      try {
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      } catch (_err) {
        // Ignore storage errors.
      }
      return progress;
    },

    computeTotalGameSeconds(progress) {
      const p = progress || this.loadProgress();
      let sum = 0;
      for (let id = 1; id <= 5; id += 1) {
        const st = p.levelStats && p.levelStats[String(id)];
        if (st && typeof st.elapsedSeconds === "number") {
          sum += st.elapsedSeconds;
        }
      }
      return sum;
    },

    computeFinalScore(progress) {
      const p = progress || this.loadProgress();
      let score = p.completedLevels.length * 1000;
      for (let id = 1; id <= 5; id += 1) {
        const st = p.levelStats && p.levelStats[String(id)];
        if (st) {
          const speedBonus = Math.max(0, 300 - Math.min(300, st.elapsedSeconds || 0));
          const precisionBonus = Math.max(0, 200 - (st.attempts - 1) * 40 - (st.mistakes || 0) * 25);
          score += speedBonus + precisionBonus;
        }
      }
      return Math.max(0, Math.round(score));
    },

    markGameVictory(levelNumber, finalStats = null) {
      const progress = this.markLevelCompleted(levelNumber, 5, finalStats);
      progress.victoryCompleted = true;
      progress.victoryTimestamp = progress.victoryTimestamp || Date.now();
      progress.finalScore = this.computeFinalScore(progress);
      try {
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
      } catch (_err) {
        // Ignore storage errors.
      }
      return progress;
    },

    loadLevelStageProgress(levelNumber) {
      try {
        const raw = window.localStorage.getItem(STAGE_PROGRESS_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && parsed[String(levelNumber)] ? parsed[String(levelNumber)] : null;
      } catch (_err) {
        return null;
      }
    },

    saveLevelStageProgress(levelNumber, completedStages, totalStages) {
      try {
        const raw = window.localStorage.getItem(STAGE_PROGRESS_KEY);
        const map = raw ? JSON.parse(raw) : {};
        map[String(levelNumber)] = {
          levelNumber,
          completedStages: Math.max(0, Number(completedStages) || 0),
          totalStages: Math.max(0, Number(totalStages) || 0),
          updatedAt: Date.now()
        };
        window.localStorage.setItem(STAGE_PROGRESS_KEY, JSON.stringify(map));
        return map[String(levelNumber)];
      } catch (_err) {
        return null;
      }
    },

    clearLevelStageProgress(levelNumber) {
      try {
        const raw = window.localStorage.getItem(STAGE_PROGRESS_KEY);
        if (!raw) return;
        const map = JSON.parse(raw);
        delete map[String(levelNumber)];
        window.localStorage.setItem(STAGE_PROGRESS_KEY, JSON.stringify(map));
      } catch (_err) {
        // Ignore storage errors.
      }
    }
  };

  ns.Storage = Storage;
})(window.G1350);
