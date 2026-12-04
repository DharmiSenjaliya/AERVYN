<?php

namespace App\Http\Controllers\Player;

use App\Http\Controllers\Controller;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\PlayerProgressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PlayerLeaderboardController extends Controller
{
    /**
     * Get global leaderboard rankings (cached public standings for 60s, personal rank computed safely).
     */
    public function index(Request $request)
    {
        $currentUser = $request->user();
        $filter = $request->query('filter', 'xp'); // xp, campaign, achievements
        if (!in_array($filter, ['xp', 'campaign', 'achievements'], true)) {
            $filter = 'xp';
        }

        $rankedArray = Cache::remember("aervyn_public_leaderboard_v2_{$filter}", 60, function () use ($filter) {
            $players = User::where('role', 'player')
                ->where('is_active', true)
                ->where('is_banned', false)
                ->where(fn ($q) => $q->whereNull('deletion_status')->orWhere('deletion_status', '!=', 'COMPLETED'))
                ->with(['achievements:id', 'allProgress:id,user_id,is_completed,campaign_completed,ending_selected,playtime_seconds', 'privacySettings'])
                ->select(['id', 'name', 'display_name', 'avatar', 'xp', 'created_at'])
                ->orderByDesc('xp')
                ->limit(150)
                ->get();

            $rankedList = $players->map(function ($p) {
                $privacy = $p->privacySettings;
                if ($privacy && (!$privacy->show_public_profile || !$privacy->show_leaderboard_profile)) {
                    return null;
                }

                $progression = PlayerProgressionService::getLevelInfo($p->xp);
                $completedWorlds = $p->allProgress->where('is_completed', true)->count();
                $campaignCompleted = $p->allProgress->contains('campaign_completed', true);
                $endingSelected = (!$privacy || $privacy->show_selected_ending)
                    ? $p->allProgress->firstWhere('ending_selected', '!==', null)?->ending_selected
                    : null;
                $achievementsCount = (!$privacy || $privacy->show_achievements)
                    ? $p->achievements->count()
                    : 0;
                $totalPlaytime = $p->allProgress->sum('playtime_seconds');

                return [
                    'user_id' => $p->id,
                    'username' => $p->name,
                    'display_name' => $p->display_name ?: $p->name,
                    'avatar' => $p->avatar ?: 'avatar_chrono_walker',
                    'level' => $progression['level'],
                    'xp' => $p->xp,
                    'rank_title' => $progression['rank_title'],
                    'completed_worlds' => $completedWorlds,
                    'campaign_completed' => $campaignCompleted,
                    'ending_selected' => $endingSelected,
                    'achievements_count' => $achievementsCount,
                    'total_playtime_seconds' => $totalPlaytime,
                    'created_at' => $p->created_at?->toFormattedDateString() ?? 'Recorded',
                ];
            })->filter()->values();

            if ($filter === 'campaign') {
                $sorted = $rankedList->sort(function ($a, $b) {
                    if ($a['campaign_completed'] !== $b['campaign_completed']) {
                        return $b['campaign_completed'] <=> $a['campaign_completed'];
                    }
                    if ($a['completed_worlds'] !== $b['completed_worlds']) {
                        return $b['completed_worlds'] <=> $a['completed_worlds'];
                    }
                    return $b['xp'] <=> $a['xp'];
                });
            } elseif ($filter === 'achievements') {
                $sorted = $rankedList->sort(function ($a, $b) {
                    if ($a['achievements_count'] !== $b['achievements_count']) {
                        return $b['achievements_count'] <=> $a['achievements_count'];
                    }
                    return $b['xp'] <=> $a['xp'];
                });
            } else {
                $sorted = $rankedList->sortByDesc('xp');
            }

            $entries = [];
            $rankIndex = 1;
            foreach ($sorted->values()->take(100) as $entry) {
                $entry['rank'] = $rankIndex++;
                $entries[] = $entry;
            }

            return $entries;
        });

        $currentUserRank = collect($rankedArray)->firstWhere('user_id', $currentUser->id);

        return response()->json([
            'status' => 'success',
            'filter' => $filter,
            'total_players' => count($rankedArray),
            'current_user_rank' => $currentUserRank,
            'leaderboard' => array_slice($rankedArray, 0, 50),
        ]);
    }
}
