import { THREE, box, createStage, fitStudioCamera } from '../shared/three-stage.js';

export function createScoreStage(canvas) {
  const stage = createStage({ canvas, position: [4.4, 7.3, 14], target: [.8, -.5, 3], shadows: false });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#091523');
  scene.fog = new THREE.FogExp2('#091523', .038);
  box(scene, [11.8, .36, 4.6], [0, -.17, -.7], '#222f42', { metalness: .57, roughness: .46 });
  box(scene, [11.48, .04, 4.22], [0, .02, -.7], '#172637', { roughness: .68 });
  box(scene, [11.2, .08, .042], [0, .07, 1.47], '#87aeca', { emissive: '#376384', emissiveIntensity: .48 });
  const tracks = ['logic', 'evidence', 'rhetoric'].map((metric, index) => {
    const x = (index - 1) * 3.43;
    box(scene, [2.66, .08, 1.62], [x, .085, -.61], '#283d55', { metalness: .34 });
    const bars = [
      ['player', x - .48, '#57c9e2'],
      ['ai', x + .48, '#eda962']
    ].map(([side, location, color]) => {
      box(scene, [.77, .06, .92], [location, .152, -.61], color, { metalness: .5 });
      const bar = box(scene, [.68, 1, .8], [location, .2, -.61], color,
        { metalness: .29, roughness: .34, emissive: color, emissiveIntensity: .13 });
      return { side, bar };
    });
    const plate = document.createElement('canvas');
    plate.width = 384;
    plate.height = 96;
    const ink = plate.getContext('2d');
    ink.fillStyle = '#b9ccd8';
    ink.font = 'bold 55px system-ui';
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    ink.fillText(metric.toUpperCase(), 192, 48);
    const legend = new THREE.CanvasTexture(plate);
    legend.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(2.48, .62),
      new THREE.MeshBasicMaterial({ map: legend, transparent: true, depthWrite: false }));
    label.rotation.x = -Math.PI / 2;
    label.position.set(x, .096, .87);
    scene.add(label);
    return { metric, bars, legend };
  });

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 47, minimumAspect: 1 });
    stage.render();
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  return {
    show(round) {
      for (const { metric, bars } of tracks) {
        for (const { side, bar } of bars) {
          bar.visible = Boolean(round);
          const height = (round?.[side][metric] ?? 0) * .027;
          bar.scale.y = height;
          bar.position.y = .184 + height / 2;
        }
      }
      canvas.dataset.round = String(round?.round ?? 0);
      draw();
    },
    dispose() {
      observer.disconnect();
      for (const { legend } of tracks) legend.dispose();
      stage.dispose();
    }
  };
}
