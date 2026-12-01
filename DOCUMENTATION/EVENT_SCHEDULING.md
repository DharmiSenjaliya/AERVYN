# AERVYN: ECHOES OF TIME — Automated UTC Event Scheduling (`v1.1.1`)

## Authoritative Server Clock & Scheduler
All event transitions rely exclusively on server UTC time (`now('UTC')`) — never client device clocks.

- **Console Command:** `php artisan live-ops:tick` (`App\Console\Commands\ProcessLiveOpsLifecycle`)
- **Cron Schedule:** Registered `Schedule::command('live-ops:tick')->everyMinute();` in `backend/routes/console.php`
- **Admin Trigger:** Admins can also execute an immediate tick via `POST /api/admin/live-ops/scheduler/tick` (`Run Lifecycle Tick` button in `/admin/live-ops`).

## Lifecycle State Machine
1. **`scheduled -> active`:** Automatically activates scheduled events when `starts_at <= now('UTC')`, provided the event has at least 1 active challenge (`is_active = true`). Dispatches an `event_started` notification and records `EVENT_PUBLISHED` in `live_event_audit_logs`.
2. **`active -> completed`:** Automatically closes active events when `ends_at < now('UTC')` and records `EVENT_COMPLETED`.
3. **Ending-Soon Notices:** Broadcasts a single deduplicated `event_ending_soon` notice for active events ending within 24 UTC hours.
4. **Season Closure & Immutability:** Closes expired active seasons (`status = 'completed'`, `is_immutable = true`) automatically once `ends_at < now('UTC')`.
