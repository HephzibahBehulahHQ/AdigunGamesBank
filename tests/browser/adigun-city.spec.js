import { expect, test } from '@playwright/test';

async function controlCityFrames(page) {
  await page.evaluate(() => new Promise(resolve => {
    const requestFrame = window.requestAnimationFrame.bind(window);
    requestFrame(start => {
      let frameTime = start;
      let nextFrame;
      window.requestAnimationFrame = callback => {
        nextFrame = callback;
        resolve();
      };
      window.advanceCityFrames = count => {
        for (let frame = 0; frame < count; frame++) {
          const callback = nextFrame;
          if (!callback) throw new Error('City did not schedule its next frame');
          nextFrame = undefined;
          callback(frameTime += 80);
        }
      };
    });
  }));
  return count => page.evaluate(frames => window.advanceCityFrames(frames), count);
}

test('controller input waits for focus and neutral sticks', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.addInitScript(() => {
    localStorage.setItem('adigun-city-roam', JSON.stringify({ x: 5, z: 55.8, yaw: 0 }));
    window.testPad = { mapping: 'standard', axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    window.testPadPolls = 0;
    navigator.getGamepads = () => {
      window.testPadPolls++;
      return [window.testPad];
    };
    document.hasFocus = () => window.testFocus !== false;
  });
  await page.goto('/game26/');
  await expect(page.locator('#district')).toHaveAttribute('data-renderer', 'WebGL2');
  const map = page.locator('#district-map');
  const sprint = page.getByRole('button', { name: 'Sprint', exact: true });
  await sprint.click();
  await expect(sprint).toHaveAttribute('aria-pressed', 'true');
  const discoveries = () => page.evaluate(() => JSON.parse(localStorage.getItem('adigun-city-discoveries') ?? '[]'));
  const beforeBlur = await page.evaluate(() => {
    window.testFocus = false;
    window.dispatchEvent(new Event('blur'));
    window.testPad.axes[1] = -1;
    window.testPad.buttons[8].pressed = true;
    return window.testPadPolls;
  });
  await expect(sprint).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => window.testPadPolls)).toBeGreaterThan(beforeBlur + 2);
  await expect(map).toBeHidden();
  expect(await discoveries()).not.toContain('South Plaza');

  const beforeFocus = await page.evaluate(() => {
    window.testFocus = true;
    return window.testPadPolls;
  });
  await expect.poll(() => page.evaluate(() => window.testPadPolls)).toBeGreaterThan(beforeFocus + 2);
  await expect(map).toBeHidden();
  expect(await discoveries()).not.toContain('South Plaza');

  const beforeNeutral = await page.evaluate(() => {
    window.testPad.axes[1] = 0;
    window.testPad.buttons[8].pressed = false;
    return window.testPadPolls;
  });
  await expect.poll(() => page.evaluate(() => window.testPadPolls)).toBeGreaterThan(beforeNeutral + 2);
  await page.evaluate(() => { window.testPad.axes[1] = -1; });
  await expect.poll(discoveries, { timeout: 10000 }).toContain('South Plaza');
});

test('Adigun City keeps the playfield locked and floating controls reachable', async ({ page }) => {
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');

  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 568, height: 240 }]) {
    await page.setViewportSize(size);
    await expect.poll(() => canvas.boundingBox()).toEqual({ x: 0, y: 0, ...size });
    const viewport = await canvas.evaluate(element => {
      window.scrollTo(100, 100);
      return {
        scroll: [scrollX, scrollY],
        documentSize: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
        canvasReceivesInput: document.elementFromPoint(innerWidth / 2, innerHeight / 2) === element
      };
    });
    expect(viewport).toEqual({
      scroll: [0, 0], documentSize: [size.width, size.height], canvasReceivesInput: true
    });
    await page.getByRole('button', { name: 'Pause district' }).click();
    const pause = page.getByRole('dialog', { name: 'District paused' });
    await expect(pause).toBeVisible();
    await pause.getByRole('button', { name: 'Resume district' }).click();
    await expect(canvas).toBeFocused();
    await page.getByRole('button', { name: 'District map' }).click();
    const map = page.getByRole('dialog', { name: 'District map' });
    await expect(map).toBeVisible();
    if (size.height === 240) {
      expect(await map.evaluate(dialog => dialog.scrollHeight - dialog.clientHeight)).toBe(0);
    }
    await map.getByRole('button', { name: 'Close map' }).click();
  }
});

