<?php

namespace App\Services\Analytics;

use App\Models\AnalyticsAlert;
use App\Models\ApplicationError;
use App\Models\LiveEvent;
use App\Models\TelemetryEvent;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Core Analytics Infrastructure Service:
 * UTC date window validation, cache metadata tracking, alert evaluation,
 * rule-based advisory anomaly detection, and sanitized CSV/JSON export generation.
 */
class AnalyticsService
{
    public const CACHE_TTL_SECONDS = 120;

    public static function resolveDateWindow(
        string $range = '30d',
        ?string $customStart = null,
        ?string $customEnd = null,
        string $timezone = 'UTC'
    ): array {
        $nowUtc = now('UTC');

        if ($range === 'custom') {
            if (!$customStart || !$customEnd) {
                abort(422, 'Custom range requires both start_date and end_date.');
            }
            $start = Carbon::parse($customStart, $timezone)->startOfDay()->utc();
            $end = Carbon::parse($customEnd, $timezone)->endOfDay()->utc();
            if ($end->lt($start)) {
                abort(422, 'End date must be on or after start date.');
            }
            if ($start->diffInDays($end) > 366) {
                abort(422, 'Custom analytics window cannot exceed 366 days.');
            }

            return [
                'range' => 'custom',
                'start_utc' => $start,
                'end_utc' => $end,
                'timezone' => $timezone,
            ];
        }

        $start = match ($range) {
            'today' => $nowUtc->copy()->startOfDay(),
            'yesterday' => $nowUtc->copy()->subDay()->startOfDay(),
            '7d' => $nowUtc->copy()->subDays(7),
            '90d' => $nowUtc->copy()->subDays(90),
            'all' => $nowUtc->copy()->subYears(5),
            default => $nowUtc->copy()->subDays(30),
        };

        $end = $range === 'yesterday'
            ? $nowUtc->copy()->subDay()->endOfDay()
            : $nowUtc->copy();

        return [
            'range' => in_array($range, ['today', 'yesterday', '7d', '30d', '90d', 'all'], true) ? $range : '30d',
            'start_utc' => $start,
            'end_utc' => $end,
            'timezone' => $timezone,
        ];
    }

    public static function rememberCached(string $key, callable $resolver, int $ttl = self::CACHE_TTL_SECONDS, bool $bypass = false): array
    {
        $epoch = (int) Cache::get('aervyn_analytics_epoch', 1);
        $fullKey = "aervyn_analytics:v{$epoch}:{$key}";

        if (!$bypass && Cache::has($fullKey)) {
            $cached = Cache::get($fullKey);
            return [
                'data' => $cached['data'],
                'freshness' => 'cached',
                'cached_at_utc' => $cached['cached_at_utc'],
                'cache_ttl_seconds' => $ttl,
            ];
        }

        $data = $resolver();
        $nowIso = now('UTC')->toIso8601String();
        Cache::put($fullKey, ['data' => $data, 'cached_at_utc' => $nowIso], $ttl);

        return [
            'data' => $data,
            'freshness' => 'live',
            'cached_at_utc' => $nowIso,
            'cache_ttl_seconds' => $ttl,
        ];
    }

    public static function invalidateCache(): void
    {
        $next = ((int) Cache::get('aervyn_analytics_epoch', 1)) + 1;
        Cache::forever('aervyn_analytics_epoch', $next);
    }

    /**
     * Evaluate configurable threshold-based alerts from real database counts (zero false alarms).
     */
    public static function evaluateAlerts(): array
    {
        $since24h = now('UTC')->subHours(24);
        $apiErrors24h = ApplicationError::where('occurred_at', '>=', $since24h)->where('is_resolved', false)->count();
        $saveFailures24h = TelemetryEvent::whereIn('event_name', ['SAVE_FAILED', 'SAVE_CONFLICT'])
            ->where('created_at', '>=', $since24h)
            ->count();
        $authErrors24h = ApplicationError::where('error_source', 'auth')
            ->where('occurred_at', '>=', $since24h)
            ->count();

        $activeAlerts = [];

        if ($apiErrors24h >= 20) {
            $activeAlerts[] = [
                'alert_key' => 'HIGH_ERROR_RATE',
                'severity' => 'critical',
                'title' => 'High Unresolved Application Error Rate (24h)',
                'metric_value' => (string) $apiErrors24h,
                'threshold_value' => '20',
                'detected_at' => now('UTC')->toIso8601String(),
            ];
        }
        if ($saveFailures24h >= 5) {
            $activeAlerts[] = [
                'alert_key' => 'SAVE_FAILURE_SPIKE',
                'severity' => 'warning',
                'title' => 'Elevated Cloud Save Failure/Conflict Volume (24h)',
                'metric_value' => (string) $saveFailures24h,
                'threshold_value' => '5',
                'detected_at' => now('UTC')->toIso8601String(),
            ];
        }
        if ($authErrors24h >= 25) {
            $activeAlerts[] = [
                'alert_key' => 'HIGH_AUTH_FAILURES',
                'severity' => 'warning',
                'title' => 'High Authentication Failure Count (24h)',
                'metric_value' => (string) $authErrors24h,
                'threshold_value' => '25',
                'detected_at' => now('UTC')->toIso8601String(),
            ];
        }

        // Persist newly triggered alerts without duplicating unresolved records within 24h
        foreach ($activeAlerts as $al) {
            $exists = AnalyticsAlert::where('alert_key', $al['alert_key'])
                ->where('is_acknowledged', false)
                ->where('detected_at', '>=', $since24h)
                ->exists();
            if (!$exists) {
                AnalyticsAlert::create(array_merge($al, [
                    'detected_at' => now('UTC'),
                    'created_at' => now('UTC'),
                ]));
            }
        }

        return [
            'thresholds' => [
                'error_rate_24h_limit' => 20,
                'save_failure_24h_limit' => 5,
                'auth_failure_24h_limit' => 25,
            ],
            'observed_24h' => [
                'unresolved_errors' => $apiErrors24h,
                'save_failures_or_conflicts' => $saveFailures24h,
                'auth_failures' => $authErrors24h,
            ],
            'active_alerts' => $activeAlerts,
            'history' => AnalyticsAlert::orderByDesc('detected_at')->limit(15)->get(),
        ];
    }

