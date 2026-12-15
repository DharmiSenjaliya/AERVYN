export const WORLD_1_FRAGMENT_TARGETS = [
  { id: 'fragment_antiquity', position: [-12, 0, 3], label: 'Fragment of Antiquity (West Ruins)' },
  { id: 'fragment_resonance', position: [17, 3.0, -5], label: 'Fragment of Resonance (Mountain Path)' },
  { id: 'fragment_eternity', position: [-4, 0, -12], label: 'Fragment of Eternity (Deep Ruins)' }
];

/**
 * Compute active 3D destination coordinates and label for the current World 1 mission step.
 */
export function getActiveWorld1Destination(state) {
  if (!state || state.worldId !== 'world_1') return null;
  const step = state.mission?.currentStep || 1;
  const items = state.inventory?.items || [];

  if (step <= 4) {
    return {
      position: [0, 0, 0],
      label: step <= 2 ? 'Cross Broken Bridge to Courtyard Pedestal' : 'Chrono Keystone Pedestal',
      color: '#F5B942'
    };
  }

  if (step === 5 || step === 6) {
    const remaining = WORLD_1_FRAGMENT_TARGETS.find((f) => !items.some((i) => i.id === f.id));
    if (remaining) {
      return {
        position: remaining.position,
        label: remaining.label,
        color: '#00D9FF'
      };
    }
  }

  if (step === 7) {
    return {
      position: [0, 0, -14.8],
      label: 'Ancient Pressure Plate & Stone Gateway',
      color: '#F5B942'
    };
  }

  if (step === 8) {
    return {
      position: [0, 0, -24],
      label: 'Chrono Alignment Mechanism',
      color: '#C084FC'
    };
  }

  return {
    position: [0, 1.1, -30.5],
    label: step >= 10 ? 'Destination: Step Into Time Portal' : 'Marked Destination: Time Portal',
    color: '#10B981'
  };
}
