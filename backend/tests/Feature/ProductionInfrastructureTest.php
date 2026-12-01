<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class ProductionInfrastructureTest extends TestCase
{
    use DatabaseTransactions;

    public function test_health_endpoint_returns_safe_status_without_secrets(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'app',
                'version',
                'environment',
                'timestamp',
                'checks' => ['database', 'cache', 'storage'],
            ])
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('version', config('app.version', '1.0.0'))
            ->assertJsonPath('checks.database', 'ok')
            ->assertJsonPath('checks.storage', 'ok');

        $raw = $response->getContent();
        $this->assertStringNotContainsString('DB_PASSWORD', $raw);
        $this->assertStringNotContainsString('APP_KEY', $raw);
        $this->assertStringNotContainsString('base64:', $raw);
        $this->assertStringNotContainsString('storage_path', $raw);
    }

    public function test_standardized_json_error_responses_across_status_codes(): void
    {
        // 401 Unauthenticated
        $unauth = $this->getJson('/api/user');
        $unauth->assertStatus(401)
            ->assertJsonStructure(['success', 'message', 'errors'])
            ->assertJsonPath('success', false);

        // 403 Forbidden for non-admin accessing operations monitor
        $player = User::factory()->create([
            'role' => 'player',
            'is_active' => true,
            'is_banned' => false,
        ]);
        $forbidden = $this->actingAs($player, 'sanctum')
            ->getJson('/api/admin/operations-monitor');
        $forbidden->assertStatus(403);

        // 404 Missing API endpoint
        $missing = $this->getJson('/api/nonexistent-endpoint-check');
        $missing->assertStatus(404)
            ->assertJsonStructure(['success', 'message', 'errors'])
            ->assertJsonPath('success', false);

        // 422 Validation error
        $invalid = $this->postJson('/api/auth/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => '123',
        ]);
        $invalid->assertStatus(422)
            ->assertJsonStructure(['success', 'message', 'errors'])
            ->assertJsonPath('success', false);
    }

    public function test_inactive_user_login_is_blocked_with_403(): void
    {
        $inactive = User::factory()->create([
            'email' => 'inactive_' . uniqid() . '@aervyn.local',
            'password' => bcrypt('SecretPass123!'),
            'role' => 'player',
            'is_active' => false,
            'is_banned' => false,
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $inactive->email,
            'password' => 'SecretPass123!',
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_admin_operations_monitor_returns_real_system_telemetry(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
            'is_banned' => false,
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/operations-monitor');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'system' => [
                    'app_name',
                    'version',
                    'environment',
                    'debug_mode',
                    'php_version',
                    'laravel_version',
                    'cache_driver',
                    'queue_connection',
                    'timestamp',
                ],
                'health' => ['api', 'database', 'cache', 'storage'],
                'live_activity' => [
                    'active_sessions_15m',
                    'registrations_24h',
                    'inquiries_24h',
                    'recent_inquiries',
                    'recent_admin_actions',
                ],
                'recent_errors',
                'log_source_present',
            ]);
    }

    public function test_public_config_caches_and_admin_invalidates_cleanly(): void
    {
        Cache::forget('aervyn_public_branding');
        Cache::forget('aervyn_public_product_content');

        $this->getJson('/api/config/branding')->assertStatus(200);
        $this->assertTrue(Cache::has('aervyn_public_branding'));

        $this->getJson('/api/config/product-content')->assertStatus(200);
        $this->assertTrue(Cache::has('aervyn_public_product_content'));

        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
            'is_banned' => false,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/branding', [
                'white_label_enabled' => false,
            ])
            ->assertStatus(200);
        $this->assertFalse(Cache::has('aervyn_public_branding'));

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/product-content', [
                'hero_title' => 'AERVYN: ECHOES OF TIME',
            ])
            ->assertStatus(200);
        $this->assertFalse(Cache::has('aervyn_public_product_content'));
    }

    public function test_admin_dashboard_stats_returns_aggregated_world_metrics(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'is_active' => true,
            'is_banned' => false,
        ]);

        $response = $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard-stats');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'metrics' => ['total_registered_players', 'total_game_sessions'],
                'world_stats',
                'endings',
            ]);
    }

    public function test_unauthenticated_game_save_is_rejected(): void
    {
        $response = $this->postJson('/api/game/save', [
            'world_id' => 'world_1',
            'current_step' => 5,
        ]);

        $response->assertStatus(401)
            ->assertJsonPath('success', false);
    }
}