test('graphics recovery preserves the pause dialog and its keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');
  const pause = page.getByRole('dialog', { name: 'District paused' });
  await canvas.evaluate(element => {
    element.addEventListener('pointerdown', event => { window.cityDragPointer = event.pointerId; }, { once: true });
  });
  const capturesDrag = () => canvas.evaluate(element => element.hasPointerCapture(window.cityDragPointer));
  await page.mouse.move(320, 180);
  await page.mouse.down();
  try {
    expect(await capturesDrag()).toBe(true);
    await page.keyboard.press('p');
    await expect(pause).toBeVisible();
    expect(await capturesDrag()).toBe(false);
  } finally {
    await page.mouse.up();
  }
  const resume = pause.getByRole('button', { name: 'Resume district' });
  await resume.focus();
  await canvas.evaluate(element => {
    window.graphicsLoss = element.getContext('webgl2').getExtension('WEBGL_lose_context');
    window.graphicsLoss.loseContext();
  });

  const recovery = page.getByRole('dialog', { name: 'Graphics recovery' });
  await expect(recovery.getByRole('button', { name: 'Retry graphics' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(recovery).toBeVisible();
  await page.evaluate(() => window.graphicsLoss.restoreContext());
  await expect(recovery).toBeHidden();
  await expect(resume).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pause).toBeHidden();
  await expect(canvas).toBeFocused({ timeout: 15000 });
});

test('graphics recovery clears sprint and ignores held controller input', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.addInitScript(() => {
    localStorage.setItem('adigun-city-roam', JSON.stringify({ x: 5, z: 55.8, yaw: 0 }));
    window.testPad = { mapping: 'standard', axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    window.testPadPolls = 0;
    navigator.getGamepads = () => {
      window.testPadPolls++;
      return [window.testPad];
    };
  });
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');
  const sprint = page.getByRole('button', { name: 'Sprint', exact: true });
  await sprint.click();
  await expect(sprint).toHaveAttribute('aria-pressed', 'true');
  await canvas.evaluate(element => {
    window.graphicsLoss = element.getContext('webgl2').getExtension('WEBGL_lose_context');
    window.graphicsLoss.loseContext();
  });
  const recovery = page.getByRole('dialog', { name: 'Graphics recovery' });
  await expect(recovery).toBeVisible();
  const beforeRestore = await page.evaluate(() => {
    window.testPad.axes[1] = -1;
    window.testPad.buttons[8].pressed = true;
    window.graphicsLoss.restoreContext();
    return window.testPadPolls;
  });
  await expect(recovery).toBeHidden();
  await page.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus() && !document.hidden)).toBe(true);
  await expect.poll(() => page.evaluate(() => window.testPadPolls), { timeout: 15000 }).toBeGreaterThan(beforeRestore + 2);
  await expect(sprint).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#district-map')).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('adigun-city-discoveries') ?? '[]')))
    .not.toContain('South Plaza');
});

test('a blocked endurance sprint preserves the stamina shown on the HUD', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('adigun-city-contract', '8');
    localStorage.setItem('adigun-city-active-run', JSON.stringify({
      contract: 8, stop: 1, seconds: 10, stamina: 1, x: -50.5, z: -58.27, yaw: 0
    }));
  });
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');
  await canvas.focus();
  await page.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus() && !document.hidden)).toBe(true);
  const advance = await controlCityFrames(page);
  await advance(1);
  const meter = page.locator('#stamina');
  await expect(meter).toBeVisible();
  const stamina = async () => Number.parseInt((await meter.textContent()).slice(1), 10);
  await page.keyboard.down('Shift');
  try {
    await page.keyboard.down('s');
    const startingStamina = await stamina();
    const clock = page.locator('#clock');
    const startingTime = await clock.textContent();
    await advance(14);
    await expect(clock).not.toHaveText(startingTime);
    expect(await stamina()).toBe(startingStamina);
    await page.keyboard.up('s');

    await page.keyboard.down('w');
    await advance(5);
    await expect.poll(stamina).toBeLessThan(startingStamina);
  } finally {
    await page.keyboard.up('s');
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
  }
  const depleted = await stamina();
  await advance(5);
  await expect.poll(stamina).toBeGreaterThan(depleted);

  const sprint = page.getByRole('button', { name: 'Sprint', exact: true });
  await sprint.press('Space');
  await expect(sprint).toHaveAttribute('aria-pressed', 'true');
  const clock = page.locator('#clock');
  const pausedTime = await clock.textContent();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await advance(14);
  await expect(sprint).toHaveAttribute('aria-pressed', 'false');
  await expect(clock).toHaveText(pausedTime);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await advance(14);
  await expect(clock).not.toHaveText(pausedTime);
  await expect(sprint).toHaveAttribute('aria-pressed', 'false');
});

