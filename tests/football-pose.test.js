import assert from 'node:assert/strict';
import test from 'node:test';
import { THREE } from '../shared/three-stage.js';
import { createMatch, FIELD, KICK_POSE_SECONDS, shootBall, startMatch, stepMatch } from '../game11/engine.js';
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

test('different player builds and head proportions keep standing boots on the same pitch', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  visual.update(createMatch(1, 'international'), 0);
  assert.ok(new Set(visual.playerRoots.map(root => root.scale.y)).size >= 4);
  assert.ok(new Set(visual.playerRoots.map(root => root.getObjectByName('anatomical-head').scale.x)).size >= 4);
  const hair = visual.playerRoots.map(root => root.getObjectByName('player-hair')?.geometry);
  assert.equal(new Set(hair.filter(Boolean)).size, 3);
  assert.ok(hair.includes(undefined));
  for (const root of visual.playerRoots) assert.ok(Math.abs(lowestBootVertex(root)) < .003);
});

test('the broadcast camera switches to a simpler head and close views restore the original', () => {
  const camera = new THREE.PerspectiveCamera();
  const match = createMatch(1);
  const player = match.players[0];
  const visual = buildFootballScene({ scene: new THREE.Scene(), camera });
  const head = visual.playerRoots[0].getObjectByName('anatomical-head');
  camera.position.set(player.x, 1.55, player.y + 5);
  visual.update(match, 0);
  const original = head.geometry;
  const hair = head.getObjectByName('player-hair');
  const originalHair = hair.geometry;
  camera.position.y = 70;
  visual.update(match, 0);
  assert.ok(head.geometry.index.count < original.index.count * .7);
  assert.notEqual(hair.geometry, originalHair);
  camera.position.set(player.x, 1.55, player.y + 5);
  visual.update(match, 0);
  assert.equal(head.geometry, original);
  assert.equal(hair.geometry, originalHair);
});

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

test('shooting lifts the striking boot while the support boot stays grounded', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1);
  startMatch(match);
  const kicker = match.players.find(player => player.id === match.controlledId);
  const root = visual.playerRoots.find(model => model.userData.playerId === kicker.id);
  assert.equal(shootBall(match), true);
  assert.equal(kicker.kickTime, KICK_POSE_SECONDS);
  visual.update(match, 0);
  const boots = [];
  root.traverse(mesh => { if (mesh.name === 'football-boot') boots.push(mesh); });
  assert.equal(boots.length, 2);
  assert.ok(boots[1].getWorldPosition(new THREE.Vector3()).y - boots[0].getWorldPosition(new THREE.Vector3()).y > .09);
  assert.ok(Math.abs(lowestBootVertex(root)) < .003);
  for (let frame = 0; frame < 30; frame++) stepMatch(match, {}, 1 / 60);
  assert.equal(kicker.kickTime, 0);
});

test('live players turn through the shortest angle and reduced motion snaps to heading', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1);
  startMatch(match);
  const player = match.players.find(candidate => candidate.id === match.controlledId);
  const root = visual.playerRoots.find(model => model.userData.playerId === player.id);
  const face = angle => { player.facingX = Math.sin(angle); player.facingY = Math.cos(angle); };
  face(2.9);
  visual.update(match, 0);
  face(-2.9);
  visual.update(match, 1 / 60);
  assert.ok(root.rotation.y > 2.9 && root.rotation.y < 3.2);
  assert.ok(Math.abs(lowestBootVertex(root)) < .003);
  visual.update(match, 1 / 60, true);
  assert.ok(Math.abs(root.rotation.y + 2.9) < 1e-6);
});

