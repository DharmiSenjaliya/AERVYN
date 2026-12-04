<?php

namespace Tests\Feature;

use App\Models\AdminActivityLog;
use App\Models\BackupVerificationLog;
use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DisasterRecoveryAndResilienceTest extends TestCase
{
    public function test_health_liveness_readiness_and_scheduler_heartbeat(): void
    {
        $this->getJson('/api/health/live')
            ->assertStatus(200)
            ->assertJsonPath('status', 'LIVE');

        // Running scheduler command updates real heartbeat without fabricating telemetry
        $this->artisan('live-ops:tick')->assertExitCode(0);

        $this->getJson('/api/health')
            ->assertStatus(200)
            ->assertJsonPath('readiness_state', 'READY')
            ->assertJsonPath('checks.application', 'ok')
            ->assertJsonPath('checks.database', 'ok')
            ->assertJsonPath('checks.scheduler', 'ok');
    }

    public function test_player_save_validation_snapshots_quarantine_and_idor_recovery(): void
    {
        $playerA = User::firstOrCreate(
            ['email' => 'dr_player_a@aervyn.local'],
            ['name' => 'DR Player A', 'password' => Hash::make('Password123!'), 'role' => 'player', 'is_active' => true]
        );
        $playerB = User::firstOrCreate(
            ['email' => 'dr_player_b@aervyn.local'],
            ['name' => 'DR Player B', 'password' => Hash::make('Password123!'), 'role' => 'player', 'is_active' => true]
        );

        // 1. Seed initial save step 1 then advance to step 4
        $this->actingAs($playerA, 'sanctum')->getJson('/api/game/state?world=world_1&slot=1')
            ->assertStatus(200)
            ->assertJsonPath('save_version', 1);

        $this->actingAs($playerA, 'sanctum')->postJson('/api/game/save', [
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_step' => 4,
            'checkpoint_id' => 'cp_keystone_hall',
            'checkpoint_position' => ['x' => 12.5, 'y' => 1.0, 'z' => -8.0],
            'completed_objectives' => ['obj_enter_courtyard', 'obj_activate_pedestal'],
            'playtime_increment' => 120,
        ])->assertStatus(200)->assertJsonPath('save_version', 1);

        // 2. Reject malformed coordinate & impossible combat stat without overwriting step 4
        $this->actingAs($playerA, 'sanctum')->postJson('/api/game/save', [
            'world_id' => 'world_1',
            'save_slot' => 1,
            'current_step' => 2,
            'checkpoint_position' => ['x' => 'CORRUPT_NAN', 'y' => 1, 'z' => 0],
        ])->assertStatus(422);

        $this->actingAs($playerA, 'sanctum')->postJson('/api/game/save', [
            'world_id' => 'world_1',
            'save_slot' => 1,
            'combat_stats' => ['enemies_defeated' => -15],
        ])->assertStatus(422);

        $intact = PlayerProgress::where('user_id', $playerA->id)->where('world_id', 'world_1')->where('save_slot', 1)->first();
        $this->assertSame(4, (int) $intact->current_step);
        $this->assertSame('cp_keystone_hall', $intact->checkpoint_id);

        // 3. Reset run -> automatically captures 'pre_reset' valid snapshot
        $this->actingAs($playerA, 'sanctum')->postJson('/api/game/reset', [
            'world_id' => 'world_1',
            'save_slot' => 1,
        ])->assertStatus(200)->assertJsonPath('progress.current_step', 1);

        $snapRes = $this->actingAs($playerA, 'sanctum')->getJson('/api/game/slots/1/snapshots')
            ->assertStatus(200);

        $preResetSnap = collect($snapRes->json('snapshots'))->firstWhere('snapshot_reason', 'pre_reset');
        $this->assertNotNull($preResetSnap);
        $this->assertTrue($preResetSnap['checksum_valid']);
        $this->assertSame(4, (int) $preResetSnap['current_step']);

        // 4. IDOR guard: Player B cannot restore Player A's snapshot
        $this->actingAs($playerB, 'sanctum')
            ->postJson("/api/game/slots/1/restore/{$preResetSnap['id']}")
            ->assertStatus(403);

        // 5. Player A cleanly recovers progress from verified snapshot
        $this->actingAs($playerA, 'sanctum')
            ->postJson("/api/game/slots/1/restore/{$preResetSnap['id']}")
            ->assertStatus(200)
            ->assertJsonPath('progress.current_step', 4)
            ->assertJsonPath('progress.checkpoint_id', 'cp_keystone_hall');

        // 6. Tampered snapshot payload gets quarantined and rejected
        $badSnap = PlayerSaveSnapshot::create([
            'user_id' => $playerA->id,
            'world_id' => 'world_1',
            'save_slot' => 1,
            'save_version' => 1,
            'save_revision' => 2,
            'snapshot_reason' => 'manual_recovery',
            'status' => 'VALID',
            'state_payload' => ['current_step' => 9],
            'checksum_sha256' => str_repeat('0', 64),
            'created_at' => now(),
        ]);

        $this->actingAs($playerA, 'sanctum')
            ->postJson("/api/game/slots/1/restore/{$badSnap->id}")
            ->assertStatus(422);

        $this->assertSame('QUARANTINED', $badSnap->fresh()->status);
    }

    public function test_admin_dr_integrity_audit_and_backup_lifecycle(): void
    {
        $admin = User::where('role', 'admin')->first();
        $player = User::where('role', 'player')->first();

        $this->actingAs($player, 'sanctum')->postJson('/api/admin/operations/integrity-audit')->assertStatus(403);

        $auditRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/integrity-audit')
            ->assertStatus(200)
            ->assertJsonPath('mode', 'READ_ONLY_DETECTION');

        $this->assertContains($auditRes->json('overall'), ['PASS', 'WARNING', 'FAIL']);

        $bakRes = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/operations/backups', [
            'backup_type' => 'database',
            'storage_location' => 'database/backups/aervyn_test_drill.sql.gz',
            'retention_tier' => 'daily',
            'retention_policy' => '7d / 4w / 6m',
            'size_bytes' => 297400,
            'checksum_sha256' => str_repeat('a', 64),
            'status' => 'PASS',
            'lifecycle_state' => 'CREATED',
            'restore_verified' => false,
        ])->assertStatus(201)->assertJsonPath('backup.lifecycle_state', 'CREATED');

        $bakId = $bakRes->json('backup.id');

        $this->actingAs($admin, 'sanctum')->postJson("/api/admin/operations/backups/{$bakId}/verify", [
            'lifecycle_state' => 'RESTORE_TESTED',
            'restore_verified' => true,
            'notes' => 'Isolated drill schema verification passed.',
        ])->assertStatus(200)
            ->assertJsonPath('backup.lifecycle_state', 'RESTORE_TESTED')
            ->assertJsonPath('backup.restore_verified', true);

        $this->assertNotNull(AdminActivityLog::where('action', 'DR_INTEGRITY_AUDIT_RUN')->latest('id')->first());
        $this->assertNotNull(AdminActivityLog::where('action', 'BACKUP_LIFECYCLE_UPDATED')->latest('id')->first());
    }
}
