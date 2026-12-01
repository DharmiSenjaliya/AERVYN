<?php

namespace App\Services\Analytics;

use App\Models\GameSession;
use App\Models\PlayerProgress;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Privacy-Conscious Player Analytics, Behavior Segmentation, Health Indicators,
 * Transparent Engagement Score, and Personal Milestone Timeline Service.
 *
 * Engagement Score Formula (Normalized 0-100, non-psychological behavioral metric):
 *   Session Activity (up to 25 pts: min(25, sessions * 5))
 * + Progression Activity (up to 35 pts: completed_worlds * 8.75)
 * + Event Activity (up to 20 pts: min(20, live_events_joined * 10 + live_challenges_completed * 5))
 * + Achievement Activity (up to 20 pts: min(20, achievements_unlocked * 4))
 */
class PlayerAnalyticsService
{
    public const ENGAGEMENT_FORMULA = 'Engagement Score (0-100) = Session Activity (max 25) + Campaign Progression (max 35) + Live Ops Activity (max 20) + Achievement Activity (max 20).';

    /**
     * Build personal statistics + milestone timeline strictly for the authenticated owner.
     */
    public static function getPersonalTimeline(User $user): array
    {
        $milestones = [];

        $milestones[] = [
            'title' => 'Started AERVYN Journey',
            'category' => 'account',
            'occurred_at' => $user->created_at?->copy()->utc()->toIso8601String(),
        ];

        $progressRows = PlayerProgress::where('user_id', $user->id)->orderBy('created_at')->get();
        foreach ($progressRows as $prog) {
            $worldLabel = match ($prog->world_id) {
                'world_1' => 'World 1: The Lost Kingdom',
                'world_2' => 'World 2: The Broken Present',
                'world_3' => 'World 3: The Fractured Future',
                'world_final' => 'Final Chapter: The Last Timeline',
                default => $prog->world_id,
            };

            $milestones[] = [
                'title' => "Entered {$worldLabel}",
                'category' => 'world_entry',
                'occurred_at' => $prog->created_at?->copy()->utc()->toIso8601String(),
            ];

            if ($prog->is_completed) {
                $milestones[] = [
                    'title' => "Completed {$worldLabel}",
                    'category' => 'world_completed',
                    'occurred_at' => $prog->updated_at?->copy()->utc()->toIso8601String(),
                ];
            }

            if ($prog->ending_selected) {
                $endingTitle = $prog->ending_selected === 'ending_b'
                    ? 'Completed Ending B: The New Timeline'
                    : 'Completed Ending A: Restoring the Timeline';
                $milestones[] = [
                    'title' => $endingTitle,
                    'category' => 'ending',
                    'occurred_at' => $prog->updated_at?->copy()->utc()->toIso8601String(),
                ];
            }
        }

        $achievements = DB::table('user_achievements')
            ->join('achievements', 'user_achievements.achievement_id', '=', 'achievements.id')
            ->where('user_achievements.user_id', $user->id)
            ->orderBy('user_achievements.unlocked_at')
            ->get(['achievements.title', 'user_achievements.unlocked_at']);

        foreach ($achievements as $ach) {
            $milestones[] = [
                'title' => "Unlocked Achievement: {$ach->title}",
                'category' => 'achievement',
                'occurred_at' => $ach->unlocked_at ? \Carbon\Carbon::parse($ach->unlocked_at)->utc()->toIso8601String() : null,
            ];
        }

        $collectibles = DB::table('player_collectibles')
            ->join('collectibles', 'player_collectibles.collectible_id', '=', 'collectibles.id')
            ->where('player_collectibles.user_id', $user->id)
            ->orderBy('player_collectibles.collected_at')
            ->limit(15)
            ->get(['collectibles.name', 'player_collectibles.collected_at']);

        foreach ($collectibles as $col) {
            $milestones[] = [
                'title' => "Found Collectible: {$col->name}",
                'category' => 'collectible',
                'occurred_at' => $col->collected_at ? \Carbon\Carbon::parse($col->collected_at)->utc()->toIso8601String() : null,
            ];
        }

        usort($milestones, fn ($a, $b) => strcmp($a['occurred_at'] ?? '', $b['occurred_at'] ?? ''));

        return array_values($milestones);
    }

