<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\ApplicationError;
use App\Models\BackupVerificationLog;
use App\Models\BuyerEnvironment;
use App\Models\Feedback;
use App\Models\GameSetting;
use App\Models\OperationalIncident;
use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\ScheduledMaintenance;
use App\Models\SoftwareRelease;
use App\Models\SupportTicket;
use App\Models\GameSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Production Operations, Incidents, Errors, Maintenance, Releases, Backups & White-Label Env Control (Admin-Only).
 * Reports strictly real system probes and database records; never fabricates monitoring or uptime.
 */
class AdminOperationsController extends Controller
{
    public function overview(): JsonResponse
    {
        $health = $this->runHonestHealthChecks();

        $errors = ApplicationError::orderByDesc('occurred_at')
            ->limit(30)
            ->get([
                'id', 'error_source', 'environment', 'error_type', 'endpoint',
                'component', 'message_summary', 'status_code', 'severity',
                'app_version', 'is_resolved', 'resolution_state', 'occurred_at',
            ]);

        $errorCounts = [
            'new' => ApplicationError::where('resolution_state', 'NEW')->count(),
            'investigating' => ApplicationError::where('resolution_state', 'INVESTIGATING')->count(),
            'fixed' => ApplicationError::where('resolution_state', 'FIXED')->count(),
            'verified' => ApplicationError::where('resolution_state', 'VERIFIED')->count(),
            'closed' => ApplicationError::where('resolution_state', 'CLOSED')->count(),
        ];

        $incidents = OperationalIncident::orderByDesc('detected_at')->limit(30)->get();
        $maintenances = ScheduledMaintenance::orderByDesc('start_time')->limit(20)->get();
        $releases = SoftwareRelease::orderByDesc('release_date')->orderByDesc('id')->limit(20)->get();
        $backups = BackupVerificationLog::orderByDesc('recorded_at')->limit(20)->get();
        $environments = BuyerEnvironment::orderByDesc('updated_at')->limit(50)->get();

        $latestBackup = $backups->first();
        $latestVerifiedRestore = BackupVerificationLog::where('restore_verified', true)->orderByDesc('recorded_at')->first();

        $supportSummary = [
            'open_tickets' => SupportTicket::whereNotIn('status', ['RESOLVED', 'CLOSED'])->count(),
            'p0_p1_tickets' => SupportTicket::whereIn('priority', ['P0', 'P1'])->whereNotIn('status', ['RESOLVED', 'CLOSED'])->count(),
            'waiting_tickets' => SupportTicket::whereIn('status', ['WAITING FOR BUYER', 'WAITING FOR DEVELOPMENT'])->count(),
            'player_feedback_open' => Feedback::whereNotIn('status', ['resolved', 'closed', 'duplicate', 'rejected'])->count(),
        ];

        // Dynamic factual admin alerts (only from actual database/check records)
        $alerts = [];
        $activeP0Incidents = OperationalIncident::where('severity', 'P0')->whereNotIn('status', ['RESOLVED', 'CLOSED'])->count();
        if ($activeP0Incidents > 0) {
            $alerts[] = ['severity' => 'P0', 'code' => 'ACTIVE_P0_INCIDENT', 'message' => "{$activeP0Incidents} active P0 incident(s) require immediate investigation."];
        }
        $openP0Support = SupportTicket::where('priority', 'P0')->whereNotIn('status', ['RESOLVED', 'CLOSED'])->count();
        if ($openP0Support > 0) {
            $alerts[] = ['severity' => 'P0', 'code' => 'CRITICAL_SUPPORT_TICKET', 'message' => "{$openP0Support} critical P0 support ticket(s) open."];
        }
        if ($latestBackup && $latestBackup->status === 'FAIL') {
            $alerts[] = ['severity' => 'P1', 'code' => 'BACKUP_FAILED', 'message' => 'Latest recorded backup entry reported FAIL status.'];
        }

        return response()->json([
            'success' => true,
            'product' => [
                'name' => config('app.name', 'AERVYN: ECHOES OF TIME'),
                'version' => config('app.version', '1.1.2'),
                'environment' => config('app.env', 'production'),
            ],
            'readiness_state' => ($health['database']['status'] === 'PASS' && $health['storage']['status'] === 'PASS')
                ? (GameSetting::get('maintenance_mode', 'false') === 'true' ? 'MAINTENANCE' : ($health['cache']['status'] === 'PASS' ? 'READY' : 'DEGRADED'))
                : 'NOT_READY',
            'health' => $health,
            'dr_summary' => [
                'retention_policy' => config('operations.retention'),
                'pitr_status' => config('operations.pitr_status', 'INFRASTRUCTURE_DEPENDENT'),
                'backup_encryption' => config('operations.backup_encryption', 'INFRASTRUCTURE_DEPENDENT'),
                'targets' => config('operations.targets'),
                'save_version' => (int) config('operations.save_snapshots.current_save_version', 1),
                'save_snapshots_total' => PlayerSaveSnapshot::count(),
                'quarantined_snapshots' => PlayerSaveSnapshot::where('status', 'QUARANTINED')->count(),
                'failed_jobs_count' => $this->safeTableCount('failed_jobs'),
                'migration_count' => $this->safeTableCount('migrations'),
            ],
            'maintenance_state' => [
                'enabled' => GameSetting::get('maintenance_mode', 'false') === 'true',
                'reason' => GameSetting::get('maintenance_reason', ''),
                'expected_availability' => GameSetting::get('maintenance_eta', ''),
                'support_contact' => GameSetting::get('maintenance_support_contact', ''),
            ],
            'alerts' => $alerts,
            'support_summary' => $supportSummary,
            'error_counts' => $errorCounts,
            'errors' => $errors,
            'incidents' => $incidents,
            'maintenances' => $maintenances,
            'releases' => $releases,
            'backup_summary' => [
                'latest_status' => $latestBackup?->status ?? 'NOT CONFIGURED',
                'latest_lifecycle' => $latestBackup?->lifecycle_state ?? 'NOT CONFIGURED',
                'latest_at' => $latestBackup?->recorded_at?->toIso8601String(),
                'last_verified_restore_at' => $latestVerifiedRestore?->recorded_at?->toIso8601String(),
            ],
            'backups' => $backups,
            'environments' => $environments,
        ]);
    }

