import { useRef, useState, useEffect } from 'react';
import { PerspectiveCamera } from '@react-three/drei';
import GameCanvas from '../engine/GameCanvas';
import PhysicsWorld from '../physics/PhysicsWorld';
import GameEnvironment from '../environment/GameEnvironment';
import GameLighting from '../environment/GameLighting';
import GameWorld from '../worlds/GameWorld';
import LostKingdom from '../worlds/lost-kingdom/LostKingdom';
import PlayerCharacter from '../characters/PlayerCharacter';
import ThirdPersonCamera from '../camera/ThirdPersonCamera';
import GameplayVFX from '../vfx/GameplayVFX';

const WORLD_1_LIGHT_SHAFTS = [
  { position: [-8, 9, 3], rotation: [0.42, 0.15, -0.25], intensity: 0.22 },
  { position: [9, 9, -4], rotation: [0.42, -0.22, 0.25], intensity: 0.22 }
];

/**
 * World 1: The Lost Kingdom 3D Canvas Scene
 * Modularly composes GameCanvas, GameEnvironment, GameLighting, GameWorld,
 * PlayerCharacter, and ThirdPersonCamera.
 */
export default function LostKingdomScene({ mobileInput = null }) {
  const playerRef = useRef();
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
    return () => window.removeEventListener('resize', updateFov);
  }, []);

  return (
    <GameCanvas worldId="world_1" loadingMessage="Assembling The Forgotten Kingdom...">
      {/* Daylight Sky dome, Horizon Atmospheric Fog, IBL Reflections & Falling Mist/Leaves */}
      <GameEnvironment
        mode="daylight"
        backgroundColor="#84ADD0"
        fogNear={26}
        baseFogFar={96}
        weatherType="mist"
        weatherIntensity={0.65}
        weatherArea={72}
        weatherHeight={18}
      />

      {/* Daylight Sun, Cool Sky Fill, Sanctum Indoor Lighting Contrast & Volumetric Shafts */}
      <GameLighting
        ambientIntensity={0.58}
        sunPosition={[26, 38, 22]}
        sunIntensity={2.2}
        fillPosition={[-20, 22, -14]}
        fillIntensity={0.55}
        enableSanctumContrast={true}
        shafts={WORLD_1_LIGHT_SHAFTS}
      />

      {/* Physics World (Rapier fixed 60Hz timestep, real gravity & colliders) */}
      <PhysicsWorld gravity={[0, -24, 0]} timeStep={1 / 60}>
        {/* Forgotten Kingdom Architecture, Challenges, Forest & Interactive Objects */}
        <GameWorld worldId="world_1">
          <LostKingdom />
        </GameWorld>

        {/* Event-Driven Gameplay Particle VFX (Jump/Land/Footstep Dust, Gate & Artifact Glow) */}
        <GameplayVFX />

        {/* Rapier Physics-Driven Protagonist Character */}
        <PlayerCharacter playerRef={playerRef} mobileInput={mobileInput} physicsMode="rapier" />

        {/* Third-Person Dynamic Orbit Camera with Rapier Obstruction Raycasting */}
        <PerspectiveCamera makeDefault position={[0, 5, 28]} fov={fov} />
        <ThirdPersonCamera targetRef={playerRef} physicsMode="rapier" />
      </PhysicsWorld>
    </GameCanvas>
  );
}
