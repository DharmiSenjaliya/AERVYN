<?php

namespace App\Services;

use App\Models\BlockedPlayer;
use App\Models\DataExportJob;
use App\Models\DataRequest;
use App\Models\DeletionRequest;
use App\Models\EventNotification;
use App\Models\Feedback;
use App\Models\FriendRequest;
use App\Models\Friendship;
use App\Models\GameSession;
use App\Models\LiveEventNotificationPreference;
use App\Models\PlayerChallenge;
use App\Models\PlayerCollectible;
use App\Models\PlayerEventProgress;
use App\Models\PlayerExpansionState;
use App\Models\PlayerPrivacySetting;
use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\PlayerSeasonProgress;
use App\Models\PlayerSecret;
use App\Models\PlayerSideMission;
use App\Models\PrivacyAuditLog;
use App\Models\PrivacyConsent;
use App\Models\SocialActivity;
use App\Models\SocialNotification;
use App\Models\SupportTicket;
use App\Models\TelemetryEvent;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Handles verifiable account deletion requests, grace-period scheduling, cancellation,
 * permanent game-state removal, and legal/operational record anonymization.
 */
class AccountDeletionService
{
    public static function getDeletionImpactSummary(): array
    {
        return [
            'permanently_deleted' => [
                'world_progress' => 'All saved world progression across Slots 1-4 and New Game+ will be permanently deleted.',
                'missions' => 'Story objectives, active checkpoints, and side-mission states will be removed.',
                'inventory' => 'All collected items, unlocked abilities, and slot inventories will be deleted.',
                'achievements' => 'Unlocked achievement records and event milestone progress will be cleared.',
                'collectibles' => 'Discovered collectibles, secrets, and lore entries will be deleted.',
                'story_endings' => 'Saved dialogue states, relationships, and ending flags will be removed.',
                'social_connections' => 'Friendships, pending friend requests, blocks, and social feeds will be deleted.',
                'leaderboard_entries' => 'Account will be immediately excluded from global, social, and live event leaderboards.',
            ],
            'anonymized_or_retained' => [
                'telemetry_and_errors' => 'Analytics and error events are unlinked from your user ID (pseudonymous aggregates retained).',
                'audit_and_security' => 'Hashed deletion audit entries, security logs, and commercial license records remain retained without plaintext credentials for security/legal integrity.',
            ],
            'recovery_notice' => 'Once the grace period completes and deletion executes, player progress and account identity cannot be recovered.',
        ];
    }

