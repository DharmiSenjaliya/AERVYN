/**
 * AERVYN: Echoes of Time - Development-Only Game Debugging & Telemetry Store
 * Strictly inactive in production builds (`import.meta.env.DEV === false`).
 * Tracks live FPS, frame time, WebGL draw calls/triangles, Rapier bodies/colliders,
 * scene graphics audits, and bounded diagnostic logs.
 */

const IS_DEV = Boolean(import.meta.env.DEV);

class GameDebugStoreSystem {
  constructor() {
    this.isDev = IS_DEV;
    this.enabled = false;
    this.showPhysicsColliders = false;
    this.activeTab = 'perf';
    this.subscribers = new Set();

    this.metrics = {
      fps: 0,
      frameTimeMs: 0,
      avgFrameMs: 0,
      heapUsedMb: null,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
      programs: 0,
      bodiesCount: 0,
      collidersCount: 0,
      staticAabbCount: 0,
      cameraPosition: [0, 0, 0],
      updatedAt: 0
    };

    this.graphicsReport = {
      totalMeshes: 0,
      texturedMeshes: 0,
      missingTextureCount: 0,
      materialWarnings: [],
      lightsCount: 0,
      shadowCasters: 0,
      assetRegistry: [],
      lastScanAt: null
    };

    this.logs = [];
  }

  subscribe(callback) {
    if (!this.isDev) return () => {};
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    if (!this.isDev) return;
    const snap = this.getSnapshot();
    for (const sub of this.subscribers) {
      sub(snap);
    }
  }

  getSnapshot() {
    return {
      isDev: this.isDev,
      enabled: this.enabled,
      showPhysicsColliders: this.showPhysicsColliders,
      activeTab: this.activeTab,
      metrics: { ...this.metrics },
      graphicsReport: {
        ...this.graphicsReport,
        materialWarnings: [...this.graphicsReport.materialWarnings],
        assetRegistry: [...this.graphicsReport.assetRegistry]
      },
      logs: [...this.logs]
    };
  }

  toggleDebug(force = null) {
    if (!this.isDev) return false;
    this.enabled = typeof force === 'boolean' ? force : !this.enabled;
    this.notify();
    return this.enabled;
  }

  togglePhysicsColliders(force = null) {
    if (!this.isDev) return false;
    this.showPhysicsColliders = typeof force === 'boolean' ? force : !this.showPhysicsColliders;
    this.notify();
    return this.showPhysicsColliders;
  }

  setTab(tab) {
    if (!this.isDev) return;
    this.activeTab = tab;
    this.notify();
  }

  updateMetrics(partial = {}) {
    if (!this.isDev) return;
    this.metrics = {
      ...this.metrics,
      ...partial,
      updatedAt: Date.now()
    };
    this.notify();
  }

  setGraphicsReport(report = {}) {
    if (!this.isDev) return;
    this.graphicsReport = {
      ...this.graphicsReport,
      ...report,
      lastScanAt: new Date().toLocaleTimeString()
    };
    this.notify();
  }

  recordAssetStatus(url, status, detail = '') {
    if (!this.isDev) return;
    const next = this.graphicsReport.assetRegistry.filter((item) => item.url !== url);
    next.unshift({ url, status, detail, time: new Date().toLocaleTimeString() });
    this.graphicsReport.assetRegistry = next.slice(0, 15);
    if (status === 'error') {
      this.log('error', 'AssetLoader', `Failed to load ${url}: ${detail}`);
    } else {
      this.log('info', 'AssetLoader', `Loaded ${url}`);
    }
  }

  log(level = 'info', source = 'Engine', message = '') {
    if (!this.isDev) return;
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      level,
      source,
      message: String(message),
      time: new Date().toLocaleTimeString()
    };
    this.logs = [entry, ...this.logs].slice(0, 25);
    this.notify();
  }

  clearLogs() {
    if (!this.isDev) return;
    this.logs = [];
    this.notify();
  }
}

export const GameDebugStore = new GameDebugStoreSystem();
export default GameDebugStore;
