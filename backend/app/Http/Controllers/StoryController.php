<?php

namespace App\Http\Controllers;

use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\AchievementService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class StoryController extends Controller
{
    /**
     * Get active story state (chapter, flags, lore, relationships, dialogue)
     */
    public function getState(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->query('save_slot') ?? $request->query('slot') ?? 1);
        if ($slot < 1 || $slot > 3) {
            $slot = 1;
        }

        $worldId = $request->query('world_id') ?? $request->query('world') ?? 'world_1';

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('world_id', $worldId)
            ->first();

        // If no progress for this specific world, try any world in this slot
        if (!$progress) {
            $progress = PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->first();
        }

        $defaultLore = [
            'prologue_origin',
            'lore_ancient_kingdom',
            'artifact_keystone',
            'artifact_energy_fragments',
            'char_traveler',
            'char_archivist'
        ];

        if (!$progress) {
            return response()->json([
                'status' => 'success',
                'save_slot' => $slot,
                'active_chapter' => 'PROLOGUE',
                'story_flags' => [],
                'completed_dialogues' => [],
                'unlocked_lore' => $defaultLore,
                'character_relationships' => [
                    'archivist_eloria' => 0,
                    'survivor_kael' => 0,
                    'witness_orion' => 0,
                    'the_chronarch' => 0,
                    'chronologist_aethel' => 0,
                ],
                'dialogue_state' => [],
            ]);
        }

        $unlockedLore = $progress->unlocked_lore ?? $defaultLore;
        $completedDialogues = $progress->dialogue_state['completed_dialogues'] ?? [];

        return response()->json([
            'status' => 'success',
            'save_slot' => $slot,
            'active_chapter' => $progress->active_chapter ?? 'PROLOGUE',
            'story_flags' => $progress->story_flags ?? [],
            'completed_dialogues' => $completedDialogues,
            'unlocked_lore' => array_values(array_unique(array_merge($defaultLore, $unlockedLore))),
            'character_relationships' => $progress->character_relationships ?? [
                'archivist_eloria' => 0,
                'survivor_kael' => 0,
                'witness_orion' => 0,
                'the_chronarch' => 0,
                'chronologist_aethel' => 0,
            ],
            'dialogue_state' => $progress->dialogue_state ?? [],
        ]);
    }

    /**
     * Save full story state snapshot (active_chapter, flags, lore, relationships)
     */
    public function saveState(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'save_slot' => 'sometimes|integer|min:1|max:3',
            'world_id' => 'sometimes|string',
            'active_chapter' => 'sometimes|string',
            'story_flags' => 'sometimes|array',
            'unlocked_lore' => 'sometimes|array',
            'dialogue_state' => 'sometimes|array',
            'character_relationships' => 'sometimes|array',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'] ?? 'world_1';

        $progress = PlayerProgress::firstOrCreate(
            [
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
            ],
            [
                'current_mission' => 'Awakening the Keystone',
                'current_step' => 1,
                'active_chapter' => 'PROLOGUE',
                'story_flags' => [],
                'unlocked_lore' => [
                    'prologue_origin',
                    'lore_ancient_kingdom',
                    'artifact_keystone',
                    'artifact_energy_fragments',
                    'char_traveler',
                    'char_archivist'
                ],
                'dialogue_state' => [],
                'character_relationships' => [],
                'playtime_seconds' => 0,
            ]
        );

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
            $existingRels = $progress->character_relationships ?? [];
            $progress->character_relationships = array_merge($existingRels, $validated['character_relationships']);
        }

        if (isset($validated['dialogue_state'])) {
            $existingDiag = $progress->dialogue_state ?? [];
            $progress->dialogue_state = array_merge($existingDiag, $validated['dialogue_state']);
        }

        $progress->save();

        AchievementService::syncForUser($user);

        return response()->json([
            'status' => 'success',
            'message' => 'Story state saved successfully.',
            'active_chapter' => $progress->active_chapter,
            'story_flags' => $progress->story_flags,
            'unlocked_lore' => $progress->unlocked_lore,
            'character_relationships' => $progress->character_relationships,
            'dialogue_state' => $progress->dialogue_state,
        ]);
    }

    /**
     * Record a branching dialogue choice, flag reward, and character rapport
     */
    public function recordDialogueChoice(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'save_slot' => 'sometimes|integer|min:1|max:3',
            'world_id' => 'sometimes|string',
            'dialogue_id' => 'required|string',
            'choice_id' => 'required|string',
            'flag_awarded' => 'nullable|string',
            'npc_id' => 'nullable|string',
            'rapport_delta' => 'sometimes|integer',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'] ?? 'world_1';

        $progress = PlayerProgress::firstOrCreate(
            [
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
            ],
            [
                'current_mission' => 'Awakening the Keystone',
                'current_step' => 1,
                'active_chapter' => 'PROLOGUE',
                'story_flags' => [],
                'unlocked_lore' => [],
                'dialogue_state' => [],
                'character_relationships' => [],
                'playtime_seconds' => 0,
            ]
        );

        // Update dialogue state history
        $diagState = $progress->dialogue_state ?? [];
        $completed = $diagState['completed_dialogues'] ?? [];
        if (!in_array($validated['dialogue_id'], $completed)) {
            $completed[] = $validated['dialogue_id'];
        }
        $diagState['completed_dialogues'] = $completed;

        $choices = $diagState['choices'] ?? [];
        $choices[$validated['dialogue_id']] = $validated['choice_id'];
        $diagState['choices'] = $choices;
        $progress->dialogue_state = $diagState;

        // Award story flag if specified
        if (!empty($validated['flag_awarded'])) {
            $existingFlags = $progress->story_flags ?? [];
            if (!in_array($validated['flag_awarded'], $existingFlags)) {
                $existingFlags[] = $validated['flag_awarded'];
                $progress->story_flags = $existingFlags;
            }
        }

        // Update NPC rapport
        if (!empty($validated['npc_id'])) {
            $delta = $validated['rapport_delta'] ?? 1;
            $rels = $progress->character_relationships ?? [];
            $rels[$validated['npc_id']] = ($rels[$validated['npc_id']] ?? 0) + $delta;
            $progress->character_relationships = $rels;
        }

        $progress->save();

        return response()->json([
            'status' => 'success',
            'dialogue_id' => $validated['dialogue_id'],
            'choice_id' => $validated['choice_id'],
            'flag_awarded' => $validated['flag_awarded'] ?? null,
            'character_relationships' => $progress->character_relationships,
            'completed_dialogues' => $progress->dialogue_state['completed_dialogues'] ?? [],
        ]);
    }

    /**
     * Unlock a Lore Codex entry and check for narrative achievements
     */
    public function unlockLore(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'save_slot' => 'sometimes|integer|min:1|max:3',
            'world_id' => 'sometimes|string',
            'lore_id' => 'required|string',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'] ?? 'world_1';

        $progress = PlayerProgress::firstOrCreate(
            [
                'user_id' => $user->id,
                'world_id' => $worldId,
                'save_slot' => $slot,
            ],
            [
                'current_mission' => 'Awakening the Keystone',
                'current_step' => 1,
                'active_chapter' => 'PROLOGUE',
                'story_flags' => [],
                'unlocked_lore' => [],
                'dialogue_state' => [],
                'character_relationships' => [],
                'playtime_seconds' => 0,
            ]
        );

        $existingLore = $progress->unlocked_lore ?? [];
        $isNew = false;
        if (!in_array($validated['lore_id'], $existingLore)) {
            $existingLore[] = $validated['lore_id'];
            $progress->unlocked_lore = array_values($existingLore);
            $isNew = true;
            $progress->save();
        }

        AchievementService::syncForUser($user);

        return response()->json([
            'status' => 'success',
            'lore_id' => $validated['lore_id'],
            'is_new' => $isNew,
            'unlocked_lore' => $progress->unlocked_lore,
            'total_unlocked' => count($progress->unlocked_lore),
        ]);
    }
}
