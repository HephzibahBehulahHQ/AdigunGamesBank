import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceJourney, createJourney, JOURNEYS, journeyActions, resumeJourney } from '../game30/engine.js';

test('assistance precedes travel and the explicit inn handoff pays the innkeeper', () => {
  const initial = createJourney();
  assert.equal(advanceJourney(initial, 'ridge'), initial);
  const arrived = ['assist', 'ridge', 'inn'].reduce(advanceJourney, initial);
  assert.equal(arrived.phase, 'travel');
  assert.equal(arrived.denarii, 2);
  const complete = advanceJourney(arrived, 'handoff');
  assert.equal(complete.phase, 'sheltered');
  assert.equal(complete.denarii, 0);
  assert.deepEqual(journeyActions(complete), []);
});

test('the closed ridge, ford wait and one-time rest shape the long descent', () => {
  let state = advanceJourney(createJourney(2), 'assist');
  assert.equal(advanceJourney(state, 'ridge'), state);
  state = advanceJourney(state, 'shade');
  assert.equal(advanceJourney(state, 'ford'), state);
  state = advanceJourney(state, 'rest');
  assert.equal(state.stamina, 5);
  assert.equal(advanceJourney(state, 'rest'), state);
  state = ['wait', 'wait', 'ford', 'inn', 'handoff'].reduce(advanceJourney, state);
  assert.equal(state.phase, 'sheltered');
  assert.equal(state.stamina, 1);
});

test('after the rain the mount needs a shaded rest before going over the ridge', () => {
  const initial = createJourney(1);
  const direct = ['assist', 'ridge'].reduce(advanceJourney, initial);
  assert.equal(advanceJourney(direct, 'inn'), direct);
  const rested = ['assist', 'shade', 'rest'].reduce(advanceJourney, initial);
  const viaFord = ['wait', 'wait', 'wait', 'ford', 'inn', 'handoff'].reduce(advanceJourney, rested);
  assert.equal(viaFord.phase, 'nightfall');
  const viaRidge = ['ridge', 'inn', 'handoff'].reduce(advanceJourney, rested);
  assert.equal(viaRidge.phase, 'sheltered');
  assert.equal(viaRidge.elapsed, JOURNEYS[1].daylight);
});

test('a ford leg arriving at closure is legal, but a later departure is blocked', () => {
  const ready = ['assist', 'shade', 'rest'].reduce(advanceJourney, createJourney(3));
  const ford = ['wait', 'ford'].reduce(advanceJourney, ready);
  assert.equal(ford.elapsed, 8);
  const arrived = advanceJourney(ford, 'inn');
  assert.equal(arrived.elapsed, 10);
  assert.equal(advanceJourney(arrived, 'handoff').phase, 'sheltered');
  const delayed = advanceJourney(ford, 'wait');
  assert.equal(advanceJourney(delayed, 'inn'), delayed);
});

test('all authored journeys are solvable and waiting can end the day', () => {
  for (const [stage, plan] of JOURNEYS.entries()) {
    let frontier = [createJourney(stage)];
    let sheltered = false;
    while (frontier.length && !sheltered) {
      const next = new Map();
      for (const state of frontier) for (const { id } of journeyActions(state)) {
        const candidate = advanceJourney(state, id);
        if (candidate.phase === 'sheltered') sheltered = true;
        if (candidate.phase === 'travel') next.set(JSON.stringify(candidate), candidate);
      }
      frontier = [...next.values()];
    }
    assert.ok(sheltered, plan.title);
    const start = createJourney(stage);
    const ready = plan.bindWounds ? advanceJourney(start, 'bind') : start;
    const stalled = Array(plan.daylight).fill('wait').reduce(advanceJourney, advanceJourney(ready, 'assist'));
    assert.equal(stalled.phase, 'nightfall');
    assert.deepEqual(journeyActions(stalled), []);
  }
});

test('roadside care requires binding wounds and fits the direct ford route', () => {
  const start = createJourney(4);
  assert.deepEqual(journeyActions(start).map(action => action.id), ['bind']);
  assert.equal(advanceJourney(start, 'assist'), start);
  const route = ['bind', 'assist', 'shade', 'rest', 'ford', 'inn'];
  const arrived = route.reduce(advanceJourney, start);
  assert.deepEqual(resumeJourney(4, route), arrived);
  const completed = advanceJourney(arrived, 'handoff');
  assert.equal(completed.elapsed, 11);
  assert.equal(completed.phase, 'sheltered');
});

test('the overnight journey saves the morning state and pays only at handoff', () => {
  const route = ['bind', 'assist', 'ridge', 'inn'];
  const arrival = route.reduce(advanceJourney, createJourney(5));
  assert.equal(arrival.elapsed, 7);
  assert.equal(advanceJourney(arrival, 'handoff'), arrival);
  const morning = advanceJourney(arrival, 'stay');
  assert.equal(morning.overnight, true);
  assert.equal(morning.denarii, 2);
  assert.deepEqual(resumeJourney(5, [...route, 'stay']), morning);
  assert.deepEqual(journeyActions(morning).map(action => action.id), ['handoff']);
  const completed = advanceJourney(morning, 'handoff');
  assert.equal(completed.phase, 'sheltered');
  assert.equal(completed.denarii, 0);
});

test('a partial attempt replays exactly and invalid action histories are rejected', () => {
  const actions = ['assist', 'shade', 'rest', 'wait', 'ford'];
  assert.deepEqual(resumeJourney(3, actions), actions.reduce(advanceJourney, createJourney(3)));
  assert.equal(resumeJourney(3, ['assist', 'ridge']), null);
  assert.equal(resumeJourney(3, [...actions, 'inn', 'handoff']), null);
  assert.equal(resumeJourney(3, ['assist', ...Array(13).fill('wait')]), null);
});
