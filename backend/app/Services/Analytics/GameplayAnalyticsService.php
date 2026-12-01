<?php

namespace App\Services\Analytics;

use App\Models\Collectible;
use App\Models\GameSession;
use App\Models\Mission;
use App\Models\PlayerProgress;
use App\Models\Secret;
use App\Models\TelemetryEvent;
use App\Models\User;
use App\Models\World;
use Illuminate\Support\Facades\DB;

/**
 * Campaign Funnel, World/Mission Performance, Puzzles, Combat, Chronarch Boss,
 * Achievements, Collectibles, and Environmental Secrets Analytics.
 */
class GameplayAnalyticsService
{
    public static function getPlayerFunnel(): array
    {
        $registered = User::where('role', 'player')->count();
        $firstLogin = User::where('role', 'player')->whereNotNull('last_login_at')->count();
        $startedGame = PlayerProgress::distinct('user_id')->count('user_id');
        $completedW1 = PlayerProgress::where('world_id', 'world_1')->where('is_completed', true)->distinct('user_id')->count('user_id');
        $completedW2 = PlayerProgress::where('world_id', 'world_2')->where('is_completed', true)->distinct('user_id')->count('user_id');
        $completedW3 = PlayerProgress::where('world_id', 'world_3')->where('is_completed', true)->distinct('user_id')->count('user_id');
        $reachedFinal = PlayerProgress::where('world_id', 'world_final')->distinct('user_id')->count('user_id');
        $completedEnding = PlayerProgress::where('campaign_completed', true)->distinct('user_id')->count('user_id');

        $stages = [
            ['stage' => 'Registered', 'count' => $registered],
            ['stage' => 'First Login', 'count' => $firstLogin],
            ['stage' => 'Started Game', 'count' => $startedGame],
            ['stage' => 'Completed World 1', 'count' => $completedW1],
            ['stage' => 'Completed World 2', 'count' => $completedW2],
            ['stage' => 'Completed World 3', 'count' => $completedW3],
            ['stage' => 'Reached Final Chapter', 'count' => $reachedFinal],
            ['stage' => 'Completed Ending', 'count' => $completedEnding],
        ];

        $prev = null;
        foreach ($stages as &$st) {
            $base = max(1, $registered);
            $st['conversion_from_registered_percent'] = $registered > 0 ? round(($st['count'] / $base) * 100, 1) : 0;
            if ($prev === null) {
                $st['step_conversion_percent'] = $registered > 0 ? 100.0 : 0.0;
                $st['dropoff_percent'] = 0.0;
            } elseif ($prev === 0) {
                $st['step_conversion_percent'] = 0.0;
                $st['dropoff_percent'] = 0.0;
            } else {
                $conv = round(($st['count'] / $prev) * 100, 1);
                $st['step_conversion_percent'] = min(100.0, $conv);
                $st['dropoff_percent'] = max(0.0, round(100.0 - min(100.0, $conv), 1));
            }
            $prev = $st['count'];
        }

        return $stages;
    }

