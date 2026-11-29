export const INN_PAYMENT = 2;
export const SITES = Object.freeze({
  road: 'Roadside',
  ridge: 'Ridge track',
  shade: 'Shaded stop',
  ford: 'Ford',
  inn: 'Inn'
});

export const JOURNEYS = Object.freeze([
  Object.freeze({ title: 'The roadside', daylight: 10, stamina: 7, fordOpens: 0, blockedRidge: false }),
  Object.freeze({ title: 'After the rain', daylight: 11, stamina: 5, fordOpens: 8, blockedRidge: false }),
  Object.freeze({ title: 'The long descent', daylight: 13, stamina: 5, fordOpens: 7, blockedRidge: true }),
  Object.freeze({ title: 'Between floods', daylight: 13, stamina: 5, fordOpens: 5, fordCloses: 10, blockedRidge: true }),
  Object.freeze({ title: 'Roadside care', daylight: 12, stamina: 5, fordOpens: 6, fordCloses: 10, bindWounds: true }),
  Object.freeze({ title: 'Overnight at the inn', daylight: 8, stamina: 6, fordOpens: 7, bindWounds: true, stayAtInn: true })
]);

export const ROADS = Object.freeze([
  ['road', 'ridge', 2, 3],
  ['road', 'shade', 3, 2],
  ['ridge', 'inn', 3, 3],
  ['shade', 'ford', 2, 2],
  ['ford', 'inn', 2, 2],
  ['ridge', 'shade', 2, 2]
].map(Object.freeze));

export function createJourney(stage = 0) {
  if (!Number.isInteger(stage) || !JOURNEYS[stage]) throw new RangeError('Unknown journey.');
  return { stage, place: 'road', elapsed: 0, stamina: JOURNEYS[stage].stamina,
    rested: false, passenger: false, denarii: INN_PAYMENT, phase: 'travel' };
}

export function fordFlooded(state) {
  const plan = JOURNEYS[state.stage];
  return state.elapsed < plan.fordOpens || state.elapsed >= (plan.fordCloses ?? Infinity);
}

export function roadClosed(state, from, to, turns) {
  const plan = JOURNEYS[state.stage];
  const touchesFord = from === 'ford' || to === 'ford';
  return (plan.blockedRidge && (from === 'ridge' || to === 'ridge'))
    || (touchesFord && (fordFlooded(state) || state.elapsed + turns > (plan.fordCloses ?? Infinity)));
}

export function journeyRoutes(state) {
  const routes = [];
  for (const [from, to, turns, effort] of ROADS) {
    if (state.place !== from && state.place !== to) continue;
    routes.push({
      id: state.place === from ? to : from,
      turns, effort, closed: roadClosed(state, from, to, turns)
    });
  }
  return routes;
}

export function journeyActions(state) {
  if (state.phase !== 'travel') return [];
  const plan = JOURNEYS[state.stage];
  if (!state.passenger) {
    const preparation = plan.bindWounds && !state.bound ? 'bind' : 'assist';
    return [{ id: preparation, turns: 1, effort: 0 }];
  }
  if (state.place === 'inn' && plan.stayAtInn) {
    return [{ id: state.overnight ? 'handoff' : 'stay', turns: 0, effort: 0 }];
  }
  const actions = journeyRoutes(state).filter(route => !route.closed && state.stamina >= route.effort);
  if (state.place === 'shade' && !state.rested && state.stamina < plan.stamina) {
    actions.push({ id: 'rest', turns: 1, effort: 0 });
  }
  if (state.place === 'inn') actions.push({ id: 'handoff', turns: 1, effort: 0 });
  actions.push({ id: 'wait', turns: 1, effort: 0 });
  return actions;
}

export function advanceJourney(state, id) {
  const action = journeyActions(state).find(candidate => candidate.id === id);
  if (!action) return state;
  const plan = JOURNEYS[state.stage];
  const next = { ...state, elapsed: Math.min(plan.daylight, state.elapsed + action.turns) };
  const fitsDaylight = state.elapsed + action.turns <= plan.daylight;
  if (fitsDaylight) {
    if (id === 'bind') next.bound = true;
    else if (id === 'assist') next.passenger = true;
    else if (id === 'stay') next.overnight = true;
    else if (id === 'rest') {
      next.rested = true;
      next.stamina = plan.stamina;
    } else if (id === 'handoff') {
      next.phase = 'sheltered';
      next.denarii -= INN_PAYMENT;
    } else if (id !== 'wait') {
      next.place = id;
      next.stamina -= action.effort;
    }
  }
  if (next.phase === 'travel' && next.elapsed >= plan.daylight) next.phase = 'nightfall';
  return next;
}

export function resumeJourney(stage, actions) {
  let state = createJourney(stage);
  if (!Array.isArray(actions) || actions.length > JOURNEYS[stage].daylight) return null;
  for (const action of actions) {
    const next = advanceJourney(state, action);
    if (next === state || next.phase !== 'travel') return null;
    state = next;
  }
  return state;
}
