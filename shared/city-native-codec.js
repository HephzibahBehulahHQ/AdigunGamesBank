// City-owned native format validator. This does not enable private routing/UI.
// Preserve original native strings; use the existing City engine validators.
import {CONTRACTS,LANDMARKS,CLINIC_DRIVE,DEPOT_DRIVE,WORKSHOP_SERVICE_POINT,createDistrictRun,
 restoreDistrictContract,restoreDistrictRoam,restoreWorkshopPanel,validParkedShuttle,validDrivingPose,districtShuttleRoutes} from '../game26/engine.js';
export const CITY_NATIVE_CODEC_ID='adigun-city-native-v1';
export const CITY_NATIVE_KEYS=Object.freeze(['adigun-city-contract','adigun-city-best-times','adigun-city-discoveries',
 'adigun-city-roam','adigun-city-active-run','adigun-city-parked-shuttle','adigun-city-active-driving-trial',
 'adigun-city-workshop-restored','adigun-city-workshop-service',CLINIC_DRIVE.key,DEPOT_DRIVE.key]);
const bytes=new TextEncoder();
function invalid(){throw Error('invalid-native-city-state');}
function record(value,allowed,required=[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!allowed.includes(key))||required.some(key=>!Object.hasOwn(value,key)))invalid();return value;}
const finite=value=>typeof value==='number'&&Number.isFinite(value);
function number(value){if(!finite(value))invalid();return value;}
function parse(raw){try{return JSON.parse(raw);}catch{invalid();}}
function panel(value){record(value,['mask','step','tripped'],['mask','step','tripped']);const restored=restoreWorkshopPanel(value);if(['mask','step','tripped'].some(key=>restored[key]!==value[key]))invalid();}
function view(value){for(const key of ['x','z','yaw'])number(value[key]);if(Object.hasOwn(value,'pitch')&&(!finite(value.pitch)||value.pitch< -1.1||value.pitch>1.1))invalid();}
function segmentDistance(point,from,to){const dx=to.x-from.x,dz=to.z-from.z,length=dx*dx+dz*dz;
 if(!length)return Math.hypot(point.x-from.x,point.z-from.z);
 const t=Math.max(0,Math.min(1,((point.x-from.x)*dx+(point.z-from.z)*dz)/length));return Math.hypot(point.x-from.x-t*dx,point.z-from.z-t*dz);}
