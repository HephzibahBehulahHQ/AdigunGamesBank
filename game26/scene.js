import { THREE, box, createStage, fitStudioCamera } from '../shared/three-stage.js';
import { DEPOT, DISTRICT, WORKSHOP } from './engine.js';

function buildBlock(scene, block, index) {
  const width = block.x1 - block.x0, depth = block.z1 - block.z0;
  const x = (block.x0 + block.x1) / 2, z = (block.z0 + block.z1) / 2;
  const height = 8 + index % 3 * 3;
  const shell = box(scene, [width, height, depth], [x, height / 2, z],
    ['#b9a68f', '#87989c', '#a08774'][index % 3], { roughness: .88 });
  shell.castShadow = shell.receiveShadow = true;
  box(scene, [width, .28, depth], [x, height + .14, z], '#48505a');
  box(scene, [width, .16, depth], [x, 1.9, z], '#5a5e5d');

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

export function createDistrictScene(canvas) {
  const stage = createStage({ canvas, position: [0, 1.66, 0], target: [0, 1.4, 1] });
  const { camera, scene } = stage;
  scene.background = new THREE.Color('#91aebd');
  scene.fog = new THREE.Fog('#91aebd', 72, 200);
  const ground = box(scene, [146, .35, 118], [0, -.185, 0], '#59605f');
  ground.receiveShadow = true;
  DISTRICT.blocks.forEach((block, index) => buildBlock(scene, block, index));
  for (let x = -67; x <= 67; x += 6) box(scene, [3, .008, .13], [x, 0, 0], '#dcd1a7');
  const depot = makeBeacon(scene, DEPOT, '#ffe7a0');
  const workshop = makeBeacon(scene, WORKSHOP, '#80f0d6');
  let currentRun, currentYaw;
  function draw(run, yaw) {
    currentRun = run;
    currentYaw = yaw;
    depot.visible = run.mission === 'collect';
    workshop.visible = run.mission === 'deliver';
    camera.position.set(run.x, 1.66, run.z);
    camera.lookAt(run.x + Math.sin(yaw), 1.58, run.z + Math.cos(yaw));
    fitStudioCamera(camera, canvas, { verticalFov: 61, minimumAspect: .85 });
    stage.render();
  }
  const resize = new ResizeObserver(() => { if (currentRun) draw(currentRun, currentYaw); });
  resize.observe(canvas);
  return { draw, dispose() { resize.disconnect(); stage.dispose(); } };
}
