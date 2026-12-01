<?php

namespace App\Services;

use App\Models\Achievement;
use App\Models\EventNotification;
use App\Models\EventParticipant;
use App\Models\EventReward;
use App\Models\LiveEvent;
use App\Models\LiveEventChallenge;
use App\Models\PlayerEventProgress;
use App\Models\PlayerEventReward;
use App\Models\PlayerPrivacySetting;
use App\Models\PlayerProgress;
use App\Models\User;
use App\Models\UserAchievement;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Reusable Live Operations Objective, Reward, Anti-Cheat & Leaderboard Engine
 * Canonical UTC server-authoritative clock. Live Ops is completely optional and non-gambling.
 */
class LiveOpsService
{
    public const OBJECTIVE_TYPES = [
        'KILL',
        'COLLECT',
        'COMPLETE_MISSION',
        'COMPLETE_SIDE_MISSION',
        'COMPLETE_PUZZLE',
        'DISCOVER_LOCATION',
        'USE_ABILITY',
        'DEFEAT_BOSS',
        'COMPLETE_TIME_TRIAL',
        'SURVIVE',
    ];

    /**
     * Evaluate a server-verified gameplay event across all active UTC Live Ops challenges matching $objectiveType.
     */
    public static function recordVerifiedAction(
        User $user,
        string $objectiveType,
        int $delta = 1,
        ?string $worldId = null,
        array $context = []
    ): array {
        if ($delta <= 0 || !in_array($objectiveType, self::OBJECTIVE_TYPES, true)) {
            return [];
        }

        $safeDelta = min(25, max(1, $delta));
        $nowUtc = now('UTC');
        $completedChallenges = [];

        try {
            $activeEvents = LiveEvent::where('status', 'active')
                ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $nowUtc))
                ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
                ->with(['challenges' => fn ($q) => $q->where('is_active', true)->where('objective_type', $objectiveType)])
                ->get();

