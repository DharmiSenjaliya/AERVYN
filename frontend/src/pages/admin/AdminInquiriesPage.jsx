import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Search,
  RefreshCw,
  Eye,
  CheckCircle,
  Sparkles,
  Download,
  BarChart3,
  FileText,
  Plus,
  Send,
  ShieldCheck
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';

const PIPELINE_STATUSES = [
  { value: 'new', label: 'New', variant: 'cyan' },
  { value: 'contacted', label: 'Contacted', variant: 'gold' },
  { value: 'qualified', label: 'Qualified', variant: 'purple' },
  { value: 'demo_scheduled', label: 'Demo Scheduled', variant: 'cyan' },
  { value: 'demo_completed', label: 'Demo Completed', variant: 'purple' },
  { value: 'proposal_sent', label: 'Proposal Sent', variant: 'cyan' },
  { value: 'negotiation', label: 'Negotiation', variant: 'gold' },
  { value: 'won', label: 'Won Deal', variant: 'green' },
  { value: 'lost', label: 'Lost', variant: 'danger' },
  { value: 'on_hold', label: 'On Hold', variant: 'gray' },
  { value: 'archived', label: 'Archived', variant: 'gray' },
  { value: 'discussion', label: 'In Discussion', variant: 'purple' },
  { value: 'demo_sent', label: 'Demo Sent', variant: 'cyan' },
  { value: 'closed', label: 'Closed', variant: 'gray' }
];

const PROPOSAL_STATUSES = ['draft', 'sent', 'viewed', 'negotiation', 'accepted', 'rejected', 'expired'];

const ESTIMATE_COMPONENTS = [
  { key: 'base_package', label: 'Base Package' },
  { key: 'white_label', label: 'White-Label Configuration' },
  { key: 'customization', label: 'Scoped Customization' },
  { key: 'deployment', label: 'Deployment Setup' },
  { key: 'support', label: 'Technical Support' },
  { key: 'maintenance', label: 'Post-Delivery Maintenance' }
];

const EMPTY_PROPOSAL = {
  id: null,
  inquiry_id: '',
  buyer_company: '',
  buyer_contact_name: '',
  buyer_email: '',
  buyer_type: 'game_studio',
  package_tier: 'core_source',
  license_model: 'non_exclusive',
  currency: 'USD',
  deployment_target: 'Self-Hosted Linux VPS',
  support_plan: 'Handover Onboarding',
  estimated_timeline: '4 weeks',
  valid_until: '',
  commercial_notes: '',
  scope_breakdown: {
    included: 'Core 4-world game, player portal, admin suite, documentation',
    configuration: 'White-label branding & CMS settings',
    customization: '',
    third_party_integration: '',
    new_content: '',
    post_delivery_support: ''
  },
  estimate_items: ESTIMATE_COMPONENTS.map((c) => ({ component: c.key, amount: 0, notes: '' }))
};

/**
 * B2B Commercial Inquiries, Sales Dashboard & Proposal Builder (/admin/inquiries)
 * Grounded strictly in database records; never fabricates leads, revenue, or conversion claims.
 */
