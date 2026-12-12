import { expect, test, type Page } from '@playwright/test';

async function toMenu(page: Page): Promise<void> {
  await page.goto('?fast');
  await page.locator('#ui button').first().click();
  for (let i = 0; i < 8 && (await page.evaluate(() => (window as any).__wl?.app.screen)) !== 'menu'; i++) {
    const b = page.getByRole('button', { name: /done|save|continue|start|ready/i }).first();
    if (await b.count()) await b.click();
    await page.waitForTimeout(300);
  }
}

// The rules page from the main menu, and Esc takes you back.
test('how to play page opens from the menu', async ({ page }) => {
  await toMenu(page);
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
  await expect(page.getByText(/2 actions/).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Play solo' })).toBeVisible();
});

// After camping with another wanderer on your tile, the Trade panel gives glimmer and items; first-game tips show
// and can be dismissed for good.
test('trade panel and first-game tips', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await toMenu(page);
  await page.getByRole('button', { name: /solo/i }).first().click();
  await page.locator('.wanderer').first().click();
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1, null, { timeout: 30_000 });
  await page.getByRole('button', { name: /begin/i }).click();
  await expect(page.locator('.tip')).toBeVisible();
  await page.getByRole('button', { name: 'No more tips' }).click();
  await expect(page.locator('.tip')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__wl.app.profile.tipsDone)).toBe(true);

  // a friend on the same tile, and we have camped
  await page.evaluate(() => {
    const app = (window as any).__wl.app;
    const g = structuredClone(app.state);
    g.events = [];
    g.players.push({ ...structuredClone(g.players[0]), seat: 1, name: 'Friend', inventory: [], glimmer: 0 });
    g.players[0].inventory = ['weak-tonic'];
    g.players[0].glimmer = 5;
    g.campsThisTurn = 1;
    app.commit(g);
  });
  await page.getByRole('button', { name: 'Trade' }).click();
  await expect(page.locator('.trade')).toBeVisible();
  await page.locator('.trade').getByRole('button', { name: '+' }).click();
  await page.locator('.trade').getByRole('button', { name: 'Give glimmer' }).click();
  await page.waitForFunction(() => (window as any).__wl.state().players[1].glimmer === 2);
  const item = page.locator('.trade .row.wrap .btn').first();
  await item.click();
  await page.waitForFunction(() => (window as any).__wl.state().players[1].inventory.length === 1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.trade')).toHaveCount(0);
  expect(errors).toEqual([]);
});

// The round and faction tracker folds down to the turn line and opens again (and stays as you left it).
test('the turn and faction tracker collapses and expands', async ({ page }) => {
  await page.goto('?fast');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  await page.evaluate(() => (window as any).__wl.app.startSoloLobby());
  await page.locator('.wanderer').first().click();
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1);
  const begin = page.getByRole('button', { name: /begin/i });
  if (await begin.count()) await begin.click();
  const top = page.locator('.hud .top');
  const toggle = top.locator('.fold-toggle');
  await expect(top.locator('.track')).toBeVisible();
  await toggle.click();
  await expect(top).toHaveClass(/folded/);
  await expect(top.locator('.track')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await top.locator('.fold-toggle').click();
  await expect(top).not.toHaveClass(/folded/);
  await expect(top.locator('.track')).toBeVisible();
});
