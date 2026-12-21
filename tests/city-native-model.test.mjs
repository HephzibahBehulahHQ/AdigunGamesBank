import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CONTRACTS,CLINIC_DRIVE,SOUTH_PLAZA,createDistrictRun,restoreDistrictContract,restoreDistrictRoam,restoreWorkshopPanel,exploreDistrict} from '../game26/engine.js';
import {cityContractCheckpoint,cityRoamCheckpoint,cityTrialCheckpoint,cityRecordsCheckpoint,captureCityCurrentModel,persistCityRecovery} from '../game26/native-progress.js';
import {cityNativeReopenURL} from '../game26/native-reopen.js';
import {validateCityNativeState,cityNativeRestoreMatches} from '../docs/proposals/city-native-codec.mjs';
function fixture(){
 const run=createDistrictRun(0);Object.assign(run,{mission:'deliver',stop:1,seconds:12.25,x:-66,z:31});
 let current=true,writes=0;const store={isCurrent:()=>current,getItem:()=>null,setItem:()=>{writes++;throw Error('Unselected browser destination');}};
 const input={store,run,contract:0,unlocked:0,yaw:0,pitch:0,parkedShuttle:{x:SOUTH_PLAZA.x+3,z:56.5,yaw:Math.PI/2},workshopPowered:false,freeWorkshopPanel:restoreWorkshopPanel(),legacyWorkshopPower:false,bestTimes:CONTRACTS.map(()=>null),discoveries:new Set()};
 return{input,end:()=>{current=false;},writes:()=>writes};
}
test('current City model becomes the original playable native contract without writing recovery storage',()=>{
 const {input,writes}=fixture();const snapshot=validateCityNativeState(captureCityCurrentModel(input)),saved=JSON.parse(snapshot['adigun-city-active-run']);
 const restored=createDistrictRun(0);assert.equal(restoreDistrictContract(restored,saved),true);assert.equal(restored.seconds,12.25);assert.equal(restored.stop,1);assert.equal(restored.x,-66);assert.equal(writes(),0);
 input.run.seconds=13.5;const newer=JSON.parse(captureCityCurrentModel(input)['adigun-city-active-run']);assert.equal(newer.seconds,13.5,'Manual capture must read current model, not an earlier recovery record');
});
test('the exact original native format preserves boarding pose and active transit independently',()=>{
 const {input}=fixture();const boarding={x:-66,z:31,yaw:0,pitch:0,seconds:10};
 const raw=cityContractCheckpoint({...input,boardingView:boarding,transit:{x:-66,z:31,yaw:0,seconds:12.25,remaining:2,speed:0,arrivalPause:.35}});
 const saved=JSON.parse(raw);assert.equal(saved.seconds,10);assert.equal(saved.transit.seconds,12.25);assert.equal(saved.x,-66);assert.equal(cityContractCheckpoint({...input,run:{...input.run,mission:'expired'}}),null);
});
test('native roam and driving trials preserve the original restart codecs',()=>{
 const {input}=fixture();exploreDistrict(input.run);input.run.x=SOUTH_PLAZA.x;input.run.z=SOUTH_PLAZA.z;
 const roam=cityRoamCheckpoint(input);const restored=createDistrictRun(0);assert.equal(restoreDistrictRoam(restored,JSON.parse(roam)),true);assert.equal(restored.mission,'roam');
 Object.assign(input.run,{driving:true,riding:true,drivingTrial:{route:CLINIC_DRIVE,start:input.parkedShuttle,stop:0,seconds:3},x:input.parkedShuttle.x,z:input.parkedShuttle.z});input.roamRecovery=roam;
 const snapshot=validateCityNativeState(captureCityCurrentModel(input));assert.equal(snapshot['adigun-city-roam'],roam);assert.equal(JSON.parse(snapshot['adigun-city-active-driving-trial']).seconds,3);assert.equal(cityTrialCheckpoint({...input,run:{...input.run,drivingTrial:undefined}}),null);
});
test('manual capture refuses uncheckpointed free driving and stale or raw legacy stores',()=>{
 const {input,end}=fixture();assert.throws(()=>captureCityCurrentModel({...input,store:{getItem:()=>null}}),/native-scope-unavailable/);
 exploreDistrict(input.run);input.run.driving=true;assert.throws(()=>captureCityCurrentModel(input),/native-save-requires-parking/);
 input.run.driving=false;end();assert.throws(()=>captureCityCurrentModel(input),/native-scope-unavailable/);
});
test('a scope change while reading immediate driving records returns no snapshot',()=>{
 const {input,end}=fixture();input.store.getItem=()=>{end();return '5';};assert.throws(()=>captureCityCurrentModel(input),/native-scope-unavailable/);
});
test('current record versions and legacy workshop progress retain their native schema',()=>{
 const {input}=fixture();const versioned=CONTRACTS.findIndex(route=>route.recordVersion);assert.ok(versioned>=0);input.bestTimes[versioned]=10;input.legacyWorkshopPower=true;
 const snapshot=validateCityNativeState(captureCityCurrentModel(input));const record=JSON.parse(cityRecordsCheckpoint(input.bestTimes))[versioned];assert.equal(record.version,CONTRACTS[versioned].recordVersion);assert.equal(record.seconds,10);assert.equal(snapshot['adigun-city-workshop-restored'],'yes');
});

