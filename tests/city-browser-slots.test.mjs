// Actual account-scoped storage context with controlled disk/quota/lock bindings.
// This does not certify browser persistence on hosted devices or cloud privacy.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAccountStorageContext} from '../shared/account-storage.js';
import {createCityBrowserSlots} from '../shared/city-browser-slots.js';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',G='33333333-3333-4333-8333-333333333333';
const nativeState={'adigun-city-active-run':'{ "contract":0,"stop":1,"x":-66,"z":31,"yaw":0,"seconds":10 }'};
function fixture(policy={maxSlots:2,maxReceipts:4,maxBytes:1024*1024}){
 const disk=new Map();let quota=false,owner={step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000};
 const storage={getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(quota)throw Error('controlled-quota');disk.set(key,String(value));},removeItem:key=>disk.delete(key)};
 const context=createAccountStorageContext({storage});context.transition(A);
 const api=createCityBrowserSlots({identity:()=>owner,store:()=>context.createStore(),locks:{request:async(key,run)=>run()},policy});
 return{api,disk,quota:value=>{quota=value;},change:id=>{owner={...owner,userId:id,accountGeneration:crypto.randomUUID()};context.transition(id);}};
}
test('named City browser slots keep exact native bytes and rename one stable ID',async()=>{
 const h=fixture(),job=h.api.prepareSave('Ọ̀nà Ìlú',nativeState),saved=await job.perform();assert.equal(saved.durable,true);assert.equal(saved.destination,'browser');const retry=await job.perform();assert.equal(retry.id,saved.id);assert.equal(retry.replayed,true);
 const renamed=await h.api.prepareRename(saved.id,'Ìrìn tuntun',1).perform();assert.equal(renamed.id,saved.id);assert.equal(renamed.revision,2);const reopened=await h.api.read(saved.id);assert.equal(reopened.name,'Ìrìn tuntun');assert.equal(reopened.nativeState['adigun-city-active-run'],nativeState['adigun-city-active-run']);assert.equal(reopened.durable,true);
 await assert.rejects(h.api.prepareRename(saved.id,'Old',1).perform(),/revision-conflict/);
});
test('failed disk quota never acknowledges Saved and retry preserves the same named slot',async()=>{
 const h=fixture(),job=h.api.prepareSave('City',nativeState);h.quota(true);await assert.rejects(job.perform(),/controlled-quota/);assert.equal(h.disk.size,0);const uncertain=await h.api.list();assert.equal(uncertain.durable,false);assert.equal(uncertain.slots.length,1);const id=uncertain.slots[0].id;
 h.quota(false);const result=await job.perform();assert.equal(result.id,id);assert.equal(result.replayed,true);assert.equal(result.durable,true);assert.equal((await h.api.list()).slots.length,1);
});
test('another selected verified owner cannot adopt a pending job or list the old browser slots',async()=>{
 const h=fixture(),saved=await h.api.prepareSave('A saved',nativeState).perform(),pending=h.api.prepareSave('A only',nativeState);h.change(B);await assert.rejects(pending.perform(),/account-authority-ended/);assert.equal((await h.api.list()).slots.length,0);await assert.rejects(h.api.read(saved.id),/slot-unavailable/);h.change(A);assert.equal((await h.api.list()).slots.length,1);assert.equal((await h.api.read(saved.id)).name,'A saved');await assert.rejects(pending.perform(),/account-authority-ended/);
});
test('policy slot cap, unsupported format and missing locks preserve old browser bytes',async()=>{
 const h=fixture();await h.api.prepareSave('One',nativeState).perform();await h.api.prepareSave('Two',nativeState).perform();const bytes=[...h.disk];await assert.rejects(h.api.prepareSave('Three',nativeState).perform(),/browser-quota-exceeded/);assert.deepEqual([...h.disk],bytes);
 const [key]=h.disk.keys();h.disk.set(key,'{"version":99,"opaque":"preserve this"}');await assert.rejects(h.api.list(),/unsupported-native-format/);assert.equal(h.disk.get(key),'{"version":99,"opaque":"preserve this"}');
 assert.throws(()=>createCityBrowserSlots({}),/browser-saving-unavailable/);const unlocked=createCityBrowserSlots({identity:()=>({step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000}),store:()=>{throw Error('Must not touch storage');},locks:null,policy:{maxSlots:2,maxReceipts:4,maxBytes:1024}});await assert.rejects(unlocked.list(),/browser-saving-unavailable/);
});

test('browser storage handle must belong to the same selected verified UID',async()=>{
 const context=createAccountStorageContext({storage:{getItem:()=>null,setItem:()=>{throw Error('Must not write');}}});context.transition(B);
 const api=createCityBrowserSlots({identity:()=>({step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000}),store:()=>context.createStore(),locks:{request:async(key,run)=>run()},policy:{maxSlots:2,maxReceipts:4,maxBytes:1024}});
 await assert.rejects(api.list(),/native-scope-unavailable/);
});

test('receipt eviction cannot duplicate a previously created native browser slot',async()=>{
 const h=fixture({maxSlots:3,maxReceipts:1,maxBytes:1024*1024}),job=h.api.prepareSave('First',nativeState),saved=await job.perform();assert.equal(saved.id,job.operationId);await h.api.prepareSave('Second',nativeState).perform();const replay=await job.perform();assert.equal(replay.id,saved.id);assert.equal(replay.replayed,true);assert.equal((await h.api.list()).slots.length,2);
 await h.api.prepareRename(saved.id,'Changed after creation',1).perform();await assert.rejects(job.perform(),/operation-history-unavailable/);assert.equal((await h.api.list()).slots.length,2);assert.equal((await h.api.read(saved.id)).name,'Changed after creation');
});
