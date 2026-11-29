import { THREE, createStage } from '../shared/three-stage.js';

export function createMarketScene(canvas) {
  const stage = createStage({ canvas, shadows: false });
  const { renderer, scene } = stage;
  scene.background = new THREE.Color('#081622');
  const camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 400);
  camera.position.z = 160;

  const segments = new THREE.Group();
  // Oblique projection preserves the chart coordinates on z=0 while
  // exposing the depth of the slab behind its measured front trace.
  segments.matrixAutoUpdate = false;
  segments.matrix.set(1, 0, -.85, 0, 0, 1, .46, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  scene.add(segments);
  const slabMaterial = new THREE.MeshStandardMaterial({ roughness: .48, metalness: .34 });
  const slab = new THREE.Mesh(new THREE.BufferGeometry(), slabMaterial);
  segments.add(slab);
  const traceMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
  const trace = new THREE.Mesh(new THREE.BufferGeometry(), traceMaterial);
  segments.add(trace);
  const marker = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), traceMaterial);
  segments.add(marker);

  return {
    draw(width, height, bottom, points, color) {
      const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
      renderer.setSize(Math.round(width * density), Math.round(height * density), false);
      const gl = renderer.getContext();
      canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
      camera.right = width;
      camera.top = height;
      camera.updateProjectionMatrix();
      const coordinates = points.map(([x, y]) => new THREE.Vector3(x, height - y, 0));
      const last = coordinates.at(-1);
      marker.position.copy(last);
      traceMaterial.color.set(color);
      slabMaterial.color.set(color).multiplyScalar(.36);
      slab.visible = trace.visible = coordinates.length > 1;
      if (slab.visible) {
        const floor = height - bottom;
        const profile = new THREE.Shape();
        profile.moveTo(coordinates[0].x, floor);
        for (const point of coordinates) profile.lineTo(point.x, point.y);
        profile.lineTo(last.x, floor);
        profile.closePath();
        slab.geometry.dispose();
        slab.geometry = new THREE.ExtrudeGeometry(profile, { depth: 12, bevelEnabled: false });
        slab.geometry.translate(0, 0, -12);
        const positions = [], indices = [];
        for (let i = 1; i < coordinates.length; i++) {
          const from = coordinates[i - 1], to = coordinates[i];
          const offset = new THREE.Vector2(from.y - to.y, to.x - from.x).normalize().multiplyScalar(1.4);
          const start = positions.length / 3;
          positions.push(from.x - offset.x, from.y - offset.y, 1, to.x - offset.x, to.y - offset.y, 1,
            to.x + offset.x, to.y + offset.y, 1, from.x + offset.x, from.y + offset.y, 1);
          indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
        }
        trace.geometry.dispose();
        trace.geometry = new THREE.BufferGeometry();
        trace.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        trace.geometry.setIndex(indices);
      }
      renderer.render(scene, camera);
    },
    dispose: stage.dispose
  };
}
