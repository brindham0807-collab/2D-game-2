window.G1350 = window.G1350 || {};

(function (ns) {
  const { LevelRegistry, Storage } = ns;

  const TRANSITION_MS = 240;

  /**
   * Manages main menu screens (Main, Level Selection, How To Play, Settings),
   * transitions, click-spam guarding, settings persistence, and launching gameplay.
   */
  class MenuManager {
    constructor({ elements, gameManager, audioManager, workshopBackground }) {
      this.el = elements;
      this.gameManager = gameManager;
      this.audio = audioManager;
      this.background = workshopBackground;

      this.currentView = "main"; // "main" | "levels" | "howto" | "settings" | "game"
      this.isTransitioning = false;
      this.settings = Storage.loadSettings();
      this.progress = Storage.loadProgress();
    }

    init() {
      this.audio.updateSettings(this.settings);
      ns.isReducedMotion = Boolean(this.settings.reducedMotion);
      this.syncSettingsUI();
      this.syncVictoryBadge();
      this.renderLevelCards();
      this.bindEvents();
      this.updateFullscreenButton();

      // Show main menu on load without starting gameplay automatically.
      this.el.menuRoot.classList.remove("is-hidden");
      this.el.gameShell.classList.add("is-hidden");
      this.activateScreen("main");
      this.background.start();
    }

    bindEvents() {
      // Main menu navigation buttons
      this.el.btnPlay.addEventListener("click", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
        this.launchLevel(1);
      });

      this.el.btnLevels.addEventListener("click", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
        this.renderLevelCards();
        this.hideResetConfirm();
        this.clearLevelNotice();
        this.navigateTo("levels");
      });

      if (this.el.btnResetProgress) {
        this.el.btnResetProgress.addEventListener("click", () => {
          this.audio.playClick();
          if (this.el.resetConfirmPanel) {
            this.el.resetConfirmPanel.classList.remove("hidden");
          }
        });
      }

      if (this.el.btnResetCancel) {
        this.el.btnResetCancel.addEventListener("click", () => {
          this.audio.playClick();
          this.hideResetConfirm();
        });
      }

      if (this.el.btnResetConfirm) {
        this.el.btnResetConfirm.addEventListener("click", () => {
          this.audio.playClick();
          this.progress = Storage.resetProgress();
          this.hideResetConfirm();
          this.syncVictoryBadge();
          this.renderLevelCards();
          this.showLevelNotice("All saved progress has been reset.");
        });
      }

      this.el.btnHowTo.addEventListener("click", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
        this.navigateTo("howto");
      });

      this.el.btnSettings.addEventListener("click", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
        this.syncSettingsUI();
        this.updateFullscreenButton();
        this.navigateTo("settings");
      });

      // Back buttons on secondary screens
      this.el.backButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.audio.playClick();
          this.navigateTo("main");
        });
      });

      // Settings controls
      this.el.toggleSound.addEventListener("click", () => {
        this.toggleSound();
      });

      if (this.el.masterSlider) {
        this.el.masterSlider.addEventListener("input", () => {
          this.settings.masterVolume = Number(this.el.masterSlider.value) / 100;
          this.commitSettings();
        });
        this.el.masterSlider.addEventListener("change", () => {
          this.audio.unlockAndStartMusic();
          this.audio.playClick();
        });
      }

      this.el.musicSlider.addEventListener("input", () => {
        this.settings.musicVolume = Number(this.el.musicSlider.value) / 100;
        this.commitSettings();
      });

      this.el.sfxSlider.addEventListener("input", () => {
        this.settings.sfxVolume = Number(this.el.sfxSlider.value) / 100;
        this.commitSettings();
      });

      this.el.sfxSlider.addEventListener("change", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
      });

      if (this.el.toggleReducedMotion) {
        this.el.toggleReducedMotion.addEventListener("click", () => {
          this.settings.reducedMotion = !this.settings.reducedMotion;
          this.commitSettings();
          this.audio.unlockAndStartMusic();
          this.audio.playClick();
        });
      }

      this.el.btnFullscreen.addEventListener("click", () => {
        this.audio.unlockAndStartMusic();
        this.audio.playClick();
        this.toggleFullscreen();
      });

      document.addEventListener("fullscreenchange", () => {
        this.updateFullscreenButton();
      });

      // Return to menu from gameplay HUD or overlay
      if (this.el.btnGameMenu) {
        this.el.btnGameMenu.addEventListener("click", () => {
          this.audio.playClick();
          this.returnToMainMenu();
        });
      }

      if (this.el.btnOverlayMenu) {
        this.el.btnOverlayMenu.addEventListener("click", () => {
          this.audio.playClick();
          this.returnToMainMenu();
        });
      }

      // Keyboard Escape support to go back or return to menu
      window.addEventListener("keydown", (event) => {
        if (event.code !== "Escape" || this.isTransitioning) return;
        if (this.currentView === "levels" || this.currentView === "howto" || this.currentView === "settings") {
          event.preventDefault();
          this.audio.playClick();
          this.navigateTo("main");
        }
      });
    }

    navigateTo(targetView) {
      if (this.isTransitioning || this.currentView === targetView) return;
      this.isTransitioning = true;
      this.audio.playMenuNavigate();

      const currentScreen = this.getScreenElement(this.currentView);
      const nextScreen = this.getScreenElement(targetView);

      if (currentScreen) {
        currentScreen.classList.remove("is-active");
      }

      window.setTimeout(() => {
        if (currentScreen) {
          currentScreen.classList.add("is-hidden");
        }
        if (nextScreen) {
          nextScreen.classList.remove("is-hidden");
          // Force reflow so the CSS entry transition plays cleanly.
          void nextScreen.offsetWidth;
          nextScreen.classList.add("is-active");
        }
        this.currentView = targetView;
        this.isTransitioning = false;
      }, TRANSITION_MS);
    }

    launchLevel(levelNumber) {
      if (this.isTransitioning) return;

      if (!LevelRegistry.hasLevel(levelNumber)) {
        this.showLevelNotice(`Sector 0${levelNumber} is unlocked and awaiting Phase 3 forge construction.`);
        return;
      }

      this.isTransitioning = true;
      this.el.menuRoot.classList.add("is-leaving");

      window.setTimeout(() => {
        this.background.stop();
        this.el.menuRoot.classList.add("is-hidden");
        this.el.menuRoot.classList.remove("is-leaving");
        this.el.gameShell.classList.remove("is-hidden");

        this.currentView = "game";
        this.audio.setMusicMood("gameplay");
        this.gameManager.startLevel(levelNumber);
        this.isTransitioning = false;
      }, TRANSITION_MS);
    }

    returnToMainMenu(targetScreen = "main") {
      if (this.isTransitioning || this.currentView !== "game") return;
      this.isTransitioning = true;

      this.gameManager.stopGameplay();
      this.progress = Storage.loadProgress();
      this.syncVictoryBadge();
      this.renderLevelCards();
      this.hideResetConfirm();
      this.clearLevelNotice();

      this.el.gameShell.classList.add("is-hidden");
      this.el.menuRoot.classList.remove("is-hidden");
      this.background.start();
      this.audio.setMusicMood("menu");
      this.activateScreen(targetScreen);
      this.currentView = targetScreen;

      window.setTimeout(() => {
        this.isTransitioning = false;
      }, TRANSITION_MS);
    }

    returnToLevelSelect() {
      this.returnToMainMenu("levels");
    }

    activateScreen(viewName) {
      ["main", "levels", "howto", "settings"].forEach((name) => {
        const el = this.getScreenElement(name);
        if (!el) return;
        if (name === viewName) {
          el.classList.remove("is-hidden");
          el.classList.add("is-active");
        } else {
          el.classList.remove("is-active");
          el.classList.add("is-hidden");
        }
      });
    }

    getScreenElement(name) {
      const map = {
        main: this.el.screenMain,
        levels: this.el.screenLevels,
        howto: this.el.screenHowTo,
        settings: this.el.screenSettings
      };
      return map[name] || null;
    }

    renderLevelCards() {
      this.progress = Storage.loadProgress();
      const summaries = LevelRegistry.getLevelSummaries();
      const grid = this.el.levelGrid;
      grid.innerHTML = "";

      summaries.forEach((meta) => {
        const isCompleted = this.progress.completedLevels.includes(meta.id);
        const isUnlocked = meta.id <= this.progress.highestUnlocked;
        const isImplemented = LevelRegistry.hasLevel(meta.id);

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        card.dataset.levelId = String(meta.id);

        if (isUnlocked) {
          card.classList.add("is-unlocked");
          if (isCompleted) card.classList.add("is-completed");
        } else {
          card.classList.add("is-locked");
          card.disabled = true;
          card.setAttribute("aria-disabled", "true");
        }

        const statusLabel = !isUnlocked
          ? "LOCKED"
          : isCompleted
            ? "CALIBRATED"
            : isImplemented
              ? "UNLOCKED"
              : "AWAITING FORGE";

        const badgeIcon = !isUnlocked ? "&#128274;" : isCompleted ? "&#10003;" : "&#9881;";

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-num">SECTOR 0${meta.id}</span>
            <span class="level-badge">${badgeIcon} ${statusLabel}</span>
          </div>
          <h3 class="level-name">${meta.title}</h3>
          <p class="level-desc">${isUnlocked ? meta.description : `Complete Sector 0${meta.id - 1} to unlock.`}</p>
          ${this.renderCardStatsMarkup(meta.id, isCompleted)}
        `;

        if (isUnlocked) {
          card.addEventListener("click", () => {
            this.audio.unlockAndStartMusic();
            this.audio.playClick();
            this.launchLevel(meta.id);
          });
        }

        grid.appendChild(card);
      });

      this.renderOverallStats();
    }

    /**
     * Formats elapsed seconds as MM:SS for menu summaries.
     * @param {number} totalSeconds
     * @returns {string}
     */
    formatDuration(totalSeconds) {
      const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
      const mins = String(Math.floor(safe / 60)).padStart(2, "0");
      const secs = String(safe % 60).padStart(2, "0");
      return `${mins}:${secs}`;
    }

    /**
     * Returns a compact best-score / rating summary line for completed level cards.
     * @param {number} levelId
     * @param {boolean} isCompleted
     * @returns {string}
     */
    renderCardStatsMarkup(levelId, isCompleted) {
      const stat = this.progress?.levelStats?.[String(levelId)];
      if (!isCompleted || !stat) return "";
      const bestScore = Number.isFinite(stat.bestScore) ? stat.bestScore : (stat.score || 0);
      const bestRating = stat.bestRating || stat.rating || "Bronze";
      const timeText = this.formatDuration(
        Number.isFinite(stat.bestSeconds) ? stat.bestSeconds : (stat.elapsedSeconds || 0)
      );
      return `<p class="level-card-stats">Best: ${bestScore} &bull; ${bestRating} &bull; ${timeText}</p>`;
    }

    /**
     * Hides the Reset Progress confirmation prompt.
     */
    hideResetConfirm() {
      if (this.el.resetConfirmPanel) {
        this.el.resetConfirmPanel.classList.add("hidden");
      }
    }

    /**
     * Updates the Overall Game Statistics panel from current saved progress.
     */
    renderOverallStats() {
      const stats = Storage.computeOverallStats(this.progress);
      if (this.el.statTotalScore) {
        this.el.statTotalScore.textContent = String(stats.totalScore);
      }
      if (this.el.statTotalCompleted) {
        this.el.statTotalCompleted.textContent = `${stats.completedCount} / ${stats.totalLevels} (${stats.completionPct}%)`;
      }
      if (this.el.statTotalTime) {
        this.el.statTotalTime.textContent = this.formatDuration(stats.totalPlayingTime);
      }
      if (this.el.statTotalAttempts) {
        this.el.statTotalAttempts.textContent = String(stats.totalAttempts);
      }
      if (this.el.statTotalMistakes) {
        this.el.statTotalMistakes.textContent = String(stats.totalMistakes);
      }
      if (this.el.statBestLevel) {
        if (stats.bestLevel) {
          const lvlNum = stats.bestLevel.levelNumber;
          const lvlRating = stats.bestLevel.bestRating || stats.bestLevel.rating || "Bronze";
          const lvlScore = Number.isFinite(stats.bestLevel.bestScore)
            ? stats.bestLevel.bestScore
            : (stats.bestLevel.score || 0);
          this.el.statBestLevel.textContent = `Sector 0${lvlNum} — ${lvlRating} (${lvlScore})`;
        } else {
          this.el.statBestLevel.textContent = "None yet";
        }
      }
    }

    showLevelNotice(text) {
      if (!this.el.levelNotice) return;
      this.el.levelNotice.textContent = text;
      this.el.levelNotice.classList.remove("hidden");
    }

    clearLevelNotice() {
      if (!this.el.levelNotice) return;
      this.el.levelNotice.textContent = "";
      this.el.levelNotice.classList.add("hidden");
    }

    toggleSound() {
      this.settings.soundEnabled = !this.settings.soundEnabled;
      this.commitSettings();
      this.audio.unlockAndStartMusic();
      if (this.settings.soundEnabled) {
        this.audio.playClick();
      }
      return this.settings.soundEnabled;
    }

    commitSettings() {
      Storage.saveSettings(this.settings);
      this.audio.updateSettings(this.settings);
      ns.isReducedMotion = Boolean(this.settings.reducedMotion);
      this.syncSettingsUI();
    }

    syncSettingsUI() {
      const enabled = this.settings.soundEnabled;
      this.el.toggleSound.textContent = enabled ? "ON" : "OFF";
      this.el.toggleSound.setAttribute("aria-pressed", String(enabled));
      this.el.toggleSound.classList.toggle("is-on", enabled);

      const masterPct = Math.round((typeof this.settings.masterVolume === "number" ? this.settings.masterVolume : 1) * 100);
      const musicPct = Math.round(this.settings.musicVolume * 100);
      const sfxPct = Math.round(this.settings.sfxVolume * 100);
      if (this.el.masterSlider && this.el.masterValue) {
        this.el.masterSlider.value = String(masterPct);
        this.el.masterValue.textContent = `${masterPct}%`;
      }
      this.el.musicSlider.value = String(musicPct);
      this.el.musicValue.textContent = `${musicPct}%`;
      this.el.sfxSlider.value = String(sfxPct);
      this.el.sfxValue.textContent = `${sfxPct}%`;

      if (this.el.toggleReducedMotion) {
        const rm = Boolean(this.settings.reducedMotion);
        this.el.toggleReducedMotion.textContent = rm ? "ON" : "OFF";
        this.el.toggleReducedMotion.setAttribute("aria-pressed", String(rm));
        this.el.toggleReducedMotion.classList.toggle("is-on", rm);
      }
    }

    updateFullscreenButton() {
      const btn = this.el.btnFullscreen;
      if (!btn) return;
      if (!document.fullscreenEnabled) {
        btn.disabled = true;
        btn.textContent = "UNSUPPORTED";
        return;
      }
      const active = Boolean(document.fullscreenElement);
      btn.textContent = active ? "EXIT FULLSCREEN" : "ENTER FULLSCREEN";
      btn.setAttribute("aria-pressed", String(active));
    }

    toggleFullscreen() {
      if (!document.fullscreenEnabled) return;
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }

    syncVictoryBadge() {
      if (!this.el.victoryBadge) return;
      const done = Boolean(this.progress && this.progress.victoryCompleted);
      this.el.victoryBadge.classList.toggle("hidden", !done);
    }

    handleLevelComplete(levelNumber, stats = null) {
      if (levelNumber === LevelRegistry.TOTAL_PLANNED_LEVELS) {
        this.progress = Storage.markGameVictory(levelNumber, stats);
        this.syncVictoryBadge();
        this.audio.setMusicMood("victory");
        this.audio.playVictoryFanfare();
        return;
      }
      this.progress = Storage.markLevelCompleted(levelNumber, LevelRegistry.TOTAL_PLANNED_LEVELS, stats);
      this.audio.playLevelComplete();
    }

    handleHazardHit() {
      this.audio.playHazardHit();
    }
  }

  ns.MenuManager = MenuManager;
})(window.G1350);
