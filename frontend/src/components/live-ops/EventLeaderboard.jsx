import React from 'react';
import { Trophy } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';

const CATEGORIES = [
  { id: 'highest_score', label: 'Highest Score' },
  { id: 'most_event_points', label: 'Most Event Points' },
  { id: 'fastest_completion', label: 'Fastest Completion' },
  { id: 'most_challenges_completed', label: 'Challenges Cleared' },
];

export default function EventLeaderboard({
  events = [],
  selectedEventSlug,
  onSelectSlug,
  category = 'highest_score',
  onSelectCategory,
  entries = [],
}) {
  return (
    <Card
      title="Event Leaderboard"
      subtitle="Privacy-respecting, server-ranked standings with deterministic tie-breakers"
      headerRight={<Trophy size={17} color="#F5B942" />}
    >
      <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        {events.length > 0 && (
          <select
            aria-label="Select Leaderboard Event"
            value={selectedEventSlug}
            onChange={(e) => onSelectSlug?.(e.target.value)}
            style={{
              padding: '0.5rem 0.7rem',
              borderRadius: '8px',
              background: '#11182c',
              border: '1px solid var(--border-subtle)',
              color: '#FFFFFF',
              fontSize: '0.8rem',
              maxWidth: '100%',
            }}
          >
            {events.map((ev) => (
              <option key={ev.slug} value={ev.slug}>{ev.name}</option>
            ))}
          </select>
        )}

        <select
          aria-label="Select Leaderboard Category"
          value={category}
          onChange={(e) => onSelectCategory?.(e.target.value)}
          style={{
            padding: '0.5rem 0.7rem',
            borderRadius: '8px',
            background: '#11182c',
            border: '1px solid var(--border-subtle)',
            color: '#FFFFFF',
            fontSize: '0.8rem',
            maxWidth: '100%',
          }}
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>

      {entries.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.84rem', padding: '0.6rem 0' }}>
          No public event participants ranked yet for this category.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {entries.map((row) => (
            <div
              key={row.rank}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.6rem 0.85rem',
                borderRadius: '8px',
                background: row.is_current_user ? 'rgba(0, 217, 255, 0.1)' : 'rgba(255,255,255,0.03)',
                border: row.is_current_user ? '1px solid rgba(0, 217, 255, 0.4)' : '1px solid var(--border-subtle)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Badge variant={row.rank <= 3 ? 'gold' : 'purple'} size="sm">#{row.rank}</Badge>
                <span style={{ color: '#FFFFFF', fontWeight: 700, fontSize: '0.86rem' }}>{row.display_name}</span>
                {row.active_title && (
                  <span style={{ fontSize: '0.72rem', color: '#00D9FF' }}>[{row.active_title}]</span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                <span>Score: <strong style={{ color: '#FFFFFF' }}>{row.best_score}</strong></span>
                <span>Pts: <strong style={{ color: '#F5B942' }}>{row.event_points}</strong></span>
                <span>Cleared: <strong style={{ color: '#10B981' }}>{row.challenges_completed}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
