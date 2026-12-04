<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\LiveOpsController;
use App\Http\Controllers\Admin\AdminLiveOpsController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\PrivacyController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminPlayerController;
use App\Http\Controllers\Admin\AdminWorldController;
use App\Http\Controllers\Admin\AdminMissionController;
use App\Http\Controllers\Admin\AdminCollectibleController;
use App\Http\Controllers\Admin\AdminAnalyticsController;
use App\Http\Controllers\Admin\AdminSessionController;
use App\Http\Controllers\Admin\AdminFeedbackController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\Admin\AdminActivityLogController;
use App\Http\Controllers\Admin\AdminSettingController;
use App\Http\Controllers\Admin\AdminMediaController;
use App\Http\Controllers\Player\PlayerDashboardController;
use App\Http\Controllers\Player\PlayerProfileController;
use App\Http\Controllers\Player\PlayerAchievementController;
use App\Http\Controllers\Player\PlayerStatisticsController;
use App\Http\Controllers\Player\PlayerLeaderboardController;
use App\Http\Controllers\Social\SocialHubController;
use App\Http\Controllers\Social\PlayerSearchController;
use App\Http\Controllers\Social\FriendController;
use App\Http\Controllers\Social\BlockController;
use App\Http\Controllers\Social\ChallengeController;
use App\Http\Controllers\Social\SocialNotificationController;
use App\Http\Controllers\Social\SocialPrivacyController;
use App\Http\Controllers\Social\SocialReportController;
use App\Http\Controllers\Social\SocialLeaderboardController;
use App\Http\Controllers\Admin\AdminSocialController;
use App\Http\Controllers\BuyerInquiryController;
use App\Http\Controllers\Admin\AdminInquiryController;
use App\Http\Controllers\BrandingController;
use App\Http\Controllers\Admin\AdminBrandingController;
use App\Http\Controllers\Admin\AdminLicenseController;
use App\Http\Controllers\Admin\AdminProposalController;
use App\Http\Controllers\Admin\AdminOperationsController;
use App\Http\Controllers\Admin\AdminPrivacyController;
use App\Http\Controllers\SupportTicketController;
use App\Http\Controllers\Admin\AdminProductContentController;
use App\Http\Controllers\BuyerDemoController;
use App\Http\Controllers\Admin\AdminBuyerDemoController;
use App\Http\Controllers\StoryController;
use App\Http\Controllers\Admin\AdminStoryController;
use App\Http\Controllers\SideContentController;
use App\Http\Controllers\ExpansionContentController;
use App\Http\Controllers\Admin\AdminSideMissionController;
use App\Http\Controllers\Admin\AdminExpansionController;
use App\Http\Controllers\Admin\AdminSecretController;
use App\Http\Controllers\Admin\AdminChallengeController;
use App\Http\Controllers\Admin\AdminNGPlusController;
use App\Http\Controllers\LocalizationController;
use App\Http\Controllers\Admin\AdminLocalizationController;

/*
|--------------------------------------------------------------------------
| AERVYN: Echoes of Time - REST API Routes
|--------------------------------------------------------------------------
*/

// Public Health & Liveness / Readiness Checks
Route::get('/health', [HealthController::class, 'check']);
Route::get('/health/live', [HealthController::class, 'live']);

// Public Legal & Privacy Policy Draft Summaries
Route::get('/privacy/policies', [PrivacyController::class, 'policies']);

// Public Authentication, Feedback & Branding Endpoints
Route::prefix('auth')->middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});
Route::post('/feedback', [AdminFeedbackController::class, 'store'])->middleware('throttle:auth');
Route::post('/inquiries', [BuyerInquiryController::class, 'store'])->middleware('throttle:auth');
Route::post('/demo/telemetry', [BuyerInquiryController::class, 'recordDemoTelemetry']);
Route::post('/analytics/event', [AnalyticsController::class, 'record'])->middleware('throttle:api');
Route::post('/analytics/error', [AnalyticsController::class, 'recordClientError'])->middleware('throttle:api');

