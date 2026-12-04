import { useState, useEffect, useCallback } from 'react';
import {
  Globe,
  CheckCircle2,
  AlertTriangle,
  Search,
  RefreshCw,
  Plus,
  Eye,
  Save,
  ShieldCheck
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { useI18n } from '../../context/I18nContext';

const STATUS_BADGE_MAP = {
  published: { variant: 'success', label: 'PUBLISHED' },
  approved: { variant: 'cyan', label: 'APPROVED' },
  pending_review: { variant: 'gold', label: 'PENDING REVIEW' },
  draft: { variant: 'violet', label: 'DRAFT' },
  missing: { variant: 'danger', label: 'MISSING' }
};

export default function AdminLocalizationPage() {
  const { t, language, setLanguage, restoreDefaultLanguage, refreshServerBundle, formatPercent } = useI18n();

  const [loading, setLoading] = useState(true);
  const [languages, setLanguages] = useState([]);
  const [entries, setEntries] = useState([]);
  const [namespaces, setNamespaces] = useState([]);
  const [selectedLang, setSelectedLang] = useState('gu');
  const [statusFilter, setStatusFilter] = useState('all');
  const [namespaceFilter, setNamespaceFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [notice, setNotice] = useState(null);
  const [editingTexts, setEditingTexts] = useState({});
  const [savingKey, setSavingKey] = useState(null);

  // Add new translation key state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNamespace, setNewNamespace] = useState('story');
  const [newKey, setNewKey] = useState('');
  const [newSource, setNewSource] = useState('');
  const [newTranslation, setNewTranslation] = useState('');
  const [newStatus, setNewStatus] = useState('pending_review');

  const fetchLocalizationData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/localization', {
        params: {
          language: selectedLang,
          status: statusFilter,
          namespace: namespaceFilter,
          search: searchTerm
        }
      });
      const data = res.data?.data || {};
      setLanguages(data.languages || []);
      setEntries(data.entries || []);
      setNamespaces(data.namespaces || []);
      const initialEdits = {};
      (data.entries || []).forEach((item) => {
        initialEdits[item.translation_key] = item.translated_text || '';
      });
      setEditingTexts(initialEdits);
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to load localization console.' });
    } finally {
      setLoading(false);
    }
  }, [selectedLang, statusFilter, namespaceFilter, searchTerm]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await fetchLocalizationData();
    })();
    return () => {
      active = false;
    };
  }, [fetchLocalizationData]);

  const handleToggleEnabled = async (lang) => {
    try {
      await api.put(`/admin/localization/languages/${lang.code}`, {
        is_enabled: !lang.is_enabled
      });
      setNotice({ type: 'success', text: `${lang.name} ${lang.is_enabled ? 'disabled' : 'enabled'}.` });
      await fetchLocalizationData();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Cannot update language.' });
    }
  };

  const handleSetDefault = async (lang) => {
    try {
      await api.put(`/admin/localization/languages/${lang.code}`, {
        is_default: true,
        is_enabled: true
      });
      setNotice({ type: 'success', text: `${lang.name} set as default language.` });
      await fetchLocalizationData();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Cannot change default language.' });
    }
  };

  const handleSaveEntry = async (entry, targetStatus = null) => {
    const key = entry.translation_key;
    const textVal = editingTexts[key] ?? entry.translated_text ?? '';
    const statusToSave = targetStatus || (entry.status === 'missing' ? 'pending_review' : entry.status);

    setSavingKey(key);
    try {
      await api.post('/admin/localization/entries', {
        language_code: selectedLang,
        namespace: entry.namespace,
        translation_key: key,
        source_text: entry.source_text,
        translated_text: textVal,
        status: statusToSave
      });
      await refreshServerBundle(selectedLang);
      setNotice({ type: 'success', text: `Saved '${key}' (${selectedLang.toUpperCase()}) as ${statusToSave}.` });
      await fetchLocalizationData();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to save translation entry.' });
    } finally {
      setSavingKey(null);
    }
  };

  const handleAddKeySubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/localization/entries', {
        language_code: selectedLang,
        namespace: newNamespace.trim(),
        translation_key: newKey.trim(),
        source_text: newSource.trim(),
        translated_text: newTranslation.trim(),
        status: newStatus
      });
      setNewKey('');
      setNewSource('');
      setNewTranslation('');
      setShowAddForm(false);
      await refreshServerBundle(selectedLang);
      setNotice({ type: 'success', text: 'New translation key created and saved.' });
      await fetchLocalizationData();
    } catch (err) {
      setNotice({ type: 'error', text: err.response?.data?.message || 'Failed to add key.' });
    }
  };

  const activeLangMeta = languages.find((l) => l.code === selectedLang);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#FFFFFF', margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Globe size={24} style={{ color: 'var(--color-cyan)' }} />
            {t('admin.localizationTitle', 'Localization & Translation Management')}
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            Manage supported languages, default locale, missing-key checks, and translation review workflow.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Badge variant="cyan" size="sm">Previewing: {language.toUpperCase()}</Badge>
          {language !== 'gu' && (
            <Button variant="secondary" size="sm" onClick={() => restoreDefaultLanguage()}>
              Restore Preview to Default (GU)
            </Button>
          )}
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchLocalizationData}>
            Refresh
          </Button>
          <Button variant="cyan" size="sm" icon={Plus} onClick={() => setShowAddForm(!showAddForm)}>
            Add Key
          </Button>
        </div>
      </div>

      {notice && (
        <div
          className="glass-panel"
          role="status"
          style={{
            padding: '0.75rem 1rem',
            borderColor: notice.type === 'success' ? 'var(--color-green)' : 'var(--color-danger)',
            color: notice.type === 'success' ? '#6EE7B7' : '#FCA5A5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.85rem'
          }}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Language Governance Grid */}
      <Card title={t('admin.languageSettings', 'Language Configuration & Completeness')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '1rem' }}>
          {languages.map((lang) => (
            <div
              key={lang.code}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: selectedLang === lang.code ? 'rgba(0, 217, 255, 0.08)' : 'rgba(15, 23, 42, 0.65)',
                border: selectedLang === lang.code ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>
                    {lang.native_name} <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>({lang.code.toUpperCase()})</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    {lang.name} • {lang.direction.toUpperCase()}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  {lang.is_default && <Badge variant="gold" size="sm">DEFAULT</Badge>}
                  <Badge variant={lang.is_enabled ? 'success' : 'danger'} size="sm">
                    {lang.is_enabled ? 'ENABLED' : 'DISABLED'}
                  </Badge>
                </div>
              </div>

              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-secondary)' }}>
                {lang.translation_coverage_note || 'Translation catalog tracked'}
              </div>

              {/* Completeness Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#E2E8F0', marginBottom: '0.2rem' }}>
                  <span>Catalog Coverage: {formatPercent(lang.completeness_percent)}</span>
                  <span>Verified: {formatPercent(lang.verified_percent)}</span>
                </div>
                <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${lang.completeness_percent || 0}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #168CFF, #00D9FF)'
                    }}
                  />
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                  Missing: {lang.status_breakdown?.missing ?? 0} • Pending Review: {lang.status_breakdown?.pending_review ?? 0} • Draft: {lang.status_breakdown?.draft ?? 0}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                <Button variant="secondary" size="sm" onClick={() => setSelectedLang(lang.code)}>
                  Inspect Keys
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Eye}
                  onClick={() => setLanguage(lang.code, false)}
                >
                  Preview
                </Button>
                {!lang.is_default && (
                  <Button variant="ghost" size="sm" onClick={() => handleToggleEnabled(lang)}>
                    {lang.is_enabled ? 'Disable' : 'Enable'}
                  </Button>
                )}
                {!lang.is_default && lang.is_enabled && (
                  <Button variant="ghost" size="sm" onClick={() => handleSetDefault(lang)}>
                    Set Default
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Add Key Form */}
      {showAddForm && (
        <Card title={`Add New Translation Key (${selectedLang.toUpperCase()})`}>
          <form onSubmit={handleAddKeySubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Namespace</label>
              <input
                value={newNamespace}
                onChange={(e) => setNewNamespace(e.target.value)}
                required
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(15,23,42,0.85)', border: '1px solid var(--border-subtle)', borderRadius: '4px', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Translation Key</label>
              <input
                placeholder="e.g. story.new_dialogue_1"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                required
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(15,23,42,0.85)', border: '1px solid var(--border-subtle)', borderRadius: '4px', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>English Source Text</label>
              <input
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                required
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(15,23,42,0.85)', border: '1px solid var(--border-subtle)', borderRadius: '4px', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Localized Text</label>
              <input
                value={newTranslation}
                onChange={(e) => setNewTranslation(e.target.value)}
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(15,23,42,0.85)', border: '1px solid var(--border-subtle)', borderRadius: '4px', color: '#FFFFFF' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Workflow Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                style={{ width: '100%', padding: '0.5rem', background: 'rgba(15,23,42,0.85)', border: '1px solid var(--border-subtle)', borderRadius: '4px', color: '#FFFFFF' }}
              >
                <option value="draft">Draft</option>
                <option value="pending_review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
              <Button type="submit" variant="cyan" size="sm">Create Key</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Translation Editor & Workflow Filters */}
      <Card title={`Translation Workflow — ${activeLangMeta?.native_name || selectedLang.toUpperCase()}`}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', alignItems: 'center' }}>
          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            aria-label="Target Language"
            style={{ padding: '0.45rem 0.7rem', background: 'rgba(15,23,42,0.9)', border: '1px solid var(--border-cyan)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.82rem' }}
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native_name} ({l.code.toUpperCase()})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Status Filter"
            style={{ padding: '0.45rem 0.7rem', background: 'rgba(15,23,42,0.9)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.82rem' }}
          >
            <option value="all">All Workflow States</option>
            <option value="missing">Missing Translations Only</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
          </select>

          <select
            value={namespaceFilter}
            onChange={(e) => setNamespaceFilter(e.target.value)}
            aria-label="Namespace Filter"
            style={{ padding: '0.45rem 0.7rem', background: 'rgba(15,23,42,0.9)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.82rem' }}
          >
            <option value="all">All Feature Modules</option>
            {namespaces.map((ns) => (
              <option key={ns} value={ns}>{ns}</option>
            ))}
          </select>

          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              placeholder="Search key, English source, or translation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.45rem 0.75rem 0.45rem 2rem',
                background: 'rgba(15,23,42,0.9)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                color: '#FFFFFF',
                fontSize: '0.82rem'
              }}
            />
          </div>

          <Button
            variant={statusFilter === 'missing' ? 'danger' : 'secondary'}
            size="sm"
            icon={AlertTriangle}
            onClick={() => setStatusFilter(statusFilter === 'missing' ? 'all' : 'missing')}
          >
            Missing ({activeLangMeta?.status_breakdown?.missing ?? 0})
          </Button>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            Loading catalog entries...
          </div>
        ) : entries.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            No keys match the active filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {entries.map((entry) => {
              const badgeInfo = STATUS_BADGE_MAP[entry.status] || STATUS_BADGE_MAP.draft;
              const val = editingTexts[entry.translation_key] ?? '';
              const isBusy = savingKey === entry.translation_key;

              return (
                <div
                  key={entry.translation_key}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 23, 42, 0.65)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <code style={{ fontSize: '0.78rem', color: 'var(--color-cyan)' }}>{entry.translation_key}</code>
                      <Badge variant="violet" size="sm">{entry.namespace}</Badge>
                    </div>
                    <Badge variant={badgeInfo.variant} size="sm">{badgeInfo.label}</Badge>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                    <strong>EN Source:</strong> {entry.source_text}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      dir={activeLangMeta?.direction || 'ltr'}
                      placeholder={`Enter ${selectedLang.toUpperCase()} translation...`}
                      value={val}
                      onChange={(e) => setEditingTexts((prev) => ({ ...prev, [entry.translation_key]: e.target.value }))}
                      style={{
                        flex: '1 1 320px',
                        padding: '0.5rem 0.75rem',
                        background: 'rgba(8, 11, 24, 0.85)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        borderRadius: '5px',
                        color: '#FFFFFF',
                        fontSize: '0.84rem'
                      }}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={Save}
                      disabled={isBusy}
                      onClick={() => handleSaveEntry(entry)}
                    >
                      Save Draft
                    </Button>
                    <Button
                      variant="cyan"
                      size="sm"
                      icon={ShieldCheck}
                      disabled={isBusy || !val.trim()}
                      onClick={() => handleSaveEntry(entry, 'approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="gold"
                      size="sm"
                      icon={CheckCircle2}
                      disabled={isBusy || !val.trim()}
                      onClick={() => handleSaveEntry(entry, 'published')}
                    >
                      Publish
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
