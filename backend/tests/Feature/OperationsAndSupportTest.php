<?php

namespace Tests\Feature;

use App\Models\ApplicationError;
use App\Models\AdminActivityLog;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class OperationsAndSupportTest extends TestCase
{
    use DatabaseTransactions;

    public function test_health_endpoint_returns_safe_fields_without_secrets(): void
    {
        $res = $this->getJson('/api/health');
        $res->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'app',
                'version',
                'environment',
                'maintenance_mode',
                'timestamp',
                'checks' => ['database', 'cache', 'storage', 'queue_driver'],
            ]);

        $raw = json_encode($res->json());
        $this->assertStringNotContainsString('DB_PASSWORD', $raw);
        $this->assertStringNotContainsString('APP_KEY', $raw);
    }

    public function test_buyer_support_portal_enforces_idor_upload_validation_and_hides_internal_notes(): void
    {
        Storage::fake('local');

        $buyerA = User::firstOrCreate(
            ['email' => 'buyer_a_sup@aervyn.local'],
            ['name' => 'Buyer A', 'password' => Hash::make('Password123!'), 'role' => 'player', 'is_active' => true]
        );
        $buyerB = User::firstOrCreate(
            ['email' => 'buyer_b_sup@aervyn.local'],
            ['name' => 'Buyer B', 'password' => Hash::make('Password123!'), 'role' => 'player', 'is_active' => true]
        );
        $admin = User::where('role', 'admin')->first();

        // Guest blocked
        $this->getJson('/api/support/tickets')->assertStatus(401);

        // Dangerous attachment rejected
        $badFile = UploadedFile::fake()->create('shell.php', 10);
        $this->actingAs($buyerA, 'sanctum')->post('/api/support/tickets', [
            'subject' => 'Bad Attachment Test',
            'category' => 'Installation',
            'priority' => 'P2',
            'description' => 'Attempting disallowed script upload.',
            'attachment' => $badFile,
        ])->assertStatus(422);

        // Permitted attachment accepted & status starts OPEN (never auto-resolved)
        $goodFile = UploadedFile::fake()->create('install-log.txt', 20, 'text/plain');
        $createRes = $this->actingAs($buyerA, 'sanctum')->post('/api/support/tickets', [
            'subject' => 'Staging Deployment Question',
            'category' => 'Deployment',
            'priority' => 'P1',
            'buyer_company' => 'Buyer A Interactive',
            'description' => 'Need clarification on Nginx SPA rewrite block in staging.',
            'attachment' => $goodFile,
        ]);
        $createRes->assertStatus(201)
            ->assertJsonPath('ticket.status', 'OPEN')
            ->assertJsonPath('ticket.priority', 'P1');

        $ticketId = $createRes->json('ticket.id');

        // IDOR protection: Buyer B cannot view, reply to, or download Buyer A's ticket
        $this->actingAs($buyerB, 'sanctum')->getJson("/api/support/tickets/{$ticketId}")->assertStatus(403);
        $this->actingAs($buyerB, 'sanctum')->postJson("/api/support/tickets/{$ticketId}/reply", ['message' => 'Unauthorized'])->assertStatus(403);
        $this->actingAs($buyerB, 'sanctum')->get("/api/support/tickets/{$ticketId}/attachment")->assertStatus(403);

        // Admin updates with internal_notes + buyer_visible_response
        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/support/tickets/{$ticketId}", [
            'status' => 'WAITING FOR BUYER',
            'priority' => 'P1',
            'request_classification' => 'Configuration',
            'billing_assessment' => 'Included',
            'internal_notes' => 'CONFIDENTIAL INTERNAL ENGINEER NOTE DO NOT EXPOSE',
            'buyer_visible_response' => 'Please verify try_files $uri /index.html in deployment/nginx config.',
        ])->assertStatus(200);

        // Buyer A sees buyer_visible_response & NEVER sees internal_notes
        $viewRes = $this->actingAs($buyerA, 'sanctum')->getJson("/api/support/tickets/{$ticketId}");
        $viewRes->assertStatus(200)
            ->assertJsonPath('ticket.status', 'WAITING FOR BUYER')
            ->assertJsonPath('ticket.buyer_visible_response', 'Please verify try_files $uri /index.html in deployment/nginx config.');
        $this->assertArrayNotHasKey('internal_notes', $viewRes->json('ticket'));

        // Buyer A can reply, close, and reopen cleanly
        $this->actingAs($buyerA, 'sanctum')->postJson("/api/support/tickets/{$ticketId}/reply", [
            'message' => 'Confirmed working on staging.',
            'action' => 'close',
        ])->assertStatus(200)->assertJsonPath('ticket.status', 'CLOSED');

        $this->actingAs($buyerA, 'sanctum')->postJson("/api/support/tickets/{$ticketId}/reply", [
            'message' => 'One follow-up question.',
            'action' => 'reopen',
        ])->assertStatus(200)->assertJsonPath('ticket.status', 'OPEN');
    }

    public function test_admin_operations_incidents_errors_maintenance_releases_backups_and_audit(): void
    {
        $admin = User::where('role', 'admin')->first();
        $player = User::where('role', 'player')->first();

        // Non-admin blocked
        $this->getJson('/api/admin/operations/overview')->assertStatus(401);
        $this->actingAs($player, 'sanctum')->getJson('/api/admin/operations/overview')->assertStatus(403);

        // Overview returns structured real checks
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/operations/overview')
            ->assertStatus(200)
            ->assertJsonStructure([
                'health' => ['backend', 'api', 'database', 'cache', 'storage', 'queue', 'scheduler'],
                'maintenance_state',
                'support_summary',
                'backup_summary',
            ]);

        // Error state lifecycle NEW -> INVESTIGATING -> VERIFIED
        $err = ApplicationError::create([
            'error_source' => 'backend',
            'environment' => 'testing',
            'error_type' => 'OPS_SMOKE_ERR',
            'endpoint' => '/api/test',
            'message_summary' => 'Test summary error',
            'status_code' => 500,
            'severity' => 'high',
            'is_resolved' => false,
            'resolution_state' => 'NEW',
            'occurred_at' => now(),
            'created_at' => now(),
        ]);
        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/operations/errors/{$err->id}", [
            'resolution_state' => 'VERIFIED',
        ])->assertStatus(200)->assertJsonPath('error.is_resolved', true);

        // Incident create & update (P0..P3)
        $incRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/incidents', [
            'title' => 'Staging Cache Timeout',
            'severity' => 'P1',
            'affected_system' => 'Cache Layer',
            'description' => 'Observed transient cache timeout during test.',
        ])->assertStatus(201);
        $incId = $incRes->json('incident.id');
        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/operations/incidents/{$incId}", [
            'status' => 'RESOLVED',
            'resolution' => 'Adjusted cache TTL configuration.',
        ])->assertStatus(200)->assertJsonPath('incident.status', 'RESOLVED');

        // Scheduled Maintenance + Maintenance Mode ETA/Support Contact keeping Admin unlocked
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/maintenances', [
            'title' => 'Planned DB Index Check',
            'start_time' => now()->addDay()->toIso8601String(),
            'reason' => 'Index review',
        ])->assertStatus(201);

        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/settings/maintenance', [
            'enabled' => true,
            'reason' => 'Planned ops check',
            'expected_availability' => '15 minutes',
            'support_contact' => 'ops@aervyn.local',
        ])->assertStatus(200);

        // Ordinary player gets 503 on game route, admin still accesses admin ops
        $this->actingAs($player, 'sanctum')->getJson('/api/game/state')
            ->assertStatus(503)
            ->assertJsonPath('expected_availability', '15 minutes')
            ->assertJsonPath('support_contact', 'ops@aervyn.local');
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/operations/overview')->assertStatus(200);

        // Turn maintenance back off cleanly
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/settings/maintenance', ['enabled' => false])->assertStatus(200);

        // Release, Backup Drill & White-Label Buyer Environment
        $relRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/releases', [
            'version' => '1.1.3-rc-test',
            'release_type' => 'PATCH',
            'release_date' => now()->toDateString(),
            'summary' => 'Maintenance & operations verification patch',
            'save_compatibility_verified' => true,
            'status' => 'staged',
        ])->assertStatus(201);

        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/operations/releases/{$relRes->json('release.id')}/status", [
            'status' => 'released',
        ])->assertStatus(200);

        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/backups', [
            'backup_type' => 'full',
            'storage_location' => 'E:/backups/manual_drill',
            'status' => 'PASS',
            'restore_verified' => true,
            'verified_steps' => ['Backup', 'Restore', 'Migration Check', 'App Boot', 'Save Verification'],
        ])->assertStatus(201);

        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/environments', [
            'buyer_company' => 'Horizon Studio',
            'license_status' => 'ACTIVE',
            'branding_mode' => 'White-Label',
        ])->assertStatus(201);

        $this->assertNotNull(AdminActivityLog::where('action', 'RELEASE_RECORDED')->latest('id')->first());
        $this->assertNotNull(AdminActivityLog::where('action', 'RESTORE_DRILL_LOGGED')->latest('id')->first());
    }
}
