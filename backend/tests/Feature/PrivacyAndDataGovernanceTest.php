<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\DataExportJob;
use App\Models\DataRequest;
use App\Models\DeletionRequest;
use App\Models\Feedback;
use App\Models\Friendship;
use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\PrivacyConsent;
use App\Models\SupportTicket;
use App\Models\TelemetryEvent;
use App\Models\User;
use App\Services\PrivacyRedactionService;
use App\Services\SocialActivityService;
use App\Services\TelemetryService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PrivacyAndDataGovernanceTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
    }

    public function test_public_policies_consents_and_analytics_opt_out(): void
    {
        $this->getJson('/api/privacy/policies')
            ->assertStatus(200)
            ->assertJsonPath('success', true);

        $email = 'consent_player_' . uniqid() . '@aervyn.test';
        $reg = $this->postJson('/api/auth/register', [
            'name' => 'ConsentExplorer',
            'email' => $email,
            'password' => 'PrivacyPass123!',
            'password_confirmation' => 'PrivacyPass123!',
            'accepted_terms' => true,
            'optional_analytics_consent' => false,
            'marketing_consent' => false,
        ])->assertStatus(201);

        $user = User::findOrFail($reg->json('user.id'));

        $this->assertDatabaseHas('privacy_consents', [
            'user_id' => $user->id,
            'category' => 'optional_analytics',
            'granted' => 0,
        ]);

        // Essential analytics withdrawal blocked
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/privacy/consents', ['category' => 'essential', 'granted' => false])
            ->assertStatus(422);

        // Optional gameplay telemetry respects withdrawn optional_analytics consent
        $recordedOptional = TelemetryService::record('BOSS_STARTED', $user->id, 'world_1', 1);
        $this->assertFalse($recordedOptional);

        // Grant consent -> optional analytics resumes
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/privacy/consents', ['category' => 'optional_analytics', 'granted' => true])
            ->assertStatus(201);

        $recordedAfterGrant = TelemetryService::record('BOSS_STARTED', $user->id, 'world_1', 1);
        $this->assertTrue($recordedAfterGrant);

        // Withdraw again via settings sync
        $this->actingAs($user, 'sanctum')
            ->putJson('/api/privacy/settings', ['allow_optional_analytics' => false])
            ->assertStatus(200);

        $latestConsent = PrivacyConsent::where('user_id', $user->id)->where('category', 'optional_analytics')->latest('id')->first();
        $this->assertFalse((bool) $latestConsent->granted);
        $this->assertNotNull($latestConsent->withdrawn_at);
    }

    public function test_personal_data_export_completeness_idor_protection_and_expiration(): void
    {
        $playerA = User::factory()->create(['role' => 'player', 'is_active' => true, 'email' => 'export_a_' . uniqid() . '@aervyn.test']);
        $playerB = User::factory()->create(['role' => 'player', 'is_active' => true, 'email' => 'export_b_' . uniqid() . '@aervyn.test']);

        PlayerProgress::create([
            'user_id' => $playerA->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_mission' => 'Awakening the Keystone',
            'current_step' => 3,
            'inventory' => ['keystone_shard'],
        ]);

        SupportTicket::create([
            'ticket_code' => 'SUP-PRIV-' . uniqid(),
            'buyer_user_id' => $playerA->id,
            'buyer_name' => $playerA->name,
            'buyer_email' => $playerA->email,
            'subject' => 'Privacy Export Check',
            'category' => 'Other',
            'priority' => 'P3',
            'description' => 'Checking buyer-safe export serialization.',
            'internal_notes' => 'SECRET_ADMIN_INTERNAL_NOTE_DO_NOT_LEAK',
            'status' => 'OPEN',
        ]);

        $res = $this->actingAs($playerA, 'sanctum')
            ->postJson('/api/privacy/data-requests')
            ->assertStatus(201);

        $jobId = $res->json('export_job.id');
        $token = $res->json('download_token');

        // IDOR check: Player B cannot download Player A's export
        $this->actingAs($playerB, 'sanctum')
            ->getJson("/api/privacy/exports/{$jobId}/download?token={$token}")
            ->assertStatus(403);

        // Wrong token rejected
        $this->actingAs($playerA, 'sanctum')
            ->getJson("/api/privacy/exports/{$jobId}/download?token=wrong_token")
            ->assertStatus(403);

        // Owner valid download returns complete sanitized JSON
        $dl = $this->actingAs($playerA, 'sanctum')
            ->get("/api/privacy/exports/{$jobId}/download?token={$token}")
            ->assertStatus(200);

        $payload = json_decode($dl->getContent(), true);
        $this->assertEquals($playerA->email, $payload['account']['email']);
        $this->assertArrayNotHasKey('password', $payload['account']);
        $this->assertNotEmpty($payload['player_progress']);
        $this->assertStringNotContainsString('SECRET_ADMIN_INTERNAL_NOTE_DO_NOT_LEAK', $dl->getContent());

        // Expired export link returns 410
        DataExportJob::where('id', $jobId)->update(['expires_at' => now('UTC')->subMinutes(5)]);
        $this->actingAs($playerA, 'sanctum')
            ->getJson("/api/privacy/exports/{$jobId}/download?token={$token}")
            ->assertStatus(410);

        $jobRecord = DataExportJob::find($jobId);
        if ($jobRecord && $jobRecord->file_path) {
            Storage::disk('local')->delete($jobRecord->file_path);
        }
    }

    public function test_account_deletion_verification_grace_cancel_execution_and_anonymization(): void
    {
        $player = User::factory()->create([
            'role' => 'player',
            'is_active' => true,
            'email' => 'del_player_' . uniqid() . '@aervyn.test',
            'password' => Hash::make('DeletePass123!'),
        ]);
        $friend = User::factory()->create(['role' => 'player', 'is_active' => true]);
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);

        PlayerProgress::create(['user_id' => $player->id, 'world_id' => 'world_1', 'save_slot' => 1, 'current_step' => 4]);
        PlayerSaveSnapshot::create([
            'user_id' => $player->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'save_version' => 1,
            'save_revision' => 1,
            'snapshot_reason' => 'manual_recovery',
            'status' => 'VALID',
            'state_payload' => ['current_step' => 4],
            'checksum_sha256' => str_repeat('b', 64),
            'created_at' => now(),
        ]);
        Friendship::create(['user_id' => $player->id, 'friend_id' => $friend->id]);
        TelemetryEvent::create([
            'event_name' => 'GAME_SAVED',
            'user_id' => $player->id,
            'world_id' => 'world_1',
            'occurred_at' => now('UTC'),
            'created_at' => now('UTC'),
        ]);
        Feedback::create([
            'user_id' => $player->id,
            'player_name' => $player->name,
            'player_email' => $player->email,
            'category' => 'general',
            'subject' => 'Test feedback',
            'message' => 'Feedback message before deletion',
            'status' => 'new',
        ]);

        // Wrong password & wrong phrase fail
        $this->actingAs($player, 'sanctum')->postJson('/api/privacy/deletion-requests', [
            'current_password' => 'WrongPassword!',
            'confirmation_phrase' => 'DELETE MY ACCOUNT',
        ])->assertStatus(422);

        $this->actingAs($player, 'sanctum')->postJson('/api/privacy/deletion-requests', [
            'current_password' => 'DeletePass123!',
            'confirmation_phrase' => 'WRONG PHRASE',
        ])->assertStatus(422);

        // Schedule valid deletion -> cancel cleanly
        $sched = $this->actingAs($player, 'sanctum')->postJson('/api/privacy/deletion-requests', [
            'current_password' => 'DeletePass123!',
            'confirmation_phrase' => 'DELETE MY ACCOUNT',
        ])->assertStatus(201);

        $delId = $sched->json('deletion_request.id');
        $this->assertEquals('PENDING', $player->fresh()->deletion_status);

        $this->actingAs($player, 'sanctum')
            ->postJson("/api/privacy/deletion-requests/{$delId}/cancel")
            ->assertStatus(200)
            ->assertJsonPath('deletion_request.status', 'CANCELLED');
        $this->assertEquals('NONE', $player->fresh()->deletion_status);

        // Reschedule & execute by admin
        $sched2 = $this->actingAs($player, 'sanctum')->postJson('/api/privacy/deletion-requests', [
            'current_password' => 'DeletePass123!',
            'confirmation_phrase' => 'DELETE MY ACCOUNT',
        ])->assertStatus(201);
        $delId2 = $sched2->json('deletion_request.id');

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/privacy/deletion-requests/{$delId2}/process", ['action' => 'execute'])
            ->assertStatus(200)
            ->assertJsonPath('deletion_request.status', 'COMPLETED');

        $fresh = $player->fresh();
        $this->assertFalse((bool) $fresh->is_active);
        $this->assertEquals('COMPLETED', $fresh->deletion_status);
        $this->assertStringContainsString('@anonymized.local', $fresh->email);
        $this->assertSame(0, PlayerProgress::where('user_id', $player->id)->count());
        $this->assertSame(0, PlayerSaveSnapshot::where('user_id', $player->id)->count());
        $this->assertSame(0, Friendship::where('user_id', $player->id)->count());
        $this->assertSame(0, TelemetryEvent::where('user_id', $player->id)->count());
        $this->assertSame(0, Feedback::where('user_id', $player->id)->count());
    }

    public function test_retention_dry_run_and_expired_export_cleanup(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $player = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $path = 'privacy_exports/test_expired_' . uniqid() . '.json';
        Storage::disk('local')->put($path, '{"sample":true}');
        $req = DataRequest::create([
            'request_code' => DataRequest::nextCode(),
            'user_id' => $player->id,
            'request_type' => 'ACCESS_EXPORT',
            'status' => 'READY',
            'requested_at' => now('UTC')->subDays(5),
        ]);
        $job = DataExportJob::create([
            'data_request_id' => $req->id,
            'user_id' => $player->id,
            'format' => 'json',
            'status' => 'READY',
            'file_path' => $path,
            'file_size_bytes' => 15,
            'checksum_sha256' => str_repeat('c', 64),
            'download_token_hash' => hash('sha256', 'tok'),
            'expires_at' => now('UTC')->subHours(2),
        ]);

        // Dry run keeps file untouched
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/privacy/retention/run', ['dry_run' => true])
            ->assertStatus(200)
            ->assertJsonPath('report.dry_run', true);
        $this->assertTrue(Storage::disk('local')->exists($path));

        // Live cleanup deletes expired export file
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/privacy/retention/run', ['dry_run' => false])
            ->assertStatus(200)
            ->assertJsonPath('report.dry_run', false);
        $this->assertFalse(Storage::disk('local')->exists($path));
        $this->assertEquals('EXPIRED', $job->fresh()->status);
    }

    public function test_rbac_least_privilege_social_privacy_demo_isolation_and_log_redaction(): void
    {
        $analyst = User::factory()->create(['role' => 'analyst', 'is_active' => true]);
        $gameManager = User::factory()->create(['role' => 'game_manager', 'is_active' => true]);
        $supportManager = User::factory()->create(['role' => 'support_manager', 'is_active' => true]);
        $commercialManager = User::factory()->create(['role' => 'commercial_manager', 'is_active' => true]);

        // Analyst: analytics allowed, buyer leads & privacy/users blocked
        $this->actingAs($analyst, 'sanctum')->getJson('/api/admin/analytics')->assertStatus(200);
        $this->actingAs($analyst, 'sanctum')->getJson('/api/admin/inquiries')->assertStatus(403);
        $this->actingAs($analyst, 'sanctum')->getJson('/api/admin/privacy/overview')->assertStatus(403);
        $this->actingAs($analyst, 'sanctum')->getJson('/api/admin/users')->assertStatus(403);

        // Game Manager: worlds allowed, buyer leads & licenses blocked
        $this->actingAs($gameManager, 'sanctum')->getJson('/api/admin/worlds')->assertStatus(200);
        $this->actingAs($gameManager, 'sanctum')->getJson('/api/admin/inquiries')->assertStatus(403);
        $this->actingAs($gameManager, 'sanctum')->getJson('/api/admin/licenses')->assertStatus(403);

        // Support Manager: tickets & privacy overview allowed, retention run & buyer leads blocked
        $this->actingAs($supportManager, 'sanctum')->getJson('/api/admin/support/tickets')->assertStatus(200);
        $this->actingAs($supportManager, 'sanctum')->getJson('/api/admin/privacy/overview')->assertStatus(200);
        $this->actingAs($supportManager, 'sanctum')->postJson('/api/admin/privacy/retention/run', ['dry_run' => true])->assertStatus(403);
        $this->actingAs($supportManager, 'sanctum')->getJson('/api/admin/inquiries')->assertStatus(403);

        // Commercial Manager: inquiries allowed, admin users & privacy overview blocked
        $this->actingAs($commercialManager, 'sanctum')->getJson('/api/admin/inquiries')->assertStatus(200);
        $this->actingAs($commercialManager, 'sanctum')->getJson('/api/admin/users')->assertStatus(403);
        $this->actingAs($commercialManager, 'sanctum')->getJson('/api/admin/privacy/overview')->assertStatus(403);

        // Public demo isolated sample data leaks zero real user emails
        $privatePlayer = User::factory()->create([
            'role' => 'player',
            'is_active' => true,
            'name' => 'HiddenGhost' . uniqid(),
            'email' => 'secret_live_player@aervyn.test',
        ]);
        $viewer = User::factory()->create(['role' => 'player', 'is_active' => true]);

        $demoSample = $this->getJson('/api/buyer-demo/sample-data')->assertStatus(200);
        $this->assertStringNotContainsString('secret_live_player@aervyn.test', $demoSample->getContent());

        // Social & leaderboard privacy enforcement
        $this->actingAs($privatePlayer, 'sanctum')->putJson('/api/privacy/settings', [
            'show_public_profile' => false,
            'show_leaderboard_profile' => false,
            'show_activity_feed' => false,
        ])->assertStatus(200);

        $this->assertNull(SocialActivityService::log($privatePlayer, 'world_completed', 'Should not post when private'));

        $lb = $this->actingAs($viewer, 'sanctum')->getJson('/api/player/leaderboard')->assertStatus(200);
        $ids = collect($lb->json('leaderboard'))->pluck('user_id')->all();
        $this->assertNotContains($privatePlayer->id, $ids);

        $search = $this->actingAs($viewer, 'sanctum')->getJson('/api/social/search?q=' . urlencode($privatePlayer->name))->assertStatus(200);
        $found = collect($search->json('data'))->firstWhere('id', $privatePlayer->id);
        $this->assertTrue($found['is_private']);
        $this->assertNull($found['xp']);

        // Log redaction strips passwords and bearer tokens
        $redacted = PrivacyRedactionService::redactArray([
            'password' => 'PlainSecret123',
            'nested' => ['access_token' => 'tok_xyz'],
            'msg' => 'Authorization: Bearer mySecretToken999',
        ]);
        $this->assertEquals('[REDACTED]', $redacted['password']);
        $this->assertEquals('[REDACTED]', $redacted['nested']['access_token']);
        $this->assertStringNotContainsString('mySecretToken999', $redacted['msg']);

        $audit = AdminActivityLog::log('PRIVACY_REDACTION_CHECK', 'User', '1', ['password' => 'ShouldRedact']);
        $this->assertEquals('[REDACTED]', $audit->details['password']);
    }
}
