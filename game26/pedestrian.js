import { THREE, material } from '../shared/three-stage.js';
import sourceHead from './character-head.json' with { type: 'json' };
import { districtWalkingHeight } from './engine.js';

function makeFabricWeave() {
  const size = 64, yarnWidth = 8;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warpOnTop = (Math.floor(x / yarnWidth) + Math.floor(y / yarnWidth)) % 2 === 0;
      const acrossYarn = (warpOnTop ? x : y) % yarnWidth;
      const alongYarn = (warpOnTop ? y : x) % yarnWidth;
      const crown = Math.sin((acrossYarn + .5) / yarnWidth * Math.PI);
      const shade = Math.round(223 + crown * 23 + 3 * Math.cos(alongYarn * Math.PI / 4));
      const index = (y * size + x) * 4;
      pixels.set([shade, shade, shade, 255], index);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(16, 12);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const fabricWeave = makeFabricWeave();

function closeHeadBase(source) {
  const positions = source.positions.slice(), indices = source.indices.slice();
  const boundary = new Map();
  for (let index = 0; index < indices.length; index += 3) {
    for (let edge = 0; edge < 3; edge++) {
      const a = indices[index + edge], b = indices[index + (edge + 1) % 3];
      const key = a < b ? a + ',' + b : b + ',' + a;
      if (boundary.has(key)) boundary.delete(key);
      else boundary.set(key, [a, b]);
    }
  }
  const next = new Map(boundary.values());
  while (next.size) {
    const start = next.keys().next().value;
    const loop = [];
    let vertex = start;
    while (next.has(vertex)) {
      loop.push(vertex);
      const following = next.get(vertex);
      next.delete(vertex);
      vertex = following;
    }
    // The source head was cropped at the neck. Keep other openings intact.
    if (vertex !== start || loop.length < 3 || loop.some(index => positions[index * 3 + 1] > .016)) continue;
    const mean = axis => loop.reduce((sum, index) => sum + positions[index * 3 + axis], 0) / loop.length;
    let rim = loop;
    let bottom = -.003;
    if (loop.some(index => Math.abs(positions[index * 3]) > .05)) {
      // Extend the outer jaw boundary into the collar as part of the same mesh.
      bottom = -.085;
      const centerZ = mean(2);
      for (const [height, width, depth] of [[-.028, .049, .046], [bottom, .057, .055]]) {
        const ring = loop.map(index => {
          const nextIndex = positions.length / 3;
          const angle = Math.atan2(positions[index * 3] / .062, (positions[index * 3 + 2] - centerZ) / .094);
          positions.push(Math.sin(angle) * width, height, -.008 + Math.cos(angle) * depth);
          return nextIndex;
        });
        for (let edge = 0; edge < loop.length; edge++) {
          const following = (edge + 1) % loop.length;
          indices.push(rim[following], rim[edge], ring[edge], rim[following], ring[edge], ring[following]);
        }
        rim = ring;
      }
    }
    const center = positions.length / 3;
    positions.push(mean(0), bottom, rim === loop ? mean(2) : -.008);
    for (let edge = 0; edge < loop.length; edge++) {
      indices.push(rim[(edge + 1) % loop.length], rim[edge], center);
    }
  }
  return { positions, indices };
}

const headMesh = closeHeadBase(sourceHead);

function headGeometry(positions, indices, { hairlineOffset, jawWidth, chinDepth, crownHeight, sideVolume }) {
  const head = new THREE.BufferGeometry();
  const profile = new Float32Array(positions.length);
  const colors = [], hairBlend = [];
  for (let index = 0; index < positions.length; index += 3) {
    const x = Math.abs(positions[index]), y = positions[index + 1], z = positions[index + 2];
    // Soft color variation shared by both meshes so the face stays
    // consistent when the camera crosses the detail boundary.
    const ear = THREE.MathUtils.smoothstep(x, .075, .102);
    const cheek = Math.exp(-((x - .05) ** 2 / .00055 + (y - .104) ** 2 / .0006 + (z - .078) ** 2 / .0014));
    const jaw = 1 - THREE.MathUtils.smoothstep(y, .025, .085);
    const lowerFace = jaw * THREE.MathUtils.smoothstep(y, -.006, .022);
    const hairline = .149 + .37 * z + hairlineOffset + .002 * Math.sin(x * 174 + z * 63);
    const hair = THREE.MathUtils.smoothstep(y - hairline, -.009, .009);
    const crown = hair * THREE.MathUtils.smoothstep(y, .14, .21);
    profile[index] = positions[index] * (1 + lowerFace * jawWidth + hair * sideVolume);
    profile[index + 1] = y + crown * crownHeight;
    profile[index + 2] = z + lowerFace * chinDepth * THREE.MathUtils.smoothstep(z, .045, .1);
    const warmth = Math.min(1, ear * .55 + cheek * .65);
    const lip = Math.exp(-((x / .028) ** 4 + ((y - .034) / .009) ** 2 + ((z - .107) / .017) ** 2));
    const browHeight = .128 + .006 * Math.exp(-((x - .037) ** 2 / .00019));
    const brow = Math.exp(-(((x - .041) / .022) ** 4 + ((y - browHeight) / .005) ** 2 + ((z - .09) / .02) ** 2));
    const shade = 1 - brow * .27;
    colors.push((1 - jaw * .07 - lip * .05) * shade,
      (1 - warmth * .16 - jaw * .08 - lip * .2) * shade,
      (1 - warmth * .14 - jaw * .08 - lip * .14) * shade);
    hairBlend.push(hair);
  }
  head.setAttribute('position', new THREE.Float32BufferAttribute(profile, 3));
  head.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  head.setIndex(indices);
  head.computeVertexNormals();
  const normal = head.getAttribute('normal');
  const neckNormal = new THREE.Vector3();
  const surfaceNormal = new THREE.Vector3();
  for (let index = 0; index < normal.count; index++) {
    const offset = index * 3;
    const height = profile[offset + 1];
    if (height >= .014) continue;
    const x = profile[offset], z = profile[offset + 2] + .008;
    if (Math.hypot(x, z) < .02) continue;
    neckNormal.set(x / .049, -.12, z / .046).normalize();
    const blend = 1 - THREE.MathUtils.smoothstep(height, -.028, .014);
    surfaceNormal.fromBufferAttribute(normal, index).lerp(neckNormal, blend).normalize();
    normal.setXYZ(index, surfaceNormal.x, surfaceNormal.y, surfaceNormal.z);
  }
  return { head, hairBlend };
}

function tintHead({ head, hairBlend }, skin, hair) {
  const geometry = new THREE.BufferGeometry();
  const { position, normal, color } = head.attributes;
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', normal);
  geometry.setIndex(head.index);
  const pigment = new THREE.Color();
  const hairPigment = new THREE.Color();
  const colors = [];
  for (let index = 0; index < position.count; index++) {
    pigment.setRGB(skin.r * color.getX(index), skin.g * color.getY(index), skin.b * color.getZ(index));
    const grain = .92 + .07 * Math.sin(position.getX(index) * 325 + position.getZ(index) * 182);
    hairPigment.copy(hair).multiplyScalar(grain);
    pigment.lerp(hairPigment, hairBlend[index]);
    colors.push(pigment.r, pigment.g, pigment.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

function distantHeadMesh() {
  const cells = new Map(), remap = [];
  const clusters = [];
  for (let index = 0; index < headMesh.positions.length; index += 3) {
    const x = headMesh.positions[index], y = headMesh.positions[index + 1], z = headMesh.positions[index + 2];
    const key = [x, y, z].map(value => Math.round(value / .012)).join(',');
    let cluster = cells.get(key);
    if (!cluster) {
      cluster = { vertex: clusters.length, x: 0, y: 0, z: 0, count: 0 };
      cells.set(key, cluster);
      clusters.push(cluster);
    }
    cluster.x += x;
    cluster.y += y;
    cluster.z += z;
    cluster.count++;
    remap.push(cluster.vertex);
  }
  const positions = clusters.flatMap(({ x, y, z, count }) => [x / count, y / count, z / count]);
  const indices = [], seen = new Set();
  for (let index = 0; index < headMesh.indices.length; index += 3) {
    const a = remap[headMesh.indices[index]], b = remap[headMesh.indices[index + 1]], c = remap[headMesh.indices[index + 2]];
    if (a === b || b === c || c === a) continue;
    const key = [a, b, c].sort((left, right) => left - right).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    indices.push(a, b, c);
  }
  return { positions, indices };
}

function makeTrouserGeometry() {
  const segments = 20, half = segments / 2;
  const positions = [], colors = [], indices = [], joints = [], weights = [];
  const junction = [], waistEnds = [];
  function vertex(x, y, z, first = 0, second = 0, blend = 0, fabricDetail = 0) {
    const index = positions.length / 3;
    const shade = .87 + .055 * Math.cos(x * 43 + y * 9) + .035 * Math.sin(z * 56 + y * 21) + fabricDetail;
    positions.push(x, y, z);
    colors.push(shade, shade, shade);
    joints.push(first, second, 0, 0);
    weights.push(1 - blend, blend, 0, 0);
    return index;
  }
  function connect(lower, upper, side, count = segments) {
    for (let edge = 0; edge < count; edge++) {
      const next = (edge + 1) % segments;
      const a = lower[edge], b = lower[next], c = upper[edge], d = upper[next];
      if (side > 0) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }
  for (const side of [-1, 1]) {
    const hip = side < 0 ? 1 : 3;
    let previous;
    for (const [height, width, depth, kneeWeight] of [
      [.047,.054,.056,1], [.062,.055,.057,1], [.12,.059,.061,1], [.27,.065,.072,1],
      [.35,.067,.073,.8], [.415,.071,.077,.44], [.485,.073,.082,0],
      [.57,.083,.092,0], [.64,.089,.101,0], [.71,.094,.112,0]
    ]) {
      const row = Array.from({ length: segments }, (_, index) => {
        const angle = index / segments * Math.PI * 2;
        // The outer seam crosses the narrow ankle hem and follows the leg through the gait.
        const seam = index === segments / 4 ? -.10 : 0;
        const hem = height === .047 ? -.067 : height === .062 ? .045 : 0;
        return vertex(side * (.101 + width * Math.sin(angle)), height, depth * Math.cos(angle),
          hip, kneeWeight ? hip + 1 : 0, kneeWeight || Math.max(0, (height - .64) * 4), seam + hem);
      });
      if (previous) connect(previous, row, side);
      previous = row;
    }
    // Both legs share their inner arc. Only the outer arcs extend to the waist.
    const seam = Array.from({ length: segments }, (_, index) => {
      const angle = index / segments * Math.PI * 2;
      const shared = index === 0 || index >= half;
      const point = () => vertex(shared ? 0 : side * .174 * Math.sin(angle),
        .805 + Math.min(0, Math.sin(angle)) * .092, .124 * Math.cos(angle));
      return shared ? (junction[index] ??= point()) : point();
    });
    connect(previous, seam, side);
    const waist = Array.from({ length: half + 1 }, (_, index) => {
      const angle = index / half * Math.PI;
      const point = () => vertex(side * .157 * Math.sin(angle), .874, .112 * Math.cos(angle));
      return index === 0 || index === half ? (waistEnds[index] ??= point()) : point();
    });
    connect(seam, waist, side, half);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function makePedestrians(scene) {
  const distant = distantHeadMesh();
  const heads = [
    { hairlineOffset: -.009, jawWidth: .12, chinDepth: .003, crownHeight: .009, sideVolume: .065 },
    { hairlineOffset: 0, jawWidth: -.1, chinDepth: -.004, crownHeight: .016, sideVolume: .035 },
    { hairlineOffset: .012, jawWidth: .035, chinDepth: .001, crownHeight: .003, sideVolume: .012 }
  ].map(profile => ({
    close: headGeometry(headMesh.positions, headMesh.indices, profile),
    distant: headGeometry(distant.positions, distant.indices, profile)
  }));
  const round = new THREE.SphereGeometry(1, 16, 12);
  const eye = new THREE.SphereGeometry(1, 32, 24);
  const eyeSize = [.014, .01, .009];
  const eyeColor = material('#ffffff', { roughness: .55, vertexColors: true });
  const eyeVertices = eye.getAttribute('position');
  const sclera = new THREE.Color('#b7ab99');
  const iris = new THREE.Color('#584032');
  const pupil = new THREE.Color('#181311');
  const eyeColors = [];
  for (let vertex = 0; vertex < eyeVertices.count; vertex++) {
    const radius = eyeVertices.getZ(vertex) > 0
      ? Math.hypot(eyeVertices.getX(vertex) * eyeSize[0], eyeVertices.getY(vertex) * eyeSize[1]) : Infinity;
    const color = radius < .0019 ? pupil : radius < .0046 ? iris : sclera;
    eyeColors.push(color.r, color.g, color.b);
  }
  eye.setAttribute('color', new THREE.Float32BufferAttribute(eyeColors, 3));
  const palm = round.clone();
  const palmVertices = palm.getAttribute('position');
  for (let vertex = 0; vertex < palmVertices.count; vertex++) {
    const height = palmVertices.getY(vertex);
    palmVertices.setX(vertex, palmVertices.getX(vertex) * (1 - .23 * Math.abs(height)));
    palmVertices.setZ(vertex, palmVertices.getZ(vertex) + .27 * Math.max(0, -height) ** 2);
  }
  palm.computeVertexNormals();
  const shoes = material('#ffffff', { roughness: .83, vertexColors: true });
  const shoeGeometry = round.clone();
  const shoeVertices = shoeGeometry.getAttribute('position');
  const leather = new THREE.Color('#463b34');
  const toeCap = new THREE.Color('#332b27');
  const welt = new THREE.Color('#786854');
  const outsole = new THREE.Color('#252524');
  const shoeColors = [];
  for (let vertex = 0; vertex < shoeVertices.count; vertex++) {
    const height = shoeVertices.getY(vertex);
    const length = shoeVertices.getZ(vertex);
    const width = shoeVertices.getX(vertex);
    const heel = Math.max(0, -length);
    const toe = Math.max(0, length);
    // Narrow the heel and round out the toe box while preserving the tread profile.
    shoeVertices.setXYZ(vertex, width * (1 - .24 * heel + .12 * toe),
      height > 0 ? height * (1 - .28 * toe) : height, length);
    const color = height < -.37 ? outsole : height < -.08 ? welt : length > .65 ? toeCap : leather;
    shoeColors.push(color.r, color.g, color.b);
  }
  shoeGeometry.computeVertexNormals();
  shoeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(shoeColors, 3));
  const cloth = (points, depth) => {
    const geometry = new THREE.LatheGeometry(points.map(point => new THREE.Vector2(...point)), 22).scale(1, 1, depth);
    const uv = geometry.getAttribute('uv');
    const colors = [];
    for (let index = 0; index < uv.count; index++) {
      const angle = uv.getX(index) * Math.PI * 2;
      const height = uv.getY(index);
      const folds = .05 * Math.cos(angle * 5 + height * 2) + .025 * Math.sin(angle * 3 - height * 5);
      const hem = .065 * Math.cos(height * Math.PI * 2);
      const shade = .88 + folds - hem;
      colors.push(shade, shade, shade);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  };
  const jacket = cloth([[.181,.817],[.184,.833],[.181,.873],[.186,.91],[.163,1.04],[.18,1.25],[.218,1.38],[.171,1.44],[.073,1.47]], .75);
  const shirt = jacket.clone();
  const shirtVertices = shirt.getAttribute('position');
  for (let vertex = 0; vertex < shirtVertices.count; vertex++) {
    const y = shirtVertices.getY(vertex);
    if (y < 1.43 || shirtVertices.getZ(vertex) <= 0) continue;
    const opening = Math.max(0, 1 - Math.abs(shirtVertices.getX(vertex)) / .11);
    shirtVertices.setY(vertex, y - .075 * opening * ((y - 1.43) / .04));
  }
  shirt.computeVertexNormals();
  const collar = cloth([[.075, 1.463], [.074, 1.475], [.07, 1.482], [.062, 1.482]], .78);
  const trousersGeometry = makeTrouserGeometry();
  const sleeveGeometry = cloth([
    [.042, -.568], [.045, -.55], [.047, -.51], [.052, -.38],
    [.055, -.337], [.058, -.294], [.063, -.252], [.069, -.174], [.073, -.045],
    [.072, .008], [.063, .027], [.046, .041], [.024, .051], [0, .055]
  ], .94);
  const sleevePositions = sleeveGeometry.getAttribute('position');
  const sleeveWeights = [];
  for (let index = 0; index < sleevePositions.count; index++) {
    const blend = THREE.MathUtils.clamp((-.234 - sleevePositions.getY(index)) / .12, 0, 1);
    sleeveWeights.push(1 - blend, blend, 0, 0);
  }
  sleeveGeometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sleeveWeights, 4));
  const sleeves = [5, 7].map(shoulderIndex => {
    const geometry = sleeveGeometry.clone();
    const positions = geometry.getAttribute('position');
    const inward = shoulderIndex === 5 ? 1 : -1;
    const joints = [];
    for (let index = 0; index < positions.count; index++) {
      // Ease the crown into the torso while leaving the upper arm and cuff in place.
      const crown = THREE.MathUtils.smoothstep(positions.getY(index), -.09, .055);
      positions.setX(index, positions.getX(index) + inward * .029 * crown);
      joints.push(shoulderIndex, shoulderIndex + 1, 0, 0);
    }
    geometry.computeVertexNormals();
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
    return geometry;
  });
  const hairTones = ['#322620', '#1d1715', '#4b372c', '#5f5850'].map(color => new THREE.Color(color));
  const faceSurface = material('#ffffff', { roughness: .89, vertexColors: true });
  const add = (parent, geometry, surface, position, dimensions) => {
    const part = new THREE.Mesh(geometry, surface);
    part.position.fromArray(position);
    if (dimensions) part.scale.fromArray(dimensions);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  };
  return [
    { skin: '#9b674a', top: '#446360', trousers: '#343b42', height: 1.03, cut: 0, hair: 1 },
    { skin: '#bf997a', top: '#826052', trousers: '#303942', height: .95, cut: 1, hair: 2, buttonDown: true },
    { skin: '#80543b', top: '#394c67', trousers: '#49403a', height: 1, cut: 2, hair: 0 },
    { skin: '#a77658', top: '#72613d', trousers: '#373b40', height: .99, cut: 1, hair: 3 },
    { skin: '#956349', top: '#9b7531', trousers: '#333b3f', height: 1.02, cut: 2, hair: 1, reflective: true },
    { skin: '#68432f', top: '#57546b', trousers: '#303943', height: 1.01, cut: 0, hair: 0, commuterBag: true },
    { skin: '#a36f53', top: '#536b56', trousers: '#454345', height: .96, cut: 1, hair: 2 },
    { skin: '#764f3a', top: '#685746', trousers: '#394652', height: 1.05, cut: 2, hair: 0 },
    { skin: '#85533c', top: '#3b545d', trousers: '#30343a', height: 1.02, cut: 1, hair: 1 }
  ].map(({ skin, top, trousers, height, cut, hair, reflective, buttonDown, commuterBag }, index) => {
    const root = new THREE.Group();
    root.name = `district-pedestrian-${index + 1}`;
    root.scale.setScalar(height);
    scene.add(root);
    const skinTone = material(skin, { roughness: .9 });
    const fabric = material(top, { roughness: .94, metalness: 0, vertexColors: true, map: fabricWeave });
    const denim = material(trousers, { roughness: .97, vertexColors: true });
    const torso = new THREE.Group();
    torso.name = 'torso-pivot';
    torso.position.y = .85;
    const upperBody = new THREE.Group();
    upperBody.position.y = -torso.position.y;
    torso.add(upperBody);
    root.add(torso);
    add(upperBody, buttonDown ? shirt : jacket, fabric, [0, 0, 0]);
    if (!buttonDown && !reflective) add(upperBody, collar, fabric, [0, 0, 0]);
    if (commuterBag) {
      const canvas = material('#665341', { roughness: .96 });
      const strap = material('#342d28', { roughness: .85 });
      const webbing = new THREE.BoxGeometry(.034, .54, .013);
      for (const depth of [-.153, .153]) {
        add(upperBody, webbing, strap, [.012, 1.226, depth]).rotation.z = .57;
      }
      add(upperBody, new THREE.BoxGeometry(.035, .014, .30), strap, [-.13, 1.454, 0]);
      add(upperBody, new THREE.BoxGeometry(.25, .21, .093), canvas, [.128, 1.005, .145]);
      add(upperBody, new THREE.BoxGeometry(.252, .093, .016), strap, [.128, 1.068, .193]);
      add(upperBody, new THREE.BoxGeometry(.046, .052, .018), material('#82755b', { metalness: .45 }),
        [.128, 1.041, .198]);
    }
    if (buttonDown) {
      const shirtTrim = material('#694b40', { roughness: .94 });
      const buttonSurface = material('#cab49d', { roughness: .72 });
      const buttonGeometry = new THREE.CylinderGeometry(.006, .006, .003, 10).rotateX(Math.PI / 2);
      const collarGeometry = new THREE.BufferGeometry();
      collarGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
        -.061, 1.456, .045, -.043, 1.405, .124, -.13, 1.431, .107,
        .061, 1.456, .045, .13, 1.431, .107, .043, 1.405, .124
      ], 3));
      collarGeometry.computeVertexNormals();
      shirtTrim.side = THREE.DoubleSide;
      add(upperBody, collarGeometry, shirtTrim, [0, 0, 0]);
      for (const [y, z] of [[1.02, .124], [1.10, .129], [1.18, .134], [1.26, .14], [1.34, .157]]) {
        add(upperBody, buttonGeometry, buttonSurface, [0, y, z]);
      }
    }
    if (reflective) {
      const tape = material('#bcbd9d', { roughness: .64, metalness: .12 });
      add(upperBody, cloth([[.173, 1.04], [.178, 1.11]], .74), tape, [0, 0, 0]);
      add(upperBody, cloth([[.181, 1.16], [.188, 1.23]], .74), tape, [0, 0, 0]);
      const trim = material('#4a3c24', { roughness: .86 });
      add(upperBody, cloth([[.089, 1.448], [.079, 1.48], [.07, 1.48]], .92), trim, [0, 0, 0]);
      const zipperProfile = [[.9, .14], [1.04, .135], [1.23, .148], [1.38, .164], [1.44, .13], [1.47, .06]];
      const zipper = new THREE.BufferGeometry();
      zipper.setAttribute('position', new THREE.Float32BufferAttribute(
        zipperProfile.flatMap(([y, z]) => [-.008, y, z, .008, y, z]), 3
      ));
      zipper.setIndex(zipperProfile.slice(1).flatMap((_, index) => {
        const edge = index * 2;
        return [edge, edge + 1, edge + 2, edge + 1, edge + 3, edge + 2];
      }));
      zipper.computeVertexNormals();
      add(upperBody, zipper, trim, [0, 0, 0]);
      const pocket = material('#80612d', { roughness: .96 });
      add(upperBody, new THREE.BoxGeometry(.093, .073, .009), pocket, [-.088, 1.31, .139]);
      add(upperBody, new THREE.BoxGeometry(.096, .018, .015), trim, [-.088, 1.354, .145]);
    }
    const headDetail = new THREE.LOD();
    headDetail.position.y = buttonDown ? 1.465 : 1.496;
    const closeHead = new THREE.Group();
    const hairTone = hairTones[hair];
    add(closeHead, tintHead(heads[cut].close, skinTone.color, hairTone), faceSurface, [0, 0, 0]);
    const eyes = [-1, 1].map(side => {
      const socket = new THREE.Group();
      socket.position.set(side * .038, .0965, .0755);
      socket.scale.fromArray(eyeSize);
      closeHead.add(socket);
      const globe = add(socket, eye, eyeColor, [0, 0, 0]);
      globe.name = side < 0 ? 'left-eye' : 'right-eye';
      globe.castShadow = false;
      return globe;
    });
    if (reflective) {
      const frame = material('#344244', { roughness: .5 });
      const lens = material('#c3eef4', { transparent: true, opacity: .12, depthWrite: false, roughness: .24 });
      const rim = new THREE.TorusGeometry(.027, .0027, 6, 22).scale(1, .72, 1);
      const pane = new THREE.CircleGeometry(.026, 22).scale(1, .72, 1);
      const temple = new THREE.BoxGeometry(.006, .006, .073);
      const bridge = new THREE.BoxGeometry(.026, .005, .005);
      add(closeHead, bridge, frame, [0, .103, .092]).castShadow = false;
      for (const side of [-1, 1]) {
        const eyeX = side * .038;
        add(closeHead, rim, frame, [eyeX, .0965, .092]).castShadow = false;
        add(closeHead, pane, lens, [eyeX, .0965, .091]).castShadow = false;
        add(closeHead, temple, frame, [side * .067, .101, .057]).castShadow = false;
      }
    }
    headDetail.addLevel(closeHead, 0);
    headDetail.addLevel(add(headDetail, tintHead(heads[cut].distant, skinTone.color, hairTone), faceSurface, [0, 0, 0]), 24, .125);
    upperBody.add(headDetail);
    const legs = [], arms = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Bone();
      leg.position.set(side * .101, .789, 0);
      root.add(leg);
      const knee = new THREE.Bone();
      knee.position.y = -.39;
      leg.add(knee);
      const ankle = new THREE.Group();
      ankle.name = side < 0 ? 'left-ankle' : 'right-ankle';
      ankle.position.y = -.35;
      knee.add(ankle);
      const shoe = add(ankle, shoeGeometry, shoes, [0, -.018, .052], [.063,.031,.117]);
      legs.push({ hip: leg, knee, ankle, shoe });
      const arm = new THREE.Bone();
      arm.name = side < 0 ? 'left-shoulder' : 'right-shoulder';
      arm.position.set(side * .195, 1.385, 0);
      arm.rotation.z = side * .13;
      upperBody.add(arm);
      const elbow = new THREE.Bone();
      elbow.position.y = -.29;
      arm.add(elbow);
      const sleeve = new THREE.SkinnedMesh(sleeves[arms.length], fabric);
      sleeve.name = side < 0 ? 'left-sleeve' : 'right-sleeve';
      sleeve.castShadow = sleeve.receiveShadow = true;
      sleeve.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -.24, 0), .38);
      arm.add(sleeve);
      add(elbow, palm, skinTone, [0, -.294, .008], [.034, .055, .022]);
      const thumb = add(elbow, round, skinTone, [-side * .022, -.283, .025], [.014, .029, .013]);
      thumb.rotation.z = -side * .36;
      arms.push({ shoulder: arm, elbow, sleeve });
    }
    const pelvis = new THREE.Bone();
    root.add(pelvis);
    const trousersMesh = new THREE.SkinnedMesh(trousersGeometry, denim);
    trousersMesh.name = 'trousers';
    trousersMesh.castShadow = trousersMesh.receiveShadow = true;
    trousersMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .44, 0), .62);
    root.add(trousersMesh);
    root.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton([
      pelvis,
      ...legs.flatMap(({ hip, knee }) => [hip, knee]),
      ...arms.flatMap(({ shoulder, elbow }) => [shoulder, elbow])
    ]);
    trousersMesh.bind(skeleton, trousersMesh.matrixWorld);
    for (const { sleeve } of arms) sleeve.bind(skeleton, sleeve.matrixWorld);
    let strideWeight = 0;
    let sprintWeight = 0;
    let carryWeight = 0;
    let breathPhase = index * 1.9;
    const blinkInterval = 3.6 + index * .31;
    const blinkDuration = .16;
    let blinkAge = index * .47;
    return {
      root,
      pose(person, reducedMotion, elapsed, observer) {
        const blend = reducedMotion || elapsed === undefined ? 1 : 1 - Math.exp(-16 * elapsed);
        const strideTarget = person.walking && !reducedMotion ? 1 : 0;
        strideWeight += (strideTarget - strideWeight) * blend;
        const sprintTarget = strideTarget * THREE.MathUtils.smoothstep(person.speed ?? 0, 3.8, 6);
        sprintWeight += (sprintTarget - sprintWeight) * blend;
        carryWeight = person.carrying ? 1 : carryWeight * (1 - blend);
        const breathRate = 1.42 + index * .045;
        if (!reducedMotion) breathPhase = (breathPhase + (elapsed ?? 0) * breathRate) % (Math.PI * 2);
        const breath = reducedMotion ? 0 : (1 - strideWeight) * (.5 - .5 * Math.cos(breathPhase));
        // The carried case is attached to the root, so keep the grip steady against it.
        const freeTorso = 1 - carryWeight;
        torso.scale.z = 1 + breath * .028 * freeTorso;
        const phase = person.distance * 5.4;
        const swing = Math.sin(phase) * (.29 * strideWeight + .16 * sprintWeight);
        const swingSpeed = Math.cos(phase);
        torso.rotation.x = (.035 * strideWeight + .13 * sprintWeight) * freeTorso;
        torso.rotation.y = -swing * .25 * freeTorso;
        torso.rotation.z = swing * .1 * freeTorso;
        headDetail.rotation.x = -torso.rotation.x * .7;
        headDetail.rotation.z = -torso.rotation.z * .7;
        const minimumGround = person.axis === 'x' ? .025 : 0;
        const heading = person.yaw ?? (person.axis === 'x' ? person.direction * Math.PI / 2 : person.direction > 0 ? 0 : Math.PI);
        const turn = heading - root.rotation.y;
        root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
        let glance = 0;
        let gaze = 0;
        if (person.lookTowardPlayer && observer && !reducedMotion) {
          const dx = observer.x - person.x, dz = observer.z - person.z;
          const angle = Math.atan2(dx, dz) - root.rotation.y;
          const relative = Math.atan2(Math.sin(angle), Math.cos(angle));
          if (dx * dx + dz * dz < 3.2 ** 2 && Math.abs(relative) < Math.PI / 2) {
            gaze = relative;
            glance = THREE.MathUtils.clamp(relative, -.65, .65);
          }
        }
        const neckTurn = glance - torso.rotation.y * .8;
        headDetail.rotation.y += (neckTurn - headDetail.rotation.y) * blend;
        const eyeTurn = THREE.MathUtils.clamp(gaze - torso.rotation.y - headDetail.rotation.y, -.3, .3);
        if (!reducedMotion) blinkAge = (blinkAge + (elapsed ?? 0)) % blinkInterval;
        const blinkProgress = (blinkAge - (blinkInterval - blinkDuration)) / blinkDuration;
        const blink = !reducedMotion && blinkProgress > 0 ? Math.sin(Math.PI * blinkProgress) : 0;
        for (const globe of eyes) {
          globe.rotation.y += (eyeTurn - globe.rotation.y) * blend;
          globe.scale.y = 1 - blink * .96;
        }
        const facingX = Math.sin(root.rotation.y), facingZ = Math.cos(root.rotation.y);
        let bodyHeight = -Infinity;
        for (const [index, { hip, knee, ankle, shoe }] of legs.entries()) {
          const stride = index === 0 ? swing : -swing;
          hip.rotation.x = stride;
          const forwardSwing = index === 0 ? -swingSpeed : swingSpeed;
          knee.rotation.x = Math.max(0, forwardSwing) * (.36 * strideWeight + .23 * sprintWeight);
          // Counter the shin angle so the sole stays close to level as the foot plants.
          const shinPitch = stride + knee.rotation.x;
          ankle.rotation.x = -shinPitch * .78;
          const footPitch = shinPitch + ankle.rotation.x;
          const cosine = Math.cos(footPitch), sine = Math.sin(footPitch);
          const shoeCenter = hip.position.y + knee.position.y * Math.cos(stride) + ankle.position.y * Math.cos(shinPitch)
            + shoe.position.y * cosine - shoe.position.z * sine;
          const soleRadius = Math.hypot(shoe.scale.y * cosine, shoe.scale.z * sine);
          const sole = shoeCenter - soleRadius;
          // Project the lowest point of the pitched shoe onto the walking surface.
          const shoeForward = knee.position.y * Math.sin(stride) + ankle.position.y * Math.sin(shinPitch)
            + shoe.position.y * sine + shoe.position.z * cosine;
          const soleForward = shoeForward + (shoe.scale.z ** 2 - shoe.scale.y ** 2) * sine * cosine / soleRadius;
          const footX = person.x + height * (hip.position.x * facingZ + soleForward * facingX);
          const footZ = person.z + height * (-hip.position.x * facingX + soleForward * facingZ);
          const ground = Math.max(minimumGround, districtWalkingHeight(footX, footZ));
          bodyHeight = Math.max(bodyHeight, ground - sole * height);
          const { shoulder, elbow } = arms[index];
          shoulder.rotation.x = THREE.MathUtils.lerp(-stride, -.58, carryWeight);
          shoulder.rotation.z = Math.sign(shoulder.position.x) * THREE.MathUtils.lerp(.13, .035, carryWeight);
          // A lightly bent elbow follows the arm swing with a small phase lag.
          const armSwing = stride - forwardSwing * .10 * strideWeight;
          const elbowFlex = -.065 - .65 * sprintWeight - Math.max(0, armSwing) * .55;
          elbow.rotation.x = THREE.MathUtils.lerp(elbowFlex, -.62, carryWeight);
        }
        root.position.set(person.x, bodyHeight, person.z);
      }
    };
  });
}
