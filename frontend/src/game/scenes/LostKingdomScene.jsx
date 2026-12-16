import WorldSceneShell from '../engine/WorldSceneShell';
import GameEnvironment from '../environment/GameEnvironment';
import GameLighting from '../environment/GameLighting';
import GameWorld from '../worlds/GameWorld';
import LostKingdom from '../worlds/lost-kingdom/LostKingdom';

const WORLD_1_LIGHT_SHAFTS = [
  { position: [-8, 9, 3], rotation: [0.42, 0.15, -0.25], intensity: 0.22 },
  { position: [9, 9, -4], rotation: [0.42, -0.22, 0.25], intensity: 0.22 }
];

/**
 * World 1: The Lost Kingdom 3D Canvas Scene
 * Modularly composes WorldSceneShell (GameCanvas, PhysicsWorld, PlayerCharacter, ThirdPersonCamera),
 * GameEnvironment, GameLighting, GameWorld, and LostKingdom.
 */
export default function LostKingdomScene({ mobileInput = null }) {
  return (
    <WorldSceneShell worldId="world_1" mobileInput={mobileInput}>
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

      {/* Forgotten Kingdom Architecture, Challenges, Forest & Interactive Objects */}
      <GameWorld worldId="world_1">
        <LostKingdom />
      </GameWorld>
    </WorldSceneShell>
  );
}
