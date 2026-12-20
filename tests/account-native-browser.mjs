import assert from 'node:assert/strict';
const {chromium}=await import(process.env.GAMESBANK_PLAYWRIGHT_MODULE||'playwright');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const browser=await chromium.launch({executablePath:process.env.GAMESBANK_TEST_CHROMIUM,headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox']});
const context=await browser.newContext();const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
let owner=A,nextOwner=B;
await context.route('**/api/account',async route=>{
 const body=route.request().postDataJSON();
 if(body.step==='sign-out'){owner=null;return route.fulfill({json:{step:'signed-out',revocationConfirmed:true}});}
 if(body.step==='begin')return route.fulfill({json:{step:'verify'}});
 if(body.step==='verify'){owner=nextOwner;return route.fulfill({json:{step:'signed-in',userId:owner,remainingMs:600000}});}
 return route.fulfill({json:owner?{step:'signed-in',userId:owner,remainingMs:600000}:{step:'guest',remainingMs:0,trialAvailable:false}});
});
await context.addInitScript(({A})=>{
 if(window!==top||sessionStorage.getItem('synthetic-seed'))return;
 sessionStorage.setItem('synthetic-seed','1');
 localStorage.setItem('adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:9,unlocked:10}));
 localStorage.setItem('adigungamesbank.private.v1.user:'+A+'.adigun.campaign.v1.tactics-grid',JSON.stringify({version:1,completed:3,unlocked:4}));
},{A});
const native=()=>page.frameLocator('#gamesbank-owner-native:not([hidden])');
async function ready(expected){await native().locator('#start').waitFor({timeout:30000});await native().locator('#start').click();await page.waitForFunction(value=>{const frame=document.querySelector('#gamesbank-owner-native:not([hidden])');return frame?.contentDocument?.querySelector('#campaign-status')?.textContent.includes(value);},expected);}
async function logout(){await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await page.waitForFunction(()=>![...document.querySelectorAll('#gamesbank-owner-native')].some(frame=>!frame.hidden));}
async function login(id){nextOwner=id;await page.locator('input[name=email]').fill(id===A?'a@example.test':'b@example.test');await page.locator('input[name=password]').fill('Synthetic fixture password 123');await page.getByRole('button',{name:'Send email code',exact:true}).click();await page.locator('input[name=code]').fill('123456');await page.getByRole('button',{name:'Verify email code',exact:true}).click();}
try{
 await page.goto(new URL('/game15/',process.env.GAMESBANK_TEST_URL||'http://127.0.0.1:4198/').href);
 await ready('3 missions cleared');const oldA=page.frames().find(frame=>frame!==page.mainFrame());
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
 assert.deepEqual(errors,[]);console.log('PASS actual original Tactics native boot, real account controls A/B/A, owner campaign/native bytes, concealed prior realm, stale handle and unknown legacy quarantine (synthetic transport only)');
}finally{await browser.close();}
