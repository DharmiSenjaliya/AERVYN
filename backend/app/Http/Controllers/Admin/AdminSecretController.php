<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Secret;
use App\Models\PlayerSecret;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminSecretController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Secret::query();

        if ($worldId = $request->input('world_id')) {
            $query->where('world_id', $worldId);
        }

        $secrets = $query->get()->map(function ($s) {
            $discoveriesCount = PlayerSecret::where('secret_id', $s->id)->count();

            return [
                'id' => $s->id,
                'world_id' => $s->world_id,
                'title' => $s->title,
                'description' => $s->description,
                'discovery_type' => $s->discovery_type,
                'hint' => $s->hint,
                'xp_reward' => $s->xp_reward,
                'rewards' => $s->rewards,
                'is_active' => $s->is_active,
                'discoveries_count' => $discoveriesCount,
                'updated_at' => $s->updated_at,
            ];
        });

        return response()->json([
            'success' => true,
            'secrets' => $secrets,
        ]);
    }

    public function show(string $id): JsonResponse
    {
        $secret = Secret::findOrFail($id);

        return response()->json([
            'success' => true,
            'secret' => $secret,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|string|unique:secrets,id',
            'world_id' => 'required|string',
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'discovery_type' => 'required|string',
            'hint' => 'nullable|string',
            'coordinates' => 'nullable|array',
            'xp_reward' => 'integer|min:0',
            'rewards' => 'nullable|array',
            'is_active' => 'boolean',
        ]);

        $secret = Secret::create($validated);

        return response()->json([
            'success' => true,
            'message' => "Secret '{$secret->title}' created.",
            'secret' => $secret,
        ], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $secret = Secret::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'discovery_type' => 'sometimes|string',
            'hint' => 'nullable|string',
            'coordinates' => 'nullable|array',
            'xp_reward' => 'sometimes|integer|min:0',
            'rewards' => 'nullable|array',
            'is_active' => 'sometimes|boolean',
        ]);

        $secret->update($validated);

        return response()->json([
            'success' => true,
            'message' => "Secret '{$secret->title}' updated.",
            'secret' => $secret,
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $secret = Secret::findOrFail($id);
        $secret->delete();

        return response()->json([
            'success' => true,
            'message' => 'Secret removed.',
        ]);
    }
}
