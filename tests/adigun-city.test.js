import assert from 'node:assert/strict';
import test from 'node:test';
import { makePedestrians } from '../game26/pedestrian.js';
import { THREE } from '../shared/three-stage.js';
import { acceptDistrictContract, advanceDistrictDrive, canAdvanceDistrictWalkingCue, confirmWorkshopStage, ARCADE, AVENUE_WALK, avenueWalkingHeight, CAR, CLINIC, createDistrictRun, CROSSINGS, DEPOT, DEPOT_DRIVE, DISTRICT, districtCanSprint, districtDeliveryAction, districtShuttleClearance, districtShuttleRoutes, districtFollowDistance, districtSurface, districtTarget, districtWalkingHeight, districtWalkingRoute, districtWalkSegmentClear, driveDistrictVehicle, exploreDistrict, interactInDistrict, moveInDistrict, nearbyContracts, PARK, restoreDistrictContract, restoreWorkshopPanel, SOUTH_OVERLOOK, SOUTH_PLAZA, STATION, STATION_PLATFORM, STATION_RAMP, toggleWorkshopCircuit, WAREHOUSE, workshopLoad, WORKSHOP } from '../game26/engine.js';

test('walking guidance advances only after nearing or passing a cue with a clear next leg', () => {
  const from = { x: 3, z: 57 };
  const cue = { x: 4, z: 57 };
  const clear = { x: 7, z: 57 };
  const blocked = { x: 5, z: 66 };
  assert.equal(canAdvanceDistrictWalkingCue({ x: 3.25, z: 57 }, from, cue, clear), false);
  assert.equal(canAdvanceDistrictWalkingCue({ x: 3.5, z: 57 }, from, cue, clear), true);
  assert.equal(canAdvanceDistrictWalkingCue({ x: 4.7, z: 57 }, from, cue, clear), true);
  assert.equal(canAdvanceDistrictWalkingCue({ x: 4.7, z: 57 }, from, cue, blocked), false);
});

test('shuttle clears a traffic corner but stops when its body overlaps', () => {
  for (const [margin, blocked] of [[.8, false], [.4, true]]) {
    const run = createDistrictRun();
    const traffic = [{ ...run.traffic[0], x: 7.95, z: 59.15 + margin, speed: 0 }];
    Object.assign(run, { x: 5, z: 57, driving: true, riding: true, shuttleSpeed: 1, pedestrians: [], traffic });
    driveDistrictVehicle(run, 0, 1, 0, false, .025);
    assert.equal(run.shuttleObstruction, blocked ? 'Traffic' : undefined);
    assert.equal(run.z === 57, blocked);
  }
});

test('traffic yields to a shuttle angled across the lane', () => {
  for (const [yaw, expectsYield] of [[0, true], [Math.PI / 2, false]]) {
    const run = createDistrictRun();
    const car = { ...run.traffic[0], x: 0, z: -4.2, direction: 1, speed: 8 };
    Object.assign(run, { mission: 'roam', x: 5, z: 57, pedestrians: [], traffic: [car],
      parkedShuttle: { x: 4, z: -2, yaw } });
    moveInDistrict(run, { x: 0, z: 0 }, .1);
    assert.equal(car.braking, expectsYield);
    assert.equal(car.speed < 8, expectsYield);
  }
});

test('pedestrian meshes have renderable materials and finite positions', () => {
  const scene = new THREE.Scene();
  const walkers = makePedestrians(scene);
  for (const { root } of walkers) {
    const trousers = root.getObjectByName('trousers');
    assert.equal(root.getObjectByName('left-sleeve').skeleton, trousers.skeleton);
    assert.equal(root.getObjectByName('right-sleeve').skeleton, trousers.skeleton);
    assert.equal(trousers.skeleton.bones.length, 9);
  }
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const surface of materials) assert.equal(surface?.isMaterial, true);
    assert.ok(mesh.position.toArray().every(Number.isFinite));
  });
});

test('pedestrians shift their torso and compensate for shin pitch while walking', () => {
  const [walker] = makePedestrians(new THREE.Scene());
  const person = { x: 4, z: 30, yaw: 0, distance: Math.PI / 10.8, walking: true };
  const ankle = walker.root.getObjectByName('left-ankle');
  const torso = walker.root.getObjectByName('torso-pivot');
  walker.pose(person, false);
  const shinPitch = ankle.parent.rotation.x + ankle.parent.parent.rotation.x;
  assert.ok(shinPitch > 0 && ankle.rotation.x < 0);
  assert.ok(Math.abs(shinPitch + ankle.rotation.x) < Math.abs(shinPitch) / 4);
  assert.ok(torso.rotation.x > 0 && torso.rotation.z > 0);
  assert.ok(torso.rotation.y < 0);
  walker.pose(person, true);
  assert.equal(Math.abs(ankle.rotation.x), 0);
  assert.equal(torso.rotation.x, 0);
  assert.equal(torso.rotation.z, 0);
  assert.equal(Math.abs(torso.rotation.y), 0);
  walker.pose({ ...person, walking: false }, false, .25);
  assert.ok(torso.scale.z > 1);
  walker.pose({ ...person, walking: false }, true, .25);
  assert.equal(torso.scale.z, 1);
});

test('pedestrian blinks are staggered and disabled by reduced motion', () => {
  const [first, second] = makePedestrians(new THREE.Scene());
  const pose = { x: 4, z: 30, yaw: 0, distance: 0, walking: false };
  const firstEye = first.root.getObjectByName('left-eye');
  const secondEye = second.root.getObjectByName('left-eye');
  first.pose(pose, false, 3.52);
  second.pose(pose, false, 3.52);
  assert.ok(firstEye.scale.y < .1);
  assert.equal(secondEye.scale.y, 1);
  first.pose(pose, true, 0);
  assert.equal(firstEye.scale.y, 1);
});

test('the player lowers carrying arms gradually after setting cargo down', () => {
  const player = makePedestrians(new THREE.Scene()).at(-1);
  const shoulder = player.root.getObjectByName('left-shoulder');
  const torso = player.root.getObjectByName('torso-pivot');
  const pose = { x: 4, z: 30, yaw: 0, distance: Math.PI / 10.8, walking: false };
  player.pose({ ...pose, carrying: true }, false, .016);
  assert.equal(shoulder.rotation.x, -.58);
  assert.equal(torso.scale.z, 1);
  player.pose({ ...pose, walking: true, carrying: true }, false, .25);
  assert.equal(shoulder.rotation.x, -.58);
  assert.equal(torso.rotation.x, 0);
  assert.equal(Math.abs(torso.rotation.z), 0);
  assert.equal(torso.scale.z, 1);
  player.pose(pose, false, .016);
  assert.ok(shoulder.rotation.x > -.58 && shoulder.rotation.x < 0);
  player.pose(pose, true, .016);
  assert.equal(Math.abs(shoulder.rotation.x), 0);
});

