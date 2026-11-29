import { THREE, createStage, fitStudioCamera } from '../shared/three-stage.js';

function elevation(x, z) {
  const valley = 8 * Math.exp(-((x / 37) ** 2));
  const ranges = Math.max(0, -z - 8) * .14;
  const ridge = 2.7 * Math.sin(x * .072 + z * .043) + 1.6 * Math.cos(x * .13 - z * .085);
  const shelves = 2.1 * Math.sin(.19 * z + .83 * Math.sin(.05 * x));
  const scree = .8 * Math.sin(x * .63 + z * .32) * Math.cos(x * .17 - z * .47);
  return ranges * (1.3 + .45 * Math.sin(x * .043 + z * .098)) + ridge + shelves + scree - valley;
}

export function createRephidimScene(canvas) {
  const stage = createStage({ canvas, position: [10, 23, 47], target: [-14, 13, -93], shadows: false });
  const { scene, camera, renderer, light } = stage;
  scene.fog = new THREE.FogExp2('#c79670', .0053);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(410, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new THREE.Color('#69879e') },
      horizon: { value: new THREE.Color('#f4bd83') },
      sun: { value: new THREE.Vector3() }
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform vec3 zenith, horizon, sun;
      void main() {
        vec3 ray = normalize(direction);
        float height = smoothstep(-.045, .53, ray.y);
        float angle = max(0., dot(ray, sun));
        vec3 skyColor = mix(horizon, zenith, height);
        skyColor += vec3(1., .48, .16) * pow(angle, 34.) * .25;
        skyColor += vec3(1., .68, .34) * smoothstep(.99970, .99985, angle) * 2.;
        gl_FragColor = vec4(skyColor, 1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);
  sky.position.copy(camera.position);
  const terrain = new THREE.PlaneGeometry(380, 380, 220, 220).rotateX(-Math.PI / 2).translate(0, 0, -96);
  const positions = terrain.getAttribute('position');
  const pigments = new Float32Array(positions.count * 3);
  const sandstone = new THREE.Color('#bc906c'), slate = new THREE.Color('#81665a'), pigment = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), z = positions.getZ(i);
    const y = elevation(x, z);
    positions.setY(i, y);
    const layer = .5 + .2 * Math.sin(y * 1.45 + z * .058) + .13 * Math.sin(y * 3.3 + x * .027);
    pigment.copy(sandstone).lerp(slate, layer).toArray(pigments, i * 3);
  }
  terrain.setAttribute('color', new THREE.BufferAttribute(pigments, 3));
  terrain.computeVertexNormals();
  scene.add(new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .98 })));
  scene.getObjectsByProperty('isHemisphereLight', true)[0].intensity = 1.64;

  function draw() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
    const w = Math.round(width * density), h = Math.round(height * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    const gl = renderer.getContext();
    canvas.dataset.resolution = `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`;
    fitStudioCamera(camera, canvas, { verticalFov: 47, minimumAspect: .8 });
    stage.render();
  }
  const resized = new ResizeObserver(draw);
  resized.observe(canvas);
  return {
    setWatch(ratio) {
      light.position.set(-.6, .42 - ratio * .38, -.9);
      light.intensity = 2.8 - ratio * 1.3;
      light.color.setHSL(.094 - ratio * .054, .5 + ratio * .28, .85 - ratio * .1);
      sky.material.uniforms.sun.value.copy(light.position).normalize();
      sky.material.uniforms.zenith.value.setHSL(.577 + ratio * .04, .24, .53 - ratio * .25);
      sky.material.uniforms.horizon.value.setHSL(.105 - ratio * .058, .69, .74 - ratio * .13);
      scene.fog.color.copy(sky.material.uniforms.horizon.value);
      draw();
    },
    dispose() {
      resized.disconnect();
      stage.dispose();
    }
  };
}
