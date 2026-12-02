/**
 * AERVYN: ECHOES BEYOND TIME — v1.2 Content Expansion Framework Manifest
 * NOTE: Framework concept definitions only. Not finished shipped DLC gameplay or voice acting.
 */

export const ECHOES_BEYOND_TIME_MANIFEST = {
  moduleKey: 'echoes_beyond_time',
  title: 'AERVYN: ECHOES BEYOND TIME',
  version: '1.2.0-framework',
  implementationStatus: 'FRAMEWORK_ONLY',
  replacesBaseCampaign: false,
  prerequisites: ['campaign_completed'],
  world: {
    worldKey: 'timeless_city',
    name: 'THE TIMELESS CITY',
    timeline: 'Outside Linear Chronology',
    environmentType: 'ancient_futuristic_sky_citadel',
    visualDirection: [
      'Floating architecture & bridges',
      'Ancient stone structures fused with futuristic temporal machinery',
      'Broken clock towers & suspended ruins',
      'Temporal rivers with blue/violet energy & gold ancient tech',
      'Dense vertical fog layers',
    ],
    assetStatus: 'pending_production_art_and_audio',
  },
  chapters: [
    { key: 'THE_RESIDUAL_ECHO', number: 1, title: 'Chapter 1 — THE RESIDUAL ECHO' },
    { key: 'THE_HIDDEN_ERA', number: 2, title: 'Chapter 2 — THE HIDDEN ERA' },
    { key: 'THE_TIMELESS_CITY', number: 3, title: 'Chapter 3 — THE TIMELESS CITY' },
    { key: 'THE_MEMORY_OF_TOMORROW', number: 4, title: 'Chapter 4 — THE MEMORY OF TOMORROW' },
    { key: 'THE_LAST_PARADOX', number: 5, title: 'Chapter 5 — THE LAST PARADOX' },
    { key: 'BEYOND_THE_ECHO', number: 6, title: 'Chapter 6 — BEYOND THE ECHO' },
  ],
  characters: [
    { key: 'the_timekeeper', name: 'THE TIMEKEEPER', role: 'Ancient Chronology Guardian', voiceStatus: 'voice_ready_pending' },
    { key: 'the_silent_cartographer', name: 'THE SILENT CARTOGRAPHER', role: 'Dimensional Navigator', voiceStatus: 'voice_ready_pending' },
    { key: 'the_memory_warden', name: 'THE MEMORY WARDEN', role: 'Vault Custodian', voiceStatus: 'voice_ready_pending' },
    { key: 'the_paradox_child', name: 'THE PARADOX CHILD', role: 'Living Anomaly', voiceStatus: 'voice_ready_pending' },
    { key: 'the_last_observer', name: 'THE LAST OBSERVER', role: 'Network Architect Witness', voiceStatus: 'voice_ready_pending' },
  ],
  boss: {
    key: 'the_paradox_warden',
    name: 'THE PARADOX WARDEN',
    phases: 3,
    status: 'framework_only',
  },
  puzzleTypesSupported: [
    'symbol_matching',
    'time_sequence',
    'memory_pattern',
    'temporal_alignment',
    'object_placement',
    'environmental_activation',
    'timeline_switching',
    'multi_step_puzzle',
    'npc_clue_puzzle',
  ],
  collectibleCategories: [
    'Lost Timeline Pages',
    'Echo Crystals',
    'Forgotten Memories',
    'Timekeeper Seals',
    'Paradox Fragments',
  ],
  achievements: [
    'Enter the Timeless City',
    'Discover the First Lost Timeline',
    "Complete the Timekeeper's Trial",
    'Defeat the Paradox Warden',
    'Find All Echo Crystals',
    'Complete the Expansion',
    'Discover Every Hidden Memory',
    'Solve Every Expansion Puzzle',
  ],
};

export default ECHOES_BEYOND_TIME_MANIFEST;
