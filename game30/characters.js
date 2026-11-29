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
  const eyeWhite = material('#d8c9b5', { roughness: .65 });
  const eyeDark = material('#362822', { roughness: .48 });
  const profileMesh = (profile, depth = 1) => new THREE.LatheGeometry(
    profile.map(point => new THREE.Vector2(...point)), 24
  ).scale(1, 1, depth);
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
    const hem = standing ? [[.227, waist - .48], [.219, waist - .43], [.19, waist - .18]] : [[.173, waist - .15]];
    const tunicGeometry = profileMesh([...hem, [.165, waist + .06], [.153, waist + .19], [.188, waist + .35],
      [.206, waist + .44], [.166, waist + .54], [.075, waist + .57]], .77);
    const cloth = tunicGeometry.getAttribute('position');
    for (let index = 0; index < cloth.count; index++) {
      const x = cloth.getX(index), z = cloth.getZ(index), y = cloth.getY(index);
      const folds = 1 + .045 * Math.cos(9 * Math.atan2(x, z)) * Math.max(0, (waist + .19 - y) / .67);
      cloth.setXYZ(index, x * folds, y, z * folds);
    }
    tunicGeometry.computeVertexNormals();
    add(root, tunicGeometry, tunic, [0, 0, 0]);
    const belt = new THREE.TorusGeometry(.155, .013, 8, 24).rotateX(Math.PI / 2).scale(1, 1, .77);
    add(root, belt, sandals, [0, waist + .18, 0]);
    add(root, head, skin, [0, waist + .563, 0]);
    add(root, round, standing ? scarf : wool, [0, waist + .725, -.036], [.103, .105, .081]);
    const legs = [], forearms = [];
    for (const side of [-1, 1]) {
      add(root, round, eyeWhite, [side * .0354, waist + .6589, .069], [.011, .007, .008]);
      add(root, round, eyeDark, [side * .0354, waist + .6589, .076], [.005, .005, .004]);
      const sleeve = add(root, profileMesh([[.058,-.185],[.064,-.168],[.068,-.049],[.061,.027],[.035,.066]], .93),
        wool, [side * .179, waist + .445, .006]);
      sleeve.rotation.z = side * .26;
      const forearm = add(root, profileMesh([[0,-.244],[.035,-.23],[.028,-.183],[.037,-.102],[.047,-.029],[.047,.026],[0,.045]], .9),
        skin, [side * .224, waist + .283, .009]);
      forearm.rotation.x = -.33;
      forearms.push(forearm);
      const leg = new THREE.Group();
      leg.position.set(side * .13, waist - .1, 0);
      root.add(leg);
      const thigh = add(leg, round, tunic, [0, -.19, standing ? 0 : .075], [.084, .24, .086]);
      thigh.rotation.x = standing ? 0 : -.65;
      const shinDepth = standing ? .03 : .159;
      add(leg, round, skin, [0, -.47, shinDepth], [.052, .22, .057]);
      add(leg, round, sandals, [0, standing ? -.703 : -.667, shinDepth + .045], [.064, .04, .113]);
      legs.push(leg);
    }
    return { root, legs, forearms };
  }
  const guide = buildPerson(mount, 'samaritan', { skin: '#8b5e4b', tunic: '#68503c', wool: '#ab9979' }, true);
  const passenger = buildPerson(mount, 'traveler', { skin: '#b38668', tunic: '#827c64', wool: '#6a5d49' }, false);
  const bandage = add(passenger.forearms[0], profileMesh([[.038,-.168],[.041,-.142],[.043,-.121],[.043,-.105]], .94),
    material('#e7d5b2', { roughness: .98 }), [0, 0, 0]);
  const keeper = buildPerson(scene, 'innkeeper', { skin: '#a97757', tunic: '#87634b', wool: '#a99b85' }, true);
  guide.root.position.set(.69, 0, .24);
  keeper.root.position.set(innX - .72, 0, innZ - .19);
  return {
    arrange(state, mounting = 1) {
      bandage.visible = state.bound === true;
      guide.root.position.set(.69, 0, .24);
      guide.root.rotation.set(0, 0, 0);
      guide.forearms[0].rotation.x = -.33;
      if (state.place === 'road') guide.legs.forEach(leg => { leg.rotation.x = 0; });
      const sheltered = state.phase === 'sheltered';
      const resting = sheltered || state.overnight;
      const parent = resting ? scene : mount;
      if (passenger.root.parent !== parent) parent.add(passenger.root);
      keeper.root.rotation.y = sheltered ? 1.27 : .32;
      if (state.passenger && !resting) {
        const lift = THREE.MathUtils.smoothstep(mounting, 0, .72);
        const seat = THREE.MathUtils.smoothstep(mounting, .44, 1);
        passenger.root.position.set(
          THREE.MathUtils.lerp(-.83, 0, seat),
          THREE.MathUtils.lerp(.24, 1.26, lift) + Math.sin(Math.PI * seat) * .13,
          THREE.MathUtils.lerp(.12, -.17, seat)
        );
        passenger.root.rotation.y = .68 * (1 - seat);
        passenger.legs.forEach((leg, index) => {
          leg.position.x = (index ? 1 : -1) * THREE.MathUtils.lerp(.13, .29, seat);
          leg.rotation.x = THREE.MathUtils.lerp(-1.39, -.14, lift);
        });
      } else {
        if (resting) passenger.root.position.set(innX + 1.05, .5, innZ - .46);
        else passenger.root.position.set(-.83, .24, .12);
        passenger.root.rotation.y = resting ? -.76 : .68;
        passenger.legs.forEach((leg, index) => {
          leg.position.x = index ? .13 : -.13;
          leg.rotation.x = resting ? -.99 : -1.39;
        });
      }
    },
    tend(progress) {
      const approach = THREE.MathUtils.smoothstep(progress, 0, .34) *
        (1 - THREE.MathUtils.smoothstep(progress, .72, 1));
      const reach = THREE.MathUtils.smoothstep(progress, .27, .45) *
        (1 - THREE.MathUtils.smoothstep(progress, .61, .77));
      guide.root.position.set(.69 - 1.99 * approach, -.18 * reach,
        .24 + .9 * Math.sin(Math.PI * approach) + .27 * approach);
      guide.root.rotation.set(.42 * reach, 2.2 * approach, 0);
      guide.forearms[0].rotation.x = -.33 - .68 * reach;
      guide.legs[0].rotation.x = -.75 * reach;
      guide.legs[1].rotation.x = .75 * reach;
      bandage.visible = progress >= .57;
    },
    stride(phase, amplitude) {
      const swing = Math.sin(phase) * amplitude;
      guide.legs[0].rotation.x = swing;
      guide.legs[1].rotation.x = -swing;
    }
  };
}