test('the lower rendered shoe contacts pavement and ramps across a stride', () => {
  const [walker] = makePedestrians(new THREE.Scene());
  const shoes = ['left-ankle', 'right-ankle'].map(name => walker.root.getObjectByName(name).children[0]);
  const vertex = new THREE.Vector3();
  const lowest = new THREE.Vector3();
  for (const pose of [{ x: 4, z: 30, axis: 'x' }, { x: STATION.x, z: -59, axis: 'z' }]) {
    for (let sample = 0; sample < 24; sample++) {
      const distance = sample * Math.PI * 2 / (24 * 5.4);
      walker.pose({ ...pose, yaw: 0, distance, walking: true }, false);
      walker.root.updateMatrixWorld(true);
      let contact = Infinity;
      for (const shoe of shoes) {
        lowest.y = Infinity;
        const positions = shoe.geometry.getAttribute('position');
        for (let index = 0; index < positions.count; index++) {
          vertex.fromBufferAttribute(positions, index).applyMatrix4(shoe.matrixWorld);
          if (vertex.y < lowest.y) lowest.copy(vertex);
        }
        const ground = Math.max(pose.axis === 'x' ? .025 : 0, districtWalkingHeight(lowest.x, lowest.z));
        contact = Math.min(contact, lowest.y - ground);
      }
      assert.ok(Math.abs(contact) <= .004);
    }
  }
});

test('calibration relay checkpoints carry completed workshop service to the clinic', () => {
  const run = createDistrictRun(15);
  assert.equal(run.route.title, 'Clinic calibration relay');
  const checkpoint = { x: WORKSHOP.x, z: WORKSHOP.z, yaw: 0, seconds: 16, stop: 2 };
  assert.equal(restoreDistrictContract(run, checkpoint), false);
  assert.equal(restoreDistrictContract(run, { ...checkpoint, servicePanel: { step: 2, mask: 5, tripped: false } }), true);
  assert.equal(districtTarget(run), CLINIC);
  assert.equal(run.servicePanel.step, 2);
  assert.ok(districtShuttleRoutes(run).some(route => route.at(-1) === CLINIC));
});

test('the survey restores each inspection against its own stop and duration', () => {
  const run = createDistrictRun(17);
  const atStation = { ...STATION, yaw: 0, stop: 1, seconds: 12 };
  assert.ok(restoreDistrictContract(run, atStation));
  assert.ok(interactInDistrict(run));
  assert.equal(run.inspection, 1.5);
  moveInDistrict(run, { x: 0, z: 0 }, 1.5);
  assert.equal(districtTarget(run), CLINIC);

  const atClinic = { ...CLINIC, yaw: 0, stop: 2, seconds: 20 };
  assert.ok(restoreDistrictContract(run, { ...atClinic, inspection: 2.75 }));
  assert.equal(run.inspection, 0);
  assert.ok(interactInDistrict(run));
  assert.equal(run.inspection, 2.5);
  assert.ok(restoreDistrictContract(run, { ...atClinic, inspection: 2 }));
  assert.equal(run.inspection, 2);
  moveInDistrict(run, { x: 0, z: 0 }, 2);
  assert.equal(districtTarget(run), PARK);

  const atPark = { ...PARK, yaw: 0, stop: 3, seconds: 42 };
  assert.ok(restoreDistrictContract(run, atPark));
  assert.ok(interactInDistrict(run));
  assert.equal(run.inspection, 3);
  assert.equal(run.mission, 'deliver');
  assert.ok(restoreDistrictContract(run, { ...atPark, inspection: 1 }));
  moveInDistrict(run, { x: 0, z: 0 }, 1);
  assert.equal(run.mission, 'delivered');
  assert.equal(run.stop, 3);
});

test('final survey inspection can be retried after leaving and cannot finish after expiry', () => {
  const run = createDistrictRun(17);
  assert.ok(restoreDistrictContract(run, { ...PARK, yaw: 0, stop: 3, seconds: run.route.time - 4 }));
  assert.ok(interactInDistrict(run));

  for (let frame = 0; frame < 4; frame++) moveInDistrict(run, { x: 0, z: 1 }, .25);
  assert.equal(run.inspection, 0);
  assert.equal(run.mission, 'deliver');
  assert.equal(districtDeliveryAction(run), false);
  for (let frame = 0; frame < 4; frame++) moveInDistrict(run, { x: 0, z: -1 }, .25);
  assert.ok(interactInDistrict(run));
  assert.equal(run.inspection, 3);

  moveInDistrict(run, { x: 0, z: 0 }, 3);
  assert.equal(run.mission, 'expired');
  assert.equal(run.inspection, 0);
  assert.equal(run.stop, 3);
  assert.equal(interactInDistrict(run), false);
});

test('a final inspection finishing before the deadline wins even when the frame crosses it', () => {
  const run = createDistrictRun(17);
  assert.ok(restoreDistrictContract(run, { ...PARK, yaw: 0, stop: 3, seconds: 54.75, inspection: .125 }));
  moveInDistrict(run, { x: 0, z: 0 }, .5);
  assert.equal(run.mission, 'delivered');
  assert.equal(run.seconds, 54.875);
  assert.ok(restoreDistrictContract(run, { ...PARK, yaw: 0, stop: 3, seconds: 54.75, inspection: .25 }));
  moveInDistrict(run, { x: 0, z: 0 }, .5);
  assert.equal(run.mission, 'expired');
});

test('street traffic and pedestrians advance while the shuttle owns player movement', () => {
  const run = createDistrictRun(5);
  exploreDistrict(run);
  run.riding = true;
  const { x, z } = run;
  const carX = run.traffic[0].x;
  const walkerX = run.pedestrians[0].x;
  moveInDistrict(run, { x: 1, z: 1 }, .2);
  assert.deepEqual([run.x, run.z], [x, z]);
  assert.notEqual(run.traffic[0].x, carX);
  assert.notEqual(run.pedestrians[0].x, walkerX);
  assert.equal(run.seconds, 0);
});

test('a pedestrian waits at the parked shuttle and resumes when it moves', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  const [person] = run.pedestrians;
  run.parkedShuttle = { x: -5, z: person.z, yaw: Math.PI / 2 };
  move(run, 0, 0, 12);
  assert.equal(person.walking, false);
  assert.ok(person.x <= run.parkedShuttle.x - CAR.halfLength - .3);

  run.parkedShuttle = undefined;
  move(run, 0, 0, 12);
  assert.equal(person.walking, true);
  assert.ok(person.x > -5);
});

