import { describe, expect, it, vi } from 'vitest';

// The engine falls back to src/data's contentFor(); stub it so these tests never load the real content files.
vi.mock('../src/data/index', () => ({
  contentFor: (id: string) => {
    throw new Error(`no real content in unit tests (${id})`);
  },
}));

import {
  apply, availableActions, rerollsLeft, encounterLevel, levelEffects, botAction, enemyLevel, enemyTarget, explorable, fightable, influence, isDefeated, isEnemySpot, isSpace, legalMoves, movePerAction, blockedHere,
  newGame, registerContent, runEffects, spaceGraph, teamInfluence, goalFor,
} from '../src/core/engine';
import { migrate, SAVE_VERSION } from '../src/core/save';
import { spaceFeatures, spawnSpace } from '../src/core/spaces';
import type { SpaceFeature } from '../src/core/spaces';
import type { Action, GameMode, GameState, Hex, Pending, Pos } from '../src/core/types';
import { FIX, fixtureContent } from './fixture';
import { CAMP_HEAL, ENEMY_STEPS, SWIFT_STEPS, X_BASE, X_MAX, MOVE_SPACES, SLOW_GROUND_COST, WILD_GROUND, QUEST_AGENDA_DRAW, goalForMode, RIVAL_GOALS, SOLO_GOAL, TEAM_GOAL_BASE, TEAM_GOAL_PER_PLAYER } from '../src/data/balance';

registerContent(FIX, fixtureContent());

function start(players = 2, mode: GameMode = 'rivals', seed = 7): GameState {
  const names = ['Ada', 'Bo', 'Cy', 'Di'];
  return newGame({
    seed,
    campaign: FIX,
    mode,
    players: Array.from({ length: players }, (_, i) => ({ name: names[i]!, wanderer: i % 2 ? 'sage' : 'brawler' })),
  });
}
function ok(g: GameState, seat: number, act: Action): GameState {
  const r = apply(g, seat, act);
  if (!r.ok) throw new Error(`${act.a}: ${r.error}`);
  return r.state;
}
/** Answer the waiting fight or test roll with these die faces (indices into DIE_FACES). */
function answer(g: GameState, seat: number, faces: number[]): GameState {
  const r = clone(g);
  if (r.pending.kind !== 'roll') throw new Error(`no roll waiting (${r.pending.kind})`);
  r.pending.dice = [...faces];
  return ok(r, seat, { a: 'acceptRoll' });
}
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
function err(g: GameState, seat: number, act: Action): string {
  const r = apply(g, seat, act);
  if (r.ok) throw new Error(`${act.a} should have failed`);
  return r.error;
}
const h = (q: number, r: number): Hex => ({ q, r });
const sortHex = (l: Hex[]) => l.map((x) => `${x.q},${x.r}`).sort();
const sortPos = (l: Pos[]) => l.map((x) => `${x.q},${x.r},${x.s}`).sort();
/** A space of a fixture tile, by tile id (see tests/fixture.ts for the layout and space counts). */
function P(tile: string, s: number): Pos {
  const l = fixtureContent().campaign.layout.find((x) => x.tile === tile)!;
  return { q: l.hex.q, r: l.hex.r, s };
}
const FC = fixtureContent();
const key3 = (p: Pos): string => `${p.q},${p.r},${p.s}`;
const fromKey = (k: string): Pos => {
  const [q, r, s] = k.split(',').map(Number) as [number, number, number];
  return { q, r, s };
};
/** What is on a fixture space (from spaceFeatures, so tests never assume a layout). */
function feat(p: Pos): SpaceFeature {
  const l = FC.campaign.layout.find((x) => x.hex.q === p.q && x.hex.r === p.r)!;
  return spaceFeatures(FC.tiles[l.tile]!)[p.s]!;
}
const faceUp = (g: GameState, p: Pos): boolean => !!g.tiles.find((t) => t.hex.q === p.q && t.hex.r === p.r)?.faceUp;
const faceUpSpaces = (g: GameState): Pos[] => [...spaceGraph(g).keys()].map(fromKey).filter((p) => faceUp(g, p));
const faceDownSpace = (g: GameState): Pos => [...spaceGraph(g).keys()].map(fromKey).find((p) => !faceUp(g, p))!;
/** The space of a fixture tile holding this encounter icon. */
/** The facedown tiles that touch a space (what exploring from it may flip). */
function touchedHidden(g: GameState, p: Pos): Hex[] {
  const out = new Map<string, Hex>();
  for (const n of spaceGraph(g).get(key3(p)) ?? []) if (!faceUp(g, n)) out.set(`${n.q},${n.r}`, { q: n.q, r: n.r });
  return [...out.values()];
}
/** Stand on a face-up space that touches this facedown tile. */
function standTouching(g: GameState, seat: number, tile: Hex): void {
  const at = faceUpSpaces(g).find((p) => touchedHidden(g, p).some((x) => x.q === tile.q && x.r === tile.r));
  if (!at) throw new Error(`no face-up space touches ${tile.q},${tile.r}`);
  g.players[seat]!.hex = at;
}

function iconSpace(tile: string, icon: 'wild' | 'town' | 'crypt'): Pos {
  return P(tile, spaceFeatures(FC.tiles[tile]!).findIndex((f) => f.icon === icon));
}
/** Two touching face-up spaces matching a test (throws if the fixture has none). */
function touchingPair(g: GameState, test: (a: Pos, b: Pos) => boolean): [Pos, Pos] {
  for (const a of faceUpSpaces(g)) for (const b of spaceGraph(g).get(key3(a))!) if (faceUp(g, b) && test(a, b)) return [a, b];
  throw new Error('no such pair in the fixture');
}
/** The movement rule written out independently: cheapest cost to each face-up space (awake hostile enemies stop you). */
function refReach(g: GameState, from: Pos, slow = SLOW_GROUND_COST): Map<string, number> {
  const cost = new Map<string, number>([[key3(from), 0]]);
  for (let changed = true; changed; ) {
    changed = false;
    for (const [k, c] of [...cost]) {
      const here = fromKey(k);
      if (c > 0 && g.enemies.some((e) => e.active && key3(e.hex) === k)) continue;
      for (const n of spaceGraph(g).get(key3(here))!) {
        if (!faceUp(g, n)) continue;
        const nc = c + (feat(n).ground === 'slow' ? slow : 1);
        if (nc < (cost.get(key3(n)) ?? Infinity)) {
          cost.set(key3(n), nc);
          changed = true;
        }
      }
    }
  }
  return cost;
}
function roll(g: GameState): Extract<Pending, { kind: 'roll' }> {
  if (g.pending.kind !== 'roll') throw new Error('expected roll, got ' + g.pending.kind);
  return g.pending;
}

describe('setup', () => {
  it('lays out the board and the wanderers', () => {
    const g = start(2);
    expect(g.version).toBe(SAVE_VERSION);
    expect(g.players).toHaveLength(2);
    const p = g.players[0]!;
    expect(p.maxHp).toBe(16);
    expect(p.glimmer).toBe(4);
    expect(p.sigils).toEqual(['M']);
    expect(p.equipped.weapon).toBe('stick');
    expect(p.inventory).toEqual(['tonic']);
    expect(p.agendas).toHaveLength(1);
    expect(p.hex).toEqual(P('start', 0));
    expect(g.players.every((x) => isSpace(g, x.hex))).toBe(true);
    expect(g.tiles.find((t) => t.tile === 'start')!.faceUp).toBe(true);
    expect(g.tiles.find((t) => t.tile === 'tower')!.faceUp).toBe(false);
    expect(g.shopRow).toHaveLength(4);
    expect(g.decks.items).not.toContain('stick');
    expect(g.decks.sigils).toHaveLength(14 - 2);
    expect([...g.decks.agendas, ...g.players.flatMap((x) => x.agendas)]).not.toContain('crowd');
    expect(g.quests).toEqual([{ id: 'q1', step: 0, done: false, failed: false, owner: null }]);
    expect(g.power).toEqual([0, 0]);
  });
});

