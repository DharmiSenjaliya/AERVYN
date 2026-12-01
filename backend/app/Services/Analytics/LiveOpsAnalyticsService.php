<?php

namespace App\Services\Analytics;

use App\Models\EventParticipant;
use App\Models\GameSession;
use App\Models\LiveEvent;
use App\Models\LiveEventAuditLog;
use App\Models\LiveEventChallenge;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Models\PlayerSeasonProgress;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Integrated Live Ops, Seasonal Retention, Fraud Telemetry & Social Analytics Service.
 * Zero double counting; calculates metrics solely from persisted MySQL records.
 */
class LiveOpsAnalyticsService
{
    public static function getLiveOpsAndSocialAnalytics(array $window): array
    {
        $events = LiveEvent::withCount(['challenges', 'participants'])->get();

        $impressions = TelemetryEvent::where('event_name', 'LIVE_EVENT_VIEWED')
            ->whereBetween('created_at', [$window['start_utc'], $window['end_utc']])
            ->count();

        $participantsTotal = EventParticipant::distinct('user_id')->count('user_id');
        $challengesStarted = PlayerEventProgress::count();
        $challengesCompleted = PlayerEventProgress::whereNotNull('completed_at')->count();
        $rewardClaims = PlayerEventProgress::whereNotNull('claimed_at')->count() + PlayerEventReward::count();
        $shopPurchases = LiveEventCurrencyTransaction::where('transaction_type', 'SPEND')
            ->where('source', 'like', 'shop_purchase:%')
            ->count();
        $tokensEarned = (int) LiveEventCurrencyTransaction::where('transaction_type', 'EARN')->sum('amount');
        $tokensSpent = (int) abs(LiveEventCurrencyTransaction::where('transaction_type', 'SPEND')->sum('amount'));

        // Per-event Seasonal Retention (eligible vs participating vs completion rate)
        $totalActiveUsers = User::where('role', 'player')->where('is_active', true)->count();
        $seasonalRetention = [];
        foreach ($events as $ev) {
            $eligibleCount = User::where('role', 'player')
                ->where('is_active', true)
                ->where('level', '>=', (int) ($ev->min_player_level ?? 1))
                ->count();

            $evParticipants = EventParticipant::where('event_id', $ev->id)->pluck('user_id');
            $evPartCount = $evParticipants->count();
            $evChIds = LiveEventChallenge::where('event_id', $ev->id)->pluck('id');
            $evStarted = PlayerEventProgress::whereIn('challenge_id', $evChIds)->count();
            $evCompleted = PlayerEventProgress::whereIn('challenge_id', $evChIds)->whereNotNull('completed_at')->count();

            // Returning players within event dates (users with >= 2 sessions or activity days during event)
            $returningInEvent = 0;
            if ($evPartCount > 0 && $ev->starts_at) {
                $returningInEvent = GameSession::whereIn('user_id', $evParticipants)
                    ->where('started_at', '>=', $ev->starts_at)
                    ->when($ev->ends_at, fn ($q) => $q->where('started_at', '<=', $ev->ends_at))
                    ->select('user_id', DB::raw('COUNT(*) as sc'))
                    ->groupBy('user_id')
                    ->having('sc', '>=', 2)
                    ->get()
                    ->count();
            }

            $avgSeasonXp = $ev->type === 'seasonal'
                ? round((float) (PlayerSeasonProgress::avg('event_xp') ?? 0), 1)
                : round((float) (EventParticipant::where('event_id', $ev->id)->avg('event_points') ?? 0), 1);

            $seasonalRetention[] = [
                'event_id' => $ev->id,
                'name' => $ev->name,
                'type' => $ev->type,
                'status' => $ev->status,
                'eligible_players' => $eligibleCount > 0 ? $eligibleCount : $totalActiveUsers,
                'participating_players' => $evPartCount,
                'completion_rate_percent' => $evStarted > 0 ? round(($evCompleted / $evStarted) * 100, 1) : 0.0,
                'avg_event_points_or_xp' => $avgSeasonXp,
                'returning_players_during_event' => $returningInEvent,
                'event_retention_percent' => $evPartCount > 0 ? round(($returningInEvent / $evPartCount) * 100, 1) : 'Insufficient data',
            ];
        }

        // Fraud & Anti-Cheat Audit Summary
        $fraudEvents = LiveEventAuditLog::whereIn('action', ['EVENT_CURRENCY_EARNED', 'REWARD_CLAIMED', 'SHOP_ITEM_PURCHASED', 'ANTI_CHEAT_REJECTED'])
            ->orderByDesc('created_at')
            ->limit(25)
            ->get(['id', 'actor_name', 'action', 'target_type', 'target_id', 'after_state', 'created_at']);

        // Privacy-safe Social Analytics Aggregates (no private DMs or private profiles exposed)
        $social = [
            'friend_requests_total' => DB::table('friend_requests')->count(),
            'accepted_friendships' => (int) floor(DB::table('friendships')->count() / 2),
            'challenges_total' => DB::table('challenges')->count(),
            'social_interactions' => DB::table('social_activities')->count(),
            'reports_total' => DB::table('player_reports')->count(),
            'blocks_total' => DB::table('blocked_players')->count(),
            'public_leaderboard_players' => DB::table('player_privacy_settings')->where('show_leaderboard_profile', true)->count(),
        ];

        return [
            'live_ops' => [
                'impressions' => $impressions,
                'participants_total' => $participantsTotal,
                'challenges_started' => $challengesStarted,
                'challenges_completed' => $challengesCompleted,
                'season_levels_tracked' => PlayerSeasonProgress::count(),
                'reward_claims' => $rewardClaims,
                'shop_purchases' => $shopPurchases,
                'tokens_earned' => $tokensEarned,
                'tokens_spent' => $tokensSpent,
                'seasonal_retention' => $seasonalRetention,
                'recent_audit_and_fraud_signals' => $fraudEvents,
            ],
            'social' => $social,
        ];
    }
}