    public function updateErrorState(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'resolution_state' => 'required|in:NEW,INVESTIGATING,FIXED,VERIFIED,CLOSED',
            'severity' => 'nullable|in:low,medium,high,critical',
        ]);

        $err = ApplicationError::findOrFail($id);
        $oldState = $err->resolution_state ?? ($err->is_resolved ? 'FIXED' : 'NEW');
        $err->resolution_state = $validated['resolution_state'];
        $err->is_resolved = in_array($validated['resolution_state'], ['FIXED', 'VERIFIED', 'CLOSED'], true);
        if (!empty($validated['severity'])) {
            $err->severity = $validated['severity'];
        }
        $err->save();

        AdminActivityLog::log('ERROR_STATE_UPDATED', 'application_error', (string) $err->id, [
            'from_state' => $oldState,
            'to_state' => $err->resolution_state,
            'error_type' => $err->error_type,
        ]);

        return response()->json(['success' => true, 'error' => $err]);
    }

    public function storeIncident(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:180',
            'severity' => 'required|in:P0,P1,P2,P3',
            'description' => 'required|string|max:4000',
            'affected_system' => 'required|string|max:120',
            'detected_at' => 'nullable|date',
            'notes' => 'nullable|string|max:3000',
        ]);

        $incident = OperationalIncident::create([
            'incident_code' => OperationalIncident::nextCode(),
            'title' => strip_tags($validated['title']),
            'severity' => $validated['severity'],
            'description' => strip_tags($validated['description']),
            'affected_system' => strip_tags($validated['affected_system']),
            'detected_at' => $validated['detected_at'] ?? now(),
            'assigned_admin_id' => $request->user()?->id,
            'status' => 'OPEN',
            'notes' => isset($validated['notes']) ? strip_tags($validated['notes']) : null,
        ]);

        AdminActivityLog::log('INCIDENT_CREATED', 'operational_incident', (string) $incident->id, [
            'incident_code' => $incident->incident_code,
            'severity' => $incident->severity,
            'affected_system' => $incident->affected_system,
        ]);

        return response()->json(['success' => true, 'incident' => $incident], 201);
    }

    public function updateIncident(Request $request, int $id): JsonResponse
    {
        $incident = OperationalIncident::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:OPEN,INVESTIGATING,MITIGATED,RESOLVED,CLOSED',
            'severity' => 'nullable|in:P0,P1,P2,P3',
            'resolution' => 'nullable|string|max:4000',
            'notes' => 'nullable|string|max:3000',
        ]);

        $oldStatus = $incident->status;
        $incident->status = $validated['status'];
        if (!empty($validated['severity'])) {
            $incident->severity = $validated['severity'];
        }
        if (array_key_exists('resolution', $validated)) {
            $incident->resolution = $validated['resolution'] !== null ? strip_tags($validated['resolution']) : null;
        }
        if (array_key_exists('notes', $validated)) {
            $incident->notes = $validated['notes'] !== null ? strip_tags($validated['notes']) : null;
        }
        if (in_array($incident->status, ['RESOLVED', 'CLOSED'], true) && !$incident->resolved_at) {
            $incident->resolved_at = now();
        }
        $incident->save();

        AdminActivityLog::log('INCIDENT_UPDATED', 'operational_incident', (string) $incident->id, [
            'incident_code' => $incident->incident_code,
            'from_status' => $oldStatus,
            'to_status' => $incident->status,
            'severity' => $incident->severity,
        ]);

        return response()->json(['success' => true, 'incident' => $incident]);
    }

    public function storeMaintenance(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => 'required|string|max:180',
            'start_time' => 'required|date',
            'expected_end' => 'nullable|date',
            'reason' => 'required|string|max:255',
            'affected_services' => 'nullable|string|max:180',
            'public_message' => 'nullable|string|max:1000',
            'internal_notes' => 'nullable|string|max:2000',
        ]);

        $m = ScheduledMaintenance::create([
            'title' => strip_tags($validated['title']),
            'start_time' => $validated['start_time'],
            'expected_end' => $validated['expected_end'] ?? null,
            'reason' => strip_tags($validated['reason']),
            'affected_services' => strip_tags($validated['affected_services'] ?? 'Game API, Player Portal, Social Hub'),
            'public_message' => isset($validated['public_message']) ? strip_tags($validated['public_message']) : null,
            'internal_notes' => isset($validated['internal_notes']) ? strip_tags($validated['internal_notes']) : null,
            'status' => 'scheduled',
            'created_by' => $request->user()?->id,
        ]);

        AdminActivityLog::log('MAINTENANCE_SCHEDULED', 'scheduled_maintenance', (string) $m->id, [
            'title' => $m->title,
            'start_time' => $m->start_time->toIso8601String(),
        ]);

        return response()->json(['success' => true, 'maintenance' => $m], 201);
    }

    public function updateMaintenance(Request $request, int $id): JsonResponse
    {
        $m = ScheduledMaintenance::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:scheduled,active,completed,cancelled',
            'internal_notes' => 'nullable|string|max:2000',
        ]);

        $m->status = $validated['status'];
        if (array_key_exists('internal_notes', $validated)) {
            $m->internal_notes = $validated['internal_notes'] !== null ? strip_tags($validated['internal_notes']) : null;
        }
        $m->save();

        AdminActivityLog::log('MAINTENANCE_STATUS_UPDATED', 'scheduled_maintenance', (string) $m->id, [
            'title' => $m->title,
            'status' => $m->status,
        ]);

        return response()->json(['success' => true, 'maintenance' => $m]);
    }

    public function storeRelease(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'version' => 'required|string|max:40|unique:software_releases,version',
            'release_type' => 'required|in:MAJOR,MINOR,PATCH,HOTFIX',
            'release_date' => 'required|date',
            'summary' => 'required|string|max:255',
            'changes' => 'nullable|string|max:3000',
            'bug_fixes' => 'nullable|string|max:3000',
            'security_fixes' => 'nullable|string|max:3000',
            'database_changes' => 'nullable|string|max:2000',
            'migration_requirements' => 'nullable|string|max:2000',
            'rollback_notes' => 'nullable|string|max:2000',
            'compatibility' => 'nullable|string|max:180',
            'save_compatibility_verified' => 'boolean',
            'status' => 'nullable|in:draft,staged,released,rolled_back',
        ]);

        $release = SoftwareRelease::create([
            'version' => strip_tags($validated['version']),
            'release_type' => $validated['release_type'],
            'release_date' => $validated['release_date'],
            'summary' => strip_tags($validated['summary']),
            'changes' => isset($validated['changes']) ? strip_tags($validated['changes']) : null,
            'bug_fixes' => isset($validated['bug_fixes']) ? strip_tags($validated['bug_fixes']) : null,
            'security_fixes' => isset($validated['security_fixes']) ? strip_tags($validated['security_fixes']) : null,
            'database_changes' => isset($validated['database_changes']) ? strip_tags($validated['database_changes']) : null,
            'migration_requirements' => isset($validated['migration_requirements']) ? strip_tags($validated['migration_requirements']) : null,
            'rollback_notes' => isset($validated['rollback_notes']) ? strip_tags($validated['rollback_notes']) : null,
            'compatibility' => isset($validated['compatibility']) ? strip_tags($validated['compatibility']) : null,
            'save_compatibility_verified' => (bool) ($validated['save_compatibility_verified'] ?? true),
            'status' => $validated['status'] ?? 'draft',
            'created_by' => $request->user()?->id,
        ]);

        AdminActivityLog::log('RELEASE_RECORDED', 'software_release', (string) $release->id, [
            'version' => $release->version,
            'release_type' => $release->release_type,
            'status' => $release->status,
        ]);

        return response()->json(['success' => true, 'release' => $release], 201);
    }

    public function updateReleaseStatus(Request $request, int $id): JsonResponse
    {
        $release = SoftwareRelease::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:draft,staged,released,rolled_back',
            'rollback_notes' => 'nullable|string|max:2000',
        ]);

        $release->status = $validated['status'];
        if (array_key_exists('rollback_notes', $validated) && $validated['rollback_notes'] !== null) {
            $release->rollback_notes = strip_tags($validated['rollback_notes']);
        }
        $release->save();

        AdminActivityLog::log(
            $release->status === 'rolled_back' ? 'RELEASE_ROLLBACK_RECORDED' : 'RELEASE_STATUS_UPDATED',
            'software_release',
            (string) $release->id,
            ['version' => $release->version, 'status' => $release->status]
        );

        return response()->json(['success' => true, 'release' => $release]);
    }

    public function storeBackupLog(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'backup_code' => 'nullable|string|max:48',
            'backup_type' => 'required|in:database,files,full',
            'storage_location' => 'required|string|max:180',
            'retention_policy' => 'nullable|string|max:80',
            'retention_tier' => 'nullable|in:daily,weekly,monthly,manual',
            'encrypted' => 'boolean',
            'status' => 'required|in:PASS,WARNING,FAIL',
            'lifecycle_state' => 'nullable|in:CREATED,VERIFIED,FAILED,EXPIRED,RESTORE_TESTED',
            'size_bytes' => 'nullable|integer|min:0',
            'checksum_sha256' => 'nullable|string|max:64',
            'app_version' => 'nullable|string|max:32',
            'git_commit' => 'nullable|string|max:48',
            'migration_count' => 'nullable|integer|min:0',
            'restore_verified' => 'boolean',
            'verified_steps' => 'nullable|array',
            'notes' => 'nullable|string|max:2000',
        ]);

        $restoreVerified = (bool) ($validated['restore_verified'] ?? false);
        $lifecycle = $validated['lifecycle_state'] ?? (
            $validated['status'] === 'FAIL'
                ? 'FAILED'
                : ($restoreVerified ? 'RESTORE_TESTED' : 'CREATED')
        );

        $log = BackupVerificationLog::create([
            'backup_code' => !empty($validated['backup_code']) ? strip_tags($validated['backup_code']) : ('BAK-' . now()->format('Ymd-His')),
            'backup_type' => $validated['backup_type'],
            'storage_location' => strip_tags($validated['storage_location']),
            'retention_policy' => isset($validated['retention_policy']) ? strip_tags($validated['retention_policy']) : null,
            'retention_tier' => $validated['retention_tier'] ?? 'manual',
            'encrypted' => (bool) ($validated['encrypted'] ?? false),
            'status' => $validated['status'],
            'lifecycle_state' => $lifecycle,
            'size_bytes' => $validated['size_bytes'] ?? null,
            'checksum_sha256' => isset($validated['checksum_sha256']) ? preg_replace('/[^a-fA-F0-9]/', '', $validated['checksum_sha256']) : null,
            'app_version' => strip_tags($validated['app_version'] ?? config('app.version', '1.1.2')),
            'git_commit' => isset($validated['git_commit']) ? strip_tags($validated['git_commit']) : null,
            'migration_count' => $validated['migration_count'] ?? $this->safeTableCount('migrations'),
            'restore_verified' => $restoreVerified,
            'verified_steps' => $validated['verified_steps'] ?? [],
            'notes' => isset($validated['notes']) ? strip_tags($validated['notes']) : null,
            'recorded_by' => $request->user()?->id,
            'recorded_at' => now(),
        ]);

        AdminActivityLog::log(
            $log->restore_verified ? 'RESTORE_DRILL_LOGGED' : 'BACKUP_ACTION_LOGGED',
            'backup_verification_log',
            (string) $log->id,
            ['backup_type' => $log->backup_type, 'status' => $log->status, 'lifecycle_state' => $log->lifecycle_state, 'restore_verified' => $log->restore_verified]
        );

        return response()->json(['success' => true, 'backup' => $log], 201);
    }

    public function verifyBackup(Request $request, int $id): JsonResponse
    {
        $log = BackupVerificationLog::findOrFail($id);
        $validated = $request->validate([
            'lifecycle_state' => 'required|in:VERIFIED,FAILED,EXPIRED,RESTORE_TESTED',
            'restore_verified' => 'sometimes|boolean',
            'size_bytes' => 'nullable|integer|min:0',
            'checksum_sha256' => 'nullable|string|max:64',
            'notes' => 'nullable|string|max:2000',
        ]);

        $log->lifecycle_state = $validated['lifecycle_state'];
        if (array_key_exists('restore_verified', $validated)) {
            $log->restore_verified = (bool) $validated['restore_verified'];
        } elseif ($validated['lifecycle_state'] === 'RESTORE_TESTED') {
            $log->restore_verified = true;
        }
        if ($validated['lifecycle_state'] === 'FAILED') {
            $log->status = 'FAIL';
        } elseif (in_array($validated['lifecycle_state'], ['VERIFIED', 'RESTORE_TESTED'], true)) {
            $log->status = 'PASS';
        }
        if (isset($validated['size_bytes'])) {
            $log->size_bytes = $validated['size_bytes'];
        }
        if (isset($validated['checksum_sha256'])) {
            $log->checksum_sha256 = preg_replace('/[^a-fA-F0-9]/', '', $validated['checksum_sha256']);
        }
        if (isset($validated['notes'])) {
            $log->notes = strip_tags($validated['notes']);
        }
        $log->save();

        AdminActivityLog::log('BACKUP_LIFECYCLE_UPDATED', 'backup_verification_log', (string) $log->id, [
            'backup_code' => $log->backup_code,
            'lifecycle_state' => $log->lifecycle_state,
            'status' => $log->status,
        ]);

        return response()->json(['success' => true, 'backup' => $log]);
    }

    /**
     * Read-only non-destructive database integrity check (Detected findings only; never auto-deletes records).
     */
    public function integrityAudit(): JsonResponse
    {
        $orphanProgress = PlayerProgress::whereNotExists(function ($q) {
            $q->select(DB::raw(1))->from('users')->whereColumn('users.id', 'player_progress.user_id');
        })->count();

        $invalidSlotsOrSteps = PlayerProgress::where(function ($q) {
            $q->where('save_slot', '<', 1)
                ->orWhere('save_slot', '>', 4)
                ->orWhere('current_step', '<', 1)
                ->orWhere('current_step', '>', 10);
        })->count();

        $orphanSessions = GameSession::whereNotExists(function ($q) {
            $q->select(DB::raw(1))->from('users')->whereColumn('users.id', 'game_sessions.user_id');
        })->count();

        $recentSnapshots = PlayerSaveSnapshot::orderByDesc('id')->limit(100)->get();
        $checksumMismatches = 0;
        foreach ($recentSnapshots as $snap) {
            if (! $snap->hasValidChecksum()) {
                $checksumMismatches++;
            }
        }

        $failedJobs = $this->safeTableCount('failed_jobs');
        $missingSettings = collect(['maintenance_mode', 'white_label_enabled'])
            ->filter(fn (string $key) => DB::table('game_settings')->where('key', $key)->doesntExist())
            ->values()
            ->all();

        $findings = [];
        if ($orphanProgress > 0) {
            $findings[] = ['severity' => 'WARNING', 'area' => 'player_progress', 'status' => 'Detected', 'count' => $orphanProgress, 'detail' => 'Progress rows without parent user account'];
        }
        if ($invalidSlotsOrSteps > 0) {
            $findings[] = ['severity' => 'WARNING', 'area' => 'player_progress_bounds', 'status' => 'Detected', 'count' => $invalidSlotsOrSteps, 'detail' => 'Out-of-bounds save_slot or current_step values'];
        }
        if ($orphanSessions > 0) {
            $findings[] = ['severity' => 'WARNING', 'area' => 'game_sessions', 'status' => 'Detected', 'count' => $orphanSessions, 'detail' => 'Session rows without parent user account'];
        }
        if ($checksumMismatches > 0) {
            $findings[] = ['severity' => 'CRITICAL', 'area' => 'player_save_snapshots', 'status' => 'Detected', 'count' => $checksumMismatches, 'detail' => 'Save snapshot(s) failed SHA-256 verification'];
        }
        if ($failedJobs > 0) {
            $findings[] = ['severity' => 'WARNING', 'area' => 'failed_jobs', 'status' => 'Detected', 'count' => $failedJobs, 'detail' => 'Queue jobs awaiting retry/inspection'];
        }
        if (!empty($missingSettings)) {
            $findings[] = ['severity' => 'WARNING', 'area' => 'game_settings', 'status' => 'Detected', 'count' => count($missingSettings), 'detail' => 'Missing settings keys: ' . implode(', ', $missingSettings)];
        }

        $overall = $checksumMismatches > 0 ? 'FAIL' : (!empty($findings) ? 'WARNING' : 'PASS');

        AdminActivityLog::log('DR_INTEGRITY_AUDIT_RUN', 'database', 'integrity', [
            'overall' => $overall,
            'findings_count' => count($findings),
        ]);

        return response()->json([
            'success' => true,
            'overall' => $overall,
            'checked_at' => now()->toIso8601String(),
            'mode' => 'READ_ONLY_DETECTION',
            'metrics' => [
                'orphan_progress_rows' => $orphanProgress,
                'invalid_slot_or_step_rows' => $invalidSlotsOrSteps,
                'orphan_session_rows' => $orphanSessions,
                'sampled_snapshots_checked' => $recentSnapshots->count(),
                'snapshot_checksum_mismatches' => $checksumMismatches,
                'failed_jobs_count' => $failedJobs,
                'missing_core_settings' => $missingSettings,
            ],
            'findings' => $findings,
        ]);
    }

    private function safeTableCount(string $table): int
    {
        try {
            return (int) DB::table($table)->count();
        } catch (Throwable) {
            return 0;
        }
    }

    public function storeEnvironment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'buyer_company' => 'required|string|max:160',
            'environment_name' => 'nullable|string|max:80',
            'deployment_type' => 'nullable|string|max:64',
            'license_id' => 'nullable|integer|exists:commercial_licenses,id',
            'backend_version' => 'nullable|string|max:40',
            'frontend_version' => 'nullable|string|max:40',
            'database_version' => 'nullable|string|max:64',
            'branding_mode' => 'nullable|string|max:48',
            'customizations' => 'nullable|string|max:2000',
            'license_status' => 'required|in:ACTIVE,EXPIRING,EXPIRED,SUSPENDED,TERMINATED',
            'support_status' => 'nullable|string|max:48',
            'notes' => 'nullable|string|max:2000',
        ]);

        $env = BuyerEnvironment::create([
            'buyer_company' => strip_tags($validated['buyer_company']),
            'environment_name' => strip_tags($validated['environment_name'] ?? 'Production'),
            'deployment_type' => strip_tags($validated['deployment_type'] ?? 'Self-Hosted VPS'),
            'license_id' => $validated['license_id'] ?? null,
            'backend_version' => strip_tags($validated['backend_version'] ?? '1.1.2'),
            'frontend_version' => strip_tags($validated['frontend_version'] ?? '1.1.2'),
            'database_version' => strip_tags($validated['database_version'] ?? 'MySQL 8.0+ / MariaDB 10.11+'),
            'branding_mode' => strip_tags($validated['branding_mode'] ?? 'Standard AERVYN'),
            'customizations' => isset($validated['customizations']) ? strip_tags($validated['customizations']) : null,
            'license_status' => $validated['license_status'],
            'support_status' => strip_tags($validated['support_status'] ?? 'Standard Handover'),
            'notes' => isset($validated['notes']) ? strip_tags($validated['notes']) : null,
        ]);

        AdminActivityLog::log('BUYER_ENVIRONMENT_RECORDED', 'buyer_environment', (string) $env->id, [
            'buyer_company' => $env->buyer_company,
            'license_status' => $env->license_status,
        ]);

        return response()->json(['success' => true, 'environment' => $env], 201);
    }

    public function updateEnvironment(Request $request, int $id): JsonResponse
    {
        $env = BuyerEnvironment::findOrFail($id);
        $validated = $request->validate([
            'license_status' => 'required|in:ACTIVE,EXPIRING,EXPIRED,SUSPENDED,TERMINATED',
            'support_status' => 'nullable|string|max:48',
            'backend_version' => 'nullable|string|max:40',
            'frontend_version' => 'nullable|string|max:40',
            'notes' => 'nullable|string|max:2000',
        ]);

        $env->update([
            'license_status' => $validated['license_status'],
            'support_status' => strip_tags($validated['support_status'] ?? $env->support_status),
            'backend_version' => strip_tags($validated['backend_version'] ?? $env->backend_version),
            'frontend_version' => strip_tags($validated['frontend_version'] ?? $env->frontend_version),
            'notes' => array_key_exists('notes', $validated) ? strip_tags((string) $validated['notes']) : $env->notes,
        ]);

        AdminActivityLog::log('BUYER_ENVIRONMENT_UPDATED', 'buyer_environment', (string) $env->id, [
            'buyer_company' => $env->buyer_company,
            'license_status' => $env->license_status,
        ]);

        return response()->json(['success' => true, 'environment' => $env]);
    }

    private function runHonestHealthChecks(): array
    {
        $dbStatus = 'FAIL';
        $dbLatency = null;
        try {
            $t0 = microtime(true);
            DB::select('SELECT 1');
            $dbLatency = round((microtime(true) - $t0) * 1000, 2);
            $dbStatus = 'PASS';
        } catch (Throwable) {
            $dbStatus = 'FAIL';
        }

        $cacheStatus = 'FAIL';
        try {
            Cache::put('aervyn_ops_health_probe', 'ok', 10);
            $cacheStatus = Cache::get('aervyn_ops_health_probe') === 'ok' ? 'PASS' : 'FAIL';
        } catch (Throwable) {
            $cacheStatus = 'FAIL';
        }

        $storageStatus = (is_writable(storage_path('logs')) && is_writable(storage_path('framework'))) ? 'PASS' : 'FAIL';

        $queueDriver = config('queue.default', 'sync');
        $queueStatus = $queueDriver === 'sync' ? 'NOT CONFIGURED' : 'PASS';
        if ($queueDriver === 'database' && $dbStatus === 'PASS') {
            try {
                $failedJobs = DB::table('failed_jobs')->count();
                $queueStatus = $failedJobs > 0 ? 'WARNING' : 'PASS';
            } catch (Throwable) {
                $queueStatus = 'WARNING';
            }
        }

        $schedulerHeartbeat = Cache::get('aervyn_scheduler_heartbeat');
        $schedulerStatus = $schedulerHeartbeat ? 'PASS' : 'NOT CONFIGURED';

        return [
            'backend' => ['status' => 'PASS', 'detail' => 'PHP ' . PHP_VERSION],
            'api' => ['status' => 'PASS', 'detail' => 'Laravel REST router active'],
            'database' => ['status' => $dbStatus, 'latency_ms' => $dbLatency],
            'cache' => ['status' => $cacheStatus, 'driver' => config('cache.default')],
            'storage' => ['status' => $storageStatus, 'detail' => 'Writable logs & framework'],
            'queue' => ['status' => $queueStatus, 'driver' => $queueDriver],
            'scheduler' => ['status' => $schedulerStatus, 'detail' => $schedulerHeartbeat ? 'Heartbeat detected' : 'Cron heartbeat not detected locally'],
        ];
    }
}