    public static function getWorldPerformance(array $window): array
    {
        $worlds = World::orderBy('display_order')->get();
        $rows = [];
        $highestDropoff = null;

        foreach ($worlds as $w) {
            $starts = GameSession::where('world_id', $w->id)->count();
            $players = PlayerProgress::where('world_id', $w->id)->distinct('user_id')->count('user_id');
            $completions = PlayerProgress::where('world_id', $w->id)->where('is_completed', true)->distinct('user_id')->count('user_id');
            $completionRate = $players > 0 ? round(($completions / $players) * 100, 1) : 0.0;
            $avgTimeSecs = (int) (PlayerProgress::where('world_id', $w->id)->avg('playtime_seconds') ?? 0);

            $collectiblesFound = DB::table('player_collectibles')->where('world_id', $w->id)->count();
            $secretsFound = DB::table('player_secrets')->where('world_id', $w->id)->count();
            $sideCompleted = DB::table('player_side_missions')
                ->join('side_missions', 'player_side_missions.side_mission_id', '=', 'side_missions.id')
                ->where('side_missions.world_id', $w->id)
                ->where('player_side_missions.status', 'completed')
                ->count();

            $deaths = TelemetryEvent::where('world_id', $w->id)->where('event_name', 'PLAYER_DEATH')->count();
            $missionFailures = TelemetryEvent::where('world_id', $w->id)->where('event_name', 'MISSION_FAILED')->count();
            $bossAttempts = TelemetryEvent::where('world_id', $w->id)->where('event_name', 'BOSS_STARTED')->count();

            $row = [
                'world_id' => $w->id,
                'title' => $w->title,
                'epoch' => $w->epoch,
                'sessions_started' => $starts,
                'players_entered' => $players,
                'completions' => $completions,
                'completion_rate_percent' => $completionRate,
                'dropoff_rate_percent' => $players > 0 ? round(100 - $completionRate, 1) : 0.0,
                'avg_playtime_mins' => round($avgTimeSecs / 60, 1),
                'deaths' => $deaths,
                'mission_failures' => $missionFailures,
                'collectibles_found' => $collectiblesFound,
                'secrets_discovered' => $secretsFound,
                'side_missions_completed' => $sideCompleted,
                'boss_attempts' => $bossAttempts,
            ];

            if ($players > 0 && ($highestDropoff === null || $row['dropoff_rate_percent'] > $highestDropoff['dropoff_rate_percent'])) {
                $highestDropoff = [
                    'world_id' => $w->id,
                    'title' => $w->title,
                    'dropoff_rate_percent' => $row['dropoff_rate_percent'],
                ];
            }

            $rows[] = $row;
        }

        return [
            'worlds' => $rows,
            'highest_dropoff_world' => $highestDropoff,
        ];
    }

    public static function getMissionAnalytics(array $window): array
    {
        $missions = Mission::orderBy('world_id')->orderBy('step_number')->get();
        $startedCounts = TelemetryEvent::where('event_name', 'MISSION_STARTED')->get();
        $completedCounts = TelemetryEvent::where('event_name', 'MISSION_COMPLETED')->get();
        $failedCounts = TelemetryEvent::where('event_name', 'MISSION_FAILED')->get();

        $rows = [];
        foreach ($missions as $m) {
            $stalled = PlayerProgress::where('world_id', $m->world_id)
                ->where('is_completed', false)
                ->where('current_step', $m->step_number)
                ->count();
            $completedProg = PlayerProgress::where('world_id', $m->world_id)
                ->where(fn ($q) => $q->where('is_completed', true)->orWhere('current_step', '>', $m->step_number))
                ->count();

            $evStarted = $startedCounts->filter(fn ($e) => ($e->mission_id ?? $e->metadata['mission_id'] ?? null) === (string) $m->id)->count();
            $evCompleted = $completedCounts->filter(fn ($e) => ($e->mission_id ?? $e->metadata['mission_id'] ?? null) === (string) $m->id)->count();
            $evFailed = $failedCounts->filter(fn ($e) => ($e->mission_id ?? $e->metadata['mission_id'] ?? null) === (string) $m->id)->count();

            $totalStarted = max($evStarted, $completedProg + $stalled);
            $totalCompleted = max($evCompleted, $completedProg);

            $rows[] = [
                'mission_id' => $m->id,
                'world_id' => $m->world_id,
                'step_number' => $m->step_number,
                'title' => $m->title,
                'started' => $totalStarted,
                'completed' => $totalCompleted,
                'failed' => $evFailed,
                'currently_stalled' => $stalled,
                'completion_rate_percent' => $totalStarted > 0 ? min(100, round(($totalCompleted / $totalStarted) * 100, 1)) : 0,
            ];
        }

        return $rows;
    }

