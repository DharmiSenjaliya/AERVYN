import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Captions,
  Film,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import LostKingdom from '../worlds/lost-kingdom/LostKingdom';
import BrokenPresent from '../worlds/broken-present/BrokenPresent';
import FracturedFuture from '../worlds/fractured-future/FracturedFuture';
import LastTimeline from '../worlds/last-timeline/LastTimeline';
import WeatherSystem from '../environment/WeatherSystem';
import LightShaft from '../environment/LightShaft';
import Logo from '../../components/common/Logo';
import AudioSystem from '../systems/AudioSystem';
import { SceneLifecycleController } from '../engine/ScenePerformanceHelper';
import { isWebGLAvailable } from '../engine/GraphicsQualityManager';

/**
 * 3-Cut Trailer Definitions using REAL AERVYN 3D Worlds & Procedural Web Audio
 * Cuts:
 *  - 'main'  : Full 6-Act Cinematic Trailer (~60s)
 *  - 'teaser': High-Energy 25s Teaser Cut
 *  - 'buyer' : Commercial Engine & World Architecture Cut (~42s)
 */
const TRAILER_CUTS = {
  main: {
    id: 'main',
    label: 'Main Cinematic Trailer',
    durationLabel: '01:00',
    acts: [
      {
        id: 'opening',
        world: 'void',
        duration: 9,
        title: 'THE BEGINNING OF TIME',
        subtitle: 'Before history fractured into shards, one catalyst held the continuum in balance.',
        musicCue: 'MYSTERY',
        ambientWorld: 'world_final',
        camStart: [0, 3, 22],
        camEnd: [0, 2.5, 11],
        lookAt: [0, 2, 0],
        showLogoReveal: true,
        bgColor: '#040611'
      },
      {
        id: 'world_1',
        world: 'world_1',
        duration: 11,
        title: 'WORLD 1: THE LOST KINGDOM',
        subtitle: 'Awaken inside ancient sanctuary ruins — decipher the Chrono Keystone and ignite the first portal.',
        musicCue: 'EXPLORATION',
        ambientWorld: 'world_1',
        camStart: [-12, 6, 14],
        camEnd: [8, 4.5, -16],
        lookAt: [0, 2.5, -12],
        bgColor: '#080B18'
      },
      {
        id: 'world_2',
        world: 'world_2',
        duration: 11,
        title: 'WORLD 2: THE BROKEN PRESENT',
        subtitle: 'Traverse shattered highways under electrical storms to restore the abandoned underground Time Core.',
        musicCue: 'COMBAT',
        ambientWorld: 'world_2',
        camStart: [10, 6.5, 16],
        camEnd: [-7, 5, -24],
        lookAt: [0, 3, -22],
        bgColor: '#050814'
      },
      {
        id: 'world_3',
        world: 'world_3',
        duration: 12,
        title: 'WORLD 3: THE FRACTURED FUTURE',
        subtitle: 'Ascend floating celestial islands, outmaneuver the Time Labyrinth, and confront The Chronarch.',
        musicCue: 'BOSS_PHASE_1',
        ambientWorld: 'world_3',
        camStart: [14, 14, 22],
        camEnd: [-12, 12, -18],
        lookAt: [0, 5, -36],
        bgColor: '#060412'
      },
      {
        id: 'world_final',
        world: 'world_final',
        duration: 10,
        title: 'FINAL CHAPTER: THE ZERO HORIZON',
        subtitle: 'At the convergence of all timelines, two paths await: restore linear order — or shatter reality anew.',
        musicCue: 'STORY',
        ambientWorld: 'world_final',
        camStart: [-8, 8, 22],
        camEnd: [6, 5, -14],
        lookAt: [0, 3, -12],
        bgColor: '#04020C'
      },
      {
        id: 'finale_reveal',
        world: 'void',
        duration: 7,
        title: 'AERVYN: ECHOES OF TIME',
        subtitle: 'CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.',
        musicCue: 'VICTORY',
        ambientWorld: 'world_final',
        camStart: [0, 2, 16],
        camEnd: [0, 2, 8],
        lookAt: [0, 2, 0],
        showFinalCard: true,
        bgColor: '#040611'
      }
    ]
  },
  teaser: {
    id: 'teaser',
    label: 'Short Teaser Cut',
    durationLabel: '00:25',
    acts: [
      {
        id: 'opening',
        world: 'void',
        duration: 5,
        title: 'THE CHRONO KEYSTONE AWAKENS',
        subtitle: 'Time does not break quietly.',
        musicCue: 'MYSTERY',
        ambientWorld: 'world_final',
        camStart: [0, 2.5, 18],
        camEnd: [0, 2, 10],
        lookAt: [0, 2, 0],
        showLogoReveal: true,
        bgColor: '#040611'
      },
      {
        id: 'world_1',
        world: 'world_1',
        duration: 4.5,
        title: 'CHANGE THE PAST',
        subtitle: 'World 1: The Lost Kingdom — Real-Time 3D Exploration',
        musicCue: 'EXPLORATION',
        ambientWorld: 'world_1',
        camStart: [-8, 5, 10],
        camEnd: [4, 4, -10],
        lookAt: [0, 2, -10],
        bgColor: '#080B18'
      },
      {
        id: 'world_2',
        world: 'world_2',
        duration: 4.5,
        title: 'SURVIVE THE PRESENT',
        subtitle: 'World 2: The Broken Present — Hazards & Puzzles',
        musicCue: 'COMBAT',
        ambientWorld: 'world_2',
        camStart: [8, 5, 12],
        camEnd: [-4, 4.5, -18],
        lookAt: [0, 2.5, -18],
        bgColor: '#050814'
      },
      {
        id: 'world_3',
        world: 'world_3',
        duration: 5.5,
        title: 'DISCOVER THE FUTURE',
        subtitle: 'World 3: The Fractured Future — Confront The Chronarch',
        musicCue: 'BOSS_PHASE_1',
        ambientWorld: 'world_3',
        camStart: [12, 13, 20],
        camEnd: [-10, 11, -18],
        lookAt: [0, 5, -36],
        bgColor: '#060412'
      },
      {
        id: 'finale_reveal',
        world: 'void',
        duration: 5.5,
        title: 'AERVYN: ECHOES OF TIME',
        subtitle: 'Playable directly in modern WebGL browsers.',
        musicCue: 'VICTORY',
        ambientWorld: 'world_final',
        camStart: [0, 2, 15],
        camEnd: [0, 2, 8],
        lookAt: [0, 2, 0],
        showFinalCard: true,
        bgColor: '#040611'
      }
    ]
  },
  buyer: {
    id: 'buyer',
    label: 'Buyer Presentation Cut',
    durationLabel: '00:40',
    acts: [
      {
        id: 'opening',
        world: 'void',
        duration: 6,
        title: 'TURNKEY 3D WEB GAME ARCHITECTURE',
        subtitle: 'Zero native installs. Procedural Three.js runtime paired with Laravel 12 & MySQL.',
        musicCue: 'MYSTERY',
        ambientWorld: 'world_final',
        camStart: [0, 2.5, 18],
        camEnd: [0, 2.5, 10],
        lookAt: [0, 2, 0],
        showLogoReveal: true,
        bgColor: '#040611'
      },
      {
        id: 'world_1',
        world: 'world_1',
        duration: 8.5,
        title: 'ENVIRONMENT 1: PROCEDURAL CASTLE & WATERFALL',
        subtitle: 'Dynamic sunlight shafts, runic puzzles, NPC dialogue, collectibles, and 10 story steps.',
        musicCue: 'EXPLORATION',
        ambientWorld: 'world_1',
        camStart: [-11, 6, 12],
        camEnd: [7, 5, -14],
        lookAt: [0, 2.5, -10],
        bgColor: '#080B18'
      },
      {
        id: 'world_2',
        world: 'world_2',
        duration: 8.5,
        title: 'ENVIRONMENT 2: CYBER METROPOLIS & LABS',
        subtitle: 'Dynamic rain particles, electrical arc VFX, patrol drones, and multi-stage puzzles.',
        musicCue: 'COMBAT',
        ambientWorld: 'world_2',
        camStart: [9, 6, 14],
        camEnd: [-6, 5, -22],
        lookAt: [0, 3, -20],
        bgColor: '#050814'
      },
      {
        id: 'world_3',
        world: 'world_3',
        duration: 9,
        title: 'ENVIRONMENT 3: FLOATING SPIRE & BOSS ARENA',
        subtitle: 'Multi-phase telegraphed boss AI, temporal labyrinth, and graphics scaling tiers.',
        musicCue: 'BOSS_PHASE_1',
        ambientWorld: 'world_3',
        camStart: [14, 14, 22],
        camEnd: [-12, 12, -18],
        lookAt: [0, 5, -36],
        bgColor: '#060412'
      },
      {
        id: 'finale_reveal',
        world: 'world_final',
        duration: 8,
        title: 'AERVYN: ECHOES OF TIME — FULL SOURCE HANDOVER',
        subtitle: 'White-label ready, 23-module Admin CMS, multi-slot cloud save, and 100% royalty-free rights.',
        musicCue: 'VICTORY',
        ambientWorld: 'world_final',
        camStart: [-6, 6, 18],
        camEnd: [4, 4.5, -12],
        lookAt: [0, 2.5, -10],
        showFinalCard: true,
        bgColor: '#04020C'
      }
    ]
  }
};