describe('turns and actions', () => {
  it('gives 2 actions per turn, repeats allowed, then passes the turn', () => {
    let g = start(2);
    g = ok(g, 0, { a: 'camp' });
    expect(g.actionsLeft).toBe(1);
    expect(err(g, 1, { a: 'camp' })).toMatch(/turn/);
    g = ok(g, 0, { a: 'camp' });
    expect(g.turn).toBe(1);
    expect(g.actionsLeft).toBe(2);
    expect(err(g, 0, { a: 'camp' })).toMatch(/turn/);
    g = ok(g, 1, { a: 'endTurn' });
    expect(g.turn).toBe(0);
    expect(g.round).toBe(2);
  });

  it('camp heals up to CAMP_HEAL, max twice a turn', () => {
    let g = start(1, 'solo');
    g.players[0]!.damage = 10;
    g = ok(g, 0, { a: 'camp' });
    expect(g.players[0]!.damage).toBe(10 - CAMP_HEAL);
  });

  it('moves up to MOVE_SPACES spaces along the space graph: face-up only, slow ground costs 2', () => {
    const g = start(1, 'solo');
    let slowMatters = false;
    for (const from of faceUpSpaces(g)) {
      g.players[0]!.hex = from;
      const want = [...refReach(g, from).entries()].filter(([k, c]) => c <= MOVE_SPACES && k !== key3(from)).map(([k]) => k);
      expect(legalMoves(g, 0).map(key3).sort(), key3(from)).toEqual(want.sort());
      const flat = [...refReach(g, from, 1).entries()].filter(([, c]) => c <= MOVE_SPACES).length;
      if (flat !== want.length + 1) slowMatters = true;
    }
    expect(slowMatters).toBe(true); // the fixture has slow spaces that change what is reachable
    // a move's path walks touching spaces and costs no more than MOVE_SPACES
    let g2 = start(1, 'solo');
    const far = [...refReach(g2, g2.players[0]!.hex).entries()].filter(([, c]) => c === MOVE_SPACES).map(([k]) => k)[0]!;
    const to = fromKey(far);
    g2 = ok(g2, 0, { a: 'move', to });
    expect(g2.players[0]!.hex).toEqual(to);
    const mv = g2.events.find((e) => e.e === 'move');
    if (mv?.e !== 'move') throw new Error('no move event');
    expect(mv.path[0]).toEqual(P('start', 0));
    expect(mv.path.at(-1)).toEqual(to);
    let cost = 0;
    for (let i = 1; i < mv.path.length; i++) {
      expect(spaceGraph(g2).get(key3(mv.path[i - 1]!))!.map(key3)).toContain(key3(mv.path[i]!));
      cost += feat(mv.path[i]!).ground === 'slow' ? SLOW_GROUND_COST : 1;
    }
    expect(cost).toBeLessThanOrEqual(MOVE_SPACES);
    const hidden = faceDownSpace(g);
    expect(err(start(1, 'solo'), 0, { a: 'move', to: hidden })).toMatch(/reach/);
  });

  it('a move action gives 2 movement; the rest can be spent after another action, the same turn', () => {
    expect(MOVE_SPACES).toBe(2);
    let g = start(1, 'solo');
    const [a, b] = touchingPair(g, (x, y) => feat(x).ground === 'normal' && feat(y).ground === 'normal');
    g.players[0]!.hex = a;
    g = ok(g, 0, { a: 'move', to: b });
    expect(g.actionsLeft).toBe(1); // the move action is spent as soon as it starts
    expect(g.moveLeft).toBe(1);
    g = ok(g, 0, { a: 'camp' });
    expect(g.actionsLeft).toBe(0);
    expect(g.moveLeft).toBe(1);
    expect(g.round).toBe(1); // movement left: the turn is not over yet
    expect(legalMoves(g, 0).every((m) => refReach(g, b).get(key3(m)) === 1)).toBe(true);
    const back = legalMoves(g, 0).find((m) => feat(m).ground !== 'slow')!;
    g = ok(g, 0, { a: 'move', to: back });
    expect(g.moveLeft).toBe(0);
    expect(g.round).toBe(2); // now it is
    // two move actions: up to four spaces in a turn
    let f = start(1, 'solo');
    f = ok(f, 0, { a: 'move', to: legalMoves(f, 0)[0]! });
    if (f.moveLeft) f = ok(f, 0, { a: 'move', to: legalMoves(f, 0)[0]! });
    expect(f.actionsLeft).toBe(1);
    expect(legalMoves(f, 0).length).toBeGreaterThan(0); // a second move action starts
  });

  it('with only one movement left and no action to spare a slow space is refused', () => {
    const g = start(1, 'solo');
    const [n, s] = touchingPair(g, (a, b) => feat(a).ground === 'normal' && feat(b).ground === 'slow');
    g.players[0]!.hex = n;
    g.moveLeft = 1;
    g.actionsLeft = 0;
    expect(legalMoves(g, 0)).not.toContainEqual(s);
    expect(err(g, 0, { a: 'move', to: s })).toBe('Only one movement left.');
  });

  it('one movement left and an action to spare: clicking a slow space starts the next move action mid-move', () => {
    let g = start(1, 'solo');
    const [n, s] = touchingPair(g, (a, b) => feat(a).ground === 'normal' && feat(b).ground === 'slow');
    g.players[0]!.hex = n;
    g.moveLeft = 1;
    g.actionsLeft = 1;
    expect(legalMoves(g, 0)).toContainEqual(s);
    g = ok(g, 0, { a: 'move', to: s });
    expect(g.actionsLeft).toBe(0);
    expect(g.moveLeft).toBe(1); // 1 + 2 = 3, minus the 2 the slow space cost
    expect(g.players[0]!.hex).toEqual(s);
  });

  it('movement items: +2 now, a turn of 3 per move action, and rare laces that always give 3', () => {
    let g = start(1, 'solo');
    g.players[0]!.inventory = ['haste', 'quick'];
    g = ok(g, 0, { a: 'usePotion', item: 'haste' });
    expect(g.moveLeft).toBe(2);
    expect(g.actionsLeft).toBe(2); // free: no action spent
    g = ok(g, 0, { a: 'usePotion', item: 'quick' });
    expect(movePerAction(g, 0)).toBe(3);
    g = ok(g, 0, { a: 'endTurn' });
    expect(movePerAction(g, 0)).toBe(2); // only for that turn
    expect(g.moveLeft).toBe(0);
    g.players[0]!.inventory = ['boots'];
    expect(movePerAction(g, 0)).toBe(3);
  });

  it('entering a slow space costs 2', () => {
    const g = start(1, 'solo');
    const [n, s] = touchingPair(g, (a, b) => feat(a).ground === 'normal' && feat(b).ground === 'slow');
    expect(SLOW_GROUND_COST).toBe(2);
    g.players[0]!.hex = n;
    expect(refReach(g, n).get(key3(s))).toBe(2);
    expect(legalMoves(g, 0)).toContainEqual(s);
  });

  it('an active hostile enemy stops you on its space (dormant ones do not)', () => {
    let g = start(1, 'solo');
    const from = g.players[0]!.hex;
    // find a space next to us whose enemy cuts off somewhere we could otherwise reach
    let wall: Pos | null = null;
    let lost: Pos | null = null;
    for (const n of spaceGraph(g).get(key3(from))!) {
      g.enemies = [{ uid: 99, kind: 'rat', hex: n, active: true }];
      const cut = legalMoves(start(1, 'solo'), 0).filter((m) => !legalMoves(g, 0).some((x) => key3(x) === key3(m)));
      if (cut.length) {
        wall = n;
        lost = cut[0]!;
        break;
      }
    }
    expect(wall).not.toBeNull();
    g.enemies = [{ uid: 99, kind: 'rat', hex: wall!, active: false }];
    expect(legalMoves(g, 0)).toContainEqual(lost);
    g.enemies[0]!.active = true;
    expect(legalMoves(g, 0)).toContainEqual(wall);
    expect(legalMoves(g, 0)).not.toContainEqual(lost);
    expect(err(g, 0, { a: 'move', to: lost! })).toMatch(/reach/);
    g = ok(g, 0, { a: 'move', to: wall! });
    expect(g.players[0]!.hex).toEqual(wall);
    expect(g.events.some((e) => e.e === 'dice')).toBe(false); // not blitz: no attack
  });

  it('rejects malformed move targets', () => {
    const g = start(1, 'solo');
    expect(err(g, 0, { a: 'move', to: { q: 0, r: 0, s: 9 } })).toMatch(/reach/);
    expect(err(g, 0, { a: 'move', to: null as unknown as Pos })).toBeTruthy();
    // a stringly space number is read as the real space, and the state keeps a number
    const g2 = ok(g, 0, { a: 'move', to: { q: 0, r: 0, s: '1' } as unknown as Pos });
    expect(g2.players[0]!.hex).toEqual(P('start', 1));
  });

  it('entering a wild-ground space gives 1 Wildmagic, less with ward', () => {
    const g = start(1, 'solo');
    const [n, w] = touchingPair(g, (a, b) => feat(a).ground !== 'wild' && feat(b).ground === 'wild' && feat(b).ground !== 'slow');
    g.players[0]!.hex = n;
    const g2 = ok(g, 0, { a: 'move', to: w });
    expect(g2.players[0]!.wild).toBe(WILD_GROUND);
    g.players[0]!.equipped.apparel = 'cloak'; // ward 1
    expect(ok(g, 0, { a: 'move', to: w }).players[0]!.wild).toBe(0);
    // normal ground gives nothing
    const [a, b] = touchingPair(g, (x, y) => feat(x).ground === 'normal' && feat(y).ground === 'normal');
    const g3 = start(1, 'solo');
    g3.players[0]!.hex = a;
    expect(ok(g3, 0, { a: 'move', to: b }).players[0]!.wild).toBe(0);
  });

  it('the space graph is built once per layout', () => {
    const g = start(1, 'solo');
    const g2 = ok(g, 0, { a: 'camp' });
    expect(spaceGraph(g2)).toBe(spaceGraph(g));
    expect(spaceGraph(g).get('0,0,0')).toHaveLength(4);
  });

  it('explore flips an adjacent facedown tile and spawns its enemies dormant', () => {
    let g = start(1, 'solo');
    expect(sortHex(explorable(g, 0))).toEqual(sortHex(touchedHidden(g, g.players[0]!.hex)));
    expect(err(g, 0, { a: 'explore', hex: h(2, -1) })).toMatch(/touches your space/);
    standTouching(g, 0, h(1, -1));
    g = ok(g, 0, { a: 'explore', hex: h(1, -1) });
    expect(g.tiles.find((t) => t.tile === 'tower')!.faceUp).toBe(true);
    expect(g.enemies).toEqual([{ uid: 1, kind: 'wolf', hex: P('tower', spawnSpace(FC.tiles.tower!, 0)), active: false, lair: '1,-1,0' }]); // its lair
    expect(g.events).toContainEqual({ e: 'flip', hex: h(1, -1) });
  });

  it('explore only flips facedown tiles that touch your space (not the whole tile)', () => {
    const g = start(1, 'solo');
    for (const p of faceUpSpaces(g)) {
      g.players[0]!.hex = p;
      const want = touchedHidden(g, p);
      expect(sortHex(explorable(g, 0)), key3(p)).toEqual(sortHex(want));
      // any other facedown tile, even one next to your tile, is refused
      for (const t of g.tiles.filter((x) => !x.faceUp && !want.some((w) => w.q === x.hex.q && w.r === x.hex.r))) {
        expect(err(g, 0, { a: 'explore', hex: t.hex })).toMatch(/touches your space/);
      }
    }
  });


  it('blitz enemies strike when you move onto their space', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 5, kind: 'wolf', hex: P('start', 1), active: true });
    g = ok(g, 0, { a: 'move', to: P('start', 1) });
    expect(g.events.filter((e) => e.e === 'dice')).toHaveLength(1);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 5, seat: 0, ranged: false });
    // the strike is a free fight: the move spent an action, the fight does not
    expect(g.pending).toMatchObject({ kind: 'roll', purpose: 'fight', player: 0, enemy: 5, ambush: 'move' });
    expect(g.actionsLeft).toBe(1);
    g = answer(g, 0, [0, 0, 0]); // all blank: nothing to anyone
    expect(g.pending.kind).toBe('none');
    expect(g.enemies.some((e) => e.uid === 5)).toBe(true);
    expect(g.turn).toBe(0);
    expect(g.actionsLeft).toBe(1);
    // a wolf killed in that fight is gone, with its XP
    let k = start(1, 'solo');
    k.enemies.push({ uid: 5, kind: 'wolf', hex: P('start', 1), active: true });
    k = answer(ok(k, 0, { a: 'move', to: P('start', 1) }), 0, [5, 0, 0]); // two stars on its legs, two blanks
    expect(k.enemies.some((e) => e.uid === 5)).toBe(false);
    expect(k.players[0]!.damage).toBe(4); // both stars hurt you too: 2 × level 2
  });
});

