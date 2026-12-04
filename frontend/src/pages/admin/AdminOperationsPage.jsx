import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  HardDrive,
  PackageCheck,
  RefreshCw,
  Server,
  Plus,
  Download
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import api from '../../services/api';

const TICKET_STATUSES = ['OPEN', 'IN PROGRESS', 'WAITING FOR BUYER', 'WAITING FOR DEVELOPMENT', 'RESOLVED', 'CLOSED'];
const TICKET_PRIORITIES = ['P0', 'P1', 'P2', 'P3'];
const ERROR_STATES = ['NEW', 'INVESTIGATING', 'FIXED', 'VERIFIED', 'CLOSED'];
const INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED', 'CLOSED'];
const LICENSE_STATUSES = ['ACTIVE', 'EXPIRING', 'EXPIRED', 'SUSPENDED', 'TERMINATED'];

export default function AdminOperationsPage() {
  const [activeTab, setActiveTab] = useState('overview'); // overview | tickets | errors | incidents | maintenance | releases | environments
  const [data, setData] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [integrityReport, setIntegrityReport] = useState(null);
  const [integrityLoading, setIntegrityLoading] = useState(false);

  // Ticket triage modal
  const [ticketModal, setTicketModal] = useState(null);
  // Incident modal
  const [incModalOpen, setIncModalOpen] = useState(false);
  const [incForm, setIncForm] = useState({ title: '', severity: 'P2', affected_system: 'API / Database', description: '' });
  // Release modal
  const [relModalOpen, setRelModalOpen] = useState(false);
  const [relForm, setRelForm] = useState({
    version: '', release_type: 'PATCH', release_date: new Date().toISOString().slice(0, 10),
    summary: '', changes: '', bug_fixes: '', security_fixes: '', database_changes: '',
    migration_requirements: 'php artisan migrate --force', rollback_notes: '',
    compatibility: 'PHP 8.2+, React 19, MySQL 8.0+ / MariaDB 10.11+', save_compatibility_verified: true, status: 'staged'
  });
  // Backup modal
  const [bakModalOpen, setBakModalOpen] = useState(false);
  const [bakForm, setBakForm] = useState({
    backup_type: 'database', storage_location: '', retention_policy: '30 days local',
    encrypted: false, status: 'PASS', restore_verified: false,
    verified_steps: ['Backup', 'Restore', 'Migration Check', 'App Boot', 'Save Verification'], notes: ''
  });
  // Maintenance modal + schedule
  const [maintForm, setMaintForm] = useState({
    title: '', start_time: '', expected_end: '', reason: '', affected_services: 'Game API, Player Portal, Social Hub', public_message: ''
  });
  const [liveMaint, setLiveMaint] = useState({ enabled: false, reason: '', expected_availability: '', support_contact: '' });
  // Buyer Env modal
  const [envModalOpen, setEnvModalOpen] = useState(false);
  const [envForm, setEnvForm] = useState({
    buyer_company: '', environment_name: 'Production', deployment_type: 'Self-Hosted VPS',
    backend_version: '1.1.2', frontend_version: '1.1.2', database_version: 'MySQL 8.0+',
    branding_mode: 'Standard AERVYN', customizations: '', license_status: 'ACTIVE', support_status: 'Standard Handover'
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAll = useCallback(async (withSpinner = true) => {
    if (withSpinner) setLoading(true);
    try {
      const [opsRes, tktRes] = await Promise.all([
        api.get('/admin/operations/overview'),
        api.get('/admin/support/tickets').catch(() => ({ data: { data: [] } }))
      ]);
      if (opsRes.data?.success) {
        setData(opsRes.data);
        setLiveMaint(opsRes.data.maintenance_state || { enabled: false, reason: '', expected_availability: '', support_contact: '' });
      }
      if (tktRes.data?.data) setTickets(tktRes.data.data);
    } catch {
      notify('Failed to load operational telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [opsRes, tktRes] = await Promise.all([
          api.get('/admin/operations/overview'),
          api.get('/admin/support/tickets').catch(() => ({ data: { data: [] } }))
        ]);
        if (!active) return;
        if (opsRes.data?.success) {
          setData(opsRes.data);
          setLiveMaint(opsRes.data.maintenance_state || { enabled: false, reason: '', expected_availability: '', support_contact: '' });
        }
        if (tktRes.data?.data) setTickets(tktRes.data.data);
      } catch {
        if (active) notify('Failed to load operational telemetry.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const healthBadge = (status) => {
    if (status === 'PASS') return <Badge variant="green" size="sm">PASS</Badge>;
    if (status === 'WARNING') return <Badge variant="gold" size="sm">WARNING</Badge>;
    if (status === 'FAIL') return <Badge variant="danger" size="sm">FAIL</Badge>;
    return <Badge variant="gray" size="sm">NOT CONFIGURED</Badge>;
  };

  const handleSaveTicket = async () => {
    if (!ticketModal) return;
    try {
      await api.put(`/admin/support/tickets/${ticketModal.id}`, {
        status: ticketModal.status,
        priority: ticketModal.priority,
        request_classification: ticketModal.request_classification,
        billing_assessment: ticketModal.billing_assessment,
        internal_notes: ticketModal.internal_notes,
        buyer_visible_response: ticketModal.buyer_visible_response,
        documentation_link: ticketModal.documentation_link
      });
      notify('Support ticket updated.');
      setTicketModal(null);
      fetchAll();
    } catch {
      notify('Error saving support ticket.');
    }
  };

  const handleErrorState = async (id, resolutionState) => {
    try {
      await api.put(`/admin/operations/errors/${id}`, { resolution_state: resolutionState });
      notify(`Error #${id} marked ${resolutionState}.`);
      fetchAll();
    } catch {
      notify('Failed to update error state.');
    }
  };

  const handleCreateIncident = async () => {
    try {
      await api.post('/admin/operations/incidents', incForm);
      notify('Incident logged.');
      setIncModalOpen(false);
      setIncForm({ title: '', severity: 'P2', affected_system: 'API / Database', description: '' });
      fetchAll();
    } catch {
      notify('Failed to log incident.');
    }
  };

  const handleUpdateIncidentStatus = async (id, status) => {
    try {
      await api.put(`/admin/operations/incidents/${id}`, { status });
      notify(`Incident marked ${status}.`);
      fetchAll();
    } catch {
      notify('Failed to update incident.');
    }
  };

  const handleToggleMaintenance = async (enabled) => {
    try {
      await api.post('/admin/settings/maintenance', {
        enabled,
        reason: liveMaint.reason || 'Scheduled maintenance in progress.',
        expected_availability: liveMaint.expected_availability,
        support_contact: liveMaint.support_contact
      });
      notify(enabled ? 'Maintenance mode enabled (Admin unlocked).' : 'Maintenance mode disabled.');
      fetchAll();
    } catch {
      notify('Failed to toggle maintenance mode.');
    }
  };

  const handleScheduleMaintenance = async () => {
    try {
      await api.post('/admin/operations/maintenances', maintForm);
      notify('Maintenance window scheduled.');
      setMaintForm({ title: '', start_time: '', expected_end: '', reason: '', affected_services: 'Game API, Player Portal, Social Hub', public_message: '' });
      fetchAll();
    } catch {
      notify('Invalid maintenance window input.');
    }
  };

  const handleCreateRelease = async () => {
    try {
      await api.post('/admin/operations/releases', relForm);
      notify('Release record created.');
      setRelModalOpen(false);
      fetchAll();
    } catch (err) {
      notify(err.response?.data?.message || 'Error creating release.');
    }
  };

  const handleCreateBackup = async () => {
    try {
      await api.post('/admin/operations/backups', bakForm);
      notify('Backup/restore verification record saved.');
      setBakModalOpen(false);
      fetchAll();
    } catch {
      notify('Failed to save backup log.');
    }
  };

  const handleRunIntegrityAudit = async () => {
    setIntegrityLoading(true);
    try {
      const res = await api.post('/admin/operations/integrity-audit');
      if (res.data?.success) {
        setIntegrityReport(res.data);
        notify(`Database integrity check completed: ${res.data.overall}`);
      }
    } catch {
      notify('Failed to run read-only integrity check.');
    } finally {
      setIntegrityLoading(false);
    }
  };

  const handleCreateEnvironment = async () => {
    try {
      await api.post('/admin/operations/environments', envForm);
      notify('Buyer environment recorded.');
      setEnvModalOpen(false);
      fetchAll();
    } catch {
      notify('Failed to save environment.');
    }
  };

  return (
    <div style={{ padding: '2rem 1.5rem', maxWidth: '1440px', margin: '0 auto' }}>
      {toast && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 rounded bg-[#080B18] border border-cyan-500 text-cyan-200 text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <Server className="w-6 h-6 text-cyan-400" />
            <h1 className="text-2xl font-bold text-white m-0">Production Operations, Support &amp; Maintenance</h1>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Real system probes, error workflow, P0–P3 incidents, buyer support tickets, maintenance scheduling, releases, backups, and white-label environment records.
          </p>
        </div>
        <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchAll}>Refresh telemetry</Button>
      </div>

      {/* Live Alerts from Real Database State */}
      {data?.alerts?.length > 0 && (
        <div className="mb-5 space-y-2">
          {data.alerts.map((a, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <strong>[{a.severity}] {a.code}:</strong> <span>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { id: 'overview', label: 'System Health & Overview' },
          { id: 'tickets', label: `Support Tickets (${tickets.length})` },
          { id: 'errors', label: `Error Monitoring (${data?.errors?.length || 0})` },
          { id: 'incidents', label: `Incidents (${data?.incidents?.length || 0})` },
          { id: 'maintenance', label: 'Maintenance Windows' },
          { id: 'releases', label: 'Releases & Backups' },
          { id: 'environments', label: `White-Label Environments (${data?.environments?.length || 0})` }
        ].map((t) => (
          <Button key={t.id} variant={activeTab === t.id ? 'cyan' : 'secondary'} size="sm" onClick={() => setActiveTab(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>

      {loading && !data ? (
        <div className="p-10 text-center text-gray-400">Inspecting live operations state...</div>
      ) : (
        <>
          {/* TAB 1: SYSTEM HEALTH & OPERATIONS SUMMARY */}
          {activeTab === 'overview' && data && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                {Object.entries(data.health || {}).map(([key, check]) => (
                  <div key={key} className="glass-panel p-4 text-xs">
                    <div className="text-gray-400 uppercase font-mono mb-2">{key}</div>
                    <div className="mb-2">{healthBadge(check.status)}</div>
                    <div className="text-[11px] text-gray-400">
                      {check.latency_ms !== undefined ? `${check.latency_ms} ms` : check.detail || check.driver || 'Checked'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <Card title="Open Support" accent="cyan">
                  <div className="text-2xl font-black text-white">{data.support_summary?.open_tickets ?? 0}</div>
                  <div className="text-xs text-gray-400 mt-1">P0/P1 Open: {data.support_summary?.p0_p1_tickets ?? 0} • Waiting: {data.support_summary?.waiting_tickets ?? 0}</div>
                </Card>
                <Card title="Active Incidents" accent="gold">
                  <div className="text-2xl font-black text-white">
                    {(data.incidents || []).filter((i) => !['RESOLVED', 'CLOSED'].includes(i.status)).length}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Tracked P0–P3 operational records</div>
                </Card>
                <Card title="Latest Release" accent="purple">
                  <div className="text-xl font-black text-cyan-300">{data.releases?.[0]?.version || data.product?.version}</div>
                  <div className="text-xs text-gray-400 mt-1">Running v{data.product?.version} ({data.product?.environment})</div>
                </Card>
                <Card title="Maintenance" accent="gold">
                  <div className="text-lg font-bold text-white">{data.maintenance_state?.enabled ? 'ACTIVE LOCK' : 'Operational'}</div>
                  <div className="text-xs text-gray-400 mt-1">Scheduled: {(data.maintenances || []).filter((m) => m.status === 'scheduled').length}</div>
                </Card>
                <Card title="Backups & Restore" accent="cyan">
                  <div className="text-base font-bold text-white">{data.backup_summary?.latest_status || 'NOT CONFIGURED'}</div>
                  <div className="text-xs text-gray-400 mt-1">
                    Last Verified Restore: {data.backup_summary?.last_verified_restore_at ? new Date(data.backup_summary.last_verified_restore_at).toLocaleDateString() : 'None recorded'}
                  </div>
                </Card>
              </div>

              <div className="glass-panel p-5 text-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider m-0">Disaster Recovery &amp; Business Continuity Posture</h3>
                    <p className="text-gray-400 mt-1 mb-0">
                      Readiness: <strong className="text-cyan-300">{data.readiness_state || 'READY'}</strong> • Save Schema v{data.dr_summary?.save_version || 1} ({data.dr_summary?.save_snapshots_total ?? 0} recovery snapshots) • Migrations: {data.dr_summary?.migration_count ?? 0} • Failed Jobs: {data.dr_summary?.failed_jobs_count ?? 0}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleRunIntegrityAudit} disabled={integrityLoading}>
                    {integrityLoading ? 'Running Check...' : 'Run Read-Only DB Integrity Check'}
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                    <div className="text-gray-400">Retention Policy</div>
                    <div className="font-semibold text-white mt-1">
                      {data.dr_summary?.retention_policy?.daily ?? 7}d / {data.dr_summary?.retention_policy?.weekly ?? 4}w / {data.dr_summary?.retention_policy?.monthly ?? 6}m
                    </div>
                  </div>
                  <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                    <div className="text-gray-400">RPO / RTO Targets</div>
                    <div className="font-semibold text-white mt-1">
                      RPO {Math.round((data.dr_summary?.targets?.rpo_minutes ?? 1440) / 60)}h • RTO {data.dr_summary?.targets?.rto_minutes ?? 120}m
                    </div>
                  </div>
                  <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                    <div className="text-gray-400">PITR Capability</div>
                    <div className="font-semibold text-amber-300 mt-1">{data.dr_summary?.pitr_status || 'INFRASTRUCTURE_DEPENDENT'}</div>
                  </div>
                  <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
                    <div className="text-gray-400">Backup Encryption</div>
                    <div className="font-semibold text-amber-300 mt-1">{data.dr_summary?.backup_encryption || 'INFRASTRUCTURE_DEPENDENT'}</div>
                  </div>
                </div>

                {integrityReport && (
                  <div className="p-3 rounded bg-[#080B18] border border-cyan-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-white">Integrity Audit ({integrityReport.mode})</strong>
                      <Badge variant={integrityReport.overall === 'PASS' ? 'green' : integrityReport.overall === 'WARNING' ? 'gold' : 'danger'} size="sm">{integrityReport.overall}</Badge>
                    </div>
                    <div className="text-gray-300">
                      Orphan Progress: {integrityReport.metrics?.orphan_progress_rows ?? 0} • Invalid Slots/Steps: {integrityReport.metrics?.invalid_slot_or_step_rows ?? 0} • Orphan Sessions: {integrityReport.metrics?.orphan_session_rows ?? 0} • Sampled Snapshot Checksum Errors: {integrityReport.metrics?.snapshot_checksum_mismatches ?? 0} • Failed Jobs: {integrityReport.metrics?.failed_jobs_count ?? 0}
                    </div>
                  </div>
                )}
              </div>

              <div className="glass-panel p-5 text-xs">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">12-Step Post-Release Verification Checklist</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-gray-300">
                  {['1. /api/health', '2. Login Auth', '3. Admin Panel', '4. Player Portal', '5. API Routes', '6. Database Schema', '7. Game Launch', '8. Save / Load', '9. Critical Gameplay', '10. Buyer Demo', '11. Support Portal', '12. Application Logs'].map((step) => (
                    <div key={step} className="p-2 rounded bg-gray-900/60 border border-gray-800">{step}</div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BUYER SUPPORT TICKETS */}
          {activeTab === 'tickets' && (
            <div className="glass-panel overflow-hidden">
              {tickets.length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">No support tickets logged yet. Authenticated users/buyers can submit tickets via `/player/support`.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-800 bg-gray-900/50 text-gray-400">
                        <th className="p-3">Ticket</th>
                        <th className="p-3">Buyer</th>
                        <th className="p-3">Subject &amp; Category</th>
                        <th className="p-3">Priority</th>
                        <th className="p-3">Classification</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60 text-gray-200">
                      {tickets.map((t) => (
                        <tr key={t.id}>
                          <td className="p-3 font-mono text-cyan-300">{t.ticket_code}</td>
                          <td className="p-3">
                            <div className="font-semibold text-white">{t.buyer_name}</div>
                            <div className="text-[11px] text-gray-400">{t.buyer_company || t.buyer_email}</div>
                          </td>
                          <td className="p-3">
                            <div className="text-white">{t.subject}</div>
                            <div className="text-[11px] text-gray-400">{t.category}</div>
                          </td>
                          <td className="p-3"><Badge variant={t.priority === 'P0' || t.priority === 'P1' ? 'danger' : 'gold'} size="sm">{t.priority}</Badge></td>
                          <td className="p-3 text-gray-300">{t.request_classification} ({t.billing_assessment})</td>
                          <td className="p-3"><Badge variant={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'green' : 'cyan'} size="sm">{t.status}</Badge></td>
                          <td className="p-3 text-right">
                            <Button variant="outline" size="sm" onClick={() => setTicketModal({ ...t })}>Manage</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ERROR MONITORING */}
          {activeTab === 'errors' && (
            <div className="glass-panel overflow-hidden">
              {(data?.errors || []).length === 0 ? (
                <div className="p-8 text-center text-gray-400 text-xs">No application errors logged in database.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-gray-800 bg-gray-900/50 text-gray-400">
                        <th className="p-3">Time</th>
                        <th className="p-3">Source / Env</th>
                        <th className="p-3">Route &amp; Type</th>
                        <th className="p-3">Severity</th>
                        <th className="p-3">Resolution State</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60 text-gray-200">
                      {data.errors.map((err) => (
                        <tr key={err.id}>
                          <td className="p-3 font-mono">{err.occurred_at ? new Date(err.occurred_at).toLocaleString() : '—'}</td>
                          <td className="p-3">{err.error_source} ({err.environment || 'default'})</td>
                          <td className="p-3">
                            <div className="text-white font-mono">{err.error_type} • {err.endpoint || '—'}</div>
                            <div className="text-[11px] text-gray-400">{err.message_summary}</div>
                          </td>
                          <td className="p-3 uppercase font-mono">{err.severity || 'medium'}</td>
                          <td className="p-3">
                            <select
                              value={err.resolution_state || (err.is_resolved ? 'FIXED' : 'NEW')}
                              onChange={(e) => handleErrorState(err.id, e.target.value)}
                              className="p-1.5 rounded bg-[#080B18] border border-gray-700 text-white text-xs"
                            >
                              {ERROR_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: INCIDENT MANAGEMENT */}
          {activeTab === 'incidents' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button variant="cyan" size="sm" icon={Plus} onClick={() => setIncModalOpen(true)}>Log Incident</Button>
              </div>
              <div className="glass-panel overflow-hidden">
                {(data?.incidents || []).length === 0 ? (
                  <div className="p-8 text-center text-gray-400 text-xs">No operational incidents recorded.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-800 bg-gray-900/50 text-gray-400">
                          <th className="p-3">Code</th>
                          <th className="p-3">Severity</th>
                          <th className="p-3">Title &amp; System</th>
                          <th className="p-3">Detected</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/60 text-gray-200">
                        {data.incidents.map((inc) => (
                          <tr key={inc.id}>
                            <td className="p-3 font-mono text-cyan-300">{inc.incident_code}</td>
                            <td className="p-3"><Badge variant={inc.severity === 'P0' || inc.severity === 'P1' ? 'danger' : 'gold'} size="sm">{inc.severity}</Badge></td>
                            <td className="p-3">
                              <div className="font-semibold text-white">{inc.title}</div>
                              <div className="text-[11px] text-gray-400">{inc.affected_system} — {inc.description}</div>
                            </td>
                            <td className="p-3 font-mono">{inc.detected_at ? new Date(inc.detected_at).toLocaleString() : '—'}</td>
                            <td className="p-3">
                              <select value={inc.status} onChange={(e) => handleUpdateIncidentStatus(inc.id, e.target.value)} className="p-1.5 rounded bg-[#080B18] border border-gray-700 text-white text-xs">
                                {INCIDENT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                              </select>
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

          {/* TAB 5: MAINTENANCE MODE & SCHEDULED WINDOWS */}
          {activeTab === 'maintenance' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
              <div className="glass-panel p-5 space-y-4">
                <h3 className="text-sm font-bold text-white uppercase">Live Maintenance Mode (Admin Access Preserved)</h3>
                <p className="text-gray-400">Blocks non-admin gameplay, player, and social endpoints with HTTP 503 while keeping `/admin/*` and `/support/*` accessible.</p>
                <input type="text" placeholder="Public maintenance reason message" value={liveMaint.reason} onChange={(e) => setLiveMaint({ ...liveMaint, reason: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="text" placeholder="Expected availability (e.g. 20 min)" value={liveMaint.expected_availability} onChange={(e) => setLiveMaint({ ...liveMaint, expected_availability: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                  <input type="text" placeholder="Support contact email/link" value={liveMaint.support_contact} onChange={(e) => setLiveMaint({ ...liveMaint, support_contact: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                </div>
                <div className="flex gap-3">
                  <Button variant="danger" size="sm" onClick={() => handleToggleMaintenance(true)} disabled={liveMaint.enabled}>Enable Maintenance</Button>
                  <Button variant="cyan" size="sm" onClick={() => handleToggleMaintenance(false)} disabled={!liveMaint.enabled}>Restore Live Service</Button>
                </div>
              </div>

              <div className="glass-panel p-5 space-y-3">
                <h3 className="text-sm font-bold text-white uppercase">Schedule Planned Maintenance Window</h3>
                <input type="text" placeholder="Maintenance Title *" value={maintForm.title} onChange={(e) => setMaintForm({ ...maintForm, title: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <input type="datetime-local" value={maintForm.start_time} onChange={(e) => setMaintForm({ ...maintForm, start_time: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                  <input type="datetime-local" value={maintForm.expected_end} onChange={(e) => setMaintForm({ ...maintForm, expected_end: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                </div>
                <input type="text" placeholder="Reason & affected services *" value={maintForm.reason} onChange={(e) => setMaintForm({ ...maintForm, reason: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
                <Button variant="outline" size="sm" onClick={handleScheduleMaintenance}>Schedule Window</Button>

                <div className="pt-3 border-t border-gray-800 space-y-2">
                  {(data?.maintenances || []).map((m) => (
                    <div key={m.id} className="p-2 rounded bg-gray-900/60 border border-gray-800 flex justify-between items-center">
                      <div>
                        <strong className="text-white">{m.title}</strong> ({m.status})
                        <div className="text-[11px] text-gray-400">{new Date(m.start_time).toLocaleString()} • {m.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: RELEASES & BACKUPS */}
          {activeTab === 'releases' && (
            <div className="space-y-6 text-xs">
              <div className="flex flex-wrap gap-3 justify-end">
                <Button variant="outline" size="sm" icon={HardDrive} onClick={() => setBakModalOpen(true)}>Log Backup / Restore Drill</Button>
                <Button variant="cyan" size="sm" icon={PackageCheck} onClick={() => setRelModalOpen(true)}>Record Release</Button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-panel p-5">
                  <h3 className="text-sm font-bold text-white uppercase mb-3">Software Releases &amp; Compatibility</h3>
                  {(data?.releases || []).length === 0 ? <div className="text-gray-500">No release entries logged yet.</div> : (
                    <div className="space-y-2">
                      {data.releases.map((r) => (
                        <div key={r.id} className="p-3 rounded bg-gray-900/60 border border-gray-800">
                          <div className="flex justify-between items-center">
                            <strong className="text-cyan-300 font-mono">v{r.version} ({r.release_type})</strong>
                            <Badge variant={r.status === 'released' ? 'green' : r.status === 'rolled_back' ? 'danger' : 'gold'} size="sm">{r.status}</Badge>
                          </div>
                          <div className="text-white mt-1">{r.summary}</div>
                          <div className="text-[11px] text-gray-400 mt-1">Save Compatibility Verified: {r.save_compatibility_verified ? 'Yes' : 'No'} • Migrations: {r.migration_requirements || 'None'}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="glass-panel p-5">
                  <h3 className="text-sm font-bold text-white uppercase mb-3">Backup &amp; Restore Verification History</h3>
                  {(data?.backups || []).length === 0 ? <div className="text-gray-500">No backup/restore drills recorded yet.</div> : (
                    <div className="space-y-2">
                      {data.backups.map((b) => (
                        <div key={b.id} className="p-3 rounded bg-gray-900/60 border border-gray-800">
                          <div className="flex justify-between items-center gap-2">
                            <strong className="text-white uppercase">{b.backup_type} {b.backup_code ? `(${b.backup_code})` : 'Backup'}</strong>
                            <div className="flex items-center gap-1.5">
                              {b.lifecycle_state && <Badge variant="cyan" size="sm">{b.lifecycle_state}</Badge>}
                              <Badge variant={b.status === 'PASS' ? 'green' : b.status === 'WARNING' ? 'gold' : 'danger'} size="sm">{b.status}</Badge>
                            </div>
                          </div>
                          <div className="text-[11px] text-gray-400 mt-1">
                            Location: {b.storage_location} • Restore Verified: {b.restore_verified ? 'PASS' : 'Not Tested'} • {new Date(b.recorded_at).toLocaleString()}
                            {b.size_bytes ? ` • ${(b.size_bytes / 1024).toFixed(1)} KB` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: WHITE-LABEL & BUYER ENVIRONMENTS */}
          {activeTab === 'environments' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button variant="cyan" size="sm" icon={Plus} onClick={() => setEnvModalOpen(true)}>Add Buyer Environment</Button>
              </div>
              <div className="glass-panel overflow-hidden">
                {(data?.environments || []).length === 0 ? (
                  <div className="p-8 text-center text-gray-400 text-xs">No buyer environment records tracked yet (zero secrets stored).</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-gray-800 bg-gray-900/50 text-gray-400">
                          <th className="p-3">Buyer &amp; Env</th>
                          <th className="p-3">Versions (FE / BE / DB)</th>
                          <th className="p-3">Branding &amp; Customizations</th>
                          <th className="p-3">License Status</th>
                          <th className="p-3">Support Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/60 text-gray-200">
                        {data.environments.map((ev) => (
                          <tr key={ev.id}>
                            <td className="p-3"><strong className="text-white">{ev.buyer_company}</strong><div className="text-[11px] text-gray-400">{ev.environment_name} • {ev.deployment_type}</div></td>
                            <td className="p-3 font-mono">{ev.frontend_version} / {ev.backend_version} / {ev.database_version}</td>
                            <td className="p-3">{ev.branding_mode}<div className="text-[11px] text-gray-400">{ev.customizations || 'Standard'}</div></td>
                            <td className="p-3">
                              <select
                                value={ev.license_status}
                                onChange={async (e) => {
                                  await api.put(`/admin/operations/environments/${ev.id}`, { license_status: e.target.value });
                                  fetchAll();
                                }}
                                className="p-1 rounded bg-[#080B18] border border-gray-700 text-white text-xs"
                              >
                                {LICENSE_STATUSES.map((ls) => <option key={ls} value={ls}>{ls}</option>)}
                              </select>
                            </td>
                            <td className="p-3 text-gray-300">{ev.support_status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* TICKET TRIAGE MODAL */}
      {ticketModal && (
        <Modal isOpen={true} onClose={() => setTicketModal(null)} title={`Triage ${ticketModal.ticket_code}`} size="lg">
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
              <strong className="text-white text-sm block mb-1">{ticketModal.subject}</strong>
              <p className="text-gray-300 m-0">{ticketModal.description}</p>
              {ticketModal.attachment_path && (
                <a href={`${api.defaults.baseURL || '/api'}/support/tickets/${ticketModal.id}/attachment`} className="inline-flex items-center gap-1 text-cyan-400 mt-2">
                  <Download className="w-3.5 h-3.5" /> {ticketModal.attachment_original_name || 'Download Attachment'}
                </a>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-gray-400 block mb-1">Status</label>
                <select value={ticketModal.status} onChange={(e) => setTicketModal({ ...ticketModal, status: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  {TICKET_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Priority</label>
                <select value={ticketModal.priority} onChange={(e) => setTicketModal({ ...ticketModal, priority: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  {TICKET_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Request Classification</label>
                <select value={ticketModal.request_classification} onChange={(e) => setTicketModal({ ...ticketModal, request_classification: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  {['Bug', 'Maintenance', 'Configuration', 'Customization', 'New Feature'].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-gray-400 block mb-1">Scope Assessment</label>
                <select value={ticketModal.billing_assessment} onChange={(e) => setTicketModal({ ...ticketModal, billing_assessment: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                  {['Included', 'Paid', 'Requires Proposal'].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-gray-400 block mb-1">Buyer-Visible Response</label>
              <textarea rows={2} value={ticketModal.buyer_visible_response || ''} onChange={(e) => setTicketModal({ ...ticketModal, buyer_visible_response: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            </div>
            <div>
              <label className="text-amber-300 block mb-1">Internal Engineer Notes (NEVER shown to buyer)</label>
              <textarea rows={2} value={ticketModal.internal_notes || ''} onChange={(e) => setTicketModal({ ...ticketModal, internal_notes: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setTicketModal(null)}>Cancel</Button>
              <Button variant="cyan" size="sm" onClick={handleSaveTicket}>Save Ticket Update</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* LOG INCIDENT MODAL */}
      {incModalOpen && (
        <Modal isOpen={true} onClose={() => setIncModalOpen(false)} title="Log Operational Incident" size="md">
          <div className="space-y-3 text-xs">
            <input type="text" placeholder="Incident Title *" value={incForm.title} onChange={(e) => setIncForm({ ...incForm, title: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <div className="grid grid-cols-2 gap-3">
              <select value={incForm.severity} onChange={(e) => setIncForm({ ...incForm, severity: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                <option value="P0">P0 — Critical Outage / Security</option>
                <option value="P1">P1 — Major Functionality</option>
                <option value="P2">P2 — Moderate Issue</option>
                <option value="P3">P3 — Minor Issue</option>
              </select>
              <input type="text" placeholder="Affected System *" value={incForm.affected_system} onChange={(e) => setIncForm({ ...incForm, affected_system: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            </div>
            <textarea rows={3} placeholder="Description & impact *" value={incForm.description} onChange={(e) => setIncForm({ ...incForm, description: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setIncModalOpen(false)}>Cancel</Button>
              <Button variant="cyan" size="sm" onClick={handleCreateIncident}>Create Incident</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* RECORD RELEASE MODAL */}
      {relModalOpen && (
        <Modal isOpen={true} onClose={() => setRelModalOpen(false)} title="Record Software Release" size="md">
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input type="text" placeholder="Version (e.g. 1.1.3)" value={relForm.version} onChange={(e) => setRelForm({ ...relForm, version: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              <select value={relForm.release_type} onChange={(e) => setRelForm({ ...relForm, release_type: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                {['MAJOR', 'MINOR', 'PATCH', 'HOTFIX'].map((rt) => <option key={rt} value={rt}>{rt}</option>)}
              </select>
              <input type="date" value={relForm.release_date} onChange={(e) => setRelForm({ ...relForm, release_date: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            </div>
            <input type="text" placeholder="Release Summary *" value={relForm.summary} onChange={(e) => setRelForm({ ...relForm, summary: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <input type="text" placeholder="Migration Requirements" value={relForm.migration_requirements} onChange={(e) => setRelForm({ ...relForm, migration_requirements: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <label className="flex items-center gap-2 text-gray-300">
              <input type="checkbox" checked={relForm.save_compatibility_verified} onChange={(e) => setRelForm({ ...relForm, save_compatibility_verified: e.target.checked })} />
              Existing player save compatibility verified
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRelModalOpen(false)}>Cancel</Button>
              <Button variant="cyan" size="sm" onClick={handleCreateRelease}>Save Release</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* RECORD BACKUP / RESTORE MODAL */}
      {bakModalOpen && (
        <Modal isOpen={true} onClose={() => setBakModalOpen(false)} title="Log Backup or Restore Drill" size="md">
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <select value={bakForm.backup_type} onChange={(e) => setBakForm({ ...bakForm, backup_type: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                <option value="database">Database</option>
                <option value="files">Files</option>
                <option value="full">Full (DB + Files)</option>
              </select>
              <select value={bakForm.status} onChange={(e) => setBakForm({ ...bakForm, status: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                <option value="PASS">PASS</option>
                <option value="WARNING">WARNING</option>
                <option value="FAIL">FAIL</option>
              </select>
            </div>
            <input type="text" placeholder="Storage Location *" value={bakForm.storage_location} onChange={(e) => setBakForm({ ...bakForm, storage_location: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <label className="flex items-center gap-2 text-gray-300">
              <input type="checkbox" checked={bakForm.restore_verified} onChange={(e) => setBakForm({ ...bakForm, restore_verified: e.target.checked })} />
              Full restore drill executed &amp; verified
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setBakModalOpen(false)}>Cancel</Button>
              <Button variant="cyan" size="sm" onClick={handleCreateBackup}>Record Entry</Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ADD BUYER ENVIRONMENT MODAL */}
      {envModalOpen && (
        <Modal isOpen={true} onClose={() => setEnvModalOpen(false)} title="Track Buyer / White-Label Environment" size="md">
          <div className="space-y-3 text-xs">
            <input type="text" placeholder="Buyer Company *" value={envForm.buyer_company} onChange={(e) => setEnvForm({ ...envForm, buyer_company: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <div className="grid grid-cols-2 gap-2">
              <input type="text" placeholder="Deployment Type" value={envForm.deployment_type} onChange={(e) => setEnvForm({ ...envForm, deployment_type: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
              <select value={envForm.license_status} onChange={(e) => setEnvForm({ ...envForm, license_status: e.target.value })} className="p-2 rounded bg-[#080B18] border border-gray-800 text-white">
                {LICENSE_STATUSES.map((ls) => <option key={ls} value={ls}>{ls}</option>)}
              </select>
            </div>
            <input type="text" placeholder="Branding Mode (Standard / White-Label)" value={envForm.branding_mode} onChange={(e) => setEnvForm({ ...envForm, branding_mode: e.target.value })} className="w-full p-2 rounded bg-[#080B18] border border-gray-800 text-white" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setEnvModalOpen(false)}>Cancel</Button>
              <Button variant="cyan" size="sm" onClick={handleCreateEnvironment}>Save Environment</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