test('running bends the continuous arm meshes independently through the elbows', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1, 'international');
  const player = match.players.find(candidate => candidate.id === match.controlledId);
  const root = visual.playerRoots.find(model => model.userData.playerId === player.id);
  const elbows = [];
  root.traverse(joint => { if (joint.name === 'elbow-joint') elbows.push(joint); });
  assert.equal(elbows.length, 2);
  const arms = elbows.map(elbow => elbow.parent.parent);
  assert.equal(arms[0].geometry, arms[1].geometry);
  const positions = arms[0].geometry.getAttribute('position');
  const wrist = 0;
  const wristPosition = () => {
    root.updateMatrixWorld(true);
    return arms[0].applyBoneTransform(wrist, new THREE.Vector3().fromBufferAttribute(positions, wrist));
  };
  visual.update(match, 0);
  const standingFlex = elbows[0].rotation.x;
  const standingWrist = wristPosition();
  startMatch(match);
  player.vx = 5;
  player.running = .4;
  visual.update(match, 0);
  assert.ok(elbows.every(elbow => elbow.rotation.x < standingFlex - .45));
  assert.ok(Math.abs(elbows[0].rotation.x - elbows[1].rotation.x) > .25);
  assert.ok(wristPosition().distanceTo(standingWrist) > .12);
  const torso = root.getObjectByName('torso-pivot');
  const runLean = torso.rotation.x;
  player.vx = 8;
  visual.update(match, 0);
  assert.ok(torso.rotation.x > runLean + .1);
  visual.update(match, 0, true);
  assert.ok(torso.rotation.x < runLean);
  player.throwTime = .1;
  visual.update(match, 0);
  assert.ok(elbows.every(elbow => elbow.rotation.x === -.27));
});

test('the crouching keeper bends a continuous skin mesh through each knee', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1, 'international');
  const keeper = match.players.find(player => player.id === 'h1');
  const root = visual.playerRoots.find(model => model.userData.playerId === keeper.id);
  const leg = root.getObjectByName('leg-skin');
  const knee = leg.getObjectByName('knee-joint');
  const positions = leg.geometry.getAttribute('position');
  const posedVertex = () => {
    root.updateMatrixWorld(true);
    return leg.applyBoneTransform(0, new THREE.Vector3().fromBufferAttribute(positions, 0));
  };
  startMatch(match);
  visual.update(match, 0);
  const standing = posedVertex();
  Object.assign(match.ball, { owner: null, x: keeper.x + 4, y: keeper.y });
  visual.update(match, 0);
  assert.ok(knee.rotation.x > .75);
  assert.ok(posedVertex().distanceTo(standing) > .08);
  assert.ok(Math.abs(lowestBootVertex(root)) < .003);
});

test('the live goalkeeper lowers into a grounded stance as a loose ball approaches', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1, 'international');
  const keeper = match.players.find(player => player.id === 'h1');
  const root = visual.playerRoots.find(model => model.userData.playerId === keeper.id);
  const hands = [];
  root.traverse(mesh => { if (mesh.name === 'player-hand') hands.push(mesh); });
  const separation = () => hands.map(hand => root.worldToLocal(hand.getWorldPosition(new THREE.Vector3())).x);
  startMatch(match);
  visual.update(match, 0);
  const resting = separation();
  const standingHeight = root.getObjectByName('anatomical-head').getWorldPosition(new THREE.Vector3()).y;
  assert.ok(resting[0] < -.27 && resting[1] > .27);
  Object.assign(match.ball, { owner: null, x: keeper.x + 8, y: keeper.y });
  visual.update(match, 0);
  const approaching = separation();
  match.ball.x = keeper.x + 4;
  visual.update(match, 0);
  const spread = separation();
  assert.ok(spread[0] < approaching[0] && approaching[0] < resting[0]);
  assert.ok(spread[1] > approaching[1] && approaching[1] > resting[1]);
  assert.ok(root.getObjectByName('anatomical-head').getWorldPosition(new THREE.Vector3()).y < standingHeight - .03);
  assert.ok(Math.abs(lowestBootVertex(root)) < .003);
});

test('gloves follow the active goalkeeper role', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1, 'international');
  const model = id => visual.playerRoots.find(root => root.userData.playerId === id);
  const glove = id => model(id).getObjectByName('keeper-glove');
  visual.update(match, 0);
  assert.equal(glove('h1').visible, true);
  assert.equal(glove('h2').visible, false);
  match.players.find(player => player.id === 'h1').keeper = false;
  match.players.find(player => player.id === 'h2').keeper = true;
  visual.update(match, 0);
  assert.equal(glove('h1').visible, false);
  assert.equal(glove('h2').visible, true);
  assert.equal(model('h2').getObjectByName('player-hand').visible, false);
});

