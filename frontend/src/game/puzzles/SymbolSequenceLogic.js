/**
 * Pure Logic Helpers for Phase 05 Environmental Puzzles
 * Shared by interactive 3D R3F puzzles and automated headless playtest suites.
 */

export const SYMBOL_SEQUENCE_ORDER = ['sun', 'wave', 'crown'];

export const INITIAL_COUPLED_DIALS = [180, 90, 270];

/**
 * Evaluate activating one symbol monolith (`sun` | `wave` | `crown`) in the courtyard sequence.
 */
export function evaluateSymbolActivation(currentActivated = [], symbolId) {
  if (currentActivated.includes(symbolId)) {
    return {
      status: 'already_active',
      activated: [...currentActivated]
    };
  }

  const expectedSymbol = SYMBOL_SEQUENCE_ORDER[currentActivated.length];
  if (symbolId === expectedSymbol) {
    const next = [...currentActivated, symbolId];
    return {
      status: next.length === SYMBOL_SEQUENCE_ORDER.length ? 'solved' : 'progress',
      activated: next
    };
  }

  return {
    status: 'error_reset',
    activated: [],
    expectedSymbol
  };
}

/**
 * Evaluate coupled rotation on the Time Alignment Mechanism (`dialGroup`: 0 = Outer/Mid, 1 = Mid/Inner).
 */
export function rotateCoupledDials(dials = INITIAL_COUPLED_DIALS, controlGroup = 0) {
  const next = [...dials];
  if (controlGroup === 0) {
    next[0] = (next[0] + 90) % 360;
    next[1] = (next[1] + 90) % 360;
  } else {
    next[1] = (next[1] + 90) % 360;
    next[2] = (next[2] + 90) % 360;
  }
  const solved = next[0] === 0 && next[1] === 0 && next[2] === 0;
  return { dials: next, solved };
}