describe('encounters', () => {
  it('allows one encounter per turn and shows a result', () => {
    let g = start(1, 'solo');
    g.decks.town = ['t1', 't2'];
    g = ok(g, 0, { a: 'encounter', deck: 'town' });
    expect(g.pending).toEqual({ kind: 'encounter', player: 0, card: 't1' });
    expect(err(g, 0, { a: 'camp' })).toMatch(/Choose/);
    g.players[0]!.damage = 5;
    g = ok(g, 0, { a: 'choose', option: 1 });
    expect(g.pending).toMatchObject({ kind: 'result', title: 'Market Day', text: 'You rest.' });
    expect(g.players[0]!.damage).toBe(3);
    g = ok(g, 0, { a: 'continue' });
    expect(g.decks.town).toEqual(['t2', 't1']); // keep: back to the bottom
    // the second action may take the same space's encounter again
    expect(availableActions(g, 0).encounter).toEqual(['town']);
    g = ok(g, 0, { a: 'encounter', deck: 'town' });
    expect(g.pending).toMatchObject({ kind: 'encounter', card: 't2' });
    expect(g.actionsLeft).toBe(0);
  });

  it('encounters only on the space holding the icon', () => {
    const g = start(1, 'solo');
    expect(availableActions(g, 0).encounter).toEqual(['town']); // start:0 holds the town icon
    g.players[0]!.hex = P('start', 1);
    expect(availableActions(g, 0).encounter).toEqual([]);
    expect(err(g, 0, { a: 'encounter', deck: 'town' })).toMatch(/nothing like that/);
    // an active enemy elsewhere on the tile does not block the icon space
    g.players[0]!.hex = P('start', 0);
    g.enemies.push({ uid: 9, kind: 'rat', hex: P('start', 1), active: true });
    expect(availableActions(g, 0).encounter).toEqual(['town']);
    expect(availableActions(g, 0).camp).toBe(true);
  });

  it('the shop action opens the market only on a shop space, as often as you have actions', () => {
    let g = start(1, 'solo');
    const shopAt = P('start', spaceFeatures(FC.tiles.start!).findIndex((f) => f.shop));
    expect(shopAt.s).toBeGreaterThanOrEqual(0);
    expect(availableActions(g, 0).shop).toBe(false); // space 0 is the city, not the shop
    expect(err(g, 0, { a: 'shop' })).toMatch(/no shop/);
    g.players[0]!.hex = shopAt;
    expect(availableActions(g, 0).shop).toBe(true);
    expect(availableActions(g, 0).encounter).toEqual([]);
    g.enemies.push({ uid: 9, kind: 'rat', hex: shopAt, active: true });
    expect(availableActions(g, 0).shop).toBe(false);
    expect(err(g, 0, { a: 'shop' })).toMatch(/enemy/);
    g.enemies = [];
    g = ok(g, 0, { a: 'shop' });
    // a shop event comes first; its last choice just opens the market (one buy or sell at level 1)
    expect(g.pending).toEqual({ kind: 'encounter', player: 0, card: 's1' });
    expect(g.actionsLeft).toBe(1);
    g = ok(g, 0, { a: 'choose', option: 2 });
    expect(g.pending).toEqual({ kind: 'shop', player: 0, interactions: 1 });
    g = ok(g, 0, { a: 'leaveShop' });
    expect(availableActions(g, 0).shop).toBe(true); // the second action can visit again
    g.players[0]!.hex = P('start', 0);
    expect(availableActions(g, 0).encounter).toEqual(['town']);
  });

  it('lairs: a revealed tile spawns each enemy dormant on its lair space', () => {
    for (const l of FC.campaign.layout) {
      const def = FC.tiles[l.tile]!;
      if (!def.spawns?.length) continue;
      const g = start(1, 'solo');
      const t = g.tiles.find((x) => x.tile === l.tile)!;
      if (t.faceUp) continue;
      const by = g.tiles.find((x) => x.faceUp && Math.abs(x.hex.q - l.hex.q) + Math.abs(x.hex.r - l.hex.r) + Math.abs(x.hex.q + x.hex.r - l.hex.q - l.hex.r) === 2);
      if (!by) continue;
      g.players[0]!.hex = { ...by.hex, s: 0 };
      try { standTouching(g, 0, l.hex); } catch { continue; }
      const after = ok(g, 0, { a: 'explore', hex: l.hex });
      const spawned = after.enemies.filter((e) => e.hex.q === l.hex.q && e.hex.r === l.hex.r);
      expect(spawned.map((e) => e.kind), l.tile).toEqual(def.spawns);
      spawned.forEach((e, i) => {
        expect(e.active).toBe(false);
        expect(e.hex.s).toBe(spawnSpace(def, i));
        expect(feat(e.hex).lair).toBe(e.kind);
      });
    }
  });

  it('cannot encounter with an active enemy on the space', () => {
    const g = start(1, 'solo');
    g.enemies.push({ uid: 9, kind: 'rat', hex: P('start', 0), active: true });
    expect(err(g, 0, { a: 'encounter', deck: 'town' })).toMatch(/enemy/);
  });

  it('enforces requirements and forced options', () => {
    let g = start(1, 'solo');
    g.players[0]!.hex = iconSpace('blight', 'crypt');
    g.decks.crypt = ['c1'];
    g.players[0]!.sigils.push('C');
    g = ok(g, 0, { a: 'encounter', deck: 'crypt' });
    expect(err(g, 0, { a: 'choose', option: 0 })).toMatch(/not available/);
    g = ok(g, 0, { a: 'choose', option: 1 });
    expect(g.players[0]!.xp).toBe(2);
    const g2 = start(1, 'solo');
    g2.players[0]!.glimmer = 1;
    g2.decks.town = ['t2'];
    const g3 = ok(g2, 0, { a: 'encounter', deck: 'town' });
    expect(err(g3, 0, { a: 'choose', option: 1 })).toMatch(/not available/);
  });

  it('runs a skill test with rerolls from sigils and familiars', () => {
    let g = start(2);
    g.turn = 1; // the sage (sigil I)
    g.players[1]!.hex = iconSpace('grove', 'wild');
    g.players[1]!.equipped.familiar = 'toad';
    g.decks.wild = ['w1'];
    g = ok(g, 1, { a: 'encounter', deck: 'wild' });
    g = ok(g, 1, { a: 'choose', option: 0 });
    let r = roll(g);
    expect(r.purpose).toBe('test');
    expect(r.need).toBe(3); // difficulty 2 + 1 (stars, not faces)
    expect(r.rerolls).toBe(2); // I sigil + toad
    expect(g.events[0]).toMatchObject({ e: 'dice', seat: 1 });
    r.dice = [4, 4, 0];
    g = ok(g, 1, { a: 'reroll', dice: [0, 1] });
    r = roll(g);
    expect(r.rerolls).toBe(1);
    expect(r.dice[2]).toBe(0);
    expect(g.events[0]).toMatchObject({ e: 'dice', rerolled: [0, 1] });
    g = ok(g, 1, { a: 'reroll', dice: [0] });
    expect(err(g, 1, { a: 'reroll', dice: [0] })).toMatch(/No rerolls/);
    roll(g).dice = [5, 4, 0]; // three stars
    g = ok(g, 1, { a: 'acceptRoll' });
    expect(g.pending).toMatchObject({ kind: 'result', text: 'You learn.' });
    expect(g.players[1]!.xp).toBe(1);
  });

  it('camping makes you Well Rested: one extra reroll after the roll\'s own, then spent', () => {
    let g = start(2);
    expect(g.players[0]!.rested).toBe(false);
    g = ok(g, 0, { a: 'camp' });
    expect(g.players[0]!.rested).toBe(true);
    g = start(2);
    g.turn = 1;
    g.players[1]!.rested = true;
    g.players[1]!.hex = iconSpace('grove', 'wild');
    g.players[1]!.equipped.familiar = 'toad';
    g.decks.wild = ['w1'];
    g = ok(g, 1, { a: 'encounter', deck: 'wild' });
    g = ok(g, 1, { a: 'choose', option: 0 });
    expect(roll(g).rerolls).toBe(2);
    expect(rerollsLeft(g)).toBe(3);
    g = ok(g, 1, { a: 'reroll', dice: [0] });
    g = ok(g, 1, { a: 'reroll', dice: [0] });
    expect(g.players[1]!.rested).toBe(true); // the roll's own rerolls go first
    g = ok(g, 1, { a: 'reroll', dice: [0] });
    expect(g.players[1]!.rested).toBe(false);
    expect(rerollsLeft(g)).toBe(0);
    expect(err(g, 1, { a: 'reroll', dice: [0] })).toMatch(/No rerolls/);
  });

  it('a failed test applies the fail effects', () => {
    let g = start(1, 'solo');
    g.players[0]!.hex = iconSpace('grove', 'wild');
    g.decks.wild = ['w1'];
    g = ok(g, 0, { a: 'encounter', deck: 'wild' });
    g = ok(g, 0, { a: 'choose', option: 0 });
    expect(roll(g).rerolls).toBe(0);
    roll(g).dice = [0, 1, 4]; // one star of three
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.pending).toMatchObject({ kind: 'result', text: 'Ouch.' });
    expect(g.players[0]!.damage).toBe(1);
  });

  it('opens the shop from a town encounter: buy, sell, leave', () => {
    let g = start(1, 'solo');
    g.decks.town = ['t1'];
    g.shopRow = ['tonic', 'cloak', 'bow', 'plate'];
    g = ok(g, 0, { a: 'encounter', deck: 'town' });
    g = ok(g, 0, { a: 'choose', option: 0 });
    expect(g.pending).toEqual({ kind: 'shop', player: 0, interactions: 1 }); // a level 1 market: one buy or sell
    expect(g.events).toContainEqual({ e: 'story', title: 'Market Day', text: 'Stalls open.' });
    g = ok(g, 0, { a: 'buy', item: 'plate' });
    expect(g.players[0]!.glimmer).toBe(0);
    expect(g.players[0]!.equipped.apparel).toBe('plate');
  });

  it('shop interactions and prices', () => {
    let g = start(1, 'solo');
    g.pending = { kind: 'shop', player: 0, interactions: 3 };
    g.shopRow = ['tonic', 'cloak', 'bow', 'plate'];
    g.players[0]!.glimmer = 3;
    g.players[0]!.equipped.weapon = 'bow';
    expect(err(g, 0, { a: 'buy', item: 'plate' })).toMatch(/glimmer/);
    g = ok(g, 0, { a: 'buy', item: 'cloak' });
    expect(g.players[0]!.glimmer).toBe(1);
    expect(g.players[0]!.equipped.apparel).toBe('cloak');
    expect(g.shopRow).toHaveLength(4);
    g = ok(g, 0, { a: 'sell', item: 'bow' }); // equipped gear sells too
    expect(g.players[0]!.equipped.weapon).toBeNull();
    expect(g.pending).toEqual({ kind: 'shop', player: 0, interactions: 1 });
    g = ok(g, 0, { a: 'leaveShop' });
    expect(g.pending.kind).toBe('none');
  });

  it('asks for a discard when the pack overflows', () => {
    let g = start(1, 'solo');
    g.players[0]!.inventory = ['tonic', 'tonic', 'charm'];
    runEffects(g, 0, [{ k: 'item', id: 'tonic' }]);
    g = ok(g, 0, { a: 'camp' });
    expect(g.pending).toEqual({ kind: 'discard', player: 0, what: 'item' });
    g = ok(g, 0, { a: 'discard', id: 'charm' });
    expect(g.players[0]!.inventory).toEqual(['tonic', 'tonic', 'tonic']);
  });
});

