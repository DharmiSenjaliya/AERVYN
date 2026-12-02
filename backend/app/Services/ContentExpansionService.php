<?php

namespace App\Services;

use App\Models\AdminActivityLog;
use App\Models\ContentModule;
use App\Models\ContentModuleVersion;
use App\Models\ExpansionChapter;
use App\Models\ExpansionEntity;
use App\Models\ExpansionMission;
use App\Models\ExpansionWorld;
use App\Models\GameSetting;
use App\Models\PlayerContentEntitlement;
use App\Models\PlayerExpansionState;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Core Engine Service for v1.2 Content Expansion Framework.
 * Handles strict visibility gating, entitlements, mission state machines,
 * server-validated puzzles/collectibles/flags, versioning, and isolated preview.
 */
class ContentExpansionService
{
    public const ALLOWED_MISSION_TRANSITIONS = [
        'locked' => ['available'],
        'available' => ['active'],
        'active' => ['objective_in_progress', 'objective_complete', 'failed', 'abandoned'],
        'objective_in_progress' => ['objective_complete', 'failed', 'abandoned'],
        'objective_complete' => ['mission_complete', 'failed', 'abandoned'],
        'mission_complete' => ['replayable'],
        'failed' => ['available', 'active'],
        'abandoned' => ['available', 'active'],
        'replayable' => ['active'],
    ];

    public function isFeatureFlagEnabled(?string $flagKey): bool
    {
        if (!$flagKey) {
            return true;
        }
        $normalized = str_starts_with($flagKey, 'feature_') ? substr($flagKey, 8) : $flagKey;
        return GameSetting::get('feature_' . $normalized, 'false') === 'true';
    }

    public function checkModuleVisibilityForPlayer(ContentModule $module): void
    {
        if (!$module->isPubliclyVisible()) {
            abort(404, 'Expansion module is not currently available.');
        }

        if ($module->feature_flag_key && !$this->isFeatureFlagEnabled($module->feature_flag_key)) {
            abort(403, 'Expansion module is currently disabled by server configuration.');
        }
    }

    public function evaluateEntitlement(User $user, ContentModule $module): array
    {
        if (in_array($module->access_model, ['free', 'included'], true)) {
            return [
                'has_access' => true,
                'entitlement_type' => $module->access_model,
                'source' => 'default_edition',
                'status' => 'active',
            ];
        }

        if (in_array($module->access_model, ['temporarily_unavailable', 'archived'], true)) {
            return [
                'has_access' => false,
                'entitlement_type' => $module->access_model,
                'source' => 'module_gate',
                'status' => $module->access_model,
            ];
        }

        $entitlement = PlayerContentEntitlement::where('user_id', $user->id)
            ->where('module_id', $module->id)
            ->first();

        if ($entitlement && $entitlement->isActive()) {
            return [
                'has_access' => true,
                'entitlement_type' => $entitlement->entitlement_type,
                'source' => $entitlement->source,
                'status' => 'active',
                'expires_at' => $entitlement->expires_at?->toIso8601String(),
            ];
        }

        return [
            'has_access' => false,
            'entitlement_type' => $module->access_model,
            'source' => 'entitlement_required',
            'status' => $entitlement?->status ?? 'missing',
        ];
    }

    public function assertPlayerEntitlement(User $user, ContentModule $module): array
    {
        $access = $this->evaluateEntitlement($user, $module);
        if (!$access['has_access']) {
            abort(403, 'You do not have an active entitlement for this expansion module.');
        }
        return $access;
    }

    public function sanitizeEntityForPlayer(ExpansionEntity $entity): array
    {
        $config = $entity->config_payload ?? [];
        unset($config['solution_hash'], $config['expected_solution'], $config['internal_notes']);

        return [
            'id' => $entity->id,
            'entity_type' => $entity->entity_type,
            'entity_key' => $entity->entity_key,
            'title' => $entity->title,
            'description' => $entity->description,
            'world_id' => $entity->world_id,
            'config_payload' => $config,
            'voice_ready_refs' => $entity->voice_ready_refs,
            'localization_keys' => $entity->localization_keys,
            'status' => $entity->status,
        ];
    }

    public function getOrCreateState(User $user, ContentModule $module, int $slot = 1, bool $isPreview = false): PlayerExpansionState
    {
        $slot = max(1, min(4, $slot));
        return PlayerExpansionState::firstOrCreate(
            [
                'user_id' => $user->id,
                'save_slot' => $slot,
                'module_id' => $module->id,
                'is_preview_state' => $isPreview,
            ],
            [
                'schema_version' => '1.2.0',
                'mission_states' => [],
                'story_flags' => [],
                'puzzle_states' => [],
                'discovered_collectibles' => [],
                'unlocked_achievements' => [],
                'boss_attempts' => [],
                'expansion_xp' => 0,
            ]
        );
    }

