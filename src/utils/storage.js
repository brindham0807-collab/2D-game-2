window.G1350 = window.G1350 || {};

(function (ns) {
  const SETTINGS_KEY = "g1350_settings_v1";
  const PROGRESS_KEY = "g1350_progress_v1";
  const STAGE_PROGRESS_KEY = "g1350_stage_progress_v1";

  const RATING_ORDER = { Bronze: 1, Silver: 2, Gold: 3, Perfect: 4 };

  const DEFAULT_SETTINGS = {
    soundEnabled: true,
    masterVolume: 1.0,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    reducedMotion: false
  };

  function createDefaultProgress() {
    return {
      highestUnlocked: 1,
      completedLevels: [],
      levelStats: {},
      victoryCompleted: false,
      victoryTimestamp: null,
      finalScore: 0
    };
  }

  /**
   * Computes deterministic performance rating from actual gameplay metrics.
   */
  function computePerformanceRating({ mistakes = 0, attempts = 1, elapsedSeconds = 0, parSeconds = 90 } = {}) {
    const safeMistakes = Math.max(0, Number(mistakes) || 0);
    const safeAttempts = Math.max(1, Number(attempts) || 1);
    const safeSec = Math.max(0, Number(elapsedSeconds) || 0);
    const par = Math.max(20, Number(parSeconds) || 90);

    if (safeMistakes === 0 && safeAttempts === 1 && safeSec <= par) {
      return "Perfect";
    }
    if (safeMistakes <= 1 && safeAttempts <= 2 && safeSec <= par * 1.4) {
      return "Gold";
    }
    if (safeMistakes <= 3 && safeAttempts <= 3 && safeSec <= par * 2.1) {
      return "Silver";
    }
    return "Bronze";
  }

  function sanitizeLevelStat(entry, id) {
    if (!entry || typeof entry !== "object") return null;
    const sec = Number.isFinite(entry.elapsedSeconds) && entry.elapsedSeconds >= 0 ? Math.round(entry.elapsedSeconds) : 0;
    const bestSec = Number.isFinite(entry.bestSeconds) && entry.bestSeconds >= 0 ? Math.round(entry.bestSeconds) : sec;
    const score = Number.isFinite(entry.score) && entry.score >= 0 ? Math.round(entry.score) : 0;
    const bestScore = Number.isFinite(entry.bestScore) && entry.bestScore >= 0 ? Math.round(entry.bestScore) : score;
    const rating = RATING_ORDER[entry.rating] ? entry.rating : "Bronze";
    const bestRating = RATING_ORDER[entry.bestRating] ? entry.bestRating : rating;

    return {
      levelNumber: id,
      elapsedSeconds: sec,
      bestSeconds: bestSec,
      attempts: Math.max(1, Math.floor(Number(entry.attempts) || 1)),
      mistakes: Math.max(0, Math.floor(Number(entry.mistakes) || 0)),
      laserMisalignments: Math.max(0, Math.floor(Number(entry.laserMisalignments) || 0)),
      gearSyncMistakes: Math.max(0, Math.floor(Number(entry.gearSyncMistakes) || 0)),
      failedStages: Math.max(0, Math.floor(Number(entry.failedStages) || 0)),
      stagesCompleted: Math.max(0, Math.floor(Number(entry.stagesCompleted) || 1)),
      stagesTotal: Math.max(1, Math.floor(Number(entry.stagesTotal) || 1)),
      score,
      bestScore,
      rating,
      bestRating,
      completed: Boolean(entry.completed)
    };
  }

  /**
   * Safe localStorage wrapper for persisting user settings, scores, ratings, and progression.
   */
  const Storage = {
    computePerformanceRating,

    loadSettings() {
      try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return { ...DEFAULT_SETTINGS };
        return {
          soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
          masterVolume: Number.isFinite(parsed.masterVolume) ? Math.max(0, Math.min(1, parsed.masterVolume)) : DEFAULT_SETTINGS.masterVolume,
          musicVolume: Number.isFinite(parsed.musicVolume) ? Math.max(0, Math.min(1, parsed.musicVolume)) : DEFAULT_SETTINGS.musicVolume,
          sfxVolume: Number.isFinite(parsed.sfxVolume) ? Math.max(0, Math.min(1, parsed.sfxVolume)) : DEFAULT_SETTINGS.sfxVolume,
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
        // Ignore storage errors.
      }
    },

    loadProgress() {
      try {
        const raw = window.localStorage.getItem(PROGRESS_KEY);
        if (!raw) return createDefaultProgress();
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return createDefaultProgress();

        const rawCompleted = Array.isArray(parsed.completedLevels)
          ? parsed.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5)
          : [];
        const completed = Array.from(new Set(rawCompleted)).sort((a, b) => a - b);

        const maxCompUnlock = completed.length > 0 ? Math.min(5, Math.max(...completed) + 1) : 1;
        const rawHighest = Number.isFinite(parsed.highestUnlocked)
          ? Math.max(1, Math.min(5, Math.floor(parsed.highestUnlocked)))
          : 1;
        const highest = Math.max(rawHighest, maxCompUnlock);

        const rawStats = parsed.levelStats && typeof parsed.levelStats === "object" ? parsed.levelStats : {};
        const levelStats = {};
        for (let id = 1; id <= 5; id += 1) {
          const clean = sanitizeLevelStat(rawStats[String(id)], id);
          if (clean) levelStats[String(id)] = clean;
        }

        return {
          highestUnlocked: highest,
          completedLevels: completed,
          levelStats,
          victoryCompleted: Boolean(parsed.victoryCompleted && completed.includes(5)),
          victoryTimestamp: parsed.victoryTimestamp || null,
          finalScore: Number.isFinite(parsed.finalScore) && parsed.finalScore >= 0 ? Math.round(parsed.finalScore) : 0
        };
      } catch (_err) {
        return createDefaultProgress();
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
        const prev = progress.levelStats[key] || null;
        const sec = Math.max(1, Math.round(stats.elapsedSeconds || 0));
        const att = Math.max(1, Math.floor(Number(stats.attempts) || 1));
        const mistakes = Math.max(0, Math.floor(Number(stats.mistakes) || 0));
        const parSec = Number(stats.parSeconds) || 90;
        const score = Number.isFinite(stats.score) && stats.score > 0
          ? Math.round(stats.score)
          : Math.max(250, 1000 + Math.max(0, parSec - sec) * 5 - mistakes * 40);
        const rating = stats.rating && RATING_ORDER[stats.rating]
          ? stats.rating
          : computePerformanceRating({ mistakes, attempts: att, elapsedSeconds: sec, parSeconds: parSec });

        const prevBestRating = prev && prev.bestRating ? prev.bestRating : "Bronze";
        const bestRating = prev && RATING_ORDER[prevBestRating] > RATING_ORDER[rating]
          ? prevBestRating
          : rating;

        progress.levelStats[key] = {
          levelNumber,
          elapsedSeconds: sec,
          bestSeconds: prev && prev.bestSeconds ? Math.min(prev.bestSeconds, sec) : sec,
          attempts: att,
          mistakes,
          laserMisalignments: Math.max(0, Math.floor(Number(stats.laserMisalignments) || 0)),
          gearSyncMistakes: Math.max(0, Math.floor(Number(stats.gearSyncMistakes) || 0)),
          failedStages: Math.max(0, Math.floor(Number(stats.failedStages) || 0)),
          stagesCompleted: Math.max(1, Math.floor(Number(stats.stagesCompleted) || 1)),
          stagesTotal: Math.max(1, Math.floor(Number(stats.stagesTotal) || 1)),
          score,
          bestScore: prev && prev.bestScore ? Math.max(prev.bestScore, score) : score,
          rating,
          bestRating,
          completed: true
        };
      }

      progress.finalScore = this.computeFinalScore(progress);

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
      let score = 0;
      for (let id = 1; id <= 5; id += 1) {
        const st = p.levelStats && p.levelStats[String(id)];
        if (st && typeof st.bestScore === "number" && st.bestScore > 0) {
          score += st.bestScore;
        } else if (p.completedLevels.includes(id)) {
          score += 1000;
        }
      }
      return Math.max(0, Math.round(score));
    },

    computeOverallStats(progress) {
      const p = progress || this.loadProgress();
      const totalLevels = 5;
      const completedCount = p.completedLevels.length;
      const completionPct = Math.round((completedCount / totalLevels) * 100);
      let totalPlayingTime = 0;
      let totalAttempts = 0;
      let totalMistakes = 0;
      let totalScore = 0;
      let bestLevel = null;

      for (let id = 1; id <= totalLevels; id += 1) {
        const st = p.levelStats && p.levelStats[String(id)];
        if (st) {
          totalPlayingTime += st.elapsedSeconds || 0;
          totalAttempts += st.attempts || 0;
          totalMistakes += st.mistakes || 0;
          totalScore += st.bestScore || 0;
          if (!bestLevel || (st.bestScore || 0) > (bestLevel.bestScore || 0)) {
            bestLevel = st;
          }
        } else if (p.completedLevels.includes(id)) {
          totalScore += 1000;
        }
      }

      return {
        totalScore,
        completedCount,
        totalLevels,
        completionPct,
        totalPlayingTime,
        totalAttempts,
        totalMistakes,
        bestLevel,
        victoryCompleted: Boolean(p.victoryCompleted)
      };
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

    resetProgress() {
      const fresh = createDefaultProgress();
      try {
        window.localStorage.removeItem(PROGRESS_KEY);
        window.localStorage.removeItem(STAGE_PROGRESS_KEY);
      } catch (_err) {
        // Ignore storage errors.
      }
      return fresh;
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
