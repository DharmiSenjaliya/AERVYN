/**
 * AERVYN: Echoes of Time - Enhanced Character Locomotion Controller
 * - Smooth acceleration/deceleration & camera-relative directional vectors
 * - Stamina drain/recovery & sprint exhaustion hysteresis
 * - Ground/platform height detection, gravity, jumping & landing impact tracking
 * - Smooth 3D collision resolution against world obstacles
 */

import * as THREE from 'three';
import GameState from '../engine/GameState';
import CollisionSystem from '../systems/CollisionSystem';
import AudioSystem from '../systems/AudioSystem';

function emitVFX(eventName, detail) {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
}

export class CharacterController {
  constructor() {
    this.currentVelocity = new THREE.Vector2(0, 0);
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.characterRotation = 0;
    this.targetRotation = 0;
    this.jumpForce = 11.2;
    this.gravity = 27.0;
    this.isInteracting = false;
    this.interactTimer = 0;
    this.isDodging = false;
    this.dodgeTimer = 0;
    this.dodgeDirection = new THREE.Vector2(0, 0);

    // Landing impact state
    this.landingTimer = 0;
    this.landingDuration = 0.22;
    this.landingIntensity = 0;

    // Stamina state
    this.stamina = GameState.state.player.stamina ?? 100;
    this.maxStamina = GameState.state.player.maxStamina ?? 100;
    this.sprintExhausted = false;
    this._lastBroadcastStamina = Math.round(this.stamina);
    this._footstepVfxTimer = 0;
  }

  triggerInteractAnimation() {
    this.isInteracting = true;
    this.interactTimer = 0.6;
  }

