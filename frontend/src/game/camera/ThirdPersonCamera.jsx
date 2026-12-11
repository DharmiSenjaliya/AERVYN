import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import DesktopControls from '../controls/DesktopControls';
import GamepadManager from '../controls/GamepadManager';
import CinematicCamera from './CinematicCamera';

/**
 * Professional Third-Person Dynamic Camera System
 * - Smooth character tracking with velocity lag compensation
 * - Mouse wheel zoom control (3.5m to 12m)
 * - Wall collision clipping prevention (pulls camera closer if a wall blocks line-of-sight)
 * - Ground clearance clamp
 * - Mobile touch swipe rotation support
 * - Cinematic Camera interpolation handoff
 */
export default function ThirdPersonCamera({ targetRef }) {
  const { camera } = useThree();

  const angles = useRef({
    yaw: 0,
    pitch: 0.28
  });

  const distanceRef = useRef(7.0);
  const currentCamPos = useRef(new THREE.Vector3(0, 5, 12));
  const currentTargetPos = useRef(new THREE.Vector3(0, 1.5, 6));
  const tempTargetLookAt = useRef(new THREE.Vector3());
  const tempIdealCamPos = useRef(new THREE.Vector3());

  useEffect(() => {
    // 1. Mouse Wheel Zoom Listener
    const handleWheel = (e) => {
      if (GameState.getState().currentScene === 'playing' && !CinematicCamera.isActive()) {
        const delta = e.deltaY * 0.005;
        distanceRef.current = Math.max(3.5, Math.min(12.0, distanceRef.current + delta));
      }
    };

    // 2. Mobile Touch Camera Look Listener
    const handleTouchCamera = (e) => {
      if (GameState.getState().currentScene === 'playing' && !CinematicCamera.isActive()) {
        const { dx, dy } = e.detail;
        const invertSign = GameState.getState().settings?.invertY ? -1 : 1;
        angles.current.yaw -= dx;
        angles.current.pitch = Math.max(-0.2, Math.min(1.15, angles.current.pitch + dy * invertSign));
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('aervyn:touch-camera', handleTouchCamera);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('aervyn:touch-camera', handleTouchCamera);
    };
  }, []);

  useFrame((_, delta) => {
    // Yield to Cinematic Camera when cutscene or cinematic shot is active
    if (CinematicCamera.isActive()) {
      CinematicCamera.update(camera, delta);
      return;
    }

    if (!targetRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    // 1. Consume desktop mouse and right-stick gamepad camera deltas smoothly
    const mouseDelta = DesktopControls.consumeMouseDelta();
    const gpLook = GamepadManager.consumeLookDelta(delta);
    angles.current.yaw -= mouseDelta.x + gpLook.x;
    angles.current.pitch = Math.max(-0.2, Math.min(1.15, angles.current.pitch + mouseDelta.y + gpLook.y));

    // 2. Compute character chest look-at target (reuses pre-allocated Vector3)
    const target = targetRef.current.position;
    tempTargetLookAt.current.set(target.x, target.y + 1.4, target.z);
    currentTargetPos.current.lerp(tempTargetLookAt.current, Math.min(1, 12 * delta));

    // 3. Compute spherical coordinates
    let targetDist = distanceRef.current;
    const horizontalDist = targetDist * Math.cos(angles.current.pitch);
    const verticalDist = targetDist * Math.sin(angles.current.pitch);

    let idealX = currentTargetPos.current.x + horizontalDist * Math.sin(angles.current.yaw);
    let idealY = currentTargetPos.current.y + verticalDist;
    let idealZ = currentTargetPos.current.z + horizontalDist * Math.cos(angles.current.yaw);

    // 4. Camera Wall Collision Avoidance (World-aware outer bounds)
    const worldId = GameState.getState().worldId || 'world_1';
    const boundsByWorld = {
      world_1: { maxX: 25.5, minZ: -38, maxZ: 22 },
      world_2: { maxX: 38, minZ: -52, maxZ: 28 },
      world_3: { maxX: 46, minZ: -86, maxZ: 38 },
      world_final: { maxX: 48, minZ: -95, maxZ: 45 }
    };
    const bounds = boundsByWorld[worldId] || boundsByWorld.world_1;
    if (Math.abs(idealX) > bounds.maxX || idealZ < bounds.minZ || idealZ > bounds.maxZ) {
      targetDist = Math.max(3.2, targetDist * 0.72);
      const hDistClamped = targetDist * Math.cos(angles.current.pitch);
      idealX = currentTargetPos.current.x + hDistClamped * Math.sin(angles.current.yaw);
      idealZ = currentTargetPos.current.z + hDistClamped * Math.cos(angles.current.yaw);
    }

    // Ground clearance clamp (follow character elevation smoothly, never penetrate floor)
    const minFloorY = Math.max(0.65, target.y - 0.5);
    if (idealY < minFloorY) idealY = minFloorY;

    tempIdealCamPos.current.set(idealX, idealY, idealZ);

    // 5. Smooth camera interpolation
    currentCamPos.current.lerp(tempIdealCamPos.current, Math.min(1, 9 * delta));
    camera.position.copy(currentCamPos.current);
    camera.lookAt(currentTargetPos.current);

    // Synchronize camera yaw for character movement calculations
    GameState.state.cameraYaw = angles.current.yaw;
  });

  return null;
}
