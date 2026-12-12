import { describe, expect, it, vi } from 'vitest';

// The engine falls back to src/data's contentFor(); stub it so these tests never load the real content files.
vi.mock('../src/data/index', () => ({
  contentFor: (id: string) => {
    throw new Error(`no real content in unit tests (${id})`);
  },
}));

import {
  apply, availableActions, botAction, enemyLevel, enemyTarget, explorable, fightable, influence, isDefeated, isSpace, legalMoves,
  newGame, registerContent, runEffects, spaceGraph, teamInfluence, goalFor,
} from '../src/core/engine';
import { migrate, SAVE_VERSION } from '../src/core/save';
import type { Action, GameMode, GameState, Hex, Pending, Pos } from '../src/core/types';
import { FIX, fixtureContent } from './fixture';
import { CAMP_HEAL, ENEMY_STEPS, MOVE_SPACES, QUEST_AGENDA_DRAW, goalForMode, RIVAL_GOALS, SOLO_GOAL, TEAM_GOAL_BASE, TEAM_GOAL_PER_PLAYER } from '../src/data/balance';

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

  it('moves up to MOVE_SPACES (3) spaces along the space graph, face-up tiles only', () => {
    expect(MOVE_SPACES).toBe(3); // the expectations below are worked out for 3
    let g = start(1, 'solo');
    // start:0 is the centre of the start tile; tower, shrine and crater are still facedown
    expect(sortPos(legalMoves(g, 0))).toEqual(sortPos([
      P('start', 1), P('start', 2), P('start', 3), P('start', 4), P('grove', 2), P('grove', 0), P('grove', 1),
      P('blight', 0), P('blight', 1), P('blight', 2), P('bog', 0),
    ]));
    expect(err(g, 0, { a: 'move', to: P('field', 1) })).toMatch(/reach/); // 4 spaces away
    expect(err(g, 0, { a: 'move', to: P('crater', 0) })).toMatch(/reach/); // facedown
    g = ok(g, 0, { a: 'move', to: P('grove', 0) });
    expect(g.players[0]!.hex).toEqual(P('grove', 0));
    expect(g.events).toContainEqual({ e: 'move', seat: 0, path: [P('start', 0), P('start', 1), P('grove', 2), P('grove', 0)] });
  });

  it('entering a mountain or marsh space from another tile costs 2', () => {
    const g = start(1, 'solo');
    expect(legalMoves(g, 0)).toContainEqual(P('bog', 0)); // start:2 (1) + marsh (2) = 3
    expect(legalMoves(g, 0)).not.toContainEqual(P('bog', 1)); // the marsh used up the move
    g.players[0]!.hex = P('bog', 0);
    expect(legalMoves(g, 0)).toContainEqual(P('peak', 2)); // bog:1 (1, same tile) + mountain (2) = 3
    expect(legalMoves(g, 0)).not.toContainEqual(P('peak', 1));
    g.players[0]!.hex = P('peak', 2);
    expect(legalMoves(g, 0)).toContainEqual(P('peak', 1)); // inside a mountain tile, spaces cost 1
  });

  it('an active hostile enemy stops you on its space (dormant ones do not)', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 99, kind: 'rat', hex: P('start', 1), active: false });
    expect(legalMoves(g, 0)).toContainEqual(P('grove', 2));
    g.enemies[0]!.active = true;
    expect(legalMoves(g, 0)).toContainEqual(P('start', 1));
    expect(legalMoves(g, 0)).not.toContainEqual(P('grove', 2));
    expect(err(g, 0, { a: 'move', to: P('grove', 2) })).toMatch(/reach/);
    g = ok(g, 0, { a: 'move', to: P('start', 1) });
    expect(g.players[0]!.hex).toEqual(P('start', 1));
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

  it('entering a blighted tile from another tile gives wildmagic unless warded', () => {
    let g = start(1, 'solo');
    const g2 = ok(g, 0, { a: 'move', to: P('blight', 0) });
    expect(g2.players[0]!.wild).toBe(1);
    const g3 = ok(g2, 0, { a: 'move', to: P('blight', 2) }); // inside the same tile: nothing more
    expect(g3.players[0]!.wild).toBe(1);
    g.players[0]!.equipped.apparel = 'cloak'; // ward 1
    g = ok(g, 0, { a: 'move', to: P('blight', 0) });
    expect(g.players[0]!.wild).toBe(0);
  });

  it('the space graph is built once per layout', () => {
    const g = start(1, 'solo');
    const g2 = ok(g, 0, { a: 'camp' });
    expect(spaceGraph(g2)).toBe(spaceGraph(g));
    expect(spaceGraph(g).get('0,0,0')).toHaveLength(4);
  });

  it('explore flips an adjacent facedown tile and spawns its enemies dormant', () => {
    let g = start(1, 'solo');
    expect(sortHex(explorable(g, 0))).toEqual(sortHex([h(1, -1), h(0, -1), h(-1, 1)]));
    expect(err(g, 0, { a: 'explore', hex: h(2, -1) })).toMatch(/adjacent/);
    g = ok(g, 0, { a: 'explore', hex: h(1, -1) });
    expect(g.tiles.find((t) => t.tile === 'tower')!.faceUp).toBe(true);
    expect(g.enemies).toEqual([{ uid: 1, kind: 'wolf', hex: P('tower', 2), active: false }]); // its last space
    expect(g.events).toContainEqual({ e: 'flip', hex: h(1, -1) });
  });

  it('explore works from any space of your tile', () => {
    const g = start(1, 'solo');
    g.players[0]!.hex = P('start', 3);
    expect(sortHex(explorable(g, 0))).toEqual(sortHex([h(1, -1), h(0, -1), h(-1, 1)]));
  });

  it('blitz enemies strike when you move onto their space', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 5, kind: 'wolf', hex: P('start', 1), active: true });
    g = ok(g, 0, { a: 'move', to: P('start', 1) });
    expect(g.events.filter((e) => e.e === 'dice')).toHaveLength(1);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 5, seat: 0, ranged: false });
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
    expect(availableActions(g, 0).encounter).toEqual([]);
    expect(err(g, 0, { a: 'encounter', deck: 'town' })).toMatch(/One encounter/);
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

  it('cannot encounter with an active enemy on the space', () => {
    const g = start(1, 'solo');
    g.enemies.push({ uid: 9, kind: 'rat', hex: P('start', 0), active: true });
    expect(err(g, 0, { a: 'encounter', deck: 'town' })).toMatch(/enemy/);
  });

  it('enforces requirements and forced options', () => {
    let g = start(1, 'solo');
    g.players[0]!.hex = P('blight', 0);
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
    g.players[1]!.hex = P('grove', 0);
    g.players[1]!.equipped.familiar = 'toad';
    g.decks.wild = ['w1'];
    g = ok(g, 1, { a: 'encounter', deck: 'wild' });
    g = ok(g, 1, { a: 'choose', option: 0 });
    let r = roll(g);
    expect(r.purpose).toBe('test');
    expect(r.need).toBe(2);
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
    roll(g).dice = [0, 1, 3]; // two successes
    g = ok(g, 1, { a: 'acceptRoll' });
    expect(g.pending).toMatchObject({ kind: 'result', text: 'You learn.' });
    expect(g.players[1]!.xp).toBe(1);
  });

  it('a failed test applies the fail effects', () => {
    let g = start(1, 'solo');
    g.players[0]!.hex = P('grove', 0);
    g.decks.wild = ['w1'];
    g = ok(g, 0, { a: 'encounter', deck: 'wild' });
    g = ok(g, 0, { a: 'choose', option: 0 });
    expect(roll(g).rerolls).toBe(0);
    roll(g).dice = [3, 4, 0];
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
    expect(g.pending).toEqual({ kind: 'shop', player: 0, interactions: 3 });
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
    expect(err(g, 0, { a: 'buy', item: 'plate' })).toMatch(/glimmer/);
    g = ok(g, 0, { a: 'buy', item: 'cloak' });
    expect(g.players[0]!.glimmer).toBe(1);
    expect(g.players[0]!.equipped.apparel).toBe('cloak');
    expect(g.shopRow).toHaveLength(4);
    g = ok(g, 0, { a: 'sell', item: 'tonic' });
    expect(g.players[0]!.glimmer).toBe(1); // tonic cost 1 sells for 0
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
    r.dice = [0, 4, 3]; // crown hit, blank, wound
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.enemies).toEqual([]);
    expect(g.players[0]!.damage).toBe(1);
    expect(g.players[0]!.xp).toBe(1);
    expect(g.players[0]!.kills).toBe(1);
    expect(g.events).toContainEqual({ e: 'enemyDie', uid: 3 });
  });

  it('armor cancels wounds; damage scales with level; armored needs one more hit', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 3, kind: 'brute', hex: P('start', 0), active: true });
    g.players[0]!.equipped.apparel = 'cloak';
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    expect(roll(g).need).toBe(3); // level 3 +1 armored, capped at 3 dice
    roll(g).dice = [0, 3, 5]; // 1 crown hit, 2 wounds
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.enemies).toHaveLength(1);
    expect(g.players[0]!.damage).toBe(3); // (2 - 1 armor) * level 3
  });

  it('wild enemies give wildmagic; fleeing survivors go dormant', () => {
    let g = start(1, 'solo');
    g.enemies.push({ uid: 4, kind: 'ghost', hex: P('start', 0), active: true });
    g = ok(g, 0, { a: 'fight', enemy: 4 });
    roll(g).dice = [4, 4, 3];
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.players[0]!.wild).toBe(1);
    expect(g.players[0]!.damage).toBe(0);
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
    expect(enemyLevel(g, 'cultist')).toBe(1);
    g.power[0] = 3;
    expect(enemyLevel(g, 'cultist')).toBe(2);
    g.power[0] = 20;
    expect(enemyLevel(g, 'cultist')).toBe(4);
  });
});

