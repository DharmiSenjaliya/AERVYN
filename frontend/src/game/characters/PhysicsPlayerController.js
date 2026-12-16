/**
 * AERVYN: Echoes of Time - Rapier Physics-Driven Third-Person Character Controller
 * - Uses Rapier RigidBody velocity, gravity, friction, and raycast ground/slope detection
 * - Uses Math3D vectors, dot/cross products, plane slope projection, and Quaternion SLERP
 * - Supports walking, sprinting, stamina, jumping, mid-air Chrono double-jump,
 *   air control, slope anti-slide, landing impact detection, and safe checkpoint respawn
 */

import * as THREE from 'three';
import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import * as Math3D from '../math/Math3D';
import {
  SHARED_PHYSICS_CONSTANTS,
  getWorldPhysicsProfile,
  detectWorldSurfaceType
} from '../physics/WorldPhysicsConfig';

function emitVFX(eventName, detail) {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
}

export class PhysicsPlayerController {
  constructor() {
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.isGrounded = true;
    this.wasGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.prevJumpPressed = false;
    this.canDoubleJump = true;

    this.facingQuat = new THREE.Quaternion();
    Math3D.directionToQuaternion(0, -1, this.facingQuat);
    this.targetQuat = this.facingQuat.clone();
    this.characterRotation = Math.PI;

    this.slopeAngleRad = 0;
    this.surfaceNormal = new THREE.Vector3(0, 1, 0);
    this.maxWalkableSlopeRad = (SHARED_PHYSICS_CONSTANTS.maxWalkableSlopeDeg * Math.PI) / 180;

    this.landingTimer = 0;
    this.landingDuration = 0.24;
    this.landingIntensity = 0;
    this.peakFallSpeed = 0;
    this.isTurning = false;

    this.isInteracting = false;
    this.interactTimer = 0;
    this.isDodging = false;
    this.dodgeTimer = 0;
    this.dodgeDir = new THREE.Vector3(0, 0, -1);
    this.knockbackTimer = 0;
    this.knockbackVel = new THREE.Vector3(0, 0, 0);

    this.stamina = GameState.state.player.stamina ?? 100;
    this.maxStamina = GameState.state.player.maxStamina ?? 100;
    this.sprintExhausted = false;
    this._lastBroadcastStamina = Math.round(this.stamina);
    this._footstepVfxTimer = 0;

    // Pre-allocated scratch vectors for 0-GC 60fps updates
    this._camForward = new THREE.Vector3();
    this._camRight = new THREE.Vector3();
    this._moveDir = new THREE.Vector3();
    this._slopeMove = new THREE.Vector3();
  }

  triggerInteractAnimation() {
    this.isInteracting = true;
    this.interactTimer = 0.55;
  }

  applyKnockback(dirX = 0, dirZ = 1, strength = 6.0, lift = 2.0) {
    if (this.isDodging) return;
    const len = Math.hypot(dirX, dirZ) || 1;
    const clampedStrength = Math3D.clamp(strength, 1.0, 7.5);
    this.knockbackVel.set((dirX / len) * clampedStrength, Math3D.clamp(lift, 0, 3.0), (dirZ / len) * clampedStrength);
    this.knockbackTimer = 0.22;
  }

  triggerDodge(visualGroup) {
    if (this.isDodging || this.stamina < 15) return false;
    this.stamina = Math.max(0, this.stamina - 15);
    this.syncStaminaToState();

    if (Math3D.lengthXZ(this.velocity) > 0.25) {
      this.dodgeDir.set(this.velocity.x, 0, this.velocity.z).normalize();
    } else if (visualGroup) {
      this.dodgeDir.set(0, 0, 1).applyQuaternion(visualGroup.quaternion).normalize();
    } else {
      this.dodgeDir.set(-Math.sin(this.characterRotation), 0, -Math.cos(this.characterRotation));
    }

    this.isDodging = true;
    this.dodgeTimer = 0.28;
    AudioSystem.playPlayerDodge();
    GameState.setPlayerInvulnerable(450);
    return true;
  }

  syncStaminaToState() {
    const rounded = Math.round(this.stamina);
    GameState.state.player.stamina = this.stamina;
    if (rounded !== this._lastBroadcastStamina) {
      this._lastBroadcastStamina = rounded;
      GameState.notify();
    }
  }

