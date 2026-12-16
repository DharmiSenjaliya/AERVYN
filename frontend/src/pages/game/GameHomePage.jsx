import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Globe,
  Sliders,
  Gamepad2,
  Volume2,
  VolumeX,
  User,
  Compass
} from 'lucide-react';
import TitleBackdrop3D from '../../game/scenes/TitleBackdrop3D';
import Modal from '../../components/common/Modal';
import GameSettings from '../../game/ui/GameSettings';
import ControlsModal from '../../game/ui/ControlsModal';
import WorldSelectModal from '../../game/ui/WorldSelectModal';
import GameState from '../../game/engine/GameState';
import AudioSystem from '../../game/systems/AudioSystem';
import SaveSystem from '../../game/systems/SaveSystem';
import { useAudio } from '../../context/AudioContext';
import { useAuth } from '../../context/AuthContext';
import { APP_VERSION } from '../../config/appConfig';

function hasExistingLocalSave() {
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('aervyn_game_save_slot_')) {
        return true;
      }
    }
  } catch {
    // ignore storage access issues
  }
  return false;
}

/**
 * Primary Entry Screen (/)
 * Fullscreen AAA Game Title Screen showcasing official AERVYN key art,
 * live WebGL particle atmosphere, clean bottom action bar, and safe corner utilities.
 */