    public static function getPuzzleCombatAndChronarchAnalytics(): array
    {
        // Puzzles
        $puzzleEvents = TelemetryEvent::whereIn('event_name', ['PUZZLE_STARTED', 'PUZZLE_COMPLETED', 'PUZZLE_FAILED'])->get();
        $pStarted = $puzzleEvents->where('event_name', 'PUZZLE_STARTED')->count();
        $pSolved = $puzzleEvents->where('event_name', 'PUZZLE_COMPLETED')->count();
        $pFailed = $puzzleEvents->where('event_name', 'PUZZLE_FAILED')->count();
        $solveRate = ($pStarted > 0) ? min(100, round(($pSolved / $pStarted) * 100, 1)) : ($pSolved > 0 ? 100.0 : 0.0);

        // Combat totals from PlayerProgress.combat_stats + TelemetryEvent
        $combatTotal = ['encounters' => 0, 'player_deaths' => 0, 'enemies_defeated' => 0, 'dodge_uses' => 0, 'abilities_used' => 0];
        foreach (PlayerProgress::whereNotNull('combat_stats')->get(['combat_stats']) as $row) {
            $cs = $row->combat_stats ?? [];
            $combatTotal['enemies_defeated'] += (int) ($cs['enemies_defeated'] ?? $cs['kills'] ?? 0);
            $combatTotal['player_deaths'] += (int) ($cs['deaths'] ?? 0);
            $combatTotal['dodge_uses'] += (int) ($cs['dodges'] ?? 0);
            $combatTotal['abilities_used'] += (int) ($cs['abilities_used'] ?? 0);
        }
        $combatTotal['encounters'] = TelemetryEvent::where('event_name', 'COMBAT_STARTED')->count();

        // THE CHRONARCH Dedicated Boss Telemetry
        $bossEvents = TelemetryEvent::whereIn('event_name', [
            'BOSS_STARTED', 'BOSS_PHASE_1', 'BOSS_PHASE_2', 'BOSS_PHASE_3', 'BOSS_DEFEATED', 'BOSS_RETRY', 'PLAYER_DEATH',
        ])->get();

        $chronarchFilter = fn ($e) => ($e->world_id === 'world_final' || ($e->metadata['boss_id'] ?? null) === 'chronarch');
        $cStarted = $bossEvents->where('event_name', 'BOSS_STARTED')->filter($chronarchFilter)->count();
        $cP1 = $bossEvents->where('event_name', 'BOSS_PHASE_1')->filter($chronarchFilter)->count();
        $cP2 = $bossEvents->where('event_name', 'BOSS_PHASE_2')->filter($chronarchFilter)->count();
        $cP3 = $bossEvents->where('event_name', 'BOSS_PHASE_3')->filter($chronarchFilter)->count();
        $cDefeatedEv = $bossEvents->where('event_name', 'BOSS_DEFEATED')->filter($chronarchFilter)->count();
        $cDefeatedDb = PlayerProgress::where('world_id', 'world_final')->where('is_completed', true)->count();
        $cDefeated = max($cDefeatedEv, $cDefeatedDb);
        $cDeaths = $bossEvents->where('event_name', 'PLAYER_DEATH')->filter($chronarchFilter)->count();
        $cRetries = $bossEvents->where('event_name', 'BOSS_RETRY')->filter($chronarchFilter)->count();
        $avgBossTime = (int) $bossEvents->where('event_name', 'BOSS_DEFEATED')->filter($chronarchFilter)->avg(fn ($e) => $e->metadata['completion_seconds'] ?? null);

        return [
            'puzzles' => [
                'started' => $pStarted,
                'solved' => $pSolved,
                'failed' => $pFailed,
                'solve_rate_percent' => $solveRate,
                'avg_attempts' => $pStarted > 0 ? round(($pStarted + $pFailed) / max(1, max($pSolved, 1)), 1) : 0,
                'flagged_for_review' => $pStarted >= 3 && $solveRate < 40,
            ],
            'combat' => $combatTotal,
            'chronarch_boss' => [
                'boss_started' => max($cStarted, $cDefeated),
                'phase_1_reached' => $cP1,
                'phase_2_reached' => $cP2,
                'phase_3_reached' => $cP3,
                'boss_defeated' => $cDefeated,
                'player_deaths' => $cDeaths,
                'retries' => $cRetries,
                'defeat_rate_percent' => max($cStarted, $cDefeated) > 0 ? min(100, round(($cDefeated / max($cStarted, $cDefeated)) * 100, 1)) : 0,
                'avg_completion_seconds' => $avgBossTime,
            ],
        ];
    }

