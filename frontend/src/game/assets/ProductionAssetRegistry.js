/**
 * AERVYN: Echoes of Time - Production 3D Asset Registry & Manifest
 * Central registry mapping hero, NPCs, enemies, bosses, and priority world environment props
 * to their target production GLB/GLTF paths, animation specs, budgets, and availability state.
 *
 * IMPORTANT: `fileAvailable` strictly stays `false` until real `.glb`/`.gltf` files exist on disk
 * under `frontend/public/assets/models/` and are verified. While `false`, procedural PBR rigs remain active
 * as automatic fallbacks without triggering broken HTTP 404 requests.
 */

export const PRODUCTION_ASSET_MANIFEST = {
  // 1. Main Protagonist
  hero_protagonist: {
    key: 'hero_protagonist',
    name: 'Aervyn Chrono-Traveler Protagonist',
    category: 'character',
    url: '/assets/models/characters/aervyn_protagonist.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition (CC0 or Original)',
    targetTriangleBudget: 18000,
    targetTextureSize: '1024x1024',
    animations: [
      'idle',
      'walk',
      'run',
      'jump',
      'fall',
      'land',
      'turn',
      'interact',
      'attack',
      'heavy_attack',
      'block',
      'dodge',
      'hit',
      'death'
    ],
    worldIds: ['world_1', 'world_2', 'world_3', 'world_final']
  },

  // 2. Story NPCs (Preserving Exact Identities)
  npc_archivist_eloria: {
    key: 'npc_archivist_eloria',
    name: 'Eloria — The Last Archivist',
    category: 'npc',
    url: '/assets/models/npcs/eloria_archivist.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 12000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'talk', 'walk', 'interact'],
    worldIds: ['world_1']
  },
  npc_survivor_kael: {
    key: 'npc_survivor_kael',
    name: 'Kael — The Signal Survivor',
    category: 'npc',
    url: '/assets/models/npcs/kael_survivor.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 12000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'talk', 'walk', 'interact'],
    worldIds: ['world_2']
  },
  npc_witness_orion: {
    key: 'npc_witness_orion',
    name: 'Orion — The Future Witness',
    category: 'npc',
    url: '/assets/models/npcs/orion_witness.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 12000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'talk', 'walk', 'interact'],
    worldIds: ['world_3']
  },
  npc_chronologist_aethel: {
    key: 'npc_chronologist_aethel',
    name: 'Aethel — The Chronologist',
    category: 'npc',
    url: '/assets/models/npcs/aethel_chronologist.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 14000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'talk', 'walk', 'interact'],
    worldIds: ['world_final']
  },

  // 3. Enemies & Bosses
  enemy_temporal_guardian: {
    key: 'enemy_temporal_guardian',
    name: 'Temporal Guardian',
    category: 'enemy',
    url: '/assets/models/enemies/temporal_guardian.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 10000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_1']
  },
  enemy_chrono_skirmisher: {
    key: 'enemy_chrono_skirmisher',
    name: 'Shadow Skirmisher',
    category: 'enemy',
    url: '/assets/models/enemies/chrono_skirmisher.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 8500,
    targetTextureSize: '512x512',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_1']
  },
  enemy_ruined_sentinel: {
    key: 'enemy_ruined_sentinel',
    name: 'Ruined Sentinel',
    category: 'enemy',
    url: '/assets/models/enemies/ruined_sentinel.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 12000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_1']
  },
  enemy_time_warped_drone: {
    key: 'enemy_time_warped_drone',
    name: 'Time-Warped Drone',
    category: 'enemy',
    url: '/assets/models/enemies/time_warped_drone.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 7000,
    targetTextureSize: '512x512',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_2']
  },
  enemy_anomaly_entity: {
    key: 'enemy_anomaly_entity',
    name: 'Anomaly Entity',
    category: 'enemy',
    url: '/assets/models/enemies/anomaly_entity.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 9500,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_2']
  },
  enemy_chrono_hunter: {
    key: 'enemy_chrono_hunter',
    name: 'Chrono Hunter',
    category: 'enemy',
    url: '/assets/models/enemies/chrono_hunter.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 10500,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_3']
  },
  enemy_future_warden: {
    key: 'enemy_future_warden',
    name: 'Future Warden',
    category: 'enemy',
    url: '/assets/models/enemies/future_warden.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 12000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_3']
  },
  enemy_primordial_sentinel: {
    key: 'enemy_primordial_sentinel',
    name: 'Primordial Sentinel',
    category: 'enemy',
    url: '/assets/models/enemies/primordial_sentinel.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 13000,
    targetTextureSize: '1024x1024',
    animations: ['idle', 'patrol', 'chase', 'attack', 'hit', 'death'],
    worldIds: ['world_final']
  },
  boss_aethelgard_warden: {
    key: 'boss_aethelgard_warden',
    name: 'Aethelgard Warden (Sanctum Boss)',
    category: 'boss',
    url: '/assets/models/bosses/aethelgard_warden.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 24000,
    targetTextureSize: '2048x2048',
    animations: ['idle', 'chase', 'slam', 'cleave', 'barrage', 'enrage', 'hit', 'death'],
    worldIds: ['world_1']
  },
  boss_omega_sentinel: {
    key: 'boss_omega_sentinel',
    name: 'Omega Sentinel MK-II',
    category: 'boss',
    url: '/assets/models/bosses/omega_sentinel_mk2.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 24000,
    targetTextureSize: '2048x2048',
    animations: ['idle', 'chase', 'slam', 'cleave', 'barrage', 'enrage', 'hit', 'death'],
    worldIds: ['world_2']
  },
  boss_chronarch: {
    key: 'boss_chronarch',
    name: 'The Chronarch (Final Future Sovereign)',
    category: 'boss',
    url: '/assets/models/bosses/the_chronarch.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 28000,
    targetTextureSize: '2048x2048',
    animations: ['idle', 'telegraph', 'shockwave', 'barrage', 'vulnerable', 'hit', 'death'],
    worldIds: ['world_3']
  },

  // 4. Priority World Environment Prop Slots
  env_castle_arch: {
    key: 'env_castle_arch',
    name: 'Ancient Stone Archway & Ruin Kit',
    category: 'environment',
    url: '/assets/models/environment/ancient_castle_arch.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 4500,
    targetTextureSize: '1024x1024',
    animations: [],
    worldIds: ['world_1']
  },
  env_ancient_door: {
    key: 'env_ancient_door',
    name: 'Runic Sanctum Stone Gate Leaves',
    category: 'environment',
    url: '/assets/models/environment/ancient_runic_door.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 4000,
    targetTextureSize: '1024x1024',
    animations: [],
    worldIds: ['world_1']
  },
  env_forest_tree: {
    key: 'env_forest_tree',
    name: 'Stylized Woodland Pine / Canopy Tree',
    category: 'environment',
    url: '/assets/models/environment/stylized_forest_tree.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 2200,
    targetTextureSize: '512x512',
    animations: [],
    worldIds: ['world_1']
  },
  env_boulder_mossy: {
    key: 'env_boulder_mossy',
    name: 'Moss-Covered Kingdom Boulder',
    category: 'environment',
    url: '/assets/models/environment/mossy_boulder.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 1200,
    targetTextureSize: '512x512',
    animations: [],
    worldIds: ['world_1']
  },
  env_chrono_crystal: {
    key: 'env_chrono_crystal',
    name: 'Chrono Resonance Crystal',
    category: 'environment',
    url: '/assets/models/environment/chrono_crystal.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 1400,
    targetTextureSize: '512x512',
    animations: [],
    worldIds: ['world_1', 'world_2', 'world_3', 'world_final']
  },
  env_time_portal: {
    key: 'env_time_portal',
    name: 'Chrono Gateway Ring & Pedestal',
    category: 'environment',
    url: '/assets/models/environment/temporal_portal_arch.glb',
    format: 'GLB (Draco + PBR)',
    fileAvailable: false,
    license: 'Pending Licensed Authoring / Acquisition',
    targetTriangleBudget: 6500,
    targetTextureSize: '1024x1024',
    animations: [],
    worldIds: ['world_1', 'world_2', 'world_final']
  }
};

