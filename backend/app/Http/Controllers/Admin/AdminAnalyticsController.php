<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsAlert;
use App\Models\ApplicationError;
use App\Models\BuyerDemoSession;
use App\Models\BuyerInquiry;
use App\Models\Collectible;
use App\Models\CommercialDemoTelemetry;
use App\Models\GameSession;
use App\Models\Mission;
use App\Models\PlayerProgress;
use App\Models\TelemetryEvent;
use App\Models\User;
use App\Models\World;
use App\Services\Analytics\AnalyticsService;
use App\Services\Analytics\ErrorAndReleaseAnalyticsService;
use App\Services\Analytics\GameplayAnalyticsService;
use App\Services\Analytics\LiveOpsAnalyticsService;
use App\Services\Analytics\PlayerAnalyticsService;
use App\Services\Analytics\RetentionAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AdminAnalyticsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'range' => 'sometimes|string|in:today,yesterday,7d,30d,90d,custom,all',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'timezone' => 'nullable|timezone',
            'refresh' => 'nullable|boolean',
        ]);

        $range = $validated['range'] ?? '30d';
        $tz = $validated['timezone'] ?? 'UTC';
        $window = AnalyticsService::resolveDateWindow($range, $validated['start_date'] ?? null, $validated['end_date'] ?? null, $tz);
        $bypassCache = filter_var($request->query('refresh', false), FILTER_VALIDATE_BOOLEAN);

        $cacheKey = 'overview:' . md5(json_encode([$window['range'], $window['start_utc']->toIso8601String(), $window['end_utc']->toIso8601String()]));

        $result = AnalyticsService::rememberCached($cacheKey, function () use ($window) {
            $startDate = $window['start_utc'];
            $endDate = $window['end_utc'];

            $activePlayers = RetentionAnalyticsService::getActivePlayerMetrics();
            $totalRegistered = $activePlayers['total_registered_players'];

            $registrationsTrend = User::where('role', 'player')
                ->whereBetween('created_at', [$startDate, $endDate])
                ->select(DB::raw('DATE(created_at) as date'), DB::raw('count(*) as count'))
                ->groupBy('date')
                ->orderBy('date')
                ->get();

            $sessionsTrend = GameSession::whereBetween('started_at', [$startDate, $endDate])
                ->select(DB::raw('DATE(started_at) as date'), DB::raw('count(*) as session_count'), DB::raw('round(avg(duration_seconds) / 60) as avg_duration_mins'))
                ->groupBy('date')
                ->orderBy('date')
                ->get();

            $totalSessionsCount = GameSession::count();
            $avgDurationSeconds = GameSession::avg('duration_seconds') ?: 0;
            $avgDurationMins = round($avgDurationSeconds / 60, 1);

            $worldPopularity = World::orderBy('display_order')->get()->map(function ($w) {
                return [
                    'world_id' => $w->id,
                    'title' => $w->title,
                    'epoch' => $w->epoch,
                    'sessions' => GameSession::where('world_id', $w->id)->count(),
                    'players' => PlayerProgress::where('world_id', $w->id)->count(),
                    'completions' => PlayerProgress::where('world_id', $w->id)->where('is_completed', true)->count(),
                ];
            });

            $completedCampaigns = PlayerProgress::where('campaign_completed', true)->count();
            $campaignCompletionRate = $totalRegistered > 0 ? round(($completedCampaigns / $totalRegistered) * 100, 1) : 0;

            $endingA = PlayerProgress::where('ending_selected', 'ending_a')->count();
            $endingB = PlayerProgress::where('ending_selected', 'ending_b')->count();
            $totalEndings = $endingA + $endingB;

            $allProgress = PlayerProgress::whereNotNull('inventory')->get(['inventory']);
            $itemTally = [];
            foreach ($allProgress as $prog) {
                if (is_array($prog->inventory)) {
                    foreach ($prog->inventory as $item) {
                        $itemId = is_array($item) ? ($item['id'] ?? 'item') : (string) $item;
                        $itemTally[$itemId] = ($itemTally[$itemId] ?? 0) + 1;
                    }
                }
            }
            arsort($itemTally);
            $topItems = [];
            foreach (array_slice($itemTally, 0, 6, true) as $itemId => $count) {
                $collectible = Collectible::find($itemId);
                $topItems[] = [
                    'id' => $itemId,
                    'name' => $collectible?->name ?? ucwords(str_replace('_', ' ', $itemId)),
                    'times_collected' => $count,
                ];
            }

            $dropoffs = [];
            foreach (World::all() as $world) {
                $stuckProgress = PlayerProgress::where('world_id', $world->id)
                    ->where('is_completed', false)
                    ->select('current_step', DB::raw('count(*) as player_count'))
                    ->groupBy('current_step')
                    ->orderByDesc('player_count')
                    ->first();

                if ($stuckProgress) {
                    $mission = Mission::where('world_id', $world->id)
                        ->where('step_number', $stuckProgress->current_step)
                        ->first();
                    $dropoffs[] = [
                        'world_id' => $world->id,
                        'world_title' => $world->title,
                        'step_number' => $stuckProgress->current_step,
                        'mission_title' => $mission?->title ?? "Step {$stuckProgress->current_step}",
                        'players_at_step' => $stuckProgress->player_count,
                    ];
                }
            }

            $eventCounts = TelemetryEvent::whereBetween('created_at', [$startDate, $endDate])
                ->select('event_name', DB::raw('count(*) as count'))
                ->groupBy('event_name')
                ->pluck('count', 'event_name')
                ->toArray();

            $newRegistrations = User::where('role', 'player')->whereBetween('created_at', [$startDate, $endDate])->count();
            $returningPlayers = User::where('role', 'player')
                ->whereNotNull('last_login_at')
                ->whereColumn('last_login_at', '>', 'created_at')
                ->whereBetween('last_login_at', [$startDate, $endDate])
                ->count();

            $achievementUnlocks = DB::table('user_achievements')->count();
            $buyerInquiriesTotal = BuyerInquiry::count();
            $buyerByCategory = BuyerInquiry::select('inquiry_type', DB::raw('count(*) as count'))->groupBy('inquiry_type')->pluck('count', 'inquiry_type')->toArray();
            $buyerByStatus = BuyerInquiry::select('status', DB::raw('count(*) as count'))->groupBy('status')->pluck('count', 'status')->toArray();
            $demoSessionsTotal = BuyerDemoSession::count() + CommercialDemoTelemetry::where('milestone_step', 1)->count();

            $inputEvents = TelemetryEvent::whereBetween('created_at', [$startDate, $endDate])
                ->whereIn('event_name', ['INPUT_DEVICE_ACTIVE', 'CONTROLLER_CONNECTED', 'CONTROLLER_CONNECTION_FAILED'])
                ->get(['event_name', 'metadata']);

            $inputCounts = [
                'keyboard_mouse' => 0,
                'gamepad' => 0,
                'touchscreen' => 0,
                'controller_connected' => 0,
                'controller_failures' => 0,
                'layouts' => [
                    'xbox' => 0,
                    'playstation' => 0,
                    'nintendo' => 0,
                    'generic' => 0,
                ],
            ];
            foreach ($inputEvents as $ev) {
                $meta = is_array($ev->metadata) ? $ev->metadata : [];
                if ($ev->event_name === 'INPUT_DEVICE_ACTIVE') {
                    $dt = $meta['device_type'] ?? 'keyboard_mouse';
                    if (isset($inputCounts[$dt])) {
                        $inputCounts[$dt]++;
                    }
                    if ($dt === 'gamepad') {
                        $fam = $meta['layout_family'] ?? 'generic';
                        $inputCounts['layouts'][isset($inputCounts['layouts'][$fam]) ? $fam : 'generic']++;
                    }
                } elseif ($ev->event_name === 'CONTROLLER_CONNECTED') {
                    $inputCounts['controller_connected']++;
                } elseif ($ev->event_name === 'CONTROLLER_CONNECTION_FAILED') {
                    $inputCounts['controller_failures']++;
                }
            }

            $alertsPayload = AnalyticsService::evaluateAlerts();

            return [
                'has_sufficient_data' => $totalRegistered >= 5 && $totalSessionsCount >= 3,
                'active_players' => $activePlayers,
                'summary' => [
                    'total_players' => $totalRegistered,
                    'dau' => $activePlayers['dau'],
                    'wau' => $activePlayers['wau'],
                    'mau' => $activePlayers['mau'],
                    'new_registrations' => $newRegistrations,
                    'returning_players' => $returningPlayers,
                    'total_sessions' => $totalSessionsCount,
                    'avg_session_duration_mins' => $avgDurationMins,
                    'campaign_completion_rate' => $campaignCompletionRate,
                    'completed_campaigns' => $completedCampaigns,
                    'achievement_unlocks' => $achievementUnlocks,
                ],
                'technical' => [
                    'save_created' => (int) ($eventCounts['SAVE_CREATED'] ?? 0) + (int) ($eventCounts['GAME_SAVED'] ?? 0),
                    'save_failed' => (int) ($eventCounts['SAVE_FAILED'] ?? 0),
                    'save_conflict' => (int) ($eventCounts['SAVE_CONFLICT'] ?? 0),
                    'client_errors' => (int) ($eventCounts['CLIENT_ERROR'] ?? 0),
                    'recorded_app_errors_24h' => $alertsPayload['observed_24h']['unresolved_errors'],
                ],
                'gameplay_funnel' => [
                    'games_started' => (int) ($eventCounts['GAME_STARTED'] ?? 0) + (int) ($eventCounts['GAME_SESSION_STARTED'] ?? 0) + (int) ($eventCounts['SESSION_STARTED'] ?? 0),
                    'worlds_completed' => (int) ($eventCounts['WORLD_COMPLETED'] ?? 0),
                    'boss_started' => (int) ($eventCounts['BOSS_STARTED'] ?? 0),
                    'boss_defeated' => (int) ($eventCounts['BOSS_DEFEATED'] ?? 0),
                    'side_missions_completed' => (int) ($eventCounts['SIDE_MISSION_COMPLETED'] ?? 0),
                    'collectibles_found' => (int) ($eventCounts['COLLECTIBLE_FOUND'] ?? 0),
                ],
                'commercial' => [
                    'buyer_inquiries' => $buyerInquiriesTotal,
                    'by_category' => $buyerByCategory,
                    'by_status' => $buyerByStatus,
                    'demo_sessions' => $demoSessionsTotal,
                    'demo_completed' => (int) ($eventCounts['DEMO_COMPLETED'] ?? CommercialDemoTelemetry::where('completed', true)->count()),
                ],
                'alerts' => $alertsPayload,
                'event_telemetry' => $eventCounts,
                'registrations_trend' => $registrationsTrend,
                'sessions_trend' => $sessionsTrend,
                'world_popularity' => $worldPopularity,
                'endings' => [
                    'ending_a' => $endingA,
                    'ending_b' => $endingB,
                    'ending_a_rate' => $totalEndings > 0 ? round(($endingA / $totalEndings) * 100, 1) : 0,
                    'ending_b_rate' => $totalEndings > 0 ? round(($endingB / $totalEndings) * 100, 1) : 0,
                    'total' => $totalEndings,
                ],
                'top_items' => $topItems,
                'dropoffs' => $dropoffs,
                'input_devices' => $inputCounts,
            ];
        }, AnalyticsService::CACHE_TTL_SECONDS, $bypassCache);

        return response()->json(array_merge(
            [
                'success' => true,
                'data_freshness' => $result['freshness'],
                'cached_at_utc' => $result['cached_at_utc'],
                'window' => [
                    'range' => $window['range'],
                    'start_utc' => $window['start_utc']->toIso8601String(),
                    'end_utc' => $window['end_utc']->toIso8601String(),
                    'timezone' => $window['timezone'],
                ],
            ],
            $result['data']
        ));
    }

    /**
     * Lazy-loaded deep Analytics sections to prevent redundant heavy queries on page open.
     */
    public function section(Request $request, string $section): JsonResponse
    {
        $validated = $request->validate([
            'range' => 'sometimes|string|in:today,yesterday,7d,30d,90d,custom,all',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'period' => 'sometimes|in:daily,weekly,monthly',
            'cohort_by' => 'sometimes|in:registration,first_gameplay,first_world_completion,live_ops',
            'refresh' => 'nullable|boolean',
        ]);

        $window = AnalyticsService::resolveDateWindow(
            $validated['range'] ?? '30d',
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null
        );
        $bypass = filter_var($request->query('refresh', false), FILTER_VALIDATE_BOOLEAN);

        $period = $validated['period'] ?? 'daily';
        $cohortBy = $validated['cohort_by'] ?? 'registration';
        $cacheKey = "sec:{$section}:" . md5(json_encode([$window['range'], $window['start_utc']->toIso8601String(), $window['end_utc']->toIso8601String(), $period, $cohortBy]));

        $resolved = AnalyticsService::rememberCached($cacheKey, function () use ($section, $window, $period, $cohortBy) {
            return match ($section) {
                'retention' => [
                    'active_players' => RetentionAnalyticsService::getActivePlayerMetrics(),
                    'cohorts' => RetentionAnalyticsService::getRetentionAndCohorts($period, $cohortBy),
                ],
                'funnel' => [
                    'player_funnel' => GameplayAnalyticsService::getPlayerFunnel(),
                    'world_performance' => GameplayAnalyticsService::getWorldPerformance($window),
                ],
                'gameplay' => array_merge(
                    [
                        'missions' => GameplayAnalyticsService::getMissionAnalytics($window),
                    ],
                    GameplayAnalyticsService::getPuzzleCombatAndChronarchAnalytics(),
                    GameplayAnalyticsService::getAchievementsCollectiblesAndSecrets()
                ),
                'players' => [
                    'distribution' => PlayerAnalyticsService::getProgressionDistribution(),
                    'segments' => PlayerAnalyticsService::getAdminSegments(100),
                    'engagement_formula' => PlayerAnalyticsService::ENGAGEMENT_FORMULA,
                ],
                'liveops' => LiveOpsAnalyticsService::getLiveOpsAndSocialAnalytics($window),
                'errors' => ErrorAndReleaseAnalyticsService::getErrorAnalytics(),
                'releases' => ErrorAndReleaseAnalyticsService::getReleaseVersionAnalytics(),
                'alerts' => [
                    'alerts' => AnalyticsService::evaluateAlerts(),
                    'anomalies' => AnalyticsService::detectAnomalies(),
                ],
                default => abort(404, 'Unknown analytics intelligence section.'),
            };
        }, AnalyticsService::CACHE_TTL_SECONDS, $bypass);

        return response()->json([
            'success' => true,
            'section' => $section,
            'data_freshness' => $resolved['freshness'],
            'cached_at_utc' => $resolved['cached_at_utc'],
            'data' => $resolved['data'],
        ]);
    }

    /**
     * Authorized sanitized CSV/JSON analytics export (excludes emails, passwords, tokens).
     */
    public function export(Request $request): Response
    {
        $validated = $request->validate([
            'format' => 'sometimes|in:csv,json',
            'type' => 'sometimes|in:events,live_ops,errors,segments',
            'range' => 'sometimes|string|in:today,yesterday,7d,30d,90d,custom,all',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date',
            'world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'event_id' => 'nullable|integer|min:1',
        ]);

        $format = $validated['format'] ?? 'json';
        $type = $validated['type'] ?? 'events';
        $window = AnalyticsService::resolveDateWindow(
            $validated['range'] ?? '30d',
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null
        );

        $rows = AnalyticsService::buildSanitizedExportRows(
            $type,
            $window,
            $validated['world_id'] ?? null,
            isset($validated['event_id']) ? (int) $validated['event_id'] : null
        );

        if ($format === 'csv') {
            $lines = [];
            if (!empty($rows)) {
                $headers = array_keys($rows[0]);
                $lines[] = implode(',', array_map(fn ($h) => '"' . str_replace('"', '""', (string) $h) . '"', $headers));
                foreach ($rows as $r) {
                    $vals = array_map(function ($v) {
                        $str = is_array($v) ? implode('|', $v) : (string) ($v ?? '');
                        return '"' . str_replace('"', '""', $str) . '"';
                    }, array_values($r));
                    $lines[] = implode(',', $vals);
                }
            } else {
                $lines[] = '"message"';
                $lines[] = '"No analytics records matched this filter"';
            }

            return response(implode("\n", $lines), 200, [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"aervyn-analytics-{$type}.csv\"",
            ]);
        }

        return response()->json([
            'success' => true,
            'export_type' => $type,
            'count' => count($rows),
            'exported_at_utc' => now('UTC')->toIso8601String(),
            'rows' => $rows,
        ]);
    }

    public function resolveError(int $id): JsonResponse
    {
        $err = ApplicationError::findOrFail($id);
        $err->is_resolved = !$err->is_resolved;
        $err->save();
        AnalyticsService::invalidateCache();

        return response()->json(['success' => true, 'error' => $err]);
    }

    public function acknowledgeAlert(int $id): JsonResponse
    {
        $alert = AnalyticsAlert::findOrFail($id);
        $alert->is_acknowledged = true;
        $alert->save();
        AnalyticsService::invalidateCache();

        return response()->json(['success' => true, 'alert' => $alert]);
    }
}
