/**
 * AERVYN: Echoes of Time - Adaptive Music Engine
 * Multi-layer procedural synthesizer for continuous, non-repetitive musical scoring.
 * Dynamically adapts between EXPLORATION, MYSTERY, COMBAT, BOSS (Phases 1-3), VICTORY, and CINEMATICS.
 */

import AudioMixer from './AudioMixer';

class MusicManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.currentState = 'EXPLORATION';
    this.isPlaying = false;
    this.nodes = null;
    this.intervalId = null;
    this.chordStep = 0;

    // AERVYN Modal Scale (D Dorian / Minor: D, E, F, G, A, B, C)
    this.chords = [
      [73.42, 110.0, 146.83, 220.0],   // D2, A2, D3, A3 (Root Mystery)
      [65.41, 98.0, 130.81, 196.0],    // C2, G2, C3, G3 (Seventh Suspense)
      [87.31, 130.81, 174.61, 261.63], // F2, C3, F3, C4 (Third Hope)
      [98.0, 146.83, 196.0, 293.66],   // G2, D3, G3, D4 (Fourth Tension)
    ];
  }

  start(initialState = 'EXPLORATION') {
    if (this.isPlaying) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    this.currentState = initialState;
    this.isPlaying = true;

    try {
      // 1. Layer Gain Nodes
      const musicBus = this.mixer.getChannel('music');
      const padGain = ctx.createGain();
      const pulseGain = ctx.createGain();
      const bossGain = ctx.createGain();

      padGain.connect(musicBus);
      pulseGain.connect(musicBus);
      bossGain.connect(musicBus);

      // 2. Continuous Harmonic Drone Oscillators
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(73.42, ctx.currentTime);
      osc2.frequency.setValueAtTime(110.0, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(550, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(padGain);

      osc1.start();
      osc2.start();

      this.nodes = { padGain, pulseGain, bossGain, osc1, osc2, filter };
      this.applyStateGains(initialState, 0.1);

      // 3. Adaptive Chord Progression Loop (every 6 seconds)
      this.intervalId = setInterval(() => {
        if (!this.isPlaying || !this.nodes || !ctx) return;
        this.chordStep = (this.chordStep + 1) % this.chords.length;
        const chord = this.chords[this.chordStep];

        // Smoothly glide pad oscillators to new chord frequencies
        this.nodes.osc1.frequency.exponentialRampToValueAtTime(chord[0], ctx.currentTime + 1.8);
        this.nodes.osc2.frequency.exponentialRampToValueAtTime(chord[1], ctx.currentTime + 1.8);

        // In combat/boss states, trigger driving staccato pulses
        if (this.currentState.startsWith('COMBAT') || this.currentState.startsWith('BOSS')) {
          this.triggerPulse(chord[2]);
        }
      }, 5500);

    } catch {}
  }

  triggerPulse(freq = 146.83) {
    if (!this.nodes || !this.isPlaying) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + 0.22);

      const isBoss = this.currentState.startsWith('BOSS');
      const vol = isBoss ? 0.22 : 0.12;

      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

      osc.connect(gain);
      gain.connect(this.nodes.pulseGain);

      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } catch {}
  }

  setState(newState, crossfadeTime = 1.4) {
    if (this.currentState === newState) return;
    this.currentState = newState;
    this.applyStateGains(newState, crossfadeTime);
  }

  applyStateGains(state, duration = 1.0) {
    if (!this.nodes) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const { padGain, pulseGain, bossGain, filter } = this.nodes;

    padGain.gain.cancelScheduledValues(now);
    pulseGain.gain.cancelScheduledValues(now);
    bossGain.gain.cancelScheduledValues(now);
    filter.frequency.cancelScheduledValues(now);

    switch (state) {
      case 'EXPLORATION':
        padGain.gain.linearRampToValueAtTime(0.12, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.0, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        filter.frequency.exponentialRampToValueAtTime(520, now + duration);
        break;

      case 'MYSTERY':
      case 'STORY':
        padGain.gain.linearRampToValueAtTime(0.15, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.0, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        filter.frequency.exponentialRampToValueAtTime(380, now + duration);
        break;

      case 'COMBAT':
        padGain.gain.linearRampToValueAtTime(0.08, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.25, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        filter.frequency.exponentialRampToValueAtTime(950, now + duration);
        break;

      case 'BOSS_PHASE_1':
      case 'BOSS':
        padGain.gain.linearRampToValueAtTime(0.1, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.28, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.15, now + duration);
        filter.frequency.exponentialRampToValueAtTime(1200, now + duration);
        break;

      case 'BOSS_PHASE_2':
        padGain.gain.linearRampToValueAtTime(0.12, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.35, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.25, now + duration);
        filter.frequency.exponentialRampToValueAtTime(1600, now + duration);
        break;

      case 'BOSS_PHASE_3':
        padGain.gain.linearRampToValueAtTime(0.14, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.42, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.35, now + duration);
        filter.frequency.exponentialRampToValueAtTime(2200, now + duration);
        break;

      case 'VICTORY':
        padGain.gain.linearRampToValueAtTime(0.18, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.0, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        filter.frequency.exponentialRampToValueAtTime(1100, now + duration);
        break;

      case 'DEFEAT':
        padGain.gain.linearRampToValueAtTime(0.05, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.0, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        filter.frequency.exponentialRampToValueAtTime(240, now + duration);
        break;

      default:
        padGain.gain.linearRampToValueAtTime(0.12, now + duration);
        pulseGain.gain.linearRampToValueAtTime(0.0, now + duration);
        bossGain.gain.linearRampToValueAtTime(0.0, now + duration);
        break;
    }
  }

  stop(fadeDuration = 0.8) {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    if (!this.isPlaying && !this.nodes) return;

    const closingNodes = this.nodes;
    this.nodes = null;
    this.isPlaying = false;

    if (closingNodes) {
      try {
        const ctx = this.mixer.getContext();
        if (ctx) {
          const now = ctx.currentTime;
          [closingNodes.padGain, closingNodes.pulseGain, closingNodes.bossGain].forEach((g) => {
            if (g) {
              g.gain.cancelScheduledValues(now);
              g.gain.setValueAtTime(Math.max(0.001, g.gain.value || 0.01), now);
              g.gain.linearRampToValueAtTime(0.001, now + fadeDuration);
            }
          });

          setTimeout(() => {
            try {
              closingNodes.osc1?.stop();
              closingNodes.osc2?.stop();
              closingNodes.padGain?.disconnect();
              closingNodes.pulseGain?.disconnect();
              closingNodes.bossGain?.disconnect();
            } catch {}
          }, fadeDuration * 1000 + 30);
        }
      } catch {
        try {
          closingNodes.osc1?.stop();
          closingNodes.osc2?.stop();
        } catch {}
      }
    }
  }
}

export const MusicManager = new MusicManagerSystem();
export default MusicManager;
