import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';
import { HARVESTS, LOCATIONS } from './engine.js';
import headMesh from './character-head.json' with { type: 'json' };

const sites = {
  home: [-5.4, 6.9], well: [4.8, 3.5], near: [-5.7, -.1],
  ridge: [4.5, -5.2], far: [-4.3, -9.1]
};

function soilTexture(furrowed) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  let seed = 813;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296 - .5;
  };
  const size = 19;
  const clods = Array.from({ length: size * size }, random);
  const sample = (column, row) => clods[(row % size) * size + column % size];
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = x / canvas.width, v = y / canvas.height;
      const column = Math.floor(u * size), row = Math.floor(v * size);
      const dx = u * size - column, dy = v * size - row;
      const top = THREE.MathUtils.lerp(sample(column, row), sample(column + 1, row), dx);
      const bottom = THREE.MathUtils.lerp(sample(column, row + 1), sample(column + 1, row + 1), dx);
      const clumps = THREE.MathUtils.lerp(top, bottom, dy);
      const ridge = furrowed ? Math.cos((v - .136) * 11 * Math.PI + .16 * Math.sin(6 * Math.PI * u)) : 0;
      const value = 161 + 46 * clumps + 31 * random() + 35 * ridge;
      const index = (y * canvas.width + x) * 4;
      image.data.set([value, value * .94, value * .83, 255], index);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!furrowed) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(26, 26);
  }
  texture.anisotropy = 4;
  return texture;
}

function makeReaperBundles(scene) {
  const [x, z] = sites.ridge;
  const stem = new THREE.CylinderGeometry(.018, .018, .88, 5);
  const ear = new THREE.ConeGeometry(.058, .29, 6);
  const straw = material('#b78a48', { roughness: .98 });
  const grain = material('#d7b575', { roughness: .94 });
  const cord = material('#705432', { roughness: 1 });
  return Array.from({ length: 3 }, (_, bundleIndex) => {
    const bundle = new THREE.Group();
    bundle.position.set(x + .15 + bundleIndex * .76, .24, z - .7);
    bundle.rotation.y = -.22 + bundleIndex * .19;
    for (let index = 0; index < 9; index++) {
      const stalk = new THREE.Group();
      const angle = index * 2.4;
      stalk.position.set(Math.cos(angle) * .11, Math.sin(angle) * .067, 0);
      stalk.rotation.x = Math.PI / 2;
      stalk.rotation.z = Math.cos(angle) * .12;
      stalk.add(new THREE.Mesh(stem, straw));
      const head = new THREE.Mesh(ear, grain);
      head.position.y = .48 + Math.sin(angle) * .085;
      stalk.add(head);
      bundle.add(stalk);
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(.126, .023, 6, 14), cord);
    tie.scale.y = .67;
    bundle.add(tie);
    bundle.visible = false;
    scene.add(bundle);
    return bundle;
  });
}

function buildHome(scene) {
  const [x, z] = sites.home;
  const clay = '#c6a878', timber = '#75533a';
  const masonry = ['#aa9069', '#bca182', '#9c8263', '#c9af84'];
  const home = new THREE.Group();
  home.position.set(x, 0, z);
  scene.add(home);
  box(home, [3.52, .28, 2.72], [0, .14, 0], '#9d835f');
  box(home, [3.48, 1.5, .18], [0, 1.03, -1.25], clay);
  for (const side of [-1, 1]) {
    box(home, [.18, 1.5, 2.55], [side * 1.65, 1.03, 0], clay);
  }
  box(home, [1.67, 1.5, .22], [-.905, 1.03, 1.24], clay);
  box(home, [.98, 1.5, .22], [1.247, 1.03, 1.24], clay);
  box(home, [.84, .24, .29], [.35, 1.66, 1.24], timber);
  box(home, [.69, .035, .73], [.35, .29, 1.46], '#9b8160');
  for (let row = 0; row < 2; row++) {
    for (let stone = 0; stone < 9; stone++) {
      box(home, [.37, .095, .098], [-1.55 + stone * .386, .101 + row * .106, 1.35], masonry[(stone + row * 3) % masonry.length]);
    }
  }
  box(home, [3.83, .18, 3.04], [0, 1.88, 0], '#987457');
  for (const side of [-1, 1]) {
    box(home, [3.77, .24, .13], [0, 2.02, side * 1.46], clay);
    box(home, [.13, .24, 2.83], [side * 1.82, 2.02, 0], clay);
  }
  for (let beam = 0; beam < 7; beam++) {
    box(home, [.105, .106, .285], [-1.5 + beam * .5, 1.81, 1.46], timber);
  }
}

