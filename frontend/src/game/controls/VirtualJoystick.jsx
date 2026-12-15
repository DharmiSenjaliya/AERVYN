import { useRef, useState, useEffect } from 'react';

/**
 * Mobile Virtual Joystick
 * Multi-touch aware (tracks touch.identifier) with passive:false scroll lock
 * for smooth two-handed 360-degree analog locomotion.
 */
export default function VirtualJoystick({ onMove = () => {}, onStop = () => {} }) {
  const containerRef = useRef(null);
  const activeTouchIdRef = useRef(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [touching, setTouching] = useState(false);
  const radius = 45;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const preventScroll = (ev) => {
      ev.preventDefault();
    };
    el.addEventListener('touchmove', preventScroll, { passive: false });
    return () => {
      el.removeEventListener('touchmove', preventScroll);
    };
  }, []);

  const updateFromTouch = (touch) => {
    if (!containerRef.current || !touch) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = touch.clientX - centerX;
    const dy = touch.clientY - centerY;
    const distance = Math.min(radius, Math.sqrt(dx * dx + dy * dy));
    const angle = Math.atan2(dy, dx);

    const clampedX = Math.cos(angle) * distance;
    const clampedY = Math.sin(angle) * distance;

    setKnobPos({ x: clampedX, y: clampedY });
    onMove({
      x: clampedX / radius,
      y: -clampedY / radius
    });
  };

  const handleTouchStart = (e) => {
    e.stopPropagation();
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    activeTouchIdRef.current = touch.identifier;
    setTouching(true);
    updateFromTouch(touch);
  };

  const handleTouchMove = (e) => {
    e.stopPropagation();
    if (activeTouchIdRef.current === null) return;
    const touch = Array.from(e.touches).find((t) => t.identifier === activeTouchIdRef.current);
    if (touch) {
      updateFromTouch(touch);
    }
  };

  const handleTouchEnd = (e) => {
    e.stopPropagation();
    const endedMatch = Array.from(e.changedTouches || []).some(
      (t) => t.identifier === activeTouchIdRef.current
    );
    if (endedMatch || e.touches.length === 0) {
      activeTouchIdRef.current = null;
      setTouching(false);
      setKnobPos({ x: 0, y: 0 });
      onStop();
    }
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      role="application"
      aria-label="Movement Virtual Joystick"
      style={{
        width: '116px',
        height: '116px',
        borderRadius: '50%',
        backgroundColor: 'rgba(22, 30, 53, 0.65)',
        backdropFilter: 'blur(8px)',
        border: '2px solid rgba(0, 217, 255, 0.45)',
        boxShadow: '0 0 15px rgba(0, 217, 255, 0.25)',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        touchAction: 'none',
        pointerEvents: 'auto',
        userSelect: 'none'
      }}
    >
      {/* Center Fixed Crosshair */}
      <div
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: 'rgba(255, 255, 255, 0.3)',
          position: 'absolute'
        }}
      />

      {/* Moving Thumb Knob */}
      <div
        style={{
          width: '50px',
          height: '50px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #00D9FF 0%, #168CFF 100%)',
          boxShadow: '0 0 12px rgba(0, 217, 255, 0.6)',
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          transition: touching ? 'none' : 'transform 0.15s ease-out',
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}
