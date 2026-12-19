import { THREE, box, cylinder, createStage, fitStudioCamera, material } from '../shared/three-stage.js';
import { activeCrossing, ARCADE, ARCADE_PAVING, ARCADE_POSTS, AVENUE_WALK, avenueWalkingHeight, CAR, CLINIC, CLINIC_INSPECTION_SHELF, CROSSINGS, DEPOT, DISTRICT, districtDrivingTarget, districtFollowDistance, districtTarget, districtWalkingHeight, LANDMARKS, PARK, PARK_ACCESS, NORTH_CROSSING, OVERLOOK_PAVING, OVERLOOK_SURVEY_BENCH, PARK_BEDS, PLAZA_BORDER_BEDS, PLAZA_FOUNTAIN, PLAZA_PASSAGE, PLAZA_PAVING, PLAZA_PLANTERS, SOUTH_OVERLOOK, SOUTH_PLAZA, SHUTTLE_ROUTES, SHUTTLE_STOPS, STATION, STATION_PLATFORM, STATION_RAMP, WAREHOUSE, WAREHOUSE_PALLETS, WEST_CORRIDOR_VERGE, WEST_CORRIDOR_WALK, WEST_DEPOT_SHELTER, WORKSHOP, WORKSHOP_BAY, WORKSHOP_BAY_SOLIDS } from './engine.js';
import { makePedestrians } from './pedestrian.js';
import { makeStaticShadowBatches } from './shadow-batches.js';

function masonryTexture() {
  const image = document.createElement('canvas');
  image.width = image.height = 512;
  const ink = image.getContext('2d');
  ink.scale(2, 2);
  ink.fillStyle = '#a4a098';
  ink.fillRect(0, 0, 256, 256);
  let seed = 127;
  for (let row = 0; row < 8; row++) {
    for (let column = -1; column < 4; column++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const shade = 189 + (seed >>> 28);
      const x = column * 64 + row % 2 * 32;
      const y = row * 32;
      const face = ink.createLinearGradient(x, y, x + 24, y + 32);
      face.addColorStop(0, `rgb(${shade + 6} ${shade + 4} ${shade + 1})`);
      face.addColorStop(.58, `rgb(${shade + 1} ${shade} ${shade - 2})`);
      face.addColorStop(1, `rgb(${shade - 9} ${shade - 10} ${shade - 13})`);
      ink.fillStyle = face;
      ink.fillRect(x + 1, y + 1, 62, 30);
      ink.fillStyle = '#dbd9d5';
      ink.fillRect(x + 1, y + 1, 62, 1);
      ink.fillStyle = '#aaa69e';
      ink.fillRect(x + 1, y + 30, 62, 1);
      for (let fleck = 0; fleck < 34; fleck++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const px = x + 3 + (seed % 57);
        const py = y + 3 + ((seed >>> 12) % 25);
        ink.fillStyle = fleck % 3 ? '#6d655529' : '#f7f2e33b';
        ink.fillRect(px, py, 1.5, .65);
      }
    }
  }
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function windowTexture() {
  const image = document.createElement('canvas');
  image.width = 192;
  image.height = 120;
  const ink = image.getContext('2d');
  const glass = ink.createLinearGradient(0, 0, 12, 120);
  glass.addColorStop(0, '#c5d6db');
  glass.addColorStop(.47, '#859da6');
  glass.addColorStop(1, '#526672');
  ink.fillStyle = glass;
  ink.fillRect(0, 0, 192, 120);
  ink.fillStyle = '#465761';
  ink.fillRect(0, 86, 192, 5);
  ink.fillRect(94, 0, 4, 120);
  ink.fillStyle = '#657882';
  ink.fillRect(7, 7, 48, 3);
  ink.fillRect(140, 7, 42, 3);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function repeatMasonry(geometry, width, height, depth) {
  const uv = geometry.getAttribute('uv');
  const normals = geometry.getAttribute('normal');
  for (let vertex = 0; vertex < uv.count; vertex++) {
    if (Math.abs(normals.getY(vertex)) === 1) continue;
    const frontage = normals.getX(vertex) ? depth : width;
    uv.setXY(vertex, uv.getX(vertex) * frontage / 2.4, uv.getY(vertex) * height / 1.2);
  }
}

const blockHeight = index => 8 + index % 3 * 3;

const masonryStorefronts = [
  { blockIndex: 1, name: 'WEST DEPOT', z: DEPOT.z, direction: -1, color: '#dfb067' },
  { blockIndex: 4, name: 'EAST WORKSHOP', z: WORKSHOP.z, direction: 1, color: '#86c5ae' },
  { blockIndex: 2, name: 'DISTRICT CLINIC', z: CLINIC.z, direction: 1, color: '#a8cfed', pushBars: true }
];
const arcadeStorefronts = [
  { name: 'ARCADE DISPATCH', x: ARCADE.x, z: ARCADE.z - 3.43, rotation: 0, color: '#dfb067',
    windowLabels: [['PICKUP', 'PARCEL DESK'], ['DELIVERY', 'COURIER SERVICE']] },
  { name: 'ARCADE REPAIR', x: 12.5, z: ARCADE.z + 3.43, rotation: Math.PI, color: '#8fb5a6',
    windowLabels: [['SERVICE', 'BENCH REPAIR'], ['PARTS', 'COLLECTION']] }
];

function buildBlock(scene, block, index, masonry, glass, occupiedGlass, entrances) {
  const width = block.x1 - block.x0, depth = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  const height = blockHeight(index);
  const shell = box(scene, [width, height, depth], [x, height / 2, z],
    ['#b9a68f', '#87989c', '#a08774'][index % 3], { roughness: .88, map: masonry });
  repeatMasonry(shell.geometry, width, height, depth);
  shell.castShadow = shell.receiveShadow = true;
  box(scene, [width, .28, depth], [x, height + .14, z], '#48505a');
  box(scene, [width + .12, .16, depth + .12], [x, 1.9, z], '#5a5e5d');

  const pane = new THREE.BoxGeometry(1.7, 1.05, .04);
  const count = (Math.floor(width / 3.5) + Math.floor(depth / 3.5)) * 2 * Math.floor(height / 2.8);
  const windows = new THREE.InstancedMesh(pane, glass, count);
  const occupied = new THREE.InstancedMesh(pane, occupiedGlass, count);
  windows.count = occupied.count = 0;
  const outer = new THREE.Shape().moveTo(-1.03, -.64).lineTo(1.03, -.64)
    .lineTo(1.03, -.53).lineTo(.94, -.53).lineTo(.94, .62)
    .lineTo(-.94, .62).lineTo(-.94, -.53).lineTo(-1.03, -.53).closePath();
  outer.holes.push(new THREE.Path().moveTo(-.79, -.47).lineTo(-.79, .47)
    .lineTo(.79, .47).lineTo(.79, -.47).closePath());
  const frameGeometry = new THREE.ExtrudeGeometry(outer, { depth: .12, bevelEnabled: false });
  frameGeometry.translate(0, 0, -.06);
  const frameVertices = frameGeometry.getAttribute('position');
  for (let index = 0; index < frameVertices.count; index++) {
    if (frameVertices.getY(index) < -.52 && frameVertices.getZ(index) > 0) {
      frameVertices.setZ(index, frameVertices.getY(index) < -.62 ? .19 : .16);
    }
  }
  frameGeometry.computeVertexNormals();
  const frameFinish = ['#999b92', '#858e8b', '#a69a87'][index % 3];
  const frames = new THREE.InstancedMesh(frameGeometry,
    new THREE.MeshStandardMaterial({ color: frameFinish, roughness: .72 }), count);
  frames.castShadow = true;
  frames.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const frontage = masonryStorefronts.find(({ blockIndex }) => blockIndex === index);
  const entranceSide = block.z1 === -13 ? 1 : block.z0 === 13 ? -1 : 0;
  const entranceColumn = Math.floor(width / 7);
  if (entranceSide) {
    entrances.push({
      x: block.x0 + 2 + entranceColumn * 3.5,
      z: entranceSide > 0 ? block.z1 : block.z0,
      side: entranceSide
    });
  }
  let instance = 0;
  const paneTint = new THREE.Color();
  const addWindow = floor => {
    frames.setMatrixAt(instance, dummy.matrix);
    const batch = floor > 0 && ((Math.imul(instance + 1, 2654435761) + index * 65537) >>> 27) % 5 === 0
      ? occupied : windows;
    const slot = batch.count++;
    batch.setMatrixAt(slot, dummy.matrix);
    const shade = .77 + ((instance * 13 + index * 7) % 17) / 70;
    batch.setColorAt(slot, paneTint.setRGB(shade * .98, shade, shade * 1.02));
    instance++;
  };
  for (let floor = 0; floor < Math.floor(height / 2.8); floor++) {
    const y = 1.3 + floor * 2.8;
    // Keep each building's upper-floor proportions consistent across its façades.
    dummy.scale.x = floor === 0 ? 1 : [.88, 1, 1.13][index % 3];
    for (const side of [-1, 1]) {
      dummy.rotation.y = side > 0 ? 0 : Math.PI;
      const facadeZ = side > 0 ? block.z1 : block.z0;
      const arcadeFront = arcadeStorefronts.find(front => Math.abs(front.z - facadeZ) < .1 &&
        front.x >= block.x0 && front.x <= block.x1);
      for (let column = 0; column < Math.floor(width / 3.5); column++) {
        if (floor === 0 && side === entranceSide && column === entranceColumn) continue;
        const windowX = block.x0 + 2 + column * 3.5;
        if (floor === 0 && arcadeFront && Math.abs(windowX - arcadeFront.x) < 3.75) continue;
        dummy.position.set(windowX, y, facadeZ + side * .02);
        dummy.updateMatrix();
        addWindow(floor);
      }
      dummy.rotation.y = side * Math.PI / 2;
      for (let column = 0; column < Math.floor(depth / 3.5); column++) {
        const windowZ = block.z0 + 2 + column * 3.5;
        const aboveStorefront = frontage?.direction === side && Math.abs(windowZ - frontage.z) < 4.5;
        if (aboveStorefront && floor === 0) continue;
        const windowY = aboveStorefront && floor === 1 ? y + .43 : y;
        dummy.position.set(x + side * (width / 2 + .02), windowY, windowZ);
        dummy.updateMatrix();
        addWindow(floor);
      }
    }
  }
  frames.count = instance;
  scene.add(windows, occupied, frames);
}

function addAvenueEntrances(scene, entrances) {
  const transom = material('#7c9298', {
    roughness: .35, metalness: .38, emissive: '#ffd5a2', emissiveIntensity: 0
  });
  const parts = [
    { size: [2.18, 2.54, .11], offset: [0], y: 1.38, depth: .055, color: '#414b4c', metalness: .35 },
    { size: [.94, 2.05, .05], offset: [-.51, .51], y: 1.17, depth: .12, color: '#395461', roughness: .28, metalness: .32 },
    { size: [.045, .31, .045], offset: [-.11, .11], y: 1.02, depth: .165, color: '#a7aaa0', metalness: .65 },
    { size: [1.96, .18, .05], offset: [0], y: 2.43, depth: .12, finish: transom },
    { size: [2.48, .11, .72], offset: [0], y: 2.67, depth: .34, color: '#414b4c', metalness: .4 },
    { size: [2.24, .045, .42], offset: [0], y: .13, depth: .18, color: '#827e70', roughness: .94 }
  ];
  const position = new THREE.Matrix4();
  for (const { size, offset, y, depth, color, roughness = .65, metalness = .1, finish } of parts) {
    const batch = new THREE.InstancedMesh(new THREE.BoxGeometry(...size),
      finish ?? material(color, { roughness, metalness }), entrances.length * offset.length);
    let instance = 0;
    for (const entrance of entrances) {
      for (const x of offset) {
        batch.setMatrixAt(instance++, position.makeTranslation(entrance.x + x, y, entrance.z + entrance.side * depth));
      }
    }
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
  return transom;
}

function addRooftopEquipment(scene) {
  const roofs = DISTRICT.blocks.flatMap((block, index) => block.park || block.station || block.warehouse ? [] : [{
    x: (block.x0 + block.x1) / 2,
    y: blockHeight(index) + .28,
    z: (block.z0 + block.z1) / 2,
    width: block.x1 - block.x0,
    depth: block.z1 - block.z0
  }]);
  const units = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, .82, 1.34),
    material('#8a938e', { roughness: .69, metalness: .38 }), roofs.length * 2);
  const vents = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .34, .075, 16),
    material('#373f41', { roughness: .65, metalness: .48 }), roofs.length * 4);
  const racks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.72, .11, 1.18),
    material('#293c4e', { roughness: .34, metalness: .58 }), roofs.length * 3);
  const parapets = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    material('#77786d', { roughness: .89 }), roofs.length * 4);
  const coping = new THREE.InstancedMesh(parapets.geometry,
    material('#838783', { roughness: .67, metalness: .36 }), roofs.length * 4);
  const transform = new THREE.Object3D();
  roofs.forEach(({ x, y, z, width, depth }, index) => {
    for (let unit = 0; unit < 2; unit++) {
      const centerX = x + unit * 2.5 - 1.25;
      transform.position.set(centerX, y + .41, z + 1.55);
      transform.updateMatrix();
      units.setMatrixAt(index * 2 + unit, transform.matrix);
      for (let fan = 0; fan < 2; fan++) {
        transform.position.set(centerX + fan * .86 - .43, y + .84, z + 1.55);
        transform.updateMatrix();
        vents.setMatrixAt(index * 4 + unit * 2 + fan, transform.matrix);
      }
    }
    transform.rotation.x = -.22;
    for (let panel = 0; panel < 3; panel++) {
      transform.position.set(x + (panel - 1) * 1.83, y + .22, z - 2.2);
      transform.updateMatrix();
      racks.setMatrixAt(index * 3 + panel, transform.matrix);
    }
    transform.rotation.x = 0;
    const wallHeight = .38 + (index % 3) * .16;
    for (const [edge, side] of [-1, 1].entries()) {
      const edgeX = x + side * (width / 2 - .13);
      const edgeZ = z + side * (depth / 2 - .13);
      transform.scale.set(width, wallHeight, .26);
      transform.position.set(x, y + wallHeight / 2, edgeZ);
      transform.updateMatrix();
      parapets.setMatrixAt(index * 4 + edge, transform.matrix);
      transform.scale.set(.26, wallHeight, depth - .52);
      transform.position.set(edgeX, y + wallHeight / 2, z);
      transform.updateMatrix();
      parapets.setMatrixAt(index * 4 + edge + 2, transform.matrix);
      transform.scale.set(width + .08, .08, .34);
      transform.position.set(x, y + wallHeight + .04, edgeZ);
      transform.updateMatrix();
      coping.setMatrixAt(index * 4 + edge, transform.matrix);
      transform.scale.set(.34, .08, depth - .60);
      transform.position.set(edgeX, y + wallHeight + .04, z);
      transform.updateMatrix();
      coping.setMatrixAt(index * 4 + edge + 2, transform.matrix);
    }
    transform.scale.setScalar(1);
  });
  for (const batch of [units, vents, racks, parapets, coping]) {
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
}

function crossingSignMap() {
  const sign = document.createElement('canvas');
  sign.width = sign.height = 128;
  const ctx = sign.getContext('2d');
  ctx.fillStyle = '#264b68';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#f3eee0';
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.fillStyle = '#f3eee0';
  for (let x = 23; x <= 95; x += 18) ctx.fillRect(x, 91, 10, 13);
  ctx.beginPath();
  ctx.arc(69, 31, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(62, 45); ctx.lineTo(57, 66); ctx.lineTo(42, 84);
  ctx.moveTo(57, 66); ctx.lineTo(74, 83);
  ctx.moveTo(62, 45); ctx.lineTo(79, 61); ctx.lineTo(90, 60);
  ctx.moveTo(62, 46); ctx.lineTo(48, 59); ctx.lineTo(37, 62);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(sign);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addAvenueSidewalks(scene) {
  const edge = DISTRICT.halfWidth;
  const { roadEdge, outerEdge, height, rampStart, rampHalfWidth } = AVENUE_WALK;
  const sections = [-edge, ...CROSSINGS.flatMap(x => [x - rampHalfWidth, x + rampHalfWidth]), edge];
  const grain = aggregateMap(225);
  grain.repeat.set(1, 1);
  const concrete = material('#a9a494', { map: grain, roughness: .92 });
  concrete.addEventListener('dispose', () => grain.dispose());
  function mapConcrete(geometry, offsetX = 0, offsetZ = 0) {
    const position = geometry.getAttribute('position');
    const normal = geometry.getAttribute('normal');
    const uv = new Float32Array(position.count * 2);
    for (let vertex = 0; vertex < position.count; vertex++) {
      const vertical = Math.abs(normal.getY(vertex)) < .5;
      const x = position.getX(vertex) + offsetX;
      const z = position.getZ(vertex) + offsetZ;
      uv[vertex * 2] = vertical && Math.abs(normal.getX(vertex)) > .5 ? z : x;
      uv[vertex * 2 + 1] = vertical ? position.getY(vertex) : z;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const jointPositions = [];
  for (let x = -edge + 2; x < edge; x += 2) {
    if (CROSSINGS.every(crossing => Math.abs(crossing - x) > rampHalfWidth + .08)) jointPositions.push(x);
  }
  const jointLength = outerEdge - roadEdge - .24;
  const sidewalkJoints = new THREE.InstancedMesh(new THREE.PlaneGeometry(.032, jointLength),
    material('#817b6e', { roughness: .96 }), jointPositions.length * 2);
  const tactilePads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.52, .012, .57),
    material('#b89447', { roughness: .96 }), CROSSINGS.length * 2);
  const tactileStuds = new THREE.InstancedMesh(new THREE.CylinderGeometry(.028, .036, .014, 7),
    material('#c7a65a', { roughness: .92 }), CROSSINGS.length * 2 * 9 * 3);
  const tilePose = new THREE.Object3D();
  const slope = Math.atan2(height - rampStart, outerEdge - roadEdge);
  let jointIndex = 0, padIndex = 0, studIndex = 0;
  for (const side of [-1, 1]) {
    tilePose.rotation.x = -Math.PI / 2;
    for (const x of jointPositions) {
      tilePose.position.set(x, height + .0015, side * ((roadEdge + outerEdge) / 2 + .08));
      tilePose.updateMatrix();
      sidewalkJoints.setMatrixAt(jointIndex++, tilePose.matrix);
    }
    for (let index = 0; index < sections.length; index += 2) {
      const from = sections[index], to = sections[index + 1];
      const center = (from + to) / 2;
      const centerZ = side * (roadEdge + outerEdge) / 2;
      const slab = new THREE.BoxGeometry(to - from, .12, outerEdge - roadEdge);
      mapConcrete(slab, center, centerZ);
      const sidewalk = new THREE.Mesh(slab, concrete);
      sidewalk.position.set(center, height - .06, centerZ);
      sidewalk.receiveShadow = true;
      scene.add(sidewalk);
      box(scene, [to - from, .15, .16], [center, height - .06, side * (roadEdge + .08)], '#c5bba7', { roughness: .92 });
    }
    for (const x of CROSSINGS) {
      const rampGeometry = new THREE.BufferGeometry();
      rampGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
        x - rampHalfWidth, rampStart, side * roadEdge, x + rampHalfWidth, rampStart, side * roadEdge,
        x + rampHalfWidth, height, side * outerEdge, x - rampHalfWidth, height, side * outerEdge
      ], 3));
      rampGeometry.setIndex(side < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
      rampGeometry.computeVertexNormals();
      mapConcrete(rampGeometry);
      const ramp = new THREE.Mesh(rampGeometry, concrete);
      ramp.receiveShadow = true;
      scene.add(ramp);
      const padZ = side * (roadEdge + .43);
      tilePose.rotation.x = -side * slope;
      tilePose.position.set(x, avenueWalkingHeight(x, padZ) + .009, padZ);
      tilePose.updateMatrix();
      tactilePads.setMatrixAt(padIndex++, tilePose.matrix);
      for (let row = -1; row <= 1; row++) {
        const studZ = padZ + row * .16;
        for (let column = -4; column <= 4; column++) {
          const studX = x + column * .155;
          tilePose.position.set(studX, avenueWalkingHeight(studX, studZ) + .021, studZ);
          tilePose.updateMatrix();
          tactileStuds.setMatrixAt(studIndex++, tilePose.matrix);
        }
      }
    }
  }
  sidewalkJoints.receiveShadow = tactilePads.receiveShadow = tactileStuds.receiveShadow = true;
  scene.add(sidewalkJoints, tactilePads, tactileStuds);
}

