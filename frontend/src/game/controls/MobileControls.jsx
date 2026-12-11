import { useRef } from 'react';
import { ArrowUp, Zap, Sparkles, Shield, Wind, Disc } from 'lucide-react';
import VirtualJoystick from './VirtualJoystick';
import InteractionSystem from '../systems/InteractionSystem';
import ChronoAbilityManager from '../abilities/ChronoAbilityManager';
import GameState from '../engine/GameState';
import InputDeviceManager, { INPUT_DEVICES } from './InputDeviceManager';
import GamepadManager from './GamepadManager';

/**
 * Mobile Touch Controls Overlay
 * Virtual Joystick (left) + Action Buttons (right) + Touch Swipe Camera rotation
 */
export default function MobileControls({
  onMobileMove = () => {},
  onMobileStop = () => {},
  onJump = () => {},
  onSprintToggle = () => {},
  isSprinting = false
}) {
  const touchLookRef = useRef({ lastX: 0, lastY: 0, active: false });

  // Camera swipe look on center/right screen area
  const handleTouchLookStart = (e) => {
    InputDeviceManager.setActiveDevice(INPUT_DEVICES.TOUCH);
    GamepadManager.reportTelemetry('INPUT_DEVICE_ACTIVE', 'touchscreen');
    if (e.target.closest('button') || e.target.closest('.joystick-container')) return;
    const touch = e.touches[0];
    touchLookRef.current = {
      lastX: touch.clientX,
      lastY: touch.clientY,
      active: true
    };
  };

  const handleTouchLookMove = (e) => {
    if (!touchLookRef.current.active) return;
    const touch = e.touches[0];
    const dx = touch.clientX - touchLookRef.current.lastX;
    const dy = touch.clientY - touchLookRef.current.lastY;
    touchLookRef.current.lastX = touch.clientX;
    touchLookRef.current.lastY = touch.clientY;

    // Dispatch touch look delta scaled by mobileSensitivity
    const mobileSens = GameState.getState()?.settings?.mobileSensitivity || 1.0;
    window.dispatchEvent(
      new CustomEvent('aervyn:touch-camera', {
        detail: { dx: dx * 0.005 * mobileSens, dy: dy * 0.005 * mobileSens }
      })
    );
  };

  const handleTouchLookEnd = () => {
    touchLookRef.current.active = false;
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        padding: '1.25rem',
        boxSizing: 'border-box'
      }}
    >
      {/* Background Touch-Swipe Camera Look Zone (active behind HUD controls) */}
      <div
        onTouchStart={handleTouchLookStart}
        onTouchMove={handleTouchLookMove}
        onTouchEnd={handleTouchLookEnd}
        onTouchCancel={handleTouchLookEnd}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '76px',
          bottom: '160px',
          pointerEvents: 'auto',
          zIndex: 1
        }}
        aria-hidden="true"
      />

      {/* Bottom Controls Area */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          width: '100%'
        }}
      >
        {/* Left: Virtual Joystick */}
        <div className="joystick-container" style={{ pointerEvents: 'auto', marginBottom: '0.5rem' }}>
          <VirtualJoystick onMove={onMobileMove} onStop={onMobileStop} />
        </div>

        {/* Right: Action Buttons Cluster */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
            alignItems: 'flex-end',
            pointerEvents: 'auto',
            marginBottom: '0.5rem'
          }}
        >
          {/* Tactical Combat Row: Block [RMB], Dodge [Q], Chrono Pulse [1] */}
          <div style={{ display: 'flex', gap: '0.55rem' }}>
            {/* Block / Shield Button */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:combat-block-start'));
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:combat-block-end'));
              }}
              style={{
                width: '46px',
                height: '46px',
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
                fontSize: '0.62rem'
              }}
              aria-label="Block"
            >
              <Shield size={15} />
              <span>DEF</span>
            </button>

            {/* Dodge / Dash Button */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:player-dodge'));
              }}
              style={{
                width: '46px',
                height: '46px',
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
                fontSize: '0.62rem'
              }}
              aria-label="Dodge"
            >
              <Wind size={15} />
              <span>DASH</span>
            </button>

            {/* Chrono Pulse Button */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                ChronoAbilityManager.triggerAbility('time_pulse');
              }}
              style={{
                width: '46px',
                height: '46px',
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
                fontSize: '0.62rem'
              }}
              aria-label="Time Pulse"
            >
              <Disc size={15} />
              <span>PULSE</span>
            </button>
          </div>

          {/* Primary Action Row: Attack [F] and Interact [E] */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {/* Attack Button [F] */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                window.dispatchEvent(new CustomEvent('aervyn:player-attack'));
              }}
              style={{
                width: '54px',
                height: '54px',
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
                fontSize: '0.72rem'
              }}
              aria-label="Attack [F]"
            >
              <Zap size={18} />
              <span>ATK</span>
            </button>

            {/* Interaction Button [E] */}
            <button
              onTouchStart={(e) => {
                e.stopPropagation();
                InteractionSystem.trigger();
              }}
              style={{
                width: '54px',
                height: '54px',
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
                fontSize: '0.72rem'
              }}
              aria-label="Interact [E]"
            >
              <Sparkles size={18} />
              <span>ACT</span>
            </button>
          </div>

          {/* Jump & Sprint Row */}
          <div style={{ display: 'flex', gap: '0.85rem' }}>
            {/* Sprint Toggle Button */}
            <button
              aria-label="Toggle Sprint"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSprintToggle();
              }}
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: isSprinting
                  ? 'linear-gradient(135deg, #00D9FF, #168CFF)'
                  : 'rgba(22, 30, 53, 0.85)',
                border: '2px solid rgba(0, 217, 255, 0.4)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: isSprinting ? '0 0 15px rgba(0, 217, 255, 0.6)' : 'none'
              }}
            >
              <Zap size={20} color={isSprinting ? '#080B18' : '#00D9FF'} />
            </button>

            {/* Jump Button */}
            <button
              aria-label="Jump"
              onTouchStart={(e) => {
                e.stopPropagation();
                onJump();
              }}
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #168CFF 0%, #0052CC 100%)',
                border: '2px solid rgba(0, 217, 255, 0.6)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 18px rgba(22, 140, 255, 0.6)'
              }}
            >
              <ArrowUp size={28} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
