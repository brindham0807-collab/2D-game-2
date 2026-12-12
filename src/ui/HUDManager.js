window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Formats elapsed seconds as MM:SS for the gameplay timer.
   */
  function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds || 0));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  /**
   * Modular HUD controller managing live telemetry, progress bar, timer,
   * Pause menu, Hint dialog, and Sound toggle button.
   */
  class HUDManager {
    constructor(elements) {
      this.el = elements;
      this.currentHint = "";
    }

    bindActions({
      onPauseToggle,
      onResume,
      onRestart,
      onTargetCycle = null,
      onMainMenu,
      onSoundToggle,
      onHintOpen,
      onHintClose
    }) {
      if (this.el.targetButton && typeof onTargetCycle === "function") {
        this.el.targetButton.addEventListener("click", () => {
          this.el.targetButton.blur();
          onTargetCycle();
        });
      }
      if (this.el.pauseButton) {
        this.el.pauseButton.addEventListener("click", () => {
          this.el.pauseButton.blur();
          onPauseToggle();
        });
      }
      if (this.el.resetButton) {
        this.el.resetButton.addEventListener("click", () => {
          this.el.resetButton.blur();
          onRestart();
        });
      }
      if (this.el.soundButton) {
        this.el.soundButton.addEventListener("click", () => {
          this.el.soundButton.blur();
          onSoundToggle();
        });
      }
      if (this.el.hintButton) {
        this.el.hintButton.addEventListener("click", () => {
          this.el.hintButton.blur();
          onHintOpen();
        });
      }

      // Pause modal actions
      if (this.el.pauseResumeButton) {
        this.el.pauseResumeButton.addEventListener("click", () => onResume());
      }
      if (this.el.pauseRestartButton) {
        this.el.pauseRestartButton.addEventListener("click", () => onRestart());
      }
      if (this.el.pauseMenuButton) {
        this.el.pauseMenuButton.addEventListener("click", () => onMainMenu());
      }

      // Hint modal close
      if (this.el.hintCloseButton) {
        this.el.hintCloseButton.addEventListener("click", () => onHintClose());
      }
    }

    sync(telemetry, totalPlannedLevels, { isPaused = false, soundEnabled = true } = {}) {
      if (!telemetry) return;

      // 1. Level info
      if (this.el.levelValue) {
        this.el.levelValue.textContent = `${telemetry.levelNumber} / ${totalPlannedLevels}`;
      }
      if (this.el.levelName) {
        this.el.levelName.textContent = telemetry.levelName;
      }
      if (this.el.objectiveText) {
        this.el.objectiveText.textContent = telemetry.objective;
      }
      this.currentHint = telemetry.hint;
      if (this.el.hintText && this.el.hintText.textContent !== telemetry.hint) {
        this.el.hintText.textContent = telemetry.hint;
      }

      // 2. Theodolite info
      if (this.el.bearingValue) {
        this.el.bearingValue.textContent = telemetry.bearingText;
        this.el.bearingValue.classList.toggle("is-aligned", telemetry.isAligned);
      }
      if (this.el.rotationDirValue) {
        this.el.rotationDirValue.textContent = `${telemetry.rotationSymbol} ${telemetry.rotationDirection}`;
        this.el.rotationDirValue.classList.toggle("is-active", telemetry.rotationDirection !== "HOLD");
      }
      if (this.el.scopeStateValue) {
        this.el.scopeStateValue.textContent = telemetry.scopeLabel;
        this.el.scopeStateValue.classList.toggle("is-aligned", telemetry.isAligned);
        this.el.scopeStateValue.classList.toggle("is-misaligned", telemetry.scopeMisaligned);
        this.el.scopeStateValue.classList.toggle(
          "is-active",
          telemetry.scopeActivated && !telemetry.isAligned && !telemetry.scopeMisaligned
        );
      }
      if (this.el.alignmentBadge) {
        this.el.alignmentBadge.textContent = telemetry.isAligned ? "ALIGNED" : "UNALIGNED";
        this.el.alignmentBadge.classList.toggle("is-aligned", telemetry.isAligned);
      }

      // 3. Laser info
      if (this.el.laserStatusValue) {
        this.el.laserStatusValue.textContent = telemetry.laserStatus;
        this.el.laserStatusValue.classList.toggle("is-aligned", telemetry.laserStatus === "LOCKED");
        this.el.laserStatusValue.classList.toggle(
          "is-misaligned",
          telemetry.laserStatus === "MISALIGNED" || telemetry.laserStatus === "BLOCKED"
        );
        this.el.laserStatusValue.classList.toggle("is-active", telemetry.laserStatus === "CHARGING");
      }
      if (this.el.receiversValue) {
        this.el.receiversValue.textContent = `${telemetry.activeReceivers} / ${telemetry.totalReceivers}`;
        this.el.receiversValue.classList.toggle(
          "is-aligned",
          telemetry.totalReceivers > 0 && telemetry.activeReceivers === telemetry.totalReceivers
        );
      }
      if (this.el.sequencePill && this.el.sequenceValue) {
        if (telemetry.sequenceTotal > 0) {
          this.el.sequencePill.classList.remove("hidden");
          this.el.sequenceValue.textContent = `${telemetry.sequenceDone} / ${telemetry.sequenceTotal}`;
          this.el.sequenceValue.classList.toggle("is-aligned", telemetry.sequenceDone === telemetry.sequenceTotal);
          this.el.sequenceValue.classList.toggle("is-active", telemetry.sequenceDone > 0 && telemetry.sequenceDone < telemetry.sequenceTotal);
        } else {
          this.el.sequencePill.classList.add("hidden");
        }
      }
      if (this.el.stagePill && this.el.stageValue) {
        if (telemetry.stageTotal > 0) {
          this.el.stagePill.classList.remove("hidden");
          const shownStage = Math.min(telemetry.stageDone + 1, telemetry.stageTotal);
          const allDone = telemetry.stageDone >= telemetry.stageTotal;
          this.el.stageValue.textContent = allDone
            ? `${telemetry.stageTotal} / ${telemetry.stageTotal}`
            : `${shownStage} / ${telemetry.stageTotal}`;
          this.el.stageValue.classList.toggle("is-aligned", allDone);
          this.el.stageValue.classList.toggle("is-active", !allDone && telemetry.stageDone > 0);
        } else {
          this.el.stagePill.classList.add("hidden");
        }
      }

      // 4. Gear info
      if (this.el.gearsValue) {
        this.el.gearsValue.textContent = telemetry.totalGears > 0
          ? `${telemetry.energizedGears} / ${telemetry.totalGears}`
          : "N/A";
        this.el.gearsValue.classList.toggle(
          "is-aligned",
          telemetry.totalGears > 0 && telemetry.energizedGears === telemetry.totalGears
        );
      }
      if (this.el.gearSyncValue) {
        this.el.gearSyncValue.textContent = telemetry.totalGears > 0
          ? `${telemetry.gearSyncLabel} (${telemetry.mechanicalProgressPct}%)`
          : "NONE";
        const fullySynced = telemetry.totalRings > 0
          ? telemetry.alignedRings === telemetry.totalRings
          : (telemetry.gearEngaged && telemetry.mechanicalProgressPct >= 95);
        this.el.gearSyncValue.classList.toggle("is-aligned", telemetry.totalGears > 0 && fullySynced);
        this.el.gearSyncValue.classList.toggle(
          "is-active",
          telemetry.totalGears > 0 && telemetry.gearSyncLabel !== "IDLE" && !fullySynced
        );
      }

      // 4b. Hazard warning info
      if (this.el.hazardStatusValue) {
        const hs = telemetry.hazardStatus || "NONE";
        this.el.hazardStatusValue.textContent = hs;
        this.el.hazardStatusValue.classList.toggle("is-misaligned", hs === "BLOCKED" || hs === "RECOVERING");
        this.el.hazardStatusValue.classList.toggle("is-active", hs === "WARNING" || hs === "SURGE SOON");
        this.el.hazardStatusValue.classList.toggle("is-aligned", hs === "CLEAR");
      }

      if (this.el.scoreValue) {
        this.el.scoreValue.textContent = (telemetry.score || 0).toLocaleString();
        this.el.scoreValue.classList.toggle("is-active", (telemetry.score || 0) > 0);
      }
      if (this.el.mistakesValue) {
        const mCount = telemetry.mistakes || 0;
        this.el.mistakesValue.textContent = String(mCount);
        this.el.mistakesValue.classList.toggle("is-misaligned", mCount > 0);
        this.el.mistakesValue.classList.toggle("is-aligned", mCount === 0);
      }

      // 4c. Mirror/Scope control target button (shown on levels with rotating mirrors)
      if (this.el.targetButton) {
        if (telemetry.hasMirrors) {
          this.el.targetButton.classList.remove("hidden");
          this.el.targetButton.textContent = `Control: ${telemetry.controlTargetLabel}`;
          this.el.targetButton.classList.toggle("is-mirror", telemetry.controlTargetLabel !== "SCOPE");
        } else {
          this.el.targetButton.classList.add("hidden");
        }
      }

      // 4d. Live gameplay feedback banner (collisions, ring sync, mistakes)
      if (this.el.feedbackBanner) {
        const msg = telemetry.feedbackMessage || "";
        if (msg) {
          this.el.feedbackBanner.textContent = msg;
          this.el.feedbackBanner.className = `hud-feedback-banner is-${telemetry.feedbackKind || "info"}`;
        } else {
          this.el.feedbackBanner.textContent = "";
          this.el.feedbackBanner.className = "hud-feedback-banner hidden";
        }
      }

      // 5. Progress bar & objectives
      if (this.el.progressFill) {
        this.el.progressFill.style.width = `${telemetry.progressPct}%`;
        this.el.progressFill.classList.toggle("is-complete", telemetry.progressPct >= 100);
      }
      if (this.el.progressBar) {
        this.el.progressBar.setAttribute("aria-valuenow", String(telemetry.progressPct));
      }
      if (this.el.objectivesSummary) {
        this.el.objectivesSummary.textContent =
          `${telemetry.completedObjectives} / ${telemetry.totalObjectives} Objectives • ${telemetry.remainingObjectives} Remaining (${telemetry.progressPct}%)`;
      }

      // 6. Timer
      if (this.el.timerValue) {
        this.el.timerValue.textContent = formatTime(telemetry.elapsedSeconds);
        this.el.timerValue.classList.toggle("is-paused", isPaused);
      }

      // 7. Buttons
      this.syncSoundButton(soundEnabled);
      this.syncPauseButton(isPaused);
    }

    syncSoundButton(soundEnabled) {
      if (!this.el.soundButton) return;
      this.el.soundButton.textContent = soundEnabled ? "Sound: ON" : "Sound: OFF";
      this.el.soundButton.setAttribute("aria-pressed", String(soundEnabled));
      this.el.soundButton.classList.toggle("is-muted", !soundEnabled);
    }

    syncPauseButton(isPaused) {
      if (!this.el.pauseButton) return;
      this.el.pauseButton.textContent = isPaused ? "Resume" : "Pause";
      this.el.pauseButton.setAttribute("aria-pressed", String(isPaused));
      this.el.pauseButton.classList.toggle("is-paused", isPaused);
    }

    showPauseModal(telemetry) {
      if (!this.el.pauseOverlay) return;
      if (this.el.pauseSectorLabel && telemetry) {
        this.el.pauseSectorLabel.textContent = `${telemetry.levelName} • ${formatTime(telemetry.elapsedSeconds)}`;
      }
      this.el.pauseOverlay.classList.remove("hidden");
    }

    hidePauseModal() {
      if (this.el.pauseOverlay) {
        this.el.pauseOverlay.classList.add("hidden");
      }
    }

    showHintModal(telemetry) {
      if (!this.el.hintOverlay) return;
      if (this.el.hintSectorLabel && telemetry) {
        this.el.hintSectorLabel.textContent = telemetry.levelName;
      }
      if (this.el.hintText && telemetry) {
        this.el.hintText.textContent = telemetry.hint;
      }
      this.el.hintOverlay.classList.remove("hidden");
    }

    hideHintModal() {
      if (this.el.hintOverlay) {
        this.el.hintOverlay.classList.add("hidden");
      }
    }
  }

  ns.HUDManager = HUDManager;
})(window.G1350);
