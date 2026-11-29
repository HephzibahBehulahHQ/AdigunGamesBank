import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';
import { HARVESTS, LOCATIONS } from './engine.js';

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
    texture.repeat.set(13, 13);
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

export function createHarvestScene(canvas) {
  const stage = createStage({ canvas, position: [0, 25, 19], target: [0, 0, 0], shadows: false });
  const { camera, scene, renderer, light } = stage;
  scene.background = new THREE.Color('#302c21');
  scene.fog = new THREE.FogExp2('#302c21', .014);
  const pasture = soilTexture(false), furrows = soilTexture(true);
  box(scene, [75, .28, 75], [0, -.17, 0], '#aaa16d', { map: pasture, roughness: 1 });
  for (const [from, neighbors] of Object.entries(LOCATIONS)) {
    const [x, z] = sites[from];
    for (const to of neighbors) {
      if (from >= to) continue;
      const [u, v] = sites[to];
      const path = box(scene, [Math.hypot(u - x, v - z), .04, .64], [(x + u) / 2, .013, (z + v) / 2], '#b0a079');
      path.rotation.y = -Math.atan2(v - z, u - x);
    }
  }
  const [homeX, homeZ] = sites.home;
  box(scene, [3.5, 1.78, 2.7], [homeX, .89, homeZ], '#c3aa79', { roughness: .98 });
  box(scene, [3.9, .22, 3.08], [homeX, 1.86, homeZ], '#8a6346', { roughness: .96 });
  box(scene, [.73, 1.2, .045], [homeX + .51, .6, homeZ + 1.36], '#4e3c2e');
  const [wellX, wellZ] = sites.well;
  const stone = new THREE.Mesh(new THREE.TorusGeometry(.83, .19, 7, 18), material('#a29b89', { roughness: .98 }));
  stone.rotation.x = -Math.PI / 2;
  stone.position.set(wellX, .54, wellZ);
  scene.add(stone);
  cylinder(scene, .81, .42, [wellX, .22, wellZ], '#6e685d');
  cylinder(scene, .67, .09, [wellX, .42, wellZ], '#315058');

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
  const bundles = makeReaperBundles(scene);
  const point = new THREE.Vector3();
  let lastState;
  function draw(state) {
    if (!state) return;
    lastState = state;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 51, minimumAspect: .69 });
    const plan = HARVESTS[state.stage];
    const { bundle } = plan;
    const remaining = bundle && state.turn >= bundle.turn ? Math.min(bundle.grain, state.grain[bundle.place]) : 0;
    for (const { id, heads } of rows) {
      const looseGrain = state.grain[id] - (id === bundle?.place ? remaining : 0);
      heads.count = state.turn < plan.ripe[id] ? 80 : looseGrain * 6;
    }
    bundles.forEach((sheaf, index) => { sheaf.visible = index < remaining; });
    const [x, z] = sites[state.place];
    marker.position.set(x, .143, z + 1.48);
    light.intensity = 3.2 - 1.75 * state.turn / plan.turns;
    stage.render();
    return Object.fromEntries(Object.entries(sites).map(([id, [siteX, siteZ]]) => {
      point.set(siteX, .55, siteZ + 1.85).project(camera);
      return [id, { x: (point.x + 1) * 50, y: (1 - point.y) * 50 }];
    }));
  }
  const resize = new ResizeObserver(() => draw(lastState));
  resize.observe(canvas);
  return { draw, dispose() {
    resize.disconnect();
    stage.dispose();
    pasture.dispose();
    furrows.dispose();
  } };
}
