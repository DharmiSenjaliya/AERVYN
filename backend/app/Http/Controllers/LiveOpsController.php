<?php

namespace App\Http\Controllers;

use App\Models\EventNotification;
use App\Models\EventParticipant;
use App\Models\EventReward;
use App\Models\GameSession;
use App\Models\LiveEvent;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Services\LiveOpsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveOpsController extends Controller
{
    /**
     * Player Live Events Hub: active events, UTC server time, challenge progress,
     * deterministic Token Vault, notifications, and completed/archived history.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $nowUtc = now('UTC');

        $activeEvents = LiveEvent::where('status', 'active')
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $nowUtc))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
            ->with(['challenges' => fn ($q) => $q->where('is_active', true)->orderBy('display_order')])
            ->orderByRaw("FIELD(type, 'seasonal', 'daily', 'weekly', 'special', 'community')")
            ->get();

        $archivedEvents = LiveEvent::whereIn('status', ['completed', 'archived'])
            ->orWhere(function ($q) use ($nowUtc) {
                $q->where('status', 'active')->whereNotNull('ends_at')->where('ends_at', '<', $nowUtc);
            })
            ->with(['challenges' => fn ($q) => $q->where('is_active', true)])
            ->orderByDesc('ends_at')
            ->limit(10)
            ->get();

        $allProgress = PlayerEventProgress::where('user_id', $user->id)->get();
        $progressByChallengePeriod = [];
        foreach ($allProgress as $p) {
            $progressByChallengePeriod["{$p->challenge_id}:{$p->period_key}"] = $p;
        }

        $participantMap = EventParticipant::where('user_id', $user->id)->get()->keyBy('event_id');

        $formatEvent = function (LiveEvent $ev) use ($progressByChallengePeriod, $participantMap, $nowUtc) {
            $periodKey = $ev->resolveCurrentPeriodKey();
            $challenges = $ev->challenges->map(function ($c) use ($progressByChallengePeriod, $periodKey) {
                $prog = $progressByChallengePeriod["{$c->id}:{$periodKey}"] ?? null;
                $current = (int) ($prog->current_progress ?? 0);
                $target = max(1, (int) $c->target_count);
                return [
                    'id' => $c->id,
                    'title' => $c->title,
                    'description' => $c->description,
                    'category' => $c->category,
                    'objective_type' => $c->objective_type,
                    'difficulty' => $c->difficulty,
                    'target_count' => $target,
                    'current_progress' => $current,
                    'progress_percent' => min(100, (int) round(($current / $target) * 100)),
                    'completed' => $prog?->completed_at !== null,
                    'claimed' => $prog?->claimed_at !== null,
                    'points_reward' => $c->points_reward,
                    'xp_reward' => $c->xp_reward,
                    'token_reward' => $c->token_reward,
                    'time_limit_seconds' => $c->time_limit_seconds,
                ];
            });

            $completedCount = $challenges->where('completed', true)->count();
            $totalChallenges = max(1, $challenges->count());
            $participant = $participantMap->get($ev->id);

            return [
                'id' => $ev->id,
                'name' => $ev->name,
                'slug' => $ev->slug,
                'description' => $ev->description,
                'type' => $ev->type,
                'status' => $ev->status,
                'reset_period' => $ev->reset_period,
                'period_key' => $periodKey,
                'theme_color' => $ev->theme_color,
                'banner_url' => $ev->banner_url,
                'rules' => $ev->rules ?? [],
                'modifiers' => $ev->modifiers ?? [],
                'starts_at_utc' => $ev->starts_at?->copy()->utc()->toIso8601String(),
                'ends_at_utc' => $ev->ends_at?->copy()->utc()->toIso8601String(),
                'seconds_remaining' => $ev->ends_at ? max(0, $nowUtc->diffInSeconds($ev->ends_at->copy()->utc(), false)) : null,
                'community_target' => $ev->community_target,
                'community_progress' => $ev->community_progress,
                'completion_percent' => (int) round(($completedCount / $totalChallenges) * 100),
                'player_points' => (int) ($participant->event_points ?? 0),
                'player_challenges_completed' => (int) ($participant->challenges_completed ?? 0),
                'challenges' => $challenges->values(),
            ];
        };

        $ownedRewardIds = PlayerEventReward::where('user_id', $user->id)->pluck('reward_id')->toArray();
        $vaultRewards = EventReward::where('is_active', true)
            ->orderBy('token_cost')
            ->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'reward_code' => $r->reward_code,
                'name' => $r->name,
                'description' => $r->description,
                'reward_type' => $r->reward_type,
                'xp_amount' => $r->xp_amount,
                'token_cost' => $r->token_cost,
                'payload' => $r->payload,
                'owned' => in_array($r->id, $ownedRewardIds, true),
            ]);

        $notifications = EventNotification::where(fn ($q) => $q->where('user_id', $user->id)->orWhereNull('user_id'))
            ->orderByDesc('created_at')
            ->limit(15)
            ->get();

        return response()->json([
            'success' => true,
            'server_time_utc' => $nowUtc->toIso8601String(),
            'player_wallet' => [
                'chrono_tokens' => (int) ($user->chrono_tokens ?? 0),
                'active_title' => $user->active_title,
                'active_frame' => $user->active_frame,
            ],
            'active_events' => $activeEvents->map($formatEvent)->values(),
            'archived_events' => $archivedEvents->map($formatEvent)->values(),
            'token_vault' => $vaultRewards,
            'notifications' => $notifications,
        ]);
    }

    /**
     * Claim deterministic reward for a server-completed challenge.
     */
    public function claimChallenge(Request $request, int $challengeId): JsonResponse
    {
        $result = LiveOpsService::claimChallengeReward($request->user(), $challengeId);

        return response()->json([
            'success' => true,
            'message' => 'Challenge reward claimed successfully.',
            'reward' => $result,
        ]);
    }

    /**
     * Exchange deterministic Chrono Tokens in the Vault (no RNG/gambling).
     */
    public function redeemReward(Request $request, int $rewardId): JsonResponse
    {
        $result = LiveOpsService::redeemTokenReward($request->user(), $rewardId);

        return response()->json([
            'success' => true,
            'message' => "Unlocked '{$result['reward']->name}'.",
            'data' => $result,
        ]);
    }

    /**
     * Server-validated real-time gameplay objective hook (capped delta, requires recent active GameSession).
     */
    public function recordGameplayAction(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'objective_type' => 'required|string|in:USE_ABILITY,SURVIVE,KILL',
            'world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'delta' => 'sometimes|integer|min:1|max:5',
        ]);

        $user = $request->user();
        $hasActiveSession = GameSession::where('user_id', $user->id)
            ->where('completed', false)
            ->where('last_active_at', '>=', now()->subMinutes(15))
            ->exists();

        if (!$hasActiveSession) {
            return response()->json([
                'success' => false,
                'message' => 'Active gameplay session required to track live challenge actions.',
            ], 422);
        }

        $completed = LiveOpsService::recordVerifiedAction(
            $user,
            $validated['objective_type'],
            (int) ($validated['delta'] ?? 1),
            $validated['world_id'] ?? null
        );

        return response()->json([
            'success' => true,
            'completed_challenges' => $completed,
        ]);
    }

    /**
     * Privacy-respecting server-ranked leaderboard for a Live Event.
     */
    public function leaderboard(Request $request, string $slug): JsonResponse
    {
        $event = LiveEvent::where('slug', $slug)->firstOrFail();
        $category = $request->query('category', 'highest_score');
        if (!in_array($category, ['highest_score', 'most_event_points', 'fastest_completion', 'most_challenges_completed'], true)) {
            $category = 'highest_score';
        }

        $entries = LiveOpsService::buildEventLeaderboard($event, $request->user('sanctum'), $category);

        return response()->json([
            'success' => true,
            'event' => ['id' => $event->id, 'name' => $event->name, 'slug' => $event->slug],
            'category' => $category,
            'entries' => $entries,
        ]);
    }

    public function markNotificationRead(Request $request, int $id): JsonResponse
    {
        $notif = EventNotification::where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        $notif->is_read = true;
        $notif->save();

        return response()->json(['success' => true]);
    }
}
