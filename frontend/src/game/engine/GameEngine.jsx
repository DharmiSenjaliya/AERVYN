import React, { useState, useEffect, Suspense, lazy } from 'react';
import GameState from './GameState';
import DesktopControls from '../controls/DesktopControls';
import GameControls from '../controls/GameControls';
import Modal from '../../components/common/Modal';
import GameSettings from '../ui/GameSettings';
import '../styles/GameOverlay.css';
const LostKingdomScene = lazy(() => import('../scenes/LostKingdomScene'));
const BrokenPresentScene = lazy(() => import('../scenes/BrokenPresentScene'));
const FracturedFutureScene = lazy(() => import('../scenes/FracturedFutureScene'));
const LastTimelineScene = lazy(() => import('../scenes/LastTimelineScene'));
const TimelessCityScenePlaceholder = lazy(() => import('../scenes/TimelessCityScenePlaceholder'));
import MainMenuScene from '../scenes/MainMenuScene';
import GameHUD from '../ui/GameHUD';
import PauseMenu from '../ui/PauseMenu';
import VictoryScreen from '../ui/VictoryScreen';
import GameOverScreen from '../ui/GameOverScreen';
import IntroCinematic from '../ui/IntroCinematic';
import DialogueOverlay from '../ui/DialogueOverlay';
import CutsceneOverlay from '../ui/CutsceneOverlay';
import StoryJournalModal from '../ui/StoryJournalModal';
import FinalDecisionModal from '../ui/FinalDecisionModal';
import CampaignEndingScreen from '../ui/CampaignEndingScreen';
import SideMissionTracker from '../ui/SideMissionTracker';
import CollectibleTrackerModal from '../ui/CollectibleTrackerModal';
import WorldCompletionModal from '../ui/WorldCompletionModal';
import ReplayMenuModal from '../ui/ReplayMenuModal';
import NewGamePlusModal from '../ui/NewGamePlusModal';
import TemporalScreenEffects from '../vfx/TemporalScreenEffects';
import NotificationSystem from '../ui/NotificationSystem';
import AudioSystem from '../systems/AudioSystem';
import AudioEventManager from '../audio/AudioEventManager';
import AudioSettings from '../audio/AudioSettings';
import SaveSystem from '../systems/SaveSystem';
import StoryManager from '../story/StoryManager';
import SideMissionManager from '../systems/SideMissionManager';
import TutorialManager from '../systems/TutorialManager';
import TutorialOverlay from '../ui/TutorialOverlay';
import GameErrorBoundary from './GameErrorBoundary';
import GameDebugOverlay from '../debug/GameDebugOverlay';

/**
 * AERVYN 3D Game Engine - Multi-World Scene & State Orchestrator
 * Seamlessly loads World 1 (The Lost Kingdom) or World 2 (The Broken Present)
 * with dedicated environments, missions, hazards, and state persistence.
 */
