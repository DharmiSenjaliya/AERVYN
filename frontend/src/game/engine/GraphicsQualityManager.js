/**
 * AERVYN: Echoes of Time - Global Graphics Quality & Render Performance Manager
 * Controls real WebGL rendering parameters across LOW, MEDIUM, HIGH, and ULTRA presets
 * plus granular user overrides:
 * - Shadow Quality (off / low / medium / high / ultra)
 * - Render Resolution (DPR scaling)
 * - Anti-Aliasing (MSAA toggle)
 * - Effects Quality (particles, water detail, foliage density, light shafts)
 * - View Distance (camera far clip + atmospheric fog distance)
 * - Texture Quality (256px vs 512px PBR maps + anisotropic filtering)
 */

class GraphicsQualityManagerSystem {
  constructor() {
    this.subscribers = new Set();
    this.isMobileDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 840);

    this.capabilities = this.detectHardwareCapabilities();
    this.overrides = this.loadSavedOverrides();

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
      webglSupported && !this.isMobileDevice && cores >= 4 && memory >= 4 && maxTextureSize >= 4096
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
        shadowQuality: parsed.shadowQuality || undefined,
        antialiasEnabled: typeof parsed.antialiasEnabled === 'boolean' ? parsed.antialiasEnabled : undefined,
        pixelRatio: parsed.pixelRatio || undefined,
        effectsQuality: parsed.effectsQuality || undefined,
        viewDistance: parsed.viewDistance || undefined,
        textureQuality: parsed.textureQuality || undefined,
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

    const shadowsEnabled =
      typeof overrides.shadowsEnabled === 'boolean' ? overrides.shadowsEnabled : !isLow;
    const shadowTier = overrides.shadowQuality || preset;
    const shadowMapSize =
      shadowTier === 'low'
        ? 512
        : shadowTier === 'medium'
        ? 1024
        : shadowTier === 'ultra'
        ? Math.min(4096, this.capabilities.maxTextureSize)
        : 2048;

    const antialias =
      typeof overrides.antialiasEnabled === 'boolean' ? overrides.antialiasEnabled : !isLow;

    const maxDpr = this.isMobileDevice ? 1.35 : 2.0;
    let dpr;
    if (overrides.pixelRatio && overrides.pixelRatio !== 'auto') {
      const numericRatio = Math.max(0.6, Math.min(2.0, Number(overrides.pixelRatio) || 1.0));
      dpr = Math.min(numericRatio, maxDpr);
    } else {
      dpr = isLow ? 0.8 : isMed ? 1.0 : isHigh ? [1, Math.min(1.5, maxDpr)] : [1, maxDpr];
    }

    const viewTier = overrides.viewDistance || (isLow ? 'near' : isMed ? 'standard' : isUltra ? 'ultra' : 'far');
    const drawDistanceMultiplier =
      viewTier === 'near' ? 0.72 : viewTier === 'standard' ? 0.95 : viewTier === 'ultra' ? 1.45 : 1.18;

    const fxTier = overrides.effectsQuality || (isLow ? 'low' : isMed ? 'medium' : 'high');
    const reducedMotion = Boolean(overrides.reducedMotion);
    const bloomEnabled = typeof overrides.bloomEffects === 'boolean' ? overrides.bloomEffects : !isLow;

    const fxMultiplier = reducedMotion
      ? 0.28
      : fxTier === 'low'
      ? 0.35
      : fxTier === 'medium'
      ? 0.7
      : isUltra
      ? 1.3
      : 1.0;

    const texTier = overrides.textureQuality || (isLow ? 'standard' : 'high');
    const textureResolution = texTier === 'standard' ? 256 : 512;
    const anisotropy = texTier === 'standard' ? (isLow ? 1 : 2) : isUltra ? 16 : 8;

    const targetFps = overrides.targetFps || (this.isMobileDevice ? '30' : '60');

    return {
      quality: preset,
      isMobile: this.isMobileDevice,
      capabilities: this.capabilities,
      ultraSupported: this.capabilities.ultraSupported,

      // Resolution & Canvas Rendering
      dpr,
      pixelRatioSetting: overrides.pixelRatio || 'auto',
      antialias,
      powerPreference: isLow ? 'default' : 'high-performance',
      toneMappingExposure: isLow ? 1.02 : 1.08,
      targetFps,

      // Shadow Engine
      shadows: shadowsEnabled,
      shadowQuality: shadowTier,
      shadowMapSize,
      shadowBias: -0.00025,
      shadowNormalBias: 0.025,
      shadowFar: Math.round(95 * drawDistanceMultiplier),

      // Draw Distance & Fog
      viewDistance: viewTier,
      drawDistanceMultiplier,
      cameraFar: Math.round(160 * drawDistanceMultiplier),
      fogFarOffset: drawDistanceMultiplier,

      // Particle, Vegetation & Water Effects
      effectsQuality: fxTier,
      particleDensity: fxMultiplier,
      weatherParticleCount: Math.round(200 * fxMultiplier),
      ambientDustCount: Math.round(180 * fxMultiplier),
      foliageDensity: fxTier === 'low' ? 0.35 : fxTier === 'medium' ? 0.65 : isUltra ? 1.25 : 1.0,
      foliageAnimation: fxTier !== 'low' && !reducedMotion,
      waterDetail: fxTier === 'low' ? 'simple' : fxTier === 'medium' ? 'animated' : 'full',
      waterDistortion: fxTier !== 'low' && !reducedMotion,
      combatVfxDetail: fxTier === 'low' ? 'basic' : fxTier === 'medium' ? 'enhanced' : 'cinematic',

      // Atmosphere, Fog & Lighting
      environmentDetail: fxMultiplier,
      starCount: Math.round(2400 * fxMultiplier),
      fogQuality: isLow ? 'linear' : isMed ? 'smooth' : 'volumetric',
      lightShafts: fxTier !== 'low' && bloomEnabled,
      temporalAnomaliesFidelity: fxTier,
      distortionShaders: fxTier !== 'low' && !reducedMotion,
      postProcessing: bloomEnabled,
      bloomIntensity: !bloomEnabled ? 0 : isLow ? 0 : isMed ? 0.3 : isHigh ? 0.55 : 0.75,

      // Texture & Filtering
      textureQuality: texTier,
      textureResolution,
      anisotropy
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
    } else if (extraOverrides === null) {
      this.overrides = {};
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
        parsed.shadowQuality = this.settings.shadowQuality;
        parsed.antialiasEnabled = this.settings.antialias;
        parsed.pixelRatio = this.settings.pixelRatioSetting;
        parsed.effectsQuality = this.settings.effectsQuality;
        parsed.viewDistance = this.settings.viewDistance;
        parsed.textureQuality = this.settings.textureQuality;
        parsed.bloomEffects = this.settings.postProcessing;
        parsed.targetFps = this.settings.targetFps;
        localStorage.setItem('aervyn_game_settings_v2', JSON.stringify(parsed));
      }
    } catch {
      // ignore storage errors
    }

    this.notify();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:graphics-changed', {
          detail: { ...this.settings }
        })
      );
    }

    return this.getSettings();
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
export function isWebGLAvailable() {
  return GraphicsQualityManager.getCapabilities().webglSupported;
}
export default GraphicsQualityManager;
