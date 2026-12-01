<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\ApplicationError;
use App\Models\LiveEventAuditLog;
use App\Services\Analytics\AnalyticsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Real-Data Security & Anti-Cheat Monitoring Overview for Studio Administrators.
 * Exposes zero credentials or fabricated metrics.
 */
class AdminSecurityController extends Controller
{
    public function overview(): JsonResponse
    {
        $nowUtc = now('UTC');
        $since24h = $nowUtc->copy()->subHours(24);
        $since7d = $nowUtc->copy()->subDays(7);

        $failedLogins24h = ApplicationError::where('error_type', 'AUTH_LOGIN_FAILED')
            ->where('occurred_at', '>=', $since24h)
            ->count();

        $failedLogins7d = ApplicationError::where('error_type', 'AUTH_LOGIN_FAILED')
            ->where('occurred_at', '>=', $since7d)
            ->count();

        $blockedRequests24h = ApplicationError::whereIn('status_code', [401, 403, 429])
            ->where('occurred_at', '>=', $since24h)
            ->count();

        $rateLimitHits24h = ApplicationError::where('status_code', 429)
            ->where('occurred_at', '>=', $since24h)
            ->count();

        $anomalies = AnalyticsService::detectAnomalies();
        $openReports = DB::table('player_reports')->where('status', 'open')->count();
        $bannedOrInactive = DB::table('users')->where(fn ($q) => $q->where('is_banned', true)->orWhere('is_active', false))->count();

        $securityAlerts = [];
        if ($failedLogins24h >= 10) {
            $securityAlerts[] = [
                'severity' => 'warning',
                'key' => 'REPEATED_FAILED_LOGINS',
                'title' => "Elevated 24h failed login attempts ({$failedLogins24h})",
            ];
        }
        if ($rateLimitHits24h >= 20) {
            $securityAlerts[] = [
                'severity' => 'warning',
                'key' => 'HIGH_RATE_LIMIT_HITS',
                'title' => "High 24h API rate-limit rejections ({$rateLimitHits24h})",
            ];
        }
        if (($anomalies['overall_status'] ?? 'NORMAL') !== 'NORMAL') {
            $securityAlerts[] = [
                'severity' => 'warning',
                'key' => 'ANOMALY_REVIEW_NEEDED',
                'title' => 'Advisory currency/frequency anomaly flagged for review',
            ];
        }

        $recentAdminLogs = AdminActivityLog::orderByDesc('created_at')->limit(15)->get(['id', 'admin_name', 'action', 'entity_type', 'entity_id', 'created_at']);
        $recentLiveOpsAudit = LiveEventAuditLog::orderByDesc('created_at')->limit(15)->get(['id', 'actor_name', 'action', 'target_type', 'target_id', 'created_at']);

        return response()->json([
            'success' => true,
            'server_time_utc' => $nowUtc->toIso8601String(),
            'indicators' => [
                'failed_logins_24h' => $failedLogins24h,
                'failed_logins_7d' => $failedLogins7d,
                'rate_limit_hits_24h' => $rateLimitHits24h,
                'blocked_requests_24h' => $blockedRequests24h,
                'anti_cheat_rejections_24h' => $anomalies['anti_cheat_rejections_24h'] ?? 0,
                'open_social_reports' => $openReports,
                'restricted_accounts' => $bannedOrInactive,
                'anomaly_status' => $anomalies['overall_status'] ?? 'NORMAL',
            ],
            'anomalies' => $anomalies,
            'security_alerts' => $securityAlerts,
            'recent_admin_logs' => $recentAdminLogs,
            'recent_live_ops_audit' => $recentLiveOpsAudit,
        ]);
    }
}