  /**
   * Cast a Rapier ray straight down from capsule center to measure ground distance and surface normal.
   */
  detectGround(body, world, rapier) {
    const pos = body.translation();
    const origin = { x: pos.x, y: pos.y + 0.58, z: pos.z };
    const ray = new rapier.Ray(origin, { x: 0, y: -1, z: 0 });
    const maxToi = 0.78;

    const hit = world.castRayAndGetNormal(
      ray,
      maxToi,
      true,
      undefined,
      undefined,
      undefined,
      body,
      (collider) => !collider.isSensor()
    );

    if (!hit) {
      return { grounded: false, normal: Math3D.WORLD_UP, slopeRad: 0, distance: maxToi };
    }

    const n = hit.normal || { x: 0, y: 1, z: 0 };
    const toi = hit.toi ?? hit.timeOfImpact ?? maxToi;
    this.surfaceNormal.set(n.x, n.y, n.z).normalize();
    const slopeRad = Math3D.computeSlopeAngleRad(this.surfaceNormal);

    // Capsule bottom sits at y = pos.y; ray starts at pos.y + 0.58 -> ground contact at toi ~ 0.58
    const grounded = toi <= 0.68 && slopeRad <= this.maxWalkableSlopeRad;
    return {
      grounded,
      normal: this.surfaceNormal,
      slopeRad,
      distance: toi
    };
  }

