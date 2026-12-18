import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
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

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.8rem',
  background: '#080B18',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-sm)',
  color: '#FFFFFF',
  fontSize: '0.82rem',
  outline: 'none',
  boxSizing: 'border-box'
};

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
    { key: 'allow_marketing_emails', title: 'Optional Release & Update Notices', desc: 'Opt-in to occasional expansion and live season announcements.', icon: Shield }
  ];

  const activeDeletion = deletionRequests.find((d) => ['PENDING', 'SCHEDULED'].includes(d.status));

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <Card style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
          <div style={{ padding: '0.7rem', borderRadius: 'var(--radius-sm)', background: 'rgba(0, 217, 255, 0.1)', border: '1px solid var(--border-cyan)', color: '#00D9FF' }}>
            <Shield size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Privacy &amp; Data Controls</h1>
            <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0', lineHeight: 1.5 }}>
              Control social visibility, manage optional consents, export your account data, or schedule account deletion.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.85rem', fontSize: '0.78rem' }}>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/cookies">Cookies</Link>
        </div>
      </Card>

      {error && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.14)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#FCA5A5', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {saveSuccess && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#6EE7B7', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Check size={16} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {deletionStatus === 'PENDING' && activeDeletion && (
        <Card style={{ borderColor: 'rgba(245, 185, 66, 0.45)', background: 'rgba(245, 185, 66, 0.08)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '0.95rem', color: '#F5B942' }}>Account Deletion Scheduled ({activeDeletion.deletion_code})</h3>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
              Permanent execution is scheduled for {scheduledFor ? new Date(scheduledFor).toLocaleString() : 'end of grace period'}.
            </p>
          </div>
          <Button variant="secondary" size="sm" icon={XCircle} onClick={() => handleCancelDeletion(activeDeletion.id)}>
            Cancel Deletion
          </Button>
        </Card>
      )}

      {/* Privacy & Consent Toggles */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Lock size={16} color="#00D9FF" />
            <span>Visibility &amp; Consent Controls</span>
          </h2>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>Loading privacy configuration...</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {controls.map((item) => {
              const Icon = item.icon;
              const isEnabled = !!settings[item.key];
              return (
                <div
                  key={item.key}
                  onClick={() => handleToggle(item.key)}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${isEnabled ? 'var(--border-cyan)' : 'var(--border-subtle)'}`,
                    background: isEnabled ? 'rgba(22, 30, 53, 0.7)' : 'rgba(8, 11, 24, 0.55)',
                    opacity: isEnabled ? 1 : 0.78,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', background: isEnabled ? 'rgba(0, 217, 255, 0.1)' : 'rgba(255, 255, 255, 0.04)', border: `1px solid ${isEnabled ? 'var(--border-cyan)' : 'var(--border-subtle)'}`, color: isEnabled ? '#00D9FF' : 'var(--color-text-dim)' }}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600, color: '#FFFFFF' }}>{item.title}</h4>
                      <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{item.desc}</p>
                    </div>
                  </div>
                  <div
                    style={{
                      width: '46px',
                      height: '24px',
                      borderRadius: '9999px',
                      background: isEnabled ? '#00D9FF' : '#1E293B',
                      padding: '2px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isEnabled ? 'flex-end' : 'flex-start',
                      flexShrink: 0
                    }}
                  >
                    <div style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#080B18' }} />
                  </div>
                </div>
              );
            })}

            <div style={{ paddingTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="cyan" size="sm" icon={Check} onClick={handleSaveSettings} disabled={saving}>
                {saving ? 'Saving...' : 'Save Privacy & Consent Preferences'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Personal Data Export */}
      <Card style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.85rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Download size={16} color="#00D9FF" />
              <span>Personal Data Access &amp; Export (JSON)</span>
            </h2>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              Download your profile, world progress, achievements, collectibles, inventory, settings, and support history. Links expire after 72 hours.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleRequestExport} disabled={exporting}>
            {exporting ? 'Generating...' : 'Request Data Export'}
          </Button>
        </div>

        {dataRequests.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>No personal data export requests created yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {dataRequests.map((req) => (
              <div key={req.id} style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: '#080B18', border: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.8rem' }}>
                <div>
                  <strong style={{ color: '#FFFFFF' }}>{req.request_code}</strong>{' '}
                  <span style={{ color: 'var(--color-text-muted)' }}>({req.request_type}) • {req.status}</span>
                  {req.export && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-dim)', marginTop: '0.2rem' }}>
                      {req.export.file_size_bytes} bytes • Expires {req.export.expires_at ? new Date(req.export.expires_at).toLocaleString() : 'N/A'} • Downloads: {req.export.download_count}
                    </div>
                  )}
                </div>
                {req.export && req.export.status === 'READY' && (
                  <Button variant="success" size="xs" onClick={() => handleDownloadExport(req.export.id)} disabled={downloadingId === req.export.id}>
                    {downloadingId === req.export.id ? 'Downloading...' : 'Download JSON'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Consent Ledger */}
      <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Recorded Consent Ledger ({consents.length})
        </h2>
        {consents.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>No explicit optional or registration consent records logged yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.8rem' }}>
            {consents.slice(0, 8).map((c) => (
              <div key={c.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)', background: '#080B18', border: '1px solid var(--border-subtle)' }}>
                <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{c.category}</span>
                <Badge variant={c.granted ? 'success' : 'warning'} size="sm">
                  {c.granted ? 'GRANTED' : 'WITHDRAWN'} (v{c.policy_version})
                </Badge>
                <span style={{ color: 'var(--color-text-dim)' }}>{new Date(c.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Blocked Players */}
      <Card style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.65rem' }}>
          <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <UserX size={16} color="#EF4444" />
            <span>Blocked Players ({blockedUsers.length})</span>
          </h2>
        </div>
        {blockedUsers.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--color-text-dim)' }}>No blocked accounts.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {blockedUsers.map((entry) => {
              const u = entry.blocked_user || {};
              const targetId = u.id || entry.blocked_user_id;
              return (
                <div key={entry.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.55rem 0', borderBottom: '1px solid rgba(255, 255, 255, 0.06)', fontSize: '0.82rem' }}>
                  <span style={{ color: '#FFFFFF', fontWeight: 600 }}>{u.name || `User #${targetId}`}</span>
                  <Button variant="secondary" size="xs" onClick={() => handleUnblock(targetId)} disabled={unblockingId === targetId}>
                    {unblockingId === targetId ? 'Updating...' : 'Unblock'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Account Deletion Workflow */}
      <Card style={{ borderColor: 'rgba(239, 68, 68, 0.35)', background: 'rgba(127, 29, 29, 0.14)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ borderBottom: '1px solid rgba(239, 68, 68, 0.25)', paddingBottom: '0.75rem' }}>
          <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#FCA5A5', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Trash2 size={16} />
            <span>Account Deletion &amp; Game Progress Handling</span>
          </h2>
          <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
            {deletionImpact?.recovery_notice || 'After the 14-day grace window executes, saved progress and account identity cannot be recovered.'}
          </p>
        </div>

        {deletionImpact?.permanently_deleted && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.55rem', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
            {Object.entries(deletionImpact.permanently_deleted).map(([k, msg]) => (
              <div key={k} style={{ padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-sm)', background: '#080B18', border: '1px solid var(--border-subtle)' }}>
                <strong style={{ color: '#FCA5A5', textTransform: 'uppercase' }}>{k.replace(/_/g, ' ')}:</strong> {msg}
              </div>
            ))}
          </div>
        )}

        {!activeDeletion && (
          <form onSubmit={handleRequestDeletion} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
              <input
                type="password"
                value={delPassword}
                onChange={(e) => setDelPassword(e.target.value)}
                placeholder="Confirm current password"
                required
                style={inputStyle}
              />
              <input
                type="text"
                value={delPhrase}
                onChange={(e) => setDelPhrase(e.target.value)}
                placeholder='Type "DELETE MY ACCOUNT"'
                required
                style={inputStyle}
              />
            </div>
            <input
              type="text"
              value={delReason}
              onChange={(e) => setDelReason(e.target.value)}
              placeholder="Optional reason for account deletion"
              style={inputStyle}
            />
            <div>
              <Button type="submit" variant="danger" size="sm" disabled={deleting}>
                {deleting ? 'Scheduling...' : 'Schedule Account Deletion (14-Day Grace Period)'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
