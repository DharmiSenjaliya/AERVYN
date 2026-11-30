/**
 * AERVYN: Echoes of Time - Multi-Channel Audio Mixer
 * Provides 7 independent Web Audio gain busses (MASTER, MUSIC, AMBIENT, SFX, VOICE, UI, CINEMATIC)
 * with dynamic ducking, time dilation filters, smooth volume ramps, and mobile autoplay unlocking.
 */

class AudioMixerSystem {
  constructor() {
    this.ctx = null;
    this.channels = {};
    this.volumes = {
      master: 0.8,
      music: 0.6,
      ambient: 0.7,
      sfx: 0.8,
      voice: 0.9,
      ui: 0.75,
      cinematic: 0.85
    };
    this.isMuted = false;
    this.unlocked = false;
    this.timeFilterNode = null;
    this.duckedChannels = new Map();

    // Load initial volumes from localStorage safely
    this.loadPersistedSettings();
  }

  loadPersistedSettings() {
    try {
      const stored = localStorage.getItem('aervyn_game_settings_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.masterVolume !== undefined) this.volumes.master = parsed.masterVolume / 100;
        if (parsed.musicVolume !== undefined) this.volumes.music = parsed.musicVolume / 100;
        const amb = parsed.ambientVolume !== undefined ? parsed.ambientVolume : parsed.ambienceVolume;
        if (amb !== undefined) this.volumes.ambient = amb / 100;
        if (parsed.sfxVolume !== undefined) this.volumes.sfx = parsed.sfxVolume / 100;
        if (parsed.voiceVolume !== undefined) this.volumes.voice = parsed.voiceVolume / 100;
        if (parsed.uiVolume !== undefined) this.volumes.ui = parsed.uiVolume / 100;
        if (parsed.cinematicVolume !== undefined) this.volumes.cinematic = parsed.cinematicVolume / 100;
        if (parsed.muted !== undefined) this.isMuted = Boolean(parsed.muted);
      }
    } catch {}
  }

  getContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupBusses();
        this.setupAutoplayUnlock();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  setupBusses() {
    if (!this.ctx) return;

    // 1. Time Freeze Global Filter (Lowpass dilation)
    this.timeFilterNode = this.ctx.createBiquadFilter();
    this.timeFilterNode.type = 'lowpass';
    this.timeFilterNode.frequency.setValueAtTime(22050, this.ctx.currentTime); // Wide open
    this.timeFilterNode.connect(this.ctx.destination);

    // 2. Master Bus
    const masterGain = this.ctx.createGain();
    const masterVol = this.isMuted ? 0 : this.volumes.master;
    masterGain.gain.setValueAtTime(masterVol, this.ctx.currentTime);
    masterGain.connect(this.timeFilterNode);
    this.channels.master = masterGain;

    // 3. Sub-Channels
    const subChannels = ['music', 'ambient', 'sfx', 'voice', 'ui', 'cinematic'];
    for (const ch of subChannels) {
      const gainNode = this.ctx.createGain();
      const vol = this.isMuted ? 0 : (this.volumes[ch] !== undefined ? this.volumes[ch] : 0.8);
      gainNode.gain.setValueAtTime(vol, this.ctx.currentTime);
      gainNode.connect(this.channels.master);
      this.channels[ch] = gainNode;
    }
  }

  setupAutoplayUnlock() {
    if (this.unlocked || typeof window === 'undefined') return;

    const unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          this.unlocked = true;
        }).catch(() => {});
      } else {
        this.unlocked = true;
      }

      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('click', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
  }

  getChannel(channelName) {
    this.getContext();
    return this.channels[channelName] || this.channels.master || this.ctx?.destination;
  }

  setChannelVolume(channel, volume, rampTime = 0.05) {
    this.volumes[channel] = Math.max(0, Math.min(1, volume));
    if (this.isMuted) return;

    const node = this.channels[channel];
    if (node && this.ctx) {
      const target = this.duckedChannels.has(channel)
        ? this.volumes[channel] * this.duckedChannels.get(channel)
        : this.volumes[channel];
      node.gain.cancelScheduledValues(this.ctx.currentTime);
      node.gain.linearRampToValueAtTime(target, this.ctx.currentTime + rampTime);
    }
  }

  getChannelVolume(channel) {
    return this.volumes[channel] !== undefined ? this.volumes[channel] : 0.8;
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (!this.channels.master || !this.ctx) return;

    const target = this.isMuted ? 0 : this.volumes.master;
    this.channels.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.channels.master.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.08);
  }

  duckChannel(channel, duckRatio = 0.35, rampTime = 0.3) {
    if (!this.channels[channel] || !this.ctx) return;
    this.duckedChannels.set(channel, duckRatio);

    if (!this.isMuted) {
      const target = this.volumes[channel] * duckRatio;
      this.channels[channel].gain.cancelScheduledValues(this.ctx.currentTime);
      this.channels[channel].gain.linearRampToValueAtTime(target, this.ctx.currentTime + rampTime);
    }
  }

  unduckChannel(channel, rampTime = 0.5) {
    if (!this.channels[channel] || !this.ctx) return;
    this.duckedChannels.delete(channel);

    if (!this.isMuted) {
      const target = this.volumes[channel];
      this.channels[channel].gain.cancelScheduledValues(this.ctx.currentTime);
      this.channels[channel].gain.linearRampToValueAtTime(target, this.ctx.currentTime + rampTime);
    }
  }

  // Time Freeze Lowpass Filter Effect
  setTimeFreezeFilter(active, rampTime = 0.25) {
    if (!this.timeFilterNode || !this.ctx) return;
    const targetFreq = active ? 480 : 22050;
    this.timeFilterNode.frequency.cancelScheduledValues(this.ctx.currentTime);
    this.timeFilterNode.frequency.exponentialRampToValueAtTime(targetFreq, this.ctx.currentTime + rampTime);
  }
}

export const AudioMixer = new AudioMixerSystem();
export default AudioMixer;
