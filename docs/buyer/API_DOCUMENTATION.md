# AERVYN: ECHOES OF TIME — REST API Documentation Summary

**Verified Routes:** `261` endpoints registered under `/api/*` (`php artisan route:list --path=api`).  
Full endpoint schemas reside across [`DOCUMENTATION/API_DOCUMENTATION.md`](../../DOCUMENTATION/API_DOCUMENTATION.md), [`DOCUMENTATION/ANALYTICS_API.md`](../../DOCUMENTATION/ANALYTICS_API.md), and [`DOCUMENTATION/CONTENT_API_DOCUMENTATION.md`](../../DOCUMENTATION/CONTENT_API_DOCUMENTATION.md).

- **Public & Demo:** `GET /api/health`, `POST /api/auth/{register,login}`, `GET /api/config/{branding,features,product-content,expansion-announcements}`, `POST /api/inquiries`, `POST /api/buyer-demo/validate-token`, `GET /api/buyer-demo/sample-data`.
- **Authenticated Player & Game (`auth:sanctum + maintenance`):** `/api/game/{state,slots,save,checkpoint,complete-world,reset,session/*}`, `/api/game/story/*` (Slots `1–4`), `/api/game/{side-missions,collectibles,secrets,world-completion,replay/*,challenges,ng-plus/*}`, `/api/player/*`, `/api/live-ops/*`, `/api/social/*`, and `/api/expansions/*`.
- **Admin (`auth:sanctum + admin`):** `/api/admin/*` across all 24 Admin sections.
