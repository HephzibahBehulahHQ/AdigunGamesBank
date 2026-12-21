// Actual City restore/render/native realms with controlled account transport
// and dormant host-controller installation. No deployed/cloud privacy claim.
import assert from 'node:assert/strict';
import {accountBrowserFixture,accountOwnerA as A} from './account-browser-fixture.mjs';
import {CLINIC_DRIVE} from '../game26/engine.js';
import {validateCityNativeState} from '../shared/city-native-codec.js';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:640,height:360}}),page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const fixture=await accountBrowserFixture(context,{site:process.env.GAMESBANK_ACCOUNT_SITE||'dist',origin:'https://gamesbank.fixture.test',initialOwner:A});fixture.state.expired=true;await fixture.seed(page);
 await context.addInitScript(A=>{
  globalThis.GamesBankPrivateProgressHost={install:host=>{globalThis.cityReopenHost=host;}};
  if(window!==top)return;
  localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun-city-active-run',JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw:0,seconds:10}));
 },A);
 await page.goto(fixture.origin+'/game26/');
 const ready=()=>page.waitForFunction(()=>{const frame=document.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.dataset.nativeReady==='true'&&frame.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2';});
 const currentFrame=async()=>await(await page.locator('#gamesbank-owner-native').elementHandle()).contentFrame();
 const browserBytes=()=>page.evaluate(A=>Object.fromEntries(Object.keys(localStorage).filter(key=>key.startsWith('adigungamesbank.private.v1.user:'+A+'.')).map(key=>[key,localStorage.getItem(key)])),A);
 await ready();const original=await currentFrame();await original.locator('#pause-ride').click();await original.locator('#ride-pause').waitFor({state:'visible'});
 await page.evaluate(async()=>{const {createCityNativeReopener}=await import('/game26/native-reopen.js');globalThis.cityReopener=createCityNativeReopener(cityReopenHost);});
 const payload=await page.evaluate(()=>cityReopener.capture()),active=JSON.parse(payload['adigun-city-active-run']);active.seconds=5;payload['adigun-city-active-run']=JSON.stringify(active);
 const bytes=await browserBytes(),epoch=await page.evaluate(()=>GamesBankOwnership.state().authorityEpoch);
 const result=await page.evaluate(payload=>cityReopener.reopen(payload),payload);assert.equal(result.destination,'session');assert.equal(result.durable,false);await ready();
 const reopened=await currentFrame();assert.notEqual(reopened,original);assert.equal(await reopened.locator('#ride-pause').evaluate(el=>el.open),true,'Prepared native realm stays paused until explicit Resume');
 assert.equal(JSON.parse((await page.evaluate(()=>cityReopener.capture()))['adigun-city-active-run']).seconds,5);
 assert.equal(await reopened.evaluate(()=>GamesBankPrivateStore.getItem('adigun-city-active-run')),payload['adigun-city-active-run'],'Original native bytes survive session-only import');
 assert.equal(await reopened.evaluate(()=>GamesBankPrivateStore.isDurable('adigun-city-active-run')),false,'Reopen cannot pretend its session memory is a browser/cloud save');
 assert.deepEqual(await browserBytes(),bytes,'Cloud/native reopen cannot overwrite an unselected browser recovery destination');
 assert.equal(await page.evaluate(()=>GamesBankOwnership.state().authorityEpoch),epoch+1);assert.equal(await original.evaluate(()=>GamesBankPrivateStore.isCurrent()),false,'Retired original realm loses its captured epoch');
 const corrupt=await page.evaluate(async payload=>{try{await cityReopener.reopen({...payload,unknown:'unsupported'});return false;}catch{return true;}},payload);assert.equal(corrupt,true);assert.equal(await currentFrame(),reopened);
 // Both checkpoints separately validate, but this historical combination would
 // be ignored by the native loader. It must not be announced as reopened.
 const ignored={...payload,'adigun-city-active-driving-trial':JSON.stringify({route:CLINIC_DRIVE.key,start:{x:26,z:50,yaw:0},stop:0,seconds:2,x:26,z:50,yaw:0,overhead:false,chase:false})};
 validateCityNativeState(ignored);
 const declined=await page.evaluate(async payload=>{try{await cityReopener.reopen(payload);return false;}catch(error){return error.message==='native-checkpoint-unavailable';}},ignored);assert.equal(declined,true);assert.equal(await currentFrame(),reopened);assert.equal(await reopened.evaluate(()=>GamesBankPrivateStore.isCurrent()),true);
 const cancelled=await page.evaluate(async payload=>{const pending=cityReopener.reopen(payload);cityReopener.cancel();try{await pending;return false;}catch(error){return error.message==='native-reopen-cancelled';}},payload);assert.equal(cancelled,true);assert.equal(await currentFrame(),reopened);assert.deepEqual(await browserBytes(),bytes);
 // Hold the next candidate entry so actual logout crosses a pending import.
 let release;const held=new Promise(resolve=>{release=resolve;});
 const hold=async route=>{await held;try{await route.fallback();}catch{/* Candidate was retired by logout. */}};
 await context.route('**/game26/app.js*',hold);
 const requested=page.waitForRequest(request=>new URL(request.url()).pathname==='/game26/app.js');
 await page.evaluate(payload=>{globalThis.pendingCityReopen=cityReopener.reopen(payload).then(()=>({success:true}),error=>({error:error.message}));},payload);await requested;
 await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#studio').inert);
 const pending=await page.evaluate(()=>pendingCityReopen);assert.equal(pending.error,'native-scope-unavailable','Logout must retire a preparing candidate before it can replace the game');
 release();await context.unroute('**/game26/app.js*',hold);

 assert.equal(await reopened.evaluate(()=>GamesBankPrivateStore.getItem('adigun-city-active-run')),null,'Imported state is unreadable after actual UI logout');
 assert.equal(await page.evaluate(()=>{try{cityReopener.capture();return false;}catch{return true;}}),true);
 assert.deepEqual(errors,[]);
 console.log('PASS actual City staged paused native reopen, semantic rejection before swap, session-only/no browser writes, old-epoch retirement, cancel rollback and pending-import logout denial (controlled account/controller fixtures only)');
}finally{await browser.close();}
