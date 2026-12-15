/**
 * AERVYN: Echoes of Time - Audio Preferences & Persistence Manager
 * Syncs Master, Music, SFX, Ambient, Voice, and Mute preferences cleanly
 * with localStorage (`aervyn_game_settings_v2`) and live AudioMixer busses.
 */

import AudioMixer from './AudioMixer';

const STORAGE_KEY = 'aervyn_game_settings_v2';

export const DEFAULT_AUDIO_SETTINGS = {
  masterVolume: 80,
  musicVolume: 60,
  sfxVolume: 80,
  ambientVolume: 70,
  voiceVolume: 85,
  uiVolume: 75,
  muted: false
};

class AudioSettingsManager {
  constructor() {
    this.subscribers = new Set();
    this.settings = { ...DEFAULT_AUDIO_SETTINGS };
    this.load();
  }

  load() {
    if (typeof localStorage === 'undefined') return this.settings;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.settings = {
          masterVolume: this._clampPct(parsed.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
          musicVolume: this._clampPct(parsed.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
          sfxVolume: this._clampPct(parsed.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
          ambientVolume: this._clampPct(
            parsed.ambientVolume ?? parsed.ambienceVolume,
            DEFAULT_AUDIO_SETTINGS.ambientVolume
          ),
          voiceVolume: this._clampPct(parsed.voiceVolume, DEFAULT_AUDIO_SETTINGS.voiceVolume),
          uiVolume: this._clampPct(parsed.uiVolume, DEFAULT_AUDIO_SETTINGS.uiVolume),
          muted: Boolean(parsed.muted)
        };
      }
    } catch {
      // Ignore storage access restrictions
    }
    this.applyToMixer();
    return { ...this.settings };
  }

  _clampPct(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(100, Math.round(n)));
  }

  getSettings() {
    return { ...this.settings };
  }

  update(partial = {}, persist = true) {
    this.settings = {
      ...this.settings,
      ...(partial.masterVolume !== undefined ? { masterVolume: this._clampPct(partial.masterVolume, this.settings.masterVolume) } : {}),
      ...(partial.musicVolume !== undefined ? { musicVolume: this._clampPct(partial.musicVolume, this.settings.musicVolume) } : {}),
      ...(partial.sfxVolume !== undefined ? { sfxVolume: this._clampPct(partial.sfxVolume, this.settings.sfxVolume) } : {}),
      ...(partial.ambientVolume !== undefined ? { ambientVolume: this._clampPct(partial.ambientVolume, this.settings.ambientVolume) } : {}),
      ...(partial.ambienceVolume !== undefined ? { ambientVolume: this._clampPct(partial.ambienceVolume, this.settings.ambientVolume) } : {}),
      ...(partial.voiceVolume !== undefined ? { voiceVolume: this._clampPct(partial.voiceVolume, this.settings.voiceVolume) } : {}),
      ...(partial.uiVolume !== undefined ? { uiVolume: this._clampPct(partial.uiVolume, this.settings.uiVolume) } : {}),
      ...(partial.muted !== undefined ? { muted: Boolean(partial.muted) } : {})
    };

    this.applyToMixer();
    if (persist) {
      this.save();
    }
    this.notify();
    return this.getSettings();
  }

  applyToMixer() {
    AudioMixer.setChannelVolume('master', this.settings.masterVolume / 100);
    AudioMixer.setChannelVolume('music', this.settings.musicVolume / 100);
    AudioMixer.setChannelVolume('sfx', this.settings.sfxVolume / 100);
    AudioMixer.setChannelVolume('ambient', this.settings.ambientVolume / 100);
    AudioMixer.setChannelVolume('voice', this.settings.voiceVolume / 100);
    AudioMixer.setChannelVolume('ui', this.settings.uiVolume / 100);
    AudioMixer.setMuted(this.settings.muted);
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      const existingRaw = localStorage.getItem(STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          ...existing,
          masterVolume: this.settings.masterVolume,
          musicVolume: this.settings.musicVolume,
          sfxVolume: this.settings.sfxVolume,
          ambientVolume: this.settings.ambientVolume,
          ambienceVolume: this.settings.ambientVolume,
          voiceVolume: this.settings.voiceVolume,
          uiVolume: this.settings.uiVolume,
          muted: this.settings.muted
        })
      );
    } catch {
      // Ignore quota errors
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    const snap = this.getSettings();
    for (const cb of this.subscribers) cb(snap);
  }
}

export const AudioSettings = new AudioSettingsManager();
export default AudioSettings;
