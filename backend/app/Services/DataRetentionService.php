<?php

namespace App\Services;

use App\Models\ApplicationError;
use App\Models\BuyerDemoAccess;
use App\Models\BuyerDemoSession;
use App\Models\CommercialDemoTelemetry;
use App\Models\DataExportJob;
use App\Models\DeletionRequest;
use App\Models\PrivacyAuditLog;
use App\Models\RetentionPolicy;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Configurable Data Retention Engine with explicit dry-run mode, duplicate-lock guard,
 * and safe non-destructive anonymization vs expiration rules.
 */
class DataRetentionService
{
    public static function execute(bool $dryRun = true, bool $processMaturedDeletions = false, ?User $actor = null): array
    {
        RetentionPolicy::ensureDefaults();

        $lock = Cache::lock('aervyn_privacy_retention_cleanup', 120);
        if (!$lock->get()) {
            return [
                'executed' => false,
                'reason' => 'Retention cleanup already running in another worker.',
                'results' => [],
            ];
        }

        try {
            $nowUtc = now('UTC');
            $policies = RetentionPolicy::orderBy('id')->get();
            $results = [];

            foreach ($policies as $policy) {
                $cutoff = $nowUtc->copy()->subDays(max(1, (int) $policy->retention_days));
                $count = 0;

                if (!$dryRun && !$policy->auto_cleanup_enabled) {
                    $results[] = [
                        'category_key' => $policy->category_key,
                        'status' => 'SKIPPED_MANUAL_ONLY',
                        'affected' => 0,
                        'dry_run' => false,
                    ];
                    continue;
                }

                switch ($policy->category_key) {
                    case 'expired_exports':
                        $expired = DataExportJob::where(function ($q) use ($nowUtc, $cutoff) {
                            $q->where('expires_at', '<=', $nowUtc)->orWhere('created_at', '<=', $cutoff);
                        })->where('status', '!=', 'EXPIRED')->get();

                        $count = $expired->count();
                        if (!$dryRun) {
                            foreach ($expired as $job) {
                                if ($job->file_path && Storage::disk('local')->exists($job->file_path)) {
                                    Storage::disk('local')->delete($job->file_path);
                                }
                                $job->status = 'EXPIRED';
                                $job->save();
                            }
                        }
                        break;

                    case 'expired_tokens_sessions':
                        $tokenCount = DB::table('personal_access_tokens')->whereNotNull('expires_at')->where('expires_at', '<=', $nowUtc)->count();
                        $resetCount = DB::table('password_reset_tokens')->where('created_at', '<=', $cutoff)->count();
                        $sessionCutoff = $nowUtc->copy()->subDays(max(1, (int) $policy->retention_days))->timestamp;
                        $sessionCount = DB::table('sessions')->where('last_activity', '<=', $sessionCutoff)->count();
                        $count = $tokenCount + $resetCount + $sessionCount;

                        if (!$dryRun && $count > 0) {
                            DB::table('personal_access_tokens')->whereNotNull('expires_at')->where('expires_at', '<=', $nowUtc)->delete();
                            DB::table('password_reset_tokens')->where('created_at', '<=', $cutoff)->delete();
                            DB::table('sessions')->where('last_activity', '<=', $sessionCutoff)->delete();
                        }
                        break;

                    case 'expired_demo_records':
                        $demoSessions = BuyerDemoSession::where('last_active_at', '<=', $cutoff)->count();
                        $demoTelemetry = CommercialDemoTelemetry::where('created_at', '<=', $cutoff)->count();
                        $expiredLinks = BuyerDemoAccess::whereNotNull('expires_at')->where('expires_at', '<=', $cutoff)->count();
                        $count = $demoSessions + $demoTelemetry + $expiredLinks;

                        if (!$dryRun && $count > 0) {
                            BuyerDemoSession::where('last_active_at', '<=', $cutoff)->delete();
                            CommercialDemoTelemetry::where('created_at', '<=', $cutoff)->delete();
                            BuyerDemoAccess::whereNotNull('expires_at')->where('expires_at', '<=', $cutoff)->delete();
                        }
                        break;

                    case 'telemetry_events':
                        $count = TelemetryEvent::whereNotNull('user_id')->where('created_at', '<=', $cutoff)->count();
                        if (!$dryRun && $count > 0) {
                            TelemetryEvent::whereNotNull('user_id')->where('created_at', '<=', $cutoff)->update(['user_id' => null]);
                        }
                        break;

                    case 'resolved_error_logs':
                        $count = ApplicationError::where('is_resolved', true)->where('occurred_at', '<=', $cutoff)->count();
                        if (!$dryRun && $count > 0) {
                            ApplicationError::where('is_resolved', true)->where('occurred_at', '<=', $cutoff)->delete();
                        }
                        break;

                    default:
                        $count = 0;
                        break;
                }

                if ($dryRun) {
                    $policy->last_dry_run_at = $nowUtc;
                } else {
                    $policy->last_run_at = $nowUtc;
                }
                $policy->last_affected_count = $count;
                $policy->save();

                $results[] = [
                    'category_key' => $policy->category_key,
                    'action_type' => $policy->action_type,
                    'status' => $dryRun ? 'DRY_RUN_READY' : 'EXECUTED',
                    'affected' => $count,
                    'cutoff_utc' => $cutoff->toIso8601String(),
                ];
            }

            $maturedProcessed = 0;
            if ($processMaturedDeletions) {
                $matured = DeletionRequest::where('status', 'SCHEDULED')
                    ->whereNotNull('grace_period_ends_at')
                    ->where('grace_period_ends_at', '<=', $nowUtc)
                    ->get();

                $maturedProcessed = $matured->count();
                if (!$dryRun) {
                    foreach ($matured as $del) {
                        AccountDeletionService::executeDeletion($del, $actor);
                    }
                }
            }

            PrivacyAuditLog::record(
                $dryRun ? 'RETENTION_CLEANUP_DRY_RUN' : 'RETENTION_CLEANUP_EXECUTED',
                null,
                'retention_policy',
                'batch',
                ['dry_run' => $dryRun, 'matured_deletions' => $maturedProcessed, 'results' => $results],
                $actor
            );

            return [
                'executed' => true,
                'dry_run' => $dryRun,
                'checked_at_utc' => $nowUtc->toIso8601String(),
                'matured_deletions' => $maturedProcessed,
                'results' => $results,
            ];
        } finally {
            optional($lock)->release();
        }
    }
}