// Buyer Demo & Guided Walkthrough Endpoints
Route::prefix('buyer-demo')->group(function () {
    Route::post('/validate-token', [BuyerDemoController::class, 'validateToken'])->middleware('throttle:auth');
    Route::post('/session/ping', [BuyerDemoController::class, 'recordSessionPing']);
    Route::post('/session/feedback', [BuyerDemoController::class, 'submitFeedback']);
    Route::get('/sample-data', [BuyerDemoController::class, 'getShowcaseSampleData']);
    Route::get('/documents', [BuyerDemoController::class, 'listDocuments']);
    Route::get('/documents/{slug}', [BuyerDemoController::class, 'downloadDocument'])->middleware('throttle:api');
});

// Public Branding, Features & Localization Configuration
Route::prefix('config')->group(function () {
    Route::get('/branding', [BrandingController::class, 'getPublicBranding']);
    Route::get('/features', [BrandingController::class, 'getPublicFeatures']);
    Route::get('/product-content', [AdminProductContentController::class, 'index']);
    Route::get('/expansion-announcements', [ExpansionContentController::class, 'announcements']);
});

Route::prefix('localization')->group(function () {
    Route::get('/config', [LocalizationController::class, 'config']);
    Route::get('/bundle/{code}', [LocalizationController::class, 'bundle']);
});

