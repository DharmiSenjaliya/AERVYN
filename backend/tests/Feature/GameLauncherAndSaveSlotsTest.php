<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\PlayerProgress;
use App\Models\GameSession;

class GameLauncherAndSaveSlotsTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
    }

    public function test_player_can_fetch_save_slots_summary()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/game/slots');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'slots' => [
                    '*' => [
                        'slot_number',
                        'has_save',
                        'active_world',
                        'active_world_title',
                        'current_mission',
                        'current_checkpoint',
                        'total_playtime_seconds',
                        'total_playtime_formatted',
                        'completion_percentage',
                        'campaign_completed',
                        'worlds',
                    ]
                ],
                'active_slot',
            ]);

        $this->assertCount(3, $response->json('slots'));
    }

    public function test_player_can_save_and_retrieve_slot_specific_progress()
    {
        $user = User::where('email', 'player@aervyn.local')->first();
        PlayerProgress::where('user_id', $user->id)->where('save_slot', 2)->delete();

        // Save progress to Slot 2
        $saveResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 2,
                'current_step' => 4,
                'inventory' => [
                    ['id' => 'slot2_keystone', 'name' => 'Keystone Shard', 'type' => 'fragment']
                ],
                'checkpoint_id' => 'slot2_altar',
                'checkpoint_position' => ['x' => 10, 'y' => 1, 'z' => 5],
                'playtime_increment' => 120,
            ]);

        $saveResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'save_slot' => 2,
            ]);

        // Fetch state for Slot 2
        $stateResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/game/state?world=world_1&slot=2');

        $stateResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'save_slot' => 2,
                'progress' => [
                    'current_step' => 4,
                    'checkpoint_id' => 'slot2_altar',
                ],
            ]);
    }

    public function test_player_can_copy_save_slot()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Ensure source slot 2 has data
        PlayerProgress::updateOrCreate(
            ['user_id' => $user->id, 'world_id' => 'world_1', 'save_slot' => 2],
            [
                'current_mission' => 'Cloning Test Mission',
                'current_step' => 5,
                'checkpoint_id' => 'checkpoint_clone',
                'playtime_seconds' => 300,
            ]
        );

        // Copy slot 2 -> slot 3
        $copyResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/slots/2/copy', [
                'target_slot' => 3,
            ]);

        $copyResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'target_slot' => 3,
            ]);

        // Verify slot 3 now has the copied record
        $this->assertDatabaseHas('player_progress', [
            'user_id' => $user->id,
            'save_slot' => 3,
            'current_step' => 5,
            'checkpoint_id' => 'checkpoint_clone',
        ]);
    }

    public function test_player_can_delete_save_slot()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Delete slot 3
        $deleteResponse = $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/game/slots/3');

        $deleteResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'slot_number' => 3,
            ]);

        $this->assertDatabaseMissing('player_progress', [
            'user_id' => $user->id,
            'save_slot' => 3,
        ]);
    }

    public function test_session_heartbeat_and_session_recovery()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Send heartbeat ping
        $heartbeat = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/session/heartbeat', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'checkpoint_id' => 'heartbeat_sanctuary',
                'playtime_increment' => 45,
                'device_info' => ['browser' => 'Chrome', 'os' => 'Windows', 'screen' => '1920x1080'],
            ]);

        $heartbeat->assertStatus(200)
            ->assertJsonStructure(['status', 'server_time', 'session_id']);

        // Check recover session
        $recover = $this->actingAs($user, 'sanctum')
            ->getJson('/api/game/session/recover');

        $recover->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'has_recoverable_session',
                'recovery' => [
                    'session_id',
                    'save_slot',
                    'world_id',
                    'world_title',
                    'current_checkpoint',
                ],
            ]);
    }

    public function test_copy_save_slot_validation()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Invalid: same source and target
        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/slots/1/copy', [
                'target_slot' => 1,
            ]);

        $response->assertStatus(422);

        // Invalid: out of bounds slot
        $response2 = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/slots/1/copy', [
                'target_slot' => 99,
            ]);

        $response2->assertStatus(422);
    }
}
