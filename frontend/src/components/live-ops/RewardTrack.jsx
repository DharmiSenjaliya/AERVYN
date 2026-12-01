import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import Badge from '../common/Badge';
import Button from '../common/Button';

export default function RewardTrack({ levels = [], currentLevel = 1, busyId = null, onClaimLevel }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.8rem' }}>
      {levels.map((lvl) => (
        <div
          key={lvl.level}
          style={{
            padding: '0.9rem',
            borderRadius: '10px',
            background: lvl.claimed
              ? 'rgba(16, 185, 129, 0.08)'
              : lvl.unlocked
              ? 'rgba(0, 217, 255, 0.08)'
              : 'rgba(255, 255, 255, 0.025)',
            border: lvl.claimed
              ? '1px solid rgba(16, 185, 129, 0.4)'
              : lvl.unlocked
              ? '1px solid rgba(0, 217, 255, 0.45)'
              : '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '0.6rem',
          }}
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <Badge variant={lvl.unlocked ? 'cyan' : 'purple'} size="sm">LVL {lvl.level}</Badge>
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{lvl.required_xp} XP</span>
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>{lvl.reward_name}</div>
            <p style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', margin: '0.2rem 0 0 0', lineHeight: 1.4 }}>
              {lvl.reward_description}
            </p>
            {lvl.token_amount > 0 && (
              <div style={{ fontSize: '0.73rem', color: '#F5B942', marginTop: '0.35rem', fontWeight: 700 }}>
                +{lvl.token_amount} Chrono Tokens
              </div>
            )}
          </div>

          <div>
            {lvl.claimed ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: '#10B981', fontWeight: 700 }}>
                <CheckCircle2 size={14} /> Unlocked
              </span>
            ) : lvl.unlocked ? (
              <Button
                variant="cyan"
                size="xs"
                icon={Award}
                loading={busyId === `s_${lvl.level}`}
                onClick={() => onClaimLevel?.(lvl.level)}
                style={{ width: '100%' }}
              >
                Claim Level {lvl.level}
              </Button>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.73rem', color: 'var(--color-text-muted)' }}>
                <Lock size={13} /> Reach Level {lvl.level}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
