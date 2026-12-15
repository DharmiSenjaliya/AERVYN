import { useState } from 'react';
import {
  Play,
  Save,
  RotateCcw,
  Sliders,
  Keyboard,
  BookOpen,
  Backpack,
  Home,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Globe
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import SaveSystem from '../systems/SaveSystem';
import GameSettings from './GameSettings';
import ControlsModal from './ControlsModal';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { useI18n } from '../../context/I18nContext';

/**
 * AERVYN: Echoes of Time - Premium Pause Menu
 * Atmospheric blur, official logo, manual Cloud Save trigger,
 * Controls, Settings, Journal, Inventory, and Safe Quit confirmation.
 */
export default function PauseMenu({ onResume = () => {}, onExitToMenu = () => {} }) {
  const { t } = useI18n();
  const [modalMode, setModalMode] = useState(null); // 'settings' | 'controls' | 'quit_confirm'
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [saveMessage, setSaveMessage] = useState('');

  const checkpoint = GameState.getState().checkpoint;
  const activeSlot = SaveSystem.getSlot();

  const handleManualSave = async () => {
    AudioSystem.playInteract();
    setSaveStatus('saving');
    try {
      const res = await SaveSystem.saveProgress();
      if (res?.status === 'error') {
        setSaveStatus('error');
        setSaveMessage(res.message || 'SAVE FAILED — Rejected by Server');
      } else if (res?.status === 'retrying') {
        setSaveStatus('retrying');
        setSaveMessage('SAVE FAILED — Retrying Local Backup');
      } else if (res?.status === 'local') {
        setSaveStatus('saved');
        setSaveMessage(`Saved Locally to Slot ${activeSlot} (Guest)`);
      } else {
        setSaveStatus('saved');
        setSaveMessage(`Saved to Slot ${activeSlot} (Cloud)`);
      }
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    } catch {
      setSaveStatus('error');
      setSaveMessage('SAVE FAILED — Check Connection');
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    }
  };

  const handleRestartCheckpoint = () => {
    AudioSystem.playInteract();
    const cp = GameState.getState().checkpoint;
    GameState.setState({
      player: {
        ...GameState.getState().player,
        position: [...cp.position],
        health: 100
      }
    });
    onResume();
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
        backgroundColor: 'rgba(8, 11, 24, 0.92)',
        backdropFilter: 'blur(14px)',
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        boxSizing: 'border-box'
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          borderColor: 'var(--border-cyan)',
          boxShadow: 'var(--shadow-glow-cyan)'
        }}
      >
        {/* Official Brand Logo */}
        <div style={{ marginBottom: '1.25rem' }}>
          <Logo size="md" glow={true} showTagline={true} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
          <Badge variant="cyan" size="sm">{t('menu.continuumPaused', 'CONTINUUM SUSPENDED')}</Badge>
          <Badge variant="violet" size="sm">SLOT {activeSlot}</Badge>
          <LanguageSwitcher compact showDirectionBadge />
        </div>

        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
          Anchor: <strong style={{ color: '#FFFFFF' }}>{checkpoint.name}</strong>
        </p>

        {/* Action Menu List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {/* Resume Game */}
          <Button
            data-gamepad-back="true"
            variant="cyan"
            fullWidth
            size="md"
            icon={Play}
            onClick={() => {
              AudioSystem.playInteract();
              onResume();
            }}
          >
            {t('menu.resumeGame', 'Resume Game')}
          </Button>

          {/* Save Now Button with Live State Feedback */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={
              saveStatus === 'saving'
                ? Loader2
                : saveStatus === 'saved'
                ? CheckCircle2
                : saveStatus === 'error' || saveStatus === 'retrying'
                ? AlertTriangle
                : Save
            }
            onClick={handleManualSave}
            disabled={saveStatus === 'saving'}
            style={{
              border:
                saveStatus === 'saved'
                  ? '1px solid var(--color-green)'
                  : saveStatus === 'error'
                  ? '1px solid var(--color-danger)'
                  : saveStatus === 'retrying'
                  ? '1px solid #F5B942'
                  : undefined,
              color:
                saveStatus === 'saved'
                  ? 'var(--color-green)'
                  : saveStatus === 'error'
                  ? 'var(--color-danger)'
                  : saveStatus === 'retrying'
                  ? '#F5B942'
                  : undefined
            }}
          >
            {saveStatus === 'saving'
              ? t('menu.saving', 'Saving to Cloud...')
              : saveStatus === 'saved' || saveStatus === 'error' || saveStatus === 'retrying'
              ? saveMessage
              : `${t('menu.cloudSave', 'Save Now')} (Slot ${activeSlot})`}
          </Button>

          {/* Restart from Checkpoint */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={RotateCcw}
            onClick={handleRestartCheckpoint}
          >
            {t('menu.restartCheckpoint', 'Restart from Checkpoint')}
          </Button>

          {/* Collectibles & Secrets Tracker */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={Sparkles}
            onClick={() => {
              AudioSystem.playInteract();
              window.dispatchEvent(new CustomEvent('aervyn:open-collectibles'));
            }}
          >
            {t('menu.collectibles', 'Collectibles & Secrets')} [C]
          </Button>

          {/* World Mastery & Completion */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={Globe}
            onClick={() => {
              AudioSystem.playInteract();
              window.dispatchEvent(new CustomEvent('aervyn:open-world-completion'));
            }}
          >
            {t('menu.worldMastery', 'World Mastery & Completion')} [M]
          </Button>

          {/* Replay Protocols & Trials */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={RotateCcw}
            onClick={() => {
              AudioSystem.playInteract();
              window.dispatchEvent(new CustomEvent('aervyn:open-replay'));
            }}
          >
            Replay Protocols & Trials [R]
          </Button>

          {/* Controls / Help Modal Trigger */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={Keyboard}
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('controls');
            }}
          >
            {t('menu.controlsHelp', 'Controls & Gameplay Help')}
          </Button>

          {/* Game Settings */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={Sliders}
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('settings');
            }}
          >
            {t('menu.settings', 'Settings (Audio / Language / Accessibility)')}
          </Button>

          {/* Story Journal Trigger */}
          <Button
            variant="gold"
            fullWidth
            size="md"
            icon={BookOpen}
            onClick={() => {
              AudioSystem.playInteract();
              window.dispatchEvent(new CustomEvent('aervyn:toggle-journal'));
            }}
          >
            Story Journal & Lore Codex [J]
          </Button>

          {/* Inventory Trigger */}
          <Button
            variant="secondary"
            fullWidth
            size="md"
            icon={Backpack}
            onClick={() => {
              AudioSystem.playInteract();
              window.dispatchEvent(new CustomEvent('aervyn:toggle-inventory'));
            }}
          >
            Inventory & Temporal Items [I]
          </Button>

          {/* Quit to Launcher */}
          <Button
            variant="ghost"
            fullWidth
            size="md"
            icon={Home}
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('quit_confirm');
            }}
            style={{ color: 'var(--color-text-muted)' }}
          >
            Quit to Game Launcher
          </Button>
        </div>
      </div>

      {/* Settings Modal */}
      <Modal
        isOpen={modalMode === 'settings'}
        onClose={() => setModalMode(null)}
        title="GAME SETTINGS"
        size="lg"
      >
        <GameSettings onClose={() => setModalMode(null)} />
      </Modal>

      {/* Controls & Help Modal */}
      <ControlsModal
        isOpen={modalMode === 'controls'}
        onClose={() => setModalMode(null)}
        onReplayTutorial={() => {
          setModalMode(null);
          onResume();
        }}
      />

      {/* Safe Quit Confirmation Modal */}
      <Modal
        isOpen={modalMode === 'quit_confirm'}
        onClose={() => setModalMode(null)}
        title="QUIT TO LAUNCHER"
        size="sm"
      >
        <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #EF4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444'
              }}
            >
              <AlertTriangle size={24} />
            </div>
          </div>
          <h4 style={{ fontSize: '1.1rem', color: '#FFFFFF', marginBottom: '0.5rem' }}>
            Exit Active Continuum?
          </h4>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
            Your progress up to checkpoint <strong>"{checkpoint.name}"</strong> in <strong>Slot {activeSlot}</strong> is securely recorded.
            Unsaved steps taken since will resume from the checkpoint.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <Button variant="secondary" size="md" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => {
                setModalMode(null);
                onExitToMenu();
              }}
            >
              Quit to Launcher
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
