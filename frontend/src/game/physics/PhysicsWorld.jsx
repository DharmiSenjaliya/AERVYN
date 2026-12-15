import { useState, useEffect } from 'react';
import { Physics } from '@react-three/rapier';
import GameState from '../engine/GameState';
import GameDebugStore from '../debug/GameDebugStore';
import CollisionDebugVisualizer from '../debug/CollisionDebugVisualizer';

/**
 * Rapier 3D Physics World Wrapper
 * - Fixed 60Hz timestep (`timeStep={1 / 60}`) for deterministic stability across devices
 * - Real gravitational acceleration (`[0, -24, 0]`)
 * - Automatically pauses simulation when GameState is paused/menu/victory or tab is hidden
 * - Supports dev-only Rapier wireframe colliders (`[F4]`) without replacing gameplay physics
 */
export default function PhysicsWorld({
  gravity = [0, -24, 0],
  timeStep = 1 / 60,
  debug = false,
  children
}) {
  const [sceneState, setSceneState] = useState(() => GameState.getState().currentScene);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [devDebugColliders, setDevDebugColliders] = useState(
    () => GameDebugStore.isDev && GameDebugStore.showPhysicsColliders
  );

  useEffect(() => {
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
    };
  }, []);

  const isPaused = sceneState !== 'playing' || tabHidden;
  const activeDebug = debug || (GameDebugStore.isDev && devDebugColliders);

  return (
    <Physics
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
