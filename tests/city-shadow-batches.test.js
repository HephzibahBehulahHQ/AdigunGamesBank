import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../shared/three-stage.js';
import { makeStaticShadowBatches as make } from '../game26/shadow-batches.js';
const mesh=()=>{const m=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());m.castShadow=true;return m;};

test('static shadow batches preserve geometry and16 exclusion/invalidation invariants',()=>{
let checks=0;
{
 const s=new THREE.Scene(),m=mesh();m.position.set(6,2,-3);s.add(m);const geometry=m.geometry,material=m.material;const p=make(s,[m]);
 assert.equal(p.sourceMeshes,1);assert.equal(p.triangles,12);assert.equal(p.vertices,24);assert.equal(m.geometry,geometry);assert.equal(m.material,material);
 const b=p.batches[0],pos=b.geometry.getAttribute('position');assert(Math.abs(pos.getX(0)-(geometry.getAttribute('position').getX(0)+6))<1e-6);
 p.setEnabled(true);assert.equal(m.castShadow,false);assert.equal(b.geometry.drawRange.count,0);b.onBeforeShadow();assert.equal(b.geometry.drawRange.count,36);b.onAfterShadow();assert.equal(b.geometry.drawRange.count,0);
 const priorCalls=[];p.setEnabled(false);assert.equal(m.castShadow,true);p.setEnabled(true);m.position.x=9;s.updateMatrixWorld(true);p.refresh();assert.equal(p.invalidated,1);assert.equal(m.castShadow,true);assert([...b.geometry.index.array].every(i=>i===0));p.dispose();assert.equal(s.children.length,1);checks++;
}
{
 const s=new THREE.Scene(),g=new THREE.Group(),m=mesh(),fan=new THREE.Group(),blade=mesh();g.add(m,fan);fan.add(blade);s.add(g);let prior=0;const cb=()=>prior++;s.onBeforeRender=cb;const p=make(s,[g],{excludeRoots:[fan]});assert.deepEqual(p.sources,[m]);assert.equal(blade.castShadow,true);p.setEnabled(true);g.visible=false;s.onBeforeRender();assert.equal(prior,1);assert.equal(m.castShadow,true);assert.equal(p.invalidated,1);p.dispose();assert.equal(s.onBeforeRender,cb);checks++;
}
{
 const s=new THREE.Scene(),base=mesh(),m=new THREE.InstancedMesh(base.geometry,base.material,2);m.castShadow=true;m.setMatrixAt(0,new THREE.Matrix4().makeTranslation(3,0,0));m.setMatrixAt(1,new THREE.Matrix4().makeTranslation(40,0,0));s.add(m);const p=make(s,[m]);assert.equal(p.sourceMeshes,1);assert.equal(p.triangles,24);assert.equal(p.batches.length,2);p.setEnabled(true);m.setMatrixAt(1,new THREE.Matrix4().makeTranslation(41,0,0));m.instanceMatrix.needsUpdate=true;p.refresh();assert.equal(p.invalidated,1);assert.equal(m.castShadow,true);assert(p.batches.every(b=>[...b.geometry.index.array].every(v=>v===0)));p.dispose();checks++;
}
{
 const s=new THREE.Scene(),m=mesh();m.scale.x=-2;s.add(m);const orig=[...m.geometry.index.array.slice(0,3)];const p=make(s,[m]);assert.deepEqual([...p.batches[0].geometry.index.array.slice(0,3)],[orig[0],orig[2],orig[1]]);p.dispose();checks++;
}
for(const type of ['alpha','wireframe','displacement','custom-depth','morph','dynamic-instance']){
 const s=new THREE.Scene();let m=mesh();if(type==='alpha')m.material.alphaTest=.5;if(type==='wireframe')m.material.wireframe=true;if(type==='displacement')m.material.displacementMap=new THREE.Texture();if(type==='custom-depth')m.customDepthMaterial=new THREE.MeshDepthMaterial();if(type==='morph')m.geometry.morphAttributes.position=[m.geometry.attributes.position.clone()];if(type==='dynamic-instance'){m=new THREE.InstancedMesh(m.geometry,m.material,2);m.castShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);}s.add(m);const p=make(s,[m]);assert.equal(p.sourceMeshes,0,type);assert.equal(m.castShadow,true);p.dispose();checks++;
}
for(const type of ['position','index','material','range','removed']){
 const s=new THREE.Scene(),m=mesh();s.add(m);const p=make(s,[m]);p.setEnabled(true);if(type==='position')m.geometry.attributes.position.needsUpdate=true;if(type==='index')m.geometry.index.needsUpdate=true;if(type==='material')m.material.alphaTest=.5;if(type==='range')m.geometry.setDrawRange(0,3);if(type==='removed')m.removeFromParent();p.refresh();assert.equal(p.invalidated,1,type);assert.equal(m.castShadow,true);assert(p.batches.every(b=>[...b.geometry.index.array].every(i=>i===0)));p.dispose();checks++;
}
{const s=new THREE.Scene(),m=mesh();s.add(m);const p=make(s,[m]);p.setEnabled(true);m.material.needsUpdate=true;p.refresh();assert.equal(p.invalidated,0);assert.equal(m.castShadow,false);m.customDepthMaterial=new THREE.MeshDepthMaterial();p.refresh();assert.equal(p.invalidated,1);assert.equal(m.castShadow,true);p.dispose();checks++;}

assert.equal(checks,16);
});