    public static function getProgressionDistribution(): array
    {
        $total = User::where('role', 'player')->count();
        if ($total === 0) {
            return [
                ['stage' => 'World 1: The Lost Kingdom', 'players' => 0, 'percent' => 0],
                ['stage' => 'World 2: The Broken Present', 'players' => 0, 'percent' => 0],
                ['stage' => 'World 3: The Fractured Future', 'players' => 0, 'percent' => 0],
                ['stage' => 'Final Chapter: The Last Timeline', 'players' => 0, 'percent' => 0],
                ['stage' => 'Completed Campaign', 'players' => 0, 'percent' => 0],
            ];
        }

        $rows = PlayerProgress::get(['user_id', 'world_id', 'is_completed', 'campaign_completed'])->groupBy('user_id');
        $buckets = ['world_1' => 0, 'world_2' => 0, 'world_3' => 0, 'world_final' => 0, 'completed' => 0];

        foreach ($rows as $userProgress) {
            if ($userProgress->where('campaign_completed', true)->isNotEmpty()) {
                $buckets['completed']++;
            } elseif ($userProgress->where('world_id', 'world_final')->isNotEmpty()) {
                $buckets['world_final']++;
            } elseif ($userProgress->where('world_id', 'world_3')->isNotEmpty()) {
                $buckets['world_3']++;
            } elseif ($userProgress->where('world_id', 'world_2')->isNotEmpty()) {
                $buckets['world_2']++;
            } else {
                $buckets['world_1']++;
            }
        }

        return [
            ['stage' => 'World 1', 'players' => $buckets['world_1'], 'percent' => round(($buckets['world_1'] / $total) * 100, 1)],
            ['stage' => 'World 2', 'players' => $buckets['world_2'], 'percent' => round(($buckets['world_2'] / $total) * 100, 1)],
            ['stage' => 'World 3', 'players' => $buckets['world_3'], 'percent' => round(($buckets['world_3'] / $total) * 100, 1)],
            ['stage' => 'Final Chapter', 'players' => $buckets['world_final'], 'percent' => round(($buckets['world_final'] / $total) * 100, 1)],
            ['stage' => 'Completed', 'players' => $buckets['completed'], 'percent' => round(($buckets['completed'] / $total) * 100, 1)],
        ];
    }

