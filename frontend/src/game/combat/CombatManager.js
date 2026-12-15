/**
 * AERVYN: Echoes of Time - Combat & Locomotion Combat Manager
 * Modular combat framework supporting Primary Chrono Strike, Temporal Shield Block,
 * Chrono Dash / Dodge, hit reaction, stagger states, and spatial hit registration.
 */

import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';

function emitCombatEvent(eventName, detail) {
  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  }
}

class CombatManagerSystem {
  constructor() {
    this.isAttacking = false;
    this.isHeavyAttacking = false;
    this.isBlocking = false;
    this.isDodging = false;
    this.lastAttackTime = 0;
    this.lastHeavyTime = 0;
    this.lastDodgeTime = 0;
    this.attackCooldown = 320; // ms
    this.heavyCooldown = 780; // ms
    this.dodgeCooldown = 1200; // ms
    this.damageFloaters = [];
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    for (const sub of this.subscribers) {
      sub({
        isAttacking: this.isAttacking,
        isHeavyAttacking: this.isHeavyAttacking,
        isBlocking: this.isBlocking,
        isDodging: this.isDodging,
        floaters: [...this.damageFloaters]
      });
    }
  }

  // 1. Primary Chrono Strike
  triggerAttack(playerPos, playerRotation) {
    const now = performance.now();
    if (now - this.lastAttackTime < this.attackCooldown) return false;
    if (this.isDodging || this.isHeavyAttacking) return false;

    this.lastAttackTime = now;
    this.isAttacking = true;

    // Gain 6 Chrono energy on swinging
    GameState.addChronoEnergy(6);
    AudioSystem.playPlayerAttack();

    const posArr = Array.isArray(playerPos)
      ? playerPos
      : playerPos
      ? [playerPos.x, playerPos.y, playerPos.z]
      : [0, 0, 0];

    // Broadcast attack event for animations and enemy hit-detection
    emitCombatEvent('aervyn:combat-attack', {
      type: 'primary',
      position: posArr,
      rotation: playerRotation || 0,
      range: 3.4,
      damage: 22,
      knockback: 3.5,
      breaksArmor: false,
      timestamp: now
    });

    setTimeout(() => {
      this.isAttacking = false;
      this.notify();
    }, 280);

    this.notify();
    return true;
  }

  // 1b. Heavy Chrono Cleave (Armor Breaker)
  triggerHeavyAttack(playerPos, playerRotation) {
    const now = performance.now();
    if (now - this.lastHeavyTime < this.heavyCooldown) return false;
    if (this.isDodging) return false;

    const currentStamina = GameState.getState().player?.stamina ?? 0;
    if (currentStamina < 18) {
      return false;
    }

    GameState.state.player.stamina = Math.max(0, currentStamina - 18);
    GameState.notify();

    this.lastHeavyTime = now;
    this.lastAttackTime = now;
    this.isHeavyAttacking = true;
    this.isAttacking = true;

    GameState.addChronoEnergy(12);
    AudioSystem.playPlayerAttack();

    const posArr = Array.isArray(playerPos)
      ? playerPos
      : playerPos
      ? [playerPos.x, playerPos.y, playerPos.z]
      : [0, 0, 0];

    emitCombatEvent('aervyn:combat-attack', {
      type: 'heavy',
      position: posArr,
      rotation: playerRotation || 0,
      range: 4.2,
      damage: 42,
      knockback: 6.0,
      breaksArmor: true,
      timestamp: now
    });
    emitCombatEvent('aervyn:vfx-artifact', {
      position: [posArr[0], posArr[1] + 0.9, posArr[2]],
      color: '#F5B942'
    });

    setTimeout(() => {
      this.isHeavyAttacking = false;
      this.isAttacking = false;
      this.notify();
    }, 420);

    this.notify();
    return true;
  }

  // 2. Temporal Shield Block
  setBlocking(active) {
    if (this.isBlocking === active) return;
    this.isBlocking = active;
    GameState.setPlayerBlocking(active);

    if (active) {
      AudioSystem.playPlayerBlock();
      emitCombatEvent('aervyn:combat-block-start');
    } else {
      emitCombatEvent('aervyn:combat-block-end');
    }
    this.notify();
  }

  // 3. Chrono Dash / Dodge
  triggerDodge(playerPos, moveDirection) {
    const now = performance.now();
    if (now - this.lastDodgeTime < this.dodgeCooldown) return false;
    if (GameState.getState().player.chronoEnergy < 15) return false;

    // Deduct 15 energy
    GameState.consumeChronoEnergy(15);
    this.lastDodgeTime = now;
    this.isDodging = true;

    // Grant 550ms invulnerability
    GameState.setPlayerInvulnerable(true, 550);
    AudioSystem.playPlayerDodge();

    const posArr = Array.isArray(playerPos)
      ? playerPos
      : playerPos
      ? [playerPos.x, playerPos.y, playerPos.z]
      : [0, 0, 0];

    emitCombatEvent('aervyn:combat-dodge', {
      position: posArr,
      direction: moveDirection || [0, 0, -1],
      duration: 550,
      speed: 16.0
    });

    setTimeout(() => {
      this.isDodging = false;
      this.notify();
    }, 550);

    this.notify();
    return true;
  }

  // 4. Enemy Hit Registration & Damage Calculation
  registerEnemyHit(enemy, attackDamage = 20, isCrit = false) {
    const finalDamage = isCrit ? Math.round(attackDamage * 1.8) : attackDamage;
    const remainingHp = Math.max(0, enemy.health - finalDamage);

    // Audio & Floater
    AudioSystem.playEnemyHurt();
    this.spawnDamageFloater(enemy.position, finalDamage, isCrit ? '#F5B942' : '#00D9FF');

    // Return updated enemy state
    return {
      damageDealt: finalDamage,
      remainingHp,
      isDead: remainingHp <= 0,
      isStaggered: true
    };
  }

  // 5. Floating Combat Text
  spawnDamageFloater(worldPos, text, color = '#00D9FF') {
    const floater = {
      id: Math.random().toString(36).substring(2, 9),
      position: [...worldPos],
      text: typeof text === 'number' ? `-${text}` : text,
      color,
      createdAt: performance.now()
    };

    this.damageFloaters.push(floater);
    emitCombatEvent('aervyn:combat-floater', floater);

    setTimeout(() => {
      this.damageFloaters = this.damageFloaters.filter((f) => f.id !== floater.id);
      this.notify();
    }, 1100);

    this.notify();
  }
}

export const CombatManager = new CombatManagerSystem();
export default CombatManager;
