/**
 * AERVYN: Echoes of Time - Layered Environmental Ambience Manager
 * Generates continuous epoch-specific atmospheres (Wind, Rain, Storms, Cosmic Void)
 * routed through the dedicated AMBIENT audio channel.
 */

import AudioMixer from './AudioMixer';

class AmbientManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.currentWorld = null;
    this.nodes = null;
    this.running = false;
  }

  startWorldAmbience(worldId = 'world_1', fadeTime = 1.2) {
    if (this.currentWorld === worldId && this.running) return;
    this.stopAmbience(0.6);

    const ctx = this.mixer.getContext();
    if (!ctx) return;

    this.currentWorld = worldId;
    this.running = true;

    try {
      const ambientBus = this.mixer.getChannel('ambient');
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + fadeTime);
      masterGain.connect(ambientBus);

      // Pink Noise Generator for Wind/Rain
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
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

      // Configure atmospheric frequency profile per epoch
      let osc1Freq = 73.42;
      let osc2Freq = 110.0;

      if (worldId === 'world_1') {
        // Ancient Forest Wind
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, ctx.currentTime);
        osc1Freq = 65.41; // C2
        osc2Freq = 98.0;  // G2
      } else if (worldId === 'world_2') {
        // Broken City Rain & 60Hz Electrical Hum
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(850, ctx.currentTime);
        osc1Freq = 60.0;  // 60Hz Electrical hum
        osc2Freq = 120.0; // 120Hz Harmonic
      } else if (worldId === 'world_3') {
        // High Altitude Cosmic Void & Storm
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(420, ctx.currentTime);
        osc1Freq = 55.0;  // A1
        osc2Freq = 110.0; // A2
      } else {
        // Zero Horizon Celestial Drone
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(280, ctx.currentTime);
        osc1Freq = 73.42; // D2
        osc2Freq = 146.83;// D3
      }

      noiseSource.connect(filter);
      filter.connect(masterGain);
      noiseSource.start();

      // Sub-harmonic resonant drone oscillators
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
    } catch {}
  }

  stopAmbience(fadeDuration = 0.8) {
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
          Math.max(0.001, closingNodes.masterGain.gain.value || 0.25),
          now
        );
        closingNodes.masterGain.gain.linearRampToValueAtTime(0.001, now + fadeDuration);
        setTimeout(() => {
          try {
            closingNodes.noiseSource?.stop();
            closingNodes.osc1?.stop();
            closingNodes.osc2?.stop();
            closingNodes.masterGain?.disconnect();
          } catch {}
        }, fadeDuration * 1000 + 30);
      }
    } catch {
      try {
        closingNodes.noiseSource?.stop();
        closingNodes.osc1?.stop();
        closingNodes.osc2?.stop();
      } catch {}
    }
  }
}

export const AmbientManager = new AmbientManagerSystem();
export default AmbientManager;
