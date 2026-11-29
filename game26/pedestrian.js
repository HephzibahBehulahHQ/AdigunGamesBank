import { THREE, material } from '../shared/three-stage.js';
import headMesh from './character-head.json' with { type: 'json' };
import { districtWalkingHeight } from './engine.js';

export function makePedestrians(scene) {
  const head = new THREE.BufferGeometry();
  head.setAttribute('position', new THREE.Float32BufferAttribute(headMesh.positions, 3));
  head.setIndex(headMesh.indices);
  head.computeVertexNormals();
  const round = new THREE.SphereGeometry(1, 16, 12);
  const shoes = material('#342e2c', { roughness: .83 });
  const cloth = (points, depth) => new THREE.LatheGeometry(points.map(point => new THREE.Vector2(...point)), 22).scale(1, 1, depth);
  const jacket = cloth([[.174,.85],[.186,.91],[.163,1.04],[.18,1.25],[.218,1.38],[.171,1.44],[.073,1.47]], .71);
  const trouser = cloth([[.055,-.742],[.06,-.681],[.064,-.498],[.073,-.34],[.098,-.122],[.095,.054]], 1.04);
  const sleeve = cloth([[.044,-.56],[.047,-.51],[.057,-.313],[.07,-.174],[.071,-.034],[.037,.04]], .94);
  const shortHair = material('#322620', { roughness: .96 });
  const add = (parent, geometry, surface, position, dimensions) => {
    const part = new THREE.Mesh(geometry, surface);
    part.position.fromArray(position);
    if (dimensions) part.scale.fromArray(dimensions);
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  };
  return [
    { skin: '#9b674a', top: '#446360', trousers: '#343b42', height: 1.03 },
    { skin: '#bf997a', top: '#826052', trousers: '#303942', height: .95 },
    { skin: '#80543b', top: '#394c67', trousers: '#49403a', height: 1 },
    { skin: '#a77658', top: '#72613d', trousers: '#373b40', height: .99 },
    { skin: '#956349', top: '#9b7531', trousers: '#333b3f', height: 1.02, reflective: true },
    { skin: '#68432f', top: '#57546b', trousers: '#303943', height: 1.01 },
    { skin: '#85533c', top: '#3b545d', trousers: '#30343a', height: 1.02 }
  ].map(({ skin, top, trousers, height, reflective }, index) => {
    const root = new THREE.Group();
    root.name = `district-pedestrian-${index + 1}`;
    root.scale.setScalar(height);
    scene.add(root);
    const skinTone = material(skin, { roughness: .9 });
    const fabric = material(top, { roughness: .99 });
    const denim = material(trousers, { roughness: .97 });
    add(root, jacket, fabric, [0, 0, 0]);
    if (reflective) {
      const tape = material('#bcbd9d', { roughness: .64, metalness: .12 });
      add(root, cloth([[.173, 1.04], [.178, 1.11]], .74), tape, [0, 0, 0]);
      add(root, cloth([[.181, 1.16], [.188, 1.23]], .74), tape, [0, 0, 0]);
    }
    add(root, head, skinTone, [0, 1.465, 0]);
    add(root, round, shortHair, [0, 1.61, -.027], [.09,.068,.081]);
    const legs = [], arms = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * .101, .789, 0);
      root.add(leg);
      add(leg, trouser, denim, [0, 0, 0]);
      add(leg, round, shoes, [0, -.758, .052], [.063,.031,.117]);
      legs.push(leg);
      const arm = new THREE.Group();
      arm.position.set(side * .204, 1.385, 0);
      arm.rotation.z = side * .13;
      root.add(arm);
      add(arm, sleeve, fabric, [0, 0, 0]);
      add(arm, round, skinTone, [0, -.577, .013], [.036,.065,.029]);
      arms.push(arm);
    }
    let strideWeight = 0;
    return {
      root,
      pose(person, reducedMotion, elapsed) {
        const blend = reducedMotion || elapsed === undefined ? 1 : 1 - Math.exp(-16 * elapsed);
        const strideTarget = person.walking && !reducedMotion ? 1 : 0;
        strideWeight += (strideTarget - strideWeight) * blend;
        const swing = Math.sin(person.distance * 5.4) * .29 * strideWeight;
        const ground = Math.max(person.axis === 'x' ? .025 : 0, districtWalkingHeight(person.x, person.z));
        root.position.set(person.x, ground + Math.abs(swing) * .07, person.z);
        const heading = person.yaw ?? (person.axis === 'x' ? person.direction * Math.PI / 2 : person.direction > 0 ? 0 : Math.PI);
        const turn = heading - root.rotation.y;
        root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
        legs[0].rotation.x = swing;
        legs[1].rotation.x = -swing;
        arms[1].rotation.x = person.carrying ? -.86 : swing;
        arms[0].rotation.x = person.carrying ? -.86 : -swing;
      }
    };
  });
}