    public static function scheduleDeletion(User $user, string $password, string $confirmationPhrase, ?string $reason = null): DeletionRequest
    {
        $expectedPhrase = (string) config('privacy.deletion.confirmation_phrase', 'DELETE MY ACCOUNT');

        if (!Hash::check($password, $user->password)) {
            abort(422, 'Current password verification failed. Account deletion not scheduled.');
        }

        if (strtoupper(trim($confirmationPhrase)) !== strtoupper($expectedPhrase)) {
            abort(422, "Confirmation phrase must match '{$expectedPhrase}'.");
        }

        if (($user->deletion_status ?? 'NONE') === 'COMPLETED') {
            abort(409, 'This account has already been deleted.');
        }

        $existing = DeletionRequest::where('user_id', $user->id)
            ->whereIn('status', ['PENDING', 'SCHEDULED', 'PROCESSING'])
            ->first();
        if ($existing) {
            abort(409, 'An account deletion request is already pending or scheduled for this account.');
        }

        $nowUtc = now('UTC');
        $graceDays = max(1, (int) config('privacy.deletion.grace_period_days', 14));
        $scheduledFor = $nowUtc->copy()->addDays($graceDays);

        $deletion = DB::transaction(function () use ($user, $nowUtc, $scheduledFor, $expectedPhrase, $reason) {
            $dataRequest = DataRequest::create([
                'request_code' => DataRequest::nextCode(),
                'user_id' => $user->id,
                'request_type' => 'DELETION',
                'status' => 'SCHEDULED',
                'verification_method' => 'password_reauth',
                'verified_at' => $nowUtc,
                'requested_at' => $nowUtc,
                'notes' => $reason ? mb_substr(strip_tags($reason), 0, 500) : 'User requested scheduled account deletion.',
            ]);

            $deletion = DeletionRequest::create([
                'deletion_code' => DeletionRequest::nextCode(),
                'data_request_id' => $dataRequest->id,
                'user_id' => $user->id,
                'subject_ref' => 'usr_' . substr(hash('sha256', (string) $user->id . ':' . $user->email), 0, 16),
                'status' => 'SCHEDULED',
                'reauthenticated_at' => $nowUtc,
                'confirmation_phrase' => $expectedPhrase,
                'grace_period_ends_at' => $scheduledFor,
                'summary_notes' => $reason ? mb_substr(strip_tags($reason), 0, 500) : null,
            ]);

            $user->deletion_status = 'PENDING';
            $user->deletion_scheduled_for = $scheduledFor;
            $user->save();

            // Withdraw optional consents upon deletion request
            $privacy = $user->getPrivacy();
            $privacy->update([
                'allow_optional_analytics' => false,
                'allow_marketing_emails' => false,
                'show_public_profile' => false,
                'show_leaderboard_profile' => false,
            ]);

            PrivacyAuditLog::record(
                'ACCOUNT_DELETION_SCHEDULED',
                $user->id,
                'deletion_request',
                (string) $deletion->id,
                ['deletion_code' => $deletion->deletion_code, 'grace_period_ends_at' => $scheduledFor->toIso8601String()],
                $user
            );

            return $deletion;
        });

        try {
            SocialNotificationService::notify(
                $user,
                'privacy_deletion_scheduled',
                'Account Deletion Scheduled',
                "Your deletion request ({$deletion->deletion_code}) is scheduled for {$scheduledFor->toFormattedDateString()}. You may cancel before that date in your Privacy Center.",
                '/player/privacy',
                ['deletion_code' => $deletion->deletion_code]
            );
        } catch (\Throwable) {
        }

        return $deletion;
    }

    public static function cancelDeletion(DeletionRequest $deletion, User $actor): DeletionRequest
    {
        if ((int) $deletion->user_id !== (int) $actor->id && !$actor->isSuperAdmin()) {
            abort(403, 'Forbidden.');
        }

        if (!in_array($deletion->status, ['PENDING', 'SCHEDULED'], true)) {
            abort(422, 'Only pending or scheduled deletion requests can be cancelled.');
        }

        DB::transaction(function () use ($deletion, $actor) {
            $nowUtc = now('UTC');
            $deletion->status = 'CANCELLED';
            $deletion->cancelled_at = $nowUtc;
            $deletion->save();

            if ($deletion->dataRequest) {
                $deletion->dataRequest->update(['status' => 'CANCELLED', 'completed_at' => $nowUtc]);
            }

            if ($deletion->user) {
                $deletion->user->deletion_status = 'NONE';
                $deletion->user->deletion_scheduled_for = null;
                $deletion->user->save();
            }

            PrivacyAuditLog::record(
                'ACCOUNT_DELETION_CANCELLED',
                $deletion->user_id,
                'deletion_request',
                (string) $deletion->id,
                ['deletion_code' => $deletion->deletion_code],
                $actor
            );
        });

        return $deletion->fresh();
    }

