// Uninstalled explicit device transfer for the real City native codec. A browser
// download request is not proof of disk persistence; reopening is session-only.
import {reopenCityNative} from './city-native-operation.mjs';
import {encodeCitySaveFile,decodeCitySaveFile} from '../shared/city-save-file.js';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
export function createCityDeviceProgress({identity,native,window=globalThis.window}){
 function authority(){const state=identity();if(state?.step!=='signed-in'||!uuid(state.userId)||!uuid(state.accountGeneration)||!(state.remainingMs>0))throw Error('account-authority-ended');return{userId:state.userId,generation:state.accountGeneration};}
 function pin(){const owner=authority(),controller=native();if(!controller)throw Error('native-scope-unavailable');return{owner,controller,epoch:controller.authority().authorityEpoch};}
 function check(ticket){const owner=authority();if(owner.userId!==ticket.owner.userId||owner.generation!==ticket.owner.generation)throw Error('account-authority-ended');if(native()!==ticket.controller||ticket.controller.authority().authorityEpoch!==ticket.epoch)throw Error('native-scope-unavailable');}
 return Object.freeze({
  prepareDownload(name){const ticket=pin();if(!ticket.controller.pauseCurrent())throw Error('native-pause-required');const file=encodeCitySaveFile(name,ticket.controller.captureCurrent());check(ticket);return Object.freeze({fileName:file.fileName,durable:false,request(){check(ticket);const blob=new window.Blob([file.content],{type:file.mimeType}),url=window.URL.createObjectURL(blob),anchor=window.document.createElement('a');anchor.download=file.fileName;anchor.href=url;anchor.hidden=true;window.document.body.append(anchor);try{check(ticket);anchor.click();return Object.freeze({destination:'device',downloadRequested:true,durable:false});}finally{anchor.remove();window.setTimeout(()=>window.URL.revokeObjectURL(url),0);}}});},
  async open(file,{signal}={}){const ticket=pin();if(signal?.aborted)throw Error('native-reopen-cancelled');if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>270336||typeof file.text!=='function')throw Error('invalid-native-file');const content=await file.text();check(ticket);const value=decodeCitySaveFile(content);check(ticket);await reopenCityNative(ticket.controller,value.nativeState,{signal,isCurrent:()=>{try{check(ticket);return true;}catch{return false;}}});const owner=authority();if(owner.userId!==ticket.owner.userId||owner.generation!==ticket.owner.generation)throw Error('account-authority-ended');return Object.freeze({name:value.name,destination:'session',durable:false});}
 });
}
