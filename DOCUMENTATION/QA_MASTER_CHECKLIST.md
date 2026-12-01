# AERVYN: ECHOES OF TIME — Master QA Audit Checklist

**Release Candidate:** `1.0.0-rc.1`  
**Audit Date:** December 1, 2026  
**Methodology:** Direct source inspection + automated PHPUnit feature/integration verification + Vite production bundle compilation + live headless Chrome CDP & responsive WebGL audit.

---

## 1. Authentication, Authorization & Accounts
| Check | Scope | Evidence / Result | Status |
|---|---|---|---|
| Player registration & Sanctum token issue | `POST /api/auth/register` | Verified via PHPUnit (`GameApiTest`) & live `/api/auth/register` (`201`, 51-char token) | PASS |
| Login / logout & token revocation | `POST /api/auth/login`, `/logout` | Verified via `GameApiTest` & `AuthController` security logs | PASS |
| Inactive & banned user/admin rejection | `AuthController::login`, `AdminMiddleware` | Fixed/verified: `!is_active` and `is_banned` return `403` (`ProductionInfrastructureTest`, `ReleaseCandidateQATest`) | PASS |
| Client-side route guards (`ProtectedRoute`, `AdminRoute`) | `frontend/src/routes/AppRoutes.jsx` | **Fixed P0:** Enforces `<Navigate to="/login">` and `<Navigate to="/admin/login">` for unauth/non-admin visitors (verified live in Chrome) | PASS |
| Password validation & wrong credentials | `AuthController`, `AdminSettingController` | `422` normalized JSON `{ success: false, errors }` | PASS |

## 2. Player Progression, Saves, Network Recovery & IDOR Isolation
| Check | Scope | Evidence / Result | Status |
|---|---|---|---|
| Strict `user_id` scoping (no IDOR) | `GameController`, `PlayerProfileController` | Verified cross-player save/profile isolation + ignored client `user_id` override (`ReleaseCandidateQATest`) | PASS |
| Multi-slot save & NG+ Slot 4 persistence | `GameController`, `SaveSystem`, `GameState`, `NewGamePlusModal` | **Fixed P1:** Expanded save slots `1..4` across API validation, `SaveSystem`, and `GameState` so NG+ Slot 4 never overwrites Slot 1 | PASS |
| Returning player full story hydration | `SaveSystem::loadProgress` / `saveProgress` | **Fixed P1:** Hydrates `worldId`, `activeChapter`, `storyFlags`, `unlockedLore`, `dialogueState`, `characterRelationships` | PASS |
| Network failure / offline save status | `SaveSystem`, `GameHUD`, `GlobalErrorToast` | **Fixed P1:** Displays `SAVE FAILED — Retrying...` on transient failure, `SAVE FAILED` on 4xx rejection, and mounts global recovery toast (`Retry`, `Launcher`, `Dashboard`) | PASS |
| Duplicate completion XP farming prevented | `GameController::completeWorld` | **Fixed P1:** Awards XP only on `!$wasAlreadyCompleted`; verified repeat completion grants `0 XP` (`ReleaseCandidateQATest`) | PASS |

## 3. Story Campaign, Worlds 1–4, Puzzles, Boss & Dual Endings
| Check | Scope | Evidence / Result | Status |
|---|---|---|---|
| World 1 puzzle & portal completion | `PuzzleMechanism.jsx`, `TimePortal.jsx` | **Fixed P1:** Fixed impossible dial modulo loop (`PuzzleMechanism`) & portal Z-coordinate bug (`position[1]+3` -> `position[2]+3`) | PASS |
| World 2 progression & phase puzzle | `BrokenPresent.jsx`, `PhaseAlignmentPuzzle.jsx` | **Fixed P1:** Fixed unsolvable phase prism offset (`PhaseAlignmentPuzzle`); World 1 completion unlocks World 2 in `/api/game/slots` | PASS |
| World 3 traversal, Chronarch Boss & defeat cutscene | `ChronarchBoss.jsx`, `GameState.js`, `TimelineEngine.jsx` | **Fixed P1:** Fixed `bossState.currentHealth` -> `bossState.health`, preserved `boss.active` during defeat cutscene, eliminated stale shockwave closure | PASS |
| Combat hits & simultaneous hit safety | `PlayerCharacter.jsx`, `CombatManager.js`, `EnemyEntity.jsx` | **Fixed P1/P2:** Desktop `[F]`/click and mobile `ATK` invoke `CombatManager.triggerAttack` cleanly; ref-guarded enemy HP prevents double-kill telemetry | PASS |
| Final Chapter & Dual Endings (A & B) | `FinalDecisionModal.jsx`, `CampaignEndingScreen.jsx`, `GameController`, `AchievementService` | **Fixed P1:** Preserves both `ending_a_achieved` and `ending_b_achieved` flags; fixes `CampaignEndingScreen` API `status` check & active slot query | PASS |
| Side missions, collectibles, secrets, Replay & NG+ | `SideContentController`, `SideMissionTracker`, `SideMissionManager`, `ReplayMenuModal` | **Fixed P2:** Scoped `PlayerProgress` updates to item `world_id`; refreshed side missions on world/slot switch; reset boss arena state in `ReplayMenuModal` | PASS |

## 4. Database, Infrastructure, Build & Commercial Readiness
| Check | Scope | Evidence / Result | Status |
|---|---|---|---|
| Automated PHPUnit suite | `backend/tests/Feature` & `Unit` | `114 passed (1675 assertions)`, 0 failed, 0 skipped (latest run) | PASS |
| Database integrity & migrations | `aervyn_db` (20 migrations, 40 tables) | `0` orphan progress rows, `0` duplicate `(user_id, world_id, save_slot)` rows; non-destructive `mysqldump` dry-run verified | PASS |
| Vite production build (`1.0.0-rc.1`) | `frontend/dist/` | Clean build (`1.08s`, 0 build errors); 0 hardcoded backend localhost API URLs in `dist/` | PASS |
| Live Browser & Responsive Matrix | Chrome Headless (`360px`–`1920px`) | 9/9 public/demo routes + `/player/dashboard` + `/play` World 1 WebGL canvas loaded with 0 console errors & 0px overflow | PASS |
| Buyer Demo isolation & Commercial CRM | `/demo`, `/buyer-demo`, `/presentation`, `/admin/inquiries` | Unauthenticated admin/inquiries blocked (`401`); non-admin player blocked (`403`); honeypot & rate-limiting active | PASS |
