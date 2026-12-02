/**
 * AERVYN: Echoes of Time — Modular Content Expansion Registry (v1.2 Framework)
 * Separates immutable Core Campaign worlds from lazy-loaded v1.2+ expansion worlds,
 * enforces mission state machine transitions, resolves localization keys cleanly,
 * and integrates audio/mobile/white-label hooks without modifying core gameplay.
 */

export const CORE_CAMPAIGN_WORLDS = Object.freeze([
  'world_1',
  'world_2',
  'world_3',
  'world_final',
]);

export const MISSION_STATES = Object.freeze([
  'locked',
  'available',
  'active',
  'objective_in_progress',
  'objective_complete',
  'mission_complete',
  'failed',
  'abandoned',
  'replayable',
]);

export const MISSION_ALLOWED_TRANSITIONS = Object.freeze({
  locked: ['available'],
  available: ['active'],
  active: ['objective_in_progress', 'objective_complete', 'failed', 'abandoned'],
  objective_in_progress: ['objective_complete', 'failed', 'abandoned'],
  objective_complete: ['mission_complete', 'failed', 'abandoned'],
  mission_complete: ['replayable'],
  failed: ['available', 'active'],
  abandoned: ['available', 'active'],
  replayable: ['active'],
});

/**
 * Validate whether a mission state transition follows legal expansion rules.
 */
export function canTransitionMission(currentState, targetState, isReplayable = true) {
  if (!MISSION_STATES.includes(targetState)) return false;
  if (currentState === targetState) return true;
  if (targetState === 'replayable' && !isReplayable) return false;
  const allowed = MISSION_ALLOWED_TRANSITIONS[currentState] || [];
  return allowed.includes(targetState);
}

/**
 * Localization-ready string resolver. Checks dynamic locale bundles first,
 * keeping user-facing expansion strings decoupled from game mechanics.
 */
export function translateContentKey(key, fallbackText = '', localeBundle = {}) {
  if (key && localeBundle && typeof localeBundle[key] === 'string') {
    return localeBundle[key];
  }
  return fallbackText;
}

/**
 * Resolve reusable audio hooks for an expansion world via existing AudioSystem / AmbientManager.
 */
export function getExpansionAudioHooks(worldDef) {
  return {
    musicKey: worldDef?.music_profile?.track_key || 'music_timeless_city_theme',
    musicMode: worldDef?.music_profile?.audio_system_mode || 'EXPLORATION',
    ambienceKey: worldDef?.ambient_audio_profile?.ambience_key || 'amb_timeless_resonance',
    voicePipelineReady: true,
  };
}

/**
 * Lazy expansion world importers — keeps initial bundle & core campaign zero-bloat.
 */
export const EXPANSION_WORLD_LOADERS = {
  timeless_city: () => import('../scenes/TimelessCityScenePlaceholder'),
};
