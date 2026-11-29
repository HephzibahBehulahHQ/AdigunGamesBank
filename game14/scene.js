import { THREE, box, createStage, fitStudioCamera } from '../shared/three-stage.js';

function createPrizeStage(canvas, source, prize, restart) {
  const stage = createStage({ canvas, position: [2.5, 10, 16], target: [.55, 0, 3], shadows: false });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#110e22');
  scene.fog = new THREE.FogExp2('#110e22', .035);
  const room = new THREE.GridHelper(60, 60, '#40335c', '#242039');
  room.position.y = -.3;
  scene.add(room);
  const steps = Array.from({ length: 15 }, (_, index) => {
    const angle = (index - 7) * .133;
    const height = .24 + index * .14;
    const x = Math.sin(angle) * 7.5;
    const z = Math.cos(angle) * 7.5 - 8.7;
    const block = new THREE.Group();
    block.position.set(x, 0, z);
    block.rotation.y = angle;
    scene.add(block);
    box(block, [.87, height, 1.62], [0, height * .5, 0], '#2a2646', { metalness: .58 });
    return box(block, [.81, .05, 1.55], [0, height + .025, 0], '#4c426b',
      { metalness: .32, roughness: .42, emissive: '#251d44', emissiveIntensity: .22 });
  });

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * scale), h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 49, minimumAspect: 1 });
    const rungs = Array.from(source.children).reverse();
    const finished = !restart.hidden;
    const current = finished ? -1 : rungs.findIndex(node => node.classList.contains('current'));
    const earned = rungs.findIndex(node => node.textContent.endsWith(' ' + prize.textContent));
    for (const [index, step] of steps.entries()) {
      const next = index === current;
      const banked = finished && index === earned;
      const safe = rungs[index]?.classList.contains('safe');
      const color = banked ? '#91ecc5' : next ? '#ffe0a0' : safe ? '#7aaea1' : index <= earned ? '#a891cf' : '#544b74';
      step.material.color.set(color);
      step.material.emissive.set(color);
      step.material.emissiveIntensity = next || banked ? .71 : .14;
    }
    canvas.dataset.rung = String(current + 1);
    canvas.dataset.banked = finished ? String(earned + 1) : '';
    stage.render();
  }
  const resized = new ResizeObserver(draw);
  resized.observe(canvas);
  const updated = new MutationObserver(draw);
  updated.observe(source, { childList: true });
  updated.observe(prize, { childList: true });
  updated.observe(restart, { attributes: true, attributeFilter: ['hidden'] });
  canvas.addEventListener('stage-lost', () => {
    resized.disconnect();
    updated.disconnect();
    stage.dispose();
    canvas.hidden = true;
  }, { once: true });
  draw();
}

const canvas = document.getElementById('prize-stage');
if (window.WebGL2RenderingContext) {
  try {
    canvas.hidden = false;
    createPrizeStage(canvas, document.getElementById('rungs'), document.getElementById('prize'),
      document.getElementById('next'));
  } catch {
    canvas.hidden = true;
  }
}
