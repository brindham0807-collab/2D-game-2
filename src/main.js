(function (ns) {
  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    const menuBgCanvas = document.getElementById("menu-bg-canvas");
    if (!canvas || !menuBgCanvas) return;

    const initialSettings = ns.Storage.loadSettings();
    const audioManager = new ns.AudioManager(initialSettings);
    const workshopBackground = new ns.WorkshopBackground(menuBgCanvas);

    let menuManager = null;

    const gameManager = new ns.GameManager({
      canvas,
      hud: {
        levelValue: document.getElementById("hud-level"),
        gearsValue: document.getElementById("hud-gears"),
        bearingValue: document.getElementById("hud-bearing"),
        scopeStateValue: document.getElementById("hud-scope-state"),
        resetButton: document.getElementById("btn-reset")
      },
      overlay: {
        root: document.getElementById("status-overlay"),
        kicker: document.getElementById("overlay-kicker"),
        title: document.getElementById("overlay-title"),
        message: document.getElementById("overlay-message"),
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
      }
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
