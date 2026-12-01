<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\EventNotification;
use App\Models\EventParticipant;
use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Services\LiveOpsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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

        $rewards = EventReward::with('event:id,name')->orderBy('token_cost')->get();
        $participants = EventParticipant::with(['user:id,name,display_name,level', 'event:id,name'])
            ->orderByDesc('event_points')
            ->limit(50)
            ->get();
        $notifications = EventNotification::with('event:id,name')
            ->orderByDesc('created_at')
            ->limit(40)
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

        return response()->json([
            'success' => true,
            'server_time_utc' => now('UTC')->toIso8601String(),
            'events' => $events,
            'rewards' => $rewards,
            'participants' => $participants,
            'notifications' => $notifications,
            'analytics' => [
                'active_events_count' => $events->where('status', 'active')->count(),
                'total_participants' => $totalParticipants,
                'challenges_started' => $challengesStarted,
                'challenges_completed' => $challengesCompleted,
                'completion_rate' => $completionRate,
                'average_progress_percent' => $avgProgress,
                'rewards_claimed' => $rewardsClaimed,
                'total_event_points' => (int) EventParticipant::sum('event_points'),
            ],
        ]);
    }

    public function storeEvent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|min:3|max:120',
            'slug' => 'nullable|string|max:120|unique:live_events,slug',
            'description' => 'required|string|min:10|max:2000',
            'type' => 'required|in:daily,weekly,seasonal,special,community',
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
        ]);

        AdminActivityLog::log('EVENT_CREATED', 'LiveEvent', (string) $event->id, ['slug' => $event->slug, 'type' => $event->type]);

        return response()->json(['success' => true, 'event' => $event], 201);
    }

    public function updateEvent(Request $request, int $id): JsonResponse
    {
        $event = LiveEvent::findOrFail($id);
        $validated = $request->validate([
            'name' => 'sometimes|string|min:3|max:120',
            'description' => 'sometimes|string|min:10|max:2000',
            'type' => 'sometimes|in:daily,weekly,seasonal,special,community',
            'starts_at' => 'sometimes|date',
            'ends_at' => 'sometimes|date|after:starts_at',
            'reset_period' => 'sometimes|in:none,daily,weekly',
            'theme_color' => 'sometimes|string|max:24',
            'banner_url' => 'nullable|string|max:255',
            'rules' => 'sometimes|array',
            'modifiers' => 'sometimes|array',
        ]);

        $event->update($validated);
        AdminActivityLog::log('EVENT_UPDATED', 'LiveEvent', (string) $event->id, ['slug' => $event->slug]);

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

        $event->status = $nextStatus;
        $event->save();

        $actionMap = [
            'scheduled' => 'EVENT_SCHEDULED',
            'active' => 'EVENT_ACTIVATED',
            'paused' => 'EVENT_PAUSED',
            'completed' => 'EVENT_COMPLETED',
            'archived' => 'EVENT_ARCHIVED',
        ];
        AdminActivityLog::log($actionMap[$nextStatus] ?? 'EVENT_UPDATED', 'LiveEvent', (string) $event->id, ['status' => $nextStatus]);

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
}
