<?php

namespace Tests\Feature;

use App\Models\BuyerInquiry;
use App\Models\Feedback;
use App\Models\GameSetting;
use App\Models\PlayerProgress;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class PostReleaseV11Test extends TestCase
{
    use DatabaseTransactions;

    public function test_telemetry_event_ingestion_enforces_allowlist_and_strips_sensitive_metadata(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/analytics/event', [
                'event_name' => 'GAME_STARTED',
                'world_id' => 'world_1',
                'save_slot' => 1,
                'metadata' => [
                    'step' => 2,
                    'password' => 'should_be_stripped',
                    'token' => 'secret_token',
                    'email' => 'private@example.com',
                ],
            ])
            ->assertStatus(202)
            ->assertJsonPath('recorded', true);

        $event = TelemetryEvent::where('user_id', $player->id)
            ->where('event_name', 'GAME_STARTED')
            ->latest('id')
            ->first();

        $this->assertNotNull($event);
        $this->assertEquals(2, $event->metadata['step']);
        $this->assertArrayNotHasKey('password', $event->metadata);
        $this->assertArrayNotHasKey('token', $event->metadata);
        $this->assertArrayNotHasKey('email', $event->metadata);

        $this->actingAs($player, 'sanctum')
            ->postJson('/api/analytics/event', ['event_name' => 'HACKED_EVENT'])
            ->assertStatus(422);
    }

    public function test_cloud_save_optimistic_concurrency_detects_stale_revision_conflict(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $save1 = $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'current_step' => 3,
                'checkpoint_id' => 'cp_3',
            ])->assertStatus(200);

        $rev1 = $save1->json('save_revision');
        $this->assertSame(1, $rev1);

        $save2 = $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'expected_revision' => $rev1,
                'current_step' => 5,
                'checkpoint_id' => 'cp_5',
            ])->assertStatus(200);

        $this->assertSame(2, $save2->json('save_revision'));

        // Stale session submitting expected_revision = 1 must trigger 409 Conflict cleanly
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'expected_revision' => 1,
                'current_step' => 4,
            ])
            ->assertStatus(409)
            ->assertJsonPath('status', 'conflict')
            ->assertJsonPath('server_revision', 2);

        $this->assertEquals('cp_5', PlayerProgress::where('user_id', $player->id)->first()->checkpoint_id);
    }

    public function test_maintenance_mode_blocks_player_game_endpoints_while_keeping_admin_unlocked(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/settings/maintenance', [
                'enabled' => true,
                'reason' => 'v1.1 live database maintenance test',
            ])->assertStatus(200);

        // Player gameplay API returns 503 Maintenance cleanly
        $this->actingAs($player, 'sanctum')
            ->getJson('/api/game/state?world=world_1&slot=1')
            ->assertStatus(503)
            ->assertJsonPath('maintenance_mode', true);

        // Admin stays completely accessible
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats')
            ->assertStatus(200);

        // Public health reports maintenance flag cleanly
        $this->getJson('/api/health')
            ->assertStatus(200)
            ->assertJsonPath('maintenance_mode', true);

        // Restore maintenance off cleanly
        GameSetting::set('maintenance_mode', 'false', 'Global server maintenance lock', 'maintenance');
    }

    public function test_player_feedback_permissions_admin_triage_and_buyer_lead_history(): void
    {
        $playerA = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $playerB = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        // Player A submits feedback attempting to inject status=resolved (must remain 'new')
        $res = $this->actingAs($playerA, 'sanctum')
            ->postJson('/api/player/feedback', [
                'category' => 'performance',
                'subject' => 'FPS drop in World 3 Spire',
                'message' => 'Minor stutter when entering spire.',
                'status' => 'resolved',
                'priority' => 'critical',
            ])->assertStatus(201);

        $ticketId = $res->json('ticket.id');
        $this->assertSame('new', Feedback::find($ticketId)->status);
        $this->assertSame('medium', Feedback::find($ticketId)->priority);

        // Player B cannot see Player A's private ticket list
        $ticketsB = $this->actingAs($playerB, 'sanctum')
            ->getJson('/api/player/feedback')
            ->assertStatus(200)
            ->json('tickets');
        $this->assertEmpty(collect($ticketsB)->where('id', $ticketId)->all());

        // Admin triages ticket with v1.1 statuses, priority & known bug link
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/feedback/{$ticketId}", [
                'status' => 'under_review',
                'priority' => 'high',
                'known_bug_ref' => 'BUG-24',
                'admin_notes' => 'Assigned to optimization sprint.',
            ])->assertStatus(200);

        $this->assertDatabaseHas('feedback', [
            'id' => $ticketId,
            'status' => 'under_review',
            'priority' => 'high',
            'known_bug_ref' => 'BUG-24',
        ]);

        // Buyer inquiry CRM status_history tracking
        $lead = BuyerInquiry::create([
            'name' => 'Studio Buyer',
            'email' => 'buyer_' . uniqid() . '@studio.test',
            'inquiry_type' => 'b2b_licensing',
            'message' => 'Interested in licensing AERVYN v1.1.',
            'status' => 'new',
            'priority' => 'high',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/inquiries/{$lead->id}", [
                'status' => 'contacted',
                'priority' => 'high',
                'admin_notes' => 'Sent evaluation package.',
            ])->assertStatus(200);

        $lead->refresh();
        $this->assertEquals($admin->id, $lead->assigned_admin_id);
        $this->assertNotNull($lead->last_contacted_at);
        $this->assertIsArray($lead->status_history);
        $this->assertEquals('contacted', $lead->status_history[0]['to_status']);
    }

    public function test_player_profile_includes_real_progression_summary(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $this->actingAs($player, 'sanctum')
            ->getJson('/api/player/profile')
            ->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'progression_summary' => [
                        'overall_completion_percent',
                        'worlds' => ['world_1', 'world_2', 'world_3', 'world_final'],
                        'side_missions_completed',
                        'collectibles_found',
                        'achievements_unlocked',
                        'ending_a_completed',
                        'ending_b_completed',
                    ],
                ],
            ]);
    }
}