test('walking clears a parked shuttle corner when the player fits', () => {
  for (const [z, clears] of [[58.22, true], [58.12, false]]) {
    const run = createDistrictRun();
    exploreDistrict(run);
    Object.assign(run, { x: 7.46, z, traffic: [], pedestrians: [],
      parkedShuttle: { x: 5, z: 57, yaw: Math.PI / 2 } });
    moveInDistrict(run, { x: -1, z: 0 }, .005);
    assert.equal(run.x < 7.46, clears);
  }
});

test('pedestrian clearance follows the manual and automatic shuttle heading', () => {
  const stopPosition = (heading, driving) => {
    const run = createDistrictRun();
    exploreDistrict(run);
    const [person] = run.pedestrians;
    Object.assign(run, { x: -5, z: person.z, driving, riding: true, shuttleSpeed: 0 });
    for (let frame = 0; frame < 16; frame++) {
      if (driving) driveDistrictVehicle(run, heading, 0, 0, true, .25);
      else moveInDistrict(run, { x: 0, z: 0 }, .25, heading);
    }
    assert.equal(person.walking, false);
    return person.x;
  };
  for (const driving of [false, true]) {
    assert.ok(Math.abs(stopPosition(0, driving) - (-5 - CAR.halfWidth - .3)) < .05);
    assert.ok(Math.abs(stopPosition(Math.PI / 2, driving) - (-5 - CAR.halfLength - .3)) < .05);
  }
});

test('manual driving stops at a building and backs away', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 2.6, z: 53, riding: true, shuttleSpeed: 0 });
  for (let frame = 0; frame < 16; frame++) driveDistrictVehicle(run, Math.PI, 1, 0, false, .25);
  assert.equal(run.shuttleSpeed, 0);
  assert.equal(run.shuttleObstruction, 'Obstacle');
  assert.ok(run.z >= 49.9 && run.z < 50.3);
  const before = run.z;
  const heading = driveDistrictVehicle(run, Math.PI, -1, 1, false, .25);
  assert.ok(run.shuttleSpeed < 0 && run.z > before);
  assert.equal(run.shuttleObstruction, undefined);
  assert.ok(heading > Math.PI);
});

test('opposite throttle activates the brake before the shuttle changes direction', () => {
  for (const direction of [-1, 1]) {
    const run = createDistrictRun();
    exploreDistrict(run);
    Object.assign(run, { x: 5, z: 0, riding: true, shuttleSpeed: direction * 2 });
    const heading = Math.PI / 2;
    driveDistrictVehicle(run, heading, -direction, 0, false, .125);
    assert.ok(Math.abs(run.shuttleSpeed - direction) < 1e-8);
    assert.equal(run.shuttleBraking, true);
    driveDistrictVehicle(run, heading, -direction, 0, false, .25);
    assert.ok(run.shuttleSpeed * direction < 0);
    driveDistrictVehicle(run, heading, -direction, 0, false, .025);
    assert.equal(run.shuttleBraking, false);
  }
});

test('a manual driving stall bounds held input while the trial clock keeps running', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 2.6, z: 53, riding: true, shuttleSpeed: 0 });
  const regular = structuredClone(run);
  const stalledHeading = driveDistrictVehicle(run, Math.PI, 1, .2, false, 3);
  const regularHeading = driveDistrictVehicle(regular, Math.PI, 1, .2, false, .25);
  assert.equal(stalledHeading, regularHeading);
  assert.deepEqual(run, regular);

  const trial = { stop: 0, seconds: 43 };
  advanceDistrictDrive(trial, run, 3);
  assert.equal(trial.seconds, 46);
  assert.equal(trial.result, 'expired');
});

test('the clinic trial requires its checkpoint and a stopped finish before expiry', () => {
  const trial = { stop: 0, seconds: 0 };
  advanceDistrictDrive(trial, { ...CLINIC, shuttleSpeed: 0 }, 1);
  assert.equal(trial.stop, 0);
  advanceDistrictDrive(trial, { x: 26, z: 35, shuttleSpeed: 8 }, 3);
  assert.equal(trial.stop, 1);
  advanceDistrictDrive(trial, { ...CLINIC, shuttleSpeed: 8 }, 6);
  assert.equal(trial.result, undefined);
  advanceDistrictDrive(trial, { ...CLINIC, shuttleSpeed: 0 }, 2);
  assert.equal(trial.result, 'complete');
  const late = { stop: 1, seconds: 44 };
  advanceDistrictDrive(late, { ...CLINIC, shuttleSpeed: 0 }, 1);
  assert.equal(late.result, 'expired');
});

test('the depot trial requires both freight checkpoints and a stopped finish', () => {
  const trial = { route: DEPOT_DRIVE, stop: 0, seconds: 0 };
  advanceDistrictDrive(trial, DEPOT_DRIVE.stops[1], 1);
  assert.equal(trial.stop, 0);
  advanceDistrictDrive(trial, DEPOT_DRIVE.stops[0], 1);
  advanceDistrictDrive(trial, DEPOT_DRIVE.stops[1], 1);
  assert.equal(trial.stop, 2);
  advanceDistrictDrive(trial, { ...DEPOT, shuttleSpeed: -3 }, 1);
  assert.equal(trial.result, undefined);
  advanceDistrictDrive(trial, { ...DEPOT, shuttleSpeed: 0 }, 1);
  assert.equal(trial.result, 'complete');
});

test('workshop loads trip the supply and require both service stages', () => {
  const panel = { mask: 0, step: 0, tripped: false };
  for (const index of [0, 1, 2]) toggleWorkshopCircuit(panel, index);
  assert.deepEqual(panel, { mask: 0, step: 0, tripped: true });
  assert.deepEqual(restoreWorkshopPanel(panel), panel);
  assert.deepEqual(restoreWorkshopPanel({ mask: 15, step: 1, tripped: false }), { mask: 0, step: 0, tripped: false });
  assert.equal(confirmWorkshopStage(panel), false);
  panel.tripped = false;
  for (const index of [0, 1]) toggleWorkshopCircuit(panel, index);
  assert.equal(workshopLoad(panel), 5);
  assert.ok(confirmWorkshopStage(panel));
  assert.equal(confirmWorkshopStage(panel), false);
  for (const index of [1, 2]) toggleWorkshopCircuit(panel, index);
  assert.equal(workshopLoad(panel), 6);
  assert.ok(confirmWorkshopStage(panel));
  assert.equal(panel.step, 2);
});

test('the service dispatch cannot be delivered until its own workshop checks pass', () => {
  const run = createDistrictRun(12);
  Object.assign(run, { x: -44, z: -58 });
  assert.ok(interactInDistrict(run));
  Object.assign(run, WORKSHOP);
  assert.equal(districtDeliveryAction(run), false);
  assert.equal(districtTarget(run).name, 'Service bay');
  Object.assign(run, districtTarget(run));
  assert.equal(districtDeliveryAction(run), 'Service panel');
  assert.equal(interactInDistrict(run), false);
  run.servicePanel = { mask: 3, step: 0, tripped: false };
  assert.ok(confirmWorkshopStage(run.servicePanel));
  assert.equal(interactInDistrict(run), false);
  run.servicePanel.mask = 5;
  assert.ok(confirmWorkshopStage(run.servicePanel));
  assert.equal(districtTarget(run), WORKSHOP);
  Object.assign(run, WORKSHOP);
  assert.ok(interactInDistrict(run));
  assert.equal(run.mission, 'delivered');
});

