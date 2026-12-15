import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  RotateCcw,
  Home
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import SaveSystem from '../systems/SaveSystem';
import { useI18n } from '../../context/I18nContext';

/**
 * AERVYN: Echoes of Time - World Victory & Restoration Screen
 * Chapter completion telemetry, XP granted, Next Chapter trigger, and Return to Launcher.
 */
export default function VictoryScreen({ worldId = 'world_1', onFreeRoam = () => {} }) {
  const navigate = useNavigate();
  const { t, formatNumber } = useI18n();
  const state = GameState.getState();
  const activeWorld = worldId || state.worldId;
  const cardRef = useRef(null);

  useEffect(() => {
    if (!cardRef.current || state.settings?.reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 24, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' }
      );
    }, cardRef);
    return () => ctx.revert();
  }, [state.settings?.reducedMotion]);

  const worldMeta = {
    world_1: {
      title: 'The Forgotten Awakening Complete',
      badge: 'Mission Complete • Past — 1240 AD',
      heading: 'THE FORGOTTEN AWAKENING COMPLETE!',
      description: 'You entered the Forgotten Kingdom, claimed the Chrono Keystone, gathered the scattered fragments, unlocked the ancient stone gateway, and awakened the Time Portal.',
      xp: 500,
      itemLabel: 'Keystone Fragments',
      itemCount: '3 / 3',
      nextWorld: 'world_2',
      nextLabel: 'Proceed to World 2: The Broken Present'
    },
    world_2: {
      title: 'World 2 Restored',
      badge: 'Present — 2026 AD Restored',
      heading: 'CENTRAL TIME CORE REPAIRED!',
      description: 'You have stabilized the Broken Present metropolis, recovered all 3 Quantum Cores, synchronized the zero-point phase matrix, and awakened the next timeline gateway.',
      xp: 750,
      itemLabel: 'Quantum Cores',
      itemCount: '3 / 3',
      nextWorld: 'world_3',
      nextLabel: 'Proceed to World 3: The Fractured Future'
    },
    world_3: {
      title: 'World 3 Restored',
      badge: 'Future — 3140 AD Restored',
      heading: 'THE CHRONARCH DEFEATED!',
      description: 'You have shattered the Chronarch’s temporal stasis field, reclaimed all three Chrono Shards, and stabilized the Master Timeline Engine at the End of Time.',
      xp: 1000,
      itemLabel: 'Chrono Shards',
      itemCount: '3 / 3',
      nextWorld: 'world_final',
      nextLabel: 'Proceed to Final Chapter: The Last Timeline'
    },
    world_final: {
      title: 'Campaign Complete',
      badge: 'Zero Horizon Sealed',
      heading: 'ETERNITY HARMONIZED!',
      description: 'You have harmonized the Primordial Chrono Core and sealed the sovereign fate of all timelines across eternity.',
      xp: 1500,
      itemLabel: 'Epoch Keystones',
      itemCount: '3 / 3',
      nextWorld: null,
      nextLabel: 'View Campaign Grand Finale'
    }
  };

  const meta = worldMeta[activeWorld] || worldMeta.world_1;

  const handleNextChapter = async () => {
    AudioSystem.playPortalActivate();
    if (meta.nextWorld) {
      GameState.setWorld(meta.nextWorld);
      await SaveSystem.loadProgress(meta.nextWorld, SaveSystem.getSlot());
      GameState.setScene('playing');
    } else {
      navigate('/launcher');
    }
  };

  const handleReturnToLauncher = () => {
    AudioSystem.playInteract();
    GameState.setScene('menu');
  };

  return (
    <div
      data-gamepad-overlay="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(8, 11, 24, 0.95)',
        backdropFilter: 'blur(16px)',
        zIndex: 600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        animation: 'shimmer 0.5s ease'
      }}
    >
      <div
        ref={cardRef}
        className="glass-panel-heavy cyber-border"
        style={{
          width: '100%',
          maxWidth: '560px',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          borderColor: 'var(--border-gold)',
          boxShadow: 'var(--shadow-glow-gold)'
        }}
      >
        {/* Official Brand Logo */}
        <div style={{ marginBottom: '1.25rem' }}>
          <Logo size="md" glow={true} showTagline={false} />
        </div>

        <Badge variant="gold" size="md" pulse={true} style={{ marginBottom: '0.75rem' }}>
          {meta.badge}
        </Badge>

        <h1
          style={{
            fontSize: 'clamp(1.5rem, 3.5vw, 2rem)',
            color: '#FFFFFF',
            marginBottom: '0.5rem',
            letterSpacing: '0.04em'
          }}
        >
          {meta.heading}
        </h1>

        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginBottom: '1.75rem', lineHeight: 1.5 }}>
          {meta.description}
        </p>

        {/* Stats Summary Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1rem',
            marginBottom: '2rem'
          }}
        >
          <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>XP Awarded</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-gold)', marginTop: '2px' }}>
              +{meta.xp}
            </div>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
              {meta.itemLabel}
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-cyan)', marginTop: '2px' }}>
              {meta.itemCount}
            </div>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{t('common.status', 'Timeline State')} (+{formatNumber(meta.xp)} XP)</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--color-success)', marginTop: '2px' }}>{t('victory.timelineRestored', 'RESTORED')}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {meta.nextWorld && (
            <Button
              variant="cyan"
              fullWidth
              size="lg"
              icon={ArrowRight}
              onClick={handleNextChapter}
              style={{ fontWeight: 800 }}
            >
              {meta.nextLabel}
            </Button>
          )}

          <Button
            variant="gold"
            fullWidth
            size="md"
            icon={Home}
            onClick={handleReturnToLauncher}
          >
            {t('victory.returnDashboard', 'Return to Game Launcher')}
          </Button>

          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={RotateCcw}
            onClick={onFreeRoam}
          >
            {t('victory.continueExploring', 'Explore in Free Roam')}
          </Button>
        </div>
      </div>
    </div>
  );
}
