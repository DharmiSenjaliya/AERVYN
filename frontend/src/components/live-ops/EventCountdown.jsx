import React from 'react';
import { Clock } from 'lucide-react';

export function formatCountdownSeconds(totalSeconds) {
  if (totalSeconds === null || totalSeconds === undefined) return 'Ongoing';
  const s = Math.max(0, Math.floor(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m ${sec}s`;
  return `${h}h ${m}m ${sec}s`;
}

export default function EventCountdown({ secondsRemaining, elapsedTick = 0, label = 'Ends in' }) {
  const remaining = secondsRemaining !== null && secondsRemaining !== undefined
    ? Math.max(0, secondsRemaining - elapsedTick)
    : null;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        fontSize: '0.75rem',
        color: '#00D9FF',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <Clock size={12} aria-hidden="true" />
      <span>{label}: {formatCountdownSeconds(remaining)}</span>
    </span>
  );
}
