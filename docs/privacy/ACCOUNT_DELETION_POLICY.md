# AERVYN: ECHOES OF TIME — Account Deletion Policy & Gameplay Impact Notice

**Product:** `AERVYN: ECHOES OF TIME` (`CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.`)  
**Implementation:** `AccountDeletionService.php`, `/player/privacy`, `/admin/privacy`

---

## 1. Deletion Request & Verification Workflow
1. **Authenticated Request Only:** Requests must be submitted from an authenticated account (`/api/privacy/deletion-requests` or `/player/privacy`).
2. **Re-Authentication & Explicit Confirmation:** The player must enter their current password (`Hash::check`) and type the exact confirmation phrase (`DELETE MY ACCOUNT`).
3. **14-Day Grace Period (`SCHEDULED`):**
   - Verified requests enter a configurable `14`-day grace window (`AERVYN_DELETION_GRACE_DAYS`, `users.deletion_status = 'PENDING'`).
   - Public profile, leaderboard indexing, and optional analytics/marketing consents are immediately switched OFF.
   - A status notification is delivered inside the player account (`SocialNotificationService`).
4. **Cancellation Option:** Before execution completes, the player may cancel the scheduled deletion (`POST /api/privacy/deletion-requests/{id}/cancel`), restoring `deletion_status = 'NONE'`.

---

## 2. Game Progress & Social Impact (Irreversible After Execution)

Once the grace period completes (or an authorized Super Admin processes the request), the following records are **permanently deleted** inside a database transaction:

| Game / Account Area | Behavior Upon Execution |
| --- | --- |
| **World Progress** | All Slots `1–4` and New Game+ world records (`player_progress`, `player_save_snapshots`, `player_expansion_states`, `new_game_plus_profiles`) are permanently erased. |
| **Missions & Checkpoints** | Active mission steps, side mission progression (`player_side_missions`), and checkpoint coordinates are permanently deleted. |
| **Inventory & Abilities** | All slot inventories, abilities, and combat stats are deleted. |
| **Achievements** | All unlocked achievements (`user_achievements`) and event milestones (`player_event_progress`, `player_season_progress`) are permanently removed. |
| **Collectibles & Secrets** | All discovered collectibles (`player_collectibles`), secrets (`player_secrets`), and lore unlocks are deleted. |
| **Story Endings** | Dialogue states, NPC relationships, and Ending A / Ending B flags are permanently removed. |
| **Social Connections** | Friendships, friend requests, blocks, activity feeds, and social notifications are deleted. |
| **Leaderboards** | The account is excluded from global, social, and live-event leaderboards immediately upon scheduling and permanently after execution. |

**No Post-Deletion Recovery Guarantee:** Once executed, neither player progression nor account credentials can be recovered from within the application. Download a JSON personal data export *before* confirming deletion if you wish to keep a personal copy.

---

## 3. Anonymization & Legitimate Retention Exceptions
- **User Account Row:** Pseudonymized (`DeletedUser#<id>`, non-routable randomized `@anonymized.local` email, unguessable password hash, `is_active = false`, `anonymized_at` stamped).
- **Analytics & Errors:** `user_id` is set to `null` across `telemetry_events` and `application_errors` so aggregate counts remain intact without linking back to an identity.
- **Feedback & Support Tickets:** Feedback rows unlink `user_id` and mask names/emails; support tickets replace contact fields with `Deleted Explorer` / `deleted@anonymized.local`.
- **Audit & Financial/Security Integrity:** Non-PII currency ledger audit codes, privacy deletion audit hashes (`subject_ref`), and executed commercial B2B license records (`commercial_licenses`) remain retained without plaintext passwords or player personal details.