describe('health and growth', () => {
  it('defeat drops the pack, heals, keeps wildmagic, returns to start and ends the turn', () => {
    let g = start(2);
    const p = g.players[0]!;
    p.damage = 15;
    p.inventory = ['tonic', 'bow'];
    p.equipped.apparel = 'plate';
    g = ok(g, 0, { a: 'move', to: P('blight', 0) });
    const q = g.players[0]!;
    expect(isDefeated(q)).toBe(false);
    expect(q.inventory).toEqual([]);
    expect(q.equipped.apparel).toBe('plate');
    expect(q.damage).toBe(0);
    expect(q.wild).toBe(1);
    expect(q.hex).toEqual(P('start', 0));
    expect(q.defeats).toBe(1);
    expect(g.turn).toBe(1);
    expect(g.discards.items).toEqual(expect.arrayContaining(['tonic', 'bow']));
    expect(g.events.some((e) => e.e === 'defeated')).toBe(true);
  });

  it('wildmagic alone never leaves you defeated after the reset', () => {
    const g = start(1, 'solo');
    g.players[0]!.wild = 15;
    runEffects(g, 0, [{ k: 'wild', n: 3 }]);
    expect(g.players[0]!.wild).toBe(12);
    expect(g.players[0]!.damage).toBe(0);
  });

  it('levels up: two sigil choices, a held sigil gives a perk instead', () => {
    let g = start(1, 'solo');
    g.players[0]!.xp = 3; // needs 3 + 1 sigil = 4
    g.enemies.push({ uid: 3, kind: 'rat', hex: P('start', 0), active: true });
    g = ok(g, 0, { a: 'fight', enemy: 3 });
    roll(g).dice = [0, 0, 0];
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.pending.kind).toBe('levelUp');
    if (g.pending.kind !== 'levelUp') return;
    expect(g.pending.choices).toHaveLength(2);
    expect(g.players[0]!.xp).toBe(0);
    g.pending.choices = ['A', 'M'];
    g = ok(g, 0, { a: 'pickSigil', sigil: 'A' });
    expect(g.players[0]!.sigils).toEqual(['M', 'A']);
    g.pending = { kind: 'levelUp', player: 0, choices: ['M', 'M'] };
    g = ok(g, 0, { a: 'pickSigil', sigil: 'M' });
    expect(g.players[0]!.sigils).toEqual(['M', 'A']);
    expect(g.players[0]!.perks).toEqual(['p-m']);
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
    g = ok(g, 0, { a: 'explore', hex: h(0, -1) });
    g = ok(g, 0, { a: 'move', to: P('shrine', 1) }); // start:4 → shrine:1; turn ends (solo): round 2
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
    roll(g).dice = [0, 0, 0];
    g = ok(g, 0, { a: 'acceptRoll' });
    expect(g.quests[0]!.done).toBe(true);
    expect(g.players[0]!.questsDone).toBe(1);
    expect(g.players[0]!.agendas).toHaveLength(1 + QUEST_AGENDA_DRAW); // completing a quest draws agendas
    expect(g.players[0]!.glimmer).toBe(gl + 2);
  });
});

