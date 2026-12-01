<?php

namespace App\Services;

use App\Models\AdminActivityLog;
use App\Models\EventNotification;
use App\Models\LiveEvent;
use App\Models\LiveEventAuditLog;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\LiveEventNotificationPreference;
use App\Models\LiveEventShopItem;
use App\Models\LiveSeason;
use App\Models\LiveSeasonLevel;
use App\Models\PlayerEventReward;
use App\Models\PlayerProgress;
use App\Models\PlayerSeasonProgress;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Authoritative Event Progression, Currency Ledger, Eligibility, Shop & Audit Service
 * Enforces deterministic progression, zero RNG/loot-box monetization, XP caps, and idempotent claims.
 */
class LiveEventProgressionService
{
    public static function logAudit(
        ?User $actor,
        string $action,
        string $targetType,
        ?string $targetId = null,
        ?array $beforeState = null,
        ?array $afterState = null,
        ?string $ipAddress = null
    ): void {
        try {
            LiveEventAuditLog::create([
                'actor_id' => $actor?->id,
                'actor_name' => $actor?->name ?? 'System',
                'action' => $action,
                'target_type' => $targetType,
                'target_id' => $targetId,
                'before_state' => $beforeState,
                'after_state' => $afterState,
                'ip_address' => $ipAddress,
                'created_at' => now('UTC'),
            ]);
        } catch (Throwable) {
        }
    }

    /**
     * Evaluate optional player eligibility rules for an event.
     */
    public static function checkEligibility(User $user, LiveEvent $event): array
    {
        $reasons = [];

        if (($event->min_player_level ?? 1) > 1 && (int) ($user->level ?? 1) < (int) $event->min_player_level) {
            $reasons[] = "Reach Explorer Level {$event->min_player_level} to participate.";
        }

        if (!empty($event->required_world_id)) {
            $worldCompleted = PlayerProgress::where('user_id', $user->id)
                ->where('world_id', $event->required_world_id)
                ->where('is_completed', true)
                ->exists();
            if (!$worldCompleted) {
                $worldName = match ($event->required_world_id) {
                    'world_1' => 'World 1: The Lost Kingdom',
                    'world_2' => 'World 2: The Broken Present',
                    'world_3' => 'World 3: The Fractured Future',
                    'world_final' => 'Final Chapter: The Last Timeline',
                    default => $event->required_world_id,
                };
                $reasons[] = "Complete {$worldName} to unlock this event.";
            }
        }

        return [
            'eligible' => empty($reasons),
            'reasons' => $reasons,
        ];
    }

    /**
     * Credit event currency safely with atomic ledger entry (non-negative, auditable).
     */
    public static function creditTokens(
        User $user,
        int $amount,
        string $source,
        ?int $eventId = null,
        ?string $referenceId = null,
        string $type = 'EARN'
    ): int {
        if ($amount <= 0) {
            return (int) ($user->chrono_tokens ?? 0);
        }

        return DB::transaction(function () use ($user, $amount, $source, $eventId, $referenceId, $type) {
            $locked = User::where('id', $user->id)->lockForUpdate()->firstOrFail();
            $nextBalance = (int) ($locked->chrono_tokens ?? 0) + $amount;
            $locked->chrono_tokens = $nextBalance;
            $locked->save();

            LiveEventCurrencyTransaction::create([
                'user_id' => $locked->id,
                'event_id' => $eventId,
                'amount' => $amount,
                'balance_after' => $nextBalance,
                'transaction_type' => $type,
                'source' => $source,
                'reference_id' => $referenceId,
                'created_at' => now('UTC'),
            ]);

            self::logAudit($locked, 'EVENT_CURRENCY_EARNED', 'UserCurrency', (string) $locked->id, null, [
                'amount' => $amount,
                'balance_after' => $nextBalance,
                'source' => $source,
            ]);

            return $nextBalance;
        });
    }

    /**
     * Deduct event currency atomically with non-negative guarantee.
     */
    public static function spendTokens(
        User $user,
        int $cost,
        string $source,
        ?int $eventId = null,
        ?string $referenceId = null
    ): int {
        if ($cost <= 0) {
            abort(422, 'Token cost must be positive.');
        }

        return DB::transaction(function () use ($user, $cost, $source, $eventId, $referenceId) {
            $locked = User::where('id', $user->id)->lockForUpdate()->firstOrFail();
            $current = (int) ($locked->chrono_tokens ?? 0);
            if ($current < $cost) {
                abort(422, "Insufficient Chrono Tokens. Required: {$cost}, Available: {$current}.");
            }

            $nextBalance = $current - $cost;
            $locked->chrono_tokens = $nextBalance;
            $locked->save();

            LiveEventCurrencyTransaction::create([
                'user_id' => $locked->id,
                'event_id' => $eventId,
                'amount' => -$cost,
                'balance_after' => $nextBalance,
                'transaction_type' => 'SPEND',
                'source' => $source,
                'reference_id' => $referenceId,
                'created_at' => now('UTC'),
            ]);

            self::logAudit($locked, 'EVENT_CURRENCY_SPENT', 'UserCurrency', (string) $locked->id, null, [
                'cost' => $cost,
                'balance_after' => $nextBalance,
                'source' => $source,
            ]);

            return $nextBalance;
        });
    }