    public function validateMissionTransition(string $currentState, string $targetState, bool $isReplayable = true): void
    {
        if (!in_array($targetState, ExpansionMission::STATES, true)) {
            abort(422, 'Unsupported mission state.');
        }

        if ($currentState === $targetState) {
            return;
        }

        $allowed = self::ALLOWED_MISSION_TRANSITIONS[$currentState] ?? [];
        if ($targetState === 'replayable' && !$isReplayable) {
            abort(422, 'This mission does not support replayable transitions.');
        }

        if (!in_array($targetState, $allowed, true)) {
            abort(422, "Invalid mission state transition from '{$currentState}' to '{$targetState}'.");
        }
    }

    public function transitionMission(
        User $user,
        ContentModule $module,
        ExpansionMission $mission,
        int $slot,
        string $targetState,
        bool $isPreview = false
    ): array {
        return DB::transaction(function () use ($user, $module, $mission, $slot, $targetState, $isPreview) {
            $state = $this->getOrCreateState($user, $module, $slot, $isPreview);
            $state = PlayerExpansionState::where('id', $state->id)->lockForUpdate()->first();

            $missionStates = $state->mission_states ?? [];
            $flags = $state->story_flags ?? [];

            $reqFlags = $mission->required_flags ?? [];
            $current = $missionStates[$mission->mission_key] ?? (empty($reqFlags) ? 'available' : 'locked');

            if ($current === 'locked' && $targetState === 'available') {
                foreach ($reqFlags as $rf) {
                    if (!in_array($rf, $flags, true)) {
                        abort(422, "Missing prerequisite story flag '{$rf}'.");
                    }
                }
            }

            $this->validateMissionTransition($current, $targetState, (bool) $mission->is_replayable);

            $alreadyCompleted = in_array($mission->mission_key, $state->boss_attempts['_completed_missions'] ?? [], true);
            $xpAwarded = 0;

            $missionStates[$mission->mission_key] = $targetState;

            if ($targetState === 'mission_complete') {
                foreach ($mission->grant_flags_on_complete ?? [] as $grantFlag) {
                    if (!in_array($grantFlag, $flags, true)) {
                        $flags[] = $grantFlag;
                    }
                }

                if (!$alreadyCompleted && (int) $mission->xp_reward > 0) {
                    $xpAwarded = (int) $mission->xp_reward;
                    $state->expansion_xp += $xpAwarded;
                    if (!$isPreview) {
                        PlayerProgressionService::awardXp($user, $xpAwarded, "Expansion Mission: {$mission->mission_key}");
                    }
                    $bossAttempts = $state->boss_attempts ?? [];
                    $done = $bossAttempts['_completed_missions'] ?? [];
                    $done[] = $mission->mission_key;
                    $bossAttempts['_completed_missions'] = array_values(array_unique($done));
                    $state->boss_attempts = $bossAttempts;
                }
            }

            $state->mission_states = $missionStates;
            $state->story_flags = array_values(array_unique($flags));
            $state->save();

            $newAchievements = $this->evaluateVerifiedAchievements($user, $module, $state, $isPreview);

            if (!$isPreview && in_array($targetState, ['active', 'mission_complete'], true)) {
                TelemetryService::record(
                    $targetState === 'active' ? 'EXPANSION_MISSION_STARTED' : 'EXPANSION_MISSION_COMPLETED',
                    $user->id,
                    null,
                    $slot,
                    ['module_key' => $module->module_key, 'mission_id' => $mission->mission_key],
                    null,
                    $mission->mission_key
                );
            }

            return [
                'mission_key' => $mission->mission_key,
                'previous_state' => $current,
                'current_state' => $targetState,
                'xp_awarded' => $xpAwarded,
                'expansion_xp' => $state->expansion_xp,
                'story_flags' => $state->story_flags,
                'unlocked_achievements' => $newAchievements,
                'is_preview' => $isPreview,
            ];
        });
    }