// Authenticated Routes (Sanctum Guard)
Route::middleware('auth:sanctum')->group(function () {
    // Current User Profile
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Buyer / Post-Sale Support Portal (Accessible even during gameplay maintenance; strict owner IDOR guard)
    Route::prefix('support')->group(function () {
        Route::get('/tickets', [SupportTicketController::class, 'myTickets']);
        Route::post('/tickets', [SupportTicketController::class, 'store'])->middleware('throttle:auth');
        Route::get('/tickets/{id}', [SupportTicketController::class, 'show']);
        Route::post('/tickets/{id}/reply', [SupportTicketController::class, 'reply'])->middleware('throttle:auth');
        Route::get('/tickets/{id}/attachment', [SupportTicketController::class, 'downloadAttachment']);
    });

    // Player Privacy Center, Consents, Data Exports & Deletion Requests (Owner-Scoped, Always Available)
    Route::prefix('privacy')->group(function () {
        Route::get('/overview', [PrivacyController::class, 'overview']);
        Route::put('/settings', [PrivacyController::class, 'updateSettings']);
        Route::post('/consents', [PrivacyController::class, 'recordConsent'])->middleware('throttle:auth');
        Route::post('/data-requests', [PrivacyController::class, 'requestDataExport'])->middleware('throttle:auth');
        Route::get('/exports/{id}/download', [PrivacyController::class, 'downloadExport'])->middleware('throttle:api');
        Route::post('/deletion-requests', [PrivacyController::class, 'requestDeletion'])->middleware('throttle:auth');
        Route::post('/deletion-requests/{id}/cancel', [PrivacyController::class, 'cancelDeletion'])->middleware('throttle:auth');
    });

    // Game Engine State & Progress Persistence (blocked safely during maintenance)
    Route::middleware('maintenance')->prefix('game')->group(function () {
        Route::get('/state', [GameController::class, 'getState']);
        Route::get('/slots', [GameController::class, 'getSaveSlots']);
        Route::post('/slots/{slot}/copy', [GameController::class, 'copySaveSlot']);
        Route::delete('/slots/{slot}', [GameController::class, 'deleteSaveSlot']);
        Route::get('/slots/{slot}/snapshots', [GameController::class, 'getSaveSnapshots']);
        Route::post('/slots/{slot}/restore/{snapshotId}', [GameController::class, 'restoreSaveSnapshot']);
        Route::get('/campaign-summary', [GameController::class, 'getCampaignSummary']);
        Route::post('/save', [GameController::class, 'saveProgress']);
        Route::post('/checkpoint', [GameController::class, 'reachCheckpoint']);
        Route::post('/complete-world', [GameController::class, 'completeWorld']);
        Route::post('/reset', [GameController::class, 'resetRun']);
        Route::post('/session/heartbeat', [GameController::class, 'sessionHeartbeat']);
        Route::get('/session/recover', [GameController::class, 'recoverSession']);
        Route::post('/combat/encounter-complete', [GameController::class, 'recordEncounterCompletion']);
        Route::post('/ability/unlock', [GameController::class, 'unlockAbility']);

        // Story, Cutscenes, Lore & Dialogue Systems
        Route::prefix('story')->group(function () {
            Route::get('/state', [StoryController::class, 'getState']);
            Route::post('/save-state', [StoryController::class, 'saveState']);
            Route::post('/dialogue-choice', [StoryController::class, 'recordDialogueChoice']);
            Route::post('/lore-unlock', [StoryController::class, 'unlockLore']);
        });

        // Side Missions, Collectibles, Secrets, World Completion, Replay & NG+
        Route::get('/side-missions', [SideContentController::class, 'getSideMissions']);
        Route::get('/side-missions/{id}', [SideContentController::class, 'getSideMissionDetails']);
        Route::post('/side-missions/{id}/start', [SideContentController::class, 'startSideMission']);
        Route::post('/side-missions/{id}/objective', [SideContentController::class, 'updateObjective']);
        Route::post('/side-missions/{id}/complete', [SideContentController::class, 'completeSideMission']);

        Route::get('/collectibles', [SideContentController::class, 'getCollectibles']);
        Route::post('/collectibles/{id}/collect', [SideContentController::class, 'collectCollectible']);

        Route::get('/secrets', [SideContentController::class, 'getSecrets']);
        Route::post('/secrets/{id}/discover', [SideContentController::class, 'discoverSecret']);

        Route::get('/world-completion', [SideContentController::class, 'getWorldCompletionSummary']);

        Route::get('/replay/summary', [SideContentController::class, 'getReplaySummary']);
        Route::post('/replay/mission', [SideContentController::class, 'startMissionReplay']);
        Route::post('/replay/boss', [SideContentController::class, 'startBossReplay']);

        Route::get('/challenges', [SideContentController::class, 'getChallenges']);
        Route::post('/challenges/{id}/submit', [SideContentController::class, 'submitChallenge']);

        Route::get('/ng-plus/status', [SideContentController::class, 'getNGPlusStatus']);
        Route::post('/ng-plus/start', [SideContentController::class, 'startNGPlus']);
    });

    // Player Dashboard, Profile, Achievements, Feedback & Leaderboard (blocked safely during maintenance)
    Route::middleware('maintenance')->prefix('player')->group(function () {
        Route::get('/dashboard', [PlayerDashboardController::class, 'dashboard']);
        Route::get('/profile', [PlayerProfileController::class, 'show']);
        Route::put('/profile', [PlayerProfileController::class, 'update']);
        Route::get('/preferences', [LocalizationController::class, 'getPreferences']);
        Route::put('/preferences', [LocalizationController::class, 'updatePreferences']);
        Route::post('/change-password', [PlayerProfileController::class, 'changePassword']);
        Route::get('/statistics', [PlayerStatisticsController::class, 'index']);
        Route::get('/progression', [PlayerStatisticsController::class, 'progression']);
        Route::get('/activity', [PlayerStatisticsController::class, 'activity']);
        Route::get('/collectibles', [PlayerStatisticsController::class, 'collectibles']);
        Route::get('/events', [PlayerStatisticsController::class, 'events']);
        Route::get('/achievements', [PlayerAchievementController::class, 'index']);
        Route::post('/achievements/check', [PlayerAchievementController::class, 'check']);
        Route::get('/leaderboard', [PlayerLeaderboardController::class, 'index']);
        Route::get('/feedback', [AdminFeedbackController::class, 'myTickets']);
        Route::post('/feedback', [AdminFeedbackController::class, 'storePlayerFeedback'])->middleware('throttle:auth');
    });

    // Live Operations (Optional Seasonal/Daily/Weekly Events, Challenges, Token Vault, Event Shop & Season Track)
    Route::middleware('maintenance')->prefix('live-ops')->group(function () {
        Route::get('/events', [LiveOpsController::class, 'index']);
        Route::get('/events/{slug}', [LiveOpsController::class, 'showEvent']);
        Route::get('/events/{slug}/challenges', [LiveOpsController::class, 'eventChallenges']);
        Route::get('/events/{slug}/progress', [LiveOpsController::class, 'eventProgress']);
        Route::get('/events/{slug}/rewards', [LiveOpsController::class, 'eventRewards']);
        Route::get('/events/{slug}/shop', [LiveOpsController::class, 'eventShop']);
        Route::post('/events/{slug}/challenges/{challengeId}/complete', [LiveOpsController::class, 'completeChallengeVerified'])->middleware('throttle:auth');
        Route::get('/events/{slug}/leaderboard', [LiveOpsController::class, 'leaderboard']);
        Route::post('/challenges/{challengeId}/claim', [LiveOpsController::class, 'claimChallenge'])->middleware('throttle:auth');
        Route::post('/rewards/{rewardId}/redeem', [LiveOpsController::class, 'redeemReward'])->middleware('throttle:auth');
        Route::get('/shop', [LiveOpsController::class, 'eventShop']);
        Route::post('/shop/{itemId}/purchase', [LiveOpsController::class, 'purchaseShopItem'])->middleware('throttle:auth');
        Route::get('/season', [LiveOpsController::class, 'seasonProgression']);
        Route::post('/season/levels/{level}/claim', [LiveOpsController::class, 'claimSeasonLevel'])->middleware('throttle:auth');
        Route::get('/history', [LiveOpsController::class, 'history']);
        Route::get('/notification-preferences', [LiveOpsController::class, 'getNotificationPreferences']);
        Route::put('/notification-preferences', [LiveOpsController::class, 'updateNotificationPreferences']);
        Route::post('/actions', [LiveOpsController::class, 'recordGameplayAction'])->middleware('throttle:api');
        Route::post('/notifications/{id}/read', [LiveOpsController::class, 'markNotificationRead']);
    });

    // Canonical /api/live-events & /api/live-season REST endpoints
    Route::middleware('maintenance')->prefix('live-events')->group(function () {
        Route::get('/', [LiveOpsController::class, 'index']);
        Route::get('/history', [LiveOpsController::class, 'history']);
        Route::get('/shop', [LiveOpsController::class, 'eventShop']);
        Route::post('/shop/{itemId}/purchase', [LiveOpsController::class, 'purchaseShopItem'])->middleware('throttle:auth');
        Route::get('/{slug}', [LiveOpsController::class, 'showEvent']);
        Route::get('/{slug}/challenges', [LiveOpsController::class, 'eventChallenges']);
        Route::post('/{slug}/challenges/{challengeId}/complete', [LiveOpsController::class, 'completeChallengeVerified'])->middleware('throttle:auth');
        Route::get('/{slug}/progress', [LiveOpsController::class, 'eventProgress']);
        Route::get('/{slug}/rewards', [LiveOpsController::class, 'eventRewards']);
        Route::get('/{slug}/shop', [LiveOpsController::class, 'eventShop']);
        Route::get('/{slug}/leaderboard', [LiveOpsController::class, 'leaderboard']);
    });

    Route::middleware('maintenance')->prefix('live-season')->group(function () {
        Route::get('/', [LiveOpsController::class, 'seasonProgression']);
        Route::post('/levels/{level}/claim', [LiveOpsController::class, 'claimSeasonLevel'])->middleware('throttle:auth');
    });

    // Online Social Hub, Friends, Challenges, Notifications & Privacy
    Route::middleware('maintenance')->prefix('social')->group(function () {
        Route::get('/hub', [SocialHubController::class, 'index']);
        Route::get('/search', [PlayerSearchController::class, 'search']);
        Route::get('/profile/{id}', [PlayerSearchController::class, 'publicProfile']);

        // Friends
        Route::get('/friends', [FriendController::class, 'index']);
        Route::get('/requests', [FriendController::class, 'requests']);
        Route::post('/requests', [FriendController::class, 'sendRequest']);
        Route::post('/requests/{id}/accept', [FriendController::class, 'acceptRequest']);
        Route::post('/requests/{id}/reject', [FriendController::class, 'rejectRequest']);
        Route::post('/requests/{id}/cancel', [FriendController::class, 'cancelRequest']);
        Route::delete('/friends/{friendId}', [FriendController::class, 'removeFriend']);

        // Blocks
        Route::get('/blocks', [BlockController::class, 'index']);
        Route::post('/blocks', [BlockController::class, 'block']);
        Route::delete('/blocks/{blockedUserId}', [BlockController::class, 'unblock']);

        // Challenges
        Route::get('/challenges/templates', [ChallengeController::class, 'templates']);
        Route::get('/challenges', [ChallengeController::class, 'index']);
        Route::post('/challenges', [ChallengeController::class, 'create']);
        Route::post('/challenges/{id}/accept', [ChallengeController::class, 'accept']);
        Route::post('/challenges/{id}/reject', [ChallengeController::class, 'reject']);
        Route::post('/challenges/{id}/cancel', [ChallengeController::class, 'cancel']);
        Route::post('/challenges/{id}/submit', [ChallengeController::class, 'submitResult']);

        // Notifications
        Route::get('/notifications', [SocialNotificationController::class, 'index']);
        Route::post('/notifications/{id}/read', [SocialNotificationController::class, 'markRead']);
        Route::post('/notifications/read-all', [SocialNotificationController::class, 'markAllRead']);

        // Privacy
        Route::get('/privacy', [SocialPrivacyController::class, 'show']);
        Route::put('/privacy', [SocialPrivacyController::class, 'update']);

        // Reports
        Route::post('/reports', [SocialReportController::class, 'store']);

        // Leaderboard
        Route::get('/leaderboard', [SocialLeaderboardController::class, 'index']);
    });

    // v1.2 Content Expansion Modules, Worlds, Missions, Puzzles & Entitlements (Published Only)
    Route::middleware('maintenance')->prefix('expansions')->group(function () {
        Route::get('/modules', [ExpansionContentController::class, 'index']);
        Route::get('/modules/{moduleKey}', [ExpansionContentController::class, 'show']);
        Route::get('/entitlements', [ExpansionContentController::class, 'myEntitlements']);
        Route::get('/state', [ExpansionContentController::class, 'getState']);
        Route::post('/missions/{missionKey}/transition', [ExpansionContentController::class, 'transitionMission']);
        Route::post('/puzzles/{puzzleKey}/attempt', [ExpansionContentController::class, 'attemptPuzzle'])->middleware('throttle:auth');
        Route::post('/collectibles/{collectibleKey}/collect', [ExpansionContentController::class, 'collectItem']);
        Route::post('/flags/grant', [ExpansionContentController::class, 'grantStoryFlag'])->middleware('throttle:auth');
    });

    // Professional Admin Panel Endpoints (Least-Privilege RBAC via AdminMiddleware + RoleMiddleware)
    Route::middleware('admin')->prefix('admin')->group(function () {
        // 1. Dashboard & Operations Monitor (All Admin Roles)
        Route::get('/dashboard-stats', [AdminDashboardController::class, 'stats']);
        Route::get('/operations-monitor', [AdminDashboardController::class, 'operationsMonitor']);

        // Support Staff & Moderation Scope (support_manager, admin, super_admin)
        Route::middleware('role:support_manager')->group(function () {
            Route::get('/players', [AdminPlayerController::class, 'index']);
            Route::get('/players/{id}', [AdminPlayerController::class, 'show']);
            Route::post('/players/{id}/status', [AdminPlayerController::class, 'updateStatus']);

            Route::get('/feedback', [AdminFeedbackController::class, 'index']);
            Route::put('/feedback/{id}', [AdminFeedbackController::class, 'update']);

            Route::get('/support/tickets', [SupportTicketController::class, 'adminIndex']);
            Route::put('/support/tickets/{id}', [SupportTicketController::class, 'adminUpdate']);

            Route::get('/social/overview', [AdminSocialController::class, 'index']);
            Route::get('/social/reports', [AdminSocialController::class, 'reports']);
            Route::put('/social/reports/{id}', [AdminSocialController::class, 'updateReport']);
            Route::get('/social/challenges', [AdminSocialController::class, 'challenges']);
            Route::post('/social/users/{userId}/suspend', [AdminSocialController::class, 'toggleSuspension']);

            Route::get('/privacy/overview', [AdminPrivacyController::class, 'overview']);
            Route::put('/privacy/data-requests/{id}', [AdminPrivacyController::class, 'updateDataRequest']);
        });

        // Content & Gameplay Management Scope (game_manager, admin, super_admin)
        Route::middleware('role:game_manager')->group(function () {
            Route::get('/worlds', [AdminWorldController::class, 'index']);
            Route::get('/worlds/{id}', [AdminWorldController::class, 'show']);
            Route::put('/worlds/{id}', [AdminWorldController::class, 'update']);
            Route::post('/worlds/{id}/thumbnail', [AdminWorldController::class, 'uploadThumbnail']);

            Route::get('/missions', [AdminMissionController::class, 'index']);
            Route::get('/missions/{id}', [AdminMissionController::class, 'show']);
            Route::put('/missions/{id}', [AdminMissionController::class, 'update']);

            Route::get('/collectibles', [AdminCollectibleController::class, 'index']);
            Route::get('/collectibles/{id}', [AdminCollectibleController::class, 'show']);
            Route::put('/collectibles/{id}', [AdminCollectibleController::class, 'update']);

            Route::get('/sessions', [AdminSessionController::class, 'index']);

            Route::get('/media', [AdminMediaController::class, 'index']);
            Route::post('/media/upload', [AdminMediaController::class, 'upload']);
            Route::delete('/media/{filename}', [AdminMediaController::class, 'destroy']);

            Route::get('/story/overview', [AdminStoryController::class, 'overview']);
            Route::post('/story/validate-content', [AdminStoryController::class, 'validateContent']);

            Route::get('/side-missions', [AdminSideMissionController::class, 'index']);
            Route::get('/side-missions/{id}', [AdminSideMissionController::class, 'show']);
            Route::post('/side-missions', [AdminSideMissionController::class, 'store']);
            Route::put('/side-missions/{id}', [AdminSideMissionController::class, 'update']);
            Route::delete('/side-missions/{id}', [AdminSideMissionController::class, 'destroy']);

            Route::get('/secrets', [AdminSecretController::class, 'index']);
            Route::get('/secrets/{id}', [AdminSecretController::class, 'show']);
            Route::post('/secrets', [AdminSecretController::class, 'store']);
            Route::put('/secrets/{id}', [AdminSecretController::class, 'update']);
            Route::delete('/secrets/{id}', [AdminSecretController::class, 'destroy']);

            Route::get('/challenges', [AdminChallengeController::class, 'index']);
            Route::get('/challenges/{id}', [AdminChallengeController::class, 'show']);
            Route::post('/challenges', [AdminChallengeController::class, 'store']);
            Route::put('/challenges/{id}', [AdminChallengeController::class, 'update']);
            Route::delete('/challenges/{id}', [AdminChallengeController::class, 'destroy']);

            Route::get('/ng-plus', [AdminNGPlusController::class, 'index']);

            Route::prefix('localization')->group(function () {
                Route::get('/', [AdminLocalizationController::class, 'index']);
                Route::put('/languages/{code}', [AdminLocalizationController::class, 'updateLanguage']);
                Route::post('/entries', [AdminLocalizationController::class, 'upsertEntry']);
                Route::post('/entries/{id}/status', [AdminLocalizationController::class, 'updateEntryStatus']);
            });

            Route::prefix('live-ops')->group(function () {
                Route::get('/overview', [AdminLiveOpsController::class, 'index']);
                Route::post('/events', [AdminLiveOpsController::class, 'storeEvent']);
                Route::put('/events/{id}', [AdminLiveOpsController::class, 'updateEvent']);
                Route::post('/events/{id}/duplicate', [AdminLiveOpsController::class, 'duplicateEvent']);
                Route::post('/events/{id}/status', [AdminLiveOpsController::class, 'transitionEventStatus']);
                Route::post('/challenges', [AdminLiveOpsController::class, 'storeChallenge']);
                Route::put('/challenges/{id}', [AdminLiveOpsController::class, 'updateChallenge']);
                Route::post('/challenges/{id}/duplicate', [AdminLiveOpsController::class, 'duplicateChallenge']);
                Route::get('/templates', [AdminLiveOpsController::class, 'templates']);
                Route::post('/templates', [AdminLiveOpsController::class, 'storeTemplate']);
                Route::post('/templates/{id}/toggle', [AdminLiveOpsController::class, 'toggleTemplate']);
                Route::get('/seasons', [AdminLiveOpsController::class, 'seasons']);
                Route::post('/seasons', [AdminLiveOpsController::class, 'storeSeason']);
                Route::post('/seasons/{id}/levels', [AdminLiveOpsController::class, 'storeSeasonLevel']);
                Route::get('/shop-items', [AdminLiveOpsController::class, 'shopItems']);
                Route::post('/shop-items', [AdminLiveOpsController::class, 'storeShopItem']);
                Route::put('/shop-items/{id}', [AdminLiveOpsController::class, 'updateShopItem']);
                Route::post('/rewards', [AdminLiveOpsController::class, 'storeReward']);
                Route::post('/notifications', [AdminLiveOpsController::class, 'dispatchNotification']);
                Route::get('/audit-logs', [AdminLiveOpsController::class, 'auditLogs']);
                Route::get('/analytics', [AdminLiveOpsController::class, 'analyticsDetail']);
                Route::post('/scheduler/tick', [AdminLiveOpsController::class, 'runScheduler']);
                Route::get('/events/{slug}/leaderboard', [AdminLiveOpsController::class, 'leaderboard']);
            });

            Route::prefix('expansions')->group(function () {
                Route::get('/overview', [AdminExpansionController::class, 'overview']);
                Route::post('/modules', [AdminExpansionController::class, 'storeModule']);
                Route::put('/modules/{id}', [AdminExpansionController::class, 'updateModule']);
                Route::post('/modules/{id}/status', [AdminExpansionController::class, 'transitionModuleStatus']);
                Route::get('/modules/{id}/versions', [AdminExpansionController::class, 'versions']);
                Route::post('/modules/{id}/versions', [AdminExpansionController::class, 'createVersion']);
                Route::post('/modules/{id}/rollback/{versionId}', [AdminExpansionController::class, 'rollbackVersion']);
                Route::get('/modules/{id}/preview', [AdminExpansionController::class, 'previewModule']);
                Route::post('/modules/{id}/preview-simulate', [AdminExpansionController::class, 'simulatePreviewAction']);

                Route::post('/worlds', [AdminExpansionController::class, 'storeWorld']);
                Route::put('/worlds/{id}', [AdminExpansionController::class, 'updateWorld']);
                Route::post('/chapters', [AdminExpansionController::class, 'storeChapter']);
                Route::post('/missions', [AdminExpansionController::class, 'storeMission']);
                Route::put('/missions/{id}', [AdminExpansionController::class, 'updateMission']);

                Route::post('/entities', [AdminExpansionController::class, 'storeEntity']);
                Route::put('/entities/{id}', [AdminExpansionController::class, 'updateEntity']);
                Route::delete('/entities/{id}', [AdminExpansionController::class, 'deleteEntity']);

                Route::get('/entitlements', [AdminExpansionController::class, 'entitlements']);
                Route::post('/entitlements', [AdminExpansionController::class, 'grantEntitlement']);
                Route::post('/entitlements/{id}/revoke', [AdminExpansionController::class, 'revokeEntitlement']);

                Route::get('/analytics', [AdminExpansionController::class, 'analytics']);
            });
        });

        // Analytics Scope (analyst, game_manager, admin, super_admin)
        Route::middleware('role:analyst,game_manager')->group(function () {
            Route::get('/analytics', [AdminAnalyticsController::class, 'index']);
            Route::get('/analytics/section/{section}', [AdminAnalyticsController::class, 'section']);
            Route::get('/analytics/export', [AdminAnalyticsController::class, 'export'])->middleware('throttle:auth');
            Route::post('/analytics/errors/{id}/resolve', [AdminAnalyticsController::class, 'resolveError']);
            Route::post('/analytics/alerts/{id}/acknowledge', [AdminAnalyticsController::class, 'acknowledgeAlert']);
        });

        // Commercial, Buyer Leads, Licensing & Demo Scope (commercial_manager, admin, super_admin)
        Route::middleware('role:commercial_manager')->group(function () {
            Route::get('/inquiries', [AdminInquiryController::class, 'index']);
            Route::get('/inquiries/export', [AdminInquiryController::class, 'exportCsv']);
            Route::get('/inquiries/analytics', [AdminInquiryController::class, 'analytics']);
            Route::get('/inquiries/{id}', [AdminInquiryController::class, 'show']);
            Route::put('/inquiries/{id}', [AdminInquiryController::class, 'update']);

            Route::get('/licenses', [AdminLicenseController::class, 'index']);
            Route::post('/licenses', [AdminLicenseController::class, 'store']);
            Route::get('/licenses/export', [AdminLicenseController::class, 'export'])->middleware('throttle:auth');
            Route::put('/licenses/{id}', [AdminLicenseController::class, 'update']);
            Route::post('/licenses/{id}/status', [AdminLicenseController::class, 'updateStatus']);
            Route::get('/licenses/{id}/history', [AdminLicenseController::class, 'history']);

            Route::get('/proposals', [AdminProposalController::class, 'index']);
            Route::post('/proposals', [AdminProposalController::class, 'store']);
            Route::put('/proposals/{id}', [AdminProposalController::class, 'update']);
            Route::post('/proposals/{id}/status', [AdminProposalController::class, 'updateStatus']);

            Route::get('/product-content', [AdminProductContentController::class, 'index']);
            Route::put('/product-content', [AdminProductContentController::class, 'update']);
            Route::post('/product-content/reset', [AdminProductContentController::class, 'reset']);

            Route::get('/buyer-demo/links', [AdminBuyerDemoController::class, 'index']);
            Route::post('/buyer-demo/links', [AdminBuyerDemoController::class, 'store']);
            Route::post('/buyer-demo/links/{id}/revoke', [AdminBuyerDemoController::class, 'revoke']);
            Route::get('/buyer-demo/analytics', [AdminBuyerDemoController::class, 'analytics']);
        });

        // Super Admin / Full System Governance Scope (super_admin, admin)
        Route::middleware('role:super_admin,admin')->group(function () {
            Route::get('/users', [AdminUserController::class, 'index']);
            Route::post('/users', [AdminUserController::class, 'store']);
            Route::put('/users/{id}', [AdminUserController::class, 'update']);
            Route::post('/users/{id}/toggle-status', [AdminUserController::class, 'toggleStatus']);

            Route::get('/activity-logs', [AdminActivityLogController::class, 'index']);
            Route::get('/security/overview', [\App\Http\Controllers\Admin\AdminSecurityController::class, 'overview']);

            Route::get('/operations/overview', [AdminOperationsController::class, 'overview']);
            Route::put('/operations/errors/{id}', [AdminOperationsController::class, 'updateErrorState']);
            Route::post('/operations/incidents', [AdminOperationsController::class, 'storeIncident']);
            Route::put('/operations/incidents/{id}', [AdminOperationsController::class, 'updateIncident']);
            Route::post('/operations/maintenances', [AdminOperationsController::class, 'storeMaintenance']);
            Route::put('/operations/maintenances/{id}', [AdminOperationsController::class, 'updateMaintenance']);
            Route::post('/operations/releases', [AdminOperationsController::class, 'storeRelease']);
            Route::post('/operations/releases/{id}/status', [AdminOperationsController::class, 'updateReleaseStatus']);
            Route::post('/operations/backups', [AdminOperationsController::class, 'storeBackupLog']);
            Route::post('/operations/backups/{id}/verify', [AdminOperationsController::class, 'verifyBackup']);
            Route::get('/operations/integrity-audit', [AdminOperationsController::class, 'integrityAudit']);
            Route::post('/operations/integrity-audit', [AdminOperationsController::class, 'integrityAudit']);
            Route::post('/operations/environments', [AdminOperationsController::class, 'storeEnvironment']);
            Route::put('/operations/environments/{id}', [AdminOperationsController::class, 'updateEnvironment']);

            Route::get('/settings', [AdminSettingController::class, 'index']);
            Route::put('/settings', [AdminSettingController::class, 'update']);
            Route::post('/settings/maintenance', [AdminSettingController::class, 'toggleMaintenance']);
            Route::post('/change-password', [AdminSettingController::class, 'changePassword']);

            Route::get('/branding', [AdminBrandingController::class, 'index']);
            Route::put('/branding', [AdminBrandingController::class, 'update']);
            Route::post('/branding/logo', [AdminBrandingController::class, 'uploadLogo']);
            Route::post('/branding/favicon', [AdminBrandingController::class, 'uploadFavicon']);
            Route::post('/branding/reset', [AdminBrandingController::class, 'resetToDefault']);
            Route::get('/features', [AdminBrandingController::class, 'getFeatures']);
            Route::put('/features', [AdminBrandingController::class, 'updateFeatures']);

            Route::post('/privacy/deletion-requests/{id}/process', [AdminPrivacyController::class, 'processDeletionRequest']);
            Route::put('/privacy/retention-policies/{id}', [AdminPrivacyController::class, 'updateRetentionPolicy']);
            Route::post('/privacy/retention/run', [AdminPrivacyController::class, 'runRetention']);
        });
    });
});
