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

  // Update 3D AudioListener position & orientation smoothly for directional spatial audio
  setListenerTransform(position, forward = null, up = null) {
    const ctx = this.mixer.ctx;
    if (!ctx || !ctx.listener || !position) return;
    try {
      const l = ctx.listener;
      const now = ctx.currentTime;
      const px = position.x ?? position[0] ?? 0;
      const py = position.y ?? position[1] ?? 0;
      const pz = position.z ?? position[2] ?? 0;

      if (l.positionX) {
        l.positionX.setValueAtTime(px, now);
        l.positionY.setValueAtTime(py, now);
        l.positionZ.setValueAtTime(pz, now);
      } else if (l.setPosition) {
        l.setPosition(px, py, pz);
      }

      if (forward) {
        const fx = forward.x ?? forward[0] ?? 0;
        const fy = forward.y ?? forward[1] ?? 0;
        const fz = forward.z ?? forward[2] ?? -1;
        const ux = up?.x ?? up?.[0] ?? 0;
        const uy = up?.y ?? up?.[1] ?? 1;
        const uz = up?.z ?? up?.[2] ?? 0;
        if (l.forwardX) {
          l.forwardX.setValueAtTime(fx, now);
          l.forwardY.setValueAtTime(fy, now);
          l.forwardZ.setValueAtTime(fz, now);
          l.upX.setValueAtTime(ux, now);
          l.upY.setValueAtTime(uy, now);
          l.upZ.setValueAtTime(uz, now);
        } else if (l.setOrientation) {
          l.setOrientation(fx, fy, fz, ux, uy, uz);
        }
      }
    } catch {
      // Ignore partial Web Audio listener implementations
    }
  }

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
    } catch {
      // ignore audio context unavailability
    }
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
    } catch {
      // ignore audio context unavailability
    }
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
    } catch {
      // ignore audio context unavailability
    }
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
    } catch {
      // ignore audio context unavailability
    }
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
    } catch {
      // ignore audio context unavailability
    }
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
    } catch {
      // ignore audio context unavailability
    }
  }

  // Complete Audio Cleanup across Scene / World Transitions
  cleanup() {
    this.mixer.unduckChannel('music');
    this.mixer.unduckChannel('ambient');
  }
}

export const AudioManager = new AudioManagerSystem();
export default AudioManager;
