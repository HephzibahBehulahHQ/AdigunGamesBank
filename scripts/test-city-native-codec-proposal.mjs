import assert from 'node:assert/strict';
import {CITY_NATIVE_KEYS,validateCityNativeState,captureCityNativeState,cityNativeStorageBytes} from '../docs/proposals/city-native-codec.mjs';
import {CONTRACTS,LANDMARKS,CLINIC,CLINIC_DRIVE,createDistrictRun,restoreDistrictRoam,districtShuttleRoutes,validDrivingPose} from '../game26/engine.js';
let assertions=0;const good=state=>{assert.deepEqual(validateCityNativeState(state),state);assertions++;};const bad=state=>{assert.throws(()=>validateCityNativeState(state),/invalid-native-city-state/);assertions++;};
const record=JSON.stringify(CONTRACTS.map((route,index)=>index?null:10));
const snapshot={'adigun-city-contract':'0','adigun-city-best-times':record,'adigun-city-discoveries':JSON.stringify(LANDMARKS.slice(0,3).map(item=>item.name)),
 'adigun-city-active-run':'{ "contract":0, "stop":1, "x":-66, "z":31, "yaw":0, "seconds":10 }',
 'adigun-city-workshop-service':'{ "powered":true, "panel":{"mask":5,"step":2,"tripped":false} }'};
good(snapshot);assert.equal(validateCityNativeState(snapshot)['adigun-city-active-run'],snapshot['adigun-city-active-run']);assertions++;
const run=createDistrictRun(0),roam={x:CLINIC.x,z:CLINIC.z,yaw:0,pitch:0};assert.ok(restoreDistrictRoam(run,roam));const route=districtShuttleRoutes(run)[0];assert.ok(route);roam.transit={...roam,seconds:run.seconds,remaining:route.length,speed:0,arrivalPause:.35,overhead:false,destination:route.at(-1).name};good({'adigun-city-roam':JSON.stringify(roam)});
const start={x:26,z:50,yaw:0};assert.ok(validDrivingPose(start));good({'adigun-city-active-driving-trial':JSON.stringify({route:CLINIC_DRIVE.key,start,stop:0,seconds:2,...start,overhead:false,chase:false})});
for(const state of [{unknown:'preserved elsewhere'},{'adigun-city-contract':3},{'adigun-city-contract':'20'},{'adigun-city-discoveries':'["unknown"]'},{'adigun-city-best-times':'[0]'},
 {'adigun-city-active-run':JSON.stringify({contract:2,stop:1,x:-66,z:31,yaw:0,seconds:10})},{'adigun-city-roam':JSON.stringify({...roam,transit:{...roam.transit,speed:11}})},
 {'adigun-city-workshop-service':'{"powered":true,"panel":{"mask":31,"step":2,"tripped":false}}'},{'adigun-city-active-driving-trial':JSON.stringify({route:CLINIC_DRIVE.key,start,stop:0,seconds:99,...start})},
 {'adigun-city-discoveries':'x'.repeat(262145)}])bad(state);
let reads=0;const values=new Map(Object.entries(snapshot));const store={isCurrent:()=>true,getItem:key=>{assert.ok(CITY_NATIVE_KEYS.includes(key));reads++;return values.get(key)??null;}};
assert.deepEqual(captureCityNativeState(store),snapshot);assert.equal(reads,CITY_NATIVE_KEYS.length);assertions++;
assert.throws(()=>captureCityNativeState({getItem:()=>null}),/native-scope-unavailable/);assertions++;
let current=true;assert.throws(()=>captureCityNativeState({isCurrent:()=>current,getItem:()=>{current=false;return null;}}),/native-scope-unavailable/);assertions++;
assert.ok(cityNativeStorageBytes(snapshot)<262144);assertions++;
console.log(JSON.stringify({status:'PASS',assertions,scope:'OFF-only codec proposal: real City engine validators/native strings/known keys/transit/trial and captured-store fencing; not actual browser export/reopen/hosted cloud or privacy certification'}));
