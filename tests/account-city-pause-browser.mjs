// Actual native City simulation; provider transport is an explicit controlled fixture.
import assert from 'node:assert/strict';
import {accountBrowserFixture} from './account-browser-fixture.mjs';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
const A='11111111-1111-4111-8111-111111111111';
try{
 const context=await browser.newContext({viewport:{width:640,height:360}}),page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const fixture=await accountBrowserFixture(context,{site:process.env.GAMESBANK_ACCOUNT_SITE||'dist',origin:process.env.GAMESBANK_TEST_URL?.replace(/\/$/,'')||'https://gamesbank.fixture.test',initialOwner:A});
 await fixture.seed(page);fixture.state.expired=true;
 await context.addInitScript(A=>{
  if(window!==top)return;
  localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun-city-active-run',JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw:0,seconds:10}));
 },A);
 await page.goto(fixture.origin+'/game26/');
 await page.waitForFunction(()=>document.querySelector('#gamesbank-owner-native:not([hidden])')?.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2');
 const native=page.frames().find(frame=>frame.url().includes('__hb_native='));assert.ok(native);
 // The same finite native-frame controller is used by the original City tests.
 // It runs the actual loaded engine/render callback, without replacing the model.
 await native.evaluate(()=>new Promise(resolve=>{
  const requestFrame=window.requestAnimationFrame.bind(window);
  requestFrame(start=>{let time=start,next;
   window.requestAnimationFrame=callback=>{next=callback;resolve();};
   window.advanceCityAccountFrames=count=>{for(let index=0;index<count;index++){const callback=next;if(!callback)throw Error('Missing native City callback');next=undefined;callback(time+=80);}};
   window.cityAccountContinuity=crypto.randomUUID();
  });
 }));
 const clock=()=>native.locator('#clock').textContent();
 const activeClock=await clock();await native.evaluate(()=>window.advanceCityAccountFrames(14));assert.notEqual(await clock(),activeClock,'Authorized native mission must advance normally');
 const continuity=await native.evaluate(()=>window.cityAccountContinuity);
 fixture.state.unavailable=true;
 const unavailable=page.waitForResponse(response=>response.url().endsWith('/api/account')&&response.request().postDataJSON()?.step==='status');
 await page.evaluate(()=>dispatchEvent(new Event('focus')));await unavailable;
 await page.waitForFunction(()=>document.querySelector('#studio').inert===true);
 assert.equal(await native.locator('#studio').evaluate(el=>el.inert),true);
 assert.equal(await native.locator('#ride-pause').evaluate(el=>el.open),true,'Account suspension must invoke the original native Pause district control');
 const pausedClock=await clock();await native.evaluate(()=>window.advanceCityAccountFrames(14));assert.equal(await clock(),pausedClock,'Unavailable/suspended account must preserve the native mission clock');
 fixture.state.unavailable=false;
 // Foreground refresh is intentionally deferred while an account dialog is open.
 // Use the actual Close control before returning focus to revalidate the session.
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.evaluate(()=>dispatchEvent(new Event('focus')));
 await page.waitForFunction(()=>!document.querySelector('#studio').inert&&!!document.querySelector('#gamesbank-owner-native:not([hidden])'));
 assert.equal(page.frames().find(frame=>frame.url().includes('__hb_native=')),native,'Same verified owner must keep the original native mission realm');
 assert.equal(await native.evaluate(()=>window.cityAccountContinuity),continuity);
 assert.equal(await clock(),pausedClock);
 await native.locator('#resume-district').click();await native.waitForFunction(()=>!document.querySelector('#ride-pause').open);
 await native.evaluate(()=>window.advanceCityAccountFrames(14));assert.notEqual(await clock(),pausedClock,'Original explicit Resume district must resume the preserved mission');
 assert.deepEqual(errors,[]);
 console.log('PASS actual native City pause on account outage, unchanged hidden mission clock and same-owner explicit native resume (controlled transport only)');
}finally{await browser.close();}
