import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Play,
  Pause,
  CheckCircle2,
  Archive,
  Eye,
  Copy,
  Trophy,
  Bell,
  BarChart3,
  ShoppingBag,
  Users,
  Layers,
  LayoutTemplate,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { useAudio } from '../../context/AudioContext';
import api from '../../services/api';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Sparkles },
  { id: 'events', label: 'Events', icon: Play },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'seasons', label: 'Seasonal Track', icon: Layers },
  { id: 'shop', label: 'Event Shop', icon: ShoppingBag },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'leaderboards', label: 'Leaderboards', icon: Trophy },
  { id: 'analytics', label: 'Analytics & Difficulty', icon: BarChart3 },
  { id: 'audit', label: 'Notifications & Audit', icon: ShieldCheck },
];

const INPUT_STYLE = {
  padding: '0.6rem',
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid var(--border-subtle)',
  borderRadius: '6px',
  color: '#FFFFFF',
  fontSize: '0.84rem',
};

const SELECT_STYLE = {
  padding: '0.6rem',
  background: '#11182c',
  border: '1px solid var(--border-subtle)',
  borderRadius: '6px',
  color: '#FFFFFF',
  fontSize: '0.84rem',
};

export default function AdminLiveOpsPage() {
  const { playClick } = useAudio();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [lbEntries, setLbEntries] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('the-chrono-eclipse');

  // New Event Form
  const [evName, setEvName] = useState('');
  const [evType, setEvType] = useState('special');
  const [evVisibility, setEvVisibility] = useState('public');
  const [evReplayPolicy, setEvReplayPolicy] = useState('one_time');
  const [evMinLevel, setEvMinLevel] = useState(1);
  const [evWorldReq, setEvWorldReq] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evStarts, setEvStarts] = useState('');
  const [evEnds, setEvEnds] = useState('');

  // New Challenge Form
  const [chEventId, setChEventId] = useState('');
  const [chTitle, setChTitle] = useState('');
  const [chCat, setChCat] = useState('combat');
  const [chObj, setChObj] = useState('KILL');
  const [chDiff, setChDiff] = useState('normal');
  const [chTarget, setChTarget] = useState(5);
  const [chXp, setChXp] = useState(120);
  const [chTokens, setChTokens] = useState(40);

  // New Shop Item Form
  const [shopName, setShopName] = useState('');
  const [shopCode, setShopCode] = useState('');
  const [shopType, setShopType] = useState('cosmetic');
  const [shopCost, setShopCost] = useState(100);
  const [shopDesc, setShopDesc] = useState('');

  // Notification Broadcast
  const [nTitle, setNTitle] = useState('');
  const [nMsg, setNMsg] = useState('');

  const fetchOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/live-ops/overview');
      if (res.data?.success) {
        setData(res.data);
        if (!chEventId && res.data.events?.[0]) {
          setChEventId(String(res.data.events[0].id));
        }
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  useEffect(() => {
    if (activeTab === 'leaderboards' && selectedSlug) {
      api.get(`/admin/live-ops/events/${selectedSlug}/leaderboard`).then((res) => {
        if (res.data?.success) setLbEntries(res.data.entries || []);
      }).catch(() => {});
    }
  }, [activeTab, selectedSlug]);

  const handleTransition = async (eventId, status) => {
    playClick();
    setMsg(null);
    try {
      const res = await api.post(`/admin/live-ops/events/${eventId}/status`, { status });
      if (res.data?.success) {
        setMsg({ type: 'success', text: `Event status transitioned to ${status.toUpperCase()}.` });
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Status transition rejected.' });
    }
  };

  const handleDuplicateEvent = async (eventId) => {
    playClick();
    setMsg(null);
    try {
      const res = await api.post(`/admin/live-ops/events/${eventId}/duplicate`);
      if (res.data?.success) {
        setMsg({ type: 'success', text: `Cloned config-only draft event '${res.data.event.name}'. Zero player progress copied.` });
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to duplicate event.' });
    }
  };

  const handleRunScheduler = async () => {
    playClick();
    setMsg(null);
    try {
      const res = await api.post('/admin/live-ops/scheduler/tick');
      if (res.data?.success) {
        setMsg({ type: 'success', text: res.data.message });
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to run scheduler.' });
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/live-ops/events', {
        name: evName,
        type: evType,
        visibility: evVisibility,
        replay_policy: evReplayPolicy,
        min_player_level: Number(evMinLevel) || 1,
        required_world_id: evWorldReq || null,
        description: evDesc,
        starts_at: evStarts,
        ends_at: evEnds,
      });
      if (res.data?.success) {
        setMsg({ type: 'success', text: `Created draft event '${res.data.event.name}'. Add >=1 challenge before activating.` });
        setEvName('');
        setEvDesc('');
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create event.' });
    }
  };

  const handleCreateChallenge = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/live-ops/challenges', {
        event_id: Number(chEventId),
        title: chTitle,
        description: `${chObj} objective (${chDiff})`,
        category: chCat,
        objective_type: chObj,
        difficulty: chDiff,
        target_count: Number(chTarget),
        points_reward: 100,
        xp_reward: Number(chXp),
        token_reward: Number(chTokens),
      });
      if (res.data?.success) {
        setMsg({ type: 'success', text: 'Challenge added cleanly.' });
        setChTitle('');
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to add challenge.' });
    }
  };

  const handleDuplicateChallenge = async (id) => {
    try {
      await api.post(`/admin/live-ops/challenges/${id}/duplicate`);
      setMsg({ type: 'success', text: 'Challenge duplicated.' });
      fetchOverview();
    } catch {}
  };

  const handleToggleTemplate = async (id) => {
    playClick();
    try {
      await api.post(`/admin/live-ops/templates/${id}/toggle`);
      fetchOverview();
    } catch {}
  };

  const handleCreateShopItem = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/live-ops/shop-items', {
        item_code: shopCode,
        name: shopName,
        description: shopDesc,
        reward_type: shopType,
        token_cost: Number(shopCost),
        is_published: true,
      });
      if (res.data?.success) {
        setMsg({ type: 'success', text: `Published Event Shop item '${res.data.item.name}'.` });
        setShopName('');
        setShopCode('');
        setShopDesc('');
        fetchOverview();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create shop item.' });
    }
  };

  const handleToggleShopPublish = async (item) => {
    playClick();
    try {
      await api.put(`/admin/live-ops/shop-items/${item.id}`, { is_published: !item.is_published });
      fetchOverview();
    } catch {}
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/live-ops/notifications', {
        type: 'challenge_available',
        title: nTitle,
        message: nMsg,
      });
      setMsg({ type: 'success', text: 'Event bulletin dispatched.' });
      setNTitle('');
      setNMsg('');
      fetchOverview();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to send bulletin.' });
    }
  };

  const events = data?.events || [];
  const templates = data?.templates || [];
  const seasons = data?.seasons || [];
  const shopItems = data?.shop_items || [];
  const rewards = data?.rewards || [];
  const participants = data?.participants || [];
  const notifications = data?.notifications || [];
  const auditLogs = data?.audit_logs || [];
  const analytics = data?.analytics || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Live Operations Suite
            </h1>
            <Badge variant="purple" size="sm">UTC Authoritative</Badge>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
            Manage event templates, seasonal tracks, Event Shop items, eligibility rules, challenge difficulty balance, and audit logs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button variant="cyan" size="sm" icon={Play} onClick={handleRunScheduler}>Run Lifecycle Tick</Button>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchOverview}>Refresh</Button>
        </div>
      </div>

      {/* 10 Advanced Live Ops Tabs */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => { playClick(); setActiveTab(tab.id); }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.85rem',
                borderRadius: 'var(--radius-sm)',
                border: `1px solid ${active ? 'var(--border-cyan)' : 'var(--border-subtle)'}`,
                background: active ? 'rgba(0, 217, 255, 0.14)' : 'rgba(255,255,255,0.03)',
                color: active ? '#FFFFFF' : 'var(--color-text-secondary)',
                fontSize: '0.8rem',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              <Icon size={14} /> {tab.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', background: msg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', border: `1px solid ${msg.type === 'success' ? '#10B981' : '#EF4444'}`, color: '#FFFFFF', fontSize: '0.84rem' }}>
          {msg.text}
        </div>
      )}

      {loading ? (
        <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading Live Ops state...</Card>
      ) : (
        <>
          {(activeTab === 'overview' || activeTab === 'analytics') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '1rem' }}>
                {[
                  { label: 'Active Events', val: analytics.active_events_count ?? 0 },
                  { label: 'Scheduled Queue', val: analytics.scheduled_events_count ?? 0 },
                  { label: 'Participants', val: analytics.total_participants ?? 0 },
                  { label: 'Completion Rate', val: `${analytics.completion_rate ?? 0}%` },
                  { label: 'Tokens Earned', val: analytics.tokens_earned_total ?? 0 },
                  { label: 'Tokens Spent', val: analytics.tokens_spent_total ?? 0 },
                ].map((k, i) => (
                  <Card key={i} style={{ padding: '1rem' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{k.label}</div>
                    <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#FFFFFF', marginTop: '0.2rem' }}>{k.val}</div>
                  </Card>
                ))}
              </div>

              {activeTab === 'analytics' && (
                <Card title="Challenge Difficulty Balance Monitor" subtitle="Real attempt/completion ratio computed from PlayerEventProgress">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {(analytics.challenge_difficulty_analysis || []).map((row) => (
                      <div key={row.challenge_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ color: '#FFFFFF', fontSize: '0.86rem' }}>{row.title}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                            {row.event_name} &bull; {row.difficulty.toUpperCase()} &bull; {row.completed}/{row.started} cleared ({row.completion_percent}%)
                          </div>
                        </div>
                        <Badge
                          variant={row.difficulty_indicator === 'Too Hard' ? 'danger' : row.difficulty_indicator === 'Balanced' ? 'success' : 'gold'}
                          size="sm"
                        >
                          {row.difficulty_indicator}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {(activeTab === 'overview' || activeTab === 'events') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {events.map((ev) => (
                <Card key={ev.id} style={{ padding: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Badge variant={ev.status === 'active' ? 'success' : ev.status === 'paused' ? 'warning' : 'cyan'} size="sm">
                          {String(ev.status).toUpperCase()}
                        </Badge>
                        <Badge variant="purple" size="sm">{String(ev.type).replace('_', ' ').toUpperCase()}</Badge>
                        {ev.visibility === 'admin_preview' && <Badge variant="gold" size="sm">PREVIEW ONLY</Badge>}
                        <span style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                          {ev.challenges_count} challenges &bull; {ev.participants_count} participants &bull; Lvl {ev.min_player_level ?? 1}+
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF', margin: '0.35rem 0 0.2rem 0' }}>{ev.name}</h3>
                      <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: 0 }}>{ev.description}</p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <Button variant="secondary" size="xs" icon={Eye} onClick={() => setPreviewEvent(ev)}>Preview</Button>
                      <Button variant="secondary" size="xs" icon={Copy} onClick={() => handleDuplicateEvent(ev.id)}>Duplicate</Button>
                      {ev.status !== 'active' && (
                        <Button variant="cyan" size="xs" icon={Play} onClick={() => handleTransition(ev.id, 'active')}>Activate</Button>
                      )}
                      {ev.status === 'active' && (
                        <Button variant="secondary" size="xs" icon={Pause} onClick={() => handleTransition(ev.id, 'paused')}>Pause</Button>
                      )}
                      {ev.status !== 'completed' && (
                        <Button variant="secondary" size="xs" icon={CheckCircle2} onClick={() => handleTransition(ev.id, 'completed')}>Complete</Button>
                      )}
                      {ev.status !== 'archived' && (
                        <Button variant="ghost" size="xs" icon={Archive} onClick={() => handleTransition(ev.id, 'archived')}>Archive</Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}

              {activeTab === 'events' && (
                <Card title="Create New Live Event (Starts in DRAFT)">
                  <form onSubmit={handleCreateEvent} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                    <input type="text" required placeholder="Event Name" value={evName} onChange={(e) => setEvName(e.target.value)} style={INPUT_STYLE} />
                    <select value={evType} onChange={(e) => setEvType(e.target.value)} style={SELECT_STYLE}>
                      {['seasonal', 'daily', 'weekly', 'special', 'community', 'story_event', 'challenge_event', 'time_limited'].map((t) => (
                        <option key={t} value={t}>{t.replace('_', ' ')}</option>
                      ))}
                    </select>
                    <select value={evVisibility} onChange={(e) => setEvVisibility(e.target.value)} style={SELECT_STYLE}>
                      <option value="public">Public</option>
                      <option value="admin_preview">Admin Preview Only</option>
                      <option value="invite_only">Invite Only</option>
                    </select>
                    <select value={evReplayPolicy} onChange={(e) => setEvReplayPolicy(e.target.value)} style={SELECT_STYLE}>
                      <option value="one_time">One-Time</option>
                      <option value="daily_repeatable">Daily Repeatable</option>
                      <option value="weekly_repeatable">Weekly Repeatable</option>
                      <option value="unlimited">Unlimited</option>
                    </select>
                    <input type="number" min={1} max={99} value={evMinLevel} onChange={(e) => setEvMinLevel(e.target.value)} placeholder="Min Level" style={INPUT_STYLE} />
                    <select value={evWorldReq} onChange={(e) => setEvWorldReq(e.target.value)} style={SELECT_STYLE}>
                      <option value="">Any World</option>
                      <option value="world_1">World 1 Required</option>
                      <option value="world_2">World 2 Required</option>
                      <option value="world_3">World 3 Required</option>
                    </select>
                    <input type="datetime-local" required value={evStarts} onChange={(e) => setEvStarts(e.target.value)} style={INPUT_STYLE} />
                    <input type="datetime-local" required value={evEnds} onChange={(e) => setEvEnds(e.target.value)} style={INPUT_STYLE} />
                    <textarea required placeholder="Original event lore & description..." value={evDesc} onChange={(e) => setEvDesc(e.target.value)} rows={2} style={{ ...INPUT_STYLE, gridColumn: '1 / -1' }} />
                    <div><Button type="submit" variant="cyan" size="sm" icon={Plus}>Create Draft Event</Button></div>
                  </form>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'templates' && (
            <Card title="Reusable Event Templates" subtitle="8 standardized blueprint presets across exploration, combat, puzzle, time, collection, story, survival, and seasonal categories">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '0.85rem' }}>
                {templates.map((tpl) => (
                  <div key={tpl.id} style={{ padding: '0.95rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.6rem' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <Badge variant="purple" size="sm">{String(tpl.category).toUpperCase()}</Badge>
                        <Badge variant={tpl.is_active ? 'success' : 'warning'} size="sm">{tpl.is_active ? 'ENABLED' : 'DISABLED'}</Badge>
                      </div>
                      <h4 style={{ margin: '0 0 0.25rem 0', color: '#FFFFFF', fontSize: '0.95rem' }}>{tpl.name}</h4>
                      <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{tpl.description}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#00D9FF' }}>
                      <span>Type: {String(tpl.default_event_type || 'special').toUpperCase()}</span>
                      <Button variant="secondary" size="xs" onClick={() => handleToggleTemplate(tpl.id)}>Toggle</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'challenges' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <Card title="Add Challenge Directive">
                <form onSubmit={handleCreateChallenge} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  <select value={chEventId} onChange={(e) => setChEventId(e.target.value)} style={SELECT_STYLE}>
                    {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                  <input type="text" required placeholder="Challenge Title" value={chTitle} onChange={(e) => setChTitle(e.target.value)} style={INPUT_STYLE} />
                  <select value={chObj} onChange={(e) => setChObj(e.target.value)} style={SELECT_STYLE}>
                    {['KILL', 'COLLECT', 'COMPLETE_MISSION', 'COMPLETE_SIDE_MISSION', 'COMPLETE_PUZZLE', 'DISCOVER_LOCATION', 'USE_ABILITY', 'DEFEAT_BOSS', 'COMPLETE_TIME_TRIAL', 'SURVIVE'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <select value={chDiff} onChange={(e) => setChDiff(e.target.value)} style={SELECT_STYLE}>
                    {['easy', 'normal', 'hard', 'expert'].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="number" min={1} max={500} value={chTarget} onChange={(e) => setChTarget(e.target.value)} placeholder="Target" style={INPUT_STYLE} />
                  <input type="number" min={0} max={5000} value={chXp} onChange={(e) => setChXp(e.target.value)} placeholder="XP" style={INPUT_STYLE} />
                  <input type="number" min={0} max={1000} value={chTokens} onChange={(e) => setChTokens(e.target.value)} placeholder="Tokens" style={INPUT_STYLE} />
                  <Button type="submit" variant="cyan" size="sm" icon={Plus}>Add Challenge</Button>
                </form>
              </Card>

              <Card title="Configured Challenges">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {events.flatMap((ev) => (ev.challenges || []).map((c) => (
                    <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.7rem', background: 'rgba(255,255,255,0.025)', borderRadius: '6px', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <div>
                        <strong style={{ color: '#FFFFFF', fontSize: '0.86rem' }}>{c.title}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                          {ev.name} &bull; {c.objective_type} x{c.target_count} &bull; {c.difficulty} &bull; +{c.xp_reward} XP / +{c.token_reward} Tokens
                        </div>
                      </div>
                      <Button variant="secondary" size="xs" icon={Copy} onClick={() => handleDuplicateChallenge(c.id)}>Duplicate</Button>
                    </div>
                  )))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'seasons' && (
            <Card title="Seasonal Progression Tracks" subtitle="100% Free Deterministic Multi-Level Reward Tracks (Past Seasons Become Immutable)">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {seasons.map((s) => (
                  <div key={s.id} style={{ padding: '1rem', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <div>
                        <h3 style={{ margin: 0, color: '#FFFFFF', fontSize: '1.1rem' }}>{s.name}</h3>
                        <span style={{ fontSize: '0.76rem', color: '#00D9FF' }}>Levels 1–{s.max_level} ({s.xp_per_level} XP/Lvl)</span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <Badge variant={s.status === 'active' ? 'success' : 'gold'} size="sm">{String(s.status).toUpperCase()}</Badge>
                        {s.is_immutable && <Badge variant="warning" size="sm">IMMUTABLE</Badge>}
                      </div>
                    </div>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{s.description}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '0.55rem' }}>
                      {(s.levels || []).map((lvl) => (
                        <div key={lvl.id} style={{ padding: '0.6rem', borderRadius: '6px', background: 'rgba(0,0,0,0.22)', border: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}>
                          <strong style={{ color: '#F5B942' }}>Lvl {lvl.level} ({lvl.xp_required} XP)</strong>
                          <div style={{ color: '#FFFFFF', marginTop: '0.15rem' }}>{lvl.reward_name}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {activeTab === 'shop' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <Card title="Publish New Event Shop Item">
                <form onSubmit={handleCreateShopItem} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem' }}>
                  <input type="text" required placeholder="Unique Code (e.g. shop_badge_nova)" value={shopCode} onChange={(e) => setShopCode(e.target.value)} style={INPUT_STYLE} />
                  <input type="text" required placeholder="Item Name" value={shopName} onChange={(e) => setShopName(e.target.value)} style={INPUT_STYLE} />
                  <select value={shopType} onChange={(e) => setShopType(e.target.value)} style={SELECT_STYLE}>
                    {['cosmetic', 'title', 'badge', 'profile_frame', 'collectible'].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <input type="number" min={1} max={10000} value={shopCost} onChange={(e) => setShopCost(e.target.value)} placeholder="Token Cost" style={INPUT_STYLE} />
                  <input type="text" required placeholder="Deterministic reward description..." value={shopDesc} onChange={(e) => setShopDesc(e.target.value)} style={{ ...INPUT_STYLE, gridColumn: '1 / -1' }} />
                  <div><Button type="submit" variant="cyan" size="sm" icon={Plus}>Add Shop Item</Button></div>
                </form>
              </Card>

              <Card title="Published & Draft Shop Catalog" subtitle="Zero RNG / Zero Loot Boxes">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.85rem' }}>
                  {shopItems.map((item) => (
                    <div key={item.id} style={{ padding: '0.9rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Badge variant="gold" size="sm">{String(item.reward_type || item.category || 'item').toUpperCase()}</Badge>
                          <Badge variant={item.is_published ? 'success' : 'warning'} size="sm">{item.is_published ? 'PUBLISHED' : 'DRAFT'}</Badge>
                        </div>
                        <h4 style={{ color: '#FFFFFF', margin: '0.4rem 0 0.2rem 0' }}>{item.name}</h4>
                        <p style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', margin: 0 }}>{item.description}</p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.78rem', color: '#00D9FF', fontWeight: 700 }}>{item.token_cost} Tokens</span>
                        <Button variant="secondary" size="xs" onClick={() => handleToggleShopPublish(item)}>
                          {item.is_published ? 'Unpublish' : 'Publish'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {activeTab === 'participants' && (
            <Card title="Live Event Participants" subtitle="Real participant progression records">
              {participants.length === 0 ? (
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>No participants recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {participants.map((p) => (
                    <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0.75rem', background: 'rgba(255,255,255,0.025)', borderRadius: '6px', fontSize: '0.82rem' }}>
                      <span style={{ color: '#FFFFFF' }}>{p.user?.display_name || p.user?.name} ({p.event?.name})</span>
                      <span style={{ color: '#00D9FF', fontWeight: 700 }}>{p.event_points} pts &bull; {p.challenges_completed} cleared</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {activeTab === 'leaderboards' && (
            <Card title="Event Leaderboard Monitor">
              <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} style={{ ...SELECT_STYLE, marginBottom: '0.9rem' }}>
                {events.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
              </select>
              {lbEntries.length === 0 ? (
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>No ranked entries yet.</div>
              ) : (
                lbEntries.map((row) => (
                  <div key={row.rank} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
                    <span style={{ color: '#FFFFFF' }}>#{row.rank} {row.display_name}</span>
                    <strong style={{ color: '#F5B942' }}>{row.event_points} pts</strong>
                  </div>
                ))
              )}
            </Card>
          )}

          {activeTab === 'audit' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <Card title="Dispatch Event Bulletin">
                <form onSubmit={handleSendNotification} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <input type="text" required placeholder="Bulletin Title" value={nTitle} onChange={(e) => setNTitle(e.target.value)} style={INPUT_STYLE} />
                  <textarea required placeholder="Bulletin Message" value={nMsg} onChange={(e) => setNMsg(e.target.value)} rows={2} style={INPUT_STYLE} />
                  <div><Button type="submit" variant="cyan" size="sm" icon={Bell}>Broadcast Notification</Button></div>
                </form>
              </Card>

              <Card title="Recent Bulletins">
                {notifications.map((n) => (
                  <div key={n.id} style={{ padding: '0.55rem 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.82rem' }}>
                    <strong style={{ color: '#FFFFFF' }}>{n.title}</strong>
                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.74rem' }}>{n.message}</div>
                  </div>
                ))}
              </Card>

              <Card title="Structured Live Ops Audit Log" subtitle="Immutable trail of admin edits, currency movements, and scheduler ticks">
                {auditLogs.length === 0 ? (
                  <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>No audit entries recorded yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {auditLogs.map((log) => (
                      <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.55rem 0.75rem', borderRadius: '6px', background: 'rgba(255,255,255,0.025)', fontSize: '0.78rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <span>
                          <Badge variant="cyan" size="sm" style={{ marginRight: '0.45rem' }}>{log.action}</Badge>
                          <strong style={{ color: '#FFFFFF' }}>{log.target_type}</strong> {log.target_id ? `#${log.target_id}` : ''}
                        </span>
                        <span style={{ color: 'var(--color-text-muted)' }}>
                          {log.actor?.display_name || log.actor?.name || 'System Scheduler'} &bull; {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      {previewEvent && (
        <Modal isOpen={!!previewEvent} onClose={() => setPreviewEvent(null)} title={`Player View Preview: ${previewEvent.name}`} maxWidth="540px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <Badge variant="purple" size="sm">{String(previewEvent.type).toUpperCase()}</Badge>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', margin: 0 }}>{previewEvent.description}</p>
            <div style={{ fontSize: '0.78rem', color: '#F5B942' }}>
              Active Challenges: {previewEvent.challenges?.length ?? 0} &bull; Eligibility: Level {previewEvent.min_player_level ?? 1}+
            </div>
            {(previewEvent.challenges || []).map((c) => (
              <div key={c.id} style={{ padding: '0.65rem', background: 'rgba(255,255,255,0.04)', borderRadius: '6px', fontSize: '0.8rem', color: '#FFFFFF' }}>
                {c.title} &mdash; +{c.xp_reward} XP / +{c.token_reward} Tokens
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