test('park instrument recovery requires inspection and service before the warehouse handoff', () => {
  const run = createDistrictRun(18);
  assert.equal(run.route.title, 'Park instrument recovery');
  assert.ok(interactInDistrict(run));
  assert.equal(districtShuttleRoutes(run).length, 0);

  Object.assign(run, CLINIC);
  assert.ok(interactInDistrict(run));
  assert.equal(run.inspection, 2);
  moveInDistrict(run, { x: 0, z: 0 }, 2);
  assert.ok(districtShuttleRoutes(run).some(route => route.at(-1) === WORKSHOP));

  Object.assign(run, WORKSHOP);
  assert.equal(districtDeliveryAction(run), false);
  assert.equal(districtTarget(run).name, 'Service bay');
  run.servicePanel = { mask: 3, step: 0, tripped: false };
  assert.ok(confirmWorkshopStage(run.servicePanel));
  assert.equal(interactInDistrict(run), false);
  run.servicePanel.mask = 5;
  assert.ok(confirmWorkshopStage(run.servicePanel));
  assert.ok(interactInDistrict(run));
  assert.ok(districtShuttleRoutes(run).some(route => route.at(-1) === WAREHOUSE));

  Object.assign(run, WAREHOUSE);
  assert.ok(interactInDistrict(run));
  assert.equal(run.mission, 'delivered');
});

test('nearby workshop waypoints route around the service bay wall', () => {
  const outside = { x: 64, z: -35 };
  const inside = { x: 64, z: -36.45 };
  assert.equal(districtWalkSegmentClear(outside, inside), false);
  assert.equal(districtWalkSegmentClear({ x: 66, z: -36 }, { x: 64, z: -38 }), false);
  assert.equal(districtWalkSegmentClear({ x: 66, z: -38 }, { x: 64, z: -38 }), true);
  const path = districtWalkingRoute(outside, inside);
  assert.equal(path[0], outside);
  assert.equal(path.at(-1), inside);
  assert.ok(path.some(point => point.x >= 66));
  assert.deepEqual(districtWalkingRoute(inside, { x: 64, z: -37 }), [inside, { x: 64, z: -37 }]);
});

test('the shuttle fits through the plaza passage using its actual width', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 3.4, z: 53, riding: true, driving: true, shuttleSpeed: 0 });
  for (let frame = 0; frame < 17; frame++) driveDistrictVehicle(run, Math.PI, 1, 0, false, .25);
  assert.ok(run.z < 34 && run.x > 3.39 && run.x < 3.41);
});

test('cold-chain audit requires both timed checks before closing delivery', () => {
  const run = createDistrictRun(19);
  const wait = seconds => moveInDistrict(run, { x: 0, z: 0 }, seconds);
  assert.equal(run.route.title, 'Cold-chain audit');
  assert.ok(interactInDistrict(run));
  assert.equal(districtCanSprint(run), false);
  assert.ok(districtShuttleRoutes(run).some(route => route.at(-1) === STATION));
  Object.assign(run, STATION);
  assert.ok(interactInDistrict(run));
  wait(2);
  assert.equal(run.stop, 1);
  wait(1);
  assert.ok(districtShuttleRoutes(run).some(route => route.at(-1) === WAREHOUSE));
  Object.assign(run, WAREHOUSE);
  assert.ok(interactInDistrict(run));
  wait(4);
  assert.equal(run.mission, 'deliver');
  wait(1);
  assert.equal(run.mission, 'delivered');
});

test('grass reduces shuttle acceleration, traction and braking', () => {
  const start = x => Object.assign(createDistrictRun(), { x, z: 15, riding: true, driving: true, shuttleSpeed: 0 });
  const paved = start(26), grass = start(36);
  driveDistrictVehicle(paved, 0, 1, 0, false, .25);
  driveDistrictVehicle(grass, 0, 1, 0, false, .25);
  assert.ok(grass.shuttleSpeed < paved.shuttleSpeed);
  paved.shuttleSpeed = grass.shuttleSpeed = 4;
  const pavedTurn = driveDistrictVehicle(paved, 0, 0, 1, true, .25);
  const grassTurn = driveDistrictVehicle(grass, 0, 0, 1, true, .25);
  assert.ok(Math.abs(grassTurn) < Math.abs(pavedTurn));
  assert.ok(grass.shuttleSpeed > paved.shuttleSpeed);
});

test('lane traffic stops with a bumper gap behind the manual shuttle', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  const car = run.traffic[0];
  Object.assign(run, { x: -30, z: car.z + 1.8, riding: true, driving: true, shuttleSpeed: 0 });
  Object.assign(car, { x: -37.1, speed: 8 });
  for (let frame = 0; frame < 8; frame++) driveDistrictVehicle(run, Math.PI / 2, 0, 0, true, .25);
  assert.equal(car.speed, 0);
  assert.ok(run.x - car.x >= 2 * CAR.halfLength + .54);
  run.z -= 5;
  driveDistrictVehicle(run, Math.PI / 2, 0, 0, true, .25);
  assert.ok(car.speed > 0);
});

test('endurance deliveries slow to walking pace when sprint stamina is exhausted', () => {
  const run = createDistrictRun(8);
  Object.assign(run, { x: DEPOT.x, z: DEPOT.z });
  assert.ok(interactInDistrict(run));
  run.stamina = .1;
  moveInDistrict(run, { x: 0, z: 1, sprint: true }, .2);
  assert.ok(Math.abs(run.z - DEPOT.z - .95) < 1e-8);
  assert.ok(run.stamina < 1e-8);
  moveInDistrict(run, { x: 0, z: 0 }, .2);
  assert.ok(Math.abs(run.stamina - .14) < 1e-8);
});

test('endurance deliveries preserve stamina when a sprint is blocked', () => {
  const run = createDistrictRun(8);
  Object.assign(run, { x: DEPOT.x, z: DEPOT.z });
  assert.ok(interactInDistrict(run));
  Object.assign(run, { x: -50.5, z: -58.27, stamina: 1 });
  moveInDistrict(run, { x: 0, z: -1, sprint: true }, .25);
  assert.equal(run.z, -58.27);
  assert.equal(run.stamina, 1);
  moveInDistrict(run, { x: 0, z: 1, sprint: true }, .25);
  assert.ok(Math.abs(run.stamina - .75) < 1e-8);
});

