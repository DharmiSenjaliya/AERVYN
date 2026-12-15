/**
 * AERVYN: Echoes of Time - Layered Environmental & Zone Ambience Manager
 * Generates world, epoch, and zone-reactive atmospheres (forest wind + wildlife/birds,
 * subterranean temple echoes, 1240 AD Past harmonics, rain/void) via the AMBIENT channel.
 */

import AudioMixer from './AudioMixer';

class AmbientManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.currentWorld = null;
    this.currentZoneProfile = 'outdoor'; // 'outdoor' | 'temple' | 'past'
    this.nodes = null;
    this.running = false;
    this.wildlifeInterval = null;
  }

  startWorldAmbience(worldId = 'world_1', fadeTime = 1.1) {
    if (this.currentWorld === worldId && this.running) return;
    this.stopAmbience(0.5);

    const ctx = this.mixer.getContext();
    if (!ctx) return;

    this.currentWorld = worldId;
    this.running = true;

    try {
      const ambientBus = this.mixer.getChannel('ambient');
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.095, ctx.currentTime + fadeTime);
      masterGain.connect(ambientBus);

      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2) * 0.14;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const filter = ctx.createBiquadFilter();

      let osc1Freq = 73.42;
      let osc2Freq = 110.0;

      if (worldId === 'world_1') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, ctx.currentTime);
        osc1Freq = 65.41;
        osc2Freq = 98.0;
      } else if (worldId === 'world_2') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(850, ctx.currentTime);
        osc1Freq = 60.0;
        osc2Freq = 120.0;
      } else if (worldId === 'world_3') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, ctx.currentTime);
        osc1Freq = 55.0;
        osc2Freq = 110.0;
      } else {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, ctx.currentTime);
        osc1Freq = 73.42;
        osc2Freq = 146.83;
      }

      noiseSource.connect(filter);
      filter.connect(masterGain);
      noiseSource.start();

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const droneGain = ctx.createGain();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(osc1Freq, ctx.currentTime);
      osc2.frequency.setValueAtTime(osc2Freq, ctx.currentTime);
      droneGain.gain.setValueAtTime(0.04, ctx.currentTime);

      osc1.connect(droneGain);
      osc2.connect(droneGain);
      droneGain.connect(masterGain);

      osc1.start();
      osc2.start();

      this.nodes = { masterGain, noiseSource, osc1, osc2, filter };

      // World 1 Wildlife / Bird Chirps outdoors & Water-Drop Echoes inside Underground Temple
      if (worldId === 'world_1') {
        this.wildlifeInterval = setInterval(() => {
          if (!this.running || this.mixer.isMuted) return;
          if (this.currentZoneProfile === 'temple') {
            this._triggerCaveDrip();
          } else {
            this._triggerBirdChirp();
          }
        }, 4800);
      }
    } catch {
      this.running = false;
    }
  }

  setZoneProfile(profile = 'outdoor') {
    if (this.currentZoneProfile === profile) return;
    this.currentZoneProfile = profile;
    if (!this.nodes || !this.running) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (profile === 'temple') {
      this.nodes.filter.frequency.exponentialRampToValueAtTime(190, now + 0.9);
      this.nodes.osc1.frequency.exponentialRampToValueAtTime(55.0, now + 0.9);
    } else if (profile === 'past') {
      this.nodes.filter.frequency.exponentialRampToValueAtTime(460, now + 0.9);
      this.nodes.osc1.frequency.exponentialRampToValueAtTime(73.42, now + 0.9);
    } else {
      this.nodes.filter.frequency.exponentialRampToValueAtTime(340, now + 0.9);
      this.nodes.osc1.frequency.exponentialRampToValueAtTime(65.41, now + 0.9);
    }
  }

  _triggerBirdChirp() {
    if (!this.mixer.canSpawnVoice()) return;
    const ctx = this.mixer.getContext();
    if (!ctx || !this.nodes?.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const base = 1800 + Math.random() * 900;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.14);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.025, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);

      osc.connect(g);
      g.connect(this.nodes.masterGain);
      this.mixer.trackVoice(0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // ignore
    }
  }

  _triggerCaveDrip() {
    if (!this.mixer.canSpawnVoice()) return;
    const ctx = this.mixer.getContext();
    if (!ctx || !this.nodes?.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.045);

      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.24);

      osc.connect(g);
      g.connect(this.nodes.masterGain);
      this.mixer.trackVoice(0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
  }

  stopAmbience(fadeDuration = 0.6) {
    if (this.wildlifeInterval) {
      clearInterval(this.wildlifeInterval);
      this.wildlifeInterval = null;
    }

    if (!this.running || !this.nodes) {
      this.running = false;
      this.nodes = null;
      return;
    }

    const closingNodes = this.nodes;
    this.nodes = null;
    this.running = false;

    try {
      const ctx = this.mixer.getContext();
      if (ctx && closingNodes.masterGain) {
        const now = ctx.currentTime;
        closingNodes.masterGain.gain.cancelScheduledValues(now);
        closingNodes.masterGain.gain.setValueAtTime(
          Math.max(0.001, closingNodes.masterGain.gain.value || 0.08),
          now
        );
        closingNodes.masterGain.gain.linearRampToValueAtTime(0.001, now + fadeDuration);
        setTimeout(() => {
          try {
            closingNodes.noiseSource?.stop();
            closingNodes.osc1?.stop();
            closingNodes.osc2?.stop();
            closingNodes.masterGain?.disconnect();
          } catch {
            // ignore
          }
        }, fadeDuration * 1000 + 30);
      }
    } catch {
      try {
        closingNodes.noiseSource?.stop();
        closingNodes.osc1?.stop();
        closingNodes.osc2?.stop();
      } catch {
        // ignore
      }
    }
  }
}

export const AmbientManager = new AmbientManagerSystem();
export default AmbientManager;
