/**
 * AERVYN: Echoes of Time - Master Audio Manager
 * Central hub coordinating AudioMixer channels, spatial attenuation,
 * UI interaction cues, scene cleanups, and mobile browser lifecycle.
 */

import AudioMixer from './AudioMixer';

class AudioManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.activeSpatialSources = new Set();
  }

  init() {
    this.mixer.getContext();
  }

  // Volume & Channel Controls
  setMasterVolume(vol) { this.mixer.setChannelVolume('master', vol); }
  setMusicVolume(vol) { this.mixer.setChannelVolume('music', vol); }
  setAmbientVolume(vol) { this.mixer.setChannelVolume('ambient', vol); }
  setSfxVolume(vol) { this.mixer.setChannelVolume('sfx', vol); }
  setVoiceVolume(vol) { this.mixer.setChannelVolume('voice', vol); }
  setUIVolume(vol) { this.mixer.setChannelVolume('ui', vol); }
  setCinematicVolume(vol) { this.mixer.setChannelVolume('cinematic', vol); }
  setMuted(muted) { this.mixer.setMuted(muted); }

  getMasterVolume() { return this.mixer.getChannelVolume('master'); }
  getMusicVolume() { return this.mixer.getChannelVolume('music'); }
  getAmbientVolume() { return this.mixer.getChannelVolume('ambient'); }
  getSfxVolume() { return this.mixer.getChannelVolume('sfx'); }
  getVoiceVolume() { return this.mixer.getChannelVolume('voice'); }
  getUIVolume() { return this.mixer.getChannelVolume('ui'); }
  getCinematicVolume() { return this.mixer.getChannelVolume('cinematic'); }
  isMuted() { return this.mixer.isMuted; }

  // Spatial Audio Distance Attenuation Helper
  calculateSpatialGain(sourcePos, listenerPos, maxDist = 25, rolloff = 1.8) {
    if (!sourcePos || !listenerPos) return 1.0;
    const dx = sourcePos[0] - listenerPos.x;
    const dy = (sourcePos[1] || 0) - listenerPos.y;
    const dz = sourcePos[2] - listenerPos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist >= maxDist) return 0.001;
    if (dist <= 1.0) return 1.0;

    // Smooth inverse exponential rolloff
    const factor = 1 - (dist / maxDist);
    return Math.pow(Math.max(0, factor), rolloff);
  }

  // UI Sound Synthesis (Clean, non-intrusive Web Audio)
  playUIHover() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.035);

      const vol = 0.04 * this.getUIVolume();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

      osc.connect(gain);
      gain.connect(this.mixer.getChannel('ui'));

      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch {}
  }

  playUIClick() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.05);

      const vol = 0.08 * this.getUIVolume();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.mixer.getChannel('ui'));

      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }

  playUIBack() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.07);

      const vol = 0.07 * this.getUIVolume();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);

      osc.connect(gain);
      gain.connect(this.mixer.getChannel('ui'));

      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch {}
  }

  playUISuccess() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const freqs = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.04);

        const vol = 0.07 * this.getUIVolume();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.setValueAtTime(vol, ctx.currentTime + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.04 + 0.16);

        osc.connect(gain);
        gain.connect(this.mixer.getChannel('ui'));

        osc.start(ctx.currentTime + idx * 0.04);
        osc.stop(ctx.currentTime + idx * 0.04 + 0.16);
      });
    } catch {}
  }

  playUIError() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(180, ctx.currentTime + 0.06);

      const vol = 0.09 * this.getUIVolume();
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);

      osc.connect(gain);
      gain.connect(this.mixer.getChannel('ui'));

      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch {}
  }

  playCheckpointSaved() {
    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const freqs = [659.25, 783.99, 1046.5]; // E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.05);

        const vol = 0.08 * this.getUIVolume();
        gain.gain.setValueAtTime(vol, ctx.currentTime + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.05 + 0.22);

        osc.connect(gain);
        gain.connect(this.mixer.getChannel('ui'));

        osc.start(ctx.currentTime + idx * 0.05);
        osc.stop(ctx.currentTime + idx * 0.05 + 0.22);
      });
    } catch {}
  }

  // Complete Audio Cleanup across Scene / World Transitions
  cleanup() {
    this.mixer.unduckChannel('music');
    this.mixer.unduckChannel('ambient');
  }
}

export const AudioManager = new AudioManagerSystem();
export default AudioManager;
