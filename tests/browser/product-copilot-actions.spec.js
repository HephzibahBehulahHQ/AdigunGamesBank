import {test,expect} from '@playwright/test';

async function ask(page,text){
 await page.locator('#gamesbank-bot-input').fill(text);
 await page.locator('[data-send]').click();
 await expect(page.locator('[data-send]')).toBeEnabled();
 return page.locator('.gamesbank-bot-message.assistant').last();
}

test('GamesBank copilot finds actual games, opens them and uses their own guide locally',async({page})=>{
 let cloudCalls=0;await page.route('**/api/bot',route=>{cloudCalls++;return route.fulfill({json:{answer:'Cloud guidance fixture.'}});});
 await page.goto('/');await page.getByRole('button',{name:'Open Adigun BOT'}).click();
 const result=await ask(page,'find games engineering');await expect(result).toContainText('ELECTRONICER');
 await result.getByRole('link',{name:'Open ELECTRONICER',exact:true}).click();await expect(page).toHaveURL(/\/game3\/$/);
 await page.getByRole('button',{name:'Open Adigun BOT'}).click();
 const controls=await ask(page,'show controls');await expect(controls).toContainText('ELECTRONICER');await expect(controls).toContainText(/tap a resistor/i);
 await expect(await ask(page,'reset level')).toContainText('Pressed');expect(cloudCalls).toBe(0);
 await expect(await ask(page,'Why does resistance matter?')).toContainText('Cloud guidance fixture.');expect(cloudCalls).toBe(1);
});

test('World Football kickoff and restart execute the native match controls',async({page})=>{
 await page.goto('/game11/');await expect(page.locator('#start')).toBeEnabled();
 await page.getByRole('button',{name:'Open Adigun BOT'}).click();
 await expect(await ask(page,'kick off')).toContainText('Pressed');await expect(page.locator('#match-overlay')).toBeHidden();
 await expect(await ask(page,'restart match')).toContainText('Pressed');await expect(page.locator('#match-overlay')).toBeVisible();
});
