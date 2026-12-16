# AERVYN: Echoes of Time — Production 3D Asset Inventory (Stage C)

Last Updated: 2026-12-16
Pipeline Registry: `frontend/src/game/assets/ProductionAssetRegistry.js`
Loader & Memory Lifecycle: `frontend/src/game/assets/AssetLoader.js`, `frontend/src/game/assets/ProductionModel.jsx`

---

## 1. Fully Integrated Assets (On Disk & Active)

### 1.1 Compression Decoders & Runtime Loaders
| Asset Name | File Path | Format | License / Source | Size (Bytes) | Integration Status | Fallback Status |
|---|---|---|---|---:|---|---|
| Three.js Draco GLTF WASM Decoder | `frontend/public/draco/gltf/draco_decoder.wasm` | WASM | Apache-2.0 (`three@0.187.0/examples/jsm/libs/draco/gltf/`) | 192,420 | Integrated & Copied | Falls back to `draco_decoder.js` if WASM unavailable |
| Three.js Draco GLTF JS Decoder | `frontend/public/draco/gltf/draco_decoder.js` | JS | Apache-2.0 (`three@0.187.0/examples/jsm/libs/draco/gltf/`) | 512,465 | Integrated & Copied | Primary JS fallback |
| Three.js Draco WASM Wrapper | `frontend/public/draco/gltf/draco_wasm_wrapper.js` | JS | Apache-2.0 (`three@0.187.0/examples/jsm/libs/draco/gltf/`) | 58,456 | Integrated & Copied | Active alongside `.wasm` |
| Meshopt GLTF Decoder Module | `three/examples/jsm/libs/meshopt_decoder.module.js` | ESM | MIT (bundled in `three@0.187.0`) | Bundled | Integrated in `AssetLoader.getConfiguredGLTFLoader()` | N/A |

### 1.2 Procedural PBR Texture & Material Presets
All 10 surface presets are deterministically generated via `frontend/src/game/materials/PBRTextureGenerator.js` (`256x256` on Low/Standard, `512x512` on High/Ultra) with sRGB albedo, linear Sobel normal, roughness, AO, and metalness channels validated by `validateTextureSet()`, exposed through `frontend/src/game/materials/PBRMaterialLibrary.js`:
- `ancientStone` (World 1 ruins & temple ashlar masonry)
- `mossyStone` (World 1 overgrown stonework & Present timeline decay)
- `grassTerrain` (World 1 forest floor)
- `forestSoil` (World 1 trails & embankment soil)
- `ancientWood` (World 1 bridges, beams & deadwood)
- `weatheredMetal` (Armor, gates, braziers, city poles — includes metalness map)
- `characterCloth` (Hero & NPC woven tunics/cloaks)
- `waterNormal` (World 1 streams & World 2 reflective wet asphalt puddles)
- `brokenConcrete` (World 2 fractured concrete slabs & highway ruins — added Stage C)
- `celestialMarble` (World 1 Past 1240 AD restored sanctuary colonnade & gold-veined marble — includes metalness map — added Stage C)

### 1.3 Brand & Existing Static Assets (`frontend/public/`)
- Official AERVYN Logo: `frontend/public/assets/aervyn-logo.png` (Preserved, existing project asset)

---

## 2. Downloaded / External Models Not Yet Integrated

None. No external `.glb` or `.gltf` model archives are currently downloaded or staged outside `ProductionAssetRegistry.js`.

---

## 3. Required Production 3D Model Assets Still Missing (`.glb`)

Every slot below is wired into `ProductionAssetRegistry.js`, `ProductionModel.jsx`, `CharacterAnimationMixer.js` / `EntityAnimationDriver`, `NPCEntity.jsx`, `EnemyEntity.jsx`, `SanctumBossEntity.jsx`, `ChronarchBoss.jsx`, and `AncientEnvironmentDetails.jsx` with `fileAvailable: false`. While `fileAvailable === false`, the engine skips network fetches and renders the upgraded procedural PBR rigs as active fallbacks.

Once properly licensed GLB files (e.g. CC0 / royalty-free / original studio-authored rigged meshes) are placed at the target paths below and flipped to `fileAvailable: true` in `ProductionAssetRegistry.js`, they load with Draco/Meshopt decompression, `SkeletonUtils.clone()`, LOD visibility gating, and GPU disposal automatically.

