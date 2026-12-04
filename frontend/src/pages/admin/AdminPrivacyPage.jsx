import { useState, useEffect, useCallback } from 'react';
import { Shield, FileCheck, Trash2, Clock, Play, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import api from '../../services/api';

export default function AdminPrivacyPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [retentionReport, setRetentionReport] = useState(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/privacy/overview');
      if (res.data?.success) setData(res.data);
    } catch {
      notify('Insufficient permission or error loading privacy governance records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/admin/privacy/overview');
        if (active && res.data?.success) setData(res.data);
      } catch {
        if (active) notify('Insufficient permission or error loading privacy governance records.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleDataRequestStatus = async (id, status) => {
    try {
      await api.put(`/admin/privacy/data-requests/${id}`, { status });
      notify(`Data request #${id} marked ${status}.`);
      fetchOverview();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to update data request.');
    }
  };

  const handleProcessDeletion = async (id, action) => {
    try {
      await api.post(`/admin/privacy/deletion-requests/${id}/process`, { action });
      notify(`Deletion request #${id} ${action === 'execute' ? 'executed & anonymized' : 'rejected'}.`);
      fetchOverview();
    } catch (err) {
      notify(err.response?.data?.message || 'Unable to process deletion request.');
    }
  };

  const handleTogglePolicy = async (policy) => {
    try {
      await api.put(`/admin/privacy/retention-policies/${policy.id}`, {
        retention_days: policy.retention_days,
        auto_cleanup_enabled: !policy.auto_cleanup_enabled
      });
      notify(`Policy '${policy.category_key}' updated.`);
      fetchOverview();
    } catch (err) {
      notify(err.response?.data?.message || 'Restricted to Super Admin / Admin.');
    }
  };

  const handleRunRetention = async (dryRun) => {
    try {
      const res = await api.post('/admin/privacy/retention/run', { dry_run: dryRun, process_deletions: false });
      setRetentionReport(res.data?.report || null);
      notify(dryRun ? 'Retention dry-run completed.' : 'Eligible retention cleanup executed.');
      fetchOverview();
    } catch (err) {
      notify(err.response?.data?.message || 'Retention run restricted to Super Admin / Admin.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {toast && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', background: 'rgba(0, 217, 255, 0.14)', border: '1px solid var(--color-cyan)', color: '#E2E8F0', fontSize: '0.84rem' }}>
          {toast}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={22} style={{ color: 'var(--color-cyan)' }} />
            <span>Privacy, Consents & Lifecycle Governance</span>
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
            Least-privilege handling of data access requests, scheduled deletions, consent records, retention policies, and privacy audit logs.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" icon={Play} onClick={() => handleRunRetention(true)}>
            Retention Dry-Run
          </Button>
          <Button variant="gold" size="sm" icon={Clock} onClick={() => handleRunRetention(false)}>
            Run Eligible Cleanup
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      {data?.summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
          <Card hover={false}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>OPEN DATA REQUESTS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#00D9FF' }}>{data.summary.open_data_requests}</div>
          </Card>
          <Card hover={false}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>SCHEDULED DELETIONS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#F5B942' }}>{data.summary.scheduled_deletions}</div>
          </Card>
          <Card hover={false}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>COMPLETED DELETIONS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#10B981' }}>{data.summary.completed_deletions}</div>
          </Card>
          <Card hover={false}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>ANALYTICS OPT-IN USERS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 700, color: '#FFFFFF' }}>{data.summary.consent_summary?.optional_analytics_opt_in ?? 0}</div>
          </Card>
        </div>
      )}

      {retentionReport && (
        <Card hover={false} style={{ borderColor: 'rgba(0, 217, 255, 0.4)' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#00D9FF', marginBottom: '0.5rem' }}>
            Latest Retention Run ({retentionReport.dry_run ? 'DRY-RUN' : 'EXECUTED'} — {retentionReport.checked_at_utc})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', fontSize: '0.78rem' }}>
            {(retentionReport.results || []).map((r) => (
              <Badge key={r.category_key} variant="cyan" size="sm">
                {r.category_key}: {r.status} (affected={r.affected})
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {loading ? (
        <Card hover={false}>Loading privacy governance telemetry...</Card>
      ) : (
        <>
          {/* Data Access Requests */}
          <Card hover={false}>
            <h2 style={{ fontSize: '1rem', color: '#FFFFFF', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <FileCheck size={17} style={{ color: '#00D9FF' }} />
              <span>Data Access & Export Requests</span>
            </h2>
            {(data?.data_requests || []).length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No data access requests recorded.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {data.data_requests.map((r) => (
                  <div key={r.id} style={{ padding: '0.65rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
                    <div>
                      <strong>{r.request_code}</strong> &bull; {r.request_type} &bull; <Badge variant="cyan" size="sm">{r.status}</Badge>
                      {r.export_job && <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>Export: {r.export_job.status} ({r.export_job.file_size_bytes} B)</span>}
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <Button variant="secondary" size="xs" onClick={() => handleDataRequestStatus(r.id, 'COMPLETED')}>Mark Complete</Button>
                      <Button variant="ghost" size="xs" onClick={() => handleDataRequestStatus(r.id, 'REJECTED')}>Reject</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Deletion Requests */}
          <Card hover={false}>
            <h2 style={{ fontSize: '1rem', color: '#FFFFFF', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Trash2 size={17} style={{ color: '#F87171' }} />
              <span>Account Deletion Queue</span>
            </h2>
            {(data?.deletion_requests || []).length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No account deletion requests recorded.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {data.deletion_requests.map((d) => (
                  <div key={d.id} style={{ padding: '0.65rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
                    <div>
                      <strong>{d.deletion_code}</strong> ({d.subject_ref}) &bull; <Badge variant={d.status === 'COMPLETED' ? 'green' : 'gold'} size="sm">{d.status}</Badge>
                      {d.grace_period_ends_at && <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>Grace ends: {new Date(d.grace_period_ends_at).toLocaleDateString()}</span>}
                    </div>
                    {['PENDING', 'SCHEDULED'].includes(d.status) && (
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <Button variant="danger" size="xs" icon={CheckCircle2} onClick={() => handleProcessDeletion(d.id, 'execute')}>Execute Now</Button>
                        <Button variant="ghost" size="xs" icon={XCircle} onClick={() => handleProcessDeletion(d.id, 'reject')}>Reject</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Retention Policies */}
          <Card hover={false}>
            <h2 style={{ fontSize: '1rem', color: '#FFFFFF', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Clock size={17} style={{ color: '#F5B942' }} />
              <span>Retention Policies</span>
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {(data?.retention_policies || []).map((p) => (
                <div key={p.id} style={{ padding: '0.7rem', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.8rem' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{p.label} ({p.retention_days} days &bull; {p.action_type})</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)' }}>{p.target_table_or_path} &bull; {p.description}</div>
                  </div>
                  <Button variant={p.auto_cleanup_enabled ? 'cyan' : 'secondary'} size="xs" onClick={() => handleTogglePolicy(p)}>
                    {p.auto_cleanup_enabled ? 'Auto-Cleanup: ON' : 'Manual Only'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Privacy Audit Trail */}
          <Card hover={false}>
            <h2 style={{ fontSize: '1rem', color: '#FFFFFF', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <AlertTriangle size={17} style={{ color: '#00D9FF' }} />
              <span>Privacy Audit Trail ({(data?.privacy_audit_logs || []).length})</span>
            </h2>
            {(data?.privacy_audit_logs || []).length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>No privacy audit entries yet (or hidden for non-super-admin role).</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem' }}>
                {data.privacy_audit_logs.slice(0, 15).map((log) => (
                  <div key={log.id} style={{ padding: '0.45rem 0.65rem', borderRadius: '6px', background: 'rgba(255,255,255,0.02)', display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span><strong>{log.action}</strong> ({log.entity_type || '-'} #{log.entity_id || '-'})</span>
                    <span style={{ color: 'var(--color-text-muted)' }}>{log.actor_role} &bull; {new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
