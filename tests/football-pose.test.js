import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../shared/three-stage.js';
import { createMatch, startMatch, stepMatch } from '../game11/engine.js';
import { buildFootballScene } from '../game11/scene.js';

function lowestBootVertex(root) {
  const position = new THREE.Vector3();
  let lowest = Infinity;
  root.updateMatrixWorld(true);
  root.traverse(mesh => {
    if (mesh.name !== 'football-boot') return;
    const vertices = mesh.geometry.getAttribute('position');
    for (let index = 0; index < vertices.count; index++) {
      position.fromBufferAttribute(vertices, index).applyMatrix4(mesh.matrixWorld);
      lowest = Math.min(lowest, position.y);
    }
  });
  return lowest;
}

test('the lower boot stays at pitch height through the standing and sprint poses', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1, 'international');
  const runner = visual.playerRoots.find(root => root.userData.playerId === match.controlledId);
  for (const reducedMotion of [false, true]) {
    const run = createMatch(1, 'international');
    for (let frame = 0; frame < 110; frame++) {
      visual.update(run, 1 / 60, reducedMotion);
      const sole = lowestBootVertex(runner);
      assert.ok(sole >= -.001 && sole <= .003, `Frame ${frame}: lowest boot vertex at ${sole} m`);
      if (frame === 0) startMatch(run);
      stepMatch(run, { x: 1, sprint: true }, 1 / 60);
    }
  }
});
