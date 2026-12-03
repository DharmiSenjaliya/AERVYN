<?php

namespace App\Http\Controllers;

use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\AchievementService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class StoryController extends Controller
{
    private const RESERVED_FINALE_FLAGS = [
        'ending_a_achieved',
        'ending_b_achieved',
        'chose_ending_a',
        'chose_ending_b',
    ];

    /**
     * Get active story state (chapter, flags, lore, relationships, dialogue)
     */
    public function getState(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->query('save_slot') ?? $request->query('slot') ?? 1);
        if ($slot < 1 || $slot > 4) {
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
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'world_id' => 'sometimes|string|max:40',
            'active_chapter' => 'sometimes|string|max:64',
            'story_flags' => 'sometimes|array|max:120',
            'story_flags.*' => 'string|max:80',
            'unlocked_lore' => 'sometimes|array|max:120',
            'unlocked_lore.*' => 'string|max:80',
            'dialogue_state' => 'sometimes|array',
            'character_relationships' => 'sometimes|array|max:40',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'] ?? 'world_1';

        if (!empty($validated['story_flags'])) {
            $this->assertSafeStoryFlags($validated['story_flags'], $worldId);
        }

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
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'world_id' => 'sometimes|string|max:40',
            'dialogue_id' => 'required|string|max:80',
            'choice_id' => 'required|string|max:80',
            'flag_awarded' => 'nullable|string|max:80',
            'npc_id' => 'nullable|string|max:80',
            'rapport_delta' => 'sometimes|integer|min:-10|max:10',
        ]);

        $slot = (int) ($validated['save_slot'] ?? 1);
        $worldId = $validated['world_id'] ?? 'world_1';

        if (!empty($validated['flag_awarded'])) {
            $this->assertSafeStoryFlags([$validated['flag_awarded']], $worldId);
        }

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
            'save_slot' => 'sometimes|integer|min:1|max:4',
            'world_id' => 'sometimes|string|max:40',
            'lore_id' => 'required|string|max:80',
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

    /**
     * Prevent forged ending flags outside world_final and block disallowed active script tags.
     */
    private function assertSafeStoryFlags(array $flags, string $worldId): void
    {
        foreach ($flags as $flag) {
            if (!is_string($flag)) {
                abort(422, 'Invalid story flag format.');
            }
            $clean = trim(strip_tags($flag));
            if ($clean === '' || $clean !== $flag || strlen($flag) > 80) {
                abort(422, 'Story flag contains disallowed characters or exceeds max length.');
            }
            if ($worldId !== 'world_final' && in_array($clean, self::RESERVED_FINALE_FLAGS, true)) {
                abort(422, 'Campaign ending flags cannot be awarded outside the Final Chapter.');
            }
        }
    }
}