describe('fights', () => {
  it('kills an enemy, takes wounds, gains xp', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 0), active: true });
    expect(availableActions(g, 0).fight).toEqual([3]);
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    const r = roll(g);
    expect(r).toMatchObject({ purpose: 'fight', need: 1, rerolls: 1 }); // stick: M sigil
    r.dice = [2, 0, 1]; // one star on its head, two blanks
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.enemies).toEqual([]);
    expect(g.players[0]!.damage).toBe(1);
    expect(g.players[0]!.xp).toBe(1);
    expect(g.players[0]!.kills).toBe(1);
    expect(g.events).toContainEqual({ e: 'enemyDie', uid: 3 });
  });

  it('every star hurts you; armor blocks one each; damage scales with level; armored needs one more star', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 3, kind: 'brute', hex: P('start', 0), active: true });
    g.players[0]!.equipped.apparel = 'cloak';
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    expect(roll(g).need).toBe(3); // level 3 +1 armored, capped at 3: only one-star faces strike the head
    roll(g).dice = [2, 3, 0]; // 2 head stars (of 3 needed)
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.enemies).toHaveLength(1);
    expect(g.players[0]!.damage).toBe(3); // (2 - 1 armor) * level 3
  });

  it('a wild enemy deals normal damage plus 1 Wildmagic an attack; armor and ward cut them; falling adds none', () => {
    const fight = (tweak?: (g: GameState) => void, dice = [2, 2, 2]): GameState['players'][number] => {
      let g = start(1, 'solo');
      g.enemies.push({ uid: 4, kind: 'ghost', hex: P('start', 0), active: true });
      tweak?.(g);
      g = ok(g, 0, { a: 'fight', enemy: 4 });
      roll(g).dice = dice;
      return ok(g, 0, { a: 'acceptRoll' }).players[0]!;
    };
    expect(fight()).toMatchObject({ damage: 3, wild: 1 }); // three stars, one attack: still 1 Wildmagic
    expect(fight(undefined, [0, 0, 0])).toMatchObject({ damage: 0, wild: 0 }); // it never touched you
    expect(fight((g) => { g.players[0]!.perks = ['p-g']; })).toMatchObject({ damage: 2, wild: 1 });
    expect(fight((g) => { g.players[0]!.perks = ['p-g']; }, [2, 0, 0])).toMatchObject({ damage: 0, wild: 0 });
    expect(fight((g) => { g.players[0]!.damage = 14; })).toMatchObject({ damage: 0, wild: 0, defeats: 1 });
    // one point short of falling: the Wildmagic tips you over, and adds nothing itself
    expect(fight((g) => { g.players[0]!.damage = 12; })).toMatchObject({ damage: 0, wild: 0, defeats: 1 });
  });

  it('wild enemies give wildmagic; fleeing survivors go dormant', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 4, kind: 'ghost', hex: P('start', 0), active: true });
    g = ok(g, 0, { a: 'fight', enemy: 4 });
    roll(g).dice = [2, 0, 0]; // one star on head and arms: misses its body, but the star still hurts
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.players[0]!.wild).toBe(1);
    expect(g.players[0]!.damage).toBe(1);
    expect(g.enemies[0]!.active).toBe(false);
  });

  it('fights need the same space; ranged weapons reach awake enemies on a touching space', () => {
    const g = start(1, 'solo');
    g.enemies.push({ uid: 4, kind: 'rat', hex: P('start', 1), active: true });
    g.enemies.push({ uid: 5, kind: 'rat', hex: P('grove', 2), active: true }); // 2 spaces away
    g.enemies.push({ uid: 6, kind: 'rat', hex: P('start', 2), active: false }); // touching but dormant
    g.enemies.push({ uid: 7, kind: 'rat', hex: P('start', 0), active: false }); // same space: dormant may be fought
    expect(availableActions(g, 0).fight).toEqual([7]);
    g.players[0]!.equipped.weapon = 'bow';
    expect(fightable(g, 0)).toEqual([4, 7]);
  });

  it('X-level enemies grow with their faction', () => {
    const g = start(1, 'solo');
    expect(enemyLevel(g, 'cultist')).toBe(X_BASE); // 2: faction troops start as seasoned fighters
    g.power[0] = 3;
    expect(enemyLevel(g, 'cultist')).toBe(X_BASE + 1);
    g.power[0] = 20;
    expect(enemyLevel(g, 'cultist')).toBe(X_MAX);
  });
});

describe('health and growth', () => {
  it('defeat drops the pack, heals, gives no new wildmagic, returns to start and ends the turn', () => {
    let g = start(2);
    const p = g.players[0]!;
    p.damage = 15;
    p.inventory = ['tonic', 'bow'];
    p.equipped.apparel = 'plate';
    const wildStep = legalMoves(g, 0).find((m) => feat(m).ground === 'wild')!; // 1 Wildmagic on arrival
    g = ok(g, 0, { a: 'move', to: wildStep });
    const q = g.players[0]!;
    expect(isDefeated(q)).toBe(false);
    expect(q.inventory).toEqual([]);
    expect(q.equipped.apparel).toBe('plate');
    expect(q.damage).toBe(0);
    expect(q.wild).toBe(0); // the wildmagic step that dropped you adds none
    expect(q.hex).toEqual(P('start', 0));
    expect(q.defeats).toBe(1);
    expect(g.turn).toBe(1);
    expect(g.discards.items).toEqual(expect.arrayContaining(['tonic', 'bow']));
    expect(g.events.some((e) => e.e === 'defeated')).toBe(true);
  });

  it('falling to Wildmagic keeps what you carried before the blow, and adds none', () => {
    const g = start(1, 'solo');
    g.players[0]!.wild = 5;
    g.players[0]!.damage = 4;
    runEffects(g, 0, [{ k: 'wild', n: 20 }]);
    expect(g.players[0]!.defeats).toBe(1);
    expect(g.players[0]!.wild).toBe(5);
    expect(g.players[0]!.damage).toBe(0);
    expect(isDefeated(g.players[0]!)).toBe(false);
  });

  it('levels up: two sigil choices, a held sigil gives a perk instead', () => {
    let g = start(1, 'solo');
    g.players[0]!.xp = 1; // needs 1 sigil + 1 = 2
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 0), active: true });
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    roll(g).dice = [2, 0, 0];
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.pending.kind).toBe('levelUp');
    if (g.pending.kind !== 'levelUp') return;
    expect(g.pending.choices).toHaveLength(2);
    expect(g.players[0]!.xp).toBe(0);
    g.pending.choices = ['A', 'M'];
    g = ok(g, 0, { a: 'pickSigil', sigil: 'A' });
    expect(g.players[0]!.sigils).toEqual(['M', 'A']);
    g.pending = { kind: 'levelUp', player: 0, choices: ['M', 'M'] };
    g.decks.perks = ['p-c', 'p-g', 'p-m', 'p-i'];
    g = ok(g, 0, { a: 'pickSigil', sigil: 'M' });
    // three perks to choose from, the sigil's own first
    expect(g.pending).toEqual({ kind: 'perkPick', player: 0, choices: ['p-m', 'p-c', 'p-g'] });
    expect(g.players[0]!.perks).toEqual([]);
    expect(err(g, 0, { a: 'pickPerk', perk: 'p-i' })).toMatch(/choices/);
    expect(err(g, 0, { a: 'endTurn' })).toMatch(/perk/);
    g = ok(g, 0, { a: 'pickPerk', perk: 'p-c' });
    expect(g.players[0]!.sigils).toEqual(['M', 'A']);
    expect(g.players[0]!.perks).toEqual(['p-c']);
    expect(g.decks.perks).toEqual(['p-i', 'p-m', 'p-g']);
    // one perk left: nothing to choose, you just learn it
    g.pending = { kind: 'levelUp', player: 0, choices: ['M', 'M'] };
    g.decks.perks = ['p-m'];
    g = ok(g, 0, { a: 'pickSigil', sigil: 'M' });
    expect(g.players[0]!.perks).toEqual(['p-c', 'p-m']);
  });

  it('effect perks are spent; reroll perks add rerolls', () => {
    let g = start(1, 'solo');
    g.players[0]!.perks = ['p-c', 'p-m'];
    expect(err(g, 0, { a: 'usePerk', perk: 'p-m' })).toMatch(/own/);
    g = ok(g, 0, { a: 'usePerk', perk: 'p-c' });
    expect(g.players[0]!.glimmer).toBe(6);
    expect(g.players[0]!.perks).toEqual(['p-m']);
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 0), active: true });
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    expect(roll(g).rerolls).toBe(2);
  });
});

