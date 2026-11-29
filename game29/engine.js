// Original gleaning rules inspired by Ruth 2:2–9, 15–18.
export const LOCATIONS = Object.freeze({
  home: Object.freeze(['well', 'near']),
  well: Object.freeze(['home', 'near', 'ridge']),
  near: Object.freeze(['home', 'well', 'ridge', 'far']),
  ridge: Object.freeze(['well', 'near', 'far']),
  far: Object.freeze(['near', 'ridge'])
});

export const HARVESTS = Object.freeze([
  Object.freeze({ title: 'First gleaning', goal: 5, turns: 18, basket: 3, energy: 6,
    ripe: Object.freeze({ near: 2, ridge: 5, far: 8 }), grain: Object.freeze({ near: 3, ridge: 4, far: 2 }) }),
  Object.freeze({ title: 'Late-cut rows', goal: 7, turns: 23, basket: 4, energy: 7,
    ripe: Object.freeze({ near: 2, ridge: 9, far: 6 }), grain: Object.freeze({ near: 2, ridge: 4, far: 5 }) }),
  Object.freeze({ title: 'Midday queue', goal: 7, turns: 25, basket: 4, energy: 7,
    wellQueue: Object.freeze([5, 10]),
    ripe: Object.freeze({ near: 1, ridge: 4, far: 9 }), grain: Object.freeze({ near: 3, ridge: 4, far: 4 }) }),
  Object.freeze({ title: 'Grain left by the reapers', goal: 8, turns: 26, basket: 4, energy: 8,
    bundle: Object.freeze({ place: 'ridge', turn: 12, grain: 3 }),
    ripe: Object.freeze({ near: 1, ridge: 5, far: 8 }), grain: Object.freeze({ near: 3, ridge: 1, far: 2 }) })
]);

export function createHarvest(stage = 0) {
  const plan = HARVESTS[stage];
  if (!Number.isInteger(stage) || !plan) throw new RangeError('Unknown harvest.');
  return { stage, place: 'home', turn: 0, energy: plan.energy, basket: 0, bank: 0, grain: { ...plan.grain }, phase: 'gleaning' };
}

export function harvestActions(state) {
  if (state.phase !== 'gleaning') return [];
  const plan = HARVESTS[state.stage];
  const options = state.energy ? LOCATIONS[state.place].map(place => `walk:${place}`) : [];
  if (state.place === 'well' && state.energy < plan.energy && !wellWait(state)) options.push('drink');
  if (state.place === 'home' && state.basket) options.push('unload');
  if (state.energy && state.basket < plan.basket && state.grain[state.place] > 0 &&
      state.turn >= plan.ripe[state.place]) options.push('glean');
  options.push('wait');
  return options;
}

export function wellWait(state) {
  const queue = HARVESTS[state.stage].wellQueue;
  return queue && state.turn >= queue[0] && state.turn < queue[1] ? queue[1] - state.turn : 0;
}

export function advanceHarvest(state, action) {
  if (!harvestActions(state).includes(action)) return state;
  const plan = HARVESTS[state.stage];
  const next = { ...state, turn: state.turn + 1 };
  if (action.startsWith('walk:')) {
    next.place = action.slice(5);
    next.energy--;
  } else if (action === 'drink') {
    next.energy = plan.energy;
  } else if (action === 'glean') {
    next.energy--;
    next.basket++;
    next.grain = { ...state.grain, [state.place]: state.grain[state.place] - 1 };
  } else if (action === 'unload') {
    next.bank += state.basket;
    next.basket = 0;
  }
  const { bundle } = plan;
  if (bundle && next.turn === bundle.turn) {
    next.grain = { ...next.grain, [bundle.place]: next.grain[bundle.place] + bundle.grain };
  }
  if (next.bank >= plan.goal) next.phase = 'delivered';
  else if (next.turn >= plan.turns) next.phase = 'sunset';
  return next;
}
