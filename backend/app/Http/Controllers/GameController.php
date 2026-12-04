<?php

namespace App\Http\Controllers;

use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\GameSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GameController extends Controller
{
    /**
     * World metadata mapping helper
     */
    protected function getWorldMetadata(string $worldId): array
    {
        $metadata = [
            'world_1' => [
                'title' => 'World 1: The Lost Kingdom',
                'era' => 'Past — 1240 AD',
                'default_mission' => 'Awakening the Keystone',
                'default_checkpoint' => 'start_courtyard',
                'default_pos' => ['x' => 0, 'y' => 1, 'z' => 6],
                'min_step' => 9,
                'max_step' => 10,
                'xp_reward' => 500,
                'restore_message' => 'World 1: The Lost Kingdom restored! Timeline portal stabilized.'
            ],
            'world_2' => [
                'title' => 'World 2: The Broken Present',
                'era' => 'Present — 2026 AD',
                'default_mission' => 'The Broken Present',
                'default_checkpoint' => 'highway_overlook',
                'default_pos' => ['x' => 0, 'y' => 1, 'z' => 12],
                'min_step' => 6,
                'max_step' => 7,
                'xp_reward' => 750,
                'restore_message' => 'World 2: The Broken Present restored! Central Time Core repaired.'
            ],
            'world_3' => [
                'title' => 'World 3: The Fractured Future',
                'era' => 'Future — 3140 AD',
                'default_mission' => 'Arrival at the End of Time',
                'default_checkpoint' => 'world_3_arrival',
                'default_pos' => ['x' => 0, 'y' => 2, 'z' => 24],
                'min_step' => 6,
                'max_step' => 7,
                'xp_reward' => 1000,
                'restore_message' => 'World 3: The Fractured Future restored! The Chronarch defeated and Timeline Engine stabilized.'
            ],
            'world_final' => [
                'title' => 'Final Chapter: The Last Timeline',
                'era' => 'Zero Horizon — Year Zero',
                'default_mission' => 'The Last Timeline',
                'default_checkpoint' => 'zero_horizon_arrival',
                'default_pos' => ['x' => 0, 'y' => 2, 'z' => 20],
                'min_step' => 3,
                'max_step' => 4,
                'xp_reward' => 1500,
                'restore_message' => 'The Last Timeline sealed! Campaign completed with chosen temporal destiny.'
            ],
        ];

        return $metadata[$worldId] ?? $metadata['world_1'];
    }

    /**
     * Get or create player progress for active world and save slot
     */
    public function getState(Request $request)
    {
        $user = $request->user();
        $worldId = $request->query('world', 'world_1');
        $slot = (int) ($request->query('slot') ?? $request->query('save_slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $meta = $this->getWorldMetadata($worldId);

        $progress = PlayerProgress::firstOrCreate(
            [
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
            ],
            [
                'current_mission' => $meta['default_mission'],
                'current_step' => 1,
                'completed_objectives' => [],
                'inventory' => [],
                'checkpoint_id' => $meta['default_checkpoint'],
                'checkpoint_position' => $meta['default_pos'],
                'is_completed' => false,
                'playtime_seconds' => 0,
            ]
        );

        // Open or locate active game session for this slot and world
        $session = GameSession::firstOrCreate(
            [
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
                'completed' => false,
            ],
            [
                'session_token' => Str::random(32),
                'current_checkpoint' => $progress->checkpoint_id ?? $meta['default_checkpoint'],
                'started_at' => now(),
                'last_active_at' => now(),
                'duration_seconds' => 0,
                'xp_earned' => 0,
            ]
        );

        \App\Services\ProgressionIntegrityService::upgradeSaveVersionIfNeeded($progress);

        $session->update(['last_active_at' => now()]);
        if ($session->wasRecentlyCreated) {
            \App\Services\TelemetryService::record('GAME_SESSION_STARTED', $user->id, $worldId, $slot);
        }

        return response()->json([
            'status' => 'success',
            'progress' => $progress,
            'save_slot' => $slot,
            'save_revision' => (int) ($progress->save_revision ?? 1),
            'save_version' => (int) ($progress->save_version ?? 1),
            'session_id' => $session->id,
            'session_token' => $session->session_token,
            'user' => [
                'name' => $user->name,
                'level' => $user->level,
                'xp' => $user->xp,
            ],
        ]);
    }

    /**
     * Save in-game progress (objectives, items collected, playtime)
     */
    public function saveProgress(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'world_id' => 'sometimes|string|in:world_1,world_2,world_3,world_final',
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'current_step' => 'sometimes|integer|min:1|max:10',
            'completed_objectives' => 'sometimes|array',
            'inventory' => 'sometimes|array',
            'story_journal' => 'sometimes|array',
            'ending_selected' => 'sometimes|nullable|string|in:ending_a,ending_b',
            'campaign_completed' => 'sometimes|boolean',
            'checkpoint_id' => 'sometimes|string',
            'checkpoint_position' => 'sometimes|array',
            'playtime_increment' => 'sometimes|integer|min:0|max:3600',
            'unlocked_abilities' => 'sometimes|array',
            'combat_stats' => 'sometimes|array',
            'puzzle_states' => 'sometimes|array',
            'defeated_encounters' => 'sometimes|array',
            'active_chapter' => 'sometimes|string',
            'story_flags' => 'sometimes|array',
            'unlocked_lore' => 'sometimes|array',
            'dialogue_state' => 'sometimes|array',
            'character_relationships' => 'sometimes|array',
            'expected_revision' => 'sometimes|integer|min:1',
            'force_overwrite' => 'sometimes|boolean',
        ]);

        $worldId = $validated['world_id'] ?? 'world_1';
        $slot = (int) ($validated['save_slot'] ?? $request->input('slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $txResult = DB::transaction(function () use ($request, $user, $worldId, $slot, $validated) {
            $progress = PlayerProgress::where('user_id', $user->id)
                ->where('world_id', $worldId)
                ->where('save_slot', $slot)
                ->lockForUpdate()
                ->first();

            \App\Services\ProgressionIntegrityService::validateSavePayloadIntegrity($request, $user, $worldId, $slot, $validated, $progress);

            // Optimistic Concurrency Check (v1.1.0 Save Conflict Detection)
            if (
                $progress &&
                isset($validated['expected_revision']) &&
                empty($validated['force_overwrite']) &&
                (int) $validated['expected_revision'] < (int) ($progress->save_revision ?? 1)
            ) {
                return ['conflict' => true, 'progress' => $progress];
            }

            if (! $progress) {
                $meta = $this->getWorldMetadata($worldId);
                $progress = new PlayerProgress([
                    'user_id' => $user->id,
                    'world_id' => $worldId,
                    'save_slot' => $slot,
                    'save_version' => \App\Services\ProgressionIntegrityService::CURRENT_SAVE_VERSION,
                    'current_mission' => $meta['default_mission'],
                    'current_step' => 1,
                    'checkpoint_id' => $meta['default_checkpoint'],
                    'last_valid_checkpoint' => $meta['default_checkpoint'],
                    'checkpoint_position' => $meta['default_pos'],
                    'playtime_seconds' => 0,
                ]);
            } elseif (
                (int) ($progress->current_step ?? 1) > 1 ||
                (int) ($progress->playtime_seconds ?? 0) > 0 ||
                !empty($progress->completed_objectives)
            ) {
                \App\Services\ProgressionIntegrityService::captureSnapshot($progress, 'auto_pre_save', 'VALID');
            }

            $progress->save_version = max(
                (int) ($progress->save_version ?? 0),
                \App\Services\ProgressionIntegrityService::CURRENT_SAVE_VERSION
            );

            if (isset($validated['current_step'])) {
                $progress->current_step = max($progress->current_step, $validated['current_step']);
            }

            if (isset($validated['completed_objectives'])) {
                $existing = $progress->completed_objectives ?? [];
                $progress->completed_objectives = array_values(array_unique(array_merge($existing, $validated['completed_objectives'])));
            }

            if (isset($validated['inventory'])) {
                $progress->inventory = \App\Services\ProgressionIntegrityService::sanitizeInventory($validated['inventory']);
            }

            if (isset($validated['story_journal'])) {
                $existingJournal = $progress->story_journal ?? [];
                $progress->story_journal = array_values(array_unique(array_merge($existingJournal, $validated['story_journal'])));
            }

            if (isset($validated['ending_selected'])) {
                $progress->ending_selected = $validated['ending_selected'];
                $flags = is_array($progress->story_flags) ? $progress->story_flags : [];
                $achievedFlag = $validated['ending_selected'] === 'ending_b' ? 'ending_b_achieved' : 'ending_a_achieved';
                if (!in_array($achievedFlag, $flags, true)) {
                    $flags[] = $achievedFlag;
                    $progress->story_flags = array_values(array_unique($flags));
                }
            }

            if (isset($validated['campaign_completed'])) {
                $progress->campaign_completed = $validated['campaign_completed'];
            }

            if (isset($validated['checkpoint_id'])) {
                $progress->checkpoint_id = $validated['checkpoint_id'];
                $progress->last_valid_checkpoint = $validated['checkpoint_id'];
            }

            if (isset($validated['checkpoint_position'])) {
                $progress->checkpoint_position = $validated['checkpoint_position'];
            }

            if (isset($validated['unlocked_abilities'])) {
                $existingAbilities = $progress->unlocked_abilities ?? ['time_pulse'];
                $progress->unlocked_abilities = array_values(array_unique(array_merge($existingAbilities, $validated['unlocked_abilities'])));
            }

            if (isset($validated['combat_stats'])) {
                $progress->combat_stats = array_merge($progress->combat_stats ?? [], $validated['combat_stats']);
            }

            if (isset($validated['puzzle_states'])) {
                $oldPuzzles = $progress->puzzle_states ?? [];
                $mergedPuzzles = array_merge($oldPuzzles, $validated['puzzle_states']);
                $progress->puzzle_states = $mergedPuzzles;
                $newlySolved = count(array_filter($mergedPuzzles)) - count(array_filter($oldPuzzles));
                if ($newlySolved > 0) {
                    \App\Services\LiveOpsService::recordVerifiedAction($user, 'COMPLETE_PUZZLE', min(3, $newlySolved), $worldId);
                }
            }

            if (isset($validated['defeated_encounters'])) {
                $existingEncounters = $progress->defeated_encounters ?? [];
                $progress->defeated_encounters = array_values(array_unique(array_merge($existingEncounters, $validated['defeated_encounters'])));
            }

            if (isset($validated['active_chapter'])) {
                $progress->active_chapter = $validated['active_chapter'];
            }

            if (isset($validated['story_flags'])) {
                $existingFlags = $progress->story_flags ?? [];
                $progress->story_flags = array_values(array_unique(array_merge($existingFlags, $validated['story_flags'])));
            }

            if (isset($validated['unlocked_lore'])) {
                $existingLore = $progress->unlocked_lore ?? [];
                $progress->unlocked_lore = array_values(array_unique(array_merge($existingLore, $validated['unlocked_lore'])));
            }

            if (isset($validated['character_relationships'])) {
                $progress->character_relationships = array_merge($progress->character_relationships ?? [], $validated['character_relationships']);
            }

            if (isset($validated['dialogue_state'])) {
                $progress->dialogue_state = array_merge($progress->dialogue_state ?? [], $validated['dialogue_state']);
            }

            if (!empty($validated['playtime_increment'])) {
                $progress->playtime_seconds += $validated['playtime_increment'];

                // Also update active session duration and heartbeat
                GameSession::where('user_id', $user->id)
                    ->where('world_id', $worldId)
                    ->where('save_slot', $slot)
                    ->where('completed', false)
                    ->increment('duration_seconds', $validated['playtime_increment'], [
                        'last_active_at' => now(),
                        'current_checkpoint' => $progress->checkpoint_id,
                    ]);
            } else {
                GameSession::where('user_id', $user->id)
                    ->where('world_id', $worldId)
                    ->where('save_slot', $slot)
                    ->where('completed', false)
                    ->update([
                        'last_active_at' => now(),
                        'current_checkpoint' => $progress->checkpoint_id,
                    ]);
            }

            $progress->save_revision = (int) ($progress->save_revision ?? 0) + 1;
            $progress->save();

            return ['conflict' => false, 'progress' => $progress];
        });

        $progress = $txResult['progress'];
        if (!empty($txResult['conflict'])) {
            \App\Services\TelemetryService::record('SAVE_CONFLICT', $user->id, $worldId, $slot, [
                'revision' => (int) $validated['expected_revision'],
                'server_revision' => (int) ($progress->save_revision ?? 1),
            ]);

            return response()->json([
                'status' => 'conflict',
                'message' => 'A newer cloud save exists from another active session. Synchronizing server state.',
                'save_slot' => $slot,
                'world_id' => $worldId,
                'server_revision' => (int) ($progress->save_revision ?? 1),
                'server_updated_at' => $progress->updated_at?->toIso8601String(),
                'progress' => $progress,
            ], 409);
        }

        \App\Services\TelemetryService::record('SAVE_CREATED', $user->id, $worldId, $slot, [
            'step' => (int) $progress->current_step,
            'revision' => (int) $progress->save_revision,
        ]);

        $newAchievements = \App\Services\AchievementService::syncForUser($user);

        return response()->json([
            'status' => 'success',
            'message' => 'Temporal progress saved to cloud.',
            'save_slot' => $slot,
            'save_revision' => (int) $progress->save_revision,
            'save_version' => (int) ($progress->save_version ?? 1),
            'progress' => $progress,
            'new_achievements' => $newAchievements,
            'saved_at' => now()->toIso8601String(),
        ]);
    }

    /**
     * Checkpoint reached notification
     */
    public function reachCheckpoint(Request $request)
    {
        $validated = $request->validate([
            'checkpoint_id' => 'required|string',
            'position' => 'required|array',
            'world_id' => 'sometimes|string|in:world_1,world_2,world_3,world_final',
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $user = $request->user();
        $worldId = $validated['world_id'] ?? 'world_1';
        $slot = (int) ($validated['save_slot'] ?? $request->input('slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->first();

        \App\Services\ProgressionIntegrityService::validateSavePayloadIntegrity($request, $user, $worldId, $slot, $validated, $progress);

        if ($progress) {
            $progress->checkpoint_id = $validated['checkpoint_id'];
            $progress->checkpoint_position = $validated['position'];
            $progress->save();
        }

        GameSession::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->where('completed', false)
            ->update([
                'current_checkpoint' => $validated['checkpoint_id'],
                'last_active_at' => now(),
            ]);

        return response()->json([
            'status' => 'success',
            'message' => "Checkpoint '{$validated['checkpoint_id']}' recorded.",
            'save_slot' => $slot,
        ]);
    }

    /**
     * Complete World & grant XP securely
     */
    public function completeWorld(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'world_id' => 'sometimes|string|in:world_1,world_2,world_3,world_final',
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'slot' => 'sometimes|integer|min:1|max:4',
            'ending_selected' => 'sometimes|nullable|string|in:ending_a,ending_b',
        ]);

        $worldId = $validated['world_id'] ?? 'world_1';
        $slot = (int) ($validated['save_slot'] ?? $validated['slot'] ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->first();

        if (! $progress) {
            return response()->json(['status' => 'error', 'message' => 'Progress record not found.'], 404);
        }

        $meta = $this->getWorldMetadata($worldId);

        // Server-side validation: must have completed core timeline step before victory
        if ($progress->current_step < $meta['min_step']) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot complete world before fulfilling core timeline objectives.',
            ], 422);
        }

        $wasAlreadyCompleted = (bool) $progress->is_completed;
        $progress->current_step = $meta['max_step'];
        $progress->is_completed = true;

        $selectedEnding = $validated['ending_selected'] ?? null;
        if ($worldId === 'world_final') {
            $progress->campaign_completed = true;
            if ($selectedEnding) {
                $progress->ending_selected = $selectedEnding;
                $flags = is_array($progress->story_flags) ? $progress->story_flags : [];
                $achievedFlag = $selectedEnding === 'ending_b' ? 'ending_b_achieved' : 'ending_a_achieved';
                if (!in_array($achievedFlag, $flags, true)) {
                    $flags[] = $achievedFlag;
                    $progress->story_flags = array_values(array_unique($flags));
                }
            }
        }

        $progress->save();

        \App\Services\TelemetryService::record('WORLD_COMPLETED', $user->id, $worldId, $slot);
        \App\Services\LiveOpsService::recordVerifiedAction($user, 'COMPLETE_MISSION', 1, $worldId);
        \App\Services\LiveOpsService::recordVerifiedAction($user, 'SURVIVE', 1, $worldId);
        if ($worldId === 'world_final' && $selectedEnding) {
            \App\Services\TelemetryService::record(
                $selectedEnding === 'ending_b' ? 'ENDING_B_COMPLETED' : 'ENDING_A_COMPLETED',
                $user->id,
                $worldId,
                $slot,
                ['ending' => $selectedEnding]
            );
        }

        // Prevent duplicate XP farming when re-calling complete-world for an already completed world
        $xpReward = $wasAlreadyCompleted ? 0 : $meta['xp_reward'];
        if ($xpReward > 0) {
            \App\Services\PlayerProgressionService::awardXp($user, $xpReward, "World Completed: {$worldId}");
        }
        $newAchievements = \App\Services\AchievementService::syncForUser($user);

        // Complete session
        $session = GameSession::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->where('completed', false)
            ->latest()
            ->first();

        if ($session) {
            $session->completed = true;
            $session->ended_at = now();
            $session->last_active_at = now();
            $session->xp_earned = $xpReward;
            $session->save();
        }

        return response()->json([
            'status' => 'success',
            'already_completed' => $wasAlreadyCompleted,
            'message' => $meta['restore_message'],
            'xp_awarded' => $xpReward,
            'new_level' => $user->fresh()->level,
            'total_xp' => $user->fresh()->xp,
            'new_achievements' => $newAchievements,
            'progress' => $progress,
            'save_slot' => $slot,
        ]);
    }

    /**
     * Reset run to step 1
     */
    public function resetRun(Request $request)
    {
        $user = $request->user();
        $worldId = $request->input('world_id', 'world_1');
        $slot = (int) ($request->input('save_slot') ?? $request->input('slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $progress = DB::transaction(function () use ($user, $worldId, $slot) {
            $rec = PlayerProgress::where('user_id', $user->id)
                ->where('world_id', $worldId)
                ->where('save_slot', $slot)
                ->lockForUpdate()
                ->first();

            $meta = $this->getWorldMetadata($worldId);

            if ($rec) {
                \App\Services\ProgressionIntegrityService::captureSnapshot($rec, 'pre_reset', 'VALID');
                $rec->current_step = 1;
                $rec->completed_objectives = [];
                $rec->inventory = [];
                $rec->checkpoint_id = $meta['default_checkpoint'];
                $rec->last_valid_checkpoint = $meta['default_checkpoint'];
                $rec->checkpoint_position = $meta['default_pos'];
                $rec->is_completed = false;
                $rec->save_revision = (int) ($rec->save_revision ?? 0) + 1;
                $rec->save();
            }

            return $rec;
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Timeline run reset to start checkpoint.',
            'progress' => $progress,
            'save_slot' => $slot,
        ]);
    }

    /**
     * Get aggregate campaign completion summary across all worlds for a given slot
     */
    public function getCampaignSummary(Request $request)
    {
        $user = $request->user();
        $slot = (int) ($request->query('slot') ?? $request->query('save_slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
            $slot = 1;
        }

        $progressRecords = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->get();

        $worldsCompleted = $progressRecords->where('is_completed', true)->pluck('world_id')->values();
        $totalPlaytime = $progressRecords->sum('playtime_seconds');

        $finalProgress = $progressRecords->where('world_id', 'world_final')->first();
        $endingSelected = $finalProgress?->ending_selected;
        $campaignCompleted = (bool) ($finalProgress?->campaign_completed || ($finalProgress?->is_completed ?? false));

        // Aggregate journal entries across all worlds in this slot
        $journalEntries = [];
        foreach ($progressRecords as $p) {
            if (!empty($p->story_journal) && is_array($p->story_journal)) {
                $journalEntries = array_merge($journalEntries, $p->story_journal);
            }
        }
        $journalEntries = array_values(array_unique($journalEntries));

        $completionPercentage = min(100, (int) round((count($worldsCompleted) / 4) * 80 + ($campaignCompleted ? 20 : 0)));

        $finalFlags = is_array($finalProgress?->story_flags) ? $finalProgress->story_flags : [];
        $endingsUnlocked = [];
        if ($endingSelected === 'ending_a' || in_array('ending_a_achieved', $finalFlags, true)) {
            $endingsUnlocked[] = 'ending_a';
        }
        if ($endingSelected === 'ending_b' || in_array('ending_b_achieved', $finalFlags, true)) {
            $endingsUnlocked[] = 'ending_b';
        }

        return response()->json([
            'status' => 'success',
            'save_slot' => $slot,
            'summary' => [
                'user' => [
                    'name' => $user->name,
                    'level' => $user->level,
                    'xp' => $user->xp,
                ],
                'worlds_completed' => $worldsCompleted,
                'total_worlds' => 4,
                'total_playtime_seconds' => $totalPlaytime,
                'total_playtime_formatted' => sprintf('%dh %02dm', floor($totalPlaytime / 3600), floor(($totalPlaytime % 3600) / 60)),
                'ending_selected' => $endingSelected,
                'endings_unlocked' => $endingsUnlocked,
                'campaign_completed' => $campaignCompleted,
                'completion_percentage' => $completionPercentage,
                'story_journal_count' => count($journalEntries),
                'story_journal' => $journalEntries,
            ],
        ]);
    }

    /**
     * Get save slots status (Slot 1, Slot 2, Slot 3)
     */
    public function getSaveSlots(Request $request)
    {
        $user = $request->user();
        $allProgress = PlayerProgress::where('user_id', $user->id)->get();

        $slots = [];
        $worldOrder = ['world_1', 'world_2', 'world_3', 'world_final'];

        for ($i = 1; $i <= 3; $i++) {
            $slotRecords = $allProgress->where('save_slot', $i);
            $hasSave = false;
            $totalPlaytime = $slotRecords->sum('playtime_seconds');
            $completedWorlds = $slotRecords->where('is_completed', true)->pluck('world_id')->toArray();
            $latestRecord = $slotRecords->sortByDesc('updated_at')->first();

            // Check if there is meaningful progress in this slot
            if ($slotRecords->isNotEmpty()) {
                foreach ($slotRecords as $rec) {
                    if ($rec->playtime_seconds > 0 || $rec->current_step > 1 || !empty($rec->completed_objectives) || $rec->is_completed) {
                        $hasSave = true;
                        break;
                    }
                }
            }

            // Determine active/highest world
            $activeWorld = 'world_1';
            if ($hasSave && $latestRecord) {
                $activeWorld = $latestRecord->world_id;
            }

            $activeMeta = $this->getWorldMetadata($activeWorld);
            $activeRecord = $slotRecords->where('world_id', $activeWorld)->first();

            $campaignCompleted = (bool) ($slotRecords->where('world_id', 'world_final')->first()?->campaign_completed ?? false);
            $endingSelected = $slotRecords->where('world_id', 'world_final')->first()?->ending_selected;
            $completionPercentage = $hasSave
                ? min(100, (int) round((count($completedWorlds) / 4) * 80 + ($campaignCompleted ? 20 : 0)))
                : 0;

            // Build per-world unlock states
            $worldsStatus = [];
            $unlocked = true;
            foreach ($worldOrder as $idx => $wKey) {
                $wRec = $slotRecords->where('world_id', $wKey)->first();
                $wMeta = $this->getWorldMetadata($wKey);
                $isDone = (bool) ($wRec?->is_completed ?? false);

                $worldsStatus[] = [
                    'world_id' => $wKey,
                    'title' => $wMeta['title'],
                    'era' => $wMeta['era'],
                    'unlocked' => $unlocked,
                    'is_completed' => $isDone,
                    'current_step' => $wRec?->current_step ?? 1,
                    'playtime_seconds' => $wRec?->playtime_seconds ?? 0,
                    'checkpoint' => $wRec?->checkpoint_id ?? $wMeta['default_checkpoint'],
                ];

                // Next world unlocks if current is completed (World 1 is always unlocked)
                $unlocked = $isDone;
            }

            $slots[] = [
                'slot_number' => $i,
                'has_save' => $hasSave,
                'active_world' => $activeWorld,
                'active_world_title' => $activeMeta['title'],
                'current_mission' => $activeRecord?->current_mission ?? $activeMeta['default_mission'],
                'current_checkpoint' => $activeRecord?->checkpoint_id ?? $activeMeta['default_checkpoint'],
                'total_playtime_seconds' => $totalPlaytime,
                'total_playtime_formatted' => sprintf('%dh %02dm', floor($totalPlaytime / 3600), floor(($totalPlaytime % 3600) / 60)),
                'completion_percentage' => $completionPercentage,
                'campaign_completed' => $campaignCompleted,
                'ending_selected' => $endingSelected,
                'last_saved_at' => $latestRecord?->updated_at?->toIso8601String(),
                'worlds' => $worldsStatus,
            ];
        }

        return response()->json([
            'status' => 'success',
            'slots' => $slots,
            'active_slot' => 1,
        ]);
    }

    /**
     * Copy a save slot to another target slot
     */
    public function copySaveSlot(Request $request, int $sourceSlot)
    {
        $user = $request->user();
        $targetSlot = (int) $request->input('target_slot');

        if ($sourceSlot < 1 || $sourceSlot > 3 || $targetSlot < 1 || $targetSlot > 3 || $sourceSlot === $targetSlot) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid source or destination save slot selection.',
            ], 422);
        }

        $sourceRecords = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $sourceSlot)
            ->get();

        if ($sourceRecords->isEmpty()) {
            return response()->json([
                'status' => 'error',
                'message' => "Source save slot {$sourceSlot} has no existing campaign records to duplicate.",
            ], 404);
        }

        DB::transaction(function () use ($user, $targetSlot, $sourceRecords) {
            $existingTargets = PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $targetSlot)
                ->lockForUpdate()
                ->get();

            foreach ($existingTargets as $targetRec) {
                \App\Services\ProgressionIntegrityService::captureSnapshot($targetRec, 'pre_copy', 'VALID');
            }

            // Delete existing destination slot records after capturing recovery snapshots
            PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $targetSlot)
                ->delete();

            // Duplicate each record cleanly
            foreach ($sourceRecords as $src) {
                $clone = $src->replicate();
                $clone->save_slot = $targetSlot;
                $clone->save_revision = 1;
                $clone->save();
            }
        });

        return response()->json([
            'status' => 'success',
            'message' => "Save slot {$sourceSlot} successfully cloned into slot {$targetSlot}.",
            'target_slot' => $targetSlot,
        ]);
    }

    /**
     * Reset / Delete a save slot (automatically preserves recovery snapshot before clearing)
     */
    public function deleteSaveSlot(Request $request, int $slot)
    {
        $user = $request->user();

        if ($slot < 1 || $slot > 3) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid save slot selection.',
            ], 422);
        }

        DB::transaction(function () use ($user, $slot) {
            $existing = PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->lockForUpdate()
                ->get();

            foreach ($existing as $rec) {
                \App\Services\ProgressionIntegrityService::captureSnapshot($rec, 'pre_delete', 'VALID');
            }

            PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->delete();

            GameSession::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->update(['completed' => true, 'ended_at' => now()]);
        });

        return response()->json([
            'status' => 'success',
            'message' => "Save slot {$slot} has been safely initialized (recovery snapshot preserved).",
            'slot_number' => $slot,
        ]);
    }

    /**
     * List verifiable recovery snapshots for a player save slot (1..4)
     */
    public function getSaveSnapshots(Request $request, int $slot)
    {
        if ($slot < 1 || $slot > 4) {
            return response()->json(['status' => 'error', 'message' => 'Invalid save slot.'], 422);
        }

        $user = $request->user();
        $snapshots = PlayerSaveSnapshot::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->orderByDesc('id')
            ->limit(15)
            ->get()
            ->map(function (PlayerSaveSnapshot $snap) {
                $payload = $snap->state_payload ?? [];
                return [
                    'id' => $snap->id,
                    'world_id' => $snap->world_id,
                    'save_slot' => $snap->save_slot,
                    'save_version' => $snap->save_version,
                    'save_revision' => $snap->save_revision,
                    'snapshot_reason' => $snap->snapshot_reason,
                    'status' => $snap->status,
                    'checksum_valid' => $snap->hasValidChecksum(),
                    'current_step' => $payload['current_step'] ?? 1,
                    'checkpoint_id' => $payload['checkpoint_id'] ?? null,
                    'playtime_seconds' => $payload['playtime_seconds'] ?? 0,
                    'created_at' => $snap->created_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'status' => 'success',
            'save_slot' => $slot,
            'snapshots' => $snapshots,
        ]);
    }

    /**
     * Recover a save slot from a verifiable recovery snapshot (IDOR & checksum protected)
     */
    public function restoreSaveSnapshot(Request $request, int $slot, int $snapshotId)
    {
        if ($slot < 1 || $slot > 4) {
            return response()->json(['status' => 'error', 'message' => 'Invalid save slot.'], 422);
        }

        $user = $request->user();
        $snapshot = PlayerSaveSnapshot::find($snapshotId);
        if (! $snapshot) {
            return response()->json(['status' => 'error', 'message' => 'Recovery snapshot not found.'], 404);
        }

        if ((int) $snapshot->user_id !== (int) $user->id || (int) $snapshot->save_slot !== $slot) {
            return response()->json(['status' => 'error', 'message' => 'Access restricted. Snapshot belongs to another slot or player.'], 403);
        }

        if (! $snapshot->hasValidChecksum() || ! is_array($snapshot->state_payload)) {
            $snapshot->status = 'QUARANTINED';
            $snapshot->save();
            return response()->json(['status' => 'error', 'message' => 'Recovery snapshot failed SHA-256 integrity verification and has been quarantined.'], 422);
        }

        $restoredProgress = DB::transaction(function () use ($user, $slot, $snapshot) {
            $current = PlayerProgress::where('user_id', $user->id)
                ->where('world_id', $snapshot->world_id)
                ->where('save_slot', $slot)
                ->lockForUpdate()
                ->first();

            if ($current) {
                \App\Services\ProgressionIntegrityService::captureSnapshot($current, 'pre_restore', 'VALID');
            } else {
                $current = new PlayerProgress([
                    'user_id' => $user->id,
                    'world_id' => $snapshot->world_id,
                    'save_slot' => $slot,
                ]);
            }

            $p = $snapshot->state_payload;
            $current->fill([
                'current_mission' => $p['current_mission'] ?? $current->current_mission ?? 'Awakening the Keystone',
                'current_step' => (int) ($p['current_step'] ?? 1),
                'completed_objectives' => is_array($p['completed_objectives'] ?? null) ? $p['completed_objectives'] : [],
                'inventory' => is_array($p['inventory'] ?? null) ? $p['inventory'] : [],
                'checkpoint_id' => $p['checkpoint_id'] ?? $current->checkpoint_id,
                'last_valid_checkpoint' => $p['last_valid_checkpoint'] ?? ($p['checkpoint_id'] ?? $current->last_valid_checkpoint),
                'checkpoint_position' => $p['checkpoint_position'] ?? $current->checkpoint_position,
                'is_completed' => (bool) ($p['is_completed'] ?? false),
                'ending_selected' => $p['ending_selected'] ?? null,
                'campaign_completed' => (bool) ($p['campaign_completed'] ?? false),
                'story_journal' => is_array($p['story_journal'] ?? null) ? $p['story_journal'] : [],
                'unlocked_abilities' => is_array($p['unlocked_abilities'] ?? null) ? $p['unlocked_abilities'] : ['time_pulse'],
                'combat_stats' => is_array($p['combat_stats'] ?? null) ? $p['combat_stats'] : [],
                'puzzle_states' => is_array($p['puzzle_states'] ?? null) ? $p['puzzle_states'] : [],
                'defeated_encounters' => is_array($p['defeated_encounters'] ?? null) ? $p['defeated_encounters'] : [],
                'active_chapter' => $p['active_chapter'] ?? $current->active_chapter,
                'story_flags' => is_array($p['story_flags'] ?? null) ? $p['story_flags'] : [],
                'unlocked_lore' => is_array($p['unlocked_lore'] ?? null) ? $p['unlocked_lore'] : [],
                'dialogue_state' => is_array($p['dialogue_state'] ?? null) ? $p['dialogue_state'] : [],
                'character_relationships' => is_array($p['character_relationships'] ?? null) ? $p['character_relationships'] : [],
                'playtime_seconds' => max(0, (int) ($p['playtime_seconds'] ?? 0)),
                'save_version' => (int) ($p['save_version'] ?? \App\Services\ProgressionIntegrityService::CURRENT_SAVE_VERSION),
                'save_revision' => (int) ($current->save_revision ?? 0) + 1,
            ]);
            $current->save();

            $snapshot->status = 'RESTORED';
            $snapshot->save();

            return $current;
        });

        \App\Services\TelemetryService::record('SAVE_RECOVERED', $user->id, $snapshot->world_id, $slot, [
            'snapshot_id' => $snapshot->id,
            'restored_step' => (int) $restoredProgress->current_step,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "Recovered {$snapshot->world_id} slot {$slot} from verified snapshot #{$snapshot->id}.",
            'save_slot' => $slot,
            'save_revision' => (int) $restoredProgress->save_revision,
            'progress' => $restoredProgress,
        ]);
    }

    /**
     * Session heartbeat & telemetry ping
     */
    public function sessionHeartbeat(Request $request)
    {
        $user = $request->user();
        $slot = (int) ($request->input('save_slot') ?? 1);
        $worldId = $request->input('world_id', 'world_1');
        $checkpoint = $request->input('checkpoint_id');
        $increment = (int) ($request->input('playtime_increment') ?? 0);
        $deviceInfo = $request->input('device_info');

        $session = GameSession::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->where('completed', false)
            ->latest()
            ->first();

        if (! $session) {
            $session = GameSession::create([
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
                'session_token' => Str::random(32),
                'started_at' => now(),
                'last_active_at' => now(),
                'duration_seconds' => 0,
                'current_checkpoint' => $checkpoint,
                'device_info' => $deviceInfo,
            ]);
        } else {
            $session->last_active_at = now();
            if ($checkpoint) {
                $session->current_checkpoint = $checkpoint;
            }
            if ($increment > 0) {
                $session->duration_seconds += $increment;
            }
            if ($deviceInfo) {
                $session->device_info = $deviceInfo;
            }
            $session->save();
        }

        if ($increment > 0) {
            PlayerProgress::where('user_id', $user->id)
                ->where('world_id', $worldId)
                ->where('save_slot', $slot)
                ->increment('playtime_seconds', $increment);
        }

        return response()->json([
            'status' => 'success',
            'server_time' => now()->toIso8601String(),
            'session_id' => $session->id,
        ]);
    }

    /**
     * Session crash / recovery discovery
     */
    public function recoverSession(Request $request)
    {
        $user = $request->user();

        // Check for latest session that was active recently and not cleanly ended
        $session = GameSession::where('user_id', $user->id)
            ->where('completed', false)
            ->whereNotNull('last_active_at')
            ->latest('last_active_at')
            ->first();

        if (! $session) {
            return response()->json([
                'status' => 'success',
                'has_recoverable_session' => false,
            ]);
        }

        $slot = $session->save_slot ?? 1;
        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('world_id', $session->world_id)
            ->where('save_slot', $slot)
            ->first();

        $meta = $this->getWorldMetadata($session->world_id);

        return response()->json([
            'status' => 'success',
            'has_recoverable_session' => true,
            'recovery' => [
                'session_id' => $session->id,
                'save_slot' => $slot,
                'world_id' => $session->world_id,
                'world_title' => $meta['title'],
                'current_mission' => $progress?->current_mission ?? $meta['default_mission'],
                'current_checkpoint' => $session->current_checkpoint ?? $progress?->checkpoint_id ?? $meta['default_checkpoint'],
                'current_step' => $progress?->current_step ?? 1,
                'playtime_seconds' => $progress?->playtime_seconds ?? $session->duration_seconds,
                'last_active_at' => $session->last_active_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Record combat encounter completion & award legitimate XP
     */
    public function recordEncounterCompletion(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'encounter_id' => 'required|string',
            'world_id' => 'required|string',
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'enemies_defeated' => 'sometimes|integer|min:1',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'];
        $encounterId = $validated['encounter_id'];

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->first();

        if (! $progress) {
            return response()->json(['status' => 'error', 'message' => 'Progress record not found.'], 404);
        }

        $defeated = $progress->defeated_encounters ?? [];
        $firstTime = !in_array($encounterId, $defeated);

        if ($firstTime) {
            $defeated[] = $encounterId;
            $progress->defeated_encounters = $defeated;

            $stats = $progress->combat_stats ?? ['enemies_defeated' => 0, 'encounters_cleared' => 0];
            $stats['encounters_cleared'] = ($stats['encounters_cleared'] ?? 0) + 1;
            $stats['enemies_defeated'] = ($stats['enemies_defeated'] ?? 0) + ($validated['enemies_defeated'] ?? 1);
            $progress->combat_stats = $stats;
            $progress->save();

            $xpAward = 150;
            $isBoss = str_contains($encounterId, 'boss') || str_contains($encounterId, 'chronarch') || str_contains($encounterId, 'warden');
            if ($isBoss) {
                $xpAward = 350;
            }
            \App\Services\LiveOpsService::recordVerifiedAction($user, 'KILL', min(10, max(1, (int) ($validated['enemies_defeated'] ?? 1))), $worldId);
            if ($isBoss) {
                \App\Services\LiveOpsService::recordVerifiedAction($user, 'DEFEAT_BOSS', 1, $worldId);
            }
            \App\Services\PlayerProgressionService::awardXp($user, $xpAward, "Combat Encounter Cleared: {$encounterId}");
            $newAchievements = \App\Services\AchievementService::syncForUser($user);

            return response()->json([
                'status' => 'success',
                'message' => "Encounter '{$encounterId}' neutralized.",
                'first_time' => true,
                'xp_awarded' => $xpAward,
                'new_level' => $user->level,
                'total_xp' => $user->xp,
                'new_achievements' => $newAchievements,
                'progress' => $progress,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => "Encounter '{$encounterId}' cleared (repeat).",
            'first_time' => false,
            'xp_awarded' => 0,
            'progress' => $progress,
        ]);
    }

    /**
     * Unlock Chrono Ability with server-side world progression gates
     */
    public function unlockAbility(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'ability_id' => 'required|string|in:time_pulse,temporal_slow,chrono_dash,time_freeze,temporal_reveal',
            'world_id' => 'required|string|in:world_1,world_2,world_3,world_final',
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $abilityId = $validated['ability_id'];
        $worldId = $validated['world_id'];

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('world_id', $worldId)
            ->where('save_slot', $slot)
            ->first();

        if (! $progress) {
            return response()->json(['status' => 'error', 'message' => 'Progress record not found.'], 404);
        }

        // Server-side progression gate validation
        $valid = true;
        $reason = '';
        if ($abilityId === 'chrono_dash' && $worldId === 'world_1' && $progress->current_step < 2) {
            $valid = false;
            $reason = 'Chrono Dash requires unlocking traversal in World 1.';
        } elseif ($abilityId === 'temporal_slow' && $worldId === 'world_2' && $progress->current_step < 2) {
            $valid = false;
            $reason = 'Temporal Slow requires recovering the communication relay in World 2.';
        } elseif ($abilityId === 'time_freeze' && $worldId === 'world_3' && $progress->current_step < 3) {
            $valid = false;
            $reason = 'Time Freeze requires acquiring Chrono Shards in World 3.';
        } elseif ($abilityId === 'temporal_reveal' && $worldId === 'world_final' && $progress->current_step < 2) {
            $valid = false;
            $reason = 'Temporal Reveal requires reaching the Zero Horizon matrix.';
        }

        if (! $valid) {
            return response()->json(['status' => 'error', 'message' => $reason], 422);
        }

        $abilities = $progress->unlocked_abilities ?? ['time_pulse'];
        if (!in_array($abilityId, $abilities)) {
            $abilities[] = $abilityId;
            $progress->unlocked_abilities = array_values(array_unique($abilities));
            $progress->save();

            \App\Services\PlayerProgressionService::awardXp($user, 100, "Chrono Ability Unlocked: {$abilityId}");
            $newAchievements = \App\Services\AchievementService::syncForUser($user);

            return response()->json([
                'status' => 'success',
                'message' => "Temporal ability '{$abilityId}' unlocked!",
                'unlocked_abilities' => $progress->unlocked_abilities,
                'new_achievements' => $newAchievements,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => "Ability '{$abilityId}' already unlocked.",
            'unlocked_abilities' => $progress->unlocked_abilities,
        ]);
    }
}
