import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';

const track = new THREE.CatmullRomCurve3([
  [-46, -24], [20, -29], [47, -18], [46, 4], [22, 13],
  [11, 29], [-32, 26], [-48, 10], [-35, -4]
].map(([x, z]) => new THREE.Vector3(x, 0, z)), true);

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

function makeCar(scene, color) {
  const group = new THREE.Group();
  const rear = box(group, [2.2, .36, 1.28], [-.38, .48, 0], color, { roughness: .32, metalness: .45 });
  const nose = box(group, [1.2, .22, .56], [1, .43, 0], color, { roughness: .32, metalness: .45 });
  const canopy = box(group, [1.04, .34, .67], [-.26, .74, 0], '#15283b', { roughness: .13 });
  canopy.rotation.z = -.14;
  const wing = box(group, [.36, .1, 1.68], [-1.4, .9, 0], '#111827');
  for (const x of [-1.04, .97]) for (const z of [-.75, .75]) {
    const tyre = cylinder(group, .29, .27, [x, .3, z], '#131821', { roughness: .94 });
    tyre.rotation.x = Math.PI / 2;
  }
  for (const part of [rear, nose, canopy, wing]) part.castShadow = true;
  scene.add(group);
  return group;
}

export function createRaceScene(canvas, colors) {
  const stage = createStage({ canvas, position: [42, 88, 84] });
  const scene = stage.scene;
  scene.background = new THREE.Color('#172c45');
  scene.fog = new THREE.Fog('#172c45', 130, 265);
  const terrain = box(scene, [216, .5, 186], [0, -.28, 0], '#354455', { roughness: 1 });
  terrain.receiveShadow = true;
  surface(scene, -5.6, 5.6, 0, '#374357');
  const asphalt = surface(scene, -4.8, 4.8, .019, '#222b39');
  surface(scene, -4.66, -4.43, .035, '#f7f3df');
  surface(scene, 4.43, 4.66, .035, '#f7f3df');
  const cars = new Map(Object.entries(colors).map(([id, color]) => [id, makeCar(scene, color)]));
  const point = new THREE.Vector3(), tangent = new THREE.Vector3();
  let latest;

  function paint() {
    if (!latest) return;
    fitStudioCamera(stage.camera, canvas, { verticalFov: 50, minimumAspect: 1.25 });
    stage.render();
  }

  function update(race, order) {
    latest = race;
    asphalt.material.roughness = race.events.at(-1)?.weather === 'Wet' ? .26 : .9;
    const active = order.filter(driver => !driver.status.startsWith('DNF'));
    for (const [id, car] of cars) car.visible = active.some(driver => driver.id === id);
    active.forEach((driver, index) => {
      const car = cars.get(driver.id);
      // Display classification snapshots, not inferred continuous race positions.
      const fraction = ((race.lap * .137 - index * .028) % 1 + 1) % 1;
      track.getPointAt(fraction, point);
      track.getTangentAt(fraction, tangent);
      const lane = index % 2 ? -1.5 : 1.5;
      car.position.set(point.x - tangent.z * lane, .055, point.z + tangent.x * lane);
      car.rotation.y = -Math.atan2(tangent.z, tangent.x);
    });
    paint();
  }

  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  return { update, dispose() { resize.disconnect(); stage.dispose(); } };
}
