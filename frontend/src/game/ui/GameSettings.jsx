import { useState } from 'react';
import {
  Gamepad2,
  Tv,
  Volume2,
  Sliders,
  Eye,
  User,
  Shield,
  RotateCcw,
  Check,
  Keyboard,
  Trash2,
  Globe,
  Gamepad
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ControlsModal from './ControlsModal';
import ControllerSettingsPanel from './ControllerSettingsPanel';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import AudioSettings from '../audio/AudioSettings';
import SaveSystem from '../systems/SaveSystem';
import GraphicsQualityManager from '../engine/GraphicsQualityManager';
import GamepadManager, { DEFAULT_GAMEPAD_CONFIG } from '../controls/GamepadManager';
import TutorialManager from '../systems/TutorialManager';
import { APP_VERSION, APP_ENV } from '../../config/appConfig';
import { useI18n } from '../../context/I18nContext';
import { DEFAULT_KEYBINDINGS } from '../../i18n/accessibilitySync';

/**
 * AERVYN: Echoes of Time - Comprehensive 7-Category Game Settings
 * Categories: Gameplay, Graphics, Audio, Controls, Accessibility & Language, Account, Data & Privacy
 */
export default function GameSettings({ onClose = () => {} }) {
  const {
    t,
    language,
    subtitleLanguage,
    languages,
    setLanguage,
    setSubtitleLanguage,
    restoreDefaultLanguage,
    updateAccessibility
  } = useI18n();
  const [activeCategory, setActiveCategory] = useState('gameplay');
  const [controlsModalOpen, setControlsModalOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [capturingAction, setCapturingAction] = useState(null);

  // Load existing persistent settings
  const [settings, setSettings] = useState(() => {
    const defaultSettings = {
      // 1. Gameplay
      autoSaveInterval: 25,
      interactionHints: true,
      cameraShake: true,
      autoAlignCamera: true,

      // 2. Graphics
      graphicsQuality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
      shadowsEnabled: true,
      shadowQuality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
      antialiasEnabled: true,
      pixelRatio: 'auto',
      effectsQuality: 'high', // 'low' | 'medium' | 'high' | 'ultra'
      viewDistance: 'far', // 'near' | 'standard' | 'far' | 'ultra'
      textureQuality: 'high', // 'standard' | 'high'
      bloomEffects: true,
      targetFps: '60',

      // 3. Audio
      masterVolume: 80,
      musicVolume: 60,
      sfxVolume: 80,
      ambienceVolume: 70,
      voiceVolume: 85,
      uiVolume: 75,
      muted: false,

      // 4. Controls
      mouseSensitivity: 1.0,
      mobileSensitivity: 1.0,
      invertY: false,
      toggleSprint: false,
      toggleBlock: false,
      mobileOpacity: 80,
      keybindings: { ...DEFAULT_KEYBINDINGS },

      // 5. Accessibility
      textScale: 1.0,
      reducedMotion: false,
      highContrast: false,
      screenEffectsIntensity: 'full',
      uiScale: 'normal',
      subtitles: true,
      subtitleSize: 'medium', // 'small' | 'medium' | 'large'
      subtitleBackground: 'subtle', // 'none' | 'subtle' | 'solid'
      subtitleDurationMin: 2.5,
      subtitleShowSpeaker: true,

      // 6. Data & Privacy
      activeSlot: SaveSystem.getSlot()
    };

    try {
      const stored = localStorage.getItem('aervyn_game_settings_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...defaultSettings,
          ...parsed,
          keybindings: {
            ...DEFAULT_KEYBINDINGS,
            ...(parsed.keybindings || {})
          }
        };
      }
    } catch {
      // ignore storage quota errors
    }

    return defaultSettings;
  });

  // Apply settings to GameState, AudioSystem, DOM accessibility CSS, and backend persistence on save
  const handleSaveSettings = async () => {
    AudioSystem.playInteract?.();

    try {
      localStorage.setItem('aervyn_game_settings_v2', JSON.stringify(settings));
      localStorage.setItem('aervyn_graphics_quality', settings.graphicsQuality);
      localStorage.setItem('aervyn_sfx_volume', String(settings.sfxVolume / 100));
      localStorage.setItem('aervyn_sensitivity', String(settings.mouseSensitivity));
    } catch {
      // ignore storage quota errors
    }

    // Apply audio volumes across all busses via AudioSettings
    AudioSettings.update({
      masterVolume: settings.masterVolume,
      sfxVolume: settings.sfxVolume,
      musicVolume: settings.musicVolume,
      ambientVolume: settings.ambienceVolume,
      voiceVolume: settings.voiceVolume,
      uiVolume: settings.uiVolume,
      muted: settings.muted
    }, false);

    // Apply to GraphicsQualityManager & GameState (with live rendering updates)
    GraphicsQualityManager.setQuality(settings.graphicsQuality, {
      shadowsEnabled: settings.shadowsEnabled,
      shadowQuality: settings.shadowQuality,
      antialiasEnabled: settings.antialiasEnabled,
      pixelRatio: settings.pixelRatio,
      effectsQuality: settings.effectsQuality,
      viewDistance: settings.viewDistance,
      textureQuality: settings.textureQuality,
      bloomEffects: settings.bloomEffects,
      targetFps: settings.targetFps,
      reducedMotion: settings.reducedMotion
    });
    GameState.setState({
      settings: {
        ...GameState.getState().settings,
        graphicsQuality: settings.graphicsQuality,
        shadowsEnabled: settings.shadowsEnabled,
        shadowQuality: settings.shadowQuality,
        antialiasEnabled: settings.antialiasEnabled,
        pixelRatio: settings.pixelRatio,
        effectsQuality: settings.effectsQuality,
        viewDistance: settings.viewDistance,
        textureQuality: settings.textureQuality,
        mouseSensitivity: settings.mouseSensitivity,
        mobileSensitivity: settings.mobileSensitivity,
        invertY: settings.invertY,
        toggleSprint: settings.toggleSprint,
        toggleBlock: settings.toggleBlock,
        cameraShake: settings.cameraShake,
        screenEffectsIntensity: settings.screenEffectsIntensity,
        interactionHints: settings.interactionHints,
        masterVolume: settings.masterVolume / 100,
        sfxVolume: settings.sfxVolume / 100,
        musicVolume: settings.musicVolume / 100,
        ambienceVolume: settings.ambienceVolume / 100,
        voiceVolume: settings.voiceVolume / 100,
        uiVolume: settings.uiVolume / 100,
        reducedMotion: settings.reducedMotion,
        highContrast: settings.highContrast,
        textScale: settings.textScale,
        subtitles: settings.subtitles,
        subtitleSize: settings.subtitleSize,
        subtitleBackground: settings.subtitleBackground,
        subtitleDurationMin: settings.subtitleDurationMin,
        subtitleShowSpeaker: settings.subtitleShowSpeaker,
        keybindings: settings.keybindings
      }
    });

    await updateAccessibility({
      textScale: settings.textScale,
      highContrast: settings.highContrast,
      reducedMotion: settings.reducedMotion,
      cameraShake: settings.cameraShake,
      screenEffectsIntensity: settings.screenEffectsIntensity,
      subtitles: settings.subtitles,
      subtitleSize: settings.subtitleSize,
      subtitleBackground: settings.subtitleBackground,
      subtitleDurationMin: settings.subtitleDurationMin,
      subtitleShowSpeaker: settings.subtitleShowSpeaker,
      mouseSensitivity: settings.mouseSensitivity,
      mobileSensitivity: settings.mobileSensitivity,
      invertY: settings.invertY,
      toggleSprint: settings.toggleSprint,
      toggleBlock: settings.toggleBlock,
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume,
      sfxVolume: settings.sfxVolume,
      ambienceVolume: settings.ambienceVolume,
      voiceVolume: settings.voiceVolume,
      uiVolume: settings.uiVolume,
      keybindings: settings.keybindings,
      gamepad: settings.gamepad
    });

    setSaveFeedback(true);
    setTimeout(() => {
      setSaveFeedback(false);
      onClose();
    }, 350);
  };

  const handleResetDefaults = () => {
    AudioSystem.playInteract?.();
    setSettings((prev) => ({
      ...prev,
      autoSaveInterval: 25,
      interactionHints: true,
      cameraShake: true,
      graphicsQuality: 'high',
      shadowsEnabled: true,
      shadowQuality: 'high',
      antialiasEnabled: true,
      pixelRatio: 'auto',
      effectsQuality: 'high',
      viewDistance: 'far',
      textureQuality: 'high',
      bloomEffects: true,
      targetFps: '60',
      masterVolume: 80,
      musicVolume: 60,
      sfxVolume: 80,
      ambienceVolume: 70,
      voiceVolume: 85,
      uiVolume: 75,
      muted: false,
      mouseSensitivity: 1.0,
      mobileSensitivity: 1.0,
      invertY: false,
      toggleSprint: false,
      toggleBlock: false,
      textScale: 1.0,
      reducedMotion: false,
      highContrast: false,
      screenEffectsIntensity: 'full',
      subtitles: true,
      subtitleSize: 'medium',
      subtitleBackground: 'subtle',
      subtitleDurationMin: 2.5,
      subtitleShowSpeaker: true,
      keybindings: { ...DEFAULT_KEYBINDINGS },
      gamepad: {
        ...DEFAULT_GAMEPAD_CONFIG,
        mappings: { ...DEFAULT_GAMEPAD_CONFIG.mappings }
      }
    }));
    GamepadManager.updateConfig({
      ...DEFAULT_GAMEPAD_CONFIG,
      mappings: { ...DEFAULT_GAMEPAD_CONFIG.mappings }
    });
  };

  const handleKeyCapture = (action, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setCapturingAction(null);
      return;
    }
    const normalized = e.key === ' ' ? ' ' : e.key.length === 1 ? e.key.toLowerCase() : e.key;
    setSettings((prev) => ({
      ...prev,
      keybindings: {
        ...(prev.keybindings || DEFAULT_KEYBINDINGS),
        [action]: normalized
      }
    }));
    setCapturingAction(null);
  };

  const handleClearCache = () => {
    if (window.confirm('Clear local offline save cache? Cloud saves stored in your AERVYN account will remain safe.')) {
      try {
        localStorage.removeItem('aervyn_offline_sync_queue');
        alert('Local temporary cache cleared successfully.');
      } catch {
      // ignore storage quota errors
    }
    }
  };

  const categories = [
    { id: 'gameplay', label: t('settings.tabs.gameplay', 'Gameplay'), icon: Gamepad2 },
    { id: 'graphics', label: t('settings.tabs.graphics', 'Graphics'), icon: Tv },
    { id: 'audio', label: t('settings.tabs.audio', 'Audio'), icon: Volume2 },
    { id: 'controls', label: t('settings.tabs.controls', 'Controls'), icon: Sliders },
    { id: 'controller', label: t('settings.tabs.controller', 'Controller'), icon: Gamepad },
    { id: 'accessibility', label: t('settings.tabs.accessibility', 'Accessibility & Language'), icon: Eye },
    { id: 'account', label: t('settings.tabs.account', 'Account'), icon: User },
    { id: 'data', label: t('settings.tabs.data', 'Data & Privacy'), icon: Shield }
  ];

  return (
    <div
      data-gamepad-overlay="true"
      style={{
        width: '100%',
        maxWidth: '720px',
        maxHeight: '85vh',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        textAlign: 'left'
      }}
    >
      {/* Category Navigation Pills */}
      <div
        style={{
          display: 'flex',
          gap: '0.4rem',
          overflowX: 'auto',
          paddingBottom: '0.5rem',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        {categories.map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                AudioSystem.playInteract();
                setActiveCategory(cat.id);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.45rem 0.8rem',
                borderRadius: 'var(--radius-xs)',
                fontSize: '0.78rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                background: isActive
                  ? 'linear-gradient(135deg, rgba(22, 140, 255, 0.25), rgba(0, 217, 255, 0.2))'
                  : 'rgba(255, 255, 255, 0.03)',
                color: isActive ? 'var(--color-cyan)' : 'var(--color-text-muted)',
                border: isActive ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)'
              }}
            >
              <Icon size={14} />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Category Body */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '0.25rem 0' }}>
        {/* 1. GAMEPLAY */}
        {activeCategory === 'gameplay' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Automatic Checkpoint Save</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Background persistence frequency</div>
              </div>
              <select
                value={settings.autoSaveInterval}
                onChange={(e) => setSettings({ ...settings, autoSaveInterval: Number(e.target.value) })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value={15}>Every 15 Seconds</option>
                <option value={25}>Every 25 Seconds (Standard)</option>
                <option value={60}>Every 60 Seconds</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Interaction Prompts & Hints</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Display [E] prompt near temporal devices</div>
              </div>
              <input
                type="checkbox"
                checked={settings.interactionHints}
                onChange={(e) => setSettings({ ...settings, interactionHints: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Camera Shake Effects</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Screen tremor during hazard damage and portal shifts</div>
              </div>
              <input
                type="checkbox"
                checked={settings.cameraShake}
                onChange={(e) => setSettings({ ...settings, cameraShake: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 0.9rem',
                borderRadius: 'var(--radius-xs)',
                background: 'rgba(0, 217, 255, 0.06)',
                border: '1px solid rgba(0, 217, 255, 0.3)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Beginner Interactive Tutorial</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                  Replay step-by-step World 1 controls guide without resetting your progress
                </div>
              </div>
              <Button
                variant="cyan"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  AudioSystem.playInteract?.();
                  TutorialManager.replayTutorial();
                  onClose();
                }}
              >
                Replay Tutorial
              </Button>
            </div>
          </>
        )}

        {/* 2. GRAPHICS */}
        {activeCategory === 'graphics' && (
          <>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>
                  Preset Quality
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                  {GraphicsQualityManager.getCapabilities().ultraSupported
                    ? 'Desktop GPU Detected (All Tiers Supported)'
                    : 'Mobile/Integrated Profile (Ultra Disabled)'}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                {['low', 'medium', 'high', 'ultra'].map((q) => {
                  const ultraBlocked = q === 'ultra' && !GraphicsQualityManager.getCapabilities().ultraSupported;
                  return (
                    <button
                      key={q}
                      type="button"
                      disabled={ultraBlocked}
                      title={ultraBlocked ? 'Ultra preset requires desktop WebGL2 hardware with >=4 CPU cores' : `Select ${q.toUpperCase()} preset`}
                      onClick={() => setSettings({
                        ...settings,
                        graphicsQuality: q,
                        shadowsEnabled: q !== 'low',
                        shadowQuality: q,
                        antialiasEnabled: q !== 'low',
                        pixelRatio: 'auto',
                        effectsQuality: q,
                        viewDistance: q === 'low' ? 'near' : q === 'medium' ? 'standard' : q === 'ultra' ? 'ultra' : 'far',
                        textureQuality: q === 'low' ? 'standard' : 'high',
                        bloomEffects: q !== 'low'
                      })}
                      style={{
                        padding: '0.5rem',
                        borderRadius: 'var(--radius-xs)',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        cursor: ultraBlocked ? 'not-allowed' : 'pointer',
                        opacity: ultraBlocked ? 0.45 : 1,
                        background: settings.graphicsQuality === q
                          ? 'linear-gradient(135deg, #168CFF, #00D9FF)'
                          : 'rgba(255, 255, 255, 0.04)',
                        color: settings.graphicsQuality === q ? '#080B18' : 'var(--color-text-muted)',
                        border: settings.graphicsQuality === q ? '1px solid #00D9FF' : '1px solid var(--border-subtle)'
                      }}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Real-Time Shadows</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Dynamic Three.js directional shadow cascades</div>
              </div>
              <input
                type="checkbox"
                checked={settings.shadowsEnabled}
                onChange={(e) => setSettings({ ...settings, shadowsEnabled: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Shadow Resolution</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Directional shadow map precision (512px to 4096px)</div>
              </div>
              <select
                value={settings.shadowQuality}
                disabled={!settings.shadowsEnabled}
                onChange={(e) => setSettings({ ...settings, shadowQuality: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem',
                  opacity: settings.shadowsEnabled ? 1 : 0.45
                }}
              >
                <option value="low">Low (512px)</option>
                <option value="medium">Medium (1024px)</option>
                <option value="high">High (2048px)</option>
                <option value="ultra" disabled={!GraphicsQualityManager.getCapabilities().ultraSupported}>Ultra (4096px)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Render Resolution (DPR)</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Internal 3D pixel scaling ratio</div>
              </div>
              <select
                value={settings.pixelRatio}
                onChange={(e) => setSettings({ ...settings, pixelRatio: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="auto">Auto (Preset Adaptive)</option>
                <option value="0.75">0.75x (Mobile Performance)</option>
                <option value="1.0">1.0x (Native Crisp)</option>
                <option value="1.25">1.25x (Supersampled)</option>
                <option value="1.5">1.5x (High Clarity)</option>
                <option value="2.0">2.0x (Retina Ultra)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Anti-Aliasing (MSAA)</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Smooth geometric edges on stone architecture & character</div>
              </div>
              <input
                type="checkbox"
                checked={settings.antialiasEnabled}
                onChange={(e) => setSettings({ ...settings, antialiasEnabled: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Effects & Vegetation Quality</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Instanced grass/leaves density, dust VFX & water ripples</div>
              </div>
              <select
                value={settings.effectsQuality}
                onChange={(e) => setSettings({ ...settings, effectsQuality: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="ultra">Ultra</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>View Distance</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Camera clip range and atmospheric horizon fog</div>
              </div>
              <select
                value={settings.viewDistance}
                onChange={(e) => setSettings({ ...settings, viewDistance: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="near">Near</option>
                <option value="standard">Standard</option>
                <option value="far">Far</option>
                <option value="ultra">Ultra</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>PBR Texture Resolution</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Surface normal/roughness map detail & anisotropic filtering</div>
              </div>
              <select
                value={settings.textureQuality}
                onChange={(e) => setSettings({ ...settings, textureQuality: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="standard">Standard (256px)</option>
                <option value="high">High (512px + 8x/16x AF)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Temporal Bloom & Energy Glow</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Luminescent shaders for Chrono energy portals</div>
              </div>
              <input
                type="checkbox"
                checked={settings.bloomEffects}
                onChange={(e) => setSettings({ ...settings, bloomEffects: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Target Framerate Limiter</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Cap FPS for reduced battery usage on laptops</div>
              </div>
              <select
                value={settings.targetFps}
                onChange={(e) => setSettings({ ...settings, targetFps: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="30">30 FPS (Battery Saver)</option>
                <option value="60">60 FPS (Recommended)</option>
                <option value="uncapped">Uncapped (Max Monitor Hz)</option>
              </select>
            </div>
          </>
        )}

        {/* 3. AUDIO */}
        {activeCategory === 'audio' && (
          <>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Master Volume</span>
                <span>{settings.masterVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.masterVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, masterVolume: val });
                  AudioSystem.setMasterVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Sound Effects (SFX)</span>
                <span>{settings.sfxVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.sfxVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, sfxVolume: val });
                  AudioSystem.setSfxVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Music & Cinematic Score</span>
                <span>{settings.musicVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.musicVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, musicVolume: val });
                  AudioSystem.setMusicVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Environmental Ambience</span>
                <span>{settings.ambienceVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.ambienceVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, ambienceVolume: val });
                  AudioSystem.setAmbientVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Voice & Dialogue Timbre</span>
                <span>{settings.voiceVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.voiceVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, voiceVolume: val });
                  AudioSystem.setVoiceVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>Interface & HUD UI Sounds</span>
                <span>{settings.uiVolume}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={settings.uiVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSettings({ ...settings, uiVolume: val });
                  AudioSystem.setUIVolume?.(settings.muted ? 0 : val / 100);
                }}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.4rem' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Mute All Audio</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Silence all Web Audio synthesizers</div>
              </div>
              <input
                type="checkbox"
                checked={settings.muted}
                onChange={(e) => {
                  const isMuted = e.target.checked;
                  setSettings({ ...settings, muted: isMuted });
                  AudioSystem.setMuted?.(isMuted);
                }}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>
          </>
        )}

        {/* 4. CONTROLS */}
        {activeCategory === 'controls' && (
          <>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>{t('settings.mouseSensitivity', 'Camera Orbit Sensitivity')}</span>
                <span>{settings.mouseSensitivity}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={settings.mouseSensitivity}
                onChange={(e) => setSettings({ ...settings, mouseSensitivity: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#FFFFFF', marginBottom: '0.3rem' }}>
                <span>{t('settings.mobileSensitivity', 'Mobile Touch Sensitivity')}</span>
                <span>{settings.mobileSensitivity || 1.0}x</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.5"
                step="0.1"
                value={settings.mobileSensitivity || 1.0}
                onChange={(e) => setSettings({ ...settings, mobileSensitivity: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('settings.invertY', 'Invert Camera Pitch (Y-Axis)')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Flight-simulator camera control direction</div>
              </div>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => setSettings({ ...settings, invertY: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('settings.toggleSprint', 'Toggle Sprint Mode')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Press sprint once instead of holding Shift</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.toggleSprint)}
                onChange={(e) => setSettings({ ...settings, toggleSprint: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('settings.toggleBlock', 'Toggle Defend Mode')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Right-click once to toggle shield block on/off</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.toggleBlock)}
                onChange={(e) => setSettings({ ...settings, toggleBlock: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            {/* Interactive Keybinding Remapper */}
            <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(15, 23, 42, 0.55)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-cyan)' }}>
                  {t('settings.keybindingsTitle', 'Keyboard Remapping')}
                </span>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, keybindings: { ...DEFAULT_KEYBINDINGS } })}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--color-text-muted)',
                    padding: '0.2rem 0.55rem',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    cursor: 'pointer'
                  }}
                >
                  {t('settings.resetKeybindings', 'Reset Keys')}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.45rem' }}>
                {Object.entries(settings.keybindings || DEFAULT_KEYBINDINGS).map(([action, keyVal]) => {
                  const isCapturing = capturingAction === action;
                  const display = keyVal === ' ' ? 'SPACE' : String(keyVal).toUpperCase();
                  return (
                    <div
                      key={action}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.35rem 0.55rem',
                        background: 'rgba(8, 11, 24, 0.7)',
                        borderRadius: '4px',
                        border: '1px solid rgba(255,255,255,0.08)'
                      }}
                    >
                      <span style={{ fontSize: '0.74rem', color: '#E2E8F0', textTransform: 'capitalize' }}>{action}</span>
                      <button
                        type="button"
                        onClick={() => setCapturingAction(action)}
                        onKeyDown={(e) => isCapturing && handleKeyCapture(action, e)}
                        style={{
                          minWidth: '64px',
                          padding: '0.2rem 0.45rem',
                          borderRadius: '4px',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: isCapturing ? 'rgba(245, 185, 66, 0.25)' : 'rgba(0, 217, 255, 0.12)',
                          border: isCapturing ? '1px solid var(--color-gold)' : '1px solid var(--border-cyan)',
                          color: isCapturing ? 'var(--color-gold)' : 'var(--color-cyan)'
                        }}
                      >
                        {isCapturing ? t('settings.pressAnyKey', 'Press key...') : display}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.25rem' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>View Complete Keybindings & Layout</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Review keyboard, mouse, and touch controls</div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={Keyboard}
                onClick={() => setControlsModalOpen(true)}
              >
                Open Bindings
              </Button>
            </div>
          </>
        )}

        {/* 4B. CONTROLLER / GAMEPAD */}
        {activeCategory === 'controller' && (
          <ControllerSettingsPanel
            onPersist={(nextGamepadCfg) => {
              setSettings((prev) => ({ ...prev, gamepad: nextGamepadCfg }));
              updateAccessibility({ gamepad: nextGamepadCfg });
            }}
          />
        )}

        {/* 5. ACCESSIBILITY & LANGUAGE */}
        {activeCategory === 'accessibility' && (
          <>
            {/* Language & Subtitle Localization Controls */}
            <div style={{ padding: '0.85rem', borderRadius: 'var(--radius-sm)', background: 'rgba(22, 140, 255, 0.08)', border: '1px solid var(--border-cyan)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.86rem', fontWeight: 700, color: 'var(--color-cyan)' }}>
                  <Globe size={15} />
                  {t('settings.languageSection', 'Language & Localization')}
                </span>
                <button
                  type="button"
                  onClick={() => restoreDefaultLanguage()}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--color-text-secondary)',
                    padding: '0.22rem 0.55rem',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    cursor: 'pointer'
                  }}
                >
                  {t('settings.restoreDefaultLanguage', 'Restore Default (English)')}
                </button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>{t('settings.uiLanguage', 'Interface Language')}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Applies instantly without reloading 3D scene</div>
                </div>
                <select
                  aria-label={t('settings.uiLanguage', 'Interface Language')}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  style={{
                    background: 'rgba(15, 23, 42, 0.95)',
                    border: '1px solid var(--border-cyan)',
                    color: '#FFFFFF',
                    padding: '0.35rem 0.65rem',
                    borderRadius: '4px',
                    fontSize: '0.78rem'
                  }}
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} — {lang.name} ({lang.direction.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>{t('settings.subtitleLanguage', 'Subtitle Language')}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Keep dialogue & cutscene subtitles separate if preferred</div>
                </div>
                <select
                  aria-label={t('settings.subtitleLanguage', 'Subtitle Language')}
                  value={subtitleLanguage}
                  onChange={(e) => setSubtitleLanguage(e.target.value)}
                  style={{
                    background: 'rgba(15, 23, 42, 0.95)',
                    border: '1px solid var(--border-subtle)',
                    color: '#FFFFFF',
                    padding: '0.35rem 0.65rem',
                    borderRadius: '4px',
                    fontSize: '0.78rem'
                  }}
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.code.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.textScale', 'Interface Text Size Scale')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Scales readable UI text proportionally</div>
              </div>
              <select
                value={String(settings.textScale || 1.0)}
                onChange={(e) => setSettings({ ...settings, textScale: parseFloat(e.target.value) })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="0.9">90% (Compact)</option>
                <option value="1">100% (Standard)</option>
                <option value="1.15">115% (Large)</option>
                <option value="1.3">130% (Extra Large)</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.reducedMotion', 'Reduced Motion Mode')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Diminish camera vibrations and fast transitions</div>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => setSettings({ ...settings, reducedMotion: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.screenEffectsIntensity', 'Temporal Screen Effects Intensity')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Control flash/vignette intensity during Time Freeze & Rewind</div>
              </div>
              <select
                value={settings.screenEffectsIntensity || 'full'}
                onChange={(e) => setSettings({ ...settings, screenEffectsIntensity: e.target.value })}
                style={{
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: '#FFFFFF',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '4px',
                  fontSize: '0.78rem'
                }}
              >
                <option value="full">{t('accessibility.effectsFull', 'Full')}</option>
                <option value="reduced">{t('accessibility.effectsReduced', 'Reduced')}</option>
                <option value="off">{t('accessibility.effectsOff', 'Off')}</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.highContrast', 'High Contrast Text & Borders')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{t('accessibility.colorBlindSafeDesc', 'Sharpen HUD typography, high-contrast outlines, and color-independent indicators')}</div>
              </div>
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) => setSettings({ ...settings, highContrast: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.subtitlesEnabled', 'Story Subtitles')}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Display dialogues and cutscene captions on-screen</div>
              </div>
              <input
                type="checkbox"
                checked={settings.subtitles}
                onChange={(e) => setSettings({ ...settings, subtitles: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            {settings.subtitles && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.subtitleSize', 'Subtitle Text Scale')}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Dialogue & cutscene caption font size</div>
                  </div>
                  <select
                    value={settings.subtitleSize || 'medium'}
                    onChange={(e) => setSettings({ ...settings, subtitleSize: e.target.value })}
                    style={{
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '1px solid var(--border-subtle)',
                      color: '#FFFFFF',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '4px',
                      fontSize: '0.78rem'
                    }}
                  >
                    <option value="small">{t('accessibility.small', 'Small')}</option>
                    <option value="medium">{t('accessibility.medium', 'Medium')}</option>
                    <option value="large">{t('accessibility.large', 'Large')}</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.subtitleBackground', 'Subtitle Backdrop Contrast')}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Background opacity for dialogue readability</div>
                  </div>
                  <select
                    value={settings.subtitleBackground || 'subtle'}
                    onChange={(e) => setSettings({ ...settings, subtitleBackground: e.target.value })}
                    style={{
                      background: 'rgba(15, 23, 42, 0.9)',
                      border: '1px solid var(--border-subtle)',
                      color: '#FFFFFF',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '4px',
                      fontSize: '0.78rem'
                    }}
                  >
                    <option value="none">{t('accessibility.none', 'Translucent')}</option>
                    <option value="subtle">{t('accessibility.subtle', 'Subtle Blur')}</option>
                    <option value="solid">{t('accessibility.solid', 'High-Contrast Solid')}</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>{t('accessibility.subtitleSpeakerNames', 'Show Speaker Name Badges')}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Identify active speaker beside dialogue lines</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.subtitleShowSpeaker !== false}
                    onChange={(e) => setSettings({ ...settings, subtitleShowSpeaker: e.target.checked })}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
                  />
                </div>
              </>
            )}
          </>
        )}

        {/* 6. ACCOUNT */}
        {activeCategory === 'account' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid var(--border-cyan)',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #168CFF, #7047FF)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '1.2rem',
                  color: '#FFFFFF'
                }}
              >
                A
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#FFFFFF' }}>AERVYN Continuum Operative</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Authenticated Session: Sanctum Verified</div>
              </div>
              <Badge variant="cyan" size="sm">ACTIVE</Badge>
            </div>

            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Your profile, achievements, and statistics are stored securely on the AERVYN Sanctum backend.
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
              Build Version: v{APP_VERSION} ({APP_ENV})
            </div>
          </div>
        )}

        {/* 7. DATA & PRIVACY */}
        {activeCategory === 'data' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.85rem 1rem',
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xs)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Active Cloud Save Slot</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Currently writing timeline progress into Slot {SaveSystem.getSlot()}</div>
              </div>
              <Badge variant="cyan" size="md">Slot {SaveSystem.getSlot()}</Badge>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0.85rem 1rem',
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xs)'
              }}
            >
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Local Cache Reset</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Clear local storage cache if experiencing desync</div>
              </div>
              <Button variant="danger" size="sm" icon={Trash2} onClick={handleClearCache}>
                Clear Cache
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '0.85rem',
          marginTop: '0.5rem'
        }}
      >
        <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleResetDefaults}>
          {t('common.restoreDefault', 'Reset Defaults')}
        </Button>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button variant="cyan" size="sm" icon={Check} onClick={handleSaveSettings}>
            {saveFeedback ? t('notifications.preferencesSaved', 'Settings Applied!') : t('settings.saveAndClose', 'Save Settings')}
          </Button>
        </div>
      </div>

      {/* Embedded Controls Modal */}
      <ControlsModal
        isOpen={controlsModalOpen}
        onClose={() => setControlsModalOpen(false)}
      />
    </div>
  );
}
