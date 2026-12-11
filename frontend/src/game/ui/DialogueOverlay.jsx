import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, ArrowRight, FastForward, Sparkles, HelpCircle } from 'lucide-react';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import DialogueManager from '../story/DialogueManager';
import InputDeviceManager, { INPUT_DEVICES } from '../controls/InputDeviceManager';
import { useI18n } from '../../context/I18nContext';

/**
 * Story Campaign Interactive Dialogue Overlay
 * Provides cinematic narrative presentation with character portrait badges,
 * dynamic typewriting effect, acoustic dialogue blips, branching choice buttons,
 * and seamless keyboard/touch navigation.
 */
export default function DialogueOverlay() {
  const { t, tSubtitle } = useI18n();
  const [managerSnapshot, setManagerSnapshot] = useState(DialogueManager.getSnapshot());
  const [legacyDialogue, setLegacyDialogue] = useState(null);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [gameSettings, setGameSettings] = useState(() => GameState.getState().settings || {});
  const [inputSnap, setInputSnap] = useState(() => InputDeviceManager.getSnapshot());

  const typingTimerRef = useRef(null);

  useEffect(() => {
    return InputDeviceManager.subscribe(setInputSnap);
  }, []);

  // Subscribe to DialogueManager
  useEffect(() => {
    const unsub = DialogueManager.subscribe((snapshot) => {
      setManagerSnapshot(snapshot);
    });
    return unsub;
  }, []);

  // Backward compatibility with legacy GameState.activeDialogue and settings sync
  useEffect(() => {
    const unsub = GameState.subscribe((state) => {
      if (state.activeDialogue && state.activeDialogue !== legacyDialogue) {
        setLegacyDialogue(state.activeDialogue);
        setCurrentLineIndex(0);
      } else if (!state.activeDialogue && legacyDialogue) {
        setLegacyDialogue(null);
        setCurrentLineIndex(0);
      }

      if (state.settings) {
        setGameSettings(state.settings);
      }
    });
    return unsub;
  }, [legacyDialogue]);

  const rawText = managerSnapshot ? managerSnapshot.text : legacyDialogue?.lines?.[currentLineIndex]?.text || '';
  const dialogueKey = managerSnapshot?.dialogueId && managerSnapshot?.nodeId === 'root'
    ? `subtitles.${managerSnapshot.dialogueId}_1`
    : null;
  const activeText = dialogueKey ? tSubtitle(dialogueKey, rawText) : rawText;
  const speakerName = managerSnapshot ? managerSnapshot.speaker : legacyDialogue?.speaker || 'Narrator';
  const rawTitle = managerSnapshot ? managerSnapshot.title : legacyDialogue?.title || 'Echo of Time';
  const titleKeyMap = {
    'The Last Archivist': 'story.eloriaTitle',
    'Temporal Survivor': 'story.kaelTitle',
    'Chrono Synthesis Sentinel': 'story.echo9Title'
  };
  const speakerTitle = titleKeyMap[rawTitle] ? tSubtitle(titleKeyMap[rawTitle], rawTitle) : rawTitle;
  const showSpeakerBadge = gameSettings.subtitleShowSpeaker !== false;
  const speakerColor = managerSnapshot ? managerSnapshot.color : legacyDialogue?.color || '#F5B942';
  const emotion = managerSnapshot?.emotion || 'calm';
  const choices = managerSnapshot?.choices || [];
  const isEnd = managerSnapshot?.isEnd || false;
  const speakerId = managerSnapshot?.npcId || managerSnapshot?.speakerId || 'default';

  // Audio Voice lifecycle & music/ambient ducking
  useEffect(() => {
    if (managerSnapshot || legacyDialogue) {
      AudioSystem.startDialogue?.(speakerId);
    } else {
      AudioSystem.stopDialogue?.();
    }
    return () => {
      AudioSystem.stopDialogue?.();
    };
  }, [speakerId, Boolean(managerSnapshot || legacyDialogue)]);

  // Typewriting effect with acoustic character vocal blips
  useEffect(() => {
    if (!activeText) {
      setDisplayedText('');
      return;
    }

    setDisplayedText('');
    setIsTyping(true);

    let charIdx = 0;
    clearInterval(typingTimerRef.current);

    typingTimerRef.current = setInterval(() => {
      charIdx++;
      const char = activeText[charIdx - 1] || '';
      setDisplayedText(activeText.slice(0, charIdx));
      if (charIdx % 2 === 0 || charIdx === 1) {
        AudioSystem.playDialogueBlip?.(char);
      }

      if (charIdx >= activeText.length) {
        clearInterval(typingTimerRef.current);
        setIsTyping(false);
      }
    }, 20);

    return () => clearInterval(typingTimerRef.current);
  }, [activeText]);

  const handleNext = () => {
    if (isTyping) {
      clearInterval(typingTimerRef.current);
      setDisplayedText(activeText);
      setIsTyping(false);
      return;
    }

    if (managerSnapshot) {
      if (choices.length === 0 || isEnd) {
        DialogueManager.closeDialogue();
      }
    } else if (legacyDialogue?.lines) {
      if (currentLineIndex < legacyDialogue.lines.length - 1) {
        setCurrentLineIndex((prev) => prev + 1);
      } else {
        if (legacyDialogue.onComplete) legacyDialogue.onComplete();
        GameState.closeDialogue();
      }
    }
  };

  const handleSkip = () => {
    clearInterval(typingTimerRef.current);
    if (managerSnapshot) {
      DialogueManager.closeDialogue();
    } else {
      if (legacyDialogue?.onComplete) legacyDialogue.onComplete();
      GameState.closeDialogue();
    }
  };

  const handleSelectChoice = (choiceId) => {
    DialogueManager.selectChoice(choiceId);
  };

  // Keyboard navigation: Space/Enter = Next, Escape = Skip
  useEffect(() => {
    if (!managerSnapshot && !legacyDialogue) return;

    const handleKeyDown = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        if (choices.length === 0) {
          e.preventDefault();
          handleNext();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleSkip();
      } else if (choices.length > 0 && !isTyping) {
        // Numeric choice selection: 1, 2, 3
        const num = parseInt(e.key, 10);
        if (!isNaN(num) && num >= 1 && num <= choices.length) {
          e.preventDefault();
          handleSelectChoice(choices[num - 1].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [managerSnapshot, legacyDialogue, isTyping, choices]);

  if (!managerSnapshot && !legacyDialogue) return null;

  const subtitleSize = gameSettings.subtitleSize || 'medium';
  const subtitleBg = gameSettings.subtitleBackground || 'subtle';
  const isHighContrast = Boolean(gameSettings.highContrast);

  const fontSizeMap = {
    small: '0.92rem',
    medium: '1.05rem',
    large: '1.25rem'
  };

  const lineHeightMap = {
    small: 1.5,
    medium: 1.65,
    large: 1.8
  };

  const backgroundStyle = isHighContrast
    ? '#050711'
    : (subtitleBg === 'none'
        ? 'rgba(8, 10, 20, 0.65)'
        : subtitleBg === 'solid'
          ? 'rgba(5, 7, 16, 0.98)'
          : 'rgba(8, 10, 20, 0.92)');

  return (
    <div
      data-gamepad-overlay="true"
      style={{
        position: 'fixed',
        bottom: '2.5rem',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(92vw, 840px)',
        zIndex: 550,
        pointerEvents: 'auto',
        animation: 'fadeInUp 0.35s ease'
      }}
    >
      <div
        className="glass-panel-heavy cyber-border"
        style={{
          padding: '1.5rem 1.75rem',
          borderRadius: 'var(--radius-md)',
          borderColor: speakerColor,
          borderWidth: isHighContrast ? '2px' : '1px',
          boxShadow: `0 0 25px rgba(0, 0, 0, 0.7), inset 0 0 20px rgba(${speakerColor === '#F5B942' ? '245, 185, 66' : '0, 217, 255'}, 0.08)`,
          background: backgroundStyle,
          backdropFilter: subtitleBg === 'none' ? 'none' : 'blur(12px)'
        }}
      >
        {/* Header: Speaker Badge, Emotion & Skip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.85rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {showSpeakerBadge && (
              <>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: speakerColor,
                    boxShadow: `0 0 10px ${speakerColor}`
                  }}
                />
                <span
                  style={{
                    fontSize: subtitleSize === 'large' ? '1.15rem' : '1rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: speakerColor,
                    textTransform: 'uppercase'
                  }}
                >
                  {speakerName}
                </span>
                <span
                  style={{
                    fontSize: subtitleSize === 'large' ? '0.88rem' : '0.78rem',
                    color: isHighContrast ? '#E2E8F0' : 'var(--color-text-muted)',
                    letterSpacing: '0.02em'
                  }}
                >
                  // {speakerTitle}
                </span>
              </>
            )}
            {emotion && emotion !== 'calm' && (
              <span
                style={{
                  fontSize: '0.68rem',
                  textTransform: 'uppercase',
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background: 'rgba(255,255,255,0.06)',
                  color: isHighContrast ? '#FFFFFF' : 'var(--color-text-dim)',
                  border: '1px solid rgba(255,255,255,0.1)'
                }}
              >
                {emotion}
              </span>
            )}
          </div>

          <button
            data-gamepad-back="true"
            onClick={handleSkip}
            style={{
              background: 'transparent',
              border: 'none',
              color: isHighContrast ? '#CBD5E1' : 'var(--color-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              fontSize: '0.72rem',
              padding: '0.2rem 0.5rem',
              borderRadius: '4px'
            }}
            title={t('story.skipCutscene', 'Skip dialogue [ESC]')}
          >
            <FastForward size={12} /> {t('common.close', 'Skip')} [{InputDeviceManager.getPromptLabel('cancel', gameSettings?.keybindings)}]
          </button>
        </div>

        {/* Text Body */}
        <div
          style={{
            fontSize: fontSizeMap[subtitleSize] || '1.05rem',
            lineHeight: lineHeightMap[subtitleSize] || 1.65,
            color: isHighContrast ? '#FFFFFF' : '#F1F5F9',
            textShadow: isHighContrast ? '0 1px 3px rgba(0,0,0,0.9)' : 'none',
            minHeight: '4.2rem',
            marginBottom: '1.25rem',
            fontFamily: 'inherit'
          }}
        >
          {displayedText}
          {isTyping && (
            <span
              style={{
                display: 'inline-block',
                width: '7px',
                height: '1.1rem',
                background: speakerColor,
                marginLeft: '4px',
                verticalAlign: 'text-bottom',
                animation: 'pulseGlow 0.6s infinite alternate'
              }}
            />
          )}
        </div>

        {/* Branching Choices or Continue Button */}
        {choices.length > 0 && !isTyping ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {choices.map((choice, index) => (
              <button
                key={choice.id}
                onClick={() => handleSelectChoice(choice.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.65rem 1.15rem',
                  background: 'rgba(22, 30, 53, 0.75)',
                  border: '1px solid rgba(0, 217, 255, 0.3)',
                  borderRadius: 'var(--radius-sm)',
                  color: '#FFFFFF',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  textAlign: 'left'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--color-gold)';
                  e.currentTarget.style.background = 'rgba(245, 185, 66, 0.15)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(0, 217, 255, 0.3)';
                  e.currentTarget.style.background = 'rgba(22, 30, 53, 0.75)';
                }}
              >
                <span>{choice.text}</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--color-gold)' }}>[{index + 1}]</span>
              </button>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center'
            }}
          >
            <button
              onClick={handleNext}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.45rem 1.1rem',
                background: 'rgba(255, 255, 255, 0.08)',
                border: `1px solid ${speakerColor}`,
                borderRadius: 'var(--radius-sm)',
                color: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <span>
                {isTyping
                  ? '...'
                  : `${isEnd ? t('common.close', 'Close') : t('common.confirm', 'Continue')} [${inputSnap.activeDevice === INPUT_DEVICES.GAMEPAD ? InputDeviceManager.getPromptLabel('confirm') : 'Space'}]`}
              </span>
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
