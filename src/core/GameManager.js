window.G1350 = window.G1350 || {};

(function (ns) {
  const { Level, LevelRegistry } = ns;

  const KEY_BINDINGS = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "rotateLeft",
    KeyA: "rotateLeft",
    ArrowRight: "rotateRight",
    KeyD: "rotateRight",
    KeyQ: "rotateLeft",
    KeyJ: "rotateLeft",
    KeyE: "rotateRight",
    KeyL: "rotateRight"
  };

  /**
   * Coordinates canvas lifecycle, responsive DPI scaling, keyboard/touch input,
   * HUD updates, level loading, and the requestAnimationFrame loop.
   */
  class GameManager {
    constructor({
      canvas,
      hud,
      hudManager = null,
      tutorialManager = null,
      overlay,
      onLevelComplete = null,
      onHazardHit = null,
      onMechanismActivate = null,
      onReceiverActivate = null,
      onGearEngage = null,
      onStageComplete = null,
      onCoreUnstable = null,
      onRotateTick = null,
      onGearSpin = null,
      onGearSync = null,
      onMirrorReflect = null,
      onHazardWarning = null,
      onPuzzleFail = null,
      onCoreActivationStart = null,
      onPauseStateChange = null,
      onVictoryShown = null,
      onPlayAgain = null,
      onSoundToggle = null,
      onReturnToMenu = null,
      onContinueToLevels = null,
      victoryOverlay = null,
      isSoundEnabled = () => true
    }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hud = hud;
      this.hudManager = hudManager;
      this.tutorialManager = tutorialManager;
      this.overlay = overlay;
      this.victoryOverlay = victoryOverlay;
      this.onLevelComplete = onLevelComplete;
      this.onHazardHit = onHazardHit;
      this.onMechanismActivate = onMechanismActivate;
      this.onReceiverActivate = onReceiverActivate;
      this.onGearEngage = onGearEngage;
      this.onStageComplete = onStageComplete;
      this.onCoreUnstable = onCoreUnstable;
      this.onRotateTick = onRotateTick;
      this.onGearSpin = onGearSpin;
      this.onGearSync = onGearSync;
      this.onMirrorReflect = onMirrorReflect;
      this.onHazardWarning = onHazardWarning;
      this.onPuzzleFail = onPuzzleFail;
      this.onCoreActivationStart = onCoreActivationStart;
      this.onPauseStateChange = onPauseStateChange;
      this.onVictoryShown = onVictoryShown;
      this.onPlayAgain = onPlayAgain;
      this.onSoundToggle = onSoundToggle;
      this.onReturnToMenu = onReturnToMenu;
      this.onContinueToLevels = onContinueToLevels;
      this.isSoundEnabled = isSoundEnabled;

      this.logicalWidth = 960;
      this.logicalHeight = 540;
      this.currentLevelNumber = 1;
      this.attempts = 1;
      this.level = null;
      this.isRunning = false;
      this.isPaused = false;
      this.isHintOpen = false;
      this.isPointerAiming = false;

      this.input = {
        up: false,
        down: false,
        left: false,
        right: false,
        rotateLeft: false,
        rotateRight: false
      };

      this.rafId = null;
      this.lastTimestamp = 0;
      this.overlayShownForStatus = null;

      this.handleResize = this.handleResize.bind(this);
      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handleKeyUp = this.handleKeyUp.bind(this);
      this.loop = this.loop.bind(this);
    }

    init(autoStart = false) {
      this.bindEvents();
      this.handleResize();
      if (autoStart) {
        this.startLevel(this.currentLevelNumber);
      }
    }

    startLevel(levelNumber) {
      this.clearInput();
      this.loadLevel(levelNumber);
      this.isRunning = true;
      this.handleResize();
      this.startLoop();
    }

    stopGameplay() {
      this.isRunning = false;
      this.isPaused = false;
      this.isHintOpen = false;
      this.isPointerAiming = false;
      this.clearInput();
      if (this.hudManager) {
        this.hudManager.hidePauseModal();
        this.hudManager.hideHintModal();
      }
      if (this.tutorialManager) {
        this.tutorialManager.reset();
      }
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    pauseGame() {
      if (!this.isRunning || !this.level || this.level.status !== "playing" || this.isPaused) return;
      if (this.tutorialManager && this.tutorialManager.isBlockingGameplay()) return;
      this.isPaused = true;
      this.isHintOpen = false;
      this.isPointerAiming = false;
      this.clearInput();
      if (this.hudManager) {
        this.hudManager.hideHintModal();
        this.hudManager.showPauseModal(this.level.getHudTelemetry());
      }
      if (typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(true);
      }
      this.syncHud();
    }

    resumeGame() {
      if (!this.isPaused && !this.isHintOpen) return;
      this.isPaused = false;
      this.isHintOpen = false;
      this.lastTimestamp = performance.now();
      if (this.hudManager) {
        this.hudManager.hidePauseModal();
        this.hudManager.hideHintModal();
      }
      if (typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(false);
      }
      this.syncHud();
    }

    togglePause() {
      if (this.isHintOpen) {
        this.closeHint();
        return;
      }
      if (this.isPaused) {
        this.resumeGame();
      } else {
        this.pauseGame();
      }
    }

    openHint() {
      if (!this.isRunning || !this.level || this.level.status !== "playing") return;
      if (this.tutorialManager && this.tutorialManager.isBlockingGameplay()) return;
      this.isHintOpen = true;
      this.isPointerAiming = false;
      this.clearInput();
      if (this.hudManager) {
        this.hudManager.hidePauseModal();
        this.hudManager.showHintModal(this.level.getHudTelemetry());
      }
      if (typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(true);
      }
      this.syncHud();
    }

    closeHint() {
      if (!this.isHintOpen) return;
      this.isHintOpen = false;
      this.lastTimestamp = performance.now();
      if (this.hudManager) {
        this.hudManager.hideHintModal();
        if (this.isPaused) {
          this.hudManager.showPauseModal(this.level ? this.level.getHudTelemetry() : null);
        }
      }
      if (!this.isPaused && typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(false);
      }
      this.syncHud();
    }

    clearInput() {
      Object.keys(this.input).forEach((key) => {
        this.input[key] = false;
      });
    }

    loadLevel(levelNumber) {
      const config = LevelRegistry.getLevelConfig(levelNumber);
      if (!config) return;

      const wasSuspended = this.isPaused || this.isHintOpen;
      this.currentLevelNumber = levelNumber;
      this.attempts = 1;
      this.logicalWidth = config.bounds.width;
      this.logicalHeight = config.bounds.height;
      this.isPaused = false;
      this.isHintOpen = false;
      if (wasSuspended && typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(false);
      }
      this.level = new Level(config, {
        onReceiverActivate: (receiver) => {
          if (typeof this.onReceiverActivate === "function") {
            this.onReceiverActivate(receiver);
          }
        },
        onGearEngage: (edge) => {
          if (typeof this.onGearEngage === "function") {
            this.onGearEngage(edge);
          }
        },
        onStageComplete: (stage, stageIndex) => {
          if (typeof this.onStageComplete === "function") {
            this.onStageComplete(stage, stageIndex);
          }
        },
        onCoreUnstable: (stage) => {
          if (typeof this.onCoreUnstable === "function") {
            this.onCoreUnstable(stage);
          }
        },
        onRotateTick: () => {
          if (typeof this.onRotateTick === "function") this.onRotateTick();
        },
        onGearSpin: () => {
          if (typeof this.onGearSpin === "function") this.onGearSpin();
        },
        onGearSync: () => {
          if (typeof this.onGearSync === "function") this.onGearSync();
        },
        onMirrorReflect: (mirror) => {
          if (typeof this.onMirrorReflect === "function") this.onMirrorReflect(mirror);
        },
        onHazardWarning: (hazard) => {
          if (typeof this.onHazardWarning === "function") this.onHazardWarning(hazard);
        },
        onPuzzleFail: () => {
          if (typeof this.onPuzzleFail === "function") this.onPuzzleFail();
        },
        onCoreActivationStart: () => {
          if (typeof this.onCoreActivationStart === "function") this.onCoreActivationStart();
        }
      });
      this.overlayShownForStatus = null;
      this.hideOverlay();
      if (this.hudManager) {
        this.hudManager.hidePauseModal();
        this.hudManager.hideHintModal();
      }
      if (this.tutorialManager) {
        this.tutorialManager.startForLevel(config);
      }
      this.syncHud();
    }

    resetCurrentLevel() {
      if (!this.level) return;
      const wasSuspended = this.isPaused || this.isHintOpen;
      this.attempts += 1;
      this.isPaused = false;
      this.isHintOpen = false;
      this.clearInput();
      if (wasSuspended && typeof this.onPauseStateChange === "function") {
        this.onPauseStateChange(false);
      }
      this.level.reset();
      this.overlayShownForStatus = null;
      this.hideOverlay();
      if (this.hudManager) {
        this.hudManager.hidePauseModal();
        this.hudManager.hideHintModal();
      }
      if (this.tutorialManager && this.tutorialManager.phase === "intro") {
        this.tutorialManager.beginSteps(this.level);
      }
      this.lastTimestamp = performance.now();
      this.syncHud();
    }

    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("keydown", this.handleKeyDown);
      window.addEventListener("keyup", this.handleKeyUp);
      window.addEventListener("blur", () => {
        this.clearInput();
        this.isPointerAiming = false;
      });
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            this.clearInput();
            this.isPointerAiming = false;
          } else {
            this.lastTimestamp = performance.now();
          }
        });
      }

      if (this.hudManager) {
        this.hudManager.bindActions({
          onPauseToggle: () => this.togglePause(),
          onResume: () => this.resumeGame(),
          onRestart: () => this.resetCurrentLevel(),
          onTargetCycle: () => {
            if (!this.level || this.isPaused || this.isHintOpen) return;
            this.level.cycleControlTarget();
            this.syncHud();
          },
          onMainMenu: () => {
            if (typeof this.onReturnToMenu === "function") {
              this.onReturnToMenu();
            }
          },
          onSoundToggle: () => {
            if (typeof this.onSoundToggle === "function") {
              this.onSoundToggle();
            }
            this.syncHud();
          },
          onHintOpen: () => {
            if (this.isHintOpen) this.closeHint();
            else this.openHint();
          },
          onHintClose: () => this.closeHint()
        });
      } else if (this.hud.resetButton) {
        this.hud.resetButton.addEventListener("click", () => {
          this.resetCurrentLevel();
        });
      }

      if (this.overlay.continueButton) {
        this.overlay.continueButton.addEventListener("click", () => {
          const next = this.currentLevelNumber + 1;
          if (LevelRegistry.hasLevel(next)) {
            this.loadLevel(next);
            return;
          }
          if (typeof this.onContinueToLevels === "function") {
            this.onContinueToLevels();
          }
        });
      }

      this.overlay.actionButton.addEventListener("click", () => {
        this.resetCurrentLevel();
      });

      if (this.victoryOverlay) {
        if (this.victoryOverlay.playAgainButton) {
          this.victoryOverlay.playAgainButton.addEventListener("click", () => {
            this.hideOverlay();
            if (typeof this.onPlayAgain === "function") {
              this.onPlayAgain();
            }
            this.startLevel(1);
          });
        }
        if (this.victoryOverlay.resultsButton && this.victoryOverlay.resultsPanel) {
          this.victoryOverlay.resultsButton.addEventListener("click", () => {
            const isHidden = this.victoryOverlay.resultsPanel.classList.toggle("hidden");
            this.victoryOverlay.resultsButton.textContent = isHidden ? "View Level Results" : "Hide Level Results";
          });
        }
        if (this.victoryOverlay.menuButton) {
          this.victoryOverlay.menuButton.addEventListener("click", () => {
            this.hideOverlay();
            if (typeof this.onReturnToMenu === "function") {
              this.onReturnToMenu();
            }
          });
        }
      }

      if (this.tutorialManager) {
        this.tutorialManager.bindEvents({
          onIntroContinue: () => {
            this.lastTimestamp = performance.now();
            this.tutorialManager.captureStepBaseline(this.level);
          },
          onSkip: () => {
            this.lastTimestamp = performance.now();
          },
          onFinish: () => {
            this.lastTimestamp = performance.now();
          }
        });
      }

      this.bindTouchButtons();
      this.bindCanvasPointerAim();
    }

    bindCanvasPointerAim() {
      const getCoords = (event) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {
          x: (event.clientX - rect.left) * (this.logicalWidth / rect.width),
          y: (event.clientY - rect.top) * (this.logicalHeight / rect.height)
        };
      };

      const aimTowardEvent = (event, isDragging = false) => {
        if (!this.isRunning || this.isPaused || this.isHintOpen || (this.tutorialManager && this.tutorialManager.isBlockingGameplay()) || !this.level || this.level.status !== "playing") return;
        const pt = getCoords(event);
        if (!pt) return;
        this.level.aimActiveTheodolite(pt.x, pt.y, isDragging);
      };

      this.canvas.addEventListener("pointerdown", (e) => {
        if (!this.isRunning || this.isPaused || this.isHintOpen || !this.level || this.level.status !== "playing") return;
        const pt = getCoords(e);
        if (pt && this.level.selectControlTarget(pt.x, pt.y)) {
          this.isPointerAiming = true;
          this.syncHud();
          return;
        }
        this.isPointerAiming = true;
        aimTowardEvent(e, true);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        // Desktop mouse movement aims scope smoothly on hover; touch or mirror dragging aims while pressed.
        if (this.isPointerAiming) {
          aimTowardEvent(e, true);
        } else if (e.pointerType === "mouse") {
          aimTowardEvent(e, false);
        }
      });

      window.addEventListener("pointerup", () => {
        this.isPointerAiming = false;
      });
    }

    activateMechanism() {
      if (!this.isRunning || this.isPaused || this.isHintOpen || (this.tutorialManager && this.tutorialManager.isBlockingGameplay()) || !this.level || this.level.status !== "playing") return;
      const result = this.level.activateActiveTheodolite();
      if (result && typeof this.onMechanismActivate === "function") {
        this.onMechanismActivate(result);
      }
      this.syncHud();
    }

    bindTouchButtons() {
      const buttons = document.querySelectorAll(".touch-btn[data-action]");
      buttons.forEach((btn) => {
        const action = btn.dataset.action;
        if (action === "interact") {
          btn.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            btn.classList.add("is-pressed");
            this.activateMechanism();
          });
          const clearPress = () => btn.classList.remove("is-pressed");
          btn.addEventListener("pointerup", clearPress);
          btn.addEventListener("pointerleave", clearPress);
          btn.addEventListener("pointercancel", clearPress);
          return;
        }

        const setPressed = (pressed, event) => {
          if (event) event.preventDefault();
          if (action in this.input) {
            this.input[action] = pressed;
          }
          btn.classList.toggle("is-pressed", pressed);
        };

        btn.addEventListener("pointerdown", (e) => setPressed(true, e));
        btn.addEventListener("pointerup", (e) => setPressed(false, e));
        btn.addEventListener("pointerleave", () => setPressed(false));
        btn.addEventListener("pointercancel", () => setPressed(false));
      });
    }

    handleKeyDown(event) {
      if (!this.isRunning) return;

      if (event.code === "Escape" || event.code === "KeyP") {
        if (this.level && this.level.status === "playing") {
          event.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (event.code === "KeyH") {
        if (this.level && this.level.status === "playing") {
          event.preventDefault();
          if (this.isHintOpen) this.closeHint();
          else this.openHint();
        }
        return;
      }

      if (event.code === "KeyR") {
        event.preventDefault();
        this.resetCurrentLevel();
        return;
      }

      if (this.isPaused || this.isHintOpen || (this.tutorialManager && this.tutorialManager.isBlockingGameplay())) return;

      if ((event.code === "Enter" || event.code === "Space") && this.level && this.level.status !== "playing") {
        event.preventDefault();
        this.overlay.actionButton.click();
        return;
      }

      if (event.code === "Tab" || event.code === "KeyM") {
        if (this.level && this.level.status === "playing" && this.level.mirrors.length > 0) {
          event.preventDefault();
          this.level.cycleControlTarget();
          this.syncHud();
        }
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          this.activateMechanism();
        }
        return;
      }

      const action = KEY_BINDINGS[event.code];
      if (action) {
        event.preventDefault();
        this.input[action] = true;
      }
    }

    handleKeyUp(event) {
      const action = KEY_BINDINGS[event.code];
      if (action) {
        this.input[action] = false;
      }
    }

    handleResize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.logicalWidth * dpr);
      this.canvas.height = Math.round(this.logicalHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    startLoop() {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
      this.lastTimestamp = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    loop(timestamp) {
      if (!this.isRunning) return;
      if (typeof document !== "undefined" && document.hidden) {
        this.lastTimestamp = timestamp;
        this.rafId = requestAnimationFrame(this.loop);
        return;
      }
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(rawDt, 0.05);

      if (this.level) {
        const tutorialBlocking = Boolean(this.tutorialManager && this.tutorialManager.isBlockingGameplay());
        if (!this.isPaused && !this.isHintOpen && !tutorialBlocking) {
          this.level.update(dt, this.input);
          if (this.tutorialManager) {
            this.tutorialManager.update(this.level);
          }
        }
        this.level.render(this.ctx);
        if (this.tutorialManager) {
          this.tutorialManager.renderCanvasHighlights(this.ctx, this.level, this.level.elapsedTime);
        }
        this.syncHud();
        this.syncOverlay();
      }

      this.rafId = requestAnimationFrame(this.loop);
    }

    syncHud() {
      if (!this.level) return;

      if (this.hudManager) {
        const telemetry = this.level.getHudTelemetry();
        this.hudManager.sync(telemetry, LevelRegistry.TOTAL_PLANNED_LEVELS, {
          isPaused: this.isPaused || this.isHintOpen,
          soundEnabled: this.isSoundEnabled()
        });
        return;
      }

      this.hud.levelValue.textContent = `${this.currentLevelNumber} / ${LevelRegistry.TOTAL_PLANNED_LEVELS}`;
      this.hud.gearsValue.textContent = `${this.level.getEnergizedGearCount()} / ${this.level.gears.length}`;
      this.hud.bearingValue.textContent = this.level.getActiveBearingText();

      const scope = this.level.getActiveScopeStatus();
      this.hud.bearingValue.classList.toggle("is-aligned", scope.aligned);
      if (this.hud.scopeStateValue) {
        this.hud.scopeStateValue.textContent = scope.label;
        this.hud.scopeStateValue.classList.toggle("is-aligned", scope.aligned);
        this.hud.scopeStateValue.classList.toggle("is-misaligned", Boolean(scope.misaligned));
        this.hud.scopeStateValue.classList.toggle("is-active", scope.activated && !scope.aligned && !scope.misaligned);
      }
    }

    syncOverlay() {
      if (!this.level) return;
      const { status } = this.level;
      if (status === "playing" || status === this.overlayShownForStatus) return;

      this.overlayShownForStatus = status;

      if (status === "hazard_hit") {
        if (typeof this.onHazardHit === "function") {
          this.onHazardHit();
        }
        if (this.overlay.statsRow) {
          this.overlay.statsRow.classList.add("hidden");
        }
        if (this.overlay.continueButton) {
          this.overlay.continueButton.classList.add("hidden");
        }
        this.overlay.kicker.textContent = "THERMAL CONTACT";
        this.overlay.title.textContent = "Surveyor Singed";
        this.overlay.message.textContent = "Avoid active thermal vents while aligning the Theodolite and moving to the exit.";
        this.overlay.actionButton.textContent = "Retry Sector";
        this.overlay.root.classList.remove("hidden");
        return;
      }

      if (status === "complete") {
        if (this.tutorialManager) {
          this.tutorialManager.finish();
        }
        const { score, rating, parSeconds } = this.level.finalizeScore(this.attempts);
        const stageTotal = this.level.stages.length > 0 ? this.level.stages.length : 1;
        const stagesDone = this.level.stages.length > 0 ? this.level.currentStageIndex : 1;
        const levelStats = {
          elapsedSeconds: this.level.elapsedTime || 0,
          attempts: this.attempts || 1,
          collisions: this.level.collisionCount || 0,
          mistakes: this.level.getTotalMistakes(),
          laserMisalignments: this.level.laserMisalignmentCount || 0,
          gearSyncMistakes: this.level.gearSyncMistakeCount || 0,
          failedStages: this.level.failedStageCount || 0,
          stagesCompleted: stagesDone,
          stagesTotal: stageTotal,
          score,
          rating,
          parSeconds
        };
        if (typeof this.onLevelComplete === "function") {
          this.onLevelComplete(this.currentLevelNumber, levelStats);
        }

        const isFinalVictory = Boolean(
          this.victoryOverlay && this.victoryOverlay.root
          && (this.level.config.finalVictoryOnComplete || this.currentLevelNumber === LevelRegistry.TOTAL_PLANNED_LEVELS)
        );
        if (isFinalVictory) {
          this.showVictoryOverlay();
          return;
        }

        const safeSeconds = Math.max(0, Math.floor(this.level.elapsedTime || 0));
        const timeStr = `${String(Math.floor(safeSeconds / 60)).padStart(2, "0")}:${String(safeSeconds % 60).padStart(2, "0")}`;

        const isFinalSector = this.currentLevelNumber === LevelRegistry.TOTAL_PLANNED_LEVELS;
        this.overlay.kicker.textContent = isFinalSector
          ? "FINAL SECTOR COMPLETE — EMBER CORE AWAKENED!"
          : "LEVEL COMPLETED!";
        this.overlay.title.textContent = this.level.name;
        this.overlay.message.textContent = this.level.config.completionMessage
          ? this.level.config.completionMessage
          : "Energy connection established! The next sector is now unlocked.";

        if (this.overlay.completionScoreValue) {
          this.overlay.completionScoreValue.textContent = score.toLocaleString();
        }
        if (this.overlay.completionRatingValue) {
          this.overlay.completionRatingValue.textContent = rating;
          this.overlay.completionRatingValue.className = `completion-stat-value rating-${rating}`;
        }
        if (this.overlay.completionTimeValue) {
          this.overlay.completionTimeValue.textContent = timeStr;
        }
        if (this.overlay.completionAttemptsValue) {
          this.overlay.completionAttemptsValue.textContent = String(this.attempts);
        }
        if (this.overlay.completionMistakesValue) {
          this.overlay.completionMistakesValue.textContent = String(levelStats.mistakes);
        }
        if (this.overlay.completionStagesValue) {
          this.overlay.completionStagesValue.textContent = `${stagesDone} / ${stageTotal}`;
        }
        if (this.overlay.statsRow) {
          this.overlay.statsRow.classList.remove("hidden");
        }
        if (this.overlay.continueButton) {
          this.overlay.continueButton.classList.remove("hidden");
          this.overlay.continueButton.textContent = isFinalSector ? "Sector Select" : "Continue";
        }
        this.overlay.actionButton.textContent = "Replay Level";
        this.overlay.root.classList.remove("hidden");
      }
    }

    showVictoryOverlay() {
      if (!this.victoryOverlay || !this.victoryOverlay.root) return;
      this.overlay.root.classList.add("hidden");

      const progress = ns.Storage ? ns.Storage.loadProgress() : { completedLevels: [5], levelStats: {}, finalScore: 0 };
      const totalSec = ns.Storage ? ns.Storage.computeTotalGameSeconds(progress) : Math.floor(this.level.elapsedTime || 0);
      const totalTimeStr = `${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
      const score = progress.finalScore || (ns.Storage ? ns.Storage.computeFinalScore(progress) : 0);

      if (this.victoryOverlay.totalTimeValue) {
        this.victoryOverlay.totalTimeValue.textContent = totalTimeStr;
      }
      if (this.victoryOverlay.completedLevelsValue) {
        this.victoryOverlay.completedLevelsValue.textContent = `${progress.completedLevels.length} / ${LevelRegistry.TOTAL_PLANNED_LEVELS}`;
      }
      if (this.victoryOverlay.finalScoreValue) {
        this.victoryOverlay.finalScoreValue.textContent = score.toLocaleString();
      }
      if (this.victoryOverlay.resultsPanel) {
        this.victoryOverlay.resultsPanel.classList.add("hidden");
      }
      if (this.victoryOverlay.resultsButton) {
        this.victoryOverlay.resultsButton.textContent = "View Level Results";
      }
      if (this.victoryOverlay.resultsList) {
        const summaries = LevelRegistry.getLevelSummaries();
        this.victoryOverlay.resultsList.innerHTML = summaries.map((meta) => {
          const st = progress.levelStats && progress.levelStats[String(meta.id)];
          const isDone = progress.completedLevels.includes(meta.id);
          const sec = st && typeof st.elapsedSeconds === "number" ? st.elapsedSeconds : null;
          const timeLabel = sec !== null
            ? `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`
            : "--:--";
          const att = st && st.attempts ? `${st.attempts} att` : (isDone ? "Done" : "Pending");
          const scorePart = st && Number.isFinite(st.bestScore) ? `${st.bestScore} pts &bull; ` : "";
          const ratingPart = st && st.bestRating ? `${st.bestRating} &bull; ` : "";
          return `<div class="victory-result-row"><span>Sector 0${meta.id}: ${meta.title}</span><span class="victory-result-meta">${scorePart}${ratingPart}${timeLabel} &bull; ${att}</span></div>`;
        }).join("");
      }

      this.victoryOverlay.root.classList.remove("hidden");
      if (typeof this.onVictoryShown === "function") {
        this.onVictoryShown();
      }
    }

    hideOverlay() {
      this.overlay.root.classList.add("hidden");
      if (this.victoryOverlay && this.victoryOverlay.root) {
        this.victoryOverlay.root.classList.add("hidden");
      }
    }
  }

  ns.GameManager = GameManager;
})(window.G1350);
