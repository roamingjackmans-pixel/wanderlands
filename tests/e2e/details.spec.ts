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
