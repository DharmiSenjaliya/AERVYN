# AERVYN: ECHOES OF TIME — World Creation & Scene Hook Guide (`v1.2`)

**Applies To:** `ExpansionWorld`, `ContentRegistry.js`, `TimelessCityScenePlaceholder.jsx`

---

## 1. Data-Driven World Configuration

Each `expansion_worlds` row separates world identity from scene code:

- **Identifiers:** `world_key` (`timeless_city`), `module_id`, `name`, `timeline_label`, `environment_type`.
- **Atmosphere Profiles (JSON):**
  - `lighting_profile`: `ambient_color`, `ambient_intensity`, `key_light_color`, `accent_light_color`, `sky_tone`
  - `weather_profile`: `fog_density`, `fog_color`, `particle_mode`
  - `music_profile` & `ambient_audio_profile`: keys consumed cleanly by `getExpansionAudioHooks()` and existing `AudioSystem` / `AmbientManager`
- **Progression Gates:** `unlock_requirements`, `completion_requirements`, `story_flag_prefix` (`exp_tc_`).

---

## 2. Lazy 3D Scene Registration (`ContentRegistry.js`)

To guarantee zero bundle impact on the base game:

1. Build your new Three.js / R3F scene under `frontend/src/game/scenes/<YourWorldScene>.jsx`.
2. Reuse `ThirdPersonCamera`, `MobileControls`, `AudioSystem`, `DialogueOverlay`, and `useBranding()` for full mobile + white-label compatibility.
3. Add a dynamic import key in `EXPANSION_WORLD_LOADERS` inside `frontend/src/game/content/ContentRegistry.js` and `<Suspense>` switch in `GameEngine.jsx`.

---

## 3. Current World Blueprint: **THE TIMELESS CITY** (`timeless_city`)

- **Status:** `in_development` (`FRAMEWORK_ONLY` — full terrain geometry, custom textures, enemy spawns, and composed soundtrack pending content production).
- **Scene Hook:** `frontend/src/game/scenes/TimelessCityScenePlaceholder.jsx` (`4.00 kB` lazy chunk) demonstrates lighting, dense vertical fog, white-label accent colors, and `AudioSystem` integration safely.
