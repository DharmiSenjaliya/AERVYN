/**
 * AERVYN: Echoes of Time - Enemy Archetypes & Definitions
 * Data-driven configurations for World 1, World 2, World 3, and Last Timeline.
 */

export const ENEMY_TYPES = {
  temporal_guardian: {
    id: 'temporal_guardian',
    name: 'Temporal Guardian',
    world: 'lost_kingdom',
    maxHealth: 80,
    damage: 14,
    speed: 3.4,
    aggroRadius: 8.5,
    attackRadius: 2.2,
    attackCooldown: 1.8,
    armorMitigation: 0,
    primaryColor: '#168CFF',
    emissiveColor: '#00D9FF',
    scale: [1, 1, 1],
    meshType: 'humanoid_sentinel'
  },
  chrono_skirmisher: {
    id: 'chrono_skirmisher',
    name: 'Shadow Skirmisher',
    world: 'lost_kingdom',
    maxHealth: 55,
    damage: 11,
    speed: 5.5,
    aggroRadius: 11.5,
    attackRadius: 2.1,
    attackCooldown: 1.05,
    armorMitigation: 0,
    primaryColor: '#4338CA',
    emissiveColor: '#38BDF8',
    scale: [0.92, 0.96, 0.92],
    meshType: 'agile_skirmisher'
  },
  ruined_sentinel: {
    id: 'ruined_sentinel',
    name: 'Ruined Sentinel',
    world: 'lost_kingdom',
    maxHealth: 110,
    damage: 20,
    speed: 2.4,
    aggroRadius: 7.0,
    attackRadius: 2.5,
    attackCooldown: 2.2,
    armorMitigation: 0.35,
    primaryColor: '#854D0E',
    emissiveColor: '#F5B942',
    scale: [1.2, 1.2, 1.2],
    meshType: 'heavy_golem'
  },
  time_warped_drone: {
    id: 'time_warped_drone',
    name: 'Time-Warped Drone',
    world: 'broken_present',
    maxHealth: 65,
    damage: 12,
    speed: 4.5,
    aggroRadius: 10.0,
    attackRadius: 2.8,
    attackCooldown: 1.5,
    primaryColor: '#065F46',
    emissiveColor: '#10B981',
    scale: [0.9, 0.9, 0.9],
    meshType: 'hover_drone'
  },
  anomaly_entity: {
    id: 'anomaly_entity',
    name: 'Anomaly Entity',
    world: 'broken_present',
    maxHealth: 95,
    damage: 18,
    speed: 3.6,
    aggroRadius: 9.0,
    attackRadius: 2.4,
    attackCooldown: 2.0,
    primaryColor: '#4C1D95',
    emissiveColor: '#A855F7',
    scale: [1.1, 1.1, 1.1],
    meshType: 'void_wraith'
  },
  chrono_hunter: {
    id: 'chrono_hunter',
    name: 'Chrono Hunter',
    world: 'fractured_future',
    maxHealth: 120,
    damage: 22,
    speed: 4.2,
    aggroRadius: 11.0,
    attackRadius: 2.6,
    attackCooldown: 1.6,
    primaryColor: '#831843',
    emissiveColor: '#F43F5E',
    scale: [1.05, 1.05, 1.05],
    meshType: 'chrono_stalker'
  },
  future_warden: {
    id: 'future_warden',
    name: 'Future Warden',
    world: 'fractured_future',
    maxHealth: 150,
    damage: 26,
    speed: 3.0,
    aggroRadius: 9.5,
    attackRadius: 2.8,
    attackCooldown: 2.4,
    primaryColor: '#1E3A8A',
    emissiveColor: '#38BDF8',
    scale: [1.3, 1.3, 1.3],
    meshType: 'heavy_warden'
  },
  primordial_sentinel: {
    id: 'primordial_sentinel',
    name: 'Primordial Sentinel',
    world: 'last_timeline',
    maxHealth: 200,
    damage: 32,
    speed: 3.8,
    aggroRadius: 12.0,
    attackRadius: 3.0,
    attackCooldown: 2.0,
    primaryColor: '#78350F',
    emissiveColor: '#FBBF24',
    scale: [1.4, 1.4, 1.4],
    meshType: 'primordial_titan'
  }
};

export default ENEMY_TYPES;
