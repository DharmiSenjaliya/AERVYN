# AERVYN: ECHOES OF TIME — GAME LAUNCHER & SESSION MANAGEMENT GUIDE

## 1. Executive Summary

The **AERVYN Premium Game Launcher** (`/launcher`) serves as the official commercial portal for player journey orchestration, multi-slot cloud save management, session crash recovery, and unified access to the complete 4-world single-player campaign.

Designed with a high-end cinematic cyberpunk aesthetic, the launcher unifies authenticated player sessions with instant 3D canvas execution, offline sync protection, and rich game configuration.

---

## 2. End-to-End Player Journey Architecture

The player journey follows an intuitive, frictionless lifecycle:

```mermaid
flowchart LR
    Landing["1. Landing Page<br/>(/)"] --> Auth["2. Login / Register<br/>(/login)"]
    Auth --> Profile["3. Player Profile<br/>(/player/dashboard)"]
    Profile --> Launcher["4. Game Launcher<br/>(/launcher)"]
    Launcher --> LaunchAction{"Action Choice"}
    LaunchAction -->|Continue| Engine["5. 3D Game Engine<br/>(/play)"]
    LaunchAction -->|New Game| SlotModal["Slot Confirmation<br/>(Safe Overwrite Check)"]
    SlotModal --> Engine
    LaunchAction -->|Select World| WorldModal["World Select Modal<br/>(Worlds 1-4 & Dual Endings)"]
    WorldModal --> Engine
    Engine --> Pause["6. Pause & Cloud Save<br/>(ESC / Save Now)"]
    Pause --> Engine
    Engine --> Complete["7. Victory / Ending<br/>(Next Chapter / Results)"]
    Complete --> Launcher
```

---

## 3. Dedicated Game Launcher Features (`/launcher`)

### 3.1 Visual & Atmospheric Identity
- **Official Brand Logo**: Official high-resolution asset (`frontend/public/assets/aervyn-logo.png`) with animated luminescent cyan/gold aura.
- **Dynamic Background FX**: Dual counter-rotating time rings with subtle radial energy gradient.
- **Audio Ambience Toggle**: One-click mute/unmute icon persistent across sessions.

### 3.2 Multi-Slot Cloud Save Architecture
Players have access to 3 independent Cloud Save Slots:
- **Slot 1 (Default)**: Primary campaign timeline.
- **Slot 2**: Alternative run, speedrun, or branching route.
- **Slot 3**: Guest or testing timeline.

Each slot provides:
- Live status indicator (Empty vs. Synchronized).
- Active world and era (e.g. *World 2: The Broken Present — 2026 AD*).
- Active objective title and current step progress.
- Recorded checkpoint anchor.
- Aggregate playtime formatted (e.g. *1h 45m*).
- Campaign completion percentage badge.
- Timestamp of latest cloud synchronization.

### 3.3 Safe Overwrite & Slot Cloning
- **New Game Protection**: When initializing a new campaign, the launcher prompts the player to select the destination slot. If the slot already contains existing progress, a high-visibility amber warning requires explicit confirmation, preventing accidental deletion of hours of campaign progress.
- **Backup / Clone Slot**: Players can duplicate any save slot into another slot with a single click via `POST /api/game/slots/{slot}/copy`.
- **Slot Reset**: Players can initialize a slot back to factory empty state with safety confirmation.

### 3.4 Session Crash & Interruption Recovery
If the player's browser crashes, closes unexpectedly, or loses power during gameplay:
1. The backend automatically records heartbeat telemetry (`POST /api/game/session/heartbeat`) and tracks `last_active_at` and `current_checkpoint`.
2. On next visiting `/launcher`, the launcher queries `GET /api/game/session/recover`.
3. If an uncompleted recent session is detected, a prominent glowing banner appears:
   > **"CONTINUE YOUR JOURNEY?"**  
   > *Detected active session in [World Title] at checkpoint "[Checkpoint Name]" (Slot X).*  
   > `[Resume Session]` &nbsp; `[Dismiss]`

