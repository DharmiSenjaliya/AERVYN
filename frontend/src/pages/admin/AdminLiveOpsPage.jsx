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
  Gift,
  Users,
  RefreshCw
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
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'rewards', label: 'Rewards', icon: Gift },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'leaderboards', label: 'Leaderboards', icon: Trophy },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 }
];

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

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/live-ops/events', {
        name: evName,
        type: evType,
        description: evDesc,
        starts_at: evStarts,
        ends_at: evEnds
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
        token_reward: Number(chTokens)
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

  const handleSendNotification = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/live-ops/notifications', {
        type: 'challenge_available',
        title: nTitle,
        message: nMsg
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
  const rewards = data?.rewards || [];
  const participants = data?.participants || [];
  const notifications = data?.notifications || [];
  const analytics = data?.analytics || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Live Operations Suite
            </h1>
            <Badge variant="purple" size="sm">UTC Authoritative</Badge>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--color-text-muted)', margin: '0.25rem 0 0 0' }}>
            Manage seasonal events, daily/weekly challenges, deterministic Chrono Token Vault rewards, and retention analytics.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchOverview}>Refresh</Button>
      </div>

      {/* 8 Live Ops Tabs */}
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
                cursor: 'pointer'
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
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              {[
                { label: 'Active Events', val: analytics.active_events_count ?? 0 },
                { label: 'Total Participants', val: analytics.total_participants ?? 0 },
                { label: 'Challenges Started', val: analytics.challenges_started ?? 0 },
                { label: 'Challenges Completed', val: analytics.challenges_completed ?? 0 },
                { label: 'Completion Rate', val: `${analytics.completion_rate ?? 0}%` },
                { label: 'Avg Progress', val: `${analytics.average_progress_percent ?? 0}%` },
                { label: 'Rewards Claimed', val: analytics.rewards_claimed ?? 0 },
                { label: 'Total Event Points', val: analytics.total_event_points ?? 0 }
              ].map((k, i) => (
                <Card key={i} style={{ padding: '1.1rem' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{k.label}</div>
                  <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#FFFFFF', marginTop: '0.25rem' }}>{k.val}</div>
                </Card>
              ))}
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
                        <Badge variant="purple" size="sm">{String(ev.type).toUpperCase()}</Badge>
                        <span style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>
                          {ev.challenges_count} challenges &bull; {ev.participants_count} participants
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#FFFFFF', margin: '0.35rem 0 0.2rem 0' }}>{ev.name}</h3>
                      <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', margin: 0 }}>{ev.description}</p>
                    </div>

                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <Button variant="secondary" size="xs" icon={Eye} onClick={() => setPreviewEvent(ev)}>Preview</Button>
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
                  <form onSubmit={handleCreateEvent} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
                    <input type="text" required placeholder="Event Name" value={evName} onChange={(e) => setEvName(e.target.value)} style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                    <select value={evType} onChange={(e) => setEvType(e.target.value)} style={{ padding: '0.6rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }}>
                      <option value="seasonal">Seasonal</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="special">Special</option>
                      <option value="community">Community</option>
                    </select>
                    <input type="datetime-local" required value={evStarts} onChange={(e) => setEvStarts(e.target.value)} style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                    <input type="datetime-local" required value={evEnds} onChange={(e) => setEvEnds(e.target.value)} style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                    <textarea required placeholder="Original event lore & description..." value={evDesc} onChange={(e) => setEvDesc(e.target.value)} rows={2} style={{ gridColumn: '1 / -1', padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                    <div><Button type="submit" variant="cyan" size="sm" icon={Plus}>Create Draft Event</Button></div>
                  </form>
                </Card>
              )}
            </div>
          )}

          {activeTab === 'challenges' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <Card title="Add Challenge Directive">
                <form onSubmit={handleCreateChallenge} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  <select value={chEventId} onChange={(e) => setChEventId(e.target.value)} style={{ padding: '0.55rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }}>
                    {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                  <input type="text" required placeholder="Challenge Title" value={chTitle} onChange={(e) => setChTitle(e.target.value)} style={{ padding: '0.55rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                  <select value={chObj} onChange={(e) => setChObj(e.target.value)} style={{ padding: '0.55rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }}>
                    {['KILL', 'COLLECT', 'COMPLETE_MISSION', 'COMPLETE_SIDE_MISSION', 'COMPLETE_PUZZLE', 'DISCOVER_LOCATION', 'USE_ABILITY', 'DEFEAT_BOSS', 'COMPLETE_TIME_TRIAL', 'SURVIVE'].map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  <select value={chDiff} onChange={(e) => setChDiff(e.target.value)} style={{ padding: '0.55rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }}>
                    {['easy', 'normal', 'hard', 'expert'].map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <input type="number" min={1} max={500} value={chTarget} onChange={(e) => setChTarget(e.target.value)} placeholder="Target" style={{ padding: '0.55rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                  <input type="number" min={0} max={5000} value={chXp} onChange={(e) => setChXp(e.target.value)} placeholder="XP" style={{ padding: '0.55rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                  <input type="number" min={0} max={1000} value={chTokens} onChange={(e) => setChTokens(e.target.value)} placeholder="Tokens" style={{ padding: '0.55rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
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

          {activeTab === 'rewards' && (
            <Card title="Deterministic Chrono Token Vault Catalog" subtitle="Zero RNG / Zero loot boxes">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                {rewards.map((r) => (
                  <div key={r.id} style={{ padding: '0.9rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                    <Badge variant="gold" size="sm">{r.reward_type.toUpperCase()}</Badge>
                    <h4 style={{ color: '#FFFFFF', margin: '0.4rem 0 0.2rem 0' }}>{r.name}</h4>
                    <p style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', margin: 0 }}>{r.description}</p>
                    <div style={{ fontSize: '0.76rem', color: '#00D9FF', marginTop: '0.5rem', fontWeight: 700 }}>
                      {r.token_cost} Chrono Tokens &bull; +{r.xp_amount} XP
                    </div>
                  </div>
                ))}
              </div>
            </Card>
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
              <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} style={{ padding: '0.55rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', marginBottom: '0.9rem' }}>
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

          {activeTab === 'notifications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <Card title="Dispatch Event Bulletin">
                <form onSubmit={handleSendNotification} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <input type="text" required placeholder="Bulletin Title" value={nTitle} onChange={(e) => setNTitle(e.target.value)} style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
                  <textarea required placeholder="Bulletin Message" value={nMsg} onChange={(e) => setNMsg(e.target.value)} rows={2} style={{ padding: '0.6rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF' }} />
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
            </div>
          )}
        </>
      )}

      {/* Safe Read-Only Event Preview Modal */}
      {previewEvent && (
        <Modal isOpen={!!previewEvent} onClose={() => setPreviewEvent(null)} title={`Player View Preview: ${previewEvent.name}`} maxWidth="540px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <Badge variant="purple" size="sm">{String(previewEvent.type).toUpperCase()}</Badge>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', margin: 0 }}>{previewEvent.description}</p>
            <div style={{ fontSize: '0.78rem', color: '#F5B942' }}>
              Active Challenges: {previewEvent.challenges?.length ?? 0}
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
