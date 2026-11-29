import { expect, test } from '@playwright/test';

test('Adigun City keeps the playfield locked and floating controls reachable', async ({ page }) => {
  await page.goto('/game26/');
  const canvas = page.locator('#district');
  await expect(canvas).toHaveAttribute('data-renderer', 'WebGL2');

  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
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
    await map.getByRole('button', { name: 'Close map' }).click();
  }
});
