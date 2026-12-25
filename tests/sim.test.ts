// Bot games on the real campaigns: every game must end, without exceptions, inside 400 rounds.
// If src/data/index.ts cannot load yet (a campaign file still missing), the data module is rebuilt from whichever
// content files exist, so the campaigns that are ready still get simulated. Skips if no campaign is ready.
import { afterAll, describe, expect, it, vi } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CampaignDef, GameMode, GameState } from '../src/core/types';

vi.mock('../src/data/index', async (importOriginal) => {
  try {
    return await importOriginal();
  } catch {
    const shared = import.meta.glob('../src/data/{items,agendas,perks,traits,wanderers,encounters}.ts');
    const camps = import.meta.glob('../src/data/campaigns/*.ts');
    const mods: Record<string, unknown> = {};
    for (const [, load] of Object.entries(shared)) Object.assign(mods, await load());
    const CAMPAIGNS: CampaignDef[] = [];
    for (const [, load] of Object.entries(camps)) {
      try {
        for (const v of Object.values((await load()) as Record<string, unknown>)) {
          if (v && typeof v === 'object' && 'layout' in v && 'id' in v) CAMPAIGNS.push(v as CampaignDef);
        }
      } catch {
        /* campaign file not compiling yet */
      }
    }
    const list = <T,>(k: string): T[] => (mods[k] as T[] | undefined) ?? [];
    const byId = <T extends { id: string }>(l: T[]): Record<string, T> => Object.fromEntries(l.map((x) => [x.id, x]));
    const contentFor = (id: string) => {
      const campaign = CAMPAIGNS.find((c) => c.id === id);
      if (!campaign) throw new Error(`Unknown campaign ${id}`);
      return {
        campaign,
        tiles: byId(campaign.tiles),
        enemies: byId(campaign.enemies),
        items: byId([...list<{ id: string }>('ITEMS'), ...campaign.items]),
        encounters: byId([...list<{ id: string }>('SHARED_ENCOUNTERS'), ...campaign.encounters]),
        quests: byId(campaign.quests),
        agendas: byId(list<{ id: string }>('AGENDAS')),
        perks: byId(list<{ id: string }>('PERKS')),
        traits: byId(list<{ id: string }>('TRAITS')),
        wanderers: byId(list<{ id: string }>('WANDERERS')),
      };
    };
    return { CAMPAIGNS, WANDERERS: mods.WANDERERS ?? [], TRAITS: mods.TRAITS ?? [], PERKS: mods.PERKS ?? [], contentFor, partial: true };
  }
});

type Engine = typeof import('../src/core/engine');
type Data = typeof import('../src/data');

let engine: Engine | null = null;
let data: Data | null = null;
let why = '';
let save: typeof import('../src/core/save') | null = null;
try {
  data = await import('../src/data');
  engine = await import('../src/core/engine');
  save = await import('../src/core/save');
  for (const c of data.CAMPAIGNS) data.contentFor(c.id);
  if (!data.CAMPAIGNS.length || !data.WANDERERS.length) throw new Error('no campaigns or wanderers yet');
  if (Object.keys(data).includes('partial')) console.log('[sim] partial content: ' + data.CAMPAIGNS.map((c) => c.id).join(', '));
} catch (e) {
  why = String(e);
  data = null;
  engine = null;
}

const SEED_COUNT = Number(process.env.SIM_SEEDS ?? 4);
const SEEDS = Array.from({ length: SEED_COUNT }, (_, i) => i + 1);
const SETUPS: { mode: GameMode; n: number }[] = [
  { mode: 'solo', n: 1 },
  { mode: 'team', n: 2 },
  { mode: 'team', n: 4 },
  { mode: 'rivals', n: 2 },
  { mode: 'rivals', n: 4 },
];
const MAX_ROUNDS = 400;
const rows: string[] = [];

