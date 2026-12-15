/**
 * AERVYN: Echoes of Time - Categorized Sound Effects Manager
 * Synthesizes and caches noise/tone Web Audio SFX routed through AudioMixer ('sfx')
 * with voice polyphony limiting, pitch randomization, surface-aware footsteps,
 * combat strikes/impacts, puzzles, enemy/boss cues, and time-travel distortion.
 */

import AudioMixer from './AudioMixer';

class SFXManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.lastFootstep = 0;
    this.noiseBufferCache = new Map();
  }

  getChannel() {
    return this.mixer.getChannel('sfx');
  }

  _ready() {
    const ctx = this.mixer.getContext();
    if (!ctx || this.mixer.isMuted) return null;
    if (!this.mixer.canSpawnVoice()) return null;
    return ctx;
  }

  _getNoiseBuffer(ctx, durationSec = 0.25) {
    const key = `${ctx.sampleRate}_${durationSec}`;
    if (this.noiseBufferCache.has(key)) return this.noiseBufferCache.get(key);
    const len = Math.max(256, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBufferCache.set(key, buf);
    return buf;
  }

  _playTone({ type = 'sine', startFreq = 220, endFreq = 110, duration = 0.14, gainPeak = 0.15, filterFreq = null }) {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(18, startFreq), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), now + duration);

      const vol = Math.max(0.002, gainPeak * this.mixer.getChannelVolume('sfx'));
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      if (filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, now);
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(this.getChannel());
      this.mixer.trackVoice(duration);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Ignore headless/restricted context errors
    }
  }

  _playFilteredNoise({ filterType = 'bandpass', freq = 900, q = 1.2, duration = 0.12, gainPeak = 0.12 }) {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this._getNoiseBuffer(ctx, duration);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      const vol = Math.max(0.002, gainPeak * this.mixer.getChannelVolume('sfx'));
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getChannel());
      this.mixer.trackVoice(duration);
      src.start(now);
      src.stop(now + duration + 0.01);
    } catch {
      // Ignore headless/restricted context errors
    }
  }

  // 1. Player Locomotion & Surface-Aware Footsteps
  playFootstep(isSprinting = false, surface = true) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const interval = isSprinting ? 260 : 380;
    if (now - this.lastFootstep < interval) return;
    this.lastFootstep = now;

    const surfaceName = typeof surface === 'string' ? surface : surface ? 'stone' : 'grass';
    const jitter = 1 + (Math.random() - 0.5) * 0.12;

    if (surfaceName === 'water') {
      this._playFilteredNoise({ filterType: 'bandpass', freq: 1150 * jitter, q: 1.4, duration: 0.11, gainPeak: 0.11 });
      this._playTone({ type: 'sine', startFreq: 190 * jitter, endFreq: 75, duration: 0.08, gainPeak: 0.05 });
    } else if (surfaceName === 'wood') {
      this._playTone({ type: 'triangle', startFreq: (isSprinting ? 185 : 145) * jitter, endFreq: 52, duration: 0.065, gainPeak: 0.11 });
      this._playFilteredNoise({ filterType: 'lowpass', freq: 620, duration: 0.04, gainPeak: 0.04 });
    } else if (surfaceName === 'grass') {
      this._playFilteredNoise({ filterType: 'highpass', freq: 1450 * jitter, duration: 0.075, gainPeak: isSprinting ? 0.08 : 0.05 });
      this._playTone({ type: 'sine', startFreq: 95 * jitter, endFreq: 42, duration: 0.05, gainPeak: 0.04 });
    } else {
      // Ancient Stone
      this._playTone({ type: 'triangle', startFreq: (isSprinting ? 165 : 125) * jitter, endFreq: 38, duration: 0.055, gainPeak: 0.095 });
      this._playFilteredNoise({ filterType: 'bandpass', freq: 1850 * jitter, q: 1.8, duration: 0.035, gainPeak: 0.045 });
    }
  }

  playJump() {
    this._playTone({ type: 'sine', startFreq: 165, endFreq: 410, duration: 0.16, gainPeak: 0.14 });
    this._playFilteredNoise({ filterType: 'bandpass', freq: 720, duration: 0.09, gainPeak: 0.05 });
  }

  playLanding(intensity = 0.6) {
    const heavy = intensity >= 1.1;
    if (heavy) {
      this._playTone({ type: 'triangle', startFreq: 95, endFreq: 24, duration: 0.2, gainPeak: 0.24 });
      this._playFilteredNoise({ filterType: 'lowpass', freq: 520, duration: 0.16, gainPeak: 0.14 });
    } else {
      this._playTone({ type: 'triangle', startFreq: 115, endFreq: 32, duration: 0.09, gainPeak: 0.16 });
    }
  }

  playPlayerDamage() {
    this._playTone({ type: 'sawtooth', startFreq: 195, endFreq: 55, duration: 0.2, gainPeak: 0.2, filterFreq: 800 });
    this._playFilteredNoise({ filterType: 'lowpass', freq: 750, duration: 0.12, gainPeak: 0.12 });
  }

  playPlayerDefeat() {
    this._playTone({ type: 'sawtooth', startFreq: 220, endFreq: 58, duration: 0.65, gainPeak: 0.22, filterFreq: 650 });
    this._playTone({ type: 'sine', startFreq: 146.8, endFreq: 73.4, duration: 0.75, gainPeak: 0.18 });
  }

  // 2. Player & Enemy Combat
  playPlayerAttack(isHeavy = false) {
    const jitter = 1 + (Math.random() - 0.5) * 0.1;
    if (isHeavy) {
      this._playTone({ type: 'sawtooth', startFreq: 280 * jitter, endFreq: 52, duration: 0.28, gainPeak: 0.24, filterFreq: 1200 });
      this._playFilteredNoise({ filterType: 'bandpass', freq: 540, duration: 0.22, gainPeak: 0.14 });
    } else {
      this._playTone({ type: 'sawtooth', startFreq: 420 * jitter, endFreq: 85, duration: 0.14, gainPeak: 0.16, filterFreq: 1600 });
    }
  }

  playWeaponImpact(isHeavy = false) {
    this._playTone({ type: 'square', startFreq: isHeavy ? 150 : 210, endFreq: 45, duration: isHeavy ? 0.16 : 0.1, gainPeak: isHeavy ? 0.22 : 0.15, filterFreq: 900 });
    this._playFilteredNoise({ filterType: 'bandpass', freq: 1400, duration: 0.08, gainPeak: 0.12 });
  }

  playPlayerBlock() {
    this._playTone({ type: 'triangle', startFreq: 880, endFreq: 240, duration: 0.18, gainPeak: 0.2 });
    this._playTone({ type: 'sine', startFreq: 1320, endFreq: 660, duration: 0.14, gainPeak: 0.1 });
  }

  playPlayerDodge() {
    this._playTone({ type: 'sine', startFreq: 240, endFreq: 560, duration: 0.18, gainPeak: 0.15 });
    this._playFilteredNoise({ filterType: 'highpass', freq: 1600, duration: 0.12, gainPeak: 0.08 });
  }

  // 3. Temporal Abilities & Time Travel
  playAbilityTimePulse() {
    this._playTone({ type: 'sine', startFreq: 180, endFreq: 45, duration: 0.25, gainPeak: 0.28 });
    this._playTone({ type: 'triangle', startFreq: 880, endFreq: 1320, duration: 0.28, gainPeak: 0.16 });
  }

  playAbilityTimeFreeze() {
    this._playTone({ type: 'sine', startFreq: 1046.5, endFreq: 523.25, duration: 0.45, gainPeak: 0.2 });
    this._playTone({ type: 'sine', startFreq: 1567.98, endFreq: 783.99, duration: 0.45, gainPeak: 0.16 });
  }

  playAbilityRecall() {
    this._playTone({ type: 'sawtooth', startFreq: 82, endFreq: 580, duration: 0.5, gainPeak: 0.2, filterFreq: 1400 });
  }

  playTimeShift(toEpoch = 'past') {
    if (toEpoch === 'past') {
      this._playTone({ type: 'sine', startFreq: 146.8, endFreq: 587.3, duration: 0.65, gainPeak: 0.22 });
      this._playTone({ type: 'triangle', startFreq: 440, endFreq: 880, duration: 0.55, gainPeak: 0.14 });
    } else {
      this._playTone({ type: 'sine', startFreq: 587.3, endFreq: 146.8, duration: 0.6, gainPeak: 0.2 });
      this._playFilteredNoise({ filterType: 'bandpass', freq: 420, duration: 0.45, gainPeak: 0.12 });
    }
  }

  // 4. Enemy & Boss Audio
  playEnemyAlert() {
    this._playTone({ type: 'sawtooth', startFreq: 320, endFreq: 640, duration: 0.12, gainPeak: 0.14, filterFreq: 1400 });
  }

  playEnemyHit() {
    this._playTone({ type: 'triangle', startFreq: 160, endFreq: 45, duration: 0.11, gainPeak: 0.18 });
  }

  playEnemyDefeat() {
    this._playTone({ type: 'sawtooth', startFreq: 240, endFreq: 48, duration: 0.34, gainPeak: 0.2, filterFreq: 900 });
    this._playTone({ type: 'sine', startFreq: 520, endFreq: 260, duration: 0.28, gainPeak: 0.12 });
  }

  playBossTelegraph() {
    this._playTone({ type: 'sine', startFreq: 140, endFreq: 280, duration: 0.75, gainPeak: 0.22 });
  }

  playBossAttack() {
    this._playTone({ type: 'sawtooth', startFreq: 110, endFreq: 32, duration: 0.36, gainPeak: 0.3, filterFreq: 750 });
    this._playFilteredNoise({ filterType: 'lowpass', freq: 420, duration: 0.25, gainPeak: 0.16 });
  }

  playBossDamage() {
    this._playTone({ type: 'square', startFreq: 135, endFreq: 42, duration: 0.18, gainPeak: 0.22, filterFreq: 850 });
  }

  playBossDefeat() {
    this._playTone({ type: 'sawtooth', startFreq: 220, endFreq: 44, duration: 0.85, gainPeak: 0.28, filterFreq: 1100 });
    this._playTone({ type: 'triangle', startFreq: 440, endFreq: 880, duration: 0.75, gainPeak: 0.2 });
  }

  // 5. Puzzles, Interactions & Environment Triggers
  playInteract() {
    this._playTone({ type: 'sine', startFreq: 520, endFreq: 780, duration: 0.1, gainPeak: 0.12 });
  }

  playCollect() {
    this._playTone({ type: 'sine', startFreq: 587.3, endFreq: 1174.6, duration: 0.28, gainPeak: 0.18 });
    this._playTone({ type: 'triangle', startFreq: 880, endFreq: 1318.5, duration: 0.25, gainPeak: 0.12 });
  }

  playDoorOpen() {
    this._playTone({ type: 'triangle', startFreq: 72, endFreq: 38, duration: 0.75, gainPeak: 0.24 });
    this._playFilteredNoise({ filterType: 'lowpass', freq: 340, duration: 0.65, gainPeak: 0.14 });
  }

  playPressurePlate() {
    this._playTone({ type: 'triangle', startFreq: 220, endFreq: 110, duration: 0.14, gainPeak: 0.18 });
    this._playTone({ type: 'sine', startFreq: 440, endFreq: 660, duration: 0.18, gainPeak: 0.1 });
  }

  playPuzzleDial() {
    this._playTone({ type: 'triangle', startFreq: 290, endFreq: 430, duration: 0.14, gainPeak: 0.15 });
  }

  playPuzzleSuccess() {
    this._playTone({ type: 'sine', startFreq: 440, endFreq: 880, duration: 0.35, gainPeak: 0.18 });
    this._playTone({ type: 'triangle', startFreq: 659.25, endFreq: 1318.5, duration: 0.4, gainPeak: 0.14 });
  }

  playPuzzleFail() {
    this._playTone({ type: 'sawtooth', startFreq: 210, endFreq: 115, duration: 0.26, gainPeak: 0.18, filterFreq: 750 });
  }

  playPortalActivate() {
    this._playTone({ type: 'sine', startFreq: 220, endFreq: 880, duration: 0.55, gainPeak: 0.2 });
    this._playTone({ type: 'triangle', startFreq: 330, endFreq: 660, duration: 0.55, gainPeak: 0.14 });
  }

  playVictory() {
    this._playTone({ type: 'triangle', startFreq: 293.66, endFreq: 587.33, duration: 0.55, gainPeak: 0.2 });
    this._playTone({ type: 'sine', startFreq: 440, endFreq: 880, duration: 0.65, gainPeak: 0.18 });
  }
}

export const SFXManager = new SFXManagerSystem();
export default SFXManager;
