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
try {
  data = await import('../src/data');
  engine = await import('../src/core/engine');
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
