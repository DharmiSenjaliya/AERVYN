import { useRef } from 'react';
import { Stars } from '@react-three/drei';
import WorldSceneShell from '../engine/WorldSceneShell';
import useGraphicsSettings from '../engine/useGraphicsSettings';
import FracturedFuture from '../worlds/fractured-future/FracturedFuture';
import WeatherSystem from '../environment/WeatherSystem';
import LightShaft from '../environment/LightShaft';

/**
 * World 3: The Fractured Future - 3D Canvas Scene
 * Uses the shared WorldSceneShell (GameCanvas, Rapier PhysicsWorld, PhysicsPlayerController,
 * ThirdPersonCamera) with deep cosmic violet/cyan lighting, temporal storm surges, and Chronarch boss.
 */
export default function FracturedFutureScene({ mobileInput = null }) {
  const playerRef = useRef();
  const graphics = useGraphicsSettings();
  const fogFar = Math.round(75 * (graphics.fogFarOffset || 1));

  return (
    <WorldSceneShell worldId="world_3" mobileInput={mobileInput} playerRef={playerRef}>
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
    </WorldSceneShell>
  );
}
