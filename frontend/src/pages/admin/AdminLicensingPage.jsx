import React, { useState, useEffect } from 'react';
import {
  FileText,
  Plus,
  Download,
  History,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Search,
  Edit3,
  Palette,
  Key,
  PackageCheck,
  Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import { APP_VERSION } from '../../config/appConfig';

const EMPTY_FORM = {
  buyer_company: '',
  buyer_contact_name: '',
  buyer_email: '',
  license_type: 'non_exclusive',
  product_version: APP_VERSION,
  purchase_reference: '',
  issued_at: new Date().toISOString().slice(0, 10),
  expires_at: '',
  permitted_deployments: 1,
  white_label_permitted: false,
  source_code_included: true,
  redistribution_permitted: false,
  exclusivity_granted: false,
  status: 'draft',
  handover_status: 'pending',
  agreement_reference: '',
  internal_notes: ''
};

export default function AdminLicensingPage() {
  const [activeTab, setActiveTab] = useState('records'); // records | models | handover
  const [licenses, setLicenses] = useState([]);
  const [kpis, setKpis] = useState({ total: 0, active: 0, draft: 0, suspended: 0, revoked: 0, handover_accepted: 0 });
  const [models, setModels] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);

  // Create/Edit Modal
  const [editorModal, setEditorModal] = useState({ open: false, id: null, form: EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  // Status Transition Modal
  const [statusModal, setStatusModal] = useState({ open: false, license: null, status: 'active', handover_status: 'pending', reason: '' });

  // Audit History Modal
  const [historyModal, setHistoryModal] = useState({ open: false, license: null, logs: [], loading: false });

  const showToast = (text, tone = 'info') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchLicenses = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/licenses', {
        params: {
          status: statusFilter,
          license_type: typeFilter,
          q: search || undefined
        }
      });
      if (res.data?.success) {
        setLicenses(res.data.data || []);
        setKpis(res.data.kpis || kpis);
        setModels(res.data.licensing_models || []);
        setMetadata(res.data.product_metadata || null);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load commercial licensing records.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, [statusFilter, typeFilter]);

  const openCreateModal = () => {
    setEditorModal({ open: true, id: null, form: { ...EMPTY_FORM, issued_at: new Date().toISOString().slice(0, 10) } });
  };

  const openEditModal = (lic) => {
    setEditorModal({
      open: true,
      id: lic.id,
      form: {
        buyer_company: lic.buyer_company || '',
        buyer_contact_name: lic.buyer_contact_name || '',
        buyer_email: lic.buyer_email || '',
        license_type: lic.license_type || 'non_exclusive',
        product_version: lic.product_version || APP_VERSION,
        purchase_reference: lic.purchase_reference || '',
        issued_at: lic.issued_at || '',
        expires_at: lic.expires_at || '',
        permitted_deployments: lic.permitted_deployments || 1,
        white_label_permitted: !!lic.white_label_permitted,
        source_code_included: !!lic.source_code_included,
        redistribution_permitted: !!lic.redistribution_permitted,
        exclusivity_granted: !!lic.exclusivity_granted,
        status: lic.status || 'draft',
        handover_status: lic.handover_status || 'pending',
        agreement_reference: lic.agreement_reference || '',
        internal_notes: lic.internal_notes || ''
      }
    });
  };

  const handleSaveLicense = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...editorModal.form,
        expires_at: editorModal.form.expires_at || null,
        issued_at: editorModal.form.issued_at || null,
        permitted_deployments: Number(editorModal.form.permitted_deployments) || 1
      };
      if (editorModal.id) {
        await api.put(`/admin/licenses/${editorModal.id}`, payload);
        showToast('Commercial license record updated.');
      } else {
        await api.post('/admin/licenses', payload);
        showToast('Commercial license record created.');
      }
      setEditorModal({ open: false, id: null, form: EMPTY_FORM });
      fetchLicenses();
    } catch (err) {
      showToast(err.response?.data?.message || 'Validation failed while saving license.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusModal.license) return;
    setSaving(true);
    try {
      await api.post(`/admin/licenses/${statusModal.license.id}/status`, {
        status: statusModal.status,
        handover_status: statusModal.handover_status,
        reason: statusModal.reason
      });
      showToast(`License ${statusModal.license.license_code} updated.`);
      setStatusModal({ open: false, license: null, status: 'active', handover_status: 'pending', reason: '' });
      fetchLicenses();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update license status.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openHistoryModal = async (lic) => {
    setHistoryModal({ open: true, license: lic, logs: [], loading: true });
    try {
      const res = await api.get(`/admin/licenses/${lic.id}/history`);
      setHistoryModal({ open: true, license: lic, logs: res.data?.history || [], loading: false });
    } catch {
      setHistoryModal({ open: true, license: lic, logs: [], loading: false });
      showToast('Failed to load audit log history.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/licenses/export', {
        params: { status: statusFilter },
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `aervyn-commercial-licenses-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('Exported sanitized commercial license CSV.');
    } catch {
      showToast('CSV export failed.', 'error');
    }
  };

  const statusBadgeVariant = (status) => {
    if (status === 'active') return 'success';
    if (status === 'suspended') return 'warning';
    if (status === 'revoked' || status === 'expired') return 'danger';
    return 'neutral';
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' }}>
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            padding: '0.85rem 1.25rem',
            borderRadius: 'var(--radius-sm)',
            background: toast.tone === 'error' ? 'rgba(127, 29, 29, 0.95)' : 'rgba(8, 11, 24, 0.95)',
            border: `1px solid ${toast.tone === 'error' ? 'var(--color-danger)' : 'var(--border-cyan)'}`,
            color: '#fff',
            fontSize: '0.85rem'
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <ShieldCheck size={24} color="var(--color-gold)" />
            <h1 style={{ fontSize: '1.6rem', margin: 0 }}>Commercial Licensing & Buyer Handover</h1>
            <Badge variant="gold" size="sm">v{APP_VERSION}</Badge>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem', marginTop: '0.3rem' }}>
            Admin-only commercial buyer records, licensing governance, handover tracking, and release package compliance.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Button variant="outline" size="sm" icon={Download} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button variant="cyan" size="sm" icon={Plus} onClick={openCreateModal}>
            New License Record
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Licenses', value: kpis.total, accent: 'var(--color-cyan)' },
          { label: 'Active', value: kpis.active, accent: 'var(--color-success)' },
          { label: 'Drafts', value: kpis.draft, accent: 'var(--color-text-muted)' },
          { label: 'Suspended / Revoked', value: (kpis.suspended || 0) + (kpis.revoked || 0), accent: 'var(--color-warning)' },
          { label: 'Handover Accepted', value: kpis.handover_accepted, accent: 'var(--color-gold)' }
        ].map((item) => (
          <Card key={item.label} hover={false} style={{ padding: '1rem 1.15rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {item.label}
            </div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: item.accent, marginTop: '0.35rem' }}>
              {item.value}
            </div>
          </Card>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {[
          { id: 'records', label: 'License & Buyer Records' },
          { id: 'models', label: '5 Commercial Models' },
          { id: 'handover', label: 'Handover & Package Governance' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '0.55rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.84rem',
              fontWeight: 600,
              border: '1px solid',
              cursor: 'pointer',
              background: activeTab === tab.id ? 'rgba(0, 217, 255, 0.14)' : 'rgba(255,255,255,0.03)',
              borderColor: activeTab === tab.id ? 'var(--color-cyan)' : 'var(--border-subtle)',
              color: activeTab === tab.id ? 'var(--color-cyan)' : 'var(--color-text-secondary)'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: License Records */}
      {activeTab === 'records' && (
        <Card hover={false} style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
            <div style={{ flex: '1 1 240px', display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchLicenses()}
                placeholder="Search company, license code, email, or reference..."
                style={{
                  flex: 1,
                  padding: '0.55rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  background: 'rgba(255,255,255,0.04)',
                  color: '#fff'
                }}
              />
              <Button variant="outline" size="sm" icon={Search} onClick={fetchLicenses}>
                Filter
              </Button>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', background: '#0e1427', color: '#fff', border: '1px solid var(--border-subtle)' }}
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="revoked">Revoked</option>
              <option value="expired">Expired</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ padding: '0.55rem 0.75rem', borderRadius: 'var(--radius-sm)', background: '#0e1427', color: '#fff', border: '1px solid var(--border-subtle)' }}
            >
              <option value="all">All Models</option>
              <option value="full_ownership">Full Ownership Transfer</option>
              <option value="non_exclusive">Non-Exclusive</option>
              <option value="exclusive">Exclusive</option>
              <option value="white_label">White-Label</option>
              <option value="custom">Custom Arrangement</option>
            </select>
          </div>

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              Loading licensing ledger...
            </div>
          ) : licenses.length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              <FileText size={32} style={{ marginBottom: '0.6rem', opacity: 0.55 }} />
              <p style={{ margin: 0, fontWeight: 600, color: '#fff' }}>No commercial license records created yet</p>
              <p style={{ fontSize: '0.84rem', marginTop: '0.35rem' }}>
                No fabricated buyers or sample contracts are pre-populated. Click "New License Record" when issuing a genuine buyer agreement.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)', textAlign: 'left' }}>
                    <th style={{ padding: '0.65rem' }}>License Code</th>
                    <th style={{ padding: '0.65rem' }}>Buyer / Company</th>
                    <th style={{ padding: '0.65rem' }}>Model</th>
                    <th style={{ padding: '0.65rem' }}>Rights Summary</th>
                    <th style={{ padding: '0.65rem' }}>Status</th>
                    <th style={{ padding: '0.65rem' }}>Handover</th>
                    <th style={{ padding: '0.65rem', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {licenses.map((lic) => (
                    <tr key={lic.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '0.65rem', fontWeight: 700, color: 'var(--color-cyan)' }}>
                        <div>{lic.license_code}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-dim)' }}>v{lic.product_version}</div>
                      </td>
                      <td style={{ padding: '0.65rem' }}>
                        <div style={{ fontWeight: 600, color: '#fff' }}>{lic.buyer_company}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                          {lic.buyer_contact_name ? `${lic.buyer_contact_name} • ` : ''}{lic.buyer_email}
                        </div>
                      </td>
                      <td style={{ padding: '0.65rem', textTransform: 'capitalize' }}>
                        {String(lic.license_type).replace(/_/g, ' ')}
                      </td>
                      <td style={{ padding: '0.65rem', fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                        Deployments: {lic.permitted_deployments} • Source: {lic.source_code_included ? 'Yes' : 'No'} • WL: {lic.white_label_permitted ? 'Yes' : 'No'}
                      </td>
                      <td style={{ padding: '0.65rem' }}>
                        <Badge variant={statusBadgeVariant(lic.status)} size="sm">
                          {lic.status}
                        </Badge>
                      </td>
                      <td style={{ padding: '0.65rem', fontSize: '0.78rem', textTransform: 'capitalize' }}>
                        {String(lic.handover_status).replace(/_/g, ' ')}
                      </td>
                      <td style={{ padding: '0.65rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Button variant="ghost" size="xs" icon={Edit3} onClick={() => openEditModal(lic)}>
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="xs"
                            icon={CheckCircle2}
                            onClick={() => setStatusModal({ open: true, license: lic, status: lic.status, handover_status: lic.handover_status, reason: '' })}
                          >
                            Status
                          </Button>
                          <Button variant="ghost" size="xs" icon={History} onClick={() => openHistoryModal(lic)}>
                            History
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 2: 5 Commercial Models */}
      {activeTab === 'models' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          {models.map((m) => (
            <Card key={m.key} hover={false} style={{ padding: '1.25rem' }}>
              <Badge variant={m.key === 'full_ownership' ? 'gold' : 'cyan'} size="sm" style={{ marginBottom: '0.75rem' }}>
                {m.key.replace(/_/g, ' ').toUpperCase()}
              </Badge>
              <h3 style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>{m.label}</h3>
              <p style={{ fontSize: '0.83rem', color: 'var(--color-text-muted)', marginBottom: '0.85rem' }}>{m.summary}</p>
              <div style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--color-text-secondary)' }}>
                <div>Source Code Included: <strong>{m.source_code_included ? 'Yes' : 'No (Configurable Build)'}</strong></div>
                <div>Modification Permitted: <strong>{m.modification_permitted ? 'Yes' : 'Branding Only'}</strong></div>
                <div>Redistribution / Resale: <strong>{m.redistribution_permitted ? 'Per Agreement' : 'Prohibited'}</strong></div>
                <div>Exclusivity: <strong>{m.exclusivity}</strong></div>
                <div style={{ color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>Third-Party: {m.third_party_note}</div>
                <div style={{ color: 'var(--color-text-muted)' }}>Support: {m.support_default}</div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 3: Handover & Package Governance */}
      {activeTab === 'handover' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
          <Card hover={false} style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <PackageCheck size={20} color="var(--color-cyan)" />
              <h3 style={{ fontSize: '1.05rem', margin: 0 }}>Release Package & Version Metadata</h3>
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div>Product: <strong style={{ color: '#fff' }}>{metadata?.product_name || 'AERVYN: ECHOES OF TIME'}</strong></div>
              <div>Version: <strong style={{ color: 'var(--color-cyan)' }}>v{metadata?.product_version || APP_VERSION}</strong></div>
              <div>Default Logo: <code>{metadata?.official_logo || '/assets/aervyn-logo.png'}</code></div>
              <div style={{ marginTop: '0.4rem', padding: '0.75rem', borderRadius: '6px', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                <strong style={{ color: 'var(--color-success)' }}>Offline Installation Guarantee:</strong>
                <div style={{ marginTop: '0.25rem', lineHeight: 1.5 }}>{metadata?.offline_behavior}</div>
              </div>
            </div>
          </Card>

          <Card hover={false} style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <Lock size={20} color="var(--color-gold)" />
              <h3 style={{ fontSize: '1.05rem', margin: 0 }}>Commercial Configuration & Audit Modules</h3>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
              Licensing, white-label branding, buyer demo isolation, and asset audit documentation are strictly separated from runtime security secrets.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              <Link to="/admin/branding"><Button variant="outline" size="sm" icon={Palette} fullWidth>White-Label Configuration</Button></Link>
              <Link to="/admin/buyer-demo"><Button variant="outline" size="sm" icon={Key} fullWidth>Buyer Demo Access Links</Button></Link>
              <Link to="/admin/inquiries"><Button variant="outline" size="sm" icon={FileText} fullWidth>Commercial Inquiries CRM</Button></Link>
            </div>
          </Card>
        </div>
      )}

      {/* Create / Edit Modal */}
      {editorModal.open && (
        <Modal
          isOpen={true}
          title={editorModal.id ? 'Edit Commercial License Record' : 'Create Commercial License Record'}
          onClose={() => setEditorModal({ open: false, id: null, form: EMPTY_FORM })}
        >
          <form onSubmit={handleSaveLicense} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <Input
              label="Buyer / Company Name"
              required
              value={editorModal.form.buyer_company}
              onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, buyer_company: e.target.value } })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Input
                label="Contact Name"
                value={editorModal.form.buyer_contact_name}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, buyer_contact_name: e.target.value } })}
              />
              <Input
                label="Contact Email"
                type="email"
                required
                value={editorModal.form.buyer_email}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, buyer_email: e.target.value } })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--color-text-muted)' }}>License Model</label>
                <select
                  value={editorModal.form.license_type}
                  onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, license_type: e.target.value } })}
                  style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', background: '#0e1427', color: '#fff', border: '1px solid var(--border-subtle)' }}
                >
                  <option value="full_ownership">Full Source Ownership Transfer</option>
                  <option value="non_exclusive">Non-Exclusive Commercial</option>
                  <option value="exclusive">Exclusive Commercial</option>
                  <option value="white_label">White-Label Commercial</option>
                  <option value="custom">Custom Negotiated</option>
                </select>
              </div>
              <Input
                label="Permitted Deployments"
                type="number"
                min={1}
                value={editorModal.form.permitted_deployments}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, permitted_deployments: e.target.value } })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Input
                label="Purchase Reference"
                value={editorModal.form.purchase_reference}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, purchase_reference: e.target.value } })}
              />
              <Input
                label="Agreement Reference"
                value={editorModal.form.agreement_reference}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, agreement_reference: e.target.value } })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Input
                label="Issue Date"
                type="date"
                value={editorModal.form.issued_at}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, issued_at: e.target.value } })}
              />
              <Input
                label="Expiry Date (Optional)"
                type="date"
                value={editorModal.form.expires_at}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, expires_at: e.target.value } })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
              {[
                { key: 'white_label_permitted', label: 'White-Label Permitted' },
                { key: 'source_code_included', label: 'Source Code Included' },
                { key: 'redistribution_permitted', label: 'Redistribution Permitted' },
                { key: 'exclusivity_granted', label: 'Exclusivity Granted' }
              ].map((flag) => (
                <label key={flag.key} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!editorModal.form[flag.key]}
                    onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, [flag.key]: e.target.checked } })}
                  />
                  <span>{flag.label}</span>
                </label>
              ))}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--color-text-muted)' }}>Internal Admin Notes</label>
              <textarea
                rows={3}
                value={editorModal.form.internal_notes}
                onChange={(e) => setEditorModal({ ...editorModal, form: { ...editorModal.form, internal_notes: e.target.value } })}
                style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid var(--border-subtle)' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.4rem' }}>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditorModal({ open: false, id: null, form: EMPTY_FORM })}>Cancel</Button>
              <Button type="submit" variant="cyan" size="sm" disabled={saving}>{saving ? 'Saving...' : 'Save License'}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Status Update Modal */}
      {statusModal.open && statusModal.license && (
        <Modal
          isOpen={true}
          title={`Update License Governance — ${statusModal.license.license_code}`}
          onClose={() => setStatusModal({ open: false, license: null, status: 'active', handover_status: 'pending', reason: '' })}
        >
          <form onSubmit={handleStatusSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--color-text-muted)' }}>License Status</label>
              <select
                value={statusModal.status}
                onChange={(e) => setStatusModal({ ...statusModal, status: e.target.value })}
                style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', background: '#0e1427', color: '#fff', border: '1px solid var(--border-subtle)' }}
              >
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended (Contractual Hold)</option>
                <option value="revoked">Revoked (Terminated)</option>
                <option value="expired">Expired</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--color-text-muted)' }}>Handover Status</label>
              <select
                value={statusModal.handover_status}
                onChange={(e) => setStatusModal({ ...statusModal, handover_status: e.target.value })}
                style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', background: '#0e1427', color: '#fff', border: '1px solid var(--border-subtle)' }}
              >
                <option value="pending">Pending Package Transfer</option>
                <option value="package_delivered">Source Package Delivered</option>
                <option value="verified">Clean Install Verified</option>
                <option value="accepted">Buyer Handover Accepted</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', marginBottom: '0.3rem', color: 'var(--color-text-muted)' }}>
                Contractual Reason / Audit Note {(statusModal.status === 'suspended' || statusModal.status === 'revoked') ? '(Required)' : '(Optional)'}
              </label>
              <textarea
                rows={3}
                value={statusModal.reason}
                onChange={(e) => setStatusModal({ ...statusModal, reason: e.target.value })}
                required={statusModal.status === 'suspended' || statusModal.status === 'revoked'}
                style={{ width: '100%', padding: '0.6rem', borderRadius: '6px', background: 'rgba(255,255,255,0.04)', color: '#fff', border: '1px solid var(--border-subtle)' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <Button type="button" variant="ghost" size="sm" onClick={() => setStatusModal({ open: false, license: null, status: 'active', handover_status: 'pending', reason: '' })}>Cancel</Button>
              <Button type="submit" variant="cyan" size="sm" disabled={saving}>{saving ? 'Updating...' : 'Apply Status'}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Audit History Modal */}
      {historyModal.open && historyModal.license && (
        <Modal
          isOpen={true}
          title={`Audit History — ${historyModal.license.license_code}`}
          onClose={() => setHistoryModal({ open: false, license: null, logs: [], loading: false })}
        >
          {historyModal.loading ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading audit trail...</div>
          ) : historyModal.logs.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>No audit entries recorded.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '380px', overflowY: 'auto' }}>
              {historyModal.logs.map((entry) => (
                <div key={entry.id} style={{ padding: '0.65rem', borderRadius: '6px', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong style={{ color: 'var(--color-cyan)', textTransform: 'uppercase' }}>{entry.action}</strong>
                    <span style={{ color: 'var(--color-text-dim)' }}>{entry.created_at}</span>
                  </div>
                  <div style={{ color: 'var(--color-text-muted)' }}>Actor: {entry.actor_name || 'Admin'}</div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
