import React, { useState, useEffect } from 'react';
import { FastForward } from 'lucide-react';
import CutsceneManager from '../story/CutsceneManager';
import GameState from '../engine/GameState';
import InputDeviceManager from '../controls/InputDeviceManager';
import { useI18n } from '../../context/I18nContext';

/**
 * AERVYN: Echoes of Time - Cinematic Cutscene Overlay
 * 21:9 Letterbox format, ambient titles, subtitle presentation,
 * and intuitive skip navigation across desktop & mobile.
 */
export default function CutsceneOverlay() {
  const { t, tSubtitle } = useI18n();
  const [cutsceneState, setCutsceneState] = useState({
    isPlaying: false,
    cutscene: null,
    subtitles: ''
  });
  const [settings, setSettings] = useState(() => GameState.getState().settings || {});
  const [inputSnap, setInputSnap] = useState(() => InputDeviceManager.getSnapshot());

  useEffect(() => {
    const unsub = CutsceneManager.subscribe((state) => {
      setCutsceneState(state);
    });
    const unsubSettings = GameState.subscribe((state) => {
      if (state.settings) setSettings(state.settings);
    });
    const unsubInput = InputDeviceManager.subscribe(setInputSnap);

    const handleKeyDown = (e) => {
      if (CutsceneManager.isPlaying() && (e.key === 'Escape' || e.key === ' ')) {
        e.preventDefault();
        CutsceneManager.skipCutscene();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unsub();
      unsubSettings();
      unsubInput();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!cutsceneState.isPlaying || !cutsceneState.cutscene) {
    return null;
  }

  const { id, title, subtitle } = cutsceneState.cutscene;
  const shotIndex = (cutsceneState.shotIndex || 0) + 1;
  const shortCutId = id ? id.replace('cutscene_', '') : '';
  const localizedTitle = tSubtitle(`subtitles.${shortCutId}_title`, title);
  const localizedSub = tSubtitle(`subtitles.${shortCutId}_sub`, subtitle);
  const localizedCaption = tSubtitle(`subtitles.${shortCutId}_${shotIndex}`, cutsceneState.subtitles);

  const showSubtitles = settings.subtitles !== false;
  const subSize = settings.subtitleSize || 'medium';
  const subBg = settings.subtitleBackground || 'subtle';
  const isHighContrast = Boolean(settings.highContrast);
  const isReducedMotion = Boolean(settings.reducedMotion);

  const subFontMap = { small: '0.92rem', medium: '1.08rem', large: '1.28rem' };
  const subBgMap = {
    none: 'transparent',
    subtle: 'rgba(8, 11, 24, 0.72)',
    solid: '#000000'
  };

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
              color: isHighContrast ? '#5CE8FF' : 'var(--color-cyan)',
              fontWeight: 800
            }}
          >
            {localizedSub}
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
            {localizedTitle}
          </h2>
        </div>

        {/* Skip Button */}
        <button
          data-gamepad-back="true"
          onClick={() => CutsceneManager.skipCutscene()}
          style={{
            background: 'rgba(255, 255, 255, 0.08)',
            border: isHighContrast ? '2px solid #FFFFFF' : '1px solid rgba(255, 255, 255, 0.25)',
            borderRadius: 'var(--radius-sm)',
            color: '#FFFFFF',
            padding: '0.45rem 1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            transition: isReducedMotion ? 'none' : 'all 0.2s ease'
          }}
          title={t('story.skipCutscene', 'Skip cutscene [ESC]')}
          aria-label={t('story.skipCutscene', 'Skip cutscene [ESC]')}
        >
          <FastForward size={14} />
          <span>{t('common.close', 'Skip')} [{InputDeviceManager.getPromptLabel('cancel', settings?.keybindings)}]</span>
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
        {/* Subtitles text (respects accessibility subtitle preference, size & backdrop contrast) */}
        {showSubtitles && localizedCaption && (
          <p
            role="region"
            aria-live="polite"
            style={{
              fontSize: subFontMap[subSize] || '1.08rem',
              color: '#FFFFFF',
              textAlign: 'center',
              lineHeight: 1.6,
              maxWidth: '850px',
              margin: 0,
              padding: subBg === 'none' ? 0 : '0.4rem 1rem',
              borderRadius: '6px',
              background: isHighContrast ? '#000000' : (subBgMap[subBg] || 'rgba(8, 11, 24, 0.72)'),
              border: isHighContrast ? '1px solid rgba(255, 255, 255, 0.65)' : 'none',
              fontWeight: 600,
              textShadow: '0 0 12px rgba(0, 0, 0, 0.95)',
              animation: isReducedMotion ? 'none' : 'fadeIn 0.4s ease-in'
            }}
          >
            {localizedCaption}
          </p>
        )}
      </div>
    </div>
  );
}
