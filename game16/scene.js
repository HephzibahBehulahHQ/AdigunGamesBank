import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';

const track = new THREE.CatmullRomCurve3([
  [-46, -24], [20, -29], [47, -18], [46, 4], [22, 13],
  [11, 29], [-32, 26], [-50, 11], [-52, -10]
].map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
const finish = .09;

function addKerbs(scene) {
  const placements = [];
  const sections = 230;
  for (let index = 0; index < sections; index++) {
    const fraction = index / sections;
    const point = track.getPointAt(fraction);
    const tangent = track.getTangentAt(fraction);
    const next = track.getTangentAt((fraction + 1 / sections) % 1);
    const turn = tangent.x * next.z - tangent.z * next.x;
    if (Math.abs(turn) < .023) continue;
    const side = Math.sign(turn);
    placements.push({
      position: [point.x - tangent.z * side * 5, .058, point.z + tangent.x * side * 5],
      yaw: -Math.atan2(tangent.z, tangent.x),
      color: index % 2 ? '#d9dfd8' : '#9a3842'
    });
  }
  const kerbs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.24, .09, .69),
    material('#ffffff', { roughness: .9 }), placements.length);
  const transform = new THREE.Object3D();
  placements.forEach(({ position, yaw, color }, index) => {
    transform.position.set(...position);
    transform.rotation.y = yaw;
    transform.updateMatrix();
    kerbs.setMatrixAt(index, transform.matrix);
    kerbs.setColorAt(index, new THREE.Color(color));
  });
  kerbs.receiveShadow = true;
  scene.add(kerbs);
}

function addGrandstand(scene) {
  const tiers = 5, seatsPerTier = 35;
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(.54, .35, .42),
    material('#ffffff', { roughness: .61 }), tiers * seatsPerTier);
  const transform = new THREE.Object3D();
  const palette = ['#608ea3', '#2d506a', '#b4c4bd'].map(color => new THREE.Color(color));
  let count = 0;
  for (let tier = 0; tier < tiers; tier++) {
    const y = .28 + tier * .52, z = -38 - tier * .92;
    box(scene, [32, .56, 1.08], [3, y, z], '#818c90');
    for (let column = 0; column < seatsPerTier; column++) {
      if (column % 9 === 8) continue;
      transform.position.set(-11.65 + column * .86, y + .48, z - .18);
      transform.updateMatrix();
      seats.setMatrixAt(count, transform.matrix);
      seats.setColorAt(count++, palette[Math.floor(column / 9) % palette.length]);
    }
  }
  seats.count = count;
  seats.receiveShadow = true;
  scene.add(seats);
  for (const x of [-12, -4.5, 3, 10.5, 18]) {
    box(scene, [.18, 5.55, .18], [x, 2.77, -42.72], '#52606b');
  }
  const canopy = box(scene, [32.8, .2, 3.1], [3, 5.55, -41.95], '#b9c6cb');
  canopy.rotation.x = -.075;
}

