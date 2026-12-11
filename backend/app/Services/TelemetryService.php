<?php

namespace App\Services;

use App\Models\ApplicationError;
use App\Models\GameSetting;
use App\Models\TelemetryEvent;
use Throwable;

/**
 * Centralized Minimum-Data Product Analytics & Safe Error Telemetry Service.
 * Never logs passwords, tokens, raw IPs, emails, payment secrets, or oversized payloads.
 * Strictly non-blocking: telemetry failures never interrupt live gameplay, saves, or API calls.
 */
class TelemetryService
{
    public const ESSENTIAL_EVENTS = [
        'ACCOUNT_REGISTERED',
        'LOGIN',
        'SAVE_CREATED',
        'SAVE_FAILED',
        'SAVE_CONFLICT',
        'SAVE_VALIDATION_REJECTED',
        'CLIENT_ERROR',
    ];

    public const ALLOWED_EVENTS = [
        // Legacy v1.1.0 event names (preserved for backward compatibility)
        'ACCOUNT_REGISTERED',
        'LOGIN',
        'GAME_RESUMED',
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
        // Standardized v1.1.2 Analytics Taxonomy
        'PLAYER_REGISTERED',
        'PLAYER_LOGIN',
        'PLAYER_LOGOUT',
        'SESSION_STARTED',
        'SESSION_ENDED',
        'GAME_STARTED',
        'GAME_CONTINUED',
        'WORLD_STARTED',
        'WORLD_COMPLETED',
        'MISSION_STARTED',
        'MISSION_COMPLETED',
        'MISSION_FAILED',
        'SIDE_MISSION_STARTED',
        'SIDE_MISSION_COMPLETED',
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
        'GAME_SAVED',
        'GAME_LOADED',
        'ACHIEVEMENT_UNLOCKED',
        'COLLECTIBLE_FOUND',
        'SECRET_DISCOVERED',
        'ENDING_A_COMPLETED',
        'ENDING_B_COMPLETED',
        'LIVE_EVENT_VIEWED',
        'LIVE_EVENT_JOINED',
        'LIVE_EVENT_COMPLETED',
        'CHALLENGE_STARTED',
        'CHALLENGE_COMPLETED',
        'REWARD_CLAIMED',
        'EVENT_SHOP_PURCHASED',
        'SOCIAL_FEATURE_USED',
        'FRIEND_ADDED',
        'CHALLENGE_CREATED',
        'BUYER_DEMO_STARTED',
        'BUYER_DEMO_COMPLETED',
        // v1.2 Content Expansion Telemetry Events
        'EXPANSION_ENTERED',
        'EXPANSION_WORLD_STARTED',
        'EXPANSION_MISSION_STARTED',
        'EXPANSION_MISSION_COMPLETED',
        'EXPANSION_PUZZLE_ATTEMPTED',
        'EXPANSION_PUZZLE_COMPLETED',
        'EXPANSION_PUZZLE_FAILED',
        'EXPANSION_BOSS_ATTEMPTED',
        'EXPANSION_BOSS_DEFEATED',
        'EXPANSION_COLLECTIBLE_FOUND',
        'EXPANSION_ACHIEVEMENT_UNLOCKED',
        'EXPANSION_DROPOFF',
        // Input Device & Controller Aggregated Telemetry (privacy-safe)
        'INPUT_DEVICE_ACTIVE',
        'CONTROLLER_CONNECTED',
        'CONTROLLER_CONNECTION_FAILED',
    ];

    private const ALLOWED_META_KEYS = [
        'module_key',
        'world_key',
        'chapter_key',
        'puzzle_key',
        'entity_key',
        'step',
        'mission_id',
        'side_mission_id',
        'collectible_id',
        'secret_id',
        'puzzle_id',
        'boss_id',
        'enemy_type',
        'achievement_id',
        'ending',
        'reason',
        'status_code',
        'category',
        'section',
        'package',
        'duration_ms',
        'completion_seconds',
        'attempt',
        'phase',
        'damage',
        'healed',
        'dodge_used',
        'ability',
        'hint_used',
        'revision',
        'server_revision',
        'context',
        'endpoint',
        'component',
        'score',
        'device_type',
        'layout_family',
    ];

    private const MAX_METADATA_BYTES = 2048;

