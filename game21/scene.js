import { THREE, box, createStage, cylinder } from '../shared/three-stage.js';
import { COVER, MAP } from './engine.js';

export function createArenaTerrain(canvas) {
  const stage = createStage({ canvas, shadows: false });
  const { scene, renderer } = stage;
  scene.background = new THREE.Color('#08121d');
  const camera = new THREE.OrthographicCamera(-500, 500, 350, -350, 1, 900);
  camera.position.set(MAP.cx, 500, MAP.cy);
  camera.up.set(0, 0, -1);
  camera.lookAt(MAP.cx, 0, MAP.cy);
  box(scene, [MAP.width, 8, MAP.height], [MAP.cx, -4, MAP.cy], '#203842', { roughness: .94 });
  for (let y = 50; y < MAP.height; y += 50) {
    box(scene, [MAP.width, .07, y === MAP.cy ? 2 : .75], [MAP.cx, .044, y], '#34505c');
  }
  for (let x = 50; x < MAP.width; x += 50) {
    box(scene, [x === MAP.cx ? 2 : .75, .07, MAP.height], [x, .044, MAP.cy], '#34505c');
  }
  for (const { x, y, w, h } of COVER) {
    box(scene, [w + 10, .06, h + 12], [x + w / 2 + 4, .12, y + h / 2 + 6], '#14242d');
    box(scene, [w, 18, h], [x + w / 2, 9, y + h / 2], '#526c7a', { metalness: .52, roughness: .49 });
    box(scene, [w - 9, .91, h - 9], [x + w / 2, 18.25, y + h / 2], '#304753', { metalness: .38 });
    for (const dx of [4, w - 4]) for (const dy of [4, h - 4]) {
      cylinder(scene, 1.55, .8, [x + dx, 18.48, y + dy], '#a6b8bd', { metalness: .7, roughness: .32 });
    }
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .013, 7, 120),
    new THREE.MeshBasicMaterial({ color: '#a84065', transparent: true, opacity: .47 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(MAP.cx, 22, MAP.cy);
  scene.add(ring);
  let lastWidth, lastHeight, lastRadius;

  return {
    draw(width, height, scale, radius) {
      if (!width || !height || !scale) return;
      const sizeChanged = lastWidth !== width || lastHeight !== height || canvas.width !== width || canvas.height !== height;
      if (!sizeChanged && radius === lastRadius) return;
      if (sizeChanged) {
        renderer.setSize(width, height, false);
        camera.left = -(camera.right = width / scale / 2);
        camera.bottom = -(camera.top = height / scale / 2);
        camera.updateProjectionMatrix();
        const gl = renderer.getContext();
        canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
        lastWidth = width;
        lastHeight = height;
      }
      ring.scale.set(radius, radius, 72);
      lastRadius = radius;
      renderer.render(scene, camera);
    },
    dispose: stage.dispose
  };
}