describe('quests', () => {
  it('quest action opens the library card, steps advance, kills complete', () => {
    let g = start(1, 'solo');
    standTouching(g, 0, h(0, -1));
    g = ok(g, 0, { a: 'explore', hex: h(0, -1) });
    g = ok(g, 0, { a: 'move', to: legalMoves(g, 0).find((m) => m.q === 0 && m.r === -1)! }); // onto the shrine
    if (g.moveLeft) g = ok(g, 0, { a: 'endTurn' }); // movement left over: end the turn (solo): round 2
    expect(availableActions(g, 0).quests).toEqual(['q1']);
    g = ok(g, 0, { a: 'quest', questId: 'q1' });
    expect(g.pending).toEqual({ kind: 'encounter', player: 0, card: 'q1card', questId: 'q1' });
    g = ok(g, 0, { a: 'choose', option: 0 });
    g = ok(g, 0, { a: 'continue' });
    expect(g.quests[0]!.step).toBe(1);
    expect(g.power[0]).toBeGreaterThanOrEqual(1);
    g.enemies = [{ uid: 50, kind: 'rat', hex: g.players[0]!.hex, active: true }];
    const gl = g.players[0]!.glimmer;
    g = ok(g, 0, { a: 'fight', enemy: 50 });
    roll(g).dice = [2, 0, 0];
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.quests[0]!.done).toBe(true);
    expect(g.players[0]!.questsDone).toBe(1);
    // completing a quest wins agenda cards: you draw each by clicking the pile
    expect(g.players[0]!.agendasOwed).toBe(QUEST_AGENDA_DRAW);
    expect(g.pending).toEqual({ kind: 'drawAgenda', player: 0 });
    expect(err(g, 0, { a: 'endTurn' })).toMatch(/agenda pile/);
    for (let i = 0; i < QUEST_AGENDA_DRAW; i++) g = ok(g, 0, { a: 'drawAgenda' });
    expect(g.players[0]!.agendas).toHaveLength(1 + QUEST_AGENDA_DRAW);
    expect(g.players[0]!.agendasOwed).toBe(0);
    expect(g.events.some((e) => e.e === 'agendaDrawn')).toBe(true);
    expect(g.players[0]!.glimmer).toBe(gl + 2);
  });

  it('a result card carries what the choice gave and cost', () => {
    let g = start(2);
    g.turn = 1;
    g.players[1]!.hex = iconSpace('grove', 'wild');
    g.decks.wild = ['w1'];
    g = ok(g, 1, { a: 'encounter', deck: 'wild' });
    const card = fixtureContent().encounters.w1!;
    const i = card.options.findIndex((o) => !o.test && !o.req && o.effects.some((e) => e.k !== 'questStep' && e.k !== 'flag'));
    if (i < 0) return; // the fixture card has no plain option
    const level = (g.pending as { level?: number }).level ?? 1;
    g = ok(g, 1, { a: 'choose', option: i });
    expect(g.pending).toMatchObject({ kind: 'result', effects: levelEffects(card.options[i]!.effects, level) });
  });
});

