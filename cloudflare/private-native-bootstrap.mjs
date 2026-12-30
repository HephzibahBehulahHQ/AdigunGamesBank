import {createAccountStorageContext} from '/shared/account-storage.js';
const gameRoute=/^\/game(?:[1-9]|1\d|2[0-4]|26)\/(?:index\.html)?$/;
const scriptPaths=new Map([
 ['/game11/entry.js','/game11/entry.js'],
 ...['1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','26'].map(id=>['/game'+id+'/app.js','/game'+id+'/app.js']),
 ...['game-levels','game10','game12','game13','game14'].map(id=>['/assets/'+id+'.js','/assets/'+id+'.js']),
]);
let storage;try{storage=localStorage;}catch{}
const ownership=createAccountStorageContext({storage});
let verifiedState={step:'pending',remainingMs:0},hostFrame,hostToken,visibleEpoch=-1;
const retainedFrames=[];
let importedStores=null,candidateClaimer=null,currentAdapter=null,leaseMonotonic=0,leaseWall=0;
const privateHost=globalThis.GamesBankPrivateProgressHost;
const privateInvalidationListeners=new Set(),privateInteractionHolds=new Set();
function invalidatePrivateProgress(){for(const listener of privateInvalidationListeners){try{listener();}catch{/* A private UI callback must never block native concealment. */}}}
const verifiedAuthority=()=>({...verifiedState,authorityEpoch:ownership.state().epoch,remainingMs:Math.max(0,Math.min(verifiedState.remainingMs,leaseMonotonic-performance.now(),leaseWall-Date.now()))});
function subscribePrivateInvalidation(listener){if(typeof listener!=='function')throw Error('private-progress-unavailable');privateInvalidationListeners.add(listener);return()=>privateInvalidationListeners.delete(listener);}
function ownedBrowserStore(){const value=verifiedAuthority();if(nativeRealm||value.step!=='signed-in'||value.remainingMs<=0||ownership.state().owner!==value.userId)throw Error('native-scope-unavailable');return ownership.createStore();}
const whenDom=()=>document.readyState==='loading'?new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true})):Promise.resolve();
const requestedToken=new URL(location.href).searchParams.get('__hb_native');
let inherited;
try {if(parent!==window&&requestedToken)inherited=parent.GamesBankOwnership?.claimNativeWindow(window,requestedToken);}catch{}
export const nativeRealm=!!inherited;
if(nativeRealm){globalThis.GamesBankPrivateStore=inherited.store;globalThis.GamesBankPrivateSessionStore=inherited.sessionStore;if(inherited.progressBridge)globalThis.GamesBankPrivateProgressBridge=inherited.progressBridge;}
function parentArena(){try{return parent!==window&&parent.location.origin===location.origin&&parent.document.querySelector('#arena-game')?.contentWindow===window;}catch{return false;}}
function pauseNative(ended=false){
 if(!hostFrame)return;
 if(!ended&&hostFrame.dataset.nativeReady!=='true')hostFrame.dataset.rebuildAfterRevalidate='true';
 try{hostFrame.contentWindow.dispatchEvent(new hostFrame.contentWindow.Event(ended?'gamesbank:owner-ended':'gamesbank:owner-suspended'));}catch{}
 hostFrame.hidden=true;hostFrame.style.display='none';hostFrame.inert=true;hostFrame.setAttribute('aria-hidden','true');
 hostFrame.contentWindow?.postMessage({type:'gamesbank:access',allowed:false},location.origin);
}
function hideNative(){
 currentAdapter=null;
 if(hostFrame){pauseNative(true);hostFrame.removeAttribute('id');retainedFrames.push(hostFrame);hostFrame=null;}
}

