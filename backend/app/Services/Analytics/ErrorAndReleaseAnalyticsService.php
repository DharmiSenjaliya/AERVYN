<?php

namespace App\Services\Analytics;

use App\Models\ApplicationError;
use App\Models\TelemetryEvent;
use Illuminate\Support\Facades\DB;

/**
 * Structured Application Error Trending & Release Version Analytics Service.
 * Groups safe diagnostic summaries without ever leaking stack traces or secrets.
 */
class ErrorAndReleaseAnalyticsService
{
    public static function getErrorAnalytics(): array
    {
        $nowUtc = now('UTC');

        $summarizeWindow = function ($since) {
            $base = ApplicationError::where('occurred_at', '>=', $since);
            return [
                'total_errors' => (clone $base)->count(),
                'unresolved_errors' => (clone $base)->where('is_resolved', false)->count(),
                'resolved_errors' => (clone $base)->where('is_resolved', true)->count(),
                'unique_error_types' => (clone $base)->distinct('error_type')->count('error_type'),
                'affected_sessions' => (clone $base)->whereNotNull('session_id')->distinct('session_id')->count('session_id'),
                'affected_players' => (clone $base)->whereNotNull('user_id')->distinct('user_id')->count('user_id'),
            ];
        };

        $topErrors = ApplicationError::select(
            'error_type',
            'error_source',
            'endpoint',
            'component',
            'app_version',
            'is_resolved',
            DB::raw('COUNT(*) as occurrences'),
            DB::raw('MAX(occurred_at) as last_seen_utc')
        )
            ->groupBy('error_type', 'error_source', 'endpoint', 'component', 'app_version', 'is_resolved')
            ->orderByDesc('occurrences')
            ->limit(25)
            ->get();

        $recentErrors = ApplicationError::orderByDesc('occurred_at')
            ->limit(30)
            ->get(['id', 'error_source', 'error_type', 'endpoint', 'component', 'message_summary', 'status_code', 'browser_category', 'platform_category', 'app_version', 'is_resolved', 'occurred_at']);

        return [
            'windows' => [
                'today' => $summarizeWindow($nowUtc->copy()->startOfDay()),
                '7_days' => $summarizeWindow($nowUtc->copy()->subDays(7)),
                '30_days' => $summarizeWindow($nowUtc->copy()->subDays(30)),
            ],
            'top_grouped_errors' => $topErrors,
            'recent_errors' => $recentErrors,
        ];
    }

    public static function getReleaseVersionAnalytics(): array
    {
        $versions = TelemetryEvent::select(
            DB::raw("COALESCE(app_version, '1.0.0') as version"),
            DB::raw('COUNT(*) as total_events'),
            DB::raw("SUM(CASE WHEN event_name IN ('GAME_STARTED','GAME_SESSION_STARTED','SESSION_STARTED') THEN 1 ELSE 0 END) as sessions_started"),
            DB::raw("SUM(CASE WHEN event_name IN ('SAVE_CREATED','GAME_SAVED') THEN 1 ELSE 0 END) as saves_ok"),
            DB::raw("SUM(CASE WHEN event_name IN ('SAVE_FAILED','SAVE_CONFLICT') THEN 1 ELSE 0 END) as save_failures"),
            DB::raw("SUM(CASE WHEN event_name = 'WORLD_COMPLETED' THEN 1 ELSE 0 END) as worlds_completed"),
            DB::raw("SUM(CASE WHEN event_name = 'CLIENT_ERROR' THEN 1 ELSE 0 END) as client_errors")
        )
            ->groupBy('version')
            ->orderByDesc('version')
            ->get();

        $errorCountsByVersion = ApplicationError::select(
            DB::raw("COALESCE(app_version, '1.0.0') as version"),
            DB::raw('COUNT(*) as recorded_errors')
        )
            ->groupBy('version')
            ->pluck('recorded_errors', 'version')
            ->toArray();

        $rows = $versions->map(function ($v) use ($errorCountsByVersion) {
            return [
                'version' => $v->version,
                'total_events' => (int) $v->total_events,
                'sessions_started' => (int) $v->sessions_started,
                'saves_ok' => (int) $v->saves_ok,
                'save_failures' => (int) $v->save_failures,
                'worlds_completed' => (int) $v->worlds_completed,
                'recorded_errors' => (int) ($errorCountsByVersion[$v->version] ?? 0) + (int) $v->client_errors,
            ];
        })->values();

        return [
            'current_backend_version' => (string) config('app.version', '1.1.2'),
            'releases' => $rows,
        ];
    }
}
