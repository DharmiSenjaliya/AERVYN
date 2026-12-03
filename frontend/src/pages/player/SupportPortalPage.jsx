import { useState, useEffect } from 'react';
import { LifeBuoy, Plus, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import api from '../../services/api';

const CATEGORIES = [
  'Installation', 'Deployment', 'Gameplay', 'Admin', 'API', 'Database',
  'Performance', 'Security', 'White-label', 'Customization', 'Billing/Commercial',
  'Documentation', 'Other'
];

/**
 * Authenticated Buyer / Post-Sale Support Portal (/player/support)
 * Strictly scoped to tickets owned by the logged-in account (IDOR protected server-side; internal notes never exposed).
 */
export default function SupportPortalPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ subject: '', category: 'Installation', priority: 'P2', buyer_company: '', description: '' });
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
        setForm({ subject: '', category: 'Installation', priority: 'P2', buyer_company: '', description: '' });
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
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '2rem 1.25rem' }}>
      <div className="flex items-center gap-3 mb-6">
        <LifeBuoy className="w-7 h-7 text-cyan-400" />
        <div>
          <h1 className="text-2xl font-bold text-white m-0">Buyer &amp; Platform Support Portal</h1>
          <p className="text-xs text-gray-400 m-0">Submit installation, deployment, white-label, or technical tickets securely scoped to your account.</p>
        </div>
      </div>

      {msg && (
        <div className={`mb-5 p-3 rounded text-xs border ${msg.type === 'success' ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-rose-950/40 border-rose-500/40 text-rose-300'}`}>
          {msg.text}
        </div>
      )}

      {/* Create Ticket Card */}
      <form onSubmit={handleSubmit} className="glass-panel p-5 mb-8 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 m-0">
          <Plus className="w-4 h-4 text-cyan-400" /> New Support Request
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input type="text" required minLength={4} placeholder="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="sm:col-span-2 p-2.5 rounded bg-[#080B18] border border-gray-800 text-white" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="p-2.5 rounded bg-[#080B18] border border-gray-800 text-white">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="p-2.5 rounded bg-[#080B18] border border-gray-800 text-white">
            <option value="P0">P0 — Critical Outage</option>
            <option value="P1">P1 — Major Issue</option>
            <option value="P2">P2 — Moderate Issue</option>
            <option value="P3">P3 — Minor / Question</option>
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" placeholder="Company / Organization (Optional)" value={form.buyer_company} onChange={(e) => setForm({ ...form, buyer_company: e.target.value })} className="p-2.5 rounded bg-[#080B18] border border-gray-800 text-white" />
          <input type="file" accept=".jpg,.jpeg,.png,.pdf,.txt,.log,.json" onChange={(e) => setAttachment(e.target.files?.[0] || null)} className="p-2 rounded bg-[#080B18] border border-gray-800 text-gray-300" />
        </div>
        <textarea required minLength={10} rows={3} placeholder="Describe environment, steps to reproduce, and expected outcome *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2.5 rounded bg-[#080B18] border border-gray-800 text-white" />
        <div className="flex justify-end">
          <Button type="submit" variant="cyan" size="sm" icon={Send} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </Button>
        </div>
      </form>

      {/* Own Tickets List */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider">Your Tickets ({tickets.length})</h2>
        {loading ? (
          <div className="p-6 text-center text-gray-400 text-xs">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="glass-panel p-6 text-center text-gray-400 text-xs">No support tickets submitted under your account yet.</div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="glass-panel p-5 text-xs space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-cyan-300 mr-2">{t.ticket_code}</span>
                  <strong className="text-white text-sm">{t.subject}</strong>
                  <span className="text-gray-400 ml-2">({t.category})</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={t.priority === 'P0' || t.priority === 'P1' ? 'danger' : 'gold'} size="sm">{t.priority}</Badge>
                  <Badge variant={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'green' : 'cyan'} size="sm">{t.status}</Badge>
                </div>
              </div>
              <p className="text-gray-300 m-0">{t.description}</p>
              {t.buyer_visible_response && (
                <div className="p-3 rounded bg-cyan-950/30 border border-cyan-500/30 text-cyan-100">
                  <strong className="block text-cyan-300 mb-1">Official Support Response ({t.request_classification} / {t.billing_assessment}):</strong>
                  {t.buyer_visible_response}
                </div>
              )}
              {(t.replies || []).length > 0 && (
                <div className="space-y-1 pl-3 border-l border-gray-800 text-gray-400">
                  {t.replies.map((r, i) => (
                    <div key={i}><strong className="text-gray-200">{r.author_name}:</strong> {r.message}</div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-800">
                <input
                  type="text"
                  placeholder="Write a reply..."
                  value={replyText[t.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                  className="flex-1 min-w-[200px] p-2 rounded bg-[#080B18] border border-gray-800 text-white"
                />
                <Button variant="outline" size="sm" onClick={() => handleReplyAction(t.id, 'reply')}>Reply</Button>
                {t.status !== 'CLOSED' ? (
                  <Button variant="ghost" size="sm" icon={CheckCircle2} onClick={() => handleReplyAction(t.id, 'close')}>Close</Button>
                ) : (
                  <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => handleReplyAction(t.id, 'reopen')}>Reopen</Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
