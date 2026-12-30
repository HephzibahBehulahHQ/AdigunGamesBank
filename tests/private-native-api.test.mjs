import {test} from 'node:test';import assert from 'node:assert/strict';
import {createNativeProgressHandler} from '../cloudflare/native-progress.mjs';
import {resolvePrivateAccountAuthority} from '../cloudflare/account.mjs';
const A='11111111-1111-4111-8111-111111111111',S='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',G='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const site='https://gamesbank.fixture.test',yes={limit:async()=>({success:true})};
const env={PRODUCT_ACCOUNT_PREFIX:'adigungamesbank',GAMESBANK_PRIVATE_PROGRESS_ENABLED:'true',SUPABASE_URL:'https://unit.supabase.test',SUPABASE_PUBLISHABLE_KEY:'fixture-publishable',ACCOUNT_RPC_PROOF:'fixture-proof',ACCOUNT_SECRET:'fixture-secret',PRIVATE_PROGRESS_READ_LIMITER:yes,PRIVATE_PROGRESS_WRITE_LIMITER:yes};
const authority=async()=>({userId:A,providerSessionId:S,accountGeneration:G,expiresAtMs:Date.now()+60000});
const request=body=>new Request(site+'/api/native-progress',{method:'POST',headers:{Origin:site,'Content-Type':'application/json'},body:JSON.stringify({generation:G,...body})});
test('private progress stays OFF without flag/bindings and denies caller identity fields before RPC',async()=>{
 let calls=0;const handler=createNativeProgressHandler({resolveAuthority:authority,fetcher:async()=>{calls++;return Response.json({});}});
 assert.equal((await handler.fetch(request({operation:'profile-read'}),{...env,GAMESBANK_PRIVATE_PROGRESS_ENABLED:undefined})).status,503);
 assert.equal((await handler.fetch(request({operation:'profile-read'}),{...env,PRIVATE_PROGRESS_WRITE_LIMITER:undefined})).status,503);
 assert.equal((await handler.fetch(request({operation:'profile-read'}),{...env,PRODUCT_ACCOUNT_PREFIX:undefined})).status,503);
 assert.equal((await handler.fetch(request({operation:'profile-read',user_id:A}),env)).status,400);
 assert.equal((await handler.fetch(new Request(site+'/api/native-progress',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),env)).status,403);assert.equal(calls,0);
});
test('private API uses only server-derived stable owner/session and explicit product namespace',async()=>{
 let recorded;const handler=createNativeProgressHandler({resolveAuthority:authority,fetcher:async(url,init)=>{recorded={url:String(url),body:JSON.parse(init.body)};return Response.json({acknowledged:true,id:crypto.randomUUID(),revision:1,replayed:false});}});
 const response=await handler.fetch(request({operation:'slot-create',operationId:crypto.randomUUID(),gameId:'game26',codecId:'adigun-city-native-v1',name:'Ọ̀nà Ìlú',nativeState:{'adigun-city-contract':'0'}}),{...env,PRODUCT_ACCOUNT_PREFIX:'adigungamesbank_preview'});
 assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'no-store');const result=await response.json();assert.equal(result.userId,A);assert.equal(result.accountGeneration,G);
 assert.ok(recorded.url.endsWith('/rest/v1/rpc/adigungamesbank_preview_native_progress'));assert.ok(recorded.body.owner_id===A&&recorded.body.provider_session_id===S&&recorded.body.worker_proof===env.ACCOUNT_RPC_PROOF);assert.equal(recorded.body.input.name,'Ọ̀nà Ìlú');assert.equal(Object.hasOwn(recorded.body.input,'owner_id'),false);
});
test('authority expiry, backend conflict, invalid native data and oversized body never acknowledge a save',async()=>{
 const expired=createNativeProgressHandler({resolveAuthority:async()=>({...await authority(),expiresAtMs:Date.now()-1}),fetcher:async()=>{throw Error('must not fetch');}});assert.equal((await expired.fetch(request({operation:'profile-read'}),env)).status,401);
 let calls=0;const handler=createNativeProgressHandler({resolveAuthority:authority,fetcher:async()=>{calls++;return Response.json({error:'revision-conflict'});}});
 const mutation={operation:'slot-update',id:crypto.randomUUID(),operationId:crypto.randomUUID(),expectedRevision:1,name:'Native slot',nativeState:{'adigun-city-contract':'0'}};
 assert.equal((await handler.fetch(request(mutation),env)).status,409);
 assert.equal((await handler.fetch(request({...mutation,nativeState:{unknown:'not accepted'}}),env)).status,422);
 assert.equal((await handler.fetch(request({...mutation,name:'   '}),env)).status,422);
 assert.equal((await handler.fetch(request({...mutation,nativeState:{'adigun-city-discoveries':'x'.repeat(280000)}}),env)).status,413);assert.equal(calls,1);
});
test('actual selected-cookie resolver grants nothing for an absent, unsealed or explicitly denied envelope',async()=>{
 assert.equal(await resolvePrivateAccountAuthority(new Request(site),env,G),null);
 assert.equal(await resolvePrivateAccountAuthority(new Request(site,{headers:{Cookie:'__Host-adigungamesbank-session-'+G+'=invalid'}}),env,G),null);
 assert.equal(await resolvePrivateAccountAuthority(new Request(site,{headers:{Cookie:'__Host-adigungamesbank-denied-'+G+'=1'}}),env,G),null);
});
test('malformed acknowledgements/reads and identityless authority cannot become Saved or a private list',async()=>{
 let result={acknowledged:true,id:null,revision:1};const handler=createNativeProgressHandler({resolveAuthority:authority,fetcher:async()=>Response.json(result)});
 const create={operation:'slot-create',operationId:crypto.randomUUID(),gameId:'game26',codecId:'adigun-city-native-v1',name:'Native slot',nativeState:{'adigun-city-contract':'0'}};
 assert.equal((await handler.fetch(request(create),env)).status,503);
 result={slots:[{id:crypto.randomUUID(),name:'missing durable metadata'}]};assert.equal((await handler.fetch(request({operation:'slot-list'}),env)).status,503);
 result={slots:[]};const list=await handler.fetch(request({operation:'slot-list'}),env);assert.equal(list.status,200);assert.equal((await list.json()).nextCursor,null);
 result={profile:{displayName:null,revision:0,verifiedProductEmail:'member@example.test'}};assert.equal((await handler.fetch(request({operation:'profile-read'}),env)).status,200);
 const badAuthority=createNativeProgressHandler({resolveAuthority:async()=>({accountGeneration:G,expiresAtMs:Date.now()+60000}),fetcher:async()=>{throw Error('must not fetch');}});assert.equal((await badAuthority.fetch(request({operation:'profile-read'}),env)).status,401);
 assert.equal((await handler.fetch(request({operation:['profile-read']}),env)).status,400);
});

test('enforced private capacity denial never becomes an acknowledgement or auth failure',async()=>{const handler=createNativeProgressHandler({resolveAuthority:authority,fetcher:async()=>Response.json({error:'private-quota-exceeded'})}),response=await handler.fetch(request({operation:'slot-create',operationId:crypto.randomUUID(),gameId:'game26',codecId:'adigun-city-native-v1',name:'Native slot',nativeState:{'adigun-city-contract':'0'}}),env);assert.equal(response.status,507);const result=await response.json();assert.equal(result.error,'private-quota-exceeded');assert.equal(result.acknowledged,undefined);assert.equal(response.headers.get('Cache-Control'),'no-store');});
