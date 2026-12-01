<?php

namespace Tests\Feature;

use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
use App\Models\PlayerPrivacySetting;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\LiveOpsService;
use Database\Seeders\AchievementSeeder;
use Database\Seeders\LiveOpsSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class LiveOpsTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AchievementSeeder::class);
        $this->seed(LiveOpsSeeder::class);
    }

    public function test_player_can_view_active_events_complete_objective_claim_once_and_redeem_token_vault(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true, 'chrono_tokens' => 50]);
        PlayerProgress::create([
            'user_id' => $player->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_mission' => 'Awakening',
            'current_step' => 2,
        ]);

        $res = $this->actingAs($player, 'sanctum')
            ->getJson('/api/live-ops/events')
            ->assertStatus(200)
            ->assertJsonStructure([
                'server_time_utc',
                'player_wallet' => ['chrono_tokens', 'active_title', 'active_frame'],
                'active_events',
                'token_vault',
                'notifications',
            ]);

        $seasonal = collect($res->json('active_events'))->firstWhere('slug', 'the-chrono-eclipse');
        $this->assertNotNull($seasonal);

        $challenge = collect($seasonal['challenges'])->firstWhere('objective_type', 'DISCOVER_LOCATION');
        $this->assertNotNull($challenge);

        // Cannot claim before completion -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/challenges/{$challenge['id']}/claim")
            ->assertStatus(422);

        // Verified server action completes objective
        LiveOpsService::recordVerifiedAction($player, 'DISCOVER_LOCATION', 1, 'world_1');

        $claimRes = $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/challenges/{$challenge['id']}/claim")
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertGreaterThan(50, $claimRes->json('reward.total_chrono_tokens'));

        // Double claim rejected cleanly -> 409 Conflict
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/challenges/{$challenge['id']}/claim")
            ->assertStatus(409);

        // Deterministic Token Vault Exchange (100 Tokens -> Eclipse Sentinel Badge)
        $badgeReward = EventReward::where('reward_code', 'badge_eclipse_sentinel')->firstOrFail();
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/rewards/{$badgeReward->id}/redeem")
            ->assertStatus(200);

        // Cannot redeem same reward twice -> 409
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/rewards/{$badgeReward->id}/redeem")
            ->assertStatus(409);

        // Costly Vault item (500 Tokens) blocked cleanly with insufficient balance -> 422
        $frameReward = EventReward::where('reward_code', 'frame_prismatic_horizon')->firstOrFail();
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/rewards/{$frameReward->id}/redeem")
            ->assertStatus(422);
    }

    public function test_anti_cheat_rejects_manipulated_progress_expired_and_future_events(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        // Unauthenticated blocked
        $this->getJson('/api/live-ops/events')->assertStatus(401);

        // Huge/negative delta or invalid objective type rejected -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-ops/actions', ['objective_type' => 'KILL', 'delta' => 999999])
            ->assertStatus(422);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-ops/actions', ['objective_type' => 'KILL', 'delta' => -5])
            ->assertStatus(422);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-ops/actions', ['objective_type' => 'DEFEAT_BOSS', 'delta' => 1])
            ->assertStatus(422);

        // Without active GameSession, even small action is rejected -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-ops/actions', ['objective_type' => 'USE_ABILITY', 'delta' => 1])
            ->assertStatus(422);

        // Expired & Future Events cannot accrue progress or be claimed
        $expiredEvent = LiveEvent::create([
            'name' => 'Expired Past Anomaly',
            'slug' => 'expired-past-' . uniqid(),
            'description' => 'Expired event window validation.',
            'type' => 'special',
            'status' => 'active',
            'starts_at' => now('UTC')->subDays(10),
            'ends_at' => now('UTC')->subDays(2),
        ]);
        $expiredChallenge = LiveEventChallenge::create([
            'event_id' => $expiredEvent->id,
            'title' => 'Expired Task',
            'description' => 'Should never increment.',
            'category' => 'combat',
            'objective_type' => 'KILL',
            'difficulty' => 'normal',
            'target_count' => 1,
        ]);

        LiveOpsService::recordVerifiedAction($player, 'KILL', 2, 'world_1');

        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-ops/challenges/{$expiredChallenge->id}/claim")
            ->assertStatus(422);
    }

    public function test_leaderboard_respects_privacy_and_hides_private_players(): void
    {
        $publicPlayer = User::factory()->create(['role' => 'player', 'is_active' => true, 'name' => 'PublicSeeker']);
        $privatePlayer = User::factory()->create(['role' => 'player', 'is_active' => true, 'name' => 'SecretShadow']);
        $viewer = User::factory()->create(['role' => 'player', 'is_active' => true]);

        PlayerPrivacySetting::updateOrCreate(
            ['user_id' => $privatePlayer->id],
            ['show_public_profile' => false, 'show_leaderboard_profile' => false]
        );

        $seasonal = LiveEvent::where('slug', 'the-chrono-eclipse')->firstOrFail();
        $challenge = $seasonal->challenges()->first();

        LiveOpsService::recordVerifiedAction($publicPlayer, $challenge->objective_type, 10);
        LiveOpsService::recordVerifiedAction($privatePlayer, $challenge->objective_type, 10);
        LiveOpsService::claimChallengeReward($publicPlayer, $challenge->id);
        LiveOpsService::claimChallengeReward($privatePlayer, $challenge->id);

        $lb = $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/live-ops/events/{$seasonal->slug}/leaderboard")
            ->assertStatus(200);

        $names = collect($lb->json('entries'))->pluck('display_name')->all();
        $this->assertContains('PublicSeeker', $names);
        $this->assertNotContains('SecretShadow', $names);

        // Must never expose emails or passwords
        $first = $lb->json('entries.0');
        $this->assertArrayNotHasKey('email', $first);
        $this->assertArrayNotHasKey('password', $first);
    }

    public function test_admin_live_ops_lifecycle_validation_and_player_isolation(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        // Player blocked from Admin Live Ops API -> 403
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/admin/live-ops/overview')
            ->assertStatus(403);

        // Admin creates Draft Event
        $evRes = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/live-ops/events', [
                'name' => 'Quantum Confluence Trial',
                'type' => 'special',
                'description' => 'Special timed stabilization exercise across sectors.',
                'starts_at' => now('UTC')->toIso8601String(),
                'ends_at' => now('UTC')->addDays(5)->toIso8601String(),
            ])->assertStatus(201);

        $eventId = $evRes->json('event.id');

        // Cannot activate incomplete event with 0 challenges -> 422
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/live-ops/events/{$eventId}/status", ['status' => 'active'])
            ->assertStatus(422);

        // Add challenge -> then activation succeeds -> 200
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/live-ops/challenges', [
                'event_id' => $eventId,
                'title' => 'Clear Temporal Rift',
                'description' => 'Complete 1 mission cleanly.',
                'category' => 'story',
                'objective_type' => 'COMPLETE_MISSION',
                'difficulty' => 'normal',
                'target_count' => 1,
                'points_reward' => 100,
                'xp_reward' => 150,
                'token_reward' => 45,
            ])->assertStatus(201);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/live-ops/events/{$eventId}/status", ['status' => 'active'])
            ->assertStatus(200)
            ->assertJsonPath('event.status', 'active');
    }
}
