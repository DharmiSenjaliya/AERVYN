/**
 * AERVYN: Echoes of Time - Global Graphics Quality & Render Performance Manager
 * Controls real WebGL parameters across LOW, MEDIUM, HIGH, and ULTRA presets:
 * shadow maps, particle density, water shaders, fog/draw distance, light shafts,
 * antialiasing, texture anisotropy, target framerate, and hardware capability detection.
 */

class GraphicsQualityManagerSystem {
  constructor() {
    this.subscribers = new Set();
    this.isMobileDevice = typeof window !== 'undefined' && (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 840
    );

    this.capabilities = this.detectHardwareCapabilities();
    this.overrides = this.loadSavedOverrides();

    // Sensible initial preset based on detected hardware
    const savedPreset = this.loadSavedPreset();
    let initialPreset = savedPreset || (this.isMobileDevice ? 'medium' : 'high');
    if (initialPreset === 'ultra' && !this.capabilities.ultraSupported) {
      initialPreset = 'high';
    }

    this.currentPreset = initialPreset;
    this.settings = this.computeSettings(initialPreset, this.overrides);
  }

  detectHardwareCapabilities() {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return {
        webglSupported: true,
        webgl2Supported: true,
        maxTextureSize: 4096,
        hardwareConcurrency: 4,
        deviceMemory: 4,
        ultraSupported: true
      };
    }

    let webglSupported = false;
    let webgl2Supported = false;
    let maxTextureSize = 2048;

