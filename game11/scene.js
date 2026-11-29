import { THREE, material, box, cylinder, line3 } from '../shared/three-stage.js';
import { FIELD, KICK_POSE_SECONDS } from './engine.js';
import headMesh from './player-head.json' with { type: 'json' };

const LEG = Object.freeze({ hipHeight: .84, thigh: .37, shin: .37, toeOffset: .055, bootHeight: .048, bootLength: .145 });
const BUILDS = [
  [1.04, 1.06, 1.01], [.95, .97, .98], [1.07, 1.02, 1.04],
  [1, 1.04, 1.02], [.98, 1, .96], [1.03, .98, 1.05]
];

function soleHeight(hip, knee) {
  const angle = hip + knee;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const center = LEG.hipHeight - LEG.thigh * Math.cos(hip) - LEG.shin * cos - LEG.toeOffset * sin;
  return center - Math.hypot(LEG.bootHeight * cos, LEG.bootLength * sin);
}

function createHeadGeometry(positions = headMesh.positions, indices = headMesh.indices) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function simplifyHead(cellSize) {
  const clusters = new Map(), mapping = [], positions = [];
  for (let offset = 0; offset < headMesh.positions.length; offset += 3) {
    const coordinates = headMesh.positions.slice(offset, offset + 3);
    const key = coordinates.map(value => Math.round(value / cellSize)).join(',');
    if (!clusters.has(key)) clusters.set(key, { index: clusters.size, total: [0, 0, 0], count: 0 });
    const cluster = clusters.get(key);
    coordinates.forEach((value, axis) => { cluster.total[axis] += value; });
    cluster.count++;
    mapping.push(cluster.index);
  }
  for (const { total, count } of clusters.values()) positions.push(...total.map(value => value / count));
  const indices = [], faces = new Set();
  for (let offset = 0; offset < headMesh.indices.length; offset += 3) {
    const [a, b, c] = headMesh.indices.slice(offset, offset + 3).map(index => mapping[index]);
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(',');
    if (faces.has(key)) continue;
    faces.add(key);
    indices.push(a, b, c);
  }
  return createHeadGeometry(positions, indices);
}

function createScalp(head, style) {
  const normals = head.getAttribute('normal');
  const sourcePositions = head.getAttribute('position').array;
  const positions = Array.from(sourcePositions, (value, index) => {
    const base = index - index % 3;
    const crown = THREE.MathUtils.smoothstep(sourcePositions[base + 1], .145, .225);
    return value + normals.array[index] * (.0016 + crown * style.lift);
  });
  const hairline = Array.from({ length: normals.count }, (_, vertex) => {
    const offset = vertex * 3;
    const x = positions[offset], y = positions[offset + 1], z = positions[offset + 2];
    return y - (style.line + Math.max(0, z) * style.front + Math.abs(x) * style.temple);
  });
  const edgeVertices = new Map();
  function cutEdge(a, b) {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (!edgeVertices.has(key)) {
      const weight = hairline[a] / (hairline[a] - hairline[b]);
      edgeVertices.set(key, positions.length / 3);
      for (let axis = 0; axis < 3; axis++) {
        positions.push(THREE.MathUtils.lerp(positions[a * 3 + axis], positions[b * 3 + axis], weight));
      }
    }
    return edgeVertices.get(key);
  }
  const indices = [];
  const source = head.getIndex().array;
  for (let offset = 0; offset < source.length; offset += 3) {
    const triangle = source.subarray(offset, offset + 3);
    const clipped = [];
    for (let edge = 0; edge < 3; edge++) {
      const a = triangle[edge], b = triangle[(edge + 1) % 3];
      if (hairline[a] >= 0) clipped.push(a);
      if ((hairline[a] > 0 && hairline[b] < 0) || (hairline[a] < 0 && hairline[b] > 0)) {
        clipped.push(cutEdge(a, b));
      }
    }
    for (let edge = 1; edge + 1 < clipped.length; edge++) indices.push(clipped[0], clipped[edge], clipped[edge + 1]);
  }
  const scalp = new THREE.BufferGeometry();
  scalp.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scalp.setIndex(indices);
  scalp.computeVertexNormals();
  scalp.computeBoundingSphere();
  return scalp;
}

function tailoredFabric(profile, depth, radialSegments = 32) {
  const geometry = new THREE.LatheGeometry(profile.map(([radius, y]) => new THREE.Vector2(radius, y)), radialSegments);
  geometry.scale(1, 1, depth);
  return geometry;
}

const ELBOW_HEIGHT = -.337;

function jointedGeometry(profile, depth, jointHeight, blend) {
  const geometry = tailoredFabric(profile, depth, 20);
  const positions = geometry.getAttribute('position');
  const indices = [], weights = [];
  for (let vertex = 0; vertex < positions.count; vertex++) {
    const lowerWeight = THREE.MathUtils.smoothstep(jointHeight - positions.getY(vertex), -blend, blend);
    indices.push(0, 1, 0, 0);
    weights.push(1 - lowerWeight, lowerWeight, 0, 0);
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return geometry;
}

function bindLimb(parent, geometry, skin, jointHeight, radius, name, jointName) {
  const mesh = new THREE.SkinnedMesh(geometry, skin);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius);
  const upper = new THREE.Bone(), lower = new THREE.Bone();
  lower.name = jointName;
  lower.position.y = jointHeight;
  upper.add(lower);
  mesh.add(upper);
  mesh.bind(new THREE.Skeleton([upper, lower]));
  parent.add(mesh);
  return lower;
}

