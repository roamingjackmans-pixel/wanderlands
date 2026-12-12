import { expect, test } from '@playwright/test';

// Hovering a wanderer shows the full detail: sigil, trait (what it unlocks) and every piece of gear with its numbers.
test('wanderer and gear details on hover', async ({ page }) => {
  await page.goto('?fast');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  await page.evaluate(() => (window as any).__wl.app.startSoloLobby());
  const card = page.locator('.wcard-wrap').first();
  await card.hover();
  const tip = page.locator('.detail-tip');
  await expect(tip).toContainText('Starting sigil');
  await expect(tip).toContainText('Trait:');
  await expect(tip).toContainText('Starting gear');
  await expect(tip).toContainText('In fights');
  await page.screenshot({ path: 'test-results/details-lobby.png' });
  await page.mouse.move(5, 5);
  await expect(tip).toHaveCount(0);

  await page.locator('.wanderer').first().click();
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1);
  const begin = page.getByRole('button', { name: /begin/i });
  if (await begin.count()) await begin.click();
  for (let i = 0; i < 8; i++) {
    const next = page.getByRole('button', { name: /no more tips/i });
    if (await next.count()) await next.click();
    else break;
  }
  await page.locator('.me-who').hover();
  await expect(tip).toContainText('Starting gear');
  await page.locator('.slot-wrap').first().hover();
  await expect(tip).toContainText('In fights');
  await page.screenshot({ path: 'test-results/details-hud.png' });
  // every sigil letter says what it is and what it's for
  await page.locator('.hud .sigils .sigil').nth(1).hover();
  await expect(tip).toContainText('Agility');
  await expect(tip).toContainText('sneaking');
  await page.screenshot({ path: 'test-results/details-sigil.png' });
});

// A fight shows the enemy's figure with the parts you can hit and each die's figure marked hit or miss; hovering the
// header (or the enemy on the table) shows the enemy's card with what its abilities mean.
test('fight panel body-part markers and enemy card', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('?fast&campaign=alembic');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  await page.evaluate(() => (window as any).__wl.app.startSoloLobby());
  await page.locator('.wanderer').first().click();
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1);
  const begin = page.getByRole('button', { name: /begin/i });
  if (await begin.count()) await begin.click();
  const tips = page.getByRole('button', { name: /no more tips/i });
  if (await tips.count()) await tips.click();
  await page.evaluate(() => {
    const app = (window as any).__wl.app;
    const g = structuredClone(app.state);
    g.events = [];
    const kind = Object.keys(app.content.enemies)[0];
    g.enemies.push({ uid: 99, kind, hex: structuredClone(g.players[0].hex), active: true });
    g.pending = { kind: 'roll', player: 0, purpose: 'fight', dice: [0, 3, 5], rerolls: 1, enemy: 99, need: 1 };
    app.commit(g);
  });
  const panel = page.locator('.roll-panel');
  await expect(panel.locator('.can-hit')).toContainText('You can hit:');
  await expect(panel.locator('.die')).toHaveCount(0); // no dice chips in a fight: read the table
  await expect(panel.locator('.fight-head .body-fig .part.lit').first()).toBeVisible();
  await expect(panel).toContainText(/Need \d stars?/);
  // the enemy's HP bar stands over it while you fight
  await expect.poll(() => page.evaluate(() => { const hp = (window as any).__wl.table.board.hp; return hp.s.visible && hp.uid; })).toBe(99);
  await panel.locator('.fight-head').hover();
  const tip = page.locator('.detail-tip');
  await expect(tip).toContainText('You can hit');
  await expect(tip).toContainText('level');
  await page.mouse.move(640, 300);
  await page.evaluate(() => (window as any).__wl.table.onEnemyHover?.(99));
  await expect(tip).toContainText('You can hit');
  await page.evaluate(() => (window as any).__wl.table.onEnemyHover?.(null));
  await page.screenshot({ path: 'test-results/details-fight.png' });
  expect(errors).toEqual([]);
});
