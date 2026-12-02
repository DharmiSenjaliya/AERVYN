import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  Layers,
  Globe,
  Scroll,
  Users,
  ShieldCheck,
  Eye,
  BarChart3,
  Plus,
  RotateCcw,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

const TimelessCityScenePlaceholder = lazy(() => import('../../game/scenes/TimelessCityScenePlaceholder'));

export default function AdminExpansionsPage() {
  const [activeTab, setActiveTab] = useState('modules');
  const [overview, setOverview] = useState({ modules: [], worlds: [], chapters: [], missions: [], entities: [], enums: {} });
  const [entitlements, setEntitlements] = useState([]);
  const [features, setFeatures] = useState({});
  const [analytics, setAnalytics] = useState(null);
  const [analyticsFilters, setAnalyticsFilters] = useState({ module_key: '', world_key: '', mission_key: '' });
  const [previewData, setPreviewData] = useState(null);
  const [versionsMap, setVersionsMap] = useState({});
  const [notice, setNotice] = useState(null);

  // Forms
  const [modForm, setModForm] = useState({
    module_key: '',
    title: '',
    version: '1.2.0',
    content_type: 'story_expansion',
    access_model: 'optional_dlc',
    description: '',
    feature_flag_key: 'expansion_enabled',
  });
  const [entForm, setEntForm] = useState({ email: '', module_id: '', entitlement_type: 'optional_dlc', source: 'admin_grant' });
  const [entityForm, setEntityForm] = useState({
    module_id: '',
    entity_type: 'npc',
    entity_key: '',
    title: '',
    description: '',
  });

  const loadAll = async () => {
    try {
      const [ovRes, entRes, featRes, anRes] = await Promise.all([
        api.get('/admin/expansions/overview'),
        api.get('/admin/expansions/entitlements'),
        api.get('/admin/features'),
        api.get('/admin/expansions/analytics', { params: analyticsFilters }),
      ]);
      const ov = ovRes.data;
      setOverview(ov);
      setEntitlements(entRes.data?.entitlements || []);
      setFeatures(featRes.data?.features || {});
      setAnalytics(anRes.data?.analytics || null);
      if (ov.modules?.length && !entForm.module_id) {
        const firstId = String(ov.modules[0].id);
        setEntForm((f) => ({ ...f, module_id: firstId }));
        setEntityForm((f) => ({ ...f, module_id: firstId }));
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Failed to load v1.2 expansion console.' });
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateModule = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/expansions/modules', modForm);
      setModForm({ ...modForm, module_key: '', title: '', description: '' });
      setNotice({ type: 'success', text: 'Expansion module created in Draft status.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Failed to create module.' });
    }
  };

  const handleTransitionStatus = async (moduleId, status) => {
    try {
      await api.post(`/admin/expansions/modules/${moduleId}/status`, { status, cascade_children: false });
      setNotice({ type: 'success', text: `Module transitioned cleanly to '${status}'.` });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Status transition failed.' });
    }
  };

  const loadVersions = async (moduleId) => {
    try {
      const res = await api.get(`/admin/expansions/modules/${moduleId}/versions`);
      setVersionsMap((m) => ({ ...m, [moduleId]: res.data.versions || [] }));
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Could not load version history.' });
    }
  };

  const handleRollback = async (moduleId, versionId) => {
    try {
      await api.post(`/admin/expansions/modules/${moduleId}/rollback/${versionId}`);
      setNotice({ type: 'success', text: 'Rolled back module safely to selected version snapshot.' });
      await loadVersions(moduleId);
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Rollback failed.' });
    }
  };

  const handleCreateEntity = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/expansions/entities', entityForm);
      setEntityForm({ ...entityForm, entity_key: '', title: '', description: '' });
      setNotice({ type: 'success', text: 'Expansion entity registered.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Entity creation failed.' });
    }
  };

  const handleGrantEntitlement = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/expansions/entitlements', entForm);
      setEntForm({ ...entForm, email: '' });
      setNotice({ type: 'success', text: 'Entitlement granted cleanly.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Failed to grant entitlement.' });
    }
  };

  const handleRevokeEntitlement = async (id) => {
    try {
      await api.post(`/admin/expansions/entitlements/${id}/revoke`);
      setNotice({ type: 'success', text: 'Entitlement revoked.' });
      await loadAll();
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Revoke failed.' });
    }
  };

  const handleToggleFlag = async (flagKey) => {
    try {
      const next = !features[flagKey];
      await api.put('/admin/features', { features: { [flagKey]: next } });
      setFeatures((prev) => ({ ...prev, [flagKey]: next }));
      setNotice({ type: 'success', text: `Feature flag '${flagKey}' set to ${next ? 'ENABLED' : 'DISABLED'}.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Feature flag update failed.' });
    }
  };

  const handleOpenPreview = async (moduleId) => {
    try {
      const res = await api.get(`/admin/expansions/modules/${moduleId}/preview`);
      setPreviewData(res.data);
      setActiveTab('preview');
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Failed to launch isolated preview.' });
    }
  };

  const handleSimulatePreview = async (action, targetKey = null, value = null) => {
    if (!previewData?.module?.id) return;
    try {
      await api.post(`/admin/expansions/modules/${previewData.module.id}/preview-simulate`, {
        action,
        target_key: targetKey,
        value,
      });
      await handleOpenPreview(previewData.module.id);
      setNotice({ type: 'success', text: `Isolated preview action '${action}' executed (live player saves untouched).` });
    } catch (err) {
      setNotice({ type: 'error', text: err.userFriendlyMessage || 'Preview simulation failed.' });
    }
  };

  const tabs = [
    { id: 'modules', label: 'Modules & Versioning', icon: Layers },
    { id: 'worlds', label: 'Worlds, Chapters & Missions', icon: Globe },
    { id: 'entities', label: 'NPCs, Bosses & Entities', icon: Users },
    { id: 'entitlements', label: 'Entitlements & Flags', icon: ShieldCheck },
    { id: 'preview', label: 'Isolated Preview & Analytics', icon: BarChart3 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <Badge variant="info">V1.2 ARCHITECTURE STUDIO</Badge>
          <h1 style={{ margin: '6px 0 4px', fontSize: 'clamp(1.35rem, 2.4vw, 1.85rem)', fontWeight: 800 }}>
            Content Expansion & DLC Manager
          </h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            Modular lifecycle control for expansions, worlds, missions, entities, versioning, entitlements, isolated preview, and analytics.
          </p>
        </div>
        <Button variant="secondary" onClick={loadAll}>Sync Overview</Button>
      </div>

      {notice && (
        <div style={{ padding: '10px 14px', borderRadius: '8px', background: notice.type === 'error' ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)', border: `1px solid ${notice.type === 'error' ? '#EF4444' : '#10B981'}55`, color: notice.type === 'error' ? '#FCA5A5' : '#6EE7B7', fontSize: '0.88rem' }}>
          {notice.text}
        </div>
      )}

      {/* Responsive Tab Bar */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <Button key={t.id} variant={active ? 'primary' : 'secondary'} size="sm" onClick={() => setActiveTab(t.id)}>
              <Icon size={14} /> {t.label}
            </Button>
          );
        })}
      </div>

      {/* TAB 1: Modules & Lifecycle */}
      {activeTab === 'modules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Plus size={16} /> Register New Expansion Module
            </h2>
            <form onSubmit={handleCreateModule} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
              <input required placeholder="module_key (snake_case)" value={modForm.module_key} onChange={(e) => setModForm({ ...modForm, module_key: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }} />
              <input required placeholder="Display Title" value={modForm.title} onChange={(e) => setModForm({ ...modForm, title: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }} />
              <select value={modForm.content_type} onChange={(e) => setModForm({ ...modForm, content_type: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {(overview.enums?.content_types || ['story_expansion']).map((ct) => <option key={ct} value={ct}>{ct}</option>)}
              </select>
              <select value={modForm.access_model} onChange={(e) => setModForm({ ...modForm, access_model: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {(overview.enums?.access_models || ['free', 'optional_dlc']).map((am) => <option key={am} value={am}>{am}</option>)}
              </select>
              <Button type="submit" size="sm">Create Draft Module</Button>
            </form>
          </Card>

          {overview.modules.map((mod) => (
            <Card key={mod.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <Badge variant={mod.status === 'published' ? 'success' : 'warning'}>{mod.status.toUpperCase()}</Badge>{' '}
                  <Badge variant="default">v{mod.version}</Badge>{' '}
                  <Badge variant="info">{mod.access_model}</Badge>
                  <h3 style={{ margin: '8px 0 4px' }}>{mod.title} <small style={{ color: 'var(--color-text-muted)' }}>({mod.module_key})</small></h3>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>{mod.description}</p>
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <Button size="sm" variant="secondary" onClick={() => handleOpenPreview(mod.id)}><Eye size={14} /> Isolated Preview</Button>
                  <Button size="sm" variant="secondary" onClick={() => loadVersions(mod.id)}><RotateCcw size={14} /> Versions</Button>
                  {['draft', 'in_development', 'qa', 'published', 'unpublished', 'archived'].map((st) => (
                    <Button key={st} size="sm" variant={mod.status === st ? 'primary' : 'secondary'} onClick={() => handleTransitionStatus(mod.id, st)}>
                      {st}
                    </Button>
                  ))}
                </div>
              </div>

              {versionsMap[mod.id] && (
                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                  <strong style={{ fontSize: '0.88rem' }}>Version History & Rollback:</strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                    {versionsMap[mod.id].map((v) => (
                      <div key={v.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', padding: '6px 10px', background: 'rgba(15,23,42,0.6)', borderRadius: '6px' }}>
                        <span>v{v.version} — {v.change_summary} {v.is_current ? '(CURRENT)' : ''}</span>
                        {!v.is_current && <Button size="sm" variant="secondary" onClick={() => handleRollback(mod.id, v.id)}>Rollback</Button>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* TAB 2: Worlds, Chapters & Missions */}
      {activeTab === 'worlds' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>Worlds ({overview.worlds.length})</h2>
            {overview.worlds.map((w) => (
              <div key={w.id} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', marginBottom: '8px' }}>
                <strong>{w.name}</strong> ({w.world_key}) — <Badge>{w.status}</Badge> • {w.timeline_label}
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>{w.description}</p>
              </div>
            ))}
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>Chapters ({overview.chapters.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
              {overview.chapters.map((c) => (
                <div key={c.id} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{c.title}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>{c.synopsis}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Scroll size={16} /> Expansion Missions ({overview.missions.length})
            </h2>
            {overview.missions.map((m) => (
              <div key={m.id} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <strong>{m.title}</strong> ({m.mission_key}) — <Badge>{m.mission_type}</Badge> <Badge variant="warning">{m.status}</Badge>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '3px' }}>{m.description}</div>
                </div>
                <span style={{ fontSize: '12px', color: '#38BDF8' }}>+{m.xp_reward} XP • {(m.objectives || []).length} Objectives</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* TAB 3: NPCs, Bosses, Puzzles, Collectibles & Achievements */}
      {activeTab === 'entities' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>Add Expansion Entity (NPC, Dialogue, Cutscene, Enemy, Boss, Puzzle, Collectible, Achievement)</h2>
            <form onSubmit={handleCreateEntity} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
              <select value={entityForm.module_id} onChange={(e) => setEntityForm({ ...entityForm, module_id: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {overview.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
              <select value={entityForm.entity_type} onChange={(e) => setEntityForm({ ...entityForm, entity_type: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {(overview.enums?.entity_types || ['npc', 'boss', 'puzzle']).map((et) => <option key={et} value={et}>{et}</option>)}
              </select>
              <input required placeholder="entity_key (snake_case)" value={entityForm.entity_key} onChange={(e) => setEntityForm({ ...entityForm, entity_key: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }} />
              <input required placeholder="Title" value={entityForm.title} onChange={(e) => setEntityForm({ ...entityForm, title: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }} />
              <Button type="submit" size="sm">Create Entity</Button>
            </form>
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>Registered Entities ({overview.entities.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
              {overview.entities.map((ent) => (
                <div key={ent.id} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', border: '1px solid var(--border-subtle)' }}>
                  <Badge variant="info" size="sm">{ent.entity_type}</Badge>{' '}
                  <Badge variant="warning" size="sm">{ent.status}</Badge>
                  <div style={{ fontWeight: 700, marginTop: '6px' }}>{ent.title}</div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>{ent.entity_key}</div>
                  <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>{ent.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: Entitlements & Server Feature Flags */}
      {activeTab === 'entitlements' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sliders size={16} /> Expansion Feature Flags (Server-Controlled)
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {['expansion_enabled', 'timeless_city_enabled', 'new_boss_enabled', 'new_missions_enabled'].map((fk) => (
                <div key={fk} style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{fk}</span>
                  <Button size="sm" variant={features[fk] ? 'primary' : 'secondary'} onClick={() => handleToggleFlag(fk)}>
                    {features[fk] ? 'ON' : 'OFF'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem' }}>Grant Player Content Entitlement</h2>
            <form onSubmit={handleGrantEntitlement} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
              <input required type="email" placeholder="Player email" value={entForm.email} onChange={(e) => setEntForm({ ...entForm, email: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }} />
              <select value={entForm.module_id} onChange={(e) => setEntForm({ ...entForm, module_id: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {overview.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
              <select value={entForm.entitlement_type} onChange={(e) => setEntForm({ ...entForm, entitlement_type: e.target.value })} style={{ padding: '8px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                {(overview.enums?.entitlement_types || ['optional_dlc', 'licensed', 'free']).map((et) => <option key={et} value={et}>{et}</option>)}
              </select>
              <Button type="submit" size="sm">Grant Entitlement</Button>
            </form>

            <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {entitlements.map((e) => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', padding: '8px 10px', borderRadius: '6px', background: 'rgba(15,23,42,0.55)' }}>
                  <span style={{ fontSize: '0.86rem' }}>{e.user?.email} — <strong>{e.module?.title}</strong> ({e.entitlement_type}) • <Badge variant={e.status === 'active' ? 'success' : 'warning'}>{e.status}</Badge></span>
                  {e.status === 'active' && <Button size="sm" variant="secondary" onClick={() => handleRevokeEntitlement(e.id)}>Revoke</Button>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 5: Isolated Preview & Real Expansion Analytics */}
      {activeTab === 'preview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Isolated Admin Sandbox Preview</h2>
              {overview.modules[0] && (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <Button size="sm" onClick={() => handleOpenPreview(overview.modules[0].id)}>Load Preview</Button>
                  {previewData && (
                    <Button size="sm" variant="secondary" onClick={() => handleSimulatePreview('reset_preview')}>Reset Preview State</Button>
                  )}
                </div>
              )}
            </div>
            {previewData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ fontSize: '0.86rem', color: '#38BDF8' }}>
                  Isolated Preview State Active (`is_preview_state = true`): Live player saves & XP are never modified. Preview XP: {previewData.preview_state?.expansion_xp || 0}
                </div>
                <div style={{ height: '360px' }}>
                  <Suspense fallback={<div>Loading Timeless City Concept Hook...</div>}>
                    <TimelessCityScenePlaceholder worldConfig={previewData.module?.worlds?.[0] || null} />
                  </Suspense>
                </div>
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
                Select "Isolated Preview" on any module to inspect worlds, missions, entities, and preview transitions safely.
              </p>
            )}
          </Card>

          <Card>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} /> Expansion Telemetry & Drop-Off Analytics ({analytics?.status_label || 'Loading'})
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <select value={analyticsFilters.module_key} onChange={(e) => setAnalyticsFilters({ ...analyticsFilters, module_key: e.target.value })} style={{ padding: '6px 10px', borderRadius: '6px', background: '#0B1120', color: '#F8FAFC', border: '1px solid var(--border-subtle)' }}>
                <option value="">All Modules</option>
                {overview.modules.map((m) => <option key={m.module_key} value={m.module_key}>{m.title}</option>)}
              </select>
              <Button size="sm" onClick={loadAll}>Apply Filters</Button>
            </div>
            {analytics && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
                <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)' }}><div style={{ fontSize: '11px', color: '#94A3B8' }}>PARTICIPANTS</div><strong style={{ fontSize: '1.2rem' }}>{analytics.summary.unique_participants}</strong></div>
                <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)' }}><div style={{ fontSize: '11px', color: '#94A3B8' }}>MISSION COMPLETIONS</div><strong style={{ fontSize: '1.2rem' }}>{analytics.summary.mission_completions}</strong></div>
                <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)' }}><div style={{ fontSize: '11px', color: '#94A3B8' }}>PUZZLE FAILURES</div><strong style={{ fontSize: '1.2rem' }}>{analytics.summary.puzzle_failures}</strong></div>
                <div style={{ padding: '10px', borderRadius: '8px', background: 'rgba(15,23,42,0.55)' }}><div style={{ fontSize: '11px', color: '#94A3B8' }}>BOSS DEFEAT RATIO</div><strong style={{ fontSize: '1.2rem' }}>{analytics.summary.boss_defeat_ratio_percent ?? 'Insufficient data'}</strong></div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
