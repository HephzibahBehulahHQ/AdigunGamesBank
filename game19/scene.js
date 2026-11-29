import { THREE, box, createStage, cylinder, fitStudioCamera } from '../shared/three-stage.js';

export function createEvidenceScene(canvas) {
  const stage = createStage({ canvas, position: [5, 9, 12], target: [1.5, -.8, 4], shadows: false });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#0c211c');
  scene.fog = new THREE.FogExp2('#0c211c', .046);
  box(scene, [9.8, .32, 5.4], [0, -.15, 0], '#4f433b', { roughness: .82 });
  box(scene, [9.48, .035, 5.08], [0, .02, 0], '#243c37', { roughness: .88 });
  for (const z of [-2.54, 2.54]) box(scene, [9.48, .05, .026], [0, .037, z], '#a68862');
  const lamp = new THREE.PointLight('#ffe4bd', 29, 12);
  lamp.position.set(-1.4, 2.8, 2);
  scene.add(lamp);

  const gallery = new THREE.Group();
  box(gallery, [3.9, .12, 2.6], [0, .09, 0], '#20292e', { metalness: .48 });
  for (const x of [-1.64, 1.64]) {
    cylinder(gallery, .26, .13, [x, .21, -.82], '#7d8e91', { metalness: .73 });
    box(gallery, [.49, .15, .55], [x, .21, -.43], '#6c787a', { metalness: .53 });
  }
  const fiber = new THREE.CatmullRomCurve3([
    [-.39, .22, .53], [-.05, .24, .77], [.27, .28, .54], [.65, .24, .7], [.95, .23, .48]
  ].map(point => new THREE.Vector3(...point)));
  gallery.add(new THREE.Mesh(new THREE.TubeGeometry(fiber, 36, .032, 8, false),
    new THREE.MeshStandardMaterial({ color: '#2564ce', roughness: .96 })));

  const station = new THREE.Group();
  box(station, [4.05, .34, 2.4], [0, .23, 0], '#37474c', { metalness: .5 });
  box(station, [3.58, .03, 1.91], [0, .41, 0], '#122622');
  for (let i = 0; i < 6; i++) {
    box(station, [.13, .025, .82], [-1.3 + i * .49, .44, .06], i === 3 ? '#eba86a' : '#62a995');
  }

  const archive = new THREE.Group();
  box(archive, [3.72, .17, 2.61], [0, .13, 0], '#553b32', { roughness: .94 });
  box(archive, [3.54, .14, 2.49], [0, .22, 0], '#d8c5a4', { roughness: .99 });
  box(archive, [.031, .017, 2.49], [0, .3, 0], '#766247');
  for (let row = -4; row < 5; row++) {
    for (const x of [-.87, .87]) box(archive, [1.42, .005, .015], [x, .297, row * .22], '#9a8669');
  }
  box(archive, [.68, .01, .063], [.79, .306, .43], '#283847');
  const items = { gallery, station, archive };
  scene.add(...Object.values(items));

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 47, minimumAspect: .76 });
    stage.render();
  }
  const resized = new ResizeObserver(draw);
  resized.observe(canvas);
  return {
    show(id) {
      for (const [key, item] of Object.entries(items)) item.visible = key === id;
      canvas.dataset.evidence = id;
      draw();
    },
    dispose() {
      resized.disconnect();
      stage.dispose();
    }
  };
}