/**
 * Temporal Vortex Ring Backdrop for Opening & Final Reveal
 */
function TemporalVortexStage() {
  const outerRingRef = useRef();
  const innerRingRef = useRef();
  const coreRef = useRef();

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.35;
      outerRingRef.current.rotation.x = Math.sin(t * 0.4) * 0.25;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.55;
      innerRingRef.current.rotation.y += delta * 0.3;
    }
    if (coreRef.current) {
      const s = 1 + Math.sin(t * 2.4) * 0.08;
      coreRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group position={[0, 2, 0]}>
      <ambientLight intensity={0.4} color="#60A5FA" />
      <pointLight position={[0, 0, 4]} intensity={2.5} color="#00D9FF" distance={25} />
      <mesh ref={outerRingRef}>
        <torusGeometry args={[4.2, 0.08, 16, 64]} />
        <meshBasicMaterial color="#00D9FF" transparent opacity={0.85} />
      </mesh>
      <mesh ref={innerRingRef}>
        <torusGeometry args={[2.8, 0.06, 16, 48]} />
        <meshBasicMaterial color="#7047FF" transparent opacity={0.85} />
      </mesh>
      <mesh ref={coreRef}>
        <octahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#F5B942" emissive="#F5B942" emissiveIntensity={1.6} wireframe />
      </mesh>
      <WeatherSystem type="dust" intensity={0.7} areaSize={26} height={14} />
    </group>
  );
}

