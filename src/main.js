(function (ns) {
  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    const menuBgCanvas = document.getElementById("menu-bg-canvas");
    if (!canvas || !menuBgCanvas) return;

    const initialSettings = ns.Storage.loadSettings();
    const audioManager = new ns.AudioManager(initialSettings);
    const workshopBackground = new ns.WorkshopBackground(menuBgCanvas);

    let menuManager = null;

    const hudManager = new ns.HUDManager({
      levelValue: document.getElementById("hud-level"),
      levelName: document.getElementById("hud-level-name"),
      objectiveText: document.getElementById("hud-objective"),
      bearingValue: document.getElementById("hud-bearing"),
      rotationDirValue: document.getElementById("hud-rotation-dir"),
      alignmentBadge: document.getElementById("hud-alignment-badge"),
      scopeStateValue: document.getElementById("hud-scope-state"),
      laserStatusValue: document.getElementById("hud-laser-status"),
      receiversValue: document.getElementById("hud-receivers"),
      sequencePill: document.getElementById("hud-sequence-pill"),
      sequenceValue: document.getElementById("hud-sequence"),
      stagePill: document.getElementById("hud-stage-pill"),
      stageValue: document.getElementById("hud-stage"),
      gearsValue: document.getElementById("hud-gears"),
      gearSyncValue: document.getElementById("hud-gear-sync"),
      hazardStatusValue: document.getElementById("hud-hazard-status"),
      feedbackBanner: document.getElementById("hud-feedback-banner"),
      progressBar: document.getElementById("hud-progress-bar"),
      progressFill: document.getElementById("hud-progress-fill"),
      objectivesSummary: document.getElementById("hud-objectives-summary"),
      timerValue: document.getElementById("hud-timer"),
      pauseButton: document.getElementById("btn-hud-pause"),
      targetButton: document.getElementById("btn-hud-target"),
      resetButton: document.getElementById("btn-reset"),
      soundButton: document.getElementById("btn-hud-sound"),
      hintButton: document.getElementById("btn-hud-hint"),
      pauseOverlay: document.getElementById("pause-overlay"),
      pauseSectorLabel: document.getElementById("pause-sector-label"),
      pauseResumeButton: document.getElementById("btn-pause-resume"),
      pauseRestartButton: document.getElementById("btn-pause-restart"),
      pauseMenuButton: document.getElementById("btn-pause-menu"),
      hintOverlay: document.getElementById("hint-overlay"),
      hintSectorLabel: document.getElementById("hint-sector-label"),
      hintText: document.getElementById("hint-text"),
      hintCloseButton: document.getElementById("btn-hint-close")
    });

    const tutorialManager = new ns.TutorialManager({
      introOverlay: document.getElementById("tutorial-intro-overlay"),
      introTitle: document.getElementById("tutorial-intro-title"),
      introContinueBtn: document.getElementById("btn-intro-continue"),
      introSkipBtn: document.getElementById("btn-intro-skip"),
      banner: document.getElementById("tutorial-banner"),
      stepBadge: document.getElementById("tutorial-step-badge"),
      stepText: document.getElementById("tutorial-step-text"),
      stepHint: document.getElementById("tutorial-step-hint"),
      prevBtn: document.getElementById("btn-tutorial-prev"),
      nextBtn: document.getElementById("btn-tutorial-next"),
      skipBtn: document.getElementById("btn-tutorial-skip"),
      controlsBar: document.querySelector(".controls-bar")
    });

    const gameManager = new ns.GameManager({
      canvas,
      hud: {
        levelValue: document.getElementById("hud-level"),
        gearsValue: document.getElementById("hud-gears"),
        bearingValue: document.getElementById("hud-bearing"),
        scopeStateValue: document.getElementById("hud-scope-state"),
        resetButton: document.getElementById("btn-reset")
      },
      hudManager,
      tutorialManager,
      overlay: {
        root: document.getElementById("status-overlay"),
        kicker: document.getElementById("overlay-kicker"),
        title: document.getElementById("overlay-title"),
        message: document.getElementById("overlay-message"),
        statsRow: document.getElementById("completion-stats"),
        completionTimeValue: document.getElementById("completion-time-value"),
        completionAttemptsValue: document.getElementById("completion-attempts-value"),
        continueButton: document.getElementById("btn-overlay-continue"),
        actionButton: document.getElementById("btn-overlay-action")
      },
      onLevelComplete: (levelNumber) => {
        if (menuManager) menuManager.handleLevelComplete(levelNumber);
      },
      onHazardHit: () => {
        if (menuManager) menuManager.handleHazardHit();
      },
      onMechanismActivate: (result) => {
        audioManager.unlockAndStartMusic();
        if (result.activated && result.isAligned) {
          audioManager.playUnlockChime();
        } else {
          audioManager.playClick();
        }
      },
      onReceiverActivate: () => {
        audioManager.unlockAndStartMusic();
        audioManager.playReceiverActivate();
      },
      onGearEngage: () => {
        audioManager.unlockAndStartMusic();
        audioManager.playGearEngage();
      },
      onSoundToggle: () => {
        if (menuManager) menuManager.toggleSound();
      },
      onReturnToMenu: () => {
        if (menuManager) menuManager.returnToMainMenu();
      },
      onContinueToLevels: () => {
        if (menuManager) menuManager.returnToLevelSelect();
      },
      isSoundEnabled: () => (menuManager ? menuManager.settings.soundEnabled : audioManager.settings.soundEnabled)
    });

    menuManager = new ns.MenuManager({
      elements: {
        menuRoot: document.getElementById("menu-root"),
        gameShell: document.getElementById("game-shell"),
        screenMain: document.getElementById("screen-main"),
        screenLevels: document.getElementById("screen-levels"),
        screenHowTo: document.getElementById("screen-howto"),
        screenSettings: document.getElementById("screen-settings"),
        btnPlay: document.getElementById("btn-play-game"),
        btnLevels: document.getElementById("btn-level-select"),
        btnHowTo: document.getElementById("btn-how-to-play"),
        btnSettings: document.getElementById("btn-settings"),
        backButtons: document.querySelectorAll(".btn-back"),
        levelGrid: document.getElementById("level-grid"),
        levelNotice: document.getElementById("level-notice"),
        toggleSound: document.getElementById("btn-sound-toggle"),
        musicSlider: document.getElementById("slider-music-volume"),
        musicValue: document.getElementById("value-music-volume"),
        sfxSlider: document.getElementById("slider-sfx-volume"),
        sfxValue: document.getElementById("value-sfx-volume"),
        btnFullscreen: document.getElementById("btn-fullscreen"),
        btnGameMenu: document.getElementById("btn-game-menu"),
        btnOverlayMenu: document.getElementById("btn-overlay-menu")
      },
      gameManager,
      audioManager,
      workshopBackground
    });

    ns.activeGame = gameManager;
    ns.activeMenu = menuManager;
    ns.audioManager = audioManager;

    gameManager.init(false);
    menuManager.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window.G1350);