test('a saved shot appears between the keeper gloves before returning to the pitch', () => {
  const scene = new THREE.Scene();
  const visual = buildFootballScene({ scene });
  const match = createMatch(1);
  startMatch(match);
  const keeper = match.players.find(player => player.id === 'a1');
  const root = visual.playerRoots.find(model => model.userData.playerId === keeper.id);
  const headHeight = () => root.getObjectByName('anatomical-head').getWorldPosition(new THREE.Vector3()).y;
  Object.assign(keeper, { x: 52, y: 0, cooldown: 0 });
  Object.assign(match.ball, { owner: null, x: 51.8, y: 0, z: FIELD.ballRadius, vx: 65, vy: 0, vz: 0 });
  visual.update(match, 0);
  const readyHeight = headHeight();
  stepMatch(match, {}, 1 / 60);
  assert.equal(match.ball.owner, keeper.id);
  assert.equal(match.stats.saves[1], 1);
  visual.update(match, 0);
  const rendered = scene.getObjectByName('match-ball');
  const caughtRotation = rendered.quaternion.clone();
  keeper.vx = 1;
  visual.update(match, 1 / 60);
  assert.ok(rendered.quaternion.equals(caughtRotation));
  assert.ok(rendered.position.y > 1);
  assert.ok(Math.abs(headHeight() - readyHeight) < .02, 'Catch keeps the body at its ready height');
  assert.ok(Math.abs(lowestBootVertex(root)) < .003);
  assert.equal(match.ball.z, FIELD.ballRadius);
  for (let frame = 0; frame < 24; frame++) stepMatch(match, {}, 1 / 60);
  keeper.vx = keeper.vy = 0;
  visual.update(match, 0);
  assert.equal(keeper.saveTime, 0);
  assert.equal(rendered.position.y, match.ball.z);
  assert.ok(headHeight() > readyHeight + .03, 'Keeper stands back up after the catch');
});

test('a high save raises the catch before settling back to chest height', () => {
  const scene = new THREE.Scene();
  const visual = buildFootballScene({ scene });
  const ball = scene.getObjectByName('match-ball');
  function saveAt(height) {
    const match = createMatch(1);
    startMatch(match);
    const keeper = match.players.find(player => player.id === 'a1');
    Object.assign(keeper, { x: 52, y: 0, cooldown: 0 });
    Object.assign(match.ball, { owner: null, x: 51.8, y: 0, z: height, vx: 65, vy: 0, vz: 0 });
    stepMatch(match, {}, 1 / 60);
    assert.equal(match.ball.owner, keeper.id);
    assert.equal(keeper.saveHeight, height);
    visual.update(match, 0);
    return { keeper, match, caught: ball.position.y };
  }
  const low = saveAt(FIELD.ballRadius);
  const high = saveAt(1.95);
  assert.ok(high.caught > low.caught + .15);
  high.keeper.saveTime = .16;
  visual.update(high.match, 0);
  assert.ok(Math.abs(ball.position.y - low.caught) < .03);
});

test('a fast outfield reception briefly lifts the trapping foot', () => {
  const visual = buildFootballScene({ scene: new THREE.Scene() });
  const match = createMatch(1);
  startMatch(match);
  const receiver = match.players.find(player => player.id === match.controlledId);
  for (const player of match.players) {
    if (player !== receiver) Object.assign(player, { x: -40, y: 25 });
  }
  Object.assign(match.ball, { owner: null, ignoreId: null, x: receiver.x - .5, y: receiver.y,
    z: FIELD.ballRadius, vx: 12, vy: 0, vz: 0 });
  stepMatch(match, {}, 1 / 60);
  assert.equal(match.ball.owner, receiver.id);
  assert.ok(receiver.receiveTime > 0);
  const model = visual.playerRoots.find(root => root.userData.playerId === receiver.id);
  const torso = model.getObjectByName('torso-pivot');
  visual.update(match, 0);
  const lean = torso.rotation.x;
  assert.ok(lean < -.08);
  assert.ok(Math.abs(model.rotation.y - receiver.receiveHeading) < .001);
  assert.ok(Math.abs(lowestBootVertex(model)) < .003);
  visual.update(match, 0, true);
  assert.ok(torso.rotation.x > lean);
  assert.equal(model.rotation.y, Math.atan2(receiver.facingX, receiver.facingY));
  receiver.receiveTime = 0;
  visual.update(match, 0);
  assert.ok(Math.abs(torso.rotation.x) < .001);
});
