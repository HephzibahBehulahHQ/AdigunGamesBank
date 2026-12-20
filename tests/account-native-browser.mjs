import assert from 'node:assert/strict';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
const context=await browser.newContext();const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
const {accountBrowserFixture}=await import('./account-browser-fixture.mjs');
const fixture=await accountBrowserFixture(context,{site:process.env.GAMESBANK_ACCOUNT_SITE||'dist',origin:process.env.GAMESBANK_TEST_URL?.replace(/\/$/,'')||'https://gamesbank.fixture.test',initialOwner:A});
await fixture.seed(page);
fixture.state.expired=true; // Existing-account fixture has already consumed its browser guest trial.
await context.addInitScript(({A})=>{
 if(window!==top||sessionStorage.getItem('synthetic-seed'))return;
 sessionStorage.setItem('synthetic-seed','1');
 localStorage.setItem('adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:9,unlocked:10}));
 localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:3,unlocked:4}));
},{A});
const native=()=>page.frameLocator('#gamesbank-owner-native:not([hidden])');
async function ready(expected){await native().locator('#start').waitFor({timeout:30000});await native().locator('#start').click();await page.waitForFunction(value=>{const frame=document.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.contentDocument?.querySelector('#campaign-status')?.textContent.includes(value);},expected);}
async function logout(){await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.waitForFunction(()=>![...document.querySelectorAll('#gamesbank-owner-native')].some(frame=>!frame.hidden));}
async function login(id){fixture.state.nextOwner=id;await page.locator('input[name=email]').fill(id===A?'a@example.test':'b@example.test');await page.locator('input[name=password]').fill('Synthetic fixture password 123');await page.getByRole('button',{name:'Send email code',exact:true}).click();await page.locator('input[name=code]').fill('123456');await page.getByRole('button',{name:'Verify email code',exact:true}).click();}
try{
 await page.goto(new URL('/game15/',fixture.origin).href);
 await ready('3 missions cleared');const oldA=page.frames().find(frame=>frame!==page.mainFrame());
 await oldA.evaluate(()=>{window.__fixtureContinuity='native mission continuity';});
 const foregroundCheck=page.waitForResponse(response=>response.url().endsWith('/api/account')&&response.request().postDataJSON()?.step==='status');
 await page.evaluate(()=>dispatchEvent(new Event('focus')));await foregroundCheck;
 await page.waitForFunction(()=>window.GamesBankOwnership.state().step==='signed-in');
 const stillActive=await (await page.locator('#gamesbank-owner-native').elementHandle()).contentFrame();assert.equal(stillActive,oldA);assert.equal(await stillActive.evaluate(()=>window.__fixtureContinuity),'native mission continuity');
 await oldA.evaluate(()=>{window.__fixtureOriginalStorage=window.GamesBankPrivateStore;window.GamesBankPrivateStore.setItem('fixture-native-save','A native bytes');});
 await page.evaluate(()=>{window.__fixtureSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.endsWith('.fixture-unsaved'))throw new DOMException('Synthetic quota fixture','QuotaExceededError');return window.__fixtureSet.call(this,key,value);};});
 assert.equal(await oldA.evaluate(()=>{try{window.GamesBankPrivateStore.setItem('fixture-unsaved','A unsaved native bytes');return false;}catch{return true;}}),true);

 await logout();await login(B);await ready('0 missions cleared');
 assert.equal(await native().locator('body').evaluate(()=>window.GamesBankPrivateStore.getItem('fixture-native-save')),null);
 assert.equal(await native().locator('body').evaluate(()=>window.GamesBankPrivateStore.getItem('fixture-unsaved')),null);
 assert.equal(await oldA.evaluate(()=>window.__fixtureOriginalStorage.getItem('fixture-native-save')),null);
 assert.equal(await oldA.evaluate(()=>{try{window.__fixtureOriginalStorage.setItem('fixture-native-save','late A');return false;}catch{return true;}}),true);
 await page.evaluate(()=>{Storage.prototype.setItem=window.__fixtureSet;});
 await logout();await login(A);await ready('3 missions cleared');
 assert.equal(await native().locator('body').evaluate(()=>window.GamesBankPrivateStore.getItem('fixture-native-save')),'A native bytes');
 assert.equal(await native().locator('body').evaluate(()=>window.GamesBankPrivateStore.getItem('fixture-unsaved')),'A unsaved native bytes');
 assert.equal(await oldA.evaluate(()=>{try{window.__fixtureOriginalStorage.setItem('fixture-native-save','revived A');return false;}catch{return true;}}),true);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('adigun.campaign.v1.tactics-grid')).completed),9);
 await logout();
 await page.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await page.locator('#studio').evaluate(el=>el.inert&&getComputedStyle(el).visibility==='hidden'),true);
 await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Show password',exact:true}).click();assert.equal(await page.locator('input[name=password]').getAttribute('type'),'text');await page.getByRole('button',{name:'Hide password',exact:true}).click();assert.equal(await page.locator('input[name=password]').getAttribute('type'),'password');
 await page.keyboard.press('Escape');assert.equal(await page.locator('dialog.product-account').evaluate(el=>el.open),false);assert.equal(await page.locator('#studio').evaluate(el=>el.inert),true);await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.setViewportSize({width:320,height:568});
 for(const [locale,send] of [['en','Send email code'],['de','E-Mail-Code senden'],['yo','Fi kóòdù ímeèlì ránṣẹ́'],['pcm','Send email code']]){
  await page.evaluate(locale=>{localStorage.setItem('adigun.interface-language',locale);document.documentElement.lang=locale;document.documentElement.dataset.theme='light';localStorage.setItem('adigun.theme','light');document.dispatchEvent(new Event('change'));},locale);
  await page.getByRole('button',{name:send,exact:true}).waitFor();
  const bounds=await page.locator('dialog.product-account').boundingBox();assert.ok(bounds.width<=320&&bounds.x>=0);
  assert.ok((await page.locator('input[name=email]').boundingBox()).height>=44);
  assert.equal(await page.locator('dialog.product-account').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(245, 248, 255)');
  await page.locator('input[name=email]').focus();await page.keyboard.press('Tab');assert.equal(await page.locator('input[name=password]').evaluate(el=>document.activeElement===el),true);
 }
 await page.evaluate(()=>{localStorage.setItem('adigun.interface-language','en');document.documentElement.lang='en';document.dispatchEvent(new Event('change'));});
 await login(A);await ready('3 missions cleared');await page.evaluate(()=>{localStorage.setItem('adigun.interface-language','pcm');});await page.goto(new URL('/#studio?game=game12',fixture.origin).href);
 const nested=page.frameLocator('#arena-game').frameLocator('#gamesbank-owner-native');await nested.locator('canvas').waitFor({timeout:30000});
 await page.waitForFunction(()=>{const outer=document.querySelector('#arena-game')?.contentDocument;const child=outer?.querySelector('#gamesbank-owner-native')?.contentDocument;return child?.documentElement.dataset.hbTheme==='light'&&child.documentElement.lang==='pcm';});
 assert.ok(await nested.locator('body').evaluate(()=>window.HBGameLevels?.current===1));
 assert.deepEqual(errors,[]);console.log('PASS actual native A/B/A, quota recovery, stale handles, legacy quarantine, four-locale 320px/light account keyboard controls and original classic game boot through root Studio (synthetic transport only)');
}finally{await browser.close();}
