// Actual compiled native UI; synthetic HTTPS/provider transport only. No emails or real account certification.
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync,existsSync,statSync} from 'node:fs';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const origin='https://gamesbank.fixture.test',site=path.resolve(process.env.GAMESBANK_ACCOUNT_SITE||'dist');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
async function scenario(mode){
 const context=await browser.newContext(),state={owner:A,next:B,pending:null,offlineLogout:true,begin:0,verify:0};const errors=[];
 await context.addInitScript(({A,mode})=>{
  if(mode==='storage-fallback')Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
  if(window!==top)return;
  if(!localStorage.getItem('synthetic-lifecycle-seed')){
   localStorage.setItem('synthetic-lifecycle-seed','1');localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:3,unlocked:4}));
  }
 },{A,mode});
 await context.route(origin+'/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname==='/api/account'){
   const body=request.postDataJSON(),cookie=(await request.allHeaders()).cookie||'',denial=cookie.match(/(?:^|;\s*)__Host-adigungamesbank-local-denial=([^;]+)/)?.[1]??null;
   if(body.step==='sign-out'){
    if(state.offlineLogout)return route.abort('internetdisconnected');
    state.owner=null;return route.fulfill({json:{step:'signed-out',revocationConfirmed:true}});
   }
   if(body.step==='begin'){state.begin++;state.pending={mode:body.mode,denial};return route.fulfill({json:{step:'verify'}});}
   if(body.step==='cancel'){state.pending=null;return route.fulfill({json:{step:'cancelled'}});}
   if(body.step==='verify'){
    state.verify++;assert.ok(state.pending&&state.pending.denial===denial);state.owner=state.next;state.pending=null;
    return route.fulfill({headers:{'Set-Cookie':'__Host-adigungamesbank-local-denial=; Path=/; Max-Age=0; Secure; SameSite=Lax'},json:{step:'signed-in',userId:state.owner,remainingMs:600000}});
   }
   const result=state.owner&&!denial?{step:'signed-in',userId:state.owner,remainingMs:600000}:{step:'guest',remainingMs:0,trialAvailable:false};
   if(result.step!=='signed-in'&&state.pending?.denial===denial)result.pendingVerification={mode:state.pending.mode,remainingMs:600000};
   return route.fulfill({json:result});
  }
  let file=path.resolve(site,'.'+decodeURIComponent(url.pathname));if(file!==site&&!file.startsWith(site+path.sep))return route.abort();
  if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!existsSync(file))return route.fulfill({status:404,body:'Fixture source not found'});
  const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4'}[path.extname(file)]||'application/octet-stream';
  return route.fulfill({contentType:mime,body:readFileSync(file)});
 });
 async function open(){const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.goto(origin+'/game15/');await page.frameLocator('#gamesbank-owner-native').locator('#start').waitFor();return page;}
 const first=await open(),second=await open();
 const old=(await(first.locator('#gamesbank-owner-native').elementHandle())).contentFrame();const oldA=await old;
 await first.bringToFront();
 if(mode==='quota-channel')await first.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='adigungamesbank.account-event')throw new DOMException('Synthetic quota fixture','QuotaExceededError');return original.call(this,key,value);};});
 await first.getByRole('button',{name:'Account',exact:true}).click();await first.getByRole('button',{name:'Sign out',exact:true}).click();
 await first.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');
 await second.waitForFunction(()=>getComputedStyle(document.querySelector('#studio')).visibility==='hidden');
 assert.ok(await first.evaluate(()=>document.cookie.includes('__Host-adigungamesbank-local-denial=')));
 assert.equal(await oldA.evaluate(()=>window.GamesBankPrivateStore.getItem('adigun.campaign.v1.tactics-grid')),null);
 await second.reload();await second.locator('dialog.product-account').waitFor();assert.equal(await second.locator('#gamesbank-owner-native').count(),0);
 await second.getByText('Signed out on this browser. Remote revocation could not be confirmed.',{exact:true}).waitFor();
 // A status-only refresh resumes a fresh explicit pending challenge, without a new email request.
 await second.locator('input[name=email]').fill('b@example.test');await second.locator('input[name=password]').fill('Synthetic fixture password 123');await second.getByRole('button',{name:'Send email code',exact:true}).click();assert.equal(state.begin,1);
 await second.reload();await second.locator('input[name=code]').waitFor();assert.equal(state.begin,1);assert.equal(await second.locator('input[name=email]').inputValue(),'');assert.equal(await second.locator('input[name=password]').inputValue(),'');
 await second.locator('input[name=code]').fill('123456');await second.getByRole('button',{name:'Verify email code',exact:true}).click();
 await second.frameLocator('#gamesbank-owner-native').locator('#start').waitFor();assert.equal(await second.frameLocator('#gamesbank-owner-native').locator('#campaign-status').textContent(),'0 missions cleared · 1 unlocked. Completed missions save locally when browser storage is available.');
 assert.equal(await oldA.evaluate(()=>{try{window.GamesBankPrivateStore.setItem('late','A late write');return false;}catch{return true;}}),true);
 // Simulated BFCache lifecycle: conceal before checking, then reconstruct only the verified new owner.
 const currentB=await(await second.locator('#gamesbank-owner-native').elementHandle()).contentFrame();
 await second.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));assert.equal(await second.locator('#studio').evaluate(el=>getComputedStyle(el).visibility),'hidden');
 state.owner=A;await second.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
 await second.waitForFunction(()=>window.GamesBankOwnership.state().userId==='11111111-1111-4111-8111-111111111111');
 await second.frameLocator('#gamesbank-owner-native').locator('#start').waitFor();assert.ok((await second.frameLocator('#gamesbank-owner-native').locator('#campaign-status').textContent()).includes('3 missions cleared'));
 assert.equal(await currentB.evaluate(()=>window.GamesBankPrivateStore.getItem('adigun.campaign.v1.tactics-grid')),null);
 assert.deepEqual(errors,[]);await context.close();console.log('PASS '+mode+': offline logout/peer concealment/stale provider reload/fresh OTP/no-resend recovery/simulated BFCache owner fence (synthetic transport)');
}
try{await scenario('quota-channel');await scenario('storage-fallback');}finally{await browser.close();}
