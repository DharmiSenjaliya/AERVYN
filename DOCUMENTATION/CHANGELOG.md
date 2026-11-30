# AERVYN: ECHOES OF TIME
## MASTER CHANGELOG & VERSION HISTORY

All notable changes to the *AERVYN: ECHOES OF TIME* codebase are documented herein.

---

## [Version 1.3.0] — 2026-11-30 (Visual Quality, Graphics Pipeline, Materials, Weather & VFX Upgrade — Prompt 18)

### Graphics Pipeline & Quality Management
- **Global Graphics Quality Manager (`GraphicsQualityManager.js`):**
  - Implemented 4 tiers: `LOW`, `MEDIUM`, `HIGH`, `ULTRA`.
  - Dynamically controls resolution DPR (`0.75` to `2.0`), shadow map sizes (`512` to `4096`), antialiasing, particle density, water shaders, light shafts, and bloom.
  - Linked reactively with `useGraphicsSettings.js` and `GameSettings.jsx`.
- **Custom Three.js GLSL Shaders (`TemporalShaders.js`):**
  - Created `createWaterMaterial` with dual-wave sinusoidal displacement and specular foam.
  - Created `createTemporalDistortionMaterial` with concentric ripple waves and chromatic fringe.
  - Created `createHologramMaterial` with animated scanlines and electrical flicker.
  - Created `createTimeEchoMaterial` with view-dependent Fresnel rim lighting.
- **Object-Pooled Particle System (`ParticlePool.js` & `TemporalParticles.jsx`):**
  - Pre-allocated Float32Array buffers preventing per-frame heap allocations.
  - Fully responsive to Time Freeze (freezes particles) and Time Rewind (inverts particle velocities).
- **Signature Temporal Effects (`TemporalVFXManager.js` & `TemporalScreenEffects.jsx`):**
  - **Time Echo:** Gold/cyan radial resonance pulse.
  - **Time Rewind:** Violet continuum vignette with temporal scanlines.
  - **Time Freeze:** Cyan crystal frost edge glint with Chronostasis status banner.
  - Full accessibility compliance with `reducedMotion` settings.
- **Environment & World Visual Polish:**
  - **World 1:** Added flowing river stream (`WaterStream.jsx`), cliffside waterfall (`Waterfall.jsx`) with mist spray, mossy rock clusters, broken column capitals, runic flagstones, and volumetric sunlight shafts (`LightShaft.jsx`).
  - **World 2:** Added reflective asphalt rain puddles, cracked concrete slabs, high-voltage utility poles, flickering emergency beacons, electrical spark arcs (`ElectricalArc.jsx`), and falling rain weather.
  - **World 3:** Added floating crystalline debris field (`FloatingDebrisField.jsx`), holographic energy bridge (`EnergyBridge.jsx`), temporal storm weather with energy lightning, and 3-phase Chronarch boss visual transitions.
  - **Final Chapter:** Added golden celestial starlight beams, cosmic dust motes, and multi-era floating architectural fragments.
- **Combat & Enemy VFX:**
  - Added crescent slash arc wave to player attacks.
  - Added base temporal runic aura rings to alive enemies.
  - Added combat impact spark bursts on boss and enemy hits.

---

## [Version 1.2.0] — 2026-11-30 (Cinematic Story & Narrative Architecture Upgrade — Prompt 17)

### Story & Character Architecture
- **Centralized Narrative Engine:**
  - Implemented `StoryState.js` tracking active chapters, story flags, lore unlocks, and NPC relationship rapport.
  - Implemented `ChapterManager.js` managing sequence flow from `PROLOGUE` through `THE_LOST_KINGDOM`, `THE_BROKEN_PRESENT`, `THE_FRACTURED_FUTURE`, `THE_LAST_TIMELINE`, and dual endings.
  - Implemented `CharacterManager.js` managing emotional states and relationship stats across 5 major original characters.
