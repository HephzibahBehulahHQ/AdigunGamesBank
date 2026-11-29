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
export const SCENARIOS = Object.freeze([
  { title: 'The first groups', market: 13, terraces: 11, rounds: DEADLINE, limits: [4, 2, 2, 4, 3, 4] },
  { title: 'Narrow stair', market: 11, terraces: 9, rounds: 6, limits: [4, 2, 3, 3, 3, 2] },
  { title: 'Crowded courtyard', market: 15, terraces: 11, rounds: 7, limits: [3, 4, 2, 4, 2, 4] },
  { title: 'Alternating passages', market: 12, terraces: 11, rounds: 8,
    limits: [4, 4, 3, 3, 4, 4],
    alternating: Object.freeze([[4, 0, 3, 0, 4, 0], [0, 4, 0, 3, 0, 4]].map(Object.freeze)) },
  { title: 'The tower doors', market: 12, terraces: 10, rounds: 6,
    limits: [2, 4, 3, 3, 2, 4], shelterOpens: 2 }
].map(scenario => Object.freeze({ ...scenario, limits: Object.freeze(scenario.limits) })));

export function createShelterPlan(stage = 0) {
  const scenario = SCENARIOS[stage];
  if (!Number.isInteger(stage) || !scenario) throw new RangeError('Unknown shelter scenario.');
  return { stage, round: 0, phase: 'planning', groups: { market: scenario.market, terraces: scenario.terraces, courtyard: 0, stair: 0, shelter: 0 } };
}

export function passageLimits(state) {
  const scenario = SCENARIOS[state.stage];
  const limits = scenario.alternating?.[state.round % scenario.alternating.length] ?? scenario.limits;
  if (state.round >= (scenario.shelterOpens ?? 0)) return limits;
  return limits.map((limit, index) => PATHS[index].to === 'shelter' ? 0 : limit);
}

export function advanceShelterPlan(state, allocation) {
  if (state.phase !== 'planning') return state;
  if (Object.keys(allocation).some(id => !PATHS.some(path => path.id === id))) {
    throw new RangeError('Unknown passage.');
  }
  const departures = {};
  const arrivals = {};
  const scenario = SCENARIOS[state.stage];
  const limits = passageLimits(state);
  for (const [index, { id, from, to }] of PATHS.entries()) {
    const limit = limits[index];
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
  const phase = groups.shelter === scenario.market + scenario.terraces ? 'sheltered' : round === scenario.rounds ? 'incomplete' : 'planning';
  return { stage: state.stage, groups, round, phase };
}

export function resumeShelterPlan(stage, rounds) {
  const scenario = SCENARIOS[stage];
  if (!Number.isInteger(stage) || !scenario || !Array.isArray(rounds) || rounds.length >= scenario.rounds) return null;
  let state = createShelterPlan(stage);
  for (const allocation of rounds) {
    if (!allocation || typeof allocation !== 'object' || Array.isArray(allocation)) return null;
    try { state = advanceShelterPlan(state, allocation); } catch { return null; }
    if (state.phase !== 'planning') return null;
  }
  return state;
}
