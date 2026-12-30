import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCityProjectBinding} from '../shared/city-project-binding.js';
import {createCityProgressClient} from '../cloudflare/city-progress-client.mjs';
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',G='33333333-3333-4333-8333-333333333333',ID='44444444-4444-4444-8444-444444444444';
const state={'adigun-city-active-run':'{ "contract":0,"stop":1,"x":-66,"z":31,"yaw":0,"seconds":10 }'};
function harness(fetcher){
 let owner={step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000},epoch=1,opened;
 const requests=[],controller={pauseCurrent:()=>true,authority:()=>({authorityEpoch:epoch}),captureCurrent:()=>state,reopen:async payload=>{opened=payload;epoch++;}};let selected=controller;
 const binding=createCityProjectBinding({authority:()=>({...owner,authorityEpoch:epoch})});const client=createCityProgressClient({binding,identity:()=>owner,native:()=>selected,onUnauthorized:()=>{owner=null;},fetcher:async(url,options)=>{const body=JSON.parse(options.body);requests.push(body);return fetcher?fetcher(body):Response.json({userId:A,accountGeneration:G,id:ID,acknowledged:true,revision:1,replayed:requests.length>1});}});
 return{client,binding,requests,change:()=>{owner={...owner,userId:B,accountGeneration:crypto.randomUUID()};},bump:()=>{epoch++;},replace:()=>{selected={...controller};},opened:()=>opened};
}
test('prepared City saves retry the same native bytes/operation and rely on a durable server acknowledgement',async()=>{
 const h=harness(),job=h.client.prepareSave('Ọ̀nà Ìlú');const first=await job.perform(),retry=await job.perform();assert.equal(first.durable,true);assert.equal(first.destination,'cloud');assert.equal(retry.replayed,true);assert.equal(h.requests[0].operationId,h.requests[1].operationId);assert.equal(h.requests[0].nativeState['adigun-city-active-run'],state['adigun-city-active-run']);assert.equal(h.requests[0].gameId,'game26');assert.equal(h.requests[0].codecId,'adigun-city-native-v1');assert.equal(h.requests[0].generation,G);assert.deepEqual(h.binding.current(),{id:ID,name:'Ọ̀nà Ìlú',revision:1,destination:'cloud'});assert.equal('userId'in h.requests[0],false);assert.equal('ownerId'in h.requests[0],false);
});
test('a delayed response after selected owner/session changes cannot acknowledge another workspace',async()=>{
 let release;const wait=new Promise(resolve=>{release=resolve;});const h=harness(async()=>{await wait;return Response.json({userId:A,accountGeneration:G,id:ID,acknowledged:true,revision:1});});const save=h.client.prepareSave('City').perform();h.change();release();await assert.rejects(save,/account-authority-ended/);
});
test('native world replacement or epoch change retires a prepared model before any RPC',async()=>{
 for(const boundary of ['bump','replace']){const h=harness(),job=h.client.prepareSave('City');h[boundary]();await assert.rejects(job.perform(),/native-scope-unavailable/);assert.equal(h.requests.length,0);}
});
test('malformed/non-durable or wrong-revision acknowledgements never become Saved',async()=>{
 for(const bad of [{acknowledged:false,revision:1,id:ID},{acknowledged:true,revision:2,id:ID},{acknowledged:true,revision:1,id:'invalid'}]){const h=harness(()=>Response.json({userId:A,accountGeneration:G,...bad}));await assert.rejects(h.client.prepareSave('City').perform(),/private-progress-unavailable/);}
});
test('opening native progress reports session-only and preserves exact stored native strings',async()=>{
 const h=harness(()=>Response.json({userId:A,accountGeneration:G,slot:{id:ID,name:'City',revision:2,gameId:'game26',codecId:'adigun-city-native-v1',updatedAt:'2026-12-21T00:00:00Z',nativeState:state}}));const opened=await h.client.open(ID);assert.equal(opened.durable,false);assert.equal(opened.destination,'session');assert.deepEqual(h.binding.current(),{id:ID,name:'City',revision:2,destination:'cloud'});assert.equal(h.opened()['adigun-city-active-run'],state['adigun-city-active-run']);
});
test('profile mutation retains the existing revision/null-ID acknowledgement contract',async()=>{
 const h=harness(()=>Response.json({userId:A,accountGeneration:G,id:null,acknowledged:true,revision:1}));const job=h.client.prepareProfile('Àdùn',0);const result=await job.perform();assert.equal(result.revision,1);assert.equal(h.requests[0].operation,'profile-update');assert.equal(h.requests[0].expectedRevision,0);assert.equal(h.requests[0].displayName,'Àdùn');
});
test('wrong account response metadata is unavailable even when its HTTP status succeeds',async()=>{
 const h=harness(()=>Response.json({userId:B,accountGeneration:G,id:ID,acknowledged:true,revision:1}));await assert.rejects(h.client.prepareSave('City').perform(),/private-progress-unavailable/);
});