    public static function executeDeletion(DeletionRequest $deletion, ?User $actor = null): DeletionRequest
    {
        if ($deletion->status === 'COMPLETED') {
            return $deletion;
        }

        $user = $deletion->user;
        if (!$user) {
            $deletion->update(['status' => 'COMPLETED', 'completed_at' => now('UTC')]);
            return $deletion;
        }

        if ($user->isSuperAdmin() && $actor && $actor->id === $user->id) {
            // Prevent accidental self-lockout via admin endpoint if last super admin
            $activeAdminCount = User::whereIn('role', ['super_admin', 'admin'])->where('is_active', true)->count();
            if ($activeAdminCount <= 1) {
                abort(422, 'Cannot delete the sole active platform administrator account.');
            }
        }

        $nowUtc = now('UTC');

        DB::transaction(function () use ($deletion, $user, $actor, $nowUtc) {
            $deletion->update([
                'status' => 'PROCESSING',
                'processed_at' => $nowUtc,
                'handled_by' => $actor?->id,
            ]);

            $userId = $user->id;

            // Delete generated export files on disk
            $exports = DataExportJob::where('user_id', $userId)->get();
            foreach ($exports as $exp) {
                if ($exp->file_path && Storage::disk('local')->exists($exp->file_path)) {
                    Storage::disk('local')->delete($exp->file_path);
                }
            }

            // Permanently delete personal gameplay & social data
            PlayerProgress::where('user_id', $userId)->delete();
            PlayerSaveSnapshot::where('user_id', $userId)->delete();
            PlayerCollectible::where('user_id', $userId)->delete();
            PlayerSecret::where('user_id', $userId)->delete();
            PlayerSideMission::where('user_id', $userId)->delete();
            PlayerChallenge::where('user_id', $userId)->delete();
            PlayerEventProgress::where('user_id', $userId)->delete();
            PlayerSeasonProgress::where('user_id', $userId)->delete();
            PlayerExpansionState::where('user_id', $userId)->delete();
            DB::table('user_achievements')->where('user_id', $userId)->delete();
            DB::table('new_game_plus_profiles')->where('user_id', $userId)->delete();

            Friendship::where('user_id', $userId)->orWhere('friend_id', $userId)->delete();
            FriendRequest::where('sender_id', $userId)->orWhere('receiver_id', $userId)->delete();
            BlockedPlayer::where('user_id', $userId)->orWhere('blocked_user_id', $userId)->delete();
            SocialActivity::where('user_id', $userId)->delete();
            SocialNotification::where('user_id', $userId)->delete();
            EventNotification::where('user_id', $userId)->delete();
            PlayerPrivacySetting::where('user_id', $userId)->delete();
            LiveEventNotificationPreference::where('user_id', $userId)->delete();

            // Revoke tokens & sessions
            $user->tokens()->delete();
            DB::table('sessions')->where('user_id', $userId)->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();

            // Anonymize operational / analytics records retained for legitimate stability & security purposes
            TelemetryEvent::where('user_id', $userId)->update(['user_id' => null]);
            DB::table('application_errors')->where('user_id', $userId)->update(['user_id' => null]);
            GameSession::where('user_id', $userId)->update(['device_info' => null, 'current_checkpoint' => null]);
            Feedback::where('user_id', $userId)->update(['user_id' => null, 'player_name' => 'Deleted Explorer', 'player_email' => 'deleted@anonymized.local']);
            SupportTicket::where('buyer_user_id', $userId)->update(['buyer_name' => 'Deleted Explorer', 'buyer_email' => 'deleted@anonymized.local']);
            PrivacyConsent::where('user_id', $userId)->update(['granted' => false, 'withdrawn_at' => $nowUtc]);

            // Pseudonymize user row cleanly (keeps relational audit log FKs intact without retaining PII)
            $user->name = "DeletedUser{$userId}";
            $user->display_name = "Deleted Explorer";
            $user->email = "deleted_{$userId}_" . Str::lower(Str::random(8)) . '@anonymized.local';
            $user->password = Hash::make(Str::random(40));
            $user->bio = null;
            $user->avatar = 'avatar_default';
            $user->active_title = null;
            $user->active_frame = null;
            $user->level = 1;
            $user->xp = 0;
            $user->chrono_tokens = 0;
            $user->is_active = false;
            $user->deletion_status = 'COMPLETED';
            $user->anonymized_at = $nowUtc;
            $user->save();

            $deletion->update([
                'status' => 'COMPLETED',
                'completed_at' => $nowUtc,
            ]);

            if ($deletion->dataRequest) {
                $deletion->dataRequest->update([
                    'status' => 'COMPLETED',
                    'processed_at' => $nowUtc,
                    'completed_at' => $nowUtc,
                    'handled_by' => $actor?->id,
                ]);
            }

            PrivacyAuditLog::record(
                'ACCOUNT_DELETION_COMPLETED',
                $userId,
                'deletion_request',
                (string) $deletion->id,
                ['deletion_code' => $deletion->deletion_code, 'subject_ref' => $deletion->subject_ref],
                $actor
            );
        });

        return $deletion->fresh();
    }
}
