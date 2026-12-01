<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthController extends Controller
{
    /**
     * Public safe readiness and health verification endpoint (/api/health).
     * Never exposes credentials, secrets, hostnames, filesystem paths, or stack traces.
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

        return response()->json([
            'status' => $healthy ? ($maintenanceMode ? 'maintenance' : 'ok') : 'degraded',
            'app' => config('app.name', 'AERVYN: ECHOES OF TIME'),
            'version' => config('app.version', '1.1.2'),
            'environment' => config('app.env', 'production'),
            'maintenance_mode' => $maintenanceMode,
            'timestamp' => now()->toIso8601String(),
            'checks' => [
                'database' => $dbStatus,
                'database_latency_ms' => $dbLatencyMs,
                'cache' => $cacheStatus,
                'storage' => $storageStatus,
                'queue_driver' => config('queue.default', 'database'),
            ],
        ], $healthy ? 200 : 503);
    }
}
