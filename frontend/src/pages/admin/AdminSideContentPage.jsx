import React, { useState, useEffect } from 'react';
import {
  Compass,
  Key,
  Flame,
  Swords,
  Edit,
  Trash2,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Layers,
  Globe,
  Loader2,
  RefreshCw
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import { useAudio } from '../../context/AudioContext';
import axios from 'axios';

const API_BASE = 'http://127.0.0.1:8000/api/admin';

export default function AdminSideContentPage() {
  const { playClick } = useAudio();
  const [activeTab, setActiveTab] = useState('side_missions'); // side_missions | secrets | challenges | ng_plus
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [msg, setMsg] = useState(null);

  // Data states
  const [sideMissions, setSideMissions] = useState([]);
  const [secrets, setSecrets] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [ngPlusProfiles, setNgPlusProfiles] = useState([]);

  // Edit modals
  const [editMission, setEditMission] = useState(null);
  const [editSecret, setEditSecret] = useState(null);
  const [editChallenge, setEditChallenge] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json'
    };
  };

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const headers = getHeaders();

      if (activeTab === 'side_missions') {
        const res = await axios.get(`${API_BASE}/side-missions`, { headers });
        if (res.data?.success) setSideMissions(res.data.side_missions || []);
      } else if (activeTab === 'secrets') {
        const res = await axios.get(`${API_BASE}/secrets`, { headers });
        if (res.data?.success) setSecrets(res.data.secrets || []);
      } else if (activeTab === 'challenges') {
        const res = await axios.get(`${API_BASE}/challenges`, { headers });
        if (res.data?.success) setChallenges(res.data.challenges || []);
      } else if (activeTab === 'ng_plus') {
        const res = await axios.get(`${API_BASE}/ng-plus`, { headers });
        if (res.data?.success) setNgPlusProfiles(res.data.profiles || []);
      }
    } catch {
      // Fallback graceful handler
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [activeTab]);

  const showFeedback = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  };

  // --- Handlers: Side Mission Save ---
  const handleSaveMission = async (e) => {
    e.preventDefault();
    if (!editMission || submitting) return;
    setSubmitting(true);
    try {
      const res = await axios.put(
        `${API_BASE}/side-missions/${editMission.id}`,
        {
          title: editMission.title,
          description: editMission.description,
          xp_reward: parseInt(editMission.xp_reward, 10),
          is_active: !!editMission.is_active,
          location_hint: editMission.location_hint
        },
        { headers: getHeaders() }
      );
      if (res.data?.success) {
        showFeedback('Side Mission updated successfully!');
        setEditMission(null);
        fetchData();
      }
    } catch {
      showFeedback('Failed to update side mission', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Handlers: Secret Save ---
  const handleSaveSecret = async (e) => {
    e.preventDefault();
    if (!editSecret || submitting) return;
    setSubmitting(true);
    try {
      const res = await axios.put(
        `${API_BASE}/secrets/${editSecret.id}`,
        {
          title: editSecret.title,
          description: editSecret.description,
          discovery_radius: parseFloat(editSecret.discovery_radius),
          xp_reward: parseInt(editSecret.xp_reward, 10),
          location_hint: editSecret.location_hint
        },
        { headers: getHeaders() }
      );
      if (res.data?.success) {
        showFeedback('Environmental Secret updated!');
        setEditSecret(null);
        fetchData();
      }
    } catch {
      showFeedback('Failed to update secret', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Handlers: Challenge Save ---
  const handleSaveChallenge = async (e) => {
    e.preventDefault();
    if (!editChallenge || submitting) return;
    setSubmitting(true);
    try {
      const res = await axios.put(
        `${API_BASE}/challenges/${editChallenge.id}`,
        {
          title: editChallenge.title,
          description: editChallenge.description,
          time_limit_seconds: parseInt(editChallenge.time_limit_seconds, 10),
          xp_reward: parseInt(editChallenge.xp_reward, 10),
          difficulty_modifier: parseFloat(editChallenge.difficulty_modifier || 1.0)
        },
        { headers: getHeaders() }
      );
      if (res.data?.success) {
        showFeedback('Replay Challenge updated!');
        setEditChallenge(null);
        fetchData();
      }
    } catch {
      showFeedback('Failed to update challenge', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', color: '#FFFFFF', fontWeight: 800, margin: 0, letterSpacing: '0.02em' }}>
            Replayability & Side Content Architecture
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', margin: '0.25rem 0 0 0' }}>
            Live administrative matrix for Side Quests, Secrets, Boss/Speedrun Challenges, and New Game+ Profiles.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {msg && (
            <Badge variant={msg.type === 'error' ? 'danger' : 'green'} size="md">
              {msg.text}
            </Badge>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={refreshing ? Loader2 : RefreshCw}
            onClick={() => { playClick(); fetchData(); }}
            disabled={refreshing}
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '0.5rem', overflowX: 'auto' }}>
        <button
          onClick={() => { playClick(); setActiveTab('side_missions'); }}
          style={{
            padding: '0.6rem 1.1rem',
            borderRadius: '6px',
            border: activeTab === 'side_missions' ? '1px solid var(--border-cyan)' : '1px solid transparent',
            background: activeTab === 'side_missions' ? 'rgba(0, 217, 255, 0.12)' : 'transparent',
            color: activeTab === 'side_missions' ? 'var(--color-cyan)' : 'var(--color-text-dim)',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Compass size={16} />
          Side Missions (14)
        </button>

        <button
          onClick={() => { playClick(); setActiveTab('secrets'); }}
          style={{
            padding: '0.6rem 1.1rem',
            borderRadius: '6px',
            border: activeTab === 'secrets' ? '1px solid #F5B942' : '1px solid transparent',
            background: activeTab === 'secrets' ? 'rgba(245, 185, 66, 0.12)' : 'transparent',
            color: activeTab === 'secrets' ? '#F5B942' : 'var(--color-text-dim)',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Key size={16} />
          Environmental Secrets (8)
        </button>

        <button
          onClick={() => { playClick(); setActiveTab('challenges'); }}
          style={{
            padding: '0.6rem 1.1rem',
            borderRadius: '6px',
            border: activeTab === 'challenges' ? '1px solid var(--border-purple)' : '1px solid transparent',
            background: activeTab === 'challenges' ? 'rgba(112, 71, 255, 0.16)' : 'transparent',
            color: activeTab === 'challenges' ? '#C084FC' : 'var(--color-text-dim)',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Swords size={16} />
          Replay Challenges (6)
        </button>

        <button
          onClick={() => { playClick(); setActiveTab('ng_plus'); }}
          style={{
            padding: '0.6rem 1.1rem',
            borderRadius: '6px',
            border: activeTab === 'ng_plus' ? '1px solid #EF4444' : '1px solid transparent',
            background: activeTab === 'ng_plus' ? 'rgba(239, 68, 68, 0.12)' : 'transparent',
            color: activeTab === 'ng_plus' ? '#F87171' : 'var(--color-text-dim)',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Flame size={16} />
          New Game+ Profiles
        </button>
      </div>

      {/* --- TAB 1: SIDE MISSIONS --- */}
      {activeTab === 'side_missions' && (
        <Card variant="glass">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>World</th>
                  <th style={{ padding: '0.75rem' }}>Side Mission</th>
                  <th style={{ padding: '0.75rem' }}>Key / Identifier</th>
                  <th style={{ padding: '0.75rem' }}>Type</th>
                  <th style={{ padding: '0.75rem' }}>XP Reward</th>
                  <th style={{ padding: '0.75rem' }}>Status</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sideMissions.map((m) => (
                  <tr key={m.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <Badge variant={m.world_id === 'world_1' ? 'cyan' : m.world_id === 'world_2' ? 'violet' : m.world_id === 'world_3' ? 'gold' : 'danger'} size="sm">
                        {m.world_id?.toUpperCase()}
                      </Badge>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#FFFFFF', fontWeight: 600 }}>
                      {m.title}
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>
                        {m.location_hint || 'No hint configured'}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: 'var(--color-cyan)', fontSize: '0.78rem' }}>
                      {m.mission_key}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {m.mission_type}
                    </td>
                    <td style={{ padding: '0.75rem', color: '#F5B942', fontWeight: 700 }}>
                      +{m.xp_reward} XP
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      {m.is_active ? (
                        <Badge variant="green" size="sm">ACTIVE</Badge>
                      ) : (
                        <Badge variant="secondary" size="sm">INACTIVE</Badge>
                      )}
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Edit}
                        onClick={() => { playClick(); setEditMission(m); }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* --- TAB 2: SECRETS --- */}
      {activeTab === 'secrets' && (
        <Card variant="glass">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>World</th>
                  <th style={{ padding: '0.75rem' }}>Secret Title</th>
                  <th style={{ padding: '0.75rem' }}>Secret Key</th>
                  <th style={{ padding: '0.75rem' }}>Radius</th>
                  <th style={{ padding: '0.75rem' }}>XP Reward</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {secrets.map((s) => (
                  <tr key={s.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <Badge variant="gold" size="sm">
                        {s.world_id?.toUpperCase()}
                      </Badge>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#FFFFFF', fontWeight: 600 }}>
                      {s.title}
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>
                        Hint: {s.location_hint}
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', fontFamily: 'monospace', color: '#F5B942', fontSize: '0.78rem' }}>
                      {s.secret_key}
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {s.discovery_radius}m
                    </td>
                    <td style={{ padding: '0.75rem', color: '#F5B942', fontWeight: 700 }}>
                      +{s.xp_reward} XP
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Edit}
                        onClick={() => { playClick(); setEditSecret(s); }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* --- TAB 3: CHALLENGES --- */}
      {activeTab === 'challenges' && (
        <Card variant="glass">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>Type</th>
                  <th style={{ padding: '0.75rem' }}>Challenge Name</th>
                  <th style={{ padding: '0.75rem' }}>Time Limit</th>
                  <th style={{ padding: '0.75rem' }}>Difficulty</th>
                  <th style={{ padding: '0.75rem' }}>XP</th>
                  <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {challenges.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <Badge variant="violet" size="sm">
                        {c.challenge_type?.toUpperCase()}
                      </Badge>
                    </td>
                    <td style={{ padding: '0.75rem', color: '#FFFFFF', fontWeight: 600 }}>
                      {c.title}
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>
                        Target: {c.target_type} ({c.target_id})
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {c.time_limit_seconds ? `${c.time_limit_seconds}s` : 'No Limit'}
                    </td>
                    <td style={{ padding: '0.75rem', color: '#EF4444', fontWeight: 700 }}>
                      x{c.difficulty_modifier || '1.0'}
                    </td>
                    <td style={{ padding: '0.75rem', color: '#F5B942', fontWeight: 700 }}>
                      +{c.xp_reward} XP
                    </td>
                    <td style={{ padding: '0.75rem', textAlign: 'right' }}>
                      <Button
                        variant="secondary"
                        size="xs"
                        icon={Edit}
                        onClick={() => { playClick(); setEditChallenge(c); }}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* --- TAB 4: NEW GAME+ PROFILES --- */}
      {activeTab === 'ng_plus' && (
        <Card variant="glass">
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.1)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '0.75rem' }}>User ID</th>
                  <th style={{ padding: '0.75rem' }}>Slot</th>
                  <th style={{ padding: '0.75rem' }}>Cycle</th>
                  <th style={{ padding: '0.75rem' }}>Scaling</th>
                  <th style={{ padding: '0.75rem' }}>Carried Unlocks</th>
                  <th style={{ padding: '0.75rem' }}>Activated At</th>
                </tr>
              </thead>
              <tbody>
                {ngPlusProfiles.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      No active New Game+ continuum profiles recorded yet.
                    </td>
                  </tr>
                ) : (
                  ngPlusProfiles.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)' }}>
                      <td style={{ padding: '0.75rem', color: '#FFFFFF', fontWeight: 600 }}>
                        User #{p.user_id}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <Badge variant="cyan" size="sm">Slot {p.save_slot || 4}</Badge>
                      </td>
                      <td style={{ padding: '0.75rem', color: '#EF4444', fontWeight: 700 }}>
                        NG+{p.cycle}
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        +{Math.round(((p.difficulty_modifier || 1.35) - 1) * 100)}% DMG/HP
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--color-text-dim)', fontSize: '0.78rem' }}>
                        Abilities, Lore, XP, Achievements preserved
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        {new Date(p.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* --- EDIT MODAL: SIDE MISSION --- */}
      {editMission && (
        <Modal
          isOpen={true}
          onClose={() => setEditMission(null)}
          title={`Edit Side Mission: ${editMission.title}`}
          maxWidth="520px"
        >
          <form onSubmit={handleSaveMission} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Mission Title
              </label>
              <input
                type="text"
                value={editMission.title}
                onChange={(e) => setEditMission({ ...editMission, title: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Description
              </label>
              <textarea
                value={editMission.description}
                onChange={(e) => setEditMission({ ...editMission, description: e.target.value })}
                rows={3}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Location Hint
              </label>
              <input
                type="text"
                value={editMission.location_hint || ''}
                onChange={(e) => setEditMission({ ...editMission, location_hint: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  XP Reward
                </label>
                <input
                  type="number"
                  value={editMission.xp_reward}
                  onChange={(e) => setEditMission({ ...editMission, xp_reward: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    color: '#FFFFFF'
                  }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#FFFFFF', fontSize: '0.85rem' }}>
                  <input
                    type="checkbox"
                    checked={!!editMission.is_active}
                    onChange={(e) => setEditMission({ ...editMission, is_active: e.target.checked })}
                  />
                  Active in Game
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <Button variant="secondary" size="md" onClick={() => setEditMission(null)}>
                Cancel
              </Button>
              <Button variant="cyan" size="md" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* --- EDIT MODAL: SECRET --- */}
      {editSecret && (
        <Modal
          isOpen={true}
          onClose={() => setEditSecret(null)}
          title={`Edit Environmental Secret: ${editSecret.title}`}
          maxWidth="500px"
        >
          <form onSubmit={handleSaveSecret} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Secret Title
              </label>
              <input
                type="text"
                value={editSecret.title}
                onChange={(e) => setEditSecret({ ...editSecret, title: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Location Hint
              </label>
              <input
                type="text"
                value={editSecret.location_hint || ''}
                onChange={(e) => setEditSecret({ ...editSecret, location_hint: e.target.value })}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  Discovery Radius (meters)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={editSecret.discovery_radius}
                  onChange={(e) => setEditSecret({ ...editSecret, discovery_radius: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    color: '#FFFFFF'
                  }}
                />
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  XP Reward
                </label>
                <input
                  type="number"
                  value={editSecret.xp_reward}
                  onChange={(e) => setEditSecret({ ...editSecret, xp_reward: e.target.value })}
                  required
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    color: '#FFFFFF'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <Button variant="secondary" size="md" onClick={() => setEditSecret(null)}>
                Cancel
              </Button>
              <Button variant="cyan" size="md" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Secret'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* --- EDIT MODAL: CHALLENGE --- */}
      {editChallenge && (
        <Modal
          isOpen={true}
          onClose={() => setEditChallenge(null)}
          title={`Edit Replay Challenge: ${editChallenge.title}`}
          maxWidth="500px"
        >
          <form onSubmit={handleSaveChallenge} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                Challenge Title
              </label>
              <input
                type="text"
                value={editChallenge.title}
                onChange={(e) => setEditChallenge({ ...editChallenge, title: e.target.value })}
                required
                style={{
                  width: '100%',
                  padding: '0.6rem 0.8rem',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '4px',
                  color: '#FFFFFF'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  Time Limit (Seconds)
                </label>
                <input
                  type="number"
                  value={editChallenge.time_limit_seconds || 0}
                  onChange={(e) => setEditChallenge({ ...editChallenge, time_limit_seconds: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    color: '#FFFFFF'
                  }}
                />
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem', display: 'block' }}>
                  Difficulty Multiplier
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={editChallenge.difficulty_modifier || 1.0}
                  onChange={(e) => setEditChallenge({ ...editChallenge, difficulty_modifier: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.8rem',
                    background: 'rgba(0, 0, 0, 0.4)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '4px',
                    color: '#FFFFFF'
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <Button variant="secondary" size="md" onClick={() => setEditChallenge(null)}>
                Cancel
              </Button>
              <Button variant="cyan" size="md" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Challenge'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
