import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Swords,
  ShieldAlert,
  UserX,
  CheckCircle,
  Filter,
  Search,
  RefreshCw,
  X,
  Shield
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const tableCellStyle = {
  padding: '0.8rem 0.9rem',
  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
  fontSize: '0.82rem',
  verticalAlign: 'middle'
};

const tableHeadStyle = {
  padding: '0.8rem 0.9rem',
  textAlign: 'left',
  fontSize: '0.72rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--color-text-muted)',
  background: 'rgba(8, 11, 24, 0.72)',
  borderBottom: '1px solid var(--border-subtle)'
};

const inputStyle = {
  width: '100%',
  padding: '0.55rem 0.8rem',
  background: 'rgba(8, 11, 24, 0.85)',
  border: '1px solid var(--border-subtle)',
  borderRadius: 'var(--radius-sm)',
  color: '#FFFFFF',
  fontSize: '0.82rem',
  outline: 'none',
  boxSizing: 'border-box'
};

export default function AdminSocialPage() {
  const [activeTab, setActiveTab] = useState('reports');
  const [overview, setOverview] = useState({
    total_friendships: 0,
    total_challenges: 0,
    pending_reports: 0,
    suspended_users: 0,
    total_activities: 0
  });

  const [reports, setReports] = useState([]);
  const [reportStatus, setReportStatus] = useState('all');
  const [reportCategory, setReportCategory] = useState('all');
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportNotes, setReportNotes] = useState('');
  const [reportUpdating, setReportUpdating] = useState(false);

  const [challenges, setChallenges] = useState([]);
  const [challengeSearch, setChallengeSearch] = useState('');

  const [suspendModalUser, setSuspendModalUser] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspensionActionLoading, setSuspensionActionLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchOverview = useCallback(async () => {
    try {
      const res = await api.get('/admin/social/overview');
      if (res.data?.success) {
        setOverview(res.data.data || {});
      }
    } catch {
      // Preserve existing counts if transient error
    }
  }, []);

  const fetchReports = useCallback(async () => {
    try {
      const params = {};
      if (reportStatus !== 'all') params.status = reportStatus;
      if (reportCategory !== 'all') params.category = reportCategory;

      const res = await api.get('/admin/social/reports', { params });
      if (res.data?.success) {
        setReports(res.data.data || []);
      }
    } catch {
      // Preserve existing report rows on error
    }
  }, [reportStatus, reportCategory]);

  const fetchChallenges = useCallback(async () => {
    try {
      const res = await api.get('/admin/social/challenges');
      if (res.data?.success) {
        setChallenges(res.data.data || []);
      }
    } catch {
      // Preserve existing challenge rows on error
    }
  }, []);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    await Promise.all([fetchOverview(), fetchReports(), fetchChallenges()]);
    setLoading(false);
  }, [fetchOverview, fetchReports, fetchChallenges]);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.all([fetchOverview(), fetchReports(), fetchChallenges()]);
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [fetchOverview, fetchReports, fetchChallenges]);

  const handleUpdateReport = async (status) => {
    if (!selectedReport) return;
    try {
      setReportUpdating(true);
      const res = await api.put(`/admin/social/reports/${selectedReport.id}`, {
        status,
        admin_notes: reportNotes
      });
      if (res.data?.success) {
        showToast(`Report marked as ${status}.`);
        setSelectedReport(null);
        setReportNotes('');
        fetchReports();
        fetchOverview();
      }
    } catch {
      showToast('Error updating report status.');
    } finally {
      setReportUpdating(false);
    }
  };

  const handleToggleSuspension = async (user, suspend) => {
    try {
      setSuspensionActionLoading(true);
      const res = await api.post(`/admin/social/users/${user.id}/suspend`, {
        suspend,
        reason: suspend ? suspendReason || 'Violation of player social conduct rules.' : null
      });
      if (res.data?.success) {
        showToast(suspend ? `Social access suspended for ${user.name}.` : `Social access restored for ${user.name}.`);
        setSuspendModalUser(null);
        setSuspendReason('');
        loadData();
      }
    } catch {
      showToast('Error executing social suspension.');
    } finally {
      setSuspensionActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'new':
      case 'pending':
        return <Badge variant="warning" size="sm">New</Badge>;
      case 'reviewing':
        return <Badge variant="info" size="sm">Reviewing</Badge>;
      case 'resolved':
        return <Badge variant="success" size="sm">Resolved</Badge>;
      case 'rejected':
      case 'dismissed':
        return <Badge variant="default" size="sm">Dismissed</Badge>;
      default:
        return <Badge variant="default" size="sm">{status}</Badge>;
    }
  };

  const getChallengeBadge = (status) => {
    switch (status) {
      case 'active':
        return <Badge variant="warning" size="sm">Active</Badge>;
      case 'completed':
        return <Badge variant="success" size="sm">Completed</Badge>;
      case 'expired':
        return <Badge variant="danger" size="sm">Expired</Badge>;
      case 'pending':
        return <Badge variant="info" size="sm">Pending</Badge>;
      default:
        return <Badge variant="default" size="sm">{status}</Badge>;
    }
  };

  const filteredChallenges = challenges.filter((c) => {
    if (!challengeSearch) return true;
    const q = challengeSearch.toLowerCase();
    return (
      c.title?.toLowerCase().includes(q) ||
      c.challenger?.name?.toLowerCase().includes(q) ||
      c.opponent?.name?.toLowerCase().includes(q) ||
      c.creator?.name?.toLowerCase().includes(q) ||
      c.recipient?.name?.toLowerCase().includes(q) ||
      c.challenge_type?.toLowerCase().includes(q) ||
      c.challenge_template?.toLowerCase().includes(q)
    );
  });

  const kpiItems = [
    { label: 'Friendships', value: overview.total_friendships ?? 0, color: '#00D9FF' },
    { label: 'Challenges', value: overview.total_challenges ?? 0, color: '#A78BFA' },
    { label: 'Open Reports', value: overview.pending_reports ?? 0, color: '#F5B942' },
    { label: 'Suspended', value: overview.suspended_users ?? 0, color: '#EF4444' },
    { label: 'Social Events', value: overview.total_activities ?? 0, color: '#10B981' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Toast Notification */}
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            top: '1.5rem',
            right: '1.5rem',
            zIndex: 1000,
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(12, 22, 42, 0.96)',
            border: '1px solid var(--border-cyan)',
            color: '#E0F2FE',
            fontSize: '0.8rem',
            fontWeight: 600,
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <CheckCircle size={16} color="#00D9FF" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Users size={24} color="#00D9FF" />
            <h1 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.85rem)', color: '#FFFFFF', fontWeight: 800, margin: 0 }}>
              Social &amp; Friends Moderation
            </h1>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '0.3rem 0 0 0' }}>
            Oversee friendships, player challenges, conduct reports, and social access privileges.
          </p>
        </div>

        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadData} disabled={loading}>
          Refresh Data
        </Button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem' }}>
        {kpiItems.map((item) => (
          <Card key={item.label} style={{ padding: '1rem 1.15rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {item.label}
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 900, color: item.color, marginTop: '0.35rem', lineHeight: 1.1 }}>
              {item.value}
            </div>
          </Card>
        ))}
      </div>

      {/* Main Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem', flexWrap: 'wrap' }}>
        <Button
          variant={activeTab === 'reports' ? 'cyan' : 'secondary'}
          size="sm"
          icon={ShieldAlert}
          onClick={() => setActiveTab('reports')}
        >
          Player Reports ({reports.length})
        </Button>

        <Button
          variant={activeTab === 'challenges' ? 'cyan' : 'secondary'}
          size="sm"
          icon={Swords}
          onClick={() => setActiveTab('challenges')}
        >
          Challenge Monitor ({challenges.length})
        </Button>
      </div>

      {/* TAB 1: PLAYER CONDUCT REPORTS */}
      {activeTab === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Filters Bar */}
          <Card style={{ padding: '0.85rem 1rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.6rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginRight: '0.25rem' }}>
                <Filter size={14} color="#00D9FF" />
                <span>Filter Status:</span>
              </div>
              {['all', 'new', 'reviewing', 'resolved', 'rejected'].map((st) => {
                const selected = reportStatus === st;
                return (
                  <button
                    key={st}
                    onClick={() => setReportStatus(st)}
                    style={{
                      padding: '0.35rem 0.7rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.76rem',
                      fontWeight: selected ? 700 : 500,
                      textTransform: 'capitalize',
                      background: selected ? 'rgba(0, 217, 255, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                      border: selected ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                      color: selected ? '#FFFFFF' : 'var(--color-text-secondary)',
                      cursor: 'pointer'
                    }}
                  >
                    {st}
                  </button>
                );
              })}

              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>Category:</span>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  style={{ ...inputStyle, width: 'auto', minWidth: '150px', padding: '0.38rem 0.65rem' }}
                >
                  <option value="all">All Categories</option>
                  <option value="harassment">Harassment</option>
                  <option value="cheating">Cheating / Glitch Abuse</option>
                  <option value="inappropriate_name">Inappropriate Name</option>
                  <option value="spam">Spam / Unsolicited</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Reports Table */}
          {reports.length === 0 ? (
            <Card style={{ padding: '2.5rem 1.5rem', textAlign: 'center' }}>
              <Shield size={32} color="var(--color-text-dim)" style={{ marginBottom: '0.6rem' }} />
              <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: 0 }}>
                No player reports matching selected filters.
              </p>
            </Card>
          ) : (
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr>
                      <th style={tableHeadStyle}>ID</th>
                      <th style={tableHeadStyle}>Reported Player</th>
                      <th style={tableHeadStyle}>Reporter</th>
                      <th style={tableHeadStyle}>Category</th>
                      <th style={tableHeadStyle}>Reason &amp; Description</th>
                      <th style={tableHeadStyle}>Status</th>
                      <th style={tableHeadStyle}>Date</th>
                      <th style={{ ...tableHeadStyle, textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((rep) => {
                      const reported = rep.reported_user || rep.reportedUser || {};
                      const reporter = rep.reporter || {};

                      return (
                        <tr key={rep.id}>
                          <td style={{ ...tableCellStyle, fontFamily: 'monospace', color: 'var(--color-text-dim)' }}>#{rep.id}</td>
                          <td style={{ ...tableCellStyle, fontWeight: 600, color: '#FFFFFF' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span>{reported.name || `User #${rep.reported_user_id || rep.reportedUserId}`}</span>
                              {reported.is_social_suspended && (
                                <Badge variant="danger" size="sm">Suspended</Badge>
                              )}
                            </div>
                          </td>
                          <td style={{ ...tableCellStyle, color: 'var(--color-text-muted)' }}>
                            {reporter.name || `User #${rep.reporter_id}`}
                          </td>
                          <td style={tableCellStyle}>
                            <Badge variant="default" size="sm">
                              {rep.category?.replace('_', ' ') || 'other'}
                            </Badge>
                          </td>
                          <td style={{ ...tableCellStyle, color: 'var(--color-text-secondary)', maxWidth: '280px' }} title={rep.reason}>
                            {rep.reason}
                          </td>
                          <td style={tableCellStyle}>{getStatusBadge(rep.status)}</td>
                          <td style={{ ...tableCellStyle, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                            {rep.created_at ? new Date(rep.created_at).toLocaleDateString() : '—'}
                          </td>
                          <td style={{ ...tableCellStyle, textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={() => {
                                  setSelectedReport(rep);
                                  setReportNotes(rep.admin_notes || '');
                                }}
                              >
                                Triage
                              </Button>
                              <Button
                                variant={reported.is_social_suspended ? 'success' : 'danger'}
                                size="xs"
                                onClick={() => {
                                  setSuspendModalUser(reported);
                                  setSuspendReason(reported.social_suspended_reason || '');
                                }}
                              >
                                {reported.is_social_suspended ? 'Unsuspend' : 'Suspend'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: CHALLENGES MONITOR */}
      {activeTab === 'challenges' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Card style={{ padding: '0.85rem 1rem' }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} color="var(--color-text-muted)" style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search by challenge title, challenger, or defender..."
                value={challengeSearch}
                onChange={(e) => setChallengeSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: '2.35rem' }}
              />
            </div>
          </Card>

          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr>
                    <th style={tableHeadStyle}>ID</th>
                    <th style={tableHeadStyle}>Trial &amp; Title</th>
                    <th style={tableHeadStyle}>Challenger</th>
                    <th style={tableHeadStyle}>Defender</th>
                    <th style={tableHeadStyle}>Target Metric</th>
                    <th style={tableHeadStyle}>Status</th>
                    <th style={tableHeadStyle}>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredChallenges.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ ...tableCellStyle, textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem' }}>
                        No challenges found.
                      </td>
                    </tr>
                  ) : (
                    filteredChallenges.map((ch) => (
                      <tr key={ch.id}>
                        <td style={{ ...tableCellStyle, fontFamily: 'monospace', color: 'var(--color-text-dim)' }}>#{ch.id}</td>
                        <td style={{ ...tableCellStyle, fontWeight: 600, color: '#FFFFFF' }}>
                          <div>{ch.title}</div>
                          <div style={{ fontSize: '0.72rem', color: '#00D9FF', fontFamily: 'monospace' }}>
                            {ch.challenge_type || ch.challenge_template}
                          </div>
                        </td>
                        <td style={{ ...tableCellStyle, color: 'var(--color-text-secondary)' }}>
                          {ch.challenger?.name || ch.creator?.name || `User #${ch.challenger_id || ch.creator_id}`}
                        </td>
                        <td style={{ ...tableCellStyle, color: 'var(--color-text-secondary)' }}>
                          {ch.opponent?.name || ch.recipient?.name || `User #${ch.opponent_id || ch.recipient_id}`}
                        </td>
                        <td style={{ ...tableCellStyle, fontFamily: 'monospace', color: '#F5B942' }}>
                          {ch.target_value} {ch.target_metric}
                        </td>
                        <td style={tableCellStyle}>{getChallengeBadge(ch.status)}</td>
                        <td style={{ ...tableCellStyle, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                          {ch.expires_at ? new Date(ch.expires_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* REPORT TRIAGE MODAL */}
      {selectedReport && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem'
          }}
        >
          <div
            className="glass-panel-heavy"
            style={{
              maxWidth: '520px',
              width: '100%',
              padding: '1.5rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'rgba(12, 16, 32, 0.98)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={18} color="#F5B942" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#FFFFFF', fontWeight: 700 }}>
                  Triage Report #{selectedReport.id}
                </h3>
              </div>
              <button onClick={() => setSelectedReport(null)} style={{ color: 'var(--color-text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', fontSize: '0.8rem' }}>
              <div>
                <div style={{ color: 'var(--color-text-dim)', fontSize: '0.72rem' }}>Reported Player</div>
                <strong style={{ color: '#FFFFFF' }}>{selectedReport.reported_user?.name || `ID ${selectedReport.reported_user_id}`}</strong>
              </div>
              <div>
                <div style={{ color: 'var(--color-text-dim)', fontSize: '0.72rem' }}>Filed By</div>
                <strong style={{ color: 'var(--color-text-secondary)' }}>{selectedReport.reporter?.name || `ID ${selectedReport.reporter_id}`}</strong>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem' }}>
              <div style={{ color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Reason &amp; Details</div>
              <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                {selectedReport.reason}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 600, marginBottom: '0.35rem' }}>
                Admin Resolution Notes
              </label>
              <textarea
                rows={3}
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                placeholder="Record moderation notes or action taken..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button variant="secondary" size="sm" onClick={() => handleUpdateReport('rejected')} disabled={reportUpdating}>
                Dismiss Report
              </Button>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Button variant="info" size="sm" onClick={() => handleUpdateReport('reviewing')} disabled={reportUpdating}>
                  Mark In Review
                </Button>
                <Button variant="success" size="sm" onClick={() => handleUpdateReport('resolved')} disabled={reportUpdating}>
                  Resolve Case
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUSPENSION TOGGLE MODAL */}
      {suspendModalUser && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 900,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem'
          }}
        >
          <div
            className="glass-panel-heavy"
            style={{
              maxWidth: '460px',
              width: '100%',
              padding: '1.5rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              background: 'rgba(12, 16, 32, 0.98)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <UserX size={18} color="#EF4444" />
                <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#FFFFFF', fontWeight: 700 }}>
                  {suspendModalUser.is_social_suspended ? 'Restore Social Access' : 'Suspend Social Access'}
                </h3>
              </div>
              <button onClick={() => setSuspendModalUser(null)} style={{ color: 'var(--color-text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
              {suspendModalUser.is_social_suspended
                ? `Restore social features, challenges, and friend invitations for ${suspendModalUser.name}?`
                : `Suspending ${suspendModalUser.name} disables friend requests and challenges. Single-player campaign progress remains accessible.`}
            </p>

            {!suspendModalUser.is_social_suspended && (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-muted)', fontWeight: 600, marginBottom: '0.35rem' }}>
                  Reason for Social Suspension
                </label>
                <textarea
                  rows={2}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="e.g. Repeated harassment or challenge abuse"
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <Button variant="secondary" size="sm" onClick={() => setSuspendModalUser(null)}>
                Cancel
              </Button>
              <Button
                variant={suspendModalUser.is_social_suspended ? 'success' : 'danger'}
                size="sm"
                onClick={() => handleToggleSuspension(suspendModalUser, !suspendModalUser.is_social_suspended)}
                disabled={suspensionActionLoading}
              >
                {suspensionActionLoading
                  ? 'Processing...'
                  : suspendModalUser.is_social_suspended
                    ? 'Confirm Re-instatement'
                    : 'Confirm Suspension'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
