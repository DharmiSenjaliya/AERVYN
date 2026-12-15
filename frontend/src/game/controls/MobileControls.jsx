import { useRef, useEffect, useState } from 'react';
import { ArrowUp, Zap, Sparkles, Shield, Wind, Disc, Flame, History } from 'lucide-react';
import VirtualJoystick from './VirtualJoystick';
import InteractionSystem from '../systems/InteractionSystem';
import ChronoAbilityManager from '../abilities/ChronoAbilityManager';
import GameState from '../engine/GameState';
import InputDeviceManager, { INPUT_DEVICES } from './InputDeviceManager';
import GamepadManager from './GamepadManager';
import TutorialManager from '../systems/TutorialManager';
import '../styles/GameOverlay.css';

/**
 * Mobile Touch Controls Overlay
 * Multi-touch Virtual Joystick (left) + Action Buttons (right) + Touch Swipe Camera Look
 * Prevents browser scrolling during touch interactions and adapts to portrait & landscape.
 */
export default function MobileControls({
  onMobileMove = () => {},
  onMobileStop = () => {},
  onJump = () => {},
  onSprintToggle = () => {},
  isSprinting = false
}) {
  const rootRef = useRef(null);
  const touchLookRef = useRef({ id: null, lastX: 0, lastY: 0, active: false });
  const [hasKeystone, setHasKeystone] = useState(() => Boolean(GameState.getState().inventory?.hasKeystone));
  const [epoch, setEpoch] = useState(() => GameState.getState().currentEpoch || 'present');

  useEffect(() => {
    const unsub = GameState.subscribe((s) => {
      setHasKeystone(Boolean(s.inventory?.hasKeystone));
      setEpoch(s.currentEpoch || 'present');
    });
    return unsub;
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const preventScroll = (ev) => {
      ev.preventDefault();
    };
    el.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      el.removeEventListener('touchmove', preventScroll);
    };
  }, []);

  const handleTouchLookStart = (e) => {
    TutorialManager.recordFocusActivated();
    InputDeviceManager.setActiveDevice(INPUT_DEVICES.TOUCH);
    GamepadManager.reportTelemetry('INPUT_DEVICE_ACTIVE', 'touchscreen');
    if (e.target.closest('button') || e.target.closest('.joystick-container')) return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    touchLookRef.current = {
      id: touch.identifier,
      lastX: touch.clientX,
      lastY: touch.clientY,
      active: true
    };
  };

  const handleTouchLookMove = (e) => {
    if (!touchLookRef.current.active) return;
    const touch = Array.from(e.touches).find((t) => t.identifier === touchLookRef.current.id);
    if (!touch) return;

    const dx = touch.clientX - touchLookRef.current.lastX;
    const dy = touch.clientY - touchLookRef.current.lastY;
    touchLookRef.current.lastX = touch.clientX;
    touchLookRef.current.lastY = touch.clientY;

    const mobileSens = GameState.getState()?.settings?.mobileSensitivity || 1.0;
    window.dispatchEvent(
      new CustomEvent('aervyn:touch-camera', {
        detail: { dx: dx * 0.005 * mobileSens, dy: dy * 0.005 * mobileSens }
      })
    );
  };

  const handleTouchLookEnd = (e) => {
    const ended = Array.from(e.changedTouches || []).some(
      (t) => t.identifier === touchLookRef.current.id
    );
    if (ended || e.touches.length === 0) {
      touchLookRef.current.active = false;
      touchLookRef.current.id = null;
    }
  };

  return (
    <div ref={rootRef} className="aervyn-mobile-controls">
      {/* Background Touch-Swipe Camera Look Zone */}
      <div
        className="aervyn-touch-look-zone"
        onTouchStart={handleTouchLookStart}
        onTouchMove={handleTouchLookMove}
        onTouchEnd={handleTouchLookEnd}
        onTouchCancel={handleTouchLookEnd}
        aria-hidden="true"
      />

      {/* Bottom Two-Handed Controls Area */}
      <div className="aervyn-mobile-bottom-row">
        {/* Left Thumb: Virtual Joystick */}
        <div className="joystick-container" style={{ pointerEvents: 'auto', marginBottom: '0.25rem' }}>
          <VirtualJoystick onMove={onMobileMove} onStop={onMobileStop} />
        </div>

        {/* Right Thumb: Action Buttons Cluster */}
        <div className="aervyn-mobile-cluster">
          {/* Tactical Combat Row */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:combat-block-start'));
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
              }}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
                border: '2px solid #38BDF8',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(56, 189, 248, 0.4)',
                fontWeight: 800,
                fontSize: '0.58rem',
                touchAction: 'none'
              }}
              aria-label="Block"
            >
              <Shield size={14} />
              <span>DEF</span>
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:player-dodge'));
              }}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)',
                border: '2px solid #C084FC',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(192, 132, 252, 0.4)',
                fontWeight: 800,
                fontSize: '0.58rem',
                touchAction: 'none'
              }}
              aria-label="Dodge"
            >
              <Wind size={14} />
              <span>DASH</span>
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                ChronoAbilityManager.triggerAbility('time_pulse');
              }}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                border: '2px solid #34D399',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(52, 211, 153, 0.4)',
                fontWeight: 800,
                fontSize: '0.58rem',
                touchAction: 'none'
              }}
              aria-label="Time Pulse"
            >
              <Disc size={14} />
              <span>PULSE</span>
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:player-heavy-attack'));
              }}
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #D97706 0%, #92400E 100%)',
                border: '2px solid #FBBF24',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 10px rgba(245, 185, 66, 0.45)',
                fontWeight: 800,
                fontSize: '0.58rem',
                touchAction: 'none'
              }}
              aria-label="Heavy Attack [R]"
            >
              <Flame size={14} />
              <span>HVY</span>
            </button>

            {hasKeystone && (
              <button
                type="button"
                onTouchStart={(e) => {
                  e.stopPropagation();
                  window.dispatchEvent(new CustomEvent('aervyn:epoch-shift-request'));
                }}
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: epoch === 'past'
                    ? 'linear-gradient(135deg, #F5B942 0%, #B45309 100%)'
                    : 'linear-gradient(135deg, #0EA5E9 0%, #1E3A8A 100%)',
                  border: '2px solid #FDE68A',
                  color: '#FFFFFF',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 12px rgba(245, 185, 66, 0.5)',
                  fontWeight: 800,
                  fontSize: '0.56rem',
                  touchAction: 'none'
                }}
                aria-label="Shift Time Epoch [T]"
              >
                <History size={14} />
                <span>{epoch === 'past' ? 'NOW' : 'PAST'}</span>
              </button>
            )}
          </div>

          {/* Primary Action Row: Attack [F] and Interact [E] */}
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
              }}
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EF4444 0%, #991B1B 100%)',
                border: '2px solid #FCA5A5',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 15px rgba(239, 68, 68, 0.6)',
                fontWeight: 800,
                fontSize: '0.68rem',
                touchAction: 'none'
              }}
              aria-label="Attack [F]"
            >
              <Zap size={16} />
              <span>ATK</span>
            </button>

            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                InteractionSystem.trigger();
              }}
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #F5B942 0%, #D48800 100%)',
                border: '2px solid #FFE082',
                color: '#080B18',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 15px rgba(245, 185, 66, 0.5)',
                fontWeight: 800,
                fontSize: '0.68rem',
                touchAction: 'none'
              }}
              aria-label="Interact [E]"
            >
              <Sparkles size={16} />
              <span>ACT</span>
            </button>
          </div>

          {/* Jump & Run Row */}
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              type="button"
              aria-label="Toggle Run"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSprintToggle();
              }}
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: isSprinting
                  ? 'linear-gradient(135deg, #00D9FF, #168CFF)'
                  : 'rgba(22, 30, 53, 0.88)',
                border: '2px solid rgba(0, 217, 255, 0.45)',
                color: '#FFFFFF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.56rem',
                fontWeight: 800,
                boxShadow: isSprinting ? '0 0 15px rgba(0, 217, 255, 0.6)' : 'none',
                touchAction: 'none'
              }}
            >
              <Zap size={17} color={isSprinting ? '#080B18' : '#00D9FF'} />
              <span style={{ color: isSprinting ? '#080B18' : '#00D9FF' }}>RUN</span>
            </button>

            <button
              type="button"
              aria-label="Jump"
              onTouchStart={(e) => {
                e.stopPropagation();
                onJump();
              }}
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #168CFF 0%, #0052CC 100%)',
                border: '2px solid rgba(0, 217, 255, 0.65)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 18px rgba(22, 140, 255, 0.6)',
                touchAction: 'none'
              }}
            >
              <ArrowUp size={26} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
