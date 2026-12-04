<?php

namespace App\Services;

use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Server-Authoritative Progression, Save Versioning & Save Recovery Integrity Service.
 * Validates legal state bounds, inventory/coordinate sanitization, blocks forged progression fields,
 * and captures verifiable SHA-256 recovery snapshots before destructive or mutating save operations.
 */
class ProgressionIntegrityService
{
    public const MAX_INVENTORY_ITEMS = 60;
    public const MAX_ARRAY_FLAGS = 250;
    public const CURRENT_SAVE_VERSION = 1;

    /**
     * Detect & reject tampered or malformed save payloads so existing valid saves are never overwritten.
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
                self::recordRejectedSave($user->id, $worldId, $slot, "FORBIDDEN_FIELD:{$forbiddenField}");
                abort(422, 'Client progression values cannot override server authority.');
            }
        }

        if (!empty($validated['campaign_completed']) && $worldId !== 'world_final') {
            self::recordRejectedSave($user->id, $worldId, $slot, 'CAMPAIGN_COMPLETED_WRONG_WORLD');
            abort(422, 'Campaign completion cannot be recorded outside the Final Chapter.');
        }

        if (isset($validated['ending_selected']) && $worldId !== 'world_final') {
            self::recordRejectedSave($user->id, $worldId, $slot, 'ENDING_WRONG_WORLD');
            abort(422, 'Ending selection is restricted to the Final Chapter.');
        }

        if (isset($validated['current_step'])) {
            $maxSteps = match ($worldId) {
                'world_1' => 10,
                'world_2' => 8,
                'world_3' => 8,
                'world_final' => 6,
                default => 10,
            };
            if ((int) $validated['current_step'] < 1 || (int) $validated['current_step'] > $maxSteps) {
                self::recordRejectedSave($user->id, $worldId, $slot, 'INVALID_STEP_RANGE');
                abort(422, "Mission step exceeds valid progression bounds for {$worldId}.");
            }
        }

        if (isset($validated['checkpoint_position']) && is_array($validated['checkpoint_position'])) {
            foreach (['x', 'y', 'z'] as $axis) {
                if (array_key_exists($axis, $validated['checkpoint_position'])) {
                    $val = $validated['checkpoint_position'][$axis];
                    if (!is_numeric($val) || !is_finite((float) $val) || abs((float) $val) > 50000) {
                        self::recordRejectedSave($user->id, $worldId, $slot, "INVALID_COORDINATE:{$axis}");
                        abort(422, 'Malformed checkpoint coordinate state rejected.');
                    }
                }
            }
        }

        if (isset($validated['combat_stats']) && is_array($validated['combat_stats'])) {
            foreach ($validated['combat_stats'] as $k => $val) {
                if (is_numeric($val) && ((float) $val < 0 || !is_finite((float) $val))) {
                    self::recordRejectedSave($user->id, $worldId, $slot, "INVALID_COMBAT_STAT:{$k}");
                    abort(422, 'Impossible negative combat metric rejected.');
                }
            }
        }

        foreach (['story_flags', 'unlocked_lore', 'completed_objectives', 'story_journal', 'unlocked_abilities', 'defeated_encounters'] as $listKey) {
            if (isset($validated[$listKey]) && is_array($validated[$listKey])) {
                if (count($validated[$listKey]) > self::MAX_ARRAY_FLAGS) {
                    self::recordRejectedSave($user->id, $worldId, $slot, "LIST_LIMIT_EXCEEDED:{$listKey}");
                    abort(422, "Save payload list '{$listKey}' exceeds maximum safe size.");
                }
                foreach ($validated[$listKey] as $entry) {
                    if (!is_string($entry) || mb_strlen($entry) > 120) {
                        self::recordRejectedSave($user->id, $worldId, $slot, "MALFORMED_ENTRY:{$listKey}");
                        abort(422, "Malformed non-string or oversized entry in '{$listKey}'.");
                    }
                }
            }
        }
    }

    /**
     * Normalize legacy save versions cleanly without discarding player state.
     */
    public static function upgradeSaveVersionIfNeeded(PlayerProgress $progress): void
    {
        $dirty = false;
        if (empty($progress->save_version) || (int) $progress->save_version < self::CURRENT_SAVE_VERSION) {
            $progress->save_version = self::CURRENT_SAVE_VERSION;
            $dirty = true;
        }
        if (empty($progress->last_valid_checkpoint) && !empty($progress->checkpoint_id)) {
            $progress->last_valid_checkpoint = $progress->checkpoint_id;
            $dirty = true;
        }
        if ($dirty && $progress->exists) {
            $progress->save();
        }
    }

