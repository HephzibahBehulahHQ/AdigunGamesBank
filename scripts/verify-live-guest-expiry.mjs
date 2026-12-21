import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
// Manual hosted verification: takes one genuine four-minute guest lease.
// Run under the shared native-browser flock when used in the rollout workspace.
async function main(){
const output=fileURLToPath(new URL('../test-results/',import.meta.url));mkdirSync(output,{recursive:true});
const expected=process.argv[2];assert.ok(/^[a-f0-9]{40}$/.test(expected||''));
const base='https://adigungamesbank.hephzibahbehulah.com',proxyURL=process.env.HTTPS_PROXY?new URL(process.env.HTTPS_PROXY):null;
const proxy=proxyURL?{server:proxyURL.origin,...(proxyURL.username?{username:decodeURIComponent(proxyURL.username),password:decodeURIComponent(proxyURL.password)}:{})}:undefined;
const browser=await chromium.launch({proxy,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
try{
 const context=await browser.newContext({proxy,viewport:{width:640,height:360}}),errors=[];let firstLease;
 const evidence=await(await context.request.get(base+'/build-evidence.json?verify='+expected)).json();assert.ok(evidence.baseCommit===expected&&evidence.modified===false,'Exact unmodified deployed source');
 const observe=page=>{page.on('pageerror',()=>errors.push('browser-pageerror'));page.on('response',async response=>{const request=response.request();if(request.url()!==base+'/api/account'||request.method()!=='POST')return;const body=request.postDataJSON();if(body?.step==='guest'&&body.allowStart===true&&!firstLease){const data=await response.json();if(data.remainingMs===240000)firstLease={seen:performance.now(),duration:data.remainingMs};}});};
 async function openPaused(){const page=await context.newPage();observe(page);await page.goto(base+'/game26/?expiry='+expected);await page.waitForFunction(()=>{const frame=document.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.dataset.nativeReady==='true'&&frame.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2';});const native=page.frameLocator('#gamesbank-owner-native:not([hidden])');await native.locator('#pause-ride').click();await native.locator('#ride-pause').waitFor({state:'visible'});return page;}
 const first=await openPaused();assert.ok(firstLease?.duration===240000,'Actual server-issued four-minute lease');
 const initialCookie=(await context.cookies(base)).find(cookie=>cookie.name==='__Host-adigungamesbank-trial');assert.ok(initialCookie?.httpOnly&&initialCookie.secure,'Actual secure sealed guest cookie');
 const second=await openPaused();const sharedCookie=(await context.cookies(base)).find(cookie=>cookie.name===initialCookie.name);assert.ok(sharedCookie?.value===initialCookie.value,'Second tab cannot replace/reset the sealed guest lease');
 for(const page of [first,second])assert.ok(await page.evaluate(()=>!document.querySelector('#studio').inert),'Both tabs have real pre-expiry native access');
 const remaining=firstLease.seen+firstLease.duration+1200-performance.now();
 console.log(JSON.stringify({stage:'actual-expiry-wait',source:expected,initialLeaseMs:firstLease.duration,remainingWallWaitMs:Math.round(Math.max(0,remaining)),tabs:2,clock:'real wall/monotonic clocks unchanged',native:'both actual City realms paused through native controls'}));
 if(remaining>0)await delay(remaining);
 const elapsed=Math.round(performance.now()-firstLease.seen);assert.ok(elapsed>=240000,'Genuine wall-time trial elapsed');
 for(const page of [first,second]){await page.waitForFunction(()=>document.querySelector('#studio').inert&&!document.querySelector('#gamesbank-owner-native:not([hidden])'));assert.ok(await page.locator('dialog.product-account').evaluate(el=>el.open),'Expiry account dialog reachable');assert.ok(await page.getByRole('button',{name:'Close',exact:true}).isVisible(),'Expiry dialog remains closeable');}
 await first.reload();await first.waitForFunction(()=>document.querySelector('#studio').inert&&document.querySelector('dialog.product-account')?.open);
 const response=await context.request.post(base+'/api/account',{headers:{Origin:base,'Content-Type':'application/json'},data:{step:'guest',allowStart:true}}),state=await response.json();assert.ok(response.ok()&&state.step==='guest'&&state.remainingMs===0&&state.trialAvailable===false,'Expired lease cannot start a second trial');
 const finalCookie=(await context.cookies(base)).find(cookie=>cookie.name===initialCookie.name);assert.ok(finalCookie?.value===initialCookie.value,'Reload and denied start retain original sealed guest lease');assert.ok(errors.length===0,'No browser page errors');
 await first.screenshot({path:output+'live-expiry-'+expected+'.png'});
 const report={status:'PASS',source:expected,url:base,transport:'Actual canonical HTTPS; no HTTP/provider fixtures',clock:'Real unmodified wall/monotonic clocks; no frame controller or clock mocks',initialLeaseMs:firstLease.duration,observedWallElapsedMs:elapsed,tabs:2,checks:['actual City WebGL2 realms paused with native controls','second tab retained original sealed guest cookie','both native surfaces concealed/inert after genuine four-minute expiry','reachable closeable expiry dialog','reload remains locked','server denies a new guest trial after expiry','sealed guest cookie remains unchanged'],limitation:'Guest expiry only; not verified-account logout/expiry, hosted private ownership or native cloud reopen'};
 writeFileSync(output+'live-guest-expiry-'+expected+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}

}
main().catch(error=>{const location=error?.stack?.match(/verify-live-guest-expiry\.mjs:\d+:\d+/)?.[0]??'setup';console.error('FAIL live guest expiry at '+location+'; raw cookies/request details withheld');process.exitCode=1;});
