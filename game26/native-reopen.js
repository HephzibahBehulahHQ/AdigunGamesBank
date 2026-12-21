// Dormant City-only native transaction. No production controller installs it.
// A reviewed host supplies verified session state; this is not server authority.
import {createAccountStorageContext} from '../shared/account-storage.js';
import {CITY_NATIVE_KEYS,CITY_NATIVE_CODEC_ID,validateCityNativeState,cityNativeRestoreMatches} from '../shared/city-native-codec.js';
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const preferences=new Set(['adigun-city-graphics','adigun-city-walking-camera','adigun-city-delivery-audio']);
const nativeKeys=new Set(CITY_NATIVE_KEYS);
export function cityNativeReopenURL(location,token){const url=new URL(location);url.pathname='/game26/';url.hash='';url.searchParams.set('__hb_native',token);return url;}
export function createCityNativeReopener(host,{window=globalThis.window}={}) {
  const document=window.document;let pending=null,active=null,closed=false;
  function authority(){
    const value=host.authority();
    if(value?.step!=='signed-in'||!uuid(value.userId)||!uuid(value.accountGeneration)||!Number.isSafeInteger(value.authorityEpoch)||!(value.remainingMs>0))throw Error('native-scope-unavailable');
    return{userId:value.userId,accountGeneration:value.accountGeneration,authorityEpoch:value.authorityEpoch,remainingMs:value.remainingMs};
  }
  function same(a,b){return a.userId===b.userId&&a.accountGeneration===b.accountGeneration&&a.authorityEpoch===b.authorityEpoch;}
  function current(ticket){try{return!closed&&ticket.valid&&window.performance.now()<ticket.deadline&&same(authority(),ticket.authority);}catch{return false;}}
  function rejectPending(reason){
    const ticket=pending;if(!ticket)return;
    pending=null;ticket.valid=false;ticket.context.suspend();ticket.frame.remove();ticket.fail(Error(reason));
  }
  function inherited(ticket){
    const base=ticket.context.createStore({sessionOnly:true});
    const store=Object.freeze({
      isCurrent:()=>current(ticket)&&base.isCurrent(),
      getItem(name){if(!current(ticket))return null;if(preferences.has(name))return host.readPreference(name);return nativeKeys.has(name)?base.getItem(name):null;},
      setItem(name,value){if(!current(ticket))throw Error('native-scope-unavailable');if(preferences.has(name)){host.writePreference(name,value);return;}if(!nativeKeys.has(name))throw Error('unsupported-native-key');base.setItem(name,value);},
      removeItem(name){if(!current(ticket))throw Error('native-scope-unavailable');if(preferences.has(name)){host.removePreference(name);return;}if(!nativeKeys.has(name))throw Error('unsupported-native-key');base.removeItem(name);},
      isDurable:()=>false,
    });
    return{store,sessionStore:store,progressBridge:{preparePaused:true,register(adapter){
      if(!current(ticket)||adapter?.gameId!=='game26'||adapter.codecId!==CITY_NATIVE_CODEC_ID||typeof adapter.capture!=='function'||typeof adapter.ready!=='function')return;
      ticket.adapter=adapter;
    }}};
  }
  function claimNativeWindow(candidate,token){
    const ticket=[pending,active].find(item=>item&&item.frame.contentWindow===candidate&&item.token===token);
    return ticket&&current(ticket)?ticket.inherited:null;
  }
  async function reopen(payload){
    // Validate the entire native payload before pausing/changing an existing game.
    const state=validateCityNativeState(payload),owner=authority();
    if(closed)throw Error('native-reopen-unavailable');
    rejectPending('native-reopen-superseded');
    if(!host.pauseCurrent())throw Error('native-pause-required');
    const context=createAccountStorageContext();context.transition(owner.userId);
    const seed=context.createStore({sessionOnly:true});for(const[key,value]of Object.entries(state))seed.setItem(key,value);
    const frame=document.createElement('iframe'),token=window.crypto.randomUUID();
    frame.title='Adigun City';frame.allow='fullscreen';frame.dataset.nativeReady='false';frame.inert=true;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;border:0;visibility:hidden;pointer-events:none';
    const url=cityNativeReopenURL(window.location.href,token);frame.src=url.href;
    const ticket={frame,token,context,authority:owner,deadline:window.performance.now()+owner.remainingMs,valid:true,adapter:null};
    ticket.inherited=inherited(ticket);
    const ready=new Promise((resolve,reject)=>{ticket.fail=reject;
      let timer,poll;
      const finish=error=>{window.clearTimeout(timer);window.clearInterval(poll);window.removeEventListener('message',message);if(error)reject(error);else resolve();};
      const check=()=>{if(!current(ticket)){finish(Error('native-scope-unavailable'));return;}
        try{if(frame.dataset.nativeReady==='true'&&ticket.adapter?.ready()===true&&frame.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2'){
          if(!cityNativeRestoreMatches(state,ticket.adapter.capture()))throw Error('native-checkpoint-unavailable');finish();
        }}catch{finish(Error('native-checkpoint-unavailable'));}
      };
      const message=event=>{if(event.origin===window.location.origin&&event.source===frame.contentWindow&&event.data?.type==='gamesbank:native-ready'){frame.dataset.nativeReady='true';check();}};
      ticket.fail=error=>finish(error);window.addEventListener('message',message);
      timer=window.setTimeout(()=>finish(Error('native-reopen-unavailable')),30000);poll=window.setInterval(check,100);
    });
    pending=ticket;document.querySelector('#studio').append(frame);
    try{
      await ready;if(pending!==ticket||!current(ticket))throw Error('native-scope-unavailable');
      // Host checks/rebinds one verified owner/generation in the same JS turn as
      // the native-frame swap. No native state is written to browser storage.
      const previous=active;
      host.adoptCandidate({frame,token,stores:ticket.inherited,adapter:ticket.adapter,expectedAuthority:ticket.authority,rebind(next){
        if(next.userId!==owner.userId||next.accountGeneration!==owner.accountGeneration)throw Error('native-scope-unavailable');
        ticket.authority=next;
      }});
      active=ticket;pending=null;
      if(previous){previous.valid=false;previous.context.suspend();}
      return Object.freeze({gameId:'game26',codecId:CITY_NATIVE_CODEC_ID,destination:'session',durable:false});
    }catch(error){
      if(pending===ticket)pending=null;ticket.valid=false;context.suspend();frame.remove();throw error;
    }
  }
  host.setCandidateClaimer(claimNativeWindow);
  return Object.freeze({reopen,capture(){authority();return validateCityNativeState(host.captureCurrent());},cancel(){rejectPending('native-reopen-cancelled');},dispose(){rejectPending('native-reopen-cancelled');closed=true;if(active){active.valid=false;active.context.suspend();active.frame.hidden=true;active.frame.inert=true;}}});
}
