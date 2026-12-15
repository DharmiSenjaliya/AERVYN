import { useRef, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars, PerspectiveCamera } from '@react-three/drei';
import FracturedFuture from '../worlds/fractured-future/FracturedFuture';
import PlayerCharacter from '../characters/PlayerCharacter';
import ThirdPersonCamera from '../camera/ThirdPersonCamera';
import LoadingScreen from '../../components/common/LoadingScreen';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import { SceneLifecycleController, WebGLFallback } from '../engine/ScenePerformanceHelper';
import { isWebGLAvailable } from '../engine/GraphicsQualityManager';
import WeatherSystem from '../environment/WeatherSystem';
import LightShaft from '../environment/LightShaft';

/**
 * World 3: The Fractured Future - 3D Canvas Scene
 * Enhanced with deep cosmic violet and cyan atmospheric lighting,
 * temporal storm surges, energy light shafts, GPU disposal, and boss orchestration.
 */
export default function FracturedFutureScene({ mobileInput = null }) {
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

  const fogFar = Math.round(75 * (graphics.fogFarOffset || 1));

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Suspense fallback={<LoadingScreen worldId="world_3" message="Transcending to The Fractured Future..." />}>
        <Canvas
          shadows={graphics.shadows}
          dpr={graphics.dpr}
          gl={{
            antialias: graphics.antialias,
            powerPreference: graphics.powerPreference,
            toneMappingExposure: graphics.toneMappingExposure
          }}
          style={{ background: '#060412' }}
        >
          <SceneLifecycleController onContextLost={() => setContextLost(true)} />

          {/* Deep Cosmic Void Background & Atmospheric Fog */}
          <color attach="background" args={['#060412']} />
          <fog attach="fog" args={['#060412', 18, fogFar]} />

          {/* Celestial Cosmic Starfield */}
          <Stars radius={95} depth={50} count={graphics.starCount} factor={4} saturation={0.9} fade speed={2.0} />

          {/* 1. Ambient Cosmic Fill Light */}
          <ambientLight intensity={0.52} color="#8B7AB8" />

          {/* 2. Key Directional Starlight (Celestial Violet Starlight casting shadows) */}
          <directionalLight
            position={[20, 38, 16]}
            intensity={1.48}
            color="#D8B4FE"
            castShadow={graphics.shadows}
            shadow-mapSize-width={graphics.shadowMapSize}
            shadow-mapSize-height={graphics.shadowMapSize}
            shadow-camera-near={0.5}
            shadow-camera-far={95}
            shadow-camera-left={-36}
            shadow-camera-right={36}
            shadow-camera-top={36}
            shadow-camera-bottom={-36}
            shadow-bias={graphics.shadowBias}
          />

          {/* 3. Fill Deep Cyan Anomaly Starlight */}
          <directionalLight
            position={[-18, 26, -18]}
            intensity={0.72}
            color="#00D9FF"
          />

          {/* 4. Underside Abyss Starlight */}
          <directionalLight
            position={[0, -18, -30]}
            intensity={0.45}
            color="#7047FF"
          />

          {/* 5. Energy Light Shaft through Monolith Spires */}
          <LightShaft position={[0, 24, -45]} rotation={[0.45, 0, 0]} intensity={0.32} color="#00D9FF" />

          {/* 6. Temporal Storm High-Energy Weather System */}
          <WeatherSystem type="temporal_storm" intensity={1.1} areaSize={75} height={35} />

          {/* World 3 3D Environment & Boss */}
          <FracturedFuture playerRef={playerRef} />

          {/* Playable Protagonist */}
          <PlayerCharacter playerRef={playerRef} mobileInput={mobileInput} />

          {/* Dynamic Third-Person Camera follow */}
          <PerspectiveCamera makeDefault position={[0, 4.5, 30]} fov={55} />
          <ThirdPersonCamera targetRef={playerRef} />
        </Canvas>
      </Suspense>
    </div>
  );
}