export default function GameHomePage() {
  const navigate = useNavigate();
  const { muted, toggleMute, playClick, playPortal } = useAudio();
  const { user, isAuthenticated } = useAuth();
  const [modalOpen, setModalOpen] = useState(null); // 'worlds' | 'controls' | 'settings'

  const canContinue = useMemo(() => isAuthenticated || hasExistingLocalSave(), [isAuthenticated]);

  const handlePlayNewGame = () => {
    playPortal();
    playClick();
    AudioSystem.playPortalActivate();
    GameState.reset();
    GameState.setScene('playing');
    navigate('/play');
  };

  const handleContinueGame = async () => {
    playClick();
    AudioSystem.playInteract();
    await SaveSystem.loadProgress();
    GameState.setScene('playing');
    navigate('/play');
  };

  const handleSelectWorld = (worldId) => {
    playPortal();
    AudioSystem.playPortalActivate();
    GameState.setWorld(worldId);
    GameState.setScene('playing');
    setModalOpen(null);
    navigate('/play');
  };

  const primaryCtaStyle = (highlight = false) => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.6rem',
    minWidth: '176px',
    padding: '0.82rem 1.75rem',
    borderRadius: '6px',
    border: highlight
      ? '1px solid rgba(245, 185, 66, 0.85)'
      : '1px solid rgba(0, 217, 255, 0.72)',
    background: highlight
      ? 'linear-gradient(135deg, rgba(245, 185, 66, 0.28) 0%, rgba(180, 83, 9, 0.36) 100%)'
      : 'linear-gradient(135deg, rgba(0, 217, 255, 0.24) 0%, rgba(14, 116, 144, 0.34) 100%)',
    backdropFilter: 'blur(12px)',
    color: '#FFFFFF',
    fontSize: '0.92rem',
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    boxShadow: highlight
      ? '0 0 26px rgba(245, 185, 66, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.18)'
      : '0 0 26px rgba(0, 217, 255, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
    transition: 'transform 0.16s ease, box-shadow 0.16s ease'
  });

  const secondaryPillStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    padding: '0.5rem 0.95rem',
    borderRadius: '999px',
    border: '1px solid rgba(148, 163, 184, 0.26)',
    background: 'rgba(8, 12, 26, 0.68)',
    backdropFilter: 'blur(10px)',
    color: '#E2E8F0',
    fontSize: '0.76rem',
    fontWeight: 700,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    cursor: 'pointer',
    transition: 'border-color 0.16s ease, color 0.16s ease'
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        userSelect: 'none'
      }}
    >
      {/* Full-Bleed Official AERVYN Key Art + Live WebGL Particles */}
      <TitleBackdrop3D />

      {/* Top Overlay Bar (Safely inset inside 100% viewport — zero edge clipping) */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'max(0.85rem, env(safe-area-inset-top)) max(1.1rem, env(safe-area-inset-right)) 0.5rem max(1.1rem, env(safe-area-inset-left))',
          boxSizing: 'border-box',
          pointerEvents: 'none'
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 0.75rem',
            borderRadius: '999px',
            background: 'rgba(6, 10, 22, 0.65)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(0, 217, 255, 0.24)',
            fontSize: '0.68rem',
            fontWeight: 700,
            letterSpacing: '0.14em',
            color: '#7DD3FC',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap'
          }}
        >
          <span>CHAPTERS I–IV</span>
        </div>

        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            flexShrink: 0
          }}
        >
          <button
            type="button"
            onClick={() => {
              toggleMute();
              playClick();
            }}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(6, 10, 22, 0.74)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(0, 217, 255, 0.34)',
              color: muted ? '#94A3B8' : '#00D9FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          {isAuthenticated ? (
            <Link
              to="/player/dashboard"
              onClick={playClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.44rem 0.85rem',
                borderRadius: '999px',
                background: 'rgba(6, 10, 22, 0.74)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(0, 217, 255, 0.32)',
                color: '#E2E8F0',
                fontSize: '0.76rem',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <Compass size={14} color="#00D9FF" />
              <span>{user?.username || 'Portal'}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              onClick={playClick}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.44rem 0.9rem',
                borderRadius: '999px',
                background: 'rgba(6, 10, 22, 0.74)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                color: '#E2E8F0',
                fontSize: '0.76rem',
                fontWeight: 700,
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <User size={14} />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </header>

      {/* Bottom-Anchored AAA Game Command Bar (keeps Hero, Portal & Logo unobstructed) */}
      <main
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '0.6rem',
          padding: '0 1rem max(1rem, env(safe-area-inset-bottom)) 1rem',
          boxSizing: 'border-box',
          pointerEvents: 'none'
        }}
      >
        {/* Primary Play Actions */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem'
          }}
        >
          {canContinue && (
            <button
              type="button"
              onClick={handleContinueGame}
              style={primaryCtaStyle(true)}
            >
              <RotateCcw size={16} color="#F5B942" />
              <span>Continue Journey</span>
            </button>
          )}

          <button
            type="button"
            onClick={handlePlayNewGame}
            style={primaryCtaStyle(!canContinue)}
          >
            <Play size={16} color="#00D9FF" fill="#00D9FF" />
            <span>{canContinue ? 'New Game' : 'Play Game'}</span>
          </button>
        </div>

        {/* Secondary Sleek Menu Strip */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem'
          }}
        >
          <button
            type="button"
            onClick={() => {
              playClick();
              setModalOpen('worlds');
            }}
            style={secondaryPillStyle}
          >
            <Globe size={14} color="#38BDF8" />
            <span>Select Chapter</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setModalOpen('controls');
            }}
            style={secondaryPillStyle}
          >
            <Gamepad2 size={14} color="#CBD5E1" />
            <span>Controls</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setModalOpen('settings');
            }}
            style={secondaryPillStyle}
          >
            <Sliders size={14} color="#CBD5E1" />
            <span>Settings</span>
          </button>
        </div>

        {/* Minimal Game Footer Strip */}
        <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem',
            fontSize: '0.68rem',
            letterSpacing: '0.08em',
            color: 'rgba(148, 163, 184, 0.72)'
          }}
        >
          <Link to="/trailer" style={{ color: 'inherit', textDecoration: 'none' }}>
            TRAILER
          </Link>
          <span>•</span>
          <Link to="/admin/login" style={{ color: 'inherit', textDecoration: 'none' }}>
            ADMIN
          </Link>
          <span>•</span>
          <span>v{APP_VERSION}</span>
        </div>
      </main>

      {/* Modals */}
      <WorldSelectModal
        isOpen={modalOpen === 'worlds'}
        onClose={() => setModalOpen(null)}
        onSelectWorld={handleSelectWorld}
      />

      <ControlsModal
        isOpen={modalOpen === 'controls'}
        onClose={() => setModalOpen(null)}
      />

      <Modal
        isOpen={modalOpen === 'settings'}
        onClose={() => setModalOpen(null)}
        title="Settings"
        maxWidth="460px"
      >
        <GameSettings onClose={() => setModalOpen(null)} />
      </Modal>
    </div>
  );
}
