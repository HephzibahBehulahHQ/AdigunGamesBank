// Actual City/UI + real disposable provider sessions/Worker/Supabase. Browser
// transport is intercepted in-process; this is never deployed privacy proof.
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
import {accountBrowserFixture} from '../account-browser-fixture.mjs';
export async function exercisePrivateNativeBrowser({A,B,origin,repo,check,accountWorker,signin}){
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
 let routeFailures=0,realAccountCalls=0,realNativeCalls=0;
 const errors=[],contexts=[],originalUid=A.userId;
 async function actor(client,{studio=false}={}){
  const context=await browser.newContext({viewport:{width:640,height:480}});contexts.push(context);
  const coordination=crypto.randomUUID();
  await context.addCookies([...client.jar].map(([name,value])=>({name,value,url:origin+'/',secure:true,httpOnly:true,sameSite:'Lax'})).concat([{name:'__Host-adigungamesbank-coordination',value:coordination,url:origin+'/',secure:true,httpOnly:false,sameSite:'Lax'}]));
  await accountBrowserFixture(context,{site:repo+'test-results/account-fixture-site',origin});
  // Registered last: every account/native request goes to the actual Worker,
  // never the controlled provider branch in the shared static fixture helper.
  await context.route(origin+'/api/**',async route=>{
   try{
    const request=route.request(),pathname=new URL(request.url()).pathname;
    if(!['/api/account','/api/native-progress'].includes(pathname))return route.abort();
    const incoming=new Request(request.url(),{method:request.method(),headers:await request.allHeaders(),body:request.postDataBuffer()});
    if(pathname==='/api/account')realAccountCalls++;else realNativeCalls++;
    const response=await(pathname==='/api/account'?accountWorker:client.handler).fetch(incoming,client.env);
    // Mirror only genuine response cookie semantics. No proof/token is minted
    // by this browser transport; all sealed values originate in the Worker.
    for(const raw of response.headers.getSetCookie()){
     const parts=raw.split(';'),index=parts[0].indexOf('='),name=parts[0].slice(0,index),value=parts[0].slice(index+1),age=raw.match(/(?:^|;)\s*Max-Age=(-?\d+)/i);
     await context.addCookies([{name,value,url:origin+'/',secure:/;\s*Secure(?:;|$)/i.test(raw),httpOnly:/;\s*HttpOnly(?:;|$)/i.test(raw),sameSite:raw.match(/;\s*SameSite=Strict(?:;|$)/i)?'Strict':raw.match(/;\s*SameSite=None(?:;|$)/i)?'None':'Lax',...(age?{expires:Number(age[1])<=0?1:Math.floor(Date.now()/1000)+Number(age[1])}:{})}]);
    }
    const headers=Object.fromEntries([...response.headers].filter(([name])=>name!=='set-cookie'));
    await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
   }catch{routeFailures++;await route.abort().catch(()=>{});}
  });
  const modules=new Set(['private-progress-install.mjs','private-city-progress-ui.mjs','private-city-progress-ui.css','city-progress-i18n.mjs','city-progress-client.mjs','city-browser-progress-client.mjs','city-device-progress.mjs','city-native-operation.mjs','city-progress-recovery.mjs']);
  await context.route(origin+'/__private/**',route=>{const name=new URL(route.request().url()).pathname.split('/').pop();if(!modules.has(name))return route.abort();return route.fulfill({contentType:name.endsWith('.css')?'text/css':'text/javascript',body:readFileSync(repo+'cloudflare/'+name)});});
  if(studio)await context.route(origin+'/**',route=>{const request=route.request(),url=new URL(request.url());if(!request.isNavigationRequest()||url.pathname.startsWith('/api/'))return route.fallback();const site=path.resolve(repo+'test-results/account-fixture-site');let file=path.resolve(site,'.'+url.pathname);if(file!==site&&!file.startsWith(site+path.sep))return route.abort();if(url.pathname.endsWith('/'))file=path.join(file,'index.html');if(!file.endsWith('.html')||!existsSync(file))return route.fallback();const boot='<script type="module">import {installCityPrivateProgress} from "/__private/private-progress-install.mjs";globalThis.previewProgress=installCityPrivateProgress({enabled:true,scope:"adigungamesbank_preview",browserPolicy:{maxSlots:2,maxReceipts:8,maxBytes:1048576}});</script>';return route.fulfill({contentType:'text/html',body:readFileSync(file,'utf8').replace(/<head([^>]*)>/i,match=>match+boot)});});
  await context.addInitScript(({generation,userId,coordination,studio})=>{
   if(!studio){globalThis.GamesBankPrivateProgressHost={install:host=>{globalThis.nativeHost=host;}};
   globalThis.GamesBankPrivateAccountUI={install:host=>{globalThis.accountHost=host;}};}
   if(window!==top)return;
   sessionStorage.setItem('adigungamesbank.account-selector.v1',JSON.stringify({version:1,generation,coordination}));
   localStorage.setItem('adigungamesbank.private.v1.user:'+userId+'.adigun-city-active-run',JSON.stringify({contract:0,stop:1,x:-66,z:31,yaw:0,seconds:10}));
  },{generation:client.generation,userId:client.userId,coordination,studio});
  const page=await context.newPage();page.on('pageerror',()=>errors.push(true));await page.goto(origin+(studio?'/#studio?game=game26':'/game26/'));
  const ready=()=>page.waitForFunction(studio=>{const host=studio?document.querySelector('#arena-game')?.contentDocument:document,frame=host?.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.dataset.nativeReady==='true'&&frame.contentDocument?.querySelector('#district')?.dataset.renderer==='WebGL2'&&(!studio||!!previewProgress.native());},studio);await ready();
  if(!studio)await page.evaluate(async()=>{
   const {createCityNativeReopener}=await import('/game26/native-reopen.js'),{createCityProjectBinding}=await import('/shared/city-project-binding.js'),{createCityBrowserSlots}=await import('/shared/city-browser-slots.js'),{createCityProgressClient}=await import('/__private/city-progress-client.mjs'),{createCityBrowserProgressClient}=await import('/__private/city-browser-progress-client.mjs'),{createCityDeviceProgress}=await import('/__private/city-device-progress.mjs'),{createCityProgressRecovery}=await import('/__private/city-progress-recovery.mjs'),{mountPrivateCityProgressUI}=await import('/__private/private-city-progress-ui.mjs');
   const reopener=createCityNativeReopener(nativeHost),controller={...nativeHost,reopen:reopener.reopen,cancel:reopener.cancel},identity=()=>nativeHost.authority(),native=()=>controller,binding=createCityProjectBinding({authority:identity}),recovery=createCityProgressRecovery({identity});
   const client=createCityProgressClient({identity,native,binding,onUnauthorized:accountHost.onUnauthorized}),slots=createCityBrowserSlots({identity,store:()=>nativeHost.browserStore(),policy:{maxSlots:2,maxReceipts:4,maxBytes:1024*1024}}),browserClient=createCityBrowserProgressClient({identity,native,slots,binding}),device=createCityDeviceProgress({identity,native});
   const css=document.createElement('link');css.rel='stylesheet';css.href='/__private/private-city-progress-ui.css';document.head.append(css);
   globalThis.privateNativeBinding=binding;
   globalThis.privateNativeUI=mountPrivateCityProgressUI({enabled:true,trigger:accountHost.trigger,client,browserClient,device,binding,recovery,identity,native,subscribeInvalidation:nativeHost.subscribeInvalidation,prepareOpen:accountHost.prepareOpen,signOut:accountHost.signOut});
  });
  const open=async()=>{await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByText(client.email,{exact:true}).waitFor();};
  return{context,page,ready,open};
 }
 try{
  const a=await actor(A),b=await actor(B);await a.open();await b.open();
  check(await a.page.getByText(A.email,{exact:true}).isVisible(),'Browser actual verified A profile');check(await b.page.getByText(B.email,{exact:true}).isVisible(),'Browser actual verified B profile');
  const captured=await a.page.evaluate(()=>nativeHost.captureCurrent());
  await a.page.getByRole('textbox',{name:'Name this save',exact:true}).fill('Real native cloud A');await a.page.getByRole('button',{name:'Save current progress',exact:true}).click();await a.page.getByText('Saved in private cloud.',{exact:true}).waitFor();
  const selected=await a.page.evaluate(()=>privateNativeBinding.current());check(selected?.destination==='cloud'&&selected.revision===1,'Browser durable actual cloud receipt');
  await b.page.getByRole('button',{name:'Refresh',exact:true}).click();await b.page.getByText('No City saves here yet.',{exact:true}).waitFor();check(await b.page.getByText('Real native cloud A',{exact:true}).count()===0,'Browser B list has no A metadata');
  const denied=await b.page.evaluate(async id=>{const result=await fetch('/api/native-progress',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({generation:nativeHost.authority().accountGeneration,operation:'slot-read',id})});return result.status;},selected.id);check(denied===404,'Browser B real direct ID denial');
  await a.page.getByRole('button',{name:'Rename',exact:true}).click();await a.page.getByRole('textbox',{name:'Name this save',exact:true}).fill('Real native renamed A');await a.page.getByRole('button',{name:'Rename save',exact:true}).click();await a.page.getByText('Real native renamed A',{exact:true}).waitFor();
  const old=await a.page.locator('#gamesbank-owner-native').elementHandle();await a.page.getByRole('button',{name:'Open',exact:true}).click();await a.page.waitForFunction(()=>!document.querySelector('.city-progress').open);await a.ready();
  check(await old.evaluate(frame=>frame.contentWindow.GamesBankPrivateStore.isCurrent())===false,'Browser real cloud reopen retires old native handle');
  const restored=await a.page.evaluate(()=>nativeHost.captureCurrent());check(JSON.stringify(restored)===JSON.stringify(captured),'Browser real DB roundtrip preserves exact City native strings');
  await a.open();check(await a.page.getByRole('textbox',{name:'Name this save',exact:true}).inputValue()==='Real native renamed A','Browser real selected cloud slot restored');
  const loggedOut=a.page.waitForResponse(response=>new URL(response.url()).pathname==='/api/account'&&response.request().postDataJSON()?.step==='sign-out');await a.page.getByRole('button',{name:'Sign out',exact:true}).click();const revoked=await(await loggedOut).json();check(revoked.revocationConfirmed===true,'Browser real product logout confirmed');
  check(await a.page.locator('input[name=displayName]').inputValue()==='','Browser logout clears private name');check(await a.page.locator('.city-progress').textContent().then(value=>!value.includes(A.email)),'Browser logout clears private email');
  await signin();check(A.userId===originalUid,'Browser fresh signin returns same provider UID');const returned=await actor(A);await returned.open();await returned.page.getByText('Real native renamed A',{exact:true}).waitFor();check((await returned.page.evaluate(()=>nativeHost.authority())).userId===originalUid,'Browser verified return preserves stable actual provider UID');
  await returned.page.getByRole('button',{name:'Open',exact:true}).click();await returned.page.waitForFunction(()=>!document.querySelector('.city-progress').open);await returned.ready();check(JSON.stringify(await returned.page.evaluate(()=>nativeHost.captureCurrent()))===JSON.stringify(captured),'Browser fresh real session reopens prior native cloud slot');
  // Preserve every direct-City assertion above; separately exercise the dormant
  // original catalogue/Studio/Arena composition against this same REAL backend.
  await a.context.close();await b.context.close();await returned.context.close();
  const studioA=await actor(A,{studio:true}),studioB=await actor(B,{studio:true});await studioA.open();await studioB.open();
  check(await studioA.page.getByText(A.email,{exact:true}).isVisible()&&await studioB.page.getByText(B.email,{exact:true}).isVisible(),'Studio genuine A/B provider profile');
  const studioCapture=await studioA.page.evaluate(()=>previewProgress.native().captureCurrent());
  await studioA.page.getByRole('textbox',{name:'Name this save',exact:true}).fill('Real Studio cloud A');await studioA.page.getByRole('button',{name:'Save current progress',exact:true}).click();await studioA.page.getByText('Saved in private cloud.',{exact:true}).waitFor();
  const studioList=()=>studioA.page.evaluate(async()=>{const result=await fetch('/api/native-progress',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({generation:GamesBankOwnership.authority().accountGeneration,operation:'slot-list'})});if(!result.ok)throw Error('Studio list unavailable');return(await result.json()).slots;});
  const studioSlot=(await studioList()).find(slot=>slot.name==='Real Studio cloud A');check(!!studioSlot&&studioSlot.revision===1,'Studio actual cloud acknowledged revision1');
  await studioB.page.getByRole('button',{name:'Refresh',exact:true}).click();await studioB.page.getByText('No City saves here yet.',{exact:true}).waitFor();check(await studioB.page.getByText('Real Studio cloud A',{exact:true}).count()===0,'Studio B cannot list A native metadata');
  const studioDeny=await studioB.page.evaluate(async id=>(await fetch('/api/native-progress',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({generation:GamesBankOwnership.authority().accountGeneration,operation:'slot-read',id})})).status,studioSlot.id);check(studioDeny===404,'Studio B actual direct-ID denial');
  const studioRow=()=>studioA.page.locator('.city-progress li').filter({has:studioA.page.getByText('Real Studio cloud A',{exact:true})});await studioRow().getByRole('button',{name:'Rename',exact:true}).click();await studioA.page.getByRole('textbox',{name:'Name this save',exact:true}).fill('Real Studio renamed A');await studioA.page.getByRole('button',{name:'Rename save',exact:true}).click();await studioA.page.getByText('Real Studio renamed A',{exact:true}).waitFor();
  const oldStudioLeaf=await studioA.page.locator('#arena-game').evaluate(frame=>{const leaf=frame.contentDocument.querySelector('#gamesbank-owner-native');globalThis.retiredStudioStore=leaf.contentWindow.GamesBankPrivateStore;return leaf.dataset.nativeReady;});check(oldStudioLeaf==='true','Studio original native frame was ready');
  await studioA.page.locator('.city-progress li').filter({has:studioA.page.getByText('Real Studio renamed A',{exact:true})}).getByRole('button',{name:'Open',exact:true}).click();await studioA.page.waitForFunction(()=>!document.querySelector('.city-progress').open);await studioA.ready();
  check(await studioA.page.evaluate(()=>retiredStudioStore.isCurrent())===false,'Studio real cloud atomic reopen retires prior native handle');check(JSON.stringify(await studioA.page.evaluate(()=>previewProgress.native().captureCurrent()))===JSON.stringify(studioCapture),'Studio real cloud preserves original native bytes');
  await studioA.open();check(await studioA.page.getByRole('textbox',{name:'Name this save',exact:true}).inputValue()==='Real Studio renamed A','Studio selected cloud slot restored after canonical check');await studioA.page.getByRole('button',{name:'Save current progress',exact:true}).click();await studioA.page.getByText('Saved in private cloud.',{exact:true}).waitFor();const studioUpdated=(await studioList()).filter(slot=>slot.id===studioSlot.id);check(studioUpdated.length===1&&studioUpdated[0].revision===3,'Studio cloud Save updates same native slot to revision3');
  check(routeFailures===0&&realAccountCalls>0&&realNativeCalls>0&&errors.length===0,'Browser actual Worker transport and native errors');
  return{status:'PASS',native:'original City WebGL2/capture/staged reopen',backend:'real disposable provider/Worker/Supabase',transport:'in-process browser route; not deployed',twoActualProviderUsers:true,cloudNativeSaveRenameReopen:true,logoutAndFreshSigninReturn:true,studioArenaCloudRoundtrip:true,studioTwoProviderUsers:true};
 }finally{for(const context of contexts)await context.close();await browser.close();}
}
