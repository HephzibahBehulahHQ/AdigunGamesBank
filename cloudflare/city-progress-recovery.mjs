// Uninstalled, volatile recovery of one prepared City/profile action. Keeping
// its exact job enables idempotent retry; it never confirms a save by itself.
const uuid=value=>typeof value==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
export function createCityProgressRecovery({identity}){
 let record=null;
 function currentOwner(){const state=identity();if(state?.step!=='signed-in'||!uuid(state.userId)||!uuid(state.accountGeneration)||!(state.remainingMs>0))return null;return state;}
 const matches=state=>record&&state.userId===record.userId&&state.accountGeneration===record.generation;
 return Object.freeze({
  remember(value){const owner=currentOwner();if(!owner)throw Error('account-authority-ended');if(!value||typeof value.job?.perform!=='function'||typeof value.success!=='string'||typeof value.select!=='boolean'||!['browser','cloud'].includes(value.source))throw Error('invalid-native-recovery');if(record&&!matches(owner))record=null;if(record&&record.value.job!==value.job)throw Error('unconfirmed-native-action');record={userId:owner.userId,generation:owner.accountGeneration,value:Object.freeze({...value})};},
  current(){const state=identity(),owner=currentOwner();if(!owner){if(state?.step==='signed-out')record=null;return null;}if(!matches(owner)){record=null;return null;}return record.value;},
  forget(job){if(record?.value.job===job)record=null;}
 });
}
