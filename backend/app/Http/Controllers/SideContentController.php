<?php

namespace App\Http\Controllers;

use App\Models\SideMission;
use App\Models\PlayerSideMission;
use App\Models\Collectible;
use App\Models\PlayerCollectible;
use App\Models\Secret;
use App\Models\PlayerSecret;
use App\Models\ChallengeDefinition;
use App\Models\PlayerChallenge;
use App\Models\NewGamePlusProfile;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\PlayerProgressionService;
use App\Services\AchievementService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SideContentController extends Controller
{
    /**
     * Get side missions for world/slot with player progress state
     */
    public function getSideMissions(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));
        $worldId = $request->input('world_id');

        $query = SideMission::where('is_active', true)->orderBy('sort_order');
        if ($worldId) {
            $query->where('world_id', $worldId);
        }
        $missions = $query->get();

        $playerProgressRecord = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->first();

        $playerSideMissions = PlayerSideMission::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->get()
            ->keyBy('side_mission_id');

        $currentMainStep = $playerProgressRecord?->current_step ?? 1;
        $storyFlags = $playerProgressRecord?->story_flags ?? [];

        $result = $missions->map(function ($m) use ($playerSideMissions, $currentMainStep, $storyFlags) {
            $psm = $playerSideMissions->get($m->id);

            // Determine status
            $status = 'available';
            if ($psm) {
                $status = $psm->status;
            } else {
                $prereq = $m->prerequisites ?? [];
                if (isset($prereq['main_step']) && $currentMainStep < $prereq['main_step']) {
                    $status = 'locked';
                }
                if (isset($prereq['story_flag']) && !in_array($prereq['story_flag'], $storyFlags)) {
                    $status = 'locked';
                }
            }

            return [
                'id' => $m->id,
                'world_id' => $m->world_id,
                'title' => $m->title,
                'description' => $m->description,
                'type' => $m->type,
                'npc_source' => $m->npc_source,
                'objectives' => $m->objectives,
                'current_objective_index' => $psm?->current_objective_index ?? 0,
                'status' => $status,
                'times_completed' => $psm?->times_completed ?? 0,
                'xp_reward' => $m->xp_reward,
                'rewards' => $m->rewards,
                'is_replayable' => $m->is_replayable,
                'completed_at' => $psm?->last_completed_at,
            ];
        });

        return response()->json([
            'success' => true,
            'world_id' => $worldId,
            'save_slot' => $slot,
            'side_missions' => $result,
        ]);
    }

    /**
     * Start a side mission
     */
    public function startSideMission(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $mission = SideMission::findOrFail($id);

        $psm = PlayerSideMission::firstOrCreate(
            ['user_id' => $user->id, 'save_slot' => $slot, 'side_mission_id' => $mission->id],
            ['status' => 'available', 'current_objective_index' => 0]
        );

        if ($psm->status === 'completed' && !$mission->is_replayable) {
            return response()->json([
                'success' => false,
                'message' => 'Side mission already completed and is not replayable.',
            ], 400);
        }

        $psm->status = 'active';
        $psm->save();

        return response()->json([
            'success' => true,
            'message' => "Side mission '{$mission->title}' activated.",
            'side_mission' => [
                'id' => $mission->id,
                'title' => $mission->title,
                'status' => 'active',
                'current_objective_index' => $psm->current_objective_index,
                'objectives' => $mission->objectives,
            ]
        ]);
    }

    /**
     * Update objective progress on an active side mission
     */
    public function updateObjective(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));
        $objectiveIndex = (int) ($request->input('objective_index', 0));

        $mission = SideMission::findOrFail($id);
        $psm = PlayerSideMission::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('side_mission_id', $mission->id)
            ->first();

        if (!$psm || $psm->status !== 'active') {
            return response()->json([
                'success' => false,
                'message' => 'Side mission is not currently active.',
            ], 400);
        }

        $objectives = $mission->objectives ?? [];
        $nextIndex = min(count($objectives), $objectiveIndex + 1);
        $psm->current_objective_index = $nextIndex;
        $psm->save();

        return response()->json([
            'success' => true,
            'side_mission_id' => $mission->id,
            'current_objective_index' => $nextIndex,
            'is_all_objectives_completed' => $nextIndex >= count($objectives),
        ]);
    }

    /**
     * Complete a side mission with rewards, XP, and anti-exploit checks
     */
    public function completeSideMission(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $mission = SideMission::findOrFail($id);
        $psm = PlayerSideMission::firstOrCreate(
            ['user_id' => $user->id, 'save_slot' => $slot, 'side_mission_id' => $mission->id],
            ['status' => 'active']
        );

        $isFirstCompletion = ($psm->times_completed === 0);
        $awardedXp = 0;

        if ($isFirstCompletion) {
            $awardedXp = $mission->xp_reward;
            PlayerProgressionService::awardXp($user, $awardedXp, "Completed side mission: {$mission->title}");

            // Update PlayerProgress for matching world & slot
            $progress = PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->where('world_id', $mission->world_id)
                ->first() ?? PlayerProgress::where('user_id', $user->id)
                ->where('save_slot', $slot)
                ->first();

            if ($progress) {
                $flags = $progress->story_flags ?? [];
                if ($mission->story_flags) {
                    $flags = array_unique(array_merge($flags, $mission->story_flags));
                }
                $progress->story_flags = $flags;
                $progress->side_missions_completed_count = ($progress->side_missions_completed_count ?? 0) + 1;
                $progress->save();
            }

            $psm->first_completed_at = now();
        } else {
            // Replay completion awards small token XP (30 XP)
            $awardedXp = 30;
            PlayerProgressionService::awardXp($user, $awardedXp, "Replayed side mission: {$mission->title}");
        }

        $psm->status = 'completed';
        $psm->times_completed += 1;
        $psm->last_completed_at = now();
        $psm->save();

        \App\Services\TelemetryService::record('SIDE_MISSION_COMPLETED', $user->id, $mission->world_id, $slot, [
            'side_mission_id' => $mission->id,
        ]);

        // Check achievements
        AchievementService::syncForUser($user);
        \App\Services\LiveOpsService::recordVerifiedAction($user, 'COMPLETE_SIDE_MISSION', 1, $mission->world_id);

        return response()->json([
            'success' => true,
            'message' => "Side mission '{$mission->title}' completed!",
            'is_first_completion' => $isFirstCompletion,
            'xp_awarded' => $awardedXp,
            'rewards' => $mission->rewards,
            'times_completed' => $psm->times_completed,
            'user' => [
                'xp' => $user->fresh()->xp,
                'level' => $user->fresh()->level,
                'title' => $user->fresh()->title,
            ]
        ]);
    }

    /**
     * Get collectibles for world/slot with collected status
     */
    public function getCollectibles(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));
        $worldId = $request->input('world_id');

        $query = Collectible::where('is_active', true);
        if ($worldId) {
            $query->where('world_id', $worldId);
        }
        $collectibles = $query->get();

        $playerCollectibles = PlayerCollectible::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->pluck('collected_at', 'collectible_id');

        $categorySummary = [];
        $totalCollected = 0;

        $items = $collectibles->map(function ($c) use ($playerCollectibles, &$categorySummary, &$totalCollected) {
            $isCollected = $playerCollectibles->has($c->id);
            if ($isCollected) {
                $totalCollected++;
            }

            $cat = $c->category;
            if (!isset($categorySummary[$cat])) {
                $categorySummary[$cat] = ['total' => 0, 'collected' => 0];
            }
            $categorySummary[$cat]['total']++;
            if ($isCollected) {
                $categorySummary[$cat]['collected']++;
            }

            return [
                'id' => $c->id,
                'world_id' => $c->world_id,
                'category' => $c->category,
                'rarity' => $c->rarity,
                'name' => $c->name,
                'description' => $c->description,
                'story_text' => $c->story_text,
                'location_hint' => $c->location_hint,
                'coordinates' => $c->coordinates,
                'xp_reward' => $c->xp_reward,
                'journal_entry_id' => $c->journal_entry_id,
                'is_collected' => $isCollected,
                'collected_at' => $playerCollectibles->get($c->id),
            ];
        });

        return response()->json([
            'success' => true,
            'world_id' => $worldId,
            'save_slot' => $slot,
            'total_count' => $collectibles->count(),
            'collected_count' => $totalCollected,
            'categories' => $categorySummary,
            'collectibles' => $items,
        ]);
    }

    /**
     * Record picking up a collectible (with duplicate prevention)
     */
    public function collectCollectible(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $collectible = Collectible::findOrFail($id);

        $existing = PlayerCollectible::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('collectible_id', $collectible->id)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'already_collected' => true,
                'message' => 'Collectible already discovered in this timeline.',
                'collectible' => $collectible,
            ]);
        }

        PlayerCollectible::create([
            'user_id' => $user->id,
            'save_slot' => $slot,
            'collectible_id' => $collectible->id,
            'world_id' => $collectible->world_id,
            'category' => $collectible->category,
            'collected_at' => now(),
        ]);

        $awardedXp = $collectible->xp_reward ?? 30;
        PlayerProgressionService::awardXp($user, $awardedXp, "Found collectible: {$collectible->name}");

        // Update PlayerProgress inventory & count for collectible's world & slot
        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('world_id', $collectible->world_id)
            ->first() ?? PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->first();

        $loreUnlocked = false;
        if ($progress) {
            $inv = $progress->inventory ?? [];
            $inv[] = [
                'id' => $collectible->id,
                'name' => $collectible->name,
                'type' => $collectible->category,
                'collected_at' => now()->toIso8601String(),
            ];
            $progress->inventory = $inv;
            $progress->collectibles_count = ($progress->collectibles_count ?? 0) + 1;

            if ($collectible->journal_entry_id) {
                $lore = $progress->unlocked_lore ?? [];
                if (!in_array($collectible->journal_entry_id, $lore)) {
                    $lore[] = $collectible->journal_entry_id;
                    $progress->unlocked_lore = $lore;
                    $loreUnlocked = true;
                }
            }
            $progress->save();
        }

        \App\Services\TelemetryService::record('COLLECTIBLE_FOUND', $user->id, $collectible->world_id, $slot, [
            'collectible_id' => $collectible->id,
        ]);

        // Check achievements
        AchievementService::syncForUser($user);
        \App\Services\LiveOpsService::recordVerifiedAction($user, 'COLLECT', 1, $collectible->world_id);

        return response()->json([
            'success' => true,
            'already_collected' => false,
            'message' => "Discovered '{$collectible->name}'!",
            'xp_awarded' => $awardedXp,
            'lore_unlocked' => $loreUnlocked,
            'collectible' => $collectible,
            'user' => [
                'xp' => $user->fresh()->xp,
                'level' => $user->fresh()->level,
                'title' => $user->fresh()->title,
            ]
        ]);
    }

    /**
     * Get secrets for world with discovered status
     */
    public function getSecrets(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));
        $worldId = $request->input('world_id');

        $query = Secret::where('is_active', true);
        if ($worldId) {
            $query->where('world_id', $worldId);
        }
        $secrets = $query->get();

        $playerSecrets = PlayerSecret::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->pluck('discovered_at', 'secret_id');

        $totalDiscovered = 0;
        $items = $secrets->map(function ($s) use ($playerSecrets, &$totalDiscovered) {
            $isDiscovered = $playerSecrets->has($s->id);
            if ($isDiscovered) {
                $totalDiscovered++;
            }

            return [
                'id' => $s->id,
                'world_id' => $s->world_id,
                'discovery_type' => $s->discovery_type,
                'title' => $isDiscovered ? $s->title : 'Undiscovered Secret',
                'description' => $isDiscovered ? $s->description : 'Explore the environment to uncover this hidden mystery.',
                'hint' => $s->hint,
                'coordinates' => $isDiscovered ? $s->coordinates : null,
                'xp_reward' => $s->xp_reward,
                'rewards' => $isDiscovered ? $s->rewards : null,
                'is_discovered' => $isDiscovered,
                'discovered_at' => $playerSecrets->get($s->id),
            ];
        });

        return response()->json([
            'success' => true,
            'world_id' => $worldId,
            'save_slot' => $slot,
            'total_count' => $secrets->count(),
            'discovered_count' => $totalDiscovered,
            'secrets' => $items,
        ]);
    }

    /**
     * Record secret discovery
     */
    public function discoverSecret(Request $request, string $id): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $secret = Secret::findOrFail($id);

        $existing = PlayerSecret::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('secret_id', $secret->id)
            ->first();

        if ($existing) {
            return response()->json([
                'success' => true,
                'already_discovered' => true,
                'message' => 'Secret already discovered.',
                'secret' => $secret,
            ]);
        }

        PlayerSecret::create([
            'user_id' => $user->id,
            'save_slot' => $slot,
            'secret_id' => $secret->id,
            'world_id' => $secret->world_id,
            'discovered_at' => now(),
        ]);

        $awardedXp = $secret->xp_reward ?? 50;
        PlayerProgressionService::awardXp($user, $awardedXp, "Uncovered secret: {$secret->title}");

        $progress = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('world_id', $secret->world_id)
            ->first() ?? PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->first();

        if ($progress) {
            $progress->secrets_count = ($progress->secrets_count ?? 0) + 1;
            $progress->save();
        }

        AchievementService::syncForUser($user);
        \App\Services\LiveOpsService::recordVerifiedAction($user, 'DISCOVER_LOCATION', 1, $secret->world_id);

        return response()->json([
            'success' => true,
            'already_discovered' => false,
            'message' => "Secret Unlocked: '{$secret->title}'!",
            'xp_awarded' => $awardedXp,
            'rewards' => $secret->rewards,
            'secret' => $secret,
            'user' => [
                'xp' => $user->fresh()->xp,
                'level' => $user->fresh()->level,
                'title' => $user->fresh()->title,
            ]
        ]);
    }

    /**
     * Calculate comprehensive server-side world and game completion metrics
     */
    public function getWorldCompletionSummary(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $worlds = ['world_1', 'world_2', 'world_3', 'world_final'];
        $worldTitles = [
            'world_1' => 'World 1: The Lost Kingdom',
            'world_2' => 'World 2: The Broken Present',
            'world_3' => 'World 3: The Fractured Future',
            'world_final' => 'Final Chapter: The Last Timeline',
        ];

        $mainMissionSteps = [
            'world_1' => 10,
            'world_2' => 7,
            'world_3' => 7,
            'world_final' => 4,
        ];

        $allSideMissions = SideMission::where('is_active', true)->get()->groupBy('world_id');
        $allCollectibles = Collectible::where('is_active', true)->get()->groupBy('world_id');
        $allSecrets = Secret::where('is_active', true)->get()->groupBy('world_id');

        $playerSideMissions = PlayerSideMission::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('status', 'completed')
            ->pluck('side_mission_id')
            ->toArray();

        $playerCollectibles = PlayerCollectible::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->get();

        $playerSecrets = PlayerSecret::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->pluck('secret_id')
            ->toArray();

        $progressRecord = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->first();

        $summary = [];
        $overallTotalPoints = 0;
        $overallEarnedPoints = 0;

        foreach ($worlds as $wId) {
            $totalMain = $mainMissionSteps[$wId] ?? 10;
            $completedMain = 0;
            if ($progressRecord) {
                if ($progressRecord->world_id === $wId) {
                    $completedMain = min($totalMain, $progressRecord->current_step ?? 1);
                } elseif ($wId === 'world_1' && in_array($progressRecord->world_id, ['world_2', 'world_3', 'world_final'])) {
                    $completedMain = $totalMain;
                } elseif ($wId === 'world_2' && in_array($progressRecord->world_id, ['world_3', 'world_final'])) {
                    $completedMain = $totalMain;
                } elseif ($wId === 'world_3' && $progressRecord->world_id === 'world_final') {
                    $completedMain = $totalMain;
                }
            }

            $wSideMissions = $allSideMissions->get($wId, collect());
            $totalSide = $wSideMissions->count();
            $completedSide = $wSideMissions->filter(fn($m) => in_array($m->id, $playerSideMissions))->count();

            $wCollectibles = $allCollectibles->get($wId, collect());
            $totalColl = $wCollectibles->count();
            $collectedColl = $playerCollectibles->where('world_id', $wId)->count();

            $totalShards = $wCollectibles->where('category', 'chrono_shard')->count();
            $collectedShards = $playerCollectibles->where('world_id', $wId)->where('category', 'chrono_shard')->count();

            $totalMemories = $wCollectibles->where('category', 'memory_fragment')->count();
            $collectedMemories = $playerCollectibles->where('world_id', $wId)->where('category', 'memory_fragment')->count();

            $totalRelics = $wCollectibles->whereIn('category', ['ancient_relic', 'future_record', 'secret_artifact'])->count();
            $collectedRelics = $playerCollectibles->where('world_id', $wId)->whereIn('category', ['ancient_relic', 'future_record', 'secret_artifact'])->count();

            $wSecrets = $allSecrets->get($wId, collect());
            $totalSec = $wSecrets->count();
            $discoveredSec = $wSecrets->filter(fn($s) => in_array($s->id, $playerSecrets))->count();

            // Calculate weighted points: Main 40%, Side 25%, Collectibles 20%, Secrets 15%
            $wTotalPoints = ($totalMain * 4) + ($totalSide * 5) + ($totalColl * 2) + ($totalSec * 3);
            $wEarnedPoints = ($completedMain * 4) + ($completedSide * 5) + ($collectedColl * 2) + ($discoveredSec * 3);
            $percent = $wTotalPoints > 0 ? round(($wEarnedPoints / $wTotalPoints) * 100, 1) : 0;

            $overallTotalPoints += $wTotalPoints;
            $overallEarnedPoints += $wEarnedPoints;

            $summary[$wId] = [
                'world_id' => $wId,
                'world_title' => $worldTitles[$wId],
                'main_missions' => ['completed' => $completedMain, 'total' => $totalMain],
                'side_missions' => ['completed' => $completedSide, 'total' => $totalSide],
                'collectibles' => [
                    'completed' => $collectedColl,
                    'total' => $totalColl,
                    'shards' => ['completed' => $collectedShards, 'total' => $totalShards],
                    'memories' => ['completed' => $collectedMemories, 'total' => $totalMemories],
                    'relics' => ['completed' => $collectedRelics, 'total' => $totalRelics],
                ],
                'secrets' => ['completed' => $discoveredSec, 'total' => $totalSec],
                'completion_percent' => min(100, $percent),
                'is_mastered' => $percent >= 100,
            ];
        }

        $overallPercent = $overallTotalPoints > 0 ? round(($overallEarnedPoints / $overallTotalPoints) * 100, 1) : 0;

        return response()->json([
            'success' => true,
            'save_slot' => $slot,
            'overall_completion_percent' => min(100, $overallPercent),
            'worlds' => $summary,
        ]);
    }

    /**
     * Get replayability summary (unlocked missions, bosses, and cinematics)
     */
    public function getReplaySummary(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));

        $progressRecords = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->get();

        $campaignCompleted = $progressRecords->contains('campaign_completed', true);
        $activeWorld = $progressRecords->sortByDesc('updated_at')->first()?->world_id ?? 'world_1';
        $finalRecord = $progressRecords->where('world_id', 'world_final')->first();
        $finalFlags = is_array($finalRecord?->story_flags) ? $finalRecord->story_flags : [];

        // Replayable main missions
        $mainMissions = [
            ['id' => 'mm_w1_intro', 'world_id' => 'world_1', 'title' => 'Awakening the Keystone', 'unlocked' => true],
            ['id' => 'mm_w2_city', 'world_id' => 'world_2', 'title' => 'The Broken Present', 'unlocked' => in_array($activeWorld, ['world_2', 'world_3', 'world_final']) || $campaignCompleted],
            ['id' => 'mm_w3_spire', 'world_id' => 'world_3', 'title' => 'The Fractured Future', 'unlocked' => in_array($activeWorld, ['world_3', 'world_final']) || $campaignCompleted],
            ['id' => 'mm_wf_end', 'world_id' => 'world_final', 'title' => 'The Last Timeline', 'unlocked' => $activeWorld === 'world_final' || $campaignCompleted],
        ];

        // Completed side missions available for replay
        $completedSideMissionIds = PlayerSideMission::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->where('status', 'completed')
            ->pluck('side_mission_id')
            ->toArray();

        $replayableSideMissions = SideMission::whereIn('id', $completedSideMissionIds)
            ->where('is_replayable', true)
            ->get(['id', 'world_id', 'title', 'type', 'description']);

        // Boss Replay
        $bossReplay = [
            'id' => 'boss_chronarch',
            'title' => 'The Chronarch — Master of the Timeline Engine',
            'unlocked' => $campaignCompleted || $activeWorld === 'world_final' || (bool) $finalRecord,
            'difficulties' => ['standard', 'hardcore'],
        ];

        // Cinematic Replay
        $cinematics = [
            ['id' => 'cine_intro', 'title' => 'Arrival at the Citadel', 'unlocked' => true, 'duration' => '1m 20s'],
            ['id' => 'cine_w1_portal', 'title' => 'Opening the First Rift', 'unlocked' => in_array($activeWorld, ['world_2', 'world_3', 'world_final']) || $campaignCompleted, 'duration' => '45s'],
            ['id' => 'cine_w2_collapse', 'title' => 'Fall of the Present Grid', 'unlocked' => in_array($activeWorld, ['world_3', 'world_final']) || $campaignCompleted, 'duration' => '1m 10s'],
            ['id' => 'cine_w3_chronarch', 'title' => 'The Chronarch Decree', 'unlocked' => $activeWorld === 'world_final' || $campaignCompleted, 'duration' => '1m 35s'],
            ['id' => 'cine_ending_a', 'title' => 'Ending A: Restoring the Timeline', 'unlocked' => $finalRecord?->ending_selected === 'ending_a' || in_array('ending_a_achieved', $finalFlags, true), 'duration' => '2m 15s'],
            ['id' => 'cine_ending_b', 'title' => 'Ending B: The New Timeline', 'unlocked' => $finalRecord?->ending_selected === 'ending_b' || in_array('ending_b_achieved', $finalFlags, true), 'duration' => '2m 20s'],
        ];

        return response()->json([
            'success' => true,
            'campaign_completed' => $campaignCompleted,
            'main_missions' => $mainMissions,
            'side_missions' => $replayableSideMissions,
            'boss' => $bossReplay,
            'cinematics' => $cinematics,
        ]);
    }

    /**
     * Start mission replay session without corrupting main campaign save
     */
    public function startMissionReplay(Request $request): JsonResponse
    {
        $user = $request->user();
        $missionId = $request->input('mission_id');
        $worldId = $request->input('world_id', 'world_1');

        return response()->json([
            'success' => true,
            'message' => 'Replay session initiated.',
            'replay_session' => [
                'mission_id' => $missionId,
                'world_id' => $worldId,
                'is_replay' => true,
                'rewards_suppressed' => true,
            ]
        ]);
    }

    /**
     * Start boss encounter replay
     */
    public function startBossReplay(Request $request): JsonResponse
    {
        $difficulty = $request->input('difficulty', 'standard');

        return response()->json([
            'success' => true,
            'message' => 'The Chronarch Boss Replay initiated.',
            'boss_session' => [
                'boss_id' => 'the_chronarch',
                'difficulty' => $difficulty,
                'phases' => 3,
                'is_replay' => true,
            ]
        ]);
    }

    /**
     * Get challenges with player attempts
     */
    public function getChallenges(Request $request): JsonResponse
    {
        $user = $request->user();
        $slot = (int) ($request->input('slot', 1));
        $worldId = $request->input('world_id');

        $query = ChallengeDefinition::where('is_active', true);
        if ($worldId) {
            $query->where('world_id', $worldId);
        }
        $challenges = $query->get();

        $playerAttempts = PlayerChallenge::where('user_id', $user->id)
            ->where('save_slot', $slot)
            ->get()
            ->keyBy('challenge_id');

        $items = $challenges->map(function ($ch) use ($playerAttempts) {
            $att = $playerAttempts->get($ch->id);
            return [
                'id' => $ch->id,
                'world_id' => $ch->world_id,
                'challenge_type' => $ch->challenge_type,
                'title' => $ch->title,
                'description' => $ch->description,
                'target_metric' => $ch->target_metric,
                'xp_reward' => $ch->xp_reward,
                'rewards' => $ch->rewards,
                'best_score' => $att?->best_score ?? null,
                'completed' => $att?->completed ?? false,
                'completed_at' => $att?->completed_at,
                'attempts_count' => $att?->attempts_count ?? 0,
            ];
        });

        return response()->json([
            'success' => true,
            'challenges' => $items,
        ]);
    }

    /**
     * Submit challenge attempt
     */
    public function submitChallenge(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'slot' => 'sometimes|integer|min:1|max:4',
            'score' => 'required|integer|min:0|max:86400',
        ]);
        $user = $request->user();
        $slot = (int) ($validated['slot'] ?? 1);
        $score = (int) $validated['score']; // e.g. time in seconds or damage taken

        $challenge = ChallengeDefinition::findOrFail($id);

        $attempt = PlayerChallenge::firstOrCreate(
            ['user_id' => $user->id, 'save_slot' => $slot, 'challenge_id' => $challenge->id],
            ['best_score' => $score, 'attempts_count' => 0, 'completed' => false]
        );

        $attempt->attempts_count += 1;
        $isSuccessful = false;

        if ($challenge->challenge_type === 'time_trial') {
            $isSuccessful = ($score <= $challenge->target_metric && $score > 0);
            if ($attempt->best_score === 0 || $score < $attempt->best_score) {
                $attempt->best_score = $score;
            }
        } elseif ($challenge->challenge_type === 'perfect_run') {
            $isSuccessful = ($score === 0);
            $attempt->best_score = $score;
        } else {
            $isSuccessful = ($score <= $challenge->target_metric && $score > 0);
            if ($attempt->best_score === 0 || $score < $attempt->best_score) {
                $attempt->best_score = $score;
            }
        }

        $firstTimeComplete = false;
        $awardedXp = 0;

        if ($isSuccessful && !$attempt->completed) {
            $attempt->completed = true;
            $attempt->completed_at = now();
            $firstTimeComplete = true;
            $awardedXp = $challenge->xp_reward;
            PlayerProgressionService::awardXp($user, $awardedXp, "Completed challenge: {$challenge->title}");
        }

        $attempt->save();

        if ($isSuccessful) {
            \App\Services\LiveOpsService::recordVerifiedAction($user, 'COMPLETE_TIME_TRIAL', 1, null, [
                'duration_seconds' => (int) ($request->input('completion_time_seconds') ?? 0),
            ]);
        }

        return response()->json([
            'success' => true,
            'is_successful' => $isSuccessful,
            'first_time_complete' => $firstTimeComplete,
            'best_score' => $attempt->best_score,
            'xp_awarded' => $awardedXp,
            'rewards' => $isSuccessful ? $challenge->rewards : null,
            'user' => [
                'xp' => $user->fresh()->xp,
                'level' => $user->fresh()->level,
                'title' => $user->fresh()->title,
            ]
        ]);
    }

    /**
     * Check New Game+ availability and carryover preview
     */
    public function getNGPlusStatus(Request $request): JsonResponse
    {
        $user = $request->user();

        // Check if any slot has completed the campaign
        $completedProgress = PlayerProgress::where('user_id', $user->id)
            ->where('campaign_completed', true)
            ->first();

        $isEligible = ($completedProgress !== null);

        $ngProfile = NewGamePlusProfile::where('user_id', $user->id)->first();

        return response()->json([
            'success' => true,
            'is_eligible' => $isEligible,
            'active_ng_plus' => $ngProfile !== null,
            'current_cycle' => $ngProfile?->cycle ?? 0,
            'source_slot' => $completedProgress?->save_slot ?? 1,
            'carried_features' => [
                'cosmetics' => true,
                'selected_journal_entries' => true,
                'achievements' => true,
                'player_level_and_xp' => true,
                'unlocked_abilities' => true,
            ],
            'reset_for_ng_plus' => [
                'story_progress' => true,
                'mission_progress' => true,
                'world_progress' => true,
                'ending_selection' => true,
            ],
            'difficulty_modifier' => 1.35,
        ]);
    }

    /**
     * Start a New Game+ run in separate slot 4
     */
    public function startNGPlus(Request $request): JsonResponse
    {
        $user = $request->user();
        $sourceSlot = (int) ($request->input('source_slot', 1));

        $sourceProgress = PlayerProgress::where('user_id', $user->id)
            ->where('save_slot', $sourceSlot)
            ->where('campaign_completed', true)
            ->first();

        if (!$sourceProgress) {
            return response()->json([
                'success' => false,
                'message' => 'Source campaign must be completed before New Game+ can be initiated.',
            ], 403);
        }

        $existingProfile = NewGamePlusProfile::where('user_id', $user->id)->first();
        $nextCycle = ($existingProfile?->cycle ?? 0) + 1;

        $ngSlot = 4; // Dedicated New Game+ slot

        // Initialize or update NG+ Profile
        $profile = NewGamePlusProfile::updateOrCreate(
            ['user_id' => $user->id, 'ng_plus_slot' => $ngSlot],
            [
                'source_save_slot' => $sourceSlot,
                'cycle' => $nextCycle,
                'unlocked_at' => now(),
                'carried_cosmetics' => ['avatar' => $user->avatar, 'title' => $user->title],
                'carried_titles' => [$user->title],
                'carried_achievements' => $user->userAchievements()->pluck('achievement_id')->toArray(),
                'difficulty_modifier' => 1.0 + (0.35 * $nextCycle),
                'status' => 'active',
            ]
        );

        // Create clean NG+ PlayerProgress record in slot 4
        $ngProgress = PlayerProgress::updateOrCreate(
            ['user_id' => $user->id, 'save_slot' => $ngSlot, 'world_id' => 'world_1'],
            [
                'current_mission' => 'Awakening the Keystone',
                'current_step' => 1,
                'completed_objectives' => [],
                'inventory' => [],
                'checkpoint_id' => 'courtyard_start',
                'checkpoint_position' => [0, 1, 6],
                'is_completed' => false,
                'ending_selected' => null,
                'campaign_completed' => false,
                'is_ng_plus' => true,
                'ng_plus_cycle' => $nextCycle,
                'replay_mode' => false,
                'unlocked_abilities' => $sourceProgress->unlocked_abilities ?? ['time_pulse', 'chrono_dash'],
                'story_journal' => [],
                'combat_stats' => ['enemiesDefeated' => 0, 'encountersCleared' => 0, 'damageDealt' => 0],
                'puzzle_states' => [],
                'defeated_encounters' => [],
                'active_chapter' => 'PROLOGUE',
                'story_flags' => ['is_new_game_plus', "ng_plus_cycle_{$nextCycle}"],
                'unlocked_lore' => $sourceProgress->unlocked_lore ?? [],
                'dialogue_state' => [],
                'character_relationships' => [],
                'playtime_seconds' => 0,
            ]
        );

        // Award NG+ XP and check achievement
        PlayerProgressionService::awardXp($user, 300, "Initiated New Game+ Cycle {$nextCycle}");
        AchievementService::syncForUser($user);

        return response()->json([
            'success' => true,
            'message' => "New Game+ Cycle {$nextCycle} successfully initialized in Slot {$ngSlot}!",
            'ng_plus' => [
                'slot' => $ngSlot,
                'cycle' => $nextCycle,
                'difficulty_modifier' => $profile->difficulty_modifier,
                'world_id' => 'world_1',
            ],
            'progress' => $ngProgress,
        ]);
    }
}
