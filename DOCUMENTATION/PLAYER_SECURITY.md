# AERVYN: ECHOES OF TIME — Player Account & Data Security (`v1.1.2`)

## Player Account Controls & Privacy
- **Registration & Passwords:** Enforces valid email formatting, uniqueness checks, `min:8` mixed alphanumeric passwords, bcrypt hashing (`'password' => 'hashed'`), and explicit confirmation (`confirmed`).
- **Authentication & Token Hygiene:** `AuthController::login` validates password hash via constant-time `Hash::check()`, revokes old Sanctum tokens on sign-in, records SHA-256 anonymized failed login diagnostics without leaking plaintext credentials, and supports explicit `POST /api/auth/logout` revocation.
- **IDOR Isolation:** Every player endpoint (`/api/game/*`, `/api/player/*`, `/api/live-ops/*`, `/api/social/*`) resolves the acting account strictly from `$request->user()` — never trusting a body-submitted `user_id` or `player_id` — and respects `PlayerPrivacySetting` and `blocked_players`.
- **Personal Scope:** Players can view only their own statistics, save slots (`1–4`), achievements, collectibles, currency ledger, notification preferences, and personal timeline.
