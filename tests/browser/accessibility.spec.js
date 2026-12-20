import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const catalog = JSON.parse(readFileSync(new URL('../../data/games.json', import.meta.url), 'utf8'));
const routes = ['/', ...catalog.games.filter(game => game.rendering.is3D).map(game => `/${game.path}`)];

// Automated checks are partial accessibility evidence, not a claim of complete
// screen-reader or physical touch-device conformance.
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
async function audit(page, testInfo) {
  const result = await new AxeBuilder({ page }).withTags(tags).analyze();
  await testInfo.attach('accessibility-scan', {
    body: JSON.stringify(result), contentType: 'application/json'
  });
  const issues = result.violations.map(({ id, impact, nodes }) => ({
    id, impact, targets: nodes.map(node => node.target)
  }));
  expect(issues).toEqual([]);
}

for (const route of routes) {
  test(`320px reflow, keyboard focus and automated accessibility: ${route}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    if(route==='/') {
      // A metadata-loaded, paused movie may retain a media request; actual app
      // readiness is meaningful here, rather than streaming network quiescence.
      await page.waitForFunction(()=>{const v=document.querySelector('.cinema-movie');return v?.readyState>=1&&v.videoWidth===1920&&v.videoHeight===1080;});
      await expect(page.locator('.game-card')).toHaveCount(catalog.games.length);
    } else await page.waitForLoadState('networkidle');
    const dimensions = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      viewport: document.documentElement.clientWidth
    }));
    expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
    await page.keyboard.press('Tab');
    const focus = await page.evaluate(() => {
      const element = document.activeElement;
      const rect = element.getBoundingClientRect();
      const outline = element.id === 'district'
        ? getComputedStyle(element.closest('#studio'), '::after').borderTopStyle
        : getComputedStyle(element).outlineStyle;
      return { tag: element.tagName, id: element.id, outline,
        top: rect.top, left: rect.left, right: rect.right };
    });
    if (route === '/game26/') expect(focus.id).toBe('district');
    else expect(focus.tag).toBe('A');
    expect(focus.outline).not.toBe('none');
    expect(focus.top).toBeGreaterThanOrEqual(0);
    expect(focus.left).toBeGreaterThanOrEqual(0);
    expect(focus.right).toBeLessThanOrEqual(320);
    await audit(page, testInfo);
    await page.screenshot({ path: `test-results/reflow-320-${route.replaceAll('/', '') || 'catalog'}.png`, fullPage: true });
  });
}

test('Adigun City playfield and help pass automated accessibility checks', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/game26/');
  await expect(page.locator('#district')).toHaveAttribute('data-renderer', 'WebGL2');
  await audit(page, testInfo);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await audit(page, testInfo);
  const controls = page.locator('#help details');
  await expect(controls).not.toHaveAttribute('open');
  await controls.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(controls).toHaveAttribute('open', '');
  await audit(page, testInfo);
});

test('catalog light theme passes automated contrast and control checks', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.locator('.cinema-dock [data-icon=settings]').click();
  await page.locator('#cinemaTheme').click();
  await expect(page.locator('#theme')).toHaveAttribute('aria-label', 'Switch to dark theme');
  await expect(page.locator('#theme')).toHaveAttribute('aria-pressed', 'true');
  await audit(page, testInfo);
});

test('AI campaign specifications and stage evidence remain accessible when expanded at 320px', async ({ page }, testInfo) => {
  await page.setViewportSize({width:320,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/game22/');
  await page.locator('#desk-open').click();
  await page.locator('#play-mode').selectOption('campaign');
  await page.locator('.stage-evidence summary').click();
  await page.locator('#campaign-panel details summary').click();
  await page.locator('#campaign-level').fill('10000'); await page.locator('#load-challenge').click();
  await expect(page.locator('#challenge-prompt')).toBeVisible();
  const width = await page.evaluate(() => [document.documentElement.scrollWidth,document.documentElement.clientWidth]);
  expect(width[0]).toBeLessThanOrEqual(width[1]+1);
  await audit(page,testInfo);
});

// UI-response fixtures exercise the real SDK's entry/lock/resume behavior.
// Real signed 240s cookie immutability and password+OTP policy are independently
// checked against the actual Worker in product-account-worker.test.mjs.
const accountRoot=fileURLToPath(new URL('../..',import.meta.url));
const accountSite=path.join(accountRoot,'test-results/account-fixture-site');
let accountSiteBuilt=false;
const fixtureOwner='11111111-1111-4111-8111-111111111111';
async function mountAccount(page) {
  // The actual compiled graph mounts before native entry code, as in production.
  await expect(page.locator('dialog.product-account')).toBeAttached();
}
async function activeNative(page,embedded=false){
  const host=embedded?page.frameLocator('#arena-game'):page;
  const handle=await host.locator('#gamesbank-owner-native:not([hidden])').elementHandle();
  if(!handle)throw Error('Authorized native realm unavailable');
  return await handle.contentFrame();
}
async function accountFixture(page) {
  if(!accountSiteBuilt){execFileSync(process.execPath,['scripts/build.mjs'],{cwd:accountRoot,env:{...process.env,GAMESBANK_ACCOUNT_PREVIEW:'true',GAMESBANK_BUILD_VARIANT:'account-fixture'},stdio:'pipe'});accountSiteBuilt=true;}
  await page.route('http://127.0.0.1:4180/**',async route=>{
    const pathname=decodeURIComponent(new URL(route.request().url()).pathname);
    if(pathname.startsWith('/api/'))return route.fallback();
    let file=path.resolve(accountSite,'.'+pathname);if(file!==accountSite&&!file.startsWith(accountSite+path.sep))return route.abort();
    if(existsSync(file)&&statSync(file).isDirectory())file=path.join(file,'index.html');
    if(!existsSync(file))return route.fallback();
    const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream';
    return route.fulfill({contentType:mime,body:readFileSync(file)});
  });
  const state={issued:0,expired:false,signedIn:false,guestReads:0,statusReads:0,unavailable:false};
  await page.route('**/api/account',async route=>{
    if(state.unavailable)return route.fulfill({status:503,json:{error:'account-unavailable'}});
    const request=route.request().postDataJSON();let result;
    if(request.step==='guest'||request.step==='status'){
      if(request.step==='guest')state.guestReads++;else state.statusReads++;
      if(request.allowStart&&!state.issued&&!state.expired)state.issued++;
      result=state.signedIn?{step:'signed-in',userId:fixtureOwner,remainingMs:28_800_000}:{step:'guest',remainingMs:state.issued&&!state.expired?60000:0,trialAvailable:!state.issued&&!state.expired};
    }else if(request.step==='begin')result={step:'verify'};
    else if(request.step==='verify'){state.signedIn=true;result={step:'signed-in',userId:fixtureOwner,remainingMs:28_800_000};}
    else if(request.step==='sign-out'){state.signedIn=false;result={step:'signed-out',revocationConfirmed:true};}
    else if(request.step==='cancel')result={step:'cancelled'};
    else throw Error('Unexpected account fixture request');
    return route.fulfill({json:result});
  });
  return state;
}

test('free landing starts no trial; guest draft stays quarantined and verified-owner native draft survives revalidation', async ({page}) => {
  await page.setViewportSize({width:640,height:480});
  const state=await accountFixture(page);await page.goto('/');await mountAccount(page);
  await expect(page.locator('dialog.product-account')).not.toBeVisible();expect(state.issued).toBe(0);
  await page.goto('/#studio?game=game3');await expect(page.locator('#studio')).toHaveJSProperty('inert',false);expect(state.issued).toBe(1);
  const guest=await activeNative(page,true);await expect(guest.locator('#circuit-view')).toHaveAttribute('data-renderer','WebGL2');
  await guest.locator('#link1').check();
  const reads=state.guestReads;await page.evaluate(async()=>{for(let i=0;i<4;i++)dispatchEvent(new Event('focus'));await new Promise(r=>requestAnimationFrame(r));});expect(state.guestReads).toBe(reads);
  state.expired=true;await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);await expect(page.locator('dialog.product-account')).toBeVisible();
  await page.locator('dialog input[name=email]').fill('demo@example.test');await page.locator('dialog input[name=password]').fill('Fixture-only-Password123');
  await page.getByRole('button',{name:'Send email code',exact:true}).click();await page.locator('dialog input[name=code]').fill('123456');
  await page.getByRole('button',{name:'Verify email code',exact:true}).click();await expect(page.locator('#studio')).toHaveJSProperty('inert',false);
  const native=await activeNative(page,true);await expect(native.locator('#circuit-view')).toHaveAttribute('data-renderer','WebGL2');
  // The new standard forbids silently adopting another continuity's guest work.
  await expect(native.locator('#link1')).not.toBeChecked();await expect(guest.locator('#link1')).toBeChecked();
  await native.locator('#link1').check();let reloads=0;
  page.on('request',request=>{if(request.isNavigationRequest()&&new URL(request.url()).pathname==='/game3/')reloads++;});
  state.unavailable=true;await page.evaluate(()=>dispatchEvent(new Event('focus')));
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);
  state.unavailable=false;await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',false);expect(await activeNative(page,true)).toBe(native);
  await expect(native.locator('#link1')).toBeChecked();expect(reloads).toBe(0);expect(state.issued).toBe(1);
  await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);await expect(native.locator('#link1')).toBeChecked();expect(reloads).toBe(0);expect(state.issued).toBe(1);
});

test('direct native game entry starts once and expired reload leaves account and landing navigation accessible', async ({page},testInfo) => {
  await page.setViewportSize({width:390,height:844});
  const state=await accountFixture(page);await page.goto('/game3/');await mountAccount(page);
  await expect(page.locator('#studio')).toHaveJSProperty('inert',false);expect(state.issued).toBe(1);
  state.expired=true;await page.reload();await mountAccount(page);
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);await expect(page.locator('dialog.product-account')).toBeVisible();
  expect(state.issued).toBe(1);await expect(page.locator('dialog [data-library]')).toBeVisible();
  await audit(page,testInfo);
  const publicScript=await page.request.get('/game3/app.js');expect(publicScript.ok()).toBe(true);
  await page.locator('dialog [data-library]').click();await mountAccount(page);
  await expect(page.locator('#overview')).toBeVisible();await expect(page.locator('dialog.product-account')).not.toBeVisible();expect(state.issued).toBe(1);
});

test('expired native lease prevents a gamepad from starting Last Signal behind account entry', async ({page}) => {
  const state=await accountFixture(page);
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{let root=window;while(root.parent!==root)root=root.parent;const held=!!root.__fixtureGamepad;return held?[{buttons:Array.from({length:10},(_,i)=>({pressed:i===9,value:i===9?1:0,touched:i===9})),axes:[0,0]}]:[];}});
  });
  await page.goto('/game21/');await mountAccount(page);await expect(page.locator('#studio')).toHaveJSProperty('inert',false);
  const guest=await activeNative(page);await expect(guest.locator('#start')).toBeVisible();await expect(guest.locator('#pause')).toBeDisabled();
  state.expired=true;await page.evaluate(()=>{window.__fixtureGamepad=true;const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);await expect(page.locator('dialog.product-account')).toBeVisible();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await expect(guest.locator('#start')).toHaveJSProperty('hidden',false);await expect(guest.locator('#pause')).toBeDisabled();
  state.signedIn=true;await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',false);const native=await activeNative(page);
  await expect(native.locator('#start')).toBeHidden();await expect(native.locator('#pause')).toHaveAttribute('aria-label','Pause');
  state.signedIn=false;await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);await expect(native.locator('#pause')).toHaveAttribute('aria-label','Resume');
  await page.keyboard.press('Escape');await expect(native.locator('#pause')).toHaveAttribute('aria-label','Resume');await expect(page.locator('dialog.product-account')).toBeVisible();
});

test('account expiry pauses the actual Fuse Box trial through its native trial control', async ({page}) => {
  const state = await accountFixture(page);
  await page.goto('/game8/'); await mountAccount(page);
  await expect(page.locator('#studio')).toHaveJSProperty('inert', false);
  const native=await activeNative(page);
  await native.locator('#toggle-branches').click();
  for (const [load, branch] of [0,0,1,1,2,2].entries()) {
    await native.locator('#load-'+load).click(); await native.locator('#branch-'+branch).click();
    await native.getByRole('button',{name:'Connect selected load',exact:true}).click();
  }
  for (const [branch,rating] of [6,10,16].entries()) await native.getByLabel('Branch '+String.fromCharCode(65+branch)+' breaker',{exact:true}).selectOption(String(rating));
  await native.getByRole('button',{name:'Energize and test',exact:true}).click();
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','testing');
  state.expired = true;
  await page.evaluate(() => { const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close(); });
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','paused');
  await expect(native.locator('#pause-trial')).toHaveAttribute('aria-label','Resume trial');
});

test('landing footer company links and copilot remain independently reachable at phone and laptop widths', async ({page}) => {
  await accountFixture(page);
  for (const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1280,height:720},{width:1920,height:1080}]) {
    await page.setViewportSize(viewport); await page.goto('/');
    await expect(page.locator('#game-grid .game-card')).toHaveCount(catalog.games.length);
    await expect(page.locator('.cinema-footer-links')).toBeVisible();
    await expect(page.locator('.cinema-footer-links a')).toHaveCount(9);
    const menu=await page.locator('.cinema-footer-links').boundingBox();
    expect(menu.x).toBeGreaterThanOrEqual(0); expect(menu.x+menu.width).toBeLessThanOrEqual(viewport.width+1);
    expect(menu.y).toBeGreaterThanOrEqual(0); expect(menu.y+menu.height).toBeLessThanOrEqual(viewport.height+1);
    for(const link of await page.locator('.cinema-footer-links a').all()) expect(await link.evaluate(a=>{const r=a.getBoundingClientRect();return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})).toBe(true);
    const bot=page.locator('#landing-assistant-slot > .gamesbank-bot');
    await bot.locator('.gamesbank-bot-launch').click();await expect(bot.locator('.gamesbank-bot-panel')).toBeVisible();
    const panel=await bot.locator('.gamesbank-bot-panel').boundingBox();
    expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.y).toBeGreaterThanOrEqual(0);
    expect(panel.x+panel.width).toBeLessThanOrEqual(viewport.width+1);expect(panel.y+panel.height).toBeLessThanOrEqual(viewport.height+1);
    await bot.locator('[data-minimize]').click();expect((await bot.locator('.gamesbank-bot-panel').boundingBox()).height).toBeLessThanOrEqual(55);
    await bot.locator('.gamesbank-bot-launch').click();await expect(bot.locator('.gamesbank-bot-panel')).not.toHaveClass(/is-minimized/);
    await bot.locator('[data-maximize]').click();await expect(bot.locator('.gamesbank-bot-panel')).toHaveClass(/is-maximized/);
    await bot.locator('[data-maximize]').click();await expect(bot.locator('.gamesbank-bot-panel')).not.toHaveClass(/is-maximized/);
    await bot.locator('[data-close]').click();await expect(bot.locator('.gamesbank-bot-panel')).not.toBeVisible();
  }
});

test('all five company brands remain visible and reachable in short landscape', async ({page}) => {
  await page.setViewportSize({width:568,height:320});
  await page.goto('/');
  const brands=page.locator('.hb-header .hb-brands a');
  await expect(brands).toHaveCount(5);
  for(const brand of await brands.all()) {
    await expect(brand).toBeVisible();
    expect(await brand.evaluate(a=>{const r=a.getBoundingClientRect();return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})).toBe(true);
  }
});

for(const locale of [{code:'en',explore:'Explore',market:'Open market'},{code:'de',explore:'Entdecken',market:'Markt öffnen'},{code:'yo',explore:'Ṣàwárí',market:'Ṣí ọjà'},{code:'pcm',explore:'Find out',market:'Open di market'}]) test('interface language '+locale.code+' and native theme persist while Studio search focuses real controls and opens real games', async ({page}) => {
  await page.goto('/');
  await page.locator('.cinema-dock [data-icon=settings]').click();
  await page.locator('#cinemaLanguage').selectOption(locale.code);
  await page.keyboard.press('Escape');
  await expect(page.locator('.overview-tabs a[href="#home"]')).toHaveText(locale.explore);
  await page.locator('.cinema-dock [data-icon=book]').click();
  for(const size of [{width:1440,height:900},{width:390,height:844},{width:320,height:568},{width:568,height:320},{width:844,height:390}]) {
    await page.setViewportSize(size);
    const geometry=await page.locator('#cinemaLesson').evaluate(main=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,visible:main.clientHeight,content:main.scrollHeight}));
    expect(geometry.width).toBeLessThanOrEqual(size.width);expect(geometry.height).toBeLessThanOrEqual(size.height);
    expect(geometry.content).toBeLessThanOrEqual(geometry.visible+1);
    expect(await page.locator('#flight-prediction').evaluate(element=>{const range=document.createRange();range.selectNodeContents(element);const r=range.getBoundingClientRect();return [r.left+2,r.right-2].every(x=>element.contains(document.elementFromPoint(x,r.y+r.height/2)))})).toBe(true);
  }
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('[data-open-studio]').click();
  await page.locator('.shell-tools > summary').click();
  await page.locator('#arena-select').selectOption('game20');
  const game=page.locator('#arena-game').contentFrame();
  await expect(game.locator('#start')).toHaveText(locale.market);
  const nativeColour=await game.locator('#start').evaluate(e=>getComputedStyle(e).backgroundColor);
  await page.locator('#theme').click();
  await expect(game.locator('html')).toHaveAttribute('data-hb-theme','light');
  await expect.poll(()=>game.locator('#start').evaluate(e=>getComputedStyle(e).backgroundColor)).not.toBe(nativeColour);
  await page.locator('.shell-tools > summary').click();
  await page.locator('#studio-search').fill(locale.market);
  await page.locator('#studio-search-results button').first().click();
  await expect(game.locator('#start')).toBeFocused();
  await game.locator('#start').click();
  await game.locator('#advance').click();
  await expect(game.locator('#day')).toHaveText('1');
  await page.locator('.shell-tools > summary').click();
  await page.locator('#interface-language').selectOption('en');
  await page.locator('#interface-language').selectOption(locale.code);
  await page.locator('#theme').click();
  await page.locator('#theme').click();
  await expect(game.locator('#day')).toHaveText('1');
  await expect(page.locator('.shell-popover')).toBeHidden();
  await page.locator('.shell-tools > summary').click();
  await page.locator('#studio-search').fill('Electronicer');
  await page.locator('#studio-search-results button').filter({hasText:'Electronicer'}).first().click();
  await expect(page.locator('#arena-game')).toHaveAttribute('src',/\/game3\/$/);
  await page.locator('#arena-back').click();
  await page.reload();
  await expect(page.locator('#library')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await page.keyboard.press('Escape');
  await page.locator('.cinema-dock [data-icon=settings]').click();
  await expect(page.locator('#cinemaLanguage')).toHaveValue(locale.code);
  await page.locator('#cinemaLanguage').selectOption('en');
  await page.locator('#cinemaTheme').click();
  await page.keyboard.press('Escape');
});

for(const locale of [{code:'de',pause:'Rennen pausieren',resume:'Rennen fortsetzen'},{code:'yo',pause:'Dá ìdíje dúró',resume:'Tẹ̀síwájú ìdíje'},{code:'pcm',pause:'Pause di race',resume:'Continue di race'}]) test('translated '+locale.code+' pause labels still stop the actual native APEX on account expiry without resuming it', async ({page}) => {
  const state=await accountFixture(page);
  await page.goto('/game10/');await mountAccount(page);
  await expect(page.locator('#studio')).toHaveJSProperty('inert',false);
  const native=await activeNative(page);
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','ready');
  await native.locator('#start').click();
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','running');
  // Use the actual localized label; only the UI label is changed, never game state.
  await native.locator('#pause').evaluate((button,label)=>button.setAttribute('aria-label',label),locale.pause);
  state.expired=true;await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await expect(page.locator('#studio')).toHaveJSProperty('inert',true);
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','paused');
  const elapsed=await native.locator('#elapsed').textContent();
  await native.locator('#pause').evaluate((button,label)=>button.setAttribute('aria-label',label),locale.resume);
  await page.evaluate(()=>{const changed=new BroadcastChannel('adigungamesbank-account');changed.postMessage({type:'access-changed'});changed.close();});
  await page.waitForTimeout(200);
  await expect(native.locator('#phase')).toHaveAttribute('data-phase','paused');
  expect(await native.locator('#elapsed').textContent()).toBe(elapsed);
});
