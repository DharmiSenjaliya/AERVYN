<?php

namespace Tests\Feature;

use App\Models\ContentModule;
use App\Models\GameSetting;
use App\Models\PlayerProgress;
use App\Models\User;
use Database\Seeders\ExpansionFrameworkSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class V12ContentExpansionFrameworkTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ExpansionFrameworkSeeder::class);
        Cache::forget('aervyn_public_features');
    }

    private function createAdmin(): User
    {
        return User::factory()->create(['role' => 'admin', 'is_active' => true, 'xp' => 100]);
    }

    private function createPlayer(): User
    {
        return User::factory()->create(['role' => 'player', 'is_active' => true, 'xp' => 100]);
    }

    public function test_non_admin_blocked_and_unpublished_modules_hidden_from_players(): void
    {
        $this->getJson('/api/admin/expansions/overview')->assertStatus(401);
        $this->getJson('/api/expansions/modules')->assertStatus(401);

        $player = $this->createPlayer();
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/expansions/overview')->assertStatus(403);
        $this->actingAs($player, 'sanctum')->postJson('/api/admin/expansions/modules', ['module_key' => 'hack'])->assertStatus(403);

        // Even if expansion_enabled is true, seeded module echoes_beyond_time is in_development -> must remain hidden
        GameSetting::set('feature_expansion_enabled', 'true', 'test', 'features');
        Cache::forget('aervyn_public_features');

        $list = $this->actingAs($player, 'sanctum')->getJson('/api/expansions/modules')->assertStatus(200);
        $this->assertCount(0, $list->json('modules'));

        $this->actingAs($player, 'sanctum')
            ->getJson('/api/expansions/modules/echoes_beyond_time')
            ->assertStatus(404);

        $ann = $this->getJson('/api/config/expansion-announcements')->assertStatus(200);
        $this->assertCount(0, $ann->json('announcements'));
    }

    public function test_admin_module_crud_versioning_rollback_and_entitlement_gating(): void
    {
        $admin = $this->createAdmin();
        $player = $this->createPlayer();

        GameSetting::set('feature_expansion_enabled', 'true', 'test', 'features');
        Cache::forget('aervyn_public_features');

        $createRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/expansions/modules', [
            'module_key' => 'qa_chronicle_dlc',
            'title' => 'QA Chronicle DLC',
            'version' => '1.2.0',
            'content_type' => 'optional_dlc',
            'access_model' => 'optional_dlc',
            'feature_flag_key' => 'expansion_enabled',
        ])->assertStatus(201);

        $modId = $createRes->json('module.id');

        // Bump version -> 1.2.1 then roll back safely to 1.2.0 without deleting version history
        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/modules/{$modId}/versions", [
            'version' => '1.2.1',
            'change_summary' => 'Balance update',
        ])->assertStatus(201);

        $versions = $this->actingAs($admin, 'sanctum')->getJson("/api/admin/expansions/modules/{$modId}/versions")->assertStatus(200)->json('versions');
        $this->assertCount(2, $versions);
        $v1 = collect($versions)->firstWhere('version', '1.2.0');

        $rollback = $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/modules/{$modId}/rollback/{$v1['id']}")->assertStatus(200);
        $this->assertSame('1.2.0', $rollback->json('module.version'));

        // Publish module + check DLC entitlement requirement
        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/modules/{$modId}/status", [
            'status' => 'published',
        ])->assertStatus(200);

        // Player lacks entitlement -> 403 on module detail
        $this->actingAs($player, 'sanctum')->getJson('/api/expansions/modules/qa_chronicle_dlc')->assertStatus(403);

        // Admin grants entitlement -> 200 access
        $entRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/expansions/entitlements', [
            'user_id' => $player->id,
            'module_id' => $modId,
            'entitlement_type' => 'optional_dlc',
        ])->assertStatus(201);
        $entId = $entRes->json('entitlement.id');

        $this->actingAs($player, 'sanctum')->getJson('/api/expansions/modules/qa_chronicle_dlc')->assertStatus(200);

        // Revoke entitlement -> blocked again (403)
        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/entitlements/{$entId}/revoke")->assertStatus(200);
        $this->actingAs($player, 'sanctum')->getJson('/api/expansions/modules/qa_chronicle_dlc')->assertStatus(403);
    }

    public function test_mission_state_machine_puzzles_collectibles_flags_and_anti_cheat(): void
    {
        $admin = $this->createAdmin();
        $player = $this->createPlayer();

        GameSetting::set('feature_expansion_enabled', 'true', 'test', 'features');
        GameSetting::set('feature_new_missions_enabled', 'true', 'test', 'features');
        Cache::forget('aervyn_public_features');

        $module = ContentModule::where('module_key', 'echoes_beyond_time')->firstOrFail();

        // Publish Echoes Beyond Time as 'free' for controlled QA test
        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/expansions/modules/{$module->id}", [
            'access_model' => 'free',
        ])->assertStatus(200);

        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/modules/{$module->id}/status", [
            'status' => 'published',
            'cascade_children' => true,
        ])->assertStatus(200);

        // Confirm secret puzzle hash is stripped from player view
        $detail = $this->actingAs($player, 'sanctum')->getJson('/api/expansions/modules/echoes_beyond_time')->assertStatus(200);
        $puzzle = collect($detail->json('entities'))->firstWhere('entity_key', 'exp_puz_chrono_cipher');
        $this->assertNotNull($puzzle);
        $this->assertArrayNotHasKey('solution_hash', $puzzle['config_payload']);

        // Arbitrary unallowlisted flag rejected (422)
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/flags/grant', [
            'module_key' => 'echoes_beyond_time',
            'flag' => 'forged_cheat_flag',
        ])->assertStatus(422);

        // Invalid mission transition available -> mission_complete rejected (422)
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'mission_complete',
        ])->assertStatus(422);

        // Valid state transitions award XP once only
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'active',
        ])->assertStatus(200);
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'objective_complete',
        ])->assertStatus(200);
        $finish1 = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'mission_complete',
        ])->assertStatus(200);
        $this->assertSame(400, $finish1->json('data.xp_awarded'));

        // Repeat replay awards 0 XP
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'replayable',
        ])->assertStatus(200);
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'active',
        ])->assertStatus(200);
        $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'objective_complete',
        ])->assertStatus(200);
        $finish2 = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/missions/exp_m1_residual_signal/transition', [
            'target_state' => 'mission_complete',
        ])->assertStatus(200);
        $this->assertSame(0, $finish2->json('data.xp_awarded'));

        // Wrong & right puzzle attempts
        $wrongPuz = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/puzzles/exp_puz_chrono_cipher/attempt', [
            'solution' => 'WRONG-CODE',
        ])->assertStatus(200);
        $this->assertFalse($wrongPuz->json('data.solved'));

        $rightPuz = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/puzzles/exp_puz_chrono_cipher/attempt', [
            'solution' => 'ECHO-3-1-4',
        ])->assertStatus(200);
        $this->assertTrue($rightPuz->json('data.solved'));
        $this->assertSame(150, $rightPuz->json('data.xp_awarded'));

        // Collectible duplicate-reward prevention
        $col1 = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/collectibles/exp_col_lost_page_01/collect')->assertStatus(200);
        $this->assertFalse($col1->json('data.already_collected'));
        $this->assertSame(75, $col1->json('data.xp_awarded'));

        $col2 = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/collectibles/exp_col_lost_page_01/collect')->assertStatus(200);
        $this->assertTrue($col2->json('data.already_collected'));
        $this->assertSame(0, $col2->json('data.xp_awarded'));

        // Registered cutscene story flag triggers verified achievement unlock
        $flagRes = $this->actingAs($player, 'sanctum')->postJson('/api/expansions/flags/grant', [
            'module_key' => 'echoes_beyond_time',
            'flag' => 'exp_tc_entered_city',
        ])->assertStatus(200);
        $this->assertContains('exp_ach_timeless_city', $flagRes->json('unlocked_achievements'));
    }

    public function test_isolated_admin_preview_and_base_campaign_save_compatibility(): void
    {
        $admin = $this->createAdmin();
        $player = $this->createPlayer();
        $module = ContentModule::where('module_key', 'echoes_beyond_time')->firstOrFail();

        // Create base v1.0/v1.1 save in slot 1
        PlayerProgress::create([
            'user_id' => $player->id,
            'save_slot' => 1,
            'world_id' => 'world_1',
            'current_mission' => 'Awakening the Keystone',
            'current_step' => 4,
            'is_completed' => false,
            'playtime_seconds' => 300,
        ]);

        // Isolated preview must NOT touch admin's real XP or create real player progress rows
        $beforeXp = $admin->xp;
        $this->actingAs($admin, 'sanctum')->getJson("/api/admin/expansions/modules/{$module->id}/preview")->assertStatus(200);
        $sim = $this->actingAs($admin, 'sanctum')->postJson("/api/admin/expansions/modules/{$module->id}/preview-simulate", [
            'action' => 'collect_item',
            'target_key' => 'exp_col_echo_crystal_01',
        ])->assertStatus(200);
        $this->assertSame(75, $sim->json('result.xp_awarded'));
        $this->assertSame($beforeXp, $admin->fresh()->xp);

        // Verify base game endpoint remains backward-compatible and untouched
        $baseState = $this->actingAs($player, 'sanctum')->getJson('/api/game/state?world=world_1&slot=1')->assertStatus(200);
        $this->assertSame(4, $baseState->json('data.current_step') ?? $baseState->json('progress.current_step'));

        // Verify real-data expansion analytics reports honestly
        $analytics = $this->actingAs($admin, 'sanctum')->getJson('/api/admin/expansions/analytics')->assertStatus(200);
        $this->assertSame(0, $analytics->json('analytics.summary.unique_participants'));
        $this->assertSame('Insufficient data', $analytics->json('analytics.status_label'));
    }
}
