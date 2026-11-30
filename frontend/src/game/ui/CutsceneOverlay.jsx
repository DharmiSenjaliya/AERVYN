import React, { useState, useEffect } from 'react';
import { FastForward } from 'lucide-react';
import CutsceneManager from '../story/CutsceneManager';
import GameState from '../engine/GameState';

/**
 * AERVYN: Echoes of Time - Cinematic Cutscene Overlay
 * 21:9 Letterbox format, ambient titles, subtitle presentation,
 * and intuitive skip navigation across desktop & mobile.
 */
export default function CutsceneOverlay() {
  const [cutsceneState, setCutsceneState] = useState({
    isPlaying: false,
    cutscene: null,
    subtitles: ''
  });

  useEffect(() => {
    const unsub = CutsceneManager.subscribe((state) => {
      setCutsceneState(state);
    });

    const handleKeyDown = (e) => {
      if (CutsceneManager.isPlaying() && (e.key === 'Escape' || e.key === ' ')) {
        e.preventDefault();
        CutsceneManager.skipCutscene();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!cutsceneState.isPlaying || !cutsceneState.cutscene) {
    return null;
  }

  const { title, subtitle } = cutsceneState.cutscene;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        userSelect: 'none'
      }}
    >
      {/* --- TOP LETTERBOX BAR --- */}
      <div
        style={{
          width: '100%',
          height: '11vh',
          minHeight: '70px',
          background: 'linear-gradient(180deg, #000000 70%, rgba(0,0,0,0.85) 100%)',
          borderBottom: '1px solid rgba(0, 217, 255, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 2rem',
          boxSizing: 'border-box',
          pointerEvents: 'auto'
        }}
      >
        {/* Title & Epoch Header */}
        <div>
          <span
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              color: 'var(--color-cyan)',
              fontWeight: 800
            }}
          >
            {subtitle}
          </span>
          <h2
            style={{
              fontSize: '1.25rem',
              color: '#FFFFFF',
              letterSpacing: '0.08em',
              margin: '2px 0 0 0',
              fontWeight: 800
            }}
          >
            {title}
          </h2>
        </div>

        {/* Skip Button */}
        <button
          onClick={() => CutsceneManager.skipCutscene()}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            borderRadius: 'var(--radius-sm)',
            color: '#FFFFFF',
            padding: '0.45rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
          title="Skip cutscene [ESC]"
        >
          <FastForward size={14} />
          <span>Skip</span>
          <span style={{ fontSize: '0.65rem', color: 'var(--color-cyan)' }}>[ESC]</span>
        </button>
      </div>

      {/* --- BOTTOM LETTERBOX BAR & SUBTITLES --- */}
      <div
        style={{
          width: '100%',
          height: '14vh',
          minHeight: '90px',
          background: 'linear-gradient(0deg, #000000 70%, rgba(0,0,0,0.85) 100%)',
          borderTop: '1px solid rgba(0, 217, 255, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 2rem',
          boxSizing: 'border-box'
        }}
      >
        {/* Subtitles text */}
        <p
          style={{
            fontSize: 'clamp(0.95rem, 2vw, 1.2rem)',
            color: '#F8FAFC',
            textAlign: 'center',
            lineHeight: 1.6,
            maxWidth: '850px',
            margin: 0,
            fontWeight: 500,
            textShadow: '0 0 12px rgba(0, 0, 0, 0.9), 0 0 20px rgba(0, 217, 255, 0.3)',
            animation: 'fadeIn 0.4s ease-in'
          }}
        >
          {cutsceneState.subtitles}
        </p>
      </div>
    </div>
  );
}
