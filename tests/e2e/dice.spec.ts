import { expect, test, type Page } from '@playwright/test';

// Dice by hand: a fresh roll waits on the table; press and hold picks the dice up, moving the mouse shakes them,
// letting go throws them and they settle on the faces the rules chose. Then one die is chosen and thrown again.

const SHOTS = process.env.DICE_SHOTS ?? 'test-results';
test.use({ viewport: { width: 1280, height: 720 } });

/** Screen position (CSS px) of die i. */
async function dieAt(page: Page, i: number): Promise<{ x: number; y: number }> {
  return page.evaluate((k) => {
    const t = (window as any).__wl.table;
    const p = t.dice.meshes[k].position.clone().project(t.camera);
    const r = t.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
  }, i);
}

async function soloFight(page: Page): Promise<void> {
  await page.goto('?campaign=alembic');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  await page.evaluate(() => (window as any).__wl.app.startSoloLobby());
  await page.locator('.wanderer').first().click();
  await page.getByRole('button', { name: /^start/i }).first().click();
  await page.waitForFunction(() => (window as any).__wl?.state()?.round === 1);
  const begin = page.getByRole('button', { name: /begin/i });
  if (await begin.count()) await begin.click();
  const tips = page.getByRole('button', { name: /no more tips/i });
  if (await tips.count()) await tips.click();
  await page.waitForFunction(() => (window as any).__wl.app.animating === 0);
  await page.evaluate(() => {
    const app = (window as any).__wl.app;
    const g = structuredClone(app.state);
    const kind = Object.keys(app.content.enemies)[0];
    g.enemies.push({ uid: 99, kind, hex: structuredClone(g.players[0].hex), active: true });
    g.pending = { kind: 'roll', player: 0, purpose: 'fight', dice: [0, 3, 5], rerolls: 1, enemy: 99, need: 1 };
    g.events = [{ e: 'dice', seat: 0, dice: [0, 3, 5] }];
    app.commit(g);
  });
}

/** Sides facing up on the table, as the engine numbers faces (side i shows face i). */
async function upFaces(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    const t = (window as any).__wl.table;
    return t.dice.meshes.map((m: any) => {
      const up = m.up.clone().set(0, 1, 0).applyQuaternion(m.quaternion.clone().invert());
      const a = [up.x, -up.x, up.y, -up.y, up.z, -up.z];
      return a.indexOf(Math.max(...a));
    });
  });
}

test('pick up, shake and throw the dice; then reroll one by hand', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await soloFight(page);

  // the dice wait in front of you; the panel explains how to throw and offers a Throw button
  const prompt = page.locator('.throw-panel');
  await expect(prompt).toContainText('Press and hold on the dice');
  await expect(prompt.getByRole('button', { name: 'Throw' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__wl.table.awaitingThrow)).toBe(true);
  await page.screenshot({ path: `${SHOTS}/dice-1-waiting.png` });

  // grab, shake
  const d = await dieAt(page, 1);
  await page.mouse.move(d.x, d.y);
  await page.mouse.down();
  for (let i = 0; i < 14; i++) {
    await page.mouse.move(d.x + (i % 2 ? 40 : -40), d.y - 20 + (i % 3) * 10, { steps: 2 });
    await page.waitForTimeout(25);
  }
  await expect.poll(() => page.evaluate(() => (window as any).__wl.table.dice.isHeld)).toBe(true);
  await page.screenshot({ path: `${SHOTS}/dice-2-in-hand.png` });

  // flick up and let go
  await page.mouse.move(d.x, d.y + 10, { steps: 2 });
  await page.mouse.move(d.x + 20, d.y - 140, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(260);
  await page.screenshot({ path: `${SHOTS}/dice-3-mid-throw.png` });

  // settles on the engine's faces, then the result panel shows
  const panel = page.locator('.roll-panel.fight').filter({ has: page.getByRole('button', { name: 'Accept' }) });
  await expect(panel).toBeVisible({ timeout: 10_000 });
  expect(await upFaces(page)).toEqual([0, 3, 5]);
  await page.screenshot({ path: `${SHOTS}/dice-4-settled.png` });

  // a fight shows no tally or dice chips: you read the dice on the table
  await expect(panel.locator('.dice-chips')).toHaveCount(0);
  await expect(panel.locator('.tally')).toHaveCount(0);
  // choose die 2 on the table (it glows), then press and hold on it, shake, throw
  const d2 = await dieAt(page, 2);
  await page.mouse.click(d2.x, d2.y);
  await expect.poll(() => page.evaluate(() => [...(window as any).__wl.app.selected])).toEqual([2]);
  await page.mouse.move(d2.x, d2.y);
  await page.mouse.down();
  await page.waitForTimeout(300);
  for (let i = 0; i < 10; i++) { await page.mouse.move(d2.x + (i % 2 ? 30 : -30), d2.y, { steps: 2 }); await page.waitForTimeout(25); }
  expect(await page.evaluate(() => (window as any).__wl.table.dice.heldIdx())).toEqual([2]);
  await page.screenshot({ path: `${SHOTS}/dice-5-reroll-in-hand.png` });
  await page.mouse.move(d2.x, d2.y - 120, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOTS}/dice-6-reroll-mid.png` });

  // the engine rerolled die 2 only; the table shows the new faces
  await page.waitForFunction(() => { const w = (window as any).__wl; const p = w.state().pending; return p.kind === 'roll' && p.rerolls === 0 && w.app.animating === 0; }, null, { timeout: 10_000 });
  const dice = await page.evaluate(() => (window as any).__wl.state().pending.dice);
  expect(dice.slice(0, 2)).toEqual([0, 3]);
  expect(await upFaces(page)).toEqual(dice);
  await page.screenshot({ path: `${SHOTS}/dice-7-reroll-settled.png` });
  expect(errors).toEqual([]);
});

test('Space throws for you; with the setting off the dice roll on their own', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await soloFight(page);
  await expect(page.locator('.throw-panel')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Accept' })).toBeVisible({ timeout: 10_000 });
  expect(await upFaces(page)).toEqual([0, 3, 5]);
  await page.getByRole('button', { name: 'Accept' }).click();

  // setting off: a new roll never waits
  await page.evaluate(() => (window as any).__wl.app.changeSettings({ handThrow: false }));
  await page.waitForFunction(() => (window as any).__wl.app.animating === 0);
  await page.evaluate(() => {
    const app = (window as any).__wl.app;
    const g = structuredClone(app.state);
    const kind = Object.keys(app.content.enemies)[0];
    g.enemies.push({ uid: 98, kind, hex: structuredClone(g.players[0].hex), active: true });
    g.pending = { kind: 'roll', player: 0, purpose: 'fight', dice: [1, 2, 4], rerolls: 0, enemy: 98, need: 1 };
    g.events = [{ e: 'dice', seat: 0, dice: [1, 2, 4] }];
    app.commit(g);
  });
  await expect(page.getByRole('button', { name: 'Accept' })).toBeVisible({ timeout: 8_000 });
  await expect(page.locator('.throw-panel')).toHaveCount(0);
  expect(errors).toEqual([]);
});
