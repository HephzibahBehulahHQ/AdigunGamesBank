import { THREE, box, createStage, fitStudioCamera, material } from '../shared/three-stage.js';

export function createCortexScene(canvas) {
  const stage = createStage({ canvas, position: [0, 11, 8], target: [0, 0, 0], shadows: false });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#080c19');
  scene.fog = new THREE.FogExp2('#080c19', .048);
  scene.add(new THREE.GridHelper(80, 80, '#38415e', '#1b243b'));
  const rack = new THREE.Group();
  scene.add(rack);
  box(rack, [13.4, .42, 6.7], [0, .22, 0], '#202b45', { metalness: .65, roughness: .35 });
  box(rack, [12.95, .06, 6.28], [0, .46, 0], '#131b2d', { metalness: .45 });
  const fastener = new THREE.CylinderGeometry(.081, .081, .045, 6);
  const steel = material('#637b9b', { metalness: .66, roughness: .27 });
  for (const x of [-6.43, 6.43]) {
    box(rack, [.15, .075, 6.13], [x, .51, 0], '#647a9a', { metalness: .52 });
    for (const z of [-2.8, 0, 2.8]) {
      const bolt = new THREE.Mesh(fastener, steel);
      bolt.position.set(x, .563, z);
      rack.add(bolt);
    }
  }
  for (const z of [-3.03, 3.03]) box(rack, [12.6, .05, .032], [0, .506, z], '#334f73');
  const displays = [];
  const face = new THREE.PlaneGeometry(1.63, 1.12);
  face.rotateX(-Math.PI / 2);
  const casing = new THREE.BoxGeometry(1.88, .32, 1.42);
  const alloy = material('#3d4b68', { metalness: .7, roughness: .33 });
  for (let index = 0; index < 9; index++) {
    const tile = new THREE.Group();
    const housing = new THREE.Mesh(casing, alloy);
    const image = document.createElement('canvas');
    image.width = 384;
    image.height = 256;
    const ink = image.getContext('2d');
    if (!ink) throw new Error('Puzzle display unavailable');
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const screen = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false }));
    screen.position.y = .161;
    tile.add(housing, screen);
    rack.add(tile);
    displays.push({ tile, ink, texture });
  }

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const bufferWidth = Math.round(width * density), bufferHeight = Math.round(height * density);
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) renderer.setSize(bufferWidth, bufferHeight, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 46, minimumAspect: 1.31 });
    stage.render();
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  canvas.addEventListener('stage-lost', () => {
    observer.disconnect();
    for (const { texture } of displays) texture.dispose();
    stage.dispose();
  }, { once: true });

  return rows => {
    let index = 0;
    for (const [row, values] of rows.entries()) {
      for (const [column, value] of values.entries()) {
        const { tile, ink, texture } = displays[index++];
        tile.visible = true;
        const spacing = values.length === 6 ? 2.06 : 2.43;
        tile.position.set((column - (values.length - 1) / 2) * spacing, .66, (row - (rows.length - 1) / 2) * 1.63);
        const missing = value === '?';
        const glow = missing ? '#ffbe82' : '#bce5ff';
        ink.fillStyle = missing ? '#382631' : '#0d2030';
        ink.fillRect(0, 0, 384, 256);
        ink.strokeStyle = missing ? '#b47857' : '#38607a';
        ink.lineWidth = 4;
        ink.strokeRect(9, 9, 366, 238);
        ink.fillStyle = glow;
        ink.font = '700 152px system-ui';
        ink.textAlign = 'center';
        ink.textBaseline = 'middle';
        ink.fillText(String(value), 192, 128, 340);
        texture.needsUpdate = true;
      }
    }
    for (; index < displays.length; index++) displays[index].tile.visible = false;
    draw();
  };
}