  respawnAtCheckpoint(body) {
    const gs = GameState.getState();
    const profile = getWorldPhysicsProfile(gs.worldId);
    const cp = gs.checkpoint?.position || profile.spawn;
    const safeY = Math.max(0.35, (cp[1] || 0) + 0.45);
    body.setTranslation({ x: cp[0] || 0, y: safeY, z: cp[2] ?? profile.spawn[2] }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    this.velocity.set(0, 0, 0);
    this.knockbackTimer = 0;
    this.isGrounded = false;
    this.peakFallSpeed = 0;

    GameState.damagePlayer(15);
    AudioSystem.playUIError?.();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('aervyn:notify', {
          detail: {
            type: 'warning',
            title: 'TEMPORAL RECALL',
            message: 'Restored to last safe checkpoint anchor.',
            duration: 2400
          }
        })
      );
    }
  }

  update(body, visualGroup, movementInput, rawDelta, { world, rapier }) {
    if (!body || !world || !rapier) return 'idle';

    const delta = Math.min(rawDelta, 0.05);
    const { forward, right, sprint, jump } = movementInput;
    const isMoving = Math.abs(forward) > 0.02 || Math.abs(right) > 0.02;
    const jumpJustPressed = Boolean(jump && !this.prevJumpPressed);
    this.prevJumpPressed = Boolean(jump);

    if (jumpJustPressed) {
      this.jumpBufferTimer = SHARED_PHYSICS_CONSTANTS.jumpBuffer;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    // 1. Timers
    if (this.isInteracting) {
      this.interactTimer -= delta;
      if (this.interactTimer <= 0) this.isInteracting = false;
    }
    if (this.isDodging) {
      this.dodgeTimer -= delta;
      if (this.dodgeTimer <= 0) this.isDodging = false;
    }
    if (this.knockbackTimer > 0) {
      this.knockbackTimer = Math.max(0, this.knockbackTimer - delta);
    }
    if (this.landingTimer > 0) {
      this.landingTimer = Math.max(0, this.landingTimer - delta);
    }

    // 2. Ground & Slope Detection via Rapier Raycast
    const pos = body.translation();
    const linvel = body.linvel();
    const groundInfo = this.detectGround(body, world, rapier);
    this.wasGrounded = this.isGrounded;
    this.isGrounded = groundInfo.grounded && linvel.y <= 3.5;
    this.slopeAngleRad = groundInfo.slopeRad;

    if (this.isGrounded) {
      this.coyoteTimer = SHARED_PHYSICS_CONSTANTS.coyoteTime;
      this.canDoubleJump = true;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
      if (linvel.y < this.peakFallSpeed) {
        this.peakFallSpeed = linvel.y;
      }
    }

    // Landing transition feedback
    if (!this.wasGrounded && this.isGrounded) {
      const impactSpeed = Math.abs(this.peakFallSpeed);
      this.peakFallSpeed = 0;
      if (impactSpeed > 2.8) {
        this.landingTimer = this.landingDuration;
        this.landingIntensity = Math3D.clamp(impactSpeed / 14, 0.25, 1.0);
        AudioSystem.playLanding(this.landingIntensity * 1.4);
        emitVFX('aervyn:vfx-land', {
          position: [pos.x, pos.y + 0.04, pos.z],
          intensity: this.landingIntensity * 1.4
        });
      }
    }

    // 3. Fall Out-of-Bounds / Chasm Respawn
    const activeWorldId = GameState.state.worldId || 'world_1';
    const worldProfile = getWorldPhysicsProfile(activeWorldId);
    if (
      !Number.isFinite(pos.x) ||
      !Number.isFinite(pos.y) ||
      !Number.isFinite(pos.z) ||
      pos.y < worldProfile.fallThresholdY
    ) {
      this.respawnAtCheckpoint(body);
      return 'fall';
    }

    // 4. Stamina Drain & Recovery
    const canSprint = Boolean(sprint && isMoving && !this.sprintExhausted && this.stamina > 0);
    if (canSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * delta);
      if (this.stamina <= 0.1) {
        this.stamina = 0;
        this.sprintExhausted = true;
      }
    } else {
      const regenRate = isMoving ? 15 : 24;
      this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * delta);
      if (this.sprintExhausted && this.stamina >= 20) {
        this.sprintExhausted = false;
      }
    }
    this.syncStaminaToState();

    // 5. Camera-Relative Movement Vector (Cross Product Basis)
    const cameraYaw = GameState.state.cameraYaw || 0;
    Math3D.computeCameraBasis(cameraYaw, this._camForward, this._camRight);

    const rawMag = Math.sqrt(forward * forward + right * right);
    const analogScale = isMoving ? Math.min(1, rawMag) : 0;
    const maxSpeed = (canSprint ? SHARED_PHYSICS_CONSTANTS.sprintSpeed : SHARED_PHYSICS_CONSTANTS.walkSpeed) * analogScale;

    if (isMoving) {
      const invLen = 1 / (rawMag || 1);
      const nf = forward * invLen;
      const nr = right * invLen;
      this._moveDir
        .set(
          this._camForward.x * nf + this._camRight.x * nr,
          0,
          this._camForward.z * nf + this._camRight.z * nr
        )
        .normalize();

      // Quaternion-based smooth rotation & sharp turn detection
      const turnDelta = Math3D.signedTurnDelta(this.facingQuat, this._moveDir.x, this._moveDir.z);
      this.isTurning = this.isGrounded && Math.abs(turnDelta) > 0.85;

      Math3D.directionToQuaternion(this._moveDir.x, this._moveDir.z, this.targetQuat);
      Math3D.slerpQuaternion(this.facingQuat, this.targetQuat, 13.5, delta);

      const forwardWorld = Math3D.extractWorldDirection(this.facingQuat, new THREE.Vector3(0, 0, 1));
      this.characterRotation = Math.atan2(forwardWorld.x, forwardWorld.z);

      if (visualGroup) {
        visualGroup.quaternion.copy(this.facingQuat);
      }

      if (this.isGrounded) {
        const surface = detectWorldSurfaceType(activeWorldId, pos.x, pos.z, pos.y);
        AudioSystem.playFootstep(canSprint, surface);
        this._footstepVfxTimer -= delta;
        if (this._footstepVfxTimer <= 0) {
          this._footstepVfxTimer = canSprint ? 0.24 : 0.38;
          emitVFX('aervyn:vfx-footstep', {
            position: [pos.x, pos.y + 0.04, pos.z],
            isSprinting: canSprint,
            surface
          });
        }
      }
    } else {
      this.isTurning = false;
    }

    // 6. Velocity, Slope Projection & Anti-Slide Friction
    let nextVx;
    let nextVy = linvel.y;
    let nextVz;

    if (this.knockbackTimer > 0) {
      body.setGravityScale(1, true);
      nextVx = Math3D.damp(linvel.x, this.knockbackVel.x, 18.0, delta);
      nextVz = Math3D.damp(linvel.z, this.knockbackVel.z, 18.0, delta);
      if (this.knockbackVel.y > 0) {
        nextVy = Math.max(nextVy, this.knockbackVel.y);
        this.knockbackVel.y = 0;
      }
    } else if (this.isDodging) {
      nextVx = this.dodgeDir.x * 16.5;
      nextVz = this.dodgeDir.z * 16.5;
      body.setGravityScale(1, true);
    } else if (isMoving) {
      body.setGravityScale(1, true);
      const desiredX = this._moveDir.x * maxSpeed;
      const desiredZ = this._moveDir.z * maxSpeed;

      if (this.isGrounded && groundInfo.slopeRad > 0.03) {
        // Project movement vector onto terrain slope normal so hills climb smoothly without hopping
        this._slopeMove.set(desiredX, 0, desiredZ);
        Math3D.projectOntoPlane(this._slopeMove, groundInfo.normal, true, this._slopeMove);
        const accel = 14.0;
        nextVx = Math3D.damp(linvel.x, this._slopeMove.x, accel, delta);
        nextVz = Math3D.damp(linvel.z, this._slopeMove.z, accel, delta);
        // Gentle downward adhesion only while walking down slopes (never override upward jump)
        if (this._slopeMove.y < 0 && linvel.y > -2) {
          nextVy = Math.min(linvel.y, this._slopeMove.y);
        } else if (this._slopeMove.y > 0) {
          nextVy = Math.max(linvel.y, this._slopeMove.y * 0.92);
        }
      } else {
        const accel = this.isGrounded ? 14.0 : 5.5;
        nextVx = Math3D.damp(linvel.x, desiredX, accel, delta);
        nextVz = Math3D.damp(linvel.z, desiredZ, accel, delta);
      }
    } else {
      // Deceleration & Slope Anti-Slide
      const decel = this.isGrounded ? 16.0 : 1.6;
      nextVx = Math3D.damp(linvel.x, 0, decel, delta);
      nextVz = Math3D.damp(linvel.z, 0, decel, delta);

      if (this.isGrounded && groundInfo.slopeRad <= this.maxWalkableSlopeRad) {
        // Prevent unrealistic downward sliding or slope-hop on walkable slopes when stationary
        body.setGravityScale(0, true);
        if (Math.abs(nextVx) < 0.05) nextVx = 0;
        if (Math.abs(nextVz) < 0.05) nextVz = 0;
        if (nextVy < 3.0) nextVy = 0;
      } else {
        body.setGravityScale(1, true);
      }
    }

    // 7. Jumping & Chrono Double-Jump Impulse
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      body.setGravityScale(1, true);
      nextVy = SHARED_PHYSICS_CONSTANTS.jumpSpeed;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.landingTimer = 0;
      this.stamina = Math.max(0, this.stamina - 6);
      this.syncStaminaToState();
      AudioSystem.playJump();
      emitVFX('aervyn:vfx-jump', { position: [pos.x, pos.y + 0.05, pos.z], intensity: 1.0 });
    } else if (jumpJustPressed && !this.isGrounded && this.canDoubleJump && this.stamina >= 12) {
      // Compatible Chrono Double Jump when airborne
      body.setGravityScale(1, true);
      nextVy = SHARED_PHYSICS_CONSTANTS.doubleJumpSpeed;
      this.canDoubleJump = false;
      this.jumpBufferTimer = 0;
      this.stamina = Math.max(0, this.stamina - 12);
      this.syncStaminaToState();
      AudioSystem.playJump();
      emitVFX('aervyn:vfx-jump', { position: [pos.x, pos.y + 0.05, pos.z], intensity: 0.85 });
    }

    body.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true);
    this.velocity.set(nextVx, nextVy, nextVz);

    // 8. Sync Telemetry & Resolve Animation State
    const updatedPos = body.translation();
    GameState.state.player.position = [updatedPos.x, updatedPos.y, updatedPos.z];
    GameState.state.player.velocity = [nextVx, nextVy, nextVz];
    GameState.state.player.rotation = this.characterRotation;
    GameState.state.player.isGrounded = this.isGrounded;
    GameState.state.player.isSprinting = canSprint;
    GameState.state.player.isMoving = isMoving;

    const animState = this.isInteracting
      ? 'interact'
      : !this.isGrounded
      ? nextVy < -1.8
        ? 'fall'
        : 'jump'
      : this.landingTimer > 0
      ? 'land'
      : this.isTurning && isMoving
      ? 'turn'
      : isMoving
      ? canSprint
        ? 'run'
        : 'walk'
      : 'idle';
    GameState.state.player.animation = animState;
    return animState;
  }
}

export default PhysicsPlayerController;