function makeBeacon(scene, destination, color) {
  const marker = new THREE.Mesh(new THREE.RingGeometry(.77, 1.02, 40),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  marker.position.set(destination.x, .025, destination.z);
  scene.add(marker);
  return marker;
}

function aggregateMap(baseShade = 109) {
  const size = 256;
  const sample = document.createElement('canvas');
  sample.width = sample.height = size;
  const ctx = sample.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  let seed = 4123;
  function nextGrain() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const patches = Array.from({ length: 64 }, nextGrain);
  const patchSize = size / 8;
  function weathering(x, y) {
    const column = Math.floor(x / patchSize), row = Math.floor(y / patchSize);
    const u = (x % patchSize) / patchSize, v = (y % patchSize) / patchSize;
    const dx = u * u * (3 - 2 * u), dy = v * v * (3 - 2 * v);
    const at = (i, j) => patches[(j % 8) * 8 + i % 8];
    const near = at(column, row) * (1 - dx) + at(column + 1, row) * dx;
    const far = at(column, row + 1) * (1 - dx) + at(column + 1, row + 1) * dx;
    return near * (1 - dy) + far * dy;
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const aggregate = nextGrain();
      const shade = baseShade + 19 * (weathering(x, y) - .5) + 24 * (aggregate - .5) + (aggregate > .965 ? 16 : 0);
      pixels.data.set([shade, shade, shade - 2, 255], (y * size + x) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(sample);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(DISTRICT.halfWidth / 2, DISTRICT.halfLength / 2);
  texture.anisotropy = 4;
  return texture;
}

function storefrontWindowTexture(glazing, labels) {
  const image = document.createElement('canvas');
  image.width = 384;
  image.height = 240;
  const ink = image.getContext('2d');
  ink.drawImage(glazing.image, 0, 0, image.width, image.height);
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  for (const [index, [heading, detail]] of labels.entries()) {
    const center = 96 + index * 192;
    ink.fillStyle = '#ece1bd';
    ink.font = 'bold 26px system-ui';
    ink.fillText(heading, center, 99, 147);
    ink.fillRect(center - 55, 120, 110, 2);
    ink.font = 'bold 14px system-ui';
    ink.fillText(detail, center, 139, 147);
  }
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function storefront(scene, {
  name, x, z, direction, color, rotation = direction * Math.PI / 2,
  scale = 1, displayGlazing = null, glazing = null, framedDoors = false, pushBars = false
}) {
  const front = new THREE.Group();
  front.position.set(x, 0, z);
  front.rotation.y = rotation;
  front.scale.setScalar(scale);
  scene.add(front);
  box(front, [6.9, 3.4, .08], [0, 1.7, 0], '#373c41');
  box(front, [2.25, 2.65, .09], [0, 1.325, .055], '#203641');
  if (framedDoors) {
    box(front, [2.28, .09, .15], [0, 2.49, .137], '#59676a', { metalness: .42 });
    box(front, [2.28, .055, .17], [0, .17, .121], '#828582', { metalness: .36, roughness: .68 });
  }
  for (const side of [-1, 1]) {
    box(front, [1.85, 1.54, .09], [2.2 * side, 1.53, .056], glazing ? '#8c9ea4' : '#748c94',
      displayGlazing ? {
        map: displayGlazing, roughness: .34,
        emissive: '#fff3d9', emissiveMap: displayGlazing, emissiveIntensity: .24
      } : glazing ? { map: glazing, roughness: .34 } : {});
    box(front, [.045, 1.54, .035], [2.2 * side, 1.53, .118], '#d2cbbd');
    if (framedDoors) {
      box(front, [.085, 2.33, .15], [1.095 * side, 1.33, .137], '#59676a', { metalness: .42 });
      box(front, [.99, 2.38, .035], [.52 * side, 1.25, .127], '#344b52', { metalness: .25 });
      box(front, [.83, 1.45, .022], [.52 * side, 1.55, .153], '#52717c', { map: glazing, roughness: .27 });
      box(front, [.8, .17, .025], [.52 * side, .28, .153], '#83837a', { metalness: .55 });
      if (pushBars) {
        box(front, [.73, .055, .065], [.52 * side, 1.14, .179], '#b5bfc0', { metalness: .65 });
      } else {
        box(front, [.062, .36, .089], [.17 * side, 1.14, .184], '#b6a688', { metalness: .65 });
      }
      box(front, [1.96, .081, .13], [2.2 * side, .75, .113], '#a09a89', { roughness: .72 });
      box(front, [1.91, .052, .08], [2.2 * side, 2.31, .12], '#808985', { metalness: .3 });
      for (const edge of [-.913, .913]) {
        box(front, [.052, 1.55, .08], [2.2 * side + edge, 1.53, .12], '#808985', { metalness: .3 });
      }
    }
  }
  const canopy = box(front, [7.05, .17, .7], [0, 2.73, .35], color);
  canopy.castShadow = true;
  if (framedDoors) {
    const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(.16, .37, .04),
      material('#3e4548', { metalness: .38 }), 2);
    const braces = new THREE.InstancedMesh(new THREE.BoxGeometry(.082, .46, .073),
      material('#535d5e', { metalness: .42, roughness: .65 }), 2);
    const transform = new THREE.Matrix4();
    for (const [index, x] of [-3.24, 3.24].entries()) {
      plates.setMatrixAt(index, transform.makeTranslation(x, 2.47, .061));
      braces.setMatrixAt(index, transform.makeRotationX(.89).setPosition(x, 2.49, .244));
    }
    plates.castShadow = plates.receiveShadow = true;
    braces.castShadow = braces.receiveShadow = true;
    front.add(plates, braces);
  }
  const label = document.createElement('canvas');
  label.width = 2048;
  label.height = 304;
  const ctx = label.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, label.width, label.height);
  const enamelLight = ctx.createLinearGradient(0, 0, 0, label.height);
  enamelLight.addColorStop(0, 'rgba(255, 249, 232, .26)');
  enamelLight.addColorStop(.35, 'rgba(255, 249, 232, .04)');
  enamelLight.addColorStop(1, 'rgba(28, 29, 29, .19)');
  ctx.fillStyle = enamelLight;
  ctx.fillRect(0, 0, label.width, label.height);
  ctx.strokeStyle = '#393b36';
  ctx.lineWidth = 12;
  ctx.strokeRect(8, 8, label.width - 16, label.height - 16);
  ctx.strokeStyle = 'rgba(255, 244, 212, .52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(21, 21, label.width - 42, label.height - 42);
  ctx.fillStyle = '#101d24';
  ctx.font = 'bold 150px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, label.width / 2, label.height / 2, label.width - 180);
  for (const fastenerX of [51, label.width - 51]) {
    for (const fastenerY of [51, label.height - 51]) {
      ctx.fillStyle = '#454742';
      ctx.beginPath();
      ctx.arc(fastenerX, fastenerY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b2ada0';
      ctx.fillRect(fastenerX - 5, fastenerY - 2, 10, 3);
    }
  }
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 1),
    new THREE.MeshBasicMaterial({ map: texture }));
  sign.position.set(0, 3.26, .058);
  front.add(sign);
  return texture;
}

function addLandmarkSign(scene, landmark, eastArcade = false) {
  const side = Math.sign(landmark.z);
  const arcade = landmark === ARCADE;
  const x = arcade ? (eastArcade ? 21.7 : -12.7) : landmark.x - side * 2.3;
  const z = landmark === STATION ? -47 : landmark === WAREHOUSE ? -52
    : landmark === SOUTH_PLAZA ? PLAZA_PAVING.z0 + .6
    : landmark === SOUTH_OVERLOOK ? OVERLOOK_PAVING.z0 + .6
    : arcade ? ARCADE.z + (eastArcade ? 2.6 : -2.6) : side * 11;
  const ground = avenueWalkingHeight(x, z);
  const post = new THREE.Group();
  post.position.set(x, ground, z);
  post.rotation.y = arcade ? (eastArcade ? Math.PI / 2 : -Math.PI / 2) : side > 0 ? Math.PI : 0;
  scene.add(post);
  cylinder(post, .038, 2.02, [0, 1.01, -.05], '#66727a', { metalness: .35 });
  box(post, [1.44, .46, .045], [0, 2.02, 0], '#33464a', { metalness: .28 });

  const label = document.createElement('canvas');
  label.width = 384;
  label.height = 128;
  const ink = label.getContext('2d');
  ink.fillStyle = '#204b42';
  ink.fillRect(0, 0, label.width, label.height);
  ink.strokeStyle = ink.fillStyle = '#eef5e6';
  ink.lineWidth = 4;
  ink.strokeRect(6, 6, 372, 116);
  ink.beginPath();
  ink.moveTo(27, 58); ink.lineTo(49, 34); ink.lineTo(71, 58);
  ink.moveTo(49, 34); ink.lineTo(49, 94);
  ink.stroke();
  ink.font = '700 51px system-ui';
  ink.textBaseline = 'middle';
  ink.fillText(landmark.name, 92, 65, 263);
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .43), new THREE.MeshBasicMaterial({ map: texture }));
  face.position.set(0, 2.02, .025);
  post.add(face);
  return texture;
}

function addShuttleSigns(scene) {
  const label = document.createElement('canvas');
  const rowHeight = 160;
  label.width = 448;
  label.height = rowHeight * SHUTTLE_STOPS.length;
  const ink = label.getContext('2d');
  ink.fillStyle = '#372653';
  ink.fillRect(0, 0, label.width, label.height);
  ink.strokeStyle = ink.fillStyle = '#eee2ff';
  ink.lineWidth = 5;
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  for (const [index, stop] of SHUTTLE_STOPS.entries()) {
    const top = index * rowHeight;
    ink.strokeRect(8, top + 8, label.width - 16, rowHeight - 16);
    ink.font = '700 37px system-ui';
    ink.fillText('SHUTTLE', label.width / 2, top + 48);
    ink.font = '700 56px system-ui';
    ink.fillText(stop.name, label.width / 2, top + 108, label.width - 40);
  }
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const face = new THREE.MeshBasicMaterial({ map: texture });
  for (const [index, stop] of SHUTTLE_STOPS.entries()) {
    const panel = new THREE.PlaneGeometry(1.27, .46);
    const uv = panel.getAttribute('uv');
    for (let vertex = 0; vertex < uv.count; vertex++) {
      uv.setY(vertex, (SHUTTLE_STOPS.length - index - 1 + uv.getY(vertex)) / SHUTTLE_STOPS.length);
    }
    // At South Plaza, the default parked shuttle blocks the east-side approach.
    const x = stop.x + (stop === WORKSHOP || stop === SOUTH_PLAZA ? -1.75 : 1.75);
    // Keep entrance sightlines clear from the boarding checkpoint.
    const z = stop.z + (stop === WORKSHOP || stop === CLINIC || stop === DEPOT ? 1.75 : 0);
    const ground = districtWalkingHeight(x, z);
    cylinder(scene, .045, 1.95, [x, ground + .975, z], '#66727a');
    box(scene, [1.3, .49, .05], [x, ground + 2.18, z], '#30283c');
    for (const side of [-1, 1]) {
      const sign = new THREE.Mesh(panel, face);
      sign.position.set(x, ground + 2.18, z + side * .027);
      sign.rotation.y = side < 0 ? Math.PI : 0;
      scene.add(sign);
    }
  }
  return texture;
}

function addCrossingStreetlight(scene, crossing, side) {
  const x = crossing + side * 3.7, z = side * 10.65;
  const height = 4.7, lampZ = z - side * .92;
  const steel = '#414c54';
  cylinder(scene, .075, height, [x, height / 2, z], steel, { metalness: .4 });
  box(scene, [.07, .07, .92], [x, height, (z + lampZ) / 2], steel, { metalness: .4 });
  box(scene, [.32, .11, .51], [x, height, lampZ], steel, { roughness: .74 });
  const lens = box(scene, [.24, .026, .4], [x, height - .059, lampZ], '#d1bc94', {
    emissive: '#ffdeab', emissiveIntensity: 0, roughness: .46
  });
  lens.castShadow = false;
  const light = new THREE.SpotLight('#ffdfb7', 55, 13, .77, .56, 2);
  light.visible = false;
  light.position.set(x, height - .09, lampZ);
  light.target.position.set(crossing, 0, side * 6.9);
  scene.add(light, light.target);
  return { light, lens: lens.material };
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

function addCarBody(group, color) {
  carShell(group, [
    [-CAR.halfLength, .36, .74, .73], [-1.93, .31, .88, .85], [-1.24, .28, .92, .9],
    [.66, .28, .9, .9], [1.4, .33, .84, .88], [1.94, .37, .73, .82], [CAR.halfLength, .41, .63, .69]
  ], color, .3);
  carShell(group, [[-1.49, .84, .89, .72], [-.87, .87, 1.42, .78],
    [.13, .86, 1.45, .75], [.93, .85, .94, .75]], '#283f4a', .17);
  carShell(group, [[-.95, 1.35, 1.37, .59], [-.79, 1.4, 1.47, .6],
    [.13, 1.42, 1.49, .57], [.27, 1.37, 1.4, .58]], color, .3);
  const fittings = [
    { x: -.86, y: .71, z: .903, size: [.16, .034, .015] },
    { x: .27, y: .71, z: .903, size: [.16, .034, .015] },
    { x: -.13, y: .545, z: .903, size: [.018, .35, .014] },
    { x: .64, y: .984, z: .848, size: [.165, .079, .13] }
  ];
  const trim = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    material('#273033', { roughness: .53, metalness: .34 }), fittings.length * 2);
  const pose = new THREE.Object3D();
  let index = 0;
  for (const side of [-1, 1]) {
    for (const { x, y, z, size } of fittings) {
      pose.position.set(x, y, z * side);
      pose.scale.fromArray(size);
      pose.updateMatrix();
      trim.setMatrixAt(index++, pose.matrix);
    }
  }
  trim.receiveShadow = true;
  group.add(trim);
}

function addShuttleBody(group, color) {
  carShell(group, [
    [-CAR.halfLength, .35, 1.24, .75], [-1.93, .31, 1.31, .87],
    [-.96, .29, 1.32, .89], [1.16, .29, 1.31, .89],
    [1.78, .34, 1.15, .84], [CAR.halfLength, .42, .86, .72]
  ], color, .34);
  carShell(group, [[-2.02, 1.22, 1.92, .77], [-1.8, 1.25, 2.05, .84],
    [-.8, 1.25, 2.09, .84], [.89, 1.25, 2.07, .83], [1.63, 1.16, 1.32, .8]], '#344b5c', .22);
  const cowl = new THREE.Group();
  cowl.position.set(1.59, 1.384, 0);
  cowl.rotation.z = -Math.atan2(.75, .74);
  group.add(cowl);
  const wiperRubber = '#22292e';
  box(cowl, [.045, .023, 1.22], [.02, .014, 0], wiperRubber, { roughness: .8 });
  for (const z of [-.32, .32]) {
    box(cowl, [.206, .023, .026], [-.082, .026, z - .095], '#30393d', { roughness: .66 });
    box(cowl, [.032, .027, .49], [-.175, .024, z], wiperRubber, { roughness: .84 });
  }
  carShell(group, [[-1.98, 1.9, 1.99, .61], [-1.74, 1.97, 2.12, .69],
    [.62, 2.01, 2.13, .67], [1.02, 1.94, 2.03, .63]], '#c5c9c2', .4);
  box(group, [.027, .50, 1.36], [-2.026, 1.58, 0], '#222c33', { roughness: .76 });
  const glazing = document.createElement('canvas');
  glazing.width = 256;
  glazing.height = 128;
  const glassInk = glazing.getContext('2d');
  glassInk.fillStyle = '#2c4657';
  glassInk.fillRect(0, 0, glazing.width, glazing.height);
  glassInk.fillStyle = '#554a43';
  // Filter the embedded traces with the glass texture at chase-camera distances.
  for (let trace = 0; trace < 8; trace++) glassInk.fillRect(4, 18 + trace * 13, 248, 2);
  const rearGlass = new THREE.CanvasTexture(glazing);
  rearGlass.colorSpace = THREE.SRGBColorSpace;
  rearGlass.anisotropy = 4;
  const rearWindow = box(group, [.018, .425, 1.27], [-2.045, 1.58, 0],
    '#ffffff', { roughness: .21, metalness: .22, map: rearGlass });
  rearWindow.material.addEventListener('dispose', () => rearGlass.dispose());
  box(group, [.021, .425, .035], [-2.058, 1.58, 0], '#26333b', { roughness: .58 });
  for (const side of [-1, 1]) {
    const wiper = box(group, [.019, .027, .35], [-2.073, 1.443, side * .24], '#253031', { roughness: .72 });
    wiper.rotation.x = side * .12;
    box(group, [.017, .055, .115], [-2.147, .94, side * .17], '#28343a', { metalness: .38 });
  }
  box(group, [.018, .013, 1.29], [-2.153, 1.03, 0], '#282739', { roughness: .72 });
  for (const side of [-1, 1]) {
    box(group, [2.86, .12, .023], [-.31, 1.02, side * .893], '#cbbd94', { roughness: .67 });
    for (const [x, width] of [[-1.43, .43], [-.81, .66], [.04, .85], [.67, .29]]) {
      box(group, [width, .51, .027], [x, 1.62, side * .849], '#24323a', { roughness: .57 });
      box(group, [width - .06, .44, .017], [x, 1.64, side * .866],
        '#385363', { roughness: .25, metalness: .22 });
    }
    for (const x of [-.43, .51]) {
      box(group, [.018, .45, .018], [x, .77, side * .897], '#27283a', { roughness: .65 });
    }
    box(group, [.165, .031, .026], [.38, 1.14, side * .897], '#292f37', { metalness: .42 });
    box(group, [.86, .058, .041], [.04, .415, side * .866], '#343d42', { roughness: .73 });
  }
}

function avenueCar(scene, color, shuttle = false) {
  const group = new THREE.Group();
  if (shuttle) addShuttleBody(group, color);
  else addCarBody(group, color);
  box(group, [.037, .12, .55], [2.16, .49, 0], '#252a2b', { roughness: .76 });
  box(group, [.043, .09, .31], [-2.16, .52, 0], '#c6c3b4');
  const tailLamp = new THREE.MeshStandardMaterial({ color: '#9e2938', emissive: '#ff192e', emissiveIntensity: .05, roughness: .28 });
  const headlamp = new THREE.MeshStandardMaterial({ color: '#f4e8c6', emissive: '#fff2ce', emissiveIntensity: 0, roughness: .36 });
  const headlampLens = new THREE.BoxGeometry(.048, .085, .34);
  // The paired low beams share a cone so the light follows the vehicle in both lanes.
  const headlight = new THREE.SpotLight('#fff1d2', 105, 21, .25, .62, 2);
  headlight.position.set(2.17, .58, 0);
  headlight.target.position.set(11.5, -.15, 0);
  headlight.visible = false;
  group.add(headlight, headlight.target);
  const tailLens = new THREE.BoxGeometry(.045, .095, .29);
  const wheels = [];
  const frontSteering = [];
  const spokeGeometry = new THREE.BoxGeometry(.12, .031, .014);
  const spokeMaterial = new THREE.MeshStandardMaterial({ color: '#a1a9ad', metalness: .65 });
  const spokeTransform = new THREE.Object3D();
  for (const side of [-1, 1]) {
    const frontLens = new THREE.Mesh(headlampLens, headlamp);
    const lampZ = side * .5;
    if (shuttle) {
      // The shuttle's blunt nose extends farther than the passenger car fascia.
      box(group, [.039, .124, .382], [CAR.halfLength, .6, lampZ], '#273139', { roughness: .65 });
    }
    frontLens.position.set(shuttle ? CAR.halfLength + .013 : 2.115, .6, lampZ);
    frontLens.castShadow = frontLens.receiveShadow = true;
    group.add(frontLens);
    const lamp = new THREE.Mesh(tailLens, tailLamp);
    lamp.position.set(-2.16, .682, side * .55);
    group.add(lamp);
    box(group, [.24, .12, .14], [shuttle ? 1.33 : .59, shuttle ? 1.29 : 1.04, side * .8], color);
    if (!shuttle) box(group, [.042, .39, .023], [-.38, 1.08, side * .769], '#1e262b');
    for (const x of [-1.28, 1.3]) {
      const hub = new THREE.Group();
      hub.position.set(x, CAR.wheelRadius, 0);
      if (shuttle && x > 0) {
        const knuckle = new THREE.Group();
        knuckle.position.set(x, CAR.wheelRadius, side * .806);
        hub.position.set(0, 0, -side * .806);
        knuckle.add(hub);
        group.add(knuckle);
        frontSteering.push(knuckle);
      } else group.add(hub);
      wheels.push(hub);
      for (const [radius, depth, offset, finish] of [[CAR.wheelRadius, .19, .806, '#202125'], [.195, .021, .912, '#363f47'], [.072, .024, .927, '#68727b']]) {
        const disc = cylinder(hub, radius, depth, [0, 0, side * offset], finish);
        disc.rotation.x = Math.PI / 2;
      }
      const spokes = new THREE.InstancedMesh(spokeGeometry, spokeMaterial, 5);
      for (let spoke = 0; spoke < 5; spoke++) {
        const angle = spoke * Math.PI * 2 / 5;
        spokeTransform.position.set(.125 * Math.cos(angle), .125 * Math.sin(angle), side * .929);
        spokeTransform.rotation.z = angle;
        spokeTransform.updateMatrix();
        spokes.setMatrixAt(spoke, spokeTransform.matrix);
      }
      hub.add(spokes);
    }
  }
  scene.add(group);
  return { group, headlamp, headlight, tailLamp, wheels, frontSteering };
}

