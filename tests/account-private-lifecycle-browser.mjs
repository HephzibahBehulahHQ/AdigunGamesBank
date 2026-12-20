// Actual compiled UI with synthetic HTTPS/provider transport; no real emails/account certification.
import assert from 'node:assert/strict';
import {accountBrowserFixture,accountOwnerA as A,accountOwnerB as B} from './account-browser-fixture.mjs';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
const origin='https://gamesbank.fixture.test';
const selector='adigungamesbank.account-selector.v1';
const apiStep=(response,step)=>response.url().endsWith('/api/account')&&response.request().postDataJSON()?.step===step;
async function harness(mode){
 const context=await browser.newContext(),fixture=await accountBrowserFixture(context,{site:process.env.GAMESBANK_ACCOUNT_SITE||'dist',origin,initialOwner:A});fixture.state.expired=true;
 const errors=[];
 await context.addInitScript(({A,mode})=>{
  if(mode==='storage-fallback')Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
  if(window!==top||localStorage.getItem('synthetic-lifecycle-seed'))return;
  localStorage.setItem('synthetic-lifecycle-seed','1');localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:3,unlocked:4}));
 },{A,mode});
 async function open(){const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await fixture.seed(page);await page.goto(origin+'/game15/');await ready(page,'3 missions cleared');return page;}
 return{context,fixture,errors,open};
}
async function frame(page){return await(await page.locator('#gamesbank-owner-native').elementHandle()).contentFrame();}
async function ready(page,text){await page.waitForFunction(expected=>{const host=document.querySelector('#gamesbank-owner-native');return host?.dataset.nativeReady==='true'&&host.contentDocument?.querySelector('#campaign-status')?.textContent.includes(expected);},text);}
async function logout(page){await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');}
async function begin(page,fixture,owner){fixture.state.nextOwner=owner;await page.locator('input[name=email]').fill(owner===A?'a@example.test':'b@example.test');await page.locator('input[name=password]').fill('Synthetic fixture password 123');await page.getByRole('button',{name:'Send email code',exact:true}).click();await page.locator('input[name=code]').fill('123456');}
async function login(page,fixture,owner){await begin(page,fixture,owner);await page.getByRole('button',{name:'Verify email code',exact:true}).click();await ready(page,owner===A?'3 missions cleared':'0 missions cleared');}
async function offline(mode){
 const h=await harness(mode);try{
  const first=await h.open(),second=await h.open(),oldA=await frame(first);h.fixture.state.offlineLogout=true;
  if(mode==='quota-channel')await first.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='adigungamesbank.account-event')throw new DOMException('Synthetic quota fixture','QuotaExceededError');return original.call(this,key,value);};});
  await logout(first);await second.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');
  assert.equal(await oldA.evaluate(()=>window.GamesBankPrivateStore.getItem('adigun.campaign.v1.tactics-grid')),null);
  assert.equal(h.fixture.state.sessions.get(h.fixture.initial.generation).active,true); // Remote failure remains honest.
  await second.reload();await second.locator('dialog.product-account').waitFor();assert.equal(await second.locator('#gamesbank-owner-native').count(),0);
  await second.getByText('Signed out on this browser. Remote revocation could not be confirmed.',{exact:true}).waitFor();
  await begin(second,h.fixture,B);assert.equal(h.fixture.state.beginCount,1);await second.reload();await second.locator('input[name=code]').waitFor();assert.equal(h.fixture.state.beginCount,1);
  assert.equal(await second.locator('input[name=email]').inputValue(),'');assert.equal(await second.locator('input[name=password]').inputValue(),'');
  await second.locator('input[name=code]').fill('123456');await second.getByRole('button',{name:'Verify email code',exact:true}).click();await ready(second,'0 missions cleared');
  const oldB=await frame(second);await second.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  assert.equal(await second.locator('#studio').evaluate(el=>getComputedStyle(el).visibility),'hidden');
  await login(first,h.fixture,A);await second.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  await second.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');
  assert.equal(await oldB.evaluate(()=>window.GamesBankPrivateStore.getItem('adigun.campaign.v1.tactics-grid')),null);
  assert.equal(await oldA.evaluate(()=>{try{window.GamesBankPrivateStore.setItem('late','old A');return false;}catch{return true;}}),true);
  await login(second,h.fixture,B);assert.deepEqual(h.errors,[]);
  console.log('PASS '+mode+': offline logout/peer lock/stale-provider reload/no-resend recovery/simulated BFCache/A-B-A boundaries');
 }finally{await h.context.close();}
}
async function delayedLogout(owner){
 const h=await harness('normal');let release;try{
  const page=await h.open(),oldA=await frame(page);h.fixture.state.holdLogout=new Promise(resolve=>{release=resolve;});
  await logout(page);await page.waitForFunction(key=>sessionStorage.getItem(key)===null,selector);await login(page,h.fixture,owner);
  const selected=JSON.parse(await page.evaluate(key=>sessionStorage.getItem(key),selector)),retained=await frame(page);
  const late=page.waitForResponse(response=>apiStep(response,'sign-out'));release();await late;h.fixture.state.holdLogout=null;
  const check=page.waitForResponse(response=>apiStep(response,'status'));await page.evaluate(()=>dispatchEvent(new Event('focus')));await check;await ready(page,owner===A?'3 missions cleared':'0 missions cleared');
  assert.equal(await frame(page),retained);assert.equal(JSON.parse(await page.evaluate(key=>sessionStorage.getItem(key),selector)).generation,selected.generation);
  assert.ok((await h.context.cookies(origin)).some(cookie=>cookie.name==='__Host-adigungamesbank-session-'+selected.generation));
  assert.equal(await oldA.evaluate(()=>window.GamesBankPrivateStore.isCurrent()),false);assert.deepEqual(h.errors,[]);
  console.log('PASS delayed logout response preserves newer '+(owner===A?'same-owner':'different-owner')+' generation and native mission');
 }finally{release?.();await h.context.close();}
}
async function delayedVerification(){
 const h=await harness('normal');let release;try{
  const first=await h.open(),second=await h.open();await logout(first);await second.locator('dialog.product-account').waitFor();
  h.fixture.state.holdVerify=new Promise(resolve=>{release=resolve;});h.fixture.state.holdVerifyOwner=A;
  await begin(first,h.fixture,A);const started=first.waitForRequest(request=>request.url().endsWith('/api/account')&&request.postDataJSON()?.step==='verify');await first.getByRole('button',{name:'Verify email code',exact:true}).click();const oldRequest=await started;const cancelled=first.waitForEvent('requestfailed',{predicate:request=>request===oldRequest});
  await login(second,h.fixture,B);const bRecord=JSON.parse(await second.evaluate(key=>sessionStorage.getItem(key),selector));
  const failed=await cancelled;assert.match(failed.failure()?.errorText||'',/ABORTED|FAILED/);release();h.fixture.state.holdVerify=null;
  await first.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');
  assert.equal(await first.evaluate(key=>sessionStorage.getItem(key),selector),null);
  const check=second.waitForResponse(response=>apiStep(response,'status'));await second.evaluate(()=>dispatchEvent(new Event('focus')));await check;await ready(second,'0 missions cleared');
  assert.equal(JSON.parse(await second.evaluate(key=>sessionStorage.getItem(key),selector)).generation,bRecord.generation);assert.deepEqual(h.errors,[]);
  console.log('PASS stale A verification transport is cancelled and cannot replace selected B or reopen stale A');
 }finally{release?.();await h.context.close();}
}
try{await offline('quota-channel');await offline('storage-fallback');await delayedLogout(B);await delayedLogout(A);await delayedVerification();}finally{await browser.close();}