- **Original 3D Story Characters & NPCs:**
  - **Archivist Eloria** (`archivist_eloria`): World 1 scholar guarding the Keystone courtyard.
  - **Survivor Kael** (`survivor_kael`): World 2 cybernetic survivor searching for lost signals.
  - **Witness Orion** (`witness_orion`): World 3 transcendent observer at the edge of the collapse.
  - **The Chronarch** (`the_chronarch`): Antagonist and architect of absolute temporal determinism.
  - **Chronologist Aethel** (`chronologist_aethel`): Final Chapter guide at the Zero Horizon convergence.
  - Implemented `NPCEntity.jsx` featuring dynamic idle breathing, talking head nods, emotional gestures, runic base auras, and `[E] Speak` interaction.
- **Branching Dialogue Engine:**
  - Implemented `DialogueDefinitions.js` and `DialogueManager.js` with graph-based conversation nodes.
  - Integrated consequence execution awarding `story_flags` and character affinity modifiers.
  - Added Web Audio synthesis blips for typewriter letter reveals and dialogue progression.
- **Multi-Shot Cinematic Camera & Cutscenes:**
  - Implemented `CinematicCamera.js` with position/target lerping (`easeInOutCubic`), multi-shot choreography, dynamic camera shake, and clean ESC skip handling.
  - Updated `ThirdPersonCamera.jsx` to yield control smoothly to the cinematic camera during active cutscenes.
  - Registered 9 canonical cutscenes in `CutsceneManager.js` (`cutscene_w1_intro`, `cutscene_w1_echo`, `cutscene_w2_intro`, `cutscene_w3_intro`, `cutscene_chronarch_intro`, `cutscene_chronarch_defeat`, `cutscene_final_chapter`, `cutscene_ending_a`, `cutscene_ending_b`).
  - Implemented `CutsceneOverlay.jsx` with 21:9 letterboxing, epoch subtitles, and title cards.
- **Expanded Lore Codex:**
  - Upgraded `StoryJournalModal.jsx` to support 8 categories (`characters`, `worlds`, `artifacts`, `timeline`, `chronarch`, `temporal_events`, `mysteries`, `endings`) with progressive unlock counters.
- **Backend & Admin Systems:**
  - Database migration adding `active_chapter`, `story_flags`, `unlocked_lore`, `dialogue_state`, and `character_relationships` to `player_progress`.
  - Added `StoryController` with endpoints `/api/game/story/state`, `/api/game/story/save-state`, `/api/game/story/dialogue-choice`, and `/api/game/story/lore-unlock`.
  - Added `AdminStoryController` with `/api/admin/story/overview` and `/api/admin/story/validate-content`.
- **Testing & Verification:**
  - Created `StoryAndDialogueTest.php` with 9 passing tests (43 assertions).
  - 100% test pass rate across the full backend test suite: **91/91 tests passed (1323 assertions)**.
  - Vite production build verified with 0 errors.

---

## [Version 1.1.0] — 2026-11-30 (Combat & Gameplay Systems Polish — Prompt 16)
- Implemented real-time combat system (light attack, heavy attack, block, dodge, stamina system).
- Added enemy AI with patrol, alert, chase, attack, hurt, and defeat states.
- Implemented temporal abilities: Time Pulse, Chrono Dash, Temporal Freeze, and Recall.
- Added 3-slot cloud save architecture with slot duplication and deletion.
- Integrated Combat and Abilities feature tests with 100% pass rate.

---

## [Version 1.0.0] — 2026-11-26 (Commercial Master Handover Release)

### Commercial Packaging & Handover Architecture (Prompt 11 & 12)
- **Centralized White-Label & Reskin Architecture:**
  - Built `BrandingController` and `AdminBrandingController` with database persistence in `game_settings`.
  - Added optional white-label customization of product name, tagline, company identity, logo, favicon, and CSS color variables (`--color-cyan`, `--color-purple`, `--color-gold`).
  - Added dedicated Admin Management page (`/admin/branding`) featuring real-time previews (Header, Login, Dashboard, Loading, Menu, Footer).
  - Enforced safe `RESET TO AERVYN DEFAULT` action that restores the official AERVYN brand identity without modifying player accounts or database tables.
