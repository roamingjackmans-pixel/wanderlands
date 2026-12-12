import { expect, test, type Browser, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Inviting a friend from the lobby: two signed-in test players who are friends; the host clicks Invite, the friend
// (sitting at the main menu) gets a pop-up and joins the table without typing the code.
const SERVER_DIR = process.env.SHOALLHELL_DIR || 'C:/dev/Shoallhell';
const PORT = 3098;
const API = `http://localhost:${PORT}/games/shoallhell/api`;
let proc: ChildProcess | null = null;
let dir = '';

test.skip(!existsSync(path.join(SERVER_DIR, 'server', 'index.js')), 'needs the Shoallhell server next door');

test.beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'wl-friends-'));
  proc = spawn(process.execPath, [path.join(SERVER_DIR, 'server', 'index.js')], { cwd: SERVER_DIR, env: { ...process.env, PORT: String(PORT), DATA_DIR: dir }, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${API}/ping`)).ok) return;
    } catch { /* starting */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not start');
});

test.afterAll(() => {
  proc?.kill();
  try { rmSync(dir, { recursive: true, force: true }); } catch { /* still closing */ }
});

async function call(p: string, token: string, body?: unknown): Promise<any> {
  const r = await fetch(`${API}${p}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });
  expect(r.status).toBe(200);
  return r.json();
}

async function signup(name: string): Promise<{ token: string; id: string }> {
  const r = await fetch(`${API}/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${name.toLowerCase()}@example.test`, password: 'wanderpass123', name }) });
  const j = (await r.json()) as { token: string; user: { id: string } };
  return { token: j.token, id: j.user.id };
}

async function player(browser: Browser, token: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript((t) => localStorage.setItem('shoallhell.token', t), token);
  const page = await ctx.newPage();
  await page.goto('?fast');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  await page.evaluate(() => (window as any).__wl.app.showMenu());
  return page;
}

test('host invites a friend who joins from the pop-up', async ({ browser }) => {
  const a = await signup('Ivy');
  const b = await signup('Otto');
  const { code } = await call('/friends', a.token);
  await call('/friends/add', b.token, { code });
  await call('/friends/accept', a.token, { id: b.id });

  const pa = await player(browser, a.token);
  const pb = await player(browser, b.token);
  await pa.getByRole('button', { name: 'Co-op' }).click();
  await pa.getByRole('button', { name: 'Host a game' }).click();
  const invite = pa.locator('.invite-box li', { hasText: 'Otto' }).getByRole('button', { name: 'Invite' });
  await expect(invite).toBeEnabled({ timeout: 20_000 });
  await pa.screenshot({ path: 'test-results/friends-lobby.png' });
  await invite.click();
  await expect(pa.locator('.invite-box li', { hasText: 'Otto' }).getByRole('button', { name: /Invited/ })).toBeVisible();

  await expect(pb.locator('.invite-pop')).toContainText('Ivy', { timeout: 15_000 });
  await pb.locator('.invite-pop').getByRole('button', { name: 'Join', exact: true }).click();
  await pb.waitForFunction(() => (window as any).__wl.app.room?.members().length === 2, null, { timeout: 20_000 });
  await expect(pa.locator('.invite-box li', { hasText: 'Otto' }).getByRole('button', { name: 'At the table' })).toBeVisible({ timeout: 15_000 });

  // the Friends screen shows the host at a Wander Lands table, with Join
  const pc = await player(browser, b.token);
  await pc.getByRole('button', { name: 'Co-op' }).click();
  await pc.getByRole('button', { name: 'Friends' }).click();
  await expect(pc.locator('.friend-list li', { hasText: 'Ivy' })).toContainText('at a Wander Lands table', { timeout: 15_000 });
  await expect(pc.locator('.friend-list li', { hasText: 'Ivy' }).getByRole('button', { name: 'Join', exact: true })).toBeVisible();
});