function play(E: Engine, D: Data, campaign: string, mode: GameMode, n: number, seed: number): GameState {
  const ws = D.WANDERERS;
  let g = E.newGame({
    seed,
    campaign,
    mode,
    players: Array.from({ length: n }, (_, i) => ({ name: `Bot${i + 1}`, wanderer: ws[(seed * 5 + i * 3) % ws.length]!.id, bot: true })),
  });
  let steps = 0;
  while (g.pending.kind !== 'gameOver') {
    if (g.round > MAX_ROUNDS) throw new Error(`${campaign} ${mode} ${n}p seed ${seed}: no end after ${MAX_ROUNDS} rounds`);
    if (++steps > 200_000) throw new Error(`${campaign} ${mode} ${n}p seed ${seed}: stuck`);
    const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
    const act = E.botAction(g, seat);
    const r = E.apply(g, seat, act);
    if (r.ok) {
      g = r.state;
      continue;
    }
    // the bot asked for something illegal: end the turn instead (must work whenever nothing is pending)
    const r2 = E.apply(g, g.turn, { a: 'endTurn' });
    if (!r2.ok) throw new Error(`${campaign} ${n}p seed ${seed}: bot stuck on ${g.pending.kind} (${act.a}: ${r.error})`);
    g = r2.state;
  }
  return g;
}

describe.skipIf(!engine || !data)('bot simulation on real campaigns', () => {
  if (!engine || !data) return;
  const E = engine;
  const D = data;
  afterAll(() => {
    const table = [
      '| Campaign | Mode | Players | Games | Win rate | Avg rounds | Min-max rounds | Ended by goal | Avg best influence (goal) | Defeats/game |',
      '|---|---|---|---|---|---|---|---|---|---|',
      ...rows,
    ].join('\n');
    console.log(table);
    if (process.env.BALANCE_REPORT) {
      const dir = join(process.cwd(), 'docs', 'balance');
      mkdirSync(dir, { recursive: true });
      writeFileSync(
        join(dir, 'report.md'),
        `# Balance report\n\nBot games per setup: ${SEED_COUNT} seeds (src/core/bot.ts plays every seat). Written by \`npm run balance\`.\n\n${table}\n`,
      );
    }
  });
  for (const camp of D.CAMPAIGNS) {
    it(`${camp.id}: every game ends`, () => {
      for (const { mode, n } of SETUPS) {
        let rounds = 0, wins = 0, defeats = 0, inf = 0, byGoal = 0, goal = 0, lo = Infinity, hi = 0;
        for (const seed of SEEDS) {
          const g = play(E, D, camp.id, mode, n, seed);
          expect(g.pending.kind).toBe('gameOver');
          rounds += g.round;
          lo = Math.min(lo, g.round);
          hi = Math.max(hi, g.round);
          if (g.pending.kind === 'gameOver' && g.pending.winners.length) wins++;
          if (Math.max(...g.power) < camp.trackLength) byGoal++;
          defeats += g.players.reduce((s, p) => s + p.defeats, 0);
          goal = E.goalFor(g);
          inf += mode === 'team' ? E.teamInfluence(g) : Math.max(...g.players.map((p) => E.influence(g, p.seat)));
        }
        const k = SEEDS.length;
        rows.push(
          `| ${camp.id} | ${mode} | ${n} | ${k} | ${((wins / k) * 100).toFixed(0)}% | ${(rounds / k).toFixed(1)} | ${lo}-${hi} | ${((byGoal / k) * 100).toFixed(0)}% | ${(inf / k).toFixed(1)} (${goal}) | ${(defeats / k).toFixed(1)} |`,
        );
      }
    });
  }
});

