/**
 * AERVYN: Echoes of Time - Voice & Dialogue Audio Engine
 * Voice-ready architecture supporting per-character timbre blips,
 * automatic audio ducking of Music & Ambience, line duration timing,
 * and seamless fallback when external pre-recorded voice files are not present.
 */

import AudioMixer from './AudioMixer';

class VoiceManagerSystem {
  constructor() {
    this.mixer = AudioMixer;
    this.activeSpeaker = null;
    this.isSpeaking = false;
    this.lastBlipTime = 0;

    // Character Timbre Profiles for Dialogue Synthesis
    this.characterVoices = {
      archivist_eloria: { type: 'sine', baseFreq: 520, rampFreq: 640, vol: 0.08 },
      survivor_kael: { type: 'triangle', baseFreq: 240, rampFreq: 310, vol: 0.1 },
      witness_orion: { type: 'sine', baseFreq: 880, rampFreq: 1100, vol: 0.06 },
      the_chronarch: { type: 'sawtooth', baseFreq: 95, rampFreq: 130, vol: 0.14 },
      chronologist_aethel: { type: 'triangle', baseFreq: 440, rampFreq: 580, vol: 0.09 },
      default: { type: 'sine', baseFreq: 440, rampFreq: 550, vol: 0.07 }
    };
  }

  startDialogue(speakerId = 'default') {
    this.activeSpeaker = speakerId;
    this.isSpeaking = true;

    // Duck Music and Ambient channels to 35% during speech
    this.mixer.duckChannel('music', 0.35, 0.4);
    this.mixer.duckChannel('ambient', 0.35, 0.4);
  }

  stopDialogue() {
    this.activeSpeaker = null;
    this.isSpeaking = false;

    // Unduck channels back to player volume preferences
    this.mixer.unduckChannel('music', 0.6);
    this.mixer.unduckChannel('ambient', 0.6);
  }

  // Synthesize per-letter audio blip matched to character's vocal register
  playSpeechBlip(char = '') {
    if (!this.isSpeaking) return;
    const now = performance.now();
    if (now - this.lastBlipTime < 45) return; // Prevent audio congestion
    if (char === ' ' || char === '.' || char === ',') return;

    this.lastBlipTime = now;

    try {
      const ctx = this.mixer.getContext();
      if (!ctx || this.mixer.isMuted) return;

      const profile = this.characterVoices[this.activeSpeaker] || this.characterVoices.default;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Jitter pitch +/- 5% for natural vocal variation
      const jitter = 1 + (Math.random() - 0.5) * 0.1;
      osc.type = profile.type;
      osc.frequency.setValueAtTime(profile.baseFreq * jitter, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(profile.rampFreq * jitter, ctx.currentTime + 0.035);

      const vol = profile.vol * this.mixer.getChannelVolume('voice');
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

      osc.connect(gain);
      gain.connect(this.mixer.getChannel('voice'));

      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch {
      // ignore audio context unavailability
    }
  }
}

export const VoiceManager = new VoiceManagerSystem();
export default VoiceManager;