### 3.1 Main Protagonist
| Asset Key | Asset Name | Target File Path | Format | Target Tri Budget | Target Texture Size | Required Animations | Integration Status | Fallback Status |
|---|---|---|---|---:|---|---|---|---|
| `hero_protagonist` | Aervyn Chrono-Traveler Protagonist | `frontend/public/assets/models/characters/aervyn_protagonist.glb` | GLB (Draco + PBR) | 18,000 | `1024x1024` | `idle`, `walk`, `run`, `jump`, `fall`, `land`, `turn`, `interact`, `attack`, `heavy_attack`, `block`, `dodge`, `hit`, `death` | Hooked in `PlayerCharacter.jsx` + `CharacterAnimationMixer.js` (`fileAvailable: false`) | Active: Procedural articulated 14-clip PBR hero rig |

### 3.2 Story NPCs (Identities Preserved)
| Asset Key | Asset Name | Target File Path | Format | Target Tri Budget | Target Texture Size | Required Animations | Integration Status | Fallback Status |
|---|---|---|---|---:|---|---|---|---|
| `npc_archivist_eloria` | Eloria — The Last Archivist | `frontend/public/assets/models/npcs/eloria_archivist.glb` | GLB (Draco + PBR) | 12,000 | `1024x1024` | `idle`, `talk`, `walk`, `interact` | Hooked in `NPCEntity.jsx` (`fileAvailable: false`) | Active: Procedural robed scholar + hood PBR rig |
| `npc_survivor_kael` | Kael — The Signal Survivor | `frontend/public/assets/models/npcs/kael_survivor.glb` | GLB (Draco + PBR) | 12,000 | `1024x1024` | `idle`, `talk`, `walk`, `interact` | Hooked in `NPCEntity.jsx` (`fileAvailable: false`) | Active: Procedural rugged vest + visor PBR rig |
| `npc_witness_orion` | Orion — The Future Witness | `frontend/public/assets/models/npcs/orion_witness.glb` | GLB (Draco + PBR) | 12,000 | `1024x1024` | `idle`, `talk`, `walk`, `interact` | Hooked in `NPCEntity.jsx` (`fileAvailable: false`) | Active: Procedural temporal sentinel cape PBR rig |
| `npc_chronologist_aethel` | Aethel — The Chronologist | `frontend/public/assets/models/npcs/aethel_chronologist.glb` | GLB (Draco + PBR) | 14,000 | `1024x1024` | `idle`, `talk`, `walk`, `interact` | Hooked in `NPCEntity.jsx` (`fileAvailable: false`) | Active: Procedural gold-trimmed oracle PBR rig |

### 3.3 Enemies & Bosses
| Asset Key | Asset Name | Target File Path | Format | Target Tri Budget | Target Texture Size | Required Animations | Integration Status | Fallback Status |
|---|---|---|---|---:|---|---|---|---|
| `enemy_temporal_guardian` | Temporal Guardian | `frontend/public/assets/models/enemies/temporal_guardian.glb` | GLB (Draco + PBR) | 10,000 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR armored construct |
| `enemy_chrono_skirmisher` | Shadow Skirmisher | `frontend/public/assets/models/enemies/chrono_skirmisher.glb` | GLB (Draco + PBR) | 8,500 | `512x512` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR dual-blade stalker |
| `enemy_ruined_sentinel` | Ruined Sentinel | `frontend/public/assets/models/enemies/ruined_sentinel.glb` | GLB (Draco + PBR) | 12,000 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR heavy juggernaut |
| `enemy_time_warped_drone` | Time-Warped Drone | `frontend/public/assets/models/enemies/time_warped_drone.glb` | GLB (Draco + PBR) | 7,000 | `512x512` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR levitating core |
| `enemy_anomaly_entity` | Anomaly Entity | `frontend/public/assets/models/enemies/anomaly_entity.glb` | GLB (Draco + PBR) | 9,500 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR anomaly rig |
| `enemy_chrono_hunter` | Chrono Hunter | `frontend/public/assets/models/enemies/chrono_hunter.glb` | GLB (Draco + PBR) | 10,500 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR hunter rig |
| `enemy_future_warden` | Future Warden | `frontend/public/assets/models/enemies/future_warden.glb` | GLB (Draco + PBR) | 12,000 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR warden rig |
| `enemy_primordial_sentinel` | Primordial Sentinel | `frontend/public/assets/models/enemies/primordial_sentinel.glb` | GLB (Draco + PBR) | 13,000 | `1024x1024` | `idle`, `patrol`, `chase`, `attack`, `hit`, `death` | Hooked in `EnemyEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR sentinel rig |
| `boss_aethelgard_warden` | Aethelgard Warden (Sanctum Boss) | `frontend/public/assets/models/bosses/aethelgard_warden.glb` | GLB (Draco + PBR) | 24,000 | `2048x2048` | `idle`, `chase`, `slam`, `cleave`, `barrage`, `enrage`, `hit`, `death` | Hooked in `SanctumBossEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR titan with runic halo & mace |
| `boss_omega_sentinel` | Omega Sentinel MK-II | `frontend/public/assets/models/bosses/omega_sentinel_mk2.glb` | GLB (Draco + PBR) | 24,000 | `2048x2048` | `idle`, `chase`, `slam`, `cleave`, `barrage`, `enrage`, `hit`, `death` | Hooked in `SanctumBossEntity.jsx` (`fileAvailable: false`) | Active: Procedural PBR cyber-warden rig |
| `boss_chronarch` | The Chronarch (Final Future Sovereign) | `frontend/public/assets/models/bosses/the_chronarch.glb` | GLB (Draco + PBR) | 28,000 | `2048x2048` | `idle`, `telegraph`, `shockwave`, `barrage`, `vulnerable`, `hit`, `death` | Hooked in `ChronarchBoss.jsx` (`fileAvailable: false`) | Active: Procedural PBR floating sovereign + orbit rings |