export default function GameEngine() {
  const [currentScene, setCurrentScene] = useState(GameState.getState().currentScene);
  const [worldId, setWorldId] = useState(GameState.getState().worldId);
  const [damageFlash, setDamageFlash] = useState(false);
  const [mobileInput, setMobileInput] = useState({ x: 0, y: 0, jump: false, sprint: false });
  const [isMobile, setIsMobile] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [showFinalDecision, setShowFinalDecision] = useState(false);
  const [showStoryJournal, setShowStoryJournal] = useState(false);
  const [showCollectibleTracker, setShowCollectibleTracker] = useState(false);
  const [showWorldCompletion, setShowWorldCompletion] = useState(false);
  const [showReplayMenu, setShowReplayMenu] = useState(false);
  const [showNGPlusModal, setShowNGPlusModal] = useState(false);
  const [showInGameSettings, setShowInGameSettings] = useState(false);
  const [campaignEndingActive, setCampaignEndingActive] = useState(false);
  const campaignEndingRef = React.useRef(false);
  const resumeAfterSettingsRef = React.useRef(false);

  useEffect(() => {
    campaignEndingRef.current = campaignEndingActive;
  }, [campaignEndingActive]);

  useEffect(() => {
    const anyModalOpen =
      showIntro ||
      showFinalDecision ||
      showStoryJournal ||
      showCollectibleTracker ||
      showWorldCompletion ||
      showReplayMenu ||
      showNGPlusModal ||
      showInGameSettings ||
      campaignEndingActive;
    DesktopControls.setInputBlocked(anyModalOpen || currentScene !== 'playing', anyModalOpen);

    if (currentScene === 'playing' && !showIntro && worldId === 'world_1') {
      TutorialManager.startIfEligible();
    }
    if (anyModalOpen) {
      DesktopControls.exitPointerLock();
    }
    if (currentScene === 'paused') {
      TutorialManager.trackSceneChange('paused');
      DesktopControls.exitPointerLock();
      AudioSystem.stopMusic(0.2);
      AudioSystem.stopAmbience(0.2);
    } else if (currentScene === 'playing' && !showIntro) {
      AudioEventManager.syncMusicAndAmbienceFromState(GameState.getState());
    } else {
      DesktopControls.exitPointerLock();
    }
  }, [
    currentScene,
    showIntro,
    worldId,
    showFinalDecision,
    showStoryJournal,
    showCollectibleTracker,
    showWorldCompletion,
    showReplayMenu,
    showNGPlusModal,
    showInGameSettings,
    campaignEndingActive
  ]);

  useEffect(() => {
    // 0. Initialize Managers & Audio Event Bridge
    StoryManager.init();
    SideMissionManager.init();
    AudioSettings.applyToMixer();
    AudioEventManager.init();

    // 1. Detect touch device / viewport width
    const checkMobile = () => {
      const touchAvailable = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsMobile(touchAvailable || window.innerWidth <= 840);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    // 2. Initialize desktop keyboard/mouse listeners
    DesktopControls.init();

    // 3. Campaign & Replayability Events Listeners
    const handleOpenDecision = () => setShowFinalDecision(true);
    const handleToggleJournal = () => setShowStoryJournal((prev) => !prev);
    const handleOpenCollectibles = () => setShowCollectibleTracker(true);
    const handleOpenWorldCompletion = () => setShowWorldCompletion(true);
    const handleOpenReplay = () => setShowReplayMenu(true);
    const handleOpenNGPlus = () => setShowNGPlusModal(true);

    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if ((e.key === 'j' || e.key === 'J') && !e.ctrlKey && !e.metaKey) {
        // During 'playing', DesktopControls already dispatches 'aervyn:toggle-journal' to avoid double-toggle cancellation
        if (GameState.getState().currentScene !== 'playing') {
          setShowStoryJournal((prev) => !prev);
        }
      }
      if (e.key === 'Escape') {
        setShowStoryJournal(false);
        setShowCollectibleTracker(false);
        setShowWorldCompletion(false);
        setShowReplayMenu(false);
      }
      if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) {
        setShowCollectibleTracker((prev) => !prev);
      }
      if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey) {
        setShowWorldCompletion((prev) => !prev);
      }
      if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey) {
        const scene = GameState.getState().currentScene;
        if (scene === 'paused' || scene === 'menu') {
          setShowReplayMenu((prev) => !prev);
        }
      }
    };

    window.addEventListener('OPEN_FINAL_DECISION_MODAL', handleOpenDecision);
    window.addEventListener('aervyn:toggle-journal', handleToggleJournal);
    window.addEventListener('aervyn:open-collectibles', handleOpenCollectibles);
    window.addEventListener('aervyn:open-world-completion', handleOpenWorldCompletion);
    window.addEventListener('aervyn:open-replay', handleOpenReplay);
    window.addEventListener('aervyn:open-ng-plus', handleOpenNGPlus);
    window.addEventListener('keydown', handleKeyDown);

    // 4. Subscribe to GameState changes
    const unsub = GameState.subscribe((state) => {
      setCurrentScene(state.currentScene);
      setWorldId(state.worldId);
      setDamageFlash(state.damageFlash);
      if (state.campaignCompleted && state.endingSelected && !campaignEndingRef.current) {
        campaignEndingRef.current = true;
        setCampaignEndingActive(true);
      }
    });

    // 5. Start automatic telemetry save system (every 25 seconds)
    SaveSystem.startAutoSave(25000);

    // 6. Long-session stability: WebGL context-loss guard + browser backgrounding safety
    const handleContextLost = (ev) => {
      ev.preventDefault();
      if (GameState.getState().currentScene === 'playing') {
        GameState.setScene('paused');
      }
      window.dispatchEvent(
        new CustomEvent('aervyn:notify', {
          detail: {
            type: 'warning',
            title: 'GRAPHICS CONTEXT SUSPENDED',
            message: 'Paused safely while GPU context resets. Click Resume when ready.',
            duration: 5000
          }
        })
      );
    };

    const handleVisibilityPause = () => {
      if (document.hidden && GameState.getState().currentScene === 'playing') {
        AudioSystem.stopMusic(0.2);
      } else if (!document.hidden && GameState.getState().currentScene === 'playing') {
        AudioSystem.setMusicState('EXPLORATION');
      }
    };

    window.addEventListener('webglcontextlost', handleContextLost, true);
    document.addEventListener('visibilitychange', handleVisibilityPause);

    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('OPEN_FINAL_DECISION_MODAL', handleOpenDecision);
      window.removeEventListener('aervyn:toggle-journal', handleToggleJournal);
      window.removeEventListener('aervyn:open-collectibles', handleOpenCollectibles);
      window.removeEventListener('aervyn:open-world-completion', handleOpenWorldCompletion);
      window.removeEventListener('aervyn:open-replay', handleOpenReplay);
      window.removeEventListener('aervyn:open-ng-plus', handleOpenNGPlus);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('webglcontextlost', handleContextLost, true);
      document.removeEventListener('visibilitychange', handleVisibilityPause);
      DesktopControls.destroy();
      SaveSystem.stopAutoSave();
      AudioEventManager.destroy();
      AudioSystem.stopMusic(0.3);
      AudioSystem.stopAmbience(0.3);
      unsub();
    };
  }, []);

  // Handle Mobile Controls Callbacks
  const handleMobileMove = (vec) => {
    setMobileInput((prev) => ({ ...prev, x: vec.x, y: vec.y }));
  };

  const handleMobileStop = () => {
    setMobileInput((prev) => ({ ...prev, x: 0, y: 0 }));
  };

  const handleMobileJump = () => {
    setMobileInput((prev) => ({ ...prev, jump: true }));
    setTimeout(() => {
      setMobileInput((prev) => ({ ...prev, jump: false }));
    }, 150);
  };

  const handleMobileSprintToggle = () => {
    setMobileInput((prev) => ({ ...prev, sprint: !prev.sprint }));
  };

  const startNewGameWithCinematic = () => {
    setShowIntro(true);
    GameState.setScene('playing');
  };

  return (
    <div
      className="aervyn-game-root"
      onMouseDown={(e) => {
        if (currentScene === 'playing' && !showIntro && !e.target.closest('button')) {
          TutorialManager.recordFocusActivated();
        }
      }}
      onTouchStart={(e) => {
        if (currentScene === 'playing' && !showIntro && !e.target.closest('button')) {
          TutorialManager.recordFocusActivated();
        }
      }}
    >
      {/* Red Edge Damage Flash Indicator when player takes damage from hazards */}
      {damageFlash && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 999,
            boxShadow: 'inset 0 0 60px rgba(239, 68, 68, 0.85)',
            border: '3px solid rgba(239, 68, 68, 0.6)'
          }}
        />
      )}

      {/* 1. SCENE: Main Menu */}
      {currentScene === 'menu' && (
        <MainMenuScene
          onStartGame={startNewGameWithCinematic}
          onContinueGame={() => {
            setShowIntro(false);
            GameState.setScene('playing');
          }}
        />
      )}

      {/* 2. SCENE: Active Gameplay (World 1 or World 2) */}
      {(currentScene === 'playing' || currentScene === 'paused' || currentScene === 'victory' || currentScene === 'gameover') && (
        <>
          {/* Active World 3D Canvas Scene Wrapped in Production-Safe Error Recovery Boundary */}
          <GameErrorBoundary
            scope={`GameEngine:${worldId}`}
            onRecover={() => GameState.setScene('playing')}
          >
            <Suspense fallback={null}>
              {worldId === 'timeless_city' ? (
                <TimelessCityScenePlaceholder onExit={() => GameState.setScene('menu')} />
              ) : worldId === 'world_final' ? (
                <LastTimelineScene mobileInput={mobileInput} />
              ) : worldId === 'world_3' ? (
                <FracturedFutureScene mobileInput={mobileInput} />
              ) : worldId === 'world_2' ? (
                <BrokenPresentScene mobileInput={mobileInput} />
              ) : (
                <LostKingdomScene mobileInput={mobileInput} />
              )}
            </Suspense>
          </GameErrorBoundary>

          {/* Cinematic Introduction Cutscene Overlay (when starting New Game) */}
          {showIntro && currentScene === 'playing' && (
            <IntroCinematic
              worldId={worldId}
              onComplete={() => setShowIntro(false)}
            />
          )}

          {/* Interactive Dialogue System Overlay */}
          <DialogueOverlay />

          {/* Cinematic Cutscene Overlay */}
          <CutsceneOverlay />

          {/* Temporal Screen Post-VFX (Chronostasis, Rewind, Echo) */}
          <TemporalScreenEffects />

          {/* Story Journal Modal [J] */}
          <StoryJournalModal
            isOpen={showStoryJournal}
            onClose={() => {
              DesktopControls.setInputBlocked(GameState.getState().currentScene !== 'playing', false);
              setShowStoryJournal(false);
            }}
          />

          {/* Final Decision Modal at Zero Horizon */}
          <FinalDecisionModal
            isOpen={showFinalDecision}
            onClose={() => setShowFinalDecision(false)}
            onCompleteEnding={() => {
              setCampaignEndingActive(true);
            }}
          />

          {/* Campaign Grand Finale & Ending Screen */}
          {campaignEndingActive && (
            <CampaignEndingScreen
              endingKey={GameState.getState().endingSelected || 'ending_a'}
              onReplay={(targetWorld) => {
                setCampaignEndingActive(false);
                if (targetWorld) {
                  GameState.setWorld(targetWorld);
                }
                GameState.setScene('menu');
              }}
            />
          )}

          {/* Real-Time Gameplay HUD (hidden during intro) */}
          {!showIntro && (
            <>
              <GameHUD
                onPause={() => GameState.setScene('paused')}
                onOpenSettings={() => {
                  resumeAfterSettingsRef.current = currentScene === 'playing';
                  if (currentScene === 'playing') {
                    GameState.setScene('paused');
                  }
                  setShowInGameSettings(true);
                }}
                isMobile={isMobile}
              />
              {currentScene === 'playing' && <TutorialOverlay isMobile={isMobile} />}
              <SideMissionTracker isMobile={isMobile} />
            </>
          )}

          {/* Mobile On-Screen Touch Controls (shown on touch/mobile displays) */}
          <GameControls
            isMobile={isMobile}
            isPlaying={currentScene === 'playing' && !showIntro}
            mobileInput={mobileInput}
            onMobileMove={handleMobileMove}
            onMobileStop={handleMobileStop}
            onJump={handleMobileJump}
            onSprintToggle={handleMobileSprintToggle}
          />

          {/* Pause Menu Modal Overlay (hidden while in-game settings modal is open directly from HUD) */}
          {currentScene === 'paused' && !showInGameSettings && (
            <PauseMenu
              onResume={() => GameState.setScene('playing')}
              onExitToMenu={() => {
                setShowIntro(false);
                AudioSystem.setMusicState('EXPLORATION');
                GameState.setScene('menu');
              }}
            />
          )}

          {/* Direct HUD Settings Modal */}
          <Modal
            isOpen={showInGameSettings}
            onClose={() => {
              setShowInGameSettings(false);
              if (resumeAfterSettingsRef.current) {
                resumeAfterSettingsRef.current = false;
                GameState.setScene('playing');
              }
            }}
            title="GAME SETTINGS"
            size="lg"
          >
            <GameSettings
              onClose={() => {
                setShowInGameSettings(false);
                if (resumeAfterSettingsRef.current) {
                  resumeAfterSettingsRef.current = false;
                  GameState.setScene('playing');
                }
              }}
            />
          </Modal>

          {/* Victory Modal Overlay */}
          {currentScene === 'victory' && (
            <VictoryScreen
              worldId={worldId}
              onFreeRoam={() => GameState.setScene('playing')}
            />
          )}

          {/* Game Over Modal Overlay */}
          {currentScene === 'gameover' && (
            <GameOverScreen
              onRestart={() => {
                const cp = GameState.getState().checkpoint;
                AudioSystem.setMusicState('EXPLORATION');
                GameState.setState({
                  currentScene: 'playing',
                  player: {
                    ...GameState.getState().player,
                    position: [...cp.position],
                    health: 100,
                    stamina: 100,
                    chronoEnergy: 100
                  }
                });
                window.dispatchEvent(new CustomEvent('aervyn:respawn-player'));
              }}
              onExit={() => {
                setShowIntro(false);
                AudioSystem.setMusicState('EXPLORATION');
                GameState.setScene('menu');
              }}
            />
          )}
        </>
      )}

      {/* Collectible & Codex Tracker Modal [C] */}
      <CollectibleTrackerModal
        isOpen={showCollectibleTracker}
        onClose={() => setShowCollectibleTracker(false)}
      />

      {/* World Mastery & Completion Modal [M] */}
      <WorldCompletionModal
        isOpen={showWorldCompletion}
        onClose={() => setShowWorldCompletion(false)}
      />

      {/* Replay Protocols & Boss Trials Modal [R] */}
      <ReplayMenuModal
        isOpen={showReplayMenu}
        onClose={() => setShowReplayMenu(false)}
      />

      {/* New Game+ Initiation Modal */}
      <NewGamePlusModal
        isOpen={showNGPlusModal}
        onClose={() => setShowNGPlusModal(false)}
        onStarted={() => {
          setShowNGPlusModal(false);
          GameState.setScene('playing');
        }}
      />

      {/* Global In-Game HUD Notifications */}
      <NotificationSystem />

      {/* Development-Only Performance, Physics & Graphics Profiler ([F3] / [F4]) */}
      {import.meta.env.DEV && <GameDebugOverlay />}
    </div>
  );
}
