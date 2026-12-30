// Unwired/OFF source proposal. The public router and Wrangler configuration do
// not import/expose this handler. Root review/provisioning/real acceptance first.
import {resolvePrivateAccountAuthority} from './account.mjs';
import {validateCityNativeState,CITY_NATIVE_CODEC_ID} from '../shared/city-native-codec.js';
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const fields={
 'profile-read':[], 'profile-update':['operationId','expectedRevision','displayName'],
 'slot-list':['beforeUpdatedAt','beforeId'], 'slot-read':['id'],
 'slot-create':['operationId','gameId','codecId','name','nativeState'],
 'slot-update':['operationId','id','expectedRevision','name','nativeState'],
 'slot-rename':['operationId','id','expectedRevision','name'], 'slot-delete':['operationId','id','expectedRevision']
};
const mutations=new Set(['profile-update','slot-create','slot-update','slot-rename','slot-delete']);
const errors={'account-authority-ended':401,'slot-unavailable':404,'revision-conflict':409,'operation-conflict':409,'private-quota-exceeded':507,'invalid-request':400,'invalid-native-or-profile-data':422};
const reply=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Pragma':'no-cache','X-Content-Type-Options':'nosniff'}});
function named(value,limit){return typeof value==='string'&&value.trim().length>0&&[...value].length<=limit&&new TextEncoder().encode(value).length<=limit*4&&!/\p{Cc}/u.test(value);}
async function boundedJSON(request){
 if(!request.body)throw Error('invalid-request');const reader=request.body.getReader(),chunks=[];let total=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>270336){await reader.cancel();throw Error('payload-too-large');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw Error('invalid-request');}
}
function validate(operation,input){
 if(mutations.has(operation)&&!uuid(input.operationId))throw Error('invalid-request');
 if(['slot-read','slot-update','slot-rename','slot-delete'].includes(operation)&&!uuid(input.id))throw Error('invalid-request');
 if(['profile-update','slot-update','slot-rename','slot-delete'].includes(operation)&&(!Number.isSafeInteger(input.expectedRevision)||input.expectedRevision<(operation==='profile-update'?0:1)||input.expectedRevision>=Number.MAX_SAFE_INTEGER))throw Error('invalid-request');
 if(operation==='profile-update'&&!named(input.displayName,80))throw Error('invalid-name');
 if(['slot-create','slot-update','slot-rename'].includes(operation)&&!named(input.name,120))throw Error('invalid-name');
 if(operation==='slot-create'&&(input.gameId!=='game26'||input.codecId!==CITY_NATIVE_CODEC_ID))throw Error('invalid-native-state');
 if(['slot-create','slot-update'].includes(operation)){try{validateCityNativeState(input.nativeState);}catch{throw Error('invalid-native-state');}}
 if(operation==='slot-list'){
  if(Object.hasOwn(input,'beforeUpdatedAt')!==Object.hasOwn(input,'beforeId'))throw Error('invalid-request');
  if(Object.hasOwn(input,'beforeUpdatedAt')&&(!uuid(input.beforeId)||typeof input.beforeUpdatedAt!=='string'||!Number.isFinite(Date.parse(input.beforeUpdatedAt))))throw Error('invalid-request');
 }
}
export function createNativeProgressHandler({resolveAuthority=resolvePrivateAccountAuthority,fetcher=(...args)=>fetch(...args)}={}){
 return{async fetch(request,env){
  const url=new URL(request.url);if(url.pathname!=='/api/native-progress')return reply(404,{error:'not-found'});
  if(request.headers.get('Origin')!==url.origin)return reply(403,{error:'origin-required'});
  if(request.method!=='POST')return reply(405,{error:'method-not-allowed'});
  if(env.GAMESBANK_PRIVATE_PROGRESS_ENABLED!=='true')return reply(503,{error:'private-progress-unavailable'});
  const prefix=env.PRODUCT_ACCOUNT_PREFIX;
  if(!['adigungamesbank','adigungamesbank_preview'].includes(prefix)||!env.SUPABASE_URL||!env.SUPABASE_PUBLISHABLE_KEY||!env.ACCOUNT_RPC_PROOF||!env.ACCOUNT_SECRET||!env.PRIVATE_PROGRESS_READ_LIMITER||!env.PRIVATE_PROGRESS_WRITE_LIMITER)return reply(503,{error:'private-progress-unavailable'});
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply(415,{error:'json-required'});
  try{
   const body=await boundedJSON(request),operation=body?.operation;
   if(!body||typeof body!=='object'||Array.isArray(body)||typeof operation!=='string'||!Object.hasOwn(fields,operation)||!uuid(body.generation)||Object.keys(body).some(key=>!['operation','generation',...fields[operation]].includes(key)))return reply(400,{error:'invalid-request'});
   const limiter=mutations.has(operation)?env.PRIVATE_PROGRESS_WRITE_LIMITER:env.PRIVATE_PROGRESS_READ_LIMITER;
   if(!(await limiter.limit({key:prefix+':ip:'+(request.headers.get('CF-Connecting-IP')||'unknown')})).success)return reply(429,{error:'wait-and-retry'});
   const authority=await resolveAuthority(request,env,body.generation);
   if(!authority||!uuid(authority.userId)||!uuid(authority.providerSessionId)||authority.accountGeneration!==body.generation||!(authority.expiresAtMs>Date.now()))return reply(401,{error:'account-authority-ended'});
   if(!(await limiter.limit({key:prefix+':owner:'+authority.userId})).success)return reply(429,{error:'wait-and-retry'});
   const input=Object.fromEntries(fields[operation].filter(key=>Object.hasOwn(body,key)).map(key=>[key,body[key]]));validate(operation,input);
   const response=await fetcher(new URL('/rest/v1/rpc/'+prefix+'_native_progress',env.SUPABASE_URL),{method:'POST',headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+env.SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify({worker_proof:env.ACCOUNT_RPC_PROOF,owner_id:authority.userId,provider_session_id:authority.providerSessionId,operation,input})});
   if(!response.ok)return reply(503,{error:'private-progress-unavailable'});
   const result=await response.json();if(!(authority.expiresAtMs>Date.now()))return reply(401,{error:'account-authority-ended'});
   if(!result||typeof result!=='object'||Array.isArray(result))return reply(503,{error:'private-progress-unavailable'});
   if(result.error){const known=typeof result.error==='string'&&Object.hasOwn(errors,result.error);return reply(known?errors[result.error]:503,{error:known?result.error:'private-progress-unavailable'});}
   if(operation==='profile-read'&&(!result.profile||!Number.isSafeInteger(result.profile.revision)||result.profile.revision<0||(result.profile.revision===0?result.profile.displayName!==null:!named(result.profile.displayName,80))||typeof result.profile.verifiedProductEmail!=='string'||!result.profile.verifiedProductEmail.trim()))return reply(503,{error:'private-progress-unavailable'});
   const metadata=slot=>slot&&uuid(slot.id)&&named(slot.name,120)&&typeof slot.gameId==='string'&&typeof slot.codecId==='string'&&Number.isSafeInteger(slot.revision)&&slot.revision>0&&typeof slot.updatedAt==='string'&&Number.isFinite(Date.parse(slot.updatedAt));
   if(operation==='slot-list'){if(!Array.isArray(result.slots)||result.slots.length>50||result.slots.some(slot=>!metadata(slot)))return reply(503,{error:'private-progress-unavailable'});const last=result.slots.at(-1);result.nextCursor=result.slots.length===50?{beforeUpdatedAt:last.updatedAt,beforeId:last.id}:null;}
   if(operation==='slot-read'){if(!metadata(result.slot)||result.slot.id!==input.id)return reply(503,{error:'private-progress-unavailable'});if(result.slot.gameId!=='game26'||result.slot.codecId!==CITY_NATIVE_CODEC_ID)return reply(422,{error:'unsupported-native-codec'});try{validateCityNativeState(result.slot.nativeState);}catch{return reply(422,{error:'invalid-native-state'});}}
   if(mutations.has(operation)&&(result.acknowledged!==true||!Number.isSafeInteger(result.revision)||result.revision!==(operation==='slot-create'?1:input.expectedRevision+1)||(operation==='profile-update'?result.id!==null:!uuid(result.id))||(['slot-update','slot-rename','slot-delete'].includes(operation)&&result.id!==input.id)))return reply(503,{error:'private-progress-unavailable'});
   return reply(200,{...result,userId:authority.userId,accountGeneration:authority.accountGeneration});
  }catch(error){const code=error?.message;if(code==='payload-too-large')return reply(413,{error:code});if(['invalid-request','invalid-name','invalid-native-state'].includes(code))return reply(code==='invalid-request'?400:422,{error:code});return reply(503,{error:'private-progress-unavailable'});}
 }};
}
export default createNativeProgressHandler();
