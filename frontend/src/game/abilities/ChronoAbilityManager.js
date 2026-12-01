/**
 * AERVYN: Echoes of Time - Chrono Energy & Temporal Ability Manager
 * Controls ability unlocking, energy consumption, cooldown tracking,
 * and active status effects (Time Pulse, Temporal Slow, Time Freeze, Reveal).
 */

import GameState from '../engine/GameState';
import AudioSystem from '../systems/AudioSystem';
import api from '../../services/api';

export const CHRONO_ABILITIES = {
  time_pulse: {
    id: 'time_pulse',
    name: 'Time Pulse',
    key: '1',
    energyCost: 25,
    cooldownSeconds: 6,
    radius: 7.5,
    damage: 28,
    color: '#00D9FF',
    icon: 'Zap',
    description: 'Expels a radial temporal shockwave that staggers and damages all nearby enemies.'
  },
  temporal_slow: {
    id: 'temporal_slow',
    name: 'Temporal Slow',
    key: '2',
    energyCost: 35,
    cooldownSeconds: 12,
    durationSeconds: 5.5,
    radius: 14.0,
    slowFactor: 0.35, // Enemies move at 35% speed
    color: '#F5B942',
    icon: 'Clock',
    description: 'Distorts local spacetime in a 14m sphere, drastically slowing enemies and hazards.'
  },
  chrono_dash: {
    id: 'chrono_dash',
    name: 'Chrono Dash',
    key: 'Q',
    energyCost: 15,
    cooldownSeconds: 2.2,
    durationSeconds: 0.5,
    color: '#38BDF8',
    icon: 'Move',
    description: 'Rapid phase-shift dash through the continuum granting brief invulnerability.'
  },
  time_freeze: {
    id: 'time_freeze',
    name: 'Time Freeze',
    key: '3',
    energyCost: 50,
    cooldownSeconds: 18,
    durationSeconds: 4.0,
    radius: 9.0,
    color: '#C084FC',
    icon: 'Snowflake',
    description: 'Petrifies timeline flow around the player, locking all enemies into temporal stasis.'
  },
  temporal_reveal: {
    id: 'temporal_reveal',
    name: 'Temporal Reveal',
    key: '4',
    energyCost: 25,
    cooldownSeconds: 10,
    durationSeconds: 8.0,
    color: '#EC4899',
    icon: 'Eye',
    description: 'Attunes your vision to the continuum, revealing hidden phase bridges and ancient mechanisms.'
  }
};

