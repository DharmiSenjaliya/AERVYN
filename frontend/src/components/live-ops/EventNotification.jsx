import React from 'react';
import { Bell, Check } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';

const PREF_LABELS = [
  { key: 'event_notifications', label: 'Event Launch' },
  { key: 'challenge_notifications', label: 'Challenge Clear' },
  { key: 'event_ending_notifications', label: 'Ending Soon' },
  { key: 'reward_notifications', label: 'Shop / Season Unlocks' },
];

export default function EventNotification({
  notifications = [],
  preferences = null,
  onMarkRead,
  onTogglePreference,
}) {
  return (
    <Card
      title="Live Ops Bulletins & Preferences"
      subtitle="Control which seasonal alerts you receive"
      headerRight={<Bell size={16} color="#00D9FF" />}
    >
      {preferences && (
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap',
            paddingBottom: '0.85rem',
            marginBottom: '0.85rem',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          {PREF_LABELS.map((p) => {
            const active = preferences[p.key] !== false;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onTogglePreference?.(p.key, !active)}
                style={{
                  padding: '0.35rem 0.65rem',
                  borderRadius: '999px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: active ? '1px solid rgba(0,217,255,0.5)' : '1px solid var(--border-subtle)',
                  background: active ? 'rgba(0,217,255,0.12)' : 'rgba(255,255,255,0.03)',
                  color: active ? '#00D9FF' : 'var(--color-text-muted)',
                }}
              >
                {active ? 'ON' : 'OFF'}: {p.label}
              </button>
            );
          })}
        </div>
      )}

      {notifications.length === 0 ? (
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.83rem' }}>No active bulletins.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              style={{
                padding: '0.7rem 0.85rem',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.6rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                  <Badge variant="cyan" size="sm">{String(n.type || 'bulletin').replace(/_/g, ' ').toUpperCase()}</Badge>
                  <strong style={{ color: '#FFFFFF', fontSize: '0.84rem' }}>{n.title}</strong>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>{n.message}</div>
              </div>
              {!n.is_read && n.user_id && (
                <Button variant="ghost" size="xs" icon={Check} onClick={() => onMarkRead?.(n.id)}>
                  Mark Read
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
