/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AudioSettings from '../game/audio/AudioSettings';
import { createAudioContextBridge, normalizeUnitVolume } from '../game/audio/AudioContextBridge';

const AudioContextState = createContext(null);

export function AudioProvider({ children }) {
  const [audioState, setAudioState] = useState(() => createAudioContextBridge().snapshot);

  useEffect(() => {
    const syncFromSettings = (next) => {
      setAudioState({
        muted: Boolean(next.muted),
        masterVolume: normalizeUnitVolume(next.masterVolume, 0.8),
        sfxVolume: normalizeUnitVolume(next.sfxVolume, 0.8),
        musicVolume: normalizeUnitVolume(next.musicVolume, 0.6),
        ambientVolume: normalizeUnitVolume(next.ambientVolume, 0.7)
      });
    };

    syncFromSettings(AudioSettings.getSettings());
    const unsub = AudioSettings.subscribe(syncFromSettings);
    return unsub;
  }, []);

  const value = useMemo(() => {
    const bridge = createAudioContextBridge();
    return {
      muted: audioState.muted,
      masterVolume: audioState.masterVolume,
      sfxVolume: audioState.sfxVolume,
      musicVolume: audioState.musicVolume,
      ambientVolume: audioState.ambientVolume,
      setMuted: bridge.setMuted,
      toggleMute: bridge.toggleMute,
      setMasterVolume: bridge.setMasterVolume,
      setSfxVolume: bridge.setSfxVolume,
      setMusicVolume: bridge.setMusicVolume,
      setAmbientVolume: bridge.setAmbientVolume,
      pause: bridge.pause,
      resume: bridge.resume,
      setMusicState: bridge.setMusicState,
      playClick: bridge.playClick,
      playPortal: bridge.playPortal,
      playTimeShift: bridge.playTimeShift,
      playSuccess: bridge.playSuccess,
      playLevelUp: bridge.playLevelUp
    };
  }, [audioState]);

  return <AudioContextState.Provider value={value}>{children}</AudioContextState.Provider>;
}

export function useAudio() {
  const context = useContext(AudioContextState);
  if (!context) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
}
