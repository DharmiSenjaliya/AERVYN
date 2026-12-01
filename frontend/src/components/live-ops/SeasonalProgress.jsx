import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import Card from '../common/Card';
import Badge from '../common/Badge';
import RewardTrack from './RewardTrack';

export default function SeasonalProgress({ season, busyId = null, onClaimLevel }) {
  if (!season) {
    return (
      <Card title="Seasonal Progression Track">
        <div style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
          No active season scheduled right now. Check Event History for archived seasons.
        </div>
      </Card>
    );
  }

  const prog = season.player_progress || { event_xp: 0, current_level: 1, xp_in_level: 0, xp_to_next_level: 150, level_progress_percent: 0 };

  return (
    <Card
      title={`${season.name} — Seasonal Track`}
      subtitle={`Theme: ${season.theme} • 100% Free Deterministic Progression (Zero RNG / Zero Paid Tiers)`}
      headerRight={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Badge variant="gold" size="sm">Level {prog.current_level} / {season.max_level}</Badge>
          <Badge variant="cyan" size="sm"><Sparkles size={11} style={{ marginRight: '0.25rem' }} />{prog.event_xp} Event XP</Badge>
        </div>
      }
    >
      <div style={{ marginBottom: '1rem', padding: '0.85rem', borderRadius: '10px', background: 'rgba(168,85,247,0.08)', border: '1px solid rgba(168,85,247,0.25)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#E2E8F0', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={14} color="#00D9FF" />
            {season.description}
          </span>
          <span style={{ fontWeight: 700, color: '#00D9FF' }}>
            {prog.xp_in_level} / {prog.xp_to_next_level} XP to Level {Math.min(season.max_level, prog.current_level + 1)}
          </span>
        </div>
        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.08)', borderRadius: '999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${prog.level_progress_percent ?? 0}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #A855F7, #00D9FF)',
              transition: 'width 0.35s ease',
            }}
          />
        </div>
      </div>

      <RewardTrack
        levels={season.levels || []}
        currentLevel={prog.current_level}
        busyId={busyId}
        onClaimLevel={onClaimLevel}
      />
    </Card>
  );
}