    public function attemptPuzzle(
        User $user,
        ContentModule $module,
        ExpansionEntity $puzzle,
        int $slot,
        string $submittedSolution,
        bool $isPreview = false
    ): array {
        return DB::transaction(function () use ($user, $module, $puzzle, $slot, $submittedSolution, $isPreview) {
            $state = $this->getOrCreateState($user, $module, $slot, $isPreview);
            $state = PlayerExpansionState::where('id', $state->id)->lockForUpdate()->first();

            $cfg = $puzzle->config_payload ?? [];
            $expectedHash = $cfg['solution_hash'] ?? null;
            $expectedPlain = $cfg['expected_solution'] ?? null;

            $solved = false;
            if ($expectedHash) {
                $solved = hash_equals(strtolower((string) $expectedHash), hash('sha256', trim($submittedSolution)));
            } elseif ($expectedPlain !== null) {
                $solved = hash_equals((string) $expectedPlain, trim($submittedSolution));
            }

            $puzzleStates = $state->puzzle_states ?? [];
            $prevSolved = (bool) ($puzzleStates[$puzzle->entity_key]['solved'] ?? false);
            $attempts = (int) ($puzzleStates[$puzzle->entity_key]['attempts'] ?? 0) + 1;

            $xpAwarded = 0;
            if ($solved) {
                if (!$prevSolved && !empty($cfg['xp_reward'])) {
                    $xpAwarded = (int) $cfg['xp_reward'];
                    $state->expansion_xp += $xpAwarded;
                    if (!$isPreview) {
                        PlayerProgressionService::awardXp($user, $xpAwarded, "Expansion Puzzle: {$puzzle->entity_key}");
                    }
                }
                $puzzleStates[$puzzle->entity_key] = [
                    'solved' => true,
                    'attempts' => $attempts,
                    'solved_at' => now()->toIso8601String(),
                ];
            } else {
                $puzzleStates[$puzzle->entity_key] = [
                    'solved' => $prevSolved,
                    'attempts' => $attempts,
                    'last_attempt_at' => now()->toIso8601String(),
                ];
            }

            $state->puzzle_states = $puzzleStates;
            $state->save();

            $newAchievements = $this->evaluateVerifiedAchievements($user, $module, $state, $isPreview);

            if (!$isPreview) {
                TelemetryService::record(
                    $solved ? 'EXPANSION_PUZZLE_COMPLETED' : 'EXPANSION_PUZZLE_FAILED',
                    $user->id,
                    null,
                    $slot,
                    ['module_key' => $module->module_key, 'puzzle_key' => $puzzle->entity_key, 'attempt' => $attempts]
                );
            }

            return [
                'puzzle_key' => $puzzle->entity_key,
                'solved' => $solved,
                'already_solved' => $prevSolved,
                'attempts' => $attempts,
                'xp_awarded' => $xpAwarded,
                'unlocked_achievements' => $newAchievements,
            ];
        });
    }

    public function collectExpansionCollectible(
        User $user,
        ContentModule $module,
        ExpansionEntity $collectible,
        int $slot,
        bool $isPreview = false
    ): array {
        return DB::transaction(function () use ($user, $module, $collectible, $slot, $isPreview) {
            $state = $this->getOrCreateState($user, $module, $slot, $isPreview);
            $state = PlayerExpansionState::where('id', $state->id)->lockForUpdate()->first();

            $discovered = $state->discovered_collectibles ?? [];
            if (in_array($collectible->entity_key, $discovered, true)) {
                return [
                    'collectible_key' => $collectible->entity_key,
                    'already_collected' => true,
                    'xp_awarded' => 0,
                    'total_collected' => count($discovered),
                ];
            }

            $discovered[] = $collectible->entity_key;
            $xpAwarded = (int) ($collectible->config_payload['xp_reward'] ?? 50);

            $state->discovered_collectibles = array_values(array_unique($discovered));
            $state->expansion_xp += $xpAwarded;
            $state->save();

            if (!$isPreview && $xpAwarded > 0) {
                PlayerProgressionService::awardXp($user, $xpAwarded, "Expansion Collectible: {$collectible->entity_key}");
            }

            $newAchievements = $this->evaluateVerifiedAchievements($user, $module, $state, $isPreview);

            if (!$isPreview) {
                TelemetryService::record(
                    'EXPANSION_COLLECTIBLE_FOUND',
                    $user->id,
                    null,
                    $slot,
                    ['module_key' => $module->module_key, 'entity_key' => $collectible->entity_key]
                );
            }

            return [
                'collectible_key' => $collectible->entity_key,
                'already_collected' => false,
                'xp_awarded' => $xpAwarded,
                'total_collected' => count($state->discovered_collectibles),
                'unlocked_achievements' => $newAchievements,
            ];
        });
    }

