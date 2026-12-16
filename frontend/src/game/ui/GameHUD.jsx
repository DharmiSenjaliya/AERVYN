import { useState, useEffect } from 'react';
import {
  Heart,
  Zap,
  Pause,
  Volume2,
  VolumeX,
  CloudOff,
  Shield,
  Wind,
  Sliders,
  Navigation
} from 'lucide-react';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import AudioSettings from '../audio/AudioSettings';
import Badge from '../../components/common/Badge';
import Logo from '../../components/common/Logo';
import InventoryModal from './InventoryModal';
import InputDeviceManager from '../controls/InputDeviceManager';
import { getActiveWorldDestination, computeCompassBearing } from '../systems/WorldDestinations';
import { useBranding } from '../../context/BrandingContext';
import { useI18n } from '../../context/I18nContext';
import '../styles/GameOverlay.css';

/**
 * Clean Minimal In-Game HUD Overlay
 * Shows only essential gameplay vitals, branding/world context, Settings/Audio/Pause,
 * active combat alerts, interaction prompt, and compact active mission objective.
 */
export default function GameHUD({ onPause = () => {}, onOpenSettings = () => {}, isMobile = false }) {
  const { branding } = useBranding();
  const { t, formatNumber } = useI18n();
  const [hudState, setHudState] = useState(GameState.getState());
  const [encounterBanner, setEncounterBanner] = useState(null);
  const [objectiveBanner, setObjectiveBanner] = useState(null);
  const [pointerLocked, setPointerLocked] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.pointerLockElement) : false
  );
  const [floaters, setFloaters] = useState([]);
  const [muted, setMuted] = useState(() => AudioSettings.getSettings().muted);
  const [inventoryOpen, setInventoryOpen] = useState(false);

  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      setHudState({ ...state });
    });

    const handlePointerLock = () => {
      setPointerLocked(Boolean(document.pointerLockElement));
    };

    const handleObjectiveUpdated = (e) => {
      const detail = e.detail;
      if (!detail?.text) return;
      setObjectiveBanner(detail);
      setTimeout(() => {
        setObjectiveBanner((prev) => (prev?.step === detail.step ? null : prev));
      }, 2800);
    };

    const handleToggleInventory = () => {
      setInventoryOpen((prev) => !prev);
    };

    const handleEncounterStart = (e) => {
      setEncounterBanner({ type: 'start', title: e.detail.title });
      setTimeout(() => setEncounterBanner((prev) => (prev?.title === e.detail.title ? null : prev)), 3500);
    };

    const handleEncounterComplete = (e) => {
      setEncounterBanner({ type: 'complete', title: e.detail.title, xp: e.detail.xpEarned });
      setTimeout(() => setEncounterBanner((prev) => (prev?.title === e.detail.title ? null : prev)), 4000);
    };

    const handleCombatFloater = (e) => {
      const f = e.detail;
      setFloaters((prev) => [...prev, f]);
      setTimeout(() => {
        setFloaters((prev) => prev.filter((item) => item.id !== f.id));
      }, 1000);
    };

    document.addEventListener('pointerlockchange', handlePointerLock);
    window.addEventListener('aervyn:objective-updated', handleObjectiveUpdated);
    window.addEventListener('aervyn:toggle-inventory', handleToggleInventory);
    window.addEventListener('aervyn:encounter-start', handleEncounterStart);
    window.addEventListener('aervyn:encounter-complete', handleEncounterComplete);
    window.addEventListener('aervyn:combat-floater', handleCombatFloater);

    return () => {
      unsub();
      document.removeEventListener('pointerlockchange', handlePointerLock);
      window.removeEventListener('aervyn:objective-updated', handleObjectiveUpdated);
      window.removeEventListener('aervyn:toggle-inventory', handleToggleInventory);
      window.removeEventListener('aervyn:encounter-start', handleEncounterStart);
      window.removeEventListener('aervyn:encounter-complete', handleEncounterComplete);
      window.removeEventListener('aervyn:combat-floater', handleCombatFloater);
    };
  }, []);

  const { player, mission, interactionPrompt, worldName, boss } = hudState;

  const stamina = Math.round(player?.stamina ?? 100);
  const activeDest = getActiveWorldDestination(hudState);
  const bearing =
    activeDest && Array.isArray(player?.position)
      ? computeCompassBearing(player.position, hudState.cameraYaw ?? 0, activeDest.position)
      : null;

  return (
    <>
      <div className="aervyn-hud-root">
        {/* TOP STACK: Vitals/Branding + Compass + Alerts (keeps middle viewport clear) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {/* 1. TOP BAR */}
          <div className="aervyn-hud-topbar">
          {/* Vitals (Health, Stamina & Chrono Energy) */}
          <div className="glass-panel aervyn-hud-vitals">
            {/* Health */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#FFFFFF', marginBottom: '2px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Heart size={11} color="#EF4444" fill="#EF4444" />
                  {t('gameHud.vitals', 'HEALTH')}
                </span>
                <span>{formatNumber(Math.round(player.health))}%</span>
              </div>
              <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${player.health}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #EF4444, #F87171)'
                  }}
                />
              </div>
            </div>

            {/* Stamina */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#FFFFFF', marginBottom: '2px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Wind size={11} color="#F5B942" />
                  {t('gameHud.stamina', 'STAMINA')}
                </span>
                <span>{formatNumber(stamina)}%</span>
              </div>
              <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${stamina}%`,
                    height: '100%',
                    background: stamina <= 20 ? 'linear-gradient(90deg, #F59E0B, #EF4444)' : 'linear-gradient(90deg, #F59E0B, #FDE047)'
                  }}
                />
              </div>
            </div>

            {/* Chrono Energy */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', color: '#FFFFFF', marginBottom: '2px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Zap size={11} color="#00D9FF" fill="#00D9FF" />
                  {t('gameHud.chronoPower', 'CHRONO POWER')}
                </span>
                <span>{formatNumber(Math.round(player.chronoEnergy))}%</span>
              </div>
              <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${player.chronoEnergy}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #168CFF, #00D9FF)'
                  }}
                />
              </div>
            </div>
          </div>

          {/* Official AERVYN Branding, World Badge & Cloud Save Status */}
          <div
            className="aervyn-hud-brand-row"
            style={{
              order: isMobile ? 3 : 0,
              width: isMobile ? '100%' : undefined,
              justifyContent: isMobile ? 'space-between' : 'center'
            }}
          >
            <div
              className="glass-panel"
              style={{
                padding: isMobile ? '0.25rem 0.55rem' : '0.32rem 0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem'
              }}
            >
              <Logo size="xs" glow={false} />
              <span className="hide-mobile" style={{ width: '1px', height: '16px', background: 'var(--border-subtle)' }} />
              <Badge variant="cyan" size="sm" pulse={true}>
                {branding?.white_label_enabled && branding?.product_name ? branding.product_name : worldName}
              </Badge>
              {hudState.inventory?.hasKeystone && (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('aervyn:epoch-shift-request'))}
                  title="Shift World Epoch [T]"
                  style={{
                    background:
                      hudState.currentEpoch === 'past'
                        ? 'rgba(245, 185, 66, 0.22)'
                        : 'rgba(56, 189, 248, 0.16)',
                    border: `1px solid ${hudState.currentEpoch === 'past' ? '#F5B942' : '#38BDF8'}`,
                    color: hudState.currentEpoch === 'past' ? '#FDE68A' : '#BAE6FD',
                    borderRadius: '4px',
                    padding: '0.18rem 0.45rem',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    cursor: 'pointer'
                  }}
                >
                  {hudState.currentEpoch === 'past' ? '1240 AD • PAST [T]' : 'PRESENT • RUIN [T]'}
                </button>
              )}
            </div>
            {hudState.saveStatus === 'save_failed_retrying' && (
              <div
                className="glass-panel animate-pulse"
                role="status"
                title={hudState.saveErrorMessage || 'Connection interrupted — buffered locally and retrying'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: '#FCA5A5',
                  border: '1px solid rgba(239, 68, 68, 0.55)'
                }}
              >
                <CloudOff size={13} />
                <span>SAVE FAILED — Retrying{hudState.saveRetrySeconds ? ` (${hudState.saveRetrySeconds}s)` : '...'}</span>
              </div>
            )}

            {hudState.saveStatus === 'save_failed' && (
              <div
                className="glass-panel"
                role="alert"
                title={hudState.saveErrorMessage || 'Cloud save failed'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: '#EF4444',
                  border: '1px solid rgba(239, 68, 68, 0.7)'
                }}
              >
                <CloudOff size={13} />
                <span>{hudState.saveErrorMessage || 'SAVE FAILED'}</span>
              </div>
            )}
          </div>

          {/* Top Right Minimal Controls: Audio, Settings & Pause */}
          <div className="aervyn-hud-actions">
            {/* Audio Toggle */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={() => {
                AudioSystem.playInteract();
                const nextMuted = !muted;
                setMuted(nextMuted);
                AudioSettings.update({ muted: nextMuted });
              }}
              style={{
                borderColor: 'var(--border-subtle)',
                color: muted ? 'var(--color-text-muted)' : 'var(--color-cyan)'
              }}
              aria-label="Toggle Audio"
              title="Mute / Unmute Audio"
            >
              {muted ? <VolumeX size={isMobile ? 14 : 16} /> : <Volume2 size={isMobile ? 14 : 16} />}
            </button>

            {/* Settings Button */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={() => {
                AudioSystem.playInteract();
                onOpenSettings();
              }}
              style={{ color: '#E2E8F0' }}
              aria-label="Game Settings"
              title="Settings"
            >
              <Sliders size={isMobile ? 14 : 16} />
            </button>

            {/* Pause Button */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={onPause}
              style={{ boxShadow: '0 0 10px rgba(0, 217, 255, 0.3)' }}
              aria-label="Pause [ESC]"
              title="Pause [ESC]"
            >
              <Pause size={isMobile ? 14 : 16} />
            </button>
          </div>
        </div>

        {/* LIVE TOP-CENTER OBJECTIVE COMPASS (All 4 Worlds) */}
        {activeDest && bearing && !boss?.active && (
          <div
            style={{
              alignSelf: 'center',
              marginTop: isMobile ? '0.25rem' : '0.35rem',
              padding: isMobile ? '0.28rem 0.75rem' : '0.36rem 1rem',
              borderRadius: '999px',
              background: 'rgba(6, 10, 22, 0.78)',
              backdropFilter: 'blur(8px)',
              border: `1px solid ${activeDest.color || '#00D9FF'}66`,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              pointerEvents: 'none',
              maxWidth: '92vw'
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={activeDest.color || '#F5B942'}
              style={{
                flexShrink: 0,
                transform: `rotate(${Math.round(bearing.relativeDeg)}deg)`,
                transition: 'transform 0.1s linear'
              }}
              aria-hidden="true"
            >
              <path d="M12 2L19 20L12 16L5 20L12 2Z" />
            </svg>
            <span
              style={{
                fontSize: isMobile ? '0.68rem' : '0.76rem',
                fontWeight: 700,
                color: '#FFFFFF',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {activeDest.label}
            </span>
            <span
              style={{
                fontSize: isMobile ? '0.65rem' : '0.72rem',
                fontWeight: 800,
                color: activeDest.color || '#00D9FF',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}
            >
              {bearing.directionHint} • {bearing.distance.toFixed(0)}m
            </span>
          </div>
        )}

        {/* SMART DESKTOP AIM ONBOARDING HINT (Auto-dismisses once clicked/aimed or after Step 2) */}
        {!isMobile && !pointerLocked && (mission?.currentStep || 1) <= 2 && !encounterBanner && (
          <div
            style={{
              alignSelf: 'center',
              marginTop: '0.3rem',
              padding: '0.28rem 0.9rem',
              borderRadius: '999px',
              background: 'rgba(15, 23, 42, 0.76)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              fontSize: '0.7rem',
              fontWeight: 600,
              color: '#BAE6FD',
              pointerEvents: 'none'
            }}
          >
            Click anywhere on the 3D view to aim camera with Mouse • Move with [WASD] • Jump with [SPACE]
          </div>
        )}

        {/* OBJECTIVE UPDATED CELEBRATION BANNER */}
        {objectiveBanner && !encounterBanner && (
          <div
            className="glass-panel"
            style={{
              alignSelf: 'center',
              marginTop: '0.35rem',
              padding: '0.42rem 1.25rem',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--color-cyan)',
              background: 'rgba(6, 78, 59, 0.85)',
              boxShadow: '0 0 18px rgba(0, 217, 255, 0.35)',
              pointerEvents: 'none',
              maxWidth: '90vw',
              textAlign: 'center'
            }}
          >
            <span style={{ fontWeight: 800, fontSize: isMobile ? '0.72rem' : '0.8rem', color: '#A7F3D0' }}>
              NEW OBJECTIVE ({objectiveBanner.step}/{mission.totalSteps}): {objectiveBanner.text}
            </span>
          </div>
        )}

        {/* BOSS HEALTH BAR (Mission 6 Boss Encounter) */}
        {boss?.active && (
          <div
            className="glass-panel cyber-border"
            style={{
              alignSelf: 'center',
              marginTop: '0.5rem',
              width: 'min(92vw, 480px)',
              padding: '0.65rem 1.25rem',
              borderColor: boss.isVulnerable ? '#00D9FF' : '#7047FF',
              boxShadow: boss.isVulnerable ? '0 0 25px rgba(0, 217, 255, 0.7)' : '0 0 18px rgba(112, 71, 255, 0.5)',
              pointerEvents: 'auto',
              animation: boss.isVulnerable ? 'portalPulse 1s infinite ease-in-out' : 'none'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div>
                <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#FFFFFF', letterSpacing: '0.06em' }}>
                  {boss.name}
                </span>
                <span style={{ fontSize: '0.72rem', color: boss.isVulnerable ? '#00D9FF' : 'var(--color-purple)', marginLeft: '0.5rem', fontWeight: 600 }}>
                  {boss.isVulnerable ? '⚡ VULNERABLE — STRIKE [F] / [ATK]!' : `Phase ${boss.phase}`}
                </span>
              </div>
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: boss.isVulnerable ? '#00D9FF' : '#EF4444' }}>
                {boss.health}%
              </span>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${boss.health}%`,
                  height: '100%',
                  background: boss.isVulnerable
                    ? 'linear-gradient(90deg, #00D9FF, #38BDF8)'
                    : boss.phase === 3
                    ? 'linear-gradient(90deg, #EF4444, #F87171)'
                    : 'linear-gradient(90deg, #7047FF, #C084FC)',
                  transition: 'width 0.2s ease-out'
                }}
              />
            </div>
          </div>
        )}

        {/* ENCOUNTER BANNER NOTIFICATION */}
        {encounterBanner && (
          <div
            className="glass-panel"
            style={{
              alignSelf: 'center',
              marginTop: '0.4rem',
              padding: '0.45rem 1.4rem',
              borderRadius: 'var(--radius-full)',
              border: encounterBanner.type === 'complete' ? '1px solid var(--color-gold)' : '1px solid #EF4444',
              background: encounterBanner.type === 'complete' ? 'rgba(245, 185, 66, 0.25)' : 'rgba(239, 68, 68, 0.25)',
              boxShadow: '0 0 20px rgba(0, 0, 0, 0.7)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem'
            }}
          >
            <span style={{ fontWeight: 800, fontSize: '0.82rem', color: encounterBanner.type === 'complete' ? '#F5B942' : '#F87171' }}>
              {encounterBanner.type === 'complete'
                ? `✨ ENCOUNTER CLEARED: ${encounterBanner.title} (+${encounterBanner.xp} XP)`
                : `⚔️ COMBAT ENGAGED: ${encounterBanner.title}`}
            </span>
          </div>
        )}

        {/* ACTIVE COMBAT SHIELD STATUS */}
        {player.isBlocking && (
          <div
            className="glass-panel"
            style={{
              alignSelf: 'center',
              marginTop: '0.3rem',
              padding: '0.3rem 0.9rem',
              borderRadius: 'var(--radius-full)',
              border: '1px solid #00D9FF',
              background: 'rgba(0, 217, 255, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem'
            }}
          >
            <Shield size={13} color="#00D9FF" />
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#00D9FF' }}>
              CHRONO SHIELD ACTIVE (80% DAMAGE REDUCTION)
            </span>
          </div>
        )}
        </div>

        {/* BOTTOM STACK: Interaction Prompt + Mission & Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {/* 2. INTERACTION PROMPT PILL */}
          {interactionPrompt && hudState.settings?.interactionHints !== false && (
          <div
            style={{
              alignSelf: 'center',
              marginBottom: isMobile ? '0.5rem' : '1rem',
              animation: hudState.settings?.reducedMotion ? 'none' : 'portalPulse 2s infinite ease-in-out',
              pointerEvents: 'auto'
            }}
          >
            <div
              className="glass-panel-glow"
              style={{
                padding: '0.65rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--border-cyan)',
                background: 'rgba(8, 11, 24, 0.92)'
              }}
            >
              <div
                style={{
                  minWidth: '28px',
                  height: '26px',
                  padding: '0 6px',
                  borderRadius: '999px',
                  background: 'var(--color-gold)',
                  color: '#080B18',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '0.75rem'
                }}
              >
                {InputDeviceManager.getPromptLabel('interact', hudState.settings?.keybindings)}
              </div>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                {InputDeviceManager.formatPromptText(interactionPrompt.text)}
              </span>
            </div>
          </div>
        )}

        {/* 3. BOTTOM BAR (Responsive across desktop, portrait & landscape mobile) */}
        <div className="aervyn-hud-bottom">
          {/* Active Mission & Objective Indicator Card */}
          <div className="glass-panel aervyn-hud-mission-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.2rem' }}>
              <span style={{ fontSize: isMobile ? '0.62rem' : '0.7rem', color: 'var(--color-gold)', fontWeight: 700, textTransform: 'uppercase' }}>
                {mission.title}
              </span>
              <span style={{ fontSize: '0.66rem', color: 'var(--color-cyan)', fontWeight: 700 }}>
                {t('gameHud.stepProgress', 'Step {current}/{total}', {
                  current: mission.currentStep,
                  total: mission.totalSteps
                })}
              </span>
            </div>
            <p style={{ fontSize: isMobile ? '0.7rem' : '0.82rem', color: '#FFFFFF', lineHeight: 1.35, margin: 0 }}>
              {mission.currentObjective}
            </p>
            {activeDest && bearing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.68rem', color: activeDest.color || '#F5B942', fontWeight: 700 }}>
                <Navigation size={11} />
                <span>{activeDest.label} • {bearing.distance.toFixed(1)}m</span>
              </div>
            )}
          </div>

          {/* Subtle Desktop Quick-Controls Strip */}
          {!isMobile && (
            <div
              className="glass-panel hide-mobile"
              style={{
                padding: '0.4rem 0.85rem',
                fontSize: '0.68rem',
                fontWeight: 600,
                color: '#CBD5E1',
                letterSpacing: '0.03em',
                background: 'rgba(6, 10, 22, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.22)'
              }}
            >
              [WASD] Move • [Space] Jump • [Click/F] Attack • [R] Heavy • [E] Interact • [Q] Dodge
            </div>
          )}
        </div>
        </div>
      </div>

      {/* FLOATING COMBAT NUMBERS OVERLAY */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 60 }}>
        {floaters.map((floater) => (
          <div
            key={floater.id}
            style={{
              position: 'absolute',
              top: '42%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: floater.color || '#00D9FF',
              fontWeight: 900,
              fontSize: '1.45rem',
              letterSpacing: '0.04em',
              textShadow: '0 0 10px rgba(0,0,0,0.9), 0 0 20px currentColor',
              animation: 'fadeUp 1s ease-out forwards'
            }}
          >
            {floater.text}
          </div>
        ))}
      </div>

      {/* Inventory Modal Overlay */}
      <InventoryModal isOpen={inventoryOpen} onClose={() => setInventoryOpen(false)} />
    </>
  );
}
