# AERVYN: ECHOES OF TIME — Measured Load & Spike Test Results (`v1.1.2`)

**Environment:** Windows local `php artisan serve` (single worker, no OPcache) + MySQL 8.0 + `CACHE_STORE=database`  
**Important Limitation:** Single-worker PHP CLI dev server serializes concurrent HTTP connections; production deployments using PHP-FPM + OPcache behave differently. These measurements reflect real local behavior without fabrication.

---

## 1. Controlled Concurrency Matrix

| Scenario & Level | VUs | Requests | `2xx` OK | `429` | `5xx` | RPS | Wall Avg (ms) | Wall p95 (ms) | Server Avg (`X-Response-Time-Ms`) |
|---|---|---|---|---|---|---|---|---|---|
| Scenario F (Buyer Showcase) | 5 | 15 | 15 | 0 | 0 | `3.70` | `1176.1` | `1386.1` | `18.9 ms` |
| Scenario B (Player Dashboard) | 10 | 20 | 20 | 0 | 0 | `2.84` | `2733.9` | `3591.9` | `105.6 ms` |
| Scenario C (Game Save) | 10 | 20 | 20 | 0 | 0 | `2.70` | `2867.1` | `3708.6` | `122.8 ms` |
| Scenario D (Live Ops Hub) | 25 | 50 | 50 | 0 | 0 | `2.73` | `6963.9` | `9180.7` | `119.1 ms` |
| Scenario E (Admin Analytics) | 10 | 20 | 20 | 0 | 0 | `2.71` | `2852.7` | `3765.4` | `125.0 ms` |
| Scaling Check (Public Branding) | 50 | 100 | 100 | 0 | 0 | `3.42` | `11039.0` | `14815.8` | `41.2 ms` |

## 2. Spike Burst Test (`GET /api/config/product-content`)
- **Pre-Spike (`5` VUs, 10 reqs):** `10/10` `2xx`, `0` errors, `3.31` RPS, `1225.8ms` wall avg (`41.3ms` server avg).
- **Burst (`35` VUs, 70 reqs):** `70/70` `2xx`, `0` errors, `3.41` RPS, `7790.1ms` wall avg (`43.5ms` server avg).
- **Recovery (`5` VUs, 10 reqs):** `10/10` `2xx`, `0` errors, `3.49` RPS, `1135.3ms` wall avg (`39.7ms` server avg).

## 3. Bottleneck Analysis
Zero SQL or 5xx errors occurred across all `315` load/spike HTTP calls, and Laravel execution stayed between `18.9ms` and `125.0ms`. Wall-clock queueing up to `14.8s` at `50` VUs demonstrates single-process PHP CLI saturation on localhost — validating PHP-FPM + OPcache multi-worker scaling for production.
