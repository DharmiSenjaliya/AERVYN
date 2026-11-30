# AERVYN: ECHOES OF TIME — AUDIO & SOUND ENGINE ARCHITECTURE

## 1. Executive Summary

AERVYN: ECHOES OF TIME utilizes a high-fidelity, zero-latency procedural sound engine built directly on the **Web Audio API** and tightly coupled with the React + Three.js rendering pipeline.

### Core Architectural Pillars
- **Zero External Licensing Liabilities:** 100% procedurally synthesized acoustic architecture. No copyrighted audio files, no royalty overhead, and zero missing 404 network asset bottlenecks.
- **7-Bus Independent Routing:** Dedicated gain nodes for `Master`, `Music`, `SFX`, `Ambient`, `Voice`, `UI`, and `Cinematic` channels.
- **Dynamic Real-Time Ducking:** Automatic -65% ducking (gain: 0.35) of background music and environmental ambience during spoken narrative dialogues and cutscenes.
- **Temporal Filter Dilation:** Real-time biquad lowpass filtering (cutoff clamps from 22,050 Hz down to 480 Hz) during Temporal Stasis and Time Freeze abilities.
- **Spatial Attenuation:** Lightweight R3F-integrated inverse-exponential distance rolloff (`SpatialAudioSource.jsx`) providing localized 3D acoustic immersion without CPU-heavy panner node overhead.

---

## 2. Bus Architecture & Signal Routing

```
[ Oscillators / Synthesizers / Noise Buffers ]
                        │
                        ▼
┌────────────────────────────────────────────────────────┐
│               AudioMixer Channel Busses                │
├────────────┬────────────┬────────────┬─────────────────┤
│   Music    │  Ambient   │    SFX     │ Voice / Blips   │
│ (Adaptive) │ (Environ.) │ (Combat)   │  (Characters)   │
├────────────┼────────────┴────────────┴─────────────────┤
│  UI / HUD  │ Cinematic Audio Bus                       │
└─────┬──────┴─────────────────────────┬─────────────────┘
      │                                │
      └────────────────► ◄─────────────┘
                         │
                         ▼
        ┌──────────────────────────────────┐
        │        Master Gain Node          │
        └────────────────┬─────────────────┘
                         │
                         ▼
        ┌──────────────────────────────────┐
        │  Temporal Lowpass Filter (22kHz) │
        │  (Clamps to 480Hz during Freeze) │
        └────────────────┬─────────────────┘
                         │
                         ▼
            [ AudioContext.destination ]
```

### Channel Allocations

| Channel Bus | Purpose | Default Volume | Ducking Target |
| :--- | :--- | :---: | :---: |
| **`master`** | Overall output volume & mute clamp | 0.80 | — |
| **`music`** | Adaptive Dorian synthesizer layers | 0.60 | 0.35 (Dialogue) |
| **`ambient`** | Continuous world atmospheric drones | 0.70 | 0.35 (Dialogue) |
| **`sfx`** | Locomotion, impacts, abilities, hazards | 0.80 | 1.00 (Unaffected) |
| **`voice`** | Character vocal registers & typewriter blips | 0.85 | 1.00 (Priority) |
| **`ui`** | Clicks, hovers, toasts, checkpoints | 0.75 | 1.00 (Unaffected) |
| **`cinematic`** | Dramatic narrative swell & decision bass | 0.85 | 0.40 (Dialogue) |

---

## 3. Dynamic Adaptive Music Engine (`MusicManager.js`)

AERVYN features an adaptive multi-layer procedural music generator tuned to **D-minor / Dorian mystic scale** (D, E, F, G, A, B, C):

### Musical States & Dynamic Transitions

```
[ EXPLORATION ] ◄──────────► [ MYSTERY / LORE ]
       │                                │
       ▼                                ▼
  [ COMBAT ] ──────────► [ BOSS PHASES (1, 2, 3) ]
       │                                │
       ▼                                ▼
  [ VICTORY ]                      [ DEFEAT ]
```

