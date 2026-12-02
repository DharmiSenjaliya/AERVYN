import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Layers,
  Globe,
  Lock,
  CheckCircle2,
  Compass,
  Sparkles,
  Play,
  ShieldCheck,
  Puzzle,
  Award
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useBranding } from '../../context/BrandingContext';

const TimelessCityScenePlaceholder = lazy(() => import('../../game/scenes/TimelessCityScenePlaceholder'));

/**
 * Player Content Expansions Hub (/player/expansions)
 * Strictly displays ONLY published expansion modules whose feature flags & UTC
 * release windows are active. Unreleased/draft modules never appear here.
 * Fully inherits white-label product branding, colors, and mobile controls.
 */
export default function ExpansionsPage() {
  const { branding, features } = useBranding();
  const [modules, setModules] = useState([]);
  const [entitlements, setEntitlements] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [activePreviewWorld, setActivePreviewWorld] = useState(null);
  const [puzzleAnswer, setPuzzleAnswer] = useState('');
  const [actionNotice, setActionNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadHub = async () => {
    setLoading(true);
    try {
      const [modRes, entRes] = await Promise.all([
        api.get('/expansions/modules'),
        api.get('/expansions/entitlements'),
      ]);
      setModules(modRes.data?.modules || []);
      setEntitlements(entRes.data?.entitlements || []);
    } catch (err) {
      setActionNotice({ type: 'error', text: err.userFriendlyMessage || 'Unable to load expansion registry.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
  }, []);

  const openModule = async (moduleKey) => {
    setActionNotice(null);
    try {
      const res = await api.get(`/expansions/modules/${moduleKey}`);
      setSelectedDetail(res.data);
    } catch (err) {
      setActionNotice({ type: 'error', text: err.userFriendlyMessage || 'Access denied or module unavailable.' });
    }
  };

  const handleTransitionMission = async (missionKey, targetState) => {
    try {
      const res = await api.post(`/expansions/missions/${missionKey}/transition`, {
        target_state: targetState,
        save_slot: 1,
      });
      setActionNotice({
        type: 'success',
        text: `Mission updated to ${res.data.data.current_state} (+${res.data.data.xp_awarded} XP).`,
      });
      if (selectedDetail?.module?.module_key) {
        await openModule(selectedDetail.module.module_key);
      }
    } catch (err) {
      setActionNotice({ type: 'error', text: err.userFriendlyMessage || 'Mission transition blocked.' });
    }
  };

  const handleAttemptPuzzle = async (puzzleKey) => {
    try {
      const res = await api.post(`/expansions/puzzles/${puzzleKey}/attempt`, {
        solution: puzzleAnswer,
        save_slot: 1,
      });
      const d = res.data.data;
      setActionNotice({
        type: d.solved ? 'success' : 'error',
        text: d.solved ? `Puzzle solved! (+${d.xp_awarded} XP)` : `Incorrect sequence (Attempt #${d.attempts}).`,
      });
      if (d.solved && selectedDetail?.module?.module_key) {
        await openModule(selectedDetail.module.module_key);
      }
    } catch (err) {
      setActionNotice({ type: 'error', text: err.userFriendlyMessage || 'Puzzle attempt failed.' });
    }
  };

  const handleCollectItem = async (collectibleKey) => {
    try {
      const res = await api.post(`/expansions/collectibles/${collectibleKey}/collect`, { save_slot: 1 });
      const d = res.data.data;
      setActionNotice({
        type: 'success',
        text: d.already_collected ? 'Already discovered in this save slot.' : `Artifact discovered! (+${d.xp_awarded} XP)`,
      });
      if (selectedDetail?.module?.module_key) {
        await openModule(selectedDetail.module.module_key);
      }
    } catch (err) {
      setActionNotice({ type: 'error', text: err.userFriendlyMessage || 'Collectible check failed.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* White-Label Compatible Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <Badge variant="info" size="sm">MODULAR EXPANSION HUB • {branding?.product_name || 'AERVYN'}</Badge>
          <h1 style={{ margin: '6px 0 4px', fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', fontWeight: 800 }}>
            Content Expansions & Worlds
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Optional published story expansions and worlds. Your core campaign progress and saves remain untouched.
          </p>
        </div>
        <Button variant="secondary" onClick={loadHub}>Refresh Catalog</Button>
      </div>

      {actionNotice && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: actionNotice.type === 'error' ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
            border: `1px solid ${actionNotice.type === 'error' ? '#EF4444' : '#10B981'}55`,
            color: actionNotice.type === 'error' ? '#FCA5A5' : '#6EE7B7',
            fontSize: '0.9rem',
          }}
        >
          {actionNotice.text}
        </div>
      )}

      {loading ? (
        <Card><p style={{ margin: 0, color: 'var(--color-text-muted)' }}>Loading expansion registry...</p></Card>
      ) : !features?.expansion_enabled || modules.length === 0 ? (
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap' }}>
            <Layers size={26} color={branding?.primary_color || '#00D9FF'} />
            <div style={{ flex: 1, minWidth: '220px' }}>
              <h2 style={{ margin: '0 0 6px', fontSize: '1.1rem' }}>No Expansion Modules Currently Published</h2>
              <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem', lineHeight: 1.55 }}>
                The v1.2 modular content architecture is active and ready. Draft or in-development expansion modules remain hidden until published by administrators. All v1.0 / v1.1 campaign worlds and Live Operations continue operating normally.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          {modules.map((mod) => {
            const hasAccess = mod.entitlement?.has_access;
            return (
              <Card key={mod.module_key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <Badge variant={hasAccess ? 'success' : 'warning'}>{mod.access_model.toUpperCase()}</Badge>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>v{mod.version}</span>
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700 }}>{mod.title}</h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'var(--color-text-muted)', lineHeight: 1.45 }}>
                  {mod.description}
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
                  <span>Worlds: {mod.worlds_count}</span>
                  <span>Chapters: {mod.chapters_count}</span>
                  <span>Missions: {mod.missions_count}</span>
                </div>
                {hasAccess ? (
                  <Button variant="primary" fullWidth onClick={() => openModule(mod.module_key)}>
                    <Play size={15} /> Open Expansion Module
                  </Button>
                ) : (
                  <Button variant="secondary" fullWidth disabled>
                    <Lock size={15} /> Entitlement Required ({mod.entitlement?.status})
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Selected Published Expansion Detail */}
      {selectedDetail && (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <Badge variant="info">{selectedDetail.module.content_type}</Badge>
              <h2 style={{ margin: '6px 0 0', fontSize: '1.3rem' }}>{selectedDetail.module.title}</h2>
            </div>
            <div style={{ fontSize: '13px', color: '#38BDF8', fontWeight: 600 }}>
              Expansion XP: {selectedDetail.player_state?.expansion_xp || 0} | Flags: {(selectedDetail.player_state?.story_flags || []).length}
            </div>
          </div>

          {selectedDetail.worlds?.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Globe size={16} /> Worlds
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedDetail.worlds.map((w) => (
                  <div key={w.world_key} style={{ padding: '12px', borderRadius: '8px', background: 'rgba(15,23,42,0.7)', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <strong>{w.name}</strong> <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>({w.timeline_label})</span>
                        <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>{w.description}</p>
                      </div>
                      {w.world_key === 'timeless_city' && features?.timeless_city_enabled && (
                        <Button size="sm" onClick={() => setActivePreviewWorld(w)}>Launch Scene Hook</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePreviewWorld && (
            <div style={{ height: '380px', marginBottom: '16px' }}>
              <Suspense fallback={<div style={{ padding: '20px' }}>Loading world chunk...</div>}>
                <TimelessCityScenePlaceholder worldConfig={activePreviewWorld} onExit={() => setActivePreviewWorld(null)} />
              </Suspense>
            </div>
          )}

          {selectedDetail.missions?.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Compass size={16} /> Missions
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedDetail.missions.map((m) => {
                  const st = selectedDetail.player_state?.mission_states?.[m.mission_key] || 'available';
                  return (
                    <div key={m.mission_key} style={{ padding: '10px 12px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <span style={{ fontWeight: 600 }}>{m.title}</span>{' '}
                        <Badge variant="default" size="sm">{m.mission_type}</Badge>{' '}
                        <Badge variant="info" size="sm">{st}</Badge>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {st === 'available' && <Button size="sm" onClick={() => handleTransitionMission(m.mission_key, 'active')}>Accept</Button>}
                        {st === 'active' && <Button size="sm" onClick={() => handleTransitionMission(m.mission_key, 'objective_complete')}>Complete Objective</Button>}
                        {st === 'objective_complete' && <Button size="sm" onClick={() => handleTransitionMission(m.mission_key, 'mission_complete')}>Finish (+{m.xp_reward} XP)</Button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedDetail.entities?.some((e) => e.entity_type === 'puzzle') && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Puzzle size={16} /> Server-Validated Puzzles
              </h3>
              {selectedDetail.entities.filter((e) => e.entity_type === 'puzzle').map((p) => (
                <div key={p.entity_key} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ minWidth: '180px' }}>{p.title}</span>
                  <input
                    type="text"
                    value={puzzleAnswer}
                    onChange={(e) => setPuzzleAnswer(e.target.value)}
                    placeholder="Enter cipher answer"
                    style={{ padding: '6px 10px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}
                  />
                  <Button size="sm" onClick={() => handleAttemptPuzzle(p.entity_key)}>Verify Solution</Button>
                </div>
              ))}
            </div>
          )}

          {selectedDetail.entities?.some((e) => e.entity_type === 'collectible') && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Sparkles size={16} /> Collectibles
              </h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selectedDetail.entities.filter((e) => e.entity_type === 'collectible').map((c) => {
                  const found = (selectedDetail.player_state?.discovered_collectibles || []).includes(c.entity_key);
                  return (
                    <Button key={c.entity_key} size="sm" variant={found ? 'secondary' : 'primary'} onClick={() => handleCollectItem(c.entity_key)}>
                      {found ? <CheckCircle2 size={14} /> : null} {c.title}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedDetail.entities?.some((e) => e.entity_type === 'achievement') && (
            <div>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Award size={16} /> Expansion Achievements
              </h3>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {selectedDetail.entities.filter((e) => e.entity_type === 'achievement').map((a) => {
                  const unlocked = (selectedDetail.player_state?.unlocked_achievements || []).includes(a.entity_key);
                  return (
                    <Badge key={a.entity_key} variant={unlocked ? 'success' : 'default'}>
                      {a.title} ({unlocked ? 'Unlocked' : 'Locked'})
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Player Entitlements Record */}
      <Card>
        <h3 style={{ margin: '0 0 8px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={17} /> Active Content Entitlements
        </h3>
        {entitlements.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
            No paid/licensed DLC entitlements recorded on this account yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {entitlements.map((e, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '8px 12px', borderRadius: '6px', background: 'rgba(15,23,42,0.5)' }}>
                <span><strong>{e.module_title || e.module_key}</strong> ({e.entitlement_type})</span>
                <Badge variant={e.status === 'active' ? 'success' : 'warning'}>{e.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