describe('end of round and factions', () => {
  it('the omen wakes only its kinds, which close in ENEMY_STEPS (1) space, then attack', () => {
    expect(ENEMY_STEPS).toBe(1);
    let g = start(1, 'solo');
    g.decks.agendas = ['f0', 'f0', 'f0', 'f0'];
    // a space 2 moves from the wanderer: one step now, arrival next round
    const spot = faceUpSpaces(g).find((s) => {
      g.enemies = [{ uid: 7, kind: 'cultist', hex: s, active: false }];
      const d = enemyTarget(g, 7)?.distance ?? 0;
      return d > ENEMY_STEPS && d <= 2 * ENEMY_STEPS;
    })!;
    expect(spot).toBeTruthy();
    const d0 = enemyTarget(g, 7)!.distance;
    const far = faceUpSpaces(g).find((s) => key3(s) !== key3(spot) && key3(s) !== key3(g.players[0]!.hex))!;
    g.enemies.push({ uid: 8, kind: 'rat', hex: far, active: true }); // awake, but not named: stays put
    g.enemies.push({ uid: 9, kind: 'rat', hex: far, active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.round).toBe(2);
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'f0', kinds: ['cultist'], activates: ['cultist'], acted: [7] });
    expect(g.enemies.find((e) => e.uid === 7)!.active).toBe(true);
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(ENEMY_STEPS);
    expect(enemyTarget(g, 7)!.distance).toBe(d0 - ENEMY_STEPS);
    expect(g.enemies.find((e) => e.uid === 8)!.hex).toEqual(far);
    expect(g.enemies.find((e) => e.uid === 9)!.active).toBe(false);
    expect(g.events.some((e) => e.e === 'enemyMove' && e.uid !== 7)).toBe(false);
    expect(g.discards.agendas).toContain('f0');
    expect(g.power[0]).toBe(1); // a faction omen feeds its faction
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies.find((e) => e.uid === 7)!.hex).toEqual(g.players[0]!.hex); // not blitz: arrives without attacking
    expect(g.events.some((e) => e.e === 'dice' || e.e === 'enemyAttack')).toBe(false);
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 7, seat: 0, ranged: false });
    expect(g.events.some((e) => e.e === 'dice')).toBe(true);
  });

  it('an omen with no enemies of its kind on the board is still shown', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['flat', 'all'];
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'flat', kinds: ['rat'], activates: [], acted: [] });
    expect(g.log.some((l) => l.text === 'Omen: Old Debt — no Ash Rats on the board.')).toBe(true);
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'all', kinds: [], activates: [], acted: [] });
  });

  it('targets the nearest wanderer; ties go to the one with the least HP left (Wildmagic counts), then seat order', () => {
    const setup = (dmg0: number, wild1: number) => {
      const g = start(2);
      g.decks.agendas = ['flat'];
      g.players[0]!.hex = P('start', 1);
      g.players[0]!.damage = dmg0;
      g.players[1]!.hex = P('start', 2);
      g.players[1]!.wild = wild1;
      g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 0), active: false });
      return g;
    };
    let g = setup(3, 4);
    expect(enemyTarget(g, 3)).toEqual({ seat: 1, distance: 1 });
    g = ok(ok(g, 0, { a: 'endTurn' }), 1, { a: 'endTurn' });
    expect(g.enemies[0]!.hex).toEqual(P('start', 2));
    expect(enemyTarget(setup(5, 4), 3)).toEqual({ seat: 0, distance: 1 });
    expect(enemyTarget(setup(2, 2), 3)).toEqual({ seat: 0, distance: 1 });
    // nearer beats weaker
    const far = setup(0, 10);
    far.players[1]!.hex = P('grove', 1);
    expect(enemyTarget(far, 3)).toEqual({ seat: 0, distance: 1 });
  });

  it('ranged enemies attack from a touching space (closing in first if needed)', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['map', 'map'];
    const near = spaceGraph(g).get(key3(g.players[0]!.hex))!.find((s) => faceUp(g, s))!;
    g.enemies.push({ uid: 3, kind: 'archer', hex: near, active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: true });
    expect(g.enemies[0]!.hex).toEqual(near);
    g = answer(g, 0, [0, 0, 0]); // head: misses an archer (arms)
    // two spaces away: it steps to a touching space and shoots at once
    const two = faceUpSpaces(g).find((s) => {
      g.players[0]!.hex = s;
      return enemyTarget(g, 3)?.distance === 2;
    })!;
    expect(two).toBeTruthy();
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(1);
    expect(enemyTarget(g, 3)!.distance).toBe(1);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: true });
  });

  it('a swift blitz enemy two spaces away charges and attacks in the same activation', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['f1'];
    const spot = faceUpSpaces(g).find((s) => {
      g.enemies = [{ uid: 3, kind: 'wolf', hex: s, active: false }];
      return enemyTarget(g, 3)?.distance === SWIFT_STEPS;
    })!;
    expect(spot).toBeTruthy();
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies[0]!.hex).toEqual(P('start', 0));
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(SWIFT_STEPS);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: false });
  });

  it('an omen refills the empty lairs of its classes on face-up tiles (awake), never flipping a tile', () => {
    let g = start(1, 'solo');
    standTouching(g, 0, h(1, -1));
    g = ok(g, 0, { a: 'explore', hex: h(1, -1) }); // the tower: a wolf lair
    g.enemies = []; // its wolf is gone
    const faceDown = g.tiles.filter((t) => !t.faceUp).length;
    g.decks.agendas = ['f1', 'f1']; // names wolves
    g = ok(g, 0, { a: 'endTurn' });
    if (g.moveLeft) g = ok(g, 0, { a: 'endTurn' });
    const wolf = g.enemies.find((e) => e.kind === 'wolf');
    expect(wolf).toBeTruthy();
    expect(wolf!.active).toBe(true);
    expect(g.events.some((e) => e.e === 'enemySpawn')).toBe(true);
    expect(g.tiles.filter((t) => !t.faceUp).length).toBe(faceDown);
    // a lair whose kind still stands on its tile is not refilled
    let g2 = start(1, 'solo');
    standTouching(g2, 0, h(1, -1));
    g2 = ok(g2, 0, { a: 'explore', hex: h(1, -1) });
    g2.decks.agendas = ['f1'];
    const before = g2.enemies.filter((e) => e.kind === 'wolf').length;
    g2 = ok(g2, 0, { a: 'endTurn' });
    expect(g2.enemies.filter((e) => e.kind === 'wolf').length).toBe(before);
    // a lair's own enemy that wandered off still holds its lair: no second one until it dies
    let g3 = start(1, 'solo');
    standTouching(g3, 0, h(1, -1));
    g3 = ok(g3, 0, { a: 'explore', hex: h(1, -1) });
    const own = g3.enemies.find((e) => e.kind === 'wolf')!;
    expect(own.lair).toBe('1,-1,0');
    own.hex = P('start', 1); // far from home
    g3.decks.agendas = ['f1', 'f1', 'f1'];
    const firstNew = g3.nextUid;
    const play = (x: GameState): GameState => { for (let i = 0; i < 12 && (x.pending.kind !== 'none' || x.turn !== 0); i++) x = ok(x, x.pending.kind !== 'none' && 'player' in x.pending ? x.pending.player : x.turn, botAction(x, x.pending.kind !== 'none' && 'player' in x.pending ? x.pending.player : x.turn)); return x; };
    g3 = play(ok(g3, 0, { a: 'endTurn' }));
    expect(g3.log.some((l) => /answers? the call/.test(l.text))).toBe(false); // its wolf is still out there
    expect(g3.nextUid).toBe(firstNew);
    g3.enemies = g3.enemies.filter((e) => e.kind !== 'wolf'); // it dies
    g3.players[0]!.hex = P('start', 0);
    g3 = play(ok(g3, 0, { a: 'endTurn' }));
    expect(g3.log.some((l) => /answers? the call/.test(l.text))).toBe(true);
    expect(g3.nextUid).toBe(firstNew + 1);
  });

  it('any unallied enemy on your space, awake or not, blocks camp, the market, encounters and quests', () => {
    let g = start(1, 'solo');
    g.players[0]!.damage = 4;
    g.enemies.push({ uid: 9, kind: 'rat', hex: { ...g.players[0]!.hex }, active: false });
    const av = availableActions(g, 0);
    expect(av.camp).toBe(false);
    expect(av.shop).toBe(false);
    expect(av.encounter).toEqual([]);
    expect(av.quests).toEqual([]);
    expect(av.fight).toContain(9);
    expect(err(g, 0, { a: 'camp' })).toMatch(/enemy here/);
    expect(blockedHere(g, 0)).toBe(true);
    // moving away is always allowed
    g = ok(g, 0, { a: 'move', to: legalMoves(g, 0)[0]! });
    expect(blockedHere(g, 0)).toBe(false);
  });

  it('special enemies answer to their omen class', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['flat']; // names 'rat'
    g.enemies.push({ uid: 3, kind: 'ogre', hex: P('grove', 0), active: false }); // omenClass 'rat'
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'flat', kinds: ['rat'], activates: ['ogre'], acted: [3] });
    expect(g.enemies[0]!.active).toBe(true);
    expect(g.log.some((l) => l.text === 'Omen: Old Debt — Ash Rats stir.')).toBe(true);
  });

  it('blitz enemies attack as they move onto your space; others only once already there', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['f1'];
    g.enemies.push({ uid: 3, kind: 'wolf', hex: P('start', 1), active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies[0]!.hex).toEqual(P('start', 0));
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: false });
    expect(g.events.findIndex((e) => e.e === 'enemyMove')).toBeLessThan(g.events.findIndex((e) => e.e === 'enemyAttack'));

    let h2 = start(1, 'solo');
    h2.decks.agendas = ['flat', 'flat'];
    h2.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 1), active: false });
    h2 = ok(h2, 0, { a: 'endTurn' });
    expect(h2.enemies[0]!.hex).toEqual(P('start', 0));
    expect(h2.events.some((e) => e.e === 'enemyAttack')).toBe(false);
    h2 = ok(h2, 0, { a: 'endTurn' });
    expect(h2.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: false });
  });

  it('revealed faction agendas make that faction ignore you', () => {
    let g = start(1, 'solo');
    g.players[0]!.agendas = ['f0'];
    g = ok(g, 0, { a: 'revealAgenda', id: 'f0' });
    expect(g.players[0]!.revealed).toBe('f0');
    g.decks.agendas = ['f0'];
    g.enemies.push({ uid: 7, kind: 'cultist', hex: P('start', 0), active: true });
    expect(availableActions(g, 0).encounter).toEqual(['town']);
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events.some((e) => e.e === 'dice')).toBe(false);
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'f0', kinds: ['cultist'], activates: [], acted: [] });
  });

  it('reshuffling the agenda deck feeds the trailing faction', () => {
    let g = start(1, 'solo');
    g.decks.agendas = [];
    g.discards.agendas = ['flat', 'map'];
    g.power = [2, 0];
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.power).toEqual([2, 1]);
  });

  it('fires power events once and ends the game at the end of the track', () => {
    const g = start(2);
    for (const p of g.players) p.agendas = [];
    runEffects(g, 0, [{ k: 'power', side: 0, n: 3 }]);
    expect(g.firedPowerEvents).toEqual(['0:3']);
    expect(g.players.map((p) => p.glimmer)).toEqual([5, 5]);
    runEffects(g, 0, [{ k: 'power', side: 0, n: -1 }, { k: 'power', side: 0, n: 1 }]);
    expect(g.players.map((p) => p.glimmer)).toEqual([5, 5]);
    runEffects(g, 0, [{ k: 'power', side: 0, n: 3 }]);
    expect(g.pending).toMatchObject({ kind: 'gameOver', winners: [] });
    expect(err(g, 0, { a: 'camp' })).toMatch(/over/);
  });

  it('track end in team mode: the table wins only at the pooled goal', () => {
    const g = start(2, 'team');
    expect(goalFor(g)).toBe(goalForMode('team', 2));
    expect(goalForMode('team', 2)).toBeLessThanOrEqual(20);
    g.players[0]!.agendas = ['f0', 'flat'];
    g.players[1]!.agendas = ['f0'];
    runEffects(g, 0, [{ k: 'power', side: 0, n: 6 }]); // each f0 = 3 + 6 lead = 9, flat 2
    expect(teamInfluence(g)).toBe(20);
    expect(g.pending).toMatchObject({ kind: 'gameOver', winners: [0, 1] });
  });
});

describe('influence and victory', () => {
  it('scores every agenda rule', () => {
    const g = start(1, 'solo');
    const p = g.players[0]!;
    const only = (id: string) => {
      p.agendas = [id];
      return influence(g, 0);
    };
    expect(only('flat')).toBe(2);
    g.power = [3, 1];
    expect(only('f0')).toBe(5);
    expect(only('f1')).toBe(0);
    g.power = [1, 1];
    expect(only('f1')).toBe(3);
    g.tiles.forEach((t, i) => (t.faceUp = i < 5));
    expect(only('map')).toBe(0);
    g.tiles.forEach((t, i) => (t.faceUp = i < 6));
    expect(only('map')).toBe(2);
    expect(only('all')).toBe(0);
    p.sigils = ['M', 'A', 'G', 'I', 'C', 'K', 'S'];
    expect(only('all')).toBe(5);
    expect(only('sig')).toBe(2);
    p.sigils = ['M'];
    expect(only('sig')).toBe(0);
    expect(only('gold')).toBe(0);
    p.glimmer = 6;
    expect(only('gold')).toBe(2);
    expect(only('quest')).toBe(0);
    p.questsDone = 1;
    expect(only('quest')).toBe(3);
    expect(only('kill')).toBe(0);
    p.kills = 1;
    expect(only('kill')).toBe(2);
    expect(only('items')).toBe(0); // stick + tonic
    p.inventory.push('charm');
    expect(only('items')).toBe(2);
    p.agendas = ['flat', 'kill', 'items'];
    expect(influence(g, 0)).toBe(6);
  });

  it('goals by mode and player count', () => {
    expect(goalFor(start(1, 'solo'))).toBe(SOLO_GOAL);
    expect(goalFor(start(2, 'rivals'))).toBe(RIVAL_GOALS[1]);
    expect(goalFor(start(4, 'rivals'))).toBe(RIVAL_GOALS[3]);
    expect(goalFor(start(3, 'team'))).toBe(TEAM_GOAL_BASE + 3 * TEAM_GOAL_PER_PLAYER);
  });

  it('a rival at the goal may declare victory on their turn, or wait; below it again, they cannot', () => {
    let g = start(2);
    const p = g.players[0]!;
    p.sigils = ['M', 'A', 'G', 'I', 'C', 'K', 'S'];
    p.glimmer = 6;
    p.questsDone = 1;
    p.agendas = ['flat', 'all', 'gold', 'quest'];
    expect(err(g, 1, { a: 'declareVictory' })).toMatch(/turn/);
    g = ok(g, 0, { a: 'camp' });
    expect(g.pending.kind).toBe('none'); // reaching the goal does not end the game by itself
    expect(availableActions(g, 0).victory).toBe(true);
    // they drop below the goal: no declaring until they climb back
    const held = g.players[0]!.agendas;
    g.players[0]!.agendas = [];
    expect(availableActions(g, 0).victory).toBe(false);
    expect(err(g, 0, { a: 'declareVictory' })).toMatch(/influence first/);
    g.players[0]!.agendas = held;
    g = ok(g, 0, { a: 'declareVictory' });
    expect(g.pending).toMatchObject({ kind: 'gameOver', winners: [0] });
  });
});