1. **`EXPLORATION`**: Sub-bass foundation (D2 73.42 Hz) with undulating triangle shimmer chord (A3, D4, F4) and filtered breath noise.
2. **`MYSTERY`**: Minor second tension pulses (F3, G#3), crystal bell arpeggios, and resonant highpass sweeps.
3. **`COMBAT`**: Four-on-the-floor rhythmic kick sub-oscillator (120 BPM), sawtooth aggressive bassline, and percussive syncopation.
4. **`BOSS_PHASE_1`**: 136 BPM combat tempo with detuned dual saw lead and rapid 16th-note rhythmic pulse.
5. **`BOSS_PHASE_2`**: Distorted bass drones, accelerated tempo (144 BPM), and chromatic pitch bends.
6. **`BOSS_PHASE_3`**: Full orchestral frequency saturation, sub-harmonic dissonance, and rapid temporal filter modulation.
7. **`VICTORY`**: Harmonic major resolution (D - F# - A - D) with ringing bells and ascending glissando.
8. **`DEFEAT`**: Descending detuned drones with lowpass cutoff collapsing to 100 Hz.

---

## 4. Environmental World Ambience (`AmbientManager.js`)

Each of AERVYN's four distinct worlds has tailored continuous environmental synthesis:

- **World 1 — The Lost Kingdom:** Filtered pink-noise forest wind through gentle canopy resonance with ancient stone courtyard mystic drone (D2 + A2 detuned sines).
- **World 2 — The Broken Present:** Continuous heavy industrial rain (modulated white noise with randomized droplet clicks) combined with an urban 60 Hz electrical power grid transformer hum.
- **World 3 — The Fractured Future:** High-altitude quantum cosmic void with dual detuned sub-harmonic oscillators (45 Hz / 47 Hz) and crystalline phase shimmer (1200 Hz - 2400 Hz).
- **World Final — The Last Timeline:** Celestial harmonic convergence drone blending all timelines in ethereal D-Dorian overtones.

---

## 5. Procedural Spatial Audio (`SpatialAudioSource.jsx`)

Spatial audio in AERVYN calculates smooth inverse-exponential distance attenuation on every animation frame:

$$\text{Gain} = \left( \max\left(0, 1 - \frac{\text{Distance}}{\text{MaxDistance}}\right) \right)^{\text{Rolloff}}$$

### Active Spatial Nodes
- **`Waterfall.jsx`**: Hydro-acoustic rushing water (white noise + 280 Hz bandpass filter, max distance: 30m).
- **`TimePortal.jsx`**: Crystalline temporal hum (sine wave chorus 440 Hz + 660 Hz, max distance: 25m).
- **`ElectricalArc.jsx`**: Spark discharge and transformer buzz (square wave + noise burst, max distance: 20m).

---

## 6. Voice & Character Dialogue Engine (`VoiceManager.js`)

To ensure narrative character presence without requiring gigabytes of copyrighted or low-quality amateur voice files, AERVYN implements character timbre frequency profiles:

| Character | Role / NPC | Waveform | Base Freq | Ramp Freq | Gain Profile |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Archivist Eloria** | Ancient Lorekeeper (World 1) | Sine | 520 Hz | 640 Hz | Warm, melodious |
| **Survivor Kael** | Resistance Fighter (World 2) | Triangle | 240 Hz | 310 Hz | Resolute, baritone |
| **Witness Orion** | Quantum Observer (World 3) | Sine | 880 Hz | 1100 Hz | Ethereal, high pitch |
| **The Chronarch** | Campaign Final Boss | Sawtooth | 95 Hz | 130 Hz | Ominous, sub-bass |
| **Chronologist Aethel** | Sanctuary Mentor | Triangle | 440 Hz | 580 Hz | Calm, intellectual |

- **Dialogue Ducking:** While active, automatically ducks `music` and `ambient` channels by 65%.
- **Pitch Jitter:** Each character blip features $\pm 5\%$ frequency randomization to replicate natural speech cadence.

---

## 7. UI Sound Palette & Notification System

### UI Audio Responses
- **Hover:** Clean 440 Hz $\rightarrow$ 620 Hz subtle sine sweep (35ms).
- **Click:** Crisp 520 Hz $\rightarrow$ 880 Hz triangle blip (40ms).
- **Back / Cancel:** Soft descending 480 Hz $\rightarrow$ 320 Hz sine tone (50ms).
- **Success / Checkpoint:** Ascending major triad (C5 $\rightarrow$ E5 $\rightarrow$ G5) with chime resonance (350ms).
- **Error / Warning:** Dual square wave dissonant pulse (180 Hz $\rightarrow$ 140 Hz).

### In-Game Toast Notifications (`NotificationSystem.jsx`)
Triggered globally via `window.dispatchEvent(new CustomEvent('aervyn:notify', { detail }))`:
- `CHECKPOINT`: Emits blue glow toast with automatic checkpoint sound.
- `ACHIEVEMENT`: Emits gold glow toast with victory chime.
- `MISSION`: Emits cyan HUD toast for objective updates.
- `STORY`: Emits purple lore transmission toast.
- `SAVE`: Emits cloud persistence status (cloud synced / offline cached).

---

## 8. Player Settings & Accessibility Integration

- **6 Volume Sliders:** Master, SFX, Music, Ambience, Voice, UI.
- **One-Click Mute:** Silences all AudioContext nodes instantly.
- **Subtitle Sizing:** Small (90%), Medium (100% standard), Large (120%).
- **Subtitle Contrast:** Translucent blur, standard cyber backdrop, or high-contrast opaque black `#050711`.
- **Reduced Motion:** Dampens screen shakes and visual pulses during audio hits.
