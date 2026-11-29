// Original civilian shelter logistics inspired by Judges 9:50–51.
export const STOPS = Object.freeze({
  market: 'Market',
  terraces: 'Terraces',
  courtyard: 'Courtyard',
  stair: 'Tower stair',
  shelter: 'Tower shelter'
});
export const PATHS = Object.freeze([
  { id: 'market-court', from: 'market', to: 'courtyard', limit: 4 },
  { id: 'market-stair', from: 'market', to: 'stair', limit: 2 },
  { id: 'terraces-court', from: 'terraces', to: 'courtyard', limit: 2 },
  { id: 'terraces-stair', from: 'terraces', to: 'stair', limit: 4 },
  { id: 'court-shelter', from: 'courtyard', to: 'shelter', limit: 3 },
  { id: 'stair-shelter', from: 'stair', to: 'shelter', limit: 4 }
].map(Object.freeze));
export const DEADLINE = 6;
export const RESIDENTS = 24;

export function createShelterPlan() {
  return { round: 0, phase: 'planning', groups: { market: 13, terraces: 11, courtyard: 0, stair: 0, shelter: 0 } };
}

export function advanceShelterPlan(state, allocation) {
  if (state.phase !== 'planning') return state;
  if (Object.keys(allocation).some(id => !PATHS.some(path => path.id === id))) {
    throw new RangeError('Unknown passage.');
  }
  const departures = {};
  const arrivals = {};
  for (const { id, from, to, limit } of PATHS) {
    const count = allocation[id] ?? 0;
    if (!Number.isInteger(count) || count < 0 || count > limit) throw new RangeError('Passage capacity exceeded.');
    departures[from] = (departures[from] ?? 0) + count;
    arrivals[to] = (arrivals[to] ?? 0) + count;
    if (departures[from] > state.groups[from]) throw new RangeError('That group is too small.');
  }
  const groups = Object.fromEntries(Object.keys(STOPS).map(stop => [
    stop, state.groups[stop] + (arrivals[stop] ?? 0) - (departures[stop] ?? 0)
  ]));
  const round = state.round + 1;
  const phase = groups.shelter === RESIDENTS ? 'sheltered' : round === DEADLINE ? 'incomplete' : 'planning';
  return { groups, round, phase };
}