test('Arcade Dispatch restarts facing the keyboard route to pickup', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await page.addInitScript(() => localStorage.setItem('adigun-city-contract', '3'));
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');
  await page.locator('#help-open').click();
  await page.getByRole('button', { name: 'Restart selected contract' }).click();
  await expect(canvas).toBeFocused();
  await expect(page.locator('#objective')).toHaveText('Arcade');

  const pickup = page.getByRole('button', { name: 'Pick up', exact: true });
  await page.bringToFront();
  await expect.poll(() => page.evaluate(() => document.hasFocus() && !document.hidden)).toBe(true);
  // Step the game loop explicitly so render speed cannot overrun the pickup.
  const advance = await controlCityFrames(page);
  // Let any interruption from the last real frame clear before pressing movement keys.
  await advance(1);
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  try {
    for (let frame = 0; frame < 150 && !await pickup.isVisible(); frame++) {
      await advance(1);
    }
  } finally {
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
  }
  await expect(pickup).toBeVisible();
  await page.keyboard.press('f');
  await advance(1);
  await expect(page.locator('#objective')).toHaveText('Park');
});

test('West Depot trial survives a frame interruption and reload', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('depot-trial-seeded')) return;
    sessionStorage.setItem('depot-trial-seeded', '1');
    localStorage.setItem('adigun-city-roam', JSON.stringify({ x: 5, z: 57, yaw: 0 }));
    localStorage.setItem('adigun-city-active-driving-trial', JSON.stringify({
      route: 'adigun-city-depot-driving-best', start: { x: 8, z: 56.5, yaw: Math.PI / 2 },
      x: -18, z: 56.5, yaw: Math.PI / 2, stop: 0, seconds: 10, overhead: false
    }));
  });
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');
  await canvas.focus();
  await expect(page.locator('#objective')).toHaveText('South freight road');

  const normalViewport = page.viewportSize();
  for (const [width, height] of [[568, 240], [440, 320], [390, 300]]) {
    await page.setViewportSize({ width, height });
    const { coverage, overlap } = await canvas.evaluate(() => {
      const controls = [...document.querySelectorAll('#studio > button, .controls button, .hud > span')]
        .filter(element => element.getClientRects().length && getComputedStyle(element).visibility === 'visible')
        .map(element => element.getBoundingClientRect());
      const area = controls.reduce((sum, rect) => sum + rect.width * rect.height, 0);
      return {
        coverage: area / (innerWidth * innerHeight),
        overlap: controls.some((first, index) => controls.slice(index + 1).some(second =>
          first.left < second.right && second.left < first.right &&
          first.top < second.bottom && second.top < first.bottom))
      };
    });
    expect(overlap).toBe(false);
    expect(coverage).toBeLessThanOrEqual(.15);
  }
  await page.setViewportSize(normalViewport);

  const savedHeading = () => page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem('adigun-city-active-driving-trial')).yaw;
  });
  const heading = await savedHeading();
  expect(Number.isFinite(heading)).toBe(true);
  const { width, height } = normalViewport;
  await page.mouse.move(width * .35, height * .45);
  await page.mouse.down();
  await page.mouse.move(width * .65, height * .55, { steps: 4 });
  await page.mouse.up();
  expect(await savedHeading()).toBe(heading);

  // A renderer stall deliberately clears held controls. Reapply Reverse
  // if the shuttle still has the first checkpoint after releasing the key.
  const objective = page.locator('#objective');
  await expect.poll(async () => {
    const checkpoint = await objective.textContent();
    if (checkpoint !== 'South freight road') return checkpoint;
    await page.keyboard.down('s');
    try {
      await page.waitForTimeout(1200);
    } finally {
      await page.keyboard.up('s');
    }
    return objective.textContent();
  }, { timeout: 22000, intervals: [100] }).toBe('West corridor turn');

  await page.getByRole('button', { name: 'District map', exact: true }).click();
  const map = page.getByRole('dialog', { name: 'District map' });
  await expect(map.locator('#map-summary')).toContainText('Remaining: West corridor turn → Depot');
  await expect(map.locator('#map-summary')).not.toContainText('South freight road');
  const clock = page.locator('#clock');
  const pausedTime = await clock.textContent();
  await page.waitForTimeout(1200);
  await expect(clock).toHaveText(pausedTime);
  await map.getByRole('button', { name: 'Close map' }).click();
  await expect(map).toBeHidden();
  await expect(canvas).toBeFocused();

  const [secondsBeforeGap, secondsAfterGap] = await page.evaluate(() => new Promise(resolve => {
    const requestFrame = window.requestAnimationFrame.bind(window);
    const clockSeconds = () => Number.parseInt(document.querySelector('#clock').textContent, 10);
    let injected = false;
    window.requestAnimationFrame = callback => requestFrame(time => {
      const before = clockSeconds();
      callback(time + 12000);
      if (!injected) {
        injected = true;
        resolve([before, clockSeconds()]);
      }
    });
  }));
  expect(secondsAfterGap).toBe(secondsBeforeGap);
  await expect(page.locator('#objective')).toHaveText('West corridor turn');

  const view = page.locator('#shuttle-view');
  await view.click();
  await expect(view).toHaveAttribute('aria-pressed', 'true');
  await page.addInitScript(() => {
    window.savedTrialSeconds = JSON.parse(localStorage.getItem('adigun-city-active-driving-trial'))?.seconds;
    // Read the restored countdown before the new page advances the simulation.
    window.requestAnimationFrame = () => 0;
  });
  await page.reload();
  await expect(page.locator('#objective')).toHaveText('West corridor turn');
  await expect(view).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#vehicle-speed')).toHaveText('0 km/h');
  const savedSeconds = await page.evaluate(() => window.savedTrialSeconds);
  expect(savedSeconds).toBeGreaterThan(0);
  await expect(clock).toHaveText(`${Math.ceil(48 - savedSeconds)} s`);
});

