<?php

namespace App\Http\Controllers;

use App\Services\TelemetryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    private const CLIENT_ALLOWED_EVENTS = [
        'PLAYER_LOGOUT',
        'GAME_STARTED',
        'GAME_CONTINUED',
        'GAME_RESUMED',
        'WORLD_STARTED',
        'MISSION_STARTED',
        'MISSION_COMPLETED',
        'MISSION_FAILED',
        'PUZZLE_STARTED',
        'PUZZLE_COMPLETED',
        'PUZZLE_FAILED',
        'COMBAT_STARTED',
        'ENEMY_DEFEATED',
        'PLAYER_DEATH',
        'BOSS_STARTED',
        'BOSS_PHASE_1',
        'BOSS_PHASE_2',
        'BOSS_PHASE_3',
        'BOSS_DEFEATED',
        'BOSS_RETRY',
        'CHECKPOINT_REACHED',
        'GAME_LOADED',
        'GAME_SESSION_ENDED',
        'SESSION_ENDED',
        'SAVE_FAILED',
        'CLIENT_ERROR',
        'LIVE_EVENT_VIEWED',
        'DEMO_STARTED',
        'DEMO_COMPLETED',
        'DEMO_TOUR_VIEWED',
        'PACKAGE_VIEWED',
        'BUYER_DEMO_STARTED',
        'BUYER_DEMO_COMPLETED',
        'INPUT_DEVICE_ACTIVE',
        'CONTROLLER_CONNECTED',
        'CONTROLLER_CONNECTION_FAILED',
    ];

    public function record(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_name' => 'required|string|in:' . implode(',', self::CLIENT_ALLOWED_EVENTS),
            'world_id' => 'nullable|string|in:world_1,world_2,world_3,world_final',
            'mission_id' => 'nullable|string|max:64',
            'session_id' => 'nullable|integer|min:1',
            'event_id' => 'nullable|integer|min:1',
            'save_slot' => 'nullable|integer|min:1|max:4',
            'metadata' => 'nullable|array|max:16',
        ]);

        if (!empty($validated['metadata']) && strlen(json_encode($validated['metadata'])) > 4096) {
            return response()->json([
                'success' => false,
                'message' => 'Analytics metadata payload exceeds safe size limit.',
            ], 422);
        }

        TelemetryService::record(
            $validated['event_name'],
            $request->user('sanctum')?->id,
            $validated['world_id'] ?? null,
            $validated['save_slot'] ?? null,
            $validated['metadata'] ?? [],
            $validated['session_id'] ?? null,
            $validated['mission_id'] ?? null,
            $validated['event_id'] ?? null,
            $request->userAgent()
        );

        return response()->json([
            'success' => true,
            'recorded' => true,
        ], 202);
    }

    /**
     * Record a privacy-safe frontend error summary (zero stack traces / zero secrets).
     */
    public function recordClientError(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'error_type' => 'required|string|max:64',
            'component' => 'nullable|string|max:120',
            'endpoint' => 'nullable|string|max:160',
            'status_code' => 'nullable|integer|min:100|max:599',
            'message_summary' => 'required|string|max:240',
            'session_id' => 'nullable|integer|min:1',
        ]);

        TelemetryService::recordError(
            'frontend',
            $validated['error_type'],
            $validated['message_summary'],
            $validated['endpoint'] ?? null,
            $validated['component'] ?? null,
            $validated['status_code'] ?? null,
            $request->user('sanctum')?->id,
            $validated['session_id'] ?? null,
            $request->userAgent()
        );

        return response()->json(['success' => true], 202);
    }
}
