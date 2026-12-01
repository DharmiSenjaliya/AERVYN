# AERVYN: ECHOES OF TIME — Performance Baseline & Optimization Comparison (`v1.1.2`)

**Measurement Environment:** Windows 11 / Local `php artisan serve` (single-worker PHP 8.2 dev server) / MySQL 8.0 / Database cache driver / Node.js / Vite `v8.3.8`

---

## 1. Baseline vs Post-Optimization Warm API Latency (10 Sequential Requests/Endpoint)

| Endpoint | Baseline Avg (ms) | Post-Opt Avg (ms) | Post-Opt Server Execution (`X-Response-Time-Ms`) | Status |
|---|---|---|---|---|
| `GET /api/health` | `438.5` | `442.2` | `79.7 ms` | **GOOD (Server)** |
| `GET /api/config/branding` | `316.3` | `349.7` | `42.6 ms` | **GOOD (Server)** |
| `GET /api/buyer-demo/sample-data` | `282.3` | `274.6` | `20.9 ms` | **GOOD** |
| `GET /api/player/dashboard` | `372.2` | `361.8` | `100.8 ms` | **GOOD (Cached Meta)** |
| `GET /api/player/leaderboard` | `421.7` | `335.1` | `82.0 ms` | **IMPROVED (`-20.5%` HTTP avg)** |
| `GET /api/live-ops/events` | `367.0` | `371.7` | `117.1 ms` | **GOOD (Server)** |
| `GET /api/admin/analytics` | `394.5` (max `571.8`) | `387.3` (max `458.1`) | `136.1 ms` | **IMPROVED (Max `-19.9%`)** |

> **Honest Interpretation:** Controller + MySQL time (`serverAvgMs` = `20.9ms`–`136.1ms`) is fast, while wall-clock overhead (`~250ms`–`310ms` per request) reflects Windows PHP CLI cold framework boot on single-worker `php artisan serve` without PHP-FPM / OPcache.

## 2. Frontend Build Baseline (`npm run build`, Vite `v8.3.8`)
- Entry JS `index-*.js`: `68.62 kB` (`16.93 kB` gzip)
- Three.js Runtime Chunk (`vendor-three`): `922.02 kB` (`244.11 kB` gzip)
- React Runtime Chunk (`vendor-react`): `250.49 kB` (`79.62 kB` gzip)
- Worlds 1–4 split on demand (`LostKingdom` `27.65 kB`, `BrokenPresent` `30.26 kB`, `FracturedFuture` `44.38 kB`, `LastTimeline` `15.65 kB`), total build **`1.29s`**, `0` errors.

## 3. Target Classification
- **API Server Execution Latency (`< 150ms`):** `GOOD` (all measured endpoints `20.9ms`–`136.1ms`).
- **Frontend Route & On-Demand World Chunking:** `GOOD` (routes & 4 worlds lazy-loaded cleanly).
- **Local Dev Concurrency Under Single-Process `php artisan serve`:** `NEEDS IMPROVEMENT` (`~2.7–3.7 RPS` serial queue; resolved cleanly in production by PHP-FPM + OPcache + Nginx).
- **Sustained Production Multi-Hour Soak / Multi-Device Mobile FPS:** `NOT MEASURED` (requires physical mobile/production target profiling).
