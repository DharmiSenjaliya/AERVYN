import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Globe,
  Sliders,
  Award,
  BookOpen,
  Backpack,
  Keyboard,
  LogOut,
  User,
  Volume2,
  VolumeX,
  AlertTriangle,
  Sparkles,
  Clock,
  CheckCircle2,
  Copy,
  Trash2,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  Info
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import WorldSelectModal from '../../game/ui/WorldSelectModal';
import GameSettings from '../../game/ui/GameSettings';
import ControlsModal from '../../game/ui/ControlsModal';
import StoryJournalModal from '../../game/ui/StoryJournalModal';
import InventoryModal from '../../game/ui/InventoryModal';
import SaveSystem from '../../game/systems/SaveSystem';
import GameState from '../../game/engine/GameState';
import AudioSystem from '../../game/systems/AudioSystem';
import { useAuth } from '../../context/AuthContext';

/**
 * AERVYN: Echoes of Time - Official Game Launcher Hub
 * Premium cinematic launcher interface providing multi-slot cloud saves,
 * session crash recovery, world select, and player session management.
 */
export default function GameLauncherPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [activeSlot, setActiveSlot] = useState(SaveSystem.getSlot());
  const [slotsData, setSlotsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recoverableSession, setRecoverableSession] = useState(null);
  const [muted, setMuted] = useState(false);

  // Modals state
  const [modalMode, setModalMode] = useState(null); // 'world_select' | 'settings' | 'controls' | 'journal' | 'inventory' | 'new_game' | 'credits'
  const [targetNewSlot, setTargetNewSlot] = useState(1);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [cloneModal, setCloneModal] = useState({ open: false, source: 1, target: 2 });

  // Load save slots & session recovery check
  const refreshSlots = async () => {
    try {
      setLoading(true);
      const res = await SaveSystem.fetchSaveSlots();
      if (res?.slots) {
        setSlotsData(res.slots);
      }

      // Check session recovery
      const rec = await SaveSystem.checkRecoverableSession();
      if (rec?.has_recoverable_session && rec?.recovery) {
        setRecoverableSession(rec.recovery);
      }
    } catch (e) {
      console.warn('Could not refresh slots:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSlots();
  }, [activeSlot]);

  const currentSlotInfo = slotsData.find((s) => s.slot_number === activeSlot) || {
    slot_number: activeSlot,
    has_save: false,
    active_world: 'world_1',
    active_world_title: 'World 1: The Lost Kingdom',
    current_mission: 'Awakening the Keystone',
    current_checkpoint: 'courtyard_start',
    total_playtime_formatted: '0h 00m',
    completion_percentage: 0,
    campaign_completed: false
  };

  const handleSelectSlot = (slotNum) => {
    AudioSystem.playInteract();
    SaveSystem.setSlot(slotNum);
    setActiveSlot(slotNum);
  };

  const handleContinueJourney = async () => {
    AudioSystem.playPortalActivate();
    SaveSystem.setSlot(activeSlot);
    await SaveSystem.loadProgress(currentSlotInfo.active_world || 'world_1', activeSlot);
    GameState.setScene('playing');
    navigate('/play');
  };

  const handleResumeRecovered = async () => {
    if (!recoverableSession) return;
    AudioSystem.playPortalActivate();
    SaveSystem.setSlot(recoverableSession.save_slot || 1);
    GameState.setWorld(recoverableSession.world_id || 'world_1');
    await SaveSystem.loadProgress(recoverableSession.world_id, recoverableSession.save_slot);
    setRecoverableSession(null);
    GameState.setScene('playing');
    navigate('/play');
  };

  const handleStartNewGame = async () => {
    AudioSystem.playPortalActivate();
    SaveSystem.setSlot(targetNewSlot);
    // Initialize fresh World 1 state
    GameState.setWorld('world_1');
    GameState.reset();
    await SaveSystem.saveProgress();
    setModalMode(null);
    GameState.setScene('playing');
    navigate('/play');
  };

  const handleCloneSlot = async () => {
    try {
      await SaveSystem.copySaveSlot(cloneModal.source, cloneModal.target);
      alert(`Save Slot ${cloneModal.source} successfully copied to Slot ${cloneModal.target}.`);
      setCloneModal({ open: false, source: 1, target: 2 });
      refreshSlots();
    } catch (e) {
      alert(`Failed to copy slot: ${e.response?.data?.message || e.message}`);
    }
  };

  const handleDeleteSlot = async (slotNum) => {
    if (window.confirm(`Are you sure you want to initialize and clear all save data in Slot ${slotNum}?`)) {
      try {
        await SaveSystem.deleteSaveSlot(slotNum);
        refreshSlots();
      } catch (e) {
        alert('Failed to clear slot.');
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100vw',
        backgroundColor: '#080B18',
        backgroundImage:
          'radial-gradient(circle at 50% 25%, rgba(22, 140, 255, 0.15) 0%, rgba(112, 71, 255, 0.08) 45%, #080B18 85%)',
        color: '#FFFFFF',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflowX: 'hidden'
      }}
    >
      {/* Background Animated Time Ring Elements */}
      <div
        className="animate-spin-slow"
        style={{
          position: 'fixed',
          top: '30%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '760px',
          height: '760px',
          borderRadius: '50%',
          border: '1px dashed rgba(0, 217, 255, 0.15)',
          boxShadow: '0 0 60px rgba(0, 217, 255, 0.08)',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />
      <div
        className="animate-spin-reverse"
        style={{
          position: 'fixed',
          top: '30%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '580px',
          height: '580px',
          borderRadius: '50%',
          border: '1px solid rgba(112, 71, 255, 0.18)',
          pointerEvents: 'none',
          zIndex: 1
        }}
      />

      {/* TOP HEADER */}
      <header
        style={{
          position: 'relative',
          zIndex: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.25rem 2.5rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          backdropFilter: 'blur(10px)',
          background: 'rgba(8, 11, 24, 0.75)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <Logo size="md" glow={true} showTagline={false} />
          <Badge variant="cyan" size="xs">
            LAUNCHER BUILD 2.0
          </Badge>
        </div>

        {/* Save Slot Selector Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Cloud Slot:
          </span>
          {[1, 2, 3].map((slotNum) => {
            const isSelected = activeSlot === slotNum;
            const slotData = slotsData.find((s) => s.slot_number === slotNum);
            const hasData = slotData?.has_save;

            return (
              <button
                key={slotNum}
                type="button"
                onClick={() => handleSelectSlot(slotNum)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.4rem 0.85rem',
                  borderRadius: 'var(--radius-xs)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(22, 140, 255, 0.3), rgba(0, 217, 255, 0.25))'
                    : 'rgba(255, 255, 255, 0.03)',
                  color: isSelected ? 'var(--color-cyan)' : 'var(--color-text-muted)',
                  border: isSelected ? '1px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                  boxShadow: isSelected ? '0 0 15px rgba(0, 217, 255, 0.25)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>Slot {slotNum}</span>
                {hasData ? (
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#10B981',
                      display: 'inline-block'
                    }}
                    title="Active Save Data"
                  />
                ) : (
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: 'rgba(255, 255, 255, 0.2)',
                      display: 'inline-block'
                    }}
                    title="Empty Slot"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* User Profile & Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            type="button"
            onClick={() => {
              const nextMuted = !muted;
              setMuted(nextMuted);
              AudioSystem.setMuted(nextMuted);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: muted ? 'var(--color-text-muted)' : 'var(--color-cyan)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
            title={muted ? 'Unmute Launcher' : 'Mute Launcher'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <div
            onClick={() => navigate('/player/profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '0.35rem 0.85rem',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer'
            }}
          >
            <div
              style={{
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #168CFF, #7047FF)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.8rem'
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : 'A'}
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#FFFFFF' }}>
                {user?.name || 'Explorer'}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--color-cyan)' }}>
                Level {user?.level || 1} Operative
              </div>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={LogOut}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Logout
          </Button>
        </div>
      </header>

      {/* SESSION RECOVERY BANNER */}
      {recoverableSession && (
        <div
          style={{
            position: 'relative',
            zIndex: 15,
            margin: '1.25rem 2.5rem 0 2.5rem',
            padding: '1rem 1.5rem',
            background: 'linear-gradient(90deg, rgba(22, 140, 255, 0.25), rgba(112, 71, 255, 0.2))',
            border: '1px solid var(--border-cyan)',
            borderRadius: 'var(--radius-sm)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 0 25px rgba(0, 217, 255, 0.15)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'rgba(0, 217, 255, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-cyan)'
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#FFFFFF' }}>
                CONTINUE YOUR JOURNEY?
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
                Detected active session in <strong>{recoverableSession.world_title}</strong> at checkpoint{' '}
                <strong>"{recoverableSession.current_checkpoint}"</strong> (Slot {recoverableSession.save_slot}).
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button variant="ghost" size="sm" onClick={() => setRecoverableSession(null)}>
              Dismiss
            </Button>
            <Button variant="cyan" size="sm" icon={Play} onClick={handleResumeRecovered}>
              Resume Session
            </Button>
          </div>
        </div>
      )}

      {/* MAIN LAUNCHER CONTENT */}
      <main
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2.5rem',
          maxWidth: '1200px',
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        {/* HERO TITLE & TAGLINE */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1
            style={{
              fontSize: 'clamp(2rem, 5vw, 3.2rem)',
              fontWeight: 900,
              letterSpacing: '0.08em',
              background: 'linear-gradient(180deg, #FFFFFF 30%, #00D9FF 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              marginBottom: '0.5rem',
              textTransform: 'uppercase'
            }}
          >
            AERVYN: ECHOES OF TIME
          </h1>
          <p
            style={{
              fontSize: 'clamp(0.85rem, 1.8vw, 1.05rem)',
              color: 'var(--color-text-muted)',
              letterSpacing: '0.22em',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}
          >
            CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.
          </p>
        </div>

        {/* ACTIVE SLOT CAMPAIGN STATUS HERO CARD */}
        <div
          className="glass-panel-heavy cyber-border"
          style={{
            width: '100%',
            maxWidth: '820px',
            padding: '2rem',
            borderRadius: 'var(--radius-md)',
            borderColor: 'var(--border-cyan)',
            boxShadow: 'var(--shadow-glow-cyan)',
            marginBottom: '2rem',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Badge variant="cyan" size="md">
                SLOT {activeSlot}
              </Badge>
              <span style={{ fontSize: '1rem', fontWeight: 700, color: '#FFFFFF' }}>
                {currentSlotInfo.has_save ? currentSlotInfo.active_world_title : 'Uncharted Timeline'}
              </span>
            </div>

            {currentSlotInfo.has_save && (
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={13} /> {currentSlotInfo.total_playtime_formatted}
                </span>
                <Badge variant={currentSlotInfo.campaign_completed ? 'gold' : 'violet'} size="sm">
                  {currentSlotInfo.campaign_completed ? 'CAMPAIGN COMPLETE' : `${currentSlotInfo.completion_percentage}% SYNCHRONIZED`}
                </Badge>
              </div>
            )}
          </div>

          {currentSlotInfo.has_save ? (
            <>
              {/* Mission & Checkpoint Preview */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                  padding: '1rem',
                  background: 'rgba(15, 23, 42, 0.6)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                    Active Objective
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#FFFFFF', marginTop: '2px' }}>
                    {currentSlotInfo.current_mission}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                    Current Checkpoint Anchor
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-cyan)', marginTop: '2px' }}>
                    {currentSlotInfo.current_checkpoint}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                    Last Cloud Sync
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    {currentSlotInfo.last_saved_at
                      ? new Date(currentSlotInfo.last_saved_at).toLocaleTimeString()
                      : 'Recently'}
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                  <span>Continuum Harmonization</span>
                  <span>{currentSlotInfo.completion_percentage}%</span>
                </div>
                <div style={{ width: '100%', height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${currentSlotInfo.completion_percentage}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #168CFF, #00D9FF)'
                    }}
                  />
                </div>
              </div>

              {/* Primary Launch Action Buttons */}
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <Button
                  variant="cyan"
                  size="lg"
                  icon={Play}
                  onClick={handleContinueJourney}
                  style={{ flex: 1, minWidth: '220px', fontWeight: 800, letterSpacing: '0.04em' }}
                >
                  Continue Journey (Slot {activeSlot})
                </Button>

                <Button
                  variant="secondary"
                  size="md"
                  icon={Copy}
                  onClick={() =>
                    setCloneModal({
                      open: true,
                      source: activeSlot,
                      target: activeSlot === 1 ? 2 : 1
                    })
                  }
                  title="Duplicate this save to another slot"
                >
                  Backup / Clone Slot
                </Button>

                <Button
                  variant="ghost"
                  size="md"
                  icon={Trash2}
                  onClick={() => handleDeleteSlot(activeSlot)}
                  title="Clear this save slot"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  Reset Slot
                </Button>
              </div>
            </>
          ) : (
            /* Empty Slot State */
            <div style={{ padding: '1rem 0' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                Slot {activeSlot} is completely empty. Begin your expedition across 1240 AD antiquity, 2026 AD shattered present, and 3140 AD cosmic future.
              </p>
              <Button
                variant="cyan"
                size="lg"
                icon={Play}
                onClick={() => {
                  setTargetNewSlot(activeSlot);
                  handleStartNewGame();
                }}
                style={{ minWidth: '240px', fontWeight: 800 }}
              >
                Start Your Journey
              </Button>
            </div>
          )}
        </div>

        {/* LAUNCHER ACTION TILES GRID */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
            width: '100%',
            maxWidth: '820px'
          }}
        >
          {/* New Game */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setTargetNewSlot(activeSlot);
              setConfirmOverwrite(false);
              setModalMode('new_game');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <RotateCcw size={22} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>New Game</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Choose target slot</span>
          </button>

          {/* Select World */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('world_select');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Globe size={22} color="var(--color-gold)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>World Select</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>4 Worlds & Dual Endings</span>
          </button>

          {/* Story Journal & Lore Codex */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('journal');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <BookOpen size={22} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Journal & Lore</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Missions & Artifacts</span>
          </button>

          {/* Inventory */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('inventory');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Backpack size={22} color="#C084FC" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Inventory</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Keystones & Cores</span>
          </button>

          {/* Controls */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('controls');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Keyboard size={22} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Controls</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>PC & Mobile Layout</span>
          </button>

          {/* Settings */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('settings');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Sliders size={22} color="#00D9FF" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Settings</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>7 Categories</span>
          </button>

          {/* Player Profile & Stats */}
          <button
            type="button"
            onClick={() => navigate('/player/profile')}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <User size={22} color="#10B981" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Player Profile</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>XP, Stats & Rank</span>
          </button>

          {/* Achievements */}
          <button
            type="button"
            onClick={() => navigate('/player/achievements')}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Award size={22} color="var(--color-gold)" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Achievements</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>16 Badges & Trophies</span>
          </button>

          {/* Credits */}
          <button
            type="button"
            onClick={() => {
              AudioSystem.playInteract();
              setModalMode('credits');
            }}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF'
            }}
          >
            <Info size={22} color="#A78BFA" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Credits</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Studio & Production</span>
          </button>

          {/* Buyer Demo Mode */}
          <button
            type="button"
            onClick={() => navigate('/buyer-demo')}
            className="glass-panel"
            style={{
              padding: '1.25rem 1rem',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.65rem',
              cursor: 'pointer',
              border: '1px solid rgba(236, 72, 153, 0.4)',
              borderRadius: 'var(--radius-sm)',
              color: '#FFFFFF',
              background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.1), rgba(112, 71, 255, 0.05))'
            }}
          >
            <ExternalLink size={22} color="#EC4899" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#EC4899' }}>Buyer Demo</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Commercial Showcase</span>
          </button>
        </div>
      </main>

      {/* FOOTER */}
      <footer
        style={{
          position: 'relative',
          zIndex: 20,
          padding: '1.25rem 2.5rem',
          textAlign: 'center',
          fontSize: '0.75rem',
          color: 'var(--color-text-muted)',
          borderTop: '1px solid rgba(255, 255, 255, 0.04)'
        }}
      >
        AERVYN: ECHOES OF TIME © 2026. Powered by Laravel 12 Sanctum & Three.js WebGL Engine.
      </footer>

      {/* MODALS */}
      {/* 1. World Select Modal */}
      <WorldSelectModal
        isOpen={modalMode === 'world_select'}
        onClose={() => setModalMode(null)}
        onSelectWorld={(worldId) => {
          SaveSystem.setSlot(activeSlot);
          GameState.setWorld(worldId);
          GameState.setScene('playing');
          navigate('/play');
        }}
      />

      {/* 2. Settings Modal */}
      <Modal
        isOpen={modalMode === 'settings'}
        onClose={() => setModalMode(null)}
        title="LAUNCHER & GAME SETTINGS"
        size="lg"
      >
        <GameSettings onClose={() => setModalMode(null)} />
      </Modal>

      {/* 3. Controls Modal */}
      <ControlsModal
        isOpen={modalMode === 'controls'}
        onClose={() => setModalMode(null)}
      />

      {/* 4. Story Journal Modal */}
      <StoryJournalModal
        isOpen={modalMode === 'journal'}
        onClose={() => setModalMode(null)}
      />

      {/* 5. Inventory Modal */}
      <InventoryModal
        isOpen={modalMode === 'inventory'}
        onClose={() => setModalMode(null)}
      />

      {/* 6. New Game Slot Selection Modal (Safely confirms and warns) */}
      <Modal
        isOpen={modalMode === 'new_game'}
        onClose={() => setModalMode(null)}
        title="INITIALIZE NEW EXPEDITION"
        size="md"
      >
        <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
            Select the cloud slot to store your new campaign expedition:
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            {[1, 2, 3].map((slotNum) => {
              const slotInfo = slotsData.find((s) => s.slot_number === slotNum);
              const isOccupied = slotInfo?.has_save;
              const isSelected = targetNewSlot === slotNum;

              return (
                <div
                  key={slotNum}
                  onClick={() => {
                    AudioSystem.playInteract();
                    setTargetNewSlot(slotNum);
                    setConfirmOverwrite(false);
                  }}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: isSelected ? 'rgba(0, 217, 255, 0.15)' : 'rgba(15, 23, 42, 0.7)',
                    border: isSelected ? '2px solid var(--border-cyan)' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: isSelected ? 'var(--color-cyan)' : '#FFFFFF' }}>
                    Slot {slotNum}
                  </div>
                  <div style={{ fontSize: '0.72rem', marginTop: '4px', color: isOccupied ? 'var(--color-gold)' : 'var(--color-text-muted)' }}>
                    {isOccupied ? `${slotInfo.completion_percentage}% Done` : 'Empty'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Overwrite Warning if slot is occupied */}
          {slotsData.find((s) => s.slot_number === targetNewSlot)?.has_save && (
            <div
              style={{
                padding: '0.85rem 1rem',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                borderRadius: 'var(--radius-xs)',
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start'
              }}
            >
              <AlertTriangle size={18} color="#EF4444" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.78rem', color: '#FCA5A5', lineHeight: 1.45 }}>
                <strong>Warning: Slot {targetNewSlot} already has campaign progress.</strong>
                <br />
                Starting a new game in this slot will overwrite its save. You can clone it to another slot first if you wish to preserve it.
              </div>
            </div>
          )}

          {slotsData.find((s) => s.slot_number === targetNewSlot)?.has_save && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: '#FFFFFF', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={confirmOverwrite}
                onChange={(e) => setConfirmOverwrite(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--color-cyan)' }}
              />
              I understand this will overwrite the existing save in Slot {targetNewSlot}
            </label>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button variant="secondary" size="md" onClick={() => setModalMode(null)}>
              Cancel
            </Button>
            <Button
              variant="cyan"
              size="md"
              icon={Play}
              disabled={
                slotsData.find((s) => s.slot_number === targetNewSlot)?.has_save &&
                !confirmOverwrite
              }
              onClick={handleStartNewGame}
            >
              Start New Journey
            </Button>
          </div>
        </div>
      </Modal>

      {/* 7. Clone Slot Modal */}
      <Modal
        isOpen={cloneModal.open}
        onClose={() => setCloneModal({ ...cloneModal, open: false })}
        title="DUPLICATE SAVE SLOT"
        size="sm"
      >
        <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
            Duplicate campaign progress from <strong>Slot {cloneModal.source}</strong> to target slot:
          </p>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
              Destination Slot
            </label>
            <select
              value={cloneModal.target}
              onChange={(e) => setCloneModal({ ...cloneModal, target: Number(e.target.value) })}
              style={{
                width: '100%',
                padding: '0.5rem',
                background: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid var(--border-subtle)',
                color: '#FFFFFF',
                borderRadius: 'var(--radius-xs)'
              }}
            >
              {[1, 2, 3]
                .filter((s) => s !== cloneModal.source)
                .map((s) => (
                  <option key={s} value={s}>
                    Slot {s} {slotsData.find((sd) => sd.slot_number === s)?.has_save ? '(Overwrites Existing)' : '(Empty)'}
                  </option>
                ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button variant="secondary" size="sm" onClick={() => setCloneModal({ ...cloneModal, open: false })}>
              Cancel
            </Button>
            <Button variant="cyan" size="sm" icon={Copy} onClick={handleCloneSlot}>
              Copy Save
            </Button>
          </div>
        </div>
      </Modal>

      {/* 8. Studio Credits Modal */}
      <Modal
        isOpen={modalMode === 'credits'}
        onClose={() => setModalMode(null)}
        title="CREDITS & PRODUCTION"
        size="md"
      >
        <div style={{ textAlign: 'center', padding: '1rem 0', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <Logo size="md" glow={true} showTagline={true} />

          <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
            <strong>AERVYN: ECHOES OF TIME</strong>
            <br />
            Commercial 3D Time-Travel Adventure Product
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1rem',
              background: 'rgba(15, 23, 42, 0.65)',
              padding: '1rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-subtle)',
              textAlign: 'left'
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Engineering</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Antigravity DeepMind</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>3D Graphics Engine</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Three.js & R3F</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Cloud Infrastructure</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Laravel 12 Sanctum</div>
            </div>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Sound Architecture</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF' }}>Procedural Web Audio API</div>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={() => setModalMode(null)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
}