test('warehouse pallets block walking while the central pickup remains open', () => {
  const run = createDistrictRun(7);
  exploreDistrict(run);
  Object.assign(run, { x: -50.5, z: -57 });
  for (let frame = 0; frame < 5; frame++) moveInDistrict(run, { x: 0, z: -1 }, .25);
  assert.ok(run.z >= -58.3 && run.z < -58.2);
  Object.assign(run, { x: -44, z: -57 });
  moveInDistrict(run, { x: 0, z: -1 }, .25);
  assert.ok(run.z < -57.8);
});

test('northern traffic yields at North Station and ignores the avenue crossing', () => {
  const run = createDistrictRun();
  const northCar = run.traffic.at(-1);
  northCar.x = 19;
  Object.assign(run, { x: 26, z: -9 });
  moveInDistrict(run, { x: 0, z: 0 }, .1);
  assert.equal(northCar.braking, false);
  Object.assign(run, { x: 26, z: -53.5 });
  moveInDistrict(run, { x: 0, z: 0 }, .1);
  assert.equal(northCar.braking, true);
  Object.assign(run, { x: 24, z: northCar.z });
  moveInDistrict(run, { x: 0, z: 0 }, .1);
  assert.equal(northCar.braking, true);
});

test('the North Station commuter makes traffic yield and clears the road', () => {
  const run = createDistrictRun();
  const commuter = run.pedestrians.find(person => person.axis === 'z' && person.min < STATION.z + 5);
  const car = run.traffic.at(-1);
  commuter.z = -53.6;
  Object.assign(car, { x: 19, speed: 5 });
  move(run, 0, 0, 1);
  assert.ok(car.braking);
  move(run, 0, 0, 20);
  assert.ok(commuter.z > -48.8);
  assert.ok(car.speed > 0);
});

test('the shuttle stops short of a car crossing its route and continues after it clears', () => {
  const run = createDistrictRun();
  Object.assign(run, { x: 26, z: -54 });
  const car = run.traffic.at(-1);
  Object.assign(car, { x: 22, speed: 8 });
  assert.ok(districtShuttleClearance(run, { x: 26, z: -29 }, 2) < 1);
  assert.equal(districtShuttleClearance(run, { x: 67, z: -54 }, 2), 2);
  car.x = 37;
  assert.equal(districtShuttleClearance(run, { x: 26, z: -29 }, 2), 2);
});

test('walking directions take a clear diagonal along the park path', () => {
  const start = { x: PARK.x + 1, z: PARK.z - 8 };
  assert.deepEqual(districtWalkingRoute(start, PARK), [start, PARK]);
});

test('walking directions prefer the nearby North Station crossing', () => {
  const route = districtWalkingRoute({ x: 28, z: -56 }, { x: 28, z: -46 });
  const crosswalk = route.findIndex((point, index) => point.z > -51.1 && route[index - 1]?.z < -51.1);
  assert.ok(crosswalk > 0);
  assert.equal(route[crosswalk].x, 26);
});

test('the shuttle waits for a commuter crossing its path and can pass beside one', () => {
  const run = createDistrictRun();
  const commuter = run.pedestrians.find(person => person.axis === 'z' && person.min < STATION.z + 5);
  Object.assign(run, { x: 23, z: -54 });
  commuter.z = -53.9;
  assert.ok(districtShuttleClearance(run, { x: 26, z: -54 }, 3) < 3);
  commuter.z = -51;
  assert.equal(districtShuttleClearance(run, { x: 26, z: -54 }, 3), 3);
  Object.assign(run, { x: 26, z: -54 });
  assert.equal(districtShuttleClearance(run, { x: 26, z: -60 }, 6), 6);
});

test('warehouse inspection consumes delivery time and restarts if the player leaves', () => {
  const run = createDistrictRun(7);
  Object.assign(run, { x: STATION.x, z: STATION.z, stop: 1, mission: 'deliver' });
  assert.ok(interactInDistrict(run));
  assert.equal(run.stop, 1);
  for (let frame = 0; frame < 3; frame++) moveInDistrict(run, { x: 0, z: 1 }, .25);
  assert.equal(run.inspection, 0);
  assert.equal(run.stop, 1);
  Object.assign(run, { x: STATION.x, z: STATION.z });
  assert.ok(interactInDistrict(run));
  for (let frame = 0; frame < 5; frame++) moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(run.stop, 2);
  assert.equal(run.seconds, 2);
});

test('an interrupted overlook inspection resumes only within the plaza checkpoint', () => {
  const run = createDistrictRun(13);
  const checkpoint = { x: SOUTH_PLAZA.x, z: SOUTH_PLAZA.z, yaw: 0, stop: 1, seconds: 9, inspection: .5 };
  assert.ok(restoreDistrictContract(run, checkpoint));
  assert.equal(run.inspection, .5);
  moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(run.inspection, .25);
  assert.equal(districtTarget(run), SOUTH_PLAZA);
  moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(districtTarget(run), SOUTH_OVERLOOK);
  assert.equal(run.seconds, 9.5);

  assert.ok(restoreDistrictContract(run, { ...checkpoint, z: SOUTH_PLAZA.z - 3 }));
  assert.equal(run.inspection, 0);
  assert.equal(districtTarget(run), SOUTH_PLAZA);
});

test('clinic instruments require the plaza inspection before boarding the second shuttle', () => {
  const run = createDistrictRun(14);
  assert.ok(interactInDistrict(run));
  assert.equal(districtCanSprint(run), false);
  assert.deepEqual(districtShuttleRoutes(run).map(route => route.at(-1)), [SOUTH_PLAZA]);

  Object.assign(run, { x: SOUTH_PLAZA.x, z: SOUTH_PLAZA.z });
  assert.ok(interactInDistrict(run));
  assert.deepEqual(districtShuttleRoutes(run), []);
  for (let frame = 0; frame < 6; frame++) moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(districtTarget(run), CLINIC);
  assert.deepEqual(districtShuttleRoutes(run).map(route => route.at(-1)), [CLINIC]);
  assert.equal(run.seconds, 1.5);
});

test('North Station boarding is on a raised platform beside the level street', () => {
  assert.equal(districtWalkingHeight(STATION.x, STATION.z), STATION_PLATFORM.height);
  const midpoint = (STATION_PLATFORM.z1 + STATION_RAMP.endZ) / 2;
  assert.ok(Math.abs(districtWalkingHeight(STATION.x, midpoint) - STATION_PLATFORM.height / 2) < 1e-9);
  assert.equal(districtWalkingHeight(STATION.x, STATION_RAMP.endZ), 0);
  assert.equal(districtWalkingHeight(STATION_RAMP.x1 + .05, midpoint), 0);
  assert.equal(districtWalkingHeight(STATION_PLATFORM.x1 + .05, STATION.z), 0);
  assert.equal(districtWalkingHeight(26, 10), avenueWalkingHeight(26, 10));
});

