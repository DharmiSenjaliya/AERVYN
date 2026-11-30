<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\PlayerProgress;
use App\Models\SideMission;
use App\Models\Collectible;
use App\Models\Secret;
use App\Models\ChallengeDefinition;
use App\Models\PlayerSideMission;
use App\Models\PlayerCollectible;
use App\Models\PlayerSecret;
use App\Models\PlayerChallenge;
use App\Models\NewGamePlusProfile;
use Database\Seeders\SideMissionsAndCollectiblesSeeder;

class SideContentAndReplayabilityTest extends TestCase
{
    protected User $player;
    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(SideMissionsAndCollectiblesSeeder::class);

        $this->player = User::factory()->create([
            'role' => 'player',
            'xp' => 500,
            'level' => 2,
            'is_active' => true,
            'is_banned' => false,
        ]);

        $this->admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
            'is_banned' => false,
        ]);

        // Clean player's progress
        PlayerProgress::where('user_id', $this->player->id)->delete();
        PlayerSideMission::where('user_id', $this->player->id)->delete();
        PlayerCollectible::where('user_id', $this->player->id)->delete();
        PlayerSecret::where('user_id', $this->player->id)->delete();
        PlayerChallenge::where('user_id', $this->player->id)->delete();
        NewGamePlusProfile::where('user_id', $this->player->id)->delete();
    }

    public function test_unauthenticated_requests_are_blocked(): void
    {
        $this->getJson('/api/game/side-missions')->assertStatus(401);
        $this->getJson('/api/game/collectibles')->assertStatus(401);
        $this->getJson('/api/game/secrets')->assertStatus(401);
        $this->getJson('/api/game/world-completion')->assertStatus(401);
    }

    public function test_player_can_list_side_missions_and_start_mission(): void
    {
        $res = $this->actingAs($this->player)->getJson('/api/game/side-missions?world_id=world_1');
        $res->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['side_missions' => [['id', 'title', 'status', 'objectives']]]);

        $missionId = 'sm_w1_forgotten_watch';
        $startRes = $this->actingAs($this->player)->postJson("/api/game/side-missions/{$missionId}/start");
        $startRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'side_mission' => ['status' => 'active']
            ]);
    }

    public function test_player_can_update_objective_and_complete_side_mission(): void
    {
        $missionId = 'sm_w1_forgotten_watch';
        $this->actingAs($this->player)->postJson("/api/game/side-missions/{$missionId}/start");

        $objRes = $this->actingAs($this->player)->postJson("/api/game/side-missions/{$missionId}/objective", [
            'objective_index' => 1
        ]);
        $objRes->assertStatus(200)
            ->assertJson(['success' => true, 'current_objective_index' => 2]);

        $initialXp = $this->player->fresh()->xp;

        $completeRes = $this->actingAs($this->player)->postJson("/api/game/side-missions/{$missionId}/complete");
        $completeRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'is_first_completion' => true
            ]);

        $this->assertGreaterThan($initialXp, $this->player->fresh()->xp);

        // Replay completed mission gives limited replay XP
        $repeatRes = $this->actingAs($this->player)->postJson("/api/game/side-missions/{$missionId}/complete");
        $repeatRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'is_first_completion' => false,
                'xp_awarded' => 30
            ]);
    }

    public function test_player_can_collect_items_and_duplicate_collection_is_prevented(): void
    {
        $listRes = $this->actingAs($this->player)->getJson('/api/game/collectibles?world_id=world_1');
        $listRes->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['collectibles', 'categories']);

        $collectibleId = 'col_w1_shard_01';
        $collectRes = $this->actingAs($this->player)->postJson("/api/game/collectibles/{$collectibleId}/collect");
        $collectRes->assertStatus(200)
            ->assertJson(['success' => true, 'already_collected' => false]);

        $this->assertDatabaseHas('player_collectibles', [
            'user_id' => $this->player->id,
            'collectible_id' => $collectibleId,
        ]);

        // Second pickup does not duplicate reward
        $dupeRes = $this->actingAs($this->player)->postJson("/api/game/collectibles/{$collectibleId}/collect");
        $dupeRes->assertStatus(200)
            ->assertJson(['success' => true, 'already_collected' => true]);
    }

    public function test_player_can_discover_secrets(): void
    {
        $secretId = 'sec_w1_hidden_alcove';
        $res = $this->actingAs($this->player)->postJson("/api/game/secrets/{$secretId}/discover");
        $res->assertStatus(200)
            ->assertJson(['success' => true, 'already_discovered' => false]);

        $this->assertDatabaseHas('player_secrets', [
            'user_id' => $this->player->id,
            'secret_id' => $secretId,
        ]);

        $dupeRes = $this->actingAs($this->player)->postJson("/api/game/secrets/{$secretId}/discover");
        $dupeRes->assertStatus(200)
            ->assertJson(['success' => true, 'already_discovered' => true]);
    }

    public function test_world_completion_summary_calculation(): void
    {
        $res = $this->actingAs($this->player)->getJson('/api/game/world-completion');
        $res->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure([
                'overall_completion_percent',
                'worlds' => [
                    'world_1' => ['main_missions', 'side_missions', 'collectibles', 'secrets', 'completion_percent'],
                    'world_2',
                    'world_3',
                    'world_final'
                ]
            ]);
    }

    public function test_replay_summary_and_challenge_submission(): void
    {
        $replayRes = $this->actingAs($this->player)->getJson('/api/game/replay/summary');
        $replayRes->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['main_missions', 'side_missions', 'boss', 'cinematics']);

        $challengeId = 'ch_w1_time_trial_courtyard';
        $subRes = $this->actingAs($this->player)->postJson("/api/game/challenges/{$challengeId}/submit", [
            'score' => 40 // Target is 45, so 40 is successful
        ]);
        $subRes->assertStatus(200)
            ->assertJson(['success' => true, 'is_successful' => true, 'first_time_complete' => true]);
    }

    public function test_new_game_plus_lifecycle(): void
    {
        // 1. Before campaign completion, player is not eligible
        $statusRes = $this->actingAs($this->player)->getJson('/api/game/ng-plus/status');
        $statusRes->assertStatus(200)->assertJson(['is_eligible' => false]);

        $attemptStart = $this->actingAs($this->player)->postJson('/api/game/ng-plus/start', ['source_slot' => 1]);
        $attemptStart->assertStatus(403);

        // 2. Mark slot 1 campaign completed
        PlayerProgress::create([
            'user_id' => $this->player->id,
            'save_slot' => 1,
            'world_id' => 'world_final',
            'campaign_completed' => true,
            'ending_selected' => 'ending_a',
            'unlocked_abilities' => ['time_pulse', 'chrono_dash', 'temporal_slow'],
        ]);

        $eligibleRes = $this->actingAs($this->player)->getJson('/api/game/ng-plus/status');
        $eligibleRes->assertStatus(200)->assertJson(['is_eligible' => true]);

        // 3. Initiate New Game+
        $startRes = $this->actingAs($this->player)->postJson('/api/game/ng-plus/start', ['source_slot' => 1]);
        $startRes->assertStatus(200)
            ->assertJson([
                'success' => true,
                'ng_plus' => ['slot' => 4, 'cycle' => 1]
            ]);

        // Verify slot 4 progress created and original slot 1 preserved
        $this->assertDatabaseHas('player_progress', [
            'user_id' => $this->player->id,
            'save_slot' => 1,
            'campaign_completed' => true
        ]);

        $this->assertDatabaseHas('player_progress', [
            'user_id' => $this->player->id,
            'save_slot' => 4,
            'is_ng_plus' => true,
            'ng_plus_cycle' => 1,
            'world_id' => 'world_1'
        ]);

        $this->assertDatabaseHas('new_game_plus_profiles', [
            'user_id' => $this->player->id,
            'cycle' => 1,
            'ng_plus_slot' => 4
        ]);
    }

    public function test_admin_can_manage_side_missions_and_secrets(): void
    {
        // Admin side missions list
        $adminRes = $this->actingAs($this->admin)->getJson('/api/admin/side-missions');
        $adminRes->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure(['side_missions']);

        // Admin secrets list
        $secRes = $this->actingAs($this->admin)->getJson('/api/admin/secrets');
        $secRes->assertStatus(200)
            ->assertJson(['success' => true]);

        // Admin challenges list
        $chRes = $this->actingAs($this->admin)->getJson('/api/admin/challenges');
        $chRes->assertStatus(200)
            ->assertJson(['success' => true]);

        // Admin NG+ overview
        $ngRes = $this->actingAs($this->admin)->getJson('/api/admin/ng-plus');
        $ngRes->assertStatus(200)
            ->assertJson(['success' => true]);
    }
}
