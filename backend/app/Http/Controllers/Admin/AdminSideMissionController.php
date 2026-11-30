<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SideMission;
use App\Models\PlayerSideMission;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminSideMissionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = SideMission::query();

        if ($worldId = $request->input('world_id')) {
            $query->where('world_id', $worldId);
        }

        if ($type = $request->input('type')) {
            $query->where('type', $type);
        }

        $missions = $query->orderBy('sort_order')->get()->map(function ($m) {
            $completionsCount = PlayerSideMission::where('side_mission_id', $m->id)
                ->where('status', 'completed')
                ->count();

            return [
                'id' => $m->id,
                'world_id' => $m->world_id,
                'title' => $m->title,
                'description' => $m->description,
                'type' => $m->type,
                'npc_source' => $m->npc_source,
                'xp_reward' => $m->xp_reward,
                'rewards' => $m->rewards,
                'is_replayable' => $m->is_replayable,
                'is_active' => $m->is_active,
                'completions_count' => $completionsCount,
                'updated_at' => $m->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'side_missions' => $missions,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $mission = SideMission::findOrFail($id);

        return response()->json([
            'success' => true,
            'side_mission' => $mission,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|string|unique:side_missions,id',
            'world_id' => 'required|string',
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'type' => 'required|string',
            'npc_source' => 'nullable|string',
            'objectives' => 'nullable|array',
            'prerequisites' => 'nullable|array',
            'story_flags' => 'nullable|array',
            'xp_reward' => 'integer|min:0',
            'rewards' => 'nullable|array',
            'is_replayable' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $mission = SideMission::create($validated);

        return response()->json([
            'success' => true,
            'message' => "Side mission '{$mission->title}' created.",
            'side_mission' => $mission,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $mission = SideMission::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'type' => 'sometimes|string',
            'npc_source' => 'nullable|string',
            'objectives' => 'nullable|array',
            'prerequisites' => 'nullable|array',
            'story_flags' => 'nullable|array',
            'xp_reward' => 'sometimes|integer|min:0',
            'rewards' => 'nullable|array',
            'is_replayable' => 'sometimes|boolean',
            'is_active' => 'sometimes|boolean',
            'sort_order' => 'sometimes|integer',
        ]);

        $mission->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Side mission '{$mission->title}' updated.",
            'side_mission' => $mission,
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $mission = SideMission::findOrFail($id);
        $mission->delete();

        return response()->json([
            'success' => true,
            'message' => 'Side mission removed.',
        ]);
    }
}