function showNative(){
 if(!gameRoute.test(location.pathname)||nativeRealm||verifiedState.step==='pending'||verifiedState.remainingMs<=0)return;
 const state=ownership.state();if(hostFrame?.dataset.rebuildAfterRevalidate==='true'){hideNative();ownership.transition(state.owner);}
 if(importedStores&&!importedStores.store.isCurrent()){hideNative();return;}
 if(visibleEpoch===ownership.state().epoch&&hostFrame){hostFrame.hidden=false;hostFrame.style.display='block';hostFrame.inert=privateInteractionHolds.size>0;hostFrame.removeAttribute('aria-hidden');hostFrame.contentWindow.postMessage({type:'gamesbank:access',allowed:true},location.origin);return;}
 hideNative();visibleEpoch=ownership.state().epoch;hostToken=crypto.randomUUID();
 const frame=document.createElement('iframe');frame.dataset.nativeReady='false';frame.id='gamesbank-owner-native';frame.title=document.title;frame.allow='fullscreen';
 frame.style.cssText='display:block;width:100%;height:100dvh;border:0;background:transparent';
 const url=new URL(location.href);url.searchParams.set('__hb_native',hostToken);frame.src=url.href;hostFrame=frame;
 document.querySelector('#studio').append(frame);
}
addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==hostFrame?.contentWindow)return;
 if(event.data?.type==='gamesbank:native-ready'){hostFrame.dataset.nativeReady='true';if(parentArena())parent.postMessage({type:'gamesbank:native-ready'},location.origin);return;}
 if(event.data?.type!=='gamesbank:access-sync')return;
 hostFrame.contentWindow.postMessage({type:'gamesbank:access',allowed:verifiedState.remainingMs>0},location.origin);
});
export function applyVerifiedState(result){
 if(result.step==='pending'){conceal();return;}
 if(result.step==='signed-out'){clearOwner();return;}
 const previous=ownership.state().owner;
 if(result.step!==verifiedState.step||result.userId!==verifiedState.userId||result.accountGeneration!==verifiedState.accountGeneration)invalidatePrivateProgress();
 const owner=result.step==='signed-in'?result.userId:null;
 if(result.step==='signed-in'&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(owner??''))throw Error('Verified owner missing');
 if(owner!==previous) {hideNative();importedStores=null;ownership.transition(owner);}else ownership.resume();
 verifiedState={step:result.step,remainingMs:Math.max(0,Number(result.remainingMs)||0),userId:owner,accountGeneration:result.step==='signed-in'?result.accountGeneration:null};
 leaseMonotonic=performance.now()+verifiedState.remainingMs;leaseWall=Date.now()+verifiedState.remainingMs;
 if(verifiedState.remainingMs<=0)hideNative();else showNative();
}
export function conceal(){invalidatePrivateProgress();pauseNative();ownership.suspend();leaseMonotonic=0;leaseWall=0;if(verifiedState.step!=='signed-out')verifiedState={step:'pending',remainingMs:0};}
export function clearOwner(){invalidatePrivateProgress();hideNative();importedStores=null;leaseMonotonic=0;leaseWall=0;ownership.transition(null);ownership.suspend();verifiedState={step:'signed-out',remainingMs:0};}
export const ready=(async()=>{
 await whenDom();
 if(nativeRealm){
  // The host grants one captured-epoch store to this exact newly constructed realm.
  for(const dormant of document.querySelectorAll('script[data-gamesbank-native-src]')){
   if(!inherited.store.isCurrent())return;
   const path=new URL(dormant.dataset.gamesbankNativeSrc,location.href).pathname;
   const owned=scriptPaths.get(path);if(!owned)throw Error('Unknown native game entry');
   const script=document.createElement('script');if(dormant.dataset.gamesbankNativeType==='module')script.type='module';
   script.src=owned+new URL(import.meta.url).search;await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>reject(Error('Native game entry unavailable'));dormant.replaceWith(script);});
  }
  parent.postMessage({type:'gamesbank:native-ready'},location.origin);
  return;
 }
 if(gameRoute.test(location.pathname)){
  const studio=document.createElement('main');studio.id='studio';studio.style.cssText='position:fixed;inset:0;overflow:hidden';
  document.body.replaceChildren(studio);showNative();
  if(parentArena()){
   let upstreamEpoch;
   addEventListener('message',event=>{if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='gamesbank:access')return;
    try{const source=parent.GamesBankOwnership?.state();if(source){if(upstreamEpoch!==undefined&&upstreamEpoch!==source.authorityEpoch)clearOwner();upstreamEpoch=source.authorityEpoch;applyVerifiedState(source);}}catch{conceal();}
   });
   parent.postMessage({type:'gamesbank:access-sync'},location.origin);
  }
 }
})();
globalThis.GamesBankOwnership=Object.freeze({
 nativeRealm,ready,authority:verifiedAuthority,browserStore:ownedBrowserStore,subscribeInvalidation:subscribePrivateInvalidation,
 state:()=>({...verifiedState,authorityEpoch:ownership.state().epoch}),
 claimNativeWindow(candidate,token){
  const staged=candidateClaimer?.(candidate,token);if(staged)return staged;
  if(!hostFrame||hostFrame.contentWindow!==candidate||token!==hostToken||hostFrame.hidden||verifiedState.remainingMs<=0)return null;
  if(importedStores)return importedStores;
  return {store:ownership.createStore(),sessionStore:ownership.createStore({sessionOnly:true}),...(typeof privateHost?.install==='function'?{progressBridge:{register(adapter){
   if(hostFrame?.contentWindow===candidate&&verifiedState.step==='signed-in'&&adapter?.gameId==='game26'&&adapter.codecId==='adigun-city-native-v1')currentAdapter=adapter;
  }}}:{})};
 }
});

