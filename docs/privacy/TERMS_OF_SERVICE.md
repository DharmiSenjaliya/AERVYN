# AERVYN: ECHOES OF TIME — Terms of Service (DRAFT)

> **IMPORTANT LEGAL NOTICE:** This document is an **operational draft** requiring qualified legal review prior to commercial publication.

**Terms Version:** `1.0.0-draft`  
**Product:** `AERVYN: ECHOES OF TIME` (`CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.`)

---

## 1. Accounts & Eligibility
- Operators and buyers determine applicable minimum age requirements and jurisdiction-specific notices prior to launch.
- You are responsible for maintaining the confidentiality of your account password and Sanctum session credentials.

## 2. Acceptable Use & Progression Integrity
- You agree not to manipulate client save payloads, forge server-authoritative progression values (`xp`, `level`, `chrono_tokens`, story endings), exploit APIs, or bypass rate limits.
- Social harassment, abusive challenge metadata, or unauthorized probing of other accounts is prohibited and may result in social suspension or account deactivation.

## 3. Virtual Items, XP & Chrono Tokens
- In-game XP, achievements, collectibles, cosmetics, titles, frames, and Live Ops Chrono Tokens are strictly virtual gameplay states with **zero cash value**, no external transferability, and no randomized real-money loot boxes.

## 4. Service Availability & Maintenance
- Planned maintenance windows may temporarily return HTTP `503` on gameplay endpoints (`Expected availability` and `Support contact` displayed to players) while preserving cloud save records in database storage.
- Cloud saves are protected via transactional updates and recovery snapshots (`player_save_snapshots`), though operators remain responsible for host backups and off-site disaster recovery (`DISASTER_RECOVERY.md`).

## 5. Account Termination & Self-Service Deletion
- Players may request account deletion inside `/player/privacy` (password verification + confirmation required; 14-day cancellation window). Once finalized, game saves and progress cannot be restored.
- Commercial source code, white-label deployment, and licensing rights are governed strictly by separate executed commercial licensing agreements.
