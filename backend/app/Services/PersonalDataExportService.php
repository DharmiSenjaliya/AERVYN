<?php

namespace App\Services;

use App\Models\DataExportJob;
use App\Models\DataRequest;
use App\Models\Feedback;
use App\Models\GameSession;
use App\Models\LiveEventCurrencyTransaction;
use App\Models\NewGamePlusProfile;
use App\Models\PlayerChallenge;
use App\Models\PlayerCollectible;
use App\Models\PlayerProgress;
use App\Models\PlayerSaveSnapshot;
use App\Models\PlayerSeasonProgress;
use App\Models\PlayerSecret;
use App\Models\PlayerSideMission;
use App\Models\PrivacyAuditLog;
use App\Models\PrivacyConsent;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Generates strictly owner-scoped JSON personal data exports without exposing secrets,
 * other players' records, admin internal notes, or confidential system metadata.
 */
class PersonalDataExportService
{
    public static function createExportForUser(User $user, string $verificationMethod = 'sanctum_session', ?User $actor = null): array
    {
        $nowUtc = now('UTC');
        $expiryHours = max(1, (int) config('privacy.exports.expiration_hours', 72));
        $plainToken = Str::random(48);

        $payload = self::assembleUserPackage($user);
        $json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $checksum = hash('sha256', $json);
        $dir = trim((string) config('privacy.exports.directory', 'private/privacy_exports'), '/');
        $filename = "aervyn_personal_data_u{$user->id}_" . $nowUtc->format('Ymd_His') . '_' . Str::lower(Str::random(6)) . '.json';
        $relativePath = "{$dir}/{$filename}";

        Storage::disk('local')->put($relativePath, $json);

        $result = DB::transaction(function () use ($user, $verificationMethod, $nowUtc, $expiryHours, $plainToken, $relativePath, $json, $checksum, $actor) {
            $requestRecord = DataRequest::create([
                'request_code' => DataRequest::nextCode(),
                'user_id' => $user->id,
                'request_type' => 'ACCESS_EXPORT',
                'status' => 'READY',
                'verification_method' => $verificationMethod,
                'verified_at' => $nowUtc,
                'requested_at' => $nowUtc,
                'processed_at' => $nowUtc,
                'completed_at' => $nowUtc,
                'handled_by' => $actor?->id,
                'notes' => 'Automated self-service personal data export generated.',
            ]);

            $exportJob = DataExportJob::create([
                'data_request_id' => $requestRecord->id,
                'user_id' => $user->id,
                'format' => 'json',
                'status' => 'READY',
                'file_path' => $relativePath,
                'file_size_bytes' => strlen($json),
                'checksum_sha256' => $checksum,
                'download_token_hash' => hash('sha256', $plainToken),
                'expires_at' => $nowUtc->copy()->addHours($expiryHours),
                'download_count' => 0,
            ]);

            PrivacyAuditLog::record(
                'DATA_EXPORT_GENERATED',
                $user->id,
                'data_export_job',
                (string) $exportJob->id,
                ['request_code' => $requestRecord->request_code, 'format' => 'json', 'size_bytes' => $exportJob->file_size_bytes],
                $actor ?? $user
            );

            return ['data_request' => $requestRecord, 'export_job' => $exportJob];
        });

        try {
            SocialNotificationService::notify(
                $user,
                'privacy_export_ready',
                'Personal Data Export Ready',
                "Your AERVYN personal data export ({$result['data_request']->request_code}) is ready for download and expires in {$expiryHours} hours.",
                '/player/privacy',
                ['request_code' => $result['data_request']->request_code]
            );
        } catch (\Throwable) {
            // Non-blocking notice
        }

        return [
            'data_request' => $result['data_request'],
            'export_job' => $result['export_job'],
            'download_token' => $plainToken,
        ];
    }

