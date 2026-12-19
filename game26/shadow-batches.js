import { THREE } from '../shared/three-stage.js';

// Batch only explicitly owned, rigid opaque world geometry for shadow draws.
// Visible meshes remain untouched. Mutable/unsupported casters retain the normal path.
export function makeStaticShadowBatches(scene, roots, { excludeRoots = [], cellSize = 32 } = {}) {
  scene.updateMatrixWorld(true);
  const groups = new Map(), records = [], excluded = new Set(excludeRoots), skipped = {};
  const point = new THREE.Vector3(), instance = new THREE.Matrix4(), world = new THREE.Matrix4();
  const reject = key => skipped[key] = (skipped[key] || 0) + 1;
  const visibleInScene = object => {
    for (let node = object; node; node = node.parent) {
      if (!node.visible || excluded.has(node)) return false;
      if (node === scene) return true;
    }
    return false;
  };
  const materialState = material => [material.visible, material.side, material.shadowSide, material.alphaTest,
    material.alphaHash, material.alphaToCoverage, material.transparent, material.wireframe, material.displacementMap,
    material.clipShadows, material.clippingPlanes, material.clippingPlanes?.length, material.clipIntersection,
    material.alphaMap, material.map, material.displacementScale, material.displacementBias];
  for (const root of roots) root.traverse(object => {
    if (!object.isMesh || !object.castShadow) return;
    if (!visibleInScene(object)) return reject('hidden-or-moving');
    const surface = object.material, geometry = object.geometry;
    if (!surface || Array.isArray(surface) || !(surface.isMeshStandardMaterial || surface.isMeshBasicMaterial) ||
      !surface.visible || ![null, THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].includes(surface.shadowSide) ||
      surface.transparent || surface.alphaTest || surface.alphaHash || surface.alphaToCoverage ||
      surface.displacementMap || surface.clippingPlanes?.length || surface.wireframe || object.customDepthMaterial ||
      object.customDistanceMaterial || object.isSkinnedMesh || object.morphTargetInfluences?.length ||
      geometry.morphAttributes?.position?.length || object.layers.mask !== 1 ||
      object.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow ||
      (object.isInstancedMesh && object.instanceMatrix.usage === THREE.DynamicDrawUsage)) return reject('non-opaque-or-custom');
    const position = geometry.getAttribute('position'), index = geometry.getIndex();
    if (!position || position.itemSize !== 3 || position.isGLBufferAttribute || position.isInterleavedBufferAttribute ||
      index?.isGLBufferAttribute || index?.isInterleavedBufferAttribute || position.usage === THREE.DynamicDrawUsage) return reject('unsupported-position');
    const count = index?.count ?? position.count, start = Math.max(0, geometry.drawRange.start);
    const end = Math.min(count, start + geometry.drawRange.count);
    if (start % 3 || (end - start) % 3) return reject('partial-triangle-range');
    const record = { object, parent: object.parent, geometry, surface, position, index, matrix: object.matrixWorld.clone(),
      positionVersion: position.version, indexVersion: index?.version, instanceVersion: object.instanceMatrix?.version,
      count: object.count, start: geometry.drawRange.start, range: geometry.drawRange.count,
      materialState: materialState(surface), spans: [], invalidated: false };
    const copies = object.isInstancedMesh ? object.count : 1;
    for (let copy = 0; copy < copies; copy++) {
      world.copy(object.matrixWorld);
      if (object.isInstancedMesh) { object.getMatrixAt(copy, instance); world.multiply(instance); }
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      geometry.boundingBox.getCenter(point).applyMatrix4(world);
      const key = [Math.floor(point.x / cellSize), Math.floor(point.z / cellSize), surface.side, surface.shadowSide ?? 'default'].join(':');
      let group = groups.get(key);
      if (!group) { group = { positions: [], indices: [], side: surface.side, shadowSide: surface.shadowSide }; groups.set(key, group); }
      const offset = group.positions.length / 3, from = group.indices.length;
      for (let vertex = 0; vertex < position.count; vertex++) {
        point.fromBufferAttribute(position, vertex).applyMatrix4(world);
        group.positions.push(point.x, point.y, point.z);
      }
      // Match WebGLRenderer's object-level culling, including instanced geometry.
      const reversed = object.matrixWorld.determinant() < 0;
      for (let triangle = start; triangle < end; triangle += 3) {
        const a = index ? index.getX(triangle) : triangle;
        const b = index ? index.getX(triangle + 1) : triangle + 1;
        const c = index ? index.getX(triangle + 2) : triangle + 2;
        group.indices.push(offset + a, offset + (reversed ? c : b), offset + (reversed ? b : c));
      }
      record.spans.push({ group, from, to: group.indices.length });
    }
    records.push(record);
  });
  let enabled = false;
  const batches = [];
  for (const [key, group] of groups) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(group.positions, 3));
    geometry.setIndex(group.indices); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    group.geometry = geometry;
    const material = new THREE.MeshBasicMaterial({ side: group.side, colorWrite: false, depthWrite: false });
    material.shadowSide = group.shadowSide;
    const batch = new THREE.Mesh(geometry, material); batch.name = 'static-shadow-cell-' + key; batch.castShadow = true;
    const count = group.indices.length; geometry.setDrawRange(0, 0);
    batch.onBeforeShadow = () => geometry.setDrawRange(0, enabled ? count : 0);
    batch.onAfterShadow = () => geometry.setDrawRange(0, 0);
    scene.add(batch); batches.push(batch);
  }
  function invalidate(record) {
    if (record.invalidated) return;
    record.invalidated = true;
    for (const { group, from, to } of record.spans) {
      group.geometry.index.array.fill(0, from, to);
      group.geometry.index.needsUpdate = true;
    }
    record.object.castShadow = true;
  }
  function refresh() {
    if (!enabled) return;
    for (const record of records) {
      if (record.invalidated) continue;
      const { object, geometry, surface, position, index } = record;
      const state = materialState(surface);
      if (!visibleInScene(object) || object.parent !== record.parent || object.castShadow || object.geometry !== geometry || object.material !== surface ||
        !object.matrixWorld.equals(record.matrix) || geometry.getAttribute('position') !== position || geometry.getIndex() !== index ||
        position.version !== record.positionVersion || index?.version !== record.indexVersion ||
        object.instanceMatrix?.version !== record.instanceVersion || object.count !== record.count ||
        object.layers.mask !== 1 || object.customDepthMaterial || object.customDistanceMaterial ||
        object.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow || object.morphTargetInfluences?.length ||
        geometry.morphAttributes?.position?.length || geometry.drawRange.start !== record.start || geometry.drawRange.count !== record.range ||
        state.some((value, i) => value !== record.materialState[i])) invalidate(record);
    }
  }
  const priorBeforeRender = scene.onBeforeRender;
  function beforeRender(...args) { priorBeforeRender.apply(this, args); refresh(); }
  scene.onBeforeRender = beforeRender;
  return { sources: records.map(record => record.object), batches, skipped, sourceMeshes: records.length,
    vertices: [...groups.values()].reduce((sum, group) => sum + group.positions.length / 3, 0),
    triangles: [...groups.values()].reduce((sum, group) => sum + group.indices.length / 3, 0),
    setEnabled(value) { enabled = value; for (const record of records) if (!record.invalidated) record.object.castShadow = !enabled; },
    refresh, get invalidated() { return records.filter(record => record.invalidated).length; },
    dispose() {
      enabled = false; for (const record of records) record.object.castShadow = true;
      if (scene.onBeforeRender === beforeRender) scene.onBeforeRender = priorBeforeRender;
      for (const batch of batches) { batch.removeFromParent(); batch.geometry.dispose(); batch.material.dispose(); }
    }
  };
}
