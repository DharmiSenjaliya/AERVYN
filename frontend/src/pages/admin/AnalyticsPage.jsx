import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Users,
  Globe,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  Download,
  RefreshCw,
  ShieldAlert,
  GitBranch,
  Swords,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useAudio } from '../../context/AudioContext';
import api from '../../services/api';

const SECTIONS = [
  { id: 'overview', label: 'Overview & Health', icon: BarChart3 },
  { id: 'retention', label: 'Retention & Cohorts', icon: RotateCcw },
  { id: 'funnel', label: 'Funnel & Worlds', icon: Globe },
  { id: 'gameplay', label: 'Missions, Boss & Secrets', icon: Swords },
  { id: 'players', label: 'Segments & Engagement', icon: Users },
  { id: 'liveops', label: 'Live Ops & Social', icon: Sparkles },
  { id: 'errors', label: 'Errors & Save Health', icon: ShieldAlert },
  { id: 'releases', label: 'Releases & Alerts', icon: GitBranch },
];

const RANGES = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom' },
];

export default function AnalyticsPage() {
  const { playClick } = useAudio();
  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeSection, setActiveSection] = useState('overview');
  const [cohortPeriod, setCohortPeriod] = useState('daily');
  const [cohortBy, setCohortBy] = useState('registration');

  const [overviewData, setOverviewData] = useState(null);
  const [sectionData, setSectionData] = useState({});
  const [loading, setLoading] = useState(true);
  const [sectionLoading, setSectionLoading] = useState(false);
  const [exportType, setExportType] = useState('events');
  const [msg, setMsg] = useState(null);

  const buildRangeParams = useCallback((refresh = false) => {
    const params = { range };
    if (range === 'custom' && startDate && endDate) {
      params.start_date = startDate;
      params.end_date = endDate;
    }
    if (refresh) params.refresh = 1;
    return params;
  }, [range, startDate, endDate]);

  const fetchOverview = useCallback(async (refresh = false) => {
    if (range === 'custom' && (!startDate || !endDate)) return;
    await Promise.resolve();
    try {
      setLoading(true);
      const res = await api.get('/admin/analytics', { params: buildRangeParams(refresh) });
      if (res.data?.success) {
        setOverviewData(res.data);
      }
    } catch {
      setMsg({ type: 'error', text: 'Unable to load analytics window.' });
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, buildRangeParams]);

  const fetchSection = useCallback(async (secId, refresh = false) => {
    if (secId === 'overview') return;
    if (range === 'custom' && (!startDate || !endDate)) return;

    // Combine releases & alerts nicely under the 'releases' tab
    const apiSections = secId === 'releases' ? ['releases', 'alerts'] : [secId];
    await Promise.resolve();
    setSectionLoading(true);
    try {
      const results = await Promise.all(
        apiSections.map((s) =>
          api.get(`/admin/analytics/section/${s}`, {
            params: { ...buildRangeParams(refresh), period: cohortPeriod, cohort_by: cohortBy },
          })
        )
      );
      setSectionData((prev) => {
        const next = { ...prev };
        results.forEach((res, idx) => {
          if (res.data?.success) {
            next[apiSections[idx]] = {
              freshness: res.data.data_freshness,
              cached_at_utc: res.data.cached_at_utc,
              data: res.data.data,
            };
          }
        });
        return next;
      });
    } catch {
      // Preserve last loaded section data on transient fetch error
    } finally {
      setSectionLoading(false);
    }
  }, [range, startDate, endDate, cohortPeriod, cohortBy, buildRangeParams]);

  useEffect(() => {
    let active = true;
    const loadOverview = async () => {
      if (range === 'custom' && (!startDate || !endDate)) return;
      try {
        const res = await api.get('/admin/analytics', { params: buildRangeParams(false) });
        if (active && res.data?.success) {
          setOverviewData(res.data);
        }
      } catch {
        if (active) setMsg({ type: 'error', text: 'Unable to load analytics window.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOverview();
    return () => {
      active = false;
    };
  }, [range, startDate, endDate, buildRangeParams]);

  useEffect(() => {
    if (activeSection === 'overview') return undefined;
    if (range === 'custom' && (!startDate || !endDate)) return undefined;
    let active = true;
    const apiSections = activeSection === 'releases' ? ['releases', 'alerts'] : [activeSection];
    const loadSection = async () => {
      try {
        const results = await Promise.all(
          apiSections.map((s) =>
            api.get(`/admin/analytics/section/${s}`, {
              params: { ...buildRangeParams(false), period: cohortPeriod, cohort_by: cohortBy },
            })
          )
        );
        if (!active) return;
        setSectionData((prev) => {
          const next = { ...prev };
          results.forEach((res, idx) => {
            if (res.data?.success) {
              next[apiSections[idx]] = {
                freshness: res.data.data_freshness,
                cached_at_utc: res.data.cached_at_utc,
                data: res.data.data,
              };
            }
          });
          return next;
        });
      } catch {
        // Keep existing section snapshot if refresh fails
      } finally {
        if (active) setSectionLoading(false);
      }
    };
    loadSection();
    return () => {
      active = false;
    };
  }, [activeSection, range, startDate, endDate, cohortPeriod, cohortBy, buildRangeParams]);

  const handleExport = async (format) => {
    playClick();
    try {
      const res = await api.get('/admin/analytics/export', {
        params: { ...buildRangeParams(false), format, type: exportType },
        responseType: format === 'csv' ? 'blob' : 'json',
      });
      const blob =
        format === 'csv'
          ? res.data
          : new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aervyn-analytics-${exportType}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg({ type: 'success', text: `Exported sanitized ${exportType.toUpperCase()} (${format.toUpperCase()})` });
    } catch {
      setMsg({ type: 'error', text: 'Export failed or rate-limited.' });
    }
  };

  const handleToggleResolveError = async (id) => {
    playClick();
    try {
      await api.post(`/admin/analytics/errors/${id}/resolve`);
      fetchSection('errors', true);
    } catch {
      setMsg({ type: 'error', text: 'Unable to update error status.' });
    }
  };

  const handleAckAlert = async (id) => {
    playClick();
    try {
      await api.post(`/admin/analytics/alerts/${id}/acknowledge`);
      fetchSection('releases', true);
    } catch {
      setMsg({ type: 'error', text: 'Unable to acknowledge alert.' });
    }
  };

  const summary = overviewData?.summary || {};
  const activePlayers = overviewData?.active_players || {};
  const technical = overviewData?.technical || {};
  const worldPopularity = overviewData?.world_popularity || [];
  const endings = overviewData?.endings || { ending_a: 0, ending_b: 0, ending_a_rate: 0, ending_b_rate: 0, total: 0 };
  const dropoffs = overviewData?.dropoffs || [];
  const inputDevices = overviewData?.input_devices || {};
  const hasSufficientData = overviewData?.has_sufficient_data ?? true;

  const retentionSec = sectionData.retention?.data;
  const funnelSec = sectionData.funnel?.data;
  const gameplaySec = sectionData.gameplay?.data;
  const playersSec = sectionData.players?.data;
  const liveOpsSec = sectionData.liveops?.data;
  const errorsSec = sectionData.errors?.data;
  const releasesSec = sectionData.releases?.data;
  const alertsSec = sectionData.alerts?.data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '100%' }}>
      {/* Header + Freshness + Exports */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.85rem)', color: '#FFFFFF', fontWeight: 800, margin: 0 }}>
              Product Intelligence &amp; Analytics
            </h1>
            <Badge variant={overviewData?.data_freshness === 'live' ? 'success' : 'cyan'} size="sm">
              {String(overviewData?.data_freshness || 'loading').toUpperCase()}
            </Badge>
            <Badge variant="purple" size="sm">UTC Synchronized</Badge>
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
            Evidence-based metrics derived strictly from recorded database activity. Insufficient cohorts display transparently without fabrication.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Export Dataset Type"
            value={exportType}
            onChange={(e) => setExportType(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.78rem' }}
          >
            <option value="events">Event Stream</option>
            <option value="live_ops">Live Ops Standings</option>
            <option value="errors">Application Errors</option>
            <option value="segments">Player Segments</option>
          </select>
          <Button variant="secondary" size="xs" icon={Download} onClick={() => handleExport('csv')}>CSV</Button>
          <Button variant="secondary" size="xs" icon={Download} onClick={() => handleExport('json')}>JSON</Button>
          <Button
            variant="cyan"
            size="xs"
            icon={RefreshCw}
            onClick={() => {
              playClick();
              fetchOverview(true);
              if (activeSection !== 'overview') fetchSection(activeSection, true);
            }}
          >
            Live Refresh
          </Button>
        </div>
      </div>

      {/* Date Range Filters */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => { playClick(); setRange(r.id); }}
            style={{
              padding: '0.42rem 0.85rem',
              borderRadius: '6px',
              border: range === r.id ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
              background: range === r.id ? 'rgba(0, 217, 255, 0.15)' : 'rgba(255,255,255,0.03)',
              color: range === r.id ? '#FFFFFF' : 'var(--color-text-secondary)',
              fontSize: '0.78rem',
              fontWeight: range === r.id ? 700 : 500,
              cursor: 'pointer',
            }}
          >
            {r.label}
          </button>
        ))}

        {range === 'custom' && (
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '0.35rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.78rem' }} />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: '0.35rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.78rem' }} />
          </div>
        )}
      </div>

      {/* Lazy-Loaded Section Navigation */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              onClick={() => { playClick(); setActiveSection(sec.id); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.48rem 0.85rem',
                borderRadius: '6px',
                border: active ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                background: active ? 'rgba(0, 217, 255, 0.14)' : 'rgba(255,255,255,0.025)',
                color: active ? '#FFFFFF' : 'var(--color-text-secondary)',
                fontSize: '0.79rem',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} /> {sec.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div style={{ padding: '0.7rem 1rem', borderRadius: '6px', background: msg.type === 'success' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)', border: `1px solid ${msg.type === 'success' ? '#10B981' : '#EF4444'}`, color: '#FFFFFF', fontSize: '0.82rem' }}>
          {msg.text}
        </div>
      )}

      {/* Honest Data Volume Disclosure */}
      {!hasSufficientData && !loading && (
        <div style={{ padding: '0.85rem 1.1rem', borderRadius: '8px', background: 'rgba(245, 185, 66, 0.08)', border: '1px solid rgba(245, 185, 66, 0.25)', display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.82rem', color: '#F5B942' }}>
          <AlertTriangle size={17} />
          <span>
            <strong>Small Sample Notice:</strong> Fewer than 5 registered players or 3 recorded sessions exist right now. All figures reflect live database counts.
          </span>
        </div>
      )}

      {/* SECTION 1: OVERVIEW & PRODUCT HEALTH */}
      {activeSection === 'overview' && (
        loading && !overviewData ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading live analytics summary...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem' }}>
              {[
                { label: 'DAU (Today UTC)', val: summary.dau ?? 0, note: 'Meaningful active' },
                { label: 'WAU (7d)', val: summary.wau ?? 0, note: 'Weekly active' },
                { label: 'MAU (30d)', val: summary.mau ?? 0, note: `Registered: ${summary.total_players ?? 0}` },
                { label: 'Avg Session Duration', val: `${summary.avg_session_duration_mins ?? 0} min`, note: `${summary.total_sessions ?? 0} sessions` },
                { label: 'Campaign Completion', val: `${summary.campaign_completion_rate ?? 0}%`, note: `${summary.completed_campaigns ?? 0} finished` },
                { label: 'Achievements Unlocked', val: summary.achievement_unlocks ?? 0, note: 'Total claims' },
              ].map((k, i) => (
                <Card key={i} style={{ padding: '1rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{k.label}</div>
                  <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#FFFFFF', margin: '0.2rem 0' }}>{k.val}</div>
                  <div style={{ fontSize: '0.72rem', color: '#00D9FF' }}>{k.note}</div>
                </Card>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.1rem' }}>
              <Card title="World Popularity" subtitle="Sessions & completions per epoch">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {worldPopularity.map((w) => (
                    <div key={w.world_id} style={{ padding: '0.55rem 0.7rem', borderRadius: '6px', background: 'rgba(255,255,255,0.025)', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <div>
                        <strong style={{ color: '#FFFFFF' }}>{w.title}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{w.players} players &bull; {w.sessions} sessions</div>
                      </div>
                      <Badge variant="success" size="sm">{w.completions} cleared</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              <Card title="Dual Endings & Save Health" subtitle={`Cached at: ${overviewData?.cached_at_utc ? new Date(overviewData.cached_at_utc).toLocaleTimeString() : 'now'}`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Ending A: Restoring the Timeline</span>
                    <strong style={{ color: '#00D9FF' }}>{endings.ending_a} ({endings.ending_a_rate}%)</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Ending B: The New Timeline</span>
                    <strong style={{ color: '#A855F7' }}>{endings.ending_b} ({endings.ending_b_rate}%)</strong>
                  </div>
                  <hr style={{ borderColor: 'rgba(255,255,255,0.07)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Saves Created / Failed / Conflicts</span>
                    <strong style={{ color: '#FFFFFF' }}>{technical.save_created ?? 0} / {technical.save_failed ?? 0} / {technical.save_conflict ?? 0}</strong>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                    {activePlayers.activity_definition}
                  </div>
                </div>
              </Card>

              <Card title="Mission Friction Points" subtitle="Steps where uncompleted progress pauses">
                {dropoffs.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.82rem' }}>No stalled missions recorded.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {dropoffs.map((d, idx) => (
                      <div key={idx} style={{ padding: '0.55rem 0.7rem', borderRadius: '6px', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', fontSize: '0.8rem' }}>
                        <strong style={{ color: '#FFFFFF' }}>{d.world_title} — {d.mission_title}</strong>
                        <div style={{ fontSize: '0.73rem', color: '#fca5a5' }}>{d.players_at_step} player(s) at Step {d.step_number}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Input Devices & Controller Telemetry" subtitle="Privacy-safe aggregated session input modes (no fingerprinting)">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Keyboard &amp; Mouse Sessions</span>
                    <strong style={{ color: '#00D9FF' }}>{inputDevices.keyboard_mouse ?? 0}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Controller / Gamepad Sessions</span>
                    <strong style={{ color: '#10B981' }}>{inputDevices.gamepad ?? 0}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Mobile Touchscreen Sessions</span>
                    <strong style={{ color: '#A855F7' }}>{inputDevices.touchscreen ?? 0}</strong>
                  </div>
                  <hr style={{ borderColor: 'rgba(255,255,255,0.07)' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Controller Connect / Failure Events</span>
                    <strong style={{ color: '#FFFFFF' }}>{inputDevices.controller_connected ?? 0} / {inputDevices.controller_failures ?? 0}</strong>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    Layouts: Xbox {inputDevices.layouts?.xbox ?? 0} &bull; PlayStation {inputDevices.layouts?.playstation ?? 0} &bull; Nintendo {inputDevices.layouts?.nintendo ?? 0} &bull; Generic {inputDevices.layouts?.generic ?? 0}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )
      )}

      {/* SECTION 2: RETENTION & COHORTS */}
      {activeSection === 'retention' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select value={cohortPeriod} onChange={(e) => setCohortPeriod(e.target.value)} style={{ padding: '0.45rem 0.75rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.8rem' }}>
              <option value="daily">Daily Cohorts</option>
              <option value="weekly">Weekly Cohorts</option>
              <option value="monthly">Monthly Cohorts</option>
            </select>
            <select value={cohortBy} onChange={(e) => setCohortBy(e.target.value)} style={{ padding: '0.45rem 0.75rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.8rem' }}>
              <option value="registration">By Registration Date</option>
              <option value="first_gameplay">By First Gameplay Date</option>
              <option value="first_world_completion">By First World Completion</option>
              <option value="live_ops">By First Live Ops Participation</option>
            </select>
          </div>

          {sectionLoading || !retentionSec ? (
            <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Computing real retention cohorts...</Card>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem' }}>
                <Card style={{ padding: '1rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>D1 RETENTION</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#00D9FF' }}>
                    {typeof retentionSec.cohorts?.summary?.d1 === 'number' ? `${retentionSec.cohorts.summary.d1}%` : retentionSec.cohorts?.summary?.d1}
                  </div>
                </Card>
                <Card style={{ padding: '1rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>D7 RETENTION</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#A855F7' }}>
                    {typeof retentionSec.cohorts?.summary?.d7 === 'number' ? `${retentionSec.cohorts.summary.d7}%` : retentionSec.cohorts?.summary?.d7}
                  </div>
                </Card>
                <Card style={{ padding: '1rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>D30 RETENTION</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#F5B942' }}>
                    {typeof retentionSec.cohorts?.summary?.d30 === 'number' ? `${retentionSec.cohorts.summary.d30}%` : retentionSec.cohorts?.summary?.d30}
                  </div>
                </Card>
              </div>

              <Card title="Cohort Retention Breakdown" subtitle="Shows Insufficient data whenever cohort age or samples are too new">
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem' }}>Cohort Date</th>
                        <th style={{ padding: '0.6rem' }}>Acquired</th>
                        <th style={{ padding: '0.6rem' }}>D1</th>
                        <th style={{ padding: '0.6rem' }}>D7</th>
                        <th style={{ padding: '0.6rem' }}>D30</th>
                        <th style={{ padding: '0.6rem' }}>Avg Sessions</th>
                        <th style={{ padding: '0.6rem' }}>Avg Mins</th>
                        <th style={{ padding: '0.6rem' }}>World Clear %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(retentionSec.cohorts?.cohorts || []).map((c) => (
                        <tr key={c.cohort_date} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                          <td style={{ padding: '0.6rem', color: '#FFFFFF', fontWeight: 700 }}>{c.cohort_date}</td>
                          <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{c.players_acquired}</td>
                          <td style={{ padding: '0.6rem', color: '#00D9FF' }}>{typeof c.d1_retention_percent === 'number' ? `${c.d1_retention_percent}%` : c.d1_retention_percent}</td>
                          <td style={{ padding: '0.6rem', color: '#A855F7' }}>{typeof c.d7_retention_percent === 'number' ? `${c.d7_retention_percent}%` : c.d7_retention_percent}</td>
                          <td style={{ padding: '0.6rem', color: '#F5B942' }}>{typeof c.d30_retention_percent === 'number' ? `${c.d30_retention_percent}%` : c.d30_retention_percent}</td>
                          <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{c.avg_sessions}</td>
                          <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{c.avg_playtime_mins}m</td>
                          <td style={{ padding: '0.6rem', color: '#10B981' }}>{c.world_completion_percent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* SECTION 3: FUNNEL & WORLDS */}
      {activeSection === 'funnel' && (
        sectionLoading || !funnelSec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Computing player & world funnels...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <Card title="Player Progression Funnel" subtitle="Real milestone conversion & drop-off across campaign stages">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(funnelSec.player_funnel || []).map((st) => (
                  <div key={st.stage} style={{ padding: '0.65rem 0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <strong style={{ color: '#FFFFFF', fontSize: '0.86rem' }}>{st.stage}</strong>
                    <div style={{ display: 'flex', gap: '0.9rem', fontSize: '0.78rem' }}>
                      <span style={{ color: '#00D9FF' }}>{st.count} players</span>
                      <span style={{ color: '#10B981' }}>{st.step_conversion_percent}% step</span>
                      <span style={{ color: '#fca5a5' }}>{st.dropoff_percent}% drop-off</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card
              title="World Performance Comparison"
              subtitle={funnelSec.world_performance?.highest_dropoff_world
                ? `Highest Drop-off World: ${funnelSec.world_performance.highest_dropoff_world.title} (${funnelSec.world_performance.highest_dropoff_world.dropoff_rate_percent}%)`
                : 'No world activity yet'}
            >
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>World</th>
                      <th style={{ padding: '0.6rem' }}>Players</th>
                      <th style={{ padding: '0.6rem' }}>Completions</th>
                      <th style={{ padding: '0.6rem' }}>Rate %</th>
                      <th style={{ padding: '0.6rem' }}>Avg Mins</th>
                      <th style={{ padding: '0.6rem' }}>Collectibles</th>
                      <th style={{ padding: '0.6rem' }}>Secrets</th>
                      <th style={{ padding: '0.6rem' }}>Side Quests</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(funnelSec.world_performance?.worlds || []).map((w) => (
                      <tr key={w.world_id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF', fontWeight: 700 }}>{w.title}</td>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{w.players_entered}</td>
                        <td style={{ padding: '0.6rem', color: '#10B981' }}>{w.completions}</td>
                        <td style={{ padding: '0.6rem', color: '#00D9FF' }}>{w.completion_rate_percent}%</td>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{w.avg_playtime_mins}m</td>
                        <td style={{ padding: '0.6rem', color: '#F5B942' }}>{w.collectibles_found}</td>
                        <td style={{ padding: '0.6rem', color: '#A855F7' }}>{w.secrets_discovered}</td>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{w.side_missions_completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )
      )}

      {/* SECTION 4: MISSIONS, CHRONARCH BOSS, PUZZLES, COLLECTIBLES & SECRETS */}
      {activeSection === 'gameplay' && (
        sectionLoading || !gameplaySec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading missions, boss & collectible telemetry...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              <Card title="THE CHRONARCH — Final Boss Analytics" subtitle="Phase progression & defeat ratio">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem' }}>
                  <div>Started: <strong style={{ color: '#FFFFFF' }}>{gameplaySec.chronarch_boss?.boss_started ?? 0}</strong></div>
                  <div>Phases 1 / 2 / 3 Reached: <strong style={{ color: '#00D9FF' }}>{gameplaySec.chronarch_boss?.phase_1_reached ?? 0} / {gameplaySec.chronarch_boss?.phase_2_reached ?? 0} / {gameplaySec.chronarch_boss?.phase_3_reached ?? 0}</strong></div>
                  <div>Defeated / Deaths / Retries: <strong style={{ color: '#10B981' }}>{gameplaySec.chronarch_boss?.boss_defeated ?? 0}</strong> / <strong style={{ color: '#ef4444' }}>{gameplaySec.chronarch_boss?.player_deaths ?? 0}</strong> / <strong>{gameplaySec.chronarch_boss?.retries ?? 0}</strong></div>
                  <div>Defeat Rate: <strong style={{ color: '#F5B942' }}>{gameplaySec.chronarch_boss?.defeat_rate_percent ?? 0}%</strong></div>
                </div>
              </Card>

              <Card title="Puzzle & Combat Totals" subtitle="Evidence-only difficulty indicators">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', fontSize: '0.82rem' }}>
                  <div>Puzzles Started / Solved / Failed: <strong style={{ color: '#FFFFFF' }}>{gameplaySec.puzzles?.started ?? 0} / {gameplaySec.puzzles?.solved ?? 0} / {gameplaySec.puzzles?.failed ?? 0}</strong></div>
                  <div>Puzzle Solve Rate: <strong style={{ color: '#00D9FF' }}>{gameplaySec.puzzles?.solve_rate_percent ?? 0}%</strong> {gameplaySec.puzzles?.flagged_for_review && <Badge variant="danger" size="sm">Review Flag</Badge>}</div>
                  <div>Combat Enemies Defeated / Deaths: <strong style={{ color: '#FFFFFF' }}>{gameplaySec.combat?.enemies_defeated ?? 0} / {gameplaySec.combat?.player_deaths ?? 0}</strong></div>
                </div>
              </Card>
            </div>

            <Card title="Achievements & Collectible Discovery">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
                {(gameplaySec.collectible_categories || []).map((c) => (
                  <div key={c.category} style={{ padding: '0.7rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', fontSize: '0.8rem' }}>
                    <strong style={{ color: '#FFFFFF' }}>{String(c.category).replace(/_/g, ' ').toUpperCase()}</strong>
                    <div style={{ color: '#00D9FF', marginTop: '0.2rem' }}>{c.times_discovered} discovered ({c.discovery_rate_percent}%)</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )
      )}

      {/* SECTION 5: PLAYER SEGMENTS & ENGAGEMENT */}
      {activeSection === 'players' && (
        sectionLoading || !playersSec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Computing behavioral segments...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <Card title="Campaign Progression Distribution" subtitle={playersSec.engagement_formula}>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                {(playersSec.distribution || []).map((d) => (
                  <div key={d.stage} style={{ flex: '1 1 140px', padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>{d.stage}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#00D9FF' }}>{d.percent}%</div>
                    <div style={{ fontSize: '0.72rem', color: '#FFFFFF' }}>{d.players} player(s)</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Player Behavior Segments & Health Indicators">
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem' }}>Player</th>
                      <th style={{ padding: '0.55rem' }}>Health</th>
                      <th style={{ padding: '0.55rem' }}>Engagement</th>
                      <th style={{ padding: '0.55rem' }}>Segments</th>
                      <th style={{ padding: '0.55rem' }}>Activity Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(playersSec.segments || []).slice(0, 30).map((s) => (
                      <tr key={s.player_ref} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.55rem', color: '#FFFFFF', fontWeight: 700 }}>{s.display_name} (Lvl {s.level})</td>
                        <td style={{ padding: '0.55rem' }}><Badge variant={s.health_indicator === 'Dormant' ? 'warning' : 'success'} size="sm">{s.health_indicator}</Badge></td>
                        <td style={{ padding: '0.55rem', color: '#00D9FF', fontWeight: 700 }}>{s.engagement_score}/100</td>
                        <td style={{ padding: '0.55rem', color: 'var(--color-text-secondary)' }}>{(s.segments || []).join(', ')}</td>
                        <td style={{ padding: '0.55rem', color: 'var(--color-text-muted)' }}>{s.inactivity_signal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )
      )}

      {/* SECTION 6: LIVE OPS & SOCIAL */}
      {activeSection === 'liveops' && (
        sectionLoading || !liveOpsSec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading Live Ops & Social intelligence...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem' }}>
              {[
                { label: 'Event Participants', val: liveOpsSec.live_ops?.participants_total ?? 0 },
                { label: 'Challenges Completed', val: liveOpsSec.live_ops?.challenges_completed ?? 0 },
                { label: 'Shop Purchases', val: liveOpsSec.live_ops?.shop_purchases ?? 0 },
                { label: 'Tokens Earned / Spent', val: `${liveOpsSec.live_ops?.tokens_earned ?? 0} / ${liveOpsSec.live_ops?.tokens_spent ?? 0}` },
                { label: 'Friendships Accepted', val: liveOpsSec.social?.accepted_friendships ?? 0 },
                { label: 'Social Challenges', val: liveOpsSec.social?.challenges_total ?? 0 },
              ].map((k, i) => (
                <Card key={i} style={{ padding: '0.95rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{k.label}</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#FFFFFF', marginTop: '0.2rem' }}>{k.val}</div>
                </Card>
              ))}
            </div>

            <Card title="Seasonal Event Retention">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {(liveOpsSec.live_ops?.seasonal_retention || []).map((sr) => (
                  <div key={sr.event_id} style={{ padding: '0.7rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
                    <strong style={{ color: '#FFFFFF' }}>{sr.name} ({sr.type})</strong>
                    <span style={{ color: '#00D9FF' }}>
                      Eligible: {sr.eligible_players} &bull; Joined: {sr.participating_players} &bull; Returning: {sr.returning_players_during_event} &bull; Retention: {typeof sr.event_retention_percent === 'number' ? `${sr.event_retention_percent}%` : sr.event_retention_percent}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )
      )}

      {/* SECTION 7: ERRORS & SAVE HEALTH */}
      {activeSection === 'errors' && (
        sectionLoading || !errorsSec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading structured error analytics...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
              {[
                { title: 'Today', data: errorsSec.windows?.today },
                { title: '7 Days', data: errorsSec.windows?.['7_days'] },
                { title: '30 Days', data: errorsSec.windows?.['30_days'] },
              ].map((w) => (
                <Card key={w.title} style={{ padding: '1rem' }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{w.title} Errors</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: (w.data?.unresolved_errors ?? 0) > 0 ? '#ef4444' : '#10B981', margin: '0.2rem 0' }}>
                    {w.data?.total_errors ?? 0} total ({w.data?.unresolved_errors ?? 0} open)
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                    Unique Types: {w.data?.unique_error_types ?? 0} &bull; Affected Players: {w.data?.affected_players ?? 0}
                  </div>
                </Card>
              ))}
            </div>

            <Card title="Recent Sanitized Error Logs" subtitle="Zero stack traces or credentials stored">
              {(errorsSec.recent_errors || []).length === 0 ? (
                <div style={{ color: '#10B981', fontSize: '0.84rem' }}>Zero application errors recorded.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {errorsSec.recent_errors.map((err) => (
                    <div key={err.id} style={{ padding: '0.65rem 0.8rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
                      <div>
                        <Badge variant={err.is_resolved ? 'success' : 'danger'} size="sm" style={{ marginRight: '0.45rem' }}>{err.error_type}</Badge>
                        <strong style={{ color: '#FFFFFF' }}>{err.message_summary}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                          v{err.app_version || '1.1.2'} &bull; {err.browser_category}/{err.platform_category} &bull; {err.endpoint || err.component || 'runtime'}
                        </div>
                      </div>
                      <Button variant="secondary" size="xs" onClick={() => handleToggleResolveError(err.id)}>
                        {err.is_resolved ? 'Reopen' : 'Mark Resolved'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )
      )}

      {/* SECTION 8: RELEASE VERSIONS, ALERTS & ADVISORY ANOMALIES */}
      {activeSection === 'releases' && (
        sectionLoading || !releasesSec ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Comparing release telemetry...</Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <Card title="Release Version Telemetry Comparison" subtitle={`Active Backend Build: v${releasesSec.current_backend_version}`}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem' }}>Version</th>
                      <th style={{ padding: '0.6rem' }}>Events</th>
                      <th style={{ padding: '0.6rem' }}>Sessions</th>
                      <th style={{ padding: '0.6rem' }}>Saves OK</th>
                      <th style={{ padding: '0.6rem' }}>Save Fails</th>
                      <th style={{ padding: '0.6rem' }}>Worlds Clear</th>
                      <th style={{ padding: '0.6rem' }}>Errors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(releasesSec.releases || []).map((rel) => (
                      <tr key={rel.version} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <td style={{ padding: '0.6rem', color: '#00D9FF', fontWeight: 700 }}>v{rel.version}</td>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{rel.total_events}</td>
                        <td style={{ padding: '0.6rem', color: '#FFFFFF' }}>{rel.sessions_started}</td>
                        <td style={{ padding: '0.6rem', color: '#10B981' }}>{rel.saves_ok}</td>
                        <td style={{ padding: '0.6rem', color: rel.save_failures > 0 ? '#ef4444' : '#FFFFFF' }}>{rel.save_failures}</td>
                        <td style={{ padding: '0.6rem', color: '#F5B942' }}>{rel.worlds_completed}</td>
                        <td style={{ padding: '0.6rem', color: rel.recorded_errors > 0 ? '#ef4444' : '#10B981' }}>{rel.recorded_errors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              <Card title="Threshold Health Alerts" subtitle="Triggered only when real 24h limits are exceeded">
                {(alertsSec?.alerts?.history || []).length === 0 ? (
                  <div style={{ color: '#10B981', fontSize: '0.84rem' }}>All system thresholds within healthy range.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {alertsSec.alerts.history.map((al) => (
                      <div key={al.id} style={{ padding: '0.6rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                        <div>
                          <strong style={{ color: '#F5B942' }}>{al.title}</strong>
                          <div style={{ color: 'var(--color-text-muted)' }}>Observed: {al.metric_value} / Threshold: {al.threshold_value}</div>
                        </div>
                        {!al.is_acknowledged && (
                          <Button variant="secondary" size="xs" onClick={() => handleAckAlert(al.id)}>Acknowledge</Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Rule-Based Anomaly Indicators" subtitle={alertsSec?.anomalies?.policy_note || 'Advisory only'}>
                <div style={{ fontSize: '0.82rem', marginBottom: '0.5rem' }}>
                  Status: <Badge variant={alertsSec?.anomalies?.overall_status === 'NORMAL' ? 'success' : 'warning'} size="sm">{alertsSec?.anomalies?.overall_status || 'NORMAL'}</Badge>
                </div>
                {(alertsSec?.anomalies?.flagged_indicators || []).length === 0 ? (
                  <div style={{ color: '#10B981', fontSize: '0.82rem' }}>No unusual progression, currency, or frequency patterns detected.</div>
                ) : (
                  alertsSec.anomalies.flagged_indicators.map((fl, i) => (
                    <div key={i} style={{ padding: '0.5rem', borderRadius: '6px', background: 'rgba(245,185,66,0.08)', fontSize: '0.78rem', marginBottom: '0.35rem' }}>
                      <strong style={{ color: '#F5B942' }}>{fl.player_ref} [{fl.indicator}]</strong>: {fl.reason}
                    </div>
                  ))
                )}
              </Card>
            </div>
          </div>
        )
      )}
    </div>
  );
}