    public static function assembleUserPackage(User $user): array
    {
        $privacy = $user->getPrivacy();

        $progress = PlayerProgress::where('user_id', $user->id)->get()->map(fn ($p) => [
            'world_id' => $p->world_id,
            'save_slot' => $p->save_slot,
            'save_version' => $p->save_version ?? 1,
            'save_revision' => $p->save_revision ?? 1,
            'current_mission' => $p->current_mission,
            'current_step' => $p->current_step,
            'completed_objectives' => $p->completed_objectives ?? [],
            'inventory' => $p->inventory ?? [],
            'checkpoint_id' => $p->checkpoint_id,
            'last_valid_checkpoint' => $p->last_valid_checkpoint,
            'checkpoint_position' => $p->checkpoint_position,
            'is_completed' => (bool) $p->is_completed,
            'ending_selected' => $p->ending_selected,
            'campaign_completed' => (bool) $p->campaign_completed,
            'active_chapter' => $p->active_chapter,
            'story_flags' => $p->story_flags ?? [],
            'unlocked_lore' => $p->unlocked_lore ?? [],
            'unlocked_abilities' => $p->unlocked_abilities ?? [],
            'combat_stats' => $p->combat_stats ?? [],
            'playtime_seconds' => (int) ($p->playtime_seconds ?? 0),
            'updated_at' => $p->updated_at?->toIso8601String(),
        ]);

        $snapshots = PlayerSaveSnapshot::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get(['id', 'world_id', 'save_slot', 'save_version', 'save_revision', 'snapshot_reason', 'status', 'checksum_sha256', 'created_at']);

        $achievements = DB::table('user_achievements')
            ->join('achievements', 'user_achievements.achievement_id', '=', 'achievements.id')
            ->where('user_achievements.user_id', $user->id)
            ->get(['achievements.id', 'achievements.title', 'achievements.category', 'user_achievements.xp_awarded', 'user_achievements.unlocked_at']);

        $collectibles = PlayerCollectible::where('user_id', $user->id)
            ->with('collectible:id,name,world_id,category')
            ->get(['id', 'save_slot', 'collectible_id', 'world_id', 'category', 'collected_at']);

        $secrets = PlayerSecret::where('user_id', $user->id)->get(['id', 'save_slot', 'secret_id', 'world_id', 'discovered_at']);
        $sideMissions = PlayerSideMission::where('user_id', $user->id)->get(['id', 'save_slot', 'side_mission_id', 'status', 'times_completed', 'first_completed_at']);
        $challenges = PlayerChallenge::where('user_id', $user->id)->get(['id', 'save_slot', 'challenge_id', 'best_score', 'completed', 'completed_at', 'attempts_count']);
        $ngPlus = NewGamePlusProfile::where('user_id', $user->id)->first();
        $seasonProg = PlayerSeasonProgress::where('user_id', $user->id)->get(['season_id', 'event_xp', 'current_level', 'claimed_levels', 'last_xp_at']);
        $transactions = LiveEventCurrencyTransaction::where('user_id', $user->id)->orderByDesc('created_at')->limit(100)->get(['event_id', 'amount', 'balance_after', 'transaction_type', 'source', 'created_at']);

        $consents = PrivacyConsent::where('user_id', $user->id)->orderByDesc('created_at')->get(['category', 'granted', 'policy_version', 'consent_source', 'consented_at', 'withdrawn_at']);

        $sessions = GameSession::where('user_id', $user->id)
            ->orderByDesc('started_at')
            ->limit(100)
            ->get(['id', 'world_id', 'save_slot', 'started_at', 'ended_at', 'duration_seconds', 'xp_earned', 'completed']);

        $supportTickets = SupportTicket::where('buyer_user_id', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map->toBuyerSafeArray()
            ->values();

        $feedback = Feedback::where('user_id', $user->id)
            ->get(['id', 'category', 'subject', 'message', 'status', 'created_at']);

        $friends = $user->friends()->get(['users.id', 'users.name', 'users.display_name'])->map(fn ($f) => [
            'user_id' => $f->id,
            'username' => $f->name,
            'display_name' => $f->display_name ?: $f->name,
        ]);

        return [
            'export_metadata' => [
                'product' => 'AERVYN: ECHOES OF TIME',
                'exported_at_utc' => now('UTC')->toIso8601String(),
                'schema_version' => '1.0',
                'format' => 'json',
                'scope_notice' => 'Owner-only export. Excludes password hashes, auth tokens, other players private info, and internal admin notes.',
            ],
            'account' => [
                'id' => $user->id,
                'name' => $user->name,
                'display_name' => $user->display_name,
                'email' => $user->email,
                'role' => $user->role,
                'level' => (int) $user->level,
                'xp' => (int) $user->xp,
                'chrono_tokens' => (int) ($user->chrono_tokens ?? 0),
                'account_active' => (bool) $user->is_active,
                'deletion_status' => $user->deletion_status ?? 'NONE',
                'created_at' => $user->created_at?->toIso8601String(),
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ],
            'profile' => [
                'avatar' => $user->avatar,
                'bio' => $user->bio,
                'title' => $user->title,
                'active_title' => $user->active_title,
                'active_frame' => $user->active_frame,
            ],
            'privacy_settings' => [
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
            ],
            'consents' => $consents,
            'player_progress' => $progress,
            'save_snapshots_metadata' => $snapshots,
            'new_game_plus' => $ngPlus ? [
                'cycle' => $ngPlus->cycle,
                'source_save_slot' => $ngPlus->source_save_slot,
                'ng_plus_slot' => $ngPlus->ng_plus_slot,
                'unlocked_at' => $ngPlus->unlocked_at,
            ] : null,
            'achievements' => $achievements,
            'collectibles' => $collectibles,
            'secrets' => $secrets,
            'side_missions' => $sideMissions,
            'challenges' => $challenges,
            'live_ops' => [
                'season_progress' => $seasonProg,
                'currency_transactions' => $transactions,
            ],
            'social' => [
                'friends' => $friends,
            ],
            'support_and_feedback' => [
                'support_tickets' => $supportTickets,
                'feedback_submissions' => $feedback,
            ],
            'recent_sessions' => $sessions,
        ];
    }
}
