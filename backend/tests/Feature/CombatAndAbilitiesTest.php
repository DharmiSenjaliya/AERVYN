<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\PlayerProgress;

class CombatAndAbilitiesTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
    }

    public function test_player_can_save_and_retrieve_abilities_and_combat_stats()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'unlocked_abilities' => ['time_pulse', 'chrono_dash'],
                'combat_stats' => [
                    'enemies_defeated' => 8,
                    'damage_dealt' => 420,
                ],
                'puzzle_states' => [
                    'antiquity_dials' => true,
                ],
                'defeated_encounters' => ['encounter_w1_courtyard'],
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'progress' => [
                    'unlocked_abilities' => ['time_pulse', 'chrono_dash'],
                    'combat_stats' => [
                        'enemies_defeated' => 8,
                        'damage_dealt' => 420,
                    ],
                    'puzzle_states' => [
                        'antiquity_dials' => true,
                    ],
                    'defeated_encounters' => ['encounter_w1_courtyard'],
                ],
            ]);
    }

    public function test_player_can_complete_combat_encounter_and_gain_xp()
    {
        $user = User::where('email', 'player@aervyn.local')->first();
        $initialXp = $user->xp;

        $uniqueEncounter = 'encounter_test_' . uniqid();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/combat/encounter-complete', [
                'encounter_id' => $uniqueEncounter,
                'world_id' => 'world_1',
                'save_slot' => 1,
                'enemies_defeated' => 3,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'first_time' => true,
                'xp_awarded' => 150,
            ]);

        $user->refresh();
        $this->assertEquals($initialXp + 150, $user->xp);
    }

    public function test_encounter_repeat_completion_does_not_duplicate_xp()
    {
        $user = User::where('email', 'player@aervyn.local')->first();
        $encounterId = 'repeat_encounter_' . uniqid();

        // 1st completion
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/combat/encounter-complete', [
                'encounter_id' => $encounterId,
                'world_id' => 'world_1',
                'save_slot' => 1,
                'enemies_defeated' => 2,
            ]);

        $user->refresh();
        $xpAfterFirst = $user->xp;

        // 2nd completion (repeat)
        $repeatResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/combat/encounter-complete', [
                'encounter_id' => $encounterId,
                'world_id' => 'world_1',
                'save_slot' => 1,
                'enemies_defeated' => 2,
            ]);

        $repeatResponse->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'first_time' => false,
                'xp_awarded' => 0,
            ]);

        $user->refresh();
        $this->assertEquals($xpAfterFirst, $user->xp);
    }

    public function test_player_can_unlock_ability_with_valid_progression()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Ensure player progress in World 1 is at step 3
        PlayerProgress::updateOrCreate(
            ['user_id' => $user->id, 'world_id' => 'world_1', 'save_slot' => 1],
            ['current_step' => 3]
        );

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/ability/unlock', [
                'ability_id' => 'chrono_dash',
                'world_id' => 'world_1',
                'save_slot' => 1,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
            ]);
    }

    public function test_player_cannot_unlock_ability_without_valid_progression()
    {
        $user = User::where('email', 'player@aervyn.local')->first();

        // Step 1 in World 2 cannot unlock temporal_slow (requires step >= 2)
        PlayerProgress::updateOrCreate(
            ['user_id' => $user->id, 'world_id' => 'world_2', 'save_slot' => 1],
            ['current_step' => 1]
        );

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/game/ability/unlock', [
                'ability_id' => 'temporal_slow',
                'world_id' => 'world_2',
                'save_slot' => 1,
            ]);

        $response->assertStatus(422);
    }
}
