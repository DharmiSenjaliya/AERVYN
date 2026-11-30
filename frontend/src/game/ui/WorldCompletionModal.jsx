import React, { useState, useEffect } from 'react';
import {
  Award,
  Globe,
  Compass,
  Sparkles,
  Key,
  CheckCircle2,
  X,
  Star
} from 'lucide-react';
import SideMissionManager from '../systems/SideMissionManager';
import AudioSystem from '../systems/AudioSystem';

export default function WorldCompletionModal({ isOpen, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;

    AudioSystem.playInteract?.();
    setLoading(true);

    SideMissionManager.fetchWorldCompletion().then((res) => {
      setData(res);
      setLoading(false);
    });
  }, [isOpen]);

  if (!isOpen) return null;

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
        zIndex: 930,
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
          maxWidth: '880px',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(245, 185, 66, 0.4)',
          boxShadow: '0 0 40px rgba(0, 0, 0, 0.85), 0 0 25px rgba(245, 185, 66, 0.15)',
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
                background: 'rgba(245, 185, 66, 0.15)',
                border: '1px solid var(--color-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-gold)'
              }}
            >
              <Award size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                WORLD MASTERY & COMPLETION
              </h2>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                Comprehensive progress across main campaign, side expeditions, and secret discoveries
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

        {/* Overall Completion Banner */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            background: 'linear-gradient(135deg, rgba(245, 185, 66, 0.15), rgba(0, 217, 255, 0.08))',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-gold)', textTransform: 'uppercase' }}>
              Overall Timeline Completion
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#FFFFFF' }}>
              {data?.overall_completion_percent || 0}%
            </div>
          </div>

          <div style={{ maxWidth: '320px', width: '50%' }}>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: 'rgba(255, 255, 255, 0.08)',
                borderRadius: '4px',
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, data?.overall_completion_percent || 0)}%`,
                  background: 'linear-gradient(90deg, #168CFF, #00D9FF, #F5B942)',
                  transition: 'width 0.4s ease'
                }}
              />
            </div>
          </div>
        </div>

        {/* 4 Worlds Grid */}
        <div
          style={{
            padding: '1.5rem',
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
            gap: '1rem'
          }}
        >
          {data?.worlds &&
            Object.values(data.worlds).map((w) => {
              const isMastered = w.is_mastered;

              return (
                <div
                  key={w.world_id}
                  style={{
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-sm)',
                    background: 'rgba(15, 23, 42, 0.75)',
                    border: isMastered ? '1px solid var(--color-gold)' : '1px solid var(--border-subtle)',
                    boxShadow: isMastered ? '0 0 20px rgba(245, 185, 66, 0.15)' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Globe size={16} color="var(--color-cyan)" />
                      <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#FFFFFF' }}>
                        {w.world_title}
                      </span>
                    </div>
                    {isMastered && (
                      <span
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '8px',
                          background: 'rgba(245, 185, 66, 0.2)',
                          color: 'var(--color-gold)'
                        }}
                      >
                        <Star size={12} /> MASTERED
                      </span>
                    )}
                  </div>

                  {/* Metrics Table */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Main Missions</span>
                      <span style={{ fontWeight: 600 }}>{w.main_missions?.completed} / {w.main_missions?.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Side Expeditions</span>
                      <span style={{ fontWeight: 600, color: '#C084FC' }}>{w.side_missions?.completed} / {w.side_missions?.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Chrono Shards</span>
                      <span style={{ fontWeight: 600, color: '#00D9FF' }}>{w.collectibles?.shards?.completed} / {w.collectibles?.shards?.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Memory Fragments</span>
                      <span style={{ fontWeight: 600, color: '#38BDF8' }}>{w.collectibles?.memories?.completed} / {w.collectibles?.memories?.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Relics & Records</span>
                      <span style={{ fontWeight: 600, color: '#F5B942' }}>{w.collectibles?.relics?.completed} / {w.collectibles?.relics?.total}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#CBD5E1' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Secrets Discovered</span>
                      <span style={{ fontWeight: 600, color: '#10B981' }}>{w.secrets?.completed} / {w.secrets?.total}</span>
                    </div>
                  </div>

                  {/* World Progress Bar */}
                  <div style={{ marginTop: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--color-text-muted)' }}>Completion</span>
                      <span style={{ fontWeight: 700, color: 'var(--color-gold)' }}>{w.completion_percent}%</span>
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: '6px',
                        background: 'rgba(255, 255, 255, 0.08)',
                        borderRadius: '3px',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${Math.min(100, w.completion_percent)}%`,
                          background: isMastered ? '#F5B942' : 'linear-gradient(90deg, #168CFF, #00D9FF)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