function plantParkTree(scene, bed, variety) {
  const bark = new THREE.MeshStandardMaterial({ color: '#61513d', roughness: .95 });
  const up = new THREE.Vector3(0, 1, 0);
  function limb(start, end, base, tip) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(tip, base, direction.length(), 7), bark);
    mesh.position.copy(start).lerp(end, .5);
    mesh.quaternion.setFromUnitVectors(up, direction.normalize());
    mesh.castShadow = true;
    scene.add(mesh);
  }
  const point = (x, y, z) => new THREE.Vector3(bed.x + x, y, bed.z + z);
  const junction = point(.12, 3.24, -.08);
  limb(point(0, .48, 0), junction, .32, .17);
  const clusters = [];
  for (let index = 0; index < 7; index++) {
    const angle = index * 2.4 + variety * .61;
    const x = Math.cos(angle), z = Math.sin(angle);
    const middle = point(x * 1.05, 4.01 + index % 3 * .22, z * 1.05);
    const branch = point(x * 2.03, 4.76 + index % 4 * .36, z * 2.03);
    const fork = point(x * 1.47 - z * .91, 5.1 + index % 3 * .28, z * 1.47 + x * .91);
    limb(junction, middle, .108, .071);
    limb(middle, branch, .071, .024);
    limb(middle, fork, .048, .014);
    clusters.push(branch, fork);
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([
    0, -.12, 0, -.057, -.02, 0, -.046, .072, 0, 0, .14, 0,
    .046, .072, 0, .057, -.02, 0, 0, .023, .024
  ], 3));
  leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  leaf.computeVertexNormals();
  const leavesPerCluster = 270;
  const leaves = new THREE.InstancedMesh(leaf,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .86, side: THREE.DoubleSide }),
    clusters.length * leavesPerCluster);
  const transform = new THREE.Object3D(), pigment = new THREE.Color();
  let seed = 21071 + variety * 19;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const [cluster, anchor] of clusters.entries()) {
    for (let index = 0; index < leavesPerCluster; index++) {
      const azimuth = next() * Math.PI * 2;
      const vertical = next() * 2 - 1;
      const radius = .91 * Math.cbrt(next());
      const horizontal = Math.sqrt(1 - vertical * vertical) * radius;
      transform.position.set(anchor.x + Math.cos(azimuth) * horizontal,
        anchor.y + vertical * radius, anchor.z + Math.sin(azimuth) * horizontal);
      transform.rotation.set(next() * 2.2, azimuth, next() * 3 - 1.5);
      transform.scale.setScalar(.7 + next() * .9);
      transform.updateMatrix();
      const instance = cluster * leavesPerCluster + index;
      leaves.setMatrixAt(instance, transform.matrix);
      leaves.setColorAt(instance, pigment.setHSL(.19 + next() * .08, .28 + next() * .23, .18 + next() * .19));
    }
  }
  leaves.castShadow = true;
  scene.add(leaves);
}

function addGrass(scene, block, height, exclude) {
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([
    -.012, 0, 0, .012, 0, 0, -.007, .065, .012, .007, .065, .012, 0, .12, .038
  ], 3));
  blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  blade.computeVertexNormals();
  const columns = Math.floor((block.x1 - block.x0) * 4);
  const rows = Math.floor((block.z1 - block.z0) * 4);
  const grass = new THREE.InstancedMesh(blade,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .92, side: THREE.DoubleSide }), columns * rows);
  const transform = new THREE.Object3D(), pigment = new THREE.Color();
  let seed = 5717, count = 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const x = block.x0 + (column + random()) / 4;
    const z = block.z0 + (row + random()) / 4;
    if (exclude?.(x, z)) continue;
    const patch = .5 + .5 * Math.cos(x * 1.3 + Math.sin(z * .83)) * Math.cos(z * .7);
    transform.position.set(x, height, z);
    transform.rotation.y = random() * Math.PI * 2;
    transform.scale.set(1 + random() * .5, .44 + patch * .42 + random() * .55, 1);
    transform.updateMatrix();
    grass.setMatrixAt(count, transform.matrix);
    grass.setColorAt(count++, pigment.setHSL(.19 + patch * .07, .32 + random() * .22, .22 + patch * .12));
  }
  grass.count = count;
  grass.receiveShadow = true;
  scene.add(grass);
}

function parkPavingMap() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const ink = tile.getContext('2d');
  const surface = ink.createImageData(tile.width, tile.height);
  let seed = 7231;
  const shades = [174, 179, 169, 182, 176, 172, 185, 175];
  for (let y = 0; y < tile.height; y++) for (let x = 0; x < tile.width; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const row = y >> 6;
    const brickX = (x + (row % 2) * 64) % 256;
    const edge = Math.min(y % 64, brickX % 128);
    const shade = (edge < 2 ? 129 : edge < 4 ? 155 : shades[row * 2 + (brickX >> 7)]) + (seed >>> 28);
    surface.data.set([shade + 12, shade + 5, shade - 7, 255], (y * tile.width + x) * 4);
  }
  ink.putImageData(surface, 0, 0);
  const texture = new THREE.CanvasTexture(tile);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function arcadeTimberMap() {
  const grain = document.createElement('canvas');
  grain.width = 128;
  grain.height = 256;
  const ink = grain.getContext('2d');
  const image = ink.createImageData(grain.width, grain.height);
  let seed = 6413;
  for (let y = 0; y < grain.height; y++) {
    const along = y / grain.height * Math.PI * 2;
    for (let x = 0; x < grain.width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const across = x / grain.width * Math.PI * 2;
      const band = Math.sin(across * 17 + Math.sin(along * 2 + across * 3));
      const shade = 204 + 13 * band + 9 * Math.sin(across * 5 - Math.sin(along)) + (seed >>> 30);
      image.data.set([shade, shade - 4, shade - 10, 255], (y * grain.width + x) * 4);
    }
  }
  ink.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(grain);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function addPark(scene, block) {
  const width = block.x1 - block.x0, length = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  box(scene, [width, .12, length], [x, .05, z], '#65744e', { roughness: 1 }).receiveShadow = true;
  const paving = parkPavingMap();
  const crossPaving = paving.clone();
  paving.repeat.set(4.7 / 1.44, length / .96);
  paving.offset.x = (x - 2.35 - block.x0) / 1.44;
  crossPaving.repeat.set(width / 1.44, PARK_ACCESS.crossHalfWidth * 2 / .96);
  crossPaving.offset.y = (block.z1 - (PARK_ACCESS.crossZ + PARK_ACCESS.crossHalfWidth)) / .96;
  box(scene, [4.7, .03, length], [x, .122, z], '#fffaf1', { map: paving, roughness: .94 }).receiveShadow = true;
  box(scene, [width, .034, PARK_ACCESS.crossHalfWidth * 2], [x, .125, PARK_ACCESS.crossZ], '#fffaf1', { map: crossPaving, roughness: .94 }).receiveShadow = true;
  const access = PARK_ACCESS;
  const approachGeometry = new THREE.BufferGeometry();
  approachGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    access.x0, AVENUE_WALK.height, access.z0, access.x0, access.height, access.z1,
    access.x1, access.height, access.z1, access.x1, AVENUE_WALK.height, access.z0
  ], 3));
  approachGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  approachGeometry.computeVertexNormals();
  const approach = new THREE.Mesh(approachGeometry, material('#d3cab8', { roughness: .94 }));
  approach.receiveShadow = true;
  scene.add(approach);
  addGrass(scene, block, .11, (grassX, grassZ) =>
    Math.abs(grassX - x) < 2.4 || Math.abs(grassZ - PARK_ACCESS.crossZ) < 1.86 ||
    PARK_BEDS.some(bed => Math.hypot(grassX - bed.x, grassZ - bed.z) < bed.radius + .08));
  for (const [index, bed] of PARK_BEDS.entries()) {
    cylinder(scene, bed.radius, .37, [bed.x, .29, bed.z], '#a69880', { roughness: 1 });
    cylinder(scene, bed.radius - .26, .08, [bed.x, .48, bed.z], '#6c553e', { roughness: 1 });
    plantParkTree(scene, bed, index);
  }
}