test('invalidating one caster preserves other casters in its spatial batch',()=>{
 const scene=new THREE.Scene(),first=mesh(),second=mesh();second.position.x=2;scene.add(first,second);const pool=make(scene,[first,second]);assert.equal(pool.batches.length,1);pool.setEnabled(true);first.position.x=4;scene.updateMatrixWorld(true);pool.refresh();const index=pool.batches[0].geometry.index.array;assert([...index.slice(0,36)].every(x=>x===0));assert([...index.slice(36)].some(x=>x!==0));assert.equal(first.castShadow,true);assert.equal(second.castShadow,false);pool.dispose();
});

 test('negative instance matrices retain original object-level face culling',()=>{
 const scene=new THREE.Scene(),base=mesh(),instanced=new THREE.InstancedMesh(base.geometry,base.material,1);instanced.castShadow=true;instanced.setMatrixAt(0,new THREE.Matrix4().makeScale(-1,1,1));scene.add(instanced);const pool=make(scene,[instanced]);assert.deepEqual([...pool.batches[0].geometry.index.array.slice(0,3)],[...base.geometry.index.array.slice(0,3)]);pool.dispose();
});

test('reparenting a rigid caster restores its original shadow path before motion',()=>{
 const scene=new THREE.Scene(),caster=mesh();scene.add(caster);const pool=make(scene,[caster]);pool.setEnabled(true);const movingParent=new THREE.Group();scene.add(movingParent);movingParent.add(caster);scene.updateMatrixWorld(true);pool.refresh();assert.equal(pool.invalidated,1);assert.equal(caster.castShadow,true);assert(pool.batches.every(b=>[...b.geometry.index.array].every(i=>i===0)));pool.dispose();
});

test('GPU-only and interleaved buffers retain their original unbatched path',()=>{
 for(const kind of ['interleaved-position','interleaved-index','gpu-position','gpu-index']){
  const scene=new THREE.Scene(),caster=mesh();
  if(kind==='interleaved-position')caster.geometry.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(24*6),6),3,0));
  if(kind==='interleaved-index')caster.geometry.setIndex(new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint16Array(72),2),1,0));
  if(kind==='gpu-position')caster.geometry.setAttribute('position',new THREE.GLBufferAttribute({},5126,3,4,24));
  if(kind==='gpu-index')caster.geometry.setIndex(new THREE.GLBufferAttribute({},5123,1,2,36));
  scene.add(caster);const pool=make(scene,[caster]);assert.equal(pool.sourceMeshes,0,kind);assert.equal(caster.castShadow,true);pool.dispose();
 }
});
