<?php

namespace App\Http\Controllers;

use App\Models\AdminActivityLog;
use App\Models\PlayerProgress;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'string', 'min:8', 'regex:/^(?=.*[A-Za-z])(?=.*\d).{8,}$/', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'player',
            'level' => 1,
            'xp' => 0,
            'is_active' => true,
        ]);

        // Initialize default player progress for World 1
        PlayerProgress::create([
            'user_id' => $user->id,
            'world_id' => 'world_1',
            'current_mission' => 'Awakening the Keystone',
            'current_step' => 1,
            'completed_objectives' => [],
            'inventory' => [],
            'checkpoint_id' => 'start_courtyard',
            'checkpoint_position' => ['x' => 0, 'y' => 1, 'z' => 6],
            'playtime_seconds' => 0,
        ]);

        Log::channel('security')->info('player_registered', [
            'user_id' => $user->id,
            'ip' => $request->ip(),
        ]);
        \App\Services\TelemetryService::record('ACCOUNT_REGISTERED', $user->id, 'world_1', 1);

        $token = $user->createToken('aervyn_player_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Explorer account initialized successfully.',
            'user' => $user->load('progress'),
            'token' => $token,
        ], 201);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            Log::channel('security')->warning('login_failed', [
                'email_sha256' => hash('sha256', strtolower($validated['email'])),
                'ip' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 120),
            ]);
            \App\Services\TelemetryService::recordError(
                'auth',
                'AUTH_LOGIN_FAILED',
                'Failed login attempt with invalid credentials.',
                '/api/auth/login',
                'AuthController',
                401,
                $user?->id
            );

            throw ValidationException::withMessages([
                'email' => ['The provided credentials do not match our records.'],
            ]);
        }

        if ($user->is_banned) {
            Log::channel('security')->warning('login_blocked_banned', [
                'user_id' => $user->id,
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'This account has been suspended from the timeline continuum.',
            ], 403);
        }

        if (! $user->is_active) {
            Log::channel('security')->warning('login_blocked_inactive', [
                'user_id' => $user->id,
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'This account is currently deactivated. Please contact support.',
            ], 403);
        }

        $user->update(['last_login_at' => now()]);
        \App\Services\TelemetryService::record('LOGIN', $user->id);

        // Revoke previous tokens for clean session
        $user->tokens()->delete();
        $token = $user->createToken('aervyn_session_token')->plainTextToken;

        if ($user->isAdmin()) {
            Log::channel('security')->info('admin_login_success', [
                'user_id' => $user->id,
                'role' => $user->role,
                'ip' => $request->ip(),
            ]);

            AdminActivityLog::create([
                'admin_id' => $user->id,
                'admin_name' => $user->name,
                'action' => 'admin_login',
                'entity_type' => 'User',
                'entity_id' => (string) $user->id,
                'details' => ['role' => $user->role],
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'created_at' => now(),
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Authentication successful.',
            'user' => $user->load('progress'),
            'token' => $token,
        ]);
    }

    public function logout(Request $request)
    {
        $user = $request->user();
        if ($user && $user->isAdmin()) {
            Log::channel('security')->info('admin_logout', [
                'user_id' => $user->id,
                'ip' => $request->ip(),
            ]);

            AdminActivityLog::create([
                'admin_id' => $user->id,
                'admin_name' => $user->name,
                'action' => 'admin_logout',
                'entity_type' => 'User',
                'entity_id' => (string) $user->id,
                'details' => ['role' => $user->role],
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 255),
                'created_at' => now(),
            ]);
        }

        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logged out successfully.',
        ]);
    }

    public function user(Request $request)
    {
        return response()->json([
            'status' => 'success',
            'user' => $request->user()->load('progress'),
        ]);
    }
}
