<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    /**
     * Fast Liveness Probe (/api/health/live): verifies PHP/Laravel HTTP worker can respond.
     */
    public function live(): JsonResponse
    {
        return response()->json([
            'status' => 'LIVE',
            'app' => config('app.name', 'AERVYN: ECHOES OF TIME'),
            'version' => config('app.version', '1.1.2'),
            'timestamp' => now()->toIso8601String(),
        ], 200);
    }

    /**
     * Public safe readiness and health verification endpoint (/api/health).
     * Separates application, database, cache, storage, queue, and scheduler signals
     * without exposing credentials, secrets, hostnames, filesystem paths, or stack traces.
     */
    public function check(): JsonResponse
    {
        $dbStatus = 'error';
        $dbLatencyMs = null;
        try {
            $t0 = microtime(true);
            DB::connection()->getPdo();
            DB::select('SELECT 1');
            $dbLatencyMs = round((microtime(true) - $t0) * 1000, 2);
            $dbStatus = 'ok';
        } catch (Throwable) {
            $dbStatus = 'error';
        }

        $cacheStatus = 'error';
        try {
            $probeKey = 'aervyn_health_probe';
            Cache::put($probeKey, 'ok', 10);
            $cacheStatus = Cache::get($probeKey) === 'ok' ? 'ok' : 'error';
        } catch (Throwable) {
            $cacheStatus = 'error';
        }

        $storageStatus = (
            is_dir(storage_path('logs')) &&
            is_writable(storage_path('logs')) &&
            is_dir(storage_path('framework')) &&
            is_writable(storage_path('framework'))
        ) ? 'ok' : 'error';

        $healthy = $dbStatus === 'ok' && $storageStatus === 'ok';
        $maintenanceMode = false;
        if ($dbStatus === 'ok') {
            try {
                $maintenanceMode = \App\Models\GameSetting::get('maintenance_mode', 'false') === 'true';
            } catch (Throwable) {
                $maintenanceMode = false;
            }
        }

        $schedulerHeartbeat = null;
        try {
            $schedulerHeartbeat = Cache::get('aervyn_scheduler_heartbeat');
        } catch (Throwable) {
            $schedulerHeartbeat = null;
        }

        $readinessState = !$healthy
            ? 'NOT_READY'
            : ($maintenanceMode ? 'MAINTENANCE' : ($cacheStatus === 'ok' ? 'READY' : 'DEGRADED'));

        return response()->json([
            'status' => $healthy ? ($maintenanceMode ? 'maintenance' : 'ok') : 'degraded',
            'readiness_state' => $readinessState,
            'app' => config('app.name', 'AERVYN: ECHOES OF TIME'),
            'version' => config('app.version', '1.1.2'),
            'environment' => config('app.env', 'production'),
            'maintenance_mode' => $maintenanceMode,
            'timestamp' => now()->toIso8601String(),
            'checks' => [
                'application' => 'ok',
                'database' => $dbStatus,
                'database_latency_ms' => $dbLatencyMs,
                'cache' => $cacheStatus,
                'storage' => $storageStatus,
                'queue_driver' => config('queue.default', 'database'),
                'scheduler' => $schedulerHeartbeat ? 'ok' : 'not_detected',
            ],
        ], $healthy ? 200 : 503);
    }
}
