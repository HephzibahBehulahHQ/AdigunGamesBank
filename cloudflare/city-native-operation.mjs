// A Close/abort before a delayed read finishes must prevent native adoption.
// The caller fences UID/session/world; cancellation never targets a new scope.
export async function reopenCityNative(controller,state,{signal,isCurrent}={}){
 const cancelled=()=>{if(signal?.aborted)throw Error('native-reopen-cancelled');};
 cancelled();const abort=()=>{if(isCurrent())controller.cancel?.();};
 signal?.addEventListener('abort',abort,{once:true});
 try{cancelled();await controller.reopen(state);cancelled();}
 finally{signal?.removeEventListener('abort',abort);}
}
