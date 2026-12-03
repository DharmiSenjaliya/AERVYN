# AERVYN: ECHOES OF TIME — Troubleshooting Summary

Refer to [`DOCUMENTATION/MAINTENANCE_HANDOVER.md`](../../DOCUMENTATION/MAINTENANCE_HANDOVER.md) and [`DOCUMENTATION/TROUBLESHOOTING.md`](../../DOCUMENTATION/TROUBLESHOOTING.md) for full diagnostic commands covering:
- **HTTP 401 / Auth Issues:** Align `APP_URL`, `SANCTUM_STATEFUL_DOMAINS`, and `CORS_ALLOWED_ORIGINS` in `backend/.env`; wait `60s` if `throttle:auth` (`10/min`) tripped.
- **HTTP 409 Save Conflict:** Expected optimistic lock on stale `save_revision`; reload latest server slot before re-saving.
- **Vite / Build Issues:** Match `VITE_API_URL` in `frontend/.env.production` to the live API origin and rerun `npm run build`.
- **WebGL Unavailable:** Fallback screen in `ScenePerformanceHelper.jsx` activates cleanly if hardware acceleration is disabled.
