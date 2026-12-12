import { expect, test } from '@playwright/test';

// Bots play all four seats for a few rounds on the real 3D table: no page errors, the game advances.
test('autoplay runs a game on the table', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('?autoplay=4&campaign=hollow&seed=3&fast');
  await page.waitForFunction(() => ((window as any).__wl?.state()?.round ?? 0) >= 3, null, { timeout: 120_000 });
  await expect(page.locator('#scene')).toBeVisible();
  expect(errors).toEqual([]);
});

// A new player: title → avatar → menu → solo lobby → game, then a real action.
test('solo game starts from the menu', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('?fast');
  await page.locator('#ui button').first().click();
  for (let i = 0; i < 8 && (await page.evaluate(() => (window as any).__wl?.app.screen)) !== 'menu'; i++) {
    const b = page.getByRole('button', { name: /done|save|continue|start|ready/i }).first();
    if (await b.count()) await b.click();
    await page.waitForTimeout(300);
  }
  await page.getByRole('button', { name: /solo/i }).first().click();
  await page.locator('.wanderer, [data-wanderer]').first().click().catch(() => {});
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1, null, { timeout: 30_000 });
  const begin = page.getByRole('button', { name: /begin/i });
  if (await begin.count()) await begin.click();
  const ok = await page.evaluate(() => {
    const w = (window as any).__wl;
    const g = w.state();
    return g.players.length === 1 && g.turn === 0 && g.actionsLeft === 2;
  });
  expect(ok).toBe(true);
  expect(errors).toEqual([]);
});
