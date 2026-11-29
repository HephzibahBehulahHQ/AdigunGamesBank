import { THREE, material } from '../shared/three-stage.js';

export function makeMount(scene) {
  const mount = new THREE.Group();
  mount.name = 'journey-mount';
  scene.add(mount);
  const coat = material('#776052', { roughness: .98 });
  const muzzle = material('#b1a28e', { roughness: .94 });
  const mane = material('#493e37', { roughness: 1 });
  const hoof = material('#39322b', { roughness: .86 });
  const cloth = material('#745244', { roughness: 1, side: THREE.DoubleSide });
  const round = new THREE.SphereGeometry(1, 18, 12);
  function shape(finish, size, position) {
    const part = new THREE.Mesh(round, finish);
    part.position.fromArray(position);
    part.scale.fromArray(size);
    mount.add(part);
    return part;
  }
  function limb(finish, width, depth, from, to) {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const axis = end.clone().sub(start);
    const part = shape(finish, [width, axis.length() * .63, depth], start.addScaledVector(axis, .5).toArray());
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    return part;
  }
  shape(coat, [.25, .31, .67], [0, .94, -.06]);
  shape(coat, [.24, .28, .31], [0, 1, -.54]);
  shape(coat, [.23, .32, .28], [0, 1.01, .4]);
  limb(coat, .18, .22, [0, 1.02, .37], [0, 1.51, .69]);
  limb(mane, .077, .113, [0, 1.13, .32], [0, 1.56, .61]);
  limb(coat, .123, .16, [0, 1.5, .67], [0, 1.32, .96]);
  shape(muzzle, [.115, .096, .138], [0, 1.295, .94]);
  limb(coat, .044, .04, [0, 1, -.69], [0, .61, -.85]);
  shape(mane, [.065, .105, .047], [0, .58, -.85]);
  const legs = [];
  for (const side of [-1, 1]) {
    const x = side * .154;
    const front = new THREE.Group(), rear = new THREE.Group();
    front.name = 'foreleg';
    rear.name = 'hindleg';
    front.position.set(x, .96, .44);
    rear.position.set(x, .97, -.49);
    mount.add(front, rear);
    front.attach(limb(coat, .065, .09, [x, .96, .44], [x, .49, .43]));
    front.attach(limb(coat, .045, .051, [x, .52, .42], [x, .11, .46]));
    front.attach(shape(hoof, [.06, .071, .068], [x, .065, .475]));
    rear.attach(limb(coat, .095, .12, [x, .97, -.49], [x, .56, -.63]));
    rear.attach(limb(coat, .052, .061, [x, .59, -.63], [x, .11, -.53]));
    rear.attach(shape(hoof, [.06, .071, .068], [x, .065, -.515]));
    legs.push(front, rear);
    limb(coat, .048, .037, [side * .064, 1.54, .67], [side * .12, 1.825, .632]);
    limb(muzzle, .027, .013, [side * .073, 1.595, .698], [side * .108, 1.78, .658]);
    shape(hoof, [.015, .017, .019], [side * .102, 1.474, .777]);
  }

  // Crosswise strips drape over the back and hang down both flanks.
  const blanket = new THREE.PlaneGeometry(.61, .5, 16, 4);
  const vertices = blanket.getAttribute('position');
  for (let index = 0; index < vertices.count; index++) {
    const x = vertices.getX(index), z = vertices.getY(index);
    vertices.setXYZ(index, x, 1.249 - .44 * (x / .305) ** 2, z - .18);
  }
  blanket.computeVertexNormals();
  mount.add(new THREE.Mesh(blanket, cloth));
  return {
    root: mount,
    stride(phase, amplitude) {
      legs.forEach((leg, index) => {
        leg.rotation.x = Math.sin(phase + index * Math.PI / 2) * amplitude;
      });
    }
  };
}
