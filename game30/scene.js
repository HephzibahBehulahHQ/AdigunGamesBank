import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';
import { JOURNEYS, ROADS } from './engine.js';

const sites = { road: [-7, 7], ridge: [-6, -.8], shade: [5, 3], ford: [5.5, -5], inn: [-1, -9] };

export function createRoadScene(canvas) {
  const stage = createStage({ canvas, position: [0, 24, 24], target: [0, 0, 0], shadows: false });
  const { scene, camera } = stage;
  scene.background = new THREE.Color('#887060');
  scene.fog = new THREE.FogExp2('#887060', .018);
  box(scene, [170, .28, 170], [0, -.21, 0], '#b59068', { roughness: 1 });
  const roads = ROADS.map(([from, to]) => {
    const [x, z] = sites[from], [u, v] = sites[to];
    const track = box(scene, [Math.hypot(u - x, v - z), .045, .64], [(x + u) / 2, .045, (z + v) / 2], '#e1bd8a');
    track.rotation.y = -Math.atan2(v - z, u - x);
    return { from, to, track };
  });
  const [innX, innZ] = sites.inn;
  box(scene, [2.8, 1.42, 2.1], [innX, .71, innZ - 1], '#d5b993');
  box(scene, [3, .2, 2.24], [innX, 1.48, innZ - 1], '#916342');
  box(scene, [.63, 1.06, .12], [innX, .53, innZ + .07], '#654730');
  const [shadeX, shadeZ] = sites.shade;
  for (const offset of [-1, 1]) {
    cylinder(scene, .085, 2.14, [shadeX + offset, 1.07, shadeZ - 1.45], '#79563c');
    cylinder(scene, .085, 2.14, [shadeX + offset, 1.07, shadeZ - 2.65], '#79563c');
  }
  box(scene, [2.36, .085, 1.54], [shadeX, 2.18, shadeZ - 2.06], '#92794d');
  box(scene, [8.2, .014, 1.32], [6.1, .072, -5.68], '#637c78', { metalness: .12, roughness: .44 });
  const rocks = new THREE.DodecahedronGeometry(1, 0);
  const limestone = ['#a88466', '#b49c80', '#8f7460'].map(color => material(color, { roughness: 1 }));
  for (let i = 0; i < 27; i++) {
    const stone = new THREE.Mesh(rocks, limestone[i % limestone.length]);
    stone.position.set(-10.4 - (i % 4) * 1.44, .28 + i % 3 * .18, 9.8 - i * .74);
    stone.scale.set(.5 + i % 5 * .26, .55 + i % 3 * .22, .57 + i % 4 * .21);
    stone.rotation.y = i * 2.4;
    scene.add(stone);
  }
  const marker = new THREE.Mesh(new THREE.RingGeometry(.52, .63, 32), new THREE.MeshBasicMaterial({ color: '#ffdc90' }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const point = new THREE.Vector3();
  function draw(state) {
    fitStudioCamera(camera, canvas, { verticalFov: 48, minimumAspect: .76 });
    const plan = JOURNEYS[state.stage];
    const [x, z] = sites[state.place];
    marker.position.set(x, .09, z);
    for (const { from, to, track } of roads) {
      const closed = (plan.blockedRidge && [from, to].includes('ridge'))
        || (state.elapsed < plan.fordOpens && [from, to].includes('ford'));
      track.material.color.set(closed ? '#8d6359' : '#e1bd8a');
    }
    stage.render();
    return Object.fromEntries(Object.entries(sites).map(([id, [siteX, siteZ]]) => {
      point.set(siteX, .25, siteZ).project(camera);
      return [id, [(point.x + 1) * 50, (1 - point.y) * 50]];
    }));
  }
  return { draw, dispose: () => stage.dispose() };
}
