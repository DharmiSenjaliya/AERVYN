<?php

namespace App\Http\Middleware;

use App\Models\GameSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Enforces administrative maintenance mode on non-admin gameplay, player, and social APIs
 * while leaving admin tools, health checks, config, and login unlocked.
 */
class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        if (GameSetting::get('maintenance_mode', 'false') === 'true') {
            $user = $request->user('sanctum');
            if ($user && $user->role === 'admin') {
                return $next($request);
            }

            return response()->json([
                'success' => false,
                'maintenance_mode' => true,
                'message' => GameSetting::get('maintenance_reason', 'Scheduled AERVYN server maintenance in progress. Please try again shortly.'),
                'expected_availability' => GameSetting::get('maintenance_eta', ''),
                'support_contact' => GameSetting::get('maintenance_support_contact', ''),
            ], 503);
        }

        return $next($request);
    }
}