    try {
      const canvas = document.createElement('canvas');
      const gl2 = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false });
      const gl = gl2 || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        webglSupported = true;
        webgl2Supported = Boolean(gl2);
        maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
        const loseCtx = gl.getExtension('WEBGL_lose_context');
        if (loseCtx) loseCtx.loseContext();
      }
    } catch {
      webglSupported = false;
    }

    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;
    const ultraSupported = Boolean(
      webglSupported &&
      !this.isMobileDevice &&
      cores >= 4 &&
      memory >= 4 &&
      maxTextureSize >= 4096
    );

    return {
      webglSupported,
      webgl2Supported,
      maxTextureSize,
      hardwareConcurrency: cores,
      deviceMemory: memory,
      ultraSupported
    };
  }

  loadSavedPreset() {
    try {
      return localStorage.getItem('aervyn_graphics_quality');
    } catch {
      return null;
    }
  }

  loadSavedOverrides() {
    try {
      const stored = localStorage.getItem('aervyn_game_settings_v2');
      if (!stored) return {};
      const parsed = JSON.parse(stored);
      return {
        shadowsEnabled: typeof parsed.shadowsEnabled === 'boolean' ? parsed.shadowsEnabled : undefined,
        bloomEffects: typeof parsed.bloomEffects === 'boolean' ? parsed.bloomEffects : undefined,
        targetFps: parsed.targetFps || '60',
        reducedMotion: Boolean(parsed.reducedMotion)
      };
    } catch {
      return {};
    }
  }

  computeSettings(preset, overrides = {}) {
    if (preset === 'ultra' && !this.capabilities.ultraSupported) {
      preset = 'high';
    }

    const isLow = preset === 'low';
    const isMed = preset === 'medium';
    const isHigh = preset === 'high';
    const isUltra = preset === 'ultra';

    const baseShadows = !isLow;
    const shadowsEnabled = typeof overrides.shadowsEnabled === 'boolean' ? overrides.shadowsEnabled : baseShadows;
    const bloomEnabled = typeof overrides.bloomEffects === 'boolean' ? overrides.bloomEffects : !isLow;
    const targetFps = overrides.targetFps || (this.isMobileDevice ? '30' : '60');
    const reducedMotion = Boolean(overrides.reducedMotion);

    const drawDistanceMultiplier = isLow ? 0.72 : (isMed ? 0.9 : (isHigh ? 1.0 : 1.25));
    const maxDpr = this.isMobileDevice ? 1.25 : 2.0;
    const dpr = isLow ? 0.75 : (isMed ? 1.0 : (isHigh ? [1, Math.min(1.5, maxDpr)] : [1, maxDpr]));

    return {
      quality: preset,
      isMobile: this.isMobileDevice,
      capabilities: this.capabilities,
      ultraSupported: this.capabilities.ultraSupported,

      // Resolution & Canvas Rendering
      dpr,
      antialias: !isLow,
      powerPreference: isLow ? 'default' : 'high-performance',
      toneMappingExposure: isLow ? 1.05 : 1.15,
      targetFps,

      // Shadow Engine
      shadows: shadowsEnabled,
      shadowMapSize: isLow ? 512 : (isMed ? 1024 : (isHigh ? 2048 : Math.min(4096, this.capabilities.maxTextureSize))),
      shadowBias: -0.00015,
      shadowFar: Math.round((isLow ? 50 : (isMed ? 75 : 100)) * drawDistanceMultiplier),

      // Draw Distance & Fog
      drawDistanceMultiplier,
      cameraFar: Math.round(140 * drawDistanceMultiplier),
      fogFarOffset: drawDistanceMultiplier,

      // Particle & VFX Systems
      particleDensity: reducedMotion ? 0.25 : (isLow ? 0.3 : (isMed ? 0.65 : (isHigh ? 1.0 : 1.35))),
      weatherParticleCount: reducedMotion ? 30 : (isLow ? 40 : (isMed ? 120 : (isHigh ? 240 : 380))),
      ambientDustCount: reducedMotion ? 30 : (isLow ? 50 : (isMed ? 120 : (isHigh ? 220 : 320))),
      combatVfxDetail: isLow ? 'basic' : (isMed ? 'enhanced' : 'cinematic'),

      // Environmental Fidelity
      environmentDetail: isLow ? 0.45 : (isMed ? 0.75 : (isHigh ? 1.0 : 1.2)),
      starCount: isLow ? 700 : (isMed ? 1600 : (isHigh ? 2800 : 4200)),
      foliageAnimation: !isLow && !reducedMotion,
      waterDetail: isLow ? 'simple' : (isMed ? 'animated' : 'full'),
      waterDistortion: !isLow && !reducedMotion,

      // Atmosphere, Fog & Lighting
      fogQuality: isLow ? 'linear' : (isMed ? 'smooth' : 'volumetric'),
      lightShafts: !isLow && bloomEnabled,
      temporalAnomaliesFidelity: isLow ? 'low' : (isMed ? 'medium' : 'high'),
      distortionShaders: !isLow && !reducedMotion,
      postProcessing: bloomEnabled,
      bloomIntensity: !bloomEnabled ? 0 : (isLow ? 0 : (isMed ? 0.3 : (isHigh ? 0.55 : 0.75))),

      // Texture & Filtering
      anisotropy: isLow ? 1 : (isMed ? 4 : (isHigh ? 8 : 16))
    };
  }

  getCapabilities() {
    return { ...this.capabilities };
  }

  getSettings() {
    return { ...this.settings };
  }

  getQuality() {
    return this.currentPreset;
  }

  setQuality(preset, extraOverrides = null) {
    if (!['low', 'medium', 'high', 'ultra'].includes(preset)) {
      preset = 'high';
    }
    if (preset === 'ultra' && !this.capabilities.ultraSupported) {
      preset = 'high';
    }

    if (extraOverrides && typeof extraOverrides === 'object') {
      this.overrides = { ...this.overrides, ...extraOverrides };
    }

    this.currentPreset = preset;
    this.settings = this.computeSettings(preset, this.overrides);

    try {
      localStorage.setItem('aervyn_graphics_quality', preset);
      const existing = localStorage.getItem('aervyn_game_settings_v2');
      if (existing) {
        const parsed = JSON.parse(existing);
        parsed.graphicsQuality = preset;
        parsed.shadowsEnabled = this.settings.shadows;
        parsed.bloomEffects = this.settings.postProcessing;
        parsed.targetFps = this.settings.targetFps;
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

  applyOverrides(extraOverrides = {}) {
    this.setQuality(this.currentPreset, extraOverrides);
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
