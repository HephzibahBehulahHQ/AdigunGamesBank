import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceShelterPlan, createShelterPlan, DEADLINE, passageLimits, PATHS, RESIDENTS, resumeShelterPlan, SCENARIOS } from '../game28/engine.js';

test('resume replays committed residents but rejects invalid departures', () => {
  const recorded = [{ 'market-court': 2, 'terraces-stair': 3 }, { 'market-stair': 4 }];
  assert.deepEqual(resumeShelterPlan(4, recorded), recorded.reduce(advanceShelterPlan, createShelterPlan(4)));
  assert.equal(resumeShelterPlan(4, [...recorded, { 'court-shelter': 5 }]), null);
  assert.equal(resumeShelterPlan(4, [null]), null);
  assert.equal(resumeShelterPlan(5, recorded), null);
});

test('a shelter plan conserves residents and finishes with everyone sheltered', () => {
  let plan = createShelterPlan();
  const schedule = [
    { 'market-court': 4, 'terraces-stair': 4 },
    { 'market-court': 4, 'terraces-stair': 4, 'court-shelter': 3, 'stair-shelter': 4 },
    { 'market-court': 4, 'terraces-stair': 3, 'court-shelter': 3, 'stair-shelter': 4 },
    { 'market-court': 1, 'court-shelter': 3, 'stair-shelter': 3 },
    { 'court-shelter': 3 },
    { 'court-shelter': 1 }
  ];
  for (const round of schedule) {
    plan = advanceShelterPlan(plan, round);
    assert.equal(Object.values(plan.groups).reduce((sum, n) => sum + n), RESIDENTS);
  }
  assert.equal(plan.round, DEADLINE);
  assert.equal(plan.phase, 'sheltered');
});

test('capacity and simultaneous movement reject impossible plans without mutation', () => {
  const plan = createShelterPlan();
  assert.throws(() => advanceShelterPlan(plan, { 'market-court': 5 }), RangeError);
  assert.throws(() => advanceShelterPlan(plan, { 'market-court': 4, 'court-shelter': 1 }), RangeError);
  assert.deepEqual(plan, createShelterPlan());
  const incomplete = Array.from({ length: DEADLINE }, () => ({})).reduce(advanceShelterPlan, plan);
  assert.equal(incomplete.phase, 'incomplete');
  assert.equal(advanceShelterPlan(incomplete, {}), incomplete);
});

test('the tower doors open after two rounds while the approach passages remain available', () => {
  const start = createShelterPlan(4);
  assert.deepEqual(passageLimits(start), [2, 4, 3, 3, 0, 0]);
  const first = advanceShelterPlan(start, { 'market-court': 2, 'market-stair': 4 });
  assert.throws(() => advanceShelterPlan(first, { 'court-shelter': 1 }), RangeError);
  const second = advanceShelterPlan(first, { 'terraces-stair': 3 });
  assert.deepEqual(passageLimits(second), [2, 4, 3, 3, 2, 4]);
  const third = advanceShelterPlan(second, { 'court-shelter': 2, 'stair-shelter': 4 });
  assert.equal(third.groups.shelter, 6);
});

test('each scenario admits a complete plan under its own bottlenecks', () => {
  for (let stage = 0; stage < SCENARIOS.length; stage++) {
    const scenario = SCENARIOS[stage];
    const seen = new Set();
    function canShelter(state) {
      if (state.phase !== 'planning') return state.phase === 'sheltered';
      const key = JSON.stringify([state.round, ...Object.values(state.groups)]);
      if (seen.has(key)) return false;
      seen.add(key);
      const [aMax, bMax, cMax, dMax, courtMax, stairMax] = passageLimits(state);
      for (let a = Math.min(state.groups.market, aMax); a >= 0; a--) {
        for (let b = Math.min(state.groups.market - a, bMax); b >= 0; b--) {
          for (let c = Math.min(state.groups.terraces, cMax); c >= 0; c--) {
            for (let d = Math.min(state.groups.terraces - c, dMax); d >= 0; d--) {
              const counts = [a, b, c, d, Math.min(state.groups.courtyard, courtMax), Math.min(state.groups.stair, stairMax)];
              const assignment = Object.fromEntries(PATHS.map(({ id }, index) => [id, counts[index]]));
              if (canShelter(advanceShelterPlan(state, assignment))) return true;
            }
          }
        }
      }
      return false;
    }
    assert.equal(canShelter(createShelterPlan(stage)), true, scenario.title);
  }
});