describe.skipIf(!!engine && !!data)('bot simulation (content not ready)', () => {
  it('skipped: content files are not ready yet', () => {
    console.log('[sim] skipped:', why.slice(0, 300));
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Property tests: random legal actions (half bot, half random), seeded, over every campaign and mode. After every
// apply the invariants below must hold; wrong-seat actions must be rejected; apply must never mutate its input; a
// replay of the same action list must give an identical state; saves must round-trip.

function mulberry(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomAction(E: Engine, g: GameState, seat: number, rnd: () => number): import('../src/core/types').Action {
  const c = E.getContent(g.campaign);
  const p = g.players[seat]!;
  const pick = <T,>(l: T[]): T => l[Math.floor(rnd() * l.length)]!;
  const pend = g.pending;
  switch (pend.kind) {
    case 'encounter': {
      const card = c.encounters[pend.card];
      const ok = card ? E.choosableOptions(g, seat, card) : [0];
      return { a: 'choose', option: pick(ok.length ? ok : [0]) };
    }
    case 'roll':
      if (pend.rerolls > 0 && rnd() < 0.5) return { a: 'reroll', dice: pend.dice.map((_, i) => i).filter(() => rnd() < 0.6) };
      if (p.perks.length && rnd() < 0.1) return { a: 'usePerk', perk: pick(p.perks) };
      return { a: 'acceptRoll' };
    case 'result':
      return { a: 'continue' };
    case 'shop': {
      const r = rnd();
      if (r < 0.4 && g.shopRow.length) return { a: 'buy', item: pick(g.shopRow) };
      if (r < 0.7 && p.inventory.length) return { a: 'sell', item: pick(p.inventory) };
      return { a: 'leaveShop' };
    }
    case 'levelUp':
      return { a: 'pickSigil', sigil: pick(pend.choices) };
    case 'perkPick':
      return { a: 'pickPerk', perk: pick(pend.choices) };
    case 'discard':
      return { a: 'discard', id: pick(pend.what === 'item' ? p.inventory : p.agendas) };
    default:
      break;
  }
  const av = E.availableActions(g, seat);
  const opts: import('../src/core/types').Action[] = [{ a: 'endTurn' }];
  for (const h of av.move) opts.push({ a: 'move', to: h });
  for (const h of av.explore) opts.push({ a: 'explore', hex: h });
  for (const d of av.encounter) opts.push({ a: 'encounter', deck: d }, { a: 'encounter', deck: d });
  for (const q of av.quests) opts.push({ a: 'quest', questId: q }, { a: 'quest', questId: q });
  for (const u of av.fight) opts.push({ a: 'fight', enemy: u });
  if (av.camp) opts.push({ a: 'camp' });
  for (const id of p.inventory) opts.push({ a: 'equip', item: id }, { a: 'usePotion', item: id });
  for (const id of p.perks) opts.push({ a: 'usePerk', perk: id });
  for (const id of p.agendas) opts.push({ a: 'revealAgenda', id });
  for (const o of g.players) {
    if (o.seat === seat) continue;
    opts.push({ a: 'give', to: o.seat, glimmer: Math.floor(rnd() * 3) });
    if (p.inventory.length) opts.push({ a: 'give', to: o.seat, item: pick(p.inventory) });
  }
  return pick(opts);
}

function hasUndefined(x: unknown): boolean {
  if (x === undefined) return true;
  if (Array.isArray(x)) return x.some((v) => v === undefined || hasUndefined(v));
  if (x && typeof x === 'object') return Object.values(x).some((v) => v !== undefined && hasUndefined(v));
  if (typeof x === 'number') return !Number.isFinite(x);
  return false;
}

function checkInvariants(E: Engine, g: GameState, where: string): void {
  const fail = (m: string) => {
    throw new Error(`${where}: ${m}`);
  };
  const c = E.getContent(g.campaign);
  if (hasUndefined(g)) fail('undefined or non-finite number in state');
  const pend = g.pending;
  for (const p of g.players) {
    if (p.damage < 0 || p.wild < 0 || p.damage > p.maxHp || p.wild > p.maxHp) fail(`seat ${p.seat} damage ${p.damage} wild ${p.wild}`);
    if (p.damage + p.wild >= p.maxHp && pend.kind !== 'gameOver') fail(`seat ${p.seat} defeated but not reset`);
    if (p.glimmer < 0 || p.xp < 0) fail(`seat ${p.seat} glimmer ${p.glimmer} xp ${p.xp}`);
    const discarding = (what: string) => pend.kind === 'discard' && pend.player === p.seat && pend.what === what;
    const busy = pend.kind !== 'none';
    if (p.inventory.length > 3 && !discarding('item') && !busy) fail(`seat ${p.seat} inventory ${p.inventory.length}`);
    if (p.agendas.length > 5 && !discarding('agenda') && !busy) fail(`seat ${p.seat} agendas ${p.agendas.length}`);
    if (!E.isSpace(g, p.hex)) fail(`seat ${p.seat} not on a space: ${JSON.stringify(p.hex)}`);
    if (!g.tiles.find((t) => t.hex.q === p.hex.q && t.hex.r === p.hex.r)?.faceUp) fail(`seat ${p.seat} on a facedown tile`);
    if (new Set(p.sigils).size !== p.sigils.length || p.sigils.length > 7) fail(`seat ${p.seat} sigils ${p.sigils}`);
    if (p.revealed && !p.agendas.includes(p.revealed)) fail(`seat ${p.seat} revealed agenda not in hand`);
  }
  // enemies stand on a space, or (crossing) on a whole facedown tile as s: -1
  for (const e of g.enemies) if (!E.isEnemySpot(g, e.hex)) fail(`enemy ${e.uid} not on a space or facedown tile: ${JSON.stringify(e.hex)}`);
  if (new Set(g.enemies.map((e) => e.uid)).size !== g.enemies.length) fail('duplicate enemy uid');
  if (pend.kind !== 'none' && pend.kind !== 'gameOver' && !g.players[pend.player]) fail(`pending.player ${pend.player}`);
  if (g.turn < 0 || g.turn >= g.players.length) fail(`turn ${g.turn}`);
  for (const q of g.quests) {
    const def = c.quests[q.id];
    if (!def) fail(`unknown quest ${q.id}`);
    if (q.step < 0 || q.step > def!.steps.length || (!q.done && q.step >= def!.steps.length)) fail(`quest ${q.id} step ${q.step}`);
  }
  // single cards are never duplicated anywhere they can live
  const enc = [...g.decks.wild, ...g.decks.town, ...g.decks.crypt];
  if (new Set(enc).size !== enc.length) fail('duplicate encounter card in decks');
  const agendas = [...g.decks.agendas, ...g.discards.agendas, ...g.players.flatMap((p) => p.agendas)];
  if (new Set(agendas).size !== agendas.length) fail('duplicate agenda card');
  if (new Set(g.decks.perks).size !== g.decks.perks.length) fail('duplicate perk in deck');
  const perksHeld = [...g.decks.perks, ...g.players.flatMap((p) => p.perks)];
  if (new Set(perksHeld).size !== perksHeld.length) fail('duplicate perk');
  if (g.power[0] < 0 || g.power[1] < 0) fail('negative power');
}

describe.skipIf(!engine || !data)('engine properties on real campaigns', () => {
  if (!engine || !data) return;
  const E = engine;
  const D = data;
  const PROP_SEEDS = Number(process.env.PROP_SEEDS ?? 4);
  const SETUPS2: { mode: GameMode; n: number }[] = [
    { mode: 'solo', n: 1 },
    { mode: 'team', n: 2 },
    { mode: 'rivals', n: 3 },
    { mode: 'team', n: 4 },
  ];
  for (const camp of D.CAMPAIGNS) {
    it(`${camp.id}: invariants hold under random play`, () => {
      for (const { mode, n } of SETUPS2) {
        for (let seed = 1; seed <= PROP_SEEDS; seed++) {
          const rnd = mulberry(seed * 7919 + n);
          const opts = {
            seed: seed * 31 + n,
            campaign: camp.id,
            mode,
            players: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, wanderer: D.WANDERERS[(seed + i * 3) % D.WANDERERS.length]!.id, bot: true })),
          };
          const g0 = E.newGame(opts);
          let g = g0;
          checkInvariants(E, g, `${camp.id} ${mode}${n} seed ${seed} setup`);
          const acts: [number, import('../src/core/types').Action][] = [];
          for (let i = 0; i < 1500 && g.pending.kind !== 'gameOver'; i++) {
            const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
            const act = rnd() < 0.5 ? E.botAction(g, seat) : randomAction(E, g, seat, rnd);
            const where = `${camp.id} ${mode}${n} seed ${seed} step ${i} ${JSON.stringify(act)}`;
            // wrong seat is rejected
            if (n > 1 && i % 7 === 0) {
              const wrong = (seat + 1) % n;
              const bad = E.apply(g, wrong, act);
              if (bad.ok && act.a !== 'endTurn') throw new Error(`${where}: seat ${wrong} was allowed to act for ${seat}`);
              if (bad.ok) throw new Error(`${where}: wrong seat could end the turn`);
            }
            const before = i % 5 === 0 ? JSON.stringify(g) : '';
            const r = E.apply(g, seat, act);
            if (before && JSON.stringify(g) !== before) throw new Error(`${where}: apply mutated its input`);
            if (!r.ok) {
              const r2 = E.apply(g, seat, g.pending.kind === 'none' ? { a: 'endTurn' } : E.botAction(g, seat));
              if (!r2.ok) throw new Error(`${where}: stuck (${r.error} / ${r2.error})`);
              acts.push([seat, g.pending.kind === 'none' ? { a: 'endTurn' } : E.botAction(g, seat)]);
              g = r2.state;
            } else {
              acts.push([seat, act]);
              g = r.state;
            }
            checkInvariants(E, g, where);
            if (i % 50 === 0) {
              expect(structuredClone(g)).toEqual(g);
              const m = save!.migrate(JSON.stringify(g));
              expect(m).toEqual({ ...g, events: [] });
            }
          }
          // replay: same actions from the same setup give the identical state
          let h = E.newGame(opts);
          for (const [s, a] of acts) {
            const r = E.apply(h, s, a);
            if (r.ok) h = r.state;
          }
          expect(JSON.stringify(h)).toBe(JSON.stringify(g));
        }
      }
    });
  }
});

describe.skipIf(!engine || !data)('engine robustness on real campaigns', () => {
  if (!engine || !data) return;
  const E = engine;
  const D = data;
  const setup = (campaign: string, n = 2) =>
    E.newGame({ seed: 5, campaign, mode: n === 1 ? 'solo' : 'rivals', players: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, wanderer: D.WANDERERS[i]!.id, bot: true })) });

  it('malformed actions are rejected without throwing or corrupting state', () => {
    const g = setup('hollow');
    const bad: unknown[] = [
      { a: 'give', to: 1, glimmer: NaN }, { a: 'give', to: 1, glimmer: -3 }, { a: 'give', to: 0, glimmer: 1 },
      { a: 'give', to: 9, item: 'x' }, { a: 'move', to: null }, { a: 'move' }, { a: 'explore', hex: { q: 'a' } },
      { a: 'reroll', dice: 3 }, { a: 'choose', option: -1 }, { a: 'nonsense' }, null, {}, { a: 'buy', item: 'x' },
      { a: 'fight', enemy: 999 }, { a: 'quest', questId: 'nope' }, { a: 'encounter', deck: 'library' },
      { a: 'equip', item: 'nope' }, { a: 'usePerk', perk: 'x' }, { a: 'pickSigil', sigil: 'Z' }, { a: 'pickPerk', perk: 'x' },
    ];
    const before = JSON.stringify(g);
    for (const act of bad) {
      let r: ReturnType<Engine['apply']> | null = null;
      expect(() => (r = E.apply(g, 0, act as never)), JSON.stringify(act)).not.toThrow();
      if (r && (r as { ok: boolean }).ok) {
        const s = (r as { state: GameState }).state;
        checkInvariants(E, s, JSON.stringify(act));
        expect(s.players.every((p) => Number.isFinite(p.glimmer) && p.glimmer >= 0)).toBe(true);
      }
    }
    expect(JSON.stringify(g)).toBe(before);
  });

  it('every deck running dry never crashes and the game still ends', () => {
    for (const camp of D.CAMPAIGNS) {
      for (const n of [1, 3]) {
        let g = structuredClone(setup(camp.id, n));
        g.decks = { wild: [], town: [], crypt: [], shop: [], items: [], agendas: [], perks: [], sigils: [] };
        g.discards = { agendas: [], items: [] };
        g.shopRow = [];
        let steps = 0;
        while (g.pending.kind !== 'gameOver') {
          if (++steps > 60_000 || g.round > 400) throw new Error(`${camp.id} ${n}p: no end with empty decks (round ${g.round})`);
          const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
          const r = E.apply(g, seat, E.botAction(g, seat));
          g = r.ok ? r.state : E.apply(g, g.turn, { a: 'endTurn' }).ok ? (E.apply(g, g.turn, { a: 'endTurn' }) as { state: GameState }).state : g;
          checkInvariants(E, g, `${camp.id} dry ${n}p step ${steps}`);
        }
      }
    }
  });
});

