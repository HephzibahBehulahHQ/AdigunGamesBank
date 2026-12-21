// Uninstalled explicit City named-browser saves. Original automatic recovery
// keys are untouched. Activation requires a reviewed local quota/receipt policy.
import {CITY_NATIVE_CODEC_ID,validateCityNativeState} from './city-native-codec.js';
const key='adigun-city-named-slots-v1';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const named=value=>typeof value==='string'&&value.trim().length>0&&[...value].length<=120&&new TextEncoder().encode(value).length<=480&&!/\p{Cc}/u.test(value);
export function createCityBrowserSlots({identity,store,locks=globalThis.navigator?.locks,policy}){
 if(!Number.isSafeInteger(policy?.maxSlots)||policy.maxSlots<1||!Number.isSafeInteger(policy.maxReceipts)||policy.maxReceipts<1||!Number.isSafeInteger(policy.maxBytes)||policy.maxBytes<1||policy.maxBytes>8*1024*1024)throw Error('browser-saving-unavailable');
 function owner(){const value=identity();if(value?.step!=='signed-in'||!uuid(value.userId)||!uuid(value.accountGeneration)||!(value.remainingMs>0))throw Error('account-authority-ended');return{userId:value.userId,generation:value.accountGeneration};}
 const same=scope=>{try{const next=owner();return next.userId===scope.userId&&next.generation===scope.generation;}catch{return false;}};
 function capture(scope){if(!same(scope))throw Error('account-authority-ended');const value=store();if(!value?.isCurrent?.()||value.ownerId!==scope.userId)throw Error('native-scope-unavailable');return value;}
 function read(storage){const raw=storage.getItem(key);if(raw===null)return{version:1,slots:[],receipts:[]};if(new TextEncoder().encode(raw).length>policy.maxBytes)throw Error('browser-save-unavailable');let value;try{value=JSON.parse(raw);}catch{throw Error('browser-save-unavailable');}
  if(value?.version!==1||!Array.isArray(value.slots)||!Array.isArray(value.receipts)||value.slots.length>policy.maxSlots||value.receipts.length>policy.maxReceipts)throw Error('unsupported-native-format');
  const ids=new Set();for(const slot of value.slots){if(!uuid(slot.id)||ids.has(slot.id)||!named(slot.name)||slot.gameId!=='game26'||slot.codecId!==CITY_NATIVE_CODEC_ID||!Number.isSafeInteger(slot.revision)||slot.revision<1||!Number.isFinite(Date.parse(slot.updatedAt)))throw Error('browser-save-unavailable');ids.add(slot.id);validateCityNativeState(slot.nativeState);}
  if(value.receipts.some(item=>!uuid(item.operationId)||typeof item.fingerprint!=='string'||!item.result))throw Error('browser-save-unavailable');return value;
 }
 function commit(storage,value,scope){if(!same(scope)||!storage.isCurrent())throw Error('account-authority-ended');const raw=JSON.stringify(value);if(new TextEncoder().encode(raw).length>policy.maxBytes)throw Error('browser-quota-exceeded');storage.setItem(key,raw);if(!same(scope)||!storage.isCurrent()||storage.getItem(key)!==raw||!storage.isDurable(key))throw Error('browser-save-unconfirmed');}
 async function locked(scope,action){if(!locks?.request)throw Error('browser-saving-unavailable');return locks.request('adigungamesbank-city-slots:'+scope.userId,()=>{const storage=capture(scope);return action(storage);});}
 function prepared(operation,input){const scope=owner(),operationId=crypto.randomUUID(),body=structuredClone(input),fingerprint=JSON.stringify({operation,input:body});
  return Object.freeze({operationId,async perform({checkCurrent}={}){return locked(scope,storage=>{
   if(checkCurrent!==undefined){if(typeof checkCurrent!=='function')throw Error('invalid-request');checkCurrent();}
   const value=read(storage),prior=value.receipts.find(item=>item.operationId===operationId);
   if(prior){if(prior.fingerprint!==fingerprint)throw Error('operation-conflict');if(!storage.isDurable(key))commit(storage,value,scope);return Object.freeze({...prior.result,replayed:true,destination:'browser',durable:true});}
   if(storage.getItem(key)!==null&&!storage.isDurable(key))throw Error('browser-save-unconfirmed');
   let slot;if(operation==='create'){const existing=value.slots.find(item=>item.id===operationId);if(existing){const expected=body.nativeState,actual=existing.nativeState;if(existing.revision!==1||existing.name!==body.name||Object.keys(actual).length!==Object.keys(expected).length||Object.keys(expected).some(key=>actual[key]!==expected[key]))throw Error('operation-history-unavailable');return Object.freeze({id:existing.id,revision:1,acknowledged:true,replayed:true,destination:'browser',durable:true});}if(value.slots.length>=policy.maxSlots)throw Error('browser-quota-exceeded');slot={id:operationId,gameId:'game26',codecId:CITY_NATIVE_CODEC_ID,name:body.name,nativeState:body.nativeState,revision:1,updatedAt:new Date().toISOString()};value.slots.push(slot);}
   else{slot=value.slots.find(item=>item.id===body.id);if(!slot)throw Error('slot-unavailable');if(slot.revision!==body.expectedRevision)throw Error('revision-conflict');slot.name=body.name;if(operation==='update')slot.nativeState=body.nativeState;slot.revision++;slot.updatedAt=new Date().toISOString();}
   const result={id:slot.id,revision:slot.revision,acknowledged:true};value.receipts.push({operationId,fingerprint,result});if(value.receipts.length>policy.maxReceipts)value.receipts.splice(0,value.receipts.length-policy.maxReceipts);commit(storage,value,scope);return Object.freeze({...result,replayed:false,destination:'browser',durable:true});
  });}});
 }
 function title(value){if(!named(value))throw Error('invalid-name');}
 function target(id,revision){if(!uuid(id)||!Number.isSafeInteger(revision)||revision<1||revision>=Number.MAX_SAFE_INTEGER)throw Error('invalid-request');}
 return Object.freeze({
  async list(){const scope=owner();return locked(scope,storage=>{const value=read(storage);return{slots:value.slots.map(({nativeState,...metadata})=>metadata),durable:storage.getItem(key)===null||storage.isDurable(key)};});},
  async read(id){if(!uuid(id))throw Error('invalid-request');const scope=owner();return locked(scope,storage=>{const slot=read(storage).slots.find(item=>item.id===id);if(!slot)throw Error('slot-unavailable');return Object.freeze({...slot,durable:storage.isDurable(key)});});},
  prepareSave(name,nativeState,{id=null,expectedRevision=0}={}){title(name);const state=validateCityNativeState(nativeState);if(id!==null){target(id,expectedRevision);return prepared('update',{id,name,nativeState:state,expectedRevision});}return prepared('create',{name,nativeState:state});},
  prepareRename(id,name,expectedRevision){title(name);target(id,expectedRevision);return prepared('rename',{id,name,expectedRevision});},
  async confirmPending(){const scope=owner();return locked(scope,storage=>{const value=read(storage);commit(storage,value,scope);return{destination:'browser',durable:true};});}
 });
}