    /**
     * Award server-calculated Seasonal Event XP respecting event XP caps and active UTC window.
     */
    public static function awardSeasonalXp(User $user, int $requestedXp, ?LiveEvent $event = null): ?array
    {
        if ($requestedXp <= 0) {
            return null;
        }

        $nowUtc = now('UTC');
        $season = LiveSeason::where('status', 'active')
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $nowUtc))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $nowUtc))
            ->first();

        if (!$season) {
            return null;
        }

        $grantedXp = $requestedXp;
        if ($event && $event->daily_xp_cap) {
            $grantedXp = min($grantedXp, (int) $event->daily_xp_cap);
        }

        return DB::transaction(function () use ($user, $season, $grantedXp, $nowUtc) {
            $prog = PlayerSeasonProgress::where('season_id', $season->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$prog) {
                $prog = PlayerSeasonProgress::create([
                    'season_id' => $season->id,
                    'user_id' => $user->id,
                    'event_xp' => 0,
                    'current_level' => 1,
                    'claimed_levels' => [],
                ]);
            }

            $oldLevel = (int) $prog->current_level;
            $newXp = (int) $prog->event_xp + $grantedXp;
            $xpPerLevel = max(50, (int) ($season->xp_per_level ?? 250));
            $computedLevel = min((int) $season->max_level, 1 + (int) floor($newXp / $xpPerLevel));

            $prog->event_xp = $newXp;
            $prog->current_level = $computedLevel;
            $prog->last_xp_at = $nowUtc;
            $prog->save();

            if ($computedLevel > $oldLevel) {
                self::dispatchNotificationIfEnabled(
                    $user,
                    'reward_unlocked',
                    "Season Level {$computedLevel} Reached!",
                    "You unlocked new deterministic rewards in {$season->name}."
                );
            }

            return [
                'season_id' => $season->id,
                'xp_added' => $grantedXp,
                'event_xp' => $prog->event_xp,
                'current_level' => $prog->current_level,
                'leveled_up' => $computedLevel > $oldLevel,
            ];
        });
    }

    /**
     * Claim a deterministic Seasonal Progression Level reward idempotently.
     */
    public static function claimSeasonLevelReward(User $user, int $seasonId, int $level): array
    {
        $season = LiveSeason::findOrFail($seasonId);
        $tier = LiveSeasonLevel::where('season_id', $season->id)->where('level', $level)->firstOrFail();

        if (!$season->isAuthoritativelyActive()) {
            abort(422, 'Season reward claims require an active season window.');
        }

        return DB::transaction(function () use ($user, $season, $tier, $level) {
            $prog = PlayerSeasonProgress::where('season_id', $season->id)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$prog || (int) $prog->current_level < $level) {
                abort(422, "Reach Season Level {$level} before claiming this reward.");
            }

            $claimed = is_array($prog->claimed_levels) ? $prog->claimed_levels : [];
            if (in_array($level, $claimed, true)) {
                abort(409, "Season Level {$level} reward has already been claimed.");
            }

            $claimed[] = $level;
            $prog->claimed_levels = array_values(array_unique($claimed));
            $prog->save();

            $tokens = (int) ($tier->token_amount ?? 0);
            $newBalance = (int) ($user->chrono_tokens ?? 0);
            if ($tokens > 0) {
                $newBalance = self::creditTokens($user, $tokens, "season_level_{$level}", null, "season_{$season->id}_lvl_{$level}");
            }
            if ((int) ($tier->xp_bonus ?? 0) > 0) {
                PlayerProgressionService::awardXp($user, (int) $tier->xp_bonus, "{$season->name} Level {$level}");
            }

            $payload = is_array($tier->payload) ? $tier->payload : [];
            $lockedUser = User::where('id', $user->id)->lockForUpdate()->first();
            if ($tier->reward_type === 'title' && !empty($payload['title'])) {
                $lockedUser->active_title = $payload['title'];
                $lockedUser->save();
            }
            if ($tier->reward_type === 'profile_frame' && !empty($payload['frame_id'])) {
                $lockedUser->active_frame = $payload['frame_id'];
                $lockedUser->save();
            }

            self::logAudit($user, 'REWARD_CLAIMED', 'LiveSeasonLevel', (string) $tier->id, null, [
                'season_id' => $season->id,
                'level' => $level,
                'reward_name' => $tier->reward_name,
            ]);

            return [
                'level' => $level,
                'reward_name' => $tier->reward_name,
                'reward_type' => $tier->reward_type,
                'tokens_awarded' => $tokens,
                'xp_awarded' => (int) ($tier->xp_bonus ?? 0),
                'chrono_tokens_balance' => $newBalance,
            ];
        });
    }

    /**
     * Deterministic Event Shop Purchase (strictly published, active, stock-checked, non-RNG).
     */
    public static function purchaseShopItem(User $user, int $itemId): array
    {
        $item = LiveEventShopItem::findOrFail($itemId);
        if (!$item->is_published || !$item->is_active) {
            abort(404, 'This shop item is not currently available.');
        }

        $nowUtc = now('UTC');
        if (($item->starts_at && $item->starts_at->copy()->utc()->gt($nowUtc)) ||
            ($item->ends_at && $item->ends_at->copy()->utc()->lt($nowUtc))) {
            abort(422, 'This shop item is outside its availability window.');
        }

        return DB::transaction(function () use ($user, $item) {
            $lockedItem = LiveEventShopItem::where('id', $item->id)->lockForUpdate()->firstOrFail();

            if ($lockedItem->max_quantity !== null && $lockedItem->purchased_count >= $lockedItem->max_quantity) {
                abort(422, 'This limited item is out of stock.');
            }

            if ($lockedItem->reward_id) {
                $alreadyOwned = PlayerEventReward::where('user_id', $user->id)
                    ->where('reward_id', $lockedItem->reward_id)
                    ->lockForUpdate()
                    ->exists();
                if ($alreadyOwned) {
                    abort(409, 'You already own this Event Shop item.');
                }
            } else {
                $alreadyInTx = LiveEventCurrencyTransaction::where('user_id', $user->id)
                    ->where('transaction_type', 'SPEND')
                    ->where('reference_id', "shop_item_{$lockedItem->id}")
                    ->exists();
                if ($alreadyInTx) {
                    abort(409, 'You already unlocked this unique Event Shop item.');
                }
            }

            $remainingBalance = self::spendTokens(
                $user,
                (int) $lockedItem->token_cost,
                "shop_purchase:{$lockedItem->item_code}",
                $lockedItem->event_id,
                "shop_item_{$lockedItem->id}"
            );

            $lockedItem->purchased_count += 1;
            $lockedItem->save();

            $payload = is_array($lockedItem->payload) ? $lockedItem->payload : [];
            $lockedUser = User::where('id', $user->id)->lockForUpdate()->first();
            if ($lockedItem->reward_type === 'title' && !empty($payload['title'])) {
                $lockedUser->active_title = $payload['title'];
                $lockedUser->save();
            }
            if (in_array($lockedItem->reward_type, ['profile_frame', 'profile'], true) && !empty($payload['frame_id'])) {
                $lockedUser->active_frame = $payload['frame_id'];
                $lockedUser->save();
            }

            if ($lockedItem->reward_id) {
                PlayerEventReward::firstOrCreate(
                    ['user_id' => $user->id, 'reward_id' => $lockedItem->reward_id],
                    ['event_id' => $lockedItem->event_id, 'source' => 'event_shop', 'claimed_at' => now('UTC')]
                );
            }

            // Integrate cosmetics/collectibles cleanly into player inventory
            $primaryProgress = PlayerProgress::where('user_id', $user->id)->orderBy('save_slot')->first();
            if ($primaryProgress) {
                $inv = is_array($primaryProgress->inventory) ? $primaryProgress->inventory : [];
                $inv[] = [
                    'id' => $lockedItem->item_code,
                    'name' => $lockedItem->name,
                    'type' => 'shop_' . $lockedItem->reward_type,
                    'acquired_at' => now('UTC')->toIso8601String(),
                ];
                $primaryProgress->inventory = $inv;
                $primaryProgress->save();
            }

            self::logAudit($user, 'SHOP_ITEM_PURCHASED', 'LiveEventShopItem', (string) $lockedItem->id, null, [
                'item_code' => $lockedItem->item_code,
                'cost' => $lockedItem->token_cost,
                'remaining_tokens' => $remainingBalance,
            ]);

            return [
                'item' => $lockedItem,
                'remaining_chrono_tokens' => $remainingBalance,
                'active_title' => $lockedUser->active_title,
                'active_frame' => $lockedUser->active_frame,
            ];
        });
    }

    /**
     * Dispatch notification only if the player's notification preferences permit that category.
     */
    public static function dispatchNotificationIfEnabled(
        User $user,
        string $type,
        string $title,
        string $message,
        ?int $eventId = null
    ): void {
        try {
            $prefs = LiveEventNotificationPreference::firstOrCreate(['user_id' => $user->id]);
            $allowed = match ($type) {
                'event_started', 'upcoming_event', 'event_completed' => $prefs->event_notifications,
                'challenge_completed', 'challenge_available' => $prefs->challenge_notifications,
                'reward_unlocked', 'reward_claimed', 'reward_available' => $prefs->reward_notifications,
                'event_ending_soon' => $prefs->event_ending_notifications,
                default => true,
            };

            if ($allowed) {
                EventNotification::create([
                    'user_id' => $user->id,
                    'event_id' => $eventId,
                    'type' => $type,
                    'title' => $title,
                    'message' => $message,
                    'created_at' => now('UTC'),
                ]);
            }
        } catch (Throwable) {
        }
    }
}
