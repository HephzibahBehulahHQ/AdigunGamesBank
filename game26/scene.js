import { THREE, box, cylinder, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { CAR, CLINIC, DEPOT, DISTRICT, districtTarget, PARK_BEDS, WORKSHOP } from './engine.js';

function masonryTexture() {
  const image = document.createElement('canvas');
  image.width = image.height = 256;
  const ink = image.getContext('2d');
  ink.fillStyle = '#a4a098';
  ink.fillRect(0, 0, 256, 256);
  let seed = 127;
  for (let row = 0; row < 8; row++) {
    for (let column = -1; column < 4; column++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const shade = 189 + (seed >>> 28);
      const x = column * 64 + row % 2 * 32;
      const y = row * 32;
      ink.fillStyle = `rgb(${shade} ${shade} ${shade})`;
      ink.fillRect(x + 1, y + 1, 62, 30);
      ink.fillStyle = '#dbd9d5';
      ink.fillRect(x + 1, y + 1, 62, 1);
    }
  }
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function buildBlock(scene, block, index, masonry) {
  const width = block.x1 - block.x0, depth = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  const height = 8 + index % 3 * 3;
  const shell = box(scene, [width, height, depth], [x, height / 2, z],
    ['#b9a68f', '#87989c', '#a08774'][index % 3], { roughness: .88, map: masonry });
  const uv = shell.geometry.getAttribute('uv');
  const normals = shell.geometry.getAttribute('normal');
  for (let vertex = 0; vertex < uv.count; vertex++) {
    if (Math.abs(normals.getY(vertex)) === 1) continue;
    const frontage = normals.getX(vertex) ? depth : width;
    uv.setXY(vertex, uv.getX(vertex) * frontage / 2.4, uv.getY(vertex) * height / 1.2);
  }
  shell.castShadow = shell.receiveShadow = true;
  box(scene, [width, .28, depth], [x, height + .14, z], '#48505a');
  box(scene, [width + .12, .16, depth + .12], [x, 1.9, z], '#5a5e5d');

  const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.05, .04),
    new THREE.MeshStandardMaterial({ color: '#3a6070', metalness: .45, roughness: .32 }),
    (Math.floor(width / 3.5) + Math.floor(depth / 3.5)) * 2 * Math.floor(height / 2.8));
  const outer = new THREE.Shape().moveTo(-.94, -.62).lineTo(.94, -.62)
    .lineTo(.94, .62).lineTo(-.94, .62).closePath();
  outer.holes.push(new THREE.Path().moveTo(-.79, -.47).lineTo(-.79, .47)
    .lineTo(.79, .47).lineTo(.79, -.47).closePath());
  const frameGeometry = new THREE.ExtrudeGeometry(outer, { depth: .12, bevelEnabled: false });
  frameGeometry.translate(0, 0, -.06);
  const frames = new THREE.InstancedMesh(frameGeometry,
    new THREE.MeshStandardMaterial({ color: '#999b92', roughness: .72 }), windows.count);
  frames.castShadow = true;
  frames.receiveShadow = true;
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
  frames.instanceMatrix.copy(windows.instanceMatrix);
  scene.add(windows, frames);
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

function carShell(parent, sections, color, roughness) {
  const positions = [], faces = [];
  const profile = [[0, -.76], [.18, -1], [.76, -1], [1, -.78],
    [1, .78], [.76, 1], [.18, 1], [0, .76]];
  for (const [index, [x, sill, top, width]] of sections.entries()) {
    const offset = index * profile.length;
    for (const [height, side] of profile) positions.push(x, sill + (top - sill) * height, width * side);
    for (let edge = 0; edge < profile.length; edge++) {
      const next = (edge + 1) % profile.length;
      if (index > 0) faces.push(offset + edge, offset - profile.length + next, offset + next,
        offset + edge, offset - profile.length + edge, offset - profile.length + next);
      if (edge > 0 && edge < profile.length - 1) {
        if (index === 0) faces.push(offset, offset + edge + 1, offset + edge);
        else if (index === sections.length - 1) faces.push(offset, offset + edge, offset + edge + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const shell = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, metalness: .38, roughness }));
  shell.castShadow = true;
  shell.receiveShadow = true;
  parent.add(shell);
}

function avenueCar(scene, color) {
  const group = new THREE.Group();
  carShell(group, [
    [-CAR.halfLength, .36, .74, .73], [-1.93, .31, .88, .85], [-1.24, .28, .92, .9],
    [.66, .28, .9, .9], [1.4, .33, .84, .88], [1.94, .37, .73, .82], [CAR.halfLength, .41, .63, .69]
  ], color, .3);
  carShell(group, [[-1.49, .84, .89, .72], [-.87, .87, 1.42, .78],
    [.13, .86, 1.45, .75], [.93, .85, .94, .75]], '#283f4a', .17);
  carShell(group, [[-.95, 1.35, 1.37, .59], [-.79, 1.4, 1.47, .6],
    [.13, 1.42, 1.49, .57], [.27, 1.37, 1.4, .58]], color, .3);
  box(group, [.037, .12, .55], [2.16, .49, 0], '#252a2b', { roughness: .76 });
  box(group, [.043, .09, .31], [-2.16, .52, 0], '#c6c3b4');
  for (const side of [-1, 1]) {
    box(group, [.048, .085, .34], [2.115, .6, side * .5], '#f4e8c6');
    box(group, [.045, .095, .29], [-2.13, .682, side * .55], '#c7343f');
    box(group, [.24, .12, .14], [.59, 1.04, side * .8], color);
    box(group, [.042, .39, .023], [-.38, 1.08, side * .769], '#1e262b');
    for (const x of [-1.28, 1.3]) {
      for (const [radius, depth, offset, finish] of [[.31, .19, .806, '#202125'], [.195, .021, .912, '#828990'], [.072, .024, .927, '#49525a']]) {
        const wheel = cylinder(group, radius, depth, [x, .31, side * offset], finish);
        wheel.rotation.x = Math.PI / 2;
      }
    }
  }
  scene.add(group);
  return group;
}

function addPark(scene, block) {
  const width = block.x1 - block.x0, length = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  box(scene, [width, .12, length], [x, .05, z], '#65744e', { roughness: 1 });
  box(scene, [4.7, .03, length], [x, .122, z], '#b7aa8f', { roughness: .94 });
  box(scene, [width, .034, 3.6], [x, .125, z - 10], '#b7aa8f', { roughness: .94 });
  const canopy = new THREE.IcosahedronGeometry(1, 2);
  const foliage = ['#344f33', '#536942', '#546e3e'].map(color => new THREE.MeshStandardMaterial({ color, roughness: 1 }));
  for (const bed of PARK_BEDS) {
    cylinder(scene, bed.radius, .37, [bed.x, .29, bed.z], '#a69880', { roughness: 1 });
    cylinder(scene, bed.radius - .26, .08, [bed.x, .48, bed.z], '#6c553e', { roughness: 1 });
    cylinder(scene, .32, 3.7, [bed.x, 2.35, bed.z], '#614d37', { roughness: .97 });
    foliage.forEach((finish, index) => {
      const crown = new THREE.Mesh(canopy, finish);
      crown.position.set(bed.x + (index - 1) * 1.1, 4.85 + index % 2 * .85, bed.z + (index % 2 ? .47 : -.26));
      crown.scale.set(2.08, 1.65, 1.94);
      crown.rotation.y = index * .27;
      crown.castShadow = crown.receiveShadow = true;
      scene.add(crown);
    });
  }
}

export function createDistrictScene(canvas) {
  const stage = createStage({ canvas, position: [0, 1.66, 0], target: [0, 1.4, 1] });
  const { camera, scene } = stage;
  scene.background = new THREE.Color('#91aebd');
  scene.fog = new THREE.Fog('#91aebd', 72, 200);
  const asphalt = asphaltMap();
  const masonry = masonryTexture();
  const ground = box(scene, [240, .35, 170], [0, -.185, 0], '#b4b9b7', { map: asphalt, roughness: .98 });
  ground.receiveShadow = true;
  DISTRICT.blocks.forEach((block, index) => {
    if (block.park) {
      addPark(scene, block);
      return;
    }
    const width = block.x1 - block.x0, length = block.z1 - block.z0;
    const pavement = box(scene, [width + 2, .11, length + 2],
      [(block.x0 + block.x1) / 2, .047, (block.z0 + block.z1) / 2], '#aaa69b', { roughness: .95 });
    pavement.receiveShadow = true;
    buildBlock(scene, block, index, masonry);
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
    masonry.dispose();
    for (const sign of signs) sign.dispose();
  } };
}
