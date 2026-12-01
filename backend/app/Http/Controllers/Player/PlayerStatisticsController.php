<?php

namespace App\Http\Controllers\Player;

use App\Http\Controllers\Controller;
use App\Models\EventParticipant;
use App\Models\GameSession;
use App\Models\PlayerEventProgress;
use App\Models\PlayerProgress;
use App\Models\TelemetryEvent;
use App\Models\World;
use App\Services\Analytics\PlayerAnalyticsService;
use App\Services\PlayerProgressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlayerStatisticsController extends Controller
{
    /**
     * Get comprehensive player statistics.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $allProgress = PlayerProgress::where('user_id', $user->id)->get()->keyBy('world_id');
        $allSessions = GameSession::where('user_id', $user->id)->get();

        $totalPlaytimeSeconds = $allProgress->sum('playtime_seconds');
        $totalSessions = $allSessions->count();

        // Count completed worlds
        $completedWorlds = $allProgress->where('is_completed', true)->count();

        // Count completed missions/objectives
        $completedMissions = 0;
        $totalCollectibles = 0;
        $puzzlesCompleted = 0;
        $bossVictories = 0;
        $endingSelected = null;
        $campaignCompleted = false;

        $inventoryBreakdown = [];

        foreach ($allProgress as $worldId => $p) {
            $objs = $p->completed_objectives ?? [];
            $completedMissions += count($objs);

            if (is_array($p->inventory)) {
                $totalCollectibles += count($p->inventory);
                foreach ($p->inventory as $item) {
                    $inventoryBreakdown[] = [
                        'id' => $item['id'] ?? 'item',
                        'name' => $item['name'] ?? 'Relic',
                        'world' => $worldId,
                        'collected_at' => $item['collected_at'] ?? null,
                    ];
                }
            }

            // Puzzles
            if (in_array('solve_ancient_door_puzzle', $objs) || in_array('puzzle_solved', $objs)) {
                $puzzlesCompleted++;
            }
            if ($worldId === 'world_2' && (in_array('calibrate_flux_terminal', $objs) || $p->is_completed)) {
                $puzzlesCompleted++;
            }
            if ($worldId === 'world_3' && (in_array('synchronize_phase_bridge', $objs) || $p->is_completed)) {
                $puzzlesCompleted++;
            }

            // Bosses
            if ($worldId === 'world_3' && $p->is_completed) {
                $bossVictories++; // Temporal Sentinel
            }
            if ($worldId === 'world_final' && $p->is_completed) {
                $bossVictories++; // Chronarch
            }

            if ($p->ending_selected) {
                $endingSelected = $p->ending_selected;
            }
            if ($p->campaign_completed) {
                $campaignCompleted = true;
            }
        }

        $sideMissionsCompleted = \App\Models\PlayerSideMission::where('user_id', $user->id)
            ->where('status', 'completed')
            ->count();

        $collectiblesFound = \App\Models\PlayerCollectible::where('user_id', $user->id)->count();
        $secretsDiscovered = \App\Models\PlayerSecret::where('user_id', $user->id)->count();
        $challengesCompleted = \App\Models\PlayerChallenge::where('user_id', $user->id)->where('completed', true)->count();
        $achievementsUnlocked = DB::table('user_achievements')->where('user_id', $user->id)->count();
        $liveEventsParticipated = EventParticipant::where('user_id', $user->id)->count();
        $liveChallengesCompleted = PlayerEventProgress::where('user_id', $user->id)->whereNotNull('completed_at')->count();
        $ngPlusProfile = \App\Models\NewGamePlusProfile::where('user_id', $user->id)->first();

        // Completion percentage
        $campaignPercent = min(100, $completedWorlds * 25);
        if ($campaignCompleted) {
            $campaignPercent = 100;
        }

        $hours = floor($totalPlaytimeSeconds / 3600);
        $mins = floor(($totalPlaytimeSeconds % 3600) / 60);

        // World breakdowns
        $worlds = World::orderBy('display_order')->get();
        $worldStats = $worlds->map(function ($w) use ($allProgress) {
            $p = $allProgress[$w->id] ?? null;
            return [
                'world_id' => $w->id,
                'title' => $w->title,
                'epoch' => $w->epoch,
                'is_completed' => (bool) ($p?->is_completed),
                'current_step' => $p?->current_step ?? 1,
                'playtime_seconds' => $p?->playtime_seconds ?? 0,
                'playtime_formatted' => $p ? floor($p->playtime_seconds / 60) . ' mins' : '0 mins',
                'items_collected' => is_array($p?->inventory) ? count($p->inventory) : 0,
                'checkpoint' => $p?->checkpoint_id ?? 'Start',
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => [
                'playtime' => [
                    'total_seconds' => $totalPlaytimeSeconds,
                    'formatted' => $hours > 0 ? "{$hours}h {$mins}m" : "{$mins}m",
                ],
                'sessions_count' => $totalSessions,
                'worlds_completed' => $completedWorlds,
                'missions_completed' => $completedMissions,
                'side_missions_completed' => $sideMissionsCompleted,
                'collectibles_discovered' => $collectiblesFound > 0 ? $collectiblesFound : $totalCollectibles,
                'secrets_discovered' => $secretsDiscovered,
                'achievements_unlocked' => $achievementsUnlocked,
                'challenges_completed' => $challengesCompleted,
                'live_events_participated' => $liveEventsParticipated,
                'live_challenges_completed' => $liveChallengesCompleted,
                'is_ng_plus' => $ngPlusProfile !== null,
                'ng_plus_cycle' => $ngPlusProfile?->cycle ?? 0,
                'puzzles_completed' => $puzzlesCompleted,
                'boss_victories' => $bossVictories,
                'total_xp_earned' => $user->xp,
                'campaign_completion_percentage' => $campaignPercent,
                'campaign_completed' => $campaignCompleted,
                'ending_selected' => $endingSelected ? ($endingSelected === 'ending_a' ? 'Ending A: Temporal Equilibrium' : 'Ending B: Nexus Sovereign') : 'In Progress',
                'ending_raw' => $endingSelected,
                'world_breakdowns' => $worldStats,
                'inventory_items' => $inventoryBreakdown,
                'timeline' => PlayerAnalyticsService::getPersonalTimeline($user),
            ]
        ]);
    }

    public function progression(Request $request)
    {
        $user = $request->user();
        $progress = PlayerProgress::where('user_id', $user->id)->orderBy('save_slot')->get(['world_id', 'save_slot', 'current_mission', 'current_step', 'is_completed', 'campaign_completed', 'ending_selected', 'playtime_seconds', 'updated_at']);
        return response()->json([
            'status' => 'success',
            'level' => (int) $user->level,
            'xp' => (int) $user->xp,
            'worlds' => $progress,
        ]);
    }

    public function activity(Request $request)
    {
        $user = $request->user();
        $sessions = GameSession::where('user_id', $user->id)
            ->orderByDesc('started_at')
            ->limit(15)
            ->get(['id', 'world_id', 'save_slot', 'current_checkpoint', 'started_at', 'ended_at', 'duration_seconds', 'completed']);

        return response()->json([
            'status' => 'success',
            'timeline' => PlayerAnalyticsService::getPersonalTimeline($user),
            'recent_sessions' => $sessions,
        ]);
    }

    public function collectibles(Request $request)
    {
        $user = $request->user();
        $found = DB::table('player_collectibles')
            ->join('collectibles', 'player_collectibles.collectible_id', '=', 'collectibles.id')
            ->where('player_collectibles.user_id', $user->id)
            ->orderByDesc('player_collectibles.collected_at')
            ->get(['collectibles.id', 'collectibles.name', 'collectibles.category', 'collectibles.world_id', 'player_collectibles.collected_at']);

        return response()->json([
            'status' => 'success',
            'total_discovered' => $found->count(),
            'items' => $found,
        ]);
    }

    public function events(Request $request)
    {
        $user = $request->user();
        $participations = EventParticipant::with('event:id,name,slug,type,status')
            ->where('user_id', $user->id)
            ->orderByDesc('updated_at')
            ->get(['id', 'event_id', 'event_points', 'challenges_completed', 'best_time_seconds', 'last_activity_at']);

        return response()->json([
            'status' => 'success',
            'events_participated' => $participations->count(),
            'participations' => $participations,
        ]);
    }
}