### 3.4 Priority Environment Prop Slots
| Asset Key | Asset Name | Target File Path | Format | Target Tri Budget | Target Texture Size | Integration Status | Fallback Status |
|---|---|---|---|---:|---|---|---|
| `env_castle_arch` | Ancient Stone Archway & Ruin Kit | `frontend/public/assets/models/environment/ancient_castle_arch.glb` | GLB (Draco + PBR) | 4,500 | `1024x1024` | Registered (`fileAvailable: false`), paired slot `env_ancient_ruin_pillar` falls back in `AncientEnvironmentDetails.jsx` | Active: Procedural PBR castle arches & instanced flagstones |
| `env_ancient_door` | Runic Sanctum Stone Gate Leaves | `frontend/public/assets/models/environment/ancient_runic_door.glb` | GLB (Draco + PBR) | 4,000 | `1024x1024` | Registered (`fileAvailable: false`) | Active: Procedural PBR runic gate leaves + Rapier doors |
| `env_forest_tree` | Stylized Woodland Pine / Canopy Tree | `frontend/public/assets/models/environment/stylized_forest_tree.glb` | GLB (Draco + PBR) | 2,200 | `512x512` | Registered (`fileAvailable: false`) | Active: Instanced woodland canopies (`ForestVegetation.jsx`) |
| `env_boulder_mossy` | Moss-Covered Kingdom Boulder | `frontend/public/assets/models/environment/mossy_boulder.glb` | GLB (Draco + PBR) | 1,200 | `512x512` | Registered (`fileAvailable: false`) | Active: Procedural mossy PBR boulders + Rapier colliders |
| `env_chrono_crystal` | Chrono Resonance Crystal | `frontend/public/assets/models/environment/chrono_crystal.glb` | GLB (Draco + PBR) | 1,400 | `512x512` | Registered (`fileAvailable: false`) | Active: Emissive octahedron crystals |
| `env_time_portal` | Chrono Gateway Ring & Pedestal | `frontend/public/assets/models/environment/temporal_portal_arch.glb` | GLB (Draco + PBR) | 6,500 | `1024x1024` | Registered (`fileAvailable: false`) | Active: Procedural PBR ring gates |

---

## 4. Next Asset Acquisition Checklist
To light up real `.glb` assets with zero code changes:
1. Acquire/author properly licensed `.glb` files (CC0/MIT/studio-owned), compress with Draco (`gltf-transform optimize --compress draco`) or Meshopt, and bake PBR maps within the listed triangle/texture budgets.
2. Place them under `frontend/public/assets/models/...` matching the paths above.
3. Flip `fileAvailable: true` and update `license` with the exact verified license & source URL in `frontend/src/game/assets/ProductionAssetRegistry.js` and this document.
