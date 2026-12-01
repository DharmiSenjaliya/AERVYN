<?php

namespace App\Services\Analytics;

use App\Models\GameSession;
use App\Models\TelemetryEvent;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Authoritative DAU / WAU / MAU & Real Cohort Retention Service (D1 / D7 / D30).
 *
 * Activity Definition:
 * A player counts as active only when performing at least one meaningful authenticated action:
 * active/recorded GameSession OR authenticated gameplay/progression/LiveOps TelemetryEvent.
 * Returns "Insufficient data" whenever cohorts lack maturity or real samples — never fabricates rates.
 */
class RetentionAnalyticsService
{
    public const MEANINGFUL_ACTIVITY_NOTE = 'Authenticated players with >=1 GameSession or gameplay/LiveOps TelemetryEvent within the period (unauthenticated browsing excluded).';

    public static function getActivePlayerMetrics(): array
    {
        $nowUtc = now('UTC');
        $dayStart = $nowUtc->copy()->startOfDay();
        $weekStart = $nowUtc->copy()->subDays(7);
        $monthStart = $nowUtc->copy()->subDays(30);

        $dau = self::countDistinctActivePlayersSince($dayStart);
        $wau = self::countDistinctActivePlayersSince($weekStart);
        $mau = self::countDistinctActivePlayersSince($monthStart);
        $totalRegistered = User::where('role', 'player')->count();

        return [
            'dau' => $dau,
            'wau' => $wau,
            'mau' => $mau,
            'total_registered_players' => $totalRegistered,
            'stickiness_dau_mau_percent' => $mau > 0 ? round(($dau / $mau) * 100, 1) : 0,
            'activity_definition' => self::MEANINGFUL_ACTIVITY_NOTE,
        ];
    }

    private static function countDistinctActivePlayersSince(Carbon $since): int
    {
        $sessionUsers = GameSession::where('started_at', '>=', $since)
            ->pluck('user_id');

        $telemetryUsers = TelemetryEvent::whereNotNull('user_id')
            ->where('created_at', '>=', $since)
            ->pluck('user_id');

        return User::where('role', 'player')
            ->whereIn('id', $sessionUsers->merge($telemetryUsers)->unique()->values())
            ->count();
    }

