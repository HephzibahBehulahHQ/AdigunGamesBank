import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';
import { JOURNEYS, ROADS } from './engine.js';
import { makeMount } from './mount.js';
import { makeTravelers } from './characters.js';

const sites = { road: [-7, 7], ridge: [-6, -.8], shade: [5, 3], ford: [5.5, -5], inn: [-1, -9] };
const groundRoutes = ROADS.map(([from, to]) => {
  const [x, z] = sites[from], [endX, endZ] = sites[to];
  const dx = endX - x, dz = endZ - z;
  return { x, z, dx, dz, lengthSquared: dx * dx + dz * dz };
});

function hillsideHeight(x, z) {
  let clearance = Infinity;
  for (const track of groundRoutes) {
    const { x: startX, z: startZ, dx, dz, lengthSquared } = track;
    const t = THREE.MathUtils.clamp(((x - startX) * dx + (z - startZ) * dz) / lengthSquared, 0, 1);
    clearance = Math.min(clearance, Math.hypot(x - startX - t * dx, z - startZ - t * dz));
  }
  for (const [siteX, siteZ] of Object.values(sites)) {
    clearance = Math.min(clearance, Math.hypot(x - siteX, z - siteZ) - 1.5);
  }
  const ridge = 5.8 * Math.exp(-(((x + 15) / 7) ** 2 + ((z + 1) / 19) ** 2));
  const backSlope = 3.6 * Math.exp(-(((x - 3) / 16) ** 2 + ((z + 23) / 10) ** 2));
  const folds = Math.sin(x * .46 + z * .25) * .32 + Math.sin(z * .58 - x * .23) * .23;
  const bank = x > 1.9 && x < 10.4 ? 1 - THREE.MathUtils.smoothstep(Math.abs(z + 5.68), .5, 1.35) : 0;
  return -.04 + (ridge + backSlope + folds) * THREE.MathUtils.smoothstep(clearance, 1.3, 5.5) - bank * .22;
}

function buildHillside(scene) {
  const ground = new THREE.PlaneGeometry(130, 130, 156, 156).rotateX(-Math.PI / 2);
  const positions = ground.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  const dirt = new THREE.Color('#b69572'), rock = new THREE.Color('#90725d'), shade = new THREE.Color();
  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index), z = positions.getZ(index);
    const height = hillsideHeight(x, z);
    positions.setY(index, height);
    shade.copy(dirt).lerp(rock, THREE.MathUtils.clamp(height / 5, 0, 1));
    const mottling = Math.sin(x * 1.38 + z * .49) * Math.sin(z * .96 - x * .28) * .08;
    shade.multiplyScalar(1 + mottling).toArray(colors, index * 3);
  }
  ground.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  scene.add(new THREE.Mesh(ground, material('#ffffff', { vertexColors: true, roughness: 1 })));
}

export function createRoadScene(canvas) {
  const stage = createStage({ canvas, position: [0, 24, 24], target: [0, 0, 0], shadows: false });
  const { scene, camera } = stage;
  scene.background = new THREE.Color('#887060');
  scene.fog = new THREE.FogExp2('#887060', .018);
  buildHillside(scene);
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
  const water = box(scene, [8.2, .014, 1.32], [6.1, -.045, -5.68], '#637c78', { metalness: .12, roughness: .44 });
  const rocks = new THREE.DodecahedronGeometry(1, 0);
  const limestone = ['#a88466', '#b49c80', '#8f7460'].map(color => material(color, { roughness: 1 }));
  for (let i = 0; i < 27; i++) {
    const stone = new THREE.Mesh(rocks, limestone[i % limestone.length]);
    const x = -10.4 - (i % 4) * 1.44, z = 9.8 - i * .74;
    stone.position.set(x, hillsideHeight(x, z) + .28 + i % 3 * .18, z);
    stone.scale.set(.5 + i % 5 * .26, .55 + i % 3 * .22, .57 + i % 4 * .21);
    stone.rotation.y = i * 2.4;
    scene.add(stone);
  }
  const marker = new THREE.Mesh(new THREE.RingGeometry(.52, .63, 32), new THREE.MeshBasicMaterial({ color: '#ffdc90' }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const mount = makeMount(scene);
  const travelers = makeTravelers(mount.root);
  mount.root.rotation.y = .9;
  const point = new THREE.Vector3();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastState, walkFrame = 0;
  function moveMount(state, x, z) {
    if (lastState?.stage === state.stage && lastState.place === state.place && state.elapsed >= lastState.elapsed) return;
    cancelAnimationFrame(walkFrame);
    walkFrame = 0;
    const endX = x + 3.35, endZ = z + .64;
    const start = mount.root.position.clone();
    const walking = lastState?.stage === state.stage && state.elapsed > lastState.elapsed;
    if (walking) mount.root.rotation.y = Math.atan2(endX - start.x, endZ - start.z);
    function place(progress) {
      const stepX = THREE.MathUtils.lerp(start.x, endX, progress);
      const stepZ = THREE.MathUtils.lerp(start.z, endZ, progress);
      mount.root.position.set(stepX, hillsideHeight(stepX, stepZ), stepZ);
      const ease = Math.min(1, progress * 8, (1 - progress) * 8);
      const phase = progress * Math.PI * 6, amplitude = ease * .27;
      mount.stride(phase, amplitude);
      travelers.stride(phase, amplitude);
    }
    if (!walking || reducedMotion.matches) {
      place(1);
      return;
    }
    const started = performance.now();
    const duration = THREE.MathUtils.clamp(Math.hypot(endX - start.x, endZ - start.z) * 58, 360, 700);
    const walk = time => {
      const progress = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((time - started) / duration, 0, 1);
      place(progress);
      stage.render();
      walkFrame = progress < 1 ? requestAnimationFrame(walk) : 0;
    };
    walkFrame = requestAnimationFrame(walk);
  }
  function draw(state) {
    fitStudioCamera(camera, canvas, { verticalFov: 48, minimumAspect: .76 });
    const plan = JOURNEYS[state.stage];
    const fordClosed = state.elapsed < plan.fordOpens;
    water.position.y = fordClosed ? .08 : -.045;
    const [x, z] = sites[state.place];
    marker.position.set(x, .09, z);
    moveMount(state, x, z);
    travelers.arrange(state);
    lastState = state;
    for (const { from, to, track } of roads) {
      const closed = (plan.blockedRidge && [from, to].includes('ridge'))
        || (fordClosed && [from, to].includes('ford'));
      track.material.color.set(closed ? '#8d6359' : '#e1bd8a');
    }
    stage.render();
    return Object.fromEntries(Object.entries(sites).map(([id, [siteX, siteZ]]) => {
      point.set(siteX, .25, siteZ).project(camera);
      return [id, [(point.x + 1) * 50, (1 - point.y) * 50]];
    }));
  }
  return { draw, dispose() {
    cancelAnimationFrame(walkFrame);
    stage.dispose();
  } };
}
