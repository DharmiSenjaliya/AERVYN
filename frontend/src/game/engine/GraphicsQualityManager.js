/**
 * AERVYN: Echoes of Time - Global Graphics Quality & Render Performance Manager
 * Controls real WebGL parameters across LOW, MEDIUM, HIGH, and ULTRA presets:
 * shadow maps, particle density, water shaders, fog fidelity, light shafts,
 * antialiasing, texture filtering, and mobile performance scaling.
 */

class GraphicsQualityManagerSystem {
  constructor() {
    this.subscribers = new Set();
    this.isMobileDevice = typeof window !== 'undefined' && (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 840
    );

    // Initial preset selection (safe fallback for mobile)
    const initialPreset = this.loadSavedPreset() || (this.isMobileDevice ? 'medium' : 'high');
    this.currentPreset = initialPreset;
    this.settings = this.computeSettings(initialPreset);
  }

  loadSavedPreset() {
    try {
      return localStorage.getItem('aervyn_graphics_quality');
    } catch {
      return null;
    }
  }

  computeSettings(preset) {
    const isLow = preset === 'low';
    const isMed = preset === 'medium';
    const isHigh = preset === 'high';
    const isUltra = preset === 'ultra';

    return {
      quality: preset,
      isMobile: this.isMobileDevice,

      // Resolution & Canvas Rendering
      dpr: isLow ? 0.75 : (isMed ? 1.0 : (isHigh ? [1, 1.5] : [1, 2.0])),
      antialias: !isLow,
      powerPreference: isLow ? 'default' : 'high-performance',
      toneMappingExposure: isLow ? 1.05 : 1.15,

      // Shadow Engine
      shadows: !isLow,
      shadowMapSize: isLow ? 512 : (isMed ? 1024 : (isHigh ? 2048 : 4096)),
      shadowBias: -0.00015,
      shadowFar: isLow ? 50 : (isMed ? 75 : 100),

      // Particle & VFX Systems
      particleDensity: isLow ? 0.3 : (isMed ? 0.65 : (isHigh ? 1.0 : 1.4)),
      weatherParticleCount: isLow ? 40 : (isMed ? 120 : (isHigh ? 260 : 420)),
      ambientDustCount: isLow ? 60 : (isMed ? 140 : (isHigh ? 240 : 360)),
      combatVfxDetail: isLow ? 'basic' : (isMed ? 'enhanced' : 'cinematic'),

      // Environmental Fidelity
      environmentDetail: isLow ? 0.45 : (isMed ? 0.75 : (isHigh ? 1.0 : 1.25)),
      starCount: isLow ? 800 : (isMed ? 1800 : (isHigh ? 3200 : 4800)),
      foliageAnimation: !isLow,
      waterDetail: isLow ? 'simple' : (isMed ? 'animated' : 'full'),
      waterDistortion: !isLow,

      // Atmosphere, Fog & Lighting
      fogQuality: isLow ? 'linear' : (isMed ? 'smooth' : 'volumetric'),
      lightShafts: !isLow,
      temporalAnomaliesFidelity: isLow ? 'low' : (isMed ? 'medium' : 'high'),
      distortionShaders: !isLow,
      postProcessing: !isLow,
      bloomIntensity: isLow ? 0 : (isMed ? 0.3 : (isHigh ? 0.55 : 0.75)),

      // Texture & Filtering
      anisotropy: isLow ? 1 : (isMed ? 4 : (isHigh ? 8 : 16)),
    };
  }

  getSettings() {
    return { ...this.settings };
  }

  getQuality() {
    return this.currentPreset;
  }

  setQuality(preset) {
    if (!['low', 'medium', 'high', 'ultra'].includes(preset)) {
      preset = 'high';
    }

    this.currentPreset = preset;
    this.settings = this.computeSettings(preset);

    try {
      localStorage.setItem('aervyn_graphics_quality', preset);
      // Synchronize with game settings v2
      const existing = localStorage.getItem('aervyn_game_settings_v2');
      if (existing) {
        const parsed = JSON.parse(existing);
        parsed.graphicsQuality = preset;
        parsed.shadowsEnabled = this.settings.shadows;
        localStorage.setItem('aervyn_game_settings_v2', JSON.stringify(parsed));
      }
    } catch {}

    this.notify();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:graphics-changed', {
          detail: { ...this.settings }
        })
      );
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    const s = this.getSettings();
    for (const sub of this.subscribers) {
      sub(s);
    }
  }
}

export const GraphicsQualityManager = new GraphicsQualityManagerSystem();
export default GraphicsQualityManager;
