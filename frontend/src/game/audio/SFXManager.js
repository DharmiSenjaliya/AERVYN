/**
 * AERVYN: Echoes of Time - Categorized Sound Effects Manager
 * Handles character locomotion, combat strikes, temporal abilities,
 * puzzle mechanisms, enemy cues, and boss telegraphs routed to the SFX channel.
 * Implements subtle pitch and timbre randomization to avoid auditory fatigue.
 */

import AudioMixer from './AudioMixer';

class SFXManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.lastFootstep = 0;
  }

  getChannel() {
    return this.mixer.getChannel('sfx');
  }

  // 1. Locomotion
  playFootstep(isSprinting = false, onStone = true) {
    const now = performance.now();
    const interval = isSprinting ? 270 : 380;
    if (now - this.lastFootstep < interval) return;
    this.lastFootstep = now;

    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = onStone ? 'triangle' : 'sine';
      // Pitch variation: +/- 6%
      const jitter = (Math.random() - 0.5) * 0.12;
      const baseFreq = (onStone ? (isSprinting ? 160 : 120) : 80) * (1 + jitter);

      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 0.05);

      const vol = (onStone ? 0.08 : 0.05) * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }

  playJump() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(380, ctx.currentTime + 0.16);

      const vol = 0.15 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {}
  }

  playLanding() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(28, ctx.currentTime + 0.09);

      const vol = 0.18 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {}
  }

  // 2. Player Combat
  playPlayerAttack() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      // Whoosh
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      const pitchJitter = 1 + (Math.random() - 0.5) * 0.1;
      osc.frequency.setValueAtTime(420 * pitchJitter, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.14);

      const vol = 0.16 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch {}
  }

  playPlayerBlock() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.18);

      const vol = 0.22 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {}
  }

  playPlayerDodge() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(540, ctx.currentTime + 0.18);

      const vol = 0.15 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {}
  }

  // 3. Temporal Abilities
  playAbilityTimePulse() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      // Bass impact
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(180, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.25);
      gain1.gain.setValueAtTime(0.3 * this.mixer.getChannelVolume('sfx'), ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc1.connect(gain1);
      gain1.connect(this.getChannel());
      osc1.start();
      osc1.stop(ctx.currentTime + 0.25);

      // Temporal harmonic ring
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(880, ctx.currentTime);
      osc2.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
      osc2.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.35);
      gain2.gain.setValueAtTime(0.18 * this.mixer.getChannelVolume('sfx'), ctx.currentTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc2.connect(gain2);
      gain2.connect(this.getChannel());
      osc2.start();
      osc2.stop(ctx.currentTime + 0.35);
    } catch {}
  }

  playAbilityTimeFreeze() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(1046.5, ctx.currentTime); // C6
      osc2.frequency.setValueAtTime(1567.98, ctx.currentTime); // G6

      const vol = 0.22 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.getChannel());

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.45);
      osc2.stop(ctx.currentTime + 0.45);
    } catch {}
  }

  playAbilityRecall() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Rising reverse frequency
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(82, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(580, ctx.currentTime + 0.5);

      const vol = 0.2 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {}
  }

  // 4. Enemy Audio
  playEnemyAlert() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(640, ctx.currentTime + 0.12);

      const vol = 0.14 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {}
  }

  playEnemyHit() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.1);

      const vol = 0.18 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch {}
  }

  // 5. Boss Audio
  playBossTelegraph() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(260, ctx.currentTime + 0.8);

      const vol = 0.22 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch {}
  }

  playBossAttack() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(35, ctx.currentTime + 0.35);

      const vol = 0.35 * this.mixer.getChannelVolume('sfx');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(this.getChannel());

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {}
  }
}

export const SFXManager = new SFXManagerSystem();
export default SFXManager;