test('an owner change while the response body is still arriving also retires the action',async()=>{
 let release;const body=new Promise(resolve=>{release=resolve;});const h=harness(()=>({ok:true,status:200,json:()=>body}));const save=h.client.prepareSave('City').perform();await new Promise(resolve=>setImmediate(resolve));h.change();release({userId:A,accountGeneration:G,id:ID,acknowledged:true,revision:1});await assert.rejects(save,/account-authority-ended/);
});

test('native list pagination uses explicit cursor fields and rejects malformed save metadata',async()=>{
 const cursor={beforeId:ID,beforeUpdatedAt:'2026-12-21T00:00:00Z'};const h=harness(()=>Response.json({userId:A,accountGeneration:G,slots:[],nextCursor:null}));await h.client.list({cursor});assert.equal(h.requests[0].beforeId,ID);assert.equal(h.requests[0].beforeUpdatedAt,cursor.beforeUpdatedAt);
 const bad=harness(()=>Response.json({userId:A,accountGeneration:G,slots:[{id:ID,name:'City',revision:1}],nextCursor:null}));await assert.rejects(bad.client.list(),/private-progress-unavailable/);
});

test('private authority failure requires the canonical account invalidation callback',async()=>{
 let cleared=0;const client=createCityProgressClient({identity:()=>({step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000}),onUnauthorized:()=>{cleared++;},fetcher:async()=>Response.json({error:'account-authority-ended'},{status:401})});await assert.rejects(client.profile(),/account-authority-ended/);assert.equal(cleared,1);assert.throws(()=>createCityProgressClient({identity:()=>null}),/private-progress-unavailable/);
});


test('unauthorized status retires canonical authority without waiting for a body',async()=>{
 let cleared=0;const client=createCityProgressClient({identity:()=>({step:'signed-in',userId:A,accountGeneration:G,remainingMs:60000}),onUnauthorized:()=>{cleared++;},fetcher:async()=>({ok:false,status:401,json(){throw Error('body must not be read');}})});await assert.rejects(client.profile(),/account-authority-ended/);assert.equal(cleared,1);
});
test('a delayed Open cannot replace a different or advanced native world',async()=>{
 for(const boundary of ['bump','replace']){let release;const wait=new Promise(resolve=>{release=resolve;});const h=harness(async()=>{await wait;return Response.json({userId:A,accountGeneration:G,slot:{id:ID,name:'City',revision:2,gameId:'game26',codecId:'adigun-city-native-v1',updatedAt:'2026-12-21T00:00:00Z',nativeState:state}});});const open=h.client.open(ID);h[boundary]();release();await assert.rejects(open,/native-scope-unavailable/);assert.equal(h.opened(),undefined);}
});

test('Close abort still prevents native adoption when a transport ignores cancellation',async()=>{let release;const wait=new Promise(resolve=>{release=resolve;}),h=harness(async()=>{await wait;return Response.json({userId:A,accountGeneration:G,slot:{id:ID,name:'City',revision:2,gameId:'game26',codecId:'adigun-city-native-v1',updatedAt:'2026-12-21T00:00:00Z',nativeState:state}});}),abort=new AbortController(),open=h.client.open(ID,{signal:abort.signal});abort.abort();release();await assert.rejects(open,/native-reopen-cancelled/);assert.equal(h.opened(),undefined);});

test('authoritative quota refusal does not bind or acknowledge a cloud native save',async()=>{const h=harness(()=>Response.json({error:'private-quota-exceeded'},{status:507}));await assert.rejects(h.client.prepareSave('Native slot').perform(),/private-quota-exceeded/);assert.equal(h.binding.current(),null);});
