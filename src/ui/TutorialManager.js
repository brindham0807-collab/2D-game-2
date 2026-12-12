window.G1350 = window.G1350 || {};

(function (ns) {
  const { Geometry } = ns;

  const LEVEL1_STEPS = [
    {
      step: 1,
      highlight: "theodolite",
      text: "Use the theodolite to aim your laser.",
      actionHint: "This brass scope aims your ember beam. Click Next or adjust your aim."
    },
    {
      step: 2,
      highlight: "controls",
      text: "Rotate the scope left or right to change its direction.",
      actionHint: "Use A/D, Arrow keys, Mouse, or Rotate buttons."
    },
    {
      step: 3,
      highlight: "laser",
      text: "Direct the laser toward the energy receiver.",
      actionHint: "Press Space (or Interact) to fire the laser across the chasm."
    },
    {
      step: 4,
      highlight: "receiver",
      text: "Align the laser with the receiver to transfer energy.",
      actionHint: "Hold the beam straight at 000° on the right platform."
    },
    {
      step: 5,
      highlight: "connection",
      text: "Excellent! You are ready to activate the first energy connection.",
      actionHint: "Let the receiver charge to 100% to complete the alignment!"
    }
  ];

  /**
   * Manages Level 1's introductory briefing, 5-step interactive tutorial,
   * real-gameplay event detection, and canvas highlight overlays.
   */
  class TutorialManager {
    constructor(elements) {
      this.el = elements;
      this.phase = "idle"; // "idle" | "intro" | "steps" | "done"
      this.stepIndex = 0;
      this.stepCompleted = LEVEL1_STEPS.map(() => false);
      this.stepStartAngle = null;
      this.currentLevel = null;
      this.onIntroContinue = null;
      this.onSkip = null;
      this.onFinish = null;
    }

    bindEvents({ onIntroContinue = null, onSkip = null, onFinish = null } = {}) {
      this.onIntroContinue = onIntroContinue;
      this.onSkip = onSkip;
      this.onFinish = onFinish;

      if (this.el.introContinueBtn) {
        this.el.introContinueBtn.addEventListener("click", () => {
          this.beginSteps();
          if (typeof this.onIntroContinue === "function") this.onIntroContinue();
        });
      }

      if (this.el.introSkipBtn) {
        this.el.introSkipBtn.addEventListener("click", () => {
          this.skip();
          if (typeof this.onSkip === "function") this.onSkip();
        });
      }

      if (this.el.prevBtn) {
        this.el.prevBtn.addEventListener("click", () => this.prevStep());
      }

      if (this.el.nextBtn) {
        this.el.nextBtn.addEventListener("click", () => {
          if (this.stepIndex >= LEVEL1_STEPS.length - 1) {
            this.finish();
          } else {
            this.nextStep();
          }
        });
      }

      if (this.el.skipBtn) {
        this.el.skipBtn.addEventListener("click", () => {
          this.skip();
          if (typeof this.onSkip === "function") this.onSkip();
        });
      }
    }

    reset() {
      this.phase = "idle";
      this.stepIndex = 0;
      this.stepCompleted = LEVEL1_STEPS.map(() => false);
      this.stepStartAngle = null;
      this.currentLevel = null;
      this.hideAll();
    }

    startForLevel(levelConfig) {
      this.reset();
      if (!levelConfig || levelConfig.id !== 1) {
        return false;
      }
      this.phase = "intro";
      if (this.el.introTitle) {
        this.el.introTitle.textContent = levelConfig.name || "The First Alignment";
      }
      if (this.el.introOverlay) {
        this.el.introOverlay.classList.remove("hidden");
      }
      return true;
    }

    isBlockingGameplay() {
      return this.phase === "intro";
    }

    beginSteps(level = null) {
      this.phase = "steps";
      this.stepIndex = 0;
      this.stepCompleted = LEVEL1_STEPS.map(() => false);
      this.captureStepBaseline(level);
      if (this.el.introOverlay) {
        this.el.introOverlay.classList.add("hidden");
      }
      this.syncStepUI();
      if (this.el.banner) {
        this.el.banner.classList.remove("hidden");
      }
    }

    captureStepBaseline(level) {
      if (level) this.currentLevel = level;
      const targetLevel = level || this.currentLevel;
      const theo = targetLevel && targetLevel.theodolites ? targetLevel.theodolites[0] : null;
      this.stepStartAngle = theo ? theo.angle : null;
    }

    nextStep(level = null) {
      if (this.phase !== "steps") return;
      if (this.stepIndex < LEVEL1_STEPS.length - 1) {
        this.stepIndex += 1;
        this.captureStepBaseline(level);
        this.syncStepUI();
      }
    }

    prevStep(level = null) {
      if (this.phase !== "steps") return;
      if (this.stepIndex > 0) {
        this.stepIndex -= 1;
        this.captureStepBaseline(level);
        this.syncStepUI();
      }
    }

    skip() {
      this.phase = "done";
      this.hideAll();
    }

    finish() {
      this.phase = "done";
      this.hideAll();
      if (typeof this.onFinish === "function") {
        this.onFinish();
      }
    }

    hideAll() {
      if (this.el.introOverlay) this.el.introOverlay.classList.add("hidden");
      if (this.el.banner) this.el.banner.classList.add("hidden");
      if (this.el.controlsBar) this.el.controlsBar.classList.remove("tutorial-controls-highlight");
    }

    /**
     * Connects tutorial progression to actual gameplay events.
     */
    update(level) {
      if (level) this.currentLevel = level;
      if (this.phase !== "steps" || !level) return;

      if (level.status !== "playing") {
        this.finish();
        return;
      }

      const theo = level.theodolites && level.theodolites[0];
      const receiver = level.receivers && level.receivers[0];
      if (!theo) return;

      if (this.stepStartAngle === null) {
        this.stepStartAngle = theo.angle;
      }

      const angleDelta = Math.abs(theo.angle - this.stepStartAngle);
      let newlyCompleted = false;

      if (this.stepIndex === 0 && !this.stepCompleted[0]) {
        if (angleDelta > 0.02 || theo.isActivated) {
          this.stepCompleted[0] = true;
          newlyCompleted = true;
        }
      } else if (this.stepIndex === 1 && !this.stepCompleted[1]) {
        if (angleDelta >= 0.08) {
          this.stepCompleted[1] = true;
          newlyCompleted = true;
        }
      } else if (this.stepIndex === 2 && !this.stepCompleted[2]) {
        const aimedRightward = Math.abs(Geometry.shortestAngleDiff(theo.angle, 0)) < 0.45;
        if (theo.isActivated && aimedRightward) {
          this.stepCompleted[2] = true;
          newlyCompleted = true;
        }
      } else if (this.stepIndex === 3 && !this.stepCompleted[3]) {
        if ((theo.isAligned && theo.isActivated) || (receiver && (receiver.charge > 0.25 || receiver.isActive))) {
          this.stepCompleted[3] = true;
          newlyCompleted = true;
        }
      } else if (this.stepIndex === 4 && !this.stepCompleted[4]) {
        if (receiver && receiver.isActive) {
          this.stepCompleted[4] = true;
          newlyCompleted = true;
        }
      }

      if (newlyCompleted) {
        this.syncStepUI();
      }
    }

    syncStepUI() {
      const def = LEVEL1_STEPS[this.stepIndex];
      if (!def) return;
      const done = this.stepCompleted[this.stepIndex];

      if (this.el.stepBadge) {
        this.el.stepBadge.textContent = `STEP ${def.step} / ${LEVEL1_STEPS.length}`;
      }
      if (this.el.stepText) {
        this.el.stepText.textContent = def.text;
      }
      if (this.el.stepHint) {
        this.el.stepHint.textContent = done ? "✓ Completed! Press Next to continue." : def.actionHint;
        this.el.stepHint.classList.toggle("is-done", done);
      }
      if (this.el.prevBtn) {
        this.el.prevBtn.disabled = this.stepIndex === 0;
      }
      if (this.el.nextBtn) {
        this.el.nextBtn.textContent = this.stepIndex >= LEVEL1_STEPS.length - 1 ? "Done" : "Next →";
      }
      if (this.el.controlsBar) {
        this.el.controlsBar.classList.toggle("tutorial-controls-highlight", def.highlight === "controls");
      }
    }

    renderCanvasHighlights(ctx, level, elapsedTime) {
      if (this.phase !== "steps" || !level) return;

      const def = LEVEL1_STEPS[this.stepIndex];
      const theo = level.theodolites && level.theodolites[0];
      const receiver = level.receivers && level.receivers[0];
      const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 5.2);
      const bob = Math.sin(elapsedTime * 6) * 6;

      ctx.save();

      if (def.highlight === "theodolite" && theo) {
        this.drawTargetRing(ctx, theo.x, theo.y, theo.radius + 22, pulse, "#ffd27d");
        this.drawPointerArrow(ctx, theo.x, theo.y - theo.radius - 90 + bob, theo.x, theo.y - theo.radius - 60, "#ffd27d");
      } else if (def.highlight === "controls" && theo) {
        this.drawTargetRing(ctx, theo.x, theo.y, theo.radius + 20, pulse, "#ffb347");
        // Curved rotation arrows around the scope
        ctx.strokeStyle = `rgba(255, 198, 92, ${0.55 + pulse * 0.4})`;
        ctx.lineWidth = 2.4;
        const arcR = theo.radius + 28;
        ctx.beginPath();
        ctx.arc(theo.x, theo.y, arcR, -Math.PI * 0.78, -Math.PI * 0.22);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(theo.x, theo.y, arcR, Math.PI * 0.22, Math.PI * 0.78);
        ctx.stroke();
      } else if (def.highlight === "laser" && theo) {
        const len = 180;
        const ax = theo.x + Math.cos(theo.angle) * (theo.radius + 14);
        const ay = theo.y + Math.sin(theo.angle) * (theo.radius + 14);
        const bx = ax + Math.cos(theo.angle) * len;
        const by = ay + Math.sin(theo.angle) * len;
        ctx.strokeStyle = `rgba(255, 138, 48, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -elapsedTime * 70;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (def.highlight === "receiver" && receiver) {
        this.drawTargetRing(ctx, receiver.x, receiver.y, receiver.hitRadius + 16, pulse, "#ffd27d");
        this.drawPointerArrow(ctx, receiver.x, receiver.y - receiver.hitRadius - 56 + bob, receiver.x, receiver.y - receiver.hitRadius - 26, "#ffd27d");
      } else if (def.highlight === "connection" && theo && receiver) {
        this.drawTargetRing(ctx, theo.x, theo.y, theo.radius + 18, pulse, "#ffb347");
        this.drawTargetRing(ctx, receiver.x, receiver.y, receiver.hitRadius + 14, pulse, "#7dffb3");
      }

      ctx.restore();
    }

    drawTargetRing(ctx, x, y, baseR, pulse, color) {
      const r = baseR + pulse * 5;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.55 + pulse * 0.38;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    drawPointerArrow(ctx, fromX, fromY, toX, toY, color) {
      const angle = Math.atan2(toY - fromY, toX - fromX);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";

      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(toX, toY);
      ctx.lineTo(toX - Math.cos(angle - 0.5) * 10, toY - Math.sin(angle - 0.5) * 10);
      ctx.lineTo(toX - Math.cos(angle + 0.5) * 10, toY - Math.sin(angle + 0.5) * 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  ns.TutorialManager = TutorialManager;
})(window.G1350);
