import { useState, useEffect } from 'react';
import GraphicsQualityManager from './GraphicsQualityManager';
import GameState from './GameState';

/**
 * Reactive Hook for 3D Engine Graphics Quality Options
 * Subscribes directly to GraphicsQualityManager and GameState
 * to provide live, reactive settings for shadow maps, antialiasing,
 * particle density, light shafts, water shaders, and post effects.
 */
export default function useGraphicsSettings() {
  const [settings, setSettings] = useState(() => GraphicsQualityManager.getSettings());

  useEffect(() => {
    // 1. Subscribe to GraphicsQualityManager
    const unsubGqm = GraphicsQualityManager.subscribe((newSettings) => {
      setSettings(newSettings);
    });

    // 2. Synchronize from GameState settings changes if adjusted via PauseMenu / GameSettings
    const unsubState = GameState.subscribe((state) => {
      const q = state.settings?.graphicsQuality;
      if (q && q !== GraphicsQualityManager.getQuality()) {
        GraphicsQualityManager.setQuality(q);
      }
    });

    return () => {
      unsubGqm();
      unsubState();
    };
  }, []);

  return settings;
}
