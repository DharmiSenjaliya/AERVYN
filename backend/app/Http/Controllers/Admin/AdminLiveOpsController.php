<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\EventNotification;
use App\Models\EventParticipant;
use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventAuditLog;
use App\Models\LiveEventChallenge;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\LiveEventShopItem;
use App\Models\LiveEventTemplate;
use App\Models\LiveSeason;
use App\Models\LiveSeasonLevel;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Services\LiveEventProgressionService;
use App\Services\LiveOpsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminLiveOpsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $events = LiveEvent::withCount(['challenges', 'participants'])
            ->with(['challenges' => fn ($q) => $q->orderBy('display_order')])
            ->orderByDesc('created_at')
            ->get();

        $templates = LiveEventTemplate::orderBy('category')->orderBy('name')->get();
        $seasons = LiveSeason::with(['levels' => fn ($q) => $q->orderBy('level')])->orderByDesc('created_at')->get();
        $shopItems = LiveEventShopItem::with('event:id,name')->orderBy('token_cost')->get();
        $rewards = EventReward::with('event:id,name')->orderBy('token_cost')->get();
        $participants = EventParticipant::with(['user:id,name,display_name,level', 'event:id,name'])
            ->orderByDesc('event_points')
            ->limit(50)
            ->get();
        $notifications = EventNotification::with('event:id,name')
            ->orderByDesc('created_at')
            ->limit(40)
            ->get();
        $auditLogs = LiveEventAuditLog::with('actor:id,name,display_name')
            ->orderByDesc('created_at')
            ->limit(60)
            ->get();

        // Real database-only Live Ops analytics
        $totalParticipants = EventParticipant::distinct('user_id')->count('user_id');
        $challengesStarted = PlayerEventProgress::count();
        $challengesCompleted = PlayerEventProgress::whereNotNull('completed_at')->count();
        $rewardsClaimed = PlayerEventProgress::whereNotNull('claimed_at')->count() + PlayerEventReward::count();
        $avgProgress = $challengesStarted > 0
            ? round((float) PlayerEventProgress::selectRaw('AVG(LEAST(100, (current_progress / GREATEST(1, target_progress)) * 100)) as avg_pct')->value('avg_pct'), 1)
            : 0;
        $completionRate = $challengesStarted > 0 ? round(($challengesCompleted / $challengesStarted) * 100, 1) : 0;

        $challengeDifficultyAnalysis = $this->buildChallengeDifficultyAnalysis();
        $tokensEarned = (int) LiveEventCurrencyTransaction::where('transaction_type', 'EARN')->sum('amount');
        $tokensSpent = (int) abs(LiveEventCurrencyTransaction::where('transaction_type', 'SPEND')->sum('amount'));

        return response()->json([
            'success' => true,
            'server_time_utc' => now('UTC')->toIso8601String(),
            'events' => $events,
            'templates' => $templates,
            'seasons' => $seasons,
            'shop_items' => $shopItems,
            'rewards' => $rewards,
            'participants' => $participants,
            'notifications' => $notifications,
            'audit_logs' => $auditLogs,
            'analytics' => [
                'active_events_count' => $events->where('status', 'active')->count(),
                'scheduled_events_count' => $events->where('status', 'scheduled')->count(),
                'total_participants' => $totalParticipants,
                'challenges_started' => $challengesStarted,
                'challenges_completed' => $challengesCompleted,
                'completion_rate' => $completionRate,
                'average_progress_percent' => $avgProgress,
                'rewards_claimed' => $rewardsClaimed,
                'total_event_points' => (int) EventParticipant::sum('event_points'),
                'tokens_earned_total' => $tokensEarned,
                'tokens_spent_total' => $tokensSpent,
                'challenge_difficulty_analysis' => $challengeDifficultyAnalysis,
            ],
        ]);
    }

    public function storeEvent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|min:3|max:120',
            'slug' => 'nullable|string|max:120|unique:live_events,slug',
            'description' => 'required|string|min:10|max:2000',
            'type' => 'required|in:daily,weekly,seasonal,special,community,story_event,challenge_event,time_limited',
            'visibility' => 'nullable|in:public,admin_preview,invite_only',
            'priority' => 'nullable|integer|min:1|max:999',
            'replay_policy' => 'nullable|in:one_time,daily_repeatable,weekly_repeatable,unlimited',
            'daily_xp_cap' => 'nullable|integer|min:1|max:50000',
            'weekly_xp_cap' => 'nullable|integer|min:1|max:200000',
            'event_xp_cap' => 'nullable|integer|min:1|max:500000',
            'min_player_level' => 'nullable|integer|min:1|max:99',
            'required_world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'starts_at' => 'required|date',
            'ends_at' => 'required|date|after:starts_at',
            'reset_period' => 'nullable|in:none,daily,weekly',
            'theme_color' => 'nullable|string|max:24',
            'banner_url' => 'nullable|string|max:255',
            'icon' => 'nullable|string|max:60',
            'rules' => 'nullable|array',
            'modifiers' => 'nullable|array',
            'community_target' => 'nullable|integer|min:1',
        ]);

        $slug = $validated['slug'] ?? Str::slug($validated['name']);
        if (LiveEvent::where('slug', $slug)->exists()) {
            $slug .= '-' . substr(uniqid(), -4);
        }

        $event = LiveEvent::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'description' => $validated['description'],
            'type' => $validated['type'],
            'status' => 'draft',
            'visibility' => $validated['visibility'] ?? 'public',
            'priority' => $validated['priority'] ?? 50,
            'replay_policy' => $validated['replay_policy'] ?? 'one_time',
            'daily_xp_cap' => $validated['daily_xp_cap'] ?? null,
            'weekly_xp_cap' => $validated['weekly_xp_cap'] ?? null,
            'event_xp_cap' => $validated['event_xp_cap'] ?? null,
            'min_player_level' => $validated['min_player_level'] ?? 1,
            'required_world_id' => $validated['required_world_id'] ?? null,
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'reset_period' => $validated['reset_period'] ?? 'none',
            'theme_color' => $validated['theme_color'] ?? '#00D9FF',
            'banner_url' => $validated['banner_url'] ?? '/assets/screenshots/world-3-fractured-future.png',
            'icon' => $validated['icon'] ?? 'sparkles',
            'rules' => $validated['rules'] ?? [],
            'modifiers' => $validated['modifiers'] ?? [],
            'community_target' => $validated['community_target'] ?? null,
            'created_by' => $request->user()->id,
            'updated_by' => $request->user()->id,
        ]);

        AdminActivityLog::log('EVENT_CREATED', 'LiveEvent', (string) $event->id, ['slug' => $event->slug, 'type' => $event->type]);
        LiveEventProgressionService::logAudit($request->user(), 'EVENT_CREATED', 'LiveEvent', (string) $event->id, null, $event->only(['name', 'slug', 'type', 'status', 'visibility']), $request->ip());

        return response()->json(['success' => true, 'event' => $event], 201);
    }

    public function updateEvent(Request $request, int $id): JsonResponse
    {
        $event = LiveEvent::findOrFail($id);
        $before = $event->only(['name', 'type', 'status', 'visibility', 'priority', 'replay_policy', 'min_player_level', 'required_world_id']);

        $validated = $request->validate([
            'name' => 'sometimes|string|min:3|max:120',
            'description' => 'sometimes|string|min:10|max:2000',
            'type' => 'sometimes|in:daily,weekly,seasonal,special,community,story_event,challenge_event,time_limited',
            'visibility' => 'sometimes|in:public,admin_preview,invite_only',
            'priority' => 'sometimes|integer|min:1|max:999',
            'replay_policy' => 'sometimes|in:one_time,daily_repeatable,weekly_repeatable,unlimited',
            'daily_xp_cap' => 'nullable|integer|min:1|max:50000',
            'weekly_xp_cap' => 'nullable|integer|min:1|max:200000',
            'event_xp_cap' => 'nullable|integer|min:1|max:500000',
            'min_player_level' => 'sometimes|integer|min:1|max:99',
            'required_world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'starts_at' => 'sometimes|date',
            'ends_at' => 'sometimes|date|after:starts_at',
            'reset_period' => 'sometimes|in:none,daily,weekly',
            'theme_color' => 'sometimes|string|max:24',
            'banner_url' => 'nullable|string|max:255',
            'rules' => 'sometimes|array',
            'modifiers' => 'sometimes|array',
        ]);

        $validated['updated_by'] = $request->user()->id;
        $event->update($validated);
        AdminActivityLog::log('EVENT_UPDATED', 'LiveEvent', (string) $event->id, ['slug' => $event->slug]);
        LiveEventProgressionService::logAudit($request->user(), 'EVENT_UPDATED', 'LiveEvent', (string) $event->id, $before, $event->fresh()->only(array_keys($before)), $request->ip());

        return response()->json(['success' => true, 'event' => $event->fresh()]);
    }

    public function transitionEventStatus(Request $request, int $id): JsonResponse
    {
        $event = LiveEvent::withCount(['challenges' => fn ($q) => $q->where('is_active', true)])->findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:draft,scheduled,active,paused,completed,archived',
        ]);

        $nextStatus = $validated['status'];

        // Publishing validation: prevent publishing incomplete events
        if (in_array($nextStatus, ['scheduled', 'active'], true)) {
            if (!$event->starts_at || !$event->ends_at || $event->ends_at->lte($event->starts_at)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot publish event without valid UTC start and end timestamps.',
                ], 422);
            }
            if ($event->challenges_count < 1) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot publish event without at least 1 active challenge.',
                ], 422);
            }
        }

        $previousStatus = $event->status;
        $event->status = $nextStatus;
        $event->updated_by = $request->user()->id;
        $event->save();

        $actionMap = [
            'scheduled' => 'EVENT_SCHEDULED',
            'active' => 'EVENT_ACTIVATED',
            'paused' => 'EVENT_PAUSED',
            'completed' => 'EVENT_COMPLETED',
            'archived' => 'EVENT_ARCHIVED',
        ];
        AdminActivityLog::log($actionMap[$nextStatus] ?? 'EVENT_UPDATED', 'LiveEvent', (string) $event->id, ['status' => $nextStatus]);
        LiveEventProgressionService::logAudit($request->user(), $actionMap[$nextStatus] ?? 'EVENT_UPDATED', 'LiveEvent', (string) $event->id, ['status' => $previousStatus], ['status' => $nextStatus], $request->ip());

        if ($nextStatus === 'active') {
            EventNotification::create([
                'user_id' => null,
                'event_id' => $event->id,
                'type' => 'event_started',
                'title' => "{$event->name} IS ACTIVE",
                'message' => $event->description,
                'created_at' => now('UTC'),
            ]);
        }

        return response()->json(['success' => true, 'event' => $event]);
    }

    public function storeChallenge(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => 'required|integer|exists:live_events,id',
            'title' => 'required|string|min:3|max:140',
            'description' => 'required|string|max:1000',
            'category' => 'required|in:exploration,combat,puzzle,time,collection,story,survival',
            'objective_type' => 'required|in:' . implode(',', LiveOpsService::OBJECTIVE_TYPES),
            'difficulty' => 'required|in:easy,normal,hard,expert',
            'target_count' => 'required|integer|min:1|max:500',
            'time_limit_seconds' => 'nullable|integer|min:10|max:86400',
            'points_reward' => 'required|integer|min:1|max:5000',
            'xp_reward' => 'required|integer|min:0|max:10000',
            'token_reward' => 'required|integer|min:0|max:1000',
            'display_order' => 'sometimes|integer|min:1',
        ]);

        $challenge = LiveEventChallenge::create(array_merge($validated, [
            'is_active' => true,
            'display_order' => $validated['display_order'] ?? 1,
        ]));

        AdminActivityLog::log('CHALLENGE_CREATED', 'LiveEventChallenge', (string) $challenge->id, [
            'event_id' => $challenge->event_id,
            'objective' => $challenge->objective_type,
        ]);

        return response()->json(['success' => true, 'challenge' => $challenge], 201);
    }

    public function updateChallenge(Request $request, int $id): JsonResponse
    {
        $challenge = LiveEventChallenge::findOrFail($id);
        $validated = $request->validate([
            'title' => 'sometimes|string|min:3|max:140',
            'description' => 'sometimes|string|max:1000',
            'category' => 'sometimes|in:exploration,combat,puzzle,time,collection,story,survival',
            'objective_type' => 'sometimes|in:' . implode(',', LiveOpsService::OBJECTIVE_TYPES),
            'difficulty' => 'sometimes|in:easy,normal,hard,expert',
            'target_count' => 'sometimes|integer|min:1|max:500',
            'points_reward' => 'sometimes|integer|min:1|max:5000',
            'xp_reward' => 'sometimes|integer|min:0|max:10000',
            'token_reward' => 'sometimes|integer|min:0|max:1000',
            'display_order' => 'sometimes|integer|min:1',
            'is_active' => 'sometimes|boolean',
        ]);

        $challenge->update($validated);
        return response()->json(['success' => true, 'challenge' => $challenge->fresh()]);
    }

    public function duplicateChallenge(int $id): JsonResponse
    {
        $orig = LiveEventChallenge::findOrFail($id);
        $copy = $orig->replicate();
        $copy->title = $orig->title . ' (Copy)';
        $copy->display_order = $orig->display_order + 1;
        $copy->save();

        return response()->json(['success' => true, 'challenge' => $copy], 201);
    }

    public function storeReward(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => 'nullable|integer|exists:live_events,id',
            'reward_code' => 'required|string|max:64|unique:event_rewards,reward_code',
            'name' => 'required|string|max:120',
            'description' => 'required|string|max:500',
            'reward_type' => 'required|in:xp,achievement,badge,title,cosmetic,profile_frame,collectible,chrono_tokens',
            'xp_amount' => 'required|integer|min:0|max:5000',
            'token_amount' => 'sometimes|integer|min:0|max:2000',
            'token_cost' => 'required|integer|min:0|max:5000',
            'payload' => 'nullable|array',
        ]);

        $reward = EventReward::create(array_merge($validated, ['is_active' => true]));
        AdminActivityLog::log('REWARD_UPDATED', 'EventReward', (string) $reward->id, ['reward_code' => $reward->reward_code]);

        return response()->json(['success' => true, 'reward' => $reward], 201);
    }

    public function dispatchNotification(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => 'nullable|integer|exists:live_events,id',
            'type' => 'required|in:event_started,challenge_available,event_ending_soon,event_completed',
            'title' => 'required|string|min:3|max:140',
            'message' => 'required|string|min:5|max:500',
        ]);

        $notif = EventNotification::create(array_merge($validated, [
            'user_id' => null,
            'created_at' => now('UTC'),
        ]));

        return response()->json(['success' => true, 'notification' => $notif], 201);
    }

    public function leaderboard(Request $request, string $slug): JsonResponse
    {
        $event = LiveEvent::where('slug', $slug)->firstOrFail();
        $entries = LiveOpsService::buildEventLeaderboard($event, null, $request->query('category', 'highest_score'));
        return response()->json(['success' => true, 'event' => $event->only(['id', 'name', 'slug']), 'entries' => $entries]);
    }

    /**
     * Duplicate event config + challenges ONLY into a fresh draft event.
     * NEVER copies player progress, participant scores, reward claims, or currency balances.
     */
    public function duplicateEvent(Request $request, int $id): JsonResponse
    {
        $orig = LiveEvent::with('challenges')->findOrFail($id);

        $copy = DB::transaction(function () use ($orig, $request) {
            $slug = Str::slug($orig->name . ' Copy') . '-' . substr(uniqid(), -4);
            $newEvent = LiveEvent::create([
                'name' => $orig->name . ' (Copy)',
                'slug' => $slug,
                'description' => $orig->description,
                'type' => $orig->type,
                'status' => 'draft',
                'visibility' => 'admin_preview',
                'priority' => $orig->priority ?? 50,
                'replay_policy' => $orig->replay_policy ?? 'one_time',
                'daily_xp_cap' => $orig->daily_xp_cap,
                'weekly_xp_cap' => $orig->weekly_xp_cap,
                'event_xp_cap' => $orig->event_xp_cap,
                'min_player_level' => $orig->min_player_level ?? 1,
                'required_world_id' => $orig->required_world_id,
                'starts_at' => now('UTC')->addDays(1),
                'ends_at' => now('UTC')->addDays(8),
                'reset_period' => $orig->reset_period,
                'theme_color' => $orig->theme_color,
                'banner_url' => $orig->banner_url,
                'icon' => $orig->icon,
                'rules' => $orig->rules ?? [],
                'modifiers' => $orig->modifiers ?? [],
                'community_target' => $orig->community_target,
                'community_progress' => 0,
                'created_by' => $request->user()->id,
                'updated_by' => $request->user()->id,
            ]);

            foreach ($orig->challenges as $ch) {
                LiveEventChallenge::create([
                    'event_id' => $newEvent->id,
                    'title' => $ch->title,
                    'description' => $ch->description,
                    'category' => $ch->category,
                    'objective_type' => $ch->objective_type,
                    'difficulty' => $ch->difficulty,
                    'replay_policy' => $ch->replay_policy ?? 'one_time',
                    'cooldown_minutes' => $ch->cooldown_minutes,
                    'max_completions' => $ch->max_completions,
                    'challenge_xp_cap' => $ch->challenge_xp_cap,
                    'target_count' => $ch->target_count,
                    'time_limit_seconds' => $ch->time_limit_seconds,
                    'points_reward' => $ch->points_reward,
                    'xp_reward' => $ch->xp_reward,
                    'token_reward' => $ch->token_reward,
                    'reward_item_code' => $ch->reward_item_code,
                    'display_order' => $ch->display_order,
                    'is_active' => $ch->is_active,
                ]);
            }

            return $newEvent->load('challenges');
        });

        LiveEventProgressionService::logAudit(
            $request->user(),
            'EVENT_DUPLICATED',
            'LiveEvent',
            (string) $copy->id,
            ['source_event_id' => $orig->id],
            ['new_event_id' => $copy->id, 'slug' => $copy->slug, 'status' => 'draft'],
            $request->ip()
        );

        return response()->json(['success' => true, 'event' => $copy], 201);
    }

    public function templates(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'templates' => LiveEventTemplate::orderBy('category')->orderBy('name')->get(),
        ]);
    }

    public function storeTemplate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'required|string|max:120|unique:live_event_templates,slug',
            'name' => 'required|string|max:120',
            'category' => 'required|in:exploration,combat,puzzle,time_trial,collection,story,survival,ability',
            'description' => 'required|string|max:1000',
            'default_event_type' => 'nullable|string|max:24',
            'default_challenges' => 'nullable|array',
            'default_modifiers' => 'nullable|array',
        ]);

        $tpl = LiveEventTemplate::create(array_merge($validated, [
            'default_event_type' => $validated['default_event_type'] ?? 'special',
            'is_active' => true,
            'created_by' => $request->user()->id,
        ]));
        LiveEventProgressionService::logAudit($request->user(), 'TEMPLATE_CREATED', 'LiveEventTemplate', (string) $tpl->id, null, $tpl->toArray(), $request->ip());

        return response()->json(['success' => true, 'template' => $tpl], 201);
    }

    public function toggleTemplate(Request $request, int $id): JsonResponse
    {
        $tpl = LiveEventTemplate::findOrFail($id);
        $before = ['is_active' => $tpl->is_active];
        $tpl->is_active = !$tpl->is_active;
        $tpl->save();
        LiveEventProgressionService::logAudit($request->user(), 'TEMPLATE_TOGGLED', 'LiveEventTemplate', (string) $tpl->id, $before, ['is_active' => $tpl->is_active], $request->ip());

        return response()->json(['success' => true, 'template' => $tpl]);
    }

    public function seasons(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'seasons' => LiveSeason::with(['levels' => fn ($q) => $q->orderBy('level')])->orderByDesc('created_at')->get(),
        ]);
    }

    public function storeSeason(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'slug' => 'required|string|max:120|unique:live_seasons,slug',
            'name' => 'required|string|max:120',
            'description' => 'required|string|max:1500',
            'max_level' => 'required|integer|min:1|max:50',
            'xp_per_level' => 'required|integer|min:50|max:5000',
            'starts_at' => 'required|date',
            'ends_at' => 'required|date|after:starts_at',
            'status' => 'sometimes|in:draft,scheduled,active,completed,archived',
        ]);

        $season = LiveSeason::create(array_merge($validated, [
            'status' => $validated['status'] ?? 'draft',
            'is_immutable' => false,
        ]));

        LiveEventProgressionService::logAudit($request->user(), 'SEASON_CREATED', 'LiveSeason', (string) $season->id, null, $season->only(['slug', 'name', 'status']), $request->ip());

        return response()->json(['success' => true, 'season' => $season], 201);
    }

    public function storeSeasonLevel(Request $request, int $seasonId): JsonResponse
    {
        $season = LiveSeason::findOrFail($seasonId);
        if ($season->is_immutable || in_array($season->status, ['completed', 'archived'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Immutable or archived seasons cannot be modified.',
            ], 422);
        }

        $validated = $request->validate([
            'level' => 'required|integer|min:1|max:50',
            'xp_required' => 'required|integer|min:0',
            'reward_type' => 'required|in:badge,title,cosmetic,profile_frame,chrono_tokens,collectible,xp',
            'reward_name' => 'required|string|max:120',
            'token_amount' => 'required|integer|min:0|max:5000',
            'xp_bonus' => 'sometimes|integer|min:0|max:10000',
            'payload' => 'nullable|array',
        ]);

        $lvl = LiveSeasonLevel::updateOrCreate(
            ['season_id' => $season->id, 'level' => $validated['level']],
            array_merge($validated, ['xp_bonus' => $validated['xp_bonus'] ?? 0])
        );

        LiveEventProgressionService::logAudit($request->user(), 'SEASON_LEVEL_UPDATED', 'LiveSeasonLevel', (string) $lvl->id, null, $lvl->toArray(), $request->ip());

        return response()->json(['success' => true, 'level' => $lvl], 201);
    }

    public function shopItems(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'shop_items' => LiveEventShopItem::with('event:id,name')->orderBy('token_cost')->get(),
        ]);
    }

    public function storeShopItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => 'nullable|integer|exists:live_events,id',
            'item_code' => 'required|string|max:64|unique:live_event_shop_items,item_code',
            'name' => 'required|string|max:120',
            'description' => 'required|string|max:600',
            'category' => 'nullable|in:cosmetics,titles,badges,collectibles,profile,special',
            'reward_type' => 'required|in:cosmetic,title,badge,profile_frame,collectible',
            'token_cost' => 'required|integer|min:1|max:10000',
            'max_quantity' => 'nullable|integer|min:1|max:100000',
            'is_published' => 'sometimes|boolean',
            'payload' => 'nullable|array',
        ]);

        $item = LiveEventShopItem::create(array_merge($validated, [
            'category' => $validated['category'] ?? 'cosmetics',
            'is_published' => $validated['is_published'] ?? false,
            'is_active' => true,
        ]));

        LiveEventProgressionService::logAudit($request->user(), 'SHOP_ITEM_CREATED', 'LiveEventShopItem', (string) $item->id, null, $item->toArray(), $request->ip());

        return response()->json(['success' => true, 'item' => $item], 201);
    }

    public function updateShopItem(Request $request, int $id): JsonResponse
    {
        $item = LiveEventShopItem::findOrFail($id);
        $before = $item->only(['token_cost', 'is_published', 'is_active', 'max_quantity']);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:120',
            'description' => 'sometimes|string|max:600',
            'token_cost' => 'sometimes|integer|min:1|max:10000',
            'max_quantity' => 'nullable|integer|min:0|max:100000',
            'is_published' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
        ]);

        $item->update($validated);
        LiveEventProgressionService::logAudit($request->user(), 'SHOP_ITEM_UPDATED', 'LiveEventShopItem', (string) $item->id, $before, $item->fresh()->only(array_keys($before)), $request->ip());

        return response()->json(['success' => true, 'item' => $item->fresh()]);
    }

    public function auditLogs(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'audit_logs' => LiveEventAuditLog::with('actor:id,name,display_name')->orderByDesc('created_at')->limit(100)->get(),
        ]);
    }

    public function analyticsDetail(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'challenge_difficulty_analysis' => $this->buildChallengeDifficultyAnalysis(),
            'tokens_earned_total' => (int) LiveEventCurrencyTransaction::where('transaction_type', 'EARN')->sum('amount'),
            'tokens_spent_total' => (int) abs(LiveEventCurrencyTransaction::where('transaction_type', 'SPEND')->sum('amount')),
        ]);
    }

    public function runScheduler(Request $request): JsonResponse
    {
        Artisan::call('live-ops:tick');
        $output = trim(Artisan::output());
        LiveEventProgressionService::logAudit($request->user(), 'SCHEDULER_EXECUTED', 'System', null, null, ['output' => $output], $request->ip());

        return response()->json([
            'success' => true,
            'message' => $output ?: 'Live Ops UTC lifecycle tick completed.',
        ]);
    }

    private function buildChallengeDifficultyAnalysis(): array
    {
        $challenges = LiveEventChallenge::with('event:id,name')->where('is_active', true)->get();
        $rows = [];

        foreach ($challenges as $ch) {
            $started = PlayerEventProgress::where('challenge_id', $ch->id)->count();
            $completed = PlayerEventProgress::where('challenge_id', $ch->id)->whereNotNull('completed_at')->count();
            $rate = $started > 0 ? round(($completed / $started) * 100, 1) : 0;

            $indicator = 'Balanced';
            if ($started >= 3) {
                if ($rate < 30) {
                    $indicator = 'Too Hard';
                } elseif ($rate > 90) {
                    $indicator = 'Too Easy';
                }
            } elseif ($started === 0) {
                $indicator = 'No Attempts Yet';
            }

            $rows[] = [
                'challenge_id' => $ch->id,
                'title' => $ch->title,
                'event_name' => $ch->event?->name ?? 'Unknown',
                'difficulty' => $ch->difficulty,
                'started' => $started,
                'completed' => $completed,
                'completion_percent' => $rate,
                'difficulty_indicator' => $indicator,
            ];
        }

        return $rows;
    }
}
