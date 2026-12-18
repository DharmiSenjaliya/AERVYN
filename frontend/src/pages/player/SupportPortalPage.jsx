import { useState, useEffect } from 'react';
import { LifeBuoy, Plus, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import api from '../../services/api';

const CATEGORIES = [
  'Gameplay', 'Performance', 'Account', 'Installation', 'API',
  'Security', 'Other'
];

const fieldStyle = {
  width: '100%',
  padding: '0.6rem 0.8rem',
  borderRadius: 'var(--radius-sm)',
  background: '#080B18',
  border: '1px solid var(--border-subtle)',
  color: '#FFFFFF',
  fontSize: '0.82rem',
  outline: 'none',
  boxSizing: 'border-box'
};

/**
 * Authenticated Player Support Portal (/player/support)
 * Strictly scoped to tickets owned by the logged-in account.
 */
export default function SupportPortalPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', category: 'Gameplay', priority: 'P2', buyer_company: '', description: '' });
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [replyText, setReplyText] = useState({});
  const [msg, setMsg] = useState(null);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/support/tickets');
      if (res.data?.success) setTickets(res.data.tickets || []);
    } catch {
      setMsg({ type: 'error', text: 'Failed to load your support tickets.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get('/support/tickets');
        if (active && res.data?.success) setTickets(res.data.tickets || []);
      } catch {
        if (active) setMsg({ type: 'error', text: 'Failed to load your support tickets.' });
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('subject', form.subject);
      fd.append('category', form.category);
      fd.append('priority', form.priority);
      if (form.buyer_company) fd.append('buyer_company', form.buyer_company);
      fd.append('description', form.description);
      if (attachment) fd.append('attachment', attachment);

      const res = await api.post('/support/tickets', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        setMsg({ type: 'success', text: `Support ticket ${res.data.ticket?.ticket_code} created.` });
        setForm({ subject: '', category: 'Gameplay', priority: 'P2', buyer_company: '', description: '' });
        setAttachment(null);
        loadTickets();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.message || 'Failed to submit ticket.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplyAction = async (ticketId, action = 'reply') => {
    const text = (replyText[ticketId] || (action === 'close' ? 'Closed by requester.' : action === 'reopen' ? 'Reopened by requester.' : '')).trim();
    if (!text) return;
    try {
      await api.post(`/support/tickets/${ticketId}/reply`, { message: text, action });
      setReplyText((prev) => ({ ...prev, [ticketId]: '' }));
      loadTickets();
    } catch {
      setMsg({ type: 'error', text: 'Failed to update ticket thread.' });
    }
  };

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '1.5rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <LifeBuoy size={28} color="#00D9FF" />
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Player Support Portal</h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)', margin: '0.2rem 0 0 0' }}>
            Submit gameplay, performance, or account support tickets linked to your profile.
          </p>
        </div>
      </div>

      {msg && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            fontSize: '0.82rem',
            background: msg.type === 'success' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
            border: `1px solid ${msg.type === 'success' ? 'rgba(16, 185, 129, 0.45)' : 'rgba(239, 68, 68, 0.45)'}`,
            color: msg.type === 'success' ? '#6EE7B7' : '#FCA5A5'
          }}
        >
          {msg.text}
        </div>
      )}

      {/* Create Ticket Card */}
      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <h2 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
            <Plus size={16} color="#00D9FF" /> New Support Request
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
            <input
              type="text"
              required
              minLength={4}
              placeholder="Subject *"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              style={fieldStyle}
            />
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={fieldStyle}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} style={fieldStyle}>
              <option value="P0">P0 — Critical Issue</option>
              <option value="P1">P1 — Major Issue</option>
              <option value="P2">P2 — Moderate Issue</option>
              <option value="P3">P3 — Minor / Question</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
            <input
              type="text"
              placeholder="Device / Platform (Optional)"
              value={form.buyer_company}
              onChange={(e) => setForm({ ...form, buyer_company: e.target.value })}
              style={fieldStyle}
            />
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,.txt,.log,.json"
              onChange={(e) => setAttachment(e.target.files?.[0] || null)}
              style={{ ...fieldStyle, padding: '0.45rem 0.7rem', color: 'var(--color-text-secondary)' }}
            />
          </div>

          <textarea
            required
            minLength={10}
            rows={3}
            placeholder="Describe what happened, steps to reproduce, and expected outcome *"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            style={{ ...fieldStyle, resize: 'vertical' }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="submit" variant="cyan" size="sm" icon={Send} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Own Tickets List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <h2 style={{ fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>
          Your Tickets ({tickets.length})
        </h2>

        {loading ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            Loading tickets...
          </Card>
        ) : tickets.length === 0 ? (
          <Card style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            No support tickets submitted under your account yet.
          </Card>
        ) : (
          tickets.map((t) => (
            <Card key={t.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div>
                  <span style={{ fontFamily: 'monospace', color: '#00D9FF', marginRight: '0.5rem' }}>{t.ticket_code}</span>
                  <strong style={{ color: '#FFFFFF', fontSize: '0.92rem' }}>{t.subject}</strong>
                  <span style={{ color: 'var(--color-text-muted)', marginLeft: '0.5rem' }}>({t.category})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Badge variant={t.priority === 'P0' || t.priority === 'P1' ? 'danger' : 'gold'} size="sm">{t.priority}</Badge>
                  <Badge variant={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'green' : 'cyan'} size="sm">{t.status}</Badge>
                </div>
              </div>

              <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>{t.description}</p>

              {t.buyer_visible_response && (
                <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(0, 217, 255, 0.08)', border: '1px solid var(--border-cyan)', color: '#E0F2FE' }}>
                  <strong style={{ display: 'block', color: '#00D9FF', marginBottom: '0.25rem' }}>Official Support Response:</strong>
                  {t.buyer_visible_response}
                </div>
              )}

              {(t.replies || []).length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingLeft: '0.75rem', borderLeft: '2px solid var(--border-subtle)', color: 'var(--color-text-muted)' }}>
                  {t.replies.map((r, i) => (
                    <div key={i}><strong style={{ color: 'var(--color-text-secondary)' }}>{r.author_name}:</strong> {r.message}</div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.6rem', borderTop: '1px solid var(--border-subtle)' }}>
                <input
                  type="text"
                  placeholder="Write a reply..."
                  value={replyText[t.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                  style={{ ...fieldStyle, flex: '1 1 200px' }}
                />
                <Button variant="outline" size="sm" onClick={() => handleReplyAction(t.id, 'reply')}>Reply</Button>
                {t.status !== 'CLOSED' ? (
                  <Button variant="ghost" size="sm" icon={CheckCircle2} onClick={() => handleReplyAction(t.id, 'close')}>Close</Button>
                ) : (
                  <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => handleReplyAction(t.id, 'reopen')}>Reopen</Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
