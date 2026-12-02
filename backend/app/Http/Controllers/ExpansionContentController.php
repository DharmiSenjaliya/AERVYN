<?php

namespace App\Http\Controllers;

use App\Models\ContentModule;
use App\Models\ExpansionEntity;
use App\Models\ExpansionMission;
use App\Models\PlayerContentEntitlement;
use App\Services\ContentExpansionService;
use App\Services\TelemetryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpansionContentController extends Controller
{
    public function __construct(private ContentExpansionService $expansionService)
    {
    }

    /**
     * Public announcements for PUBLISHED expansion modules only.
     */
    public function announcements(): JsonResponse
    {
        if (!$this->expansionService->isFeatureFlagEnabled('expansion_enabled')) {
            return response()->json(['status' => 'success', 'announcements' => []]);
        }

        $now = now();
        $modules = ContentModule::where('status', 'published')
            ->where('announcement_enabled', true)
            ->where(function ($q) use ($now) {
                $q->whereNull('publish_at')->orWhere('publish_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('unpublish_at')->orWhere('unpublish_at', '>', $now);
            })
            ->orderByDesc('published_at')
            ->get(['module_key', 'title', 'version', 'content_type', 'access_model', 'announcement_title', 'announcement_body', 'media_refs', 'published_at']);

        return response()->json([
            'status' => 'success',
            'announcements' => $modules,
        ]);
    }

    /**
     * Authenticated player list of PUBLISHED expansion modules and caller access status.
     * Draft/in_development/QA/archived modules are strictly hidden.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $masterEnabled = $this->expansionService->isFeatureFlagEnabled('expansion_enabled');

        if (!$masterEnabled) {
            return response()->json([
                'status' => 'success',
                'expansion_enabled' => false,
                'modules' => [],
            ]);
        }

        $now = now();
        $modules = ContentModule::where('status', 'published')
            ->where(function ($q) use ($now) {
                $q->whereNull('publish_at')->orWhere('publish_at', '<=', $now);
            })
            ->where(function ($q) use ($now) {
                $q->whereNull('unpublish_at')->orWhere('unpublish_at', '>', $now);
            })
            ->withCount(['worlds', 'chapters', 'missions'])
            ->orderByDesc('published_at')
            ->get()
            ->filter(fn (ContentModule $m) => $this->expansionService->isFeatureFlagEnabled($m->feature_flag_key))
            ->map(function (ContentModule $module) use ($user) {
                $access = $this->expansionService->evaluateEntitlement($user, $module);
                return [
                    'module_key' => $module->module_key,
                    'title' => $module->title,
                    'version' => $module->version,
                    'description' => $module->description,
                    'story_category' => $module->story_category,
                    'content_type' => $module->content_type,
                    'access_model' => $module->access_model,
                    'required_game_version' => $module->required_game_version,
                    'prerequisites' => $module->prerequisites ?? [],
                    'media_refs' => $module->media_refs ?? [],
                    'localization_keys' => $module->localization_keys ?? [],
                    'worlds_count' => $module->worlds_count,
                    'chapters_count' => $module->chapters_count,
                    'missions_count' => $module->missions_count,
                    'entitlement' => $access,
                ];
            })
            ->values();

        return response()->json([
            'status' => 'success',
            'expansion_enabled' => true,
            'modules' => $modules,
        ]);
    }

    /**
     * Full published module manifest (worlds, chapters, missions, sanitized entities).
     */
    public function show(Request $request, string $moduleKey): JsonResponse
    {
        $user = $request->user();
        $module = ContentModule::where('module_key', $moduleKey)->firstOrFail();

        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $entitlement = $this->expansionService->assertPlayerEntitlement($user, $module);

        $slot = max(1, min(4, (int) ($request->query('slot') ?? $request->query('save_slot') ?? 1)));
        $state = $this->expansionService->getOrCreateState($user, $module, $slot, false);

        $worlds = $module->worlds()->where('status', 'published')->get();
        $chapters = $module->chapters()->where('status', 'published')->get();
        $missions = $module->missions()->where('status', 'published')->get();
        $entities = $module->entities()
            ->where('status', 'published')
            ->get()
            ->map(fn (ExpansionEntity $e) => $this->expansionService->sanitizeEntityForPlayer($e))
            ->values();

        TelemetryService::record(
            'EXPANSION_ENTERED',
            $user->id,
            null,
            $slot,
            ['module_key' => $module->module_key]
        );

        return response()->json([
            'status' => 'success',
            'module' => [
                'module_key' => $module->module_key,
                'title' => $module->title,
                'version' => $module->version,
                'description' => $module->description,
                'content_type' => $module->content_type,
                'access_model' => $module->access_model,
                'localization_keys' => $module->localization_keys ?? [],
            ],
            'entitlement' => $entitlement,
            'worlds' => $worlds,
            'chapters' => $chapters,
            'missions' => $missions,
            'entities' => $entities,
            'player_state' => $state,
        ]);
    }

    /**
     * Caller entitlements list (never leaks private admin notes or other users).
     */
    public function myEntitlements(Request $request): JsonResponse
    {
        $entitlements = PlayerContentEntitlement::where('user_id', $request->user()->id)
            ->with('module:id,module_key,title,version,content_type,status')
            ->get()
            ->map(fn ($e) => [
                'module_key' => $e->module?->module_key,
                'module_title' => $e->module?->title,
                'entitlement_type' => $e->entitlement_type,
                'status' => $e->isActive() ? 'active' : $e->status,
                'granted_at' => $e->granted_at?->toIso8601String(),
                'expires_at' => $e->expires_at?->toIso8601String(),
            ]);

        return response()->json(['status' => 'success', 'entitlements' => $entitlements]);
    }

    /**
     * Retrieve slot-isolated expansion state (`schema_version` forward/backward safe).
     */
    public function getState(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'module_key' => 'required|string|max:80',
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $module = ContentModule::where('module_key', $validated['module_key'])->firstOrFail();
        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $this->expansionService->assertPlayerEntitlement($request->user(), $module);

        $state = $this->expansionService->getOrCreateState(
            $request->user(),
            $module,
            (int) ($validated['save_slot'] ?? 1),
            false
        );

        return response()->json(['status' => 'success', 'state' => $state]);
    }

    /**
     * Server-validated expansion mission state transition.
     */
    public function transitionMission(Request $request, string $missionKey): JsonResponse
    {
        $validated = $request->validate([
            'target_state' => 'required|string|in:' . implode(',', ExpansionMission::STATES),
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $mission = ExpansionMission::where('mission_key', $missionKey)
            ->where('status', 'published')
            ->with('module')
            ->firstOrFail();

        $module = $mission->module;
        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $this->expansionService->assertPlayerEntitlement($request->user(), $module);

        if (!$this->expansionService->isFeatureFlagEnabled('new_missions_enabled')) {
            abort(403, 'Expansion missions feature flag is currently disabled.');
        }

        $result = $this->expansionService->transitionMission(
            $request->user(),
            $module,
            $mission,
            (int) ($validated['save_slot'] ?? 1),
            $validated['target_state'],
            false
        );

        return response()->json(['status' => 'success', 'data' => $result]);
    }

    /**
     * Server-validated expansion puzzle submission (secret solution never exposed to client).
     */
    public function attemptPuzzle(Request $request, string $puzzleKey): JsonResponse
    {
        $validated = $request->validate([
            'solution' => 'required|string|max:200',
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $puzzle = ExpansionEntity::where('entity_type', 'puzzle')
            ->where('entity_key', $puzzleKey)
            ->where('status', 'published')
            ->with('module')
            ->firstOrFail();

        $module = $puzzle->module;
        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $this->expansionService->assertPlayerEntitlement($request->user(), $module);

        $result = $this->expansionService->attemptPuzzle(
            $request->user(),
            $module,
            $puzzle,
            (int) ($validated['save_slot'] ?? 1),
            $validated['solution'],
            false
        );

        return response()->json(['status' => 'success', 'data' => $result]);
    }

    /**
     * Duplicate-safe expansion collectible discovery.
     */
    public function collectItem(Request $request, string $collectibleKey): JsonResponse
    {
        $validated = $request->validate([
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $collectible = ExpansionEntity::where('entity_type', 'collectible')
            ->where('entity_key', $collectibleKey)
            ->where('status', 'published')
            ->with('module')
            ->firstOrFail();

        $module = $collectible->module;
        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $this->expansionService->assertPlayerEntitlement($request->user(), $module);

        $result = $this->expansionService->collectExpansionCollectible(
            $request->user(),
            $module,
            $collectible,
            (int) ($validated['save_slot'] ?? 1),
            false
        );

        return response()->json(['status' => 'success', 'data' => $result]);
    }

    /**
     * Grant an allowlisted expansion story flag ONLY if registered in dialogue/mission/cutscene entities for this module.
     */
    public function grantStoryFlag(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'module_key' => 'required|string|max:80',
            'flag' => 'required|string|max:80',
            'save_slot' => 'sometimes|integer|min:1|max:4',
        ]);

        $module = ContentModule::where('module_key', $validated['module_key'])->firstOrFail();
        $this->expansionService->checkModuleVisibilityForPlayer($module);
        $this->expansionService->assertPlayerEntitlement($request->user(), $module);

        $flag = $validated['flag'];
        $allowedFlags = collect();

        foreach ($module->entities()->where('status', 'published')->get() as $ent) {
            $cfg = $ent->config_payload ?? [];
            if (!empty($cfg['story_flags']) && is_array($cfg['story_flags'])) {
                $allowedFlags = $allowedFlags->merge($cfg['story_flags']);
            }
            if (!empty($cfg['grants_flag'])) {
                $allowedFlags->push($cfg['grants_flag']);
            }
            foreach ($cfg['branches'] ?? [] as $branch) {
                if (!empty($branch['consequence_flag'])) {
                    $allowedFlags->push($branch['consequence_flag']);
                }
            }
        }

        if (!$allowedFlags->contains($flag)) {
            abort(422, 'Arbitrary or unregistered expansion story flags cannot be submitted by clients.');
        }

        $slot = (int) ($validated['save_slot'] ?? 1);
        $state = $this->expansionService->getOrCreateState($request->user(), $module, $slot, false);
        $flags = $state->story_flags ?? [];
        if (!in_array($flag, $flags, true)) {
            $flags[] = $flag;
            $state->story_flags = array_values(array_unique($flags));
            $state->save();
        }

        $achievements = $this->expansionService->evaluateVerifiedAchievements($request->user(), $module, $state, false);

        return response()->json([
            'status' => 'success',
            'story_flags' => $state->story_flags,
            'unlocked_achievements' => $achievements,
        ]);
    }
}