---

## 4. In-Game Pause Menu (`frontend/src/game/ui/PauseMenu.jsx`)

When pressing **[ESC]** or tapping the pause icon on mobile devices:
- **Atmospheric Blur Backdrop**: Frosted glass panel with time-energy edge highlights.
- **Instant Save Now Button**: Triggers immediate cloud synchronization with live status feedback:
  - `Saving to Cloud...` (spinner)
  - `Saved to Slot X (Cloud)` (green check badge)
  - `Saved locally (Offline Backup)` (amber fallback indicator)
- **Restart from Checkpoint**: Resets position and restores player vitals without losing collected artifacts.
- **Game Controls & Bindings Modal**: Full visual layout for Desktop and Mobile.
- **Comprehensive Settings**: Opens the 7-category settings panel.
- **Story Journal & Lore Codex [J]**: Direct access to world lore, mission history, and discoveries.
- **Temporal Inventory [I]**: Inspect collected Keystones, Quantum Cores, and Chrono Shards.
- **Quit to Game Launcher**: Safely warns the player before returning to the launcher hub.

---

## 5. Controls Architecture (`ControlsModal.jsx`)

### 5.1 Desktop (Keyboard & Mouse)
| Key / Input | Action | Description |
| :--- | :--- | :--- |
| **W / A / S / D** | Move Explorer | Analog directional movement across terrain |
| **Mouse Orbit** | Camera Orbit / Look | 360° pitch and yaw camera controls |
| **Spacebar** | Jump / Ascend | Vault across ledges and fractured platforms |
| **Left Shift** | Sprint / Dash | Accelerate traversal velocity |
| **E / Enter** | Interact / Action | Activate keystones, collect shards, trigger dials |
| **Escape (ESC)** | Pause Continuum | Suspend gameplay, manual save, and settings |
| **J** | Story Journal | Open lore archives and mission objectives |
| **I** | Inventory | View collected temporal items |

### 5.2 Mobile & Touch Devices
- **Left Virtual Joystick**: 360° touch directional control.
- **Right Screen Drag**: Orbit camera pitch and angle.
- **Touch Action Buttons**: Floating buttons for Jump (▲), Sprint Toggle (⚡), and Pause (❚❚).
- **Contextual Interact Pill**: Automatically appears when near interactable entities.

---

## 6. Comprehensive 7-Category Game Settings (`GameSettings.jsx`)

1. **GAMEPLAY**: Auto-save interval (15s, 25s, 60s), interaction prompts toggle, camera shake on hazard damage.
2. **GRAPHICS**: Quality presets (`low`, `medium`, `high`, `ultra`), Three.js real-time shadow cascades, temporal bloom shaders, FPS limiter (30, 60, Uncapped).
3. **AUDIO**: Master Volume, Music Volume, SFX Volume, Ambience Volume, Mute All.
4. **CONTROLS**: Camera orbit sensitivity (0.5x - 3.0x), Invert Y-axis pitch, link to ControlsModal.
5. **ACCESSIBILITY**: Reduced Motion mode (dampens camera shake), High Contrast text, Story subtitles toggle.
6. **ACCOUNT**: Callsign, email, rank, ascension tier, Sanctum authentication verification.
7. **DATA & PRIVACY**: Active cloud save slot indicator, local cache purge utility.

---

## 7. World Select & Dual Ending Replay (`WorldSelectModal.jsx`)

Provides dynamic world cards for all 4 campaign worlds:
- **World 1**: The Lost Kingdom (*Past — 1240 AD*)
- **World 2**: The Broken Present (*Present — 2026 AD*)
- **World 3**: The Fractured Future (*Future — 3140 AD*)
- **Final Chapter**: The Last Timeline (*Zero Horizon — Year Zero*)

Includes real-time completion state, lock/unlock gating, and upon campaign completion, unlocks the **Dual Ending Replay Archive**:
- **Ending A**: Timeline Restoration
- **Ending B**: Timeline Transcendence
