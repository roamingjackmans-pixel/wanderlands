// Online play end to end against the real Shoallhell relay: starts C:\dev\Shoallhell's server on port 3099 with a
// throwaway data folder (skipped if that folder isn't on this machine), signs up a host and two guests, and plays a
// lobby and a few turns of messages with every message delayed 100–300 ms. Also checks the /wl cloud save routes.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Action, AvatarLook, GameState } from '../src/core/types';
import { Room, type Presence } from '../src/net/room';

const SERVER_DIR = process.env.SHOALLHELL_DIR || 'C:/dev/Shoallhell';
const HAVE_SERVER = fs.existsSync(path.join(SERVER_DIR, 'server', 'index.js'));
const PORT = 3099;
const ORIGIN = `http://localhost:${PORT}`;
const API = `${ORIGIN}/games/shoallhell/api`;
const LAG: [number, number] = [100, 300];

let proc: ChildProcess | null = null;
let dir = '';

const look = (name: string, hue: number): AvatarLook => ({
  name,
  species: 'goblin',
  skin: hue,
  eyes: 0x223344,
  hat: 'wizard',
  outfit: 'robe',
  outfitColor: hue,
  trimColor: 0xffcc00,
  pet: 'toad',
  tokenColor: hue,
  diceColor: 0xf4e8cc,
});

async function post(p: string, body: unknown, token?: string, method = 'POST'): Promise<{ status: number; data: Record<string, any> }> {
  const r = await fetch(`${API}${p}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: r.status, data: (await r.json()) as Record<string, any> };
}

async function signup(name: string): Promise<string> {
  const r = await post('/signup', { email: `${name.toLowerCase()}@example.test`, password: 'wanderpass123', name });
  expect(r.status).toBe(200);
  return r.data.token as string;
}

/** resolves with the first value `pick` returns that isn't undefined (checked on every call of the hook) */
function until<T>(ms: number, what: string, hook: (fire: (v: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out waiting for ${what}`)), ms);
    hook((v) => {
      clearTimeout(t);
      resolve(v);
    });
  });
}

const fakeState = (round: number, turn: number): GameState => ({ version: 1, round, turn, campaign: 'alembic', mode: 'rivals', players: [], log: [], events: [] }) as unknown as GameState;

