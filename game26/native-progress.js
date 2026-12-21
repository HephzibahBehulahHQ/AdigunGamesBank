// City-owned serializers shared by automatic recovery and the dormant manual
// capture adapter. They preserve the original native key/string formats.
import {CONTRACTS,CLINIC_DRIVE,DEPOT_DRIVE} from './engine.js';
import {validateCityNativeState} from '../shared/city-native-codec.js';
export function persistCityRecovery(store,key,checkpoint){
  if(typeof checkpoint!=='string')return false;
  store.setItem(key,checkpoint);return true;
}
export function cityContractCheckpoint({run,contract,yaw,pitch,boardingView,transit}) {
  if(run.mission!=='collect'&&run.mission!=='deliver')return null;
  const {stop,seconds,stamina,inspection,cargoStress,servicePanel}=run;
  return JSON.stringify({contract,x:run.x,z:run.z,yaw,pitch,stop,seconds,stamina,inspection,cargoStress,servicePanel,...boardingView,transit});
}
export function cityRoamCheckpoint({run,yaw,pitch,boardingView,transit}) {
  if(run.mission!=='roam'||run.driving||(run.riding&&!transit))return null;
  return JSON.stringify({x:run.x,z:run.z,yaw:yaw%(Math.PI*2),pitch,...boardingView,waypoint:run.waypoint?.name,transit});
}
export function cityTrialCheckpoint({run,yaw}) {
  const trial=run.drivingTrial;
  if(run.mission!=='roam'||!run.driving||!trial||trial.result)return null;
  return JSON.stringify({route:trial.route.key,start:trial.start,stop:trial.stop,seconds:trial.seconds,x:run.x,z:run.z,yaw,overhead:Boolean(run.overhead),chase:Boolean(run.chase)});
}
export const cityWorkshopCheckpoint=(powered,panel)=>JSON.stringify({powered,panel});
export const cityRecordsCheckpoint=bestTimes=>JSON.stringify(bestTimes.map((seconds,index)=>{
  const version=CONTRACTS[index].recordVersion;
  return version&&seconds!==null?{version,seconds}:seconds;
}));
export function captureCityCurrentModel({store,run,contract,unlocked,yaw,pitch,boardingView,transit,parkedShuttle,workshopPowered,freeWorkshopPanel,legacyWorkshopPower,bestTimes,discoveries,roamRecovery}) {
  const current=()=>typeof store?.isCurrent==='function'&&store.isCurrent();
  if(!current())throw Error('native-scope-unavailable');
  if(run.mission==='roam'&&run.driving&&(!run.drivingTrial||run.drivingTrial.result))throw Error('native-save-requires-parking');
  const state={
    'adigun-city-contract':String(unlocked),
    'adigun-city-best-times':cityRecordsCheckpoint(bestTimes),
    'adigun-city-discoveries':JSON.stringify([...discoveries]),
    'adigun-city-workshop-service':cityWorkshopCheckpoint(workshopPowered,freeWorkshopPanel),
    'adigun-city-parked-shuttle':JSON.stringify(parkedShuttle)
  };
  if(legacyWorkshopPower)state['adigun-city-workshop-restored']='yes';
  const input={run,contract,yaw,pitch,boardingView,transit};
  if(run.mission==='roam') {
    const roam=run.driving?roamRecovery:cityRoamCheckpoint(input);
    if(typeof roam!=='string')throw Error('native-checkpoint-unavailable');
    state['adigun-city-roam']=roam;
    if(run.driving)state['adigun-city-active-driving-trial']=cityTrialCheckpoint(input);
  }else{
    const active=cityContractCheckpoint(input);
    if(active!==null)state['adigun-city-active-run']=active;
  }
  // Driving records are written immediately by the original native completion
  // action; the rest of the snapshot comes from current model values above.
  for(const key of [CLINIC_DRIVE.key,DEPOT_DRIVE.key]){
    if(!current())throw Error('native-scope-unavailable');
    const value=store.getItem(key);if(value!==null)state[key]=value;
  }
  if(!current())throw Error('native-scope-unavailable');
  return validateCityNativeState(state);
}
