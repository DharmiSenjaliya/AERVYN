import { useState, useEffect } from 'react';
import GameState from '../engine/GameState';

/**
 * AERVYN: Echoes of Time - Screen-Space Temporal Post-VFX
 * Provides non-intrusive cinematic vignette overlays for Time Freeze,
 * Time Rewind, Time Echo, and Combat Criticals.
 */
export default function TemporalScreenEffects() {
  const [echoActive, setEchoActive] = useState(false);
  const [rewindActive, setRewindActive] = useState(false);
  const [freezeActive, setFreezeActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [effectsIntensity, setEffectsIntensity] = useState('full');

  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      const rm = Boolean(state.settings?.reducedMotion);
      setReducedMotion(rm);
      setEffectsIntensity(state.settings?.screenEffectsIntensity || (rm ? 'reduced' : 'full'));
    });

    const handleEchoStart = () => setEchoActive(true);
    const handleEchoEnd = () => setEchoActive(false);

    const handleRewindStart = () => setRewindActive(true);
    const handleRewindEnd = () => setRewindActive(false);

    const handleFreezeStart = () => setFreezeActive(true);
    const handleFreezeEnd = () => setFreezeActive(false);

    window.addEventListener('aervyn:time-echo-start', handleEchoStart);
    window.addEventListener('aervyn:time-echo-end', handleEchoEnd);
    window.addEventListener('aervyn:time-rewind-start', handleRewindStart);
    window.addEventListener('aervyn:time-rewind-end', handleRewindEnd);
    window.addEventListener('aervyn:time-freeze-start', handleFreezeStart);
    window.addEventListener('aervyn:time-freeze-end', handleFreezeEnd);

    return () => {
      unsub();
      window.removeEventListener('aervyn:time-echo-start', handleEchoStart);
      window.removeEventListener('aervyn:time-echo-end', handleEchoEnd);
      window.removeEventListener('aervyn:time-rewind-start', handleRewindStart);
      window.removeEventListener('aervyn:time-rewind-end', handleRewindEnd);
      window.removeEventListener('aervyn:time-freeze-start', handleFreezeStart);
      window.removeEventListener('aervyn:time-freeze-end', handleFreezeEnd);
    };
  }, []);

  if (effectsIntensity === 'off') return null;
  if (!echoActive && !rewindActive && !freezeActive) return null;
  const softEffects = reducedMotion || effectsIntensity === 'reduced';

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 900,
        transition: 'all 0.3s ease-out'
      }}
    >
      {/* 1. Time Freeze Screen Fringe (Cyan Crystal Frost) */}
      {freezeActive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: softEffects
              ? 'inset 0 0 35px rgba(56, 189, 248, 0.3)'
              : 'inset 0 0 80px rgba(56, 189, 248, 0.55)',
            border: '2px solid rgba(56, 189, 248, 0.4)',
            backdropFilter: softEffects ? 'none' : 'contrast(1.1) saturate(1.2)'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '1.2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#38BDF8',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              textShadow: '0 0 10px rgba(56, 189, 248, 0.8)',
              background: 'rgba(8, 11, 24, 0.75)',
              padding: '0.25rem 0.8rem',
              borderRadius: '999px',
              border: '1px solid rgba(56, 189, 248, 0.5)'
            }}
          >
            Chronostasis Active
          </div>
        </div>
      )}

      {/* 2. Time Rewind Screen Vignette (Violet Temporal Continuum) */}
      {rewindActive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: softEffects
              ? 'inset 0 0 40px rgba(168, 85, 247, 0.35)'
              : 'inset 0 0 95px rgba(168, 85, 247, 0.65)',
            border: '2px solid rgba(168, 85, 247, 0.5)',
            backgroundImage: softEffects
              ? 'none'
              : 'radial-gradient(circle at center, transparent 65%, rgba(168, 85, 247, 0.2) 100%)'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '1.2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#A855F7',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              textShadow: '0 0 10px rgba(168, 85, 247, 0.8)',
              background: 'rgba(8, 11, 24, 0.75)',
              padding: '0.25rem 0.8rem',
              borderRadius: '999px',
              border: '1px solid rgba(168, 85, 247, 0.5)'
            }}
          >
            Temporal Rewind Engaging
          </div>
        </div>
      )}

      {/* 3. Time Echo Radial Pulse (Gold & Blue Epiphany) */}
      {echoActive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 70px rgba(245, 185, 66, 0.45)',
            border: '2px solid rgba(245, 185, 66, 0.35)'
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '1.2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#F5B942',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              textShadow: '0 0 10px rgba(245, 185, 66, 0.8)',
              background: 'rgba(8, 11, 24, 0.75)',
              padding: '0.25rem 0.8rem',
              borderRadius: '999px',
              border: '1px solid rgba(245, 185, 66, 0.5)'
            }}
          >
            Timeline Resonance Detected
          </div>
        </div>
      )}
    </div>
  );
}