describe('purity, determinism, saves', () => {
  it('apply never mutates its input', () => {
    let g = start(2);
    for (let i = 0; i < 300 && g.pending.kind !== 'gameOver'; i++) {
      const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
      const act = botAction(g, seat);
      const before = JSON.stringify(g);
      const r = apply(g, seat, act);
      expect(JSON.stringify(g)).toBe(before);
      g = r.ok ? r.state : ok(g, g.turn, { a: 'endTurn' });
    }
  });

  it('same seed and actions give the same game', () => {
    const run = (seed: number) => {
      let g = start(3, 'rivals', seed);
      for (let i = 0; i < 400 && g.pending.kind !== 'gameOver'; i++) {
        const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
        const r = apply(g, seat, botAction(g, seat));
        g = r.ok ? r.state : ok(g, g.turn, { a: 'endTurn' });
      }
      return JSON.stringify(g);
    };
    expect(run(11)).toBe(run(11));
    expect(run(11)).not.toBe(run(12));
  });

  it('state is plain JSON and survives a save round trip', () => {
    const g = start(2);
    const back = migrate(JSON.stringify(g));
    expect(back).toEqual({ ...g, events: [] });
    expect(migrate('{oops')).toBeNull();
    expect(migrate({ version: 99 })).toBeNull();
    expect(migrate(null)).toBeNull();
    expect(migrate({ ...g, players: 'x' })).toBeNull();
  });

  it('upgrades a version 1 save: tile positions become space 0 of that tile', () => {
    const g = start(2);
    g.enemies.push({ uid: 4, kind: 'rat', hex: P('grove', 2), active: true });
    const old = JSON.parse(JSON.stringify(g));
    old.version = 1;
    for (const x of [...old.players, ...old.enemies]) x.hex = { q: x.hex.q, r: x.hex.r };
    const back = migrate(JSON.stringify(old))!;
    expect(back).not.toBeNull();
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.players.map((p) => p.hex)).toEqual([P('start', 0), P('start', 0)]);
    expect(back.enemies[0]!.hex).toEqual(P('grove', 0));
    expect(apply(back, 0, { a: 'camp' }).ok).toBe(true);
    const broken = { ...old, players: [{ ...old.players[0], hex: 'x' }] };
    expect(migrate(broken)).toBeNull(); // the caller keeps the raw save
  });
});

describe('bot on the fixture', () => {
  for (const n of [1, 2, 4]) {
    it(`finishes ${n}-player games`, () => {
      for (const seed of [1, 2, 3]) {
        let g = start(n, n === 1 ? 'solo' : 'rivals', seed);
        let steps = 0;
        while (g.pending.kind !== 'gameOver') {
          expect(g.round).toBeLessThan(400);
          expect(steps++).toBeLessThan(100_000);
          const seat = g.pending.kind !== 'none' ? g.pending.player : g.turn;
          const r = apply(g, seat, botAction(g, seat));
          if (r.ok) g = r.state;
          else g = ok(g, g.turn, { a: 'endTurn' });
        }
      }
    });
  }
});

describe('enemy attacks are fights', () => {
  /** One wanderer on start space 1 with an Ash Rat (weak: head, body; level 1) on the same space; the omen names rats. */
  function ratAttack(): GameState {
    const g = start(1, 'solo');
    g.decks.agendas = ['flat', 'flat'];
    g.players[0]!.hex = P('start', 1);
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 1), active: false });
    return ok(g, 0, { a: 'endTurn' });
  }

  it('an omen attack opens a free fight roll for the wanderer it targets', () => {
    const g = ratAttack();
    expect(g.round).toBe(2);
    expect(g.pending).toMatchObject({ kind: 'roll', purpose: 'fight', player: 0, enemy: 3, ambush: 'round', need: 1 });
    // the board's lunge plays before the fight's dice
    const atk = g.events.findIndex((e) => e.e === 'enemyAttack');
    expect(atk).toBeGreaterThanOrEqual(0);
    expect(g.events.findIndex((e, i) => i > atk && e.e === 'dice')).toBeGreaterThan(atk);
    expect(g.pendingAttacks).toEqual([]);
    // nothing else may happen until it is fought
    expect(apply(g, 0, { a: 'camp' }).ok).toBe(false);
    expect(botAction(g, 0).a).toMatch(/acceptRoll|reroll/);
  });

  it('accepting the roll can kill the enemy, hurt the wanderer, or both; the round goes on', () => {
    const blank = answer(ratAttack(), 0, [0, 0, 0]); // all blank: nothing to anyone
    expect(blank.enemies).toHaveLength(1);
    expect(blank.players[0]!.damage).toBe(0);
    expect(blank.pending.kind).toBe('none');
    expect(blank.turn).toBe(0);
    expect(blank.actionsLeft).toBe(2); // the fight was free

    const kill = answer(ratAttack(), 0, [2, 0, 0]); // one star on its head: dead, and the star hurts you
    expect(kill.enemies).toEqual([]);
    expect(kill.players[0]!.damage).toBe(1);
    expect(kill.players[0]!.kills).toBe(1);
    expect(kill.events.find((e) => e.e === 'fightHit')).toEqual({ e: 'fightHit', uid: 3, seat: 0, dealt: 1, need: 1, struck: true, killed: true });

    const both = answer(ratAttack(), 0, [2, 5, 0]); // three stars: overkill hurts you for all three
    expect(both.enemies).toEqual([]);
    expect(both.players[0]!.damage).toBe(3);

    // an ogre (body only, level 2) missed by two starred dice: they still hurt (2 × 2), and it is back to full
    const g = start(1, 'solo');
    g.decks.agendas = ['flat', 'flat'];
    g.players[0]!.hex = P('start', 1);
    g.enemies.push({ uid: 3, kind: 'ogre', hex: P('start', 1), active: false });
    const hurt = answer(ok(g, 0, { a: 'endTurn' }), 0, [2, 3, 0]);
    expect(hurt.enemies).toHaveLength(1);
    expect(hurt.players[0]!.damage).toBe(4);
    expect(hurt.events.find((e) => e.e === 'fightHit')).toMatchObject({ dealt: 0, struck: true, killed: false });
  });

  it('a wanderer can fall in the fight: back to the start, but their coming turn is kept', () => {
    const g = ratAttack();
    g.players[0]!.damage = g.players[0]!.maxHp - 1;
    const after = answer(g, 0, [2, 3, 0]);
    expect(isDefeated(after.players[0]!)).toBe(false);
    expect(after.players[0]!.defeats).toBe(1);
    expect(after.players[0]!.hex).toEqual(P('start', 0));
    expect(after.turn).toBe(0);
    expect(after.actionsLeft).toBe(2);
  });

  it('several attacks in one round are fought one at a time, then play continues', () => {
    let g = start(2);
    g.decks.agendas = ['flat', 'flat'];
    g.players[0]!.hex = P('start', 1);
    g.players[1]!.hex = P('start', 2);
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 2), active: false });
    g.enemies.push({ uid: 4, kind: 'rat', hex: P('start', 1), active: false });
    g = ok(ok(g, 0, { a: 'endTurn' }), 1, { a: 'endTurn' });
    expect(g.round).toBe(2);
    // all enemies moved (none needed to), then the oldest attack is fought first
    expect(g.pending).toMatchObject({ kind: 'roll', purpose: 'fight', player: 1, enemy: 3 });
    expect(g.pendingAttacks).toEqual([{ uid: 4, seat: 0, ranged: false, at: P('start', 1), when: 'round' }]);
    expect(apply(g, 0, { a: 'acceptRoll' }).ok).toBe(false); // not seat 0's fight yet
    g = answer(g, 1, [0, 0, 0]); // blanks: the rat lives
    expect(g.players[1]!.damage).toBe(0);
    expect(g.pending).toMatchObject({ kind: 'roll', purpose: 'fight', player: 0, enemy: 4 });
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 4, seat: 0, ranged: false });
    g = answer(g, 0, [2, 0, 0]);
    expect(g.enemies.map((e) => e.uid)).toEqual([3]);
    expect(g.pending.kind).toBe('none');
    expect(g.pendingAttacks).toEqual([]);
    expect(g.turn).toBe(0);
    expect(g.actionsLeft).toBe(2);
    expect(apply(g, 0, { a: 'camp' }).ok).toBe(true);
  });

  it('an attack whose wanderer was already sent back to the start is dropped', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['flat', 'flat'];
    g.players[0]!.hex = P('start', 1);
    g.players[0]!.damage = g.players[0]!.maxHp - 1;
    g.enemies.push({ uid: 3, kind: 'ogre', hex: P('start', 1), active: false }); // answers rat omens; body only
    g.enemies.push({ uid: 4, kind: 'ogre', hex: P('start', 1), active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.pending).toMatchObject({ kind: 'roll', enemy: 3 });
    g = answer(g, 0, [2, 3, 0]); // misses its body; two stars hurt: falls
    expect(g.players[0]!.defeats).toBe(1);
    expect(g.pending.kind).toBe('none');
    expect(g.pendingAttacks).toEqual([]);
    expect(g.enemies).toHaveLength(2);
  });

  it('bots answer every attack and games keep going', () => {
    let g = ratAttack();
    for (let i = 0; i < 6 && g.pending.kind !== 'none'; i++) g = ok(g, 0, botAction(g, 0));
    expect(g.pending.kind).toBe('none');
    expect(g.turn).toBe(0);
  });

  it('encounters are levelled 1 by the start to 4 on the far border, and pay more out there', () => {
    const g = start(1, 'solo');
    expect(encounterLevel(g, g.players[0]!.hex)).toBe(1); // the start tile (real campaigns: see traits.test)
    expect(levelEffects([{ k: 'glimmer', n: 1 }, { k: 'glimmer', n: -2 }, { k: 'damage', n: 1 }, { k: 'xp', n: 1 }], 4))
      .toEqual([{ k: 'glimmer', n: 4 }, { k: 'glimmer', n: -2 }, { k: 'damage', n: 2 }, { k: 'xp', n: 2 }]);
    expect(levelEffects([{ k: 'glimmer', n: 3 }], 1)).toEqual([{ k: 'glimmer', n: 3 }]);
    expect(levelEffects([{ k: 'glimmer', n: 3 }], 2)).toEqual([{ k: 'glimmer', n: 6 }]);
  });

  it('trades items with a wanderer on your space: ask, answer, offer, both accept; no action spent', () => {
    let g = start(2);
    g.enemies = [];
    g.players[1]!.hex = { ...g.players[0]!.hex };
    g.players[0]!.inventory = ['tonic'];
    g.players[1]!.inventory = ['charm'];
    expect(err(g, 0, { a: 'tradeAccept' })).toMatch(/No trade/);
    g = ok(g, 0, { a: 'tradeAsk', to: 1 });
    expect(g.trade).toMatchObject({ from: 0, to: 1, open: false });
    expect(err(g, 0, { a: 'tradeOffer', item: 'tonic' })).toMatch(/answer/);
    g = ok(g, 1, { a: 'tradeAnswer', yes: true }); // not their turn: trading is free and any time
    g = ok(g, 0, { a: 'tradeOffer', item: 'tonic' });
    g = ok(g, 1, { a: 'tradeOffer', item: 'charm' });
    g = ok(g, 0, { a: 'tradeAccept' });
    expect(g.trade!.ok).toEqual([true, false]);
    g = ok(g, 1, { a: 'tradeOffer', item: null }); // a changed offer clears both accepts
    expect(g.trade!.ok).toEqual([false, false]);
    g = ok(g, 1, { a: 'tradeOffer', item: 'charm' });
    g = ok(g, 0, { a: 'tradeAccept' });
    g = ok(g, 1, { a: 'tradeAccept' });
    expect(g.trade).toBeNull();
    expect(g.players[0]!.inventory).toEqual(['charm']);
    expect(g.players[1]!.inventory).toEqual(['tonic']);
    expect(g.actionsLeft).toBe(2);
    // a no ends it; an enemy on the space or being apart stops it before it starts
    g = ok(g, 0, { a: 'tradeAsk', to: 1 });
    g = ok(g, 1, { a: 'tradeAnswer', yes: false });
    expect(g.trade).toBeNull();
    g.enemies.push({ uid: 7, kind: 'rat', hex: { ...g.players[0]!.hex }, active: false });
    expect(err(g, 0, { a: 'tradeAsk', to: 1 })).toMatch(/enemy/);
    g.enemies = [];
    g.players[1]!.hex = P('start', 1);
    expect(err(g, 0, { a: 'tradeAsk', to: 1 })).toMatch(/same space/);
  });

  it('the first player passes left after a round in which the agenda deck ran out', () => {
    let g = start(2);
    g.enemies = [];
    g = ok(g, 0, { a: 'endTurn' });
    g = ok(g, 1, { a: 'endTurn' });
    expect(g.first).toBe(0); // the deck has cards: nothing changes
    expect(g.turn).toBe(0);
    g.decks.agendas = [];
    g.discards.agendas = ['f0', 'f0'];
    g = ok(g, 0, { a: 'endTurn' });
    g = ok(g, 1, { a: 'endTurn' }); // the omen draw reshuffles the deck
    expect(g.first).toBe(1);
    expect(g.turn).toBe(1);
    expect(g.rotateFirst).toBe(false);
    g = ok(g, 1, { a: 'endTurn' });
    expect(g.turn).toBe(0);
    const round = g.round;
    g = ok(g, 0, { a: 'endTurn' }); // back to the first player: a new round
    expect(g.round).toBe(round + 1);
    expect(g.turn).toBe(1);
  });

  it('a version 4 save has nobody Well Rested', () => {
    const old = JSON.parse(JSON.stringify(start(2)));
    old.version = 4;
    for (const p of old.players) { delete p.rested; delete p.agendasOwed; }
    delete old.first; delete old.rotateFirst;
    const back = migrate(JSON.stringify(old))!;
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.players.every((p) => p.rested === false && p.agendasOwed === 0)).toBe(true);
    expect(back.first).toBe(0);
  });

  it('a version 2 save gains an empty attack queue', () => {
    const old = JSON.parse(JSON.stringify(start(1, 'solo')));
    old.version = 2;
    delete old.pendingAttacks;
    const back = migrate(JSON.stringify(old))!;
    expect(back.version).toBe(SAVE_VERSION);
    expect(back.pendingAttacks).toEqual([]);
  });
});

