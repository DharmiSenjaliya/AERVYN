import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CalendarClock,
  Layers,
  ShoppingBag,
  History,
  Coins,
  RefreshCw,
} from 'lucide-react';
import Card from '../common/Card';
import Button from '../common/Button';
import Badge from '../common/Badge';
import { useAudio } from '../../context/AudioContext';
import api from '../../services/api';
import EventCard from './EventCard';
import EventChallengeList from './EventChallengeList';
import SeasonalProgress from './SeasonalProgress';
import EventShop from './EventShop';
import EventLeaderboard from './EventLeaderboard';
import EventHistory from './EventHistory';
import EventNotification from './EventNotification';

const SUB_SECTIONS = [
  { id: 'live', label: 'LIVE NOW', icon: Sparkles },
  { id: 'upcoming', label: 'UPCOMING', icon: CalendarClock },
  { id: 'season', label: 'SEASON PROGRESS', icon: Layers },
  { id: 'shop', label: 'EVENT SHOP', icon: ShoppingBag },
  { id: 'history', label: 'EVENT HISTORY', icon: History },
];

export default function LiveOpsHub() {
  const { playClick } = useAudio();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [section, setSection] = useState('live');
  const [selectedEventSlug, setSelectedEventSlug] = useState('the-chrono-eclipse');
  const [leaderboard, setLeaderboard] = useState([]);
  const [lbCategory, setLbCategory] = useState('highest_score');
  const [historyData, setHistoryData] = useState({ past_seasons: [], currency_ledger: [] });
  const [actionMsg, setActionMsg] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [elapsedTick, setElapsedTick] = useState(0);

  const loadLiveOps = async () => {
    setLoading(true);
    try {
      const [hubRes, histRes] = await Promise.all([
        api.get('/live-ops/events'),
        api.get('/live-ops/history').catch(() => ({ data: null })),
      ]);
      if (hubRes.data?.success) {
        setData(hubRes.data);
        setElapsedTick(0);
        const firstSlug = hubRes.data.active_events?.[0]?.slug || 'the-chrono-eclipse';
        setSelectedEventSlug((prev) => prev || firstSlug);
      }
      if (histRes?.data?.success) {
        setHistoryData(histRes.data);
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
      if (res.data?.success) setLeaderboard(res.data.entries || []);
    } catch {
      setLeaderboard([]);
    }
  };

  useEffect(() => {
    loadLiveOps();
  }, []);

  useEffect(() => {
    if (selectedEventSlug) loadLeaderboard(selectedEventSlug, lbCategory);
  }, [selectedEventSlug, lbCategory]);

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
          text: `Claimed +${r.xp_awarded} XP, +${r.tokens_awarded} Chrono Tokens, +${r.points_awarded} Event Points!`,
        });
        await loadLiveOps();
        await loadLeaderboard(selectedEventSlug, lbCategory);
      }
    } catch (err) {
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Unable to claim reward yet.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleClaimSeasonLevel = async (level) => {
    if (busyId) return;
    playClick();
    setBusyId(`s_${level}`);
    setActionMsg(null);
    try {
      const res = await api.post(`/live-ops/season/levels/${level}/claim`);
      if (res.data?.success) {
        setActionMsg({ type: 'success', text: res.data.message });
        await loadLiveOps();
      }
    } catch (err) {
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Unable to claim season level yet.' });
    } finally {
      setBusyId(null);
    }
  };

  const handlePurchaseShopItem = async (itemId) => {
    if (busyId) return;
    playClick();
    setBusyId(`shop_${itemId}`);
    setActionMsg(null);
    try {
      const res = await api.post(`/live-ops/shop/${itemId}/purchase`);
      if (res.data?.success) {
        setActionMsg({ type: 'success', text: res.data.message });
        await loadLiveOps();
      }
    } catch (err) {
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Purchase failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRedeemVaultReward = async (rewardId) => {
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
      setActionMsg({ type: 'error', text: err.response?.data?.message || 'Redeem failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkRead = async (notifId) => {
    try {
      await api.post(`/live-ops/notifications/${notifId}/read`);
      await loadLiveOps();
    } catch {
    }
  };

  const handleTogglePreference = async (key, nextVal) => {
    playClick();
    try {
      await api.put('/live-ops/notification-preferences', { [key]: nextVal });
      await loadLiveOps();
    } catch {
    }
  };

  const activeEvents = data?.active_events || [];
  const upcomingEvents = data?.upcoming_events || [];
  const archivedEvents = data?.archived_events || [];
  const selectedEvent = activeEvents.find((e) => e.slug === selectedEventSlug) || activeEvents[0];
  const wallet = data?.player_wallet || { chrono_tokens: 0, active_title: null, active_frame: null };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', maxWidth: '100%' }}>
      {/* Header + Player Wallet */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
            <Badge variant="cyan" size="sm">LIVE OPERATIONS HUB</Badge>
            <Badge variant="purple" size="sm">SERVER UTC SYNCHRONIZED</Badge>
          </div>
          <h1 style={{ fontSize: 'clamp(1.45rem, 3vw, 2rem)', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
            Live Events, Seasons &amp; Token Shop
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.86rem', margin: '0.25rem 0 0 0' }}>
            Optional seasonal events, daily/weekly challenges, deterministic free Season Track, and fair Token Shop. Main campaign progression remains completely untouched.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <div style={{ padding: '0.55rem 0.9rem', borderRadius: '10px', background: 'rgba(245, 185, 66, 0.1)', border: '1px solid rgba(245, 185, 66, 0.3)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Coins size={16} color="#F5B942" />
            <strong style={{ color: '#FFFFFF', fontSize: '0.95rem' }}>{wallet.chrono_tokens} Chrono Tokens</strong>
          </div>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => { playClick(); loadLiveOps(); }}>
            Refresh
          </Button>
        </div>
      </div>

      {actionMsg && (
        <div
          style={{
            padding: '0.8rem 1rem',
            borderRadius: '8px',
            background: actionMsg.type === 'success' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)',
            border: `1px solid ${actionMsg.type === 'success' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
            color: actionMsg.type === 'success' ? '#6ee7b7' : '#fca5a5',
            fontSize: '0.85rem',
          }}
        >
          {actionMsg.text}
        </div>
      )}

      {/* Sub-Navigation Pills */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {SUB_SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <Button
              key={item.id}
              variant={active ? 'cyan' : 'secondary'}
              size="sm"
              icon={Icon}
              onClick={() => { playClick(); setSection(item.id); }}
            >
              {item.label}
            </Button>
          );
        })}
      </div>

      {loading && !data ? (
        <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          Loading synchronized Live Operations data...
        </Card>
      ) : (
        <>
          {section === 'live' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                {activeEvents.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    selected={selectedEvent?.slug === ev.slug}
                    elapsedTick={elapsedTick}
                    onSelect={(clicked) => { playClick(); setSelectedEventSlug(clicked.slug); }}
                  />
                ))}
              </div>

              {selectedEvent && (
                <EventChallengeList
                  event={selectedEvent}
                  elapsedTick={elapsedTick}
                  busyId={busyId}
                  onClaimChallenge={handleClaimChallenge}
                />
              )}

              <EventLeaderboard
                events={activeEvents}
                selectedEventSlug={selectedEventSlug}
                onSelectSlug={setSelectedEventSlug}
                category={lbCategory}
                onSelectCategory={setLbCategory}
                entries={leaderboard}
              />

              <EventNotification
                notifications={data?.notifications || []}
                preferences={data?.notification_preferences || null}
                onMarkRead={handleMarkRead}
                onTogglePreference={handleTogglePreference}
              />
            </div>
          )}

          {section === 'upcoming' && (
            <Card title="Upcoming Scheduled Events" subtitle="Server-scheduled events opening automatically at UTC start times">
              {upcomingEvents.length === 0 ? (
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
                  No upcoming events queued right now. Check back soon.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1rem' }}>
                  {upcomingEvents.map((ev) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      upcoming
                      elapsedTick={elapsedTick}
                    />
                  ))}
                </div>
              )}
            </Card>
          )}

          {section === 'season' && (
            <SeasonalProgress
              season={data?.active_season}
              busyId={busyId}
              onClaimLevel={handleClaimSeasonLevel}
            />
          )}

          {section === 'shop' && (
            <EventShop
              shopItems={data?.shop_items || []}
              vaultRewards={data?.token_vault || []}
              chronoTokens={wallet.chrono_tokens}
              busyId={busyId}
              onPurchaseShopItem={handlePurchaseShopItem}
              onRedeemVaultReward={handleRedeemVaultReward}
            />
          )}

          {section === 'history' && (
            <EventHistory
              archivedEvents={archivedEvents}
              pastSeasons={historyData.past_seasons || []}
              transactions={historyData.currency_ledger || data?.currency_transactions || []}
            />
          )}
        </>
      )}
    </div>
  );
}