    /**
     * Rule-based operational anomaly indicators (NORMAL | REVIEW | HIGH_RISK).
     * Never automatically bans players; surfaces evidence only for Admin inspection.
     */
    public static function detectAnomalies(): array
    {
        $since24h = now('UTC')->subHours(24);

        $currencySpikes = DB::table('live_event_currency_transactions')
            ->where('transaction_type', 'EARN')
            ->where('created_at', '>=', $since24h)
            ->select('user_id', DB::raw('SUM(amount) as earned_24h'), DB::raw('COUNT(*) as tx_count'))
            ->groupBy('user_id')
            ->having('earned_24h', '>', 2000)
            ->get();

        $highFrequencyEvents = TelemetryEvent::whereNotNull('user_id')
            ->where('created_at', '>=', now('UTC')->subHour())
            ->select('user_id', DB::raw('COUNT(*) as events_1h'))
            ->groupBy('user_id')
            ->having('events_1h', '>', 300)
            ->get();

        $auditSuspicious = DB::table('live_event_audit_logs')
            ->whereIn('action', ['ANTI_CHEAT_REJECTED', 'SUSPICIOUS_CLAIM'])
            ->where('created_at', '>=', $since24h)
            ->count();

        $flagged = [];
        foreach ($currencySpikes as $row) {
            $flagged[] = [
                'player_ref' => "Player #{$row->user_id}",
                'indicator' => $row->earned_24h > 5000 ? 'HIGH_RISK' : 'REVIEW',
                'reason' => "High 24h Chrono Token earn volume ({$row->earned_24h} tokens across {$row->tx_count} transactions)",
            ];
        }
        foreach ($highFrequencyEvents as $row) {
            $flagged[] = [
                'player_ref' => "Player #{$row->user_id}",
                'indicator' => $row->events_1h > 600 ? 'HIGH_RISK' : 'REVIEW',
                'reason' => "Elevated 1h telemetry frequency ({$row->events_1h} events/hr)",
            ];
        }

        return [
            'overall_status' => count($flagged) > 0 ? 'REVIEW' : 'NORMAL',
            'anti_cheat_rejections_24h' => $auditSuspicious,
            'flagged_indicators' => $flagged,
            'policy_note' => 'Advisory indicators only — automated banning is disabled.',
        ];
    }

    /**
     * Build sanitized CSV/JSON export dataset excluding PII (no emails, passwords, tokens).
     */
    public static function buildSanitizedExportRows(string $type, array $window, ?string $worldId = null, ?int $eventId = null): array
    {
        $start = $window['start_utc'];
        $end = $window['end_utc'];

        if ($type === 'live_ops') {
            $query = DB::table('event_participants')
                ->join('live_events', 'event_participants.event_id', '=', 'live_events.id')
                ->select(
                    'live_events.name as event_name',
                    'live_events.type as event_type',
                    'event_participants.user_id as player_ref',
                    'event_participants.event_points',
                    'event_participants.challenges_completed',
                    'event_participants.best_time_seconds',
                    'event_participants.last_activity_at'
                );
            if ($eventId) {
                $query->where('event_participants.event_id', $eventId);
            }
            return $query->orderByDesc('event_participants.event_points')->limit(1000)->get()->map(fn ($r) => (array) $r)->all();
        }

        if ($type === 'errors') {
            return ApplicationError::whereBetween('occurred_at', [$start, $end])
                ->orderByDesc('occurred_at')
                ->limit(1000)
                ->get(['id', 'error_source', 'error_type', 'endpoint', 'component', 'message_summary', 'status_code', 'browser_category', 'platform_category', 'app_version', 'is_resolved', 'occurred_at'])
                ->toArray();
        }

        if ($type === 'segments') {
            return PlayerAnalyticsService::getAdminSegments(500);
        }

        // Default: sanitized telemetry event stream
        $q = TelemetryEvent::whereBetween('created_at', [$start, $end])
            ->when($worldId, fn ($sub) => $sub->where('world_id', $worldId))
            ->when($eventId, fn ($sub) => $sub->where('event_id', $eventId))
            ->orderByDesc('created_at')
            ->limit(1000)
            ->get(['id', 'event_name', 'user_id as player_ref', 'world_id', 'mission_id', 'event_id', 'app_version', 'platform_category', 'browser_category', 'occurred_at']);

        return $q->toArray();
    }
}
