window.G1350 = window.G1350 || {};

(function (ns) {
  /**
   * Procedural Web Audio API sound & ambient forge music engine.
   * Requires zero external audio assets and runs cleanly offline.
   */
  class AudioManager {
    constructor(initialSettings) {
      this.settings = { ...initialSettings };
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicOscillators = [];
      this.isMusicStarted = false;
    }

    ensureContext() {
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

    unlockAndStartMusic() {
      if (!this.ensureContext()) return;
      if (!this.isMusicStarted) {
        this.startAmbientForgeDrone();
      }
    }

    startAmbientForgeDrone() {
      if (!this.ctx || this.isMusicStarted) return;
      this.isMusicStarted = true;

      // Subtle warm dark-workshop fifth drone filtered softly
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;
      filter.connect(this.musicGain);

      const freqs = [55, 82.41, 110];
      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const voiceGain = this.ctx.createGain();
        osc.type = idx === 1 ? "triangle" : "sine";
        osc.frequency.value = freq;
        voiceGain.gain.value = idx === 0 ? 0.22 : 0.1;
        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start();
        this.musicOscillators.push(osc);
      });
    }

    updateSettings(nextSettings) {
      this.settings = { ...this.settings, ...nextSettings };
      this.applyVolumes();
    }

    applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const masterLevel = this.settings.soundEnabled ? 1 : 0;
      this.masterGain.gain.setTargetAtTime(masterLevel, now, 0.03);
      this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.35, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.6, now, 0.03);
    }

    playClick() {
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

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

    playUnlockChime() {
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

      const now = this.ctx.currentTime;
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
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

    playHazardHit() {
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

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
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

      const now = this.ctx.currentTime;
      const notes = [329.63, 440, 659.25];
      notes.forEach((freq, idx) => {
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
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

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
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

      const now = this.ctx.currentTime;
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((freq, idx) => {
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
      if (!this.settings.soundEnabled || this.settings.sfxVolume <= 0) return;
      if (!this.ensureContext()) return;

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

    playVictoryFanfare() {
      if (!this.settings.soundEnabled || (this.settings.sfxVolume <= 0 && this.settings.musicVolume <= 0)) return;
      if (!this.ensureContext()) return;

      const now = this.ctx.currentTime;
      // Triumphant brass-like harmonic fanfare progression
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