    public static function getAchievementsCollectiblesAndSecrets(): array
    {
        $totalPlayers = max(1, User::where('role', 'player')->count());
        $hasPlayers = User::where('role', 'player')->count() > 0;

        $achievements = DB::table('achievements')
            ->leftJoin('user_achievements', 'achievements.id', '=', 'user_achievements.achievement_id')
            ->select('achievements.id', 'achievements.title', 'achievements.category', DB::raw('COUNT(user_achievements.id) as unlocks'))
            ->groupBy('achievements.id', 'achievements.title', 'achievements.category')
            ->orderByDesc('unlocks')
            ->get()
            ->map(function ($a) use ($totalPlayers, $hasPlayers) {
                $rate = $hasPlayers ? round(($a->unlocks / $totalPlayers) * 100, 1) : 0.0;
                $rarity = $a->unlocks === 0 ? 'Unclaimed' : ($rate >= 50 ? 'Common' : ($rate >= 15 ? 'Uncommon' : 'Rare'));
                return [
                    'id' => $a->id,
                    'title' => $a->title,
                    'category' => $a->category,
                    'unlocks' => (int) $a->unlocks,
                    'unlock_rate_percent' => $rate,
                    'rarity' => $rarity,
                ];
            });

        $collectiblesCatalog = Collectible::all();
        $collectedByCategory = DB::table('player_collectibles')
            ->select('category', DB::raw('COUNT(*) as found_count'))
            ->groupBy('category')
            ->pluck('found_count', 'category')
            ->toArray();
        $collectibleCategories = $collectiblesCatalog->groupBy('category')->map(function ($group, $cat) use ($collectedByCategory, $totalPlayers, $hasPlayers) {
            $catalogCount = $group->count();
            $foundTotal = (int) ($collectedByCategory[$cat] ?? 0);
            $possible = $catalogCount * $totalPlayers;
            return [
                'category' => $cat,
                'catalog_items' => $catalogCount,
                'times_discovered' => $foundTotal,
                'discovery_rate_percent' => $hasPlayers && $possible > 0 ? min(100, round(($foundTotal / $possible) * 100, 1)) : 0,
            ];
        })->values();

        // Admin-only Secrets Analytics (NEVER exposed on public/player endpoints)
        $secrets = Secret::all();
        $secretFoundMap = DB::table('player_secrets')
            ->select('secret_id', DB::raw('COUNT(*) as discoveries'))
            ->groupBy('secret_id')
            ->pluck('discoveries', 'secret_id')
            ->toArray();

        $secretsRows = $secrets->map(function ($s) use ($secretFoundMap, $totalPlayers, $hasPlayers) {
            $disc = (int) ($secretFoundMap[$s->id] ?? 0);
            return [
                'secret_id' => $s->id,
                'world_id' => $s->world_id,
                'title' => $s->title,
                'discovery_type' => $s->discovery_type,
                'discoveries' => $disc,
                'discovery_rate_percent' => $hasPlayers ? min(100, round(($disc / $totalPlayers) * 100, 1)) : 0,
            ];
        })->values();

        return [
            'achievements' => $achievements,
            'collectible_categories' => $collectibleCategories,
            'secrets' => $secretsRows,
        ];
    }
}
