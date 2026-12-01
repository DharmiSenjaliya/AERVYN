<?php

namespace App\Services;

use App\Models\GameSetting;
use App\Models\TelemetryEvent;
use Throwable;

/**
 * Minimum-Data Product Analytics & Error Telemetry Service
 * Never logs passwords, tokens, IPs, personal emails, or raw secrets.
 */
class TelemetryService
{
    public const ALLOWED_EVENTS = [
        'ACCOUNT_REGISTERED',
        'LOGIN',
        'GAME_STARTED',
        'GAME_RESUMED',
        'WORLD_STARTED',
        'WORLD_COMPLETED',
        'MISSION_STARTED',
        'MISSION_COMPLETED',
        'SIDE_MISSION_COMPLETED',
        'COLLECTIBLE_FOUND',
        'PUZZLE_COMPLETED',
        'BOSS_STARTED',
        'BOSS_DEFEATED',
        'ENDING_A_COMPLETED',
        'ENDING_B_COMPLETED',
        'GAME_SESSION_STARTED',
        'GAME_SESSION_ENDED',
        'SAVE_CREATED',
        'SAVE_FAILED',
        'SAVE_CONFLICT',
        'CLIENT_ERROR',
        'DEMO_STARTED',
        'DEMO_COMPLETED',
        'DEMO_TOUR_VIEWED',
        'PACKAGE_VIEWED',
        'BUYER_INQUIRY_CREATED',
    ];

    private const ALLOWED_META_KEYS = [
        'step',
        'mission_id',
        'side_mission_id',
        'collectible_id',
        'ending',
        'reason',
        'status_code',
        'category',
        'section',
        'package',
        'duration_ms',
        'revision',
        'server_revision',
        'context',
    ];

    public static function record(
        string $eventName,
        ?int $userId = null,
        ?string $worldId = null,
        ?int $saveSlot = null,
        array $metadata = []
    ): void {
        try {
            if (!in_array($eventName, self::ALLOWED_EVENTS, true)) {
                return;
            }

            if (GameSetting::get('feature_analytics', 'true') !== 'true') {
                return;
            }

            $cleanMeta = [];
            foreach ($metadata as $key => $val) {
                if (in_array((string) $key, self::ALLOWED_META_KEYS, true) && !is_array($val) && !is_object($val)) {
                    $cleanMeta[(string) $key] = is_string($val) ? mb_substr($val, 0, 140) : $val;
                }
            }

            TelemetryEvent::create([
                'event_name' => $eventName,
                'user_id' => $userId,
                'world_id' => $worldId ? mb_substr($worldId, 0, 32) : null,
                'save_slot' => $saveSlot,
                'metadata' => empty($cleanMeta) ? null : $cleanMeta,
                'created_at' => now(),
            ]);
        } catch (Throwable) {
            // Analytics must never interrupt live gameplay or API responses.
        }
    }
}
