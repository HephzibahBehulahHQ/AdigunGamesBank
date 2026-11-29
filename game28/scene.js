import { THREE, box, createStage } from '../shared/three-stage.js';
import { PATHS } from './engine.js';

const stops = {
  market: [-10, 15],
  terraces: [10, 15],
  courtyard: [-10, 0],
  stair: [10, 0],
  shelter: [0, -16]
};

export function createThebezScene(canvas) {
  const stage = createStage({ canvas, shadows: true });
  const camera = new THREE.OrthographicCamera(-20, 20, 22, -22, .1, 200);
  camera.position.set(0, 43, 48);
  camera.lookAt(0, 0, 0);
  const { scene } = stage;
  scene.background = new THREE.Color('#292936');
  stage.light.position.set(-18, 32, 17);
  const ground = box(scene, [145, 1, 130], [0, -.6, 0], '#78604b', { roughness: 1 });
  ground.receiveShadow = true;

  const paths = PATHS.map(({ from, to }) => {
    const [x0, z0] = stops[from], [x1, z1] = stops[to];
    const dx = x1 - x0, dz = z1 - z0;
    const passage = box(scene, [.9, .04, Math.hypot(dx, dz)], [(x0 + x1) / 2, -.05, (z0 + z1) / 2], '#c89c6f');
    passage.rotation.y = Math.atan2(dx, dz);
    return passage;
  });

  const builds = new THREE.Group();
  scene.add(builds);
  const stone = '#9f7c5f';
  box(builds, [6.8, 4.7, 5.6], [0, 2.35, -16], stone).castShadow = true;
  box(builds, [7.2, .45, 6], [0, 4.7, -16], '#b49173').castShadow = true;
  for (const x of [-2.8, -1.4, 0, 1.4, 2.8]) {
    for (const z of [-18.62, -13.38]) box(builds, [.67, .7, .5], [x, 5.17, z], stone).castShadow = true;
  }
  box(builds, [1.05, 1.64, .14], [0, .82, -13.16], '#453b3d');
  for (let index = 0; index < 3; index++) {
    const x = -12.2 + index * 2.2;
    box(builds, [1.6, .65, 1.25], [x, .33, 15], '#695044');
    const shade = box(builds, [1.98, .12, 1.68], [x, 1.03, 14.8],
      ['#a8553c', '#d5b178', '#637d74'][index]);
    shade.rotation.x = .21;
    shade.castShadow = true;
    box(builds, [5, .3 + index * .32, .9], [10, .15 + index * .16, 14 + index], stone).castShadow = true;
  }
  box(builds, [5.8, .15, 5.1], [-10, 0, 0], '#b79570');
  for (let index = 0; index < 5; index++) {
    box(builds, [3.5, .14 + index * .18, .53], [10, .07 + index * .09, 1.35 - index * .54], stone);
  }

  const point = new THREE.Vector3();
  let assignment;
  let refresh;
  function draw(allocations, limits) {
    assignment = allocations;
    const { clientWidth: width, clientHeight: height } = canvas;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const bufferWidth = Math.max(1, Math.round(width * density));
    const bufferHeight = Math.max(1, Math.round(height * density));
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      stage.renderer.setSize(bufferWidth, bufferHeight, false);
      const gl = stage.renderer.getContext();
      canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    }
    const aspect = width / Math.max(1, height);
    const halfWidth = Math.max(19, aspect * 21);
    const halfHeight = halfWidth / Math.max(.01, aspect);
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    camera.updateProjectionMatrix();
    paths.forEach((path, index) => {
      path.material.color.set(allocations[PATHS[index].id] ? '#ffd384' : limits[index] === 0 ? '#65514a' : '#b7906b');
    });
    stage.renderer.render(scene, camera);
    return Object.fromEntries(Object.entries(stops).map(([id, [x, z]]) => {
      const y = id === 'shelter' ? 5.7 : 1.5;
      point.set(x, y, z).project(camera);
      return [id, [(point.x + 1) * width / 2, (1 - point.y) * height / 2]];
    }));
  }
  const resize = new ResizeObserver(() => { if (assignment) refresh?.(); });
  resize.observe(canvas);
  return {
    draw,
    onResize(callback) { refresh = callback; },
    dispose() { resize.disconnect(); stage.dispose(); }
  };
}
