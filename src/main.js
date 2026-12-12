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
      scoreValue: document.getElementById("hud-score"),
      mistakesValue: document.getElementById("hud-mistakes"),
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
        completionScoreValue: document.getElementById("completion-score-value"),
        completionRatingValue: document.getElementById("completion-rating-value"),
        completionTimeValue: document.getElementById("completion-time-value"),
        completionAttemptsValue: document.getElementById("completion-attempts-value"),
        completionMistakesValue: document.getElementById("completion-mistakes-value"),
        completionStagesValue: document.getElementById("completion-stages-value"),
        continueButton: document.getElementById("btn-overlay-continue"),
        actionButton: document.getElementById("btn-overlay-action")
      },
      victoryOverlay: {
        root: document.getElementById("victory-overlay"),
        kicker: document.getElementById("victory-kicker"),
        title: document.getElementById("victory-title"),
        subtitle: document.getElementById("victory-subtitle"),
        message: document.getElementById("victory-message"),
        totalTimeValue: document.getElementById("victory-total-time"),
        completedLevelsValue: document.getElementById("victory-completed-levels"),
        finalScoreValue: document.getElementById("victory-final-score"),
        resultsPanel: document.getElementById("victory-results-panel"),
        resultsList: document.getElementById("victory-results-list"),
        playAgainButton: document.getElementById("btn-victory-play-again"),
        resultsButton: document.getElementById("btn-victory-results"),
        menuButton: document.getElementById("btn-victory-menu")
      },
      onLevelComplete: (levelNumber, stats) => {
        if (menuManager) menuManager.handleLevelComplete(levelNumber, stats);
      },
      onHazardHit: () => {
        if (menuManager) menuManager.handleHazardHit();
      },
      onMechanismActivate: (result) => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playLaserActivate(result.activated);
        if (result.activated && result.isAligned) {
          audioManager.playUnlockChime();
        }
      },
      onReceiverActivate: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playReceiverActivate();
      },
      onGearEngage: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playGearEngage();
      },
      onStageComplete: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playStageComplete();
      },
      onCoreUnstable: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playCoreUnstable();
      },
      onRotateTick: () => {
        audioManager.playTheodoliteRotate();
      },
      onGearSpin: () => {
        audioManager.playGearTurn();
      },
      onGearSync: () => {
        audioManager.playGearSync();
      },
      onMirrorReflect: () => {
        audioManager.playMirrorReflect();
      },
      onHazardWarning: () => {
        audioManager.playHazardWarning();
      },
      onPuzzleFail: () => {
        audioManager.playPuzzleFail();
      },
      onCoreActivationStart: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.playCoreActivation();
      },
      onPauseStateChange: (paused) => {
        if (paused) audioManager.pauseMusic();
        else audioManager.resumeMusic();
      },
      onVictoryShown: () => {
        audioManager.setMusicMood("victory");
      },
      onPlayAgain: () => {
        audioManager.unlockAndStartMusic("gameplay");
        audioManager.setMusicMood("gameplay");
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
        btnResetProgress: document.getElementById("btn-reset-progress"),
        resetConfirmPanel: document.getElementById("reset-confirm-panel"),
        btnResetConfirm: document.getElementById("btn-reset-confirm"),
        btnResetCancel: document.getElementById("btn-reset-cancel"),
        statTotalScore: document.getElementById("stat-total-score"),
        statTotalCompleted: document.getElementById("stat-total-completed"),
        statTotalTime: document.getElementById("stat-total-time"),
        statTotalAttempts: document.getElementById("stat-total-attempts"),
        statTotalMistakes: document.getElementById("stat-total-mistakes"),
        statBestLevel: document.getElementById("stat-best-level"),
        toggleSound: document.getElementById("btn-sound-toggle"),
        masterSlider: document.getElementById("slider-master-volume"),
        masterValue: document.getElementById("value-master-volume"),
        musicSlider: document.getElementById("slider-music-volume"),
        musicValue: document.getElementById("value-music-volume"),
        sfxSlider: document.getElementById("slider-sfx-volume"),
        sfxValue: document.getElementById("value-sfx-volume"),
        toggleReducedMotion: document.getElementById("btn-reduced-motion"),
        btnFullscreen: document.getElementById("btn-fullscreen"),
        victoryBadge: document.getElementById("menu-victory-badge"),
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
