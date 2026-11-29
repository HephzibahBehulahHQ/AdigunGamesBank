import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';
import { fordFlooded, JOURNEYS, roadClosed, ROADS } from './engine.js';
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

function gritTexture() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ink = tile.getContext('2d');
  let seed = 7161;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ink.fillStyle = '#d5c8b8';
  ink.fillRect(0, 0, 256, 256);
  const shades = ['#b4a694', '#e1d5c8', '#c1b5a4', '#a89b8d', '#ebe0d2'];
  for (let index = 0; index < 5600; index++) {
    const x = random() * 256, y = random() * 256;
    const radius = .35 + random() ** 3 * 2.2;
    ink.fillStyle = shades[Math.floor(random() * shades.length)];
    ink.fillRect(x, y, radius * 1.5, radius);
  }
  const texture = new THREE.CanvasTexture(tile);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function setTextureScale(geometry, horizontal, vertical) {
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getX(index) * horizontal, uv.getY(index) * vertical);
}

function buildHillside(scene, grit) {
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
  setTextureScale(ground, 52, 52);
  const hillside = new THREE.Mesh(ground, material('#ffffff', { map: grit, vertexColors: true, roughness: 1 }));
  hillside.receiveShadow = true;
  scene.add(hillside);
}

function buildInn(scene) {
  const [x, z] = sites.inn;
  const inn = new THREE.Group();
  inn.position.set(x, 0, z - 2.1);
  scene.add(inn);
  const plaster = '#b99a7b', wood = '#75503a', stone = ['#bda78f', '#9c866e', '#ae967a', '#c4ad8f'];
  box(inn, [4.3, .18, 3.15], [0, .08, 0], '#ad9478');
  box(inn, [4.1, 1.75, .23], [0, 1.04, -1.37], plaster);
  for (const side of [-1, 1]) {
    box(inn, [.23, 1.75, 2.74], [side * 1.94, 1.04, 0], plaster);
    box(inn, [1.59, 1.75, .23], [side * 1.255, 1.04, 1.37], plaster);
    box(inn, [4.28, .21, .13], [0, 2.13, side * 1.49], '#a68a70');
    box(inn, [.13, .21, 3.0], [side * 2.08, 2.13, 0], '#a68a70');
    for (let course = 0; course < 4; course++) {
      for (let block = 0; block < 4; block++) {
        const offset = .5 + block * .39 + course % 2 * .08;
        box(inn, [.33, .127, .09], [side * offset, .25 + course * .144, 1.505], stone[(course + block) % stone.length]);
      }
    }
    box(inn, [.33, .43, .028], [side * 1.31, 1.3, 1.504], '#594638');
    box(inn, [.39, .055, .125], [side * 1.31, 1.075, 1.53], '#938270');
  }
  box(inn, [4.25, .15, 3.03], [0, 1.965, 0], '#977252');
  box(inn, [1.08, .24, .29], [0, 1.7, 1.39], wood);
  box(inn, [1.08, .072, .45], [0, .165, 1.59], '#b49c80');
  const jar = new THREE.LatheGeometry([[0,0],[.15,0],[.22,.17],[.16,.33],[.091,.39],[.11,.43]]
    .map(point => new THREE.Vector2(...point)), 14);
  for (const side of [-1, 1]) {
    const pot = new THREE.Mesh(jar, material(side < 0 ? '#a67353' : '#9b6546', { roughness: .96 }));
    pot.position.set(side * .94, .02, 1.81);
    inn.add(pot);
  }
  box(inn, [1.13, .075, .36], [1.05, .46, 1.64], wood);
  for (const side of [-1, 1]) box(inn, [.13, .42, .24], [1.05 + side * .42, .21, 1.64], '#a68a70');
}

