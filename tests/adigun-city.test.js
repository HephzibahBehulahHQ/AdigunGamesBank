import assert from 'node:assert/strict';
import test from 'node:test';
import { createDistrictRun, DEPOT, DISTRICT, interactInDistrict, moveInDistrict, WORKSHOP } from '../game26/engine.js';

function move(run, x, z, frames) {
  for (let frame = 0; frame < frames; frame++) moveInDistrict(run, { x, z, sprint: true }, .25);
}

test('blocks stop pedestrians and the outer boundary keeps them inside the district', () => {
  const run = createDistrictRun();
  move(run, 1, 0, 100);
  assert.ok(run.x < DISTRICT.blocks[1].x0);
  assert.ok(run.x > DISTRICT.blocks[1].x0 - 1);
  move(run, -1, 0, 100);
  assert.ok(run.x > -DISTRICT.halfWidth);
  assert.ok(run.x < -DISTRICT.halfWidth + 1);
});

test('the delivery is reachable by walking the connected streets', () => {
  const run = createDistrictRun();
  assert.equal(interactInDistrict(run), false);
  move(run, 0, 1, 7);
  assert.ok(Math.abs(run.z - DEPOT.z) <= 2);
  assert.equal(interactInDistrict(run), true);
  move(run, 0, -1, 20);
  move(run, 1, 0, 89);
  move(run, 0, -1, 22);
  assert.ok(Math.hypot(run.x - WORKSHOP.x, run.z - WORKSHOP.z) <= 2);
  assert.equal(interactInDistrict(run), true);
  assert.equal(run.mission, 'delivered');
});

test('the delivery clock expires even when standing still', () => {
  const run = createDistrictRun();
  move(run, 0, 1, 7);
  interactInDistrict(run);
  move(run, 0, 0, 168);
  assert.equal(run.mission, 'expired');
  assert.equal(interactInDistrict(run), false);
});

test('avenue traffic yields to a pedestrian and resumes when the lane clears', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  run.x = car.x + 6.5;
  run.z = car.z;
  move(run, 0, 0, 8);
  assert.equal(car.speed, 0);
  assert.ok(run.x - car.x > 2.55);
  move(run, 0, 1, 4);
  assert.ok(car.speed > 0);
});
