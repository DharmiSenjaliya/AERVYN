import { useRef, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Stars, PerspectiveCamera } from '@react-three/drei';
import BrokenPresent from '../worlds/broken-present/BrokenPresent';
import PlayerCharacter from '../characters/PlayerCharacter';
import ThirdPersonCamera from '../camera/ThirdPersonCamera';
import LoadingScreen from '../../components/common/LoadingScreen';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import { SceneLifecycleController, WebGLFallback } from '../engine/ScenePerformanceHelper';
import { isWebGLAvailable } from '../engine/GraphicsQualityManager';
import WeatherSystem from '../environment/WeatherSystem';
import LightShaft from '../environment/LightShaft';

/**
 * World 2: The Broken Present - 3D Canvas Scene
 * Enhanced with dynamic rain weather, reflective street puddles,
 * emergency warning light shafts, dark smog fog, GPU disposal, and character camera follow.
 */
export default function BrokenPresentScene({ mobileInput = null }) {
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

  const fogFar = Math.round(68 * (graphics.fogFarOffset || 1));

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Suspense fallback={<LoadingScreen worldId="world_2" message="Assembling The Broken Present..." />}>
        <Canvas
          shadows={graphics.shadows}
          dpr={graphics.dpr}
          gl={{
            antialias: graphics.antialias,
            powerPreference: graphics.powerPreference,
            toneMappingExposure: graphics.toneMappingExposure
          }}
          style={{ background: '#050814' }}
        >
          <SceneLifecycleController onContextLost={() => setContextLost(true)} />

          {/* Cyberpunk Dark Fog & Atmosphere */}
          <color attach="background" args={['#050814']} />
          <fog attach="fog" args={['#050814', 16, fogFar]} />

          {/* Deep Smoggy Stars */}
          <Stars radius={85} depth={45} count={Math.min(graphics.starCount, 2200)} factor={3} saturation={0.8} fade speed={1.5} />

          {/* 1. Ambient Cyber Lighting */}
          <ambientLight intensity={0.48} color="#90A4CE" />

          {/* 2. Key Directional Light (Moonlight casting skyscraper shadows) */}
          <directionalLight
            position={[18, 34, 14]}
            intensity={1.38}
            color="#A8CFFF"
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

          {/* 3. Fill Purple Anomaly Light */}
          <directionalLight
            position={[-15, 20, -10]}
            intensity={0.65}
            color="#7047FF"
          />

          {/* 4. Emergency Searchlight Beam through Rain */}
          <LightShaft position={[-12, 10, -4]} rotation={[0.45, 0.2, -0.3]} intensity={0.3} color="#38BDF8" />

          {/* 5. Rain Weather System */}
          <WeatherSystem type="rain" intensity={1.1} areaSize={65} height={22} />

          {/* World 2 3D Geometry */}
          <BrokenPresent />

          {/* Playable Protagonist */}
          <PlayerCharacter playerRef={playerRef} mobileInput={mobileInput} />

          {/* Dynamic Third-Person Camera */}
          <PerspectiveCamera makeDefault position={[0, 4.5, 18]} fov={55} />
          <ThirdPersonCamera targetRef={playerRef} />
        </Canvas>
      </Suspense>
    </div>
  );
}