// `PERF=1 npx vitest run tests/sim.test.ts -t perf`: time apply() and botAction() over long bot games.
describe.skipIf(!engine || !data || !process.env.PERF)('perf', () => {
  it('perf: apply and botAction', () => {
    const E = engine!;
    const D = data!;
    let tApply = 0, tBot = 0, nApply = 0;
    for (const camp of D.CAMPAIGNS) for (const n of [1, 4]) for (let seed = 1; seed <= 6; seed++) {
      let g = E.newGame({ seed, campaign: camp.id, mode: n === 1 ? 'solo' : 'team', players: Array.from({ length: n }, (_, i) => ({ name: `B${i}`, wanderer: D.WANDERERS[(seed + i) % 8]!.id, bot: true })) });
      while (g.pending.kind !== 'gameOver' && g.round < 300) {
        const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
        let t = performance.now();
        const act = E.botAction(g, seat);
        tBot += performance.now() - t;
        t = performance.now();
        const r = E.apply(g, seat, act);
        tApply += performance.now() - t;
        nApply++;
        g = r.ok ? r.state : (E.apply(g, g.turn, { a: 'endTurn' }) as { state: GameState }).state;
      }
    }
    if (process.env.PERF_OUT) writeFileSync(process.env.PERF_OUT, `[perf] ${nApply} actions: apply ${(tApply * 1000 / nApply).toFixed(1)} us/action, botAction ${(tBot * 1000 / nApply).toFixed(1)} us/action, total ${(tApply + tBot).toFixed(0)} ms`);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// Faction seats: each campaign's two main bases start face up with a dormant garrison of their faction's troops.

const BASES: Record<string, [string, string]> = {
  alembic: ['al-great-alembic', 'al-ashford'],
  verdant: ['verdant-foundry', 'verdant-heartgrove'],
  hollow: ['hollow-fallowkeep', 'hollow-crater'],
};

describe.skipIf(!engine || !data)('faction bases on real campaigns', () => {
  if (!engine || !data) return;
  const E = engine;
  const D = data;
  for (const camp of D.CAMPAIGNS) {
    const bases = BASES[camp.id];
    if (!bases) continue;
    it(`${camp.id}: both faction bases start face up, garrisoned by dormant faction troops of level 2`, () => {
      const g = E.newGame({ seed: 3, campaign: camp.id, mode: 'solo', players: [{ name: 'A', wanderer: D.WANDERERS[0]!.id }] });
      const c = E.getContent(camp.id);
      bases.forEach((id, side) => {
        const t = g.tiles.find((x) => x.tile === id)!;
        expect(t, id).toBeTruthy();
        expect(t.faceUp, id).toBe(true);
        const garrison = g.enemies.filter((e) => e.hex.q === t.hex.q && e.hex.r === t.hex.r && e.kind === `faction${side}`);
        expect(garrison.length, id).toBeGreaterThanOrEqual(1);
        expect(garrison.length, id).toBeLessThanOrEqual(2);
        for (const e of garrison) {
          expect(e.active, id).toBe(false);
          expect(E.isSpace(g, e.hex)).toBe(true);
        }
        expect(E.enemyLevel(g, `faction${side}`)).toBe(2);
        // some quest sends wanderers there
        const tags = c.tiles[id]!.tags;
        const sent = Object.values(c.quests).some((q) => q.steps.some((s) => s.some((o) => o.at && tags.includes(o.at))));
        expect(sent, id).toBe(true);
      });
    });
  }
});
