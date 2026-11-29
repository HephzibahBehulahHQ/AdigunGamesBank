import { THREE, createStage, fitStudioCamera } from '../shared/three-stage.js';

function elevation(x, z) {
  const valley = 8 * Math.exp(-((x / 37) ** 2));
  const ranges = Math.max(0, -z - 8) * .14;
  const ridge = 2.7 * Math.sin(x * .072 + z * .043) + 1.6 * Math.cos(x * .13 - z * .085);
  const shelves = 2.1 * Math.sin(.19 * z + .83 * Math.sin(.05 * x));
  const scree = .8 * Math.sin(x * .63 + z * .32) * Math.cos(x * .17 - z * .47);
  const overlook = 20 * Math.exp(-(((x + 5) / 19) ** 2 + ((z - 13) / 14) ** 2));
  return ranges * (1.3 + .45 * Math.sin(x * .043 + z * .098)) + ridge + shelves + scree + overlook - valley;
}

function addTalus(scene) {
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const points = geometry.getAttribute('position');
  for (let vertex = 0; vertex < points.count; vertex++) {
    const x = points.getX(vertex), y = points.getY(vertex), z = points.getZ(vertex);
    const fracture = 1 + .14 * Math.sin(19 * x + 13 * y - 8 * z);
    points.setXYZ(vertex, x * fracture, Math.min(.72, y) * fracture, z * fracture);
  }
  geometry.computeVertexNormals();
  const stones = new THREE.InstancedMesh(geometry,
    new THREE.MeshStandardMaterial({ color: '#beb0a4', roughness: .92 }), 210);
  const rock = new THREE.Object3D(), pigment = new THREE.Color();
  let seed = 7511;
  const next = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < stones.count; i++) {
    const x = next() * 110 - 55, z = next() * 140 - 114;
    const size = .25 + next() ** 3 * 2.35;
    rock.position.set(x, elevation(x, z) - size * .06, z);
    rock.rotation.set(next() * .55, next() * Math.PI * 2, next() * .74);
    rock.scale.set(size, size * (.42 + next() * .45), size * (1.2 + next() * .5));
    rock.updateMatrix();
    stones.setMatrixAt(i, rock.matrix);
    stones.setColorAt(i, pigment.setHSL(.055 + next() * .07, .14, .38 + next() * .23));
  }
  scene.add(stones);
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
  addTalus(scene);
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
