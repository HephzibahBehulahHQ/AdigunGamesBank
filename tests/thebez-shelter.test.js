import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceShelterPlan, createShelterPlan, DEADLINE, RESIDENTS } from '../game28/engine.js';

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
