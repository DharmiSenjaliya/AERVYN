<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ChallengeDefinition;
use App\Models\PlayerChallenge;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminChallengeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ChallengeDefinition::query();

        if ($worldId = $request->input('world_id')) {
            $query->where('world_id', $worldId);
        }

        $challenges = $query->get()->map(function ($ch) {
            $completedCount = PlayerChallenge::where('challenge_id', $ch->id)->where('completed', true)->count();
            $attemptsTotal = PlayerChallenge::where('challenge_id', $ch->id)->sum('attempts_count');

            return [
                'id' => $ch->id,
                'world_id' => $ch->world_id,
                'challenge_type' => $ch->challenge_type,
                'title' => $ch->title,
                'description' => $ch->description,
                'target_metric' => $ch->target_metric,
                'xp_reward' => $ch->xp_reward,
                'rewards' => $ch->rewards,
                'is_active' => $ch->is_active,
                'completions_count' => $completedCount,
                'attempts_total' => (int) $attemptsTotal,
                'updated_at' => $ch->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'challenges' => $challenges,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $challenge = ChallengeDefinition::findOrFail($id);

        return response()->json([
            'success' => true,
            'challenge' => $challenge,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|string|unique:challenge_definitions,id',
            'world_id' => 'required|string',
            'challenge_type' => 'required|string',
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'target_metric' => 'integer|min:0',
            'xp_reward' => 'integer|min:0',
            'rewards' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        $challenge = ChallengeDefinition::create($validated);

        return response()->json([
            'success' => true,
            'message' => "Challenge '{$challenge->title}' created.",
            'challenge' => $challenge,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $challenge = ChallengeDefinition::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'challenge_type' => 'sometimes|string',
            'target_metric' => 'sometimes|integer|min:0',
            'xp_reward' => 'sometimes|integer|min:0',
            'rewards' => 'nullable|array',
            'is_active' => 'sometimes|boolean',
        ]);

        $challenge->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Challenge '{$challenge->title}' updated.",
            'challenge' => $challenge,
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $challenge = ChallengeDefinition::findOrFail($id);
        $challenge->delete();

        return response()->json([
            'success' => true,
            'message' => 'Challenge removed.',
        ]);
    }
}