function buildShadedStop(scene) {
  const [x, z] = sites.shade;
  const shelter = new THREE.Group();
  shelter.position.set(x, 0, z - 2.3);
  scene.add(shelter);
  const wood = '#80604a';
  for (const side of [-1, 1]) {
    for (const depth of [-.91, .91]) {
      const height = depth > 0 ? 2.16 : 1.94;
      cylinder(shelter, .071, height, [side * 1.32, height / 2, depth], wood);
    }
    const rail = box(shelter, [.12, .13, 2.15], [side * 1.32, 2.06, 0], wood);
    rail.rotation.x = -.12;
  }
  for (let slat = 0; slat < 13; slat++) {
    const depth = -1.16 + slat * .19;
    const reed = box(shelter, [2.94, .065, .207], [0, 2.13 + depth * .12, depth],
      ['#be9c66', '#a98757', '#c5a26b'][slat % 3]);
    reed.rotation.x = -.12;
  }
  box(shelter, [2.08, .09, .38], [0, .43, -.55], '#95785c');
  for (const side of [-1, 1]) box(shelter, [.22, .4, .26], [side * .79, .2, -.55], '#9c856c');
}

export function createRoadScene(canvas) {
  const stage = createStage({ canvas, position: [0, 24, 24], target: [0, 0, 0], matchViewport: true });
  const { scene, camera, light } = stage;
  scene.background = new THREE.Color('#887060');
  scene.fog = new THREE.FogExp2('#887060', .018);
  const morning = new THREE.Color('#887060'), evening = new THREE.Color('#554b60');
  const highSun = new THREE.Color('#fff4df'), lowSun = new THREE.Color('#f8b987');
  const ambient = scene.children.find(object => object.isHemisphereLight);
  const shadowCamera = light.shadow.camera;
  shadowCamera.left = shadowCamera.bottom = -25;
  shadowCamera.right = shadowCamera.top = 25;
  shadowCamera.updateProjectionMatrix();
  light.shadow.normalBias = .022;
  const grit = gritTexture();
  buildHillside(scene, grit);
  const roads = ROADS.map(([from, to, turns]) => {
    const [x, z] = sites[from], [u, v] = sites[to];
    const distance = Math.hypot(u - x, v - z);
    const track = box(scene, [distance, .026, .64], [(x + u) / 2, -.018, (z + v) / 2], '#e1bd8a', { map: grit, roughness: 1 });
    setTextureScale(track.geometry, distance / 2.5, .64 / 2.5);
    track.rotation.y = -Math.atan2(v - z, u - x);
    return { from, to, turns, track };
  });
  buildInn(scene);
  buildShadedStop(scene);
  const water = box(scene, [8.2, .014, 1.32], [6.1, -.045, -5.68], '#637c78', { metalness: .12, roughness: .44 });
  const rocks = new THREE.DodecahedronGeometry(1, 0);
  const limestone = ['#a88466', '#b49c80', '#8f7460'].map(color => material(color, { roughness: 1 }));
  for (let i = 0; i < 27; i++) {
    const stone = new THREE.Mesh(rocks, limestone[i % limestone.length]);
    const x = -10.4 - (i % 4) * 1.44, z = 9.8 - i * .74;
    stone.position.set(x, hillsideHeight(x, z) + .28 + i % 3 * .18, z);
    stone.scale.set(.5 + i % 5 * .26, .55 + i % 3 * .22, .57 + i % 4 * .21);
    stone.rotation.y = i * 2.4;
    stone.castShadow = stone.receiveShadow = true;
    scene.add(stone);
  }
  const marker = new THREE.Mesh(new THREE.RingGeometry(.52, .63, 32), new THREE.MeshBasicMaterial({ color: '#ffdc90' }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const mount = makeMount(scene);
  const travelers = makeTravelers(mount.root, scene, sites.inn);
  mount.root.traverse(part => {
    if (part.isMesh) part.castShadow = part.receiveShadow = true;
  });
  mount.root.rotation.y = .9;
  const point = new THREE.Vector3();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastState, walkFrame = 0, assistFrame = 0;
  let closeView = false;
  function paint() {
    if (closeView) {
      const [innX, innZ] = sites.inn;
      const target = lastState.phase === 'sheltered' || lastState.overnight
        ? { x: innX, y: 0, z: innZ - .55 }
        : mount.root.position;
      camera.position.set(target.x + 3.5, target.y + 2.75, target.z + 4.4);
      camera.lookAt(target.x, target.y + 1, target.z);
      fitStudioCamera(camera, canvas, { verticalFov: 43, minimumAspect: .8 });
    } else {
      camera.position.set(0, 24, 24);
      camera.lookAt(0, 0, 0);
      fitStudioCamera(camera, canvas, { verticalFov: 48, minimumAspect: .76 });
    }
    stage.render();
  }
  function moveMount(state, x, z) {
    if (lastState?.stage === state.stage && lastState.place === state.place && state.elapsed >= lastState.elapsed) return;
    cancelAnimationFrame(walkFrame);
    walkFrame = 0;
    const destination = new THREE.Vector3(x + 3.35, 0, z + .64);
    const start = mount.root.position.clone();
    start.y = 0;
    const walking = lastState?.stage === state.stage && state.elapsed > lastState.elapsed;
    let path;
    if (walking) {
      const [fromX, fromZ] = sites[lastState.place];
      const from = new THREE.Vector3(fromX, 0, fromZ), to = new THREE.Vector3(x, 0, z);
      const entry = from.clone().lerp(to, .2), exit = from.clone().lerp(to, .8);
      path = new THREE.CurvePath();
      path.add(new THREE.QuadraticBezierCurve3(start, from, entry));
      path.add(new THREE.LineCurve3(entry, exit));
      path.add(new THREE.QuadraticBezierCurve3(exit, to, destination));
    }
    const position = new THREE.Vector3(), direction = new THREE.Vector3();
    function place(progress) {
      if (path) {
        path.getPoint(progress, position);
        path.getTangent(progress, direction);
        mount.root.rotation.y = Math.atan2(direction.x, direction.z);
      } else position.copy(destination);
      position.y = hillsideHeight(position.x, position.z);
      mount.root.position.copy(position);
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
    const duration = THREE.MathUtils.clamp(path.getLength() * 61, 550, 950);
    const walk = time => {
      const progress = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((time - started) / duration, 0, 1);
      place(progress);
      paint();
      walkFrame = progress < 1 ? requestAnimationFrame(walk) : 0;
    };
    walkFrame = requestAnimationFrame(walk);
  }
  function draw(state, close = false) {
    closeView = close;
    const previous = lastState;
    const plan = JOURNEYS[state.stage];
    const late = state.overnight ? .08 : state.elapsed / plan.daylight;
    scene.background.copy(morning).lerp(evening, late);
    scene.fog.color.copy(scene.background);
    ambient.intensity = THREE.MathUtils.lerp(2.3, 1.15, late);
    light.color.copy(highSun).lerp(lowSun, late);
    light.intensity = THREE.MathUtils.lerp(3.2, .83, late);
    light.position.set(-14 - 12 * late, 32 - 21 * late, 16);
    water.position.y = fordFlooded(state) ? .08 : -.045;
    const [x, z] = sites[state.place];
    marker.position.set(x, .09, z);
    moveMount(state, x, z);
    lastState = state;
    if (state !== previous) {
      cancelAnimationFrame(assistFrame);
      assistFrame = 0;
      const assisted = previous?.stage === state.stage && !previous.passenger && state.passenger
        && previous.place === state.place;
      const bound = previous?.stage === state.stage && !previous.bound && state.bound;
      if ((assisted || bound) && !reducedMotion.matches) {
        travelers.arrange(state, assisted ? 0 : 1);
        const pose = assisted ? progress => travelers.arrange(state, progress) : travelers.tend;
        pose(0);
        const started = performance.now();
        const assist = time => {
          const progress = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((time - started) / (bound ? 1100 : 525), 0, 1);
          pose(progress);
          paint();
          assistFrame = progress < 1 ? requestAnimationFrame(assist) : 0;
        };
        assistFrame = requestAnimationFrame(assist);
      } else travelers.arrange(state);
    }
    for (const { from, to, turns, track } of roads) {
      const closed = roadClosed(state, from, to, turns);
      track.material.color.set(closed ? '#8d6359' : '#e1bd8a');
    }
    paint();
    if (closeView) return;
    return Object.fromEntries(Object.entries(sites).map(([id, [siteX, siteZ]]) => {
      point.set(siteX, .25, siteZ).project(camera);
      return [id, [(point.x + 1) * 50, (1 - point.y) * 50]];
    }));
  }
  return { draw, dispose() {
    cancelAnimationFrame(walkFrame);
    cancelAnimationFrame(assistFrame);
    stage.dispose();
    grit.dispose();
  } };
}
