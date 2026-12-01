<?php

namespace App\Http\Controllers;

use App\Services\TelemetryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    private const CLIENT_ALLOWED_EVENTS = [
        'GAME_STARTED',
        'GAME_RESUMED',
        'WORLD_STARTED',
        'MISSION_STARTED',
        'MISSION_COMPLETED',
        'PUZZLE_COMPLETED',
        'BOSS_STARTED',
        'BOSS_DEFEATED',
        'GAME_SESSION_ENDED',
        'SAVE_FAILED',
        'CLIENT_ERROR',
        'DEMO_STARTED',
        'DEMO_COMPLETED',
        'DEMO_TOUR_VIEWED',
        'PACKAGE_VIEWED',
    ];

    public function record(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_name' => 'required|string|in:' . implode(',', self::CLIENT_ALLOWED_EVENTS),
            'world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'save_slot' => 'nullable|integer|min:1|max:4',
            'metadata' => 'nullable|array',
        ]);

        TelemetryService::record(
            $validated['event_name'],
            $request->user('sanctum')?->id,
            $validated['world_id'] ?? null,
            $validated['save_slot'] ?? null,
            $validated['metadata'] ?? []
        );

        return response()->json([
            'success' => true,
            'recorded' => true,
        ], 202);
    }
}
