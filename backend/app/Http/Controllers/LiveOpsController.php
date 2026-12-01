<?php

namespace App\Http\Controllers;

use App\Models\EventNotification;
use App\Models\EventParticipant;
use App\Models\EventReward;
use App\Models\GameSession;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\LiveEventNotificationPreference;
use App\Models\LiveEventShopItem;
use App\Models\LiveSeason;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Models\PlayerSeasonProgress;
use App\Services\LiveEventProgressionService;
use App\Services\LiveOpsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LiveOpsController extends Controller
{
    /**
     * Player Live Events Hub: active events, upcoming schedule, UTC server time,
     * deterministic seasonal track, Event Shop, currency ledger, notification prefs, & history.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $nowUtc = now('UTC');

        $activeEvents = LiveEvent::where('status', 'active')
            ->where(fn ($q) => $q->whereNull('visibility')->orWhere('visibility', '!=', 'admin_preview'))
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $nowUtc))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
            ->with(['challenges' => fn ($q) => $q->where('is_active', true)->orderBy('display_order')])
            ->orderByDesc('priority')
            ->orderByRaw("FIELD(type, 'seasonal', 'story_event', 'time_limited', 'challenge_event', 'daily', 'weekly', 'special', 'community')")
            ->get();

        $upcomingEvents = LiveEvent::where('status', 'scheduled')
            ->where(fn ($q) => $q->whereNull('visibility')->orWhere('visibility', '!=', 'admin_preview'))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
            ->with(['challenges' => fn ($q) => $q->where('is_active', true)->orderBy('display_order')])
            ->orderBy('starts_at')
            ->limit(8)
            ->get();

        $archivedEvents = LiveEvent::where(function ($q) use ($nowUtc) {
            $q->whereIn('status', ['completed', 'archived'])
                ->orWhere(function ($q2) use ($nowUtc) {
                    $q2->where('status', 'active')->whereNotNull('ends_at')->where('ends_at', '<', $nowUtc);
                });
        })
            ->where(fn ($q) => $q->whereNull('visibility')->orWhere('visibility', '!=', 'admin_preview'))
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

        $formatEvent = function (LiveEvent $ev) use ($progressByChallengePeriod, $participantMap, $nowUtc, $user) {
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
                    'replay_policy' => $c->replay_policy ?? 'one_time',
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
            $eligibility = LiveEventProgressionService::checkEligibility($user, $ev);

            return [
                'id' => $ev->id,
                'name' => $ev->name,
                'slug' => $ev->slug,
                'description' => $ev->description,
                'type' => $ev->type,
                'status' => $ev->status,
                'visibility' => $ev->visibility ?? 'public',
                'priority' => (int) ($ev->priority ?? 50),
                'replay_policy' => $ev->replay_policy ?? 'one_time',
                'min_player_level' => (int) ($ev->min_player_level ?? 1),
                'required_world_id' => $ev->required_world_id,
                'daily_xp_cap' => $ev->daily_xp_cap,
                'weekly_xp_cap' => $ev->weekly_xp_cap,
                'event_xp_cap' => $ev->event_xp_cap,
                'eligibility' => $eligibility,
                'reset_period' => $ev->reset_period,
                'period_key' => $periodKey,
                'theme_color' => $ev->theme_color,
                'banner_url' => $ev->banner_url,
                'rules' => $ev->rules ?? [],
                'modifiers' => $ev->modifiers ?? [],
                'starts_at_utc' => $ev->starts_at?->copy()->utc()->toIso8601String(),
                'ends_at_utc' => $ev->ends_at?->copy()->utc()->toIso8601String(),
                'seconds_to_start' => $ev->starts_at ? max(0, $nowUtc->diffInSeconds($ev->starts_at->copy()->utc(), false)) : 0,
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
        $ownedCodes = EventReward::whereIn('id', $ownedRewardIds)->pluck('reward_code')->toArray();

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

        $shopItems = LiveEventShopItem::where('is_published', true)
            ->where('is_active', true)
            ->orderBy('token_cost')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'item_code' => $item->item_code,
                'event_id' => $item->event_id,
                'name' => $item->name,
                'description' => $item->description,
                'category' => $item->category,
                'item_type' => $item->reward_type,
                'token_cost' => $item->token_cost,
                'stock_remaining' => $item->max_quantity !== null ? max(0, $item->max_quantity - $item->purchased_count) : null,
                'reward_payload' => $item->payload ?? [],
                'owned' => in_array($item->item_code, $ownedCodes, true),
            ]);

        $seasonData = $this->formatSeasonPayload($user);

        $transactions = LiveEventCurrencyTransaction::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(15)
            ->get();

        $notifications = EventNotification::where(fn ($q) => $q->where('user_id', $user->id)->orWhereNull('user_id'))
            ->orderByDesc('created_at')
            ->limit(15)
            ->get();

        $notificationPrefs = LiveEventNotificationPreference::firstOrCreate(
            ['user_id' => $user->id],
            [
                'event_notifications' => true,
                'challenge_notifications' => true,
                'reward_notifications' => true,
                'event_ending_notifications' => true,
            ]
        );

        return response()->json([
            'success' => true,
            'server_time_utc' => $nowUtc->toIso8601String(),
            'player_wallet' => [
                'chrono_tokens' => (int) ($user->chrono_tokens ?? 0),
                'active_title' => $user->active_title,
                'active_frame' => $user->active_frame,
            ],
            'active_events' => $activeEvents->map($formatEvent)->values(),
            'upcoming_events' => $upcomingEvents->map($formatEvent)->values(),
            'archived_events' => $archivedEvents->map($formatEvent)->values(),
            'active_season' => $seasonData,
            'shop_items' => $shopItems,
            'token_vault' => $vaultRewards,
            'currency_transactions' => $transactions,
            'notifications' => $notifications,
            'notification_preferences' => $notificationPrefs,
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

    /**
     * Detailed view of a single Live Event by slug (respects preview visibility).
     */
    public function showEvent(Request $request, string $slug): JsonResponse
    {
        $user = $request->user();
        $event = LiveEvent::where('slug', $slug)
            ->with(['challenges' => fn ($q) => $q->where('is_active', true)->orderBy('display_order')])
            ->firstOrFail();

        if (($event->visibility ?? 'public') === 'admin_preview' && ($user->role ?? 'player') !== 'admin') {
            abort(404);
        }

        $periodKey = $event->resolveCurrentPeriodKey();
        $progressMap = PlayerEventProgress::where('user_id', $user->id)
            ->whereIn('challenge_id', $event->challenges->pluck('id'))
            ->where('period_key', $periodKey)
            ->get()
            ->keyBy('challenge_id');
        $participant = EventParticipant::where('user_id', $user->id)->where('event_id', $event->id)->first();
        $eligibility = LiveEventProgressionService::checkEligibility($user, $event);
        \App\Services\TelemetryService::record('LIVE_EVENT_VIEWED', $user->id, null, null, [], null, null, $event->id);

        return response()->json([
            'success' => true,
            'server_time_utc' => now('UTC')->toIso8601String(),
            'event' => [
                'id' => $event->id,
                'name' => $event->name,
                'slug' => $event->slug,
                'description' => $event->description,
                'type' => $event->type,
                'status' => $event->status,
                'replay_policy' => $event->replay_policy ?? 'one_time',
                'min_player_level' => (int) ($event->min_player_level ?? 1),
                'required_world_id' => $event->required_world_id,
                'eligibility' => $eligibility,
                'rules' => $event->rules ?? [],
                'modifiers' => $event->modifiers ?? [],
                'starts_at_utc' => $event->starts_at?->copy()->utc()->toIso8601String(),
                'ends_at_utc' => $event->ends_at?->copy()->utc()->toIso8601String(),
                'player_points' => (int) ($participant->event_points ?? 0),
                'challenges' => $event->challenges->map(function ($c) use ($progressMap) {
                    $prog = $progressMap->get($c->id);
                    $cur = (int) ($prog->current_progress ?? 0);
                    $tgt = max(1, (int) $c->target_count);
                    return [
                        'id' => $c->id,
                        'title' => $c->title,
                        'description' => $c->description,
                        'category' => $c->category,
                        'objective_type' => $c->objective_type,
                        'difficulty' => $c->difficulty,
                        'replay_policy' => $c->replay_policy ?? 'one_time',
                        'target_count' => $tgt,
                        'current_progress' => $cur,
                        'progress_percent' => min(100, (int) round(($cur / $tgt) * 100)),
                        'completed' => $prog?->completed_at !== null,
                        'claimed' => $prog?->claimed_at !== null,
                        'points_reward' => $c->points_reward,
                        'xp_reward' => $c->xp_reward,
                        'token_reward' => $c->token_reward,
                    ];
                })->values(),
            ],
        ]);
    }

    public function eventChallenges(Request $request, string $slug): JsonResponse
    {
        return $this->showEvent($request, $slug);
    }

    public function eventProgress(Request $request, string $slug): JsonResponse
    {
        $user = $request->user();
        $event = LiveEvent::where('slug', $slug)->firstOrFail();
        $participant = EventParticipant::where('user_id', $user->id)->where('event_id', $event->id)->first();
        $progress = PlayerEventProgress::where('user_id', $user->id)
            ->whereIn('challenge_id', $event->challenges()->pluck('id'))
            ->get();

        return response()->json([
            'success' => true,
            'event_id' => $event->id,
            'participant' => $participant,
            'challenges_progress' => $progress,
        ]);
    }

    public function eventRewards(Request $request, string $slug): JsonResponse
    {
        $user = $request->user();
        $event = LiveEvent::where('slug', $slug)->firstOrFail();
        $ownedIds = PlayerEventReward::where('user_id', $user->id)->pluck('reward_id')->toArray();

        $rewards = EventReward::where(function ($q) use ($event) {
            $q->where('event_id', $event->id)->orWhereNull('event_id');
        })->where('is_active', true)->get()->map(fn ($r) => [
            'id' => $r->id,
            'reward_code' => $r->reward_code,
            'name' => $r->name,
            'description' => $r->description,
            'reward_type' => $r->reward_type,
            'xp_amount' => $r->xp_amount,
            'token_cost' => $r->token_cost,
            'owned' => in_array($r->id, $ownedIds, true),
        ]);

        return response()->json(['success' => true, 'rewards' => $rewards]);
    }

    public function eventShop(Request $request, ?string $slug = null): JsonResponse
    {
        $user = $request->user();
        $event = $slug ? LiveEvent::where('slug', $slug)->firstOrFail() : null;
        $ownedCodes = EventReward::whereIn('id', PlayerEventReward::where('user_id', $user->id)->pluck('reward_id'))->pluck('reward_code')->toArray();

        $items = LiveEventShopItem::where('is_published', true)
            ->where('is_active', true)
            ->when($event, fn ($q) => $q->where(fn ($q2) => $q2->where('event_id', $event->id)->orWhereNull('event_id')))
            ->orderBy('token_cost')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'item_code' => $item->item_code,
                'event_id' => $item->event_id,
                'name' => $item->name,
                'description' => $item->description,
                'category' => $item->category,
                'item_type' => $item->reward_type,
                'token_cost' => $item->token_cost,
                'stock_remaining' => $item->max_quantity !== null ? max(0, $item->max_quantity - $item->purchased_count) : null,
                'reward_payload' => $item->payload ?? [],
                'owned' => in_array($item->item_code, $ownedCodes, true),
            ]);

        return response()->json([
            'success' => true,
            'chrono_tokens' => (int) ($user->chrono_tokens ?? 0),
            'shop_items' => $items,
        ]);
    }

    /**
     * Server-validated challenge completion/claim endpoint.
     * Rejects uncompleted challenges, expired events, or forged client payloads.
     */
    public function completeChallengeVerified(Request $request, string $slug, int $challengeId): JsonResponse
    {
        $user = $request->user();
        $event = LiveEvent::where('slug', $slug)->firstOrFail();

        if (!$event->isAuthoritativelyActive()) {
            abort(422, 'This event is not currently active.');
        }

        $challenge = LiveEventChallenge::where('id', $challengeId)
            ->where('event_id', $event->id)
            ->where('is_active', true)
            ->firstOrFail();

        $eligibility = LiveEventProgressionService::checkEligibility($user, $event);
        if (!$eligibility['eligible']) {
            return response()->json([
                'success' => false,
                'message' => implode(' ', $eligibility['reasons']),
            ], 403);
        }

        $periodKey = $event->resolveCurrentPeriodKey();
        $progress = PlayerEventProgress::where('user_id', $user->id)
            ->where('challenge_id', $challenge->id)
            ->where('period_key', $periodKey)
            ->first();

        if (!$progress || $progress->current_progress < $challenge->target_count || !$progress->completed_at) {
            return response()->json([
                'success' => false,
                'message' => 'Challenge objective is not yet verified complete on the server.',
            ], 422);
        }

        $result = LiveOpsService::claimChallengeReward($user, $challenge->id);

        return response()->json([
            'success' => true,
            'message' => 'Verified challenge reward claimed.',
            'reward' => $result,
        ]);
    }

    public function purchaseShopItem(Request $request, int $itemId): JsonResponse
    {
        $result = LiveEventProgressionService::purchaseShopItem($request->user(), $itemId);
        \App\Services\TelemetryService::record('EVENT_SHOP_PURCHASED', $request->user()->id, null, null, ['context' => $result['item']->item_code], null, null, $result['item']->event_id);

        return response()->json([
            'success' => true,
            'message' => "Unlocked '{$result['item']->name}' from the Event Shop.",
            'data' => $result,
        ]);
    }

    public function seasonProgression(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'server_time_utc' => now('UTC')->toIso8601String(),
            'active_season' => $this->formatSeasonPayload($request->user()),
        ]);
    }

    public function claimSeasonLevel(Request $request, int $level): JsonResponse
    {
        $season = LiveSeason::where('status', 'active')->firstOrFail();
        $result = LiveEventProgressionService::claimSeasonLevelReward($request->user(), $season->id, $level);

        return response()->json([
            'success' => true,
            'message' => "Claimed Season Level {$level} reward.",
            'data' => $result,
            'active_season' => $this->formatSeasonPayload($request->user()->fresh()),
        ]);
    }

    public function history(Request $request): JsonResponse
    {
        $user = $request->user();
        $pastEvents = LiveEvent::whereIn('status', ['completed', 'archived'])
            ->where(fn ($q) => $q->whereNull('visibility')->orWhere('visibility', '!=', 'admin_preview'))
            ->orderByDesc('ends_at')
            ->limit(20)
            ->get();

        $pastSeasons = LiveSeason::whereIn('status', ['completed', 'archived'])
            ->orWhere('is_immutable', true)
            ->orderByDesc('ends_at')
            ->limit(10)
            ->get();

        $transactions = LiveEventCurrencyTransaction::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->limit(30)
            ->get();

        return response()->json([
            'success' => true,
            'past_events' => $pastEvents,
            'past_seasons' => $pastSeasons,
            'currency_ledger' => $transactions,
        ]);
    }

    public function getNotificationPreferences(Request $request): JsonResponse
    {
        $prefs = LiveEventNotificationPreference::firstOrCreate(
            ['user_id' => $request->user()->id],
            [
                'event_notifications' => true,
                'challenge_notifications' => true,
                'reward_notifications' => true,
                'event_ending_notifications' => true,
            ]
        );

        return response()->json(['success' => true, 'preferences' => $prefs]);
    }

    public function updateNotificationPreferences(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_notifications' => 'sometimes|boolean',
            'challenge_notifications' => 'sometimes|boolean',
            'reward_notifications' => 'sometimes|boolean',
            'event_ending_notifications' => 'sometimes|boolean',
        ]);

        $prefs = LiveEventNotificationPreference::updateOrCreate(
            ['user_id' => $request->user()->id],
            $validated
        );

        return response()->json(['success' => true, 'preferences' => $prefs->fresh()]);
    }

    private function formatSeasonPayload($user): ?array
    {
        $nowUtc = now('UTC');
        $season = LiveSeason::where('status', 'active')
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $nowUtc))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
            ->with(['levels' => fn ($q) => $q->orderBy('level')])
            ->first();

        if (!$season) {
            return null;
        }

        $progress = PlayerSeasonProgress::firstOrCreate(
            ['user_id' => $user->id, 'season_id' => $season->id],
            ['event_xp' => 0, 'current_level' => 1, 'claimed_levels' => []]
        );

        $claimed = $progress->claimed_levels ?? [];
        $currentLevel = (int) $progress->current_level;
        $xpInCurrentLevel = (int) $progress->event_xp % max(1, (int) $season->xp_per_level);
        $xpPercent = min(100, (int) round(($xpInCurrentLevel / max(1, (int) $season->xp_per_level)) * 100));

        return [
            'id' => $season->id,
            'slug' => $season->slug,
            'name' => $season->name,
            'theme' => 'Convergence of Echoes',
            'description' => $season->description,
            'status' => $season->status,
            'is_immutable' => (bool) $season->is_immutable,
            'max_level' => (int) $season->max_level,
            'xp_per_level' => (int) $season->xp_per_level,
            'starts_at_utc' => $season->starts_at?->copy()->utc()->toIso8601String(),
            'ends_at_utc' => $season->ends_at?->copy()->utc()->toIso8601String(),
            'player_progress' => [
                'event_xp' => (int) $progress->event_xp,
                'current_level' => $currentLevel,
                'xp_in_level' => $xpInCurrentLevel,
                'xp_to_next_level' => (int) $season->xp_per_level,
                'level_progress_percent' => $currentLevel >= $season->max_level ? 100 : $xpPercent,
                'claimed_levels' => $claimed,
            ],
            'levels' => $season->levels->map(fn ($lvl) => [
                'level' => $lvl->level,
                'required_xp' => $lvl->xp_required,
                'reward_type' => $lvl->reward_type,
                'reward_name' => $lvl->reward_name,
                'reward_description' => $lvl->token_amount > 0
                    ? "+{$lvl->token_amount} Chrono Tokens & +{$lvl->xp_bonus} Bonus XP"
                    : "+{$lvl->xp_bonus} Bonus XP",
                'reward_payload' => $lvl->payload ?? [],
                'token_amount' => $lvl->token_amount,
                'unlocked' => $currentLevel >= $lvl->level,
                'claimed' => in_array($lvl->level, $claimed, true),
            ])->values(),
        ];
    }
}