test('an expired delivery can restart without awarding progress', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('adigun-city-active-run', JSON.stringify({
      contract: 0, stop: 1, x: -66, z: 31, yaw: 0, seconds: 40.5
    }));
  });
  await page.goto('/game26/');
  await expect(page.locator('#objective')).toHaveText('Workshop');
  await expect(page.locator('#clock')).toHaveClass('clock-low');
  const result = page.getByRole('dialog', { name: 'Delivery time expired' });
  const advance = await controlCityFrames(page);
  await advance(24);
  await expect(result).toBeVisible();
  await expect(result.getByRole('button', { name: 'Start clinic relay' })).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('adigun-city-best-times'))).toBeNull();
  await result.getByRole('button', { name: 'Restart delivery' }).click();
  await expect(result).toBeHidden();
  await expect(page.locator('#objective')).toHaveText('Depot');
  await expect(page.locator('#clock')).toBeHidden();
});

test('Park Sensor Survey resumes its final inspection and saves the new best', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('survey-test-seeded')) return;
    sessionStorage.setItem('survey-test-seeded', '1');
    localStorage.setItem('adigun-city-contract', '17');
    localStorage.setItem('adigun-city-active-run', JSON.stringify({
      contract: 17, x: 47.5, z: 30.5, yaw: 0, stop: 3, seconds: 42
    }));
    const records = Array(18).fill(null);
    records[0] = 10;
    records[17] = 25;
    localStorage.setItem('adigun-city-best-times', JSON.stringify(records));
  });
  await page.goto('/game26/');
  await page.getByRole('button', { name: 'Inspect & deliver', exact: true }).click();
  const timer = page.getByRole('timer', { name: 'Inspection remaining' });
  await expect(timer).toBeVisible();
  await expect(page.locator('#objective')).toHaveText('Park');
  await page.reload();
  await expect(timer).toBeVisible();
  await expect(page.locator('#objective')).toHaveText('Park');
  const advance = await controlCityFrames(page);
  await advance(39);
  await expect(page.getByText('Delivery complete', { exact: true })).toBeVisible();
  const records = await page.evaluate(() => JSON.parse(localStorage.getItem('adigun-city-best-times')));
  expect(records[0]).toBe(10);
  expect(records[17]).toMatchObject({ version: 2, seconds: expect.any(Number) });
  expect(records[17].seconds).toBeGreaterThan(44);

  await page.reload();
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  const contracts = page.getByLabel('Contract', { exact: true });
  await expect(contracts).toHaveValue('18');
  await expect(contracts.locator('option[value="18"]')).toBeEnabled();
  const brief = page.locator('#route-help');
  await expect(brief).toContainText('Collect the instruments at the park');
  await contracts.selectOption('17');
  await expect(brief).toContainText('Collect the survey sensors at West Warehouse');
  await expect(brief).toContainText('Gold in 46 seconds');
  await expect(page.getByRole('button', { name: 'Switch to selected contract' })).toBeVisible();
  await page.getByRole('button', { name: 'Explore without a contract' }).click();
  await expect(page.locator('#objective')).toHaveText('Free roam');
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await contracts.selectOption('17');
  await page.getByRole('button', { name: 'Accept selected contract' }).click();
  await expect(page.locator('#objective')).toHaveText('West Warehouse');
});

