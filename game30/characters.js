import { THREE, material } from '../shared/three-stage.js';
import headMesh from './character-head.json' with { type: 'json' };

export function makeTravelers(mount, scene, [innX, innZ]) {
  const head = new THREE.BufferGeometry();
  head.setAttribute('position', new THREE.Float32BufferAttribute(headMesh.positions, 3));
  head.setIndex(headMesh.indices);
  head.computeVertexNormals();
  const round = new THREE.SphereGeometry(1, 16, 12);
  const sandals = material('#554135', { roughness: 1 });
  const scarf = material('#b9a589', { roughness: .97 });
  const add = (parent, geometry, finish, position, scale) => {
    const part = new THREE.Mesh(geometry, finish);
    part.position.fromArray(position);
    if (scale) part.scale.fromArray(scale);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  };
  function buildPerson(parent, name, colors, standing) {
    const root = new THREE.Group();
    root.name = name;
    parent.add(root);
    const skin = material(colors.skin, { roughness: .9 });
    const tunic = material(colors.tunic, { roughness: 1 });
    const wool = material(colors.wool, { roughness: .96 });
    const waist = standing ? .84 : .06;
    const profile = [[.16, waist - .15], [.17, waist + .06], [.15, waist + .24],
      [.21, waist + .44], [.17, waist + .54], [.075, waist + .57]];
    add(root, new THREE.LatheGeometry(profile.map(point => new THREE.Vector2(...point)), 24).scale(1, 1, .73),
      tunic, [0, 0, 0]);
    add(root, head, skin, [0, waist + .563, 0]);
    add(root, round, standing ? scarf : wool, [0, waist + .725, -.036], [.103, .105, .081]);
    const legs = [];
    for (const side of [-1, 1]) {
      const upperArm = add(root, round, wool, [side * .198, waist + .377, .012], [.067, .18, .07]);
      upperArm.rotation.z = side * .19;
      const forearm = add(root, round, skin, [side * .225, waist + .166, .079], [.038, .14, .041]);
      forearm.rotation.x = -.54;
      const leg = new THREE.Group();
      leg.position.set(side * .13, waist - .1, 0);
      root.add(leg);
      const thigh = add(leg, round, tunic, [0, -.19, standing ? 0 : .075], [.084, .24, .086]);
      thigh.rotation.x = standing ? 0 : -.65;
      add(leg, round, skin, [0, -.53, .03], [.049, .195, .051]);
      add(leg, round, sandals, [0, -.703, .076], [.064, .04, .113]);
      legs.push(leg);
    }
    return { root, legs };
  }
  const guide = buildPerson(mount, 'samaritan', { skin: '#8b5e4b', tunic: '#68503c', wool: '#ab9979' }, true);
  const passenger = buildPerson(mount, 'traveler', { skin: '#b38668', tunic: '#827c64', wool: '#6a5d49' }, false);
  const keeper = buildPerson(scene, 'innkeeper', { skin: '#a97757', tunic: '#87634b', wool: '#a99b85' }, true);
  guide.root.position.set(.69, 0, .24);
  keeper.root.position.set(innX - .72, 0, innZ - .19);
  return {
    arrange(state) {
      const sheltered = state.phase === 'sheltered';
      const parent = sheltered ? scene : mount;
      if (passenger.root.parent !== parent) parent.add(passenger.root);
      keeper.root.rotation.y = sheltered ? 1.27 : .32;
      if (state.passenger && !sheltered) {
        passenger.root.position.set(0, 1.26, -.17);
        passenger.root.rotation.y = 0;
        passenger.legs.forEach((leg, index) => {
          leg.position.x = index ? .29 : -.29;
          leg.rotation.x = -.14;
        });
      } else {
        if (sheltered) passenger.root.position.set(innX + 1.05, .5, innZ - .46);
        else passenger.root.position.set(-.83, .24, .12);
        passenger.root.rotation.y = sheltered ? -.76 : .68;
        passenger.legs.forEach((leg, index) => {
          leg.position.x = index ? .13 : -.13;
          leg.rotation.x = sheltered ? -.99 : -1.39;
        });
      }
    },
    stride(phase, amplitude) {
      const swing = Math.sin(phase) * amplitude;
      guide.legs[0].rotation.x = swing;
      guide.legs[1].rotation.x = -swing;
    }
  };
}
