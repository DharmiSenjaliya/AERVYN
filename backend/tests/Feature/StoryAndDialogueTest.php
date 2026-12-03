<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\PlayerProgress;

class StoryAndDialogueTest extends TestCase
{
    protected User $player;
    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);

        $this->player = User::firstOrCreate(
            ['email' => 'narrative_player@aervyn.local'],
            [
                'name' => 'Narrative Explorer',
                'password' => bcrypt('password123'),
                'role' => 'player',
                'level' => 1,
                'xp' => 100,
                'is_active' => true,
            ]
        );

        // Reset narrative player test progress before each test to guarantee fresh state
        PlayerProgress::where('user_id', $this->player->id)->delete();

        $this->admin = User::firstOrCreate(
            ['email' => 'narrative_admin@aervyn.local'],
            [
                'name' => 'Lore Director Admin',
                'password' => bcrypt('password123'),
                'role' => 'admin',
                'level' => 99,
                'xp' => 99999,
                'is_active' => true,
            ]
        );
    }

    public function test_authenticated_player_can_fetch_default_story_state()
    {
        $response = $this->actingAs($this->player, 'sanctum')
            ->getJson('/api/game/story/state?slot=1');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'save_slot' => 1,
                'active_chapter' => 'PROLOGUE',
            ])
            ->assertJsonStructure([
                'status',
                'save_slot',
                'active_chapter',
                'story_flags',
                'completed_dialogues',
                'unlocked_lore',
                'character_relationships',
            ]);
    }

    public function test_player_can_save_story_state_snapshot()
    {
        $response = $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/save-state', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'active_chapter' => 'THE_LOST_KINGDOM',
                'story_flags' => ['found_eloria_echo', 'eloria_blessing_received'],
                'unlocked_lore' => ['lore_ancient_kingdom', 'char_archivist'],
                'character_relationships' => ['archivist_eloria' => 2],
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'active_chapter' => 'THE_LOST_KINGDOM',
            ]);

        // Verify retrieval matches saved story state
        $stateResponse = $this->actingAs($this->player, 'sanctum')
            ->getJson('/api/game/story/state?slot=1');

        $stateResponse->assertStatus(200)
            ->assertJsonFragment(['found_eloria_echo'])
            ->assertJsonFragment(['eloria_blessing_received']);
    }

    public function test_player_can_record_dialogue_choice_and_earn_flags_and_rapport()
    {
        $response = $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/dialogue-choice', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'dialogue_id' => 'dialogue_eloria_intro',
                'choice_id' => 'c_understand',
                'flag_awarded' => 'eloria_alliance_forged',
                'npc_id' => 'archivist_eloria',
                'rapport_delta' => 3,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'dialogue_id' => 'dialogue_eloria_intro',
                'choice_id' => 'c_understand',
                'flag_awarded' => 'eloria_alliance_forged',
            ]);

        $this->assertArrayHasKey('archivist_eloria', $response->json('character_relationships'));
        $this->assertGreaterThanOrEqual(3, $response->json('character_relationships.archivist_eloria'));
    }

    public function test_player_can_unlock_lore_codex_entry()
    {
        $loreId = 'lore_test_' . uniqid();

        $response = $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/lore-unlock', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'lore_id' => $loreId,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'lore_id' => $loreId,
                'is_new' => true,
            ]);

        // Second time should report is_new => false
        $repeat = $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/lore-unlock', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'lore_id' => $loreId,
            ]);

        $repeat->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'lore_id' => $loreId,
                'is_new' => false,
            ]);
    }

    public function test_game_save_progress_also_persists_story_attributes()
    {
        $response = $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'save_slot' => 1,
                'active_chapter' => 'THE_BROKEN_PRESENT',
                'story_flags' => ['kael_trust_gained'],
                'unlocked_lore' => ['world_broken_present'],
                'character_relationships' => ['survivor_kael' => 1],
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'progress' => [
                    'active_chapter' => 'THE_BROKEN_PRESENT',
                ],
            ]);
    }

    public function test_unauthenticated_user_cannot_access_story_endpoints()
    {
        $response = $this->getJson('/api/game/story/state');
        $response->assertStatus(401);
    }

    public function test_admin_can_access_story_overview()
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/admin/story/overview');

        $response->assertStatus(200)
            ->assertJson(['success' => true])
            ->assertJsonStructure([
                'success',
                'overview' => [
                    'total_story_players',
                    'chapter_distribution',
                    'top_story_flags',
                    'character_rapport_averages',
                    'total_lore_discoveries',
                    'total_completed_dialogues',
                    'registered_cutscenes_count',
                    'registered_cutscenes',
                    'registered_npcs',
                    'lore_categories_count',
                ],
            ]);
    }

    public function test_admin_can_run_content_validation()
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->postJson('/api/admin/story/validate-content');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'valid' => true,
                'checks_passed' => 5,
            ]);
    }

    public function test_ordinary_player_cannot_access_admin_story_endpoints()
    {
        $response = $this->actingAs($this->player, 'sanctum')
            ->getJson('/api/admin/story/overview');

        $response->assertStatus(403);
    }

    public function test_ng_plus_slot_4_story_isolation_and_ending_flag_guard()
    {
        // Slot 4 (New Game+) story save, dialogue choice, and lore unlock succeed independently of Slot 1
        $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/save-state', [
                'save_slot' => 4,
                'world_id' => 'world_1',
                'active_chapter' => 'THE_LOST_KINGDOM',
                'story_flags' => ['ng_plus_echo_seen'],
            ])->assertStatus(200);

        $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/dialogue-choice', [
                'save_slot' => 4,
                'world_id' => 'world_1',
                'dialogue_id' => 'dlg_ng_1',
                'choice_id' => 'choice_a',
                'flag_awarded' => 'ng_plus_eloria_note',
            ])->assertStatus(200);

        $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/lore-unlock', [
                'save_slot' => 4,
                'world_id' => 'world_1',
                'lore_id' => 'lore_ng_plus_origin',
            ])->assertStatus(200);

        $slot4State = $this->actingAs($this->player, 'sanctum')
            ->getJson('/api/game/story/state?slot=4&world_id=world_1')
            ->assertStatus(200);

        $this->assertSame(4, $slot4State->json('save_slot'));
        $this->assertContains('ng_plus_echo_seen', $slot4State->json('story_flags'));
        $this->assertContains('ng_plus_eloria_note', $slot4State->json('story_flags'));
        $this->assertContains('lore_ng_plus_origin', $slot4State->json('unlocked_lore'));

        // Slot 1 remains isolated
        $slot1State = $this->actingAs($this->player, 'sanctum')
            ->getJson('/api/game/story/state?slot=1&world_id=world_1')
            ->assertStatus(200);
        $this->assertNotContains('ng_plus_echo_seen', $slot1State->json('story_flags'));

        // Forging campaign ending flags outside world_final must fail with 422
        $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/save-state', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'story_flags' => ['ending_a_achieved'],
            ])->assertStatus(422);

        $this->actingAs($this->player, 'sanctum')
            ->postJson('/api/game/story/dialogue-choice', [
                'save_slot' => 1,
                'world_id' => 'world_1',
                'dialogue_id' => 'dlg_hack',
                'choice_id' => 'c1',
                'flag_awarded' => 'chose_ending_b',
            ])->assertStatus(422);
    }
}
