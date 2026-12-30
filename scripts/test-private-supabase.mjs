// Real disposable Supabase Auth/PostgREST/PostgreSQL/Mailpit only. No hosted URL,
// service-role client, production email or deployed-private claim.
import {execFileSync,spawnSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import accountWorker,{resolvePrivateAccountAuthority} from '../cloudflare/account.mjs';
import {createNativeProgressHandler} from '../cloudflare/native-progress.mjs';
import {exercisePrivateQuota} from '../tests/private-lab/quota.mjs';
import {exercisePrivateNativeBrowser} from '../tests/private-lab/browser-native.mjs';
import {validateCityNativeState} from '../docs/proposals/city-native-codec.mjs';
async function main(){
const project='gamesbank-private-lab',origin='https://gamesbank-preview.example.test';
const config=JSON.parse(readFileSync('supabase/config.json','utf8'));
assert.ok(config.project_id===project&&config.api.port===55421&&config.db.port===55422&&config.local_smtp.port===55424,'Wrong disposable project/ports; refusing test');
const status=execFileSync('supabase',['status','-o','env'],{encoding:'utf8'});
const setting=name=>status.match(new RegExp('^'+name+'="?([^"\\s]+)"?$','m'))?.[1];
const api=setting('API_URL'),publicKey=setting('PUBLISHABLE_KEY')||setting('ANON_KEY'),mail='http://127.0.0.1:55424';
assert.ok(api&&new URL(api).hostname==='127.0.0.1'&&new URL(api).port==='55421'&&publicKey,'Loopback-only local API required');
const container='supabase_db_'+project,repo=fileURLToPath(new URL('../',import.meta.url));let checks=0;
class LabCheckFailure extends Error {}
function check(value,label){if(!value)throw new LabCheckFailure(label);checks++;}
function sql(text,label){const result=spawnSync('docker',['exec','-i',container,'psql','-X','-q','-U','postgres','-d','postgres','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8'});if(result.status!==0)throw new LabCheckFailure('Local SQL failed: '+label);}
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
// Baseline production schema was installed exactly once by the fresh stack.
// Preview bootstrap is its own product namespace in THIS disposable database.
sql(source('supabase/migrations/20261123215323_adigungamesbank_product_accounts.sql').replaceAll('adigungamesbank_','adigungamesbank_preview_'),'fresh preview baseline');
sql(source('docs/proposals/private-native-preview-owner-gateway.sql'),'fresh preview missing-gateway proposal');
const environments=[];
for(const prefix of ['adigungamesbank','adigungamesbank_preview']){
 const proof=randomBytes(36).toString('hex'),digest=createHash('sha256').update(proof).digest('hex'),preview=prefix.endsWith('_preview');
 const suffix=preview?'-preview':'';
 sql(source('docs/proposals/private-native-progress'+suffix+'.sql'),'reviewed private tables '+prefix);
 sql(source('docs/proposals/private-native-policy'+suffix+'.sql'),'proposed fail-closed policy '+prefix);
 // Explicit disposable fixture capacities, never production policy approval.
 sql('insert into '+prefix+'_private.native_saving_policy(singleton,owner_slots_limit,owner_receipts_limit,total_slots_limit,total_profiles_limit,total_receipts_limit,native_bytes_limit,receipt_retention_seconds) values(true,100,10000,1000,100,100000,104857600,604800)','controlled local capacities '+prefix);
 sql(source('docs/proposals/private-native-progress'+suffix+'-rpc.sql'),'reviewed private RPC '+prefix);
 sql('truncate '+prefix+"_private.account_worker_key; insert into "+prefix+"_private.account_worker_key(singleton,proof_hash) values(true,decode('"+digest+"','hex')); notify pgrst,'reload schema';",'local proof only '+prefix);
 environments.push({prefix,proof,secret:randomBytes(36).toString('hex')});
}
const realFetch=globalThis.fetch;let capture;
globalThis.fetch=async(...args)=>{const response=await realFetch(...args),url=new URL(String(args[0]));if(capture&&url.pathname==='/auth/v1/verify'&&response.ok){const data=await response.clone().json();capture.providerToken=data.access_token;}return response;};
const allow={limit:async()=>({success:true})}; // Controlled binding fixture, not production rate policy.
const jar=()=>new Map();
function absorb(client,response){for(const value of response.headers.getSetCookie()){const pair=value.split(';',1)[0],index=pair.indexOf('='),name=pair.slice(0,index),content=pair.slice(index+1);if(/Max-Age=0(?:;|$)/i.test(value)||!content)client.jar.delete(name);else client.jar.set(name,content);}}
const cookies=client=>[...client.jar].map(([key,value])=>key+'='+value).join('; ');
async function post(client,body,privateAPI=false,overrideCookie){const response=await(privateAPI?client.handler:accountWorker).fetch(new Request(origin+(privateAPI?'/api/native-progress':'/api/account'),{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:overrideCookie??cookies(client)},body:JSON.stringify(body)}),client.env);absorb(client,response);const data=await response.json();return{status:response.status,data};}
const native=(client,operation,input={},cookie)=>post(client,{generation:client.generation,operation,...input},true,cookie);
async function inbox(){const response=await realFetch(mail+'/api/v1/messages');check(response.ok,'Mailpit local API');const data=await response.json();check(Array.isArray(data.messages),'Real Mailpit message list');return data.messages;}
async function delivered(client){for(let attempt=0;attempt<50;attempt++){const messages=await inbox(),message=messages.find(item=>!client.seen.has(item.ID)&&item.To.some(to=>to.Address===client.email));if(message){client.seen.add(message.ID);const detail=await(await realFetch(mail+'/api/v1/message/'+message.ID)).json(),match=detail.HTML?.match(/<strong>\s*(\d{6,10})\s*<\/strong>/i);check(!!match,'Actual OTP template required');return match[1];}await delay(200);}throw new LabCheckFailure('Local delivery deadline exceeded');}
async function credentials(client,mode){
 // This is the explicitly configured LOCAL SMTP one-second interval.
 await delay(1150);const intent=crypto.randomUUID();capture=client;
 const begin=await post(client,{step:'begin',mode,email:client.email,password:client.password,intent});check(begin.status===200&&begin.data.step==='verify'&&begin.data.intent===intent,'Real account challenge');
 const code=await delivered(client),before=await inbox();
 const status=await post(client,{step:'status',intent});check(status.data.pendingVerification?.intent===intent,'Real pending challenge status');
 const after=await inbox();check(after.length===before.length,'Status must not resend email');
 const verify=await post(client,{step:'verify',intent,code});capture=null;
 check(verify.status===200&&verify.data.step===(mode==='register'?'registered':'signed-in'),'Real provider verification transition');
 if(mode==='register'){const state=await post(client,{step:'status'});check(state.data.step==='guest','Registration must not silently sign in');}
 else{client.generation=verify.data.accountGeneration;client.userId=verify.data.userId;check(typeof client.generation==='string'&&typeof client.userId==='string','Verified stable identity');}
 return verify;
}
const makeClient=(environment,tag)=>{const env={SUPABASE_URL:api,SUPABASE_PUBLISHABLE_KEY:publicKey,ACCOUNT_SECRET:environment.secret,ACCOUNT_RPC_PROOF:environment.proof,PRODUCT_ACCOUNT_PREFIX:environment.prefix,ACCOUNT_LIMITER:allow,GAMESBANK_PRIVATE_PROGRESS_ENABLED:'true',PRIVATE_PROGRESS_READ_LIMITER:allow,PRIVATE_PROGRESS_WRITE_LIMITER:allow};return{env,handler:createNativeProgressHandler(),jar:jar(),seen:new Set(),password:randomBytes(24).toString('base64url'),email:'native-'+tag+'-'+randomBytes(5).toString('hex')+'@example.test'};};
async function directRPC(client,input,token=publicKey){return realFetch(api+'/rest/v1/rpc/'+client.env.PRODUCT_ACCOUNT_PREFIX+'_native_progress',{method:'POST',headers:{apikey:publicKey,Authorization:'Bearer '+token,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify(input)});}
const results=[];
try{
 // A schema notification is asynchronous: require the actual gateway, not a sleep.
 for(const environment of environments){
  const probe=makeClient(environment,'readiness');let ready=false;
  for(let attempt=0;attempt<20;attempt++){
   const response=await directRPC(probe,{worker_proof:'invalid',owner_id:crypto.randomUUID(),provider_session_id:crypto.randomUUID(),operation:'profile-read',input:{}});
   if(response.ok&&(await response.json()).error==='account-authority-ended'){ready=true;break;}
   await delay(250);
  }
  check(ready,'Real PostgREST gateway ready '+environment.prefix);
 }

 for(const environment of environments){
  const A=makeClient(environment,'a'),B=makeClient(environment,'b');
  for(const client of [A,B]){await credentials(client,'register');await credentials(client,'sign-in');}
  check(A.userId!==B.userId,'Two real provider users');
  const authority=await resolvePrivateAccountAuthority(new Request(origin,{headers:{Cookie:cookies(A)}}),A.env,A.generation);check(authority?.userId===A.userId,'Real sealed Worker/provider/database authority');
  const denied=await directRPC(A,{worker_proof:'invalid',owner_id:A.userId,provider_session_id:authority.providerSessionId,operation:'profile-read',input:{}});check(denied.ok&&(await denied.json()).error==='account-authority-ended','Publishable role/caller UID alone deny');
  const roleOnly=await directRPC(A,{worker_proof:environment.proof,owner_id:A.userId,provider_session_id:authority.providerSessionId,operation:'profile-read',input:{}},A.providerToken);check(!roleOnly.ok,'Direct authenticated RPC execution denied');
  let response=await native(A,'profile-read');check(response.status===200&&response.data.profile.revision===0&&response.data.profile.verifiedProductEmail===A.email,'Actual own profile');
  response=await native(A,'profile-update',{operationId:crypto.randomUUID(),expectedRevision:0,displayName:'Ọ̀nà Ìlú'});check(response.status===200&&response.data.revision===1,'Real profile create');
  response=await native(A,'profile-update',{operationId:crypto.randomUUID(),expectedRevision:1,displayName:'Ìrìn tuntun'});check(response.status===200&&response.data.revision===2,'Real profile change');
  response=await native(B,'profile-read');check(response.status===200&&response.data.profile.displayName===null&&response.data.profile.verifiedProductEmail===B.email,'B cannot see A profile');
  const payload=validateCityNativeState({'adigun-city-contract':'0','adigun-city-active-run':'{ "contract":0,"stop":1,"x":-66,"z":31,"yaw":0,"seconds":10 }'});
  const create={operationId:crypto.randomUUID(),gameId:'game26',codecId:'adigun-city-native-v1',name:'Àkọ́kọ́ Ìlú',nativeState:payload};
  response=await native(A,'slot-create',create);check(response.status===200&&response.data.acknowledged===true&&response.data.revision===1,'Durable real native slot');const id=response.data.id;
  response=await native(A,'slot-create',create);check(response.status===200&&response.data.id===id&&response.data.replayed===true,'Real retry is idempotent');
  response=await native(B,'slot-list');check(response.status===200&&response.data.slots.length===0,'B list is isolated');
  for(const operation of ['slot-read','slot-update','slot-rename','slot-delete']){const input={id,...(operation==='slot-read'?{}:{operationId:crypto.randomUUID(),expectedRevision:1}),...(['slot-update','slot-rename'].includes(operation)?{name:'B denied'}:{}),...(operation==='slot-update'?{nativeState:payload}:{})};response=await native(B,operation,input);check(response.status===404&&response.data.error==='slot-unavailable','Real direct ID denial '+operation);}
  response=await native(A,'slot-rename',{id,operationId:crypto.randomUUID(),expectedRevision:1,name:'Ìrìn tuntun'});check(response.status===200&&response.data.id===id&&response.data.revision===2,'Rename preserves slot identity');
  response=await native(A,'slot-read',{id});check(response.status===200&&response.data.slot.name==='Ìrìn tuntun'&&Object.keys(payload).every(key=>response.data.slot.nativeState[key]===payload[key]),'Native bytes/title reopen through real DB');
  response=await native(A,'slot-rename',{id,operationId:crypto.randomUUID(),expectedRevision:1,name:'Stale'});check(response.status===409,'Real revision conflict');
  const oldCookie=cookies(A),oldGeneration=A.generation;response=await post(A,{step:'sign-out',generation:A.generation,expectedOwnerId:A.userId});check(response.status===200&&response.data.revocationConfirmed===true,'Real product logout');
  response=await post(A,{operation:'slot-read',generation:oldGeneration,id},true,oldCookie);check(response.status===401,'Old sealed session cannot read after logout');
  await credentials(A,'sign-in');response=await native(A,'slot-read',{id});check(response.status===200&&response.data.slot.revision===2,'Verified return to A preserves actual slot');
  const disabled={...A.env,GAMESBANK_PRIVATE_PROGRESS_ENABLED:undefined};const off=await A.handler.fetch(new Request(origin+'/api/native-progress',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookies(A)},body:JSON.stringify({generation:A.generation,operation:'slot-list'})}),disabled);check(off.status===503,'No activation without explicit flag');
  response=await native(A,'slot-delete',{id,operationId:crypto.randomUUID(),expectedRevision:2});check(response.status===200,'Real own deletion');response=await native(A,'slot-read',{id});check(response.status===404,'Deleted slot unavailable');
  const browser=process.env.PRIVATE_LAB_BROWSER==='true'?await exercisePrivateNativeBrowser({A,B,origin,repo,check,accountWorker,signin:()=>credentials(A,'sign-in')}):null;
  const quota=await exercisePrivateQuota({prefix:environment.prefix,A,B,native,sql,check});
  results.push({quota,browser,namespace:environment.prefix,status:'PASS',realProviderUsers:2,registrationAndFreshSignin:true,profileAndDirectIDCRUD:true,nativeStringsPreserved:true,revisionAndIdempotency:true,logoutAndSameUserReturn:true});
 }
 // Distinct existing product namespaces/proofs; no production/preview fallback.
 const first=makeClient(environments[0],'scope');await credentials(first,'register');await credentials(first,'sign-in');
 const second=makeClient(environments[1],'scope-check');second.jar=first.jar;second.generation=first.generation;const cross=await native(second,'profile-read');check(cross.status===401,'A different product-environment envelope cannot restore authority');
 const report={status:'PASS',checks,source:process.env.PRIVATE_LAB_REVIEWED_HEAD??null,checkout:execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),project,backend:'real disposable Supabase Auth/PostgREST/PostgreSQL/Mailpit',worker:'actual in-process Worker with controlled limiter bindings',results,hostedQueries:0,productionChanges:0,productionEmail:0,limitations:['Not deployed Worker or production two-account privacy',...(process.env.PRIVATE_LAB_BROWSER==='true'?['Browser uses in-process Worker routing, not deployed private services']:['No native browser phase requested']),'No private feature activation']};
 const output=repo+'test-results';mkdirSync(output,{recursive:true});writeFileSync(output+'/private-supabase-lab.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:'PASS',checks,environments:results.map(item=>item.namespace),scope:'real disposable local backend/in-process Worker; no production changes/mail/activation'}));
}catch(error){const location=error?.stack?.match(/test-private-supabase\.mjs:\d+:\d+/)?.[0]??'setup';console.error('FAIL isolated native lab at '+location+(error instanceof LabCheckFailure?' ['+error.message+']':'')+'; credentials/message bodies withheld');process.exitCode=1;}
finally{globalThis.fetch=realFetch;}

}
main().catch(()=>{console.error('FAIL isolated native lab setup; credentials/message bodies withheld');process.exitCode=1;});
