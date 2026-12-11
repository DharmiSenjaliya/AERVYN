<?php

namespace Tests\Feature;

use App\Models\PrivacyConsent;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class InputDeviceTelemetryAndControllerPrefsTest extends TestCase
{
    use DatabaseTransactions;

    public function test_player_controller_preferences_persist_and_round_trip(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $res = $this->actingAs($player, 'sanctum')->putJson('/api/player/preferences', [
            'accessibility_preferences' => [
                'gamepad' => [
                    'enabled' => true,
                    'moveSensitivity' => 1.25,
                    'moveDeadzone' => 0.18,
                    'cameraSensitivity' => 2.8,
                    'cameraDeadzone' => 0.14,
                    'invertX' => false,
                    'invertY' => true,
                    'vibrationEnabled' => true,
                    'mappings' => [
                        'jump' => 0,
                        'interact' => 2,
                    ],
                ],
            ],
        ]);

        $res->assertStatus(200)
            ->assertJsonPath('data.accessibility_preferences.gamepad.moveSensitivity', 1.25)
            ->assertJsonPath('data.accessibility_preferences.gamepad.invertY', true)
            ->assertJsonPath('data.accessibility_preferences.gamepad.mappings.interact', 2);

        $fetched = $this->actingAs($player, 'sanctum')->getJson('/api/player/preferences');
        $fetched->assertStatus(200)
            ->assertJsonPath('data.accessibility_preferences.gamepad.cameraSensitivity', 2.8);
    }

    public function test_input_device_analytics_respects_consent_strips_fingerprints_and_aggregates_in_admin(): void
    {
        $playerWithConsent = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $playerOptedOut = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $analyst = User::factory()->create(['role' => 'analyst', 'is_active' => true, 'is_banned' => false]);

        PrivacyConsent::create([
            'user_id' => $playerWithConsent->id,
            'category' => 'optional_analytics',
            'policy_version' => '1.0-draft',
            'granted' => true,
            'source' => 'test',
            'recorded_at' => now(),
        ]);

        PrivacyConsent::create([
            'user_id' => $playerOptedOut->id,
            'category' => 'optional_analytics',
            'policy_version' => '1.0-draft',
            'granted' => false,
            'source' => 'test',
            'recorded_at' => now(),
        ]);

        // Disallowed hardware serial metadata is stripped cleanly
        $this->actingAs($playerWithConsent, 'sanctum')->postJson('/api/analytics/event', [
            'event_name' => 'INPUT_DEVICE_ACTIVE',
            'metadata' => [
                'device_type' => 'gamepad',
                'layout_family' => 'xbox',
                'hardware_serial' => 'SHOULD_BE_STRIPPED',
            ],
        ])->assertStatus(202);

        $this->actingAs($playerWithConsent, 'sanctum')->postJson('/api/analytics/event', [
            'event_name' => 'CONTROLLER_CONNECTED',
            'metadata' => [
                'device_type' => 'gamepad',
                'layout_family' => 'playstation',
            ],
        ])->assertStatus(202);

        // Opted-out user does not record optional analytics telemetry
        $this->actingAs($playerOptedOut, 'sanctum')->postJson('/api/analytics/event', [
            'event_name' => 'INPUT_DEVICE_ACTIVE',
            'metadata' => [
                'device_type' => 'gamepad',
                'layout_family' => 'xbox',
            ],
        ])->assertStatus(202);

        $latest = TelemetryEvent::where('user_id', $playerWithConsent->id)
            ->where('event_name', 'INPUT_DEVICE_ACTIVE')
            ->latest('id')
            ->first();
        $this->assertNotNull($latest);
        $this->assertEquals('gamepad', $latest->metadata['device_type'] ?? null);
        $this->assertArrayNotHasKey('hardware_serial', $latest->metadata ?? []);

        $this->assertNull(
            TelemetryEvent::where('user_id', $playerOptedOut->id)
                ->where('event_name', 'INPUT_DEVICE_ACTIVE')
                ->first()
        );

        $analytics = $this->actingAs($analyst, 'sanctum')->getJson('/api/admin/analytics?range=30d&refresh=1');
        $analytics->assertStatus(200)
            ->assertJsonStructure([
                'input_devices' => [
                    'keyboard_mouse',
                    'gamepad',
                    'touchscreen',
                    'controller_connected',
                    'controller_failures',
                    'layouts' => ['xbox', 'playstation', 'nintendo', 'generic'],
                ],
            ]);

        $this->assertGreaterThanOrEqual(1, $analytics->json('input_devices.gamepad'));
        $this->assertGreaterThanOrEqual(1, $analytics->json('input_devices.controller_connected'));
    }
}