class ChronoAbilityManagerSystem {
  constructor() {
    this.cooldowns = {
      time_pulse: 0,
      temporal_slow: 0,
      chrono_dash: 0,
      time_freeze: 0,
      temporal_reveal: 0
    };

    this.activeEffects = {
      temporalSlow: false,
      temporalSlowRemaining: 0,
      timeFreeze: false,
      timeFreezeRemaining: 0,
      temporalReveal: false,
      temporalRevealRemaining: 0
    };

    this.subscribers = new Set();
    this.regenInterval = null;

    // Start passive energy regeneration (4 energy / sec)
    if (typeof window !== 'undefined') {
      this.startPassiveRegen();
    }
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  notify() {
    for (const sub of this.subscribers) {
      sub({
        cooldowns: { ...this.cooldowns },
        activeEffects: { ...this.activeEffects },
        unlocked: GameState.getState().unlockedAbilities || ['time_pulse', 'chrono_dash']
      });
    }
  }

  startPassiveRegen() {
    if (this.regenInterval) clearInterval(this.regenInterval);
    this.regenInterval = setInterval(() => {
      const state = GameState.getState();
      if (state.currentScene === 'playing') {
        // Regenerate 2 energy every 500ms
        GameState.addChronoEnergy(2);

        // Update active status effects
        let changed = false;
        if (this.activeEffects.temporalSlowRemaining > 0) {
          this.activeEffects.temporalSlowRemaining -= 0.5;
          if (this.activeEffects.temporalSlowRemaining <= 0) {
            this.activeEffects.temporalSlow = false;
            changed = true;
          }
        }

        if (this.activeEffects.timeFreezeRemaining > 0) {
          this.activeEffects.timeFreezeRemaining -= 0.5;
          if (this.activeEffects.timeFreezeRemaining <= 0) {
            this.activeEffects.timeFreeze = false;
            changed = true;
          }
        }

        if (this.activeEffects.temporalRevealRemaining > 0) {
          this.activeEffects.temporalRevealRemaining -= 0.5;
          if (this.activeEffects.temporalRevealRemaining <= 0) {
            this.activeEffects.temporalReveal = false;
            changed = true;
          }
        }

        // Tick down active ability cooldowns continuously every 500ms
        for (const key of Object.keys(this.cooldowns)) {
          if (this.cooldowns[key] > 0) {
            this.cooldowns[key] = Math.max(0, Number((this.cooldowns[key] - 0.5).toFixed(2)));
            changed = true;
          }
        }

        if (changed) this.notify();
      }
    }, 500);
  }

  updateCooldowns(deltaSeconds) {
    let changed = false;
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] = Math.max(0, this.cooldowns[key] - deltaSeconds);
        changed = true;
      }
    }
    if (changed) this.notify();
  }

  // Trigger Chrono Ability by ID
  triggerAbility(abilityId, playerPos) {
    const ability = CHRONO_ABILITIES[abilityId];
    if (!ability) return false;

    // 1. Check if unlocked
    const unlocked = GameState.getState().unlockedAbilities || ['time_pulse', 'chrono_dash'];
    if (!unlocked.includes(abilityId)) {
      console.warn(`[ChronoAbility] ${ability.name} is not unlocked yet.`);
      return false;
    }

    // 2. Check Cooldown
    if (this.cooldowns[abilityId] > 0) {
      console.warn(`[ChronoAbility] ${ability.name} on cooldown (${this.cooldowns[abilityId].toFixed(1)}s).`);
      return false;
    }

    // 3. Check Energy
    const currentEnergy = GameState.getState().player.chronoEnergy;
    if (currentEnergy < ability.energyCost) {
      AudioSystem.playWarning?.();
      return false;
    }

    // Consume Energy & Set Cooldown
    GameState.consumeChronoEnergy(ability.energyCost);
    this.cooldowns[abilityId] = ability.cooldownSeconds;
    this.notify();

    const statePos = GameState.getState().player?.position;
    const pPos = playerPos
      ? [playerPos.x ?? playerPos[0] ?? 0, playerPos.y ?? playerPos[1] ?? 0, playerPos.z ?? playerPos[2] ?? 0]
      : Array.isArray(statePos)
      ? statePos
      : [0, 0, 0];

    // 4. Execute Ability-specific Mechanics
    switch (abilityId) {
      case 'time_pulse':
        AudioSystem.playAbilityTimePulse();
        window.dispatchEvent(
          new CustomEvent('aervyn:ability-time-pulse', {
            detail: { position: pPos, radius: ability.radius, damage: ability.damage }
          })
        );
        break;

      case 'temporal_slow':
        AudioSystem.playAbilityTemporalSlow();
        this.activeEffects.temporalSlow = true;
        this.activeEffects.temporalSlowRemaining = ability.durationSeconds;
        window.dispatchEvent(
          new CustomEvent('aervyn:ability-temporal-slow', {
            detail: { position: pPos, radius: ability.radius, duration: ability.durationSeconds }
          })
        );
        break;

      case 'time_freeze':
        AudioSystem.playAbilityTimeFreeze();
        this.activeEffects.timeFreeze = true;
        this.activeEffects.timeFreezeRemaining = ability.durationSeconds;
        window.dispatchEvent(
          new CustomEvent('aervyn:ability-time-freeze', {
            detail: { position: pPos, radius: ability.radius, duration: ability.durationSeconds }
          })
        );
        break;

      case 'temporal_reveal':
        AudioSystem.playAbilityReveal?.();
        this.activeEffects.temporalReveal = true;
        this.activeEffects.temporalRevealRemaining = ability.durationSeconds;
        window.dispatchEvent(
          new CustomEvent('aervyn:ability-temporal-reveal', {
            detail: { duration: ability.durationSeconds }
          })
        );
        break;

      default:
        break;
    }

    if (typeof window !== 'undefined' && localStorage.getItem('aervyn_token')) {
      api.post('/live-ops/actions', {
        objective_type: 'USE_ABILITY',
        world_id: GameState.getState().worldId || 'world_1',
        delta: 1
      }).catch(() => {});
    }

    this.notify();
    return true;
  }

  // Attempt server-side ability unlock
  async unlockAbilityViaServer(abilityId, worldId) {
    try {
      const res = await api.post('/game/ability/unlock', {
        ability_id: abilityId,
        world_id: worldId,
        save_slot: GameState.getState().saveSlot || 1
      });
      if (res.data?.unlocked_abilities) {
        GameState.setUnlockedAbilities(res.data.unlocked_abilities);
        this.notify();
      }
      return res.data;
    } catch (e) {
      console.warn(`[ChronoAbility] Backend unlock rejected:`, e.response?.data?.message || e.message);
      return null;
    }
  }
}

export const ChronoAbilityManager = new ChronoAbilityManagerSystem();
export default ChronoAbilityManager;
