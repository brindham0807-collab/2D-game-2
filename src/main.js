(function (ns) {
  function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return;

    const manager = new ns.GameManager({
      canvas,
      hud: {
        levelValue: document.getElementById("hud-level"),
        gearsValue: document.getElementById("hud-gears"),
        bearingValue: document.getElementById("hud-bearing"),
        resetButton: document.getElementById("btn-reset")
      },
      overlay: {
        root: document.getElementById("status-overlay"),
        kicker: document.getElementById("overlay-kicker"),
        title: document.getElementById("overlay-title"),
        message: document.getElementById("overlay-message"),
        actionButton: document.getElementById("btn-overlay-action")
      }
    });

    ns.activeGame = manager;
    manager.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})(window.G1350);