describe('end of round and factions', () => {
  it('the omen wakes only its kinds, which close in up to ENEMY_STEPS spaces, then attack', () => {
    expect(ENEMY_STEPS).toBe(3); // the expectations below are worked out for 3
    let g = start(1, 'solo');
    g.decks.agendas = ['f0', 'f0', 'f0', 'f0'];
    g.enemies.push({ uid: 7, kind: 'cultist', hex: P('field', 3), active: false }); // 6 spaces from start:0
    g.enemies.push({ uid: 8, kind: 'rat', hex: P('field', 0), active: true }); // awake, but not named: stays put
    g.enemies.push({ uid: 9, kind: 'rat', hex: P('grove', 1), active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.round).toBe(2);
    expect(g.events).toContainEqual({ e: 'omen', agenda: 'f0', kinds: ['cultist'], activates: ['cultist'], acted: [7] });
    const c = g.enemies.find((e) => e.uid === 7)!;
    expect(c.active).toBe(true);
    expect(c.hex).toEqual(P('grove', 1)); // 3 of the 6 spaces: field:0/2 → field:1 → grove:1
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(3);
    expect(g.enemies.find((e) => e.uid === 8)!.hex).toEqual(P('field', 0));
    expect(g.enemies.find((e) => e.uid === 9)!.active).toBe(false);
    expect(g.events.some((e) => e.e === 'enemyMove' && e.uid !== 7)).toBe(false);
    expect(g.discards.agendas).toContain('f0');
    expect(g.power[0]).toBe(1); // a faction omen feeds its faction
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies.find((e) => e.uid === 7)!.hex).toEqual(P('start', 0)); // not blitz: arrives without attacking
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
    g.enemies.push({ uid: 3, kind: 'archer', hex: P('start', 1), active: false });
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: true });
    expect(g.enemies[0]!.hex).toEqual(P('start', 1));
    // two spaces away: it steps to a touching space and shoots at once
    g.players[0]!.hex = P('grove', 0);
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies[0]!.hex).toEqual(P('grove', 2));
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(1);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: true });
  });

  it('a blitz enemy several spaces away charges and attacks in the same activation', () => {
    let g = start(1, 'solo');
    g.decks.agendas = ['f1'];
    g.enemies.push({ uid: 3, kind: 'wolf', hex: P('grove', 0), active: false }); // 3 spaces from start:0
    g = ok(g, 0, { a: 'endTurn' });
    expect(g.enemies[0]!.hex).toEqual(P('start', 0));
    expect(g.events.filter((e) => e.e === 'enemyMove')).toHaveLength(3);
    expect(g.events).toContainEqual({ e: 'enemyAttack', uid: 3, seat: 0, ranged: false });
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
    expect(goalForMode('team', 2)).toBeLessThanOrEqual(18);
    g.players[0]!.agendas = ['f0'];
    g.players[1]!.agendas = ['f0'];
    runEffects(g, 0, [{ k: 'power', side: 0, n: 6 }]); // each f0 = 3 + 6 lead = 9
    expect(teamInfluence(g)).toBe(18);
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

  it('a rival at the goal wins at once', () => {
    let g = start(2);
    const p = g.players[0]!;
    p.sigils = ['M', 'A', 'G', 'I', 'C', 'K', 'S'];
    p.glimmer = 6;
    p.questsDone = 1;
    p.agendas = ['flat', 'all', 'gold', 'quest'];
    g = ok(g, 0, { a: 'camp' });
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
