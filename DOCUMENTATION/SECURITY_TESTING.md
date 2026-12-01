# AERVYN: ECHOES OF TIME — Security Testing & Test Matrix (`v1.1.2`)

**Feature Suite:** `backend/tests/Feature/SecurityHardeningTest.php` + Full Regression (`135/135` PHPUnit tests passing)

---

## Section 54 — Verified Security Test Matrix

| Control Area | Verification Evidence | Status |
|---|---|---|
| Authentication | Weak password reject (`422`), valid reg (`201`), failed login log + generic error (`422`), `AdminApiTest`, `SecurityHardeningTest` | **PASS** |
| Authorization | `AdminMiddleware` (`401`/`403`) verified across Players, Analytics, Live Ops, Security Monitor, Branding | **PASS** |
| IDOR | `ReleaseCandidateQATest`, `SecurityHardeningTest`, `SocialApiTest` enforce `$request->user()` isolation | **PASS** |
| XSS | Zero `dangerouslySetInnerHTML`/`eval`/`.innerHTML` sinks in `frontend/src/`; `<script>` stripped in inventory (`SecurityHardeningTest`); SVG uploads removed (`422`) | **PASS** |
| SQL Injection | Audited `app/` (`0` raw concatenated SQL inputs); Eloquent parameterized queries across controllers/analytics | **PASS** |
| CSRF / SPA Tokens | Stateless Sanctum Bearer API + `config/session.php` `http_only=true`, `same_site=lax` + explicit CORS | **PASS** |
| CORS | Explicit methods & headers allowlist, separate production vs local origins (`config/cors.php`) | **PASS** |
| Rate Limiting | `auth` (`10/min`), `api` (`120/min`) verified on auth, exports, Live Ops claims, inquiries, telemetry | **PASS** |
| Brute Force | `throttle:auth` + generic validation error + `AUTH_LOGIN_FAILED` monitoring counter | **PASS** |
| Session / Token Security | `SANCTUM_TOKEN_EXPIRATION=1440`, logout/login token rotation, active/banned account checks; client `localStorage` tradeoff documented | **PARTIAL** |
| File Upload | SVG blocked (`422`), `<?php`/`<script` rejected (`422`), MIME + `guessExtension()` UUID filenames | **PASS** |
| Path Traversal | Router rejects `%2F` traversal (`404`), controller applies `basename()`, official logo delete blocked (`403`) | **PASS** |
| Mass Assignment | Zero `$request->all()` model creates across controllers (`Select-String` verified) | **PASS** |
| API & Save Tampering | Forged `xp`, `level`, `chrono_tokens`, invalid `campaign_completed`, out-of-range steps blocked (`422`) | **PASS** |
| Inventory Manipulation | Max `60` items, negative counts rejected (`422`), HTML stripped (`SecurityHardeningTest`) | **PASS** |
| Currency & Reward Replay | `lockForUpdate()`, unique DB indexes, `409 Conflict` duplicate claim/shop block (`LiveOpsTest`, `AdvancedLiveOpsTest`) | **PASS** |
| Leaderboard & Social Abuse | Privacy filter redacts hidden profiles/emails; blocks prevent requests/duels (`LiveOpsTest`, `SocialApiTest`) | **PASS** |
| Secret Exposure & Errors | `User::$hidden`, redacted logs, zero stack traces under `APP_DEBUG=false` (`ProductionInfrastructureTest`) | **PASS** |