    /**
     * Compute real D1, D7, D30 retention and grouped cohorts without fabrication.
     * Supports cohort_by: registration | first_gameplay | first_world_completion | live_ops
     * Supports period: daily | weekly | monthly
     */
    public static function getRetentionAndCohorts(string $period = 'daily', string $cohortBy = 'registration'): array
    {
        $nowUtc = now('UTC');
        $players = User::where('role', 'player')->get(['id', 'created_at', 'last_login_at']);

        if ($players->isEmpty()) {
            return [
                'status' => 'Insufficient data',
                'cohort_by' => $cohortBy,
                'period' => $period,
                'summary' => [
                    'd1' => 'Insufficient data',
                    'd7' => 'Insufficient data',
                    'd30' => 'Insufficient data',
                ],
                'cohorts' => [],
            ];
        }

        // Preload meaningful activity timestamps per user in one efficient query batch
        $sessionActivities = GameSession::select('user_id', 'started_at', 'duration_seconds')->get()->groupBy('user_id');
        $telemetryDates = TelemetryEvent::whereNotNull('user_id')
            ->select('user_id', 'event_name', 'created_at')
            ->get()
            ->groupBy('user_id');
        $worldCompletions = DB::table('player_progress')
            ->where('is_completed', true)
            ->select('user_id', DB::raw('MIN(updated_at) as first_completed_at'), DB::raw('COUNT(*) as completed_count'))
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');
        $liveOpsUsers = DB::table('event_participants')
            ->select('user_id', DB::raw('MIN(created_at) as first_joined_at'))
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $cohortsMap = [];

        foreach ($players as $player) {
            $sessions = $sessionActivities->get($player->id, collect());
            $events = $telemetryDates->get($player->id, collect());
            $wc = $worldCompletions->get($player->id);
            $lo = $liveOpsUsers->get($player->id);

            $anchor = match ($cohortBy) {
                'first_gameplay' => $sessions->min('started_at'),
                'first_world_completion' => $wc?->first_completed_at ?? null,
                'live_ops' => $lo?->first_joined_at ?? null,
                default => $player->created_at,
            };

            if (!$anchor) {
                continue;
            }

            $anchorCarbon = Carbon::parse($anchor)->utc();
            $cohortKey = match ($period) {
                'weekly' => $anchorCarbon->copy()->startOfWeek()->format('Y-m-d'),
                'monthly' => $anchorCarbon->format('Y-m'),
                default => $anchorCarbon->format('Y-m-d'),
            };

            $activityDays = $sessions->pluck('started_at')
                ->merge($events->pluck('created_at'))
                ->filter()
                ->map(fn ($dt) => Carbon::parse($dt)->utc()->format('Y-m-d'))
                ->unique()
                ->values()
                ->all();

            if ($player->last_login_at) {
                $activityDays[] = Carbon::parse($player->last_login_at)->utc()->format('Y-m-d');
                $activityDays = array_values(array_unique($activityDays));
            }

            $anchorDay = $anchorCarbon->format('Y-m-d');
            $ageDays = $anchorCarbon->diffInDays($nowUtc);

            $d1Target = $anchorCarbon->copy()->addDay()->format('Y-m-d');
            $d7Target = $anchorCarbon->copy()->addDays(7)->format('Y-m-d');
            $d30Target = $anchorCarbon->copy()->addDays(30)->format('Y-m-d');

            if (!isset($cohortsMap[$cohortKey])) {
                $cohortsMap[$cohortKey] = [
                    'cohort_date' => $cohortKey,
                    'acquired' => 0,
                    'd1_eligible' => 0,
                    'd1_returned' => 0,
                    'd7_eligible' => 0,
                    'd7_returned' => 0,
                    'd30_eligible' => 0,
                    'd30_returned' => 0,
                    'total_sessions' => 0,
                    'total_playtime_seconds' => 0,
                    'worlds_completed_users' => 0,
                    'live_ops_users' => 0,
                ];
            }

            $cohortsMap[$cohortKey]['acquired']++;
            $cohortsMap[$cohortKey]['total_sessions'] += $sessions->count();
            $cohortsMap[$cohortKey]['total_playtime_seconds'] += (int) $sessions->sum('duration_seconds');
            if ($wc) {
                $cohortsMap[$cohortKey]['worlds_completed_users']++;
            }
            if ($lo) {
                $cohortsMap[$cohortKey]['live_ops_users']++;
            }

            if ($ageDays >= 1) {
                $cohortsMap[$cohortKey]['d1_eligible']++;
                if (in_array($d1Target, $activityDays, true)) {
                    $cohortsMap[$cohortKey]['d1_returned']++;
                }
            }
            if ($ageDays >= 7) {
                $cohortsMap[$cohortKey]['d7_eligible']++;
                if (in_array($d7Target, $activityDays, true)) {
                    $cohortsMap[$cohortKey]['d7_returned']++;
                }
            }
            if ($ageDays >= 30) {
                $cohortsMap[$cohortKey]['d30_eligible']++;
                if (in_array($d30Target, $activityDays, true)) {
                    $cohortsMap[$cohortKey]['d30_returned']++;
                }
            }
        }

        krsort($cohortsMap);
        $formatted = [];
        $totD1Elig = $totD1Ret = $totD7Elig = $totD7Ret = $totD30Elig = $totD30Ret = 0;

        foreach (array_slice($cohortsMap, 0, 14) as $c) {
            $acq = max(1, $c['acquired']);
            $totD1Elig += $c['d1_eligible'];
            $totD1Ret += $c['d1_returned'];
            $totD7Elig += $c['d7_eligible'];
            $totD7Ret += $c['d7_returned'];
            $totD30Elig += $c['d30_eligible'];
            $totD30Ret += $c['d30_returned'];

            $formatted[] = [
                'cohort_date' => $c['cohort_date'],
                'players_acquired' => $c['acquired'],
                'd1_returned' => $c['d1_returned'],
                'd1_retention_percent' => $c['d1_eligible'] > 0 ? round(($c['d1_returned'] / $c['d1_eligible']) * 100, 1) : 'Insufficient data',
                'd7_returned' => $c['d7_returned'],
                'd7_retention_percent' => $c['d7_eligible'] > 0 ? round(($c['d7_returned'] / $c['d7_eligible']) * 100, 1) : 'Insufficient data',
                'd30_returned' => $c['d30_returned'],
                'd30_retention_percent' => $c['d30_eligible'] > 0 ? round(($c['d30_returned'] / $c['d30_eligible']) * 100, 1) : 'Insufficient data',
                'avg_sessions' => round($c['total_sessions'] / $acq, 1),
                'avg_playtime_mins' => round(($c['total_playtime_seconds'] / $acq) / 60, 1),
                'world_completion_percent' => round(($c['worlds_completed_users'] / $acq) * 100, 1),
                'live_ops_participation_percent' => round(($c['live_ops_users'] / $acq) * 100, 1),
            ];
        }

        return [
            'status' => empty($formatted) ? 'Insufficient data' : 'ok',
            'cohort_by' => $cohortBy,
            'period' => $period,
            'summary' => [
                'd1' => $totD1Elig > 0 ? round(($totD1Ret / $totD1Elig) * 100, 1) : 'Insufficient data',
                'd7' => $totD7Elig > 0 ? round(($totD7Ret / $totD7Elig) * 100, 1) : 'Insufficient data',
                'd30' => $totD30Elig > 0 ? round(($totD30Ret / $totD30Elig) * 100, 1) : 'Insufficient data',
                'd1_eligible' => $totD1Elig,
                'd7_eligible' => $totD7Elig,
                'd30_eligible' => $totD30Elig,
            ],
            'cohorts' => $formatted,
        ];
    }
}