- **Dynamic Feature Flags System:**
  - Centralized toggles for Demo Mode, Social Hub, Leaderboard, Friends, Challenges, Achievements, Buyer Inquiry, Product Showcase, White Label, Analytics, and Landing Page.
- **Commercial Showcase & Buyer Demo Mode:**
  - Public Commercial Landing Page (`/`) with 4-world previews, features grid, what's included inventory, realistic system specs, and inquiry form.
  - Sandboxed Buyer Demo Mode (`/demo`) and Completion Screen (`/demo/complete`) with isolated in-memory evaluation milestones and zero database contamination.
  - Commercial Product Specifications Page (`/product`).
  - Buyer Inquiries Pipeline (`POST /api/inquiries`) and Admin Triage CRM (`/admin/inquiries`).
- **DevOps & Turnkey Handover Assets:**
  - Created production deployment templates for Nginx (`deployment/nginx/`), Apache (`deployment/apache/`), Systemd, and Supervisor.
  - Created operational automation scripts (`scripts/install-windows.bat`, `install-linux.sh`, `backup-db.bat`, `backup-db.sh`, `restore-db.bat`, `restore-db.sh`, `deploy.bat`, `deploy.sh`).
  - Created clean environment templates (`backend/.env.example` and `frontend/.env.example`).
  - Expanded comprehensive documentation suite to 18 operational and architectural manuals.

### Security & Hardening
- Implemented rate limiting (`throttle:auth` 5–10 req/min, `throttle:api` 60–120 req/min) on public endpoints.
- Enforced strict MIME type inspection (`png`, `jpg`, `webp`, `svg`, `ico`) and filename regex sanitization on media and branding uploads.
- Protected the official AERVYN brand asset (`aervyn-logo.png`) against administrative deletion.
- Added normalized error boundary (`ErrorBoundary.jsx`) intercepting uncaught runtime/3D exceptions without technical stack trace leaks.
- Enhanced API interceptor with normalized `userFriendlyMessage` handling for 401, 403, 422, 429, 500, and network timeout scenarios.

### Quality Assurance & Automated Testing
- Expanded PHPUnit test suite to **59 automated tests (1,161 assertions)** with 100% pass rate.
- Verified Vite 8 production build (2,890 modules transformed, 0 errors, built in 1.28s).

---

## [Prompt 9 / Pre-1.0.0] — 2026-11-26
- Added Online Social Hub (`/social`) with live unread alert polling.
- Implemented Player Search (`/social/search`) with case-insensitive debounced lookups and public profile dossiers.
- Implemented bidirectional Friendship system (request, accept, decline, cancel, remove).
- Implemented Player Blocking system with automated mutual friendship severance and invitation purging.
- Created asynchronous Player Challenge arena (`courtyard_sprint`, `quantum_harvest`, `phase_bridge_reflex`, `chrono_rift_trial`) with server-side telemetry verification.
- Added Social & Friends Leaderboard with dedicated "Friends Only" view.
- Added 6-control Player Privacy settings page (`/social/privacy`).
- Added Staff Moderation suite (`/admin/social`) with conduct report triage and player social suspension tools.

---

## [Prompt 8] — 2026-11-26
- Created comprehensive Player Dashboard (`/player/dashboard`) featuring live XP gauges, active world cards, and recent achievements.
- Implemented Player Profile customization (`/player/profile`) with 6 avatar hologram presets and bio editor.
- Built Gameplay Statistics breakdown (`/player/statistics`) tracking puzzles, collectibles, and boss victories.
- Implemented Achievements showcase (`/player/achievements`) and Global Leaderboards (`/player/leaderboard`).

---

## [Prompt 7] — 2026-11-26
- Developed 13-section professional Administrative Dashboard (`/admin/*`).
- Integrated studio overview KPIs, player ban/suspension controls, world catalog editor, feedback triage queue, and media library.

---

## [Prompt 6] — 2026-11-26
- Designed and built World 4: The Last Timeline (The Zero Horizon).
- Created Continuum Synchronization puzzle and Nexus Decision room.
- Orchestrated Dual Narrative Endings: Ending A (The Prime Timeline Weaver) and Ending B (The Shattered Continuum).
