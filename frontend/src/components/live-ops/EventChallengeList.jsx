import React from 'react';
import { CheckCircle2, Gift, Sparkles, Lock } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import EventCountdown from './EventCountdown';

export default function EventChallengeList({ event, elapsedTick = 0, busyId = null, onClaimChallenge }) {
  if (!event) return null;
  const eligible = event.eligibility?.eligible !== false;
  const challenges = event.challenges || [];

  return (
    <Card
      title={`${event.name} — Challenges`}
      subtitle={event.reset_period && event.reset_period !== 'none'
        ? `Reset Cadence: ${String(event.reset_period).toUpperCase()} UTC`
        : 'Server-Verified Progression Track'}
      headerRight={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Badge variant="gold" size="sm">{event.player_points ?? 0} Event Pts</Badge>
          <EventCountdown secondsRemaining={event.seconds_remaining} elapsedTick={elapsedTick} />
        </div>
      }
    >
      {!eligible && (
        <div
          style={{
            marginBottom: '0.85rem',
            padding: '0.75rem',
            borderRadius: '8px',
            background: 'rgba(245, 185, 66, 0.1)',
            border: '1px solid rgba(245, 185, 66, 0.3)',
            color: '#F5B942',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Lock size={15} />
          <span>{(event.eligibility?.reasons || ['Player eligibility criteria not met yet.']).join(' ')}</span>
        </div>
      )}

      {event.community_target > 0 && (
        <div style={{ marginBottom: '0.9rem', padding: '0.7rem', borderRadius: '8px', background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.25)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: '#E2E8F0', marginBottom: '0.3rem' }}>
            <span>Community Rift Goal</span>
            <span>{event.community_progress ?? 0} / {event.community_target}</span>
          </div>
          <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.min(100, Math.round(((event.community_progress ?? 0) / Math.max(1, event.community_target)) * 100))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #A855F7, #00D9FF)',
              }}
            />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {challenges.map((ch) => (
          <div
            key={ch.id}
            style={{
              padding: '0.9rem',
              borderRadius: '10px',
              background: 'rgba(255,255,255,0.03)',
              border: ch.completed ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                  <Badge variant="purple" size="sm">{String(ch.difficulty || 'normal').toUpperCase()}</Badge>
                  <Badge variant="cyan" size="sm">{String(ch.category || 'challenge').toUpperCase()}</Badge>
                  {ch.claimed && <Badge variant="success" size="sm">CLAIMED</Badge>}
                </div>
                <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700, color: '#FFFFFF' }}>{ch.title}</h4>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{ch.description}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.76rem', color: '#F5B942', fontWeight: 700 }}>
                  <Sparkles size={13} />
                  <span>+{ch.xp_reward} XP &bull; +{ch.token_reward} Tokens</span>
                </div>

                {ch.completed && !ch.claimed ? (
                  <Button
                    variant="cyan"
                    size="xs"
                    icon={Gift}
                    loading={busyId === `c_${ch.id}`}
                    disabled={!eligible}
                    onClick={() => onClaimChallenge?.(ch.id, event.slug)}
                  >
                    Claim Reward
                  </Button>
                ) : ch.claimed ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.74rem', color: '#10B981', fontWeight: 700 }}>
                    <CheckCircle2 size={14} /> Claimed
                  </span>
                ) : (
                  <span style={{ fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                    Complete in Gameplay
                  </span>
                )}
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--color-text-secondary)', marginBottom: '0.25rem' }}>
                <span>Objective: {ch.objective_type}</span>
                <span>{ch.current_progress} / {ch.target_count} ({ch.progress_percent}%)</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.07)', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${ch.progress_percent}%`,
                    height: '100%',
                    background: ch.completed ? '#10B981' : '#00D9FF',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