export const LOCAL_DECODER_ASSETS = [
  {
    name: 'Three.js Draco GLTF WASM Decoder',
    path: '/draco/gltf/draco_decoder.wasm',
    format: 'WASM',
    license: 'Apache-2.0 (bundled with three@0.187.0)',
    integrated: true
  },
  {
    name: 'Three.js Draco GLTF JS Fallback Decoder',
    path: '/draco/gltf/draco_decoder.js',
    format: 'JS',
    license: 'Apache-2.0 (bundled with three@0.187.0)',
    integrated: true
  },
  {
    name: 'Three.js Draco WASM Wrapper',
    path: '/draco/gltf/draco_wasm_wrapper.js',
    format: 'JS',
    license: 'Apache-2.0 (bundled with three@0.187.0)',
    integrated: true
  },
  {
    name: 'Meshopt GLTF Decoder Module',
    path: 'three/examples/jsm/libs/meshopt_decoder.module.js',
    format: 'ESM',
    license: 'MIT (bundled with three@0.187.0)',
    integrated: true
  }
];

export function getAssetDescriptor(assetKey) {
  return PRODUCTION_ASSET_MANIFEST[assetKey] || null;
}

export function getAssetUrl(assetKey, explicitUrl = null) {
  if (explicitUrl) return explicitUrl;
  const entry = getAssetDescriptor(assetKey);
  if (entry && entry.fileAvailable) {
    return entry.url;
  }
  return null;
}

export function getWorldAssetUrls(worldId = 'world_1') {
  return Object.values(PRODUCTION_ASSET_MANIFEST)
    .filter((entry) => entry.fileAvailable && entry.worldIds.includes(worldId))
    .map((entry) => entry.url);
}

export function getAssetInventorySummary() {
  const entries = Object.values(PRODUCTION_ASSET_MANIFEST);
  const integrated = entries.filter((e) => e.fileAvailable);
  const missing = entries.filter((e) => !e.fileAvailable);
  return {
    totalRegistered: entries.length,
    integratedModelsCount: integrated.length,
    missingModelsCount: missing.length,
    decodersIntegratedCount: LOCAL_DECODER_ASSETS.length,
    integrated,
    missing,
    decoders: LOCAL_DECODER_ASSETS
  };
}