export default function AdminInquiriesPage() {
  const [activeTab, setActiveTab] = useState('pipeline'); // pipeline | analytics | proposals
  const [inquiries, setInquiries] = useState([]);
  const [kpis, setKpis] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    qualified: 0,
    demo_scheduled: 0,
    demo_completed: 0,
    proposal_sent: 0,
    discussion: 0,
    demo_sent: 0,
    negotiation: 0,
    won: 0,
    lost: 0,
    on_hold: 0,
    archived: 0,
    active_followups: 0,
    urgent_priority: 0,
    high_priority: 0
  });
  const [analytics, setAnalytics] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [proposalKpis, setProposalKpis] = useState({ total: 0, draft: 0, sent: 0, accepted: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Triage Modal State
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [modalStatus, setModalStatus] = useState('new');
  const [modalPriority, setModalPriority] = useState('medium');
  const [modalBuyerType, setModalBuyerType] = useState('game_studio');
  const [modalTimeline, setModalTimeline] = useState('');
  const [modalDecisionMaker, setModalDecisionMaker] = useState('unknown');
  const [modalHosting, setModalHosting] = useState('undecided');
  const [modalFollowUpDate, setModalFollowUpDate] = useState('');
  const [modalDemoDate, setModalDemoDate] = useState('');
  const [modalProposalDate, setModalProposalDate] = useState('');
  const [modalDecisionDate, setModalDecisionDate] = useState('');
  const [modalFollowUpNotes, setModalFollowUpNotes] = useState('');
  const [modalAdminNotes, setModalAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  // Proposal Modal State
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [proposalForm, setProposalForm] = useState(EMPTY_PROPOSAL);
  const [savingProposal, setSavingProposal] = useState(false);

  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [inqRes, analyticsRes, propRes] = await Promise.all([
        api.get('/admin/inquiries'),
        api.get('/admin/inquiries/analytics').catch(() => ({ data: null })),
        api.get('/admin/proposals').catch(() => ({ data: { data: [], kpis: {} } }))
      ]);

      if (inqRes.data) {
        setInquiries(inqRes.data.data || []);
        if (inqRes.data.kpis) setKpis((prev) => ({ ...prev, ...inqRes.data.kpis }));
      }
      if (analyticsRes.data?.success) {
        setAnalytics(analyticsRes.data);
      }
      if (propRes.data) {
        setProposals(propRes.data.data || []);
        if (propRes.data.kpis) setProposalKpis(propRes.data.kpis);
      }
    } catch (err) {
      console.error('Failed to load commercial workspace:', err);
      showToast('Error loading commercial inquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openTriageModal = (inquiry) => {
    setSelectedInquiry(inquiry);
    setModalStatus(inquiry.status || 'new');
    setModalPriority(inquiry.priority || 'medium');
    setModalBuyerType(inquiry.buyer_type || 'other');
    setModalTimeline(inquiry.expected_timeline || '');
    setModalDecisionMaker(inquiry.decision_maker_status || 'unknown');
    setModalHosting(inquiry.hosting_preference || 'undecided');
    setModalFollowUpDate(inquiry.follow_up_date ? inquiry.follow_up_date.substring(0, 10) : '');
    setModalDemoDate(inquiry.demo_scheduled_at ? inquiry.demo_scheduled_at.substring(0, 10) : '');
    setModalProposalDate(inquiry.proposal_sent_at ? inquiry.proposal_sent_at.substring(0, 10) : '');
    setModalDecisionDate(inquiry.decision_date ? inquiry.decision_date.substring(0, 10) : '');
    setModalFollowUpNotes(inquiry.follow_up_notes || '');
    setModalAdminNotes(inquiry.admin_notes || '');
  };

  const handleUpdateInquiry = async () => {
    if (!selectedInquiry) return;
    setUpdating(true);
    try {
      await api.put(`/admin/inquiries/${selectedInquiry.id}`, {
        status: modalStatus,
        priority: modalPriority,
        buyer_type: modalBuyerType || null,
        expected_timeline: modalTimeline || null,
        decision_maker_status: modalDecisionMaker || null,
        hosting_preference: modalHosting || null,
        follow_up_date: modalFollowUpDate || null,
        demo_scheduled_at: modalDemoDate || null,
        proposal_sent_at: modalProposalDate || null,
        decision_date: modalDecisionDate || null,
        follow_up_notes: modalFollowUpNotes,
        admin_notes: modalAdminNotes
      });
      showToast('Lead triage & follow-up milestones updated.');
      setSelectedInquiry(null);
      fetchAll();
    } catch (err) {
      console.error('Failed to update inquiry:', err);
      showToast(err.response?.data?.message || 'Failed to update lead.');
    } finally {
      setUpdating(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const response = await api.get('/admin/inquiries/export', {
        responseType: 'blob',
        headers: { Accept: 'text/csv' }
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `aervyn_buyer_leads_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Exported sanitized buyer leads CSV.');
    } catch {
      showToast('Failed to export CSV.');
    }
  };

  const openProposalBuilderForLead = (lead = null) => {
    if (lead) {
      setProposalForm({
        ...EMPTY_PROPOSAL,
        inquiry_id: String(lead.id),
        buyer_company: lead.company || lead.name || '',
        buyer_contact_name: lead.name || '',
        buyer_email: lead.email || '',
        buyer_type: lead.buyer_type || 'game_studio',
        estimated_timeline: lead.expected_timeline || '4 weeks',
        deployment_target: lead.hosting_preference || 'Self-Hosted Linux VPS',
        commercial_notes: lead.project_requirements || ''
      });
      setSelectedInquiry(null);
      setActiveTab('proposals');
    } else {
      setProposalForm(EMPTY_PROPOSAL);
    }
    setProposalModalOpen(true);
  };

  const openEditProposal = (prop) => {
    setProposalForm({
      id: prop.id,
      inquiry_id: prop.inquiry_id ? String(prop.inquiry_id) : '',
      buyer_company: prop.buyer_company || '',
      buyer_contact_name: prop.buyer_contact_name || '',
      buyer_email: prop.buyer_email || '',
      buyer_type: prop.buyer_type || 'game_studio',
      package_tier: prop.package_tier || 'core_source',
      license_model: prop.license_model || 'non_exclusive',
      currency: prop.currency || 'USD',
      deployment_target: prop.deployment_target || '',
      support_plan: prop.support_plan || '',
      estimated_timeline: prop.estimated_timeline || '',
      valid_until: prop.valid_until ? prop.valid_until.substring(0, 10) : '',
      commercial_notes: prop.commercial_notes || '',
      scope_breakdown: prop.scope_breakdown || EMPTY_PROPOSAL.scope_breakdown,
      estimate_items: Array.isArray(prop.estimate_items) && prop.estimate_items.length > 0
        ? prop.estimate_items
        : EMPTY_PROPOSAL.estimate_items
    });
    setProposalModalOpen(true);
  };

  const handleSaveProposal = async () => {
    setSavingProposal(true);
    try {
      const payload = {
        ...proposalForm,
        inquiry_id: proposalForm.inquiry_id ? Number(proposalForm.inquiry_id) : null,
        valid_until: proposalForm.valid_until || null
      };
      if (proposalForm.id) {
        await api.put(`/admin/proposals/${proposalForm.id}`, payload);
        showToast('Proposal draft updated.');
      } else {
        await api.post('/admin/proposals', payload);
        showToast('Proposal draft prepared cleanly.');
      }
      setProposalModalOpen(false);
      fetchAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error saving proposal.');
    } finally {
      setSavingProposal(false);
    }
  };

  const handleProposalStatus = async (id, status) => {
    try {
      await api.post(`/admin/proposals/${id}/status`, { status });
      showToast(`Proposal marked ${status.toUpperCase()}.`);
      fetchAll();
    } catch {
      showToast('Failed to update proposal status.');
    }
  };

  const filteredInquiries = inquiries.filter((inq) => {
    const matchesStatus = statusFilter === 'all' || inq.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || inq.priority === priorityFilter;
    const matchesType = typeFilter === 'all' || inq.inquiry_type === typeFilter;
    const term = search.toLowerCase();
    const matchesSearch =
      !search ||
      inq.name?.toLowerCase().includes(term) ||
      inq.email?.toLowerCase().includes(term) ||
      inq.phone?.toLowerCase().includes(term) ||
      inq.company?.toLowerCase().includes(term) ||
      inq.country?.toLowerCase().includes(term) ||
      inq.message?.toLowerCase().includes(term);

    return matchesStatus && matchesPriority && matchesType && matchesSearch;
  });

  const getStatusBadge = (status) => {
    const match = PIPELINE_STATUSES.find((s) => s.value === status);
    return <Badge variant={match?.variant || 'gray'} size="sm">{(match?.label || status || 'UNKNOWN').toUpperCase()}</Badge>;
  };

  const getPriorityBadge = (priority) => {
    const cls =
      priority === 'urgent' ? 'bg-red-950 text-red-400 border-red-500/40'
        : priority === 'high' ? 'bg-amber-950 text-amber-400 border-amber-500/40'
          : priority === 'medium' ? 'bg-blue-950 text-cyan-300 border-cyan-500/40'
            : 'bg-gray-900 text-gray-400 border-gray-700';
    return <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${cls}`}>{priority || 'medium'}</span>;
  };

  const proposalEstimateTotal = (proposalForm.estimate_items || []).reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  return (
    <div style={{ padding: '2rem 1.5rem', maxWidth: '1440px', margin: '0 auto' }}>
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            padding: '1rem 1.5rem',
            background: 'rgba(8, 11, 24, 0.95)',
            border: '1px solid var(--border-cyan)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 0 20px rgba(0, 217, 255, 0.3)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}
        >
          <Sparkles size={18} color="var(--color-cyan)" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header & Workspace Tabs */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Mail size={24} color="var(--color-cyan)" />
            <h1 style={{ fontSize: '1.75rem', color: '#FFFFFF', margin: 0, fontWeight: 700 }}>
              B2B Sales CRM, Analytics &amp; Proposals
            </h1>
          </div>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem', marginTop: '0.3rem' }}>
            Manage buyer qualification, follow-ups, product/demo engagement analytics, and commercial proposal drafts from actual database records.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button variant="outline" size="sm" icon={Download} onClick={handleExportCsv}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchAll}>
            Refresh
          </Button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
        {[
          { id: 'pipeline', label: `Lead Pipeline (${kpis.total || 0})` },
          { id: 'analytics', label: 'Sales Dashboard & Demo Analytics' },
          { id: 'proposals', label: `Proposals & Estimates (${proposalKpis.total || proposals.length})` }
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'cyan' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* ================= TAB 1: LEAD PIPELINE & CRM ================= */}
      {activeTab === 'pipeline' && (
        <>
          <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 280px' }}>
              <Search size={18} color="var(--color-text-muted)" />
              <input
                type="text"
                placeholder="Search leads by name, email, company, country, or requirements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.88rem' }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                style={{ padding: '0.55rem 0.75rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.85rem' }}
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '0.55rem 0.75rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.85rem' }}
              >
                <option value="all">All Statuses</option>
                {PIPELINE_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ padding: '0.55rem 0.75rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', color: '#FFFFFF', fontSize: '0.85rem' }}
              >
                <option value="all">All Inquiry Types</option>
                <option value="game_purchase">Source Package</option>
                <option value="b2b_licensing">Commercial License</option>
                <option value="white_label">White-Label</option>
                <option value="customization">Customization</option>
                <option value="technical_inquiry">Demo / Technical</option>
                <option value="partnership">Partnership / Custom</option>
              </select>
            </div>
          </div>

          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            {loading ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                Loading commercial pipeline...
              </div>
            ) : filteredInquiries.length === 0 ? (
              <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                No data available for current filter criteria.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(255, 255, 255, 0.03)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)' }}>
                      <th style={{ padding: '0.9rem 1rem' }}>Score</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Buyer &amp; Company</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Package / Type</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Priority</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Pipeline Status</th>
                      <th style={{ padding: '0.9rem 1rem' }}>Next Follow-Up</th>
                      <th style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInquiries.map((inq) => (
                      <tr key={inq.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '0.9rem 1rem', fontFamily: 'monospace' }}>
                          <span className="px-2 py-1 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-bold text-xs">
                            {inq.qualification_score ?? 0}/100
                          </span>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ fontWeight: 600, color: '#FFFFFF' }}>{inq.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                            {inq.company || 'Independent'} {inq.buyer_type ? `• ${inq.buyer_type.replace('_', ' ')}` : ''}
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>
                          <div style={{ color: 'var(--color-cyan)' }}>{inq.interested_package || inq.inquiry_type}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                            Budget: {inq.budget_range || 'Unspecified'} • {inq.expected_timeline || 'Timeline open'}
                          </div>
                        </td>
                        <td style={{ padding: '0.9rem 1rem' }}>{getPriorityBadge(inq.priority)}</td>
                        <td style={{ padding: '0.9rem 1rem' }}>{getStatusBadge(inq.status)}</td>
                        <td style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', color: inq.follow_up_date ? '#f5b942' : 'var(--color-text-muted)' }}>
                          {inq.follow_up_date ? inq.follow_up_date.substring(0, 10) : '—'}
                        </td>
                        <td style={{ padding: '0.9rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                            <Button variant="outline" size="sm" icon={Eye} onClick={() => openTriageModal(inq)}>
                              Triage
                            </Button>
                            <Button variant="ghost" size="sm" icon={FileText} onClick={() => openProposalBuilderForLead(inq)}>
                              Proposal
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ================= TAB 2: SALES DASHBOARD & DEMO ANALYTICS ================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* 8 Section 16 KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.9rem' }}>
            {[
              { title: 'New Leads', val: kpis.new, accent: 'cyan' },
              { title: 'Qualified Leads', val: kpis.qualified, accent: 'purple' },
              { title: 'Demo Scheduled', val: kpis.demo_scheduled, accent: 'cyan' },
              { title: 'Proposal Sent', val: kpis.proposal_sent, accent: 'gold' },
              { title: 'Negotiation', val: kpis.negotiation, accent: 'gold' },
              { title: 'Won', val: kpis.won, accent: 'green' },
              { title: 'Lost', val: kpis.lost, accent: 'danger' },
              { title: 'Active Follow-ups', val: kpis.active_followups, accent: 'purple' }
            ].map((card) => (
              <Card key={card.title} title={card.title} accent={card.accent === 'green' || card.accent === 'danger' ? 'cyan' : card.accent}>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#FFFFFF' }}>{card.val ?? 0}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Recorded in database</div>
              </Card>
            ))}
          </div>

          {/* Product / Demo Analytics (strictly non-fabricated) */}
          <div className="glass-panel p-5 border border-cyan-500/20">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-sm text-white uppercase tracking-wider m-0">
                  Product / Demo Analytics (Observed Platform Records Only)
                </h3>
              </div>
              <span className="text-xs font-mono text-gray-400">
                Not market-wide statistics • Zero synthetic records
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-3 bg-gray-900/50 rounded border border-gray-800">
                <span className="text-[11px] text-gray-400 block mb-1">Presentation / Hub Sessions</span>
                <span className="text-xl font-bold text-white font-mono">{analytics?.presentation_analytics?.demo_sessions ?? 0}</span>
              </div>
              <div className="p-3 bg-gray-900/50 rounded border border-gray-800">
                <span className="text-[11px] text-gray-400 block mb-1">3D Gameplay Demo Starts</span>
                <span className="text-xl font-bold text-cyan-300 font-mono">{analytics?.demo_funnel?.total_starts ?? 0}</span>
              </div>
              <div className="p-3 bg-gray-900/50 rounded border border-gray-800">
                <span className="text-[11px] text-gray-400 block mb-1">3D Demo Completion Rate</span>
                <span className="text-xl font-bold text-emerald-400 font-mono">{analytics?.demo_funnel?.completion_rate ?? 0}%</span>
              </div>
              <div className="p-3 bg-gray-900/50 rounded border border-gray-800">
                <span className="text-[11px] text-gray-400 block mb-1">Inquiries / Hub Sessions</span>
                <span className="text-xl font-bold text-amber-300 font-mono">{analytics?.presentation_analytics?.inquiry_vs_session_ratio_pct ?? 0}%</span>
              </div>
            </div>
          </div>

          {/* Observed Distributions (Explicit "No data available" when empty) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { title: 'Leads by Pipeline Status', data: analytics?.leads_by_status },
              { title: 'Leads by Buyer Type', data: analytics?.leads_by_buyer_type },
              { title: 'Package Interest Distribution', data: analytics?.leads_by_package },
              { title: 'Popular Presentation & Demo Sections', data: analytics?.presentation_analytics?.popular_sections }
            ].map((panel) => {
              const entries = panel.data && typeof panel.data === 'object' ? Object.entries(panel.data) : [];
              return (
                <div key={panel.title} className="glass-panel p-5">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">{panel.title}</h4>
                  {entries.length === 0 ? (
                    <div className="text-xs text-gray-500 py-4 text-center">No data available</div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {entries.map(([key, count]) => (
                        <div key={key} className="flex items-center justify-between p-2 rounded bg-gray-900/50 border border-gray-800">
                          <span className="text-gray-300 font-mono">{key}</span>
                          <span className="text-cyan-300 font-bold font-mono">{count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 3: PROPOSALS & COMMERCIAL ESTIMATES ================= */}
      {activeTab === 'proposals' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white m-0">Proposal Preparation &amp; Configurable Estimates</h2>
              <p className="text-xs text-gray-400 mt-1">
                Commercial terms are subject to final agreement between the parties. Admins enter negotiated amounts directly; viewed status requires explicit confirmation.
              </p>
            </div>
            <Button variant="cyan" size="sm" icon={Plus} onClick={() => openProposalBuilderForLead(null)}>
              New Proposal Draft
            </Button>
          </div>

          <div className="glass-panel" style={{ overflow: 'hidden' }}>
            {proposals.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                No data available — create a proposal draft manually or from any lead row.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--color-text-muted)' }}>
                      <th style={{ padding: '0.85rem 1rem' }}>Code</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Buyer</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Package &amp; License</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Configured Total</th>
                      <th style={{ padding: '0.85rem 1rem' }}>Status</th>
                      <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposals.map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '0.85rem 1rem', fontFamily: 'monospace', color: 'var(--color-cyan)' }}>{p.proposal_code}</td>
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <div style={{ color: '#FFFFFF', fontWeight: 600 }}>{p.buyer_company}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{p.buyer_contact_name} • {p.buyer_email}</div>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem' }}>
                          <div style={{ color: '#FFFFFF' }}>{p.package_tier}</div>
                          <div style={{ color: 'var(--color-text-muted)' }}>{p.license_model} • {p.estimated_timeline || 'Timeline TBD'}</div>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', fontFamily: 'monospace', color: 'var(--color-gold)', fontWeight: 700 }}>
                          {p.currency} {Number(p.total_amount || 0).toLocaleString()}
                        </td>
                        <td style={{ padding: '0.85rem 1rem' }}>
                          <select
                            value={p.status}
                            onChange={(e) => handleProposalStatus(p.id, e.target.value)}
                            style={{ padding: '0.35rem 0.55rem', backgroundColor: 'rgba(8, 11, 24, 0.9)', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.78rem' }}
                          >
                            {PROPOSAL_STATUSES.map((st) => (
                              <option key={st} value={st}>{st.toUpperCase()}</option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                          <Button variant="outline" size="sm" onClick={() => openEditProposal(p)}>
                            Edit Estimate
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= LEAD TRIAGE MODAL ================= */}
      {selectedInquiry && (
        <Modal isOpen={true} onClose={() => setSelectedInquiry(null)} title={`Triage Lead: ${selectedInquiry.name}`} size="lg">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* Qualification Score Breakdown */}
            <div style={{ padding: '0.9rem 1rem', borderRadius: '8px', background: 'rgba(0, 217, 255, 0.08)', border: '1px solid rgba(0, 217, 255, 0.3)', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <strong style={{ color: '#FFFFFF' }}>Sales Qualification Score: {selectedInquiry.qualification_score ?? 0} / 100</strong>
                <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Explainable B2B criteria (not a revenue forecast)</span>
              </div>
              {selectedInquiry.qualification_breakdown?.factors && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.74rem', color: '#CBD5E1' }}>
                  {Object.entries(selectedInquiry.qualification_breakdown.factors).map(([k, v]) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800">
                      {k}: {v.points}/{v.max}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {modalStatus === 'won' && (
              <div style={{ padding: '0.85rem 1rem', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.35)', fontSize: '0.78rem', color: '#A7F3D0' }}>
                <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                  <ShieldCheck size={15} /> Commercial Handover Checklist Stage:
                </strong>
                Commercial Agreement &rarr; Payment/Contract Confirmation &rarr; Package Preparation &rarr; Buyer Installation &rarr; Acceptance Testing &rarr; Final Handover &rarr; Support.{' '}
                <Link to="/admin/licensing" style={{ color: '#38BDF8', textDecoration: 'underline' }}>Open Licensing Governance</Link>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', fontSize: '0.82rem' }}>
              <div><strong>Email:</strong> <span style={{ color: 'var(--color-cyan)' }}>{selectedInquiry.email}</span></div>
              <div><strong>Company:</strong> {selectedInquiry.company || '—'}</div>
              <div><strong>Package:</strong> {selectedInquiry.interested_package || selectedInquiry.inquiry_type}</div>
              <div><strong>Budget:</strong> {selectedInquiry.budget_range || 'Unspecified'}</div>
            </div>

            <div style={{ padding: '0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.8)', border: '1px solid var(--border-subtle)', borderRadius: '6px', fontSize: '0.85rem', color: '#E2E8F0' }}>
              {selectedInquiry.message}
              {selectedInquiry.customization_scope && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                  Scope JSON: {JSON.stringify(selectedInquiry.customization_scope)}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Pipeline Status</label>
                <select value={modalStatus} onChange={(e) => setModalStatus(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }}>
                  {PIPELINE_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Priority</label>
                <select value={modalPriority} onChange={(e) => setModalPriority(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }}>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Buyer Type</label>
                <select value={modalBuyerType} onChange={(e) => setModalBuyerType(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }}>
                  <option value="game_studio">Game Studio</option>
                  <option value="publisher">Publisher</option>
                  <option value="white_label_buyer">White-Label Buyer</option>
                  <option value="licensing_buyer">Licensing Buyer</option>
                  <option value="dev_company">Development Company</option>
                  <option value="investor_partner">Investor / Partner</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Next Follow-Up</label>
                <input type="date" value={modalFollowUpDate} onChange={(e) => setModalFollowUpDate(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Demo Date</label>
                <input type="date" value={modalDemoDate} onChange={(e) => setModalDemoDate(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Proposal / Decision Date</label>
                <input type="date" value={modalProposalDate || modalDecisionDate} onChange={(e) => setModalProposalDate(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Follow-Up Plan</label>
                <textarea rows={2} value={modalFollowUpNotes} onChange={(e) => setModalFollowUpNotes(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.3rem' }}>Internal CRM Notes</label>
                <textarea rows={2} value={modalAdminNotes} onChange={(e) => setModalAdminNotes(e.target.value)} style={{ width: '100%', padding: '0.55rem', backgroundColor: '#080B18', border: '1px solid var(--border-subtle)', borderRadius: '6px', color: '#FFFFFF', fontSize: '0.84rem' }} />
              </div>
            </div>

            {/* Activity History */}
            <div style={{ padding: '0.65rem 0.85rem', backgroundColor: 'rgba(8, 11, 24, 0.7)', border: '1px solid var(--border-subtle)', borderRadius: '6px', fontSize: '0.76rem', color: 'var(--color-text-muted)', maxHeight: '110px', overflowY: 'auto' }}>
              <strong style={{ display: 'block', color: '#CBD5E1', marginBottom: '0.25rem' }}>
                Lead Activity History {selectedInquiry.assigned_admin_id ? `(Assigned Admin #${selectedInquiry.assigned_admin_id})` : ''}
              </strong>
              {Array.isArray(selectedInquiry.status_history) && selectedInquiry.status_history.length > 0 ? (
                selectedInquiry.status_history.slice().reverse().map((item, idx) => (
                  <div key={idx}>{item.from_status} &rarr; {item.to_status} by {item.changed_by} • {item.changed_at ? new Date(item.changed_at).toLocaleString() : ''}</div>
                ))
              ) : (
                <span>No transitions recorded yet.</span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <Button variant="ghost" size="sm" icon={Send} onClick={() => openProposalBuilderForLead(selectedInquiry)}>
                Prepare Proposal Draft
              </Button>
              <div style={{ display: 'flex', gap: '0.65rem' }}>
                <Button variant="outline" size="sm" onClick={() => setSelectedInquiry(null)}>Cancel</Button>
                <Button variant="cyan" size="sm" icon={CheckCircle} disabled={updating} onClick={handleUpdateInquiry}>
                  {updating ? 'Saving...' : 'Save Triage'}
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* ================= PROPOSAL BUILDER MODAL ================= */}
      {proposalModalOpen && (
        <Modal isOpen={true} onClose={() => setProposalModalOpen(false)} title={proposalForm.id ? 'Edit Commercial Proposal Draft' : 'Prepare Commercial Proposal Draft'} size="lg">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.84rem' }}>
            <div style={{ padding: '0.6rem 0.85rem', borderRadius: '6px', backgroundColor: 'rgba(245, 185, 66, 0.1)', border: '1px solid rgba(245, 185, 66, 0.35)', color: '#FDE68A', fontSize: '0.76rem' }}>
              Commercial terms are subject to final agreement between the parties. Proposal drafts are not binding contracts.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Buyer Company *</label>
                <input type="text" value={proposalForm.buyer_company} onChange={(e) => setProposalForm({ ...proposalForm, buyer_company: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Contact Name *</label>
                <input type="text" value={proposalForm.buyer_contact_name} onChange={(e) => setProposalForm({ ...proposalForm, buyer_contact_name: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Buyer Email *</label>
                <input type="email" value={proposalForm.buyer_email} onChange={(e) => setProposalForm({ ...proposalForm, buyer_email: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Package Tier</label>
                <select value={proposalForm.package_tier} onChange={(e) => setProposalForm({ ...proposalForm, package_tier: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  <option value="core_source">Core Source</option>
                  <option value="commercial_license">Commercial License</option>
                  <option value="white_label">White-Label</option>
                  <option value="custom_development">Custom Development</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-300 block mb-1">License Model</label>
                <select value={proposalForm.license_model} onChange={(e) => setProposalForm({ ...proposalForm, license_model: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  <option value="non_exclusive">Non-Exclusive</option>
                  <option value="exclusive">Exclusive</option>
                  <option value="source_transfer">Source Transfer</option>
                  <option value="white_label">White-Label</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Estimated Timeline</label>
                <input type="text" value={proposalForm.estimated_timeline} onChange={(e) => setProposalForm({ ...proposalForm, estimated_timeline: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              </div>
              <div>
                <label className="text-xs text-gray-300 block mb-1">Valid Until</label>
                <input type="date" value={proposalForm.valid_until} onChange={(e) => setProposalForm({ ...proposalForm, valid_until: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              </div>
            </div>

            {/* Configurable Commercial Estimate Components */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <strong className="text-xs text-cyan-300 uppercase">Configurable Estimate Components ({proposalForm.currency})</strong>
                <strong className="text-sm text-amber-300 font-mono">Total: {proposalForm.currency} {proposalEstimateTotal.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.5rem' }}>
                {ESTIMATE_COMPONENTS.map((comp) => {
                  const row = proposalForm.estimate_items.find((i) => i.component === comp.key) || { component: comp.key, amount: 0, notes: '' };
                  return (
                    <div key={comp.key} className="p-2.5 rounded bg-gray-900/60 border border-gray-800">
                      <label className="text-[11px] text-gray-300 block mb-1">{comp.label}</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.amount}
                        onChange={(e) => {
                          const amt = e.target.value;
                          setProposalForm((prev) => ({
                            ...prev,
                            estimate_items: prev.estimate_items.map((item) =>
                              item.component === comp.key ? { ...item, amount: amt } : item
                            )
                          }));
                        }}
                        className="w-full p-1.5 rounded bg-[#080B18] border border-gray-700 text-white font-mono text-xs"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Strict Scope Separation */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem' }}>
              {[
                ['included', 'Included (Existing Platform)'],
                ['configuration', 'Configuration (Branding/Settings)'],
                ['customization', 'Customization (New Dev)'],
                ['third_party_integration', 'Third-Party Integration'],
                ['new_content', 'New Content (Worlds/Missions)'],
                ['post_delivery_support', 'Post-Delivery Support']
              ].map(([k, label]) => (
                <div key={k}>
                  <label className="text-[11px] text-gray-400 block mb-1">{label}</label>
                  <input
                    type="text"
                    value={proposalForm.scope_breakdown?.[k] || ''}
                    onChange={(e) => setProposalForm((prev) => ({
                      ...prev,
                      scope_breakdown: { ...prev.scope_breakdown, [k]: e.target.value }
                    }))}
                    className="w-full p-1.5 rounded bg-[#080B18] border border-gray-800 text-white text-xs"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="text-xs text-gray-300 block mb-1">Commercial Notes</label>
              <textarea rows={2} value={proposalForm.commercial_notes} onChange={(e) => setProposalForm({ ...proposalForm, commercial_notes: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white text-xs" />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <Button variant="outline" size="sm" onClick={() => setProposalModalOpen(false)}>Cancel</Button>
              <Button variant="cyan" size="sm" icon={CheckCircle} disabled={savingProposal} onClick={handleSaveProposal}>
                {savingProposal ? 'Saving...' : 'Save Proposal Draft'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
