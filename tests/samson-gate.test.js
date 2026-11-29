import assert from 'node:assert/strict';
import test from 'node:test';
import { createCarry, restoreCarry, stepCarry, TRAIL, windPressure } from '../game27/engine.js';

test('an active carry can resume without unlocking crosswind or accepting invalid values', () => {
  const run = createCarry(true);
  stepCarry(run, { pace: .4, brace: -.1 }, .25);
  assert.deepEqual(restoreCarry(JSON.parse(JSON.stringify(run)), true), run);
  assert.equal(restoreCarry(run, false), null);
  assert.equal(restoreCarry({ ...run, lean: 2 }, true), null);
  assert.equal(restoreCarry({ ...run, phase: 'summit' }, true), null);
});

test('an unbalanced carry drops the gate and freezes the attempt', () => {
  const run = createCarry();
  for (let frame = 0; frame < 600 && run.phase === 'carrying'; frame++) {
    stepCarry(run, { pace: 1, brace: 0 }, 1 / 60);
  }
  assert.equal(run.phase, 'dropped');
  const terminal = { ...run };
  stepCarry(run, { pace: 0, brace: -1 }, .25);
  assert.deepEqual(run, terminal);
});

test('bracing and resting allow a full ascent over changing ground', () => {
  const run = createCarry();
  for (let frame = 0; frame < 12000 && run.phase === 'carrying'; frame++) {
    const pace = run.fatigue < .63 ? .85 : 0;
    const brace = Math.max(-1, Math.min(1, -3 * run.lean - 1.1 * run.angularSpeed));
    stepCarry(run, { pace, brace }, 1 / 60);
  }
  assert.equal(run.phase, 'summit');
  assert.equal(run.distance, TRAIL.at(-1).end);
  assert.ok(run.fatigue < 1);
});

test('crosswind reverses during the ascent and can be countered without dropping the gate', () => {
  const run = createCarry(true);
  let pushesLeft = false, pushesRight = false;
  for (let frame = 0; frame < 16000 && run.phase === 'carrying'; frame++) {
    const wind = windPressure(run);
    pushesLeft ||= wind < -.15;
    pushesRight ||= wind > .15;
    const pace = run.fatigue < .54 ? .75 : 0;
    const brace = Math.max(-1, Math.min(1, -3.4 * run.lean - 1.2 * run.angularSpeed - wind * .55));
    stepCarry(run, { pace, brace }, 1 / 60);
  }
  assert.ok(pushesLeft && pushesRight);
  assert.equal(run.phase, 'summit');
  assert.equal(run.distance, TRAIL.at(-1).end);
});