test('native reopen checks provided progress rather than accepting a valid default fallback',()=>{
 const {input}=fixture();const actual=captureCityCurrentModel(input),requested={'adigun-city-active-run':JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw:Math.PI*2,seconds:12.25})};
 assert.equal(cityNativeRestoreMatches(requested,actual),true,'Equivalent native view angles and additional defaults preserve requested progress');
 const wrong={...actual,'adigun-city-active-run':JSON.stringify({...JSON.parse(actual['adigun-city-active-run']),seconds:13})};assert.equal(cityNativeRestoreMatches(requested,wrong),false);
 const ignored={...actual,'adigun-city-active-driving-trial':JSON.stringify({route:CLINIC_DRIVE.key,start:{x:26,z:50,yaw:0},stop:0,seconds:2,x:26,z:50,yaw:0})};validateCityNativeState(ignored);assert.equal(cityNativeRestoreMatches(ignored,actual),false,'A valid but unconsumed historical checkpoint cannot disappear during reopen');
});
test('native reopen cannot import another progress record while filling native defaults',()=>{
 const {input}=fixture();const actual=captureCityCurrentModel(input);assert.equal(cityNativeRestoreMatches({'adigun-city-best-times':'[]'},actual),true);
 input.bestTimes[0]=10;const unrelated=captureCityCurrentModel(input);assert.equal(cityNativeRestoreMatches({'adigun-city-best-times':'[]'},unrelated),false);
});

test('native restore comparison uses the original view normalization for long-running yaw',()=>{
 const raw=yaw=>({'adigun-city-active-run':JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw,seconds:10})});
 const yaw=1e15;assert.equal(cityNativeRestoreMatches(raw(yaw),raw(yaw%(Math.PI*2))),true);
});

test('native reopen preserves existing render/language query choices without claiming graphics certification',()=>{
 const url=cityNativeReopenURL('https://gamesbank.fixture.test/game26/?render=16k&lang=yo#map','new-native-token');
 assert.equal(url.pathname,'/game26/');assert.equal(url.searchParams.get('render'),'16k');assert.equal(url.searchParams.get('lang'),'yo');assert.equal(url.searchParams.get('__hb_native'),'new-native-token');assert.equal(url.hash,'');
});

test('original native recovery bytes persist while unsupported serializers cannot write literal null',()=>{
 const {input}=fixture();const expected='{"contract":0,"x":-66,"z":31,"yaw":0,"pitch":0,"stop":1,"seconds":12.25,"stamina":6,"cargoStress":0}';
 assert.equal(cityContractCheckpoint(input),expected,'Original JSON omits an undefined inspection field on a fresh native model');
 input.run.inspection=0;assert.equal(cityContractCheckpoint(input),expected.replace('"cargoStress":0','"inspection":0,"cargoStress":0'),'Original restored-model inspection field keeps its exact native order');delete input.run.inspection;
 const key='adigun-city-active-run',values=new Map([[key,expected]]);let writes=0;const store={setItem:(name,value)=>{writes++;values.set(name,String(value));}};
 const unsupported=[cityContractCheckpoint({...input,run:{...input.run,mission:'expired'}}),cityRoamCheckpoint({...input,run:{...input.run,mission:'roam',driving:true}}),cityRoamCheckpoint({...input,run:{...input.run,mission:'roam',riding:true}}),cityTrialCheckpoint({...input,run:{...input.run,mission:'roam',driving:true}})];
 for(const value of unsupported){assert.equal(value,null);assert.equal(persistCityRecovery(store,key,value),false);assert.equal(values.get(key),expected);}
 assert.equal(writes,0);assert.equal(persistCityRecovery(store,key,cityContractCheckpoint(input)),true);assert.equal(writes,1);assert.equal(values.get(key),expected);
});
