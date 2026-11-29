import { THREE, box, createStage, cylinder, fitStudioCamera, material } from '../shared/three-stage.js';

export function createPulseScene(canvas, colors) {
  const stage = createStage({ canvas, position: [0, 10, 14], target: [0, 0, 4], shadows: false });
  const { scene, camera } = stage;
  scene.background = new THREE.Color('#0a1022');
  scene.add(new THREE.GridHelper(54, 54, '#353b62', '#1b2944'));
  const bench = box(scene, [13.8, .35, 3.75], [0, .16, -.6], '#1b243c',
    { metalness: .48, roughness: .44 });
  bench.receiveShadow = false;
  const modules = colors.map((color, index) => {
    const x = (index - 2.5) * 2.1;
    const module = new THREE.Group();
    module.position.set(x, .34, -.6);
    scene.add(module);
    cylinder(module, .66, .17, [0, .09, 0], '#485273', { metalness: .6 });
    cylinder(module, .57, .13, [0, .22, 0], '#151c32');
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(.44, 1),
      material(color, { emissive: color, emissiveIntensity: .09, roughness: .23, metalness: .32 }));
    shell.position.set(0, .67, 0);
    module.add(shell);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.52, .035, 8, 36),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .27 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .31;
    module.add(ring);
    return { shell, ring };
  });
  for (const z of [-2.13, .93]) box(scene, [12.8, .03, .045], [0, .35, z], '#6e92bd');

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const bufferWidth = Math.round(width * density), bufferHeight = Math.round(height * density);
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      stage.renderer.setSize(bufferWidth, bufferHeight, false);
      const gl = stage.renderer.getContext();
      canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    }
    fitStudioCamera(camera, canvas, { verticalFov: 51, minimumAspect: .92 });
    stage.render();
  }

  const resized = new ResizeObserver(draw);
  resized.observe(canvas);
  return {
    setPulse(digit) {
      modules.forEach(({ shell, ring }, index) => {
        const active = digit === index + 1;
        shell.material.emissiveIntensity = active ? 2.7 : .09;
        ring.material.opacity = active ? 1 : .27;
      });
      canvas.dataset.pulse = String(digit ?? '');
      draw();
    },
    dispose() { resized.disconnect(); stage.dispose(); }
  };
}
