import { useState, useEffect } from 'react';
import {
  Heart,
  Zap,
  Clock,
  Sparkles,
  Pause,
  Volume2,
  VolumeX,
  Backpack,
  BookOpen,
  CloudOff,
  Check,
  Loader2,
  Shield,
  Snowflake,
  Wind,
  Lock,
  Sliders,
  Navigation
} from 'lucide-react';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import AudioSettings from '../audio/AudioSettings';
import Badge from '../../components/common/Badge';
import Logo from '../../components/common/Logo';
import InventoryModal from './InventoryModal';
import ChronoAbilityManager, { CHRONO_ABILITIES } from '../abilities/ChronoAbilityManager';
import InputDeviceManager, { INPUT_DEVICES } from '../controls/InputDeviceManager';
import { getActiveWorld1Destination } from '../worlds/lost-kingdom/missionDestinations';
import { useBranding } from '../../context/BrandingContext';
import { useI18n } from '../../context/I18nContext';
import '../styles/GameOverlay.css';

/**
 * Enhanced In-Game Cinematic HUD Overlay
 * Displays official AERVYN branding, vitals (Health, Stamina, Chrono Energy),
 * active mission & destination distance, interaction prompt pill, Settings & Pause buttons.
 */
export default function GameHUD({ onPause = () => {}, onOpenSettings = () => {}, isMobile = false }) {
  const { branding } = useBranding();
  const { t, formatNumber } = useI18n();
  const [hudState, setHudState] = useState(GameState.getState());
  const [abilityState, setAbilityState] = useState({
    cooldowns: ChronoAbilityManager.cooldowns,
    activeEffects: ChronoAbilityManager.activeEffects,
    unlocked: GameState.getState().unlockedAbilities || ['time_pulse', 'chrono_dash']
  });
  const [encounterBanner, setEncounterBanner] = useState(null);
  const [floaters, setFloaters] = useState([]);
  const [muted, setMuted] = useState(() => AudioSettings.getSettings().muted);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inputSnap, setInputSnap] = useState(() => InputDeviceManager.getSnapshot());

  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      setHudState({ ...state });
    });

    const unsubAbilities = ChronoAbilityManager.subscribe((state) => {
      setAbilityState(state);
    });
    const unsubInput = InputDeviceManager.subscribe((snap) => {
      setInputSnap(snap);
    });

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

    window.addEventListener('aervyn:toggle-inventory', handleToggleInventory);
    window.addEventListener('aervyn:encounter-start', handleEncounterStart);
    window.addEventListener('aervyn:encounter-complete', handleEncounterComplete);
    window.addEventListener('aervyn:combat-floater', handleCombatFloater);

    return () => {
      unsub();
      unsubAbilities();
      unsubInput();
      window.removeEventListener('aervyn:toggle-inventory', handleToggleInventory);
      window.removeEventListener('aervyn:encounter-start', handleEncounterStart);
      window.removeEventListener('aervyn:encounter-complete', handleEncounterComplete);
      window.removeEventListener('aervyn:combat-floater', handleCombatFloater);
    };
  }, []);

  const { player, mission, inventory, interactionPrompt, worldName, worldId, boss, objects } = hudState;
  const isWorld2 = worldId === 'world_2';
  const isWorld3 = worldId === 'world_3';
  const isWorldFinal = worldId === 'world_final';
  const matrix = objects?.synchronizationMatrix || {};
  const fragments = inventory?.fragmentsCollected || 0;
  const cores = inventory?.quantumCoresCollected || inventory?.coresCollected || 0;
  const shards = inventory?.chronoShardsCollected || 0;
  const hasKeystone = inventory?.hasKeystone || false;
  const hasDecrypter = inventory?.hasDecrypter || mission?.currentStep > 1;
  const hasBeacon = mission?.currentStep > 1;

  const stamina = Math.round(player?.stamina ?? 100);
  const w1Dest = worldId === 'world_1' ? getActiveWorld1Destination(hudState) : null;
  const w1Distance =
    w1Dest && Array.isArray(player?.position)
      ? Math.hypot(player.position[0] - w1Dest.position[0], player.position[2] - w1Dest.position[2])
      : null;

  return (
    <>
      <div className="aervyn-hud-root">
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
            {inputSnap.controllerStatus?.connectedCount > 0 && (
              <div
                className="glass-panel hide-mobile"
                title={inputSnap.controllerStatus.activeName || 'Controller Connected'}
                style={{
                  padding: '0.35rem 0.75rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD ? '#10B981' : 'var(--color-text-muted)',
                  border: inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD ? '1px solid rgba(16,185,129,0.5)' : '1px solid var(--border-subtle)'
                }}
              >
                {inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD
                  ? `PAD: ${String(inputSnap.controllerStatus.layout || 'generic').toUpperCase()}`
                  : 'PAD STANDBY'}
              </div>
            )}

            {hudState.saveStatus === 'saving' && (
              <div
                className="glass-panel animate-pulse"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: 'var(--color-cyan)',
                  border: '1px solid rgba(0, 217, 255, 0.4)'
                }}
              >
                <Loader2 size={13} className="animate-spin" />
                <span>Saving...</span>
              </div>
            )}

            {hudState.saveStatus === 'saved' && (
              <div
                className="glass-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: '#10B981',
                  border: '1px solid rgba(16, 185, 129, 0.4)'
                }}
              >
                <Check size={13} />
                <span>Cloud Saved (Slot {hudState.saveSlot || 1})</span>
              </div>
            )}

            {hudState.saveStatus === 'local_guest' && (
              <div
                className="glass-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: '#38BDF8',
                  border: '1px solid rgba(56, 189, 248, 0.4)'
                }}
                title="Playing in Guest / Local mode. Progress is stored locally on this device."
              >
                <Check size={13} />
                <span>Saved Locally (Slot {hudState.saveSlot || 1})</span>
              </div>
            )}

            {hudState.saveStatus === 'offline_delayed' && (
              <div
                className="glass-panel"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.72rem',
                  color: '#F59E0B',
                  border: '1px solid rgba(245, 158, 11, 0.4)'
                }}
              >
                <CloudOff size={13} />
                <span>Save Delayed (Local)</span>
              </div>
            )}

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

          {/* Top Right Controls: Collectibles, Journal, Inventory, Audio, Settings & Pause */}
          <div className="aervyn-hud-actions">
            {/* Collectibles Button [C] */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={() => {
                AudioSystem.playInteract();
                window.dispatchEvent(new CustomEvent('aervyn:open-collectibles'));
              }}
              style={{ color: '#00D9FF' }}
              aria-label="Collectibles [C]"
              title="Collectibles [C]"
            >
              <Sparkles size={isMobile ? 14 : 16} />
            </button>

            {/* Story Journal Button */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={() => {
                AudioSystem.playInteract();
                window.dispatchEvent(new CustomEvent('aervyn:toggle-journal'));
              }}
              style={{ borderColor: 'var(--border-gold)', color: 'var(--color-gold)' }}
              aria-label="Story Journal [J]"
              title="Story Journal [J]"
            >
              <BookOpen size={isMobile ? 14 : 16} />
            </button>

            {/* Inventory Button */}
            <button
              type="button"
              className="aervyn-hud-icon-btn"
              onClick={() => {
                AudioSystem.playInteract();
                setInventoryOpen(!inventoryOpen);
              }}
              style={{ color: '#00D9FF' }}
              aria-label="Open Inventory [I]"
              title="Inventory [I]"
            >
              <Backpack size={isMobile ? 14 : 16} />
            </button>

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

        {/* 2. CENTER INTERACTION PROMPT PILL */}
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
            {w1Dest && typeof w1Distance === 'number' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.35rem', fontSize: '0.68rem', color: w1Dest.color || '#F5B942', fontWeight: 700 }}>
                <Navigation size={11} />
                <span>{w1Dest.label} • {w1Distance.toFixed(1)}m</span>
              </div>
            )}
          </div>

          {/* Chrono Ability Hotbar (Desktop, Tablet & Gamepad) */}
          <div
            className="glass-panel hide-mobile"
            style={{
              padding: '0.35rem 0.6rem',
              display: isMobile ? 'none' : 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'rgba(8, 11, 24, 0.9)',
              border: '1px solid rgba(0, 217, 255, 0.3)',
              borderRadius: 'var(--radius-lg)'
            }}
          >
            {inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD && (
              <span style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--color-gold)', paddingRight: '2px' }}>
                {InputDeviceManager.getPromptLabel('prevAbility')}/{InputDeviceManager.getPromptLabel('nextAbility')}
              </span>
            )}
            {Object.values(CHRONO_ABILITIES).map((ability) => {
              const isUnlocked = (abilityState.unlocked || []).includes(ability.id);
              const cd = abilityState.cooldowns?.[ability.id] || 0;
              const hasEnergy = player.chronoEnergy >= ability.energyCost;
              const isSelectedGp = inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD && hudState.selectedAbilityId === ability.id;

              return (
                <button
                  key={ability.id}
                  onClick={() => isUnlocked && ChronoAbilityManager.triggerAbility(ability.id)}
                  disabled={!isUnlocked || cd > 0 || !hasEnergy}
                  style={{
                    position: 'relative',
                    width: '44px',
                    height: '44px',
                    borderRadius: '8px',
                    background: isUnlocked
                      ? cd > 0
                        ? 'rgba(15, 23, 42, 0.7)'
                        : 'rgba(22, 30, 53, 0.85)'
                      : 'rgba(10, 15, 29, 0.5)',
                    border: isSelectedGp
                      ? '2px solid var(--color-gold)'
                      : isUnlocked
                      ? cd > 0
                        ? '1px solid rgba(255,255,255,0.1)'
                        : `1px solid ${ability.color}`
                      : '1px dashed rgba(255,255,255,0.15)',
                    color: isUnlocked ? ability.color : 'rgba(255,255,255,0.3)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: isUnlocked && cd <= 0 && hasEnergy ? 'pointer' : 'default',
                    overflow: 'hidden',
                    boxShadow: isUnlocked && cd <= 0 ? `0 0 10px ${ability.color}33` : 'none',
                    transition: 'all 0.2s ease'
                  }}
                  title={`${ability.name} [${ability.key}] - Cost: ${ability.energyCost} Energy\n${ability.description}`}
                >
                  {/* Cooldown Overlay */}
                  {cd > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(0, 0, 0, 0.78)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: '0.72rem'
                      }}
                    >
                      {cd.toFixed(1)}s
                    </div>
                  )}

                  {!isUnlocked ? (
                    <Lock size={15} />
                  ) : ability.icon === 'Zap' ? (
                    <Zap size={16} />
                  ) : ability.icon === 'Clock' ? (
                    <Clock size={16} />
                  ) : ability.icon === 'Snowflake' ? (
                    <Snowflake size={16} />
                  ) : ability.icon === 'Move' ? (
                    <Wind size={16} />
                  ) : (
                    <Sparkles size={16} />
                  )}

                  {/* Keybind badge */}
                  <span
                    style={{
                      position: 'absolute',
                      top: '2px',
                      left: '3px',
                      fontSize: '0.52rem',
                      fontWeight: 800,
                      color: isUnlocked ? '#FFFFFF' : 'rgba(255,255,255,0.4)'
                    }}
                  >
                    {isSelectedGp ? InputDeviceManager.getPromptLabel('activateAbility') : (inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD && ability.id === 'chrono_dash' ? InputDeviceManager.getPromptLabel('dodge') : ability.key)}
                  </span>

                  {/* Energy badge */}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '2px',
                      right: '3px',
                      fontSize: '0.48rem',
                      fontWeight: 700,
                      color: hasEnergy ? 'var(--color-cyan)' : '#EF4444'
                    }}
                  >
                    {ability.energyCost}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('aervyn:player-heavy-attack'))}
              title="Heavy Chrono Cleave [R] or [Shift+Click] — Shatters Ruined Sentinel Armor (Cost: 18 Stamina)"
              style={{
                position: 'relative',
                width: '44px',
                height: '44px',
                borderRadius: '8px',
                background: 'rgba(180, 83, 9, 0.25)',
                border: '1px solid #F5B942',
                color: '#FDE68A',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <Shield size={15} color="#F5B942" />
              <span style={{ position: 'absolute', top: '2px', left: '3px', fontSize: '0.52rem', fontWeight: 800, color: '#FFFFFF' }}>
                R
              </span>
              <span style={{ position: 'absolute', bottom: '2px', right: '3px', fontSize: '0.46rem', fontWeight: 700, color: '#F5B942' }}>
                HVY
              </span>
            </button>
          </div>

          {/* Collectibles Tracker (Fragments for W1, Cores for W2, Chrono Shards for W3) */}
          <div
            className="glass-panel aervyn-hud-collectibles-pill"
            style={{
              padding: isMobile ? '0.4rem 0.65rem' : '0.6rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: isMobile ? '0.45rem' : '1rem',
              background: 'rgba(8, 11, 24, 0.85)',
              cursor: 'pointer',
              flexShrink: 0
            }}
            onClick={() => setInventoryOpen(true)}
            title="Click to view Inventory [I]"
          >
            {isWorldFinal ? (
              <>
                {/* Continuum Synchronization Matrix Indicators */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: matrix.antiquity ? 1 : 0.4 }}>
                  <Sparkles size={14} color="#F5B942" />
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: matrix.antiquity ? '#F5B942' : 'var(--color-text-dim)' }}>
                    Antiquity {matrix.antiquity ? '✓' : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: matrix.quantum ? 1 : 0.4 }}>
                  <Sparkles size={14} color="#00D9FF" />
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: matrix.quantum ? '#00D9FF' : 'var(--color-text-dim)' }}>
                    Quantum {matrix.quantum ? '✓' : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: matrix.singularity ? 1 : 0.4 }}>
                  <Sparkles size={14} color="#C084FC" />
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: matrix.singularity ? '#C084FC' : 'var(--color-text-dim)' }}>
                    Singularity {matrix.singularity ? '✓' : ''}
                  </span>
                </div>
              </>
            ) : isWorld3 ? (
              <>
                {/* Chrono Beacon Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: hasBeacon ? 1 : 0.4 }}>
                  <Sparkles size={16} color={hasBeacon ? '#F5B942' : 'var(--color-text-dim)'} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: hasBeacon ? '#FFFFFF' : 'var(--color-text-dim)' }}>
                    Beacon
                  </span>
                </div>

                {/* Chrono Shards Counter */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Zap size={16} color={shards >= 3 ? 'var(--color-success)' : '#F5B942'} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF' }}>
                    Chrono Shards: {shards} / 3
                  </span>
                </div>
              </>
            ) : isWorld2 ? (
              <>
                {/* City Terminal Decrypter Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: hasDecrypter ? 1 : 0.4 }}>
                  <Sparkles size={16} color={hasDecrypter ? '#00D9FF' : 'var(--color-text-dim)'} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: hasDecrypter ? '#FFFFFF' : 'var(--color-text-dim)' }}>
                    Decrypter
                  </span>
                </div>

                {/* Quantum Cores Counter */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Zap size={16} color={cores >= 3 ? 'var(--color-success)' : '#C084FC'} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF' }}>
                    Quantum Cores: {cores} / 3
                  </span>
                </div>
              </>
            ) : (
              <>
                {/* Keystone Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', opacity: hasKeystone ? 1 : 0.4 }}>
                  <Sparkles size={16} color={hasKeystone ? '#F5B942' : 'var(--color-text-dim)'} />
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: hasKeystone ? '#FFFFFF' : 'var(--color-text-dim)' }}>
                    Keystone
                  </span>
                </div>

                {/* Fragments Counter */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Zap size={16} color={fragments >= 3 ? 'var(--color-success)' : 'var(--color-cyan)'} />
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF' }}>
                    Fragments: {fragments} / 3
                  </span>
                </div>
              </>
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
