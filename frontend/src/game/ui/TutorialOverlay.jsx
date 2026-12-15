import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  MousePointerClick,
  Eye,
  ArrowUp,
  Zap,
  Sparkles,
  Pause,
  Navigation,
  X
} from 'lucide-react';
import TutorialManager from '../systems/TutorialManager';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';

/**
 * Animated Keycap & Touch Control Visual Demonstration
 * Renders a single visual key or touch gesture per tutorial step (no long paragraphs).
 */
function KeyVisual({ type, isMobile, reducedMotion }) {
  const anim = reducedMotion ? 'none' : undefined;

  const keycapStyle = (highlight = false, wide = false) => ({
    minWidth: wide ? '82px' : '28px',
    height: '28px',
    padding: wide ? '0 10px' : '0 6px',
    borderRadius: '6px',
    background: highlight
      ? 'linear-gradient(135deg, rgba(0, 217, 255, 0.35), rgba(22, 140, 255, 0.35))'
      : 'rgba(15, 23, 42, 0.92)',
    border: highlight ? '1.5px solid #00D9FF' : '1px solid rgba(148, 163, 184, 0.45)',
    boxShadow: highlight ? '0 0 12px rgba(0, 217, 255, 0.45), inset 0 -2px 0 rgba(0,0,0,0.45)' : 'inset 0 -2px 0 rgba(0,0,0,0.5)',
    color: highlight ? '#FFFFFF' : '#E2E8F0',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.72rem',
    fontWeight: 800,
    letterSpacing: '0.04em'
  });

  if (isMobile) {
    switch (type) {
      case 'focus':
        return (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '12px', background: 'rgba(0, 217, 255, 0.14)', border: '1px solid rgba(0, 217, 255, 0.5)', animation: anim || 'tutPulse 1.4s infinite ease-in-out' }}>
            <MousePointerClick size={24} color="#00D9FF" />
          </div>
        );
      case 'wasd':
        return (
          <div style={{ position: 'relative', width: '56px', height: '56px', borderRadius: '50%', border: '2px dashed rgba(0, 217, 255, 0.65)', background: 'rgba(0, 217, 255, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#00D9FF', boxShadow: '0 0 12px #00D9FF', animation: anim || 'tutJoystickSlide 1.8s infinite ease-in-out' }} />
          </div>
        );
      case 'mouse':
        return (
          <div style={{ width: '56px', height: '56px', borderRadius: '12px', background: 'rgba(56, 189, 248, 0.14)', border: '1px solid rgba(56, 189, 248, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ animation: anim || 'tutSwipeX 1.6s infinite ease-in-out' }}>
              <Eye size={24} color="#38BDF8" />
            </div>
          </div>
        );
      case 'space':
        return (
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #168CFF, #0052CC)', border: '2px solid #38BDF8', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: anim || 'tutJumpBob 1.3s infinite ease-in-out' }}>
            <ArrowUp size={24} color="#FFFFFF" />
          </div>
        );
      case 'shift':
        return (
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #00D9FF, #168CFF)', border: '2px solid #E0F2FE', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: anim || 'tutPulse 1.2s infinite ease-in-out' }}>
            <Zap size={24} color="#080B18" />
          </div>
        );
      case 'e':
        return (
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'linear-gradient(135deg, #F5B942, #D48800)', border: '2px solid #FFE082', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#080B18', fontWeight: 900, fontSize: '0.68rem', animation: anim || 'tutPulse 1.2s infinite ease-in-out' }}>
            <Sparkles size={18} />
            <span>ACT</span>
          </div>
        );
      case 'esc':
      default:
        return (
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(22, 30, 53, 0.95)', border: '2px solid #00D9FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Pause size={22} color="#FFFFFF" />
          </div>
        );
    }
  }

  switch (type) {
    case 'focus':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '88px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: 'rgba(0, 217, 255, 0.14)', border: '1px solid rgba(0, 217, 255, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: anim || 'tutPulse 1.4s infinite ease-in-out' }}>
            <MousePointerClick size={22} color="#00D9FF" />
          </div>
          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#00D9FF', letterSpacing: '0.06em' }}>CLICK SCREEN</span>
        </div>
      );
    case 'wasd':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', minWidth: '94px' }}>
          <div style={{ ...keycapStyle(true), animation: anim || 'tutKeyBeat 1.6s infinite' }}>W</div>
          <div style={{ display: 'flex', gap: '3px' }}>
            <div style={keycapStyle(false)}>A</div>
            <div style={keycapStyle(false)}>S</div>
            <div style={keycapStyle(false)}>D</div>
          </div>
        </div>
      );
    case 'mouse':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '94px' }}>
          <div style={{ width: '48px', height: '42px', borderRadius: '10px', background: 'rgba(56, 189, 248, 0.12)', border: '1px solid rgba(56, 189, 248, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', animation: anim || 'tutSwipeX 1.6s infinite ease-in-out' }}>
              <Eye size={18} color="#38BDF8" />
            </div>
          </div>
          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#38BDF8', letterSpacing: '0.06em' }}>← MOUSE →</span>
        </div>
      );
    case 'space':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '94px' }}>
          <ArrowUp size={15} color="#00D9FF" style={{ animation: anim || 'tutJumpBob 1.2s infinite ease-in-out' }} />
          <div style={{ ...keycapStyle(true, true), animation: anim || 'tutKeyBeat 1.2s infinite' }}>SPACE</div>
        </div>
      );
    case 'shift':
      return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: '94px', justifyContent: 'center' }}>
          <div style={{ ...keycapStyle(true), padding: '0 8px', animation: anim || 'tutKeyBeat 1.4s infinite' }}>SHIFT</div>
          <span style={{ color: '#94A3B8', fontWeight: 800, fontSize: '0.75rem' }}>+</span>
          <div style={keycapStyle(true)}>W</div>
        </div>
      );
    case 'e':
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '88px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #F5B942, #D97706)',
              border: '2px solid #FDE68A',
              color: '#080B18',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              fontWeight: 900,
              boxShadow: '0 0 14px rgba(245, 185, 66, 0.55)',
              animation: anim || 'tutKeyBeat 1.2s infinite'
            }}
          >
            E
          </div>
          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#F5B942', letterSpacing: '0.06em' }}>INTERACT</span>
        </div>
      );
    case 'esc':
    default:
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', minWidth: '88px' }}>
          <div style={{ ...keycapStyle(true), padding: '0 10px', animation: anim || 'tutKeyBeat 1.5s infinite' }}>ESC</div>
          <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#94A3B8', letterSpacing: '0.06em' }}>PAUSE MENU</span>
        </div>
      );
  }
}

