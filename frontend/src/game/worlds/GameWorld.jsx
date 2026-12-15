import LostKingdom from './lost-kingdom/LostKingdom';

/**
 * Modular 3D Game World Wrapper
 * Mounts the active world geometry, interactive objects, and mission landmarks.
 */
export default function GameWorld({ worldId = 'world_1', children }) {
  if (children) {
    return <group name={`world-${worldId}`}>{children}</group>;
  }

  return (
    <group name={`world-${worldId}`}>
      <LostKingdom />
    </group>
  );
}
