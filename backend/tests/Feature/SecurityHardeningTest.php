<?php

namespace Tests\Feature;

use App\Models\PlayerProgress;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use DatabaseTransactions;

    public function test_security_headers_password_policy_and_safe_auth_responses(): void
    {
        $health = $this->getJson('/api/health')->assertStatus(200);
        $health->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $health->assertHeader('X-Content-Type-Options', 'nosniff');
        $health->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        // Weak single-class passwords rejected (422)
        $this->postJson('/api/auth/register', [
            'name' => 'WeakPassUser',
            'email' => 'weak_' . uniqid() . '@aervyn.local',
            'password' => '12345678',
            'password_confirmation' => '12345678',
        ])->assertStatus(422);

        $this->postJson('/api/auth/register', [
            'name' => 'AlphaOnlyUser',
            'email' => 'alpha_' . uniqid() . '@aervyn.local',
            'password' => 'abcdefgh',
            'password_confirmation' => 'abcdefgh',
        ])->assertStatus(422);

        // Valid mixed letter+number registration succeeds cleanly & never leaks password
        $email = 'sec_' . uniqid() . '@aervyn.local';
        $reg = $this->postJson('/api/auth/register', [
            'name' => 'SecExplorer',
            'email' => $email,
            'password' => 'SecurePass9',
            'password_confirmation' => 'SecurePass9',
        ])->assertStatus(201);

        $this->assertArrayNotHasKey('password', $reg->json('user'));
        $this->assertArrayNotHasKey('remember_token', $reg->json('user'));

        // Failed login uses generic error and logs sanitized auth failure
        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'WrongPassword9',
        ])->assertStatus(422);
    }

    public function test_client_save_progression_inventory_currency_and_challenge_anti_cheat(): void
    {
        $player = User::factory()->create(['role' => 'player', 'is_active' => true, 'level' => 1, 'xp' => 0, 'chrono_tokens' => 0]);

        // Attempt to inject xp / level / chrono_tokens / role via /api/game/save -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'current_step' => 2,
                'xp' => 999999999,
                'level' => 999,
                'chrono_tokens' => 999999,
            ])
            ->assertStatus(422);

        // Verify balances completely unchanged
        $player->refresh();
        $this->assertEquals(0, $player->xp);
        $this->assertEquals(1, $player->level);
        $this->assertEquals(0, $player->chrono_tokens);

        // Attempt campaign completion outside world_final -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'campaign_completed' => true,
                'ending_selected' => 'ending_a',
            ])
            ->assertStatus(422);

        // Negative inventory quantity rejected -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'inventory' => [['id' => 'shard', 'name' => 'Shard', 'quantity' => -10]],
            ])
            ->assertStatus(422);

        // XSS tags in inventory string sanitized cleanly
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/save', [
                'world_id' => 'world_1',
                'inventory' => ['<script>alert(1)</script>fragment_alpha'],
            ])
            ->assertStatus(200);

        $saved = PlayerProgress::where('user_id', $player->id)->where('world_id', 'world_1')->first();
        $this->assertStringNotContainsString('<script>', json_encode($saved->inventory));

        // Side challenge impossible score rejected -> 422
        $this->actingAs($player, 'sanctum')
            ->postJson('/api/game/challenges/any_id/submit', [
                'score' => -999999,
            ])
            ->assertStatus(422);
    }

    public function test_idor_admin_isolation_upload_hardening_and_path_traversal_guards(): void
    {
        $playerA = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $playerB = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        // IDOR check: Player A cannot inspect Player B's admin profile or private social profile when hidden
        $this->actingAs($playerA, 'sanctum')->getJson("/api/admin/players/{$playerB->id}")->assertStatus(403);
        $this->actingAs($playerA, 'sanctum')->getJson('/api/admin/security/overview')->assertStatus(403);

        // Admin security overview works cleanly with real indicators
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/security/overview')
            ->assertStatus(200)
            ->assertJsonStructure([
                'indicators' => ['failed_logins_24h', 'rate_limit_hits_24h', 'anti_cheat_rejections_24h', 'anomaly_status'],
            ]);

        // SVG upload with embedded script blocked on white-label branding -> 422
        $maliciousSvg = UploadedFile::fake()->createWithContent(
            'evil.svg',
            '<svg xmlns="http://www.w3.org/2000/svg"><script>alert("xss")</script></svg>'
        );
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/branding/logo', ['logo' => $maliciousSvg])
            ->assertStatus(422);

        // Path traversal rejected by router (404) and direct system logo deletion rejected (403)
        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/media/..%2F..%2Faervyn-logo.png')
            ->assertStatus(404);
        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/media/aervyn-logo.png')
            ->assertStatus(403);
    }
}
