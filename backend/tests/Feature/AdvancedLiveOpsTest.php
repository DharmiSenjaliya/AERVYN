<?php

namespace Tests\Feature;

use App\Models\EventParticipant;
use App\Models\LiveEvent;
use App\Models\LiveEventAuditLog;
use App\Models\LiveEventChallenge;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\LiveEventShopItem;
use App\Models\LiveSeason;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Services\LiveEventProgressionService;
use App\Services\LiveOpsService;
use Database\Seeders\AchievementSeeder;
use Database\Seeders\LiveOpsSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Artisan;
use Tests\TestCase;

class AdvancedLiveOpsTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AchievementSeeder::class);
        $this->seed(LiveOpsSeeder::class);
    }

    public function test_event_templates_and_config_only_event_duplication(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $sourceEvent = LiveEvent::where('slug', 'the-chrono-eclipse')->firstOrFail();

        // Create a real participant row on the source event to verify it is NOT copied
        EventParticipant::create([
            'user_id' => $player->id,
            'event_id' => $sourceEvent->id,
            'event_points' => 999,
            'challenges_completed' => 3,
        ]);

        // Admin inspects 8 seeded templates
        $tplRes = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/live-ops/templates')
            ->assertStatus(200);
        $this->assertGreaterThanOrEqual(8, count($tplRes->json('templates')));

        // Duplicate event config only
        $dupRes = $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/live-ops/events/{$sourceEvent->id}/duplicate")
            ->assertStatus(201);

        $copy = $dupRes->json('event');
        $this->assertEquals('draft', $copy['status']);
        $this->assertEquals('admin_preview', $copy['visibility']);
        $this->assertEquals(0, (int) $copy['community_progress']);
        $this->assertNotEmpty($copy['challenges']);

        // Zero participant records copied to cloned event
        $this->assertEquals(0, EventParticipant::where('event_id', $copy['id'])->count());

        // Structured audit log written
        $this->assertDatabaseHas('live_event_audit_logs', [
            'action' => 'EVENT_DUPLICATED',
            'target_type' => 'LiveEvent',
            'target_id' => (string) $copy['id'],
        ]);
    }

    public function test_seasonal_progression_deterministic_xp_level_claim_and_immutable_season_lock(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $player = User::factory()->create(['role' => 'player', 'is_active' => true, 'chrono_tokens' => 0]);

        LiveSeason::where('slug', 'season-1-convergence-of-echoes')->firstOrFail();

        // Grant deterministic 200 Event XP -> crosses Level 2 threshold (150 XP)
        $progress = LiveEventProgressionService::awardSeasonalXp($player, 200);
        $this->assertNotNull($progress);
        $this->assertGreaterThanOrEqual(2, $progress['current_level']);

        // Claim Level 1 & Level 2
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-season/levels/1/claim')
            ->assertStatus(200);
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-season/levels/2/claim')
            ->assertStatus(200);

        // Double claim Level 2 blocked -> 409
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-season/levels/2/claim')
            ->assertStatus(409);

        // Unreached Level 10 blocked -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/live-season/levels/10/claim')
            ->assertStatus(422);

        // Immutable season rejects structural level edits -> 422
        $archivedSeason = LiveSeason::create([
            'slug' => 'season-0-archive-' . uniqid(),
            'name' => 'Season 0: Dawn',
            'description' => 'Archived immutable season record.',
            'status' => 'archived',
            'is_immutable' => true,
            'max_level' => 5,
            'xp_per_level' => 100,
            'starts_at' => now('UTC')->subDays(30),
            'ends_at' => now('UTC')->subDays(5),
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/live-ops/seasons/{$archivedSeason->id}/levels", [
                'level' => 1,
                'xp_required' => 0,
                'reward_type' => 'badge',
                'reward_name' => 'Immutable Test Badge',
                'token_amount' => 10,
            ])
            ->assertStatus(422);
    }

    public function test_currency_ledger_and_deterministic_event_shop_purchases(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true, 'chrono_tokens' => 40]);

        $shopItem = LiveEventShopItem::where('item_code', 'shop_badge_eclipse_watch')->firstOrFail();

        // Insufficient funds (40 < cost) -> 422, balance unchanged
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/shop/{$shopItem->id}/purchase")
            ->assertStatus(422);
        $this->assertEquals(40, $player->fresh()->chrono_tokens);

        // Unpublished item rejected -> 404
        $draftItem = LiveEventShopItem::create([
            'item_code' => 'draft_item_' . uniqid(),
            'name' => 'Draft Unreleased Badge',
            'description' => 'Not published yet.',
            'category' => 'badges',
            'reward_type' => 'badge',
            'token_cost' => 10,
            'is_published' => false,
            'is_active' => true,
        ]);
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/shop/{$draftItem->id}/purchase")
            ->assertStatus(404);

        // Credit atomic server Chrono Tokens via EARN ledger transaction
        LiveEventProgressionService::creditTokens($player, 100, 'CHALLENGE_REWARD', null, 'test_1');
        $player->refresh();
        $this->assertEquals(140, $player->chrono_tokens);

        // Purchase published deterministic shop item -> 200 & deducts cost
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/shop/{$shopItem->id}/purchase")
            ->assertStatus(200);

        $player->refresh();
        $this->assertEquals(140 - $shopItem->token_cost, $player->chrono_tokens);

        // Ledger records both EARN and SPEND atomically
        $this->assertDatabaseHas('live_event_currency_transactions', [
            'user_id' => $player->id,
            'transaction_type' => 'EARN',
            'amount' => 100,
        ]);
        $this->assertDatabaseHas('live_event_currency_transactions', [
            'user_id' => $player->id,
            'transaction_type' => 'SPEND',
            'amount' => -$shopItem->token_cost,
        ]);

        // Duplicate unique purchase blocked -> 409
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/shop/{$shopItem->id}/purchase")
            ->assertStatus(409);
    }

    public function test_eligibility_rules_and_server_side_anti_cheat_guards(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true, 'level' => 1]);
        PlayerProgress::create([
            'user_id' => $player->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_mission' => 'Awakening',
            'current_step' => 1,
        ]);

        // High-level + World 3 gated event
        $gatedEvent = LiveEvent::create([
            'name' => 'Apex Chronos Trial',
            'slug' => 'apex-trial-' . uniqid(),
            'description' => 'Requires level 15 and World 3.',
            'type' => 'challenge_event',
            'status' => 'active',
            'visibility' => 'public',
            'min_player_level' => 15,
            'required_world_id' => 'world_3',
            'starts_at' => now('UTC')->subHour(),
            'ends_at' => now('UTC')->addDays(2),
            'reset_period' => 'none',
        ]);
        $gatedChallenge = LiveEventChallenge::create([
            'event_id' => $gatedEvent->id,
            'title' => 'Slay Sentinel',
            'description' => 'Requires World 3 unlock.',
            'category' => 'combat',
            'objective_type' => 'KILL',
            'difficulty' => 'hard',
            'target_count' => 1,
            'points_reward' => 100,
            'xp_reward' => 200,
            'token_reward' => 50,
            'display_order' => 1,
            'is_active' => true,
        ]);

        // Check eligibility fails via API & complete endpoint returns 403
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/{$gatedEvent->slug}/challenges/{$gatedChallenge->id}/complete", [
                'xp_reward' => 999999,
                'completed' => true,
            ])
            ->assertStatus(403);

        // Player cannot access admin routes -> 403
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/admin/live-ops/overview')
            ->assertStatus(403);

        // Regular active event rejects uncompleted challenge completion attempt -> 422
        $eclipse = LiveEvent::where('slug', 'the-chrono-eclipse')->firstOrFail();
        $firstChallenge = $eclipse->challenges()->firstOrFail();
        $this->actingAs($player, 'sanctum')
            ->postJson("/api/live-events/{$eclipse->slug}/challenges/{$firstChallenge->id}/complete", [
                'current_progress' => 999,
                'xp_reward' => 50000,
            ])
            ->assertStatus(422);
    }

    public function test_utc_lifecycle_scheduler_and_notification_preferences(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        // Scheduled event whose UTC start time has arrived (must have >=1 active challenge per publish validation)
        $scheduledEv = LiveEvent::create([
            'name' => 'Auto Start Rift',
            'slug' => 'auto-start-' . uniqid(),
            'description' => 'Automatically starts via live-ops:tick.',
            'type' => 'time_limited',
            'status' => 'scheduled',
            'starts_at' => now('UTC')->subMinutes(2),
            'ends_at' => now('UTC')->addHours(4),
            'reset_period' => 'none',
        ]);
        LiveEventChallenge::create([
            'event_id' => $scheduledEv->id,
            'title' => 'Scheduler Readiness Strike',
            'description' => 'Required active challenge for auto activation.',
            'category' => 'combat',
            'objective_type' => 'KILL',
            'difficulty' => 'easy',
            'target_count' => 1,
            'points_reward' => 50,
            'xp_reward' => 50,
            'token_reward' => 10,
            'display_order' => 1,
            'is_active' => true,
        ]);

        // Active event whose UTC end time has passed
        $expiredEv = LiveEvent::create([
            'name' => 'Auto Expire Rift',
            'slug' => 'auto-expire-' . uniqid(),
            'description' => 'Automatically completes via live-ops:tick.',
            'type' => 'daily',
            'status' => 'active',
            'starts_at' => now('UTC')->subHours(8),
            'ends_at' => now('UTC')->subMinute(),
            'reset_period' => 'daily',
        ]);

        Artisan::call('live-ops:tick');

        $this->assertEquals('active', $scheduledEv->fresh()->status);
        $this->assertEquals('completed', $expiredEv->fresh()->status);

        // Notification preferences persist cleanly
        $this->actingAs($player, 'sanctum')
            ->putJson('/api/live-ops/notification-preferences', [
                'event_ending_notifications' => false,
                'reward_notifications' => true,
            ])
            ->assertStatus(200)
            ->assertJsonPath('preferences.event_ending_notifications', false)
            ->assertJsonPath('preferences.reward_notifications', true);
    }
}