export default function TutorialOverlay({ isMobile = false }) {
  const [snap, setSnap] = useState(() => TutorialManager.getSnapshot());
  const [reducedMotion, setReducedMotion] = useState(() => Boolean(GameState.getState()?.settings?.reducedMotion));

  useEffect(() => {
    const unsubTut = TutorialManager.subscribe((next) => setSnap(next));
    const unsubGame = GameState.subscribe((state) => {
      setReducedMotion(Boolean(state.settings?.reducedMotion));
    });
    return () => {
      unsubTut();
      unsubGame();
    };
  }, []);

  if (!snap.active || !snap.step) return null;

  const { step, stepIndex, totalSteps, distanceToTarget, completedStepBanner, target, transitioning } = snap;
  const title = isMobile ? step.mobileTitle : step.desktopTitle;
  const hint = isMobile ? step.mobileHint : step.desktopHint;

  return (
    <>
      <style>{`
        @keyframes tutPulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 1; }
        }
        @keyframes tutKeyBeat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        @keyframes tutJumpBob {
          0%, 100% { transform: translateY(2px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes tutSwipeX {
          0%, 100% { transform: translateX(-7px); }
          50% { transform: translateX(7px); }
        }
        @keyframes tutJoystickSlide {
          0%, 100% { transform: translate(0px, 0px); }
          33% { transform: translate(0px, -11px); }
          66% { transform: translate(9px, -6px); }
        }
      `}</style>

      {/* Main Compact Top-Center Tutorial Guide Card */}
      <div
        style={{
          position: 'fixed',
          top: isMobile ? '7.75rem' : '4.2rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 120,
          width: isMobile ? 'min(94vw, 370px)' : 'min(90vw, 460px)',
          pointerEvents: 'none'
        }}
      >
        <div
          className="glass-panel"
          style={{
            padding: isMobile ? '0.65rem 0.85rem' : '0.8rem 1.05rem',
            borderRadius: '12px',
            background: completedStepBanner
              ? 'rgba(6, 78, 59, 0.94)'
              : 'rgba(8, 12, 28, 0.92)',
            border: completedStepBanner
              ? '1.5px solid #10B981'
              : step.id === 'interact'
              ? '1.5px solid rgba(192, 132, 252, 0.7)'
              : '1.5px solid rgba(0, 217, 255, 0.55)',
            boxShadow: completedStepBanner
              ? '0 0 24px rgba(16, 185, 129, 0.45)'
              : '0 8px 32px rgba(0, 0, 0, 0.65), 0 0 18px rgba(0, 217, 255, 0.18)',
            transition: 'all 0.25s ease'
          }}
        >
          {/* Top Header Row: Step Counter + Progress Dots + Skip Button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: completedStepBanner ? '#34D399' : '#00D9FF'
                }}
              >
                GUIDE {stepIndex + 1} / {totalSteps}
              </span>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                {Array.from({ length: totalSteps }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: idx === stepIndex ? '14px' : '5px',
                      height: '5px',
                      borderRadius: '999px',
                      background:
                        idx < stepIndex || (idx === stepIndex && completedStepBanner)
                          ? '#10B981'
                          : idx === stepIndex
                          ? '#00D9FF'
                          : 'rgba(255, 255, 255, 0.18)',
                      transition: 'all 0.25s ease'
                    }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                AudioSystem.playUIClick?.();
                TutorialManager.finishTutorial(true);
              }}
              style={{
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                color: '#94A3B8',
                fontSize: '0.65rem',
                fontWeight: 700,
                padding: '0.18rem 0.5rem',
                borderRadius: '999px',
                cursor: 'pointer'
              }}
              title="Skip beginner tutorial"
            >
              <span>Skip</span>
              <X size={11} />
            </button>
          </div>

          {/* Step Body */}
          {completedStepBanner ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.35rem 0' }}>
              <CheckCircle2 size={26} color="#34D399" />
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#FFFFFF' }}>
                  {completedStepBanner}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#A7F3D0' }}>
                  {stepIndex + 1 >= totalSteps ? 'Adventure awaits — launching free exploration...' : 'Advancing to next control...'}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <KeyVisual type={step.keyVisual} isMobile={isMobile} reducedMotion={reducedMotion} />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '2px' }}>
                  {title}
                </div>
                <div style={{ fontSize: '0.76rem', color: '#CBD5E1', lineHeight: 1.35 }}>
                  {hint}
                </div>

                {/* Live 3D Waypoint Indicator */}
                {target && (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      marginTop: '0.4rem',
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      background: 'rgba(0, 217, 255, 0.1)',
                      border: `1px solid ${target.color || 'rgba(0, 217, 255, 0.4)'}`,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: '#FFFFFF'
                    }}
                  >
                    <Navigation size={11} color={target.color || '#00D9FF'} />
                    <span>{target.label}</span>
                    {typeof distanceToTarget === 'number' && (
                      <span style={{ color: target.color || '#00D9FF' }}>
                        • {distanceToTarget.toFixed(1)}m
                      </span>
                    )}
                  </div>
                )}

                {/* Quick Finish Action on Final Step */}
                {step.id === 'pause' && (
                  <div style={{ marginTop: '0.4rem' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        TutorialManager.completeCurrentStep('Tutorial Complete!');
                      }}
                      style={{
                        pointerEvents: 'auto',
                        background: 'rgba(16, 185, 129, 0.18)',
                        border: '1px solid rgba(16, 185, 129, 0.5)',
                        color: '#34D399',
                        padding: '0.22rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Got it — Finish Guide ✓
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Touch Spatial Guidance Callouts (non-blocking) */}
      {isMobile && !transitioning && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 115 }}>
          {step.mobileHighlight === 'move' && (
            <div
              style={{
                position: 'absolute',
                left: '20px',
                bottom: '156px',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(0, 217, 255, 0.2)',
                border: '1.5px solid #00D9FF',
                color: '#FFFFFF',
                fontSize: '0.68rem',
                fontWeight: 800,
                boxShadow: '0 0 14px rgba(0, 217, 255, 0.45)'
              }}
            >
              ↓ Drag Joystick
            </div>
          )}

          {step.mobileHighlight === 'camera' && (
            <div
              style={{
                position: 'absolute',
                right: '1.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                padding: '0.45rem 0.85rem',
                borderRadius: '999px',
                background: 'rgba(56, 189, 248, 0.2)',
                border: '1.5px dashed #38BDF8',
                color: '#E0F2FE',
                fontSize: '0.72rem',
                fontWeight: 800
              }}
            >
              ← Swipe Here to Look →
            </div>
          )}

          {step.mobileHighlight === 'jump' && (
            <div
              style={{
                position: 'absolute',
                right: '6.2rem',
                bottom: '34px',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(22, 140, 255, 0.25)',
                border: '1.5px solid #38BDF8',
                color: '#FFFFFF',
                fontSize: '0.7rem',
                fontWeight: 800
              }}
            >
              Tap Jump →
            </div>
          )}

          {step.mobileHighlight === 'sprint' && (
            <div
              style={{
                position: 'absolute',
                right: '6.2rem',
                bottom: '84px',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(0, 217, 255, 0.22)',
                border: '1.5px solid #00D9FF',
                color: '#FFFFFF',
                fontSize: '0.7rem',
                fontWeight: 800
              }}
            >
              Tap Sprint →
            </div>
          )}

          {step.mobileHighlight === 'interact' && (
            <div
              style={{
                position: 'absolute',
                right: '5.5rem',
                bottom: '108px',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(245, 185, 66, 0.25)',
                border: '1.5px solid #F5B942',
                color: '#FEF3C7',
                fontSize: '0.7rem',
                fontWeight: 800
              }}
            >
              Tap ACT →
            </div>
          )}

          {step.mobileHighlight === 'pause' && (
            <div
              style={{
                position: 'absolute',
                right: '0.85rem',
                top: '3.6rem',
                padding: '0.3rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(0, 217, 255, 0.22)',
                border: '1.5px solid #00D9FF',
                color: '#FFFFFF',
                fontSize: '0.7rem',
                fontWeight: 800
              }}
            >
              ↑ Pause & Help
            </div>
          )}
        </div>
      )}
    </>
  );
}
