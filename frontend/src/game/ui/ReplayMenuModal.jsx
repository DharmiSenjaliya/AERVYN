import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Film,
  Swords,
  Timer,
  Play,
  Lock,
  CheckCircle2,
  X,
  Award,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import SideMissionManager from '../systems/SideMissionManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import CutsceneManager from '../story/CutsceneManager';
import { showGameNotification } from './NotificationSystem';

export default function ReplayMenuModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('missions'); // missions, boss, cinematics, challenges
  const [replayData, setReplayData] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    AudioSystem.playInteract?.();
    setLoading(true);

    Promise.all([
      SideMissionManager.fetchReplaySummary(),
      SideMissionManager.fetchChallenges()
    ]).then(([rep, chs]) => {
      setReplayData(rep);
      setChallenges(chs || []);
      setLoading(false);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleStartMissionReplay = (missionId, worldId) => {
    AudioSystem.playInteract?.();
    GameState.setWorld(worldId);
    GameState.setState({
      currentScene: 'playing',
      replayMode: true,
      activeReplayMission: missionId
    });
    showGameNotification({
      type: 'info',
      title: 'REPLAY MODE ENGAGED',
      message: 'Replay session active. Main campaign progress remains safe.',
      duration: 3500
    });
    onClose();
  };

  const handleStartBossReplay = (difficulty) => {
    AudioSystem.playInteract?.();
    GameState.setWorld('world_3');
    const prevObjects = GameState.getState().objects || {};
    GameState.setState({
      currentScene: 'playing',
      replayMode: true,
      bossDifficulty: difficulty,
      boss: {
        active: true,
        name: 'THE CHRONARCH',
        subtitle: difficulty === 'hardcore' ? 'Hardcore Paradox Trial' : 'Architect of Temporal Stasis',
        health: 100,
        maxHealth: 100,
        phase: 1,
        isVulnerable: false
      },
      objects: {
        ...prevObjects,
        archiveTerminalAccessed: true,
        bossArenaUnlocked: true,
        bossDefeated: false,
        timelineEngineRestored: false
      }
    });
    showGameNotification({
      type: 'mission',
      title: 'CHRONARCH TRIAL ENGAGED',
      message: `Difficulty: ${difficulty.toUpperCase()}. Prepare for temporal battle!`,
      duration: 4000
    });
    onClose();
  };

  const handlePlayCinematic = (cinematicId) => {
    AudioSystem.playInteract?.();
    const cutsceneMap = {
      cine_intro: 'cutscene_w1_intro',
      cine_w1_portal: 'cutscene_w1_echo',
      cine_w2_collapse: 'cutscene_w2_intro',
      cine_w3_chronarch: 'cutscene_chronarch_intro',
      cine_ending_a: 'cutscene_ending_a',
      cine_ending_b: 'cutscene_ending_b'
    };
    const resolvedId = cutsceneMap[cinematicId] || cinematicId;
    onClose();
    CutsceneManager.playCutscene(resolvedId);
    showGameNotification({
      type: 'story',
      title: 'PLAYING CINEMATIC ARCHIVE',
      message: 'Loading cinematic memory playback...',
      duration: 3000
    });
  };

  const tabs = [
    { id: 'missions', label: 'Mission Replay', icon: RotateCcw },
    { id: 'boss', label: 'Boss Trials', icon: Swords },
    { id: 'cinematics', label: 'Cinematic Vault', icon: Film },
    { id: 'challenges', label: 'Temporal Challenges', icon: Timer }
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(5, 7, 15, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 940,
        padding: '1rem',
        animation: 'fadeIn 0.2s ease'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          width: '100%',
          maxWidth: '920px',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(0, 217, 255, 0.4)',
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.85), 0 0 25px rgba(0, 217, 255, 0.15)',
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
            background: 'rgba(15, 23, 42, 0.95)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                background: 'rgba(0, 217, 255, 0.15)',
                border: '1px solid var(--border-cyan)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-cyan)'
              }}
            >
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                REPLAY PROTOCOLS & TRIALS
              </h2>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                Replay unlocked missions, boss encounters, and cinematics in isolated simulation
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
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

        {/* Tab Selector */}
        <div
          style={{
            display: 'flex',
            gap: '0.4rem',
            padding: '0.65rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'rgba(10, 15, 30, 0.75)'
          }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  AudioSystem.playInteract?.();
                  setActiveTab(tab.id);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '0.45rem 0.9rem',
                  borderRadius: 'var(--radius-xs)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: isActive ? 'linear-gradient(135deg, rgba(22, 140, 255, 0.25), rgba(0, 217, 255, 0.2))' : 'rgba(255, 255, 255, 0.03)',
                  color: isActive ? 'var(--color-cyan)' : 'var(--color-text-muted)',
                  border: isActive ? '1px solid var(--border-cyan)' : '1px solid transparent'
                }}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          {/* 1. MISSIONS */}
          {activeTab === 'missions' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>
                Replay unlocked campaign and side missions without altering your primary campaign saves.
              </div>

              {replayData?.main_missions?.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1.25rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid var(--border-subtle)'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#FFFFFF' }}>{m.title}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>World: {m.world_id}</div>
                  </div>

                  {m.unlocked ? (
                    <button
                      onClick={() => handleStartMissionReplay(m.id, m.world_id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '0.4rem 0.9rem',
                        borderRadius: 'var(--radius-xs)',
                        background: 'rgba(0, 217, 255, 0.15)',
                        border: '1px solid var(--border-cyan)',
                        color: 'var(--color-cyan)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <Play size={13} /> Replay
                    </button>
                  ) : (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                      <Lock size={13} /> Locked in Story
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 2. BOSS TRIALS */}
          {activeTab === 'boss' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  padding: '1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase' }}>
                    Climactic Boss Encounter
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', margin: '0.25rem 0' }}>
                    The Chronarch — Master of the Timeline Engine
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: '#CBD5E1', maxWidth: '520px', lineHeight: 1.4 }}>
                    Engage in the 3-phase temporal titan encounter. Defeat The Chronarch’s rotating energy shield, dodge tracking lightning bursts, and shatter the Timeline Engine.
                  </p>
                </div>

                {replayData?.boss?.unlocked ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '150px' }}>
                    <button
                      onClick={() => handleStartBossReplay('standard')}
                      style={{
                        padding: '0.5rem 1rem',
                        borderRadius: 'var(--radius-xs)',
                        background: 'linear-gradient(135deg, #EF4444, #B91C1C)',
                        border: 'none',
                        color: '#FFFFFF',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Standard Trial
                    </button>
                    <button
                      onClick={() => handleStartBossReplay('hardcore')}
                      style={{
                        padding: '0.45rem 1rem',
                        borderRadius: 'var(--radius-xs)',
                        background: 'rgba(245, 185, 66, 0.15)',
                        border: '1px solid var(--color-gold)',
                        color: 'var(--color-gold)',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Hardcore (No Freeze)
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                    <Lock size={16} /> Reach World 3 Climax to Unlock
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. CINEMATICS */}
          {activeTab === 'cinematics' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.75rem' }}>
              {replayData?.cinematics?.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '110px'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.2rem' }}>{c.title}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Duration: {c.duration}</div>
                  </div>

                  {c.unlocked ? (
                    <button
                      onClick={() => handlePlayCinematic(c.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        padding: '0.4rem',
                        borderRadius: 'var(--radius-xs)',
                        background: 'rgba(168, 85, 247, 0.15)',
                        border: '1px solid rgba(168, 85, 247, 0.4)',
                        color: '#C084FC',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        marginTop: '0.5rem'
                      }}
                    >
                      <Play size={13} /> Watch Scene
                    </button>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                      <Lock size={12} /> Undiscovered
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* 4. CHALLENGES */}
          {activeTab === 'challenges' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 1.25rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: ch.completed ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-subtle)'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>{ch.title}</span>
                      {ch.completed && <CheckCircle2 size={16} color="#10B981" />}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#CBD5E1', marginBottom: '0.2rem' }}>{ch.description}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--color-gold)' }}>
                      Target: {ch.target_metric}s • Reward: +{ch.xp_reward} XP
                      {ch.best_score ? ` • Best Score: ${ch.best_score}s` : ''}
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartMissionReplay(ch.id, ch.world_id)}
                    style={{
                      padding: '0.45rem 1rem',
                      borderRadius: 'var(--radius-xs)',
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid var(--border-cyan)',
                      color: 'var(--color-cyan)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Start Trial
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