describe('enemies cross facedown tiles', () => {
  const shrine = h(0, -1); // facedown in the fixture
  /** Plain moves between face-up spaces (the old way enemies walked: never onto a facedown tile). */
  function faceUpDistance(g: GameState, a: Pos, b: Pos): number {
    const seen = new Map<string, number>([[key3(a), 0]]);
    const q = [a];
    for (let i = 0; i < q.length; i++) {
      const d = seen.get(key3(q[i]!))!;
      for (const n of spaceGraph(g).get(key3(q[i]!)) ?? []) {
        if (!faceUp(g, n) || seen.has(key3(n))) continue;
        seen.set(key3(n), d + 1);
        q.push(n);
      }
    }
    return seen.get(key3(b)) ?? Infinity;
  }

  it('a whole facedown tile is one step for an enemy', () => {
    const g = start(1, 'solo');
    // the widest shortcut a facedown tile offers: two face-up spaces that both touch it, far apart over face-up ground
    let best: { a: Pos; b: Pos; tile: Hex; d: number } | null = null;
    for (const t of g.tiles.filter((x) => !x.faceUp)) {
      const rim = faceUpSpaces(g).filter((p) => touchedHidden(g, p).some((x) => x.q === t.hex.q && x.r === t.hex.r));
      for (const a of rim) for (const b of rim) {
        const d = faceUpDistance(g, a, b);
        if (!best || d > best.d) best = { a, b, tile: t.hex, d };
      }
    }
    const { a, b, tile } = best!;
    expect(best!.d).toBeGreaterThan(2);
    g.players[0]!.hex = b;
    g.enemies.push({ uid: 3, kind: 'rat', hex: a, active: false });
    expect(enemyTarget(g, 3)).toEqual({ seat: 0, distance: 2 }); // a, across the hidden tile, b
    // standing on the tile's back: one step from every face-up space touching it
    g.enemies[0]!.hex = { ...tile, s: -1 };
    expect(isEnemySpot(g, g.enemies[0]!.hex)).toBe(true);
    expect(isEnemySpot(g, { q: 1, r: 0, s: -1 })).toBe(false); // the grove is face up: no tile-back spot there
    expect(enemyTarget(g, 3)).toEqual({ seat: 0, distance: 1 });
    // two omens walk it across, one space each: a → the hidden tile (one step) → b
    let r = start(1, 'solo');
    r.decks.agendas = ['flat', 'flat'];
    r.players[0]!.hex = b;
    r.enemies.push({ uid: 3, kind: 'rat', hex: a, active: false });
    r = ok(r, 0, { a: 'endTurn' });
    const first = r.events.filter((e) => e.e === 'enemyMove');
    expect(first.map((m) => (m as { to: Pos }).to)).toEqual([{ ...tile, s: -1 }]);
    r = ok(r, 0, { a: 'endTurn' });
    const second = r.events.filter((e) => e.e === 'enemyMove');
    expect(second.map((m) => (m as { to: Pos }).to)).toEqual([b]);
    expect(r.enemies[0]!.hex).toEqual(b);
  });

  it('wanderers still cannot step onto a facedown tile', () => {
    const g = start(1, 'solo');
    expect(legalMoves(g, 0).every((p) => p.s >= 0 && faceUp(g, p))).toBe(true);
  });

  it('flipping a tile an enemy is crossing puts it on a real space of that tile', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 3, kind: 'rat', hex: { ...shrine, s: -1 }, active: true });
    standTouching(g, 0, shrine);
    g = ok(g, 0, { a: 'explore', hex: shrine });
    const e = g.enemies.find((x) => x.uid === 3)!;
    expect(e.hex.q === shrine.q && e.hex.r === shrine.r).toBe(true);
    expect(isSpace(g, e.hex)).toBe(true);
    expect(g.events).toContainEqual({ e: 'enemyMove', uid: 3, from: { ...shrine, s: -1 }, to: e.hex });
    // a save keeps a tile-back position as it is
    const back = migrate(JSON.stringify({ ...g, enemies: [{ uid: 9, kind: 'rat', hex: { q: 1, r: -1, s: -1 }, active: false }] }))!;
    expect(back.enemies[0]!.hex).toEqual({ q: 1, r: -1, s: -1 });
  });
});