function buildWell(scene) {
  const [x, z] = sites.well;
  const tones = ['#8d8575', '#aea494', '#9f9683', '#797365'];
  const stone = new THREE.BoxGeometry(.41, .18, .29);
  for (let course = 0; course < 3; course++) {
    for (let block = 0; block < 12; block++) {
      const angle = (block + course * .5) * Math.PI / 6;
      const radius = .77;
      const brick = new THREE.Mesh(stone, material(tones[(block + course) % tones.length], { roughness: 1 }));
      brick.position.set(x + Math.cos(angle) * radius, .12 + course * .185, z + Math.sin(angle) * radius);
      brick.rotation.y = Math.PI / 2 - angle;
      scene.add(brick);
    }
  }
  cylinder(scene, .73, .05, [x, .25, z], '#274e5a', { roughness: .28, metalness: .14 });
}

function makeRuth(scene) {
  const root = new THREE.Group();
  root.name = 'ruth';
  scene.add(root);
  const linen = material('#6d3c32', { roughness: .98 });
  const wool = material('#bca57e', { roughness: 1 });
  const skin = material('#94674d', { roughness: .86 });
  const leather = material('#4b3224', { roughness: .96 });
  const waist = new THREE.Group();
  waist.position.y = .95;
  root.add(waist);
  const upper = new THREE.Group();
  upper.position.y = -.95;
  waist.add(upper);
  const add = (geometry, finish, x, y, z, parent = upper) => {
    const part = new THREE.Mesh(geometry, finish);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  };
  const robe = profile => new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), 24).scale(1, 1, .7);
  add(robe([[.23,.09],[.215,.25],[.183,.46],[.157,.74],[.15,.95]]), linen, 0, 0, 0, root);
  add(robe([[.15,.92],[.15,.95],[.168,1.13],[.184,1.28],[.16,1.35],[.078,1.39]]), linen, 0, 0, 0);
  add(new THREE.TorusGeometry(.153, .021, 7, 24).rotateX(Math.PI / 2).scale(1, 1, .72), leather, 0, .95, 0, root);
  const feet = [];
  let gleaningArm;
  for (const side of [-1, 1]) {
    feet.push(add(new THREE.SphereGeometry(1, 12, 8).scale(.071, .037, .128), leather, side * .09, .044, .057, root));
    const sleeve = add(new THREE.CapsuleGeometry(.055, .27, 5, 12), linen, side * .19, 1.17, .014);
    sleeve.rotation.z = side * .22;
    const arm = add(new THREE.CapsuleGeometry(.041, .19, 5, 10), skin, side * .22, .99, .09);
    arm.rotation.x = -.66;
    if (side === -1) gleaningArm = arm;
  }
  const head = new THREE.BufferGeometry();
  head.setAttribute('position', new THREE.Float32BufferAttribute(headMesh.positions, 3));
  head.setIndex(headMesh.indices);
  head.computeVertexNormals();
  add(head, skin, 0, 1.385, 0);
  add(new THREE.SphereGeometry(1, 16, 12).scale(.099, .114, .082), wool, 0, 1.514, -.032);
  const shawl = new THREE.LatheGeometry([[.198,1.2],[.172,1.33],[.091,1.43]]
    .map(([radius, y]) => new THREE.Vector2(radius, y)), 18, Math.PI / 2, Math.PI).scale(1, 1, .78);
  add(shawl, wool, 0, 0, 0);
  const wicker = material('#b8864e', { roughness: 1 });
  const basket = new THREE.LatheGeometry([[0,0],[.112,0],[.155,.146],[.143,.146],[.105,.024],[0,.024]]
    .map(([radius, y]) => new THREE.Vector2(radius, y)), 20);
  add(basket, wicker, .255, .79, .22);
  for (let row = 0; row < 3; row++) {
    add(new THREE.TorusGeometry(.121 + row * .013, .009, 5, 20).rotateX(Math.PI / 2),
      leather, .255, .82 + row * .043, .22);
  }
  const fill = add(new THREE.SphereGeometry(1, 12, 8).scale(.132, .05, .132), material('#dbb370'), .255, .88, .22);
  return { root, waist, gleaningArm, fill, feet };
}

