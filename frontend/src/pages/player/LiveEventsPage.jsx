import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Clock,
  Trophy,
  CheckCircle2,
  Gift,
  Coins,
  Bell,
  ShieldCheck,
  History,
  Zap,
  Award,
  RefreshCw
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useAudio } from '../../context/AudioContext';
import api from '../../services/api';

function formatCountdown(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return 'Ongoing';
  const s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${h}h ${m}m ${sec}s`;
}

export default function LiveEventsPage() {
  const { playClick } = useAudio();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedEventSlug, setSelectedEventSlug] = useState('the-chrono-eclipse');
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbCategory, setLbCategory] = useState('highest_score');
  const [actionMsg, setActionMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [elapsedTick, setElapsedTick] = useState(0);

  const loadLiveOps = async () => {
    setLoading(true);
    try {
      const res = await api.get('/live-ops/events');
      if (res.data?.success) {
        setData(res.data);
        setElapsedTick(0);
        const firstSlug = res.data.active_events?.[0]?.slug || 'the-chrono-eclipse';
        setSelectedEventSlug((prev) => prev || firstSlug);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  const loadLeaderboard = async (slug, cat) => {
    if (!slug) return;
    try {
      const res = await api.get(`/live-ops/events/${slug}/leaderboard`, { params: { category: cat } });
      if (res.data?.success) {
        setLeaderboard(res.data.entries || []);
      }
    } catch {
      setLeaderboard([]);
    }
  };

  useEffect(() => {
    loadLiveOps();
  }, []);

  useEffect(() => {
    if (selectedEventSlug) {
      loadLeaderboard(selectedEventSlug, lbCategory);
    }
  }, [selectedEventSlug, lbCategory]);

  // Local 1-second display tick derived from authoritative server seconds_remaining
  useEffect(() => {
    const t = setInterval(() => setElapsedTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const handleClaimChallenge = async (challengeId) => {
    if (busyId) return;
    playClick();
    setBusyId(`c_${challengeId}`);
    setActionMsg(null);
    try {
      const res = await api.post(`/live-ops/challenges/${challengeId}/claim`);
      if (res.data?.success) {
        const r = res.data.reward;
        setActionMsg({
          type: 'success',
          text: `Claimed +${r.xp_awarded} XP, +${r.tokens_awarded} Chrono Tokens, +${r.points_awarded} Event Points!`
        });
        await loadLiveOps();
        await loadLeaderboard(selectedEventSlug, lbCategory);
      }
    } catch (err) {
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Unable to claim reward.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRedeemVault = async (rewardId) => {
    if (busyId) return;
    playClick();
    setBusyId(`r_${rewardId}`);
    setActionMsg(null);
    try {
      const res = await api.post(`/live-ops/rewards/${rewardId}/redeem`);
      if (res.data?.success) {
        setActionMsg({ type: 'success', text: res.data.message });
        await loadLiveOps();
      }
    } catch (err) {
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Unable to redeem reward.' });
    } finally {
      setBusyId(null);
    }
  };

  const wallet = data?.player_wallet || { chrono_tokens: 0, active_title: null, active_frame: null };
  const activeEvents = data?.active_events || [];
  const archivedEvents = data?.archived_events || [];
  const tokenVault = data?.token_vault || [];
  const notifications = data?.notifications || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              LIVE EVENTS & TEMPORAL DIRECTIVES
            </h1>
            <Badge variant="purple" size="sm">Optional Live Ops</Badge>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', margin: '0.3rem 0 0 0' }}>
            Daily/weekly directives, seasonal anomalies, and deterministic Chrono Token rewards. Your core campaign works independently at any time.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ padding: '0.55rem 0.95rem', background: 'rgba(245, 185, 66, 0.12)', border: '1px solid rgba(245, 185, 66, 0.4)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Coins size={16} color="#F5B942" />
            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#F5B942' }}>
              {wallet.chrono_tokens} CHRONO TOKENS
            </span>
          </div>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={loadLiveOps}>
            Sync UTC
          </Button>
        </div>
      </div>

      {actionMsg && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', background: actionMsg.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', border: `1px solid ${actionMsg.type === 'success' ? '#10B981' : '#EF4444'}`, color: '#FFFFFF', fontSize: '0.86rem' }}>
          {actionMsg.text}
        </div>
      )}

      {/* Active Events Cards */}
      {loading ? (
        <Card style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Synchronizing UTC Live Ops schedules...
        </Card>
      ) : activeEvents.length === 0 ? (
        <Card style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          No seasonal or daily directives active right now. Continue exploring the campaign freely!
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {activeEvents.map((ev) => {
            const remaining = ev.seconds_remaining !== null ? Math.max(0, ev.seconds_remaining - elapsedTick) : null;
            return (
              <Card
                key={ev.id}
                style={{
                  padding: '1.5rem',
                  borderColor: ev.theme_color || 'var(--border-cyan)',
                  background: 'linear-gradient(135deg, rgba(16, 22, 42, 0.92), rgba(10, 14, 28, 0.96))'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                      <Badge variant={ev.type === 'seasonal' ? 'purple' : ev.type === 'weekly' ? 'gold' : 'cyan'} size="sm">
                        {String(ev.type).toUpperCase()}
                      </Badge>
                      {ev.modifiers?.double_xp && <Badge variant="success" size="sm">2X EVENT XP</Badge>}
                      {ev.modifiers?.chrono_energy_boost && <Badge variant="cyan" size="sm">CHRONO BOOST</Badge>}
                      <span style={{ fontSize: '0.76rem', color: 'var(--color-gold)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                        <Clock size={13} /> Ends in: {formatCountdown(remaining)}
                      </span>
                    </div>
                    <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
                      {ev.name}
                    </h2>
                    <p style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', margin: '0.35rem 0 0 0', maxWidth: '720px' }}>
                      {ev.description}
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>EVENT COMPLETION</div>
                    <div style={{ fontSize: '1.6rem', fontWeight: 800, color: ev.theme_color || '#00D9FF' }}>
                      {ev.completion_percent}%
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-gold)' }}>
                      {ev.player_points} Event Points
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden', marginBottom: '1.1rem' }}>
                  <div style={{ width: `${ev.completion_percent}%`, height: '100%', background: ev.theme_color || 'var(--color-cyan)', transition: 'width 0.3s ease' }} />
                </div>

                {/* Challenge List */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                  {ev.challenges.map((ch) => (
                    <div
                      key={ch.id}
                      style={{
                        padding: '0.9rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        background: ch.claimed ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.03)',
                        border: `1px solid ${ch.claimed ? 'rgba(16, 185, 129, 0.35)' : ch.completed ? 'rgba(0, 217, 255, 0.45)' : 'var(--border-subtle)'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.6rem'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                          <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--color-cyan)', fontWeight: 700 }}>
                            {ch.category} &bull; {ch.difficulty}
                          </span>
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: ch.completed ? '#34D399' : '#CBD5E1' }}>
                            {ch.current_progress} / {ch.target_count}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF' }}>{ch.title}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>{ch.description}</div>
                      </div>

                      <div>
                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.07)', borderRadius: '2px', overflow: 'hidden', marginBottom: '0.55rem' }}>
                          <div style={{ width: `${ch.progress_percent}%`, height: '100%', background: ch.completed ? '#10B981' : '#00D9FF' }} />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                          <span style={{ fontSize: '0.72rem', color: 'var(--color-gold)' }}>
                            +{ch.xp_reward} XP &bull; +{ch.token_reward} Tokens
                          </span>
                          {ch.claimed ? (
                            <span style={{ fontSize: '0.74rem', color: '#34D399', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              <CheckCircle2 size={13} /> Claimed
                            </span>
                          ) : ch.completed ? (
                            <Button
                              variant="cyan"
                              size="xs"
                              disabled={busyId === `c_${ch.id}`}
                              onClick={() => handleClaimChallenge(ch.id)}
                            >
                              {busyId === `c_${ch.id}` ? 'Claiming...' : 'Claim Reward'}
                            </Button>
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>In Progress</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Deterministic Chrono Token Vault + Event Leaderboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.5rem' }}>
        <Card title="Deterministic Chrono Token Vault" subtitle="100% transparent rewards — zero loot boxes or random odds">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {tokenVault.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: '0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>{r.name}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>{r.description}</div>
                  <div style={{ fontSize: '0.72rem', color: '#F5B942', marginTop: '4px', fontWeight: 700 }}>
                    Cost: {r.token_cost} Chrono Tokens &bull; +{r.xp_amount} XP
                  </div>
                </div>
                {r.owned ? (
                  <Badge variant="success" size="sm">Owned</Badge>
                ) : (
                  <Button
                    variant="secondary"
                    size="xs"
                    disabled={wallet.chrono_tokens < r.token_cost || busyId === `r_${r.id}`}
                    onClick={() => handleRedeemVault(r.id)}
                  >
                    {busyId === `r_${r.id}` ? '...' : 'Unlock'}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card title="Live Event Leaderboard" subtitle="Privacy-respecting rankings computed strictly server-side">
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
            <select
              value={selectedEventSlug}
              onChange={(e) => setSelectedEventSlug(e.target.value)}
              style={{ flex: 1, minWidth: '150px', padding: '0.5rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: '#FFFFFF', fontSize: '0.8rem' }}
            >
              {activeEvents.map((e) => (
                <option key={e.slug} value={e.slug}>{e.name}</option>
              ))}
            </select>
            <select
              value={lbCategory}
              onChange={(e) => setLbCategory(e.target.value)}
              style={{ flex: 1, minWidth: '140px', padding: '0.5rem', background: '#11182c', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', color: '#FFFFFF', fontSize: '0.8rem' }}
            >
              <option value="highest_score">Highest Score</option>
              <option value="most_challenges_completed">Most Challenges</option>
              <option value="fastest_completion">Fastest Time</option>
            </select>
          </div>

          {leaderboard.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
              No public participants ranked for this event yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {leaderboard.slice(0, 10).map((row) => (
                <div
                  key={row.rank}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-xs)',
                    background: row.is_self ? 'rgba(0, 217, 255, 0.12)' : 'rgba(255,255,255,0.02)',
                    border: row.is_self ? '1px solid var(--border-cyan)' : '1px solid transparent',
                    fontSize: '0.8rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <span style={{ fontWeight: 800, color: '#F5B942' }}>#{row.rank}</span>
                    <div>
                      <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{row.display_name}</div>
                      {row.active_title && <div style={{ fontSize: '0.68rem', color: '#C084FC' }}>{row.active_title}</div>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ color: '#00D9FF' }}>{row.event_points} pts</strong>
                    <div style={{ fontSize: '0.68rem', color: 'var(--color-text-muted)' }}>{row.challenges_completed} cleared</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Notifications & Event Archive */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <Card title="Live Event Notifications" subtitle="Active event bulletins & challenge milestones">
          {notifications.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No notifications yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {notifications.slice(0, 6).map((n) => (
                <div key={n.id} style={{ padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-xs)', background: 'rgba(255,255,255,0.025)', borderLeft: '3px solid var(--color-cyan)' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF' }}>{n.title}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>{n.message}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Seasonal Event Archive" subtitle="Past completed events & historical participation">
          {archivedEvents.length === 0 ? (
            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No past archived seasonal events yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {archivedEvents.map((ev) => (
                <div key={ev.id} style={{ padding: '0.65rem 0.8rem', borderRadius: 'var(--radius-xs)', background: 'rgba(255,255,255,0.025)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>{ev.name}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{ev.player_points} pts earned</div>
                  </div>
                  <Badge size="sm">{String(ev.status).toUpperCase()}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
