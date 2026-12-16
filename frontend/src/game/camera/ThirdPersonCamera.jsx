import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import GameState from '../engine/GameState';
import DesktopControls from '../controls/DesktopControls';
import GamepadManager from '../controls/GamepadManager';
import CinematicCamera from './CinematicCamera';
import TutorialManager from '../systems/TutorialManager';
import CollisionSystem from '../systems/CollisionSystem';
import * as Math3D from '../math/Math3D';

/**
 * Shared Third-Person Camera Logic
 * Uses Math3D spherical orbit, dampened vertical tracking (stable during jumps,
 * smooth landing recovery), and obstruction raycast pull-in.
 */
function useThirdPersonCameraLoop({ targetRef, castObstructionRay = null }) {
  const { camera } = useThree();

  const angles = useRef({
    yaw: 0,
    pitch: 0.28
  });

  const distanceRef = useRef(GameState.getState().settings?.cameraDistance || 7.2);
  const smoothedDistRef = useRef(GameState.getState().settings?.cameraDistance || 7.2);
  const currentCamPos = useRef(new THREE.Vector3(0, 5, 28));
  const currentTargetPos = useRef(new THREE.Vector3(0, 1.5, 21.5));
  const tempWorldPos = useRef(new THREE.Vector3());
  const tempIdealCamPos = useRef(new THREE.Vector3());
  const tempRayDir = useRef(new THREE.Vector3());
  const initializedRef = useRef(false);

  useEffect(() => {
    const handleWheel = (e) => {
      if (GameState.getState().currentScene === 'playing' && !CinematicCamera.isActive()) {
        const delta = e.deltaY * 0.005;
        distanceRef.current = Math3D.clamp(distanceRef.current + delta, 3.5, 12.0);
      }
    };

    const handleTouchCamera = (e) => {
      if (GameState.getState().currentScene === 'playing' && !CinematicCamera.isActive()) {
        const { dx, dy } = e.detail;
        const invertSign = GameState.getState().settings?.invertY ? -1 : 1;
        angles.current.yaw -= dx;
        angles.current.pitch = Math3D.clamp(angles.current.pitch + dy * invertSign, -0.2, 1.15);
        TutorialManager.trackCameraDelta(Math.abs(dx) + Math.abs(dy));
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('aervyn:touch-camera', handleTouchCamera);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('aervyn:touch-camera', handleTouchCamera);
    };
  }, []);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (CinematicCamera.isActive()) {
      CinematicCamera.update(camera, delta);
      return;
    }

    if (!targetRef.current) return;
    if (GameState.getState().currentScene !== 'playing') return;

    // 1. Consume mouse / gamepad look deltas
    const mouseDelta = DesktopControls.consumeMouseDelta();
    const gpLook = GamepadManager.consumeLookDelta(delta);
    const totalLookDelta =
      Math.abs(mouseDelta.x) + Math.abs(mouseDelta.y) + Math.abs(gpLook.x) + Math.abs(gpLook.y);
    if (totalLookDelta > 0) {
      TutorialManager.trackCameraDelta(totalLookDelta);
    }
    angles.current.yaw -= mouseDelta.x + gpLook.x;
    angles.current.pitch = Math3D.clamp(angles.current.pitch + mouseDelta.y + gpLook.y, -0.2, 1.15);

    // 2. Read world-space character anchor (works for both Rapier child group and Kinematic group)
    if (typeof targetRef.current.getWorldPosition === 'function') {
      targetRef.current.getWorldPosition(tempWorldPos.current);
    } else {
      tempWorldPos.current.copy(targetRef.current.position);
    }

    const targetX = tempWorldPos.current.x;
    const targetY = tempWorldPos.current.y + 1.42;
    const targetZ = tempWorldPos.current.z;

    if (!initializedRef.current) {
      currentTargetPos.current.set(targetX, targetY, targetZ);
      const initDist = distanceRef.current;
      const hDist = initDist * Math.cos(angles.current.pitch);
      const vDist = initDist * Math.sin(angles.current.pitch);
      currentCamPos.current.set(
        targetX + hDist * Math.sin(angles.current.yaw),
        targetY + vDist,
        targetZ + hDist * Math.cos(angles.current.yaw)
      );
      initializedRef.current = true;
    } else {
      // Stable camera during jumping: horizontal follows briskly, vertical smooths jumps & landings
      const isGrounded = GameState.state.player?.isGrounded ?? true;
      const verticalLambda = isGrounded ? 10.5 : 5.2;
      currentTargetPos.current.x = Math3D.damp(currentTargetPos.current.x, targetX, 14, delta);
      currentTargetPos.current.z = Math3D.damp(currentTargetPos.current.z, targetZ, 14, delta);
      currentTargetPos.current.y = Math3D.damp(currentTargetPos.current.y, targetY, verticalLambda, delta);
    }

    // 3. Spherical camera coordinates
    const desiredDist = distanceRef.current;
    const horizontalDist = desiredDist * Math.cos(angles.current.pitch);
    const verticalDist = desiredDist * Math.sin(angles.current.pitch);

    const idealX = currentTargetPos.current.x + horizontalDist * Math.sin(angles.current.yaw);
    let idealY = currentTargetPos.current.y + verticalDist;
    const idealZ = currentTargetPos.current.z + horizontalDist * Math.cos(angles.current.yaw);

    // Ground clearance clamp relative to character elevation (supports Underground Crypt & Sky Islands)
    const minFloorY = tempWorldPos.current.y + 0.35;
    if (idealY < minFloorY) idealY = minFloorY;

    tempIdealCamPos.current.set(idealX, idealY, idealZ);
    Math3D.subVec3(tempIdealCamPos.current, currentTargetPos.current, tempRayDir.current);
    const fullRayDist = Math3D.lengthVec3(tempRayDir.current);

    // 4. Physical Raycast Obstruction & Wall Clipping Prevention
    let obstructedDist = fullRayDist;
    let isObstructed = false;

    if (castObstructionRay && fullRayDist > 0.2) {
      Math3D.normalizeVec3(tempRayDir.current, tempRayDir.current);
      const hitDist = castObstructionRay(currentTargetPos.current, tempRayDir.current, fullRayDist);
      if (hitDist !== null && hitDist < obstructedDist) {
        obstructedDist = Math.max(1.35, hitDist - 0.35);
        isObstructed = true;
      }
    }

    // Also run CollisionSystem AABB ray guard
    const aabbClip = CollisionSystem.clipCameraRay(currentTargetPos.current, tempIdealCamPos.current, 0.38);
    if (aabbClip.clipped) {
      const clipDist = Math3D.distance3D(currentTargetPos.current, aabbClip);
      if (clipDist < obstructedDist) {
        obstructedDist = Math.max(1.35, clipDist);
        isObstructed = true;
      }
    }

    // Pull in rapidly when obstructed, ease back smoothly when clear
    const distLambda = isObstructed ? 22 : 6.5;
    smoothedDistRef.current = Math3D.damp(smoothedDistRef.current, obstructedDist, distLambda, delta);

    if (fullRayDist > 0.01) {
      Math3D.normalizeVec3(tempRayDir.current, tempRayDir.current);
      tempIdealCamPos.current
        .copy(currentTargetPos.current)
        .addScaledVector(tempRayDir.current, smoothedDistRef.current);
    }

    if (tempIdealCamPos.current.y < minFloorY) {
      tempIdealCamPos.current.y = minFloorY;
    }

    // 5. Smooth camera position follow
    Math3D.dampVec3(currentCamPos.current, tempIdealCamPos.current, 14, delta);
    camera.position.copy(currentCamPos.current);
    camera.lookAt(currentTargetPos.current);

    GameState.state.cameraYaw = angles.current.yaw;
  });
}

function RapierThirdPersonCamera({ targetRef }) {
  const { world, rapier } = useRapier();

  useThirdPersonCameraLoop({
    targetRef,
    castObstructionRay: (origin, dir, maxDist) => {
      if (!world || !rapier) return null;
      const ray = new rapier.Ray(
        { x: origin.x, y: origin.y, z: origin.z },
        { x: dir.x, y: dir.y, z: dir.z }
      );
      const hit = world.castRay(
        ray,
        maxDist,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        (collider) => !collider.isSensor() && collider.shape.type !== rapier.ShapeType.Capsule
      );
      return hit ? (hit.toi ?? hit.timeOfImpact ?? null) : null;
    }
  });

  return null;
}

function StandardThirdPersonCamera({ targetRef }) {
  useThirdPersonCameraLoop({ targetRef });
  return null;
}

export default function ThirdPersonCamera({ targetRef, physicsMode = 'rapier' }) {
  if (physicsMode === 'rapier') {
    return <RapierThirdPersonCamera targetRef={targetRef} />;
  }
  return <StandardThirdPersonCamera targetRef={targetRef} />;
}
