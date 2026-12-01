# AERVYN: ECHOES OF TIME — Analytics Privacy & Data Minimization (`v1.1.2`)

## Strict Data Minimization Policy
1. **Never Collected:** Passwords, Sanctum bearer tokens, payment secrets, private social message contents, raw device fingerprints, or unnecessary exact geolocation.
2. **Metadata Validation:** Client telemetry rejects unknown event names (`422`), strips non-allowlisted metadata keys (`password`, `token`, `email`, `secret` dropped unconditionally), and rejects oversized metadata payloads (`> 4096` bytes at HTTP ingress; capped `<= 2048` bytes before persistence).
3. **Role & Scope Separation:**
   - Players access only their own records via `/api/player/statistics`, `/progression`, `/activity`, `/collectibles`, and `/events`.
   - Aggregate studio KPIs, cohort matrices, behavioral segments, error logs, alerts, anomaly indicators, secret discovery rates, and sanitized exports require `AdminMiddleware` (`403` for players, `401` unauthenticated).
4. **Sanitized Exports:** CSV/JSON exports omit email addresses, credentials, and tokens.
5. **Advisory-Only Anomaly Detection:** `NORMAL`, `REVIEW`, and `HIGH_RISK` indicators surface operational review evidence only and never auto-ban accounts.
