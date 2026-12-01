<?php

namespace Tests\Feature;

use App\Models\ApplicationError;
use App\Models\GameSession;
use App\Models\GameSetting;
use App\Models\PlayerProgress;
use App\Models\TelemetryEvent;
use App\Models\User;
use App\Services\Analytics\RetentionAnalyticsService;
use App\Services\TelemetryService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AnalyticsIntelligenceTest extends TestCase
{
    use DatabaseTransactions;

    public function test_analytics_event_and_error_validation_oversized_metadata_and_privacy_redaction(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        // Valid standardized event
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/analytics/event', [
                'event_name' => 'BOSS_PHASE_2',
                'world_id' => 'world_final',
                'mission_id' => 'chronarch_climax',
                'save_slot' => 1,
                'metadata' => [
                    'boss_id' => 'chronarch',
                    'phase' => 2,
                    'password' => 'leak_attempt',
                    'token' => 'secret_jwt',
                ],
            ])
            ->assertStatus(202)
            ->assertJsonPath('recorded', true);

        $ev = TelemetryEvent::where('user_id', $player->id)->where('event_name', 'BOSS_PHASE_2')->latest('id')->first();
        $this->assertNotNull($ev);
        $this->assertEquals('chronarch', $ev->metadata['boss_id']);
        $this->assertEquals(2, $ev->metadata['phase']);
        $this->assertEquals(config('app.version'), $ev->app_version);
        $this->assertArrayNotHasKey('password', $ev->metadata);
        $this->assertArrayNotHasKey('token', $ev->metadata);

        // Missing or unknown event -> 422
        $this->actingAs($player, 'sanctum')->postJson('/api/analytics/event', [])->assertStatus(422);
        $this->actingAs($player, 'sanctum')->postJson('/api/analytics/event', ['event_name' => 'FAKE_EVENT'])->assertStatus(422);

        // Oversized metadata (> 4KB) -> 422
        $hugeMeta = [];
        for ($i = 0; $i < 10; $i++) {
            $hugeMeta["k_{$i}"] = str_repeat('X', 500);
        }
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/analytics/event', [
                'event_name' => 'WORLD_STARTED',
                'metadata' => $hugeMeta,
            ])
            ->assertStatus(422);

        // Safe client error reporting redacts secrets
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/analytics/error', [
                'error_type' => 'SAVE_NETWORK_TIMEOUT',
                'component' => 'SaveSystem',
                'endpoint' => '/api/game/save',
                'status_code' => 504,
                'message_summary' => 'Timeout while calling save token=abc123456',
            ])
            ->assertStatus(202);

        $err = ApplicationError::where('user_id', $player->id)->where('error_type', 'SAVE_NETWORK_TIMEOUT')->first();
        $this->assertNotNull($err);
        $this->assertStringContainsString('[REDACTED]', $err->message_summary);
        $this->assertStringNotContainsString('abc123456', $err->message_summary);
    }

    public function test_retention_dau_wau_mau_and_real_d1_vs_insufficient_data(): void
    {
        // Player registered 2 days ago, played yesterday (D1)
        $pReturned = User::factory()->create([
            'role' => 'player',
            'is_active' => true,
            'created_at' => now('UTC')->subDays(2),
            'last_login_at' => now('UTC')->subDay(),
        ]);
        GameSession::create([
            'user_id' => $pReturned->id,
            'session_token' => 'sess_ret_' . uniqid(),
            'world_id' => 'world_1',
            'save_slot' => 1,
            'started_at' => now('UTC')->subDay(),
            'last_active_at' => now('UTC')->subDay(),
            'duration_seconds' => 360,
            'completed' => true,
        ]);

        // Brand-new player registered today -> insufficient D7/D30 data
        User::factory()->create([
            'role' => 'player',
            'is_active' => true,
            'created_at' => now('UTC'),
        ]);

        $activeMetrics = RetentionAnalyticsService::getActivePlayerMetrics();
        $this->assertGreaterThanOrEqual(1, $activeMetrics['wau']);
        $this->assertArrayHasKey('activity_definition', $activeMetrics);

        $cohorts = RetentionAnalyticsService::getRetentionAndCohorts('daily', 'registration');
        $this->assertIsNumeric($cohorts['summary']['d1']);
        $this->assertGreaterThan(0, $cohorts['summary']['d1']);
        $this->assertEquals('Insufficient data', $cohorts['summary']['d30']);
    }

    public function test_player_endpoints_funnels_chronarch_boss_and_strict_privacy_isolation(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        PlayerProgress::create([
            'user_id' => $player->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_mission' => 'Completed',
            'current_step' => 5,
            'is_completed' => true,
            'playtime_seconds' => 420,
        ]);

        TelemetryService::record('BOSS_STARTED', $player->id, 'world_final', 1, ['boss_id' => 'chronarch']);
        TelemetryService::record('BOSS_PHASE_3', $player->id, 'world_final', 1, ['boss_id' => 'chronarch', 'phase' => 3]);
        TelemetryService::record('BOSS_DEFEATED', $player->id, 'world_final', 1, ['boss_id' => 'chronarch', 'completion_seconds' => 195]);

        // Unauthenticated blocked first
        $this->getJson('/api/admin/analytics')->assertStatus(401);

        // Player sees only own statistics, timeline, progression, activity, collectibles, events
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/player/statistics')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => ['playtime', 'worlds_completed', 'achievements_unlocked', 'live_events_participated', 'timeline'],
            ]);

        $this->actingAs($player, 'sanctum')->getJson('/api/player/progression')->assertStatus(200);
        $this->actingAs($player, 'sanctum')->getJson('/api/player/activity')->assertStatus(200);
        $this->actingAs($player, 'sanctum')->getJson('/api/player/collectibles')->assertStatus(200);
        $this->actingAs($player, 'sanctum')->getJson('/api/player/events')->assertStatus(200);

        // Player strictly blocked from Admin Analytics, sections & exports
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/analytics')->assertStatus(403);
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/analytics/section/gameplay')->assertStatus(403);
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/analytics/export?format=csv')->assertStatus(403);

        // Admin views funnel, Chronarch boss section, releases, and sanitized JSON/CSV exports
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics?range=30d')
            ->assertStatus(200)
            ->assertJsonStructure(['data_freshness', 'active_players', 'summary', 'world_popularity', 'alerts']);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics/section/funnel')
            ->assertStatus(200)
            ->assertJsonStructure(['data' => ['player_funnel', 'world_performance']]);

        $bossSec = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics/section/gameplay')
            ->assertStatus(200);
        $this->assertGreaterThanOrEqual(1, $bossSec->json('data.chronarch_boss.boss_defeated'));

        // Invalid custom range rejected (422)
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics?range=custom&start_date=2026-12-10&end_date=2026-12-01')
            ->assertStatus(422);

        // Sanitized export does not leak emails or passwords
        $exportJson = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics/export?format=json&type=segments')
            ->assertStatus(200);
        $rows = $exportJson->json('rows');
        if (!empty($rows)) {
            $this->assertArrayNotHasKey('email', $rows[0]);
            $this->assertArrayNotHasKey('password', $rows[0]);
        }

        $this->actingAs($admin, 'sanctum')
            ->get('/api/admin/analytics/export?format=csv&type=events')
            ->assertStatus(200);
    }

    public function test_analytics_failure_resilience_never_blocks_gameplay_when_disabled(): void
    {
        GameSetting::set('feature_analytics', 'false');
        $recorded = TelemetryService::record('WORLD_STARTED', null, 'world_1');
        $this->assertFalse($recorded);

        // Re-enable cleanly
        GameSetting::set('feature_analytics', 'true');
        $this->assertTrue(TelemetryService::record('WORLD_STARTED', null, 'world_1'));
    }
}
