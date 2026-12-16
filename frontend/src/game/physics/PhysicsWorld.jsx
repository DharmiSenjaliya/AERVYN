import { useState, useEffect, useRef } from 'react';
import { Physics } from '@react-three/rapier';
import GameState from '../engine/GameState';
import GameDebugStore from '../debug/GameDebugStore';
import CollisionDebugVisualizer from '../debug/CollisionDebugVisualizer';
import CollisionSystem from '../systems/CollisionSystem';
import { getWorldPhysicsProfile, SHARED_PHYSICS_CONSTANTS } from './WorldPhysicsConfig';

let activePhysicsWorldToken = null;

/**
 * Rapier 3D Physics World Wrapper
 * - Fixed 60Hz timestep (`timeStep={1 / 60}`) for deterministic stability across devices
 * - Real gravitational acceleration (`[0, -24, 0]`) shared across Worlds 1-4
 * - Automatically syncs world horizontal bounds into CollisionSystem & prevents duplicate physics instances
 * - Automatically pauses simulation when GameState is paused/menu/victory or tab is hidden
 * - Supports dev-only Rapier wireframe colliders (`[F4]`) without replacing gameplay physics
 */
export default function PhysicsWorld({
  worldId = 'world_1',
  gravity = SHARED_PHYSICS_CONSTANTS.gravity,
  timeStep = SHARED_PHYSICS_CONSTANTS.timeStep,
  debug = false,
  children
}) {
  const tokenRef = useRef(Symbol(`physics-${worldId}`));
  const [sceneState, setSceneState] = useState(() => GameState.getState().currentScene);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [devDebugColliders, setDevDebugColliders] = useState(
    () => GameDebugStore.isDev && GameDebugStore.showPhysicsColliders
  );

  useEffect(() => {
    const token = tokenRef.current;
    if (activePhysicsWorldToken && activePhysicsWorldToken !== token && import.meta.env.DEV) {
      GameDebugStore.log('warn', 'PhysicsWorld', `Replacing previous physics world for ${worldId}`);
    }
    activePhysicsWorldToken = token;

    const profile = getWorldPhysicsProfile(worldId);
    CollisionSystem.setWorldBounds(profile.bounds);

    const unsub = GameState.subscribe((state) => {
      setSceneState(state.currentScene);
    });
    const unsubDebug = GameDebugStore.isDev
      ? GameDebugStore.subscribe((snap) => setDevDebugColliders(snap.showPhysicsColliders))
      : () => {};

    const handleVisibility = () => {
      setTabHidden(document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      unsub();
      unsubDebug();
      document.removeEventListener('visibilitychange', handleVisibility);
      if (activePhysicsWorldToken === token) {
        activePhysicsWorldToken = null;
      }
      CollisionSystem.clear();
      CollisionSystem.resetWorldBounds();
    };
  }, [worldId]);

  const isPaused = sceneState !== 'playing' || tabHidden;
  const activeDebug = debug || (GameDebugStore.isDev && devDebugColliders);

  return (
    <Physics
      key={`rapier-world-${worldId}`}
      gravity={gravity}
      timeStep={timeStep}
      paused={isPaused}
      interpolate={true}
      debug={activeDebug}
      colliders={false}
    >
      {children}
      {GameDebugStore.isDev && <CollisionDebugVisualizer />}
    </Physics>
  );
}
