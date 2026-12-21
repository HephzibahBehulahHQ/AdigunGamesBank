// Uninstalled session-only binding between one actual City native world and an
// explicitly selected named destination. It is not persistence or authority.
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const named=value=>typeof value==='string'&&value.trim()&&[...value].length<=120&&new TextEncoder().encode(value).length<=480&&!/\p{Cc}/u.test(value);
export function createCityProjectBinding({authority,monotonicNow=()=>performance.now(),wallNow=()=>Date.now()}){
 let selected=null;
 function verified(){const state=authority();if(state?.step!=='signed-in'||!uuid(state.userId)||!uuid(state.accountGeneration)||!Number.isSafeInteger(state.authorityEpoch)||!(state.remainingMs>0))throw Error('account-authority-ended');return state;}
 function metadata(slot,destination){if(!['browser','cloud'].includes(destination)||!slot||!uuid(slot.id)||!named(slot.name)||!Number.isSafeInteger(slot.revision)||slot.revision<1||slot.revision>=Number.MAX_SAFE_INTEGER)throw Error('invalid-native-selection');return{id:slot.id,name:slot.name,revision:slot.revision,destination};}
 return Object.freeze({
  prepare(){const state=verified(),captured={userId:state.userId,generation:state.accountGeneration,epoch:state.authorityEpoch,monotonicDeadline:monotonicNow()+state.remainingMs,wallDeadline:wallNow()+state.remainingMs};
   return Object.freeze({commit(slot,destination,{reopened=false}={}){const value=metadata(slot,destination),now=authority(),epoch=captured.epoch+(reopened?1:0);
    if(monotonicNow()>=captured.monotonicDeadline||wallNow()>=captured.wallDeadline||now?.authorityEpoch!==epoch)return false;
    if(now.step==='signed-in'){if(now.userId!==captured.userId||now.accountGeneration!==captured.generation||!(now.remainingMs>0))return false;}
    else if(now.step!=='pending'||!reopened)return false;
    selected={...value,userId:captured.userId,generation:captured.generation,epoch};return true;
   }});
  },
  current(){let state;try{state=verified();}catch{return null;}if(!selected)return null;if(state.userId!==selected.userId||state.accountGeneration!==selected.generation||state.authorityEpoch!==selected.epoch){selected=null;return null;}const{id,name,revision,destination}=selected;return Object.freeze({id,name,revision,destination});},
  clear(){selected=null;}
 });
}
