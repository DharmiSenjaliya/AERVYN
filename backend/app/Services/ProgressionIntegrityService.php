<?php

namespace App\Services;

use App\Models\PlayerProgress;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Server-Authoritative Progression & Save Integrity Service.
 * Validates legal state bounds, inventory sanitization, and blocks client-forged XP/currency fields.
 */
class ProgressionIntegrityService
{
    public const MAX_INVENTORY_ITEMS = 60;

    /**
     * Detect & reject direct tampering attempts where clients inject server-owned progression fields.
     */
    public static function validateSavePayloadIntegrity(
        Request $request,
        User $user,
        string $worldId,
        int $slot,
        array $validated,
        ?PlayerProgress $existing
    ): void {
        foreach (['xp', 'level', 'chrono_tokens', 'role', 'is_admin', 'is_banned'] as $forbiddenField) {
            if ($request->has($forbiddenField)) {
                abort(422, 'Client progression values cannot override server authority.');
            }
        }

        if (!empty($validated['campaign_completed']) && $worldId !== 'world_final') {
            abort(422, 'Campaign completion cannot be recorded outside the Final Chapter.');
        }

        if (isset($validated['ending_selected']) && $worldId !== 'world_final') {
            abort(422, 'Ending selection is restricted to the Final Chapter.');
        }

        if (isset($validated['current_step'])) {
            $maxSteps = match ($worldId) {
                'world_1' => 9,
                'world_2' => 8,
                'world_3' => 8,
                'world_final' => 6,
                default => 10,
            };
            if ((int) $validated['current_step'] > $maxSteps) {
                abort(422, "Mission step exceeds valid progression bounds for {$worldId}.");
            }
        }
    }

    /**
     * Normalize and sanitize save inventory entries, blocking negative counts and bloat.
     */
    public static function sanitizeInventory(array $items): array
    {
        if (count($items) > self::MAX_INVENTORY_ITEMS) {
            abort(422, 'Inventory exceeds maximum carry capacity.');
        }

        $clean = [];
        foreach ($items as $item) {
            if (is_string($item)) {
                $cleanStr = mb_substr(trim(strip_tags($item)), 0, 80);
                if ($cleanStr !== '') {
                    $clean[] = $cleanStr;
                }
                continue;
            }

            if (is_array($item)) {
                if (isset($item['quantity']) && (!is_numeric($item['quantity']) || (int) $item['quantity'] < 1 || (int) $item['quantity'] > 99)) {
                    abort(422, 'Invalid inventory item quantity.');
                }

                $entry = [
                    'id' => mb_substr(trim(strip_tags((string) ($item['id'] ?? 'item'))), 0, 64),
                    'name' => mb_substr(trim(strip_tags((string) ($item['name'] ?? 'Artifact'))), 0, 100),
                ];

                if (isset($item['type'])) {
                    $entry['type'] = mb_substr(trim(strip_tags((string) $item['type'])), 0, 40);
                }
                if (isset($item['quantity'])) {
                    $entry['quantity'] = (int) $item['quantity'];
                }
                if (isset($item['collected_at'])) {
                    $entry['collected_at'] = mb_substr(trim(strip_tags((string) $item['collected_at'])), 0, 40);
                }

                $clean[] = $entry;
            }
        }

        return $clean;
    }
}
