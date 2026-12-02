<?php

namespace App\Services;

use App\Models\ContentModule;
use App\Models\ExpansionMission;
use App\Models\PlayerExpansionState;
use App\Models\TelemetryEvent;
use Illuminate\Support\Facades\DB;

/**
 * Real-Data Expansion Analytics Service.
 * Computes expansion engagement, completion rates, drop-off, puzzle fail counts,
 * and boss defeat ratios purely from recorded database rows (never fabricated).
 */
class ExpansionAnalyticsService
{
    public function getFilteredAnalytics(array $filters = []): array
    {
        $moduleKey = $filters['module_key'] ?? null;
        $worldKey = $filters['world_key'] ?? null;
        $missionKey = $filters['mission_key'] ?? null;
        $from = $filters['from'] ?? null;
        $to = $filters['to'] ?? null;
        $completionState = $filters['completion_state'] ?? null;

        $module = $moduleKey ? ContentModule::where('module_key', $moduleKey)->first() : null;

        $eventsQuery = TelemetryEvent::query()
            ->where('event_name', 'like', 'EXPANSION_%');

        if ($from) {
            $eventsQuery->where('created_at', '>=', $from);
        }
        if ($to) {
            $eventsQuery->where('created_at', '<=', $to . ' 23:59:59');
        }
        if ($moduleKey) {
            $eventsQuery->where('metadata', 'like', '%"module_key":"' . $moduleKey . '"%');
        }
        if ($worldKey) {
            $eventsQuery->where('metadata', 'like', '%"world_key":"' . $worldKey . '"%');
        }
        if ($missionKey) {
            $eventsQuery->where('mission_id', $missionKey);
        }

        $countsByEvent = (clone $eventsQuery)
            ->select('event_name', DB::raw('COUNT(*) as total'))
            ->groupBy('event_name')
            ->pluck('total', 'event_name')
            ->toArray();

        $statesQuery = PlayerExpansionState::query()->where('is_preview_state', false);
        if ($module) {
            $statesQuery->where('module_id', $module->id);
        }
        $states = $statesQuery->get();

        $totalParticipants = $states->pluck('user_id')->unique()->count();
        $missionStarts = (int) ($countsByEvent['EXPANSION_MISSION_STARTED'] ?? 0);
        $missionCompletions = (int) ($countsByEvent['EXPANSION_MISSION_COMPLETED'] ?? 0);
        $puzzleAttempts = (int) ($countsByEvent['EXPANSION_PUZZLE_COMPLETED'] ?? 0) + (int) ($countsByEvent['EXPANSION_PUZZLE_FAILED'] ?? 0);
        $puzzleFailures = (int) ($countsByEvent['EXPANSION_PUZZLE_FAILED'] ?? 0);
        $bossAttempts = (int) ($countsByEvent['EXPANSION_BOSS_ATTEMPTED'] ?? 0);
        $bossDefeats = (int) ($countsByEvent['EXPANSION_BOSS_DEFEATED'] ?? 0);
        $dropOffs = (int) ($countsByEvent['EXPANSION_DROPOFF'] ?? 0);

        $missionStateTallies = [];
        foreach ($states as $st) {
            foreach (($st->mission_states ?? []) as $mKey => $mStatus) {
                if ($missionKey && $mKey !== $missionKey) {
                    continue;
                }
                if ($completionState && $mStatus !== $completionState) {
                    continue;
                }
                $missionStateTallies[$mKey][$mStatus] = ($missionStateTallies[$mKey][$mStatus] ?? 0) + 1;
            }
        }

        $missionsList = ExpansionMission::when($module, fn ($q) => $q->where('module_id', $module->id))
            ->get(['mission_key', 'title', 'mission_type', 'status']);

        $missionBreakdown = $missionsList->map(function ($m) use ($missionStateTallies) {
            $tallies = $missionStateTallies[$m->mission_key] ?? [];
            $completed = $tallies['mission_complete'] ?? 0;
            $active = ($tallies['active'] ?? 0) + ($tallies['objective_in_progress'] ?? 0);
            return [
                'mission_key' => $m->mission_key,
                'title' => $m->title,
                'mission_type' => $m->mission_type,
                'completed_count' => $completed,
                'active_count' => $active,
                'failed_count' => $tallies['failed'] ?? 0,
                'abandoned_count' => $tallies['abandoned'] ?? 0,
            ];
        })->values()->toArray();

        $completionRate = $missionStarts > 0
            ? round(($missionCompletions / $missionStarts) * 100, 1)
            : null;
        $bossDefeatRatio = $bossAttempts > 0
            ? round(($bossDefeats / $bossAttempts) * 100, 1)
            : null;

        return [
            'has_data' => $totalParticipants > 0 || array_sum($countsByEvent) > 0,
            'status_label' => ($totalParticipants === 0 && array_sum($countsByEvent) === 0) ? 'Insufficient data' : 'Active telemetry',
            'summary' => [
                'unique_participants' => $totalParticipants,
                'expansion_entries' => (int) ($countsByEvent['EXPANSION_ENTERED'] ?? 0),
                'world_starts' => (int) ($countsByEvent['EXPANSION_WORLD_STARTED'] ?? 0),
                'mission_starts' => $missionStarts,
                'mission_completions' => $missionCompletions,
                'completion_rate_percent' => $completionRate,
                'puzzle_attempts' => $puzzleAttempts,
                'puzzle_failures' => $puzzleFailures,
                'boss_attempts' => $bossAttempts,
                'boss_defeats' => $bossDefeats,
                'boss_defeat_ratio_percent' => $bossDefeatRatio,
                'collectibles_discovered' => (int) ($countsByEvent['EXPANSION_COLLECTIBLE_FOUND'] ?? 0),
                'achievements_unlocked' => (int) ($countsByEvent['EXPANSION_ACHIEVEMENT_UNLOCKED'] ?? 0),
                'drop_offs' => $dropOffs,
            ],
            'mission_breakdown' => $missionBreakdown,
            'event_counts' => $countsByEvent,
        ];
    }
}