beforeAll(async () => {
  if (!HAVE_SERVER) return;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wl-net-test-'));
  proc = spawn(process.execPath, [path.join(SERVER_DIR, 'server', 'index.js')], { cwd: SERVER_DIR, env: { ...process.env, PORT: String(PORT), DATA_DIR: dir }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`${API}/ping`);
      if (r.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Shoallhell server did not start');
}, 15000);

afterAll(() => {
  proc?.kill();
  try {
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    /* temp */
  }
});

describe.skipIf(!HAVE_SERVER)('netsync (host + 2 guests through the Shoallhell relay, 100–300 ms lag)', () => {
  it('saves and loads the Wander Lands profile with a revision check', async () => {
    const tok = await signup('Saver');
    const empty = await fetch(`${API}/wl/me`, { headers: { Authorization: `Bearer ${tok}` } }).then((r) => r.json());
    expect(empty.rev).toBe(0);
    expect(empty.profile).toBeNull();
    const cloud = { v: 1, json: JSON.stringify({ updated: 5, look: look('Saver', 1) }), updated: 5, progress: 2, device: 'test' };
    const r1 = await post('/wl/profile', { profile: cloud, rev: 0 }, tok, 'PUT');
    expect(r1.status).toBe(200);
    expect(r1.data.rev).toBe(1);
    expect(r1.data.savedAt).toBeGreaterThan(0);
    const stale = await post('/wl/profile', { profile: cloud, rev: 0 }, tok, 'PUT');
    expect(stale.status).toBe(409);
    expect(stale.data.profile.progress).toBe(2);
  });

  it('refuses to open a table without an account', async () => {
    await expect(Room.host('Nobody', look('Nobody', 0), { server: ORIGIN, token: 'nope' })).rejects.toThrow(/Sign in/);
  });

  it('lobby → state → intents → state, and a dropped guest gets its seat back', async () => {
    const [tH, tA, tB] = await Promise.all([signup('Hosty'), signup('Ana'), signup('Bo')]);
    const opts = (token: string) => ({ server: ORIGIN, token, lag: LAG });

    const host = await Room.host('Hosty', look('Hosty', 0x884422), opts(tH));
    expect(host.isHost).toBe(true);
    expect(host.mySeat).toBe(0);
    expect(host.code).toMatch(/^\d{4,6}$/);

    const intents: { seat: number; act: Action }[] = [];
    host.onIntent = (seat, act) => intents.push({ seat, act });
    const hostPres: { seat: number; p: Presence }[] = [];
    host.onPresence = (seat, p) => hostPres.push({ seat, p });

    const a = await Room.join(host.code, 'Ana', look('Ana', 0x2266aa), opts(tA));
    const b = await Room.join(host.code, 'Bo', look('Bo', 0x22aa66), opts(tB));
    expect(a.mySeat).toBe(1);
    expect(b.mySeat).toBe(2);
    expect(a.isHost).toBe(false);

    // everyone sees the same three chairs, with names and looks
    await until<void>(4000, 'members on every side', (fire) => {
      const check = (): void => {
        const ok = [host, a, b].every((r) => r.members().length === 3 && r.members().every((m) => m.connected));
        if (ok) fire();
      };
      for (const r of [host, a, b]) r.onMembers = check;
      check();
    });
    for (const r of [host, a, b]) {
      expect(r.members().map((m) => [m.seat, m.name])).toEqual([
        [0, 'Hosty'],
        [1, 'Ana'],
        [2, 'Bo'],
      ]);
      expect(r.members()[1].look.outfitColor).toBe(0x2266aa);
    }

    // lobby phase: no game yet, lobby data only
    const lobbyA = until<unknown>(4000, 'lobby at A', (fire) => (a.onState = (g, lobby) => g === null && fire(lobby)));
    const lobbyB = until<unknown>(4000, 'lobby at B', (fire) => (b.onState = (g, lobby) => g === null && fire(lobby)));
    host.sendState(null, { campaign: 'alembic', mode: 'rivals', picks: { 0: 'tinker' } });
    expect(await lobbyA).toEqual({ campaign: 'alembic', mode: 'rivals', picks: { 0: 'tinker' } });
    expect(await lobbyB).toEqual({ campaign: 'alembic', mode: 'rivals', picks: { 0: 'tinker' } });

    // the game starts: a burst of states arrives in order, the newest wins
    const seenA: number[] = [];
    const seenB: number[] = [];
    a.onState = (g) => g && seenA.push(g.turn);
    b.onState = (g) => g && seenB.push(g.turn);
    for (let t = 0; t < 5; t++) host.sendState(fakeState(1, t));
    await until<void>(5000, 'states at guests', (fire) => {
      const iv = setInterval(() => seenA.at(-1) === 4 && seenB.at(-1) === 4 && (clearInterval(iv), fire()), 20);
    });
    expect(seenA).toEqual([...seenA].sort((x, y) => x - y));

    // guest intents reach the host with the right seat, in order
    a.sendIntent({ a: 'move', to: { q: 1, r: 0, s: 0 } });
    a.sendIntent({ a: 'endTurn' });
    b.sendIntent({ a: 'camp' });
    await until<void>(5000, 'intents at host', (fire) => {
      const iv = setInterval(() => intents.length >= 3 && (clearInterval(iv), fire()), 20);
    });
    expect(intents.filter((i) => i.seat === 1).map((i) => i.act.a)).toEqual(['move', 'endTurn']);
    expect(intents.find((i) => i.seat === 2)?.act).toEqual({ a: 'camp' });

    // a refused intent comes back to that guest only, in plain words
    let bRejected = '';
    b.onReject = (e) => (bRejected = e);
    const rejA = until<string>(4000, 'reject at A', (fire) => (a.onReject = (e) => fire(e)));
    host.sendReject(1, 'Not your turn just now.');
    expect(await rejA).toBe('Not your turn just now.');
    await new Promise((r) => setTimeout(r, 400));
    expect(bRejected).toBe('');

    // the host's answer reaches both guests
    const gotA = until<GameState>(4000, 'answer at A', (fire) => (a.onState = (g) => g && g.round === 2 && fire(g)));
    const gotB = until<GameState>(4000, 'answer at B', (fire) => (b.onState = (g) => g && g.round === 2 && fire(g)));
    host.sendState(fakeState(2, 1));
    expect((await gotA).turn).toBe(1);
    expect((await gotB).turn).toBe(1);

    // presence: head look is throttled (~8/s), emotes go straight through, everyone else sees them
    const presB: { seat: number; p: Presence }[] = [];
    b.onPresence = (seat, p) => presB.push({ seat, p });
    const t0 = Date.now();
    for (let i = 0; i < 20; i++) a.sendPresence({ head: { yaw: i / 20, pitch: 0 } });
    a.sendPresence({ emote: 'wave' });
    await until<void>(5000, 'presence at B', (fire) => {
      const iv = setInterval(() => {
        const heads = presB.filter((x) => x.p.head);
        if (heads.at(-1)?.p.head?.yaw === 19 / 20 && presB.some((x) => x.p.emote === 'wave')) {
          clearInterval(iv);
          fire();
        }
      }, 20);
    });
    expect(Date.now() - t0).toBeLessThan(3000);
    const heads = presB.filter((x) => x.p.head);
    expect(heads.length).toBeLessThanOrEqual(3); // 20 head moves in a burst become a couple of sends
    expect(presB.every((x) => x.seat === 1)).toBe(true);
    expect(hostPres.some((x) => x.seat === 1 && x.p.emote === 'wave')).toBe(true);

    // A's connection drops: it reconnects by itself, keeps seat 1 and gets the current table again
    const backState = until<GameState>(8000, 'state after reconnect', (fire) => (a.onState = (g) => g && fire(g)));
    a.dropConnection();
    const g = await backState;
    expect(g.round).toBe(2);
    expect(a.mySeat).toBe(1);
    await until<void>(4000, 'A online again at host', (fire) => {
      const iv = setInterval(() => host.members().find((m) => m.seat === 1)?.connected && (clearInterval(iv), fire()), 20);
    });

    // B presses Leave (the chair is freed) and joins again: it takes the lowest free chair, 2 again
    b.leave();
    const b2 = await Room.join(host.code, 'Bo', look('Bo', 0x22aa66), opts(tB));
    expect(b2.mySeat).toBe(2);
    const c2 = until<GameState>(4000, 'state at B2', (fire) => (b2.onState = (s) => s && s.round === 3 && fire(s)));
    host.sendState(fakeState(3, 0));
    expect((await c2).round).toBe(3);

    // a refresh (the socket just disappears, no Leave) keeps the chair for the same account
    const a2 = await Room.join(host.code, 'Ana', look('Ana', 0x2266aa), opts(tA));
    expect(a2.mySeat).toBe(1);
    a.leave();

    // the host's connection drops: it reclaims the room by itself and the table carries on
    const away: boolean[] = [];
    b2.onHostAway = (x) => away.push(x);
    host.dropConnection();
    await until<void>(8000, 'host back', (fire) => {
      const iv = setInterval(() => away.includes(false) && (clearInterval(iv), fire()), 20);
    });
    const after = until<GameState>(4000, 'state after host reconnect', (fire) => (b2.onState = (s) => s && s.round === 4 && fire(s)));
    host.sendState(fakeState(4, 0));
    expect((await after).round).toBe(4);

    // the host leaves: guests are told
    const goneA = until<unknown>(4000, 'host left at A2', (fire) => (a2.onState = (s, lobby) => s === null && fire(lobby)));
    const goneB = until<unknown>(4000, 'host left at B2', (fire) => (b2.onState = (s, lobby) => s === null && fire(lobby)));
    host.leave();
    expect(await goneA).toMatchObject({ hostLeft: true });
    expect(await goneB).toMatchObject({ hostLeft: true });
    a2.leave();
    b2.leave();
  }, 30000);
});
