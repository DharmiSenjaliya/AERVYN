import { useState, useEffect, useRef } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import GameCanvas from './GameCanvas';
import PhysicsWorld from '../physics/PhysicsWorld';
import { getWorldPhysicsProfile, SHARED_PHYSICS_CONSTANTS } from '../physics/WorldPhysicsConfig';
import PlayerCharacter from '../characters/PlayerCharacter';
import ThirdPersonCamera from '../camera/ThirdPersonCamera';
import GameplayVFX from '../vfx/GameplayVFX';
import AssetLoader from '../assets/AssetLoader';
import { getWorldAssetUrls } from '../assets/ProductionAssetRegistry';

/**
 * Reusable Multi-World 3D Scene & Rapier Physics Shell
 * Guarantees every campaign world shares the exact same:
 * - GameCanvas WebGL/ACES/shadow pipeline
 * - Rapier PhysicsWorld fixed 60Hz timestep & gravity
 * - PhysicsPlayerController capsule locomotion & jump mechanics
 * - ThirdPersonCamera raycast obstruction handling
 * - Event-driven GameplayVFX & responsive viewport FOV
 */
export default function WorldSceneShell({
  worldId = 'world_1',
  mobileInput = null,
  playerRef = null,
  loadingMessage = null,
  backgroundColor = null,
  cameraInitialPos = null,
  children
}) {
  const fallbackPlayerRef = useRef();
  const activePlayerRef = playerRef || fallbackPlayerRef;
  const profile = getWorldPhysicsProfile(worldId);

  const [fov, setFov] = useState(() => {
    if (typeof window === 'undefined') return 55;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.85 ? 64 : aspect < 1.2 ? 58 : 55;
  });

  useEffect(() => {
    const updateFov = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      setFov(aspect < 0.85 ? 64 : aspect < 1.2 ? 58 : 55);
    };
    window.addEventListener('resize', updateFov);
    AssetLoader.preloadWorldAssets(worldId).catch(() => {});

    return () => {
      window.removeEventListener('resize', updateFov);
      AssetLoader.releaseAssetCache(getWorldAssetUrls(worldId));
    };
  }, [worldId]);

  return (
    <GameCanvas
      key={`canvas-${worldId}`}
      worldId={worldId}
      loadingMessage={loadingMessage || profile.loadingMessage}
      backgroundColor={backgroundColor || profile.backgroundColor}
    >
      <PhysicsWorld
        worldId={worldId}
        gravity={SHARED_PHYSICS_CONSTANTS.gravity}
        timeStep={SHARED_PHYSICS_CONSTANTS.timeStep}
      >
        {children}

        <GameplayVFX />

        <PlayerCharacter
          playerRef={activePlayerRef}
          mobileInput={mobileInput}
          physicsMode="rapier"
        />

        <PerspectiveCamera
          makeDefault
          position={cameraInitialPos || profile.cameraInitialPos}
          fov={fov}
        />
        <ThirdPersonCamera targetRef={activePlayerRef} physicsMode="rapier" />
      </PhysicsWorld>
    </GameCanvas>
  );
}
