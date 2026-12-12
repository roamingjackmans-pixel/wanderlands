import { expect, test, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Voice chat between two real browsers (Roleplay20's design): a local Shoallhell server, two signed-in test players,
// Chrome's fake microphones. Both join the call; audio must flow both ways.
const SERVER_DIR = process.env.SHOALLHELL_DIR || 'C:/dev/Shoallhell';
const PORT = 3098;
const API = `http://localhost:${PORT}/games/shoallhell/api`;
let proc: ChildProcess | null = null;
let dir = '';

test.describe.configure({ retries: 1 }); // real network connections between two browsers can be slow to settle on a busy machine
test.skip(!existsSync(path.join(SERVER_DIR, 'server', 'index.js')), 'needs the Shoallhell server next door');

test.beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), 'wl-voice-'));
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

async function signup(name: string): Promise<string> {
  const r = await fetch(`${API}/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${name.toLowerCase()}@example.test`, password: 'wanderpass123', name }) });
  expect(r.status).toBe(200);
  return ((await r.json()) as { token: string }).token;
}

async function player(browser: import('@playwright/test').Browser, token: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['microphone'] });
  await ctx.addInitScript((t) => localStorage.setItem('shoallhell.token', t), token);
  const page = await ctx.newPage();
  await page.goto('?fast');
  await page.waitForFunction(() => !!(window as any).__wl?.app);
  return page;
}

/** bytes of audio this page has received from each peer */
const received = (page: Page): Promise<number[]> => page.evaluate(async () => {
  const v = (window as any).__wl.app.voice;
  const out: number[] = [];
  for (const p of v.peers.values()) {
    let bytes = 0;
    (await p.pc.getStats()).forEach((s: any) => { if (s.type === 'inbound-rtp' && s.kind === 'audio') bytes += s.bytesReceived; });
    out.push(bytes);
  }
  return out;
});

test('two players hear each other', async ({ browser }) => {
  const [ta, tb] = await Promise.all([signup('Ada'), signup('Bram')]);
  const a = await player(browser, ta);
  const b = await player(browser, tb);
  await a.evaluate(() => (window as any).__wl.app.hostOnline());
  await a.waitForFunction(() => !!(window as any).__wl.app.room?.code, null, { timeout: 20_000 });
  const code = await a.evaluate(() => (window as any).__wl.app.room.code as string);
  await b.evaluate((c) => (window as any).__wl.app.joinOnline(c), code);
  await b.waitForFunction(() => (window as any).__wl.app.room?.members().length === 2, null, { timeout: 20_000 });
  await a.waitForFunction(() => (window as any).__wl.app.room?.members().length === 2, null, { timeout: 20_000 });

  // both join the call at the same moment (the tie-break must still connect them exactly once)
  await Promise.all([a.evaluate(() => (window as any).__wl.app.micClick()), b.evaluate(() => (window as any).__wl.app.micClick())]);
  for (const p of [a, b]) {
    await p.waitForFunction(() => {
      const st = (window as any).__wl.app.voice?.peerStates() ?? {};
      return Object.values(st).length === 1 && Object.values(st).every((x) => x === 'connected');
    }, null, { timeout: 30_000 });
  }
  await a.waitForTimeout(1500);
  const [ra, rb] = await Promise.all([received(a), received(b)]);
  expect(ra[0]).toBeGreaterThan(1000);
  expect(rb[0]).toBeGreaterThan(1000);

  // B leaves and joins the call again: a fresh connection, audio flows again
  await b.evaluate(() => { const app = (window as any).__wl.app; app.voice.stop(); app.voice = null; app.mic = 'off'; });
  await a.waitForFunction(() => Object.keys((window as any).__wl.app.voice.peerStates()).length === 0, null, { timeout: 10_000 });
  await b.evaluate(() => (window as any).__wl.app.micClick());
  for (const p of [a, b]) {
    await p.waitForFunction(() => Object.values((window as any).__wl.app.voice?.peerStates() ?? {}).includes('connected'), null, { timeout: 30_000 });
  }
  await a.waitForTimeout(1500);
  expect((await received(a))[0]).toBeGreaterThan(1000);
});
