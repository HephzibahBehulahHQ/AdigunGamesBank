import { THREE, box, cylinder, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { CAR, CLINIC, DEPOT, DISTRICT, districtTarget, WORKSHOP } from './engine.js';

function buildBlock(scene, block, index) {
  const width = block.x1 - block.x0, depth = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  const height = 8 + index % 3 * 3;
  const shell = box(scene, [width, height, depth], [x, height / 2, z],
    ['#b9a68f', '#87989c', '#a08774'][index % 3], { roughness: .88 });
  shell.castShadow = shell.receiveShadow = true;
  box(scene, [width, .28, depth], [x, height + .14, z], '#48505a');
  box(scene, [width + .12, .16, depth + .12], [x, 1.9, z], '#5a5e5d');

  const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.05, .04),
    new THREE.MeshStandardMaterial({ color: '#3a6070', metalness: .45, roughness: .32 }),
    (Math.floor(width / 3.5) + Math.floor(depth / 3.5)) * 2 * Math.floor(height / 2.8));
  const dummy = new THREE.Object3D();
  let instance = 0;
  for (let floor = 0; floor < Math.floor(height / 2.8); floor++) {
    const y = 1.3 + floor * 2.8;
    for (const side of [-1, 1]) {
      dummy.rotation.y = 0;
      for (let column = 0; column < Math.floor(width / 3.5); column++) {
        dummy.position.set(block.x0 + 2 + column * 3.5, y, z + side * (depth / 2 + .02));
        dummy.updateMatrix();
        windows.setMatrixAt(instance++, dummy.matrix);
      }
      dummy.rotation.y = Math.PI / 2;
      for (let column = 0; column < Math.floor(depth / 3.5); column++) {
        dummy.position.set(x + side * (width / 2 + .02), y, block.z0 + 2 + column * 3.5);
        dummy.updateMatrix();
        windows.setMatrixAt(instance++, dummy.matrix);
      }
    }
  }
  scene.add(windows);
}

function makeBeacon(scene, destination, color) {
  const marker = new THREE.Mesh(new THREE.RingGeometry(.77, 1.02, 40),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  marker.position.set(destination.x, .025, destination.z);
  scene.add(marker);
  return marker;
}

function asphaltMap() {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 128;
  const ctx = sample.getContext('2d');
  const pixels = ctx.createImageData(128, 128);
  let seed = 4123;
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const shade = 85 + (seed >>> 26);
    pixels.data.set([shade, shade, shade - 2, 255], offset);
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(sample);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(62, 56);
  texture.anisotropy = 4;
  return texture;
}

function storefront(scene, { name, x, z, direction, color }) {
  const front = new THREE.Group();
  front.position.set(x, 0, z);
  front.rotation.y = direction * Math.PI / 2;
  scene.add(front);
  box(front, [6.9, 3.4, .08], [0, 1.7, 0], '#373c41');
  box(front, [2.25, 2.65, .09], [0, 1.325, .055], '#203641');
  for (const side of [-1, 1]) {
    box(front, [1.85, 1.54, .09], [2.2 * side, 1.53, .056], '#748c94');
    box(front, [.045, 1.54, .035], [2.2 * side, 1.53, .118], '#d2cbbd');
  }
  const canopy = box(front, [7.05, .17, .7], [0, 2.73, .35], color);
  canopy.castShadow = true;
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 76;
  const ctx = label.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, label.width, label.height);
  ctx.fillStyle = '#101d24';
  ctx.font = 'bold 40px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, label.width / 2, label.height / 2);
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 1),
    new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(0, 3.26, .058);
  front.add(sign);
  return texture;
}

function avenueCar(scene, color) {
  const group = new THREE.Group();
  const body = box(group, [2 * CAR.halfLength, .68, 2 * CAR.halfWidth], [0, .6, 0],
    color, { metalness: .42, roughness: .35 });
  body.castShadow = true;
  box(group, [1.94, .53, 1.54], [-.25, 1.11, 0], '#263b47', { metalness: .62, roughness: .24 });
  box(group, [1.7, .12, 1.62], [-.28, 1.42, 0], color);
  for (const side of [-1, 1]) {
    box(group, [.04, .17, .48], [CAR.halfLength, .7, side * .55], '#f4e8c6');
    box(group, [.04, .17, .48], [-CAR.halfLength, .7, side * .55], '#c7343f');
    for (const x of [-1.28, 1.3]) {
      const tyre = cylinder(group, .32, .2, [x, .32, side * .83], '#202125', { roughness: .92 });
      tyre.rotation.x = Math.PI / 2;
    }
  }
  scene.add(group);
  return group;
}

export function createDistrictScene(canvas) {
  const stage = createStage({ canvas, position: [0, 1.66, 0], target: [0, 1.4, 1] });
  const { camera, scene } = stage;
  scene.background = new THREE.Color('#91aebd');
  scene.fog = new THREE.Fog('#91aebd', 72, 200);
  const asphalt = asphaltMap();
  const ground = box(scene, [240, .35, 170], [0, -.185, 0], '#b4b9b7', { map: asphalt, roughness: .98 });
  ground.receiveShadow = true;
  DISTRICT.blocks.forEach((block, index) => {
    const width = block.x1 - block.x0, length = block.z1 - block.z0;
    const pavement = box(scene, [width + 2, .11, length + 2],
      [(block.x0 + block.x1) / 2, .047, (block.z0 + block.z1) / 2], '#aaa69b', { roughness: .95 });
    pavement.receiveShadow = true;
    buildBlock(scene, block, index);
  });
  for (let x = -67; x <= 67; x += 6) box(scene, [3, .008, .13], [x, 0, 0], '#dcd1a7');
  const signs = [
    storefront(scene, { name: 'WEST DEPOT', x: DISTRICT.blocks[1].x0 - .07, z: DEPOT.z, direction: -1, color: '#dfb067' }),
    storefront(scene, { name: 'EAST WORKSHOP', x: DISTRICT.blocks[4].x1 + .07, z: WORKSHOP.z, direction: 1, color: '#86c5ae' }),
    storefront(scene, { name: 'DISTRICT CLINIC', x: DISTRICT.blocks[2].x1 + .07, z: CLINIC.z, direction: 1, color: '#a8cfed' })
  ];
  const beacon = makeBeacon(scene, DEPOT, '#ffe7a0');
  const cars = ['#8b333d', '#344a6d', '#b6b8af', '#456658'].map(color => avenueCar(scene, color));
  let currentRun, currentYaw;
  function draw(run, yaw) {
    currentRun = run;
    currentYaw = yaw;
    const target = districtTarget(run);
    beacon.position.set(target.x, .025, target.z);
    beacon.visible = run.mission === 'collect' || run.mission === 'deliver';
    run.traffic.forEach((car, index) => {
      cars[index].position.set(car.x, 0, car.z);
      cars[index].rotation.y = car.direction === 1 ? 0 : Math.PI;
    });
    camera.position.set(run.x, 1.66, run.z);
    camera.lookAt(run.x + Math.sin(yaw), 1.58, run.z + Math.cos(yaw));
    fitStudioCamera(camera, canvas, { verticalFov: 61, minimumAspect: .85 });
    stage.render();
  }
  const resize = new ResizeObserver(() => { if (currentRun) draw(currentRun, currentYaw); });
  resize.observe(canvas);
  return { draw, dispose() {
    resize.disconnect();
    stage.dispose();
    asphalt.dispose();
    for (const sign of signs) sign.dispose();
  } };
}