test('North Station paving ends at the platform and ramp edges', () => {
  const rampMidpoint = (STATION_PLATFORM.z1 + STATION_RAMP.endZ) / 2;
  assert.equal(districtSurface(STATION.x, STATION.z), 'paving');
  assert.equal(districtSurface(STATION.x, rampMidpoint), 'paving');
  assert.equal(districtSurface(STATION.x, STATION_RAMP.endZ + .05), 'street');
  assert.equal(districtSurface(STATION_RAMP.x1 + .05, rampMidpoint), 'street');
  assert.equal(districtSurface(STATION_PLATFORM.x1 + .05, STATION.z), 'street');
});

test('northbound glassware requires inspection and can expire at the register', () => {
  const run = createDistrictRun(6);
  Object.assign(run, { x: STATION.x, z: STATION.z, stop: 1, mission: 'deliver' });
  assert.ok(interactInDistrict(run));
  for (let frame = 0; frame < 7; frame++) moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(districtTarget(run), STATION);
  moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(districtTarget(run), CLINIC);

  Object.assign(run, { stop: 1, seconds: run.route.time - 1 });
  assert.ok(interactInDistrict(run));
  for (let frame = 0; frame < 4; frame++) moveInDistrict(run, { x: 0, z: 0 }, .25);
  assert.equal(run.mission, 'expired');
  assert.equal(run.inspection, 0);
  assert.equal(run.stop, 1);
});

test('clinic glassware limits sprint input to walking pace after pickup', () => {
  const run = createDistrictRun(4);
  const sprintNorth = { x: 0, z: -1, sprint: true };
  const start = run.z;
  moveInDistrict(run, sprintNorth, .25);
  assert.ok(Math.abs(start - run.z - 1.5) < 1e-9);
  Object.assign(run, { x: PARK.x, z: PARK.z });
  assert.equal(interactInDistrict(run), true);
  moveInDistrict(run, sprintNorth, .25);
  assert.ok(Math.abs(PARK.z - run.z - .875) < 1e-9);
  assert.equal(districtTarget(run), CLINIC);
  assert.equal(run.seconds, .25);
});

test('a long frame advances the delivery clock without a large movement jump', () => {
  const run = createDistrictRun();
  Object.assign(run, { x: DEPOT.x, z: DEPOT.z });
  assert.ok(interactInDistrict(run));
  moveInDistrict(run, { x: 0, z: 1 }, 1.8);
  assert.equal(run.seconds, 1.8);
  assert.ok(Math.abs(run.z - DEPOT.z - .875) < 1e-8);
  moveInDistrict(run, { x: 0, z: 0 }, run.route.time);
  assert.equal(run.mission, 'expired');
});

function move(run, x, z, frames) {
  for (let frame = 0; frame < frames; frame++) moveInDistrict(run, { x, z, sprint: true }, .25);
}

test('porcelain packing wears while sprinting and does not recover while walking', () => {
  const run = createDistrictRun(11);
  Object.assign(run, { x: 5, z: 58 });
  assert.ok(interactInDistrict(run));
  move(run, 0, -1, 12);
  assert.ok(Math.abs(run.cargoStress - 3) < 1e-8);
  const stress = run.cargoStress;
  moveInDistrict(run, { x: 0, z: -1 }, .25);
  assert.equal(run.cargoStress, stress);
  move(run, 0, 0, 2);
  assert.equal(run.cargoStress, stress);
  move(run, 0, -1, 12);
  assert.equal(run.mission, 'deliver');
  move(run, 0, 1, 8);
  assert.equal(run.mission, 'cargo-damaged');
  assert.equal(interactInDistrict(run), false);
});

test('packing wear tracks distance and stops when blocked or aboard a shuttle', () => {
  const run = createDistrictRun(16);
  assert.ok(interactInDistrict(run));
  Object.assign(run, { x: 5, z: 57 });
  move(run, 0, 1, 6);
  assert.ok(run.cargoStress > .4 && run.cargoStress < .5);
  const stress = run.cargoStress;
  move(run, 0, 1, 20);
  assert.equal(run.cargoStress, stress);
  run.riding = true;
  move(run, 1, 0, 20);
  assert.equal(run.cargoStress, stress);
  assert.equal(run.mission, 'deliver');
});

test('South Plaza stays reachable while the fountain blocks the central route', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 5, z: 57 });
  move(run, 0, 1, 6);
  assert.ok(run.z > 59.6 && run.z <= 59.75);
  move(run, 1, 0, 2);
  move(run, 0, 1, 4);
  assert.ok(run.z > 64);
});

test('the following camera retracts near a building and extends on an open street', () => {
  assert.equal(districtFollowDistance(5, 55, 0), 3.2);
  assert.ok(districtFollowDistance(0, 49, 0) < .9);
});

test('the planted plaza border blocks the beds but leaves its central exit open', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 5, z: 65 });
  move(run, 0, 1, 2);
  assert.ok(run.z > 67);
  move(run, 0, 1, 4);
  assert.ok(run.z > 70 && run.z < 71.1);
  Object.assign(run, { x: 10, z: 63 });
  move(run, 0, 1, 2);
  assert.ok(run.z <= 64.3);
});

test('walking directions use the planted border opening in both directions', () => {
  const plaza = { x: 5, z: 58 }, terrace = { x: 5, z: 69 };
  for (const [start, end] of [[plaza, terrace], [terrace, plaza]]) {
    const route = districtWalkingRoute(start, end);
    assert.equal(route.at(-1), end);
    assert.ok(route.some(({ x, z }) => x > 3 && x < 7.5 && z === 66));
    const distance = route.slice(1).reduce((length, point, index) =>
      length + Math.hypot(point.x - route[index].x, point.z - route[index].z), 0);
    assert.ok(distance <= 17);
  }
});

test('the overlook survey bench stops walking without blocking the delivery point', () => {
  const run = createDistrictRun();
  exploreDistrict(run);
  Object.assign(run, { x: 7, z: 68 });
  move(run, 0, 1, 2);
  assert.ok(run.z > 69 && run.z < 69.6);
  Object.assign(run, { x: 5, z: 68 });
  move(run, 0, 1, .5);
  assert.ok(run.z > 69);
});

test('a street offer appears only at an unlocked pickup during free roam', () => {
  const run = createDistrictRun(3);
  Object.assign(run, { x: ARCADE.x, z: ARCADE.z });
  assert.deepEqual(nearbyContracts(run, 3), []);
  exploreDistrict(run);
  assert.deepEqual(nearbyContracts(run, 2), []);
  assert.deepEqual(nearbyContracts(run, 3), [3]);
  run.x += 2.1;
  assert.deepEqual(nearbyContracts(run, 3), []);
});

