import { THREE, box, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { TRAIL, trailSection } from './engine.js';
import headMesh from './character-head.json' with { type: 'json' };

function altitude(distance) {
  let start = 0, height = 0;
  for (const segment of TRAIL) {
    height += Math.max(0, Math.min(segment.end, distance) - start) * segment.grade;
    start = segment.end;
  }
  return height;
}

function makeCarrier(scene) {
  const root = new THREE.Group();
  root.name = 'samson';
  scene.add(root);
  const skin = new THREE.MeshStandardMaterial({ color: '#94644d', roughness: .88 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#8b674e', roughness: 1 });
  const leather = new THREE.MeshStandardMaterial({ color: '#45302b', roughness: .94 });
  const hair = new THREE.MeshStandardMaterial({ color: '#2f2523', roughness: .95 });
  const oval = new THREE.SphereGeometry(1, 14, 10);
  function part(parent, geometry, finish, position, scale = [1, 1, 1]) {
    const mesh = new THREE.Mesh(geometry, finish);
    mesh.position.fromArray(position);
    mesh.scale.fromArray(scale);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const torso = new THREE.Group();
  torso.position.y = .83;
  root.add(torso);
  const tunic = new THREE.LatheGeometry([[.22,-.19],[.20,0],[.16,.15],[.21,.37],[.235,.57],[.21,.64],[.085,.69]]
    .map(([radius, y]) => new THREE.Vector2(radius, y)), 24).scale(1, 1, .7);
  part(torso, tunic, cloth, [0, 0, 0]);
  part(torso, new THREE.TorusGeometry(.171, .018, 8, 24).rotateX(Math.PI / 2).scale(1, 1, .72), leather, [0, .15, 0]);
  const head = new THREE.BufferGeometry();
  head.setAttribute('position', new THREE.Float32BufferAttribute(headMesh.positions, 3));
  head.setIndex(headMesh.indices);
  head.computeVertexNormals();
  part(torso, head, skin, [0, .68, 0]);
  part(torso, oval, hair, [0, .835, -.036], [.105, .105, .09]);
  for (let lock = 0; lock < 7; lock++) {
    const angle = Math.PI + lock * Math.PI / 6;
    const strand = part(torso, oval, hair, [.083 * Math.cos(angle), .735 - lock % 2 * .014, -.05 + .05 * Math.sin(angle)], [.019, .127, .022]);
    strand.rotation.z = .18 * Math.cos(angle);
  }
  const feet = [];
  for (const side of [-1, 1]) {
    part(torso, oval, skin, [side * .252, .51, .047], [.077, .146, .076]).rotation.z = side * .34;
    const forearm = part(torso, oval, skin, [side * .30, .633, .12], [.047, .135, .05]);
    forearm.rotation.x = .82;
    part(torso, oval, skin, [side * .30, .735, .205], [.055, .061, .052]);
    const leg = new THREE.Group();
    leg.position.set(side * .105, .76, 0);
    root.add(leg);
    part(leg, oval, skin, [0, -.29, 0], [.07, .27, .067]);
    part(leg, oval, skin, [0, -.56, .019], [.057, .204, .055]);
    part(leg, oval, leather, [0, -.711, .063], [.065, .041, .12]);
    feet.push(leg);
  }
  return { root, torso, feet };
}

function trailTexture() {
  const side = 128, pixels = new Uint8Array(side * side * 4);
  let seed = 25417;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = seed >>> 26;
    const mottling = 13 * Math.cos(x * Math.PI / 16) * Math.sin(y * Math.PI / 8);
    const tone = Math.round(145 + grain + mottling);
    pixels.set([tone + 6, tone + 1, tone - 5, 255], (y * side + x) * 4);
  }
  const texture = new THREE.DataTexture(pixels, side, side);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createTrailScene(canvas) {
  const stage = createStage({ canvas, matchViewport: true });
  const { camera, scene } = stage;
  scene.background = new THREE.Color('#25374e');
  scene.fog = new THREE.Fog('#25374e', 42, 125);
  stage.light.color.set('#d7e5ff');
  stage.light.intensity = 1.75;
  stage.light.position.set(-16, 30, -20);
  scene.children.find(child => child.isHemisphereLight).intensity = 1.75;
  const vertices = [], faces = [], uv = [], colors = [];
  const columns = [-92, -26, -5, -2.75, -2.4, 2.4, 2.75, 5, 26, 92];
  const track = new THREE.Color('#c6b79f'), shoulderColor = new THREE.Color('#958b7c');
  for (let row = 0; row <= 65; row++) {
    const z = row * 2 - 14;
    const camber = trailSection(z).camber;
    columns.forEach((x, col) => {
      const shoulder = Math.abs(x) > 2.75 ? Math.sin(z / 8 + Math.abs(x) * .91) * Math.min(Math.abs(x) / 6, 4) : 0;
      const crossSlope = Math.max(-2.4, Math.min(2.4, x)) * camber * .18;
      vertices.push(x, altitude(z) + crossSlope + shoulder, z);
      uv.push(x / 2, z / 2);
      const tint = Math.abs(x) <= 2.4 ? track : shoulderColor;
      colors.push(tint.r, tint.g, tint.b);
      if (row > 0 && col > 0) {
        const index = row * columns.length + col;
        const above = index - columns.length;
        faces.push(above - 1, index - 1, above, above, index - 1, index);
      }
    });
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  terrain.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrain.setIndex(faces);
  terrain.computeVertexNormals();
  const gravel = trailTexture();
  const slope = new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ vertexColors: true, map: gravel, roughness: .95 }));
  slope.receiveShadow = true;
  scene.add(slope);
  for (let distance = 3; distance <= 90; distance += 6) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.66, 0),
      new THREE.MeshStandardMaterial({ color: '#5d5147', roughness: 1 }));
    rock.position.set(distance % 12 === 3 ? -3.3 : 3.5, altitude(distance) + .2, distance);
    rock.rotation.y = distance * .83;
    rock.scale.set(1.4, .8, 1);
    scene.add(rock);
  }

  const gate = new THREE.Group();
  gate.name = 'ascent-gate';
  scene.add(gate);
  for (let board = 0; board < 10; board++) {
    box(gate, [.25, 1.72, .09], [(board - 4.5) * .26, 0, 0],
      ['#6b4c37', '#75513a', '#654631'][board % 3], { roughness: .94 });
  }
  for (const side of [-1, 1]) box(gate, [.16, 2.05, .23], [side * 1.38, 0, 0], '#543b2c');
  for (const height of [-.49, .5]) box(gate, [2.7, .14, .13], [0, height, -.08], '#866044');
  box(gate, [2.6, .085, .14], [0, .08, -.19], '#554338', { roughness: .6 });
  gate.traverse(part => { if (part.isMesh) part.castShadow = true; });
  const carrier = makeCarrier(scene);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let run, fallFrame = 0, fall = 0;
  function paint(state) {
    const rise = altitude(state.distance);
    const dropped = state.phase === 'dropped';
    gate.position.set(-Math.sign(state.lean) * .42 * fall,
      rise + THREE.MathUtils.lerp(2.11, .31, fall), state.distance + .35 * fall);
    gate.rotation.x = Math.PI / 2 * fall;
    gate.rotation.z = THREE.MathUtils.lerp(state.lean, Math.sign(state.lean) * Math.PI / 2, fall);
    const footfall = reducedMotion.matches || state.phase !== 'carrying' ? 0 : Math.sin(state.distance * 5.7) * .34;
    carrier.root.position.set(0, altitude(state.distance - .38) + Math.abs(footfall) * .018, state.distance - .38);
    carrier.torso.rotation.z = dropped ? 0 : state.lean * .42;
    carrier.torso.rotation.x = .075 + state.fatigue * .11;
    carrier.feet[0].rotation.x = footfall;
    carrier.feet[1].rotation.x = -footfall;
    camera.position.set(2.6, rise + 3.15, state.distance - 4.45);
    camera.lookAt(0, rise + 1.6, state.distance + 1.65);
    fitStudioCamera(camera, canvas, { verticalFov: 50, minimumAspect: .88 });
    stage.render();
  }
  function draw(state) {
    const fell = state.phase === 'dropped' && run === state && fall === 0 && !fallFrame;
    if (run !== state) {
      cancelAnimationFrame(fallFrame);
      fallFrame = 0;
      fall = state.phase === 'dropped' ? 1 : 0;
    } else if (fell) {
      if (reducedMotion.matches) fall = 1;
      else {
        const started = performance.now();
        const settle = time => {
          const progress = reducedMotion.matches ? 1 : THREE.MathUtils.clamp((time - started) / 500, 0, 1);
          fall = progress * progress;
          paint(state);
          fallFrame = progress < 1 ? requestAnimationFrame(settle) : 0;
        };
        fallFrame = requestAnimationFrame(settle);
      }
    }
    run = state;
    paint(state);
  }
  const resized = new ResizeObserver(() => { if (run) draw(run); });
  resized.observe(canvas);
  return { draw, dispose() { cancelAnimationFrame(fallFrame); resized.disconnect(); stage.dispose(); gravel.dispose(); } };
}
