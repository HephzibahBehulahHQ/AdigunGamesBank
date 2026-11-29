// Original coordination rules inspired by Exodus 17:8–13.
// Energy and timing are game mechanics.
const MAX_ENERGY = 8;
export const WATCHES = 12;
export const STAGES = Object.freeze(['The first watch', 'The heavy watches', 'Until sunset', 'Unbroken support']);

export function lapseLimit(stage) {
  return stage === 3 ? 1 : 2;
}

export function createWatch(stage = 0) {
  if (!Number.isInteger(stage) || stage < 0 || stage >= STAGES.length) throw new RangeError('Unknown stage.');
  return { stage, turn: 0, moses: [6, 6], helpers: [5, 5], lapses: 0, phase: 'playing' };
}

export function supportNeeded(turn, stage = 0) {
  if (stage === 3) return [[4, 3], [2, 3], [3, 2], [3, 4], [2, 3], [3, 2]][turn % 6];
  if (stage === 2) return [[4, 2], [3, 4], [2, 4], [4, 3], [2, 2], [3, 3]][turn % 6];
  if (stage === 1) return [[2, 4], [3, 3], [4, 2], [2, 3]][turn % 4];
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

  const demand = supportNeeded(state.turn, state.stage);
  const remaining = state.moses.map((energy, side) => energy - demand[side] + (brace[side] ? 3 : 0));
  const lapses = state.lapses + Number(remaining.some(energy => energy < 0));
  const turn = state.turn + 1;
  let phase = 'playing';
  if (lapses >= lapseLimit(state.stage)) phase = 'lost';
  else if (turn === WATCHES) phase = 'won';

  return {
    stage: state.stage,
    turn,
    lapses,
    phase,
    moses: remaining.map(energy => Math.min(MAX_ENERGY, Math.max(0, energy + 1))),
    helpers: state.helpers.map((energy, side) => Math.min(MAX_ENERGY, energy + (brace[side] ? -2 : 3)))
  };
}

export function resumeWatch(stage, choices) {
  if (!Number.isInteger(stage) || !STAGES[stage] || !Array.isArray(choices) || choices.length >= WATCHES) return null;
  let state = createWatch(stage);
  for (const choice of choices) {
    if (!Array.isArray(choice) || choice.length !== 2 || choice.some(value => typeof value !== 'boolean')) return null;
    const next = advanceWatch(state, choice);
    if (next === state || next.phase !== 'playing') return null;
    state = next;
  }
  return state;
}
