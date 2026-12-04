<?php

namespace App\Http\Controllers\Social;

use App\Http\Controllers\Controller;
use App\Models\PlayerPrivacySetting;
use Illuminate\Http\Request;

class SocialPrivacyController extends Controller
{
    /**
     * Get player's privacy configuration.
     */
    public function show(Request $request)
    {
        $user = $request->user();
        $privacy = $user->getPrivacy();

        return response()->json([
            'status' => 'success',
            'data' => [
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
            ]
        ]);
    }

    /**
     * Update player's privacy configuration.
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'allow_friend_requests' => 'required|boolean',
            'show_public_profile' => 'required|boolean',
            'show_achievements' => 'required|boolean',
            'show_leaderboard_profile' => 'required|boolean',
            'show_selected_ending' => 'required|boolean',
            'show_challenge_statistics' => 'required|boolean',
            'show_activity_feed' => 'sometimes|boolean',
            'allow_social_notifications' => 'sometimes|boolean',
            'allow_optional_analytics' => 'sometimes|boolean',
            'allow_marketing_emails' => 'sometimes|boolean',
        ]);

        $privacy = $user->getPrivacy();
        $privacy->update($validated);

        foreach (['xp', 'campaign', 'achievements'] as $f) {
            \Illuminate\Support\Facades\Cache::forget("aervyn_public_leaderboard_v2_{$f}");
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Privacy settings updated successfully.',
            'data' => $privacy,
        ]);
    }
}
