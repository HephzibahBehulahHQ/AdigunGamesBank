// Dormant PREVIEW-ONLY composition. No entry/build/router imports or calls this
// installer in production. It must run before the existing bootstrap/SDK only
// after separate source, provisioning and hosted-acceptance approval.
import {createCityNativeReopener} from '../game26/native-reopen.js';
import {createCityProgressClient} from './city-progress-client.mjs';
import {createCityBrowserProgressClient} from './city-browser-progress-client.mjs';
import {createCityDeviceProgress} from './city-device-progress.mjs';
import {createCityProjectBinding} from '../shared/city-project-binding.js';
import {createCityBrowserSlots} from '../shared/city-browser-slots.js';
import {createCityProgressRecovery} from './city-progress-recovery.mjs';
import {mountPrivateCityProgressUI} from './private-city-progress-ui.mjs';
const inert=Object.freeze({dispose(){},native:()=>null});
export function installCityPrivateProgress({enabled=false,scope,browserPolicy,window=globalThis.window,fetcher}={}){
 if(enabled!==true)return inert;
 if(scope!=='adigungamesbank_preview'||!window?.document)throw Error('private-progress-unavailable');
 // Inherited native render realms receive their captured store/adapter bridge
 // from the existing owner host. They must not install another account UI.
 if(window.parent!==window&&new URL(window.location.href).searchParams.has('__hb_native'))return inert;
 createCityBrowserSlots({identity:()=>null,store:()=>null,policy:browserPolicy}); // Validate explicit policy before any hook/DOM change.
 if(window.GamesBankPrivateProgressHost||window.GamesBankPrivateAccountUI)throw Error('private-progress-unavailable');
 const document=window.document;let disposed=false,account=null,ui=null,record=null,lastRecord=null,lastRawEpoch=0,worldEpoch=0,style=null,unsubscribe=null;let outerHolds=0,outerBaseline=false,heldOuter=null,observedFrame=null,observer=null;const outerReleases=new Set();
 function observeArena(){const frame=arena();if(frame===observedFrame)return;observer?.disconnect();observedFrame?.removeEventListener('load',clearRetired);observedFrame=frame;if(frame){observer=new window.MutationObserver(clearRetired);observer.observe(frame,{attributes:true,attributeFilter:['src']});frame.addEventListener('load',clearRetired);}}
 function arena(){return document.querySelector('#arena-game');}
 function registeredCurrent(value){
  if(!value)return false;
  try{if(value.window.document!==value.document||value.window.location.origin!==window.location.origin||value.window.location.pathname!=='/game26/')return false;
   if(value.window===window)return window.location.pathname==='/game26/';
   const frame=arena();return frame?.contentWindow===value.window&&new URL(frame.src,window.location.href).pathname==='/game26/';
  }catch{return false;}
 }
 function currentRecord(){return registeredCurrent(record)?record:null;}
 function epoch(){const value=currentRecord();if(value!==lastRecord){worldEpoch++;lastRecord=value;lastRawEpoch=value?.raw.authority().authorityEpoch??0;}else if(value){const next=value.raw.authority().authorityEpoch;if(Number.isSafeInteger(next)&&next!==lastRawEpoch){worldEpoch+=Math.max(1,next-lastRawEpoch);lastRawEpoch=next;}}return worldEpoch;}
 function holdOuter(){const frame=arena();if(!frame||!active())return()=>{};if(!outerHolds){heldOuter=frame;outerBaseline=frame.inert;}outerHolds++;frame.inert=true;let released=false;const release=()=>{if(released)return;released=true;outerReleases.delete(release);outerHolds--;if(!outerHolds){if(heldOuter===frame&&frame.isConnected)frame.inert=outerBaseline;heldOuter=null;}};outerReleases.add(release);return release;}
 function identity(){return account?.identity?.()||{step:'pending',remainingMs:0};}
 function scoped(value){if(disposed||currentRecord()!==value)return false;const selected=identity(),native=value.raw.authority();return selected.step==='signed-in'&&selected.remainingMs>0&&native.step==='signed-in'&&native.remainingMs>0&&selected.userId===native.userId&&selected.accountGeneration===native.accountGeneration;}
 function active(){if(window.location.pathname==='/game26/')return true;const studio=document.querySelector('#studio');return!!studio&&!studio.hidden&&/^#studio(?:\?|$)/.test(window.location.hash);}
 function native(){epoch();const value=currentRecord();return value&&active()&&scoped(value)?value.controller:null;}
 function bindingAuthority(){return{...identity(),authorityEpoch:epoch()};}
 function clearRetired(){const before=lastRecord;epoch();if(before&&before!==lastRecord){before.reopener.cancel();ui?.clear();}}
 function setHost(hostWindow,raw){
  if(disposed||!raw||['authority','pauseCurrent','captureCurrent','holdInteraction','subscribeInvalidation','setCandidateClaimer','adoptCandidate'].some(key=>typeof raw[key]!=='function'))throw Error('private-progress-unavailable');
  const value={window:hostWindow,document:hostWindow.document,raw};if(!registeredCurrent(value))throw Error('native-scope-unavailable');
  if(record?.raw===raw&&record.document===value.document)return;
  record?.stop?.();record?.reopener.cancel();const reopener=createCityNativeReopener(raw,{window:hostWindow});value.reopener=reopener;
  const requireCurrent=()=>{if(!scoped(value))throw Error('native-scope-unavailable');};
  value.controller=Object.freeze({authority:()=>({...raw.authority(),authorityEpoch:epoch()}),pauseCurrent(){requireCurrent();return raw.pauseCurrent();},captureCurrent(){requireCurrent();return raw.captureCurrent();},holdInteraction(){requireCurrent();return raw.holdInteraction();},cancel:()=>reopener.cancel(),async reopen(state){requireCurrent();return reopener.reopen(state);}});
  value.stop=raw.subscribeInvalidation(()=>reopener.cancel());record=value;clearRetired();
 }
 const progressHook=Object.freeze({
  install(raw){let parentBridge=false;try{parentBridge=window.parent!==window&&window.parent.location.origin===window.location.origin&&window.parent.document.querySelector('#arena-game')?.contentWindow===window;}catch{}
   if(parentBridge){const parentHost=window.parent.GamesBankPrivateProgressHost;if(typeof parentHost?.registerArenaHost!=='function')throw Error('native-scope-unavailable');parentHost.registerArenaHost(window,raw);return;}
   setHost(window,raw);
  },
  registerArenaHost(hostWindow,raw){if(arena()?.contentWindow!==hostWindow)throw Error('native-scope-unavailable');setHost(hostWindow,raw);}
 });
 const accountHook=Object.freeze({install(host){
  if(disposed||account||['identity','openingIdentity','subscribeInvalidation','prepareOpen','signOut','onUnauthorized'].some(key=>typeof host?.[key]!=='function')||!host.trigger)throw Error('private-progress-unavailable');account=host;observeArena();
  const binding=createCityProjectBinding({authority:bindingAuthority}),recovery=createCityProgressRecovery({identity});
  const client=createCityProgressClient({identity,native,binding,onUnauthorized:host.onUnauthorized,...(fetcher?{fetcher}:{})}),slots=createCityBrowserSlots({identity,store:()=>window.GamesBankOwnership.browserStore(),policy:browserPolicy,locks:window.navigator.locks}),browserClient=createCityBrowserProgressClient({identity,native,slots,binding}),device=createCityDeviceProgress({identity,native,window});
  style=document.createElement('link');style.rel='stylesheet';const url=new URL('./private-city-progress-ui.css',import.meta.url);url.search=new URL(import.meta.url).search;style.href=url.href;document.head.append(style);
  ui=mountPrivateCityProgressUI({enabled:true,trigger:host.trigger,client,browserClient,device,binding,recovery,identity,openingIdentity:host.openingIdentity,native,subscribeInvalidation:host.subscribeInvalidation,// Pause/focus before canonical verification: native modal autofocus must not
  // trigger a second foreground check after the private dialog opens. The
  // ordinary focus handler still runs, conceals and verifies the real session.
  prepareOpen:async expected=>{const releaseInteraction=holdOuter();try{native()?.pauseCurrent();host.trigger.focus();await host.prepareOpen(expected);return{releaseInteraction};}catch(error){releaseInteraction();throw error;}},signOut:host.signOut,document});
  unsubscribe=host.subscribeInvalidation(()=>{record?.reopener.cancel();});
 }});
 window.GamesBankPrivateProgressHost=progressHook;window.GamesBankPrivateAccountUI=accountHook;
 observeArena();document.addEventListener('DOMContentLoaded',observeArena,{once:true});window.addEventListener('hashchange',clearRetired);
 return Object.freeze({native,dispose(){if(disposed)return;disposed=true;ui?.dispose();for(const release of [...outerReleases])release();unsubscribe?.();record?.stop?.();record?.reopener.cancel();observer?.disconnect();observedFrame?.removeEventListener('load',clearRetired);document.removeEventListener('DOMContentLoaded',observeArena);window.removeEventListener('hashchange',clearRetired);style?.remove();if(window.GamesBankPrivateProgressHost===progressHook)delete window.GamesBankPrivateProgressHost;if(window.GamesBankPrivateAccountUI===accountHook)delete window.GamesBankPrivateAccountUI;}});
}
