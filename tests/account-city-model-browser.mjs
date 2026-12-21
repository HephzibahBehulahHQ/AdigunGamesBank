// Actual City engine/current model; account transport and capture bridge are
// explicitly controlled fixtures. No hosted provider/cloud acceptance claim.
import assert from 'node:assert/strict';
import {accountBrowserFixture,accountOwnerA as A} from './account-browser-fixture.mjs';
import {validateCityNativeState} from '../docs/proposals/city-native-codec.mjs';
import {createDistrictRun,restoreDistrictContract} from '../game26/engine.js';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:640,height:360}}),page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const fixture=await accountBrowserFixture(context,{site:process.env.GAMESBANK_ACCOUNT_SITE||'dist',origin:'https://gamesbank.fixture.test',initialOwner:A});fixture.state.expired=true;await fixture.seed(page);
 await context.addInitScript(A=>{
  const realFrame=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=callback=>realFrame(timestamp=>{globalThis.cityModelLastRealFrame=timestamp;callback(timestamp);});
  // Production installs no bridge; this fixture obtains the actual native
  // closure adapter without replacing the engine or its current model.
  globalThis.GamesBankPrivateProgressBridge={register:adapter=>{globalThis.cityModelCapture=adapter;}};
  if(window!==top)return;
  localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun-city-active-run',JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw:0,seconds:10}));
 },A);
 await page.goto(fixture.origin+'/game26/');
 await page.waitForFunction(()=>{const frame=document.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.dataset.nativeReady==='true'&&frame.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2';});
 const native=page.frames().find(frame=>frame.url().includes('__hb_native='));assert.ok(native);
 await native.evaluate(()=>new Promise(resolve=>{const frame=requestAnimationFrame.bind(window);frame(start=>{let time,next;
  window.requestAnimationFrame=callback=>{next=callback;if(time===undefined){time=cityModelLastRealFrame;globalThis.cityModelFrameTiming={earlierOrigin:start,origin:time,last:time,frames:0};resolve();}};
  globalThis.advanceModelFrames=count=>{for(let index=0;index<count;index++){const callback=next;if(!callback)throw Error('Missing native callback');next=undefined;time+=80;cityModelFrameTiming.last=time;cityModelFrameTiming.frames++;callback(time);}};
 });}));
 const origin=await native.evaluate(()=>cityModelFrameTiming);assert.ok(origin.origin>=origin.earlierOrigin,'Manual driver cannot rewind an outstanding real native RAF');
 const recovery=()=>native.evaluate(()=>GamesBankPrivateStore.getItem('adigun-city-active-run'));
 const initial=await recovery();let fresh=initial;
 for(let index=0;index<30&&fresh===initial;index++){await native.evaluate(()=>advanceModelFrames(1));fresh=await recovery();}
 const timing=await native.evaluate(()=>({...cityModelFrameTiming,hidden:document.hidden,openDialogs:[...document.querySelectorAll('dialog[open]')].map(dialog=>dialog.id)}));
 assert.notEqual(fresh,initial,'Original periodic writer must produce a real current recovery checkpoint '+JSON.stringify(timing));
 await native.evaluate(()=>advanceModelFrames(14));assert.equal(await recovery(),fresh,'There is no periodic recovery flush inside this1.12s interval');
 assert.equal(await native.evaluate(()=>{try{cityModelCapture.capture();return false;}catch(error){return error.message==='native-pause-required';}}),true,'Active simulation cannot be manually captured without native pause');
 await native.locator('#pause-ride').click();await native.locator('#ride-pause').waitFor({state:'visible'});
 const browserBytes=()=>page.evaluate(A=>Object.fromEntries(Object.keys(localStorage).filter(key=>key.startsWith('adigungamesbank.private.v1.user:'+A+'.')).map(key=>[key,localStorage.getItem(key)])),A);
 const before=await browserBytes(),payload=validateCityNativeState(await native.evaluate(()=>cityModelCapture.capture()));
 assert.deepEqual(await browserBytes(),before,'Manual capture must not flush/write an unselected browser destination');
 const saved=JSON.parse(payload['adigun-city-active-run']);assert.ok(saved.seconds>JSON.parse(fresh).seconds,'Captured paused model must be newer than automatic recovery');
 const restored=createDistrictRun(saved.contract);assert.equal(restoreDistrictContract(restored,saved),true);assert.equal(restored.seconds,saved.seconds);assert.equal(restored.stop,saved.stop);
 await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#studio').inert);
 assert.equal(await native.evaluate(()=>{try{cityModelCapture.capture();return false;}catch(error){return error.message==='native-scope-unavailable';}}),true,'A retired native realm cannot capture its previous owner');
 assert.deepEqual(errors,[]);
 console.log('PASS actual City paused current-model capture newer than recovery, original engine restore, no browser writes and retired-owner denial (controlled account/bridge fixtures only)');
}finally{await browser.close();}