// No production host/controller is installed. The native functional fixture
// installs this seam; reviewed future private UI must keep activation explicit.
if(!nativeRealm&&location.pathname==='/game26/'&&typeof privateHost?.install==='function') {
 const preferenceKeys=new Set(['adigun-city-graphics','adigun-city-walking-camera','adigun-city-delivery-audio']);
 const authority=verifiedAuthority;
 const preferenceStore=name=>{if(!preferenceKeys.has(name)||authority().step!=='signed-in'||authority().remainingMs<=0)throw Error('native-scope-unavailable');return ownership.createStore();};
 privateHost.install(Object.freeze({
  authority,
  holdInteraction(){const captured=authority();if(captured.step!=='signed-in'||captured.remainingMs<=0)throw Error('native-scope-unavailable');const token={};privateInteractionHolds.add(token);if(hostFrame)hostFrame.inert=true;let released=false;return()=>{if(released)return;released=true;privateInteractionHolds.delete(token);const current=authority();if(!privateInteractionHolds.size&&current.step==='signed-in'&&current.remainingMs>0&&current.userId===captured.userId&&current.accountGeneration===captured.accountGeneration&&hostFrame&&!hostFrame.hidden)hostFrame.inert=false;};},
  subscribeInvalidation:subscribePrivateInvalidation,
  browserStore:ownedBrowserStore,
  captureCurrent(){if(authority().step!=='signed-in'||authority().remainingMs<=0||!currentAdapter)throw Error('native-scope-unavailable');return currentAdapter.capture();},
  setCandidateClaimer(claimer){if(typeof claimer!=='function')throw Error('native-reopen-unavailable');candidateClaimer=claimer;},
  readPreference(name){return preferenceStore(name).getItem(name);},
  writePreference(name,value){preferenceStore(name).setItem(name,value);},
  removePreference(name){preferenceStore(name).removeItem(name);},
  pauseCurrent(){
   if(!hostFrame||hostFrame.hidden||hostFrame.dataset.nativeReady!=='true')return false;
   const doc=hostFrame.contentDocument;doc.querySelector('#pause-ride')?.click();
   return!!doc.querySelector('dialog[open]');
  },
  adoptCandidate({frame,token,stores,adapter,expectedAuthority,rebind}){
   const current=authority(),url=new URL(frame.src);
   if(current.step!=='signed-in'||current.remainingMs<=0||current.userId!==expectedAuthority.userId||current.accountGeneration!==expectedAuthority.accountGeneration||current.authorityEpoch!==expectedAuthority.authorityEpoch||url.origin!==location.origin||url.pathname!=='/game26/'||url.searchParams.get('__hb_native')!==token||frame.dataset.nativeReady!=='true'||!stores.store.isCurrent())throw Error('native-scope-unavailable');
   hideNative();ownership.transition(current.userId);importedStores=stores;
   rebind(authority());currentAdapter=adapter;hostFrame=frame;hostToken=token;visibleEpoch=ownership.state().epoch;
   frame.id='gamesbank-owner-native';frame.inert=privateInteractionHolds.size>0;frame.removeAttribute('aria-hidden');
   frame.style.cssText='display:block;width:100%;height:100dvh;border:0;background:transparent';
  }
 }));
}
