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
  await page.getByRole('button', { name: 'New Game' }).first().click();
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

// End of a round (animated, not ?fast): the top card of the omen pile in front of you flips up and hovers in front of
// the camera, then lands face up on the discard spot; the HUD banner shows one class badge per enemy class it names,
// and hovering the discard spot shows that omen in full.
test('the omen card flies off the pile with a badge per class', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('?autoplay=2&campaign=hollow&seed=3');
  await page.waitForFunction(() => (window as any).__wl?.table?.omenPhase?.() === 'hover', null, { timeout: 150_000, polling: 50 });
  // bots keep playing, so catch the banner the moment it appears (agenda id + sprite count)
  const check = (await (await page.waitForFunction(() => {
    const el = document.querySelector('.omen-card');
    if (!el) return null;
    const id = el.getAttribute('data-agenda') ?? '';
    return { id, icons: el.querySelectorAll('.omen-class img.omen-ico').length, n: (window as any).__wl.app.content.agendas[id]?.omen.length ?? -1 };
  }, null, { timeout: 60_000, polling: 50 })).jsonValue()) as { id: string; icons: number; n: number };
  expect(check.n).toBeGreaterThan(0);
  expect(check.icons).toBe(check.n);
  // the discard spot: hover → the last omen in full, one sprite per class it names
  await page.waitForFunction(() => (window as any).__wl.table.omenPhase() === 'idle', null, { timeout: 60_000 });
  const at = await page.evaluate(() => (window as any).__wl.table.discardScreen());
  expect(at).not.toBeNull();
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('.detail-tip')).toContainText('last omen');
  const lastN = await page.evaluate(() => {
    const w = (window as any).__wl;
    return w.app.content.agendas[w.table.omens.last?.agenda]?.omen.length ?? -1;
  });
  await expect(page.locator('.detail-tip .omen-class')).toHaveCount(lastN);
  expect(errors).toEqual([]);
});