test('park and depot pedestrians have matching models and patrol clear paths', () => {
  const run = createDistrictRun();
  const walkers = makePedestrians(new THREE.Scene());
  assert.equal(walkers.length, run.pedestrians.length + 1);
  const patrols = run.pedestrians.slice(-2);
  const initialDirections = patrols.map(person => person.direction);
  const reversed = new Set();
  for (const person of patrols) {
    assert.ok(districtWalkSegmentClear({ x: person.x, z: person.min }, { x: person.x, z: person.max }));
  }
  for (let frame = 0; frame < 56; frame++) {
    moveInDistrict(run, { x: 0, z: 0 }, .25);
    patrols.forEach((person, index) => {
      assert.ok(person.z >= person.min && person.z <= person.max);
      if (person.direction !== initialDirections[index]) reversed.add(person);
    });
  }
  for (const person of patrols) {
    assert.ok(person.distance > 10);
    assert.ok(reversed.has(person));
  }
});

test('arcade pedestrians follow their own lanes and yield to the player', () => {
  const run = createDistrictRun(3);
  const walker = run.pedestrians[0];
  run.x = walker.x + 1;
  run.z = walker.z;
  move(run, 0, 0, 4);
  assert.ok(walker.distance > 0);
  assert.ok(run.x - walker.x >= .7);
  assert.equal(walker.walking, false);
  move(run, 0, 1, 2);
  move(run, 0, 0, 4);
  assert.equal(walker.walking, true);
  move(run, 0, 0, 120);
  assert.equal(walker.direction, -1);
  assert.equal(walker.z, 28.35);
});

test('the central crossing pedestrian activates yielding traffic and clears both lanes', () => {
  const run = createDistrictRun();
  const commuter = run.pedestrians[2];
  const car = run.traffic[0];
  let yielded = false, crossed = false;
  for (let frame = 0; frame < 1400; frame++) {
    moveInDistrict(run, { x: 0, z: 0 }, .02);
    yielded ||= car.braking && Math.abs(car.x - 26) < 10;
    for (const vehicle of run.traffic) {
      assert.ok(Math.abs(vehicle.x - commuter.x) >= CAR.halfLength + .3
        || Math.abs(vehicle.z - commuter.z) >= CAR.halfWidth + .3);
    }
    if (commuter.z > 10.5) { crossed = true; break; }
  }
  assert.ok(yielded);
  assert.ok(crossed);
});

test('Arcade posts block the adjacent walking lane while leaving clearance under the roof', () => {
  assert.equal(districtWalkSegmentClear({ x: -1.5, z: 26.96 }, { x: .5, z: 26.96 }), false);
  assert.equal(districtWalkSegmentClear({ x: -1.5, z: 27.3 }, { x: .5, z: 27.3 }), true);
});

test('the arcade shortcut opens under the roof and makes the dispatch deadline reachable', () => {
  const blocked = createDistrictRun(3);
  blocked.z = 24;
  move(blocked, 1, 0, 20);
  assert.ok(blocked.x < -11);

  const run = createDistrictRun(3);
  assert.equal(districtTarget(run), ARCADE);
  move(run, 1, 0, 13);
  assert.equal(interactInDistrict(run), true);
  move(run, 1, 0, 18);
  move(run, 0, -1, 4);
  move(run, 1, 0, 11);
  move(run, 0, 1, 4);
  assert.equal(districtTarget(run), PARK);
  assert.equal(interactInDistrict(run), true);
  move(run, 0, -1, 4);
  move(run, -1, 0, 11);
  move(run, 0, 1, 4);
  move(run, -1, 0, 35);
  move(run, 0, -1, 12);
  move(run, -1, 0, 30);
  move(run, 0, 1, 12);
  assert.equal(districtTarget(run), DEPOT);
  assert.equal(interactInDistrict(run), true);
  assert.equal(run.mission, 'delivered');
  assert.ok(run.seconds < run.route.time);
});

test('walking directions use the arcade shortcut and prefer marked crossings', () => {
  const start = { x: -15, z: 30 };
  const arcade = districtWalkingRoute(start, PARK);
  assert.deepEqual(arcade[0], start);
  assert.equal(arcade.at(-1), PARK);
  const middle = arcade.find(point => point.x === 4);
  assert.equal(middle.z, 30);
  const road = districtWalkingRoute(CLINIC, PARK).filter(point => Math.abs(point.z) < 8);
  assert.ok(road.length);
  assert.ok(road.every(point => CROSSINGS.some(crossing => Math.abs(crossing - point.x) <= 1.45)));
});

test('all six curb ramps join the road and sidewalk at the rendered heights', () => {
  const { roadEdge, outerEdge, height, rampStart } = AVENUE_WALK;
  for (const x of CROSSINGS) for (const side of [-1, 1]) {
    assert.equal(avenueWalkingHeight(x, side * (roadEdge - .01)), 0);
    assert.equal(avenueWalkingHeight(x, side * roadEdge), rampStart);
    assert.ok(Math.abs(avenueWalkingHeight(x, side * (roadEdge + outerEdge) / 2) - (rampStart + height) / 2) < 1e-9);
    assert.equal(avenueWalkingHeight(x, side * outerEdge), height);
    assert.equal(avenueWalkingHeight(x + 2, side * roadEdge), height);
  }
});

test('free roam keeps position, movement and traffic without a delivery deadline', () => {
  const run = createDistrictRun();
  Object.assign(run, { mission: 'deliver', seconds: run.route.time - .01 });
  const initialZ = run.z, initialTraffic = run.traffic[0].x;
  exploreDistrict(run);
  assert.equal(run.z, initialZ);
  assert.equal(districtTarget(run), undefined);
  assert.equal(interactInDistrict(run), false);
  move(run, 0, 1, 5);
  assert.ok(run.z > initialZ);
  assert.notEqual(run.traffic[0].x, initialTraffic);
  assert.equal(run.mission, 'roam');
  assert.equal(run.seconds, run.route.time - .01);
  const { x, z, traffic } = run;
  run.waypoint = PARK;
  assert.equal(acceptDistrictContract(run, 1), true);
  assert.deepEqual([run.x, run.z, run.traffic], [x, z, traffic]);
  assert.equal(run.waypoint, undefined);
  assert.equal(run.seconds, 0);
  assert.equal(districtTarget(run), WORKSHOP);
  assert.equal(acceptDistrictContract(run, 0), false);
});

test('blocks stop pedestrians and the outer boundary keeps them inside the district', () => {
  const run = createDistrictRun();
  move(run, 1, 0, 100);
  assert.ok(run.x < DISTRICT.blocks[1].x0);
  assert.ok(run.x > DISTRICT.blocks[1].x0 - 1);
  move(run, -1, 0, 100);
  assert.ok(run.x > -DISTRICT.halfWidth);
  assert.ok(run.x < -DISTRICT.halfWidth + 1);
});