function createJerseyNumberMap(number, background) {
  if (typeof document === 'undefined') return null;
  const image = document.createElement('canvas');
  image.width = 512;
  image.height = 256;
  const ink = image.getContext('2d');
  if (!ink) return null;
  const color = new THREE.Color(background);
  const markings = color.r * .2126 + color.g * .7152 + color.b * .0722 > .27 ? '#172136' : '#fffaf0';
  ink.fillStyle = background;
  ink.fillRect(0, 0, image.width, image.height);
  // The lathe UV wraps from the chest through the side, back and opposite side.
  ink.fillStyle = 'rgba(255,255,255,.09)';
  for (let y = 2; y < image.height; y += 4) {
    for (let x = y % 8; x < image.width; x += 8) ink.fillRect(x, y, 2, 1);
  }
  for (const side of [128, 384]) {
    ink.fillStyle = 'rgba(12,18,29,.10)';
    ink.beginPath();
    ink.moveTo(side - 13, 65);
    ink.quadraticCurveTo(side + 3, 153, side - 9, 256);
    ink.lineTo(side + 12, 256);
    ink.quadraticCurveTo(side + 22, 156, side + 12, 68);
    ink.closePath();
    ink.fill();
    ink.strokeStyle = 'rgba(255,255,255,.18)';
    ink.lineWidth = 1;
    ink.setLineDash([2, 3]);
    ink.beginPath();
    ink.moveTo(side - 12, 72);
    ink.quadraticCurveTo(side + 3, 153, side - 9, 255);
    ink.stroke();
  }
  ink.setLineDash([]);
  ink.fillStyle = markings;
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.font = '800 112px sans-serif';
  ink.save();
  ink.translate(256, 117);
  ink.scale(.64, 1);
  ink.fillText(String(number), 0, 0, 115);
  ink.restore();
  ink.font = '700 38px sans-serif';
  ink.fillText(String(number), 24, 94);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createTurfMap() {
  const side = 128;
  const pixels = new Uint8Array(side * side * 4);
  let seed = 41661;
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const grain = (seed >>> 24) / 255;
      const bands = Math.sin(x * Math.PI / 8) * Math.sin(y * Math.PI / 16);
      const shade = Math.round(230 + grain * 16 + bands * 9);
      pixels.set([shade - 3, shade, shade - 6, 255], (y * side + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(pixels, side, side);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(20, 13);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

function buildTurf(scene) {
  const stripes = 21;
  const geometry = new THREE.PlaneGeometry(FIELD.length, FIELD.width, stripes, 1).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const colors = new Float32Array(geometry.getAttribute('position').count * 3);
  const shades = [new THREE.Color('#39794a'), new THREE.Color('#326b42')];
  for (let stripe = 0; stripe < stripes; stripe++) {
    const shade = shades[stripe % 2];
    for (let vertex = 0; vertex < 6; vertex++) shade.toArray(colors, (stripe * 6 + vertex) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const map = createTurfMap();
  const turf = new THREE.Mesh(geometry, material('#ffffff', { vertexColors: true, roughness: 1, metalness: 0, map }));
  turf.name = 'pitch-turf';
  turf.receiveShadow = true;
  scene.add(turf);
  return map;
}

function buildRunoff(scene) {
  const halfLength = 67, halfWidth = 48;
  const pitchX = FIELD.length / 2, pitchZ = FIELD.width / 2;
  const vertices = [
    [-halfLength, -halfWidth], [-halfLength, halfWidth],
    [halfLength, halfWidth], [halfLength, -halfWidth],
    [-pitchX, -pitchZ], [-pitchX, pitchZ], [pitchX, pitchZ], [pitchX, -pitchZ]
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flatMap(([x, z], index) => [x, index < 4 ? -.04 : 0, z]), 3));
  geometry.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  geometry.computeVertexNormals();
  const runoff = new THREE.Mesh(geometry, material('#31573a'));
  runoff.receiveShadow = true;
  scene.add(runoff);
}

function paintLine(scene, points, height, paint) {
  const halfWidth = .06;
  const closed = points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1];
  const count = closed ? points.length - 1 : points.length;
  const normals = points.slice(1).map(([x, z], index) => {
    const dx = x - points[index][0], dz = z - points[index][1], length = Math.hypot(dx, dz);
    return [-dz / length, dx / length];
  });
  const positions = [], indices = [];
  for (let index = 0; index < count; index++) {
    const before = normals[index - 1] ?? (closed ? normals.at(-1) : normals[0]);
    const after = normals[index] ?? normals.at(-1);
    const [x, z] = points[index];
    const offset = halfWidth / (1 + before[0] * after[0] + before[1] * after[1]);
    const dx = (before[0] + after[0]) * offset;
    const dz = (before[1] + after[1]) * offset;
    positions.push(x + dx, height, z + dz, x - dx, height, z - dz);
    if (index < count - 1 || closed) {
      const start = 2 * index, next = 2 * ((index + 1) % count);
      indices.push(start, next, start + 1, start + 1, next, next + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const line = new THREE.Mesh(geometry, paint);
  line.receiveShadow = true;
  scene.add(line);
}

function createEyeGeometry() {
  const white = new THREE.SphereGeometry(.0126, 12, 8).translate(0, 0, .069);
  const pupil = new THREE.SphereGeometry(.0055, 10, 6).scale(1, 1, .56).translate(0, 0, .079);
  const positions = [], normals = [], colors = [], indices = [];
  for (const [geometry, tint] of [[white, '#e7dfd0'], [pupil, '#332721']]) {
    const offset = positions.length / 3;
    const position = geometry.getAttribute('position');
    positions.push(...position.array);
    normals.push(...geometry.getAttribute('normal').array);
    const color = new THREE.Color(tint);
    for (let vertex = 0; vertex < position.count; vertex++) colors.push(color.r, color.g, color.b);
    for (const index of geometry.index.array) indices.push(offset + index);
    geometry.dispose();
  }
  const eye = new THREE.BufferGeometry();
  eye.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  eye.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  eye.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  eye.setIndex(indices);
  return eye;
}

/** All geometry and kit designs are original procedural artwork for this game. */
export function buildFootballScene(stage) {
  const { scene, camera } = stage;
  const head = createHeadGeometry(), distantHead = simplifyHead(.006);
  const haircuts = [
    { line: .123, front: .64, temple: .05, lift: .001 },
    { line: .144, front: .53, temple: .18, lift: .009 },
    { line: .119, front: .69, temple: .02, lift: .014 }
  ];
  const face = {
    head, distantHead,
    scalps: haircuts.map(style => ({ close: createScalp(head, style), distant: createScalp(distantHead, style) })),
    eye: createEyeGeometry(),
    eyeMaterial: material('#ffffff', { roughness: .36, metalness: 0, vertexColors: true }),
    hair: ['#251d19', '#3a2921', '#534032'].map(color => material(color, { roughness: .94, metalness: 0 }))
  };
  const kitGeometry = {
    shirt: tailoredFabric([[0,.91],[.18,.92],[.2,.95],[.183,1.08],[.199,1.22],[.237,1.38],[.242,1.43],[.197,1.48],[.091,1.52],[0,1.52]], .63),
    waist: tailoredFabric([[0,.773],[.17,.776],[.204,.825],[.208,.897],[.184,.936],[0,.937]], .68),
    sleeve: tailoredFabric([[0,-.174],[.066,-.173],[.071,-.164],[.076,-.116],[.081,-.048],[.079,.004],[.069,.042],[.047,.067],[0,.075]], .90),
    cuff: tailoredFabric([[.083,-.202],[.093,-.207],[.099,-.201],[.101,-.175],[.104,-.038],[.105,.042],[0,.045]], 1.06),
    leg: jointedGeometry([[0,-.514],[.066,-.506],[.067,-.467],[.064,-.435],[.061,-.404],
      [.062,-LEG.thigh],[.07,-.336],[.076,-.299],[.087,-.19],[.093,-.075],[.086,.038],[0,.045]], 1.03, -LEG.thigh, .073),
    sock: tailoredFabric([[0,-.387],[.043,-.373],[.048,-.321],[.058,-.214],[.073,-.119],
      [.071,-.083],[.068,-.071],[.062,-.072]], 1.08),
    arm: jointedGeometry([[0,-.619],[.026,-.613],[.029,-.584],[.033,-.549],[.043,-.467],
      [.05,-.406],[.049,-.371],[.046,ELBOW_HEIGHT],[.049,-.303],
      [.054,-.27],[.057,-.22],[.065,-.145],[.067,-.071],[0,-.056]], .98, ELBOW_HEIGHT, .065),
    hand: new THREE.SphereGeometry(1, 16, 10).scale(.037, .065, .024),
    glove: tailoredFabric([[0,-.071],[.026,-.068],[.042,-.046],[.044,-.012],[.038,.032],[.035,.06],[0,.064]], .72),
    gloveCuff: tailoredFabric([[.034,-.022],[.039,-.018],[.039,.022],[.035,.026]], .90),
    collar: new THREE.TorusGeometry(.082, .01, 8, 24).rotateX(Math.PI / 2),
    boot: new THREE.SphereGeometry(1, 24, 16).scale(.066, LEG.bootHeight, LEG.bootLength)
  };
  const shirtUV = kitGeometry.shirt.getAttribute('uv');
  const shirtPosition = kitGeometry.shirt.getAttribute('position');
  for (let index = 0; index < shirtUV.count; index++) shirtUV.setY(index, (shirtPosition.getY(index) - .91) / .61);
  const jerseyMaps = new Map();
  scene.background = new THREE.Color('#8fa6b3');
  scene.fog = new THREE.Fog('#8fa6b3', 150, 290);
  buildRunoff(scene);
  const turfMap = buildTurf(scene);
  const white = '#e7eedb', lineY = 0.035;
  const pitchPaint = material(white, { roughness: 1, metalness: 0 });
  const markings = points => paintLine(scene, points, lineY, pitchPaint);
  const halfLength = FIELD.length / 2, halfWidth = FIELD.width / 2;
  markings([[-halfLength,-halfWidth],[halfLength,-halfWidth],[halfLength,halfWidth],[-halfLength,halfWidth],[-halfLength,-halfWidth]]);
  markings([[0,-halfWidth],[0,halfWidth]]);
  const centre = new THREE.Mesh(new THREE.RingGeometry(9.09, 9.21, 96), pitchPaint);
  centre.rotation.x = -Math.PI / 2; centre.position.y = lineY; centre.receiveShadow = true; scene.add(centre);
  cylinder(scene, 0.13, 0.025, [0, lineY, 0], white);
  for (const sign of [-1, 1]) {
    const edge = sign * halfLength;
    markings([[edge,-20.16],[edge-sign*16.5,-20.16],[edge-sign*16.5,20.16],[edge,20.16]]);
    markings([[edge,-9.16],[edge-sign*5.5,-9.16],[edge-sign*5.5,9.16],[edge,9.16]]);
    cylinder(scene, 0.13, 0.025, [edge-sign*11, lineY, 0], white);
    const arc = [];
    for (let i = 0; i <= 48; i++) {
      const angle = -0.925 + i / 48 * 1.85;
      arc.push([edge - sign * (11 + Math.cos(angle) * 9.15), Math.sin(angle) * 9.15]);
    }
    markings(arc);
    buildGoal(scene, sign);
    for (const side of [-1, 1]) {
      const z = side * halfWidth;
      const cornerArc = Array.from({ length: 17 }, (_, index) => {
        const angle = index * Math.PI / 32;
        return [edge - sign * FIELD.cornerRadius * Math.cos(angle), z - side * FIELD.cornerRadius * Math.sin(angle)];
      });
      markings(cornerArc);
      cylinder(scene, 0.035, 1.55, [edge, 0.775, z], white);
      box(scene, [0.45, 0.3, 0.025], [edge+sign*0.2, 1.4, z], '#D4AF37');
    }
  }
  buildStands(scene);
  const models = new Map();
  for (const team of [0, 1]) for (let number = 1; number <= 11; number++) {
    const id = `${team === 0 ? 'h' : 'a'}${number}`, model = makePlayer(face, kitGeometry, team, number);
    model.root.userData.playerId = id;
    scene.add(model.root); models.set(id, model);
  }
  const football = new THREE.Group();
  football.name = 'match-ball';
  const catchLeft = new THREE.Vector3(), catchRight = new THREE.Vector3();
  const rollAxis = new THREE.Vector3(), rollStep = new THREE.Quaternion();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(FIELD.ballRadius, 24, 16), material('#f4f1df', { roughness: 0.82, metalness: 0 }));
  sphere.castShadow = true; football.add(sphere);
  const panelMaterial = material('#152031', { roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const corners = ico.getAttribute('position'), directions = new Map();
  for (let i = 0; i < corners.count; i++) {
    const direction = new THREE.Vector3().fromBufferAttribute(corners, i).normalize();
    const key = direction.toArray().map(n => n.toFixed(3)).join(',');
    if (!directions.has(key)) directions.set(key, direction);
  }
  ico.dispose();
  const panels = new THREE.InstancedMesh(new THREE.CircleGeometry(0.033, 5), panelMaterial, directions.size);
  const panel = new THREE.Object3D(), forward = new THREE.Vector3(0, 0, 1);
  let instance = 0;
  for (const direction of directions.values()) {
    panel.position.copy(direction).multiplyScalar(FIELD.ballRadius + 0.002);
    panel.quaternion.setFromUnitVectors(forward, direction);
    panel.updateMatrix();
    panels.setMatrixAt(instance++, panel.matrix);
  }
  football.add(panels);
  scene.add(football);
  const indicator = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.07, 48), new THREE.MeshBasicMaterial({ color: '#f3d471', side: THREE.DoubleSide }));
  indicator.rotation.x = -Math.PI / 2; indicator.position.y = 0.06; scene.add(indicator);
  const ballMarker = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 32), new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ballMarker.rotation.x = -Math.PI / 2; scene.add(ballMarker);

  const playerRoots = [...models.values()].map(model => model.root);
  return {
    playerRoots,
    dispose() {
      for (const root of playerRoots) root.traverse(part => {
        if (part.isSkinnedMesh) part.skeleton.dispose();
        if (part.isInstancedMesh) part.dispose();
      });
      turfMap.dispose();
      for (const geometry of [face.head, face.distantHead, ...face.scalps.flatMap(({ close, distant }) => [close, distant])]) geometry.dispose();
      for (const texture of jerseyMaps.values()) texture?.dispose();
      jerseyMaps.clear();
    },
    update(state, dt, reducedMotion = false) {
      let catchModel, catchBlend = 0;
      const shirts = state.config.competition === 'international' ? ['#f2eee2', '#96283f'] : ['#2563EB', '#ef7022'];
      for (const model of models.values()) model.root.visible = false;
      for (const p of state.players) {
        if (p.active === false || p.redCard) continue;
        if (!models.has(p.id)) {
          const model = makePlayer(face, kitGeometry, p.team, p.number, p.keeper);
          model.root.userData.playerId = p.id; scene.add(model.root); models.set(p.id, model); playerRoots.push(model.root);
        }
        const m = models.get(p.id), speed = Math.hypot(p.vx, p.vy);
        m.root.visible = true;
        if (camera) {
          const distance = Math.hypot(camera.position.x - p.x, camera.position.y - 1.55, camera.position.z - p.y);
          const distant = distance > (m.head.geometry === face.head ? 34 : 30);
          m.head.geometry = distant ? face.distantHead : face.head;
          if (m.scalp) m.scalp.geometry = distant ? m.haircut.distant : m.haircut.close;
        }
        for (const { hand, glove } of m.hands) {
          hand.visible = !p.keeper;
          glove.visible = p.keeper;
        }
        const shirtColor = p.keeper ? (p.team === 0 ? '#D4AF37' : '#22D3EE') : shirts[p.team];
        if (m.shirtColor !== shirtColor) {
          const jersey = `${shirtColor}/${p.number}`;
          if (!jerseyMaps.has(jersey)) jerseyMaps.set(jersey, createJerseyNumberMap(p.number, shirtColor));
          const map = jerseyMaps.get(jersey);
          m.shirt.map = map;
          m.shirt.color.set(map ? '#ffffff' : shirtColor);
          m.shirt.needsUpdate = true;
          m.kit.color.set(shirtColor);
          m.shirtColor = shirtColor;
        }
        const moving = state.phase === 'live' ? Math.min(1, speed / 4.8) * (reducedMotion ? .6 : 1) : 0;
        const sprintPose = moving && !reducedMotion ? THREE.MathUtils.smoothstep(speed, 6.2, 8) : 0;
        const stride = Math.sin(p.running * 3.1);
        const kick = state.phase === 'live' ? Math.min(1, p.kickTime / KICK_POSE_SECONDS) : 0;
        const pose = kick * (reducedMotion ? .55 : 1);
        const touch = state.phase === 'live' && state.ball.owner === p.id
          ? THREE.MathUtils.smoothstep(p.receiveTime, 0, .24) * (1 - kick) * (reducedMotion ? .45 : 1)
          : 0;
        const swing = stride * (.65 + .17 * sprintPose) * moving * (1 - kick) * (1 - touch * .5);
        const reach = p.keeper && !state.ball.owner && state.phase === 'live'
          ? THREE.MathUtils.smoothstep(12 - Math.hypot(state.ball.x - p.x, state.ball.y - p.y), 0, 8)
          : 0;
        const hold = p.keeper && state.ball.owner === p.id
          ? THREE.MathUtils.smoothstep(p.saveTime, 0, .12)
          : 0;
        const ready = Math.max(reach, hold) * (1 - moving) * (1 - kick);
        const leftHip = swing + .13 * pose - .43 * ready;
        const rightHip = -swing - .92 * pose - .43 * ready - .45 * touch;
        const kneeFlex = (.85 + .2 * sprintPose) * moving * (1 - kick);
        const leftKnee = Math.max(0, -stride) * kneeFlex + .08 * pose + .84 * ready;
        const rightKnee = Math.max(0, stride) * kneeFlex + .19 * pose + .84 * ready + .5 * touch;
        // Anchor the lower rendered sole at pitch height as the legs bend.
        const lowerSole = Math.min(soleHeight(leftHip, leftKnee), soleHeight(rightHip, rightKnee));
        m.root.position.set(p.x, -lowerSole * m.root.scale.y, p.y);
        const facing = Math.atan2(p.facingX, p.facingY);
        const receptionTurn = touch > 0 && !reducedMotion
          ? THREE.MathUtils.euclideanModulo(p.receiveHeading - facing + Math.PI, 2 * Math.PI) - Math.PI
          : 0;
        const heading = kick > .35 ? p.kickHeading : facing + receptionTurn * touch;
        const turn = THREE.MathUtils.euclideanModulo(heading - m.root.rotation.y + Math.PI, 2 * Math.PI) - Math.PI;
        if (dt > 0 && state.phase === 'live' && kick <= .35 && !reducedMotion && m.facingReady) {
          const turnStep = (14 + 14 * touch) * dt;
          m.root.rotation.y += THREE.MathUtils.clamp(turn, -turnStep, turnStep);
          m.torso.rotation.z = THREE.MathUtils.clamp(turn * .11 * moving, -.12, .12);
        } else {
          m.root.rotation.y = heading;
          m.torso.rotation.z = 0;
        }
        m.facingReady = true;
        m.torso.rotation.x = moving * (.2 + .13 * sprintPose) * (1 - kick) + .1 * pose + .22 * ready - .12 * touch;
        m.torso.rotation.y = -stride * moving * .14 * (1 - kick);
        m.leftHip.rotation.x = leftHip; m.rightHip.rotation.x = rightHip;
        m.leftKnee.rotation.x = leftKnee;
        m.rightKnee.rotation.x = rightKnee;
        m.leftArm.rotation.x = -swing * .8 + .32 * pose;
        m.rightArm.rotation.x = swing * .8 - .28 * pose;
        const elbowFlex = -.15 - moving * (.75 + .16 * sprintPose);
        m.leftElbow.rotation.x = elbowFlex - stride * moving * .2;
        m.rightElbow.rotation.x = elbowFlex + stride * moving * .2;
        if (hold > 0) {
          catchBlend = hold;
          catchModel = m;
          const highCatch = THREE.MathUtils.smoothstep(p.saveHeight ?? 0, 1.1, 1.9) *
            THREE.MathUtils.smoothstep(p.saveTime, .16, .36);
          const shoulder = -1.08 - .82 * highCatch;
          const elbow = -1.33 + .45 * highCatch;
          m.leftArm.rotation.x = THREE.MathUtils.lerp(m.leftArm.rotation.x, shoulder, hold);
          m.rightArm.rotation.x = THREE.MathUtils.lerp(m.rightArm.rotation.x, shoulder, hold);
          m.leftElbow.rotation.x = THREE.MathUtils.lerp(m.leftElbow.rotation.x, elbow, hold);
          m.rightElbow.rotation.x = THREE.MathUtils.lerp(m.rightElbow.rotation.x, elbow, hold);
          m.leftArm.rotation.z = -.16 + .34 * catchBlend;
          m.rightArm.rotation.z = .16 - .34 * catchBlend;
        } else if (p.throwTime > 0 || (state.restartKick?.type === 'Throw-in' && state.restartKick.takerId === p.id)) {
          m.leftArm.rotation.x = m.rightArm.rotation.x = -2.8;
          m.leftElbow.rotation.x = m.rightElbow.rotation.x = -.27;
          m.leftArm.rotation.z = -0.15; m.rightArm.rotation.z = 0.15;
        } else {
          m.leftArm.rotation.z = -.16 - .36 * reach;
          m.rightArm.rotation.z = .16 + .36 * reach;
          m.leftArm.rotation.x -= .26 * ready;
          m.rightArm.rotation.x -= .26 * ready;
          m.leftElbow.rotation.x -= .42 * ready;
          m.rightElbow.rotation.x -= .42 * ready;
        }
      }
      football.position.set(state.ball.x, state.ball.z, state.ball.y);
      if (catchModel) {
        catchModel.hands[0].glove.getWorldPosition(catchLeft);
        catchModel.hands[1].glove.getWorldPosition(catchRight);
        football.position.lerp(catchLeft.lerp(catchRight, .5), catchBlend);
      } else {
        const owner = state.players.find(player => player.id === state.ball.owner);
        rollAxis.set(owner?.vy ?? state.ball.vy, 0, -(owner?.vx ?? state.ball.vx));
        const speed = rollAxis.length();
        if (speed > 0 && dt > 0) {
          rollStep.setFromAxisAngle(rollAxis.multiplyScalar(1 / speed), speed * dt / FIELD.ballRadius);
          football.quaternion.premultiply(rollStep).normalize();
        }
      }
      ballMarker.position.set(state.ball.x, 0.04, state.ball.y);
      const selected = state.players.find(p => p.id === state.controlledId);
      indicator.position.x = selected.x; indicator.position.z = selected.y;
    }
  };
}
function buildGoal(scene, sign) {
  const x = sign * FIELD.length / 2, back = x + sign * 2.2, half = FIELD.goalWidth / 2 + 0.06;
  for (const z of [-half, half]) cylinder(scene, 0.06, FIELD.goalHeight + 0.06, [x, (FIELD.goalHeight + 0.06) / 2, z], '#f1f4ec', { roughness: 0.35, metalness: 0.25 });
  box(scene, [0.12,0.12,FIELD.goalWidth+0.24], [x,FIELD.goalHeight+0.06,0], '#f1f4ec', { roughness: 0.35, metalness: 0.25 });
  for (const z of [-half, half]) {
    cylinder(scene, 0.035, FIELD.goalHeight, [back, FIELD.goalHeight / 2, z], '#98a8a7');
    line3(scene, [[x,FIELD.goalHeight,z],[back,FIELD.goalHeight,z],[back,0,z],[x,0,z]], '#a4b7b4');
  }
  const points = [], segment = (a, b) => points.push(new THREE.Vector3(...a), new THREE.Vector3(...b));
  for (let z = -half; z <= half + 0.01; z += 0.37) {
    segment([back,0,z],[back,FIELD.goalHeight,z]); segment([x,FIELD.goalHeight,z],[back,FIELD.goalHeight,z]);
  }
  for (let y = 0; y <= FIELD.goalHeight; y += 0.3) {
    segment([back,y,-half],[back,y,half]);
    for (const z of [-half, half]) segment([x,y,z],[back,y,z]);
  }
  for (let depth = 0; depth <= 2.2; depth += 0.37) for (const z of [-half, half]) segment([x+sign*depth,0,z],[x+sign*depth,FIELD.goalHeight,z]);
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color:'#d4e1dd',transparent:true,opacity:0.64 }));
  scene.add(net);
}
function buildStands(scene) {
  const seatSections = [], groups = new Map();
  const addBox = (size,position,color,options={}, rotationX = 0) => {
    const key=JSON.stringify(options);
    if(!groups.has(key))groups.set(key,{options,items:[]});
    groups.get(key).items.push({size,position,color,rotationX});
  };
  for (const sign of [-1,1]) {
    const sidelineSeats = [], endSeats = [];
    seatSections.push(sidelineSeats, endSeats);
    addBox( [116,0.9,0.45], [0,0.4,sign*38], '#173453');
    addBox( [116,0.07,0.5], [0,0.9,sign*38], '#D4AF37');
    for (let row = 0; row < 8; row++) {
      addBox([119,0.9,1.7],[0,0.6+row*0.85,sign*(42+row*1.6)],'#555f68',{roughness:0.95});
      for (let col = 0; col < 132; col++) {
        const x = -57 + col * .87, z = sign * (41.9 + row * 1.6);
        if (col % 22 === 10) {
          addBox([1.53,.42,.77],[x+.43,1.21+row*.85,z+sign*.4],'#89959b',{roughness:.95});
        }
        if (col % 22 < 10 || col % 22 > 11) sidelineSeats.push([x,1.25+row*.85,z,sign,row,col]);
      }
    }
    for (let row = 0; row < 6; row++) {
      addBox([1.7,0.9,82],[sign*(61+row*1.6),0.6+row*0.85,0],'#555f68',{roughness:0.95});
      for (let col = 0; col < 90; col++) {
        const x = sign * (60.9 + row * 1.6), z = -39 + col * .87;
        if (col % 18 === 8) {
          addBox([.77,.42,1.53],[x+sign*.4,1.21+row*.85,z+.43],'#89959b',{roughness:.95});
        }
        if (col % 18 < 8 || col % 18 > 9) endSeats.push([x,1.25+row*.85,z,sign,row,col,true]);
      }
    }
    addBox([121,0.35,16],[0,12,sign*50],'#18293a',{metalness:0.45,roughness:0.5});
    for (const x of [-55,-28,0,28,55]) {
      addBox([.32,12,.32],[x,6,sign*53],'#6a7a81',{metalness:.7,roughness:.4});
      addBox([.19,.32,14.7],[x,11.68,sign*50],'#84939c',{metalness:.7,roughness:.4});
      addBox([.15, .15, 8.35], [x, 10.14, sign*49.25], '#677985', { metalness:.7 }, -sign * .37);
    }
  }
  const seatMaterial = material('#ffffff', { roughness: .74 });
  const seatGeometry = new THREE.BoxGeometry(.55,.12,.47);
  const backGeometry = new THREE.BoxGeometry(.55,.48,.075);
  const dummy = new THREE.Object3D();
  for (const seatPositions of seatSections) {
    const seats = new THREE.InstancedMesh(seatGeometry, seatMaterial, seatPositions.length);
    const backs = new THREE.InstancedMesh(backGeometry, seatMaterial, seatPositions.length);
    seatPositions.forEach(([x, y, z, sign, row, col, end], index) => {
      const color = new THREE.Color(col % 22 < 2 ? '#b49354' : row % 3 === 0 ? '#304b65' : '#406982');
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, end ? Math.PI / 2 : 0, 0);
      dummy.updateMatrix();
      seats.setMatrixAt(index, dummy.matrix);
      dummy.position.set(x + (end ? sign * .205 : 0), y + .23, z + (end ? 0 : sign * .205));
      dummy.updateMatrix();
      backs.setMatrixAt(index, dummy.matrix);
      seats.setColorAt(index, color);
      backs.setColorAt(index, color);
    });
    seats.receiveShadow = backs.receiveShadow = true;
    scene.add(seats, backs);
  }
  const masts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.12, .12, 18, 20),
    material('#526778', { metalness: .7 }), 4
  );
  let mastIndex = 0;
  for (const x of [-57,57]) for (const z of [-39,39]) {
    masts.setMatrixAt(mastIndex++, new THREE.Matrix4().makeTranslation(x, 9, z));
    addBox([3.3,1.7,0.35],[x,18,z],'#27384a');
    for(let i=0;i<5;i++) for(let j=0;j<2;j++) addBox([0.46,0.46,0.06],[x-1.3+i*0.65,17.6+j*0.7,z-Math.sign(z)*0.22],'#e8f2fa',{emissive:'#d7e9ff',emissiveIntensity:0.35,roughness:0.2});
  }
  masts.castShadow = masts.receiveShadow = true;
  scene.add(masts);
  for(const {items,options} of groups.values()) instancedBoxes(scene,items,options);
}
function makePlayer(face, kitGeometry, team, number, keeper = number === 1) {
  const root = new THREE.Group();
  root.scale.fromArray(BUILDS[(number + team * 3) % BUILDS.length]);
  const kit = material(keeper ? (team===0?'#D4AF37':'#22D3EE') : (team===0?'#2563EB':'#ef7022'), {roughness:0.92,metalness:0});
  const shorts = material(team===0?'#13223c':'#172334',{roughness:1,metalness:0});
  const sock = material(team===0?'#eaf0ef':'#ef7022',{roughness:1,metalness:0});
  const skin = material(['#70472f','#9f7150','#bd8b69','#60402d','#d7b090','#815739'][(number+team*3)%6],{roughness:0.92,metalness:0});
  const boot = material('#172024',{roughness:0.65,metalness:0});
  const mesh = (parent,geometry,mat,position) => { const m=new THREE.Mesh(geometry,mat);m.position.set(...position);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };
  const shirt = kit.clone();
  const torso = new THREE.Group();
  torso.name = 'torso-pivot';
  torso.position.y = .92;
  root.add(torso);
  const upperBody = new THREE.Group();
  upperBody.position.y = -torso.position.y;
  torso.add(upperBody);
  mesh(upperBody,kitGeometry.shirt,shirt,[0,0,0]).name = 'tailored-shirt';
  mesh(root,kitGeometry.waist,shorts,[0,0,0]);
  const collar = mesh(upperBody,kitGeometry.collar,shorts,[0,1.514,0]);
  // The sun shadow map resolves roughly 6 cm per texel; the shirt and neck supply the silhouette.
  collar.castShadow = false;
  mesh(upperBody,new THREE.CylinderGeometry(0.073,0.085,0.16,10),skin,[0,1.54,0]);
  const head = mesh(upperBody,face.head,skin,[0,1.562,0]);
  head.name = 'anatomical-head';
  head.scale.set(.97 + (number % 4) * .02, .98 + ((number + team) % 3) * .02, 1);
  const haircut = face.scalps[(number + team * 2) % face.scalps.length];
  const scalp = (number + team * 2) % 5
    ? mesh(head,haircut.close,face.hair[(number + team) % face.hair.length],[0,0,0])
    : undefined;
  if (scalp) scalp.name = 'player-hair';
  const eyeTransform = new THREE.Matrix4();
  const eyes = new THREE.InstancedMesh(face.eye, face.eyeMaterial, 2);
  eyes.setMatrixAt(0, eyeTransform.makeTranslation(-.0354, .0959, 0));
  eyes.setMatrixAt(1, eyeTransform.makeTranslation(.0354, .0959, 0));
  // Keep facial lighting while using the head mesh for the sun shadow silhouette.
  eyes.receiveShadow = true;
  head.add(eyes);
  const hips=[],knees=[],arms=[],elbows=[],hands=[];
  const glovePalm = material('#e3e2d7', { roughness: .82, metalness: 0 });
  for(const sign of [-1,1]) {
    const hip=new THREE.Group();hip.position.set(sign*0.115,LEG.hipHeight,0);root.add(hip);hips.push(hip);
    mesh(hip,kitGeometry.cuff,shorts,[0,0,0]);
    const knee = bindLimb(hip, kitGeometry.leg, skin, -LEG.thigh, .53, 'leg-skin', 'knee-joint');
    knees.push(knee);
    mesh(knee,kitGeometry.sock,sock,[0,0,0]);
    mesh(knee,kitGeometry.boot,boot,[0,-LEG.shin,LEG.toeOffset]).name = 'football-boot';
    const arm=new THREE.Group();arm.position.set(sign*.217,1.406,0);upperBody.add(arm);arms.push(arm);
    mesh(arm,kitGeometry.sleeve,kit,[0,0,0]);
    const elbow = bindLimb(arm, kitGeometry.arm, skin, ELBOW_HEIGHT, .63, 'arm-skin', 'elbow-joint');
    elbows.push(elbow);
    const hand = mesh(elbow,kitGeometry.hand,skin,[0,-.278,.006]);
    hand.name = 'player-hand';
    const glove = mesh(elbow,kitGeometry.glove,glovePalm,[0,-.278,.006]);
    glove.name = 'keeper-glove';
    mesh(glove,kitGeometry.gloveCuff,shorts,[0,.048,0]);
    const thumb = mesh(glove,kitGeometry.hand,glovePalm,[-sign*.034,-.001,.021]);
    thumb.scale.set(.42,.63,.66);
    thumb.rotation.z = -sign * .32;
    hands.push({ hand, glove });
  }
  return { root,head,scalp,haircut,torso,kit,shirt,hands,leftHip:hips[0],rightHip:hips[1],leftKnee:knees[0],rightKnee:knees[1],
    leftArm:arms[0],rightArm:arms[1],leftElbow:elbows[0],rightElbow:elbows[1] };
}

// Batch repeated static boxes without changing their geometry or material design.
function instancedBoxes(parent, items, options={}) {
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material('#ffffff',options),items.length);
  const transform=new THREE.Object3D();
  items.forEach((item,index)=>{
    transform.position.set(...item.position);transform.scale.set(...item.size);
    transform.rotation.x = item.rotationX ?? 0;
    transform.updateMatrix();
    mesh.setMatrixAt(index,transform.matrix);mesh.setColorAt(index,new THREE.Color(item.color));
  });
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
