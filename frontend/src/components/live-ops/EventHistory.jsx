import React from 'react';
import { History, Archive, Receipt } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';

export default function EventHistory({ archivedEvents = [], pastSeasons = [], transactions = [] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <Card
        title="Currency Transaction Ledger"
        subtitle="Audit-verified Chrono Token earn & deterministic spend history"
        headerRight={<Receipt size={16} color="#00D9FF" />}
      >
        {transactions.length === 0 ? (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            No Chrono Token transactions recorded yet. Complete live challenges to earn tokens.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {transactions.map((tx) => (
              <div
                key={tx.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.8rem',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                }}
              >
                <div>
                  <Badge variant={tx.transaction_type === 'EARN' ? 'success' : 'warning'} size="sm" style={{ marginRight: '0.45rem' }}>
                    {tx.transaction_type}
                  </Badge>
                  <span style={{ color: '#FFFFFF' }}>{tx.description || tx.source}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <strong style={{ color: tx.amount >= 0 ? '#10B981' : '#F5B942' }}>
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} Tokens
                  </strong>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    Bal: {tx.balance_after}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        title="Completed & Archived Events"
        subtitle="Past seasonal operations and completed challenges preserved in the archive"
        headerRight={<History size={16} color="#A855F7" />}
      >
        {archivedEvents.length === 0 ? (
          <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem' }}>
            No archived events recorded yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.8rem' }}>
            {archivedEvents.map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: '0.9rem',
                  borderRadius: '8px',
                  background: 'rgba(255,255,255,0.025)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <Badge variant="purple" size="sm">{String(ev.status).toUpperCase()}</Badge>
                  <span style={{ fontSize: '0.72rem', color: '#00D9FF' }}>{ev.player_points ?? 0} pts</span>
                </div>
                <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '0.92rem', color: '#FFFFFF' }}>{ev.name}</h4>
                <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{ev.description}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {pastSeasons.length > 0 && (
        <Card title="Immutable Past Seasons" headerRight={<Archive size={16} color="#F5B942" />}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {pastSeasons.map((s) => (
              <div key={s.id} style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(255,255,255,0.025)', border: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#FFFFFF', fontSize: '0.9rem' }}>{s.name}</strong>
                  <Badge variant="gold" size="sm">ARCHIVE LOCKED</Badge>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginTop: '0.2rem' }}>{s.description}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
