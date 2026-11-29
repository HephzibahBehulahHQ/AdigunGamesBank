import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceHarvest, createHarvest, HARVESTS, harvestActions } from '../game29/engine.js';

test('grain can only be gleaned after the row clears and must be unloaded at home', () => {
  const initial = createHarvest();
  let state = advanceHarvest(initial, 'walk:near');
  assert.equal(advanceHarvest(state, 'glean'), state);
  assert.equal(advanceHarvest(state, 'walk:home').place, 'home');
  state = advanceHarvest(advanceHarvest(state, 'wait'), 'glean');
  assert.equal(state.basket, 1);
  assert.equal(state.bank, 0);
  assert.equal(advanceHarvest(state, 'unload'), state);
  state = advanceHarvest(advanceHarvest(state, 'walk:home'), 'unload');
  assert.equal(state.bank, 1);
  assert.equal(state.basket, 0);
  assert.equal(initial.grain.near, 3);
});

test('both authored harvests can reach the required yield before sunset', () => {
  for (const [stage, plan] of HARVESTS.entries()) {
    let frontier = [createHarvest(stage)];
    let delivered;
    for (let turn = 0; turn < plan.turns && !delivered; turn++) {
      const next = new Map();
      for (const state of frontier) {
        for (const action of harvestActions(state)) {
          const candidate = advanceHarvest(state, action);
          if (candidate.phase === 'delivered') {
            delivered = candidate;
            break;
          }
          if (candidate.phase === 'gleaning') next.set(JSON.stringify(candidate), candidate);
        }
        if (delivered) break;
      }
      frontier = [...next.values()];
    }
    assert.ok(delivered, plan.title);
    assert.ok(delivered.turn <= plan.turns);
  }
});

test('waiting through sunset ends the day and prevents further movement', () => {
  const initial = createHarvest();
  const state = Array.from({ length: HARVESTS[0].turns }, () => 'wait').reduce(advanceHarvest, initial);
  assert.equal(state.phase, 'sunset');
  assert.equal(advanceHarvest(state, 'walk:near'), state);
});
