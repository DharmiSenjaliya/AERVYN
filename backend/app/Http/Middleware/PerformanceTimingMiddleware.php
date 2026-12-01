<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Lightweight Server Timing Header Middleware (adds safe X-Response-Time-Ms telemetry).
 */
class PerformanceTimingMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $start = microtime(true);
        $response = $next($request);
        $elapsedMs = round((microtime(true) - $start) * 1000, 2);

        $response->headers->set('X-Response-Time-Ms', (string) $elapsedMs);

        return $response;
    }
}