function addDistrictHills(scene) {
  const segments = 128;
  const ridgeProfiles = [
    { radius: 112, elevation: 0, color: '#687366' },
    { radius: 126, elevation: 3, color: '#647367' },
    { radius: 145, elevation: 10, color: '#53695f' },
    { radius: 168, elevation: 17, color: '#566963' },
    { radius: 192, elevation: 8, color: '#667771' },
    { radius: 215, elevation: 0, color: '#778079' }
  ];
  const rings = ridgeProfiles.flatMap((ridge, index) => {
    const color = new THREE.Color(ridge.color);
    const next = ridgeProfiles[index + 1];
    if (!next) return [{ ...ridge, color }];
    return [{ ...ridge, color }, {
      radius: (ridge.radius + next.radius) / 2,
      elevation: (ridge.elevation + next.elevation) / 2,
      color: color.clone().lerp(new THREE.Color(next.color), .5)
    }];
  });
  const positions = [], colors = [], triangles = [];
  for (const [row, ring] of rings.entries()) {
    const profile = row / 2;
    const { color } = ring;
    for (let column = 0; column < segments; column++) {
      const angle = column / segments * Math.PI * 2;
      const sweep = .72 + .29 * Math.sin(angle * 3 + profile * .74) + .2 * Math.cos(angle * 7 - profile * .37);
      const detail = Math.sin(angle * 13 + profile * .5) * Math.sin(angle * 9 - .8);
      const radius = ring.radius + 3 * Math.cos(angle * 5 + profile * .38);
      positions.push(radius * Math.cos(angle), ring.elevation * (sweep + detail * .07) - .012, radius * Math.sin(angle));
      const tint = .95 + detail * .05 + .06 * Math.sin(angle * 17 - profile * .83) * Math.cos(angle * 5 + profile);
      colors.push(color.r * tint, color.g * tint, color.b * tint);
      if (row === 0) continue;
      const next = (column + 1) % segments;
      const inner = (row - 1) * segments;
      const outer = row * segments;
      triangles.push(inner + column, inner + next, outer + column, outer + column, inner + next, outer + next);
    }
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrain.setIndex(triangles);
  terrain.computeVertexNormals();
  scene.add(new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
}

function fieldTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  let seed = 18439;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = x * Math.PI * 2 / size, v = y * Math.PI * 2 / size;
      // Periodic fields keep the dry patches and fine blade grain seamless.
      const dry = Math.sin(3 * u + Math.sin(2 * v)) * Math.cos(2 * v - u);
      const blades = Math.sin(51 * u + 18 * v) * Math.sin(37 * u - 11 * v);
      const shade = 226 + ((seed >>> 27) - 15) * .55 + dry * 3 + blades * 5;
      image.data.set([shade + dry, shade, shade - dry * 2, 255], (y * size + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function fieldPatch(x0, x1, z0, z1, height, columns = 1, rows = 1) {
  const geometry = new THREE.PlaneGeometry(x1 - x0, z1 - z0, columns, rows);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate((x0 + x1) / 2, height, (z0 + z1) / 2);
  const { position, uv } = geometry.attributes;
  for (let index = 0; index < position.count; index++) {
    uv.setXY(index, position.getX(index) / 4, position.getZ(index) / 4);
  }
  return geometry;
}

function addDistrictOutskirts(scene, field) {
  const { halfWidth: xLimit, halfLength: zLimit } = DISTRICT;
  const edge = 128;
  const patches = [
    [-edge, edge, -edge, -zLimit], [-edge, edge, zLimit, edge],
    [-edge, -xLimit, -zLimit, zLimit], [xLimit, edge, -zLimit, zLimit]
  ];
  const green = new THREE.Color('#5a694e');
  const straw = new THREE.Color('#8c8666');
  const tint = new THREE.Color();
  const surface = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: field });
  for (const [x0, x1, z0, z1] of patches) {
    const width = x1 - x0, depth = z1 - z0;
    const geometry = fieldPatch(x0, x1, z0, z1, -.004, width / 4, depth / 4);
    const vertices = geometry.attributes.position;
    const colors = [];
    for (let index = 0; index < vertices.count; index++) {
      const x = vertices.getX(index), z = vertices.getZ(index);
      const patch = .5 + .23 * Math.sin(x * .09 + z * .12) * Math.cos(z * .14 - x * .035)
        + .12 * Math.sin(x * .39 - z * .31);
      tint.copy(green).lerp(straw, patch);
      colors.push(tint.r, tint.g, tint.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.receiveShadow = true;
    mesh.renderOrder = .4;
    scene.add(mesh);
  }
}

function addDepotShelter(scene) {
  const { wall, bench, roof } = WEST_DEPOT_SHELTER;
  const base = WEST_CORRIDOR_WALK.height;
  const wallX = (wall.x0 + wall.x1) / 2;
  const middleZ = (wall.z0 + wall.z1) / 2;
  const length = wall.z1 - wall.z0;
  const steel = '#485759';
  box(scene, [wall.x1 - wall.x0, 1.83, length], [wallX, base + 1.17, middleZ],
    '#536d73', { metalness: .31, roughness: .34 });
  for (const z of [wall.z0 + .09, middleZ, wall.z1 - .09]) {
    box(scene, [.18, 2.35, .16], [wallX, base + 1.175, z], steel, { metalness: .45 });
  }
  const roofX = (roof.x0 + roof.x1) / 2;
  const roofWidth = roof.x1 - roof.x0, roofLength = roof.z1 - roof.z0;
  box(scene, [roofWidth, .13, roofLength],
    [roofX, base + 2.35, middleZ], steel, { metalness: .32 });
  // Folded fascia caps the exposed sheet edge, with standing seams across the canopy.
  box(scene, [.045, .15, roofLength - .008], [roof.x1 - .02, base + 2.35, middleZ],
    '#637475', { metalness: .46, roughness: .45 });
  const roofSeams = new THREE.InstancedMesh(new THREE.BoxGeometry(roofWidth - .08, .018, .027),
    material('#5b6b6c', { metalness: .42, roughness: .53 }), 6);
  const seamTransform = new THREE.Matrix4();
  for (let seam = 0; seam < roofSeams.count; seam++) {
    roofSeams.setMatrixAt(seam, seamTransform.makeTranslation(roofX, base + 2.415, roof.z0 + (seam + 1) * roofLength / 7));
  }
  roofSeams.castShadow = roofSeams.receiveShadow = true;
  scene.add(roofSeams);
  const benchX = (bench.x0 + bench.x1) / 2;
  const seatWidth = (bench.x1 - bench.x0) / 5;
  const seatLength = bench.z1 - bench.z0;
  ['#a68461', '#b18b68', '#ad8660', '#a5805e', '#b18c69'].forEach((color, index) => {
    box(scene, [seatWidth - .008, .055, seatLength],
      [bench.x0 + (index + .5) * seatWidth, base + .4775, middleZ], color, { roughness: .84 });
  });
  for (const x of [benchX - .17, benchX + .17]) {
    box(scene, [.047, .065, seatLength - .16], [x, base + .418, middleZ], steel, { metalness: .35 });
  }
  for (const z of [bench.z0 + .18, bench.z1 - .18]) {
    box(scene, [.4, .039, .058], [benchX, base + .386, z], steel, { metalness: .35 });
    for (const x of [benchX - .17, benchX + .17]) {
      box(scene, [.054, .38, .054], [x, base + .19, z], steel, { metalness: .35 });
      box(scene, [.102, .014, .104], [x, base + .007, z], '#394648', { metalness: .29 });
    }
  }
  const label = document.createElement('canvas');
  label.width = 512;
  label.height = 192;
  const ink = label.getContext('2d');
  ink.fillStyle = '#392d54';
  ink.fillRect(0, 0, label.width, label.height);
  const destination = SHUTTLE_ROUTES.find(route => route[0] === DEPOT).at(-1);
  ink.strokeStyle = '#cbb8ef';
  ink.lineWidth = 4;
  ink.beginPath();
  ink.moveTo(40, 60);
  ink.lineTo(40, 135);
  ink.stroke();
  for (const y of [60, 135]) {
    ink.beginPath();
    ink.arc(40, y, 10, 0, Math.PI * 2);
    ink.fillStyle = '#392d54';
    ink.fill();
    ink.stroke();
  }
  ink.fillStyle = '#ede2ff';
  ink.textBaseline = 'middle';
  ink.font = '600 37px system-ui';
  ink.fillText(DEPOT.name, 68, 61);
  ink.font = '700 46px system-ui';
  ink.fillText(destination.name, 68, 137);
  const texture = new THREE.CanvasTexture(label);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .533),
    new THREE.MeshBasicMaterial({ map: texture }));
  sign.rotation.y = Math.PI / 2;
  sign.position.set(wall.x1 + .012, base + 1.58, middleZ + .87);
  scene.add(sign);

  const stopLabel = document.createElement('canvas');
  stopLabel.width = 256;
  stopLabel.height = 64;
  const stopInk = stopLabel.getContext('2d');
  stopInk.fillStyle = '#392d54';
  stopInk.fillRect(0, 0, 256, 64);
  stopInk.fillStyle = '#f4eaff';
  stopInk.font = '700 33px system-ui';
  stopInk.textAlign = 'center';
  stopInk.textBaseline = 'middle';
  stopInk.fillText('SHUTTLE', 128, 33);
  const stopTexture = new THREE.CanvasTexture(stopLabel);
  stopTexture.colorSpace = THREE.SRGBColorSpace;
  stopTexture.anisotropy = 4;
  const stopFace = new THREE.MeshBasicMaterial({ map: stopTexture });
  const stopGeometry = new THREE.PlaneGeometry(.96, .24);
  for (const [endZ, direction] of [[roof.z0, -1], [roof.z1, 1]]) {
    const signY = base + 2.19;
    box(scene, [1, .28, .045], [roofX, signY, endZ], steel, { metalness: .32 });
    const face = new THREE.Mesh(stopGeometry, stopFace);
    face.rotation.y = direction > 0 ? 0 : Math.PI;
    face.position.set(roofX, signY, endZ + direction * .024);
    scene.add(face);
  }
  return texture;
}

function addWestCorridor(scene, field) {
  const walk = WEST_CORRIDOR_WALK;
  const width = walk.x1 - walk.x0, length = walk.z1 - walk.z0;
  const x = (walk.x0 + walk.x1) / 2, z = (walk.z0 + walk.z1) / 2;
  const curbWidth = .17;
  const slabWidth = width - curbWidth;
  const slabX = x - curbWidth / 2;
  const concrete = aggregateMap(217);
  concrete.repeat.set(slabWidth / 2, length / 2);
  box(scene, [slabWidth, walk.height, length], [slabX, walk.height / 2, z],
    '#c5bcaa', { roughness: .92, map: concrete });
  const count = Math.ceil(length / 1.2);
  const course = length / count;
  const curbs = new THREE.InstancedMesh(new THREE.BoxGeometry(curbWidth, walk.height, course - .014),
    material('#b4ad9d', { roughness: .94 }), count);
  const curbMatrix = new THREE.Matrix4(), curbTint = new THREE.Color();
  for (let index = 0; index < count; index++) {
    curbs.setMatrixAt(index, curbMatrix.setPosition(
      walk.x1 - curbWidth / 2, walk.height / 2, walk.z0 + (index + .5) * course));
    curbs.setColorAt(index, curbTint.setScalar(.88 + (index * 13 % 9) * .014));
  }
  curbs.receiveShadow = true;
  scene.add(curbs);
  const seams = new THREE.InstancedMesh(new THREE.PlaneGeometry(slabWidth - .08, .027),
    material('#77756b', { roughness: .98 }), Math.floor(length / 1.6));
  const transform = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  for (let index = 0; index < seams.count; index++) {
    seams.setMatrixAt(index, transform.setPosition(slabX, walk.height + .001, walk.z0 + (index + 1) * 1.6));
  }
  seams.receiveShadow = true;
  scene.add(seams);
  const verge = WEST_CORRIDOR_VERGE;
  const vergeGeometry = fieldPatch(verge.x0, verge.x1, verge.z0, verge.z1, .004, 2, 48);
  const { position: vergePositions, uv: vergeUvs } = vergeGeometry.attributes;
  const grassTint = new THREE.Color('#667254');
  const gravelTint = new THREE.Color('#8c826a');
  const vergeTint = new THREE.Color();
  const vergeColors = [];
  for (let index = 0; index < vergePositions.count; index++) {
    const column = index % 3;
    const northing = vergePositions.getZ(index);
    if (column === 1) {
      const shoulderX = verge.x1 - .62 - Math.sin(northing * .71) * .19;
      vergePositions.setX(index, shoulderX);
      vergeUvs.setX(index, shoulderX / 4);
    }
    const gravel = column === 2 ? .7 + Math.sin(northing * 1.9) * .14 : 0;
    vergeTint.copy(grassTint).lerp(gravelTint, gravel);
    vergeColors.push(vergeTint.r, vergeTint.g, vergeTint.b);
  }
  vergeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(vergeColors, 3));
  const edge = new THREE.Mesh(vergeGeometry,
    material('#ffffff', { roughness: 1, map: field, vertexColors: true }));
  edge.receiveShadow = true;
  scene.add(edge);
  addGrass(scene, { x0: walk.x0 - 2.2, x1: walk.x0 - .12, z0: walk.z0 + .6, z1: walk.z1 }, .004);
  const depotSign = addDepotShelter(scene);

  const foliage = new THREE.BufferGeometry();
  const leafPositions = [], leafShades = [], leafIndices = [];
  const base = new THREE.Vector3(), outward = new THREE.Vector3();
  const acrossLeaf = new THREE.Vector3(), alongLeaf = new THREE.Vector3(), vertex = new THREE.Vector3();
  const blade = [[0, -.58, 0], [-.31, -.13, 0], [-.23, .25, 0],
    [0, .59, .08], [.23, .25, 0], [.31, -.13, 0], [0, .05, .12]];
  for (let index = 0; index < 480; index++) {
    const y = 1 - 2 * ((index + .5) / 480);
    const angle = index * 2.39996323;
    const span = Math.sqrt(1 - y * y);
    outward.set(Math.cos(angle) * span, y, Math.sin(angle) * span);
    const clump = Math.sin(outward.x * 12 + y * 9) * Math.cos(outward.z * 9 - y * 7);
    const radius = .76 + .14 * clump + .13 * Math.sin(index * 17.2);
    base.copy(outward).multiplyScalar(radius);
    acrossLeaf.set(-Math.sin(angle), 0, Math.cos(angle));
    alongLeaf.crossVectors(acrossLeaf, outward);
    const tilt = Math.sin(index * 4.21) * 2.2;
    acrossLeaf.applyAxisAngle(outward, tilt);
    alongLeaf.applyAxisAngle(outward, tilt).addScaledVector(outward, .54);
    const size = .25 + .17 * ((index * 13 % 23) / 22);
    const shade = .62 + clump * .12 + Math.max(0, y) * .12;
    const first = leafPositions.length / 3;
    for (const [x, along, rise] of blade) {
      vertex.copy(base).addScaledVector(acrossLeaf, x * size)
        .addScaledVector(alongLeaf, along * size).addScaledVector(outward, rise * size);
      leafPositions.push(vertex.x, vertex.y, vertex.z);
      leafShades.push(shade + rise * .25, shade + rise * .25, shade + rise * .25);
    }
    for (let edge = 0; edge < 6; edge++) {
      leafIndices.push(first + edge, first + (edge + 1) % 6, first + 6);
    }
  }
  foliage.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
  foliage.setAttribute('color', new THREE.Float32BufferAttribute(leafShades, 3));
  foliage.setIndex(leafIndices);
  foliage.computeVertexNormals();
  const foliageMaterial = material('#ffffff', { roughness: .94, vertexColors: true, side: THREE.DoubleSide });
  const shrubsPerBatch = 9;
  // Keep each batch's frustum bounds local to one stretch of the verge.
  const batches = Array.from({ length: 4 }, () => new THREE.InstancedMesh(foliage, foliageMaterial, shrubsPerBatch));
  const shrub = new THREE.Object3D(), leafTint = new THREE.Color();
  for (let index = 0; index < batches.length * shrubsPerBatch; index++) {
    const group = Math.floor(index / 3), offset = index % 3 - 1;
    const x = -74.2 - (group * 7 % 11) * .55 + offset * .53;
    const z = 13.4 + group * 4.58 + Math.sin(group * 1.36) * 1.45 + offset * .55;
    const size = .34 + (index * 17 % 13) * .025;
    shrub.position.set(x, size * .27, z);
    shrub.rotation.set(.12, index * 1.71, -.1);
    shrub.scale.set(size * 1.25, size * (.7 + group % 3 * .08), size);
    shrub.updateMatrix();
    const batch = batches[Math.floor(index / shrubsPerBatch)];
    const slot = index % shrubsPerBatch;
    batch.setMatrixAt(slot, shrub.matrix);
    batch.setColorAt(slot, leafTint.setHSL(.22 + index % 4 * .012, .25 + group % 3 * .04, .235 + index % 5 * .023));
  }
  for (const batch of batches) {
    batch.castShadow = batch.receiveShadow = true;
    batch.computeBoundingSphere();
    scene.add(batch);
  }
  return depotSign;
}

function addOverlookMeadow(scene) {
  const columns = 72, rows = 32;
  const positions = [], colors = [], indices = [];
  const dryGrass = new THREE.Color('#888365');
  const greenGrass = new THREE.Color('#59674c');
  const color = new THREE.Color();
  const ridgeAt = (x, distance) => Math.sin(x * .085 + distance * 8) * Math.cos(distance * 5 - x * .026);
  const detailAt = (x, row) => Math.sin(x * .93 + row * 1.71) * Math.cos(x * .48 - row * 1.22);
  const reliefAt = (distance, ridge, detail) => .014 + Math.sin(distance * Math.PI) * (.78 + ridge * .61 + detail * .12);
  for (let row = 0; row <= rows; row++) {
    const distance = row / rows;
    for (let column = 0; column <= columns; column++) {
      const x = (column - columns / 2) * 2;
      const z = OVERLOOK_PAVING.z1 + distance * 42;
      const ridge = ridgeAt(x, distance);
      const detail = detailAt(x, row);
      positions.push(x, reliefAt(distance, ridge, detail), z);
      color.copy(greenGrass).lerp(dryGrass, .46 + ridge * .23 + detail * .17);
      colors.push(color.r, color.g, color.b);
      if (row && column) {
        const corner = row * (columns + 1) + column;
        const above = corner - columns - 1;
        indices.push(above - 1, corner - 1, above, above, corner - 1, corner);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const meadow = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  meadow.receiveShadow = true;
  scene.add(meadow);

  const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    material('#8a8373', { roughness: .98, flatShading: true }), 48);
  const rock = new THREE.Object3D();
  for (let index = 0; index < rocks.count; index++) {
    const x = ((index * 17) % 53 - 26) * 2.4 + Math.sin(index) * 1.5;
    const distance = .15 + (index * 29 % 47) / 66;
    const size = .18 + (index * 13 % 23) / 44;
    rock.position.set(x, reliefAt(distance, ridgeAt(x, distance), detailAt(x, distance * rows)) + .04,
      OVERLOOK_PAVING.z1 + distance * 42);
    rock.rotation.set(.22, index * 2.4, .5);
    rock.scale.set(size * 1.7, size * .44, size);
    rock.updateMatrix();
    rocks.setMatrixAt(index, rock.matrix);
  }
  rocks.receiveShadow = true;
  scene.add(rocks);
}

function districtSky(scene, sun) {
  const uniforms = {
    horizon: { value: scene.fog.color },
    zenith: { value: new THREE.Color('#447caf') },
    glow: { value: new THREE.Color('#ffdfad') },
    lightDirection: { value: sun.position.clone().normalize() }
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 16), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 horizon, zenith, glow, lightDirection;
      void main() {
        vec3 ray = normalize(direction);
        float elevation = smoothstep(0.0, 0.78, ray.y);
        float facingLight = max(0.0, dot(ray, lightDirection));
        float haze = pow(facingLight, 10.0) * smoothstep(0.0, 0.09, ray.y);
        vec3 color = mix(horizon, zenith, elevation);
        color = mix(color, glow, haze * 0.54);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `
  }));
  sky.renderOrder = 1;
  scene.add(sky);
  return { sky, uniforms };
}

function addAvenueMarkings(scene) {
  const positions = [];
  for (let x = -67; x <= 67; x += 6) {
    if (CROSSINGS.every(crossing => Math.abs(crossing - x) > 2.8)) positions.push(x);
  }
  const centerline = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(3, .13), material('#dcd1a7'), positions.length
  );
  const transform = new THREE.Matrix4();
  transform.makeRotationX(-Math.PI / 2);
  positions.forEach((x, index) => centerline.setMatrixAt(index, transform.setPosition(x, .004, 0)));
  centerline.receiveShadow = true;
  scene.add(centerline);

  const stripe = new THREE.PlaneGeometry(2.9, .42);
  const wear = document.createElement('canvas');
  wear.width = 256;
  wear.height = 64;
  const ink = wear.getContext('2d');
  ink.fillStyle = '#f5f5f5';
  ink.fillRect(0, 0, wear.width, wear.height);
  let seed = 1937;
  function grain() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Stretch scuffs along the direction of avenue traffic.
  for (let mark = 0; mark < 1000; mark++) {
    const x = grain() * wear.width;
    const y = grain() * wear.height;
    const scuff = grain() > .83;
    ink.fillStyle = scuff ? 'rgba(55, 55, 55, .24)' : 'rgba(75, 75, 75, .12)';
    ink.fillRect(x, y, 1 + grain() * (scuff ? 12 : 4), .5 + grain() * 2);
  }
  const wearMap = new THREE.CanvasTexture(wear);
  wearMap.colorSpace = THREE.SRGBColorSpace;
  wearMap.anisotropy = 4;
  const paint = material('#e2d6bf', { map: wearMap, roughness: .94 });
  paint.addEventListener('dispose', () => wearMap.dispose());
  const stripeTint = new THREE.Color();
  for (const x of CROSSINGS) {
    const crosswalk = new THREE.InstancedMesh(stripe, paint, 16);
    for (let index = 0; index < crosswalk.count; index++) {
      crosswalk.setMatrixAt(index, transform.setPosition(x, .0065, -7.5 + index));
      crosswalk.setColorAt(index, stripeTint.setScalar(.85 + .15 * grain()));
    }
    crosswalk.receiveShadow = true;
    scene.add(crosswalk);
  }
}

function addNorthStreetMarkings(scene) {
  const sections = new Set();
  const markings = [];
  for (const path of SHUTTLE_ROUTES) {
    for (const [index, from] of path.slice(0, -1).entries()) {
      const to = path[index + 1];
      const key = [`${from.x},${from.z}`, `${to.x},${to.z}`].sort().join('|');
      if (sections.has(key)) continue;
      sections.add(key);
      const length = Math.hypot(to.x - from.x, to.z - from.z);
      const yaw = Math.atan2(to.x - from.x, to.z - from.z);
      const roadHalfWidth = to.z === from.z ? 3.9 : 2.2;
      for (let distance = 3; distance < length - 2; distance += 4.5) {
        const fraction = distance / length;
        const x = from.x + fraction * (to.x - from.x);
        const z = from.z + fraction * (to.z - from.z);
        if (Math.abs(z) <= AVENUE_WALK.outerEdge + 1 && Math.abs(x) <= DISTRICT.halfWidth) continue;
        for (const edge of [-roadHalfWidth, roadHalfWidth]) {
          markings.push({ x: x + Math.cos(yaw) * edge, z: z - Math.sin(yaw) * edge, yaw });
        }
      }
    }
  }
  const paint = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(.105, 1.7), material('#c8c5ae', { roughness: .94 }), markings.length
  );
  const transform = new THREE.Object3D();
  transform.rotation.order = 'YXZ';
  for (const [index, { x, z, yaw }] of markings.entries()) {
    transform.position.set(x, -.006, z);
    transform.rotation.set(-Math.PI / 2, yaw, 0);
    transform.updateMatrix();
    paint.setMatrixAt(index, transform.matrix);
  }
  paint.receiveShadow = true;
  scene.add(paint);
  const { x, z0, z1, laneZ } = NORTH_CROSSING;
  const crossingPaint = [];
  const triangle = (ax, az, bx, bz, cx, cz) => {
    crossingPaint.push(ax, -.001, az, bx, -.001, bz, cx, -.001, cz);
  };
  for (let z = z0 + .25; z < z1; z += .65) {
    const left = x - 1.275, right = x + 1.275, near = z - .17, far = z + .17;
    triangle(left, near, left, far, right, near);
    triangle(right, near, left, far, right, far);
  }
  // The west approach is the inbound vehicle lane at North Station.
  for (const offset of [-.72, -.24, .24, .72]) {
    const z = laneZ + offset;
    triangle(x - 3.7, z, x - 3.17, z + .18, x - 3.17, z - .18);
  }
  const crossingGeometry = new THREE.BufferGeometry();
  crossingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(crossingPaint, 3));
  crossingGeometry.computeVertexNormals();
  const stripes = new THREE.Mesh(crossingGeometry, material('#d9d7c8', { roughness: .94 }));
  stripes.name = 'north-station-crossing-paint';
  stripes.receiveShadow = true;
  scene.add(stripes);
}

const inspectionShelf = { x: STATION.x + 2.3, y: 1.07, z: STATION_PLATFORM.z0 + .25 };
const clinicInspectionShelf = {
  x: (CLINIC_INSPECTION_SHELF.x0 + CLINIC_INSPECTION_SHELF.x1) / 2,
  y: CLINIC_INSPECTION_SHELF.y,
  z: (CLINIC_INSPECTION_SHELF.z0 + CLINIC_INSPECTION_SHELF.z1) / 2
};

function buildNorthStation(scene, block, masonry, glazing, platformMap, streetlights) {
  const width = block.x1 - block.x0, depth = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  const walls = box(scene, [width, 4.15, depth], [x, 2.075, z], '#af9e8b', { map: masonry, roughness: .95 });
  repeatMasonry(walls.geometry, width, 4.15, depth);
  box(scene, [width + .8, .27, depth + .55], [x, 4.21, z], '#454c50', { roughness: .74 }).castShadow = true;
  const platformDepth = STATION_PLATFORM.z1 - STATION_PLATFORM.z0;
  platformMap.repeat.set(width / 2.6, platformDepth / 3.2);
  const platform = box(scene, [width, .135, platformDepth], [x, STATION_PLATFORM.height - .0675, STATION_PLATFORM.z0 + platformDepth / 2],
    '#d8d2c7', { map: platformMap, roughness: .95 });
  const ramp = STATION_RAMP;
  const rampGeometry = new THREE.BufferGeometry();
  rampGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    ramp.x0, STATION_PLATFORM.height, STATION_PLATFORM.z1,
    ramp.x0, 0, ramp.endZ,
    ramp.x1, 0, ramp.endZ,
    ramp.x1, STATION_PLATFORM.height, STATION_PLATFORM.z1
  ], 3));
  const rampLeftU = (ramp.x0 - block.x0) / width;
  const rampRightU = (ramp.x1 - block.x0) / width;
  const rampEndV = (STATION_PLATFORM.z1 - ramp.endZ) / platformDepth;
  rampGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([
    rampLeftU, 0, rampLeftU, rampEndV, rampRightU, rampEndV, rampRightU, 0
  ], 2));
  rampGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  rampGeometry.computeVertexNormals();
  const accessRamp = new THREE.Mesh(rampGeometry, platform.material);
  accessRamp.receiveShadow = true;
  scene.add(accessRamp);
  const edgeStrips = [[block.x0, ramp.x0], [ramp.x1, block.x1]];
  const stripZ = STATION_PLATFORM.z1 - .28;
  const studs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.022, .03, .012, 8),
    material('#cba24b', { roughness: .86 }), edgeStrips.reduce((count, [left, right]) =>
      count + Math.floor((right - left) / .15), 0));
  const studTransform = new THREE.Matrix4();
  let studIndex = 0;
  for (const [left, right] of edgeStrips) {
    box(scene, [right - left - .05, .014, .14], [(left + right) / 2, .125, stripZ], '#d8b86a').castShadow = false;
    const count = Math.floor((right - left) / .15);
    for (let index = 0; index < count; index++) {
      const studX = left + (index + .5) * (right - left) / count;
      studs.setMatrixAt(studIndex++, studTransform.makeTranslation(studX, .137, stripZ));
    }
  }
  studs.receiveShadow = true;
  scene.add(studs);
  box(scene, [width, .14, 1.1], [x, 2.75, block.z1 + .51], '#454c50', { metalness: .2 }).castShadow = true;
  for (const offset of [-3.1, 0, 3.1]) {
    const lightZ = block.z1 + .66;
    const lens = box(scene, [.49, .048, .23], [x + offset, 2.66, lightZ], '#d7c9aa', {
      emissive: '#ffd59b', emissiveIntensity: 0, roughness: .6
    });
    lens.castShadow = false;
    const light = new THREE.PointLight('#ffd59b', 24, 6.5, 2);
    light.position.set(x + offset, 2.59, lightZ);
    light.visible = false;
    scene.add(light);
    streetlights.push({ light, lens: lens.material });
  }
  for (const offset of [-4.7, 4.7]) {
    box(scene, [2.15, 1.16, .045], [x + offset, 1.56, block.z1 + .027], '#4a575a', { roughness: .36 });
    for (const trim of [-.97, 0, .97]) box(scene, [.06, 1.25, .065], [x + offset + trim, 1.56, block.z1 + .06], '#d6c9ac');
    box(scene, [2.24, .14, .28], [x + offset, .95, block.z1 + .14], '#7b6e5e');
  }
  const shelf = inspectionShelf;
  box(scene, [.94, .08, .49], [shelf.x, shelf.y - .04, shelf.z], '#5a6467', { metalness: .52, roughness: .64 });
  for (const offset of [-.31, .31]) {
    box(scene, [.071, .26, .26], [shelf.x + offset, shelf.y - .17, shelf.z - .09], '#4e585b', { metalness: .48 });
  }
  return storefront(scene, { name: 'NORTH STATION', x, z: block.z1 + .022, rotation: 0,
    color: '#9bc5c8', scale: 1.05, glazing, framedDoors: true, pushBars: true });
}

function warehouseApronTexture() {
  const tile = document.createElement('canvas');
  const slab = 128;
  tile.width = 7 * slab;
  tile.height = 2 * slab;
  const ink = tile.getContext('2d');
  const pixels = ink.createImageData(tile.width, tile.height);
  let seed = 1897;
  const slabTone = [0, -4, 3, 5, -1, 2, -3, 3, 0, -2, 4, -3, 2, 0];
  for (let y = 0; y < tile.height; y++) {
    for (let x = 0; x < tile.width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const localX = x % slab, localY = y % slab;
      const edge = Math.min(localX, localY, slab - 1 - localX, slab - 1 - localY);
      const joint = edge === 0 ? 58 : edge === 1 ? 24 : 0;
      const aggregate = (seed >>> 28) - 7;
      const panel = Math.floor(y / slab) * 7 + Math.floor(x / slab);
      const shade = 201 + slabTone[panel] + aggregate - joint;
      pixels.data.set([shade + 3, shade, shade - 6, 255], (y * tile.width + x) * 4);
    }
  }
  ink.putImageData(pixels, 0, 0);
  for (const bay of [-6.1, 6.1]) {
    for (const wheelOffset of [-.84, .84]) {
      const wheelX = tile.width * (.5 + (bay + wheelOffset) / 19.4);
      ink.save();
      ink.translate(wheelX, tile.height * .53);
      ink.rotate((bay + wheelOffset) * .007);
      ink.scale(9, 108);
      const rubber = ink.createRadialGradient(0, 0, .08, 0, 0, 1);
      rubber.addColorStop(0, 'rgba(49, 44, 37, .30)');
      rubber.addColorStop(.58, 'rgba(49, 44, 37, .16)');
      rubber.addColorStop(1, 'rgba(49, 44, 37, 0)');
      ink.fillStyle = rubber;
      ink.fillRect(-1, -1, 2, 2);
      ink.restore();
    }
  }
  const texture = new THREE.CanvasTexture(tile);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildWestWarehouse(scene, block, masonry, glazing, apron, streetlights) {
  const front = block.z1;
  const x = WAREHOUSE.x;
  const walls = box(scene, [20, 5.6, 7], [x, 2.8, front - 3.5], '#978b7c', { map: masonry, roughness: .95 });
  repeatMasonry(walls.geometry, 20, 5.6, 7);
  box(scene, [20.5, .26, 7.5], [x, 5.57, front - 3.5], '#445259', { roughness: .76 });
  box(scene, [20.38, .17, .22], [x, 5.45, front + .17], '#495657', { metalness: .38, roughness: .64 });
  for (const side of [-1, 1]) {
    const pipeX = x + side * 9.77;
    cylinder(scene, .062, 5.08, [pipeX, 2.89, front + .15], '#647171', { metalness: .45, roughness: .62 });
    for (const bracketHeight of [1.05, 2.75, 4.55]) {
      box(scene, [.18, .052, .23], [pipeX, bracketHeight, front + .105], '#475352', { metalness: .32 });
    }
    const drainOutlet = cylinder(scene, .062, .27, [pipeX, .27, front + .23], '#647171', { metalness: .45, roughness: .62 });
    drainOutlet.rotation.x = .78;
  }
  box(scene, [19.4, .08, 5], [x, .029, front + 2.5], '#c7c5bc', { map: apron, roughness: .94 });
  box(scene, [17.4, .16, 2.3], [x, 4.42, front + 1.04], '#454e50', { metalness: .31 });
  box(scene, [.66, .09, .32], [x, 4.29, front + 1], '#495052', { metalness: .38 });
  const lens = box(scene, [.54, .035, .24], [x, 4.23, front + 1], '#e6d4b7', {
    emissive: '#ffdaac', emissiveIntensity: 0, roughness: .48
  });
  const entranceLight = new THREE.PointLight('#ffdaac', 48, 7, 2);
  entranceLight.position.set(x, 4.17, front + 1);
  entranceLight.visible = false;
  scene.add(entranceLight);
  streetlights.push({ light: entranceLight, lens: lens.material });
  const shutterSlats = 27;
  const shutters = new THREE.InstancedMesh(
    new THREE.BoxGeometry(3.26, .096, .047), material('#788487', { metalness: .36, roughness: .63 }), 2 * shutterSlats
  );
  const slatTransform = new THREE.Matrix4();
  let slatIndex = 0;
  const bayLines = new THREE.InstancedMesh(new THREE.BoxGeometry(.065, .003, 1.45),
    material('#ad8844', { roughness: .95 }), 4);
  let lineIndex = 0;
  for (const side of [-1, 1]) {
    const bay = x + side * 6.1;
    const plate = document.createElement('canvas');
    plate.width = 256;
    plate.height = 64;
    const plateInk = plate.getContext('2d');
    plateInk.fillStyle = '#303d41';
    plateInk.fillRect(0, 0, 256, 64);
    plateInk.strokeStyle = '#a5aba0';
    plateInk.lineWidth = 3;
    plateInk.strokeRect(4, 4, 248, 56);
    plateInk.fillStyle = '#ddd4b5';
    plateInk.font = 'bold 37px sans-serif';
    plateInk.textAlign = 'center';
    plateInk.textBaseline = 'middle';
    plateInk.fillText(side < 0 ? 'BAY 01' : 'BAY 02', 128, 34);
    const plateMap = new THREE.CanvasTexture(plate);
    plateMap.colorSpace = THREE.SRGBColorSpace;
    const baySign = new THREE.Mesh(new THREE.PlaneGeometry(1.48, .37),
      new THREE.MeshBasicMaterial({ map: plateMap }));
    baySign.position.set(bay, 3.72, front + .04);
    scene.add(baySign);
    box(scene, [3.35, 3.3, .06], [bay, 1.7, front + .038], '#424c51');
    for (const edge of [-1, 1]) {
      bayLines.setMatrixAt(lineIndex++, slatTransform.makeTranslation(bay + edge * 1.56, .071, front + 1.56));
    }
    for (let slat = 0; slat < shutterSlats; slat++) {
      shutters.setMatrixAt(slatIndex++, slatTransform.makeTranslation(bay, .25 + slat * .112, front + .077));
    }
    for (const edge of [-1, 1]) {
      box(scene, [.105, 3.27, .12], [bay + edge * 1.64, 1.69, front + .086], '#525c60', { metalness: .38 });
    }
    box(scene, [3.38, .25, .27], [bay, 3.31, front + .135], '#606a6b', { metalness: .33 });
    box(scene, [3.26, .14, .095], [bay, .133, front + .11], '#41494a', { metalness: .24 });
    box(scene, [.13, 4.4, .13], [bay + side * 1.8, 2.2, front + 1.93], '#555c58', { metalness: .32 });
  }
  shutters.castShadow = shutters.receiveShadow = true;
  bayLines.receiveShadow = true;
  scene.add(shutters, bayLines);
  const consignment = document.createElement('canvas');
  consignment.width = 256;
  consignment.height = 144;
  const label = consignment.getContext('2d');
  label.fillStyle = '#e5e0ca';
  label.fillRect(0, 0, 256, 144);
  label.fillStyle = '#303630';
  label.font = 'bold 22px sans-serif';
  label.fillText('WEST WAREHOUSE', 11, 29);
  label.font = '16px monospace';
  label.fillText('FREIGHT  /  ADG-WW', 11, 52);
  label.fillRect(11, 63, 234, 2);
  let barcodeX = 12;
  for (const width of [3, 5, 2, 4, 2, 6, 2, 3, 4, 2, 2, 5, 3, 3, 5, 2, 6, 2, 4, 3, 2, 4, 3]) {
    label.fillRect(barcodeX, 76, width, 34);
    barcodeX += width + 3;
  }
  label.fillText('INBOUND', 11, 131);
  const consignmentMap = new THREE.CanvasTexture(consignment);
  consignmentMap.colorSpace = THREE.SRGBColorSpace;
  const labelMaterial = material('#ffffff', { map: consignmentMap, roughness: .94 });
  const labelGeometry = new THREE.PlaneGeometry(.34, .19125);
  for (const [index, pallet] of WAREHOUSE_PALLETS.entries()) {
    const width = pallet.x1 - pallet.x0, depth = pallet.z1 - pallet.z0;
    const centerX = (pallet.x0 + pallet.x1) / 2, centerZ = (pallet.z0 + pallet.z1) / 2;
    for (const runner of [-.37, 0, .37]) {
      box(scene, [.17, .14, depth], [centerX + width * runner, .14, centerZ], '#6f563c', { roughness: .98 });
    }
    for (let slat = 0; slat < 5; slat++) {
      box(scene, [width, .085, depth / 5 - .04], [centerX, .24, pallet.z0 + depth * (slat + .5) / 5], '#967754', { roughness: .86 });
    }
    const boxHeight = index ? .57 : .82;
    box(scene, [width - .26, boxHeight, depth - .2], [centerX, .2825 + boxHeight / 2, centerZ], '#86785e', { roughness: .93 });
    const shippingLabel = new THREE.Mesh(labelGeometry, labelMaterial);
    shippingLabel.position.set(centerX, .2825 + boxHeight * .63, pallet.z1 - .098);
    shippingLabel.receiveShadow = true;
    scene.add(shippingLabel);
    for (const strap of [-.3, .3]) {
      box(scene, [.07, .012, depth - .17], [centerX + width * strap, .289 + boxHeight, centerZ], '#424944');
      box(scene, [.07, boxHeight, .017], [centerX + width * strap, .2825 + boxHeight / 2, pallet.z1 - .09], '#424944');
    }
  }
  const sign = storefront(scene, {
    name: 'WEST WAREHOUSE', x, z: front + .025, rotation: 0, color: '#baa783', glazing, framedDoors: true
  });
  return { sign, entranceLight };
}

function makeShuttleCab(camera) {
  const cab = new THREE.Group();
  cab.visible = false;
  camera.add(cab);
  box(cab, [2.1, .23, .48], [0, -.61, -.88], '#333b3c', { roughness: .82 });
  box(cab, [2.02, .04, .13], [0, -.485, -.95], '#7c878a', { metalness: .26 });
  box(cab, [.48, .16, .12], [.40, -.48, -.79], '#293131', { roughness: .83 });
  for (const side of [-1, 1]) {
    const post = box(cab, [.07, 1.08, .095], [side * .69, -.02, -1.02], '#414b4d', { roughness: .78 });
    post.rotation.z = side * .13;
  }
  const wheelPivot = new THREE.Group();
  const driverSeatOffset = .4;
  wheelPivot.position.set(driverSeatOffset, -.42, -.68);
  wheelPivot.rotation.x = -.25;
  cab.add(wheelPivot);
  const steeringColumn = cylinder(cab, .036, .31, [driverSeatOffset, -.365, -.976],
    '#323c3c', { roughness: .75 });
  steeringColumn.rotation.x = .42;
  const grip = document.createElement('canvas');
  grip.width = 512;
  grip.height = 64;
  const gripInk = grip.getContext('2d');
  const grain = gripInk.createImageData(grip.width, grip.height);
  let seed = 169;
  for (let offset = 0; offset < grain.data.length; offset += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const tone = 117 + (seed >>> 28) * 2;
    grain.data.set([tone, tone - 3, tone - 5, 255], offset);
  }
  gripInk.putImageData(grain, 0, 0);
  gripInk.fillStyle = '#54504c';
  gripInk.fillRect(0, 16, grip.width, 2);
  gripInk.fillStyle = '#ada399';
  for (let x = 1; x < grip.width; x += 8) gripInk.fillRect(x, 15, 3, 1);
  const gripTexture = new THREE.CanvasTexture(grip);
  gripTexture.colorSpace = THREE.SRGBColorSpace;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(.16, .023, 8, 24),
    new THREE.MeshStandardMaterial({ color: '#444849', map: gripTexture, roughness: .83 }));
  wheelPivot.add(wheel);
  const spokes = new THREE.InstancedMesh(new THREE.BoxGeometry(.132, .027, .027), material('#343a3c'), 3);
  const placement = new THREE.Matrix4();
  [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].forEach((angle, index) => {
    placement.makeRotationZ(angle).setPosition(Math.cos(angle) * .082, Math.sin(angle) * .082, 0);
    spokes.setMatrixAt(index, placement);
  });
  spokes.castShadow = spokes.receiveShadow = true;
  wheelPivot.add(spokes);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#25292a', roughness: .78 }));
  hub.scale.set(.063, .045, .029);
  hub.position.z = .012;
  wheelPivot.add(hub);
  for (const inset of [-.087, 0, .087]) {
    box(cab, [.046, .047, .012], [.40 + inset, -.454, -.722], '#7bb5b1', { emissive: '#244748', emissiveIntensity: .5 });
  }
  const gauge = document.createElement('canvas');
  gauge.width = 224;
  gauge.height = 88;
  const ink = gauge.getContext('2d');
  const texture = new THREE.CanvasTexture(gauge);
  texture.colorSpace = THREE.SRGBColorSpace;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(.338, .133), new THREE.MeshBasicMaterial({ map: texture }));
  display.position.set(-.14, -.385, -.79);
  cab.add(display);
  let shownSpeed, shownSignal, shownReverse, shownBrake;
  function updateInstruments(metresPerSecond, signal, braking) {
    const speed = Math.round(Math.abs(metresPerSecond) * 3.6);
    const reversing = metresPerSecond < -.3;
    if (shownSpeed === speed && shownSignal === signal &&
      shownReverse === reversing && shownBrake === braking) return;
    shownSpeed = speed;
    shownSignal = signal;
    shownReverse = reversing;
    shownBrake = braking;
    ink.fillStyle = '#102629';
    ink.fillRect(0, 0, gauge.width, gauge.height);
    ink.fillStyle = '#b6f1de';
    ink.font = '700 63px monospace';
    ink.fillText(String(speed).padStart(2, '0'), 36, 65);
    ink.font = '600 22px system-ui';
    ink.fillText('km/h', 121, 58);
    ink.font = '700 17px system-ui';
    if (reversing) {
      ink.fillStyle = '#b6f1de';
      ink.fillText('R', 122, 34);
    }
    if (braking) {
      ink.fillStyle = '#ffc4b9';
      ink.fillText('BRAKE', 121, 79);
    }
    for (const side of [-1, 1]) {
      const x = side < 0 ? 17 : 207;
      ink.fillStyle = signal === -side ? '#ffd28c' : '#254447';
      ink.beginPath();
      ink.moveTo(x + side * 9, 44);
      ink.lineTo(x - side * 7, 34);
      ink.lineTo(x - side * 7, 54);
      ink.fill();
    }
    texture.needsUpdate = true;
  }
  return { cab, updateInstruments, texture, gripTexture, display, wheelPivot, steeringColumn, driverSeatOffset };
}

function makeCarriedCargo(camera) {
  const crate = new THREE.Group();
  crate.position.set(.22, -.40, -.84);
  crate.rotation.y = -.16;
  crate.visible = false;
  camera.add(crate);
  const timberBox = new THREE.Group();
  const instrumentCase = new THREE.Group();
  instrumentCase.name = 'instrument-case';
  crate.add(timberBox, instrumentCase);
  instrumentCase.visible = false;
  const timber = ['#705038', '#79573c', '#865e40', '#765236'];
  for (const [index, color] of timber.entries()) {
    box(timberBox, [.101, .037, .28], [-.153 + index * .102, .108, 0], color, { roughness: .87 });
    box(timberBox, [.41, .056, .032], [0, .076 - index * .058, -.134], color, { roughness: .87 });
    box(timberBox, [.41, .056, .032], [0, .076 - index * .058, .134], color, { roughness: .87 });
    for (const side of [-1, 1]) {
      box(timberBox, [.032, .056, .242], [side * .189, .076 - index * .058, 0], color, { roughness: .87 });
    }
  }
  const straps = [];
  const protectiveStrapColor = new THREE.Color('#b8822c');
  const wornStrapColor = new THREE.Color('#a14e3b');
  for (const x of [-.126, .126]) {
    straps.push(box(timberBox, [.025, .006, .29], [x, .13, 0], '#293034').material);
    for (const side of [-1, 1]) {
      straps.push(box(timberBox, [.025, .235, .006], [x, 0, .153 * side], '#293034').material);
    }
    box(timberBox, [.038, .012, .027], [x, .136, .087], '#b6b8af', { metalness: .65 });
  }
  const sparesTrim = new THREE.Group();
  sparesTrim.visible = false;
  timberBox.add(sparesTrim);
  for (const x of [-.179, .179]) {
    for (const z of [-.118, .118]) {
      box(sparesTrim, [.046, .009, .047], [x, .13, z], '#777b73', { metalness: .6, roughness: .59 });
      box(sparesTrim, [.035, .098, .007], [x, .074, Math.sign(z) * .151], '#777b73', { metalness: .6, roughness: .59 });
    }
  }
  const waybill = document.createElement('canvas');
  waybill.width = 256;
  waybill.height = 128;
  const ink = waybill.getContext('2d');
  ink.fillStyle = '#d4c8a5';
  ink.fillRect(0, 0, 256, 128);
  ink.fillStyle = '#272d2b';
  ink.font = 'bold 29px system-ui';
  ink.fillText('DISTRICT SPARES', 12, 39);
  ink.fillRect(12, 54, 230, 2);
  ink.font = 'bold 23px system-ui';
  ink.fillText('TO: WEST DEPOT', 12, 84);
  ink.fillText('KEEP LEVEL', 12, 114);
  const sparesWaybill = new THREE.CanvasTexture(waybill);
  sparesWaybill.colorSpace = THREE.SRGBColorSpace;
  sparesWaybill.anisotropy = 8;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.188, .105),
    material('#ffffff', { map: sparesWaybill, roughness: .92 }));
  label.rotation.x = -Math.PI / 2;
  label.position.set(0, .13, .023);
  sparesTrim.add(label);
  box(instrumentCase, [.43, .18, .29], [0, -.036, 0], '#233e47', { roughness: .74 });
  box(instrumentCase, [.44, .018, .3], [0, .052, 0], '#18272b', { roughness: .83 });
  const caseLid = box(instrumentCase, [.425, .064, .282], [0, .092, 0], '#457887', { roughness: .62 });
  for (const side of [-1, 1]) {
    box(instrumentCase, [.045, .046, .022], [side * .145, .051, .151], '#bfc3b9', { metalness: .65 });
    box(instrumentCase, [.018, .022, .042], [side * .075, .004, .15], '#253236', { metalness: .25 });
  }
  box(instrumentCase, [.17, .023, .019], [0, .004, .176], '#1f2a2e', { roughness: .88 });
  const instrumentLabel = box(instrumentCase, [.1, .002, .052], [0, .125, .02], '#e1c985', { roughness: .93 });
  const surveyTrim = new THREE.Group();
  surveyTrim.name = 'survey-case-trim';
  surveyTrim.visible = false;
  instrumentCase.add(surveyTrim);
  for (const x of [-.165, .165]) {
    box(surveyTrim, [.036, .012, .26], [x, .126, 0], '#303c38', { roughness: .87 });
  }
  const sensorCard = document.createElement('canvas');
  sensorCard.width = 256;
  sensorCard.height = 128;
  const cardInk = sensorCard.getContext('2d');
  cardInk.fillStyle = '#c7d0b9';
  cardInk.fillRect(0, 0, 256, 128);
  cardInk.fillStyle = '#263f37';
  cardInk.font = 'bold 28px system-ui';
  cardInk.fillText('PARK SENSORS', 14, 38);
  cardInk.fillRect(14, 53, 228, 3);
  cardInk.font = 'bold 22px system-ui';
  cardInk.fillText('SURVEY EQUIPMENT', 14, 87);
  cardInk.fillText('CASE 18', 14, 115);
  const surveyCard = new THREE.CanvasTexture(sensorCard);
  surveyCard.colorSpace = THREE.SRGBColorSpace;
  surveyCard.anisotropy = 8;
  const card = new THREE.Mesh(new THREE.PlaneGeometry(.19, .105), material('#ffffff', { map: surveyCard, roughness: .92 }));
  card.rotation.x = -Math.PI / 2;
  card.position.set(0, .128, .014);
  surveyTrim.add(card);
  const calibrationTag = new THREE.Group();
  calibrationTag.position.set(.142, .128, .037);
  instrumentCase.add(calibrationTag);
  box(calibrationTag, [.088, .015, .05], [0, 0, 0], '#242b2b', { roughness: .74 });
  const calibrationLamps = ['#ffbf62', '#8affbd'].map((emissive, index) => box(calibrationTag,
    [.022, .008, .02], [(index - .5) * .041, .01, 0], '#4a5952', { emissive, emissiveIntensity: 0 }
  ).material);
  crate.traverse(object => { object.castShadow = false; });
  function updateStraps(route, cargoStress) {
    const wear = route.cargoSprintLimit ? Math.min(1, cargoStress / route.cargoSprintLimit) : 0;
    for (const strap of straps) {
      if (route.fragile || route.cargoSprintLimit) strap.color.copy(protectiveStrapColor).lerp(wornStrapColor, wear);
      else strap.color.set('#293034');
      strap.roughness = .65 + wear * .22;
    }
  }
  function updateInstrumentCase(route) {
    const survey = route.cargo === 'survey-case';
    instrumentCase.visible = survey || route.cargo === 'instrument-case';
    surveyTrim.visible = survey;
    instrumentLabel.visible = !survey;
    caseLid.material.color.set(survey ? '#50796a' : '#457887');
  }
  return { crate, updateStraps, timberBox, instrumentCase, updateInstrumentCase,
    calibrationTag, calibrationLamps, sparesTrim, sparesWaybill, surveyCard };
}

function addWorkshopBay(scene) {
  const { x0, x1, z0, z1 } = WORKSHOP_BAY;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const width = x1 - x0, depth = z1 - z0;
  box(scene, [width, .07, depth], [x, -.014, z], '#918b7d', { roughness: .94 });
  box(scene, [width + .24, .18, depth + .28], [x + .05, 3.15, z], '#38474b', { roughness: .72 });
  for (const wall of WORKSHOP_BAY_SOLIDS.slice(0, 2)) {
    const wallZ = (wall.z0 + wall.z1) / 2;
    box(scene, [width, 2.2, wall.z1 - wall.z0], [x, 1.1, wallZ], '#777970', { roughness: .91 });
    box(scene, [.23, 3.1, .23], [x1 - .12, 1.55, wallZ], '#4d5352', { metalness: .35 });
  }
  const bench = WORKSHOP_BAY_SOLIDS[2];
  const benchX = (bench.x0 + bench.x1) / 2, benchZ = (bench.z0 + bench.z1) / 2;
  box(scene, [.9, .85, 2.95], [benchX, .425, benchZ], '#486064', { roughness: .75 });
  box(scene, [.97, .055, 3.05], [benchX, .876, benchZ], '#a18767', { roughness: .86 });
  for (const offset of [-.54, 0, .54]) {
    box(scene, [.028, .04, .34], [bench.x1 - .012, .46 + offset * .32, benchZ], '#a8ada6', { metalness: .55 });
  }
  const stationZ = benchZ + .86;
  box(scene, [.62, .34, .58], [benchX, 1.07, stationZ], '#505a5b', { roughness: .76 });
  box(scene, [.56, .08, .47], [benchX, 1.28, stationZ], '#7c8580', { roughness: .66 });
  const faceX = benchX + .316;
  box(scene, [.021, .134, .34], [faceX, 1.136, stationZ], '#202b2e', { roughness: .64 });
  const display = box(scene, [.012, .079, .285], [faceX + .014, 1.136, stationZ], '#354e48', {
    emissive: '#98e8b5', emissiveIntensity: 0, roughness: .42
  });
  for (const offset of [-.115, 0, .115]) {
    box(scene, [.037, .044, .056], [faceX, .995, stationZ + offset], '#697774', { roughness: .7 });
  }
  const fanZ = z + .93;
  box(scene, [.16, .69, .69], [x0 + .15, 2.44, fanZ], '#414b4b', { metalness: .42 });
  const shroud = new THREE.Mesh(new THREE.TorusGeometry(.28, .026, 8, 28), material('#778481', { metalness: .44 }));
  shroud.position.set(x0 + .247, 2.44, fanZ);
  shroud.rotation.y = Math.PI / 2;
  scene.add(shroud);
  const extractor = new THREE.Group();
  extractor.position.copy(shroud.position);
  for (let index = 0; index < 4; index++) {
    const arm = new THREE.Group();
    arm.rotation.x = index * Math.PI / 2;
    box(arm, [.022, .17, .08], [0, .148, 0], '#9da49b', { roughness: .68 });
    extractor.add(arm);
  }
  const hub = cylinder(extractor, .074, .051, [0, 0, 0], '#68736d', { metalness: .4 });
  hub.rotation.z = Math.PI / 2;
  scene.add(extractor);
  return { testBenchDisplay: display.material, extractor };
}

function addSurveyBench(scene) {
  const { x0, x1, z0, z1 } = OVERLOOK_SURVEY_BENCH;
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  for (const side of [-1, 1]) {
    box(scene, [.09, .89, .61], [x + .81 * side, .455, z], '#454e4e', { metalness: .48 });
  }
  box(scene, [x1 - x0, .09, z1 - z0], [x, .95, z], '#847966', { roughness: .76 });
  const plan = box(scene, [.56, .012, .39], [x - .45, 1.006, z - .04], '#cac2ac', { roughness: .95 });
  plan.rotation.y = -.19;
  // Keep the standing area visible even when the delivery beacon is off.
  const paint = material('#d7bd81', { roughness: .95 });
  const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(.53, .064), paint, 8);
  const pose = new THREE.Object3D();
  let index = 0;
  for (const xSide of [-1, 1]) {
    for (const zSide of [-1, 1]) {
      const x = SOUTH_OVERLOOK.x + xSide * .92;
      const z = SOUTH_OVERLOOK.z + zSide * .92;
      pose.rotation.set(-Math.PI / 2, 0, 0);
      pose.position.set(x - xSide * .24, .011, z);
      pose.updateMatrix();
      mark.setMatrixAt(index++, pose.matrix);
      pose.rotateZ(Math.PI / 2);
      pose.position.set(x, .011, z - zSide * .24);
      pose.updateMatrix();
      mark.setMatrixAt(index++, pose.matrix);
    }
  }
  mark.receiveShadow = true;
  scene.add(mark);
}

function addSouthPlaza(scene) {
  const overlook = OVERLOOK_PAVING;
  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(overlook.x1 - overlook.x0, overlook.z1 - overlook.z0),
    material('#a29581', { roughness: .88 }));
  terrace.rotation.x = -Math.PI / 2;
  terrace.position.set(SOUTH_OVERLOOK.x, .009, (overlook.z0 + overlook.z1) / 2);
  terrace.receiveShadow = true;
  scene.add(terrace);
  const railing = new THREE.InstancedMesh(new THREE.BoxGeometry(.085, 1.04, .085),
    material('#42494a', { roughness: .71, metalness: .34 }), 23);
  const post = new THREE.Matrix4();
  for (let index = 0; index < railing.count; index++) railing.setMatrixAt(index, post.makeTranslation(overlook.x0 + index, .52, overlook.z1));
  railing.castShadow = true;
  scene.add(railing);
  box(scene, [22.1, .065, .13], [SOUTH_OVERLOOK.x, 1.04, overlook.z1], '#42494a', { metalness: .34 });
  addSurveyBench(scene);
  const passage = PLAZA_PASSAGE;
  const connectorStart = ARCADE_PAVING.z1;
  const connector = new THREE.Mesh(new THREE.PlaneGeometry(passage.x1 - passage.x0, passage.z1 - connectorStart),
    material('#8b8375', { roughness: .92 }));
  connector.rotation.x = -Math.PI / 2;
  connector.position.set((passage.x0 + passage.x1) / 2, .026, (connectorStart + passage.z1) / 2);
  connector.receiveShadow = true;
  scene.add(connector);
  const { x0, x1, z0, z1 } = PLAZA_PAVING;
  const tile = new THREE.PlaneGeometry(.96, .96);
  const paving = new THREE.InstancedMesh(tile, material('#958e80', { roughness: .9 }), (x1 - x0) * (z1 - z0));
  const pose = new THREE.Object3D();
  pose.rotation.x = -Math.PI / 2;
  const tint = new THREE.Color();
  let index = 0;
  for (let z = z0; z < z1; z++) {
    for (let x = x0; x < x1; x++) {
      pose.position.set(x + .5, 0, z + .5);
      pose.updateMatrix();
      paving.setMatrixAt(index, pose.matrix);
      paving.setColorAt(index++, tint.setScalar(.8 + .04 * ((x * x + z * 3) % 5)));
    }
  }
  paving.receiveShadow = true;
  scene.add(paving);
  const { x: fountainX, z: fountainZ, radius } = PLAZA_FOUNTAIN;
  const granite = material('#8d8b80', { roughness: .83, metalness: 0 });
  const fountain = new THREE.Group();
  fountain.position.set(fountainX, 0, fountainZ);
  scene.add(fountain);
  function bowlRing(inner, outer, low, high) {
    const bevel = Math.min(.025, (high - low) / 3, (outer - inner) / 3);
    const contour = [[inner + bevel, low], [outer - bevel, low], [outer, low + bevel],
      [outer, high - bevel], [outer - bevel, high], [inner + bevel, high],
      [inner, high - bevel], [inner, low + bevel], [inner + bevel, low]];
    const rim = new THREE.Mesh(new THREE.LatheGeometry(contour.map(point => new THREE.Vector2(...point)), 64), granite);
    rim.castShadow = rim.receiveShadow = true;
    fountain.add(rim);
  }
  cylinder(fountain, radius, .13, [0, .065, 0], '#79776c', { roughness: .92 });
  bowlRing(1.77, 1.98, .13, .66);
  bowlRing(1.72, radius, .63, .74);
  const mapSize = 128;
  const rippleFrameCount = 16;
  const rippleFrames = Array.from({ length: rippleFrameCount }, () => new Uint8Array(mapSize * mapSize * 4));
  for (let row = 0; row < mapSize; row++) {
    for (let column = 0; column < mapSize; column++) {
      const x = (column + .5) / mapSize * 2 - 1;
      const y = (row + .5) / mapSize * 2 - 1;
      const distance = Math.hypot(x, y);
      const slopeScale = .105 / Math.max(.12, distance);
      const crossX = .025 * Math.cos(x * 17 + y * 29);
      const crossY = .025 * Math.sin(x * 23 - y * 15);
      for (let frame = 0; frame < rippleFrameCount; frame++) {
        const slope = slopeScale * Math.cos(distance * 42 - frame * 2 * Math.PI / rippleFrameCount);
        const dx = x * slope + crossX;
        const dy = y * slope + crossY;
        const length = Math.hypot(dx, dy, 1);
        rippleFrames[frame].set([(dx / length + 1) * 127.5, (dy / length + 1) * 127.5,
          (1 / length + 1) * 127.5, 255], (row * mapSize + column) * 4);
      }
    }
  }
  const waterNormalMaps = rippleFrames.map(data => {
    const texture = new THREE.DataTexture(data, mapSize, mapSize);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.78, 64),
    material('#547d80', { roughness: .23, metalness: .17, normalMap: waterNormalMaps[0] }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = .52;
  water.receiveShadow = true;
  fountain.add(water);
  cylinder(fountain, .34, .54, [0, .63, 0], '#777769', { roughness: .86 });
  bowlRing(.06, .47, .87, .98);
  cylinder(fountain, .075, .13, [0, 1.02, 0], '#7f714d', { roughness: .54, metalness: .67 });
  const jetCount = 8, dropsPerJet = 16;
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(.022, 6, 4),
    new THREE.MeshBasicMaterial({ color: '#b2d6db' }), jetCount * dropsPerJet);
  spray.name = 'south-plaza-spray';
  spray.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  spray.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.65);
  fountain.add(spray);
  for (const [planterIndex, planter] of PLAZA_PLANTERS.entries()) {
    const x = (planter.x0 + planter.x1) / 2;
    const z = (planter.z0 + planter.z1) / 2;
    box(scene, [3, .47, 3], [x, .235, z], '#898376', { roughness: .86 });
    box(scene, [2.8, .035, 2.8], [x, .476, z], '#55432f', { roughness: 1 });
    plantParkTree(scene, { x, z }, planterIndex + 2);
  }
  const shrubs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5, 2),
    material('#506746', { roughness: .95 }), PLAZA_BORDER_BEDS.length * 13);
  let shrubIndex = 0;
  for (const bed of PLAZA_BORDER_BEDS) {
    const x = (bed.x0 + bed.x1) / 2, z = (bed.z0 + bed.z1) / 2;
    const width = bed.x1 - bed.x0;
    box(scene, [width, .43, bed.z1 - bed.z0], [x, .215, z], '#8b8676', { roughness: .9 });
    box(scene, [width - .24, .03, .8], [x, .439, z + .25], '#534632', { roughness: 1 });
    for (let slat = 0; slat < 4; slat++) {
      box(scene, [2.55, .045, .085], [x, .462, z - .66 + slat * .096], '#9c7854', { roughness: .84 });
    }
    for (let index = 0; index < 13; index++) {
      pose.position.set(bed.x0 + .42 + index * .58, .58, z + .22 + .12 * (index % 3));
      pose.rotation.set(0, index * 1.97, 0);
      pose.scale.set(.9 + .14 * (index % 3), .64 + .13 * (index % 4), .81);
      pose.updateMatrix();
      shrubs.setMatrixAt(shrubIndex++, pose.matrix);
      shrubs.setColorAt(shrubIndex - 1, tint.setScalar(.66 + .07 * (index % 5)));
    }
  }
  shrubs.castShadow = shrubs.receiveShadow = true;
  scene.add(shrubs);
  const jetDirections = Array.from({ length: jetCount }, (_, index) => {
    const angle = index * 2 * Math.PI / jetCount;
    return { angle, x: Math.cos(angle), z: Math.sin(angle) };
  });
  pose.scale.set(.75, 1.65, .75);
  let lastUpdate = -Infinity;
  let rippleFrame = 0;
  function updateFountain(time, cameraPosition, reducedMotion) {
    spray.visible = !reducedMotion && Math.hypot(cameraPosition.x - fountainX, cameraPosition.z - fountainZ) < 35;
    const nextRippleFrame = spray.visible ? Math.floor(time / 75) % rippleFrameCount : 0;
    if (nextRippleFrame !== rippleFrame) {
      rippleFrame = nextRippleFrame;
      water.material.normalMap = waterNormalMaps[rippleFrame];
    }
    if (!spray.visible || time - lastUpdate < 32) return;
    lastUpdate = time;
    for (let jet = 0; jet < jetCount; jet++) {
      const { angle, x, z } = jetDirections[jet];
      for (let drop = 0; drop < dropsPerJet; drop++) {
        const age = ((time / 1000 + drop / dropsPerJet + jet * .043) % 1) * .88;
        const distance = .055 + 1.53 * age;
        pose.position.set(x * distance, 1.085 + 3.67 * age - 4.9 * age * age, z * distance);
        pose.rotation.set(0, angle, (age - .37) * 2);
        pose.updateMatrix();
        spray.setMatrixAt(jet * dropsPerJet + drop, pose.matrix);
      }
    }
    spray.instanceMatrix.needsUpdate = true;
  }
  return { updateFountain, waterNormalMaps };
}

export function createDistrictScene(canvas, { start16K = false, qualitySelect, status, workshopPowered = false } = {}) {
  const stage = createStage({ canvas, position: [0, 1.66, 0], target: [0, 1.4, 1], start16K, qualitySelect, status, matchViewport: true });
  const { camera, scene } = stage;
  const gl = stage.renderer.getContext();
  const native16K = start16K && gl.drawingBufferWidth === 15360 && gl.drawingBufferHeight === 8640;
  const depthOnly = native16K ? new THREE.MeshDepthMaterial({ colorWrite: false }) : null;
  const writesOpaqueDepth = surface =>
    (surface.isMeshStandardMaterial || surface.isMeshBasicMaterial) &&
    !surface.transparent && !surface.alphaTest && !surface.displacementMap &&
    surface.depthWrite && surface.depthTest && surface.side === THREE.FrontSide;
  function renderDusk() {
    const { renderer, scene } = stage;
    const hidden = [];
    scene.traverseVisible(object => {
      if (!object.material) return;
      const surface = object.material;
      const depthOccluder = object.isMesh && (Array.isArray(surface)
        ? surface.every(writesOpaqueDepth) : writesOpaqueDepth(surface));
      if (depthOccluder) return;
      hidden.push(object);
      object.visible = false;
    });
    const override = scene.overrideMaterial;
    const shadows = renderer.shadowMap.enabled;
    const clearDepth = renderer.autoClearDepth;
    const updateTransforms = scene.matrixWorldAutoUpdate;
    try {
      scene.overrideMaterial = depthOnly;
      renderer.shadowMap.enabled = false;
      stage.render();
    } finally {
      for (const object of hidden) object.visible = true;
      scene.overrideMaterial = override;
      renderer.shadowMap.enabled = shadows;
    }
    try {
      // Keep opaque depth for early fragment rejection in the lighting pass.
      renderer.autoClearDepth = false;
      // The depth pass updated world transforms for the entire scene.
      scene.matrixWorldAutoUpdate = false;
      stage.render();
    } finally {
      scene.matrixWorldAutoUpdate = updateTransforms;
      renderer.autoClearDepth = clearDepth;
    }
  }
  let pendingFrame;
  let driverViewportWidth;
  let driverViewportHeight;
  let cabWasDriving;
  const sunShadow = stage.light.shadow;
  let nextShadowUpdate = 0;
  if (native16K) sunShadow.autoUpdate = false;
  scene.add(camera);
  const { cab, updateInstruments, texture: speedometer, gripTexture, display: cabDisplay, wheelPivot, steeringColumn, driverSeatOffset } = makeShuttleCab(camera);
  const { crate, updateStraps, timberBox, instrumentCase, updateInstrumentCase,
    calibrationTag, calibrationLamps, sparesTrim, sparesWaybill, surveyCard } = makeCarriedCargo(camera);
  // The camera-centered sky covers every pixel left by opaque geometry.
  // Native 16K can skip clearing the color buffer and still clear depth.
  if (native16K) stage.renderer.autoClearColor = false;
  scene.background = native16K ? null : new THREE.Color('#91aebd');
  scene.fog = new THREE.Fog('#91aebd', 72, 200);
  const { sky, uniforms: skyColors } = districtSky(scene, stage.light);
  const asphalt = aggregateMap();
  const field = fieldTexture();
  const masonry = masonryTexture();
  const windowMap = windowTexture();
  const stationPaving = parkPavingMap();
  const glass = material('#416776', { map: windowMap, metalness: .37, roughness: .38 });
  const occupiedGlass = glass.clone();
  occupiedGlass.emissive.set('#ffb971');
  occupiedGlass.emissiveMap = windowMap;
  occupiedGlass.emissiveIntensity = 0;
  // Everything in this construction section is rigid except the named extractor.
  // Camera/cargo are already attached; beacons, traffic and people are built later.
  const staticWorldStart = scene.children.length;
  const ground = box(scene, [DISTRICT.halfWidth * 2, .35, DISTRICT.halfLength * 2],
    [0, -.185, 0], '#b4b9b7', { map: asphalt, roughness: .98 });
  ground.castShadow = false;
  ground.receiveShadow = true;
  // Opaque street geometry can reject hidden asphalt fragments before lighting.
  ground.renderOrder = .5;
  addDistrictHills(scene);
  addDistrictOutskirts(scene, field);
  const depotSign = addWestCorridor(scene, field);
  addOverlookMeadow(scene);
  const { updateFountain, waterNormalMaps } = addSouthPlaza(scene);
  const facilityLights = [];
  const warehouseApron = warehouseApronTexture();
  const entrances = [];
  let stationSign, warehouseSign, warehouseEntranceLight;
  DISTRICT.blocks.forEach((block, index) => {
    if (block.station) {
      stationSign = buildNorthStation(scene, block, masonry, windowMap, stationPaving, facilityLights);
      return;
    }
    if (block.warehouse) {
      const warehouse = buildWestWarehouse(scene, block, masonry, windowMap, warehouseApron, facilityLights);
      warehouseSign = warehouse.sign;
      warehouseEntranceLight = warehouse.entranceLight;
      return;
    }
    if (block.park) {
      addPark(scene, block);
      return;
    }
    const width = block.x1 - block.x0, length = block.z1 - block.z0;
    const pavement = box(scene, [width + 2, .11, length + 2],
      [(block.x0 + block.x1) / 2, .047, (block.z0 + block.z1) / 2], '#aaa69b', { roughness: .95 });
    pavement.receiveShadow = true;
    buildBlock(scene, block, index, masonry, glass, occupiedGlass, entrances);
  });
  const entranceTransom = addAvenueEntrances(scene, entrances);
  addRooftopEquipment(scene);
  const { testBenchDisplay, extractor } = addWorkshopBay(scene);
  const { x: arcadeX, z: arcadeZ } = ARCADE;
  const arcadePaving = parkPavingMap();
  arcadePaving.repeat.set(18, 4);
  box(scene, [ARCADE_PAVING.x1 - ARCADE_PAVING.x0, .08, ARCADE_PAVING.z1 - ARCADE_PAVING.z0], [arcadeX, -.015, arcadeZ], '#b8b6b0', { map: arcadePaving, roughness: .96 });
  const arcadeLights = [];
  const supportPositions = [-1, 1];
  const roofBeams = new THREE.InstancedMesh(new THREE.BoxGeometry(31.1, .28, .38),
    material('#535753', { metalness: .28 }), supportPositions.length);
  const roofPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(.19, 3.1, .22),
    material('#62625c', { metalness: .24 }), ARCADE_POSTS.length);
  const supportMatrix = new THREE.Matrix4();
  for (const [row, side] of supportPositions.entries()) {
    roofBeams.setMatrixAt(row, supportMatrix.makeTranslation(arcadeX, 3.1, arcadeZ + side * 3.4));

  }
  for (const [index, { x0, x1, z0, z1 }] of ARCADE_POSTS.entries()) {
    roofPosts.setMatrixAt(index, supportMatrix.makeTranslation((x0 + x1) / 2, 1.55, (z0 + z1) / 2));
  }
  roofBeams.castShadow = roofBeams.receiveShadow = true;
  roofPosts.castShadow = roofPosts.receiveShadow = true;
  scene.add(roofBeams, roofPosts);
  const timberMap = arcadeTimberMap();
  const slatGeometry = new THREE.BoxGeometry(.24, .18, 7.12);
  const { position: slatPositions, normal: slatNormals, uv: slatUVs } = slatGeometry.attributes;
  for (let index = 0; index < slatUVs.count; index++) {
    if (slatNormals.getZ(index)) continue;
    const across = slatNormals.getX(index) ? slatPositions.getY(index) / .18 : slatPositions.getX(index) / .24;
    slatUVs.setXY(index, across + .5, slatPositions.getZ(index) / 2);
  }
  const roofSlats = new THREE.InstancedMesh(slatGeometry, material('#8a806b', { map: timberMap, roughness: .88 }), 43);
  const roofSlat = new THREE.Matrix4();
  for (let index = 0; index < roofSlats.count; index++) {
    roofSlats.setMatrixAt(index, roofSlat.makeTranslation(-10.8 + index * .73, 3.18, arcadeZ));
  }
  roofSlats.castShadow = roofSlats.receiveShadow = true;
  scene.add(roofSlats);
  for (const x of [-7, 4.5, 16]) {
    box(scene, [.53, .15, .34], [x, 3.06, arcadeZ], '#444740', { metalness: .32 });
    const lens = box(scene, [.45, .052, .27], [x, 2.976, arcadeZ], '#d7c9aa', {
      emissive: '#ffd59b', emissiveIntensity: 0, roughness: .6
    });
    lens.castShadow = false;
    const light = new THREE.PointLight('#ffd59b', 32, 8.5, 2);
    light.position.set(x, 2.87, arcadeZ);
    light.visible = false;
    scene.add(light);
    arcadeLights.push({ light, lens: lens.material });
  }
  addAvenueMarkings(scene);
  addAvenueSidewalks(scene);
  addNorthStreetMarkings(scene);
  const crossingSigns = crossingSignMap();
  const signFace = new THREE.MeshStandardMaterial({ map: crossingSigns, roughness: .65 });
  const signGeometry = new THREE.PlaneGeometry(.65, .65);
  function crossingPost(postX, postZ) {
    cylinder(scene, .04, 2.58, [postX, 1.29, postZ], '#616e73', { metalness: .35 });
    for (const facing of [-1, 1]) {
      const sign = new THREE.Mesh(signGeometry, signFace);
      sign.position.set(postX, 2.15, postZ + facing * .05);
      sign.rotation.y = facing < 0 ? Math.PI : 0;
      scene.add(sign);
    }
  }
  crossingPost(NORTH_CROSSING.x + 1.85, NORTH_CROSSING.z0 - .85);
  crossingPost(NORTH_CROSSING.x - 1.85, NORTH_CROSSING.z1 + .55);
  const crossingBeacons = new Map();
  const streetlights = [...arcadeLights, ...facilityLights];
  const parkLampX = PARK_BEDS[1].x - 3.2, parkLampZ = PARK.z + .35;
  cylinder(scene, .047, 2.85, [parkLampX, 1.92, parkLampZ], '#37484a', { metalness: .4 });
  box(scene, [.51, .057, .075], [parkLampX - .23, 3.32, parkLampZ], '#37484a', { metalness: .4 });
  box(scene, [.32, .083, .24], [parkLampX - .47, 3.31, parkLampZ], '#37484a', { roughness: .73 });
  const parkLens = box(scene, [.25, .019, .17], [parkLampX - .47, 3.262, parkLampZ], '#d7c5a0',
    { emissive: '#ffe2b0', emissiveIntensity: 0, roughness: .47 });
  parkLens.castShadow = false;
  const parkLight = new THREE.SpotLight('#ffe3be', 54, 10, .77, .65, 2);
  parkLight.position.set(parkLampX - .47, 3.24, parkLampZ);
  parkLight.target.position.set(PARK.x, .6, PARK.z - 3);
  parkLight.visible = false;
  scene.add(parkLight, parkLight.target);
  streetlights.push({ light: parkLight, lens: parkLens.material });
  for (const x of CROSSINGS) {
    const lamps = [];
    crossingBeacons.set(x, lamps);
    for (const side of [-1, 1]) {
      streetlights.push(addCrossingStreetlight(scene, x, side));
      const postX = x + side * 1.85, postZ = side * 9.4;
      crossingPost(postX, postZ);
      box(scene, [.31, .16, .16], [postX, 2.58, postZ], '#272b2c', { roughness: .72 });
      const lens = box(scene, [.24, .092, .172], [postX, 2.58, postZ], '#96805a', {
        emissive: '#ff9c21', emissiveIntensity: 0, roughness: .44
      });
      lens.name = 'crossing-beacon';
      lamps.push(lens.material);
    }
  }
  const arcadeGlazing = arcadeStorefronts.map(front => storefrontWindowTexture(windowMap, front.windowLabels));
  const signs = [
    ...masonryStorefronts.map(({ blockIndex, direction, ...frontage }) => {
      const block = DISTRICT.blocks[blockIndex];
      const x = direction > 0 ? block.x1 + .07 : block.x0 - .07;
      return storefront(scene, { ...frontage, x, direction, glazing: windowMap, framedDoors: true });
    }),
    ...arcadeStorefronts.map((front, index) => storefront(scene, {
      ...front, scale: .76, glazing: windowMap, displayGlazing: arcadeGlazing[index], framedDoors: true
    }))
  ];
  const shelf = clinicInspectionShelf;
  box(scene, [CLINIC_INSPECTION_SHELF.x1 - CLINIC_INSPECTION_SHELF.x0, .075,
    CLINIC_INSPECTION_SHELF.z1 - CLINIC_INSPECTION_SHELF.z0], [shelf.x, shelf.y - .0375, shelf.z],
  '#6b8282', { metalness: .39, roughness: .62 });
  for (const z of [-.37, .37]) {
    box(scene, [.3, .3, .075], [shelf.x - .14, shelf.y - .20, shelf.z + z], '#495b5b', { metalness: .31 });
  }
  box(scene, [.10, .16, .30], [shelf.x - .22, 1.33, shelf.z + .31], '#354548', { roughness: .75 });
  const clinicInspectionLamps = ['#ffc167', '#8be8b6'].map((emissive, index) =>
    box(scene, [.018, .046, .065], [shelf.x - .16, 1.33, shelf.z + .23 + index * .14], '#333c3b', {
      emissive, emissiveIntensity: 0, roughness: .42
    }).material);
  const sensorX = PARK_BEDS[0].x + 3.45;
  const sensorZ = PARK.z;
  const parkSensorShelf = { x: sensorX + .08, y: 1.10, z: sensorZ + .23 };
  cylinder(scene, .24, .09, [sensorX, .56, sensorZ], '#7a8380', { roughness: .81 });
  cylinder(scene, .034, 1.52, [sensorX, 1.36, sensorZ], '#657776', { metalness: .48 });
  box(scene, [.30, .40, .29], [sensorX, 1.35, sensorZ], '#778a86', { roughness: .62 });
  box(scene, [.045, .28, .20], [sensorX + .15, 1.35, sensorZ], '#263b3b', { roughness: .48 });
  box(scene, [.48, .055, .47], [parkSensorShelf.x, parkSensorShelf.y - .0275, parkSensorShelf.z],
    '#687c79', { metalness: .36, roughness: .66 });
  box(scene, [.12, .25, .30], [sensorX, parkSensorShelf.y - .15, sensorZ + .1],
    '#4f6260', { metalness: .38, roughness: .68 });
  const parkSensorLamp = box(scene, [.012, .073, .14], [sensorX + .18, 1.4, sensorZ], '#354c48', {
    emissive: '#ffc167', emissiveIntensity: 0, roughness: .43
  }).material;
  for (let ring = 0; ring < 5; ring++) {
    cylinder(scene, .135, .023, [sensorX, 1.98 + ring * .038, sensorZ], '#e1dfd0', { roughness: .84 });
  }
  const panelHousing = box(scene, [.14, .72, .49], [62.21, 1.42, WORKSHOP.z - 2], '#414b4e');
  panelHousing.name = 'workshop-panel-housing';
  const panelLamp = box(scene, [.06, .11, .23], [62.31, 1.57, WORKSHOP.z - 2], '#3b5955', { emissive: '#8effbb' });
  const bayZ = (WORKSHOP_BAY.z0 + WORKSHOP_BAY.z1) / 2;
  box(scene, [.14, .58, .49], [62.19, 1.44, bayZ], '#414b4e');
  const bayLamp = box(scene, [.06, .09, .21], [62.29, 1.56, bayZ], '#3b5955', { emissive: '#8effbb' });
  const circuitLamps = ['#9fe8ff', '#ffc36a', '#a7ffcb', '#c9acff'].map((emissive, index) => {
    const lamp = box(scene, [.024, .049, .056], [62.271, 1.36, bayZ + (index - 1.5) * .087], '#4e5655', {
      emissive, emissiveIntensity: 0, roughness: .38
    });
    lamp.name = `workshop-circuit-lamp-${index}`;
    return lamp.material;
  });
  const exitLampX = WORKSHOP_BAY.x1 - .09;
  box(scene, [.14, .13, .68], [exitLampX, 2.96, bayZ], '#374342', { metalness: .36 });
  const exitLens = box(scene, [.031, .074, .55], [exitLampX + .074, 2.96, bayZ], '#69847b', {
    emissive: '#a3ffe0', emissiveIntensity: 0, roughness: .48
  });
  const setWorkshopCircuits = mask => {
    for (const [index, lamp] of circuitLamps.entries()) lamp.emissiveIntensity = mask & (1 << index) ? 1.35 : 0;
    exitLens.material.emissiveIntensity = mask & 1 ? 1.2 : 0;
    testBenchDisplay.emissiveIntensity = mask & (1 << 2) ? .9 : 0;
  };
  const workLamp = box(scene, [.17, .12, 1.4], [62.27, 2.95, WORKSHOP.z], '#6b7167', { emissive: '#fff2ba' });
  const workshopLight = new THREE.SpotLight('#ffdfa9', 31, 5.8, .62, .7, 2);
  workshopLight.position.set(62.46, 2.88, WORKSHOP.z);
  workshopLight.target.position.set(63.45, .17, WORKSHOP.z);
  workshopLight.visible = false;
  scene.add(workshopLight, workshopLight.target);
  const bayStatusCanvas = document.createElement('canvas');
  bayStatusCanvas.width = 384;
  bayStatusCanvas.height = 96;
  const bayStatusInk = bayStatusCanvas.getContext('2d');
  const bayStatusMap = new THREE.CanvasTexture(bayStatusCanvas);
  bayStatusMap.colorSpace = THREE.SRGBColorSpace;
  const bayStatusSign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .355), new THREE.MeshBasicMaterial({ map: bayStatusMap }));
  bayStatusSign.position.set(62.34, 2.13, WORKSHOP.z - 2);
  bayStatusSign.rotation.y = Math.PI / 2;
  scene.add(bayStatusSign);
  let shownWorkshopPower;
  const setWorkshopPower = powered => {
    panelLamp.material.emissiveIntensity = powered ? 1.25 : 0;
    bayLamp.material.emissiveIntensity = panelLamp.material.emissiveIntensity;
    workLamp.material.emissiveIntensity = powered ? 1.1 : 0;
    if (powered === shownWorkshopPower) return;
    shownWorkshopPower = powered;
    bayStatusInk.fillStyle = '#243238';
    bayStatusInk.fillRect(0, 0, 384, 96);
    bayStatusInk.strokeStyle = '#788b8b';
    bayStatusInk.lineWidth = 4;
    bayStatusInk.strokeRect(3, 3, 378, 90);
    bayStatusInk.fillStyle = powered ? '#b6f1ce' : '#f2c589';
    bayStatusInk.font = '700 42px system-ui';
    bayStatusInk.textAlign = 'center';
    bayStatusInk.textBaseline = 'middle';
    bayStatusInk.fillText(powered ? 'BAY READY' : 'BAY OFFLINE', 192, 50);
    bayStatusMap.needsUpdate = true;
  };
  setWorkshopPower(workshopPowered);
  for (const landmark of LANDMARKS) signs.push(addLandmarkSign(scene, landmark));
  signs.push(addLandmarkSign(scene, ARCADE, true));
  signs.push(stationSign, warehouseSign);
  signs.push(addShuttleSigns(scene));
  let staticShadowBatches;
  if (!native16K) {
    const staticRoots = scene.children.slice(staticWorldStart);
    staticShadowBatches = makeStaticShadowBatches(scene, staticRoots, { excludeRoots: [extractor] });
    staticShadowBatches.setEnabled(true);
  }
  const beacon = makeBeacon(scene, DEPOT, '#ffe7a0');
  const waypointPin = new THREE.Mesh(new THREE.OctahedronGeometry(.42),
    new THREE.MeshBasicMaterial({ color: '#ffe7a0' }));
  const checkpointGeometry = new THREE.RingGeometry(.976, 1, 80).rotateX(-Math.PI / 2);
  const checkpointRing = new THREE.Mesh(checkpointGeometry, new THREE.MeshBasicMaterial({ color: '#99e8ed' }));
  checkpointRing.visible = false;
  scene.add(waypointPin, checkpointRing);
  let lastCheckpoint;
  let walkingCue;
  const cars = ['#8b333d', '#344a6d', '#b6b8af', '#456658', '#66645b'].map(color => avenueCar(scene, color));
  const shuttle = avenueCar(scene, '#4c4676', true);
  for (const side of [-1, 1]) {
    const mudFlap = box(shuttle.group, [.036, .21, .24], [-1.625, .235, side * .806],
      '#242529', { roughness: .98 });
    mudFlap.rotation.z = -.09;
    box(shuttle.group, [.048, .042, .25], [-1.62, .347, side * .806],
      '#53575b', { metalness: .42, roughness: .7 });
  }
  box(shuttle.group, [.042, .055, .53], [-2.026, 1.865, 0], '#263039', { roughness: .62 });
  const highBrakeLamp = box(shuttle.group, [.018, .029, .48], [-2.052, 1.865, 0],
    '#76212c', { emissive: '#ff2838', emissiveIntensity: 0, roughness: .32 });
  highBrakeLamp.castShadow = false;
  const shuttleIndicators = [-1, 1].map(side => {
    const rear = box(shuttle.group, [.049, .071, .16], [-CAR.halfLength - .02, .71, side * .73],
      '#a25b28', { emissive: '#ff9b37', emissiveIntensity: 0, roughness: .35 });
    rear.castShadow = false;
    const front = new THREE.Mesh(rear.geometry, rear.material);
    front.position.set(CAR.halfLength + .004, .73, side * .59);
    front.receiveShadow = true;
    shuttle.group.add(front);
    return rear.material;
  });
  const reverseLamps = [-1, 1].map(side => {
    const lens = box(shuttle.group, [.045, .052, .125], [-CAR.halfLength - .02, .61, side * .47],
      '#b1b8ae', { emissive: '#e6f3ff', emissiveIntensity: 0, roughness: .32 });
    lens.castShadow = false;
    return lens.material;
  });
  shuttle.group.visible = false;
  const shuttleLights = new THREE.Group();
  const reverseGlowCanvas = document.createElement('canvas');
  reverseGlowCanvas.width = reverseGlowCanvas.height = 64;
  const reverseInk = reverseGlowCanvas.getContext('2d');
  const reverseGradient = reverseInk.createRadialGradient(32, 32, 0, 32, 32, 32);
  reverseGradient.addColorStop(0, 'rgba(211, 229, 255, .34)');
  reverseGradient.addColorStop(.48, 'rgba(211, 229, 255, .17)');
  reverseGradient.addColorStop(1, 'rgba(211, 229, 255, 0)');
  reverseInk.fillStyle = reverseGradient;
  reverseInk.fillRect(0, 0, 64, 64);
  const reverseGlowMap = new THREE.CanvasTexture(reverseGlowCanvas);
  reverseGlowMap.colorSpace = THREE.SRGBColorSpace;
  const reverseGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: reverseGlowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  reverseGlow.position.set(-CAR.halfLength - 1.45, .035, 0);
  reverseGlow.visible = false;
  shuttleLights.add(shuttle.headlight, shuttle.headlight.target, reverseGlow);
  scene.add(shuttleLights);
  const walkers = makePedestrians(scene);
  const player = walkers.pop();
  player.root.name = 'district-player';
  player.root.visible = false;
  let playerTravel = 0;
  let playerYaw = 0;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const ambient = scene.children.find(object => object.isHemisphereLight);
  const sun = scene.children.find(object => object.isDirectionalLight);
  let dusk = false;
  let currentRun, currentYaw, currentPitch, lastDrawnRun;
  let clearanceX, clearanceZ, clearanceYaw, clearanceLimit, cameraClearance;
  function followClearance(x, z, yaw, limit) {
    // The camera sweep only tests static district geometry.
    if (x !== clearanceX || z !== clearanceZ || yaw !== clearanceYaw || limit !== clearanceLimit) {
      clearanceX = x;
      clearanceZ = z;
      clearanceYaw = yaw;
      clearanceLimit = limit;
      cameraClearance = districtFollowDistance(x, z, yaw, limit);
    }
    return cameraClearance;
  }
  let cargoX, cargoZ, cargoStride = 0, cargoSway = 0;
  let lastPoseTime;
  const lightFrustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const lightRange = new THREE.Sphere();
  const lightAim = new THREE.Vector3();
  const localLights = [...streetlights.map(({ light }) => light), ...cars.map(({ headlight }) => headlight),
    shuttle.headlight, workshopLight].filter(light => light !== warehouseEntranceLight);
  const hasVisiblePointLights = { value: true };
  const pointLightMask = { value: 0xffffffff };
  const spotLightMask = { value: 0xffffffff };
  const orderedPoints = [], orderedSpots = [];
  if (native16K) {
    scene.traverse(light => {
      if (light.isPointLight) orderedPoints.push(light);
      else if (light.isSpotLight) orderedSpots.push(light);
    });
    // Light parenting and priority are fixed for this scene. Match Three's
    // order: shadow casters, projected maps, then scene traversal order.
    const priority = light => Number(light.castShadow) * 2 + Number(Boolean(light.map));
    orderedPoints.sort((a, b) => priority(b) - priority(a));
    orderedSpots.sort((a, b) => priority(b) - priority(a));
  }
  function visibleLightMask(lights) {
    if (lights.length > 32) return 0xffffffff;
    let mask = 0, slot = 0;
    for (const light of lights) {
      if (!light.layers.test(camera.layers)) continue;
      let ancestor = light;
      while (ancestor?.visible) ancestor = ancestor.parent;
      if (ancestor) continue;
      if (light.intensity > 0) mask |= 1 << slot;
      slot++;
    }
    return mask >>> 0;
  }
  function updateLocalLightMasks() {
    pointLightMask.value = visibleLightMask(orderedPoints);
    spotLightMask.value = visibleLightMask(orderedSpots);
  }
  let duskPreparationDeadline;
  let warehouseLayoutWarmed = false;
  const preparingLighting = () => dusk && performance.now() < (duskPreparationDeadline ?? 0);
  function warmAlternateWarehouseLayout() {
    const { renderer } = stage;
    const scissor = renderer.getScissor(new THREE.Vector4());
    const scissorTest = renderer.getScissorTest();
    const shadowUpdate = sunShadow.needsUpdate;
    const warehouseVisible = warehouseEntranceLight.visible;
    try {
      warehouseEntranceLight.visible = !warehouseVisible;
      sunShadow.needsUpdate = false;
      renderer.setScissor(0, 0, 0, 0);
      renderer.setScissorTest(true);
      // Submit the alternate programs without writing into the visible buffer.
      stage.render();
      warehouseLayoutWarmed = true;
    } finally {
      renderer.setScissor(scissor);
      renderer.setScissorTest(scissorTest);
      sunShadow.needsUpdate = shadowUpdate;
      warehouseEntranceLight.visible = warehouseVisible;
    }
  }
  function updateLightVisibility(light) {
    light.getWorldPosition(lightRange.center);
    lightRange.radius = light.distance;
    light.visible = lightFrustum.intersectsSphere(lightRange);
    if (light.visible && light.isSpotLight && light.angle < Math.PI / 3 && light.distance > 0) {
      // This sphere contains both the apex and the full range-limited cone.
      light.target.getWorldPosition(lightAim).sub(lightRange.center);
      if (lightAim.lengthSq() > 0) {
        lightRange.radius = light.distance / (2 * Math.cos(light.angle));
        lightRange.center.addScaledVector(lightAim.normalize(), lightRange.radius);
        light.visible = lightFrustum.intersectsSphere(lightRange);
      }
    }
  }
  function setLighting(mode) {
    nextShadowUpdate = 0;
    dusk = mode === 'dusk';
    occupiedGlass.emissiveIntensity = dusk ? 1.2 : 0;
    entranceTransom.emissiveIntensity = dusk ? .95 : 0;
    scene.fog.color.set(dusk ? '#554e6e' : '#91aebd');
    scene.background?.copy(scene.fog.color);
    ambient.color.set(dusk ? '#adc5ec' : '#d9eeff');
    ambient.intensity = dusk ? .95 : 2.3;
    sun.color.set(dusk ? '#ffc09b' : '#fff4df');
    sun.intensity = dusk ? 1.15 : 3.2;
    sun.position.set(...(dusk ? [-27, 13, 20] : [-14, 32, 16]));
    skyColors.zenith.value.set(dusk ? '#272b57' : '#447caf');
    skyColors.glow.value.set(dusk ? '#e49c78' : '#ffdfad');
    skyColors.lightDirection.value.copy(sun.position).normalize();
    for (const { headlamp, headlight } of cars) {
      headlamp.emissiveIntensity = dusk ? 2.2 : 0;
      headlight.visible = dusk;
    }
    for (const { light, lens } of streetlights) {
      light.visible = dusk;
      lens.emissiveIntensity = dusk ? 1.7 : 0;
    }
    if (currentRun) draw(currentRun, currentYaw, currentPitch);
  }
  function draw(run, yaw, pitch = 0, speed = 0) {
    currentRun = run;
    currentYaw = yaw;
    currentPitch = pitch;
    // Keep simulation frames running when the native buffer is GPU-bound.
    if (pendingFrame) {
      if (gl.clientWaitSync(pendingFrame, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(pendingFrame);
      pendingFrame = undefined;
    }
    const inspecting = Boolean(run.inspection);
    const clinicStop = run.route.stops.indexOf(CLINIC);
    const usesClinicInspection = run.mission !== 'roam' && Boolean(run.route.inspections[clinicStop]);
    clinicInspectionLamps[0].emissiveIntensity = usesClinicInspection && inspecting && run.stop === clinicStop ? 1.5 : 0;
    clinicInspectionLamps[1].emissiveIntensity = usesClinicInspection && run.stop > clinicStop ? 1.5 : 0;
    const parkInspection = run.route.stops[run.stop] === PARK && Boolean(run.route.inspections[run.stop]);
    const parkPassed = parkInspection && run.mission === 'delivered';
    parkSensorLamp.emissive.setHex(parkPassed ? 0x8be8b6 : 0xffc167);
    parkSensorLamp.emissiveIntensity = parkInspection && (inspecting || parkPassed) ? 1.5 : 0;
    const servicing = Boolean(run.workshopServicing);
    workshopLight.visible = dusk && panelLamp.material.emissiveIntensity > 0;
    const carrying = run.mission === 'deliver' && !run.riding && !inspecting && !servicing;
    const sameRun = run === lastDrawnRun;
    const poseTime = performance.now();
    const poseElapsed = sameRun ? Math.min(.25, (poseTime - lastPoseTime) / 1000) : undefined;
    if (circuitLamps[1].emissiveIntensity && !reducedMotion.matches) {
      extractor.rotation.x = (extractor.rotation.x + 7 * (poseElapsed ?? 0)) % (Math.PI * 2);
    }
    lastPoseTime = poseTime;
    const movement = sameRun ? Math.hypot(run.x - cargoX, run.z - cargoZ) : 0;
    const cargoTravel = crate.parent === camera && crate.visible && carrying ? movement : 0;
    const follow = !run.riding && run.thirdPerson ? followClearance(run.x, run.z, yaw) : 0;
    if (!player.root.visible || !sameRun) playerYaw = yaw;
    player.root.visible = follow > .8;
    if (player.root.visible) {
      playerTravel = (playerTravel + movement) % (2 * Math.PI / 5.4);
      if (movement > .001) {
        const direction = Math.atan2(run.x - cargoX, run.z - cargoZ);
        const difference = direction - playerYaw;
        const shortestTurn = Math.atan2(Math.sin(difference), Math.cos(difference));
        playerYaw += shortestTurn * (reducedMotion.matches ? 1 : 1 - Math.exp(-8 * movement));
      }
      player.pose({
        x: run.x, z: run.z, yaw: playerYaw, distance: playerTravel,
        walking: movement > .001, speed, carrying
      }, reducedMotion.matches, poseElapsed);
    }
    lastDrawnRun = run;
    const crossings = [run, ...run.pedestrians].map(activeCrossing);
    for (const [x, lamps] of crossingBeacons) {
      for (const lamp of lamps) lamp.emissiveIntensity = crossings.includes(x) ? 1.6 : 0;
    }
    const overhead = run.riding && run.overhead;
    const chase = run.driving && run.chase;
    const exterior = overhead || chase;
    const parked = !run.riding && run.mission === 'roam' ? run.parkedShuttle : undefined;
    shuttle.headlight.visible = dusk && Boolean(run.riding);
    if (shuttle.headlight.visible) {
      shuttleLights.position.set(run.x, districtWalkingHeight(run.x, run.z), run.z);
      shuttleLights.rotation.y = yaw - Math.PI / 2;
    }
    cab.visible = Boolean(run.riding && !exterior);
    shuttle.group.visible = Boolean(exterior || parked);
    const steeringAngle = exterior ? -(run.shuttleSteering ?? 0) * .38 : 0;
    for (const frontWheel of shuttle.frontSteering) frontWheel.rotation.y = steeringAngle;
    const reversing = run.driving && run.shuttleSpeed < -.12;
    highBrakeLamp.material.emissiveIntensity = exterior && run.shuttleBraking ? 2.2 : 0;
    reverseGlow.visible = dusk && reversing;
    for (const lamp of reverseLamps) lamp.emissiveIntensity = reversing ? 1.8 : 0;
    if (exterior) {
      const roll = Math.sign(run.shuttleSpeed) * movement / CAR.wheelRadius;
      for (const wheel of shuttle.wheels) wheel.rotation.z = (wheel.rotation.z - roll) % (2 * Math.PI);
      shuttle.group.position.set(run.x, districtWalkingHeight(run.x, run.z), run.z);
      shuttle.group.rotation.y = yaw - Math.PI / 2;
      shuttle.headlamp.emissiveIntensity = dusk ? 2.2 : 0;
      shuttle.tailLamp.emissiveIntensity = run.shuttleBraking ? 1.8 : dusk ? .45 : .05;
    } else if (parked) {
      shuttle.group.position.set(parked.x, districtWalkingHeight(parked.x, parked.z), parked.z);
      shuttle.group.rotation.y = parked.yaw - Math.PI / 2;
      shuttle.headlamp.emissiveIntensity = 0;
      shuttle.tailLamp.emissiveIntensity = .05;
    }
    const signal = run.riding && !run.driving &&
      (reducedMotion.matches || poseTime % 900 < 460) ? run.shuttleTurn ?? 0 : 0;
    if (cab.visible) {
      const driving = Boolean(run.driving);
      const width = driving ? canvas.clientWidth : 0;
      const height = driving ? canvas.clientHeight : 0;
      if (driving !== cabWasDriving || width !== driverViewportWidth || height !== driverViewportHeight) {
        cabWasDriving = driving;
        driverViewportWidth = width;
        driverViewportHeight = height;
        const narrow = driving && width < height;
        const shortLandscape = driving && height <= 300 && width / height >= 2;
        cab.position.x = driving ? -driverSeatOffset : 0;
        cabDisplay.position.x = narrow ? .16 : shortLandscape ? -.22 : -.14;
        cabDisplay.position.y = narrow ? -.355 : shortLandscape ? -.36 : -.385;
        cabDisplay.scale.setScalar(narrow ? .73 : 1);
        const wheelLift = Math.min(.08, Math.max(0, (540 - height) * .08 / 220));
        wheelPivot.position.y = driving ? -.225 + wheelLift : -.42;
        wheelPivot.position.z = driving ? -.91 : -.68;
        steeringColumn.visible = driving;
        if (driving) {
          const columnRise = wheelPivot.position.y + .51;
          steeringColumn.position.y = (wheelPivot.position.y - .51) / 2;
          steeringColumn.scale.y = Math.hypot(columnRise, .13) / .31;
          steeringColumn.rotation.x = Math.atan2(.13, columnRise);
        }
      }
      updateInstruments(run.shuttleSpeed, signal, run.driving && run.shuttleBraking);
      wheelPivot.rotation.z = run.shuttleSteering ?? 0;
    }
    shuttleIndicators[0].emissiveIntensity = signal > 0 ? 2.1 : 0;
    shuttleIndicators[1].emissiveIntensity = signal < 0 ? 2.1 : 0;
    const placed = run.mission === 'collect' || run.mission === 'delivered' || inspecting || servicing;
    crate.visible = carrying || placed;
    const cargoParent = placed ? scene : player.root.visible && carrying ? player.root : camera;
    if (crate.parent !== cargoParent) {
      cargoParent.add(crate);
      crate.traverse(object => { object.castShadow = placed; });
    }
    cargoX = run.x;
    cargoZ = run.z;
    if (crate.visible) {
      updateInstrumentCase(run.route);
      timberBox.visible = !instrumentCase.visible;
      sparesTrim.visible = run.route.packingCargo === 'spares';
      calibrationTag.visible = instrumentCase.visible && Boolean(run.route.workshopService);
      if (calibrationTag.visible) {
        const calibrated = run.servicePanel?.step === 2;
        calibrationLamps[0].emissiveIntensity = calibrated ? 0 : 1.4;
        calibrationLamps[1].emissiveIntensity = calibrated ? 1.4 : 0;
      }
      if (timberBox.visible) updateStraps(run.route, run.cargoStress);
    }
    if (carrying) {
      if (reducedMotion.matches) {
        cargoStride = cargoSway = 0;
      } else {
        cargoStride = (cargoStride + cargoTravel * Math.PI * 2 / 1.3) % (Math.PI * 2);
        cargoSway += ((cargoTravel > .001 ? 1 : 0) - cargoSway) * .28;
      }
      const sway = cargoSway * (run.route.fragile ? .45 : 1);
      if (player.root.visible) {
        crate.position.set(0, .94, .49);
        crate.rotation.z = 0;
      } else {
        crate.position.set(.22, -.40 + Math.sin(cargoStride * 2) * .012 * sway, -.84);
        crate.rotation.z = Math.sin(cargoStride) * .022 * sway;
      }
    } else {
      cargoStride = cargoSway = 0;
      if (placed) {
        const bench = WORKSHOP_BAY_SOLIDS[2];
        const surveyBench = OVERLOOK_SURVEY_BENCH;
        const target = districtTarget(run);
        const stop = servicing ? { x: (bench.x0 + bench.x1) / 2, y: .904, z: (bench.z0 + bench.z1) / 2 - .65 }
          : inspecting && target === STATION ? inspectionShelf
          : inspecting && target === CLINIC ? clinicInspectionShelf
          : parkInspection && (inspecting || parkPassed) ? parkSensorShelf
          : run.mission === 'delivered' && target === SOUTH_OVERLOOK
            ? { x: surveyBench.x1 - .5, y: .995, z: (surveyBench.z0 + surveyBench.z1) / 2 }
            : target;
        crate.position.set(stop.x, (stop.y ?? districtWalkingHeight(stop.x, stop.z)) + .126, stop.z);
        crate.rotation.z = 0;
      }
    }
    const waypoint = run.driving ? districtDrivingTarget(run) : run.mission === 'roam' && !run.riding ? run.waypoint : undefined;
    const checkpoint = run.driving && waypoint?.radius ? waypoint : undefined;
    checkpointRing.visible = Boolean(checkpoint);
    if (checkpoint && checkpoint !== lastCheckpoint) {
      const { x, z, radius } = checkpoint;
      const finalStop = run.drivingTrial?.route?.stops.at(-1);
      checkpointRing.material.color.set(checkpoint === finalStop ? '#ffd086' : '#99e8ed');
      const positions = checkpointGeometry.getAttribute('position');
      for (let vertex = 0; vertex < positions.count; vertex++) {
        const ground = districtWalkingHeight(x + positions.getX(vertex) * radius, z + positions.getZ(vertex) * radius);
        positions.setY(vertex, ground + .035);
      }
      positions.needsUpdate = true;
      checkpointGeometry.computeBoundingSphere();
      checkpointRing.position.set(x, 0, z);
      checkpointRing.scale.set(radius, 1, radius);
      lastCheckpoint = checkpoint;
    }
    const target = districtTarget(run) ?? waypoint;
    if (target) beacon.position.set(target.x, districtWalkingHeight(target.x, target.z) + .025, target.z);
    beacon.visible = !checkpoint && (Boolean(waypoint) || run.mission === 'collect' || run.mission === 'deliver');
    const pinTarget = !run.riding && beacon.visible && walkingCue ? walkingCue : waypoint;
    waypointPin.visible = Boolean(pinTarget);
    if (pinTarget) {
      const height = districtWalkingHeight(pinTarget.x, pinTarget.z) + (pinTarget === walkingCue ? 1.05 : 2.1);
      waypointPin.position.set(pinTarget.x, height, pinTarget.z);
    }
    run.traffic.forEach((car, index) => {
      const { group, tailLamp, wheels } = cars[index];
      group.position.set(car.x, 0, car.z);
      group.rotation.y = car.direction === 1 ? 0 : Math.PI;
      tailLamp.emissiveIntensity = car.braking ? 1.8 : dusk ? .45 : .05;
      for (const wheel of wheels) wheel.rotation.z = car.wheelAngle;
    });
    run.pedestrians.forEach((person, index) => walkers[index].pose(person, reducedMotion.matches, poseElapsed, run.riding ? undefined : run));
    const groundHeight = run.riding ? 0 : districtWalkingHeight(run.x, run.z);
    const reverseLead = overhead && run.driving ? Math.min(5, Math.max(0, -run.shuttleSpeed) * 1.7) : 0;
    if (overhead) camera.position.set(run.x - (5 + reverseLead) * Math.sin(yaw), 16, run.z - (5 + reverseLead) * Math.cos(yaw));
    else if (chase) {
      const bearing = yaw + .24;
      const clearance = followClearance(run.x, run.z, bearing, 6);
      camera.position.set(run.x - clearance * Math.sin(bearing), 4.1, run.z - clearance * Math.cos(bearing));
    }
    else if (player.root.visible) camera.position.set(run.x - follow * Math.sin(yaw), groundHeight + 2.45, run.z - follow * Math.cos(yaw));
    else camera.position.set(run.x, groundHeight + (run.riding ? 1.91 : 1.66), run.z);
    const driverOffset = cab.visible && run.driving ? driverSeatOffset : 0;
    const eyeX = -driverOffset * Math.cos(yaw), eyeZ = driverOffset * Math.sin(yaw);
    camera.position.x += eyeX;
    camera.position.z += eyeZ;
    if (pinTarget) {
      const scale = pinTarget === walkingCue ? Math.min(1, camera.position.distanceTo(waypointPin.position) * .2) : 1;
      waypointPin.scale.setScalar(scale);
    }
    updateFountain(performance.now(), camera.position, reducedMotion.matches);
    sky.position.copy(camera.position);
    const lookHeight = run.riding ? -.08 : Math.tan(pitch) - .08;
    const focusHeight = exterior ? .7 : player.root.visible ? groundHeight + 1.35 + lookHeight : camera.position.y + lookHeight;
    camera.lookAt(run.x + eyeX + (1 - reverseLead) * Math.sin(yaw), focusHeight,
      run.z + eyeZ + (1 - reverseLead) * Math.cos(yaw));
    // Native 16K benefits from rejecting lights before shading. At ordinary
    // resolutions a stable light count avoids rebuilding shaders during travel.
    if (dusk && native16K) {
      camera.updateMatrixWorld();
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      lightFrustum.setFromProjectionMatrix(viewProjection);
      for (const { light } of streetlights) updateLightVisibility(light);
      for (const { headlight } of cars) updateLightVisibility(headlight);
      if (shuttle.headlight.visible) updateLightVisibility(shuttle.headlight);
      if (workshopLight.visible) updateLightVisibility(workshopLight);
    }
    if (native16K) {
      const now = performance.now();
      if (now >= nextShadowUpdate) {
        sunShadow.needsUpdate = true;
        nextShadowUpdate = now + 80;
      }
    }
    if (dusk && native16K) {
      // Keep shared light slots stable. The isolated warehouse lamp has two layouts.
      hasVisiblePointLights.value = warehouseEntranceLight.visible ||
        localLights.some(light => light.isPointLight && light.visible);
      const muted = [];
      for (const light of localLights) {
        if (light.visible) continue;
        muted.push([light, light.intensity]);
        light.intensity = 0;
        light.visible = true;
      }
      try {
        if (duskPreparationDeadline === undefined) {
          // Continue with normal rendering if the driver never reports readiness.
          duskPreparationDeadline = performance.now() + 3000;
          try {
            const warehouseVisible = warehouseEntranceLight.visible;
            try {
              warehouseEntranceLight.visible = !warehouseVisible;
              stage.renderer.compile(scene, camera);
            } finally {
              warehouseEntranceLight.visible = warehouseVisible;
            }
            stage.renderer.compileAsync(scene, camera).catch(() => {}).finally(() => {
              duskPreparationDeadline = 0;
            });
          } catch {
            duskPreparationDeadline = 0;
          }
        }
        if (preparingLighting()) return false;
        if (!warehouseLayoutWarmed) warmAlternateWarehouseLayout();
        updateLocalLightMasks();
        renderDusk();
      } finally {
        for (const [light, intensity] of muted) {
          light.visible = false;
          light.intensity = intensity;
        }
      }
    } else {
      hasVisiblePointLights.value = true;
      pointLightMask.value = spotLightMask.value = 0xffffffff;
      stage.render();
    }
    if (native16K) {
      pendingFrame = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
    return true;
  }
  if (native16K) {
    // Standard materials receive no direct light when the normal faces away.
    let directLightIndex = 0;
    let localLightFragment = THREE.ShaderChunk.lights_fragment_begin;
    for (const kind of ['Point', 'Spot']) {
      const light = `${kind.toLowerCase()}Light`;
      const evaluate = `get${kind}LightInfo( ${light}, geometryPosition, directLight );`;
      const active = `( district${kind}Mask & ( 1u << uint( UNROLLED_LOOP_INDEX & 31 ) ) ) != 0u`;
      localLightFragment = localLightFragment.replace(evaluate,
        `{
          vec3 lightDelta = ${light}.position - geometryPosition;
          if ( ${active}
            && ( ${light}.distance <= 0.0 || dot( lightDelta, lightDelta ) < ${light}.distance * ${light}.distance )
            && dot( geometryNormal, lightDelta ) > 0.0 ) {
            ${evaluate}
          } else {
            directLight.visible = false;
            directLight.color = vec3( 0.0 );
          }
        }`);
    }
    localLightFragment = localLightFragment.replaceAll(
      'RE_Direct( directLight, geometryPosition',
      call => directLightIndex++ < 2
        ? `if ( directLight.visible ) ${call}`
        : call
    );
    localLightFragment = localLightFragment.replace(
      /(getDirectionalLightInfo\( directionalLight, directLight \);)([\s\S]*?RE_Direct\([^;]*;)/,
      (_, setup, directPass) => `${setup}
        if ( dot( geometryNormal, directLight.direction ) > 0.0 ) {${directPass}
        }`
    );
    localLightFragment = localLightFragment.replace(
      /(#if \( NUM_POINT_LIGHTS > 0 \) && defined\( RE_Direct \))([\s\S]*?#pragma unroll_loop_end)/,
      (_, start, loop) => `${start}
        if ( districtHasPointLights ) {${loop}
        }`
    );
    function compileLocalLights(shader) {
      shader.uniforms.districtHasPointLights = hasVisiblePointLights;
      shader.uniforms.districtPointMask = pointLightMask;
      shader.uniforms.districtSpotMask = spotLightMask;
      shader.fragmentShader = 'uniform bool districtHasPointLights;\nuniform highp uint districtPointMask;\nuniform highp uint districtSpotMask;\n' +
        shader.fragmentShader.replace('#include <lights_fragment_begin>', localLightFragment);
    }
    scene.traverse(({ material }) => {
      for (const surface of Array.isArray(material) ? material : [material]) {
        if (surface?.isMeshStandardMaterial) surface.onBeforeCompile = compileLocalLights;
      }
    });
  }
  function fitDistrictCamera() {
    fitStudioCamera(camera, canvas, { verticalFov: 61, minimumAspect: .85 });
  }
  fitDistrictCamera();
  qualitySelect?.addEventListener('change', fitDistrictCamera);
  const resize = new ResizeObserver(() => {
    fitDistrictCamera();
    if (currentRun) draw(currentRun, currentYaw, currentPitch);
  });
  resize.observe(canvas);
  return { draw, setLighting, setWorkshopPower, setWorkshopCircuits, get preparingLighting() { return preparingLighting(); },
    setWalkingCue(cue) { walkingCue = cue; }, dispose() {
    resize.disconnect();
    qualitySelect?.removeEventListener('change', fitDistrictCamera);
    if (pendingFrame && !gl.isContextLost()) gl.deleteSync(pendingFrame);
    staticShadowBatches?.dispose();
    stage.dispose();
    asphalt.dispose();
    arcadePaving.dispose();
    timberMap.dispose();
    field.dispose();
    depotSign.dispose();
    masonry.dispose();
    windowMap.dispose();
    stationPaving.dispose();
    waterNormalMaps.forEach(texture => texture.dispose());
    warehouseApron.dispose();
    sparesWaybill.dispose();
    surveyCard.dispose();
    depthOnly?.dispose();
    arcadeGlazing.forEach(texture => texture.dispose());
    crossingSigns.dispose();
    speedometer.dispose();
    gripTexture.dispose();
    bayStatusMap.dispose();
    reverseGlowMap.dispose();
    for (const sign of signs) sign.dispose();
  } };
}