function transit(run,state){
 record(state,['x','z','yaw','pitch','seconds','remaining','speed','arrivalPause','overhead','destination'],['x','z','yaw','seconds','remaining','speed','arrivalPause']);view(state);
 if(!finite(state.seconds)||state.seconds<0||!Number.isInteger(state.remaining)||state.remaining<0||!finite(state.speed)||state.speed<0||state.speed>10||!finite(state.arrivalPause)||state.arrivalPause<0||state.arrivalPause>.35)invalid();
 if(Object.hasOwn(state,'overhead')&&typeof state.overhead!=='boolean')invalid();
 const timed=run.mission==='deliver';if(!timed&&run.mission!=='roam')invalid();
 if(timed&&(state.seconds<run.seconds||state.seconds>=run.route.time))invalid();
 const routes=districtShuttleRoutes(run),route=timed&&state.destination===undefined?routes[0]:routes.find(path=>path.at(-1).name===state.destination);
 if(!route||state.remaining>route.length)invalid();const index=route.length-state.remaining;
 if(segmentDistance(state,route[index-1]??run,route[index]??route.at(-1))>.12)invalid();
}
// PostgreSQL jsonb::text adds one space per colon and comma to this string-only
// map. Native values remain opaque strings, including their original whitespace.
export function cityNativeStorageBytes(state){const count=Object.keys(state).length;return bytes.encode(JSON.stringify(state)).length+(count?2*count-1:0);}
export function validateCityNativeState(input){
 record(input,CITY_NATIVE_KEYS);if(Object.values(input).some(value=>typeof value!=='string')||cityNativeStorageBytes(input)>262144)invalid();
 const state={...input},has=key=>Object.hasOwn(state,key);let unlocked=0;
 if(has('adigun-city-contract')){unlocked=Number(state['adigun-city-contract']);if(!Number.isInteger(unlocked)||unlocked<0||unlocked>=CONTRACTS.length)invalid();}
 if(has('adigun-city-best-times')){const saved=parse(state['adigun-city-best-times']);if(!Array.isArray(saved)||saved.length>CONTRACTS.length)invalid();
  saved.forEach((value,index)=>{if(value===null)return;const route=CONTRACTS[index];let seconds=value;
   if(route.recordVersion){record(value,['version','seconds'],['version','seconds']);if(value.version!==route.recordVersion)invalid();seconds=value.seconds;}
   if(!finite(seconds)||seconds<=0||seconds>route.time)invalid();});}
 if(has('adigun-city-discoveries')){const saved=parse(state['adigun-city-discoveries']),names=new Set(LANDMARKS.map(item=>item.name));
  if(!Array.isArray(saved)||saved.length>LANDMARKS.length||new Set(saved).size!==saved.length||saved.some(name=>!names.has(name)))invalid();}
 if(has('adigun-city-workshop-restored')&&state['adigun-city-workshop-restored']!=='yes')invalid();
 if(has('adigun-city-workshop-service')){const saved=record(parse(state['adigun-city-workshop-service']),['powered','panel'],['powered','panel']);if(typeof saved.powered!=='boolean')invalid();panel(saved.panel);}
 if(has('adigun-city-parked-shuttle')){const saved=record(parse(state['adigun-city-parked-shuttle']),['x','z','yaw'],['x','z','yaw']);if(!validParkedShuttle(saved))invalid();}
 if(has('adigun-city-active-run')){
  const saved=record(parse(state['adigun-city-active-run']),['contract','x','z','yaw','pitch','stop','seconds','stamina','inspection','cargoStress','servicePanel','transit'],['contract','x','z','yaw','stop','seconds']);view(saved);
  if(!Number.isInteger(saved.contract)||saved.contract<0||saved.contract>unlocked)invalid();
  const run=createDistrictRun(saved.contract);if(!restoreDistrictContract(run,saved))invalid();
  for(const key of ['stamina','inspection','cargoStress'])if(Object.hasOwn(saved,key)&&run[key]!==saved[key])invalid();
  if(Object.hasOwn(saved,'servicePanel')){panel(saved.servicePanel);if(!run.servicePanel||['mask','step','tripped'].some(key=>run.servicePanel[key]!==saved.servicePanel[key]))invalid();}
  if(Object.hasOwn(saved,'transit'))transit(run,saved.transit);
 }
 if(has('adigun-city-roam')){
  const saved=record(parse(state['adigun-city-roam']),['x','z','yaw','pitch','waypoint','seconds','transit'],['x','z','yaw']);view(saved);
  if(Object.hasOwn(saved,'waypoint')&&![...LANDMARKS.map(item=>item.name),'Parked shuttle',WORKSHOP_SERVICE_POINT.name].includes(saved.waypoint))invalid();
  const run=createDistrictRun(unlocked);if(!restoreDistrictRoam(run,saved))invalid();
  if(Object.hasOwn(saved,'seconds')&&saved.seconds!==run.seconds)invalid();
  if(Object.hasOwn(saved,'transit'))transit(run,saved.transit);
 }
 if(has('adigun-city-active-driving-trial')){
  const saved=record(parse(state['adigun-city-active-driving-trial']),['route','start','stop','seconds','x','z','yaw','overhead','chase'],['route','start','stop','seconds','x','z','yaw']);
  const route=[CLINIC_DRIVE,DEPOT_DRIVE].find(item=>item.key===saved.route);record(saved.start,['x','z','yaw'],['x','z','yaw']);
  if(!route||!validDrivingPose(saved)||!validDrivingPose(saved.start)||!Number.isInteger(saved.stop)||saved.stop<0||saved.stop>=route.stops.length||!finite(saved.seconds)||saved.seconds<0||saved.seconds>=route.time)invalid();
  for(const key of ['overhead','chase'])if(Object.hasOwn(saved,key)&&typeof saved[key]!=='boolean')invalid();
  if(saved.overhead===true&&saved.chase===true)invalid();
 }
 for(const route of [CLINIC_DRIVE,DEPOT_DRIVE])if(has(route.key)){const seconds=Number(state[route.key]);if(!Number.isFinite(seconds)||seconds<=0)invalid();}
 return Object.freeze(state);
}
export function captureCityNativeState(store){
 if(typeof store?.isCurrent!=='function'||typeof store?.getItem!=='function'||!store.isCurrent())throw Error('native-scope-unavailable');
 const state={};for(const key of CITY_NATIVE_KEYS){if(!store.isCurrent())throw Error('native-scope-unavailable');const value=store.getItem(key);if(value!==null)state[key]=value;}
 const validated=validateCityNativeState(state);if(!store.isCurrent())throw Error('native-scope-unavailable');return validated;
}
// A valid stored native map can still contain mutually competing historical
// checkpoints. Never announce reopen if the actual engine ignored one of them.
export function cityNativeRestoreMatches(requested,actual) {
 validateCityNativeState(requested);validateCityNativeState(actual);
 function subset(before,after,key=''){
  if(typeof before==='number'&&typeof after==='number'&&key==='yaw')return Math.abs(Math.atan2(Math.sin(before%(Math.PI*2)-after%(Math.PI*2)),Math.cos(before%(Math.PI*2)-after%(Math.PI*2))))<1e-9;
  if(before===null||typeof before!=='object')return before===after;
  if(!after||typeof after!=='object'||Array.isArray(before)!==Array.isArray(after))return false;
  if(Array.isArray(before)&&(!Array.isArray(after)||after.length<before.length))return false;
  return Object.keys(before).every(name=>Object.hasOwn(after,name)&&subset(before[name],after[name],name));
 }
 for(const[key,value]of Object.entries(requested)){
  if(!Object.hasOwn(actual,key))return false;
  if(['adigun-city-contract',CLINIC_DRIVE.key,DEPOT_DRIVE.key].includes(key)){if(Number(value)!==Number(actual[key]))return false;continue;}
  if(key==='adigun-city-workshop-restored'){if(value!==actual[key])return false;continue;}
  const before=JSON.parse(value),after=JSON.parse(actual[key]);
  if(key==='adigun-city-discoveries'){if(before.length!==after.length||before.some(name=>!after.includes(name)))return false;continue;}
  if(!subset(before,after))return false;
  if(key==='adigun-city-best-times'&&after.slice(before.length).some(value=>value!==null))return false;
 }
 return true;
}