test('the park paths stay open while its raised beds block movement', () => {
  const run = createDistrictRun();
  Object.assign(run, { x: 47.5, z: 15 });
  move(run, 0, 1, 24);
  assert.ok(run.z > 48, 'the central path crosses the former building footprint');
  Object.assign(run, { x: 40, z: 22 });
  move(run, 0, 1, 12);
  assert.ok(run.z > 24.85 && run.z <= 25, 'the planter stops the pedestrian at its rim');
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
  const { x, z } = run;
  assert.equal(acceptDistrictContract(run, 1), true);
  assert.deepEqual([run.x, run.z], [x, z]);
  assert.equal(run.seconds, 0);
  assert.equal(districtTarget(run), WORKSHOP);
  assert.equal(interactInDistrict(run), true);
  assert.equal(districtTarget(run), CLINIC);
});

test('the delivery clock expires even when standing still', () => {
  const run = createDistrictRun();
  move(run, 0, 1, 7);
  interactInDistrict(run);
  move(run, 0, 0, 168);
  assert.equal(run.mission, 'expired');
  assert.equal(interactInDistrict(run), false);
});

test('the clinic relay requires both deliveries within a single running deadline', () => {
  const run = createDistrictRun(1);
  assert.equal(districtTarget(run), WORKSHOP);
  move(run, 0, 1, 7);
  assert.equal(interactInDistrict(run), true);
  assert.equal(districtTarget(run), CLINIC);
  move(run, 0, 1, 16);
  move(run, -1, 0, 27);
  move(run, 0, -1, 13);
  const elapsed = run.seconds;
  assert.ok(elapsed > 0);
  assert.equal(interactInDistrict(run), true);
  assert.equal(run.seconds, elapsed);
  assert.equal(districtTarget(run), DEPOT);
  assert.equal(interactInDistrict(run), false);
  move(run, 0, 1, 19);
  move(run, -1, 0, 61);
  move(run, 0, 1, 20);
  assert.equal(interactInDistrict(run), true);
  assert.equal(run.mission, 'delivered');
});

test('park service uses the crossing and both stops before its shorter deadline', () => {
  const run = createDistrictRun(2);
  assert.equal(districtTarget(run), CLINIC);
  move(run, 0, 1, 7);
  assert.equal(interactInDistrict(run), true);
  assert.equal(districtTarget(run), PARK);
  move(run, 0, 1, 24);
  move(run, 1, 0, 14);
  move(run, 0, 1, 16);
  assert.equal(interactInDistrict(run), true);
  assert.equal(districtTarget(run), WORKSHOP);
  move(run, 0, -1, 13);
  move(run, 1, 0, 13);
  move(run, 0, -1, 29);
  assert.equal(interactInDistrict(run), true);
  assert.equal(run.mission, 'delivered');
  assert.ok(run.seconds < run.route.time);
});

test('avenue traffic yields to a pedestrian and resumes when the lane clears', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  run.x = car.x + 6.5;
  run.z = car.z;
  move(run, 0, 0, 8);
  assert.equal(car.speed, 0);
  assert.equal(car.braking, true);
  const stoppedAngle = car.wheelAngle;
  move(run, 0, 0, 1);
  assert.equal(car.wheelAngle, stoppedAngle);
  assert.ok(run.x - car.x > 2.55);
  move(run, 0, 1, 4);
  assert.ok(car.speed > 0);
  assert.equal(car.braking, false);
});

test('a shuttle passenger does not trigger pedestrian right of way', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  run.pedestrians = [];
  Object.assign(run, { x: 26, z: -9, riding: true });
  Object.assign(car, { x: 20, speed: 0 });
  move(run, 0, 0, 8);
  assert.ok(car.x > 24);
  assert.equal(car.braking, false);
});

test('cars approach marked crossings at a yield when someone waits at the curb', () => {
  const run = createDistrictRun();
  run.pedestrians = run.pedestrians.filter(person => person.axis !== 'z');
  const car = run.traffic[0];
  car.x = 17;
  run.traffic[1].x = -38;
  Object.assign(run, { x: 26, z: -9 });
  move(run, 0, 0, 4);
  assert.equal(car.speed, 0);
  assert.equal(car.braking, true);
  assert.ok(car.x + 2.15 < 26);
  move(run, 0, -1, 2);
  assert.ok(car.speed > 0);
});

test('traffic following decisions are independent of vehicle iteration order', () => {
  const update = reverse => {
    const run = createDistrictRun();
    const [follower, leader] = run.traffic;
    follower.x = 0;
    leader.x = 6.99;
    if (reverse) run.traffic.reverse();
    moveInDistrict(run, { x: 0, z: 0 }, .01);
    return { ...follower };
  };
  const forward = update(false);
  assert.equal(forward.braking, true);
  assert.deepEqual(update(true), forward);
});

test('a car already entering a crossing clears it when the pedestrian waits at the curb', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  car.x = 24;
  run.traffic[1].x = -38;
  for (const z of [-9, -5.6]) {
    car.x = 24;
    Object.assign(run, { x: 26, z });
    move(run, 0, 0, 2);
    assert.equal(car.braking, false);
    assert.ok(car.x > 26);
  }
});

test('a car clears a crossing when a pedestrian is waiting just outside its lane', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  const walker = run.pedestrians[2];
  Object.assign(run, { x: 26, z: 10 });
  Object.assign(car, { x: 25, speed: 0 });
  Object.assign(walker, { z: -2.94, direction: -1 });
  move(run, 0, 0, 12);
  assert.ok(car.x > walker.x + CAR.halfLength);
  assert.ok(walker.z < -3);
});

test('a following car leaves a physical gap behind a stationary crossing queue', () => {
  const run = createDistrictRun();
  run.pedestrians = [];
  const [follower, leader] = run.traffic;
  Object.assign(run, { x: 26, z: -9 });
  Object.assign(leader, { x: 20, speed: 0 });
  Object.assign(follower, { x: 13.01, speed: 8 });
  move(run, 0, 0, 4);
  assert.ok(leader.x - follower.x >= 2 * CAR.halfLength + .54);
  assert.equal(follower.speed, 0);
  assert.ok(follower.braking);
  run.z = -12;
  move(run, 0, 0, 3);
  assert.ok(follower.speed > 0);
  assert.ok(leader.x - follower.x < 7);
  move(run, 0, 0, 12);
  assert.ok(follower.speed > 0);
});

test('avenue traffic retains its remaining travel through the loop boundary', () => {
  const run = createDistrictRun();
  const car = run.traffic[0];
  car.x = 76.98;
  moveInDistrict(run, { x: 0, z: 0 }, .01);
  assert.ok(Math.abs(car.x - (-76.94)) < 1e-9);
  assert.ok(Math.abs(car.wheelAngle + .08 / CAR.wheelRadius) < 1e-9);
});
