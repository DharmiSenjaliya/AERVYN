<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\DataRequest;
use App\Models\DeletionRequest;
use App\Models\PrivacyAuditLog;
use App\Models\PrivacyConsent;
use App\Models\RetentionPolicy;
use App\Services\AccountDeletionService;
use App\Services\DataRetentionService;
use App\Services\SocialNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPrivacyController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        RetentionPolicy::ensureDefaults();

        $user = $request->user();
        $isSuperOrAdmin = $user->isSuperAdmin();

        $dataRequests = DataRequest::with(['user:id,name,deletion_status', 'exportJob:id,data_request_id,format,status,file_size_bytes,expires_at,download_count'])
            ->orderByDesc('id')
            ->limit(40)
            ->get();

        $deletionRequests = DeletionRequest::with('user:id,name,deletion_status,anonymized_at')
            ->orderByDesc('id')
            ->limit(40)
            ->get();

        $consentSummary = [
            'optional_analytics_opt_in' => PrivacyConsent::where('category', 'optional_analytics')->where('granted', true)->distinct('user_id')->count('user_id'),
            'marketing_opt_in' => PrivacyConsent::where('category', 'marketing_communications')->where('granted', true)->distinct('user_id')->count('user_id'),
            'total_records' => PrivacyConsent::count(),
        ];

        $recentConsents = PrivacyConsent::orderByDesc('id')
            ->limit(30)
            ->get(['id', 'user_id', 'subject_email_hash', 'category', 'granted', 'policy_version', 'consent_source', 'consented_at', 'withdrawn_at', 'created_at']);

        $retentionPolicies = RetentionPolicy::orderBy('id')->get();
        $auditLogs = $isSuperOrAdmin
            ? PrivacyAuditLog::orderByDesc('id')->limit(50)->get()
            : [];

        return response()->json([
            'success' => true,
            'summary' => [
                'open_data_requests' => DataRequest::whereIn('status', ['PENDING_VERIFICATION', 'PENDING', 'PROCESSING'])->count(),
                'scheduled_deletions' => DeletionRequest::whereIn('status', ['PENDING', 'SCHEDULED'])->count(),
                'completed_deletions' => DeletionRequest::where('status', 'COMPLETED')->count(),
                'consent_summary' => $consentSummary,
            ],
            'data_requests' => $dataRequests,
            'deletion_requests' => $deletionRequests,
            'recent_consents' => $recentConsents,
            'retention_policies' => $retentionPolicies,
            'privacy_audit_logs' => $auditLogs,
        ]);
    }

    public function updateDataRequest(Request $request, int $id): JsonResponse
    {
        $req = DataRequest::findOrFail($id);
        $validated = $request->validate([
            'status' => 'required|in:PROCESSING,COMPLETED,REJECTED',
            'rejection_reason' => 'nullable|string|max:500',
            'notes' => 'nullable|string|max:1000',
        ]);

        $req->status = $validated['status'];
        $req->handled_by = $request->user()->id;
        if ($validated['status'] === 'PROCESSING') {
            $req->processed_at = now('UTC');
        }
        if (in_array($validated['status'], ['COMPLETED', 'REJECTED'], true)) {
            $req->completed_at = now('UTC');
        }
        if (isset($validated['rejection_reason'])) {
            $req->rejection_reason = strip_tags($validated['rejection_reason']);
        }
        if (isset($validated['notes'])) {
            $req->notes = strip_tags($validated['notes']);
        }
        $req->save();

        PrivacyAuditLog::record(
            'ADMIN_DATA_REQUEST_UPDATED',
            $req->user_id,
            'data_request',
            (string) $req->id,
            ['request_code' => $req->request_code, 'status' => $req->status],
            $request->user()
        );
        AdminActivityLog::log('PRIVACY_DATA_REQUEST_UPDATED', 'data_request', (string) $req->id, ['status' => $req->status]);

        if ($req->user && $req->status === 'REJECTED') {
            try {
                SocialNotificationService::notify(
                    $req->user,
                    'privacy_request_rejected',
                    'Privacy Request Updated',
                    "Request {$req->request_code} could not be completed: " . ($req->rejection_reason ?: 'Please contact support.'),
                    '/player/privacy'
                );
            } catch (\Throwable) {
            }
        }

        return response()->json(['success' => true, 'data_request' => $req]);
    }

    public function processDeletionRequest(Request $request, int $id): JsonResponse
    {
        $deletion = DeletionRequest::findOrFail($id);
        $validated = $request->validate([
            'action' => 'required|in:execute,reject',
            'reason' => 'nullable|string|max:500',
        ]);

        if ($validated['action'] === 'reject') {
            if (!in_array($deletion->status, ['PENDING', 'SCHEDULED'], true)) {
                return response()->json(['success' => false, 'message' => 'Cannot reject a deletion request in state ' . $deletion->status], 422);
            }

            $deletion->update([
                'status' => 'REJECTED',
                'handled_by' => $request->user()->id,
                'summary_notes' => $validated['reason'] ? strip_tags($validated['reason']) : 'Rejected by administrator.',
            ]);

            if ($deletion->user && $deletion->user->deletion_status === 'PENDING') {
                $deletion->user->update(['deletion_status' => 'NONE', 'deletion_scheduled_for' => null]);
            }
            if ($deletion->dataRequest) {
                $deletion->dataRequest->update([
                    'status' => 'REJECTED',
                    'rejection_reason' => $validated['reason'] ? strip_tags($validated['reason']) : 'Rejected by administrator.',
                    'handled_by' => $request->user()->id,
                    'completed_at' => now('UTC'),
                ]);
            }

            PrivacyAuditLog::record('ADMIN_DELETION_REJECTED', $deletion->user_id, 'deletion_request', (string) $deletion->id, ['deletion_code' => $deletion->deletion_code], $request->user());
            AdminActivityLog::log('PRIVACY_DELETION_REJECTED', 'deletion_request', (string) $deletion->id, ['deletion_code' => $deletion->deletion_code]);

            return response()->json(['success' => true, 'deletion_request' => $deletion->fresh()]);
        }

        $executed = AccountDeletionService::executeDeletion($deletion, $request->user());
        AdminActivityLog::log('PRIVACY_DELETION_EXECUTED', 'deletion_request', (string) $deletion->id, ['deletion_code' => $deletion->deletion_code]);

        return response()->json(['success' => true, 'deletion_request' => $executed]);
    }

    public function updateRetentionPolicy(Request $request, int $id): JsonResponse
    {
        $policy = RetentionPolicy::findOrFail($id);
        $validated = $request->validate([
            'retention_days' => 'required|integer|min:1|max:3650',
            'auto_cleanup_enabled' => 'required|boolean',
            'description' => 'nullable|string|max:500',
        ]);

        $policy->update([
            'retention_days' => $validated['retention_days'],
            'auto_cleanup_enabled' => $validated['auto_cleanup_enabled'],
            'description' => isset($validated['description']) ? strip_tags($validated['description']) : $policy->description,
            'updated_by' => $request->user()->id,
        ]);

        PrivacyAuditLog::record('RETENTION_POLICY_UPDATED', null, 'retention_policy', (string) $policy->id, [
            'category_key' => $policy->category_key,
            'retention_days' => $policy->retention_days,
            'auto_cleanup_enabled' => $policy->auto_cleanup_enabled,
        ], $request->user());

        AdminActivityLog::log('PRIVACY_RETENTION_POLICY_UPDATED', 'retention_policy', (string) $policy->id, ['category_key' => $policy->category_key]);

        return response()->json(['success' => true, 'policy' => $policy]);
    }

    public function runRetention(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'dry_run' => 'sometimes|boolean',
            'process_deletions' => 'sometimes|boolean',
        ]);

        $dryRun = (bool) ($validated['dry_run'] ?? true);
        $processDeletions = (bool) ($validated['process_deletions'] ?? false);

        $report = DataRetentionService::execute($dryRun, $processDeletions, $request->user());
        AdminActivityLog::log('PRIVACY_RETENTION_RUN', 'retention_policy', 'batch', ['dry_run' => $dryRun, 'matured_deletions' => $report['matured_deletions'] ?? 0]);

        return response()->json(['success' => true, 'report' => $report]);
    }
}