function surface(scene, inner, outer, height, color) {
  const vertices = [], triangles = [];
  const sections = 256;
  for (let index = 0; index <= sections; index++) {
    const fraction = index / sections;
    const point = track.getPointAt(fraction);
    const tangent = track.getTangentAt(fraction);
    for (const offset of [inner, outer]) {
      vertices.push(point.x - tangent.z * offset, height, point.z + tangent.x * offset);
    }
    if (index < sections) {
      const first = index * 2;
      triangles.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const strip = new THREE.Mesh(geometry, material(color, { side: THREE.DoubleSide, roughness: .9 }));
  strip.receiveShadow = true;
  scene.add(strip);
  return strip;
}

function bodywork(group, profile, paint) {
  const rings = 20;
  const vertices = [], triangles = [];
  profile.forEach(([x, y, halfWidth, halfHeight], section) => {
    for (let side = 0; side < rings; side++) {
      const angle = side / rings * Math.PI * 2;
      vertices.push(x, y + halfHeight * Math.sin(angle), halfWidth * Math.cos(angle));
      if (section === profile.length - 1) continue;
      const a = section * rings + side;
      const b = section * rings + (side + 1) % rings;
      triangles.push(a, a + rings, b, b, a + rings, b + rings);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const shell = new THREE.Mesh(geometry, paint);
  shell.castShadow = true;
  group.add(shell);
}

function makeCar(scene, color) {
  const group = new THREE.Group();
  bodywork(group, [
    [-1.55, .46, 0, 0], [-1.35, .47, .31, .16], [-.91, .49, .5, .2],
    [-.34, .47, .6, .2], [.22, .45, .49, .16], [.57, .44, .29, .14],
    [1.18, .39, .2, .1], [1.55, .34, 0, 0]
  ], material(color, { roughness: .31, metalness: .38 }));
  bodywork(group, [
    [-1.04, .61, 0, 0], [-.81, .68, .22, .11], [-.45, .72, .32, .19],
    [-.02, .7, .31, .16], [.31, .62, .18, .07], [.48, .6, 0, 0]
  ], material('#172c3e', { roughness: .14, metalness: .28 }));
  for (const [x, y, span] of [[-1.28, .86, 1.64], [1.4, .28, 1.5]]) {
    const wing = box(group, [.32, .06, span], [x, y, 0], '#141c27');
    wing.castShadow = true;
    for (const side of [-1, 1]) {
      box(group, [.36, .18, .07], [x, y, side * span / 2], color);
    }
  }
  for (const x of [-1.04, .97]) for (const side of [-1, 1]) {
    const z = side * .71;
    const tyre = cylinder(group, .3, .25, [x, .3, z], '#131821', { roughness: .94 });
    tyre.rotation.x = Math.PI / 2;
    tyre.castShadow = true;
    const rim = cylinder(group, .187, .035, [x, .3, z + side * .128], '#8d9ba5', { metalness: .7, roughness: .31 });
    rim.rotation.x = Math.PI / 2;
    const hub = cylinder(group, .078, .045, [x, .3, z + side * .147], '#293640');
    hub.rotation.x = Math.PI / 2;
  }
  scene.add(group);
  return group;
}

export function createRaceScene({ canvas, colors, qualitySelect, status }) {
  const stage = createStage({ canvas, qualitySelect, status, position: [42, 88, 84], matchViewport: true });
  const scene = stage.scene;
  const overview = stage.camera.position.clone();
  scene.background = new THREE.Color('#172c45');
  scene.fog = new THREE.Fog('#172c45', 130, 265);
  const terrain = box(scene, [620, .5, 620], [0, -.28, 0], '#334538', { roughness: 1 });
  terrain.receiveShadow = true;
  surface(scene, -5.6, 5.6, 0, '#374357');
  const asphalt = surface(scene, -4.8, 4.8, .019, '#222b39');
  surface(scene, -4.66, -4.43, .035, '#f7f3df');
  surface(scene, 4.43, 4.66, .035, '#f7f3df');
  surface(scene, -5.55, -4.82, .012, '#aab5bc');
  surface(scene, 4.82, 5.55, .012, '#aab5bc');
  addKerbs(scene);
  box(scene, [27, .03, 6.5], [3, 0, -16], '#686d71');
  const paddock = box(scene, [26, 2.7, 6], [2, 1.35, -10], '#7f9bad', { roughness: .64 });
  paddock.castShadow = true;
  box(scene, [27.2, .25, 7.2], [2, 2.82, -10], '#d3d8db');
  for (let bay = 0; bay < 8; bay++) {
    box(scene, [2.45, 2.05, .06], [-9.25 + bay * 3.2, 1.05, -13.03], '#202d36');
    box(scene, [2.38, .22, .08], [-9.25 + bay * 3.2, 2.27, -13.06], '#59dcd2');
  }
  addGrandstand(scene);
  const finishPoint = track.getPointAt(finish);
  const finishDirection = track.getTangentAt(finish);
  const finishLine = new THREE.Group();
  finishLine.position.copy(finishPoint);
  finishLine.rotation.y = -Math.atan2(finishDirection.z, finishDirection.x);
  for (let column = 0; column < 12; column++) {
    for (let row = 0; row < 2; row++) {
      box(finishLine, [.4, .012, .76], [row * .4 - .2, .037, (column - 5.5) * .76],
        (row + column) % 2 ? '#e7edf7' : '#121922');
    }
  }
  scene.add(finishLine);
  const cars = new Map(Object.entries(colors).map(([id, color]) => [id, makeCar(scene, color)]));
  const point = new THREE.Vector3(), tangent = new THREE.Vector3();
  let latest, frame = 0;

  function paint() {
    if (!latest) return;
    const trackside = canvas.dataset.camera === 'trackside';
    fitStudioCamera(stage.camera, canvas, trackside
      ? { verticalFov: 44, minimumAspect: .8 }
      : { verticalFov: 50, minimumAspect: 1.25 });
    stage.render();
  }

  function place(car, fraction, lane) {
    const normalized = (fraction + 1) % 1;
    track.getPointAt(normalized, point);
    track.getTangentAt(normalized, tangent);
    car.position.set(point.x - tangent.z * lane, .055, point.z + tangent.x * lane);
    car.rotation.y = -Math.atan2(tangent.z, tangent.x);
  }

  function stopReplay() {
    cancelAnimationFrame(frame);
    delete canvas.dataset.replaying;
    delete canvas.dataset.camera;
    stage.camera.position.copy(overview);
    stage.camera.lookAt(0, 0, 0);
  }

  function update(race, order) {
    stopReplay();
    latest = race;
    asphalt.material.roughness = race.events.at(-1)?.weather === 'Wet' ? .26 : .9;
    const active = order.filter(driver => !driver.status.startsWith('DNF'));
    for (const [id, car] of cars) car.visible = active.some(driver => driver.id === id);
    let spacing = -.022;
    const leader = active[0];
    active.forEach((driver, index) => {
      const car = cars.get(driver.id);
      // Approximate spacing at the leader's finish using cumulative time gaps.
      // Keep close cars separated and cap the view to one circuit.
      const gap = (driver.time - leader.time) / (leader.lapTime || 94);
      spacing = Math.min(.92, Math.max(gap, spacing + .022));
      place(car, finish - spacing, index % 2 ? -1.5 : 1.5);
    });
    paint();
  }

  function replay(race, order, trackside = false) {
    update(race, order);
    const finishers = order.filter(driver => Number.isFinite(driver.lapTime));
    if (!finishers.length) return;
    const duration = 2800;
    const lastTime = Math.max(...finishers.map(driver => driver.lapTime));
    const start = performance.now();
    canvas.dataset.replaying = 'true';
    if (trackside) {
      canvas.dataset.camera = 'trackside';
      stage.camera.position.set(finishPoint.x - finishDirection.x * 6 - finishDirection.z * 16,
        5.2, finishPoint.z - finishDirection.z * 6 + finishDirection.x * 16);
      stage.camera.lookAt(finishPoint.x - finishDirection.x * 4, .2, finishPoint.z - finishDirection.z * 4);
    }
    function animate(time) {
      const elapsed = Math.min(1, (time - start) / duration);
      if (elapsed === 1) {
        update(race, order);
        return;
      }
      finishers.forEach((driver, index) => {
        const progress = Math.min(1, elapsed * lastTime / driver.lapTime);
        const fraction = trackside
          ? finish + (progress - .91) * .09 - .009 * index
          : finish + progress - .028 * index * (1 - progress);
        place(cars.get(driver.id), fraction,
          (index - (finishers.length - 1) / 2) * 1.4);
      });
      paint();
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }

  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  qualitySelect.addEventListener('change', paint);
  return { update, replay, stopReplay, dispose() {
    stopReplay();
    resize.disconnect();
    qualitySelect.removeEventListener('change', paint);
    stage.dispose();
  } };
}
