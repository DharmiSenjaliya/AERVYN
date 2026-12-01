<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use App\Models\BuyerInquiry;
use App\Models\Feedback;
use App\Models\GameSession;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Models\World;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class AdminDashboardController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        // 1. Player Metrics
        $totalRegisteredPlayers = User::where('role', 'player')->count();
        $newPlayersToday = User::where('role', 'player')->whereDate('created_at', today())->count();
        $newPlayersThisWeek = User::where('role', 'player')->where('created_at', '>=', now()->subDays(7))->count();

        $activePlayers = User::where('role', 'player')
            ->where(function ($q) {
                $q->where('last_login_at', '>=', now()->subDays(7))
                    ->orWhereHas('sessions', function ($sq) {
                        $sq->where('started_at', '>=', now()->subDays(7));
                    });
            })->count();

        // 2. Gameplay & Session Metrics
        $totalGameSessions = GameSession::count();
        $completedCampaigns = PlayerProgress::where('campaign_completed', true)->count();
        $totalWorldsCompleted = PlayerProgress::where('is_completed', true)->count();
        $totalMissionsCompleted = PlayerProgress::sum('current_step');

        $playersWithCompletedWorld = PlayerProgress::where('is_completed', true)->distinct('user_id')->count('user_id');
        $averageCompletionRate = $totalRegisteredPlayers > 0
            ? round(($playersWithCompletedWorld / $totalRegisteredPlayers) * 100, 1)
            : 0;

        // 3. Support & Feedback Metrics
        $totalFeedback = Feedback::count();
        $reportedIssues = Feedback::whereIn('status', ['new', 'in_progress'])->count();

        // 4. World Breakdown (Single aggregated query — no N+1)
        $progressByWorld = DB::table('player_progress')
            ->selectRaw('world_id, COUNT(*) as active_players, SUM(CASE WHEN is_completed = 1 THEN 1 ELSE 0 END) as completed_players')
            ->groupBy('world_id')
            ->get()
            ->keyBy('world_id');

        $worldStats = World::orderBy('display_order')->get()->map(function ($world) use ($progressByWorld) {
            $agg = $progressByWorld->get($world->id);
            return [
                'id' => $world->id,
                'title' => $world->title,
                'epoch' => $world->epoch,
                'is_active' => $world->is_active,
                'active_players' => (int) ($agg->active_players ?? 0),
                'completed_players' => (int) ($agg->completed_players ?? 0),
            ];
        });

        // 5. Ending Breakdown (Ending A vs Ending B)
        $endingA = PlayerProgress::where('ending_selected', 'ending_a')->count();
        $endingB = PlayerProgress::where('ending_selected', 'ending_b')->count();

        // 6. Recent Registrations
        $recentPlayers = User::where('role', 'player')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get(['id', 'name', 'email', 'level', 'xp', 'is_active', 'is_banned', 'created_at', 'last_login_at']);

        // 7. Recent Sessions
        $recentSessions = GameSession::with('user:id,name,email')
            ->orderByDesc('started_at')
            ->limit(5)
            ->get();

        return response()->json([
            'success' => true,
            'metrics' => [
                'total_registered_players' => $totalRegisteredPlayers,
                'active_players' => $activePlayers,
                'new_players_today' => $newPlayersToday,
                'new_players_this_week' => $newPlayersThisWeek,
                'total_game_sessions' => $totalGameSessions,
                'completed_campaigns' => $completedCampaigns,
                'total_worlds_completed' => $totalWorldsCompleted,
                'total_missions_completed' => (int) $totalMissionsCompleted,
                'average_completion_rate' => $averageCompletionRate,
                'total_feedback' => $totalFeedback,
                'reported_issues' => $reportedIssues,
            ],
            'world_stats' => $worldStats,
            'endings' => [
                'ending_a' => $endingA,
                'ending_b' => $endingB,
                'total' => $endingA + $endingB,
            ],
            'recent_players' => $recentPlayers,
            'recent_sessions' => $recentSessions,
        ]);
    }

    /**
     * Real-data Operations & Health Monitoring endpoint (/api/admin/operations-monitor).
     * Never invents metrics; redacts filesystem paths and sensitive patterns from log previews.
     */
    public function operationsMonitor(Request $request): JsonResponse
    {
        $dbStatus = 'error';
        try {
            DB::select('SELECT 1');
            $dbStatus = 'ok';
        } catch (Throwable) {
            $dbStatus = 'error';
        }

        $cacheStatus = 'error';
        try {
            Cache::put('aervyn_ops_probe', 'ok', 10);
            $cacheStatus = Cache::get('aervyn_ops_probe') === 'ok' ? 'ok' : 'error';
        } catch (Throwable) {
            $cacheStatus = 'error';
        }

        $storageStatus = (
            is_dir(storage_path('logs')) &&
            is_writable(storage_path('logs')) &&
            is_dir(storage_path('framework')) &&
            is_writable(storage_path('framework'))
        ) ? 'ok' : 'error';

        $activeSessionsCount = GameSession::whereNull('ended_at')
            ->where(function ($q) {
                $q->where('last_active_at', '>=', now()->subMinutes(15))
                    ->orWhere(function ($sq) {
                        $sq->whereNull('last_active_at')
                            ->where('started_at', '>=', now()->subMinutes(15));
                    });
            })
            ->count();

        $registrations24h = User::where('role', 'player')
            ->where('created_at', '>=', now()->subHours(24))
            ->count();

        $inquiries24h = BuyerInquiry::where('created_at', '>=', now()->subHours(24))
            ->count();

        $recentInquiries = BuyerInquiry::orderByDesc('created_at')
            ->limit(5)
            ->get(['id', 'name', 'company', 'interested_package', 'status', 'created_at']);

        $recentAdminActions = AdminActivityLog::orderByDesc('created_at')
            ->limit(8)
            ->get(['id', 'admin_name', 'action', 'entity_type', 'entity_id', 'created_at']);

        $logInfo = $this->readSanitizedRecentLogErrors();

        return response()->json([
            'success' => true,
            'system' => [
                'app_name' => config('app.name', 'AERVYN: ECHOES OF TIME'),
                'version' => config('app.version', '1.0.0'),
                'environment' => config('app.env', 'production'),
                'debug_mode' => (bool) config('app.debug'),
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'cache_driver' => config('cache.default'),
                'queue_connection' => config('queue.default'),
                'timestamp' => now()->toIso8601String(),
            ],
            'health' => [
                'api' => 'ok',
                'database' => $dbStatus,
                'cache' => $cacheStatus,
                'storage' => $storageStatus,
            ],
            'live_activity' => [
                'active_sessions_15m' => $activeSessionsCount,
                'registrations_24h' => $registrations24h,
                'inquiries_24h' => $inquiries24h,
                'recent_inquiries' => $recentInquiries,
                'recent_admin_actions' => $recentAdminActions,
            ],
            'recent_errors' => $logInfo['entries'],
            'log_source_present' => $logInfo['source_present'],
        ]);
    }

    /**
     * Safely read up to 10 recent error/critical/warning entries from Laravel logs
     * without leaking absolute disk paths, stack traces, passwords, or Bearer tokens.
     */
    protected function readSanitizedRecentLogErrors(): array
    {
        $logFiles = glob(storage_path('logs/*.log')) ?: [];
        if (empty($logFiles)) {
            return ['source_present' => false, 'entries' => []];
        }

        usort($logFiles, fn ($a, $b) => filemtime($b) <=> filemtime($a));
        $latestFile = $logFiles[0];
        $lines = @file($latestFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (!is_array($lines)) {
            return ['source_present' => false, 'entries' => []];
        }

        $recentLines = array_slice($lines, -250);
        $entries = [];
        $basePath = str_replace('\\', '/', base_path());

        foreach (array_reverse($recentLines) as $line) {
            if (preg_match('/^\[(\d{4}-\d{2}-\d{2}[^\]]+)\]\s+([a-zA-Z0-9_-]+)\.(ERROR|CRITICAL|ALERT|EMERGENCY|WARNING):\s*(.+)$/', $line, $m)) {
                $message = str_replace(['\\', $basePath], ['/', '[app]'], $m[4]);
                // Strip inline stacktrace payloads or credential patterns
                $message = preg_replace('/Bearer\s+[A-Za-z0-9\-\._~\+\/]+=*/i', 'Bearer [REDACTED]', $message);
                $message = preg_replace('/(password|token|secret|key)["\']?\s*[:=]\s*["\']?[^"\'\s,}]+/i', '$1=[REDACTED]', $message);
                $message = mb_substr($message, 0, 220);

                $entries[] = [
                    'timestamp' => $m[1],
                    'level' => $m[3],
                    'message' => $message,
                ];

                if (count($entries) >= 10) {
                    break;
                }
            }
        }

        return [
            'source_present' => true,
            'entries' => $entries,
        ];
    }
}
