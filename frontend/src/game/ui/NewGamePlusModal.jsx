import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  X,
  Flame,
  Shield,
  Award,
  Sparkles
} from 'lucide-react';
import SideMissionManager from '../systems/SideMissionManager';
import SaveSystem from '../systems/SaveSystem';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import { showGameNotification } from './NotificationSystem';

export default function NewGamePlusModal({ isOpen, onClose, onStarted }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    AudioSystem.playInteract?.();
    setLoading(true);

    SideMissionManager.fetchNGPlusStatus().then((res) => {
      setStatus(res);
      setLoading(false);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartNGPlus = async () => {
    setLaunching(true);
    try {
      const res = await SideMissionManager.startNewGamePlus(status?.source_slot || 1);
      if (res?.success) {
        if (onStarted) onStarted(res);
        onClose();
        // Load into World 1 in dedicated NG+ slot (Slot 4)
        const ngSlot = res.ng_plus?.slot || 4;
        SaveSystem.setSlot(ngSlot);
        GameState.setWorld('world_1');
        GameState.reset();
        await SaveSystem.loadProgress('world_1', ngSlot);
        GameState.setScene('playing');
      }
    } catch (err) {
      setLaunching(false);
    }
  };

  const isEligible = status?.is_eligible;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 7, 15, 0.9)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 950,
        padding: '1rem',
        animation: 'fadeIn 0.2s ease'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !launching) onClose();
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          width: '100%',
          maxWidth: '680px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(239, 68, 68, 0.5)',
          boxShadow: '0 0 50px rgba(0, 0, 0, 0.9), 0 0 30px rgba(239, 68, 68, 0.2)',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'linear-gradient(135deg, rgba(69, 10, 10, 0.9), rgba(15, 23, 42, 0.95))'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid #EF4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#EF4444'
              }}
            >
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                NEW GAME+ // TIMELINE CYCLES
              </h2>
              <div style={{ fontSize: '0.75rem', color: '#CBD5E1' }}>
                Restart the campaign under enhanced temporal anomalies
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={launching}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body Content */}
        <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem'
            }}
          >
            <Flame size={24} color="#EF4444" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.82rem', color: '#E2E8F0', lineHeight: 1.5 }}>
              Your completed original campaign remains completely safe in Slot 1. New Game+ initializes a separate progression profile (Slot 4) tuned to +35% increased enemy aggression and temporal hazard density.
            </div>
          </div>

          {/* Carryover Matrix */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* Carried Over */}
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.25)'
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10B981', textTransform: 'uppercase', marginBottom: '0.65rem' }}>
                Carried Progress:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem', color: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10B981" /> Player Level & Unlocked XP
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10B981" /> Avatar Presets & Cosmetic Titles
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10B981" /> Completed Achievements
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10B981" /> Unlocked Lore Codex Entries
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#10B981" /> Core Chrono Abilities
                </div>
              </div>
            </div>

            {/* Reset For NG+ */}
            <div
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(239, 68, 68, 0.06)',
                border: '1px solid rgba(239, 68, 68, 0.25)'
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase', marginBottom: '0.65rem' }}>
                Reset for NG+ Cycle:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem', color: '#FFFFFF' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={14} color="#EF4444" /> Main Story Mission Steps
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={14} color="#EF4444" /> Side Quest Completion States
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={14} color="#EF4444" /> World Unlocks (Restart at World 1)
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={14} color="#EF4444" /> Ending Decision Selection
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <XCircle size={14} color="#EF4444" /> Environmental Puzzle Switches
                </div>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              onClick={onClose}
              disabled={launching}
              style={{
                padding: '0.6rem 1.25rem',
                borderRadius: 'var(--radius-xs)',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid var(--border-subtle)',
                color: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>

            {isEligible ? (
              <button
                onClick={handleStartNGPlus}
                disabled={launching}
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: 'var(--radius-xs)',
                  background: 'linear-gradient(135deg, #EF4444, #B91C1C)',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 0 20px rgba(239, 68, 68, 0.4)'
                }}
              >
                {launching ? 'Awakening Cycle...' : 'Initiate New Game+ (Slot 4)'}
              </button>
            ) : (
              <button
                disabled
                style={{
                  padding: '0.6rem 1.5rem',
                  borderRadius: 'var(--radius-xs)',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--color-text-muted)',
                  fontSize: '0.82rem',
                  cursor: 'not-allowed'
                }}
              >
                Complete Campaign to Unlock
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
