import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Shield,
  Lock,
  Eye,
  Users,
  Trophy,
  Award,
  Swords,
  UserX,
  Check,
  AlertCircle,
  Sparkles,
  Download,
  Trash2,
  Activity,
  Bell,
  FileCheck,
  XCircle
} from 'lucide-react';

export default function SocialPrivacyPage() {
  const [settings, setSettings] = useState({
    allow_friend_requests: true,
    show_public_profile: true,
    show_achievements: true,
    show_leaderboard_profile: true,
    show_selected_ending: true,
    show_challenge_statistics: true,
    show_activity_feed: true,
    allow_social_notifications: true,
    allow_optional_analytics: false,
    allow_marketing_emails: false
  });
  const [consents, setConsents] = useState([]);
  const [dataRequests, setDataRequests] = useState([]);
  const [deletionRequests, setDeletionRequests] = useState([]);
  const [deletionImpact, setDeletionImpact] = useState(null);
  const [deletionStatus, setDeletionStatus] = useState('NONE');
  const [scheduledFor, setScheduledFor] = useState(null);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [unblockingId, setUnblockingId] = useState(null);
  const [error, setError] = useState(null);
  const [delPassword, setDelPassword] = useState('');
  const [delPhrase, setDelPhrase] = useState('');
  const [delReason, setDelReason] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [overviewRes, blocksRes] = await Promise.all([
        api.get('/privacy/overview'),
        api.get('/social/blocks').catch(() => ({ data: { data: [] } }))
      ]);

      if (overviewRes.data?.success) {
        setSettings(overviewRes.data.privacy_settings || {});
        setConsents(overviewRes.data.consents || []);
        setDataRequests(overviewRes.data.data_requests || []);
        setDeletionRequests(overviewRes.data.deletion_requests || []);
        setDeletionImpact(overviewRes.data.deletion_impact || null);
        setDeletionStatus(overviewRes.data.account_deletion_status || 'NONE');
        setScheduledFor(overviewRes.data.deletion_scheduled_for || null);
      }
      if (blocksRes.data?.data) {
        setBlockedUsers(blocksRes.data.data || []);
      }
    } catch {
      setError('Failed to load privacy and governance settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [overviewRes, blocksRes] = await Promise.all([
          api.get('/privacy/overview'),
          api.get('/social/blocks').catch(() => ({ data: { data: [] } }))
        ]);

        if (!active) return;
        if (overviewRes.data?.success) {
          setSettings(overviewRes.data.privacy_settings || {});
          setConsents(overviewRes.data.consents || []);
          setDataRequests(overviewRes.data.data_requests || []);
          setDeletionRequests(overviewRes.data.deletion_requests || []);
          setDeletionImpact(overviewRes.data.deletion_impact || null);
          setDeletionStatus(overviewRes.data.account_deletion_status || 'NONE');
          setScheduledFor(overviewRes.data.deletion_scheduled_for || null);
        }
        if (blocksRes.data?.data) {
          setBlockedUsers(blocksRes.data.data || []);
        }
      } catch {
        if (active) setError('Failed to load privacy and governance settings.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleToggle = (key) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
    setSaveSuccess(null);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      const res = await api.put('/privacy/settings', settings);
      if (res.data?.success) {
        setSaveSuccess('Privacy & consent preferences updated.');
        await loadAll();
        setTimeout(() => setSaveSuccess(null), 4000);
      }
    } catch {
      setError('Could not save privacy preferences. Please retry.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestExport = async () => {
    try {
      setExporting(true);
      setError(null);
      const res = await api.post('/privacy/data-requests');
      if (res.data?.success) {
        setSaveSuccess(`Export ${res.data.data_request?.request_code || ''} ready.`);
        await loadAll();
      }
    } catch {
      setError('Could not generate personal data export.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadExport = async (jobId) => {
    try {
      setDownloadingId(jobId);
      setError(null);
      const res = await api.get(`/privacy/exports/${jobId}/download`, { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aervyn_personal_data_${jobId}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await loadAll();
    } catch {
      setError('Export download failed or link has expired.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRequestDeletion = async (e) => {
    e.preventDefault();
    try {
      setDeleting(true);
      setError(null);
      const res = await api.post('/privacy/deletion-requests', {
        current_password: delPassword,
        confirmation_phrase: delPhrase,
        reason: delReason
      });
      if (res.data?.success) {
        setDelPassword('');
        setDelPhrase('');
        setDelReason('');
        setSaveSuccess('Deletion request verified and scheduled.');
        await loadAll();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. Deletion was not scheduled.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCancelDeletion = async (id) => {
    try {
      setError(null);
      await api.post(`/privacy/deletion-requests/${id}/cancel`);
      setSaveSuccess('Scheduled deletion cancelled.');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel deletion request.');
    }
  };

  const handleUnblock = async (blockedUserId) => {
    try {
      setUnblockingId(blockedUserId);
      await api.delete(`/social/blocks/${blockedUserId}`);
      setBlockedUsers((prev) => prev.filter((b) => b.blocked_user_id !== blockedUserId && b.blocked_user?.id !== blockedUserId));
    } catch {
      setError('Failed to unblock user.');
    } finally {
      setUnblockingId(null);
    }
  };

  const controls = [
    { key: 'allow_friend_requests', title: 'Friend Invitations', desc: 'Allow other explorers to send friend requests.', icon: Users },
    { key: 'show_public_profile', title: 'Public Profile Visibility', desc: 'Allow non-blocked players to view your explorer dossier.', icon: Eye },
    { key: 'show_activity_feed', title: 'Social Activity Visibility', desc: 'Share unlocked milestones on the social activity feed.', icon: Activity },
    { key: 'allow_social_notifications', title: 'Social Notifications', desc: 'Receive friend and challenge alert notifications (critical privacy notices remain active).', icon: Bell },
    { key: 'show_achievements', title: 'Achievement Showcase', desc: 'Display unlocked achievements on public profiles and leaderboards.', icon: Award },
    { key: 'show_leaderboard_profile', title: 'Leaderboard Visibility', desc: 'Include your profile in public, social, and live event leaderboards.', icon: Trophy },
    { key: 'show_selected_ending', title: 'Final Ending Visibility', desc: 'Show your selected campaign ending publicly.', icon: Sparkles },
    { key: 'show_challenge_statistics', title: 'Challenge Statistics', desc: 'Display challenge wins and competitive stats.', icon: Swords },
    { key: 'allow_optional_analytics', title: 'Optional Gameplay Analytics Consent', desc: 'Allow optional pseudonymous UX/balancing telemetry beyond essential save security.', icon: FileCheck },
    { key: 'allow_marketing_emails', title: 'Optional Release & Product Updates', desc: 'Opt-in to occasional expansion and live season announcements.', icon: Shield }
  ];

  const activeDeletion = deletionRequests.find((d) => ['PENDING', 'SCHEDULED'].includes(d.status));

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-wide">Privacy, Consents & Data Governance</h1>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Control social visibility, manage optional consents, export a copy of your account data, or schedule verified account deletion.
            </p>
          </div>
        </div>
        <div className="flex gap-3 text-xs">
          <Link to="/privacy" className="text-cyan-400 hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="text-cyan-400 hover:underline">Terms</Link>
          <Link to="/cookies" className="text-cyan-400 hover:underline">Cookies</Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {deletionStatus === 'PENDING' && activeDeletion && (
        <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-amber-300">Account Deletion Scheduled ({activeDeletion.deletion_code})</h3>
            <p className="text-xs text-slate-300 mt-1">
              Permanent execution is scheduled for {scheduledFor ? new Date(scheduledFor).toLocaleString() : 'end of grace period'}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCancelDeletion(activeDeletion.id)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-600 flex items-center gap-1.5"
          >
            <XCircle className="w-4 h-4 text-emerald-400" /> Cancel Deletion
          </button>
        </div>
      )}

      {/* Privacy & Consent Toggles */}
      <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" />
            <span>Visibility & Consent Controls</span>
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">Loading privacy configuration...</div>
        ) : (
          <div className="space-y-3">
            {controls.map((item) => {
              const Icon = item.icon;
              const isEnabled = !!settings[item.key];
              return (
                <div
                  key={item.key}
                  onClick={() => handleToggle(item.key)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-4 ${
                    isEnabled ? 'bg-slate-900/60 border-slate-700/80 hover:border-cyan-500/40' : 'bg-slate-950/40 border-slate-900 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`p-2 rounded-lg border ${isEnabled ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                  <div className={`w-12 h-6 rounded-full transition-colors relative flex items-center p-0.5 shrink-0 ${isEnabled ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                    <div className={`w-5 h-5 rounded-full bg-slate-950 shadow-md transition-transform ${isEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                  </div>
                </div>
              );
            })}

            <div className="pt-3 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs uppercase tracking-wider disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Privacy & Consent Preferences'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Personal Data Export */}
      <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Personal Data Access & Export (JSON)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Download your account profile, world progress, achievements, collectibles, inventory, settings, and support history. Links expire after 72 hours.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestExport}
            disabled={exporting}
            className="px-4 py-2 rounded-lg bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/30 text-xs font-semibold"
          >
            {exporting ? 'Generating...' : 'Request Data Export'}
          </button>
        </div>

        {dataRequests.length === 0 ? (
          <p className="text-xs text-slate-500">No personal data export requests created yet.</p>
        ) : (
          <div className="space-y-2">
            {dataRequests.map((req) => (
              <div key={req.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-white">{req.request_code}</span>{' '}
                  <span className="text-slate-400">({req.request_type}) &bull; {req.status}</span>
                  {req.export && (
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {req.export.file_size_bytes} bytes &bull; Expires {req.export.expires_at ? new Date(req.export.expires_at).toLocaleString() : 'N/A'} &bull; Downloads: {req.export.download_count}
                    </div>
                  )}
                </div>
                {req.export && req.export.status === 'READY' && (
                  <button
                    type="button"
                    onClick={() => handleDownloadExport(req.export.id)}
                    disabled={downloadingId === req.export.id}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-semibold"
                  >
                    {downloadingId === req.export.id ? 'Downloading...' : 'Download JSON'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Consent Ledger */}
      <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80 space-y-3">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Recorded Consent Ledger ({consents.length})</h2>
        {consents.length === 0 ? (
          <p className="text-xs text-slate-500">No explicit optional or registration consent records logged yet.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {consents.slice(0, 8).map((c) => (
              <div key={c.id} className="flex flex-wrap justify-between gap-2 p-2.5 rounded-lg bg-slate-950/50 border border-slate-900">
                <span className="text-white font-medium">{c.category}</span>
                <span className={c.granted ? 'text-emerald-400' : 'text-amber-400'}>
                  {c.granted ? 'GRANTED' : 'WITHDRAWN'} (v{c.policy_version})
                </span>
                <span className="text-slate-500">{new Date(c.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Blocked Players */}
      <div className="bg-slate-900/40 p-6 rounded-2xl border border-slate-800/80 space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <UserX className="w-4 h-4 text-rose-400" />
            <span>Blocked Players ({blockedUsers.length})</span>
          </h2>
        </div>
        {blockedUsers.length === 0 ? (
          <p className="text-xs text-slate-500">No blocked accounts.</p>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {blockedUsers.map((entry) => {
              const u = entry.blocked_user || {};
              const targetId = u.id || entry.blocked_user_id;
              return (
                <div key={entry.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="text-white font-semibold">{u.name || `User #${targetId}`}</span>
                  <button
                    type="button"
                    onClick={() => handleUnblock(targetId)}
                    disabled={unblockingId === targetId}
                    className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300"
                  >
                    {unblockingId === targetId ? 'Updating...' : 'Unblock'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Account Deletion Workflow & Progress Impact Warning */}
      <div className="bg-rose-950/20 p-6 rounded-2xl border border-rose-500/30 space-y-4">
        <div className="border-b border-rose-500/20 pb-3">
          <h2 className="text-sm font-bold text-rose-300 uppercase tracking-wider flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            <span>Account Deletion & Game Progress Handling</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {deletionImpact?.recovery_notice || 'After the 14-day grace window executes, saved progress and account identity cannot be recovered.'}
          </p>
        </div>

        {deletionImpact?.permanently_deleted && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-300">
            {Object.entries(deletionImpact.permanently_deleted).map(([k, msg]) => (
              <div key={k} className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
                <strong className="text-rose-300 uppercase">{k.replace(/_/g, ' ')}:</strong> {msg}
              </div>
            ))}
          </div>
        )}

        {!activeDeletion && (
          <form onSubmit={handleRequestDeletion} className="space-y-3 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="password"
                value={delPassword}
                onChange={(e) => setDelPassword(e.target.value)}
                placeholder="Confirm current password"
                required
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                value={delPhrase}
                onChange={(e) => setDelPhrase(e.target.value)}
                placeholder='Type "DELETE MY ACCOUNT"'
                required
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={delReason}
              onChange={(e) => setDelReason(e.target.value)}
              placeholder="Optional reason for account deletion"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
            />
            <button
              type="submit"
              disabled={deleting}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {deleting ? 'Scheduling...' : 'Schedule Account Deletion (14-Day Grace Period)'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
