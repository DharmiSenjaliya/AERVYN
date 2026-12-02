<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\ContentModule;
use App\Models\ContentModuleVersion;
use App\Models\ExpansionChapter;
use App\Models\ExpansionEntity;
use App\Models\ExpansionMission;
use App\Models\ExpansionWorld;
use App\Models\PlayerContentEntitlement;
use App\Models\User;
use App\Services\ContentExpansionService;
use App\Services\ExpansionAnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminExpansionController extends Controller
{
    public function __construct(
        private ContentExpansionService $expansionService,
        private ExpansionAnalyticsService $analyticsService
    ) {
    }

    public function overview(): JsonResponse
    {
        $modules = ContentModule::withCount(['worlds', 'chapters', 'missions', 'entities', 'entitlements'])
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'success' => true,
            'modules' => $modules,
            'worlds' => ExpansionWorld::orderBy('display_order')->get(),
            'chapters' => ExpansionChapter::orderBy('chapter_number')->get(),
            'missions' => ExpansionMission::orderBy('sort_order')->get(),
            'entities' => ExpansionEntity::orderBy('id')->get(),
            'enums' => [
                'statuses' => ContentModule::STATUSES,
                'content_types' => ContentModule::CONTENT_TYPES,
                'access_models' => ContentModule::ACCESS_MODELS,
                'mission_types' => ExpansionMission::MISSION_TYPES,
                'objective_types' => ExpansionMission::OBJECTIVE_TYPES,
                'entity_types' => ExpansionEntity::ENTITY_TYPES,
                'entitlement_types' => PlayerContentEntitlement::TYPES,
            ],
        ]);
    }

    public function storeModule(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'module_key' => 'required|string|max:80|regex:/^[a-z0-9_]+$/|unique:content_modules,module_key',
            'title' => 'required|string|max:160',
            'version' => 'sometimes|string|max:32',
            'description' => 'nullable|string|max:2000',
            'story_category' => 'sometimes|string|max:64',
            'content_type' => 'required|string|in:' . implode(',', ContentModule::CONTENT_TYPES),
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
            'access_model' => 'required|string|in:' . implode(',', ContentModule::ACCESS_MODELS),
            'required_game_version' => 'sometimes|string|max:32',
            'prerequisites' => 'nullable|array',
            'media_refs' => 'nullable|array',
            'feature_flag_key' => 'nullable|string|max:64',
            'announcement_enabled' => 'sometimes|boolean',
            'announcement_title' => 'nullable|string|max:160',
            'announcement_body' => 'nullable|string|max:2000',
            'publish_at' => 'nullable|date',
            'unpublish_at' => 'nullable|date|after:publish_at',
            'localization_keys' => 'nullable|array',
            'metadata' => 'nullable|array',
        ]);

        $validated['created_by'] = $request->user()->id;
        $validated['status'] = $validated['status'] ?? 'draft';
        if ($validated['status'] === 'published') {
            $validated['published_at'] = now();
        }

        $module = ContentModule::create($validated);
        $this->expansionService->createVersionSnapshot($module, 'Initial module creation', $request->user()->id);

        AdminActivityLog::log('create_expansion_module', 'ContentModule', (string) $module->id, ['module_key' => $module->module_key]);

        return response()->json(['success' => true, 'module' => $module], 201);
    }

    public function updateModule(Request $request, int $id): JsonResponse
    {
        $module = ContentModule::findOrFail($id);

        $validated = $request->validate([
            'title' => 'sometimes|string|max:160',
            'version' => 'sometimes|string|max:32',
            'description' => 'nullable|string|max:2000',
            'content_type' => 'sometimes|string|in:' . implode(',', ContentModule::CONTENT_TYPES),
            'access_model' => 'sometimes|string|in:' . implode(',', ContentModule::ACCESS_MODELS),
            'required_game_version' => 'sometimes|string|max:32',
            'prerequisites' => 'nullable|array',
            'media_refs' => 'nullable|array',
            'feature_flag_key' => 'nullable|string|max:64',
            'announcement_enabled' => 'sometimes|boolean',
            'announcement_title' => 'nullable|string|max:160',
            'announcement_body' => 'nullable|string|max:2000',
            'publish_at' => 'nullable|date',
            'unpublish_at' => 'nullable|date',
            'localization_keys' => 'nullable|array',
            'metadata' => 'nullable|array',
        ]);

        $module->update($validated);
        AdminActivityLog::log('update_expansion_module', 'ContentModule', (string) $module->id, ['version' => $module->version]);

        return response()->json(['success' => true, 'module' => $module->fresh()]);
    }

    public function transitionModuleStatus(Request $request, int $id): JsonResponse
    {
        $module = ContentModule::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|string|in:' . implode(',', ContentModule::STATUSES),
            'publish_at' => 'nullable|date',
            'unpublish_at' => 'nullable|date',
            'change_summary' => 'nullable|string|max:255',
            'cascade_children' => 'sometimes|boolean',
        ]);

        $updates = ['status' => $validated['status']];
        if (array_key_exists('publish_at', $validated)) {
            $updates['publish_at'] = $validated['publish_at'];
        }
        if (array_key_exists('unpublish_at', $validated)) {
            $updates['unpublish_at'] = $validated['unpublish_at'];
        }
        if ($validated['status'] === 'published' && !$module->published_at) {
            $updates['published_at'] = now();
        }

        $module->update($updates);

        if (!empty($validated['cascade_children'])) {
            $childStatus = $validated['status'];
            ExpansionWorld::where('module_id', $module->id)->update(['status' => $childStatus]);
            ExpansionChapter::where('module_id', $module->id)->update(['status' => $childStatus]);
            ExpansionMission::where('module_id', $module->id)->update(['status' => $childStatus]);
            ExpansionEntity::where('module_id', $module->id)->update(['status' => $childStatus]);
        }

        $this->expansionService->createVersionSnapshot(
            $module->fresh(),
            $validated['change_summary'] ?? "Status changed to {$validated['status']}",
            $request->user()->id
        );

        AdminActivityLog::log(
            'transition_expansion_status',
            'ContentModule',
            (string) $module->id,
            ['status' => $validated['status'], 'cascade_children' => (bool) ($validated['cascade_children'] ?? false)]
        );

        return response()->json(['success' => true, 'module' => $module->fresh()]);
    }

    public function versions(int $id): JsonResponse
    {
        $module = ContentModule::findOrFail($id);
        return response()->json(['success' => true, 'versions' => $module->versions]);
    }

    public function createVersion(Request $request, int $id): JsonResponse
    {
        $module = ContentModule::findOrFail($id);
        $validated = $request->validate([
            'version' => 'required|string|max:32',
            'change_summary' => 'required|string|max:255',
        ]);

        $module->update(['version' => $validated['version']]);
        $ver = $this->expansionService->createVersionSnapshot($module->fresh(), $validated['change_summary'], $request->user()->id);

        return response()->json(['success' => true, 'version' => $ver], 201);
    }

    public function rollbackVersion(Request $request, int $id, int $versionId): JsonResponse
    {
        $module = ContentModule::findOrFail($id);
        $version = ContentModuleVersion::where('module_id', $module->id)->findOrFail($versionId);
        $restored = $this->expansionService->rollbackToVersion($module, $version, $request->user()->id);

        return response()->json(['success' => true, 'module' => $restored]);
    }

    public function storeWorld(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'world_key' => 'required|string|max:80|regex:/^[a-z0-9_]+$/|unique:expansion_worlds,world_key',
            'module_id' => 'required|exists:content_modules,id',
            'name' => 'required|string|max:160',
            'description' => 'nullable|string|max:2000',
            'timeline_label' => 'nullable|string|max:120',
            'environment_type' => 'nullable|string|max:80',
            'lighting_profile' => 'nullable|array',
            'weather_profile' => 'nullable|array',
            'music_profile' => 'nullable|array',
            'ambient_audio_profile' => 'nullable|array',
            'unlock_requirements' => 'nullable|array',
            'completion_requirements' => 'nullable|array',
            'story_flag_prefix' => 'nullable|string|max:64',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
            'display_order' => 'sometimes|integer|min:1|max:999',
        ]);

        $world = ExpansionWorld::create($validated);
        AdminActivityLog::log('create_expansion_world', 'ExpansionWorld', (string) $world->id, ['world_key' => $world->world_key]);

        return response()->json(['success' => true, 'world' => $world], 201);
    }

    public function updateWorld(Request $request, int $id): JsonResponse
    {
        $world = ExpansionWorld::findOrFail($id);
        $validated = $request->validate([
            'name' => 'sometimes|string|max:160',
            'description' => 'nullable|string|max:2000',
            'timeline_label' => 'nullable|string|max:120',
            'environment_type' => 'nullable|string|max:80',
            'lighting_profile' => 'nullable|array',
            'weather_profile' => 'nullable|array',
            'music_profile' => 'nullable|array',
            'ambient_audio_profile' => 'nullable|array',
            'unlock_requirements' => 'nullable|array',
            'completion_requirements' => 'nullable|array',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
            'display_order' => 'sometimes|integer|min:1|max:999',
        ]);

        $world->update($validated);
        return response()->json(['success' => true, 'world' => $world->fresh()]);
    }

    public function storeChapter(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'chapter_key' => 'required|string|max:80|unique:expansion_chapters,chapter_key',
            'module_id' => 'required|exists:content_modules,id',
            'world_id' => 'nullable|exists:expansion_worlds,id',
            'chapter_number' => 'required|integer|min:1|max:100',
            'title' => 'required|string|max:160',
            'synopsis' => 'nullable|string|max:2000',
            'required_flags' => 'nullable|array',
            'completion_flags' => 'nullable|array',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
        ]);

        $chapter = ExpansionChapter::create($validated);
        return response()->json(['success' => true, 'chapter' => $chapter], 201);
    }

    public function storeMission(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mission_key' => 'required|string|max:80|regex:/^[a-z0-9_]+$/|unique:expansion_missions,mission_key',
            'module_id' => 'required|exists:content_modules,id',
            'world_id' => 'nullable|exists:expansion_worlds,id',
            'chapter_id' => 'nullable|exists:expansion_chapters,id',
            'mission_type' => 'required|string|in:' . implode(',', ExpansionMission::MISSION_TYPES),
            'title' => 'required|string|max:160',
            'description' => 'nullable|string|max:2000',
            'objectives' => 'nullable|array',
            'required_flags' => 'nullable|array',
            'grant_flags_on_complete' => 'nullable|array',
            'xp_reward' => 'sometimes|integer|min:0|max:5000',
            'is_replayable' => 'sometimes|boolean',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
            'sort_order' => 'sometimes|integer|min:1|max:999',
        ]);

        $mission = ExpansionMission::create($validated);
        return response()->json(['success' => true, 'mission' => $mission], 201);
    }

    public function updateMission(Request $request, int $id): JsonResponse
    {
        $mission = ExpansionMission::findOrFail($id);
        $validated = $request->validate([
            'mission_type' => 'sometimes|string|in:' . implode(',', ExpansionMission::MISSION_TYPES),
            'title' => 'sometimes|string|max:160',
            'description' => 'nullable|string|max:2000',
            'objectives' => 'nullable|array',
            'required_flags' => 'nullable|array',
            'grant_flags_on_complete' => 'nullable|array',
            'xp_reward' => 'sometimes|integer|min:0|max:5000',
            'is_replayable' => 'sometimes|boolean',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
            'sort_order' => 'sometimes|integer|min:1|max:999',
        ]);

        $mission->update($validated);
        return response()->json(['success' => true, 'mission' => $mission->fresh()]);
    }

    public function storeEntity(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'module_id' => 'required|exists:content_modules,id',
            'world_id' => 'nullable|exists:expansion_worlds,id',
            'entity_type' => 'required|string|in:' . implode(',', ExpansionEntity::ENTITY_TYPES),
            'entity_key' => 'required|string|max:80|regex:/^[a-z0-9_]+$/',
            'title' => 'required|string|max:160',
            'description' => 'nullable|string|max:2000',
            'config_payload' => 'nullable|array',
            'voice_ready_refs' => 'nullable|array',
            'localization_keys' => 'nullable|array',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
        ]);

        if (ExpansionEntity::where('entity_type', $validated['entity_type'])->where('entity_key', $validated['entity_key'])->exists()) {
            abort(422, 'Entity key already exists for this entity type.');
        }

        if ($validated['entity_type'] === 'puzzle' && !empty($validated['config_payload']['expected_solution'])) {
            $validated['config_payload']['solution_hash'] = hash('sha256', trim((string) $validated['config_payload']['expected_solution']));
            unset($validated['config_payload']['expected_solution']);
        }

        $validated['created_by'] = $request->user()->id;
        $entity = ExpansionEntity::create($validated);

        return response()->json(['success' => true, 'entity' => $entity], 201);
    }

    public function updateEntity(Request $request, int $id): JsonResponse
    {
        $entity = ExpansionEntity::findOrFail($id);
        $validated = $request->validate([
            'title' => 'sometimes|string|max:160',
            'description' => 'nullable|string|max:2000',
            'config_payload' => 'nullable|array',
            'voice_ready_refs' => 'nullable|array',
            'localization_keys' => 'nullable|array',
            'status' => 'sometimes|string|in:' . implode(',', ContentModule::STATUSES),
        ]);

        if ($entity->entity_type === 'puzzle' && !empty($validated['config_payload']['expected_solution'])) {
            $validated['config_payload']['solution_hash'] = hash('sha256', trim((string) $validated['config_payload']['expected_solution']));
            unset($validated['config_payload']['expected_solution']);
        }

        $entity->update($validated);
        return response()->json(['success' => true, 'entity' => $entity->fresh()]);
    }

    public function deleteEntity(int $id): JsonResponse
    {
        $entity = ExpansionEntity::findOrFail($id);
        $entity->delete();
        return response()->json(['success' => true, 'message' => 'Entity deleted cleanly.']);
    }

    public function entitlements(): JsonResponse
    {
        $list = PlayerContentEntitlement::with(['user:id,name,email', 'module:id,module_key,title'])
            ->orderByDesc('id')
            ->limit(200)
            ->get();

        return response()->json(['success' => true, 'entitlements' => $list]);
    }

    public function grantEntitlement(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => 'nullable|exists:users,id',
            'email' => 'nullable|email',
            'module_id' => 'required|exists:content_modules,id',
            'entitlement_type' => 'required|string|in:' . implode(',', PlayerContentEntitlement::TYPES),
            'source' => 'sometimes|string|max:80',
            'expires_at' => 'nullable|date',
        ]);

        $targetUser = null;
        if (!empty($validated['user_id'])) {
            $targetUser = User::findOrFail($validated['user_id']);
        } elseif (!empty($validated['email'])) {
            $targetUser = User::where('email', $validated['email'])->firstOrFail();
        } else {
            abort(422, 'Specify user_id or email.');
        }

        $entitlement = PlayerContentEntitlement::updateOrCreate(
            ['user_id' => $targetUser->id, 'module_id' => $validated['module_id']],
            [
                'entitlement_type' => $validated['entitlement_type'],
                'source' => $validated['source'] ?? 'admin_grant',
                'status' => 'active',
                'granted_at' => now(),
                'expires_at' => $validated['expires_at'] ?? null,
                'granted_by' => $request->user()->id,
            ]
        );

        AdminActivityLog::log(
            'grant_expansion_entitlement',
            'PlayerContentEntitlement',
            (string) $entitlement->id,
            ['target_user_id' => $targetUser->id, 'module_id' => $validated['module_id']]
        );

        return response()->json(['success' => true, 'entitlement' => $entitlement->load(['user:id,name,email', 'module:id,module_key,title'])], 201);
    }

    public function revokeEntitlement(int $id): JsonResponse
    {
        $entitlement = PlayerContentEntitlement::findOrFail($id);
        $entitlement->update(['status' => 'revoked']);
        AdminActivityLog::log('revoke_expansion_entitlement', 'PlayerContentEntitlement', (string) $entitlement->id);

        return response()->json(['success' => true, 'entitlement' => $entitlement->fresh()]);
    }

    /**
     * Isolated Admin Preview — never modifies real player progress or grants real user XP.
     */
    public function previewModule(Request $request, int $id): JsonResponse
    {
        $module = ContentModule::with(['worlds', 'chapters', 'missions', 'entities'])->findOrFail($id);
        $previewState = $this->expansionService->getOrCreateState($request->user(), $module, 1, true);

        return response()->json([
            'success' => true,
            'is_isolated_preview' => true,
            'module' => $module,
            'preview_state' => $previewState,
        ]);
    }

    public function simulatePreviewAction(Request $request, int $id): JsonResponse
    {
        $module = ContentModule::findOrFail($id);
        $validated = $request->validate([
            'action' => 'required|in:transition_mission,attempt_puzzle,collect_item,reset_preview',
            'target_key' => 'nullable|string|max:80',
            'value' => 'nullable|string|max:200',
        ]);

        if ($validated['action'] === 'reset_preview') {
            $state = $this->expansionService->getOrCreateState($request->user(), $module, 1, true);
            $state->update([
                'mission_states' => [],
                'story_flags' => [],
                'puzzle_states' => [],
                'discovered_collectibles' => [],
                'unlocked_achievements' => [],
                'boss_attempts' => [],
                'expansion_xp' => 0,
            ]);
            return response()->json(['success' => true, 'preview_state' => $state->fresh()]);
        }

        if ($validated['action'] === 'transition_mission') {
            $mission = ExpansionMission::where('module_id', $module->id)->where('mission_key', $validated['target_key'])->firstOrFail();
            $res = $this->expansionService->transitionMission($request->user(), $module, $mission, 1, $validated['value'] ?? 'active', true);
            return response()->json(['success' => true, 'result' => $res]);
        }

        if ($validated['action'] === 'attempt_puzzle') {
            $puzzle = ExpansionEntity::where('module_id', $module->id)->where('entity_type', 'puzzle')->where('entity_key', $validated['target_key'])->firstOrFail();
            $res = $this->expansionService->attemptPuzzle($request->user(), $module, $puzzle, 1, $validated['value'] ?? '', true);
            return response()->json(['success' => true, 'result' => $res]);
        }

        $col = ExpansionEntity::where('module_id', $module->id)->where('entity_type', 'collectible')->where('entity_key', $validated['target_key'])->firstOrFail();
        $res = $this->expansionService->collectExpansionCollectible($request->user(), $module, $col, 1, true);
        return response()->json(['success' => true, 'result' => $res]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $filters = $request->only(['module_key', 'world_key', 'mission_key', 'from', 'to', 'completion_state']);
        $data = $this->analyticsService->getFilteredAnalytics($filters);

        return response()->json(['success' => true, 'analytics' => $data]);
    }
}
