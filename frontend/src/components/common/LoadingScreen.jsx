import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Logo from './Logo';
import Button from './Button';
import { useBranding } from '../../context/BrandingContext';

/**
 * Cinematic AERVYN Loading Screen
 * - Displays official AERVYN logo and game title
 * - Shows world-specific ambient artwork gradients
 * - Supports measurable percentage progress OR honest indeterminate mode (never fabricates %)
 * - Includes rotating gameplay tips and stalled-load / error recovery UI
 */
export default function LoadingScreen({
  progress = null,
  message = null,
  worldId = null,
  fullScreen = true,
  error = null,
  onRetry = () => window.location.reload(),
  stallTimeoutMs = 20000
}) {
  const { branding } = useBranding();
  const [loreIndex, setLoreIndex] = useState(0);
  const [stalled, setStalled] = useState(false);

  const worldConfigs = {
    world_1: {
      label: 'ENTERING THE LOST KINGDOM // YEAR -840',
      eraTag: 'ACT I • ANCIENT SANCTUARY',
      backdrop: 'radial-gradient(circle at 50% 40%, rgba(245, 185, 66, 0.14) 0%, rgba(0, 217, 255, 0.08) 38%, rgba(8, 11, 24, 0.97) 75%)',
      accent: '#F5B942'
    },
    world_2: {
      label: 'ENTERING THE BROKEN PRESENT // YEAR 2026',
      eraTag: 'ACT II • SHATTERED METROPOLIS',
      backdrop: 'radial-gradient(circle at 50% 40%, rgba(22, 140, 255, 0.16) 0%, rgba(56, 189, 248, 0.08) 38%, rgba(5, 8, 20, 0.97) 75%)',
      accent: '#00D9FF'
    },
    world_3: {
      label: 'ENTERING THE FRACTURED FUTURE // YEAR 2480',
      eraTag: 'ACT III • CELESTIAL RESEARCH SPIRE',
      backdrop: 'radial-gradient(circle at 50% 40%, rgba(112, 71, 255, 0.18) 0%, rgba(0, 217, 255, 0.08) 38%, rgba(6, 4, 18, 0.97) 75%)',
      accent: '#C084FC'
    },
    world_final: {
      label: 'ENTERING THE LAST TIMELINE // ZERO HORIZON',
      eraTag: 'FINALE • CONVERGENCE NEXUS',
      backdrop: 'radial-gradient(circle at 50% 40%, rgba(254, 240, 138, 0.16) 0%, rgba(168, 85, 247, 0.12) 42%, rgba(4, 2, 12, 0.98) 78%)',
      accent: '#FEF08A'
    }
  };

  const activeWorld = (worldId && worldConfigs[worldId]) || null;
  const activeMessage = message || activeWorld?.label || 'SYNCHRONIZING TEMPORAL MATRIX...';
  const accentColor = activeWorld?.accent || 'var(--color-cyan)';

  const loreTips = [
    'Use [E] near ancient pedestals, terminals, and pickups to interact with world devices.',
    'Hold [Shift] to sprint across crumbling bridges and evade environmental hazards.',
    'Open your Story Journal anytime with [J] or Side Quests with [O].',
    'Track Chrono Shards and hidden discoveries with [C] and World Mastery with [M].',
    'Adjust graphics quality in Settings if you experience framerate drops on battery power.',
    'Chronostasis freezes nearby temporal traps and creates traversal windows.',
    'At the Zero Horizon, your final decision determines one of two campaign endings.',
    'Cloud saves synchronize automatically at checkpoints and can be triggered manually in Pause.'
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setLoreIndex((prev) => (prev + 1) % loreTips.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [loreTips.length]);

  useEffect(() => {
    if (!stallTimeoutMs) return;
    const stallTimer = setTimeout(() => {
      setStalled(true);
    }, stallTimeoutMs);
    return () => clearTimeout(stallTimer);
  }, [stallTimeoutMs]);

  const hasExactProgress = typeof progress === 'number' && !Number.isNaN(progress);
  const clampedProgress = hasExactProgress ? Math.min(100, Math.max(0, Math.round(progress))) : null;

  const containerStyle = fullScreen
    ? {
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: '#060913',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        backgroundImage: activeWorld?.backdrop || 'radial-gradient(circle at center, rgba(16, 140, 255, 0.14) 0%, rgba(8, 11, 24, 0.97) 72%)'
      }
    : {
        width: '100%',
        minHeight: '380px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        backgroundImage: activeWorld?.backdrop || undefined
      };

  return (
    <div style={containerStyle} role="status" aria-live="polite" aria-label={activeMessage}>
      {/* World Era Badge */}
      {activeWorld?.eraTag && (
        <div
          style={{
            marginBottom: '0.9rem',
            padding: '0.25rem 0.75rem',
            borderRadius: '999px',
            border: `1px solid ${accentColor}`,
            background: 'rgba(8, 11, 24, 0.75)',
            color: accentColor,
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.16em'
          }}
        >
          {activeWorld.eraTag}
        </div>
      )}

      {/* Outer Rotating Energy Ring + Official Logo */}
      <div
        style={{
          position: 'relative',
          width: '210px',
          height: '210px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.5rem'
        }}
      >
        <div
          className="animate-spin-slow"
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            border: `2px dashed ${accentColor}`,
            opacity: 0.45,
            boxShadow: `0 0 25px rgba(0, 217, 255, 0.22)`
          }}
        />
        <div
          className="animate-spin-reverse"
          style={{
            position: 'absolute',
            width: '78%',
            height: '78%',
            borderRadius: '50%',
            border: '2px solid transparent',
            borderTopColor: 'var(--color-purple)',
            borderBottomColor: accentColor,
            boxShadow: '0 0 20px rgba(112, 71, 255, 0.32)'
          }}
        />
        <div style={{ zIndex: 2 }}>
          <Logo size="md" glow={true} showTagline={false} />
        </div>
      </div>

      {/* Game Title */}
      <div
        style={{
          fontSize: '0.82rem',
          fontWeight: 800,
          letterSpacing: '0.22em',
          color: '#FFFFFF',
          marginBottom: '0.4rem',
          textAlign: 'center'
        }}
      >
        {branding?.white_label_enabled && branding?.product_name ? branding.product_name : 'AERVYN: ECHOES OF TIME'}
      </div>

      {/* Loading Status Message */}
      <h3
        style={{
          fontSize: '1.02rem',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: accentColor,
          fontWeight: 700,
          marginBottom: '0.9rem',
          textAlign: 'center',
          textShadow: '0 0 10px rgba(0, 217, 255, 0.45)'
        }}
      >
        {error ? 'TEMPORAL SYNCHRONIZATION ERROR' : activeMessage}
      </h3>

      {/* Honest Progress Indicator (Exact if measured, otherwise indeterminate) */}
      {!error && (
        <>
          <div
            style={{
              width: '100%',
              maxWidth: '340px',
              height: '7px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              borderRadius: 'var(--radius-full)',
              overflow: 'hidden',
              border: '1px solid var(--border-subtle)',
              marginBottom: '0.5rem',
              position: 'relative'
            }}
          >
            {hasExactProgress ? (
              <div
                style={{
                  height: '100%',
                  width: `${clampedProgress}%`,
                  background: 'linear-gradient(90deg, #168CFF, #00D9FF, #F5B942)',
                  boxShadow: '0 0 12px var(--color-cyan)',
                  transition: 'width 0.3s ease'
                }}
              />
            ) : (
              <div
                style={{
                  height: '100%',
                  width: '40%',
                  background: `linear-gradient(90deg, #168CFF, ${accentColor})`,
                  boxShadow: '0 0 14px var(--color-cyan)',
                  animation: 'shimmer 1.6s infinite ease-in-out',
                  borderRadius: 'var(--radius-full)'
                }}
              />
            )}
          </div>
          <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: 'var(--color-text-muted)', marginBottom: '1.25rem' }}>
            {hasExactProgress ? `${clampedProgress}% VERIFIED` : 'INITIALIZING ENGINE & ASSETS...'}
          </div>
        </>
      )}

      {/* Error or Stalled Load Recovery */}
      {(error || stalled) && (
        <div
          className="glass-panel"
          style={{
            maxWidth: '460px',
            padding: '1.1rem 1.25rem',
            marginBottom: '1.25rem',
            borderColor: error ? 'rgba(239, 68, 68, 0.5)' : 'rgba(245, 185, 66, 0.45)',
            textAlign: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: error ? '#F87171' : '#F5B942', fontWeight: 700, fontSize: '0.85rem', marginBottom: '0.4rem' }}>
            <AlertTriangle size={16} />
            <span>{error ? 'Loading Interrupted' : 'Taking longer than expected'}</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', marginBottom: '0.85rem' }}>
            {error || 'Your connection or browser shader compilation is still initializing. You can retry loading or return to the main showcase.'}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <Button variant="cyan" size="sm" icon={RefreshCw} onClick={onRetry}>
              Retry Loading
            </Button>
            <a href="/">
              <Button variant="secondary" size="sm" icon={Home}>
                Return Home
              </Button>
            </a>
          </div>
        </div>
      )}

      {/* Lore Hint Ticker */}
      <div
        style={{
          maxWidth: '500px',
          width: '100%',
          textAlign: 'center',
          fontSize: '0.84rem',
          color: 'var(--color-text-secondary)',
          fontStyle: 'italic',
          padding: '0.65rem 1rem',
          background: 'rgba(22, 30, 53, 0.6)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-subtle)',
          minHeight: '46px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <span>&ldquo;{loreTips[loreIndex]}&rdquo;</span>
      </div>
    </div>
  );
}
