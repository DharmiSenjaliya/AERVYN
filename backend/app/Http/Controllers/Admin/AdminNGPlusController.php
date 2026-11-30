<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NewGamePlusProfile;
use App\Models\PlayerProgress;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class AdminNGPlusController extends Controller
{
    public function index(): JsonResponse
    {
        $profiles = NewGamePlusProfile::with('user:id,name,email,level,title')
            ->orderByDesc('cycle')
            ->get();

        $stats = [
            'total_ng_plus_players' => NewGamePlusProfile::count(),
            'max_cycle' => (int) NewGamePlusProfile::max('cycle'),
            'completed_campaigns' => PlayerProgress::where('campaign_completed', true)->count(),
        ];

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'profiles' => $profiles,
        ]);
    }
}