  triggerDodge(playerGroup) {
    if (this.isDodging) return false;
    if (this.stamina < 15) return false;

    this.stamina = Math.max(0, this.stamina - 15);
    this.syncStaminaToState();

    let dirX = this.currentVelocity.x;
    let dirZ = this.currentVelocity.y;
    const len = Math.sqrt(dirX * dirX + dirZ * dirZ);

    if (len > 0.1) {
      this.dodgeDirection.set(dirX / len, dirZ / len);
    } else {
      const rot = playerGroup ? playerGroup.rotation.y : this.characterRotation;
      this.dodgeDirection.set(-Math.sin(rot), -Math.cos(rot));
    }

    this.isDodging = true;
    this.dodgeTimer = 0.32;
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

  update(playerGroup, movementInput, rawDelta) {
    if (!playerGroup) return;

    // Clamp delta to prevent tunneling on frame hitches
    const delta = Math.min(rawDelta, 0.05);

    const { forward, right, sprint, jump } = movementInput;
    const isMoving = forward !== 0 || right !== 0;
    const rawMag = Math.sqrt(forward * forward + right * right);
    const analogScale = isMoving ? Math.min(1, rawMag) : 0;

    // 1. Stamina Drain & Recovery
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

    const targetSpeed = isMoving ? (canSprint ? 9.8 : 5.4) * analogScale : 0;

    // 2. Interaction, Dodge & Landing Timers
    if (this.isInteracting) {
      this.interactTimer -= delta;
      if (this.interactTimer <= 0) {
        this.isInteracting = false;
      }
    }

    if (this.isDodging) {
      this.dodgeTimer -= delta;
      if (this.dodgeTimer <= 0) {
        this.isDodging = false;
      }
    }

    if (this.landingTimer > 0) {
      this.landingTimer = Math.max(0, this.landingTimer - delta);
    }

    // 3. Camera-Relative Movement
    const cameraYaw = GameState.state.cameraYaw || 0;
    let targetMoveX = 0;
    let targetMoveZ = 0;

    if (isMoving) {
      const forwardX = -Math.sin(cameraYaw);
      const forwardZ = -Math.cos(cameraYaw);
      const rightX = -forwardZ;
      const rightZ = forwardX;

      const inputLen = Math.sqrt(forward * forward + right * right) || 1;
      const normForward = forward / inputLen;
      const normRight = right / inputLen;

      targetMoveX = (forwardX * normForward + rightX * normRight) * targetSpeed;
      targetMoveZ = (forwardZ * normForward + rightZ * normRight) * targetSpeed;

      this.targetRotation = Math.atan2(targetMoveX, targetMoveZ);

      if (this.isGrounded) {
        AudioSystem.playFootstep(canSprint, true);
        this._footstepVfxTimer -= delta;
        if (this._footstepVfxTimer <= 0) {
          this._footstepVfxTimer = canSprint ? 0.24 : 0.38;
          emitVFX('aervyn:vfx-footstep', {
            position: [playerGroup.position.x, playerGroup.position.y + 0.04, playerGroup.position.z],
            isSprinting: canSprint
          });
        }
      }
    }

    // Smooth Velocity Interpolation
    if (this.isDodging) {
      this.currentVelocity.x = this.dodgeDirection.x * 16.5;
      this.currentVelocity.y = this.dodgeDirection.y * 16.5;
    } else {
      const accelRate = isMoving ? 14.0 : 18.0;
      this.currentVelocity.x += (targetMoveX - this.currentVelocity.x) * Math.min(1, accelRate * delta);
      this.currentVelocity.y += (targetMoveZ - this.currentVelocity.y) * Math.min(1, accelRate * delta);
    }

    // Smooth Direction-based Character Rotation
    if (isMoving) {
      let diff = this.targetRotation - this.characterRotation;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.characterRotation += diff * Math.min(1, 14 * delta);
      playerGroup.rotation.y = this.characterRotation;
    }

    // 4. Horizontal Collision Resolution against World Obstacles
    const currX = playerGroup.position.x;
    const currY = playerGroup.position.y;
    const currZ = playerGroup.position.z;
    const resolved = CollisionSystem.resolveMovement(
      currX,
      currZ,
      currX + this.currentVelocity.x * delta,
      currZ + this.currentVelocity.y * delta,
      0.55,
      currY
    );

    if (
      !Number.isFinite(resolved.x) ||
      !Number.isFinite(resolved.z) ||
      Math.abs(resolved.x) > 65 ||
      resolved.z > 60 ||
      resolved.z < -115
    ) {
      const cp = GameState.getState().checkpoint?.position || [0, 0, 6];
      playerGroup.position.x = cp[0] || 0;
      playerGroup.position.z = cp[2] || 6;
    } else {
      playerGroup.position.x = resolved.x;
      playerGroup.position.z = resolved.z;
    }

    // 5. Vertical Physics (Ground Detection, Jumping, Gravity & Landing Behavior)
    const groundY = CollisionSystem.getGroundHeight(
      playerGroup.position.x,
      playerGroup.position.z,
      playerGroup.position.y
    );

    if (this.isGrounded) {
      if (jump) {
        this.verticalVelocity = this.jumpForce;
        this.isGrounded = false;
        this.landingTimer = 0;
        this.stamina = Math.max(0, this.stamina - 6);
        this.syncStaminaToState();
        playerGroup.position.y += this.verticalVelocity * delta;
        AudioSystem.playJump();
        emitVFX('aervyn:vfx-jump', {
          position: [playerGroup.position.x, playerGroup.position.y + 0.05, playerGroup.position.z],
          intensity: 1.0
        });
      } else if (playerGroup.position.y > groundY + 0.08) {
        // Walked off a raised surface -> enter freefall
        this.isGrounded = false;
        this.verticalVelocity = -0.5;
      } else {
        this.verticalVelocity = 0;
        playerGroup.position.y += (groundY - playerGroup.position.y) * Math.min(1, 18 * delta);
      }
    } else {
      this.verticalVelocity -= this.gravity * delta;
      playerGroup.position.y += this.verticalVelocity * delta;

      if (playerGroup.position.y <= groundY) {
        const impactSpeed = Math.abs(this.verticalVelocity);
        playerGroup.position.y = groundY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
        if (impactSpeed > 2.5) {
          this.landingTimer = this.landingDuration;
          this.landingIntensity = Math.min(1, impactSpeed / 14);
          emitVFX('aervyn:vfx-land', {
            position: [playerGroup.position.x, playerGroup.position.y + 0.04, playerGroup.position.z],
            intensity: Math.max(0.8, this.landingIntensity * 1.4)
          });
        }
        AudioSystem.playLanding();
      }
    }

    // 6. Update GameState Telemetry
    GameState.state.player.position = [
      playerGroup.position.x,
      playerGroup.position.y,
      playerGroup.position.z
    ];
    GameState.state.player.velocity = [this.currentVelocity.x, this.verticalVelocity, this.currentVelocity.y];
    GameState.state.player.rotation = this.characterRotation;
    GameState.state.player.isGrounded = this.isGrounded;
    GameState.state.player.isSprinting = canSprint;
    GameState.state.player.isMoving = isMoving;
    GameState.state.player.animation = this.isInteracting
      ? 'interact'
      : !this.isGrounded
      ? 'jump'
      : this.landingTimer > 0
      ? 'land'
      : isMoving
      ? canSprint
        ? 'run'
        : 'walk'
      : 'idle';
  }
}

export default CharacterController;
