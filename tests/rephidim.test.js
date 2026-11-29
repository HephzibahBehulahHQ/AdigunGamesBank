import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceWatch, createWatch, resumeWatch, STAGES, supportNeeded, WATCHES } from '../game25/engine.js';

test('resuming replays confirmed watches and rejects invalid or exhausted attempts', () => {
  const recorded = [[true, false], [false, true]];
  assert.deepEqual(resumeWatch(0, recorded), recorded.reduce(advanceWatch, createWatch(0)));
  assert.equal(resumeWatch(0, [[true, 'rest']]), null);
  assert.equal(resumeWatch(0, Array.from({ length: 3 }, () => [true, true])), null);
  assert.equal(resumeWatch(4, recorded), null);
});

const choices = [[true, true], [true, false], [false, true], [false, false]];
const stateKey = state => JSON.stringify([state.turn, state.moses, state.helpers, state.lapses]);

function solveWithoutLapses(state, seen = new Set()) {
  if (state.lapses > 0) return null;
  if (state.phase === 'won') return [];
  const key = stateKey(state);
  if (seen.has(key)) return null;
  seen.add(key);
  for (const choice of choices) {
    const next = advanceWatch(state, choice);
    if (next === state) continue;
    const tail = solveWithoutLapses(next, seen);
    if (tail) return [choice, ...tail];
  }
  return null;
}

test('each authored stage has a distinct demand schedule and a flawless solution', () => {
  const schedules = STAGES.map((name, stage) => {
    const initial = createWatch(stage);
    const plan = solveWithoutLapses(initial);
    assert.equal(plan?.length, WATCHES, name);
    const finish = plan.reduce(advanceWatch, initial);
    assert.equal(finish.stage, stage);
    assert.equal(finish.phase, 'won');
    assert.equal(finish.lapses, 0);
    return JSON.stringify(Array.from({ length: WATCHES }, (_, turn) => supportNeeded(turn, stage)));
  });
  assert.equal(new Set(schedules).size, STAGES.length);
});

test('unbroken support ends on the first lapse', () => {
  let state = createWatch(3);
  while (state.phase === 'playing') state = advanceWatch(state, [false, false]);
  assert.equal(state.phase, 'lost');
  assert.equal(state.lapses, 1);
});

test('unsupported watches fail and insufficient helper energy does not spend a turn', () => {
  const initial = createWatch();
  const tired = advanceWatch(advanceWatch(initial, [true, true]), [true, true]);
  assert.deepEqual(tired.helpers, [1, 1]);
  assert.equal(advanceWatch(tired, [true, false]), tired);
  assert.deepEqual(initial.helpers, [5, 5]);
  const failed = Array.from({ length: WATCHES }, () => [false, false]).reduce(advanceWatch, initial);
  assert.equal(failed.phase, 'lost');
  assert.equal(failed.lapses, 2);
  assert.equal(advanceWatch(failed, [true, true]), failed);
});
