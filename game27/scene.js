import { THREE, box, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { TRAIL, trailSection } from './engine.js';

function altitude(distance) {
  let start = 0, height = 0;
  for (const segment of TRAIL) {
    height += Math.max(0, Math.min(segment.end, distance) - start) * segment.grade;
    start = segment.end;
  }
  return height;
}

export function createTrailScene(canvas) {
  const stage = createStage({ canvas });
  const { camera, scene } = stage;
  scene.background = new THREE.Color('#25374e');
  scene.fog = new THREE.Fog('#25374e', 42, 125);
  stage.light.color.set('#d7e5ff');
  stage.light.position.set(-16, 30, -20);
  const vertices = [], faces = [];
  const columns = [-92, -26, -5, -2.4, 2.4, 5, 26, 92];
  for (let row = 0; row <= 65; row++) {
    const z = row * 2 - 14;
    const camber = trailSection(z).camber;
    columns.forEach((x, col) => {
      const shoulder = Math.abs(x) > 2.4 ? Math.sin(z / 8 + col * 2.4) * Math.min(Math.abs(x) / 6, 4) : 0;
      const crossSlope = Math.max(-2.4, Math.min(2.4, x)) * camber * .18;
      vertices.push(x, altitude(z) + crossSlope + shoulder, z);
      if (row > 0 && col > 0) {
        const index = row * columns.length + col;
        const above = index - columns.length;
        faces.push(above - 1, index - 1, above, above, index - 1, index);
      }
    });
  }
  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  terrain.setIndex(faces);
  terrain.computeVertexNormals();
  const slope = new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ color: '#8d785e', roughness: .95 }));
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
  scene.add(gate);
  for (let board = 0; board < 10; board++) {
    box(gate, [.25, 1.72, .09], [(board - 4.5) * .26, 0, 0],
      ['#6b4c37', '#75513a', '#654631'][board % 3], { roughness: .94 });
  }
  for (const side of [-1, 1]) box(gate, [.16, 2.05, .23], [side * 1.38, 0, 0], '#543b2c');
  for (const height of [-.49, .5]) box(gate, [2.7, .14, .13], [0, height, -.08], '#866044');
  box(gate, [2.6, .085, .14], [0, .08, -.19], '#554338', { roughness: .6 });
  let run;
  function draw(state) {
    run = state;
    const rise = altitude(state.distance);
    gate.position.set(0, rise + 1.3, state.distance);
    gate.rotation.z = state.lean;
    camera.position.set(0, rise + 3.2, state.distance - 4.15);
    camera.lookAt(0, rise + 1.9, state.distance + 3.2);
    fitStudioCamera(camera, canvas, { verticalFov: 50, minimumAspect: .88 });
    stage.render();
  }
  const resized = new ResizeObserver(() => { if (run) draw(run); });
  resized.observe(canvas);
  return { draw, dispose() { resized.disconnect(); stage.dispose(); } };
}
