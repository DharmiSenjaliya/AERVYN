import React from 'react';
import { Lock } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import EventCountdown from './EventCountdown';

export default function EventCard({ event, selected, elapsedTick = 0, onSelect, upcoming = false }) {
  const accent = event.theme_color || '#00D9FF';
  const eligible = event.eligibility?.eligible !== false;
  const completedChallenges = (event.challenges || []).filter((c) => c.completed).length;
  const totalChallenges = (event.challenges || []).length;

  return (
    <Card
      onClick={() => onSelect?.(event)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(event);
        }
      }}
      style={{
        cursor: 'pointer',
        padding: '1.1rem',
        border: selected ? `1px solid ${accent}` : '1px solid var(--border-subtle)',
        background: selected ? 'rgba(0, 217, 255, 0.08)' : 'rgba(13, 18, 36, 0.85)',
        transition: 'border-color 0.2s ease, background 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          <Badge variant={upcoming ? 'purple' : 'cyan'} size="sm">
            {String(event.type || 'event').replace('_', ' ').toUpperCase()}
          </Badge>
          {!eligible && (
            <Badge variant="warning" size="sm">
              <Lock size={11} style={{ marginRight: '0.2rem' }} />
              LOCKED
            </Badge>
          )}
        </div>
        <EventCountdown
          secondsRemaining={upcoming ? event.seconds_to_start : event.seconds_remaining}
          elapsedTick={elapsedTick}
          label={upcoming ? 'Starts in' : 'Ends in'}
        />
      </div>

      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#FFFFFF', margin: '0 0 0.35rem 0' }}>
        {event.name}
      </h3>
      <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', margin: '0 0 0.75rem 0', lineHeight: 1.45 }}>
        {event.description}
      </p>

      {!upcoming && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem', color: 'var(--color-text-secondary)', marginBottom: '0.25rem' }}>
            <span>Challenges: {completedChallenges}/{totalChallenges}</span>
            <span style={{ color: '#00D9FF', fontWeight: 700 }}>{event.completion_percent ?? 0}%</span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
            <div style={{ width: `${event.completion_percent ?? 0}%`, height: '100%', background: accent, borderRadius: '999px' }} />
          </div>
        </div>
      )}

      {!eligible && event.eligibility?.reasons?.length > 0 && (
        <div style={{ marginTop: '0.55rem', fontSize: '0.72rem', color: '#F5B942' }}>
          {event.eligibility.reasons[0]}
        </div>
      )}
    </Card>
  );
}