    /**
     * Compute privacy-safe Admin player segments, product health labels, inactivity flags, and Engagement Score.
     */
    public static function getAdminSegments(int $limit = 100): array
    {
        $nowUtc = now('UTC');
        $players = User::where('role', 'player')
            ->orderByDesc('last_login_at')
            ->limit($limit)
            ->get(['id', 'display_name', 'name', 'level', 'xp', 'last_login_at', 'created_at']);

        if ($players->isEmpty()) {
            return [];
        }

        $ids = $players->pluck('id')->all();
        $sessionStats = GameSession::whereIn('user_id', $ids)
            ->select('user_id', DB::raw('COUNT(*) as session_count'), DB::raw('MAX(started_at) as last_session_at'))
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $progressByUser = PlayerProgress::whereIn('user_id', $ids)->get()->groupBy('user_id');
        $achievementsByUser = DB::table('user_achievements')
            ->whereIn('user_id', $ids)
            ->select('user_id', DB::raw('COUNT(*) as cnt'))
            ->groupBy('user_id')
            ->pluck('cnt', 'user_id')
            ->toArray();
        $collectiblesByUser = DB::table('player_collectibles')
            ->whereIn('user_id', $ids)
            ->select('user_id', DB::raw('COUNT(*) as cnt'))
            ->groupBy('user_id')
            ->pluck('cnt', 'user_id')
            ->toArray();
        $liveOpsByUser = DB::table('event_participants')
            ->whereIn('user_id', $ids)
            ->select('user_id', DB::raw('COUNT(*) as events_cnt'), DB::raw('SUM(challenges_completed) as challenges_cnt'))
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $output = [];
        foreach ($players as $p) {
            $sess = $sessionStats->get($p->id);
            $sessCount = (int) ($sess?->session_count ?? 0);
            $progList = $progressByUser->get($p->id, collect());
            $worldsCompleted = $progList->where('is_completed', true)->pluck('world_id')->unique()->count();
            $campaignCompleted = $progList->where('campaign_completed', true)->isNotEmpty();
            $achCount = (int) ($achievementsByUser[$p->id] ?? 0);
            $colCount = (int) ($collectiblesByUser[$p->id] ?? 0);
            $lo = $liveOpsByUser->get($p->id);
            $loEvents = (int) ($lo?->events_cnt ?? 0);
            $loChallenges = (int) ($lo?->challenges_cnt ?? 0);

            $puzzlesCount = 0;
            $combatKills = 0;
            foreach ($progList as $pr) {
                $puzzlesCount += is_array($pr->puzzle_states) ? count(array_filter($pr->puzzle_states)) : 0;
                $combatKills += (int) ($pr->combat_stats['enemies_defeated'] ?? $pr->combat_stats['kills'] ?? 0);
            }

            $lastActivity = $sess?->last_session_at ?? $p->last_login_at ?? $p->created_at;
            $daysInactive = $lastActivity ? \Carbon\Carbon::parse($lastActivity)->utc()->diffInDays($nowUtc) : 0;

            $segments = [];
            if ($p->created_at && $p->created_at->diffInDays($nowUtc) <= 7) {
                $segments[] = 'NEW PLAYER';
            }
            if ($daysInactive <= 7) {
                $segments[] = 'ACTIVE PLAYER';
            }
            if ($sessCount >= 2 && $p->last_login_at && $p->created_at && $p->last_login_at->gt($p->created_at->copy()->addHours(12))) {
                $segments[] = 'RETURNING PLAYER';
            }
            if ($campaignCompleted) {
                $segments[] = 'CAMPAIGN COMPLETED';
            } elseif ($worldsCompleted > 0 || $progList->isNotEmpty()) {
                $segments[] = 'CAMPAIGN PROGRESSING';
            }
            if ($loEvents > 0) {
                $segments[] = 'LIVE OPS PARTICIPANT';
            }
            if ($achCount >= 3) {
                $segments[] = 'ACHIEVEMENT HUNTER';
            }
            if ($colCount >= 3) {
                $segments[] = 'EXPLORER';
            }
            if ($puzzlesCount >= 2) {
                $segments[] = 'PUZZLE FOCUSED';
            }
            if ($combatKills >= 5) {
                $segments[] = 'COMBAT FOCUSED';
            }

            // Product health classification
            $health = 'Dormant';
            if ($daysInactive <= 3) {
                $health = $sessCount >= 2 ? 'Returning' : 'Active';
            } elseif ($daysInactive <= 14) {
                $health = $progList->isNotEmpty() ? 'Progressing' : 'Active';
            }

            // Optional non-predictive inactivity signal
            $inactivitySignal = 'Active Recently';
            if ($daysInactive >= 30) {
                $inactivitySignal = '30 days inactive (No recent activity)';
            } elseif ($daysInactive >= 14) {
                $inactivitySignal = '14 days inactive (At-risk activity pattern)';
            } elseif ($daysInactive >= 7) {
                $inactivitySignal = '7 days inactive';
            }

            // Transparent normalized Engagement Score (0-100)
            $sessionPts = min(25, $sessCount * 5);
            $progPts = min(35, round($worldsCompleted * 8.75, 1));
            $eventPts = min(20, $loEvents * 10 + $loChallenges * 5);
            $achPts = min(20, $achCount * 4);
            $engagementScore = (int) min(100, round($sessionPts + $progPts + $eventPts + $achPts));

            $output[] = [
                'player_ref' => "Player #{$p->id}",
                'display_name' => $p->display_name ?: $p->name,
                'level' => (int) $p->level,
                'segments' => empty($segments) ? ['NEW PLAYER'] : $segments,
                'health_indicator' => $health,
                'inactivity_signal' => $inactivitySignal,
                'engagement_score' => $engagementScore,
                'sessions' => $sessCount,
                'worlds_completed' => $worldsCompleted,
                'live_ops_events' => $loEvents,
                'achievements' => $achCount,
            ];
        }

        return $output;
    }
}