    public function evaluateVerifiedAchievements(User $user, ContentModule $module, PlayerExpansionState $state, bool $isPreview = false): array
    {
        $achievements = ExpansionEntity::where('module_id', $module->id)
            ->where('entity_type', 'achievement')
            ->get();

        $unlocked = $state->unlocked_achievements ?? [];
        $flags = $state->story_flags ?? [];
        $newlyUnlocked = [];

        foreach ($achievements as $ach) {
            if (in_array($ach->entity_key, $unlocked, true)) {
                continue;
            }

            $cfg = $ach->config_payload ?? [];
            $condType = $cfg['condition_type'] ?? 'story_flag';
            $met = false;

            if ($condType === 'story_flag' && !empty($cfg['required_flag'])) {
                $met = in_array($cfg['required_flag'], $flags, true);
            } elseif ($condType === 'collectible_count' && isset($cfg['required_count'])) {
                $met = count($state->discovered_collectibles ?? []) >= (int) $cfg['required_count'];
            } elseif ($condType === 'puzzle_count' && isset($cfg['required_count'])) {
                $solvedCount = collect($state->puzzle_states ?? [])->filter(fn ($p) => !empty($p['solved']))->count();
                $met = $solvedCount >= (int) $cfg['required_count'];
            }

            if ($met) {
                $unlocked[] = $ach->entity_key;
                $newlyUnlocked[] = $ach->entity_key;
                $xp = (int) ($cfg['xp_reward'] ?? 0);
                if ($xp > 0) {
                    $state->expansion_xp += $xp;
                    if (!$isPreview) {
                        PlayerProgressionService::awardXp($user, $xp, "Expansion Achievement: {$ach->entity_key}");
                    }
                }
                if (!$isPreview) {
                    TelemetryService::record(
                        'EXPANSION_ACHIEVEMENT_UNLOCKED',
                        $user->id,
                        null,
                        $state->save_slot,
                        ['module_key' => $module->module_key, 'achievement_id' => $ach->entity_key]
                    );
                }
            }
        }

        if (!empty($newlyUnlocked)) {
            $state->unlocked_achievements = array_values(array_unique($unlocked));
            $state->save();
        }

        return $newlyUnlocked;
    }

    public function createVersionSnapshot(ContentModule $module, string $summary, ?int $actorUserId = null): ContentModuleVersion
    {
        return DB::transaction(function () use ($module, $summary, $actorUserId) {
            ContentModuleVersion::where('module_id', $module->id)->update(['is_current' => false]);

            $payload = [
                'module' => $module->only([
                    'module_key', 'title', 'version', 'description', 'story_category', 'content_type',
                    'status', 'access_model', 'required_game_version', 'prerequisites', 'media_refs',
                    'feature_flag_key', 'announcement_enabled', 'announcement_title', 'announcement_body',
                ]),
                'worlds_count' => $module->worlds()->count(),
                'chapters_count' => $module->chapters()->count(),
                'missions_count' => $module->missions()->count(),
                'entities_count' => $module->entities()->count(),
            ];

            return ContentModuleVersion::create([
                'module_id' => $module->id,
                'version' => $module->version,
                'change_summary' => $summary,
                'status_at_snapshot' => $module->status,
                'snapshot_payload' => $payload,
                'is_current' => true,
                'created_by' => $actorUserId,
                'published_at' => $module->status === 'published' ? now() : null,
            ]);
        });
    }

    public function rollbackToVersion(ContentModule $module, ContentModuleVersion $version, int $actorUserId): ContentModule
    {
        return DB::transaction(function () use ($module, $version, $actorUserId) {
            $modSnap = $version->snapshot_payload['module'] ?? [];

            $module->update([
                'title' => $modSnap['title'] ?? $module->title,
                'version' => $version->version,
                'description' => $modSnap['description'] ?? $module->description,
                'story_category' => $modSnap['story_category'] ?? $module->story_category,
                'content_type' => $modSnap['content_type'] ?? $module->content_type,
                'access_model' => $modSnap['access_model'] ?? $module->access_model,
                'required_game_version' => $modSnap['required_game_version'] ?? $module->required_game_version,
                'prerequisites' => $modSnap['prerequisites'] ?? $module->prerequisites,
                'feature_flag_key' => $modSnap['feature_flag_key'] ?? $module->feature_flag_key,
                'announcement_enabled' => $modSnap['announcement_enabled'] ?? $module->announcement_enabled,
                'announcement_title' => $modSnap['announcement_title'] ?? $module->announcement_title,
                'announcement_body' => $modSnap['announcement_body'] ?? $module->announcement_body,
            ]);

            ContentModuleVersion::where('module_id', $module->id)->update(['is_current' => false]);
            $version->update(['is_current' => true]);

            AdminActivityLog::log(
                'rollback_expansion_module',
                'ContentModule',
                (string) $module->id,
                ['rolled_back_to_version_id' => $version->id, 'version' => $version->version],
                $actorUserId
            );

            return $module->fresh();
        });
    }
}
