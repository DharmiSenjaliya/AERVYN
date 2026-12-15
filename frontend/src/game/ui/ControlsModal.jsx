import { useState } from 'react';
import {
  Monitor,
  Smartphone,
  Gamepad2,
  HelpCircle,
  RotateCcw
} from 'lucide-react';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import GameState from '../engine/GameState';
import InputDeviceManager from '../controls/InputDeviceManager';
import GamepadManager, { STANDARD_BUTTON_NAMES } from '../controls/GamepadManager';
import TutorialManager from '../systems/TutorialManager';
import AudioSystem from '../systems/AudioSystem';
import { useI18n } from '../../context/I18nContext';

function formatKeyLabel(keyVal) {
  if (!keyVal) return '?';
  if (keyVal === ' ') return 'Spacebar';
  if (keyVal.length === 1) return keyVal.toUpperCase();
  return keyVal;
}

/**
 * AERVYN: Echoes of Time - Game Controls & Keybindings Modal
 * Comprehensive layout for Desktop (Keyboard/Mouse) and Mobile (Touch/Virtual Joystick).
 */
export default function ControlsModal({ isOpen, onClose = () => {}, onReplayTutorial = null }) {
  const { t } = useI18n();
  const [platformTab, setPlatformTab] = useState('desktop'); // 'desktop' | 'controller' | 'mobile'
  const binds = GameState.getState()?.settings?.keybindings || {};
  const gpCfg = GamepadManager.getConfig();
  const gpStatus = InputDeviceManager.getSnapshot().controllerStatus;
  const gpLayout = gpStatus.layout || 'generic';
  const btnLabel = (idx) => STANDARD_BUTTON_NAMES[idx]?.[gpLayout] || STANDARD_BUTTON_NAMES[idx]?.generic || `Btn ${idx}`;

  const controllerControls = [
    { btn: 'Left Analog Stick', action: 'Analog Movement', desc: 'Smooth 360-degree camera-relative walk and run with radial deadzone' },
    { btn: 'Right Analog Stick', action: 'Camera Orbit', desc: 'Smooth camera look with configurable deadzone & X/Y inversion' },
    { btn: btnLabel(gpCfg.mappings.jump), action: 'Jump / Menu Confirm', desc: 'Vault across platforms in gameplay, or confirm selection in menus' },
    { btn: btnLabel(gpCfg.mappings.dodge), action: 'Chrono Dash / Menu Back', desc: 'Directional evade dash in combat, or cancel/close active overlay' },
    { btn: btnLabel(gpCfg.mappings.interact), action: 'Interact / Contextual', desc: 'Speak with NPCs, align dials, activate terminals, and collect shards' },
    { btn: btnLabel(gpCfg.mappings.inventory), action: 'Temporal Inventory', desc: 'Inspect collected fragments, cores, clues, and relics' },
    { btn: btnLabel(gpCfg.mappings.attack), action: 'Primary Chrono Strike', desc: 'Deliver directional melee attack in combat' },
    { btn: btnLabel(gpCfg.mappings.block), action: 'Temporal Shield Block', desc: 'Hold to raise protective temporal guard (80% damage reduction)' },
    { btn: `${btnLabel(gpCfg.mappings.prevAbility)} / ${btnLabel(gpCfg.mappings.nextAbility)}`, action: 'Cycle Chrono Abilities', desc: 'Select Time Pulse, Temporal Slow, Time Freeze, or Temporal Reveal' },
    { btn: btnLabel(gpCfg.mappings.useAbility), action: 'Activate Selected Ability', desc: 'Unleash currently highlighted Chrono Ability' },
    { btn: btnLabel(gpCfg.mappings.sprint), action: 'Sprint Toggle', desc: 'Click Left Stick to toggle rapid movement speed' },
    { btn: btnLabel(gpCfg.mappings.pause), action: 'Pause / Resume', desc: 'Open Pause Continuum or return to gameplay' },
    { btn: btnLabel(gpCfg.mappings.journal), action: 'Story Journal', desc: 'Open Lore Archive & Mission Codex' }
  ];

  const desktopControls = [
    {
      key: `${formatKeyLabel(binds.forward || 'w')} / ${formatKeyLabel(binds.left || 'a')} / ${formatKeyLabel(binds.backward || 's')} / ${formatKeyLabel(binds.right || 'd')}`,
      action: 'Move Explorer',
      desc: 'Forward, backward, strafe left, strafe right across temporal terrain'
    },
    { key: 'Mouse Orbit', action: 'Camera Orbit / Look', desc: 'Pan camera 360° around your character to observe timeline vistas' },
    { key: formatKeyLabel(binds.jump || ' '), action: 'Jump / Ascend', desc: 'Vault over ancient obstacles, leap across fractured platforms' },
    { key: formatKeyLabel(binds.sprint || 'Shift'), action: 'Sprint / Dash', desc: 'Accelerate movement speed (hold or toggle mode in Settings)' },
    { key: `${formatKeyLabel(binds.interact || 'e')} / Enter`, action: 'Interact / Action', desc: 'Activate time dials, collect chrono shards, talk to temporal echoes' },
    { key: `${formatKeyLabel(binds.attack || 'f')} / LMB`, action: 'Chrono Strike', desc: 'Deliver directional time-pulse melee strikes' },
    { key: formatKeyLabel(binds.dodge || 'q'), action: 'Chrono Dash / Evade', desc: 'Quick directional dodge burst across hazards' },
    { key: 'Escape (ESC)', action: 'Pause Continuum', desc: 'Open pause menu, adjust volume and accessibility, or safe quit' },
    { key: formatKeyLabel(binds.journal || 'j'), action: 'Story Journal / Codex', desc: 'Review world missions, lore archives, timeline logs, and collectibles' },
    { key: formatKeyLabel(binds.inventory || 'i'), action: 'Temporal Inventory', desc: 'Inspect collected Keystone shards, quantum cores, and chrono devices' }
  ];

  const mobileControls = [
    { control: 'Virtual Joystick (Left)', action: 'Directional Movement', desc: 'Drag left thumb to move in full 360-degree analog control' },
    { control: 'Touch Drag (Right Screen)', action: 'Camera Orbit', desc: 'Swipe right side of screen to pan view and pitch camera angle' },
    { control: 'Jump Button (▲)', action: 'Jump / Leap', desc: 'Tap right floating button to jump across ledges' },
    { control: 'Sprint Button (⚡)', action: 'Sprint Toggle', desc: 'Tap to toggle sprint mode on/off without tiring your fingers' },
    { control: 'Interact Pill [E]', action: 'Contextual Interact', desc: 'Appears automatically when near keystones, terminals, or portals' },
    { control: 'Pause Icon (❚❚)', action: 'Pause Continuum', desc: 'Tap top-right icon to suspend game and access settings' }
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="CONTROLS & GAMEPLAY HELP"
      size="lg"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Quick Adventure Help Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-xs)',
            background: 'rgba(0, 217, 255, 0.08)',
            border: '1px solid rgba(0, 217, 255, 0.35)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1, minWidth: '220px' }}>
            <HelpCircle size={18} color="#00D9FF" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.76rem', color: '#E2E8F0', lineHeight: 1.4 }}>
              <strong>Quick Tip:</strong> Follow glowing beacons in World 1, press <strong>E</strong> (or tap <strong>ACT</strong>) near glowing artifacts/pedestals, and press <strong>ESC</strong> to pause or save.
            </div>
          </div>
          <Button
            variant="cyan"
            size="sm"
            icon={RotateCcw}
            onClick={() => {
              AudioSystem.playInteract?.();
              TutorialManager.replayTutorial();
              onReplayTutorial?.();
              onClose();
            }}
          >
            Replay Tutorial
          </Button>
        </div>
        {/* Platform Selector Tabs */}
        <div
          style={{
            display: 'flex',
            gap: '0.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '0.75rem'
          }}
        >
          <button
            type="button"
            onClick={() => setPlatformTab('desktop')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.65rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              background:
                platformTab === 'desktop'
                  ? 'linear-gradient(135deg, rgba(22, 140, 255, 0.25), rgba(0, 217, 255, 0.2))'
                  : 'rgba(255, 255, 255, 0.03)',
              color: platformTab === 'desktop' ? 'var(--color-cyan)' : 'var(--color-text-muted)',
              border:
                platformTab === 'desktop'
                  ? '1px solid var(--border-cyan)'
                  : '1px solid var(--border-subtle)'
            }}
          >
            <Monitor size={16} />
            Desktop (Keyboard & Mouse)
          </button>

          <button
            type="button"
            onClick={() => setPlatformTab('mobile')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.65rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              background:
                platformTab === 'mobile'
                  ? 'linear-gradient(135deg, rgba(112, 71, 255, 0.25), rgba(22, 140, 255, 0.2))'
                  : 'rgba(255, 255, 255, 0.03)',
              color: platformTab === 'mobile' ? 'var(--color-cyan)' : 'var(--color-text-muted)',
              border:
                platformTab === 'mobile'
                  ? '1px solid var(--border-cyan)'
                  : '1px solid var(--border-subtle)'
            }}
          >
            <Smartphone size={16} />
            Mobile & Touch
          </button>

          <button
            type="button"
            onClick={() => setPlatformTab('controller')}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.65rem',
              borderRadius: 'var(--radius-xs)',
              fontSize: '0.85rem',
              fontWeight: 700,
              cursor: 'pointer',
              background:
                platformTab === 'controller'
                  ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(0, 217, 255, 0.2))'
                  : 'rgba(255, 255, 255, 0.03)',
              color: platformTab === 'controller' ? '#34D399' : 'var(--color-text-muted)',
              border:
                platformTab === 'controller'
                  ? '1px solid rgba(16, 185, 129, 0.55)'
                  : '1px solid var(--border-subtle)'
            }}
          >
            <Gamepad2 size={16} />
            Controller / Gamepad
          </button>
        </div>

        {/* Desktop Controls List */}
        {platformTab === 'desktop' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {desktopControls.map((c, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-xs)',
                  gap: '1rem'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>
                    {c.action}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    {c.desc}
                  </span>
                </div>
                <div
                  style={{
                    padding: '0.35rem 0.75rem',
                    background: 'rgba(0, 217, 255, 0.08)',
                    border: '1px solid var(--border-cyan)',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    color: 'var(--color-cyan)',
                    letterSpacing: '0.05em',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {c.key}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Mobile Controls List */}
        {platformTab === 'mobile' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'rgba(22, 140, 255, 0.08)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xs)',
                fontSize: '0.78rem',
                color: 'var(--color-text-secondary)',
                lineHeight: 1.5
              }}
            >
              Touch controls activate automatically when opening AERVYN on smartphones, tablets, or touch laptops.
            </div>

            {mobileControls.map((m, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem 1rem',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-xs)',
                  gap: '1rem'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>
                    {m.action}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    {m.desc}
                  </span>
                </div>
                <Badge variant="violet" size="sm">
                  {m.control}
                </Badge>
              </div>
            ))}
          </div>
        )}

        {/* Controller / Gamepad List */}
        {platformTab === 'controller' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div
              style={{
                padding: '0.75rem 1rem',
                background: 'rgba(16, 185, 129, 0.08)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                borderRadius: 'var(--radius-xs)',
                fontSize: '0.78rem',
                color: 'var(--color-text-secondary)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem'
              }}
            >
              <span>
                Status: <strong>{gpStatus.connectedCount > 0 ? `${gpStatus.activeName} (${InputDeviceManager.getLayoutDisplayName(gpLayout)})` : gpStatus.supported ? 'Standby — Connect any standard controller' : 'Browser Gamepad API unavailable'}</strong>
              </span>
              <Badge variant={gpStatus.connectedCount > 0 ? 'success' : 'cyan'} size="sm">
                {gpLayout.toUpperCase()}
              </Badge>
            </div>

            {controllerControls.map((g, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 1rem',
                  background: 'rgba(15, 23, 42, 0.65)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-xs)',
                  gap: '1rem'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#FFFFFF' }}>
                    {g.action}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                    {g.desc}
                  </span>
                </div>
                <Badge variant="cyan" size="sm">
                  {g.btn}
                </Badge>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t('common.close', 'Close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
