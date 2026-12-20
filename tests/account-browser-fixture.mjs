// Controlled provider transport only. Real Worker crypto/RPC checks live in separate tests.
import path from 'node:path';
import {readFileSync,existsSync,statSync} from 'node:fs';
export const accountOwnerA='11111111-1111-4111-8111-111111111111',accountOwnerB='22222222-2222-4222-8222-222222222222';
export async function accountBrowserFixture(context,{site='dist',origin='http://127.0.0.1:4198',initialOwner=null}={}){
 site=path.resolve(site);const sessions=new Map(),challenges=new Map();
 const state={issued:0,expired:false,guestReads:0,statusReads:0,unavailable:false,offlineLogout:false,beginCount:0,verifyCount:0,nextOwner:null,holdLogout:null,holdVerify:null,holdVerifyOwner:null,sessions,challenges};
 const initial=initialOwner?{generation:crypto.randomUUID(),notice:crypto.randomUUID(),owner:initialOwner,coordination:crypto.randomUUID(),active:true}:null;
 if(initial){sessions.set(initial.generation,initial);await context.addCookies([{name:'__Host-adigungamesbank-session-'+initial.generation,value:'fixture',url:origin+'/',secure:true,httpOnly:true,sameSite:'Lax',expires:Math.floor(Date.now()/1000)+3600},{name:'__Host-adigungamesbank-coordination',value:initial.coordination,url:origin+'/',secure:true,sameSite:'Lax',expires:Math.floor(Date.now()/1000)+3600}]);}
 const cookie=(name,value,age=3600)=>name+'='+value+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax';
 await context.route(origin+'/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(url.pathname==='/api/account'){
   const body=request.postDataJSON(),cookieHeader=(await request.allHeaders()).cookie||'';
   const has=name=>cookieHeader.split(';').some(value=>value.trim().startsWith(name+'='));
   if(state.unavailable)return route.fulfill({status:503,json:{error:'account-unavailable'}});
   if(body.step==='sign-out'||body.step==='retire-session'){
    if(state.offlineLogout)return route.abort('internetdisconnected');
    const record=sessions.get(body.generation);if(state.holdLogout)await state.holdLogout;
    if(record)record.active=false;
    return route.fulfill({headers:{'Set-Cookie':cookie('__Host-adigungamesbank-session-'+body.generation,'',0)},json:{step:'signed-out',generation:body.generation,revocationConfirmed:true}});
   }
   if(body.step==='begin'){
    state.beginCount++;challenges.set(body.intent,{mode:body.mode,owner:state.nextOwner||(body.email?.startsWith('b@')?accountOwnerB:accountOwnerA)});
    return route.fulfill({headers:{'Set-Cookie':cookie('__Host-adigungamesbank-account-'+body.intent,'fixture',600)},json:{step:'verify',intent:body.intent}});
   }
   if(body.step==='cancel'){challenges.delete(body.intent);return route.fulfill({headers:{'Set-Cookie':cookie('__Host-adigungamesbank-account-'+body.intent,'',0)},json:{step:'cancelled'}});}
   if(body.step==='verify'){
    state.verifyCount++;const challenge=challenges.get(body.intent);
    if(!challenge||body.code!=='123456')return route.fulfill({status:401,json:{error:'invalid-or-expired-email-code'}});
    if(state.holdVerify&&challenge.owner===state.holdVerifyOwner)await state.holdVerify;
    if(request.failure())return; // Explicitly canceled browser transport cannot receive this response.
    challenges.delete(body.intent);
    if(challenge.mode!=='sign-in')return route.fulfill({json:{step:challenge.mode==='register'?'registered':'password-reset',intent:body.intent}});
    const record={owner:challenge.owner,generation:crypto.randomUUID(),notice:crypto.randomUUID(),active:true};sessions.set(record.generation,record);
    return route.fulfill({headers:{'Set-Cookie':cookie('__Host-adigungamesbank-session-'+record.generation,'fixture')},json:{step:'signed-in',userId:record.owner,accountGeneration:record.generation,noticeGeneration:record.notice,intent:body.intent,remainingMs:600000}});
   }
   if(body.step!=='status'&&body.step!=='guest')throw Error('Unexpected account fixture step');
   if(body.step==='status')state.statusReads++;else state.guestReads++;
   const record=sessions.get(body.generation);
   if(record?.active&&has('__Host-adigungamesbank-session-'+body.generation)&&!has('__Host-adigungamesbank-denied-'+body.generation))return route.fulfill({json:{step:'signed-in',userId:record.owner,accountGeneration:record.generation,noticeGeneration:record.notice,remainingMs:600000}});
   if(body.allowStart&&!state.issued&&!state.expired)state.issued++;
   const result={step:'guest',remainingMs:state.issued&&!state.expired?60000:0,trialAvailable:!state.issued&&!state.expired};
   const pending=challenges.get(body.intent);if(pending&&has('__Host-adigungamesbank-account-'+body.intent))result.pendingVerification={mode:pending.mode,intent:body.intent,remainingMs:600000};
   return route.fulfill({json:result});
  }
  let file=path.resolve(site,'.'+decodeURIComponent(url.pathname));if(file!==site&&!file.startsWith(site+path.sep))return route.abort();
  if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
  if(!existsSync(file))return route.fulfill({status:404,body:'Fixture source not found'});
  const type={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream';
  return route.fulfill({contentType:type,body:readFileSync(file)});
 });
 async function seed(page){if(!initial)return;await page.addInitScript(record=>{if(window!==top||sessionStorage.getItem('synthetic-existing-account'))return;sessionStorage.setItem('synthetic-existing-account','1');sessionStorage.setItem('adigungamesbank.account-selector.v1',JSON.stringify({version:1,generation:record.generation,coordination:record.coordination}));},initial);}
 return{state,initial,seed,origin};
}
