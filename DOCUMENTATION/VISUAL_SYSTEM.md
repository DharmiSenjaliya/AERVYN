# AERVYN: ECHOES OF TIME
## 3D GRAPHICS PIPELINE & VISUAL SYSTEM SPECIFICATION

**Product:** AERVYN: ECHOES OF TIME  
**Official Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
**Release Phase:** Visual Quality, Graphics Pipeline, Materials, Weather & VFX Upgrade (Prompt 18)  
**Technology:** Three.js + React Three Fiber + Drei + GSAP + Custom GLSL Shaders  

---

## 1. Executive Summary

This specification documents the complete visual architecture of **AERVYN: ECHOES OF TIME**. The visual system has been upgraded to provide a cohesive, cinematic browser-based 3D presentation without sacrificing frame rates, mobile compatibility, or accessibility. The pipeline combines custom Three.js GLSL shaders, object-pooled particles, multi-layer lighting, responsive weather, and signature temporal visual effects.

---

## 2. AERVYN Visual Identity & Palette

AERVYN establishes an original visual signature balancing ancient mystery and futuristic temporal collapse:

| Visual Element | Primary Hex Code | Role & Thematic Application |
| :--- | :--- | :--- |
| **Temporal Blue** | `#00D9FF` / `#38BDF8` | Chrono energy, Keystone activation, phase bridges, time portals. |
| **Anomaly Violet** | `#7047FF` / `#A855F7` | Timeline rifts, dimensional distortion, the Chronarch stasis fields. |
| **Artifact Gold** | `#F5B942` / `#FEF08A` | Keystone pedestal, celestial runes, ancient braziers, Ending A. |
| **Ancient Stone** | `#1A253D` / `#2D3748` | Weathered castle ruins, mossy masonry, mountain silhouettes. |
| **Cold Cybermetal** | `#080E1E` / `#1F2430` | Ruined highways, futuristic lab bulkheads, destroyed skyscrapers. |
| **Warning Red** | `#EF4444` / `#DC2626` | Enemy attack telegraphs, combat criticals, timeline collapse warning. |

---

## 3. Global Graphics Quality System (`GraphicsQualityManager.js`)

Graphics presets adjust real WebGL rendering parameters across four distinct tiers:

| Parameter | LOW | MEDIUM | HIGH (Default) | ULTRA |
| :--- | :--- | :--- | :--- | :--- |
| **Device Pixel Ratio (DPR)** | 0.75 | 1.0 | `[1, 1.5]` | `[1, 2.0]` |
| **Antialiasing (MSAA)** | Disabled | Enabled | Enabled | Enabled |
| **Real-Time Directional Shadows** | Disabled | 1024x1024 | 2048x2048 | 4096x4096 |
| **Shadow Bias** | N/A | -0.00015 | -0.00015 | -0.00015 |
| **Particle Density Multiplier** | 0.3x | 0.65x | 1.0x | 1.4x |
| **Weather Particle Count** | 40 | 120 | 260 | 420 |
| **Ambient Cosmic Stars** | 800 | 1,800 | 3,200 | 4,800 |
| **Water Surface Shading** | Simple Flat | Animated Waves | Dual-Frequency + Foam | Full + Specular |
| **Light Shafts (God-Rays)** | Disabled | Enabled (Low) | Enabled (Standard) | Enabled (High) |
| **Temporal Distortion Shaders** | Basic Wire | Medium Ripple | Full Chromatic Ripple | High Fidelity |
| **Post-Processing Vignettes** | CSS Fallback | Smooth Overlay | Film Tone + Vignette | Full + Chromatic |

---

## 4. Reusable Custom Three.js GLSL Shaders (`TemporalShaders.js`)

1. **`createWaterMaterial`**:
   - Superimposed sinusoidal vertex displacement: `sin(x * 1.5 + t * 1.2) + cos(z * 1.2 + t * 0.9)`.
   - Dual-color depth gradient mixing `uDeepColor` and `uColor`.
   - Dynamic foam crests on wave peaks using `smoothstep(0.12, 0.18, vWave)`.
   - Specular rim light via Fresnel normal dot product.
2. **`createTemporalDistortionMaterial`**:
   - Concentric outward ripple fields: `sin(dist * 24.0 - t * 3.5)`.
   - Chromatic edge fringe shifting between anomaly violet and temporal blue.
   - Fresnel view-dependent transparency.
