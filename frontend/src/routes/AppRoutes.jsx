import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoadingScreen from '../components/common/LoadingScreen';
import { useAuth } from '../context/AuthContext';

// Layouts (kept eager or lightweight so shells render immediately)
import PublicLayout from '../layouts/PublicLayout';
import PlayerLayout from '../layouts/PlayerLayout';
import AdminLayout from '../layouts/AdminLayout';
import GameLayout from '../layouts/GameLayout';
import SocialLayout from '../layouts/SocialLayout';

// Public & Auth Pages (Code-Split)
const LandingPage = lazy(() => import('../pages/public/LandingPage'));
const ProductInfoPage = lazy(() => import('../pages/public/ProductInfoPage'));
const BuyerPresentationPage = lazy(() => import('../pages/public/BuyerPresentationPage'));
const ProductBrochurePage = lazy(() => import('../pages/public/ProductBrochurePage'));
const TrailerPage = lazy(() => import('../pages/public/TrailerPage'));
const LegalPoliciesPage = lazy(() => import('../pages/public/LegalPoliciesPage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const AdminLoginPage = lazy(() => import('../pages/auth/AdminLoginPage'));

// Commercial Buyer Demo Mode
const BuyerDemoHubPage = lazy(() => import('../pages/buyer-demo/BuyerDemoHubPage'));
const BuyerDemoPage = lazy(() => import('../pages/demo/BuyerDemoPage'));
const DemoCompletionPage = lazy(() => import('../pages/demo/DemoCompletionPage'));

// Player Pages
const DashboardPage = lazy(() => import('../pages/player/DashboardPage'));
const ProfilePage = lazy(() => import('../pages/player/ProfilePage'));
const StatisticsPage = lazy(() => import('../pages/player/StatisticsPage'));
const AchievementsPage = lazy(() => import('../pages/player/AchievementsPage'));
const LeaderboardPage = lazy(() => import('../pages/player/LeaderboardPage'));
const LiveEventsPage = lazy(() => import('../pages/player/LiveEventsPage'));
const ExpansionsPage = lazy(() => import('../pages/player/ExpansionsPage'));
const SupportPortalPage = lazy(() => import('../pages/player/SupportPortalPage'));

// Social Hub Pages
const SocialHubPage = lazy(() => import('../pages/social/SocialHubPage'));
const FriendsPage = lazy(() => import('../pages/social/FriendsPage'));
const FriendRequestsPage = lazy(() => import('../pages/social/FriendRequestsPage'));
const ChallengesPage = lazy(() => import('../pages/social/ChallengesPage'));
const PlayerSearchPage = lazy(() => import('../pages/social/PlayerSearchPage'));
const SocialLeaderboardPage = lazy(() => import('../pages/social/SocialLeaderboardPage'));
const SocialNotificationsPage = lazy(() => import('../pages/social/SocialNotificationsPage'));
const SocialPrivacyPage = lazy(() => import('../pages/social/SocialPrivacyPage'));

// Admin Pages
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const PlayerManagementPage = lazy(() => import('../pages/admin/PlayerManagementPage'));
const WorldManagementPage = lazy(() => import('../pages/admin/WorldManagementPage'));
const MissionManagementPage = lazy(() => import('../pages/admin/MissionManagementPage'));
const CollectibleManagementPage = lazy(() => import('../pages/admin/CollectibleManagementPage'));
const AnalyticsPage = lazy(() => import('../pages/admin/AnalyticsPage'));
const GameSessionsPage = lazy(() => import('../pages/admin/GameSessionsPage'));
const FeedbackManagementPage = lazy(() => import('../pages/admin/FeedbackManagementPage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const ActivityLogsPage = lazy(() => import('../pages/admin/ActivityLogsPage'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage'));
const MediaManagementPage = lazy(() => import('../pages/admin/MediaManagementPage'));
const AdminSocialPage = lazy(() => import('../pages/admin/AdminSocialPage'));
const AdminInquiriesPage = lazy(() => import('../pages/admin/AdminInquiriesPage'));
const AdminBuyerDemoPage = lazy(() => import('../pages/admin/AdminBuyerDemoPage'));
const AdminLicensingPage = lazy(() => import('../pages/admin/AdminLicensingPage'));
const AdminBrandingPage = lazy(() => import('../pages/admin/AdminBrandingPage'));
const AdminProductContentPage = lazy(() => import('../pages/admin/AdminProductContentPage'));
const AdminSideContentPage = lazy(() => import('../pages/admin/AdminSideContentPage'));
const AdminLiveOpsPage = lazy(() => import('../pages/admin/AdminLiveOpsPage'));
const AdminExpansionsPage = lazy(() => import('../pages/admin/AdminExpansionsPage'));
const AdminOperationsPage = lazy(() => import('../pages/admin/AdminOperationsPage'));
const AdminPrivacyPage = lazy(() => import('../pages/admin/AdminPrivacyPage'));
const AdminLocalizationPage = lazy(() => import('../pages/admin/AdminLocalizationPage'));

// 3D Game Engine View, Title Screen & Launcher
const GameHomePage = lazy(() => import('../pages/game/GameHomePage'));
const GameView = lazy(() => import('../pages/game/GameView'));
const GameLauncherPage = lazy(() => import('../pages/launcher/GameLauncherPage'));

/**
 * Route Guard for Authenticated Users
 */
function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingScreen fullScreen={true} message="VERIFYING SESSION..." />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

/**
 * Route Guard for Administrators
 */
function AdminRoute({ children }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  if (loading) return <LoadingScreen fullScreen={true} message="VERIFYING ACCESS..." />;
  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen fullScreen={true} message="LOADING MODULE..." />}>
      <Routes>
        {/* 0. Primary Video Game Entry Title Screen (Fullscreen Live 3D) */}
        <Route path="/" element={<GameLayout />}>
          <Route index element={<GameHomePage />} />
        </Route>

        {/* 1. Public Showcase & Story Info Pages */}
        <Route element={<PublicLayout />}>
          <Route path="/showcase" element={<LandingPage />} />
          <Route path="/product" element={<ProductInfoPage />} />
          <Route path="/presentation" element={<BuyerPresentationPage />} />
          <Route path="/brochure" element={<ProductBrochurePage />} />
          <Route path="/trailer" element={<TrailerPage />} />
          <Route path="/privacy" element={<LegalPoliciesPage />} />
          <Route path="/terms" element={<LegalPoliciesPage />} />
          <Route path="/cookies" element={<LegalPoliciesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Clean standalone trailer frame route for embed / scene capture */}
        <Route path="/trailer/stage" element={<TrailerPage />} />

        {/* 2. Standalone Commercial Buyer Demo & Completion Screen */}
        <Route path="/buyer-demo" element={<BuyerDemoHubPage />} />
        <Route path="/demo" element={<BuyerDemoPage />} />
        <Route path="/demo/complete" element={<DemoCompletionPage />} />

        {/* 3. Standalone Admin Login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Convenience Dashboard Alias */}
        <Route path="/dashboard" element={<Navigate to="/player/dashboard" replace />} />

        {/* 4. Player Dashboard Portal */}
        <Route
          path="/player"
          element={
            <ProtectedRoute>
              <PlayerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/player/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="statistics" element={<StatisticsPage />} />
          <Route path="achievements" element={<AchievementsPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="events" element={<LiveEventsPage />} />
          <Route path="expansions" element={<ExpansionsPage />} />
          <Route path="privacy" element={<SocialPrivacyPage />} />
          <Route path="support" element={<SupportPortalPage />} />
          <Route path="settings" element={<ProfilePage />} />
          <Route path="missions" element={<StatisticsPage />} />
          <Route path="worlds" element={<DashboardPage />} />
          <Route path="inventory" element={<StatisticsPage />} />
        </Route>

        {/* 5. AERVYN Online Social Hub & Community Layer */}
        <Route
          path="/social"
          element={
            <ProtectedRoute>
              <SocialLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<SocialHubPage />} />
          <Route path="friends" element={<FriendsPage />} />
          <Route path="requests" element={<FriendRequestsPage />} />
          <Route path="challenges" element={<ChallengesPage />} />
          <Route path="search" element={<PlayerSearchPage />} />
          <Route path="leaderboard" element={<SocialLeaderboardPage />} />
          <Route path="notifications" element={<SocialNotificationsPage />} />
          <Route path="privacy" element={<SocialPrivacyPage />} />
          <Route path="settings" element={<SocialPrivacyPage />} />
        </Route>

        {/* 6. Professional Admin Panel */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="players" element={<PlayerManagementPage />} />
          <Route path="social" element={<AdminSocialPage />} />
          <Route path="worlds" element={<WorldManagementPage />} />
          <Route path="levels" element={<WorldManagementPage />} />
          <Route path="missions" element={<MissionManagementPage />} />
          <Route path="side-missions" element={<AdminSideContentPage />} />
          <Route path="side-content" element={<AdminSideContentPage />} />
          <Route path="secrets" element={<AdminSideContentPage />} />
          <Route path="challenges" element={<AdminSideContentPage />} />
          <Route path="replayability" element={<AdminSideContentPage />} />
          <Route path="live-ops" element={<AdminLiveOpsPage />} />
          <Route path="expansions" element={<AdminExpansionsPage />} />
          <Route path="ng-plus" element={<AdminSideContentPage />} />
          <Route path="characters" element={<CollectibleManagementPage />} />
          <Route path="enemies" element={<WorldManagementPage />} />
          <Route path="items" element={<CollectibleManagementPage />} />
          <Route path="collectibles" element={<CollectibleManagementPage />} />
          <Route path="inventory" element={<CollectibleManagementPage />} />
          <Route path="achievements" element={<CollectibleManagementPage />} />
          <Route path="assets" element={<MediaManagementPage />} />
          <Route path="sessions" element={<GameSessionsPage />} />
          <Route path="announcements" element={<FeedbackManagementPage />} />
          <Route path="feedback" element={<FeedbackManagementPage />} />
          <Route path="notifications" element={<FeedbackManagementPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="reports" element={<AnalyticsPage />} />
          <Route path="inquiries" element={<AdminInquiriesPage />} />
          <Route path="buyer-demo" element={<AdminBuyerDemoPage />} />
          <Route path="licensing" element={<AdminLicensingPage />} />
          <Route path="operations" element={<AdminOperationsPage />} />
          <Route path="privacy" element={<AdminPrivacyPage />} />
          <Route path="localization" element={<AdminLocalizationPage />} />
          <Route path="branding" element={<AdminBrandingPage />} />
          <Route path="product-content" element={<AdminProductContentPage />} />
          <Route path="product-settings" element={<AdminBrandingPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="roles" element={<ActivityLogsPage />} />
          <Route path="activity-logs" element={<ActivityLogsPage />} />
          <Route path="game-settings" element={<AdminSettingsPage />} />
          <Route path="web-settings" element={<AdminSettingsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="profile" element={<AdminSettingsPage />} />
          <Route path="change-password" element={<AdminSettingsPage />} />
        </Route>

        {/* Dedicated Premium Game Launcher */}
        <Route
          path="/launcher"
          element={
            <ProtectedRoute>
              <GameLauncherPage />
            </ProtectedRoute>
          }
        />

        {/* 7. Playable 3D Game Full-Screen Canvas & Friendly Aliases */}
        <Route path="/game" element={<Navigate to="/play" replace />} />
        <Route path="/world-select" element={<Navigate to="/launcher" replace />} />
        <Route path="/play" element={<GameLayout />}>
          <Route index element={<GameView />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