/**
 * Inside-Canvas Trailer Camera Choreographer
 */
function TrailerCameraRig({ act, actProgress, paused }) {
  const { camera } = useThree();
  const startVec = useRef(new THREE.Vector3());
  const endVec = useRef(new THREE.Vector3());
  const targetVec = useRef(new THREE.Vector3());
  const currentPos = useRef(new THREE.Vector3());

  useFrame(() => {
    if (!act) return;
    startVec.current.set(...act.camStart);
    endVec.current.set(...act.camEnd);
    targetVec.current.set(...act.lookAt);

    // Smooth easeInOut interpolation
    const t = Math.min(1, Math.max(0, actProgress));
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    currentPos.current.lerpVectors(startVec.current, endVec.current, eased);
    camera.position.copy(currentPos.current);
    camera.lookAt(targetVec.current);
  });

  return null;
}

/**
 * Real-Time In-Engine 3D Cinematic Trailer Player
 * Renders live Three.js scenes synchronized with Web Audio synthesis, subtitles,
 * 3 selectable edits (Main / Teaser / Buyer), fullscreen, mute, and WebGL fallback.
 */
export default function CinematicTrailerPlayer({
  initialCut = 'main',
  focusWorld = null,
  autoPlay = false,
  cleanStage = false,
  onExploreDemo = null
}) {
  const containerRef = useRef(null);
  const playerDummyRef = useRef({ position: new THREE.Vector3(0, 100, 0) }); // keep encounters/triggers idle during trailer flythrough
  const [cutKey, setCutKey] = useState(initialCut);
  const [hasStarted, setHasStarted] = useState(autoPlay);
  const [isPlaying, setIsPlaying] = useState(autoPlay && !focusWorld);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(!cleanStage);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const webglReady = useMemo(() => isWebGLAvailable(), []);
  const cut = TRAILER_CUTS[cutKey] || TRAILER_CUTS.main;

  const initialElapsedForFocus = useMemo(() => {
    if (!focusWorld) return 0;
    let acc = 0;
    for (const act of cut.acts) {
      if (act.id === focusWorld || act.world === focusWorld) {
        return acc + act.duration * 0.45;
      }
      acc += act.duration;
    }
    return 0;
  }, [focusWorld, cut]);

  const [elapsed, setElapsed] = useState(initialElapsedForFocus);
  const [contextLost, setContextLost] = useState(false);
  const lastAudioActRef = useRef(null);
  const totalDuration = useMemo(
    () => cut.acts.reduce((sum, a) => sum + a.duration, 0),
    [cut]
  );

  // Determine active act + local progress
  const { currentAct, actIndex, actProgress } = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < cut.acts.length; i++) {
      const act = cut.acts[i];
      if (elapsed < acc + act.duration || i === cut.acts.length - 1) {
        const local = Math.min(1, Math.max(0, (elapsed - acc) / act.duration));
        return { currentAct: act, actIndex: i, actProgress: local };
      }
      acc += act.duration;
    }
    return { currentAct: cut.acts[0], actIndex: 0, actProgress: 0 };
  }, [cut, elapsed]);

  // Playback loop
  useEffect(() => {
    if (!hasStarted || !isPlaying) return;

    let rafId;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasStarted, isPlaying, totalDuration]);

  // Audio synchronization per Act transition
  useEffect(() => {
    if (!hasStarted || !isPlaying || isMuted) return;

    const actSignature = `${cutKey}_${currentAct.id}`;
    if (lastAudioActRef.current !== actSignature) {
      lastAudioActRef.current = actSignature;
      try {
        AudioSystem.init?.();
        AudioSystem.setMuted?.(false);
        AudioSystem.setMusicState?.(currentAct.musicCue || 'MYSTERY');
        if (currentAct.ambientWorld) {
          AudioSystem.setWorldAmbience?.(currentAct.ambientWorld);
        }
        if (currentAct.id === 'world_1' || currentAct.id === 'finale_reveal') {
          AudioSystem.playPortalActivate?.();
        } else {
          AudioSystem.playMenuBeep?.();
        }
      } catch {
        // Browser autoplay guard handled gracefully
      }
    }
  }, [hasStarted, isPlaying, isMuted, currentAct, cutKey]);

  // Cleanup audio on unmount
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      try {
        AudioSystem.stopMusic?.();
        AudioSystem.stopAmbient?.();
      } catch {}
    };
  }, []);

  const handleStartOrTogglePlay = () => {
    try {
      AudioSystem.init?.();
      if (!isMuted) AudioSystem.setMuted?.(false);
    } catch {}

    if (!hasStarted) {
      setHasStarted(true);
      setIsPlaying(true);
      setElapsed(0);
      lastAudioActRef.current = null;
      return;
    }

    if (elapsed >= totalDuration - 0.1) {
      setElapsed(0);
      lastAudioActRef.current = null;
      setIsPlaying(true);
      return;
    }

    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        try { AudioSystem.stopMusic?.(); } catch {}
      } else {
        lastAudioActRef.current = null;
      }
      return next;
    });
  };

  const handleReplay = () => {
    lastAudioActRef.current = null;
    setElapsed(0);
    setHasStarted(true);
    setIsPlaying(true);
  };

  const handleSwitchCut = (key) => {
    lastAudioActRef.current = null;
    setCutKey(key);
    setElapsed(0);
    if (hasStarted) {
      setIsPlaying(true);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    try {
      AudioSystem.setMuted?.(nextMuted);
      if (nextMuted) {
        AudioSystem.stopMusic?.();
      } else {
        lastAudioActRef.current = null;
      }
    } catch {}
  };

  const handleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const jumpToAct = (targetIdx) => {
    let sum = 0;
    for (let i = 0; i < targetIdx; i++) {
      sum += cut.acts[i].duration;
    }
    lastAudioActRef.current = null;
    setElapsed(sum);
    setHasStarted(true);
    setIsPlaying(true);
  };

  const formatTime = (sec) => {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const finished = hasStarted && elapsed >= totalDuration - 0.05;

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        borderRadius: isFullscreen ? 0 : '16px',
        overflow: 'hidden',
        border: '1px solid var(--border-cyan)',
        backgroundColor: '#040611',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7), 0 0 35px rgba(0, 217, 255, 0.14)',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Top Version Selector Bar */}
      {!cleanStage && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            padding: '0.75rem 1.15rem',
            background: 'rgba(8, 11, 24, 0.95)',
            borderBottom: '1px solid var(--border-subtle)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Film size={16} color="var(--color-cyan)" />
            <span style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', color: '#FFFFFF', textTransform: 'uppercase' }}>
              Real-Time In-Engine Trailer
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }} role="tablist" aria-label="Trailer Versions">
            {Object.values(TRAILER_CUTS).map((option) => (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={cutKey === option.id}
                onClick={() => handleSwitchCut(option.id)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: cutKey === option.id ? 'rgba(0, 217, 255, 0.18)' : 'rgba(255, 255, 255, 0.04)',
                  color: cutKey === option.id ? '#00D9FF' : 'var(--color-text-secondary)',
                  border: cutKey === option.id ? '1px solid rgba(0, 217, 255, 0.5)' : '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                {option.label} ({option.durationLabel})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main 16:9 Viewport Stage */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: isFullscreen || cleanStage ? undefined : '16 / 9',
          height: cleanStage ? '100vh' : undefined,
          minHeight: isFullscreen || cleanStage ? 'calc(100vh - 120px)' : '320px',
          maxHeight: isFullscreen || cleanStage ? '100vh' : '580px',
          backgroundColor: currentAct.bgColor,
          overflow: 'hidden'
        }}
      >
        {/* Letterbox Bars for Cinematic Ratio */}
        {!cleanStage && (
          <>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '7%', background: 'rgba(0,0,0,0.85)', zIndex: 12, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '7%', background: 'rgba(0,0,0,0.85)', zIndex: 12, pointerEvents: 'none' }} />
          </>
        )}

        {/* Live 3D WebGL Engine Stage (when started & WebGL supported) */}
        {hasStarted && webglReady && !contextLost ? (
          <Canvas
            shadows={false}
            dpr={[1, 1.5]}
            camera={{ position: currentAct.camStart, fov: 50, near: 0.3, far: 140 }}
            style={{ width: '100%', height: '100%' }}
          >
            <SceneLifecycleController onContextLost={() => setContextLost(true)} />
            <color attach="background" args={[currentAct.bgColor]} />
            <fog attach="fog" args={[currentAct.bgColor, 18, 78]} />
            <Stars radius={90} depth={45} count={1400} factor={3.5} saturation={0.8} fade speed={1.1} />

            {/* Dynamic Act Lighting */}
            <ambientLight intensity={0.55} color="#B8D4FF" />
            <directionalLight position={[18, 30, 14]} intensity={1.35} color="#FFF7ED" />
            <directionalLight position={[-16, 18, -14]} intensity={0.55} color="#7047FF" />

            {/* Mount Actual Game World Geometry for the Current Act */}
            {currentAct.world === 'void' && <TemporalVortexStage />}
            {currentAct.world === 'world_1' && (
              <>
                <LightShaft position={[-8, 9, 3]} rotation={[0.42, 0.15, -0.25]} intensity={0.25} />
                <LostKingdom />
              </>
            )}
            {currentAct.world === 'world_2' && (
              <>
                <WeatherSystem type="rain" intensity={0.85} areaSize={55} height={20} />
                <BrokenPresent />
              </>
            )}
            {currentAct.world === 'world_3' && (
              <>
                <WeatherSystem type="temporal_storm" intensity={0.85} areaSize={60} height={28} />
                <FracturedFuture playerRef={playerDummyRef} />
              </>
            )}
            {currentAct.world === 'world_final' && (
              <>
                <LightShaft position={[0, 16, 0]} rotation={[0.2, 0, 0]} intensity={0.32} color="#FEF08A" />
                <LastTimeline playerRef={playerDummyRef} />
              </>
            )}

            <TrailerCameraRig act={currentAct} actProgress={actProgress} paused={!isPlaying} />
          </Canvas>
        ) : hasStarted ? (
          /* Honest Non-WebGL Visual Fallback */
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              textAlign: 'center',
              background: 'radial-gradient(circle at center, rgba(0, 217, 255, 0.16) 0%, #040611 75%)'
            }}
          >
            <Logo size="md" glow={true} showTagline={false} />
            <p style={{ color: 'var(--color-cyan)', fontWeight: 700, marginTop: '1rem', letterSpacing: '0.12em' }}>
              {currentAct.title}
            </p>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.88rem', maxWidth: '520px', marginTop: '0.5rem' }}>
              Storyboard fallback active (WebGL context unavailable on this device).
            </p>
          </div>
        ) : (
          /* Pre-Play Hero Poster */
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              textAlign: 'center',
              background: 'radial-gradient(circle at 50% 45%, rgba(22, 140, 255, 0.22) 0%, rgba(112, 71, 255, 0.14) 40%, #040611 78%)'
            }}
          >
            <div style={{ marginBottom: '1.25rem' }}>
              <Logo size="lg" glow={true} showTagline={false} />
            </div>
            <button
              type="button"
              onClick={handleStartOrTogglePlay}
              aria-label="Play In-Engine Cinematic Trailer"
              style={{
                width: '78px',
                height: '78px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(0, 217, 255, 0.28), rgba(22, 140, 255, 0.35))',
                border: '2px solid #00D9FF',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 0 35px rgba(0, 217, 255, 0.45)',
                transition: 'transform 0.2s ease'
              }}
            >
              <Play size={32} fill="currentColor" style={{ marginLeft: '4px' }} />
            </button>
            <div style={{ marginTop: '1rem', fontSize: '0.86rem', fontWeight: 800, letterSpacing: '0.18em', color: '#FFFFFF' }}>
              WATCH IN-ENGINE 3D TRAILER ({cut.durationLabel})
            </div>
            <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--color-text-secondary)' }}>
              Real-time Three.js camera choreography across all 4 AERVYN worlds + synchronized Web Audio
            </div>
          </div>
        )}

        {/* Cinematic Logo Reveal Overlay (Act 1 & Final Card) */}
        {hasStarted && (currentAct.showLogoReveal || currentAct.showFinalCard) && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2rem',
              textAlign: 'center',
              background: currentAct.showFinalCard ? 'rgba(4, 6, 17, 0.65)' : 'rgba(4, 6, 17, 0.35)',
              pointerEvents: finished ? 'auto' : 'none'
            }}
          >
            <Logo size={currentAct.showFinalCard ? 'lg' : 'md'} glow={true} showTagline={false} />
            <div
              style={{
                marginTop: '1rem',
                fontSize: 'clamp(1rem, 2.5vw, 1.45rem)',
                fontWeight: 900,
                letterSpacing: '0.18em',
                color: '#FFFFFF',
                textShadow: '0 0 22px rgba(0, 217, 255, 0.5)'
              }}
            >
              AERVYN: ECHOES OF TIME
            </div>
            <div style={{ marginTop: '0.45rem', fontSize: '0.8rem', letterSpacing: '0.14em', color: '#00D9FF', fontWeight: 700 }}>
              CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.
            </div>

            {finished && (
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  onClick={handleReplay}
                  style={{
                    padding: '0.55rem 1.15rem',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer'
                  }}
                >
                  <RotateCcw size={15} /> Replay Trailer
                </button>
                {onExploreDemo && (
                  <button
                    type="button"
                    onClick={onExploreDemo}
                    style={{
                      padding: '0.55rem 1.25rem',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #168CFF, #00D9FF)',
                      color: '#040611',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    <Sparkles size={15} /> Enter Interactive Demo <ChevronRight size={15} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Top Act Chapter Indicator & Subtitles Overlay */}
        {hasStarted && !cleanStage && (
          <>
            <div
              style={{
                position: 'absolute',
                top: '9%',
                left: '1rem',
                zIndex: 14,
                padding: '0.3rem 0.7rem',
                borderRadius: '6px',
                background: 'rgba(8, 11, 24, 0.78)',
                border: '1px solid rgba(0, 217, 255, 0.35)',
                color: '#00D9FF',
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.1em'
              }}
            >
              ACT {actIndex + 1}/{cut.acts.length} — {currentAct.title}
            </div>

            {showSubtitles && (
              <div
                aria-live="polite"
                style={{
                  position: 'absolute',
                  bottom: '9%',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 14,
                  width: '90%',
                  maxWidth: '700px',
                  textAlign: 'center',
                  padding: '0.55rem 1rem',
                  borderRadius: '8px',
                  background: 'rgba(4, 6, 17, 0.86)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#F8FAFC',
                  fontSize: 'clamp(0.78rem, 1.4vw, 0.96rem)',
                  lineHeight: 1.45,
                  fontWeight: 500
                }}
              >
                {currentAct.subtitle}
              </div>
            )}
          </>
        )}
      </div>

      {/* Interactive Scrubbing & Transport Controls Bar */}
      {!cleanStage && (
      <div
        style={{
          padding: '0.75rem 1.15rem',
          background: 'rgba(8, 11, 24, 0.96)',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem'
        }}
      >
        {/* Chapter Step Timeline Scrubber */}
        <div style={{ display: 'flex', gap: '4px', width: '100%' }}>
          {cut.acts.map((act, idx) => {
            const isPast = idx < actIndex;
            const isCurrent = idx === actIndex && hasStarted;
            const fillPct = isPast ? 100 : isCurrent ? actProgress * 100 : 0;
            return (
              <button
                key={act.id}
                type="button"
                title={`Jump to ${act.title}`}
                aria-label={`Jump to ${act.title}`}
                onClick={() => jumpToAct(idx)}
                style={{
                  flex: act.duration,
                  height: '7px',
                  borderRadius: '4px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  padding: 0,
                  position: 'relative'
                }}
              >
                <div
                  style={{
                    width: `${fillPct}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #168CFF, #00D9FF)'
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Play/Pause, Replay, Time, Mute, Subtitles, Fullscreen */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={handleStartOrTogglePlay}
              aria-label={isPlaying ? 'Pause trailer' : 'Play trailer'}
              style={{
                padding: '0.38rem 0.85rem',
                borderRadius: '6px',
                background: 'rgba(0, 217, 255, 0.16)',
                border: '1px solid rgba(0, 217, 255, 0.4)',
                color: '#00D9FF',
                fontWeight: 700,
                fontSize: '0.78rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer'
              }}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{isPlaying ? 'Pause' : finished ? 'Replay' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label="Restart trailer from beginning"
              style={{
                padding: '0.38rem 0.65rem',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#E2E8F0',
                fontSize: '0.76rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              <RotateCcw size={13} />
              <span>Restart</span>
            </button>

            <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--color-text-muted)' }}>
              {formatTime(elapsed)} / {cut.durationLabel}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setShowSubtitles((prev) => !prev)}
              aria-pressed={showSubtitles}
              aria-label="Toggle subtitles"
              title="Subtitles"
              style={{
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                background: showSubtitles ? 'rgba(0, 217, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid ' + (showSubtitles ? 'rgba(0, 217, 255, 0.4)' : 'rgba(255, 255, 255, 0.12)'),
                color: showSubtitles ? '#00D9FF' : '#94A3B8',
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              <Captions size={14} /> CC
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Unmute trailer audio' : 'Mute trailer audio'}
              title={isMuted ? 'Unmute' : 'Mute'}
              style={{
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: isMuted ? '#94A3B8' : '#00D9FF',
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title="Fullscreen"
              style={{
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#E2E8F0',
                fontSize: '0.74rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer'
              }}
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