3. **`createHologramMaterial`**:
   - Horizontal animated scanlines: `sin(uv.y * 40.0 + t * 6.0)`.
   - Random frequency electrical flicker: `sin(t * 18.0) * 0.08 + 0.92`.
   - Translucent cybernetic aesthetic for World 2 terminals.
4. **`createTimeEchoMaterial`**:
   - Ghostly temporal silhouette rendered during time rewind and memory echoes.
   - Fresnel edge glow blending between `#38BDF8` and `#A855F7`.

---

## 5. Object-Pooled Particle Engine (`ParticlePool.js`)

- Pre-allocated typed arrays (`Float32Array`) for positions, velocities, colors, and lifetimes.
- Zero per-frame garbage collection pauses or heap allocations.
- Reacts to temporal mechanics:
  - **Time Freeze:** Suspends velocity integration (`dt = 0`).
  - **Time Rewind:** Inverts velocity integration (`dt = delta * -1.8`).

---

## 6. Signature Temporal Visual Effects (`TemporalVFXManager.js`)

- **Time Echo:** Environment briefly echoes with chromatic shimmer, previous state silhouette emerges, gold/cyan screen fringe appears. Used for Keystones, memory echoes, and major revelations.
- **Time Rewind:** Particles accelerate in reverse, object glow intensifies, violet radial continuum vignette engages, object reverts state. Used for temporal puzzle mechanics.
- **Time Freeze (Chronostasis):** Surrounding physics and particles freeze in mid-air, cyan crystal edge frost engages, environment remains legible, audio filters into a temporal hum.

---

## 7. World Environments & Atmosphere

### World 1: The Lost Kingdom (1240 AD)
- **Architecture:** Ancient castle courtyards, stone colonnades, crumbling archways, broken classical columns with capitals, moss-covered boulders, ancient runic flagstones.
- **Water System:** Flowing eastern river stream (`WaterStream.jsx`) with shore pebbles and cliffside waterfall (`Waterfall.jsx`) with mist spray particles.
- **Lighting:** Warm sunlight (`#FFF7ED`, 1.35x) with soft daylight fill and cool blue shadows (`#38BDF8`), sunlight god-rays (`LightShaft.jsx`).
- **Weather:** Forest mist with floating golden dust motes.

### World 2: The Broken Present (2026 AD)
- **Architecture:** Ruined asphalt highways, crumbling skyscraper ruins, underground lab bulkheads, utility poles with swaying high-voltage cables, concrete debris slabs.
- **Water & Reflections:** Wet asphalt rain puddles with high specular reflectivity and dark glossy depth.
- **Electrical & Anomalies:** Intermittent electrical arc sparks (`ElectricalArc.jsx`) and chromatic distortion fields (`TimeAnomalyZone.jsx`).
- **Lighting:** Moody moonlit smog with emergency red/orange flashing beacons and blue searchlight shafts.
- **Weather:** Continuous rainfall with angled wind velocity.

### World 3: The Fractured Future (3140 AD)
- **Architecture:** Levitating celestial islands, research spire towers, time labyrinth, floating crystalline debris field (`FloatingDebrisField.jsx`).
- **Energy Bridges:** Luminous holographic walkways (`EnergyBridge.jsx`) with animated pulsing lattice guardrails.
- **Boss Arena:** 28m battle dais enclosed by electric containment pylons, shifting floor patterns across 3 boss phases.
- **Lighting:** Cosmic violet starlight (`#D8B4FE`), deep cyan anomaly fill (`#00D9FF`), and underside abyss purple.
- **Weather:** High-energy temporal storm with electrical lightning flashes.

### Final Chapter: The Zero Horizon (Year Zero)
- **Architecture:** Convergence nexus sanctuary floating outside linear time, ethereal light bridge, three epoch reflection mirrors.
- **Lighting:** Transcendent solar golden starlight (`#FEF08A`, 1.75x) with prismatic fill and golden celestial light shafts.
- **Weather:** Floating golden chronal dust motes.

---

## 8. Mobile & Performance Optimization

- Automatically detects touch devices and narrow viewports (`<= 840px`).
- Defaults mobile to `medium` or `low` preset.
- Automatically disables shadow maps on `low` and caps particle counts to safe thresholds.
- Zero memory leaks: all event listeners, pooled particles, and audio blips cleanly unregister on component unmount.