test.describe('workshop touch controls', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 568 } });

  test('the service action and circuit panel fit after rotation', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('adigun-city-roam', JSON.stringify({
      x: 64.35, z: -36.82, yaw: -Math.PI / 2
    })));
    await page.goto('/game26/');
    await expect(page.locator('#district')).toHaveAttribute('data-renderer', 'WebGL2');
    const service = page.getByRole('button', { name: 'Service panel', exact: true });
    await expect(service).toBeVisible();
    const dock = await page.locator('.controls').boundingBox();
    const map = await page.getByRole('button', { name: 'District map' }).boundingBox();
    expect(dock.x).toBeGreaterThanOrEqual(8);
    expect(dock.x + dock.width).toBeLessThanOrEqual(312);
    expect(dock.y).toBeGreaterThanOrEqual(map.y + map.height);
    await service.tap();

    const panel = page.getByRole('dialog', { name: 'Workshop control panel' });
    await expect(panel).toBeVisible();
    await page.setViewportSize({ width: 568, height: 240 });
    const button = name => panel.getByRole('button', { name, exact: true });
    for (const name of ['Exit lights · 2', 'Extractor · 3', 'Test bench · 4']) await button(name).tap();
    await expect(panel.getByRole('status')).toContainText('Overload');
    await expect.poll(() => panel.evaluate(dialog => dialog.scrollHeight - dialog.clientHeight)).toBe(0);
    await button('Reset supply').tap();
    for (const name of ['Exit lights · 2', 'Extractor · 3', 'Confirm stage', 'Extractor · 3', 'Test bench · 4', 'Confirm stage']) {
      await button(name).tap();
    }
    await expect(panel.getByText('Workshop power restored.')).toBeVisible();
    await button('Return to district').tap();
    await expect(panel).toBeHidden();
    await page.getByRole('button', { name: 'District map' }).tap();
    const districtMap = page.getByRole('dialog', { name: 'District map' });
    await expect(districtMap).toBeVisible();
    expect(await districtMap.evaluate(dialog => dialog.scrollHeight - dialog.clientHeight)).toBe(0);
    await districtMap.getByLabel('Free-roam waypoint').selectOption({ label: 'North Station' });
    await districtMap.getByRole('button', { name: 'Apply waypoint' }).tap();
    await expect(districtMap).toBeHidden();
    await expect(page.locator('#objective')).toContainText('North Station');
    expect(await page.evaluate(() => [scrollX, scrollY, document.documentElement.scrollWidth, document.documentElement.scrollHeight]))
      .toEqual([0, 0, 568, 240]);
  });
});
