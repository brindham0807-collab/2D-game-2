window.G1350 = window.G1350 || {};

(function (ns) {
  const MUSIC_MOODS = {
    menu: {
      droneFreqs: [55, 82.41, 110],
      filterHz: 280,
      stepMs: 1150,
      melody: [220, 261.63, 329.63, 293.66, 220, 196.0],
      wave: "sine",
      noteGain: 0.055
    },
    gameplay: {
      droneFreqs: [55, 82.41, 110],
      filterHz: 340,
      stepMs: 740,
      melody: [110, 164.81, 146.83, 164.81, 130.81, 164.81],
      wave: "triangle",
      noteGain: 0.048
    },
    victory: {
      droneFreqs: [65.41, 98.0, 130.81],
      filterHz: 480,
      stepMs: 920,
      melody: [261.63, 329.63, 392.0, 523.25, 493.88, 392.0],
      wave: "sine",
      noteGain: 0.068
    }
  };

  /**
   * Procedural Web Audio API sound & adaptive dark-fantasy music engine.
   * Requires zero external audio files and avoids autoplay before user gesture.
   */
  class AudioManager {
    constructor(initialSettings) {
      this.settings = {
        soundEnabled: true,
        masterVolume: 1.0,
        musicVolume: 0.45,
        sfxVolume: 0.75,
        reducedMotion: false,
        ...initialSettings
      };
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicOscillators = [];
      this.musicIntervalId = null;
      this.musicStep = 0;

      this.hasUserInteracted = false;
      this.isMusicStarted = false;
      this.isMusicPaused = false;
      this.wasPausedByVisibility = false;
      this.currentMood = "menu"; // "menu" | "gameplay" | "victory"
      this.cooldowns = new Map();

      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            if (this.isMusicStarted && !this.isMusicPaused) {
              this.wasPausedByVisibility = true;
              this.pauseMusic();
            }
          } else if (this.wasPausedByVisibility) {
            this.wasPausedByVisibility = false;
            this.resumeMusic();
          }
        });
      }
    }

    ensureContext() {
      if (!this.hasUserInteracted) return false;
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      return true;
    }

    canPlaySfx(key = null, cooldownMs = 0) {
      if (!this.settings.soundEnabled) return false;
      const master = typeof this.settings.masterVolume === "number" ? this.settings.masterVolume : 1;
      if (master <= 0 || this.settings.sfxVolume <= 0) return false;
      if (!this.ensureContext()) return false;

      if (key && cooldownMs > 0) {
        const nowMs = performance.now();
        const prev = this.cooldowns.get(key) || 0;
        if (nowMs - prev < cooldownMs) return false;
        this.cooldowns.set(key, nowMs);
      }
      return true;
    }

    unlockAndStartMusic(initialMood = null) {
      this.hasUserInteracted = true;
      if (initialMood && MUSIC_MOODS[initialMood]) {
        this.currentMood = initialMood;
      }
      if (!this.ensureContext()) return;
      if (!this.isMusicStarted) {
        this.startMusicMood(this.currentMood);
      }
    }

    setMusicMood(mood) {
      if (!MUSIC_MOODS[mood]) return;
      if (this.currentMood === mood && this.isMusicStarted && !this.isMusicPaused) return;
      this.currentMood = mood;
      this.isMusicPaused = false;
      if (!this.hasUserInteracted || !this.ensureContext()) return;
      this.startMusicMood(mood);
    }

    pauseMusic() {
      this.isMusicPaused = true;
      if (this.musicIntervalId !== null) {
        window.clearInterval(this.musicIntervalId);
        this.musicIntervalId = null;
      }
      this.applyVolumes();
    }

    resumeMusic() {
      this.wasPausedByVisibility = false;
      if (!this.isMusicPaused) return;
      this.isMusicPaused = false;
      this.applyVolumes();
      if (this.hasUserInteracted && this.ensureContext()) {
        this.startMusicMood(this.currentMood);
      }
    }

    stopMusic() {
      if (this.musicIntervalId !== null) {
        window.clearInterval(this.musicIntervalId);
        this.musicIntervalId = null;
      }
      for (let i = 0; i < this.musicOscillators.length; i += 1) {
        try {
          this.musicOscillators[i].stop();
          this.musicOscillators[i].disconnect();
        } catch (_err) {
          // Ignore already-stopped oscillators.
        }
      }
      this.musicOscillators = [];
      this.isMusicStarted = false;
    }

    startMusicMood(mood) {
      if (!this.ctx) return;
      const spec = MUSIC_MOODS[mood] || MUSIC_MOODS.menu;
      this.stopMusic();
      this.isMusicStarted = true;
      this.musicStep = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = spec.filterHz;
      filter.connect(this.musicGain);

      spec.droneFreqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const voiceGain = this.ctx.createGain();
        osc.type = idx === 1 ? "triangle" : "sine";
        osc.frequency.value = freq;
        voiceGain.gain.value = idx === 0 ? 0.2 : 0.09;
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        this.musicOscillators.push(osc);
      });

      this.applyVolumes();

      // Smooth looping atmospheric motif
      this.musicIntervalId = window.setInterval(() => {
        if (!this.ctx || this.isMusicPaused || !this.settings.soundEnabled) return;
        const master = typeof this.settings.masterVolume === "number" ? this.settings.masterVolume : 1;
        if (master <= 0 || this.settings.musicVolume <= 0) return;

        const freq = spec.melody[this.musicStep % spec.melody.length];
        this.musicStep += 1;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = spec.wave;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(spec.noteGain, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + spec.stepMs / 1000 * 0.9);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + spec.stepMs / 1000);
      }, spec.stepMs);
    }

    updateSettings(nextSettings) {
      const merged = { ...this.settings, ...nextSettings };
      const clamp01 = (v, fallback) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback);
      merged.soundEnabled = Boolean(merged.soundEnabled);
      merged.masterVolume = clamp01(merged.masterVolume, 1.0);
      merged.musicVolume = clamp01(merged.musicVolume, 0.45);
      merged.sfxVolume = clamp01(merged.sfxVolume, 0.75);
      merged.reducedMotion = Boolean(merged.reducedMotion);
      this.settings = merged;
      this.applyVolumes();
    }

    applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const masterSlider = typeof this.settings.masterVolume === "number" ? this.settings.masterVolume : 1;
      const masterLevel = this.settings.soundEnabled ? masterSlider : 0;
      const musicLevel = this.isMusicPaused ? 0 : this.settings.musicVolume * 0.35;
      this.masterGain.gain.setTargetAtTime(masterLevel, now, 0.03);
      this.musicGain.gain.setTargetAtTime(musicLevel, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.6, now, 0.03);
    }

    playClick() {
      if (!this.canPlaySfx("click", 40)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    playMenuNavigate() {
      if (!this.canPlaySfx("nav", 90)) return;
      const now = this.ctx.currentTime;
      [330, 440].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.035;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    }

    playTheodoliteRotate() {
      if (!this.canPlaySfx("rotate", 155)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.035);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playGearTurn() {
      if (!this.canPlaySfx("gear_turn", 340)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.04);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    playLaserActivate(activated = true) {
      if (!this.canPlaySfx("laser", 90)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = activated ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(activated ? 210 : 420, now);
      osc.frequency.exponentialRampToValueAtTime(activated ? 660 : 160, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.19);
    }

    playMirrorReflect() {
      if (!this.canPlaySfx("reflect", 240)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playGearSync() {
      if (!this.canPlaySfx("gear_sync", 350)) return;
      const now = this.ctx.currentTime;
      [329.63, 493.88, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.05;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playHazardWarning() {
      if (!this.canPlaySfx("hazard_warn", 1800)) return;
      const now = this.ctx.currentTime;
      [587.33, 440].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.09;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    }

    playPuzzleFail() {
      if (!this.canPlaySfx("puzzle_fail", 420)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.22);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    playUnlockChime() {
      if (!this.canPlaySfx()) return;
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.065;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.34);
      });
    }

    playLevelComplete() {
      if (!this.canPlaySfx("level_complete", 400)) return;
      const now = this.ctx.currentTime;
      [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.075;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.17, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.48);
      });
    }

    playHazardHit() {
      if (!this.canPlaySfx("hazard_hit", 250)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.24);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.27);
    }

    playReceiverActivate() {
      if (!this.canPlaySfx()) return;
      const now = this.ctx.currentTime;
      [329.63, 440, 659.25].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.045;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    }

    playGearEngage() {
      if (!this.canPlaySfx("gear_engage", 180)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playStageComplete() {
      if (!this.canPlaySfx()) return;
      const now = this.ctx.currentTime;
      [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + idx * 0.055;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }

    playCoreUnstable() {
      if (!this.canPlaySfx()) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.55);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.6);
    }

    playCoreActivation() {
      if (!this.canPlaySfx("core_act", 800)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(98, now);
      osc.frequency.exponentialRampToValueAtTime(392, now + 1.4);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.7);
    }

    playVictoryFanfare() {
      if (!this.canPlaySfx("victory", 500)) return;
      const now = this.ctx.currentTime;
      const fanfare = [
        { freq: 261.63, delay: 0.0, dur: 0.35, type: "triangle" },
        { freq: 329.63, delay: 0.14, dur: 0.35, type: "triangle" },
        { freq: 392.0, delay: 0.28, dur: 0.45, type: "triangle" },
        { freq: 523.25, delay: 0.44, dur: 1.15, type: "sine" },
        { freq: 659.25, delay: 0.56, dur: 1.05, type: "sine" },
        { freq: 783.99, delay: 0.68, dur: 1.1, type: "sine" },
        { freq: 1046.5, delay: 0.82, dur: 1.35, type: "triangle" }
      ];
      fanfare.forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const t = now + n.delay;
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.15, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + n.dur + 0.02);
      });
    }
  }

  ns.AudioManager = AudioManager;
})(window.G1350);
