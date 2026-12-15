/**
 * AERVYN: Echoes of Time - Adaptive Music Engine
 * Multi-layer procedural synthesizer supporting 9 distinct game music states:
 * MAIN_MENU, EXPLORATION, ANCIENT_TEMPLE, MYSTERY, COMBAT, BOSS (1-3), VICTORY, DEFEAT, TIME_TRAVEL
 * with smooth linear gain crossfades and zero abrupt cuts.
 */

import AudioMixer from './AudioMixer';

export const MUSIC_STATES = [
  'MAIN_MENU',
  'EXPLORATION',
  'ANCIENT_TEMPLE',
  'MYSTERY',
  'COMBAT',
  'BOSS',
  'VICTORY',
  'DEFEAT',
  'TIME_TRAVEL'
];

class MusicManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.currentState = 'EXPLORATION';
    this.isPlaying = false;
    this.nodes = null;
    this.intervalId = null;
    this.chordStep = 0;

    // AERVYN D Dorian Modal Voicings (Original procedural scoring)
    this.chords = [
      [73.42, 110.0, 146.83, 220.0],   // D2, A2, D3, A3
      [65.41, 98.0, 130.81, 196.0],    // C2, G2, C3, G3
      [87.31, 130.81, 174.61, 261.63], // F2, C3, F3, C4
      [98.0, 146.83, 196.0, 293.66]    // G2, D3, G3, D4
    ];
  }

  start(initialState = 'EXPLORATION') {
    if (this.isPlaying) {
      this.setState(initialState);
      return;
    }
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    this.currentState = initialState;
    this.isPlaying = true;

    try {
      const musicBus = this.mixer.getChannel('music');
      const padGain = ctx.createGain();
      const pulseGain = ctx.createGain();
      const bossGain = ctx.createGain();
      const shimmerGain = ctx.createGain();

      padGain.gain.setValueAtTime(0.001, ctx.currentTime);
      pulseGain.gain.setValueAtTime(0.001, ctx.currentTime);
      bossGain.gain.setValueAtTime(0.001, ctx.currentTime);
      shimmerGain.gain.setValueAtTime(0.001, ctx.currentTime);

      padGain.connect(musicBus);
      pulseGain.connect(musicBus);
      bossGain.connect(musicBus);
      shimmerGain.connect(musicBus);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const shimmerOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      shimmerOsc.type = 'sine';
      osc1.frequency.setValueAtTime(73.42, ctx.currentTime);
      osc2.frequency.setValueAtTime(110.0, ctx.currentTime);
      shimmerOsc.frequency.setValueAtTime(293.66, ctx.currentTime);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(550, ctx.currentTime);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(padGain);
      shimmerOsc.connect(shimmerGain);

      osc1.start();
      osc2.start();
      shimmerOsc.start();

      this.nodes = { padGain, pulseGain, bossGain, shimmerGain, osc1, osc2, shimmerOsc, filter };
      this.applyStateGains(initialState, 0.8);

      this.intervalId = setInterval(() => {
        if (!this.isPlaying || !this.nodes || !ctx) return;
        this.chordStep = (this.chordStep + 1) % this.chords.length;
        const chord = this.chords[this.chordStep];

        const t = ctx.currentTime;
        this.nodes.osc1.frequency.exponentialRampToValueAtTime(Math.max(20, chord[0]), t + 1.8);
        this.nodes.osc2.frequency.exponentialRampToValueAtTime(Math.max(20, chord[1]), t + 1.8);
        this.nodes.shimmerOsc.frequency.exponentialRampToValueAtTime(
          Math.max(40, this.currentState === 'VICTORY' ? chord[3] * 1.5 : chord[3]),
          t + 1.6
        );

        if (this.currentState.startsWith('COMBAT') || this.currentState.startsWith('BOSS')) {
          this.triggerPulse(chord[2]);
        }
      }, 4200);
    } catch {
      this.isPlaying = false;
    }
  }

  triggerPulse(freq = 146.83) {
    if (!this.nodes || !this.isPlaying || !this.mixer.canSpawnVoice()) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freq * 0.5), now + 0.22);

      const isBoss = this.currentState.startsWith('BOSS');
      const vol = isBoss ? 0.2 : 0.12;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.nodes.pulseGain);
      this.mixer.trackVoice(0.24);
      osc.start(now);
      osc.stop(now + 0.23);
    } catch {
      // ignore interrupted context
    }
  }

  setState(newState, crossfadeTime = 1.2) {
    if (this.currentState === newState) return;
    this.currentState = newState;
    this.applyStateGains(newState, crossfadeTime);
  }

  applyStateGains(state, duration = 1.0) {
    if (!this.nodes) return;
    const ctx = this.mixer.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const { padGain, pulseGain, bossGain, shimmerGain, filter } = this.nodes;

    [padGain, pulseGain, bossGain, shimmerGain].forEach((g) => g?.gain.cancelScheduledValues(now));
    filter.frequency.cancelScheduledValues(now);

    let pad;
    let pulse = 0.0;
    let boss = 0.0;
    let shimmer = 0.02;
    let cutoff;

    switch (state) {
      case 'MAIN_MENU':
        pad = 0.1;
        shimmer = 0.045;
        cutoff = 680;
        break;
      case 'ANCIENT_TEMPLE':
        pad = 0.14;
        shimmer = 0.03;
        cutoff = 360;
        break;
      case 'MYSTERY':
      case 'STORY':
        pad = 0.14;
        shimmer = 0.05;
        cutoff = 440;
        break;
      case 'TIME_TRAVEL':
        pad = 0.12;
        shimmer = 0.09;
        cutoff = 1350;
        break;
      case 'COMBAT':
        pad = 0.08;
        pulse = 0.24;
        cutoff = 950;
        break;
      case 'BOSS':
      case 'BOSS_PHASE_1':
        pad = 0.1;
        pulse = 0.28;
        boss = 0.15;
        cutoff = 1200;
        break;
      case 'BOSS_PHASE_2':
        pad = 0.12;
        pulse = 0.34;
        boss = 0.24;
        shimmer = 0.04;
        cutoff = 1600;
        break;
      case 'BOSS_PHASE_3':
        pad = 0.14;
        pulse = 0.4;
        boss = 0.32;
        shimmer = 0.06;
        cutoff = 2100;
        break;
      case 'VICTORY':
        pad = 0.17;
        shimmer = 0.08;
        cutoff = 1150;
        break;
      case 'DEFEAT':
        pad = 0.06;
        shimmer = 0.0;
        cutoff = 240;
        break;
      case 'EXPLORATION':
      default:
        pad = 0.12;
        shimmer = 0.025;
        cutoff = 540;
        break;
    }

    padGain.gain.linearRampToValueAtTime(pad, now + duration);
    pulseGain.gain.linearRampToValueAtTime(pulse, now + duration);
    bossGain.gain.linearRampToValueAtTime(boss, now + duration);
    shimmerGain?.gain.linearRampToValueAtTime(shimmer, now + duration);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff), now + duration);
  }

  stop(fadeDuration = 0.6) {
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
          [closingNodes.padGain, closingNodes.pulseGain, closingNodes.bossGain, closingNodes.shimmerGain].forEach((g) => {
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
              closingNodes.shimmerOsc?.stop();
              closingNodes.padGain?.disconnect();
              closingNodes.pulseGain?.disconnect();
              closingNodes.bossGain?.disconnect();
              closingNodes.shimmerGain?.disconnect();
            } catch {
              // ignore cleanup errors
            }
          }, fadeDuration * 1000 + 30);
        }
      } catch {
        try {
          closingNodes.osc1?.stop();
          closingNodes.osc2?.stop();
          closingNodes.shimmerOsc?.stop();
        } catch {
          // ignore
        }
      }
    }
  }
}

export const MusicManager = new MusicManagerSystem();
export default MusicManager;
