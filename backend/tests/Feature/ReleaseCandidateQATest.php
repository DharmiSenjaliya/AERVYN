<?php

namespace Tests\Feature;

use App\Models\PlayerProgress;
use App\Models\User;
use Database\Seeders\AchievementSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ReleaseCandidateQATest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AchievementSeeder::class);
    }

    public function test_inactive_admin_and_banned_player_are_blocked(): void
    {
        $inactiveAdmin = User::factory()->create([
            'role' => 'admin',
            'is_active' => false,
            'is_banned' => false,
        ]);

        $this->actingAs($inactiveAdmin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats')
            ->assertStatus(403);

        $bannedPlayer = User::factory()->create([
            'email' => 'banned_' . uniqid() . '@aervyn.local',
            'password' => bcrypt('StrongPass123!'),
            'role' => 'player',
            'is_active' => true,
            'is_banned' => true,
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $bannedPlayer->email,
            'password' => 'StrongPass123!',
        ])->assertStatus(403);
    }

    public function test_player_save_and_profile_strict_idor_isolation(): void
    {
        $playerA = User::factory()->create(['role' => 'player', 'xp' => 100, 'level' => 1, 'is_active' => true]);
        $playerB = User::factory()->create(['role' => 'player', 'xp' => 250, 'level' => 2, 'is_active' => true]);

        // Player A saves custom item
        $this->actingAs($playerA, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'current_step' => 5,
                'inventory' => [['id' => 'secret_a_item', 'name' => 'A Artifact', 'type' => 'fragment']],
                'checkpoint_id' => 'cp_player_a',
            ])
            ->assertStatus(200);

        // Player B attempts to spoof Player A's user_id during save -> must still write ONLY to Player B
        $this->actingAs($playerB, 'sanctum')
            ->postJson('/api/game/save', [
                'user_id' => $playerA->id,
                'world_id' => 'world_1',
                'save_slot' => 1,
                'current_step' => 2,
                'checkpoint_id' => 'cp_player_b',
            ])
            ->assertStatus(200);

        $stateA = $this->actingAs($playerA, 'sanctum')->getJson('/api/game/state?world=world_1&slot=1');
        $stateA->assertStatus(200)
            ->assertJsonPath('progress.checkpoint_id', 'cp_player_a')
            ->assertJsonPath('progress.current_step', 5);

        $stateB = $this->actingAs($playerB, 'sanctum')->getJson('/api/game/state?world=world_1&slot=1');
        $stateB->assertStatus(200)
            ->assertJsonPath('progress.checkpoint_id', 'cp_player_b');
    }

    public function test_world_completion_prevents_duplicate_xp_farming_and_unlocks_next_world(): void
    {
        $player = User::factory()->create(['role' => 'player', 'xp' => 0, 'level' => 1, 'is_active' => true]);

        // Initialize World 1 below min_step -> must fail 422
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/game/state?world=world_1&slot=1')
            ->assertStatus(200);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/complete-world', ['world_id' => 'world_1', 'save_slot' => 1])
            ->assertStatus(422);

        // Advance to step 9 (portal threshold)
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'current_step' => 9,
            ])
            ->assertStatus(200);

        // First completion awards 500 XP + unlocks World 2 in save slots
        $firstComplete = $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/complete-world', ['world_id' => 'world_1', 'save_slot' => 1]);

        $firstComplete->assertStatus(200)
            ->assertJsonPath('xp_awarded', 500)
            ->assertJsonPath('already_completed', false);

        $xpAfterFirst = $player->fresh()->xp;

        // Second completion call MUST NOT grant duplicate 500 XP
        $repeatComplete = $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/complete-world', ['world_id' => 'world_1', 'save_slot' => 1]);

        $repeatComplete->assertStatus(200)
            ->assertJsonPath('xp_awarded', 0)
            ->assertJsonPath('already_completed', true);

        $this->assertEquals($xpAfterFirst, $player->fresh()->xp);

        // Verify World 2 unlocked in /api/game/slots
        $slots = $this->actingAs($player, 'sanctum')->getJson('/api/game/slots')->assertStatus(200)->json('slots');
        $slot1Worlds = collect($slots[0]['worlds'])->keyBy('world_id');
        $this->assertTrue((bool) $slot1Worlds['world_1']['is_completed']);
        $this->assertTrue((bool) $slot1Worlds['world_2']['unlocked']);
    }

    public function test_ending_a_and_ending_b_preserve_each_other_and_ng_plus_slot_4_persists(): void
    {
        $player = User::factory()->create(['role' => 'player', 'xp' => 1000, 'level' => 4, 'is_active' => true]);

        // Setup Final Chapter ready for ending selection in Slot 1
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_final',
                'save_slot' => 1,
                'current_step' => 4,
            ])
            ->assertStatus(200);

        // Select Ending A
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/complete-world', [
                'world_id' => 'world_final',
                'save_slot' => 1,
                'ending_selected' => 'ending_a',
            ])
            ->assertStatus(200);

        // Replay Final Chapter and select Ending B -> Ending A flag MUST remain preserved
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/complete-world', [
                'world_id' => 'world_final',
                'save_slot' => 1,
                'ending_selected' => 'ending_b',
            ])
            ->assertStatus(200);

        $summary = $this->actingAs($player, 'sanctum')
            ->getJson('/api/game/campaign-summary?slot=1')
            ->assertStatus(200)
            ->json('summary');

        $this->assertContains('ending_a', $summary['endings_unlocked']);
        $this->assertContains('ending_b', $summary['endings_unlocked']);

        // Initiate New Game+ into Slot 4 and save progress into Slot 4 cleanly without touching Slot 1
        $ngRes = $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/ng-plus/start', ['source_slot' => 1])
            ->assertStatus(200)
            ->assertJsonPath('ng_plus.slot', 4);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 4,
                'current_step' => 6,
                'checkpoint_id' => 'ng_plus_cp',
            ])
            ->assertStatus(200)
            ->assertJsonPath('save_slot', 4);

        $this->actingAs($player, 'sanctum')
            ->getJson('/api/game/state?world=world_1&slot=4')
            ->assertStatus(200)
            ->assertJsonPath('save_slot', 4)
            ->assertJsonPath('progress.checkpoint_id', 'ng_plus_cp');
    }

    public function test_invalid_payloads_and_buyer_demo_isolation_fail_safely(): void
    {
        // Public visitor cannot read private inquiries, player saves, or admin telemetry
        $this->getJson('/api/admin/inquiries')->assertStatus(401);
        $this->getJson('/api/player/profile')->assertStatus(401);
        $this->getJson('/api/game/state')->assertStatus(401);

        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        // Invalid world_id, negative playtime, invalid ending rejected cleanly
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_hacked',
                'playtime_increment' => -50,
                'save_slot' => 9,
                'ending_selected' => 'ending_fake',
            ])
            ->assertStatus(422)
            ->assertJsonPath('success', false);

        // Non-admin player cannot read buyer inquiries
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/admin/inquiries')
            ->assertStatus(403);
    }

    public function test_database_has_zero_orphan_progress_and_zero_duplicate_slot_world_rows(): void
    {
        $orphans = DB::table('player_progress')
            ->leftJoin('users', 'player_progress.user_id', '=', 'users.id')
            ->whereNull('users.id')
            ->count();
        $dupes = DB::table('player_progress')
            ->selectRaw('user_id, world_id, save_slot, COUNT(*) c')
            ->groupBy('user_id', 'world_id', 'save_slot')
            ->having('c', '>', 1)
            ->count();

        $this->assertSame(0, $orphans);
        $this->assertSame(0, $dupes);
    }
}