    /**
     * Capture verifiable JSON snapshot before mutating, resetting, copying, or deleting an active save.
     */
    public static function captureSnapshot(
        PlayerProgress $progress,
        string $reason = 'auto_pre_save',
        string $status = 'VALID'
    ): ?PlayerSaveSnapshot {
        if (! $progress->exists || ! $progress->user_id) {
            return null;
        }

        $payload = [
            'current_mission' => $progress->current_mission,
            'current_step' => (int) ($progress->current_step ?? 1),
            'completed_objectives' => $progress->completed_objectives ?? [],
            'inventory' => $progress->inventory ?? [],
            'checkpoint_id' => $progress->checkpoint_id,
            'last_valid_checkpoint' => $progress->last_valid_checkpoint ?? $progress->checkpoint_id,
            'checkpoint_position' => $progress->checkpoint_position,
            'is_completed' => (bool) $progress->is_completed,
            'ending_selected' => $progress->ending_selected,
            'campaign_completed' => (bool) $progress->campaign_completed,
            'story_journal' => $progress->story_journal ?? [],
            'unlocked_abilities' => $progress->unlocked_abilities ?? [],
            'combat_stats' => $progress->combat_stats ?? [],
            'puzzle_states' => $progress->puzzle_states ?? [],
            'defeated_encounters' => $progress->defeated_encounters ?? [],
            'active_chapter' => $progress->active_chapter,
            'story_flags' => $progress->story_flags ?? [],
            'unlocked_lore' => $progress->unlocked_lore ?? [],
            'dialogue_state' => $progress->dialogue_state ?? [],
            'character_relationships' => $progress->character_relationships ?? [],
            'playtime_seconds' => (int) ($progress->playtime_seconds ?? 0),
            'save_version' => (int) ($progress->save_version ?? self::CURRENT_SAVE_VERSION),
        ];

        $snapshot = PlayerSaveSnapshot::create([
            'user_id' => $progress->user_id,
            'world_id' => $progress->world_id,
            'save_slot' => (int) ($progress->save_slot ?? 1),
            'save_version' => (int) ($progress->save_version ?? self::CURRENT_SAVE_VERSION),
            'save_revision' => (int) ($progress->save_revision ?? 1),
            'snapshot_reason' => mb_substr($reason, 0, 40),
            'status' => $status,
            'state_payload' => $payload,
            'checksum_sha256' => PlayerSaveSnapshot::computeChecksum($payload),
            'created_at' => now(),
        ]);

        // Keep snapshot growth bounded for routine auto-saves
        $maxAuto = max(3, (int) config('operations.save_snapshots.max_auto_per_slot_world', 5));
        $autoIds = PlayerSaveSnapshot::where('user_id', $progress->user_id)
            ->where('world_id', $progress->world_id)
            ->where('save_slot', (int) ($progress->save_slot ?? 1))
            ->whereIn('snapshot_reason', ['auto_pre_save', 'pre_copy'])
            ->orderByDesc('id')
            ->skip($maxAuto)
            ->take(20)
            ->pluck('id');

        if ($autoIds->isNotEmpty()) {
            PlayerSaveSnapshot::whereIn('id', $autoIds)->delete();
        }

        return $snapshot;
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

    private static function recordRejectedSave(int $userId, string $worldId, int $slot, string $reason): void
    {
        try {
            TelemetryService::record('SAVE_VALIDATION_REJECTED', $userId, $worldId, $slot, [
                'reason' => mb_substr($reason, 0, 100),
            ]);
        } catch (\Throwable) {
            // Non-blocking audit logging
        }
    }
}
