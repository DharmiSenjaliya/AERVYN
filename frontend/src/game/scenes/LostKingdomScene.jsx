import React, { useRef, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars, PerspectiveCamera } from '@react-three/drei';
import LostKingdom from '../worlds/lost-kingdom/LostKingdom';
import PlayerCharacter from '../characters/PlayerCharacter';
import ThirdPersonCamera from '../camera/ThirdPersonCamera';
import LoadingScreen from '../../components/common/LoadingScreen';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import { SceneLifecycleController, WebGLFallback, isWebGLAvailable } from '../engine/ScenePerformanceHelper';
import LightShaft from '../environment/LightShaft';
import WeatherSystem from '../environment/WeatherSystem';

/**
 * World 1: The Lost Kingdom 3D Canvas Scene
 * Enhanced with layered warm daylight, cool shadow fills,
 * volumetric sunlight shafts, atmospheric mist, GPU resource disposal, and graphics preset scaling.
 */
export default function LostKingdomScene({ mobileInput = null }) {
  const playerRef = useRef();
  const graphics = useGraphicsSettings();
  const [contextLost, setContextLost] = useState(false);

  if (!isWebGLAvailable() || contextLost) {
    return (
      <WebGLFallback
        title={contextLost ? '3D Graphics Context Interrupted' : undefined}
        onRetry={() => setContextLost(false)}
      />
    );
  }

  const fogFar = Math.round(70 * (graphics.fogFarOffset || 1));

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Suspense fallback={<LoadingScreen worldId="world_1" message="Assembling The Lost Kingdom..." />}>
        <Canvas
          shadows={graphics.shadows}
          dpr={graphics.dpr}
          gl={{
            antialias: graphics.antialias,
            powerPreference: graphics.powerPreference,
            toneMappingExposure: graphics.toneMappingExposure
          }}
          style={{ background: '#080B18' }}
        >
          <SceneLifecycleController onContextLost={() => setContextLost(true)} />

          {/* Atmospheric Cinematic Environment */}
          <color attach="background" args={['#080B18']} />
          <fog attach="fog" args={['#080B18', 18, fogFar]} />

          {/* Celestial Cosmic Sky */}
          <Stars radius={90} depth={50} count={graphics.starCount} factor={4} saturation={0.6} fade speed={1.2} />

          {/* 1. Primary Ambient Light (Soft Daylight Fill) */}
          <ambientLight intensity={0.42} color="#94A3B8" />

          {/* 2. Warm Key Sunlight Directional Light */}
          <directionalLight
            position={[22, 34, 16]}
            intensity={1.35}
            color="#FFF7ED"
            castShadow={graphics.shadows}
            shadow-mapSize-width={graphics.shadowMapSize}
            shadow-mapSize-height={graphics.shadowMapSize}
            shadow-camera-near={0.5}
            shadow-camera-far={85}
            shadow-camera-left={-32}
            shadow-camera-right={32}
            shadow-camera-top={32}
            shadow-camera-bottom={-32}
            shadow-bias={graphics.shadowBias}
          />

          {/* 3. Subtle Cool Fill Directional Light (Blue Shadows) */}
          <directionalLight
            position={[-18, 20, -12]}
            intensity={0.4}
            color="#38BDF8"
          />

          {/* 4. Sunlight Shafts / God-Rays through Castle Arches */}
          <LightShaft position={[-8, 9, 3]} rotation={[0.42, 0.15, -0.25]} intensity={0.22} />
          <LightShaft position={[9, 9, -4]} rotation={[0.42, -0.22, 0.25]} intensity={0.22} />

          {/* 5. Atmospheric Forest Mist Weather */}
          <WeatherSystem type="mist" intensity={0.8} areaSize={65} height={18} />

          {/* Ancient Castle, Waterfall, River & Courtyard World Geometry */}
          <LostKingdom />

          {/* Playable Protagonist Character */}
          <PlayerCharacter playerRef={playerRef} mobileInput={mobileInput} />

          {/* Third-Person Dynamic Orbit Camera */}
          <PerspectiveCamera makeDefault position={[0, 4.5, 13]} fov={55} />
          <ThirdPersonCamera targetRef={playerRef} />
        </Canvas>
      </Suspense>
    </div>
  );
}