export function createHarvestScene(canvas) {
  const stage = createStage({ canvas, position: [0, 21, 24], target: [0, 0, 0], shadows: false });
  const { camera, scene, renderer, light } = stage;
  scene.background = new THREE.Color('#302c21');
  scene.fog = new THREE.FogExp2('#302c21', .014);
  const pasture = soilTexture(false), furrows = soilTexture(true);
  box(scene, [150, .28, 150], [0, -.17, 0], '#aaa16d', { map: pasture, roughness: 1 });
  for (const [from, neighbors] of Object.entries(LOCATIONS)) {
    const [x, z] = sites[from];
    for (const to of neighbors) {
      if (from >= to) continue;
      const [u, v] = sites[to];
      const path = box(scene, [Math.hypot(u - x, v - z), .04, .64], [(x + u) / 2, .013, (z + v) / 2], '#b0a079');
      path.rotation.y = -Math.atan2(v - z, u - x);
    }
  }
  buildHome(scene);
  buildWell(scene);

  const rows = Object.entries(sites).filter(([id]) => id !== 'home' && id !== 'well').map(([id, [x, z]]) => {
    box(scene, [5.2, .12, 3.08], [x, .055, z], '#b48960', { map: furrows, roughness: 1 });
    const heads = new THREE.InstancedMesh(new THREE.ConeGeometry(.083, .57, 5),
      material('#ffffff', { roughness: .96 }), 80);
    const transform = new THREE.Object3D(), color = new THREE.Color();
    const colors = ['#c4a46b', '#d4ae61', '#ad894e'];
    for (let index = 0; index < heads.count; index++) {
      const column = index % 16, row = Math.floor(index / 16);
      transform.position.set(x - 2.23 + column * .297, .28, z - 1.12 + row * .56);
      transform.rotation.z = Math.sin(column * 13 + row * 9) * .19;
      transform.updateMatrix();
      heads.setMatrixAt(index, transform.matrix);
      heads.setColorAt(index, color.set(colors[(row + column) % colors.length]));
    }
    scene.add(heads);
    return { id, heads };
  });
  const marker = new THREE.Mesh(new THREE.RingGeometry(.94, 1.04, 38),
    new THREE.MeshBasicMaterial({ color: '#ffe4a1', side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);
  const ruth = makeRuth(scene);
  const bundles = makeReaperBundles(scene);
  const point = new THREE.Vector3();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const destination = new THREE.Vector3();
  let walkFrame = 0;
  let gleanFrame = 0;
  let lastState;
  function poseFeet(stride) {
    ruth.feet.forEach((foot, index) => {
      const swing = index === 0 ? stride : -stride;
      foot.position.y = .044 + Math.max(0, swing) * .07;
      foot.position.z = .057 + swing * .11;
    });
  }
  function draw(state) {
    if (!state) return;
    const moved = !lastState || state.place !== lastState.place || state.stage !== lastState.stage || state.turn < lastState.turn;
    const gathered = !moved && state.turn === lastState.turn + 1 && state.basket > lastState.basket;
    if (moved || gathered) {
      cancelAnimationFrame(gleanFrame);
      ruth.waist.rotation.x = 0;
      ruth.gleaningArm.rotation.x = -.66;
      if (gathered && !reducedMotion.matches) {
        let started;
        const glean = time => {
          if (walkFrame && !reducedMotion.matches) {
            gleanFrame = requestAnimationFrame(glean);
            return;
          }
          started ??= time;
          const progress = reducedMotion.matches ? 1 : Math.min(1, (time - started) / 480);
          const reach = Math.sin(Math.PI * progress) ** 2;
          ruth.waist.rotation.x = reach * .72;
          ruth.gleaningArm.rotation.x = -.66 - reach * .30;
          stage.render();
          gleanFrame = progress < 1 ? requestAnimationFrame(glean) : 0;
        };
        gleanFrame = requestAnimationFrame(glean);
      }
    }
    const [x, z] = sites[state.place];
    if (moved) {
      cancelAnimationFrame(walkFrame);
      walkFrame = 0;
      const fieldRow = state.place !== 'home' && state.place !== 'well';
      destination.set(x + (fieldRow ? 2.84 : 2.55), .05, z + (fieldRow ? .43 : 1.5));
      const start = ruth.root.position.clone();
      const walking = lastState?.stage === state.stage && state.turn === lastState.turn + 1;
      if (walking) ruth.root.rotation.y = Math.atan2(destination.x - start.x, destination.z - start.z);
      if (walking && !reducedMotion.matches) {
        const duration = THREE.MathUtils.clamp(start.distanceTo(destination) * 34, 270, 520);
        const started = performance.now();
        const walk = time => {
          const progress = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((time - started) / duration, 0, 1);
          const stride = progress < 1 ? Math.sin(progress * 6 * Math.PI) : 0;
          ruth.root.position.lerpVectors(start, destination, progress);
          ruth.root.position.y = .05 + Math.abs(stride) * .035;
          poseFeet(stride);
          stage.render();
          walkFrame = progress < 1 ? requestAnimationFrame(walk) : 0;
        };
        walkFrame = requestAnimationFrame(walk);
      } else {
        ruth.root.position.copy(destination);
        poseFeet(0);
      }
    }
    lastState = state;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 49, minimumAspect: .69 });
    const plan = HARVESTS[state.stage];
    const { bundle } = plan;
    const remaining = bundle && state.turn >= bundle.turn ? Math.min(bundle.grain, state.grain[bundle.place]) : 0;
    for (const { id, heads } of rows) {
      const looseGrain = state.grain[id] - (id === bundle?.place ? remaining : 0);
      heads.count = state.turn < plan.ripe[id] ? 80 : looseGrain * 6;
    }
    bundles.forEach((sheaf, index) => { sheaf.visible = index < remaining; });
    marker.position.set(destination.x, .05, destination.z);
    ruth.fill.visible = state.basket > 0;
    ruth.fill.position.y = .81 + .095 * state.basket / plan.basket;
    light.intensity = 3.2 - 1.75 * state.turn / plan.turns;
    stage.render();
    return Object.fromEntries(Object.entries(sites).map(([id, [siteX, siteZ]]) => {
      const row = id !== 'home' && id !== 'well';
      point.set(siteX, .55, siteZ + (row ? 2.82 : 1.85)).project(camera);
      return [id, { x: (point.x + 1) * 50, y: (1 - point.y) * 50 }];
    }));
  }
  const resize = new ResizeObserver(() => draw(lastState));
  resize.observe(canvas);
  return { draw, dispose() {
    cancelAnimationFrame(walkFrame);
    cancelAnimationFrame(gleanFrame);
    resize.disconnect();
    stage.dispose();
    pasture.dispose();
    furrows.dispose();
  } };
}
