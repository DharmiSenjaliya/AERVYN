import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Tv,
  Volume2,
  VolumeX,
  Sliders,
  Eye,
  User,
  Shield,
  RotateCcw,
  Check,
  Keyboard,
  Trash2,
  Sparkles
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import ControlsModal from './ControlsModal';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import SaveSystem from '../systems/SaveSystem';
import GraphicsQualityManager from '../engine/GraphicsQualityManager';
import { APP_VERSION, APP_ENV } from '../../config/appConfig';

/**
 * AERVYN: Echoes of Time - Comprehensive 7-Category Game Settings
 * Categories: Gameplay, Graphics, Audio, Controls, Accessibility, Account, Data & Privacy
 */
export default function GameSettings({ onClose = () => {} }) {
  const [activeCategory, setActiveCategory] = useState('gameplay');
  const [controlsModalOpen, setControlsModalOpen] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(false);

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
      bloomEffects: true,
      targetFps: '60',
      pixelRatio: '1.0',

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
      invertY: false,
      mobileOpacity: 80,

      // 5. Accessibility
      reducedMotion: false,
      highContrast: false,
      uiScale: 'normal',
      subtitles: true,
      subtitleSize: 'medium', // 'small' | 'medium' | 'large'
      subtitleBackground: 'subtle', // 'none' | 'subtle' | 'solid'

      // 6. Data & Privacy
      activeSlot: SaveSystem.getSlot()
    };

    try {
      const stored = localStorage.getItem('aervyn_game_settings_v2');
      if (stored) {
        return { ...defaultSettings, ...JSON.parse(stored) };
      }
    } catch {}

    return defaultSettings;
  });

  const currentUser = GameState.getState().player;

  // Apply settings to GameState and AudioSystem on save
  const handleSaveSettings = () => {
    AudioSystem.playInteract?.();

    try {
      localStorage.setItem('aervyn_game_settings_v2', JSON.stringify(settings));
      localStorage.setItem('aervyn_graphics_quality', settings.graphicsQuality);
      localStorage.setItem('aervyn_sfx_volume', String(settings.sfxVolume / 100));
      localStorage.setItem('aervyn_sensitivity', String(settings.mouseSensitivity));
    } catch {}

    // Apply audio volumes across all busses
    AudioSystem.setMuted?.(settings.muted);
    AudioSystem.setMasterVolume?.(settings.muted ? 0 : settings.masterVolume / 100);
    AudioSystem.setSfxVolume?.(settings.muted ? 0 : settings.sfxVolume / 100);
    AudioSystem.setMusicVolume?.(settings.muted ? 0 : settings.musicVolume / 100);
    AudioSystem.setAmbientVolume?.(settings.muted ? 0 : settings.ambienceVolume / 100);
    AudioSystem.setVoiceVolume?.(settings.muted ? 0 : settings.voiceVolume / 100);
    AudioSystem.setUIVolume?.(settings.muted ? 0 : settings.uiVolume / 100);

    // Apply to GameState & GraphicsQualityManager (real WebGL overrides)
    GraphicsQualityManager.setQuality(settings.graphicsQuality, {
      shadowsEnabled: settings.shadowsEnabled,
      bloomEffects: settings.bloomEffects,
      targetFps: settings.targetFps,
      reducedMotion: settings.reducedMotion
    });
    GameState.setState({
      settings: {
        ...GameState.getState().settings,
        graphicsQuality: settings.graphicsQuality,
        mouseSensitivity: settings.mouseSensitivity,
        masterVolume: settings.masterVolume / 100,
        sfxVolume: settings.sfxVolume / 100,
        musicVolume: settings.musicVolume / 100,
        ambienceVolume: settings.ambienceVolume / 100,
        voiceVolume: settings.voiceVolume / 100,
        uiVolume: settings.uiVolume / 100,
        reducedMotion: settings.reducedMotion,
        highContrast: settings.highContrast,
        subtitles: settings.subtitles,
        subtitleSize: settings.subtitleSize,
        subtitleBackground: settings.subtitleBackground
      }
    });

    setSaveFeedback(true);
    setTimeout(() => {
      setSaveFeedback(false);
      onClose();
    }, 400);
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
      invertY: false,
      reducedMotion: false,
      highContrast: false,
      subtitles: true,
      subtitleSize: 'medium',
      subtitleBackground: 'subtle'
    }));
  };

  const handleClearCache = () => {
    if (window.confirm('Clear local offline save cache? Cloud saves stored in your AERVYN account will remain safe.')) {
      try {
        localStorage.removeItem('aervyn_offline_sync_queue');
        alert('Local temporary cache cleared successfully.');
      } catch {}
    }
  };

  const categories = [
    { id: 'gameplay', label: 'Gameplay', icon: Gamepad2 },
    { id: 'graphics', label: 'Graphics', icon: Tv },
    { id: 'audio', label: 'Audio', icon: Volume2 },
    { id: 'controls', label: 'Controls', icon: Sliders },
    { id: 'accessibility', label: 'Accessibility', icon: Eye },
    { id: 'account', label: 'Account', icon: User },
    { id: 'data', label: 'Data & Privacy', icon: Shield }
  ];

  return (
    <div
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
                <span>Camera Orbit Sensitivity</span>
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

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Invert Camera Pitch (Y-Axis)</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Flight-simulator camera control direction</div>
              </div>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => setSettings({ ...settings, invertY: e.target.checked })}
                style={{ width: '18px', height: '18px', accentColor: 'var(--color-cyan)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem' }}>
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

        {/* 5. ACCESSIBILITY */}
        {activeCategory === 'accessibility' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Reduced Motion Mode</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Diminish camera vibrations and fast background rotations</div>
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
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>High Contrast Text & Badges</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Sharpen HUD typography against 3D environments</div>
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
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Story Subtitles</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Display dialogues and lore transmissions on-screen</div>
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
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Subtitle Text Scale</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Dialogue font size for optimal readability</div>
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
                    <option value="small">Small (90%)</option>
                    <option value="medium">Medium (Standard)</option>
                    <option value="large">Large (120%)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Subtitle Backdrop Contrast</div>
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
                    <option value="none">Translucent (Minimal)</option>
                    <option value="subtle">Subtle Blur (Standard)</option>
                    <option value="solid">High-Contrast Solid</option>
                  </select>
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
          Reset Defaults
        </Button>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="cyan" size="sm" icon={Check} onClick={handleSaveSettings}>
            {saveFeedback ? 'Settings Applied!' : 'Save Settings'}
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
