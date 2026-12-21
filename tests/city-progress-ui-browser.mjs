// UI-only controlled client/native/account fixture. No real provider/cloud or
// native engine acceptance claim; those live in separately labelled tests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityProgressDictionary} from '../cloudflare/city-progress-i18n.mjs';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--no-sandbox']});
const origin='https://gamesbank-ui.fixture.test';
try{
 for(const [locale,width,height]of [['en',320,568],['de',320,568],['fr',320,568],['yo',320,568],['de',568,320]]){
  const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  const files={'/private-city-progress-ui.mjs':'cloudflare/private-city-progress-ui.mjs','/city-progress-i18n.mjs':'cloudflare/city-progress-i18n.mjs','/private-city-progress-ui.css':'cloudflare/private-city-progress-ui.css'};
  await context.route(origin+'/**',route=>{const file=files[new URL(route.request().url()).pathname];return file?route.fulfill({contentType:file.endsWith('.css')?'text/css':'text/javascript',body:readFileSync(file)}):route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="'+locale+'"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/private-city-progress-ui.css"></head><body style="margin:0;font:16px sans-serif"><button id="account">Account</button></body></html>'});});
  await page.goto(origin);
  await page.evaluate(async()=>{
   const {mountPrivateCityProgressUI}=await import('/private-city-progress-ui.mjs');
   mountPrivateCityProgressUI({});if(document.querySelector('dialog'))throw Error('Default-off UI created a dialog');
   globalThis.currentOwner={step:'signed-in',userId:'fixture-A',remainingMs:60000};let profile={displayName:'Ada',revision:1,verifiedProductEmail:'owner@example.test'};
   globalThis.saveRequests=[];const client={prepareSave:(name,options)=>{saveRequests.push({name,options});return{perform:async()=>({id:'created-slot',revision:saveRequests.length,durable:true})};},profile:async()=>profile,list:async()=>({slots:[{id:'fixture-slot',name:'Depot checkpoint',gameId:'game26',codecId:'adigun-city-native-v1',revision:1},{id:'future',name:'Preserved newer save',gameId:'game26',codecId:'future-codec',revision:1}]}),prepareProfile:name=>({perform:async()=>{profile={...profile,displayName:name,revision:profile.revision+1};return{id:null,revision:profile.revision,durable:true};}})};
   globalThis.ui=mountPrivateCityProgressUI({enabled:true,trigger:document.querySelector('#account'),identity:()=>currentOwner,client,native:()=>({pauseCurrent:()=>true,cancel(){}}),subscribeInvalidation:clear=>{globalThis.invalidateProfile=clear;return()=>{};},signOut:async()=>{currentOwner=null;invalidateProfile();}});
  });
  const t=cityProgressDictionary(locale);await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByText('owner@example.test',{exact:true}).waitFor();
  const box=await page.locator('dialog').boundingBox();assert.ok(box.width<=width-30&&box.height<=height-30);assert.ok(box.x>=0&&box.y>=0);assert.ok(await page.getByRole('button',{name:t.close,exact:true}).isVisible());
  assert.equal(await page.locator('dialog img,dialog video').count(),0);assert.equal(await page.getByRole('button',{name:t.open,exact:true}).last().isDisabled(),true,'Unsupported native saves remain unavailable');
  await page.getByRole('textbox',{name:t.name,exact:true}).fill('Àdùn');await page.getByRole('button',{name:t.profileSave,exact:true}).click();await page.getByText(t.profileSaved,{exact:true}).waitFor();
  await page.getByRole('textbox',{name:t.saveName,exact:true}).fill('Named City');await page.getByRole('button',{name:t.save,exact:true}).click();await page.getByText(t.saved,{exact:true}).waitFor();await page.getByRole('button',{name:t.save,exact:true}).click();await page.waitForFunction(()=>saveRequests.length===2);assert.deepEqual(await page.evaluate(()=>saveRequests.map(item=>item.options)),[{}, {id:'created-slot',expectedRevision:1}]);await page.getByRole('button',{name:t.new,exact:true}).click();await page.getByRole('textbox',{name:t.saveName,exact:true}).fill('Another City');await page.getByRole('button',{name:t.save,exact:true}).click();await page.waitForFunction(()=>saveRequests.length===3);assert.deepEqual(await page.evaluate(()=>saveRequests[2].options),{});
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog').evaluate(el=>el.open),false);assert.equal(await page.locator('#account').evaluate(el=>el===document.activeElement),true);
  await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByText('owner@example.test',{exact:true}).waitFor();await page.evaluate(()=>{currentOwner=null;invalidateProfile();});assert.equal(await page.locator('dialog').evaluate(el=>el.open),false);assert.equal(await page.locator('input[name=displayName]').inputValue(),'');assert.equal(await page.locator('dialog').textContent().then(text=>text.includes('owner@example.test')),false);assert.deepEqual(errors,[]);
  await context.close();
 }
 console.log('PASS dormant profile/City UI default-off, four locales,320px/landscape fit, reachable Close/Escape/focus return, unsupported save preservation and account invalidation (UI-only fixtures)');
}finally{await browser.close();}
