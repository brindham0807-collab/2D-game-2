window.G1350 = window.G1350 || {};

(function (ns) {
  const { Level, LevelRegistry } = ns;

  const KEY_BINDINGS = {
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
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
    constructor({ canvas, hud, overlay }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.hud = hud;
      this.overlay = overlay;

      this.logicalWidth = 960;
      this.logicalHeight = 540;
      this.currentLevelNumber = 1;
      this.level = null;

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

    init() {
      this.loadLevel(this.currentLevelNumber);
      this.bindEvents();
      this.handleResize();
      this.startLoop();
    }

    loadLevel(levelNumber) {
      const config = LevelRegistry.getLevelConfig(levelNumber);
      if (!config) return;

      this.currentLevelNumber = levelNumber;
      this.logicalWidth = config.bounds.width;
      this.logicalHeight = config.bounds.height;
      this.level = new Level(config);
      this.overlayShownForStatus = null;
      this.hideOverlay();
      this.syncHud();
    }

    resetCurrentLevel() {
      if (!this.level) return;
      this.level.reset();
      this.overlayShownForStatus = null;
      this.hideOverlay();
      this.syncHud();
    }

    bindEvents() {
      window.addEventListener("resize", this.handleResize);
      window.addEventListener("keydown", this.handleKeyDown);
      window.addEventListener("keyup", this.handleKeyUp);

      this.hud.resetButton.addEventListener("click", () => {
        this.resetCurrentLevel();
      });

      this.overlay.actionButton.addEventListener("click", () => {
        if (this.level && this.level.status === "complete") {
          const next = this.currentLevelNumber + 1;
          if (LevelRegistry.hasLevel(next)) {
            this.loadLevel(next);
            return;
          }
        }
        this.resetCurrentLevel();
      });

      this.bindTouchButtons();
    }

    bindTouchButtons() {
      const buttons = document.querySelectorAll(".touch-btn[data-action]");
      buttons.forEach((btn) => {
        const action = btn.dataset.action;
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
      if (event.code === "KeyR") {
        event.preventDefault();
        this.resetCurrentLevel();
        return;
      }

      if ((event.code === "Enter" || event.code === "Space") && this.level && this.level.status !== "playing") {
        event.preventDefault();
        this.overlay.actionButton.click();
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
      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(rawDt, 0.05);

      if (this.level) {
        this.level.update(dt, this.input);
        this.level.render(this.ctx);
        this.syncHud();
        this.syncOverlay();
      }

      this.rafId = requestAnimationFrame(this.loop);
    }

    syncHud() {
      if (!this.level) return;

      this.hud.levelValue.textContent = `${this.currentLevelNumber} / ${LevelRegistry.TOTAL_PLANNED_LEVELS}`;
      this.hud.gearsValue.textContent = `${this.level.getEnergizedGearCount()} / ${this.level.gears.length}`;
      this.hud.bearingValue.textContent = this.level.getActiveBearingText();
    }

    syncOverlay() {
      if (!this.level) return;
      const { status } = this.level;
      if (status === "playing" || status === this.overlayShownForStatus) return;

      this.overlayShownForStatus = status;

      if (status === "hazard_hit") {
        this.overlay.kicker.textContent = "THERMAL CONTACT";
        this.overlay.title.textContent = "Surveyor Singed";
        this.overlay.message.textContent = "Avoid active thermal vents while aligning the Theodolite and moving to the exit.";
        this.overlay.actionButton.textContent = "Retry Sector";
        this.overlay.root.classList.remove("hidden");
        return;
      }

      if (status === "complete") {
        const hasNext = LevelRegistry.hasLevel(this.currentLevelNumber + 1);
        this.overlay.kicker.textContent = "SECTOR CALIBRATED";
        this.overlay.title.textContent = `${this.level.name} Clear`;
        this.overlay.message.textContent = hasNext
          ? "Optical gear energized and exit hatch reached."
          : "Sector 01 complete. Architecture is ready for Sectors 02–05 in upcoming phases.";
        this.overlay.actionButton.textContent = hasNext ? "Next Sector" : "Replay Sector";
        this.overlay.root.classList.remove("hidden");
      }
    }

    hideOverlay() {
      this.overlay.root.classList.add("hidden");
    }
  }

  ns.GameManager = GameManager;
})(window.G1350);
