// Uninstalled bridge from explicit named browser slots to the actual paused
// City model. Slot policy and owner-scoped storage are supplied by reviewed host.
import {reopenCityNative} from './city-native-operation.mjs';
import {validateCityNativeState} from '../shared/city-native-codec.js';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
export function createCityBrowserProgressClient({identity,native,slots,binding}){
 function authority(){const state=identity();if(state?.step!=='signed-in'||!uuid(state.userId)||!uuid(state.accountGeneration)||!(state.remainingMs>0))throw Error('account-authority-ended');return{userId:state.userId,generation:state.accountGeneration};}
 function pin(){const owner=authority(),controller=native();if(!controller)throw Error('native-scope-unavailable');return{owner,controller,epoch:controller.authority().authorityEpoch};}
 function ownerCheck(ticket){const owner=authority();if(owner.userId!==ticket.owner.userId||owner.generation!==ticket.owner.generation)throw Error('account-authority-ended');}
 function check(ticket){ownerCheck(ticket);if(native()!==ticket.controller||ticket.controller.authority().authorityEpoch!==ticket.epoch)throw Error('native-scope-unavailable');}
 return Object.freeze({
  list:()=>slots.list(),read:id=>slots.read(id),
  prepareRename(id,name,revision){const selected=binding?.current(),selection=selected?.id===id&&selected.destination==='browser'?binding.prepare():null,job=slots.prepareRename(id,name,revision);return Object.freeze({operationId:job.operationId,async perform(options){const result=await job.perform(options);selection?.commit({id:result.id,name,revision:result.revision},'browser');return result;}});},
  prepareSave(name,options={}){const ticket=pin(),selection=binding?.prepare();if(!ticket.controller.pauseCurrent())throw Error('native-pause-required');const state=validateCityNativeState(ticket.controller.captureCurrent());check(ticket);const job=slots.prepareSave(name,state,options);return Object.freeze({operationId:job.operationId,async perform(){check(ticket);const result=await job.perform({checkCurrent:()=>check(ticket)});check(ticket);selection?.commit({id:result.id,name,revision:result.revision},'browser');return result;}});},
  async open(id,{signal}={}){if(signal?.aborted)throw Error('native-reopen-cancelled');const ticket=pin(),selection=binding?.prepare(),slot=await slots.read(id);check(ticket);const state=validateCityNativeState(slot.nativeState);await reopenCityNative(ticket.controller,state,{signal,isCurrent:()=>{try{check(ticket);return true;}catch{return false;}}});selection?.commit(slot,'browser',{reopened:true});ownerCheck(ticket);return Object.freeze({id:slot.id,name:slot.name,revision:slot.revision,destination:'session',durable:false});}
 });
}
