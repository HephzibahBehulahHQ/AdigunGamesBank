// Original coordination rules inspired by Exodus 17:8–13.
// Energy and timing are game mechanics.
const MAX_ENERGY = 8;
const WATCHES = 12;

export function createWatch() {
  return { turn: 0, moses: [6, 6], helpers: [5, 5], lapses: 0, phase: 'playing' };
}

export function supportNeeded(turn) {
  if (turn % 4 === 3) return [3, 3];
  return turn % 2 === 0 ? [3, 2] : [2, 3];
}

// Aaron and Hur can each brace their side or reserve strength for a later watch.
export function advanceWatch(state, brace) {
  if (state.phase !== 'playing') return state;
  if (!Array.isArray(brace) || brace.length !== 2 || brace.some(value => typeof value !== 'boolean')) {
    throw new TypeError('Choose brace or rest for each helper.');
  }
  if (brace.some((selected, side) => selected && state.helpers[side] < 2)) return state;

  const demand = supportNeeded(state.turn);
  const remaining = state.moses.map((energy, side) => energy - demand[side] + (brace[side] ? 3 : 0));
  const lapses = state.lapses + Number(remaining.some(energy => energy < 0));
  const turn = state.turn + 1;
  let phase = 'playing';
  if (lapses >= 2) phase = 'lost';
  else if (turn === WATCHES) phase = 'won';

  return {
    turn,
    lapses,
    phase,
    moses: remaining.map(energy => Math.min(MAX_ENERGY, Math.max(0, energy + 1))),
    helpers: state.helpers.map((energy, side) => Math.min(MAX_ENERGY, energy + (brace[side] ? -2 : 3)))
  };
}
