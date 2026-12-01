import React, { useState, useEffect } from 'react';
import {
  Compass,
  CheckCircle2,
  Circle,
  Award,
  ChevronRight,
  X,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  HelpCircle,
  Zap
} from 'lucide-react';
import SideMissionManager from '../systems/SideMissionManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

export default function SideMissionTracker({ isMobile = false }) {
  const [snapshot, setSnapshot] = useState(SideMissionManager.getSnapshot());
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // all, available, active, completed
  const [selectedMission, setSelectedMission] = useState(null);

  useEffect(() => {
    SideMissionManager.init();
    SideMissionManager.fetchSideMissions();

    let lastWorld = GameState.getState().worldId;
    let lastSlot = GameState.getState().saveSlot;

    const unsubGame = GameState.subscribe((state) => {
      if (state.worldId !== lastWorld || state.saveSlot !== lastSlot) {
        lastWorld = state.worldId;
        lastSlot = state.saveSlot;
        SideMissionManager.fetchSideMissions(state.worldId);
      }
    });

    const unsub = SideMissionManager.subscribe((snap) => {
      setSnapshot(snap);
      if (!selectedMission && snap.sideMissions.length > 0) {
        setSelectedMission(snap.activeSideMission || snap.sideMissions[0]);
      }
    });

    const handleKeyDown = (e) => {
      if ((e.key === 'o' || e.key === 'O') && !e.ctrlKey && !e.metaKey) {
        setModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unsubGame();
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const activeMission = snapshot.activeSideMission;
  const currentObjIndex = activeMission?.current_objective_index || 0;
  const currentObjective = activeMission?.objectives?.[currentObjIndex] || activeMission?.objectives?.[0];

  const filteredMissions = snapshot.sideMissions.filter((m) => {
    if (filter === 'available') return m.status === 'available';
    if (filter === 'active') return m.status === 'active';
    if (filter === 'completed') return m.status === 'completed';
    return true;
  });

  const handleStart = async (missionId) => {
    await SideMissionManager.startMission(missionId);
  };

  return (
    <>
      {/* 1. HUD Floating Side Mission Card (collapsible / compact) */}
      {activeMission && (
        <div
          onClick={() => {
            AudioSystem.playInteract?.();
            setModalOpen(true);
          }}
          className="glass-panel"
          style={{
            position: 'fixed',
            top: isMobile ? '5.5rem' : '6.5rem',
            right: '1.25rem',
            maxWidth: isMobile ? '240px' : '300px',
            padding: '0.65rem 0.85rem',
            borderRadius: 'var(--radius-sm)',
            borderLeft: '3px solid var(--color-purple, #A855F7)',
            cursor: 'pointer',
            zIndex: 400,
            background: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(10px)',
            transition: 'transform 0.2s ease, border-color 0.2s ease'
          }}
          title="Press [O] to view side quests"
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', color: '#C084FC', textTransform: 'uppercase' }}>
              SIDE MISSION [O]
            </span>
            <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>
              {currentObjIndex + 1}/{activeMission.objectives?.length || 1}
            </span>
          </div>

          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.2rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {activeMission.title}
          </div>

          {currentObjective && (
            <div style={{ fontSize: '0.74rem', color: '#CBD5E1', lineHeight: 1.3 }}>
              {currentObjective.text}
            </div>
          )}
        </div>
      )}

      {/* 2. Full Side Missions Log Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(5, 7, 15, 0.85)',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 900,
            padding: '1rem',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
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
              border: '1px solid rgba(168, 85, 247, 0.4)',
              boxShadow: '0 0 35px rgba(0, 0, 0, 0.8), 0 0 20px rgba(168, 85, 247, 0.15)',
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
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: 'rgba(168, 85, 247, 0.15)',
                    border: '1px solid #A855F7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#C084FC'
                  }}
                >
                  <Compass size={20} />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                    SIDE EXPEDITIONS & ANOMALIES
                  </h2>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                    Optional timeline investigations, rescues, and temporal secrets [ESC / O]
                  </div>
                </div>
              </div>

              <button
                onClick={() => setModalOpen(false)}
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

            {/* Filter Pills */}
            <div
              style={{
                display: 'flex',
                gap: '0.5rem',
                padding: '0.75rem 1.75rem',
                borderBottom: '1px solid var(--border-subtle)',
                background: 'rgba(10, 15, 30, 0.7)'
              }}
            >
              {['all', 'active', 'available', 'completed'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  style={{
                    padding: '0.35rem 0.85rem',
                    borderRadius: 'var(--radius-xs)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    background: filter === tab ? 'rgba(168, 85, 247, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                    color: filter === tab ? '#C084FC' : 'var(--color-text-muted)',
                    border: filter === tab ? '1px solid #A855F7' : '1px solid transparent'
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Main Content Area */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '320px 1fr', flex: 1, minHeight: 0 }}>
              {/* Mission List */}
              <div
                style={{
                  overflowY: 'auto',
                  borderRight: isMobile ? 'none' : '1px solid var(--border-subtle)',
                  padding: '0.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem'
                }}
              >
                {filteredMissions.length === 0 ? (
                  <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                    No missions in this category.
                  </div>
                ) : (
                  filteredMissions.map((m) => {
                    const isSelected = selectedMission?.id === m.id;
                    const isCompleted = m.status === 'completed';
                    const isActive = m.status === 'active';

                    return (
                      <div
                        key={m.id}
                        onClick={() => setSelectedMission(m)}
                        style={{
                          padding: '0.85rem',
                          borderRadius: 'var(--radius-sm)',
                          cursor: 'pointer',
                          background: isSelected
                            ? 'rgba(168, 85, 247, 0.15)'
                            : 'rgba(255, 255, 255, 0.03)',
                          border: isSelected
                            ? '1px solid #A855F7'
                            : '1px solid var(--border-subtle)',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              color: isActive ? '#00D9FF' : isCompleted ? '#10B981' : '#F5B942'
                            }}
                          >
                            {m.status}
                          </span>
                          <span style={{ fontSize: '0.68rem', color: 'var(--color-gold)' }}>
                            +{m.xp_reward} XP
                          </span>
                        </div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#FFFFFF', marginBottom: '0.2rem' }}>
                          {m.title}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                          Type: {m.type?.replace('_', ' ')}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Selected Mission Details */}
              <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {selectedMission ? (
                  <>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '10px',
                            background: 'rgba(168, 85, 247, 0.15)',
                            color: '#C084FC',
                            border: '1px solid rgba(168, 85, 247, 0.3)',
                            textTransform: 'uppercase'
                          }}
                        >
                          {selectedMission.type?.replace('_', ' ')}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                          Source: {selectedMission.npc_source?.replace('_', ' ')}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', marginBottom: '0.5rem' }}>
                        {selectedMission.title}
                      </h3>
                      <p style={{ fontSize: '0.85rem', color: '#CBD5E1', lineHeight: 1.5 }}>
                        {selectedMission.description}
                      </p>
                    </div>

                    {/* Objectives Checklist */}
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#FFFFFF', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.65rem' }}>
                        Mission Objectives
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {selectedMission.objectives?.map((obj, idx) => {
                          const isDone = selectedMission.status === 'completed' || idx < (selectedMission.current_objective_index || 0);
                          const isCurrent = selectedMission.status === 'active' && idx === (selectedMission.current_objective_index || 0);

                          return (
                            <div
                              key={obj.id || idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.65rem',
                                padding: '0.6rem 0.85rem',
                                borderRadius: 'var(--radius-xs)',
                                background: isCurrent ? 'rgba(0, 217, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                                border: isCurrent ? '1px solid rgba(0, 217, 255, 0.4)' : '1px solid var(--border-subtle)'
                              }}
                            >
                              {isDone ? (
                                <CheckCircle2 size={16} color="#10B981" />
                              ) : isCurrent ? (
                                <Zap size={16} color="#00D9FF" />
                              ) : (
                                <Circle size={16} color="var(--color-text-muted)" />
                              )}
                              <span style={{ fontSize: '0.82rem', color: isDone ? 'var(--color-text-muted)' : '#FFFFFF' }}>
                                {obj.text}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rewards Card */}
                    <div
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(245, 185, 66, 0.06)',
                        border: '1px solid rgba(245, 185, 66, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-gold)', textTransform: 'uppercase' }}>
                          Mission Rewards
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#FFFFFF', fontWeight: 600 }}>
                          +{selectedMission.xp_reward} Chrono XP
                          {selectedMission.rewards?.chrono_shards && ` • ${selectedMission.rewards.chrono_shards} Chrono Shards`}
                          {selectedMission.rewards?.title && ` • Title: "${selectedMission.rewards.title}"`}
                        </div>
                      </div>

                      {selectedMission.status === 'available' && (
                        <button
                          onClick={() => handleStart(selectedMission.id)}
                          style={{
                            padding: '0.5rem 1.25rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'linear-gradient(135deg, #A855F7, #7C3AED)',
                            border: 'none',
                            color: '#FFFFFF',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 0 15px rgba(168, 85, 247, 0.4)'
                          }}
                        >
                          Activate Mission
                        </button>
                      )}

                      {selectedMission.status === 'completed' && selectedMission.is_replayable && (
                        <button
                          onClick={() => handleStart(selectedMission.id)}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'rgba(255, 255, 255, 0.06)',
                            border: '1px solid var(--border-cyan)',
                            color: 'var(--color-cyan)',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem'
                          }}
                        >
                          <RotateCcw size={14} /> Replay Mission
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--color-text-muted)' }}>
                    Select an expedition to inspect objectives and lore.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