            foreach ($activeEvents as $event) {
                if ($event->challenges->isEmpty()) {
                    continue;
                }

                // Respect optional eligibility rules (e.g. minimum level / completed world)
                $eligibility = LiveEventProgressionService::checkEligibility($user, $event);
                if (!$eligibility['eligible']) {
                    continue;
                }

                $periodKey = $event->resolveCurrentPeriodKey();
                $participant = EventParticipant::firstOrCreate(
                    ['event_id' => $event->id, 'user_id' => $user->id],
                    ['joined_at' => $nowUtc, 'last_activity_at' => $nowUtc]
                );
                $participant->last_activity_at = $nowUtc;

                if (isset($context['duration_seconds']) && (int) $context['duration_seconds'] > 0) {
                    $dur = (int) $context['duration_seconds'];
                    if ($participant->best_time_seconds === null || $dur < $participant->best_time_seconds) {
                        $participant->best_time_seconds = $dur;
                    }
                }

                foreach ($event->challenges as $challenge) {
                    DB::transaction(function () use ($user, $event, $challenge, $periodKey, $safeDelta, $nowUtc, $participant, &$completedChallenges) {
                        $prog = PlayerEventProgress::where('challenge_id', $challenge->id)
                            ->where('user_id', $user->id)
                            ->where('period_key', $periodKey)
                            ->lockForUpdate()
                            ->first();

                        if (!$prog) {
                            $prog = PlayerEventProgress::create([
                                'challenge_id' => $challenge->id,
                                'event_id' => $event->id,
                                'user_id' => $user->id,
                                'period_key' => $periodKey,
                                'current_progress' => 0,
                                'target_progress' => $challenge->target_count,
                            ]);
                        }

                        if ($prog->completed_at !== null) {
                            return;
                        }

                        $nextVal = min($challenge->target_count, $prog->current_progress + $safeDelta);
                        $prog->current_progress = $nextVal;

                        if ($nextVal >= $challenge->target_count) {
                            $prog->completed_at = $nowUtc;
                            $participant->challenges_completed += 1;

                            if ($event->type === 'community' && $event->community_target) {
                                $event->increment('community_progress', 1);
                            }

                            EventNotification::create([
                                'user_id' => $user->id,
                                'event_id' => $event->id,
                                'type' => 'challenge_completed',
                                'title' => 'Challenge Complete',
                                'message' => "{$challenge->title} completed! Claim your reward in Live Events.",
                                'created_at' => $nowUtc,
                            ]);

                            $completedChallenges[] = [
                                'challenge_id' => $challenge->id,
                                'title' => $challenge->title,
                                'event_name' => $event->name,
                            ];
                        }

                        $prog->save();
                    });
                }

                $participant->save();
            }
        } catch (Throwable) {
            // Never disrupt core campaign gameplay if Live Ops telemetry fails
        }

        return $completedChallenges;
    }

    /**
     * Authoritative claim of a completed Live Ops challenge reward (prevents double claiming & verifies active period).
     */
    public static function claimChallengeReward(User $user, int $challengeId): array
    {
        $challenge = LiveEventChallenge::with('event')->findOrFail($challengeId);
        $event = $challenge->event;

        if (!$event || (!$event->isAuthoritativelyActive() && $event->status !== 'completed')) {
            abort(422, 'This Live Ops challenge period is not active or claimable.');
        }

        $periodKey = $event->resolveCurrentPeriodKey();

        return DB::transaction(function () use ($user, $challenge, $event, $periodKey) {
            $prog = PlayerEventProgress::where('challenge_id', $challenge->id)
                ->where('user_id', $user->id)
                ->where('period_key', $periodKey)
                ->lockForUpdate()
                ->first();

            if (!$prog || $prog->completed_at === null) {
                abort(422, 'Challenge objective is not yet completed.');
            }

            if ($prog->claimed_at !== null) {
                abort(409, 'Challenge reward has already been claimed for this cycle.');
            }

            $nowUtc = now('UTC');
            $prog->claimed_at = $nowUtc;
            $prog->save();

            // Apply Double XP modifier if configured on event
            $modifiers = is_array($event->modifiers) ? $event->modifiers : [];
            $xpMultiplier = !empty($modifiers['double_xp']) ? 2 : 1;
            $xpGranted = $challenge->xp_reward * $xpMultiplier;
            $tokensGranted = $challenge->token_reward;
            $pointsGranted = $challenge->points_reward;

            $lockedUser = User::where('id', $user->id)->lockForUpdate()->first();
            $newBalance = (int) ($lockedUser->chrono_tokens ?? 0);
            if ($tokensGranted > 0) {
                $newBalance = LiveEventProgressionService::creditTokens(
                    $lockedUser,
                    $tokensGranted,
                    "challenge_claim:{$challenge->id}",
                    $event->id,
                    "prog_{$prog->id}"
                );
            }

            if ($xpGranted > 0) {
                PlayerProgressionService::awardXp($lockedUser, $xpGranted, "Live Ops Challenge: {$challenge->title}");
            }

            $seasonSummary = LiveEventProgressionService::awardSeasonalXp($lockedUser, $xpGranted, $event);

            $participant = EventParticipant::firstOrCreate(
                ['event_id' => $event->id, 'user_id' => $user->id],
                ['joined_at' => $nowUtc, 'last_activity_at' => $nowUtc]
            );
            $participant->event_points += $pointsGranted;
            $participant->last_activity_at = $nowUtc;
            $participant->save();

            // Grant associated event achievement if eligible
            $unlockedAchievements = self::syncEventAchievements($lockedUser, $event);

            EventNotification::create([
                'user_id' => $user->id,
                'event_id' => $event->id,
                'type' => 'reward_claimed',
                'title' => 'Live Ops Reward Claimed',
                'message' => "+{$xpGranted} XP, +{$tokensGranted} Chrono Tokens, +{$pointsGranted} Event Points.",
                'created_at' => $nowUtc,
            ]);

            TelemetryService::record('REWARD_CLAIMED', $user->id, null, null, ['step' => $tokensGranted], null, null, $challenge->event_id);

            return [
                'xp_awarded' => $xpGranted,
                'tokens_awarded' => $tokensGranted,
                'points_awarded' => $pointsGranted,
                'total_chrono_tokens' => $newBalance,
                'event_points' => $participant->event_points,
                'seasonal_progression' => $seasonSummary,
                'unlocked_achievements' => $unlockedAchievements,
            ];
        });
    }

    /**
     * Deterministic Chrono Token Vault redemption (no loot boxes or RNG).
     */
    public static function redeemTokenReward(User $user, int $rewardId): array
    {
        $reward = EventReward::where('id', $rewardId)->where('is_active', true)->firstOrFail();

        return DB::transaction(function () use ($user, $reward) {
            $alreadyOwned = PlayerEventReward::where('user_id', $user->id)
                ->where('reward_id', $reward->id)
                ->lockForUpdate()
                ->exists();

            if ($alreadyOwned) {
                abort(409, 'You already own this reward.');
            }

            $cost = (int) ($reward->token_cost ?? 0);
            if ($cost <= 0) {
                abort(422, 'This reward is earned through challenge completion, not token exchange.');
            }

            LiveEventProgressionService::spendTokens(
                $user,
                $cost,
                "vault_redeem:{$reward->reward_code}",
                $reward->event_id,
                "reward_{$reward->id}"
            );

            $lockedUser = User::where('id', $user->id)->lockForUpdate()->first();
            $payload = is_array($reward->payload) ? $reward->payload : [];

            if ($reward->reward_type === 'title' && !empty($payload['title'])) {
                $lockedUser->active_title = $payload['title'];
            }
            if ($reward->reward_type === 'profile_frame' && !empty($payload['frame_id'])) {
                $lockedUser->active_frame = $payload['frame_id'];
            }
            $lockedUser->save();

            // Integrate special collectibles/cosmetics cleanly into existing PlayerProgress inventory
            if (in_array($reward->reward_type, ['collectible', 'cosmetic', 'badge'], true)) {
                $primaryProgress = PlayerProgress::where('user_id', $user->id)->orderBy('save_slot')->first();
                if ($primaryProgress) {
                    $inv = is_array($primaryProgress->inventory) ? $primaryProgress->inventory : [];
                    $inv[] = [
                        'id' => $reward->reward_code,
                        'name' => $reward->name,
                        'type' => 'live_ops_' . $reward->reward_type,
                        'acquired_at' => now('UTC')->toIso8601String(),
                    ];
                    $primaryProgress->inventory = $inv;
                    $primaryProgress->save();
                }
            }

            PlayerEventReward::create([
                'user_id' => $user->id,
                'event_id' => $reward->event_id,
                'reward_id' => $reward->id,
                'source' => 'token_shop',
                'claimed_at' => now('UTC'),
            ]);

            if ($reward->xp_amount > 0) {
                PlayerProgressionService::awardXp($lockedUser, $reward->xp_amount, "Token Vault: {$reward->name}");
            }

            return [
                'reward' => $reward,
                'remaining_chrono_tokens' => (int) $lockedUser->fresh()->chrono_tokens,
                'active_title' => $lockedUser->active_title,
                'active_frame' => $lockedUser->active_frame,
            ];
        });
    }

    /**
     * Grant verified Live Ops achievements cleanly without duplicates.
     */
    public static function syncEventAchievements(User $user, LiveEvent $event): array
    {
        $unlocked = [];
        $owned = UserAchievement::where('user_id', $user->id)->pluck('achievement_id')->toArray();

        $totalClaimed = PlayerEventProgress::where('user_id', $user->id)->whereNotNull('claimed_at')->count();
        $eventClaimed = PlayerEventProgress::where('user_id', $user->id)
            ->where('event_id', $event->id)
            ->whereNotNull('claimed_at')
            ->count();
        $eventTotalChallenges = LiveEventChallenge::where('event_id', $event->id)->where('is_active', true)->count();

        $candidates = [];
        if ($event->slug === 'the-chrono-eclipse' && $eventClaimed >= 1) {
            $candidates[] = 'chrono_eclipse_participant';
        }
        if ($event->slug === 'the-chrono-eclipse' && $eventTotalChallenges > 0 && $eventClaimed >= $eventTotalChallenges) {
            $candidates[] = 'chrono_eclipse_master';
        }
        if ($totalClaimed >= 1) {
            $candidates[] = 'temporal_explorer_live';
        }
        if ($totalClaimed >= 3) {
            $candidates[] = 'anomaly_hunter_live';
        }

        foreach ($candidates as $achId) {
            if (!in_array($achId, $owned, true)) {
                $ach = Achievement::find($achId);
                if ($ach) {
                    UserAchievement::create([
                        'user_id' => $user->id,
                        'achievement_id' => $achId,
                        'unlocked_at' => now('UTC'),
                        'xp_awarded' => $ach->xp_reward,
                    ]);
                    if ($ach->xp_reward > 0) {
                        PlayerProgressionService::awardXp($user, $ach->xp_reward, "Event Achievement: {$ach->title}");
                    }
                    $unlocked[] = $ach;
                    $owned[] = $achId;
                }
            }
        }

        return $unlocked;
    }

    /**
     * Privacy-respecting event leaderboard (hides private users & never exposes emails/credentials).
     */
    public static function buildEventLeaderboard(LiveEvent $event, ?User $viewer = null, string $category = 'highest_score'): array
    {
        $query = EventParticipant::where('event_id', $event->id)
            ->with(['user:id,name,display_name,avatar,active_title,active_frame,level']);

        if ($category === 'fastest_completion') {
            $query->whereNotNull('best_time_seconds')
                ->orderBy('best_time_seconds')
                ->orderByDesc('event_points')
                ->orderBy('last_activity_at');
        } elseif ($category === 'most_challenges_completed') {
            $query->orderByDesc('challenges_completed')
                ->orderByDesc('event_points')
                ->orderBy('last_activity_at');
        } else {
            $query->orderByDesc('event_points')
                ->orderByRaw('COALESCE(best_time_seconds, 999999) ASC')
                ->orderBy('last_activity_at');
        }

        $rows = $query->limit(50)->get();
        $userIds = $rows->pluck('user_id')->all();
        $privacyMap = PlayerPrivacySetting::whereIn('user_id', $userIds)->get()->keyBy('user_id');

        $friendIds = [];
        if ($viewer) {
            $friendIds = $viewer->friends()->pluck('users.id')->all();
        }

        $ranked = [];
        $rank = 1;
        foreach ($rows as $row) {
            $pSetting = $privacyMap->get($row->user_id);
            $isSelf = $viewer && (int) $viewer->id === (int) $row->user_id;

            if (!$isSelf && $pSetting) {
                if ($pSetting->show_public_profile === false || $pSetting->show_leaderboard_profile === false) {
                    continue;
                }
            }

            $ranked[] = [
                'rank' => $rank++,
                'display_name' => $row->user?->display_name ?: ($row->user?->name ?? 'Explorer'),
                'avatar' => $row->user?->avatar ?: 'avatar_default',
                'active_title' => $row->user?->active_title,
                'active_frame' => $row->user?->active_frame,
                'level' => (int) ($row->user?->level ?? 1),
                'event_points' => (int) $row->event_points,
                'challenges_completed' => (int) $row->challenges_completed,
                'best_time_seconds' => $row->best_time_seconds,
                'is_self' => $isSelf,
            ];
        }

        return $ranked;
    }
}