    public static function record(
        string $eventName,
        ?int $userId = null,
        ?string $worldId = null,
        ?int $saveSlot = null,
        array $metadata = [],
        ?int $sessionId = null,
        ?string $missionId = null,
        ?int $eventId = null,
        ?string $userAgent = null
    ): bool {
        try {
            if (!in_array($eventName, self::ALLOWED_EVENTS, true)) {
                return false;
            }

            if (GameSetting::get('feature_analytics', 'true') !== 'true') {
                return false;
            }

            if ($userId !== null && !in_array($eventName, self::ESSENTIAL_EVENTS, true)) {
                $explicitConsent = \App\Models\PrivacyConsent::where('user_id', $userId)
                    ->where('category', 'optional_analytics')
                    ->latest('id')
                    ->first();
                if ($explicitConsent && !$explicitConsent->granted) {
                    return false;
                }
            }

            $cleanMeta = [];
            foreach ($metadata as $key => $val) {
                $k = (string) $key;
                if (in_array($k, self::ALLOWED_META_KEYS, true) && !is_array($val) && !is_object($val)) {
                    $cleanMeta[$k] = is_string($val) ? mb_substr($val, 0, 140) : $val;
                }
            }

            if (!empty($cleanMeta) && strlen(json_encode($cleanMeta)) > self::MAX_METADATA_BYTES) {
                $cleanMeta = ['truncated' => true];
            }

            $uaInfo = self::detectPlatformAndBrowser($userAgent ?? request()?->userAgent());

            TelemetryEvent::create([
                'event_name' => $eventName,
                'user_id' => $userId,
                'session_id' => $sessionId,
                'world_id' => $worldId ? mb_substr($worldId, 0, 32) : null,
                'mission_id' => $missionId ? mb_substr($missionId, 0, 64) : (isset($cleanMeta['mission_id']) ? mb_substr((string) $cleanMeta['mission_id'], 0, 64) : null),
                'event_id' => $eventId,
                'app_version' => (string) config('app.version', '1.1.2'),
                'platform_category' => $uaInfo['platform'],
                'browser_category' => $uaInfo['browser'],
                'save_slot' => $saveSlot,
                'metadata' => empty($cleanMeta) ? null : $cleanMeta,
                'occurred_at' => now('UTC'),
                'created_at' => now('UTC'),
            ]);

            return true;
        } catch (Throwable) {
            return false;
        }
    }

    /**
     * Record a sanitized application or API error without exposing stack traces or credentials.
     */
    public static function recordError(
        string $errorSource,
        string $errorType,
        string $messageSummary,
        ?string $endpoint = null,
        ?string $component = null,
        ?int $statusCode = null,
        ?int $userId = null,
        ?int $sessionId = null,
        ?string $userAgent = null,
        ?string $appVersion = null
    ): void {
        try {
            $uaInfo = self::detectPlatformAndBrowser($userAgent ?? request()?->userAgent());
            $safeSummary = PrivacyRedactionService::redactString($messageSummary);

            ApplicationError::create([
                'error_source' => mb_substr($errorSource, 0, 24),
                'error_type' => mb_substr($errorType, 0, 64),
                'endpoint' => $endpoint ? mb_substr($endpoint, 0, 160) : null,
                'component' => $component ? mb_substr($component, 0, 120) : null,
                'message_summary' => mb_substr($safeSummary, 0, 240),
                'status_code' => $statusCode,
                'browser_category' => $uaInfo['browser'],
                'platform_category' => $uaInfo['platform'],
                'app_version' => $appVersion ? mb_substr($appVersion, 0, 24) : (string) config('app.version', '1.1.2'),
                'user_id' => $userId,
                'session_id' => $sessionId,
                'is_resolved' => false,
                'occurred_at' => now('UTC'),
                'created_at' => now('UTC'),
            ]);
        } catch (Throwable) {
        }
    }

    public static function detectPlatformAndBrowser(?string $ua): array
    {
        if (!$ua) {
            return ['platform' => 'unknown', 'browser' => 'unknown'];
        }

        $lower = strtolower($ua);
        $platform = 'desktop';
        if (str_contains($lower, 'mobile') || str_contains($lower, 'android') || str_contains($lower, 'iphone')) {
            $platform = 'mobile';
        } elseif (str_contains($lower, 'ipad') || str_contains($lower, 'tablet')) {
            $platform = 'tablet';
        }

        $browser = 'Other';
        if (str_contains($lower, 'edg/')) {
            $browser = 'Edge';
        } elseif (str_contains($lower, 'chrome/') && !str_contains($lower, 'edg/')) {
            $browser = 'Chrome';
        } elseif (str_contains($lower, 'firefox/')) {
            $browser = 'Firefox';
        } elseif (str_contains($lower, 'safari/') && !str_contains($lower, 'chrome/')) {
            $browser = 'Safari';
        }

        return ['platform' => $platform, 'browser' => $browser];
    }
}
