// Uninstalled City/profile UI client. Production imports no module/controller.
// Identity must come from the existing verified selected-session coordinator;
// the server still derives UID/session from its sealed cookie and live database.
import {reopenCityNative} from './city-native-operation.mjs';
import {CITY_NATIVE_CODEC_ID,validateCityNativeState} from '../shared/city-native-codec.js';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const names=(value,limit)=>typeof value==='string'&&value.trim().length>0&&[...value].length<=limit&&new TextEncoder().encode(value).length<=limit*4&&!/\p{Cc}/u.test(value);
export function createCityProgressClient({identity,native=()=>null,fetcher=(...args)=>fetch(...args),onUnauthorized,binding}){
 if(typeof identity!=='function'||typeof onUnauthorized!=='function')throw Error('private-progress-unavailable');
 function current(){const state=identity();if(state?.step!=='signed-in'||!uuid(state.userId)||!uuid(state.accountGeneration)||!(state.remainingMs>0))throw Error('account-authority-ended');return{userId:state.userId,accountGeneration:state.accountGeneration};}
 function same(ticket){try{const state=current();return state.userId===ticket.userId&&state.accountGeneration===ticket.accountGeneration;}catch{return false;}}
 async function request(ticket,operation,input={},signal){
  if(!same(ticket))throw Error('account-authority-ended');
  const response=await fetcher('/api/native-progress',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({generation:ticket.accountGeneration,operation,...input}),signal});
  if(!same(ticket))throw Error('account-authority-ended');
  if(response.status===401){onUnauthorized();throw Error('account-authority-ended');}
  let result;try{result=await response.json();}catch{throw Error('private-progress-unavailable');}
  if(!same(ticket))throw Error('account-authority-ended');
  if(!response.ok){throw Error(['private-quota-exceeded','slot-unavailable','revision-conflict','operation-conflict','wait-and-retry','invalid-native-state','invalid-name','unsupported-native-codec'].includes(result?.error)?result.error:'private-progress-unavailable');}
  if(result?.userId!==ticket.userId||result.accountGeneration!==ticket.accountGeneration)throw Error('private-progress-unavailable');
  return result;
 }
 function revision(value,minimum){if(!Number.isSafeInteger(value)||value<minimum||value>=Number.MAX_SAFE_INTEGER)throw Error('invalid-request');}
 function target(value){if(!uuid(value))throw Error('invalid-request');}
 function name(value,limit){if(!names(value,limit))throw Error('invalid-name');}
 function metadata(slot){return slot&&uuid(slot.id)&&names(slot.name,120)&&typeof slot.gameId==='string'&&typeof slot.codecId==='string'&&Number.isSafeInteger(slot.revision)&&slot.revision>0&&typeof slot.updatedAt==='string'&&Number.isFinite(Date.parse(slot.updatedAt));}
 function prepared(operation,input,{id=null,expectedRevision=0,nativeEpoch=null,nativeTarget=null,selection=null,selectionName=null}={}){
  const ticket=current(),operationId=crypto.randomUUID();
  const body=structuredClone({...input,operationId});
  return Object.freeze({operationId,async perform({signal}={}){
   if(nativeEpoch!==null&&(native()!==nativeTarget||nativeTarget.authority().authorityEpoch!==nativeEpoch))throw Error('native-scope-unavailable');
   const result=await request(ticket,operation,body,signal);
   if(nativeEpoch!==null&&(native()!==nativeTarget||nativeTarget.authority().authorityEpoch!==nativeEpoch))throw Error('native-scope-unavailable');
   if(result.acknowledged!==true||result.revision!==expectedRevision+1||(operation==='profile-update'?result.id!==null:(!uuid(result.id)||(id!==null&&result.id!==id))))throw Error('private-progress-unavailable');
   if(selection)selection.commit({id:result.id,name:selectionName,revision:result.revision},'cloud');
   return Object.freeze({id:result.id,revision:result.revision,destination:'cloud',durable:true,replayed:result.replayed===true});
  }});
 }
 function snapshot(){const ticket=current(),controller=native();if(!controller||!controller.pauseCurrent())throw Error('native-pause-required');const epoch=controller.authority().authorityEpoch;const state=validateCityNativeState(controller.captureCurrent());if(!same(ticket)||controller.authority().authorityEpoch!==epoch)throw Error('native-scope-unavailable');return{state,epoch,controller};}
 return Object.freeze({
  async profile({signal}={}){const result=await request(current(),'profile-read',{},signal),profile=result.profile;if(!profile||!Number.isSafeInteger(profile.revision)||profile.revision<0||(profile.revision===0?profile.displayName!==null:!names(profile.displayName,80))||typeof profile.verifiedProductEmail!=='string'||!profile.verifiedProductEmail.trim())throw Error('private-progress-unavailable');return Object.freeze({...profile});},
  prepareProfile(displayName,expectedRevision){name(displayName,80);revision(expectedRevision,0);return prepared('profile-update',{displayName,expectedRevision},{expectedRevision});},
  async list({signal,cursor=null}={}){const input={};if(cursor){target(cursor.beforeId);if(typeof cursor.beforeUpdatedAt!=='string'||!Number.isFinite(Date.parse(cursor.beforeUpdatedAt)))throw Error('invalid-request');input.beforeId=cursor.beforeId;input.beforeUpdatedAt=cursor.beforeUpdatedAt;}const result=await request(current(),'slot-list',input,signal);if(!Array.isArray(result.slots)||result.slots.length>50||result.slots.some(slot=>!metadata(slot))||(result.nextCursor&&(!uuid(result.nextCursor.beforeId)||!Number.isFinite(Date.parse(result.nextCursor.beforeUpdatedAt)))))throw Error('private-progress-unavailable');return result;},
  prepareSave(nameValue,{id=null,expectedRevision=0}={}){
   name(nameValue,120);const {state,epoch,controller}=snapshot(),selection=binding?.prepare();
   if(id!==null){target(id);revision(expectedRevision,1);return prepared('slot-update',{id,name:nameValue,expectedRevision,nativeState:state},{id,expectedRevision,nativeEpoch:epoch,nativeTarget:controller,selection,selectionName:nameValue});}
   return prepared('slot-create',{gameId:'game26',codecId:CITY_NATIVE_CODEC_ID,name:nameValue,nativeState:state},{nativeEpoch:epoch,nativeTarget:controller,selection,selectionName:nameValue});
  },
  prepareRename(id,nameValue,expectedRevision){target(id);name(nameValue,120);revision(expectedRevision,1);const selected=binding?.current(),selection=selected?.id===id&&selected.destination==='cloud'?binding.prepare():null;return prepared('slot-rename',{id,name:nameValue,expectedRevision},{id,expectedRevision,selection,selectionName:nameValue});},
  async read(id,{signal}={}){target(id);const result=await request(current(),'slot-read',{id},signal),slot=result.slot;if(!metadata(slot)||slot.id!==id)throw Error('private-progress-unavailable');if(slot.gameId!=='game26'||slot.codecId!==CITY_NATIVE_CODEC_ID)throw Error('unsupported-native-codec');return Object.freeze({...slot,nativeState:validateCityNativeState(slot.nativeState)});},
  async open(id,options){const ticket=current(),controller=native();if(!controller)throw Error('native-scope-unavailable');const epoch=controller.authority().authorityEpoch,selection=binding?.prepare(),slot=await this.read(id,options);if(!same(ticket))throw Error('account-authority-ended');if(native()!==controller||controller.authority().authorityEpoch!==epoch)throw Error('native-scope-unavailable');await reopenCityNative(controller,slot.nativeState,{signal:options?.signal,isCurrent:()=>same(ticket)&&native()===controller&&controller.authority().authorityEpoch===epoch});selection?.commit(slot,'cloud',{reopened:true});if(!same(ticket))throw Error('account-authority-ended');return Object.freeze({id:slot.id,name:slot.name,revision:slot.revision,destination:'session',durable:false});}
 });
}
