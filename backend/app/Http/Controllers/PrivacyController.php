<?php

namespace App\Http\Controllers;

use App\Models\DataExportJob;
use App\Models\DataRequest;
use App\Models\DeletionRequest;
use App\Models\PrivacyAuditLog;
use App\Models\PrivacyConsent;
use App\Services\AccountDeletionService;
use App\Services\PersonalDataExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PrivacyController extends Controller
{
    /**
     * Public legal & privacy policy metadata (explicitly marked DRAFT requiring legal review).
     */
    public function policies(): JsonResponse
    {
        $versions = config('privacy.policy_versions', []);

        return response()->json([
            'success' => true,
            'legal_notice' => 'DRAFT POLICIES — LEGAL REVIEW REQUIRED BEFORE COMMERCIAL PUBLICATION.',
            'versions' => $versions,
            'policies' => [
                [
                    'key' => 'privacy_policy',
                    'title' => 'Privacy Policy (Draft)',
                    'version' => $versions['privacy_policy'] ?? '1.0.0-draft',
                    'doc_path' => 'docs/privacy/PRIVACY_POLICY.md',
                    'summary' => 'Explains what personal, gameplay, commercial inquiry, and operational data AERVYN collects, how it is protected, user rights (access, export, consent withdrawal, deletion), and third-party boundaries.',
                ],
                [
                    'key' => 'terms_of_service',
                    'title' => 'Terms of Service (Draft)',
                    'version' => $versions['terms_of_service'] ?? '1.0.0-draft',
                    'doc_path' => 'docs/privacy/TERMS_OF_SERVICE.md',
                    'summary' => 'Covers player accounts, fair play & anti-cheat integrity, social conduct, virtual progression/Chrono Tokens (non-monetary), white-label/commercial usage boundaries, and availability.',
                ],
                [
                    'key' => 'cookie_policy',
                    'title' => 'Cookie & Local Storage Policy (Draft)',
                    'version' => $versions['cookie_policy'] ?? '1.0.0-draft',
                    'doc_path' => 'docs/privacy/COOKIE_POLICY.md',
                    'summary' => 'Details browser localStorage keys (Sanctum bearer token, cached user summary, mute preference, optional buyer demo session ID) and optional Sanctum CSRF cookies. No third-party ad-tech cookies are embedded.',
                ],
                [
                    'key' => 'data_retention',
                    'title' => 'Data Retention Policy',
                    'version' => $versions['privacy_policy'] ?? '1.0.0-draft',
                    'doc_path' => 'docs/privacy/DATA_RETENTION_POLICY.md',
                    'summary' => 'Documents active retention periods, 72-hour export expiration, 14-day deletion grace periods, telemetry pseudonymization, and legal/audit preservation boundaries.',
                ],
                [
                    'key' => 'account_deletion',
                    'title' => 'Account Deletion & Game Progress Policy',
                    'version' => $versions['privacy_policy'] ?? '1.0.0-draft',
                    'doc_path' => 'docs/privacy/ACCOUNT_DELETION_POLICY.md',
                    'summary' => 'Explains password-verified deletion requests, 14-day cancellation grace window, irreversible loss of world saves/inventory/achievements, and anonymization scope.',
                ],
            ],
        ]);
    }

    /**
     * Authenticated Player Privacy Center overview.
     */
    public function overview(Request $request): JsonResponse
    {
        $user = $request->user();
        $privacy = $user->getPrivacy();

        $consents = PrivacyConsent::where('user_id', $user->id)
            ->orderByDesc('id')
            ->limit(30)
            ->get(['id', 'category', 'granted', 'policy_version', 'consent_source', 'consented_at', 'withdrawn_at', 'created_at']);

        $dataRequests = DataRequest::where('user_id', $user->id)
            ->with('exportJob')
            ->orderByDesc('id')
            ->limit(20)
            ->get()
            ->map(function (DataRequest $req) {
                $job = $req->exportJob;
                return [
                    'id' => $req->id,
                    'request_code' => $req->request_code,
                    'request_type' => $req->request_type,
                    'status' => $job && $job->isExpired() ? 'EXPIRED' : $req->status,
                    'requested_at' => $req->requested_at?->toIso8601String(),
                    'completed_at' => $req->completed_at?->toIso8601String(),
                    'rejection_reason' => $req->rejection_reason,
                    'export' => $job ? [
                        'id' => $job->id,
                        'format' => $job->format,
                        'status' => $job->isExpired() ? 'EXPIRED' : $job->status,
                        'file_size_bytes' => $job->file_size_bytes,
                        'checksum_sha256' => $job->checksum_sha256,
                        'expires_at' => $job->expires_at?->toIso8601String(),
                        'download_count' => $job->download_count,
                    ] : null,
                ];
            });

        $deletionRequests = DeletionRequest::where('user_id', $user->id)
            ->orderByDesc('id')
            ->limit(10)
            ->get(['id', 'deletion_code', 'status', 'grace_period_ends_at', 'cancelled_at', 'completed_at', 'created_at']);

        return response()->json([
            'success' => true,
            'policy_versions' => config('privacy.policy_versions'),
            'consent_categories' => config('privacy.consent_categories'),
            'privacy_settings' => [
                'allow_friend_requests' => (bool) $privacy->allow_friend_requests,
                'show_public_profile' => (bool) $privacy->show_public_profile,
                'show_achievements' => (bool) $privacy->show_achievements,
                'show_leaderboard_profile' => (bool) $privacy->show_leaderboard_profile,
                'show_selected_ending' => (bool) $privacy->show_selected_ending,
                'show_challenge_statistics' => (bool) $privacy->show_challenge_statistics,
                'show_activity_feed' => (bool) ($privacy->show_activity_feed ?? true),
                'allow_social_notifications' => (bool) ($privacy->allow_social_notifications ?? true),
                'allow_optional_analytics' => (bool) ($privacy->allow_optional_analytics ?? false),
                'allow_marketing_emails' => (bool) ($privacy->allow_marketing_emails ?? false),
            ],
            'consents' => $consents,
            'data_requests' => $dataRequests,
            'deletion_requests' => $deletionRequests,
            'account_deletion_status' => $user->deletion_status ?? 'NONE',
            'deletion_scheduled_for' => $user->deletion_scheduled_for?->toIso8601String(),
            'deletion_impact' => AccountDeletionService::getDeletionImpactSummary(),
            'confirmation_phrase' => config('privacy.deletion.confirmation_phrase', 'DELETE MY ACCOUNT'),
        ]);
    }

    /**
     * Update expanded privacy preferences and sync optional consent ledger truthfully.
     */
    public function updateSettings(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'allow_friend_requests' => 'sometimes|boolean',
            'show_public_profile' => 'sometimes|boolean',
            'show_achievements' => 'sometimes|boolean',
            'show_leaderboard_profile' => 'sometimes|boolean',
            'show_selected_ending' => 'sometimes|boolean',
            'show_challenge_statistics' => 'sometimes|boolean',
            'show_activity_feed' => 'sometimes|boolean',
            'allow_social_notifications' => 'sometimes|boolean',
            'allow_optional_analytics' => 'sometimes|boolean',
            'allow_marketing_emails' => 'sometimes|boolean',
        ]);

        $privacy = $user->getPrivacy();
        $prevAnalytics = (bool) ($privacy->allow_optional_analytics ?? false);
        $prevMarketing = (bool) ($privacy->allow_marketing_emails ?? false);

        $privacy->update($validated);
        foreach (['xp', 'campaign', 'achievements'] as $f) {
            \Illuminate\Support\Facades\Cache::forget("aervyn_public_leaderboard_v2_{$f}");
        }
        $nowUtc = now('UTC');
        $policyVersion = (string) config('privacy.policy_versions.privacy_policy', '1.0.0-draft');

        if (array_key_exists('allow_optional_analytics', $validated) && (bool) $validated['allow_optional_analytics'] !== $prevAnalytics) {
            PrivacyConsent::create([
                'user_id' => $user->id,
                'subject_email_hash' => hash('sha256', strtolower($user->email)),
                'category' => 'optional_analytics',
                'granted' => (bool) $validated['allow_optional_analytics'],
                'policy_version' => $policyVersion,
                'consent_source' => 'privacy_settings',
                'ip_hash' => $request->ip() ? hash('sha256', (string) $request->ip()) : null,
                'consented_at' => $validated['allow_optional_analytics'] ? $nowUtc : null,
                'withdrawn_at' => $validated['allow_optional_analytics'] ? null : $nowUtc,
            ]);
        }

        if (array_key_exists('allow_marketing_emails', $validated) && (bool) $validated['allow_marketing_emails'] !== $prevMarketing) {
            PrivacyConsent::create([
                'user_id' => $user->id,
                'subject_email_hash' => hash('sha256', strtolower($user->email)),
                'category' => 'marketing_communications',
                'granted' => (bool) $validated['allow_marketing_emails'],
                'policy_version' => $policyVersion,
                'consent_source' => 'privacy_settings',
                'ip_hash' => $request->ip() ? hash('sha256', (string) $request->ip()) : null,
                'consented_at' => $validated['allow_marketing_emails'] ? $nowUtc : null,
                'withdrawn_at' => $validated['allow_marketing_emails'] ? null : $nowUtc,
            ]);
        }

        PrivacyAuditLog::record('PRIVACY_SETTINGS_UPDATED', $user->id, 'player_privacy_setting', (string) $privacy->id, $validated, $user);

        return response()->json([
            'success' => true,
            'message' => 'Privacy settings updated.',
            'privacy_settings' => $privacy->fresh(),
        ]);
    }

    /**
     * Explicit consent grant or withdrawal endpoint.
     */
    public function recordConsent(Request $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'category' => 'required|in:essential,optional_analytics,marketing_communications',
            'granted' => 'required|boolean',
            'consent_source' => 'nullable|string|max:64',
            'policy_version' => 'nullable|string|max:32',
        ]);

        if ($validated['category'] === 'essential' && !$validated['granted']) {
            return response()->json([
                'success' => false,
                'message' => 'Essential authentication/save processing is required for active accounts. Request account deletion to end processing.',
            ], 422);
        }

        $nowUtc = now('UTC');
        $policyVersion = $validated['policy_version'] ?? (string) config('privacy.policy_versions.privacy_policy', '1.0.0-draft');

        $consent = DB::transaction(function () use ($user, $validated, $request, $nowUtc, $policyVersion) {
            $row = PrivacyConsent::create([
                'user_id' => $user->id,
                'subject_email_hash' => hash('sha256', strtolower($user->email)),
                'category' => $validated['category'],
                'granted' => (bool) $validated['granted'],
                'policy_version' => $policyVersion,
                'consent_source' => strip_tags($validated['consent_source'] ?? 'player_privacy_center'),
                'ip_hash' => $request->ip() ? hash('sha256', (string) $request->ip()) : null,
                'consented_at' => $validated['granted'] ? $nowUtc : null,
                'withdrawn_at' => $validated['granted'] ? null : $nowUtc,
            ]);

            $privacy = $user->getPrivacy();
            if ($validated['category'] === 'optional_analytics') {
                $privacy->update(['allow_optional_analytics' => (bool) $validated['granted']]);
            } elseif ($validated['category'] === 'marketing_communications') {
                $privacy->update(['allow_marketing_emails' => (bool) $validated['granted']]);
            }

            PrivacyAuditLog::record(
                $validated['granted'] ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN',
                $user->id,
                'privacy_consent',
                (string) $row->id,
                ['category' => $validated['category'], 'policy_version' => $policyVersion],
                $user
            );

            return $row;
        });

        return response()->json([
            'success' => true,
            'message' => $validated['granted'] ? 'Consent recorded.' : 'Consent withdrawn.',
            'consent' => $consent,
        ], 201);
    }

    /**
     * Request a self-service copy of personal account data (JSON export).
     */
    public function requestDataExport(Request $request): JsonResponse
    {
        $user = $request->user();
        $result = PersonalDataExportService::createExportForUser($user, 'sanctum_session', $user);

        return response()->json([
            'success' => true,
            'message' => 'Personal data export generated and ready for download.',
            'data_request' => $result['data_request'],
            'export_job' => $result['export_job'],
            'download_token' => $result['download_token'],
        ], 201);
    }

    /**
     * Download an owned personal data export safely (owner IDOR check + token check + expiry check).
     */
    public function downloadExport(Request $request, int $id)
    {
        $user = $request->user();
        $job = DataExportJob::findOrFail($id);

        if ((int) $job->user_id !== (int) $user->id) {
            return response()->json(['success' => false, 'message' => 'Forbidden.'], 403);
        }

        if ($job->isExpired()) {
            if ($job->status !== 'EXPIRED') {
                $job->update(['status' => 'EXPIRED']);
            }
            return response()->json(['success' => false, 'message' => 'This personal data export link has expired. Please request a fresh export.'], 410);
        }

        $suppliedToken = (string) ($request->query('token') ?? $request->header('X-Export-Token', ''));
        if ($suppliedToken !== '' && !hash_equals((string) $job->download_token_hash, hash('sha256', $suppliedToken))) {
            return response()->json(['success' => false, 'message' => 'Invalid export download token.'], 403);
        }

        if (!$job->file_path || !Storage::disk('local')->exists($job->file_path)) {
            return response()->json(['success' => false, 'message' => 'Export file is no longer available on storage.'], 404);
        }

        $job->increment('download_count');
        $job->last_downloaded_at = now('UTC');
        $job->save();

        PrivacyAuditLog::record('DATA_EXPORT_DOWNLOADED', $user->id, 'data_export_job', (string) $job->id, ['request_id' => $job->data_request_id], $user);

        $content = Storage::disk('local')->get($job->file_path);

        return response($content, 200, [
            'Content-Type' => 'application/json; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="aervyn_personal_data_' . $job->id . '.json"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store, private',
        ]);
    }

    /**
     * Request verifiable account deletion with password re-authentication + confirmation phrase.
     */
    public function requestDeletion(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'confirmation_phrase' => 'required|string|max:64',
            'reason' => 'nullable|string|max:500',
        ]);

        $deletion = AccountDeletionService::scheduleDeletion(
            $request->user(),
            $validated['current_password'],
            $validated['confirmation_phrase'],
            $validated['reason'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => 'Account deletion request verified and scheduled.',
            'deletion_request' => $deletion,
        ], 201);
    }

    /**
     * Cancel an active pending/scheduled account deletion request before execution.
     */
    public function cancelDeletion(Request $request, int $id): JsonResponse
    {
        $deletion = DeletionRequest::findOrFail($id);
        $updated = AccountDeletionService::cancelDeletion($deletion, $request->user());

        return response()->json([
            'success' => true,
            'message' => 'Account deletion request cancelled. Your account and game progress remain active.',
            'deletion_request' => $updated,
        ]);
    }
}
