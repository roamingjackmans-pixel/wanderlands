// Wander Lands rules engine. Pure functions over plain-JSON GameState.
//
// HOW CONTENT IS PASSED: every function looks content up with `getContent(g.campaign)`. That checks a local
// registry first (`registerContent(id, content)`, used by tests and fixtures) and otherwise falls back to
// `contentFor(id)` from src/data. The app never needs to register anything.
//
// apply(g, seat, act) never mutates g: it structuredClones, clears `events`, applies the action, then runs the
// follow-ups (level-up / discard prompts, automatic end of turn when actions run out, victory check).
//
// Choices made where the brief left room (all numbers in src/data/balance.ts):
//  - Dormant enemies on your space may also be fought (the fight wakes them); they never block or attack.
//  - Fight hits needed = level (+1 armored), capped at the dice rolled so every enemy is beatable.
//  - Perks: 'reroll' perks are passive (+1 reroll when their sigil is used), 'ignoreWound' perks cancel one star against you
//    per fight/attack, Effect[] perks are spent with {a:'usePerk'}.
//  - A {k:'shop'} or {k:'card'} effect skips the result screen (its text goes to the log and a 'story' event).
//  - {k:'endTurn'} sets actionsLeft to 0; the turn ends once the table is no longer waiting on anything.
//  - Movement: a move action gives movePerAction movement (2) and is spent as it starts; what is left (moveLeft) can
//    be spent later the same turn, after other actions. A turn with movement left goes on until it is used or ended.
//  - startQuest from an encounter is owned by the acting player in rivals mode, shared otherwise.
//  - A faction agenda drawn as the omen gives that faction OMEN_FACTION_POWER power (keeps games finite).
//  - Spaces (src/core/spaces.ts): wanderers and enemies stand on a space of a tile. Encounters need the icon's space;
//    quests work anywhere on the tile; exploring flips a facedown tile next to your tile; trading needs the same tile.
//  - End of round: only enemies of the omen's kinds act. Each attacks its target (the nearest wanderer it does not
//    ignore; ties → least HP left, then seat order), from 1 space away if ranged, else on the same space; otherwise it
//    steps 1 space closer, and a blitz enemy that steps onto wanderers attacks each of them.
import type {
  Action, Effect, EncounterCard, EncounterOption, EnemyDef, EnemyState, FactionSide, GameEvent, GameState, Hex, ItemDef,
  ItemSlot, Pending, PlayerState, Pos, Requirement, SetupOptions, Sigil, TileDef, TraitRule,
} from './types';
import { SIGILS } from './types';
import type { Content } from '../data';
import { contentFor } from '../data';
import { rand, randInt, shuffle } from './rng';
import { distance, key, neighbors, same } from './hex';
import { buildSpaceGraph, iconAt, localSpaces, posKey, samePos, spaceCount, spaceFeatures, spawnSpace, tileOf } from './spaces';
import type { SpaceFeature, SpaceGraph } from './spaces';

export type { SpaceFeature, SpaceGraph } from './spaces';
import * as B from '../data/balance';
import { dealtTotal, hitsToKill, totalStars } from './dice';
import { SAVE_VERSION } from './save';
import { goalFor, influence, teamInfluence } from './score';

export { influence, teamInfluence, goalFor } from './score';
export { botAction } from './bot';

// ---------------------------------------------------------------------------------------------------------------
// Content

const registry: Record<string, Content> = {};
/** Register content under a campaign id (tests, fixtures, mods). Takes priority over src/data. */
export function registerContent(id: string, content: Content): void {
  registry[id] = content;
}
export function getContent(id: string): Content {
  return registry[id] ?? contentFor(id);
}

// ---------------------------------------------------------------------------------------------------------------
// Small helpers

const C = (g: GameState): Content => getContent(g.campaign);

// Hex → tile index, keyed by the tiles array itself (each apply() clones the state, so each call gets a fresh index;
// tiles are never added or removed after setup, and the size check covers setup while the board is being laid).
type TileState = GameState['tiles'][number];
const tileIndex = new WeakMap<TileState[], Map<string, TileState>>();
function tileAt(g: GameState, h: Hex): TileState | undefined {
  let m = tileIndex.get(g.tiles);
  if (!m || m.size !== g.tiles.length) {
    m = new Map();
    for (const t of g.tiles) m.set(key(t.hex), t);
    tileIndex.set(g.tiles, m);
  }
  return m.get(key(h));
}

/** Deep copy of plain JSON (much faster than structuredClone for the game state). */
function clone<T>(x: T): T {
  if (typeof x !== 'object' || x === null) return x;
  if (Array.isArray(x)) {
    const n = x.length;
    const a = new Array(n);
    for (let i = 0; i < n; i++) a[i] = clone(x[i]);
    return a as T;
  }
  const o: Record<string, unknown> = {};
  for (const k in x) o[k] = clone((x as Record<string, unknown>)[k]);
  return o as T;
}
const tileDef = (g: GameState, h: Hex) => {
  const t = tileAt(g, h);
  return t ? C(g).tiles[t.tile] : undefined;
};
const otherSide = (s: FactionSide): FactionSide => (s === 0 ? 1 : 0);

// The space graph depends only on the board layout, so it is built once per campaign (and content object) and reused.
const graphCache = new Map<string, { content: Content; n: number; graph: SpaceGraph }>();
/** Which spaces touch which on this game's board (all tiles, face up or not). Cached per campaign layout. */
export function spaceGraph(g: GameState): SpaceGraph {
  const c = C(g);
  const hit = graphCache.get(g.campaign);
  if (hit && hit.content === c && hit.n === g.tiles.length) return hit.graph;
  const graph = buildSpaceGraph(g.tiles, c.tiles);
  graphCache.set(g.campaign, { content: c, n: g.tiles.length, graph });
  return graph;
}
const touching = (g: GameState, p: Pos): Pos[] => spaceGraph(g).get(posKey(p)) ?? [];
const faceUpAt = (g: GameState, h: Hex): boolean => !!tileAt(g, h)?.faceUp;
/** A space on this tile (spawns and arrivals use the tile's own space numbering). */
const spaceOn = (h: Hex, s: number): Pos => ({ q: h.q, r: h.r, s });
/** Is this a real space of a tile on the board? */
export function isSpace(g: GameState, p: Pos): boolean {
  const t = tileAt(g, p);
  if (!t || !Number.isInteger(p.s) || p.s < 0) return false;
  return p.s < spaceCount(C(g).tiles[t.tile] ?? { id: t.tile });
}
/**
 * Where an enemy may stand: a real space, or a whole facedown tile (`s: HIDDEN_TILE`). Enemies cross facedown tiles
 * as one step; wanderers never stand on them.
 */
export function isEnemySpot(g: GameState, p: Pos): boolean {
  if (p.s === HIDDEN_TILE) return !!tileAt(g, p) && !faceUpAt(g, p);
  return isSpace(g, p);
}
/** The space index that stands for a whole facedown tile (an enemy crossing it). */
export const HIDDEN_TILE = -1;

function log(g: GameState, seat: number, text: string): void {
  g.log.push({ t: g.round, seat, text });
  if (g.log.length > B.LOG_KEEP) g.log.splice(0, g.log.length - B.LOG_KEEP);
}
function ev(g: GameState, e: GameEvent): void {
  g.events.push(e);
}
const pname = (g: GameState, seat: number): string => g.players[seat]?.name ?? `Seat ${seat + 1}`;

/** Rerolls the roll waiting now still has: its own, plus one if the roller is Well Rested. */
export function rerollsLeft(g: GameState): number {
  const pend = g.pending;
  if (pend.kind !== 'roll') return 0;
  return pend.rerolls + (g.players[pend.player]?.rested ? 1 : 0);
}

export function isDefeated(p: PlayerState): boolean {
  return p.damage + p.wild >= p.maxHp;
}

/** The faction side this player has pledged to (by revealing a faction agenda), or null. */
export function alignment(g: GameState, p: PlayerState): FactionSide | null {
  if (!p.revealed) return null;
  const a = C(g).agendas[p.revealed];
  return a && a.rule.k === 'faction' ? a.rule.side : null;
}

export function enemyLevel(g: GameState, enemyKind: string): number {
  const def = C(g).enemies[enemyKind];
  if (!def) return 1;
  if (def.level !== 'X') return Math.min(B.ENEMY_MAX_LEVEL, def.level);
  const side = def.side ?? 0;
  return Math.min(B.ENEMY_MAX_LEVEL, B.X_MAX, B.X_BASE + Math.floor(g.power[side] / B.X_STEP));
}

/** Does this enemy ignore this player (its faction matches the player's revealed agenda)? */
function ignores(g: GameState, e: EnemyState, p: PlayerState): boolean {
  if (traitRules(g, p).some((r) => r.k === 'ignoredBy' && r.enemy === e.kind)) return true;
  const def = C(g).enemies[e.kind];
  if (!def || def.side === undefined) return false;
  return alignment(g, p) === def.side;
}

/**
 * Every enemy on a space that is not allied with this player, awake or dormant: while any is there you cannot camp,
 * trade at the market, take an encounter or do a quest action there (fight it or move away).
 */
function blockersHere(g: GameState, at: Pos, p: PlayerState): EnemyState[] {
  return g.enemies.filter((e) => samePos(e.hex, at) && !ignores(g, e, p));
}
export function blockedHere(g: GameState, seat: number): boolean {
  const p = g.players[seat];
  return !!p && blockersHere(g, p.hex, p).length > 0;
}

/** Active enemies on a space that are hostile to this player. */
function hostileHere(g: GameState, at: Pos, p: PlayerState): EnemyState[] {
  return g.enemies.filter((e) => e.active && samePos(e.hex, at) && !ignores(g, e, p));
}

function itemDef(g: GameState, id: string | null): ItemDef | undefined {
  return id ? C(g).items[id] : undefined;
}

/** A player's always-on trait rules. */
function traitRules(g: GameState, p: PlayerState): TraitRule[] {
  const t = C(g).traits;
  return p.traits.map((id) => t[id]?.rule).filter((r): r is TraitRule => !!r);
}
function traitSum(g: GameState, p: PlayerState, k: 'potionHeal' | 'armor' | 'exploreGlimmer' | 'ward' | 'maxHp' | 'shopDiscount' | 'fightReroll'): number {
  let n = 0;
  for (const r of traitRules(g, p)) if (r.k === k) n += r.n;
  return n;
}
/** What this player pays for an item at the market. */
export function buyPrice(g: GameState, seat: number, item: string): number {
  const d = C(g).items[item];
  const p = g.players[seat];
  if (!d || !p) return 0;
  return d.cost > 0 ? Math.max(1, d.cost - traitSum(g, p, 'shopDiscount')) : 0;
}
/** What this player gets for selling an item. */
export function sellPrice(g: GameState, seat: number, item: string): number {
  const d = C(g).items[item];
  const p = g.players[seat];
  if (!d || !p) return 0;
  if (d.tags?.includes('starter')) return B.STARTER_SELL;
  return traitRules(g, p).some((r) => r.k === 'sellFull') ? d.cost : Math.max(0, d.cost - B.SELL_LOSS);
}

function armorOf(g: GameState, p: PlayerState): number {
  return (itemDef(g, p.equipped.apparel)?.armor ?? 0) + traitSum(g, p, 'armor');
}
function wardOf(g: GameState, p: PlayerState): number {
  let w = (itemDef(g, p.equipped.apparel)?.ward ?? 0) + traitSum(g, p, 'ward');
  for (const id of p.inventory) {
    const d = itemDef(g, id);
    if (d && d.slot === 'trinket') w += d.ward ?? 0;
  }
  return w;
}
function perkCount(g: GameState, p: PlayerState, kind: 'reroll' | 'ignoreWound', sigils?: Sigil[]): number {
  let n = 0;
  for (const id of p.perks) {
    const d = C(g).perks[id];
    if (!d || d.effect !== kind) continue;
    if (sigils && !sigils.includes(d.sigil)) continue;
    n++;
  }
  return n;
}

// ---------------------------------------------------------------------------------------------------------------
// Setup

export function newGame(opts: SetupOptions): GameState {
  const c = getContent(opts.campaign);
  const camp = c.campaign;
  const g: GameState = {
    version: SAVE_VERSION,
    seed: opts.seed,
    rngState: opts.seed | 0,
    campaign: opts.campaign,
    mode: opts.mode,
    round: 1,
    turn: 0,
    trade: null,
    first: 0,
    rotateFirst: false,
    actionsLeft: B.ACTIONS_PER_TURN,
    moveLeft: 0,
    turnStride: 0,
    usedEncounterThisTurn: false,
    campsThisTurn: 0,
    players: [],
    tiles: [],
    enemies: [],
    nextUid: 1,
    power: [0, 0],
    firedPowerEvents: [],
    quests: [],
    flags: [],
    decks: { wild: [], town: [], crypt: [], shop: [], items: [], agendas: [], perks: [], sigils: [] },
    discards: { agendas: [], items: [] },
    shopRow: [],
    pending: { kind: 'none' },
    pendingAttacks: [],
    log: [],
    events: [],
  };
  rand(g); // stir the stream once so seed 0 and seed 1 differ from the first draw

  for (const l of camp.layout) {
    const def = c.tiles[l.tile];
    const faceUp = !!l.faceUp || !!def?.tags.includes('start');
    g.tiles.push({ hex: { ...l.hex }, tile: l.tile, faceUp: false });
    if (faceUp) flip(g, l.hex);
  }
  g.events = [];

  // Decks
  const enc = Object.values(c.encounters);
  g.decks.wild = shuffle(g, enc.filter((e) => e.deck === 'wild').map((e) => e.id));
  g.decks.town = shuffle(g, enc.filter((e) => e.deck === 'town').map((e) => e.id));
  g.decks.crypt = shuffle(g, enc.filter((e) => e.deck === 'crypt').map((e) => e.id));
  g.decks.shop = shuffle(g, enc.filter((e) => e.deck === 'shop').map((e) => e.id));
  g.decks.items = shuffle(g, Object.values(c.items).filter((i) => i.cost > 0 && !i.tags?.includes('starter')).map((i) => i.id));
  g.decks.agendas = shuffle(g, Object.values(c.agendas).filter((a) => (a.minPlayers ?? 0) <= opts.players.length).map((a) => a.id));
  g.decks.perks = shuffle(g, Object.values(c.perks).map((p) => p.id));
  g.decks.sigils = shuffle(g, SIGILS.flatMap((s) => Array<Sigil>(B.SIGIL_BAG_COPIES).fill(s)));
  for (let i = 0; i < B.SHOP_SIZE; i++) {
    const id = drawItem(g);
    if (id) g.shopRow.push(id);
  }

  const start = startPos(g);
  opts.players.forEach((o, seat) => {
    const w = c.wanderers[o.wanderer];
    const p: PlayerState = {
      seat,
      name: o.name,
      wanderer: o.wanderer,
      hex: { ...start },
      maxHp: B.MAX_HP,
      damage: 0,
      wild: 0,
      xp: 0,
      sigils: w ? [w.sigil] : [],
      perks: [],
      traits: w ? [w.trait] : [],
      equipped: { weapon: null, apparel: null, familiar: null },
      inventory: [],
      glimmer: B.START_GLIMMER,
      agendas: [],
      revealed: null,
      kills: 0,
      questsDone: 0,
      bot: !!o.bot,
      defeats: 0,
      rested: false,
      agendasOwed: 0,
    };
    if (w) {
      // take the starting sigil out of the bag
      const bi = g.decks.sigils.indexOf(w.sigil);
      if (bi >= 0) g.decks.sigils.splice(bi, 1);
      for (const id of w.gear) gainItem(g, p, id, false);
      const hp = c.traits[w.trait]?.rule;
      if (hp?.k === 'maxHp') p.maxHp += hp.n; // e.g. Stubbornly Alive
    }
    g.players.push(p);
    for (let i = 0; i < B.START_AGENDAS; i++) {
      const a = drawAgenda(g);
      if (a) p.agendas.push(a);
    }
  });

  for (const q of camp.startQuests) addQuest(g, q, null);
  log(g, 0, camp.title + ': the wanderers set out.');
  g.events = [];
  return g;
}

/** Space 0 of the start tile: where every wanderer begins and wakes after a defeat. */
/** How far out a hex lies, as an encounter level: 1 at and by the start tile, ENCOUNTER_LEVELS on the far border. */
export function encounterLevel(g: Pick<GameState, 'campaign' | 'tiles'>, h: Hex): number {
  return levelOn(g.tiles, C(g as GameState).tiles, h);
}
/** encounterLevel from the board's tiles and their defs (the table paints it before the rules' content is loaded). */
export function levelOn(tiles: GameState['tiles'], defs: Record<string, Pick<TileDef, 'tags'>>, h: Hex): number {
  const start = tiles.find((t) => defs[t.tile]?.tags.includes('start'))?.hex ?? { q: 0, r: 0 };
  let far = 1;
  for (const t of tiles) far = Math.max(far, distance(start, t.hex));
  const d = distance(start, h);
  return Math.min(B.ENCOUNTER_LEVELS, 1 + Math.floor((B.ENCOUNTER_LEVELS * d) / (far + 1)));
}

/** An encounter's effects at its level: glimmer gains × level; damage, Wildmagic and XP + levelBump. */
export function levelEffects(list: Effect[], level: number): Effect[] {
  if (level <= 1) return list;
  const up = B.levelBump(level);
  return list.map((e): Effect => {
    switch (e.k) {
      case 'glimmer': return { ...e, n: B.levelGlimmer(e.n, level) };
      case 'xp': case 'damage': case 'wild': return e.n > 0 ? { ...e, n: e.n + up } : e;
      case 'everyone': return { ...e, effects: levelEffects(e.effects, level) };
      default: return e;
    }
  });
}

function startPos(g: GameState): Pos {
  const c = C(g);
  const t = g.tiles.find((t) => c.tiles[t.tile]?.tags.includes('start')) ?? g.tiles[0];
  return t ? spaceOn(t.hex, 0) : { q: 0, r: 0, s: 0 };
}

// ---------------------------------------------------------------------------------------------------------------
// Decks

function drawItem(g: GameState, slot?: ItemSlot): string | null {
  const pick = (): number => (slot ? g.decks.items.findIndex((id) => C(g).items[id]?.slot === slot) : g.decks.items.length ? 0 : -1);
  let i = pick();
  if (i < 0 && g.discards.items.length) {
    g.decks.items.push(...shuffle(g, g.discards.items));
    g.discards.items = [];
    i = pick();
  }
  if (i < 0) return null;
  return g.decks.items.splice(i, 1)[0]!;
}

function drawAgenda(g: GameState): string | null {
  if (!g.decks.agendas.length && g.discards.agendas.length) {
    g.decks.agendas = shuffle(g, g.discards.agendas);
    g.discards.agendas = [];
    g.rotateFirst = true; // the deck has gone round: the first player passes left when this round ends
    // the deck ran out: the trailing faction (both if tied) gains ground
    const [a, b] = g.power;
    log(g, g.turn, 'The agenda deck is reshuffled; the trailing faction gathers strength.');
    if (a <= b) addPower(g, 0, B.RESHUFFLE_POWER, g.turn);
    if (b <= a) addPower(g, 1, B.RESHUFFLE_POWER, g.turn);
  }
  return g.decks.agendas.shift() ?? null;
}

function drawPerk(g: GameState, sigil?: Sigil): string | null {
  const i = sigil ? g.decks.perks.findIndex((id) => C(g).perks[id]?.sigil === sigil) : g.decks.perks.length ? 0 : -1;
  if (i < 0) return sigil ? drawPerk(g) : null;
  return g.decks.perks.splice(i, 1)[0]!;
}

function drawSigils(g: GameState, n: number): Sigil[] {
  const out: Sigil[] = [];
  for (let i = 0; i < n; i++) {
    if (!g.decks.sigils.length) g.decks.sigils = shuffle(g, SIGILS.flatMap((s) => Array<Sigil>(B.SIGIL_BAG_COPIES).fill(s)));
    out.push(g.decks.sigils.splice(randInt(g, g.decks.sigils.length), 1)[0]!);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Board

function spawnEnemy(g: GameState, kind: string, at: Pos, active: boolean, lair = ''): void {
  if (!C(g).enemies[kind]) return;
  const uid = g.nextUid++;
  g.enemies.push({ uid, kind, hex: { q: at.q, r: at.r, s: at.s }, active, lair });
  ev(g, { e: 'enemySpawn', uid });
}

/**
 * An omen's classes fill their empty lairs: on every face-up tile, each lair of an enemy kind the omen names gets a new
 * enemy of that kind, awake, if the enemy that lair last sent out has died (each enemy remembers its lair, wherever it
 * wanders). Returns how many appeared.
 */
function omenSpawns(g: GameState, classes: string[]): number {
  if (!classes.length) return 0;
  const c = C(g);
  let n = 0;
  for (const t of g.tiles) {
    if (!t.faceUp) continue;
    const def = c.tiles[t.tile];
    (def?.spawns ?? []).forEach((kind, i) => {
      if (!classes.includes(omenClassOf(g, kind))) return;
      // a lair is empty only when its own enemy has died (wherever it wandered); old saves: none of its kind on the tile
      const lair = `${t.hex.q},${t.hex.r},${i}`;
      if (g.enemies.some((e) => e.lair === lair || (e.lair === undefined && e.kind === kind && e.hex.q === t.hex.q && e.hex.r === t.hex.r))) return;
      spawnEnemy(g, kind, spawnAt(g, t.hex, i), true, lair);
      n++;
    });
  }
  return n;
}

/** The space where a tile's i-th enemy appears (its last spaces, away from the icons). */
function spawnAt(g: GameState, h: Hex, i: number): Pos {
  const t = tileAt(g, h);
  const def: Pick<TileDef, 'id'> & { spaces?: number } = (t && C(g).tiles[t.tile]) || { id: t?.tile ?? '' };
  return spaceOn(h, spawnSpace(def, i));
}

function flip(g: GameState, h: Hex): void {
  const t = tileAt(g, h);
  if (!t || t.faceUp) return;
  t.faceUp = true;
  const def = C(g).tiles[t.tile];
  ev(g, { e: 'flip', hex: { q: h.q, r: h.r } });
  // enemies crossing the tile (standing on its back) step onto its centre-most space
  const crossing = g.enemies.filter((e) => e.hex.q === h.q && e.hex.r === h.r && e.hex.s === HIDDEN_TILE);
  if (crossing.length) {
    const centers = localSpaces(def ?? { id: t.tile });
    let mid = 0;
    centers.forEach((p, i) => {
      const m = centers[mid]!;
      if (p.x * p.x + p.y * p.y < m.x * m.x + m.y * m.y) mid = i;
    });
    for (const e of crossing) {
      const to = spaceOn(h, mid);
      ev(g, { e: 'enemyMove', uid: e.uid, from: { ...e.hex }, to: { ...to } });
      e.hex = to;
    }
  }
  (def?.spawns ?? []).forEach((kind, i) => spawnEnemy(g, kind, spawnAt(g, h, i), false, `${h.q},${h.r},${i}`));
}

/** Movement a move action gives this player now: MOVE_SPACES, or more with a stride potion or a stride trinket. */
export function movePerAction(g: GameState, seat: number): number {
  const p = g.players[seat];
  let n = Math.max(B.MOVE_SPACES, g.turn === seat ? g.turnStride ?? 0 : 0);
  for (const id of p?.inventory ?? []) n = Math.max(n, C(g).items[id]?.stride ?? 0);
  return n;
}

/**
 * Movement you can spend on your next step: what is left of the move you started (or a potion gave), else a fresh
 * move action's worth if you still have an action. 0 when it is not your turn.
 */
export function movementBudget(g: GameState, seat: number): number {
  if (g.turn !== seat) return 0;
  // movement left over can run straight on into your next move action (1 left + 2 = 3), started mid-move
  if ((g.moveLeft ?? 0) > 0) return g.moveLeft + (g.actionsLeft > 0 ? movePerAction(g, seat) : 0);
  return g.actionsLeft > 0 ? movePerAction(g, seat) : 0;
}

/**
 * Spaces you can reach now (movementBudget) along the space graph, face-up tiles only. Entering a space with slow
 * ground costs SLOW_GROUND_COST. An active hostile enemy stops you on its space.
 */
export function legalMoves(g: GameState, seat: number): Pos[] {
  return [...reach(g, seat).values()].map((r) => r.pos);
}

interface Reach { pos: Pos; cost: number; path: Pos[] }
function reach(g: GameState, seat: number, budget = movementBudget(g, seat)): Map<string, Reach> {
  const p = g.players[seat];
  const out = new Map<string, Reach>();
  if (!p) return out;
  const c = C(g);
  const best = new Map<string, number>([[posKey(p.hex), 0]]);
  const queue: Reach[] = [{ pos: p.hex, cost: 0, path: [p.hex] }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift()!;
    // an active hostile enemy stops you on its space (you can enter, not pass)
    if (cur.cost > 0 && hostileHere(g, cur.pos, p).length) continue;
    for (const n of touching(g, cur.pos)) {
      const t = tileAt(g, n);
      if (!t || !t.faceUp) continue;
      const def = c.tiles[t.tile];
      const step = def && spaceFeatures(def)[n.s]?.ground === 'slow' ? B.SLOW_GROUND_COST : 1;
      const cost = cur.cost + step;
      if (cost > budget) continue;
      const k = posKey(n);
      if ((best.get(k) ?? Infinity) <= cost) continue;
      best.set(k, cost);
      const at = { q: n.q, r: n.r, s: n.s };
      const r = { pos: at, cost, path: [...cur.path, at] };
      if (!samePos(n, p.hex)) out.set(k, r);
      queue.push(r);
    }
  }
  return out;
}

/** What moving to a space would cost this player (movement points), or null if it can't be reached this action. */
export function moveCost(g: GameState, seat: number, to: Pos): number | null {
  return reach(g, seat).get(posKey(to))?.cost ?? null;
}

/**
 * Facedown tiles you may flip: only tiles that touch the space you stand on (a space on their side of a shared edge
 * touches yours). Standing in the middle of a tile, touching no edge, you can't explore until you move to its rim.
 */
export function explorable(g: GameState, seat: number): Hex[] {
  const p = g.players[seat];
  if (!p) return [];
  const out: Hex[] = [];
  const seen = new Set<string>();
  for (const n of touching(g, p.hex)) {
    const t = tileAt(g, n);
    if (!t || t.faceUp) continue;
    const k = key(n);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ q: n.q, r: n.r });
  }
  return out;
}

function questsHere(g: GameState, seat: number): string[] {
  const p = g.players[seat]!;
  const tags = tileDef(g, p.hex)?.tags ?? [];
  const out: string[] = [];
  for (const q of g.quests) {
    if (q.done || q.failed || (q.owner !== null && q.owner !== seat)) continue;
    const def = C(g).quests[q.id];
    const objs = def?.steps[q.step] ?? [];
    if (objs.some((o) => o.at && o.card && tags.includes(o.at) && C(g).encounters[o.card])) out.push(q.id);
  }
  return out;
}

/** Enemy uids this wanderer may fight: any on their space (dormant too), or an active one on a touching space if their weapon is ranged. */
export function fightable(g: GameState, seat: number): number[] {
  const p = g.players[seat];
  if (!p) return [];
  const ranged = !!itemDef(g, p.equipped.weapon)?.ranged;
  const near = ranged ? touching(g, p.hex) : [];
  return g.enemies
    .filter((e) => samePos(e.hex, p.hex) || (e.active && near.some((n) => samePos(n, e.hex))))
    .map((e) => e.uid);
}

/** What is on a space (encounter icon, shop, lair, ground), or null if it is not a space of a known tile. */
export function spaceFeature(g: GameState, at: Pos): SpaceFeature | null {
  const def = tileDef(g, at);
  return def ? (spaceFeatures(def)[at.s] ?? null) : null;
}

/** Can this wanderer open the market on their space right now (shop space, no awake hostile enemy, turn's visit unused)? */
function canShop(g: GameState, p: PlayerState): boolean {
  return !!spaceFeature(g, p.hex)?.shop && blockersHere(g, p.hex, p).length === 0;
}

/** The encounter icon on the space a wanderer stands on (or null). */
export function iconHere(g: GameState, seat: number): 'wild' | 'town' | 'crypt' | null {
  const p = g.players[seat];
  const def = p ? tileDef(g, p.hex) : undefined;
  return def ? iconAt(def, p!.hex.s) : null;
}

export interface Available {
  move: Pos[];
  explore: Hex[];
  encounter: ('wild' | 'town' | 'crypt')[];
  quests: string[];
  fight: number[];
  camp: boolean;
  /** a shop is on your space: {a:'shop'} opens the market (shares the once-a-turn limit with encounters) */
  shop: boolean;
  /** an unallied enemy shares your space: no camp, market, encounter or quest until you fight it or move away */
  blocked?: boolean;
  /** at or past the goal: you may end the game now ({a:'declareVictory'}) */
  victory?: boolean;
}

export function availableActions(g: GameState, seat: number): Available {
  const none: Available = { move: [], explore: [], encounter: [], quests: [], fight: [], camp: false, shop: false };
  const p = g.players[seat];
  if (!p || g.pending.kind !== 'none' || g.turn !== seat) return none;
  // out of actions but with movement left over: only moving is open
  const victory = canDeclareVictory(g, seat);
  if (g.actionsLeft <= 0) return (g.moveLeft ?? 0) > 0 ? { ...none, move: legalMoves(g, seat), victory } : none;
  const safe = blockersHere(g, p.hex, p).length === 0;
  const encounter: ('wild' | 'town' | 'crypt')[] = [];
  const icon = iconHere(g, seat);
  if (safe && icon && g.decks[icon].length) encounter.push(icon); // as often as you have actions (owner's rule)
  return {
    move: legalMoves(g, seat),
    explore: explorable(g, seat),
    encounter,
    quests: safe ? questsHere(g, seat) : [],
    fight: fightable(g, seat),
    camp: safe && g.campsThisTurn < B.CAMPS_PER_TURN,
    shop: canShop(g, p),
    blocked: !safe,
    victory,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Health, items, xp

function hurt(g: GameState, p: PlayerState, n: number, wild: boolean): void {
  if (n <= 0) return;
  const wildBefore = p.wild;
  if (wild) {
    n = Math.max(0, n - wardOf(g, p));
    if (n <= 0) return;
    p.wild += n;
  } else p.damage += n;
  ev(g, { e: 'damage', seat: p.seat, n, wild: wild || undefined });
  if (isDefeated(p)) defeat(g, p, wildBefore);
}

/** Falling: the unequipped pack is lost, every wound heals, and you wake on the start space. The blow that dropped you
 *  adds no Wildmagic (`wildBefore`: what you carried before it); equipped items stay. */
function defeat(g: GameState, p: PlayerState, wildBefore: number): void {
  ev(g, { e: 'defeated', seat: p.seat });
  log(g, p.seat, `${p.name} collapses and wakes at the start, their pack lost.`);
  g.discards.items.push(...p.inventory);
  p.inventory = [];
  p.damage = 0;
  p.wild = Math.min(p.wild, wildBefore);
  const from = p.hex;
  p.hex = startPos(g);
  ev(g, { e: 'move', seat: p.seat, path: [from, { ...p.hex }] });
  p.defeats++;
  if (g.turn === p.seat && g.pending.kind !== 'gameOver') { g.actionsLeft = 0; g.moveLeft = 0; }
}

function heal(g: GameState, p: PlayerState, n: number): void {
  const h = Math.min(n, p.damage);
  if (h <= 0) return;
  p.damage -= h;
  ev(g, { e: 'heal', seat: p.seat, n: h });
}

/** Give an item: equip it if its slot is free (and equip allowed), else to the pack. */
function gainItem(g: GameState, p: PlayerState, id: string, announce = true): void {
  const d = C(g).items[id];
  if (!d) return;
  if ((d.slot === 'weapon' || d.slot === 'apparel' || d.slot === 'familiar') && !p.equipped[d.slot]) p.equipped[d.slot] = id;
  else p.inventory.push(id);
  if (announce) {
    ev(g, { e: 'item', seat: p.seat, id });
    log(g, p.seat, `${p.name} gains ${d.name}.`);
  }
}

/** The perks offered for a sigil you already hold: that sigil's own first, then others from the top of the deck. */
function perkChoices(g: GameState, sigil: Sigil): string[] {
  const own = g.decks.perks.filter((id) => C(g).perks[id]?.sigil === sigil);
  return [...own, ...g.decks.perks.filter((id) => !own.includes(id))].slice(0, B.PERK_CHOICES);
}

function learnPerk(g: GameState, p: PlayerState, perk: string): void {
  p.perks.push(perk);
  log(g, p.seat, `${p.name} learns the perk ${C(g).perks[perk]?.name ?? perk}.`);
}

function gainSigilOrPerk(g: GameState, p: PlayerState, sigil: Sigil | null): void {
  if (sigil && !p.sigils.includes(sigil) && p.sigils.length < B.MAX_SIGILS) {
    p.sigils.push(sigil);
    log(g, p.seat, `${p.name} gains the ${sigil} sigil.`);
    return;
  }
  const perk = drawPerk(g, sigil ?? undefined);
  if (perk) learnPerk(g, p, perk);
  else noPerkLeft(g, p);
}

/** The perk deck is empty: glimmer instead, so growth is never wasted. */
function noPerkLeft(g: GameState, p: PlayerState): void {
  p.glimmer += B.NO_PERK_GLIMMER;
  log(g, p.seat, `No perks are left to learn; ${p.name} gains ${B.NO_PERK_GLIMMER} glimmer instead.`);
}

// ---------------------------------------------------------------------------------------------------------------
// Quests, power

function addQuest(g: GameState, id: string, owner: number | null): void {
  const def = C(g).quests[id];
  if (!def || g.quests.some((q) => q.id === id)) return;
  g.quests.push({ id, step: 0, done: false, failed: false, owner });
  ev(g, { e: 'quest', id, done: false });
  log(g, owner ?? g.turn, `New quest: ${def.title}.`);
}

function completeQuest(g: GameState, id: string, seat: number): void {
  const q = g.quests.find((x) => x.id === id);
  if (!q || q.done || q.failed) return;
  q.done = true;
  const p = g.players[seat];
  if (p) p.questsDone++;
  ev(g, { e: 'quest', id, done: true });
  log(g, seat, `${pname(g, seat)} completes the quest ${C(g).quests[id]?.title ?? id}.`);
  if (p) drawAgendasTo(g, p, B.QUEST_AGENDA_DRAW);
}

/** Agenda cards won: owed until the player draws each one from the pile (a 'drawAgenda' prompt, see settle). */
function drawAgendasTo(g: GameState, p: PlayerState, n: number): void {
  if (n > 0) p.agendasOwed += n;
}

function setQuestStep(g: GameState, id: string, step: number, seat: number): void {
  const q = g.quests.find((x) => x.id === id);
  const def = C(g).quests[id];
  if (!q || !def || q.done || q.failed) return;
  q.step = step;
  if (step >= def.steps.length) completeQuest(g, id, seat);
}

/** Automatic objectives (onKill / onFlag). */
function checkAutoQuests(g: GameState, seat: number, trigger: { kill?: string; flag?: string }): void {
  for (const q of [...g.quests]) {
    if (q.done || q.failed || (q.owner !== null && q.owner !== seat)) continue;
    const def = C(g).quests[q.id];
    const objs = def?.steps[q.step] ?? [];
    const hit = objs.find((o) => (trigger.kill && o.onKill === trigger.kill) || (trigger.flag && o.onFlag === trigger.flag));
    if (!hit) continue;
    if (hit.effects) runEffects(g, seat, hit.effects);
    setQuestStep(g, q.id, q.step + 1, seat);
  }
}

function addPower(g: GameState, side: FactionSide, n: number, seat: number): void {
  if (g.pending.kind === 'gameOver' || n === 0) return;
  const camp = C(g).campaign;
  const len = camp.trackLength || B.TRACK;
  g.power[side] = Math.max(0, Math.min(len, g.power[side] + n));
  ev(g, { e: 'power', side, to: g.power[side] });
  log(g, seat, `${camp.factions[side].name} ${n > 0 ? 'rise' : 'fall'} to ${g.power[side]}.`);
  const events = camp.powerEvents.filter((pe) => pe.side === side && pe.at <= g.power[side]).sort((a, b) => a.at - b.at);
  for (const pe of events) {
    const id = `${pe.side}:${pe.at}`;
    if (g.firedPowerEvents.includes(id)) continue;
    g.firedPowerEvents.push(id);
    ev(g, { e: 'story', title: pe.title, text: pe.text });
    log(g, seat, `${pe.title}: ${pe.text}`);
    runEffects(g, seat, pe.effects);
  }
  if (g.power[side] >= len) trackEnd(g, side);
}

function trackEnd(g: GameState, side: FactionSide): void {
  if (g.pending.kind === 'gameOver') return;
  const camp = C(g).campaign;
  const goal = goalFor(g);
  let winners: number[];
  if (g.mode === 'team') winners = teamInfluence(g) >= goal ? g.players.map((p) => p.seat) : [];
  else winners = g.players.filter((p) => influence(g, p.seat) >= goal).map((p) => p.seat);
  const ending = camp.endings.find((e) => e.side === side)?.text ?? '';
  const reason = `${camp.factions[side].name} reach the end of the track.${ending ? ' ' + ending : ''}`;
  g.pending = { kind: 'gameOver', winners, reason };
  log(g, g.turn, reason);
}

/** At or past the goal (the table's pooled goal in team play), on your turn with nothing waiting: you may end the game.
 *  You can wait for others to get there too, and if you drop back below the goal you must climb back first. */
export function canDeclareVictory(g: GameState, seat: number): boolean {
  if (g.pending.kind !== 'none' || g.turn !== seat || !g.players[seat]) return false;
  const goal = goalFor(g);
  return g.mode === 'team' ? teamInfluence(g) >= goal : influence(g, seat) >= goal;
}

/** End the game: everyone at or past the goal wins together (the whole table in team play). */
function declareVictory(g: GameState, seat: number): void {
  const goal = goalFor(g);
  const winners = g.mode === 'team' ? g.players.map((p) => p.seat) : g.players.filter((p) => influence(g, p.seat) >= goal).map((p) => p.seat);
  if (!winners.includes(seat)) winners.unshift(seat);
  const camp = C(g).campaign;
  const lead: FactionSide | 'none' = g.power[0] > g.power[1] ? 0 : g.power[1] > g.power[0] ? 1 : 'none';
  const ending = camp.endings.find((e) => e.side === lead)?.text ?? camp.endings[0]?.text ?? '';
  const who = g.mode === 'team' ? 'The table' : winners.map((s) => pname(g, s)).join(' and ');
  const reason = `${pname(g, seat)} declares victory: ${who} reach${g.mode === 'team' || winners.length > 1 ? '' : 'es'} ${goal} influence.${ending ? ' ' + ending : ''}`;
  g.pending = { kind: 'gameOver', winners, reason };
  log(g, seat, reason);
}

// ---------------------------------------------------------------------------------------------------------------
// Effects

function nearestTileWithTag(g: GameState, from: Hex, tag: string) {
  const c = C(g);
  let best: (typeof g.tiles)[number] | undefined;
  let bd = Infinity;
  for (const t of g.tiles) {
    if (!c.tiles[t.tile]?.tags.includes(tag)) continue;
    const d = distance(from, t.hex);
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}

export function runEffects(g: GameState, seat: number, effects: Effect[]): void {
  for (const e of effects) {
    if (g.pending.kind === 'gameOver') return;
    runEffect(g, seat, e);
  }
}

function runEffect(g: GameState, seat: number, e: Effect): void {
  const p = g.players[seat];
  if (!p) return;
  const c = C(g);
  switch (e.k) {
    case 'glimmer':
      p.glimmer = Math.max(0, p.glimmer + e.n);
      break;
    case 'xp':
      p.xp = Math.max(0, p.xp + e.n);
      break;
    case 'heal':
      heal(g, p, e.n);
      break;
    case 'damage':
      hurt(g, p, e.n, false);
      break;
    case 'wild':
      hurt(g, p, e.n, true);
      break;
    case 'cleanse': {
      const n = Math.min(e.n, p.wild);
      p.wild -= n;
      if (n > 0) ev(g, { e: 'heal', seat, n });
      break;
    }
    case 'item':
      gainItem(g, p, e.id);
      break;
    case 'itemDraw': {
      const id = drawItem(g, e.slot);
      if (id) gainItem(g, p, id);
      break;
    }
    case 'loseItem': {
      if (!p.inventory.length) break;
      let bi = 0;
      p.inventory.forEach((id, i) => {
        if ((c.items[id]?.cost ?? 0) < (c.items[p.inventory[bi]!]?.cost ?? 0)) bi = i;
      });
      const [lost] = p.inventory.splice(bi, 1);
      g.discards.items.push(lost!);
      log(g, seat, `${p.name} loses ${c.items[lost!]?.name ?? lost}.`);
      break;
    }
    case 'agenda':
      drawAgendasTo(g, p, e.n);
      break;
    case 'power':
      addPower(g, e.side, e.n, seat);
      break;
    case 'sigil': {
      const lack = SIGILS.filter((s) => !p.sigils.includes(s));
      gainSigilOrPerk(g, p, lack.length ? lack[randInt(g, lack.length)]! : null);
      break;
    }
    case 'perk': {
      const perk = drawPerk(g);
      if (perk) p.perks.push(perk);
      else noPerkLeft(g, p);
      break;
    }
    case 'trait':
      if (!p.traits.includes(e.id)) {
        p.traits.push(e.id);
        const r = C(g).traits[e.id]?.rule;
        if (r?.k === 'maxHp') p.maxHp += r.n;
      }
      break;
    case 'startQuest':
      addQuest(g, e.id, g.mode === 'rivals' && !c.quests[e.id]?.main ? seat : null);
      break;
    case 'questStep':
      setQuestStep(g, e.id, e.step, seat);
      break;
    case 'questDone':
      completeQuest(g, e.id, seat);
      break;
    case 'questFail': {
      const q = g.quests.find((x) => x.id === e.id);
      if (q && !q.done) {
        q.failed = true;
        log(g, seat, `The quest ${c.quests[e.id]?.title ?? e.id} is lost.`);
      }
      break;
    }
    case 'card':
      if (c.encounters[e.id]) g.pending = { kind: 'encounter', player: seat, card: e.id };
      break;
    case 'spawn': {
      if (e.where === 'here') spawnEnemy(g, e.enemy, p.hex, true);
      else if (e.tag) {
        const t = nearestTileWithTag(g, tileOf(p.hex), e.tag);
        // a facedown tile is never flipped for it: the enemy stands on the tile's back until someone explores it
        if (t) spawnEnemy(g, e.enemy, t.faceUp ? spawnAt(g, t.hex, 0) : spaceOn(t.hex, HIDDEN_TILE), true);
      }
      break;
    }
    case 'reveal': // only ever from a choice a player made (story and quest cards), never on its own
      for (const t of g.tiles) if (!t.faceUp && c.tiles[t.tile]?.tags.includes(e.tag)) flip(g, t.hex);
      break;
    case 'teleport': {
      const t = nearestTileWithTag(g, tileOf(p.hex), e.tag);
      if (t) {
        flip(g, t.hex);
        const to = spaceOn(t.hex, 0);
        ev(g, { e: 'move', seat, path: [{ ...p.hex }, to] });
        p.hex = { ...to };
      }
      break;
    }
    case 'flag':
      if (!g.flags.includes(e.id)) {
        g.flags.push(e.id);
        checkAutoQuests(g, seat, { flag: e.id });
      }
      break;
    case 'unflag':
      g.flags = g.flags.filter((f) => f !== e.id);
      break;
    case 'shop':
      // a market lets you buy or sell as many items as its level (1 by the start, 4 on the border)
      g.pending = { kind: 'shop', player: seat, interactions: encounterLevel(g, p.hex) };
      break;
    case 'endTurn':
      if (g.turn === seat) { g.actionsLeft = 0; g.moveLeft = 0; }
      break;
    case 'movement':
      if (g.turn === seat) g.moveLeft = (g.moveLeft ?? 0) + e.n;
      break;
    case 'stride':
      if (g.turn === seat) g.turnStride = Math.max(g.turnStride ?? 0, e.n);
      break;
    case 'everyone':
      for (const o of g.players) runEffects(g, o.seat, e.effects);
      break;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Encounters and dice

export function meets(g: GameState, p: PlayerState, r: Requirement | undefined): boolean {
  if (!r) return true;
  if (r.sigil && !p.sigils.includes(r.sigil)) return false;
  if (r.item && !p.inventory.includes(r.item) && !Object.values(p.equipped).includes(r.item)) return false;
  if (r.flag && !g.flags.includes(r.flag)) return false;
  if (r.notFlag && g.flags.includes(r.notFlag)) return false;
  if (r.glimmer !== undefined && p.glimmer < r.glimmer) return false;
  if (r.trait && !p.traits.includes(r.trait)) return false;
  if (r.aligned !== undefined && alignment(g, p) !== r.aligned) return false;
  return true;
}

/** Option indices the player may choose right now (forced options take over when met). */
export function choosableOptions(g: GameState, seat: number, card: EncounterCard): number[] {
  const p = g.players[seat]!;
  const ok = card.options.map((o, i) => (meets(g, p, o.req) ? i : -1)).filter((i) => i >= 0);
  const forced = ok.filter((i) => card.options[i]!.forced);
  return forced.length ? forced : ok;
}

const rollDie = (g: GameState): number => randInt(g, B.DIE_FACES.length);

/** Successes (tests) or hits (fights) the dice in a roll pending currently show. */
export function rollScore(g: GameState, pending: Extract<Pending, { kind: 'roll' }>): number {
  if (pending.purpose === 'test') return totalStars(B.DIE_FACES, pending.dice);
  const enemy = g.enemies.find((e) => e.uid === pending.enemy);
  const def = enemy ? C(g).enemies[enemy.kind] : undefined;
  const p = g.players[pending.player]!;
  const bonus = itemDef(g, p.equipped.weapon)?.bonusZones ?? [];
  const weak = def?.weak ?? [];
  return dealtTotal(B.DIE_FACES, pending.dice, weak, bonus);
}

function startTest(g: GameState, seat: number, cardId: string, option: number, questId?: string, level = 1): void {
  const p = g.players[seat]!;
  const opt = C(g).encounters[cardId]!.options[option]!;
  const sig = opt.test!.sigils;
  let rerolls = sig.filter((s) => p.sigils.includes(s)).length;
  const fam = itemDef(g, p.equipped.familiar);
  if (fam?.helps?.some((s) => sig.includes(s))) rerolls++;
  rerolls += perkCount(g, p, 'reroll', sig);
  const deck = C(g).encounters[cardId]?.deck;
  for (const r of traitRules(g, p)) if ((r.k === 'deckReroll' && r.deck === deck) || (r.k === 'questReroll' && questId)) rerolls++;
  const dice = Array.from({ length: B.DICE }, () => rollDie(g));
  g.pending = { kind: 'roll', player: seat, purpose: 'test', dice, rerolls, card: cardId, option, questId, need: B.starsForTest(opt.test!.diff + B.levelBump(level)), ...(level > 1 ? { level } : {}) };
  ev(g, { e: 'dice', seat, dice: [...dice] });
}

function finishOption(g: GameState, seat: number, card: EncounterCard, opt: EncounterOption, success: boolean, level = 1): void {
  g.pending = { kind: 'none' };
  const effects = levelEffects(success ? opt.effects : (opt.fail ?? []), level);
  const text = (success ? opt.text : (opt.failText ?? opt.text)) ?? (success ? 'It is done.' : 'It goes badly.');
  log(g, seat, `${pname(g, seat)}: ${card.title} - ${opt.label}${opt.test ? (success ? ' (success)' : ' (failure)') : ''}.`);
  runEffects(g, seat, effects);
  // resolved: removed unless keep (kept cards go to the bottom of their deck)
  if (card.keep && card.deck !== 'library' && !g.decks[card.deck].includes(card.id)) g.decks[card.deck].push(card.id);
  const after = g.pending as Pending;
  if (after.kind === 'none') g.pending = { kind: 'result', player: seat, title: card.title, text, ...(effects.length ? { effects: structuredClone(effects) } : {}) };
  else if (after.kind !== 'gameOver') {
    ev(g, { e: 'story', title: card.title, text });
    log(g, seat, text);
  }
}

/** A fight roll against an enemy. `ambush`: the enemy attacked first (a free fight, see PendingAttack). */
function startFight(g: GameState, seat: number, uid: number, ambush?: 'round' | 'move'): void {
  const p = g.players[seat]!;
  const enemy = g.enemies.find((e) => e.uid === uid)!;
  const def = C(g).enemies[enemy.kind];
  enemy.active = true;
  const weapon = itemDef(g, p.equipped.weapon);
  const ws = weapon?.sigils ?? [];
  const rerolls = ws.filter((s) => p.sigils.includes(s)).length + perkCount(g, p, 'reroll', ws.length ? ws : undefined) + traitSum(g, p, 'fightReroll');
  const level = enemyLevel(g, enemy.kind);
  const need = hitsToKill(B.DIE_FACES, B.DICE, def?.weak ?? [], level, def?.abilities.includes('armored') ? B.ARMORED_EXTRA : 0);
  const dice = Array.from({ length: B.DICE }, () => rollDie(g));
  g.pending = { kind: 'roll', player: seat, purpose: 'fight', dice, rerolls, enemy: uid, need, ...(ambush ? { ambush } : {}) };
  ev(g, { e: 'dice', seat, dice: [...dice] });
  if (!ambush) log(g, seat, `${p.name} fights ${def?.name ?? enemy.kind} (level ${level}).`);
}

function finishFight(g: GameState, seat: number, pend: Extract<Pending, { kind: 'roll' }>): void {
  const p = g.players[seat]!;
  const hits = rollScore(g, pend);
  g.pending = { kind: 'none' };
  const enemy = g.enemies.find((e) => e.uid === pend.enemy);
  if (!enemy) return;
  const def = C(g).enemies[enemy.kind];
  const level = enemyLevel(g, enemy.kind);
  const wounds = totalStars(B.DIE_FACES, pend.dice); // every star hurts you too, hit or miss
  const taken = Math.max(0, wounds - armorOf(g, p) - perkCount(g, p, 'ignoreWound'));
  const killed = hits >= pend.need;
  // a defeat in an end-of-round fight sends you to the start but does not cost the turn you are about to take
  const keepActions = pend.ambush === 'round' ? g.actionsLeft : null;
  // the exchange plays out on the table (blows both ways, the enemy's HP bar), then the damage and any death
  ev(g, { e: 'fightHit', uid: enemy.uid, seat, dealt: Math.min(hits, pend.need), need: pend.need, struck: taken > 0, killed });
  if (killed) {
    g.enemies = g.enemies.filter((e) => e.uid !== enemy.uid);
    log(g, seat, `${p.name} defeats ${def?.name ?? enemy.kind}.`);
  } else log(g, seat, `${p.name} deals ${hits} of ${pend.need} to ${def?.name ?? enemy.kind}.`);
  // a wild enemy hurts as much as any other, and a blow that gets through leaves a little Wildmagic too (not if it
  // dropped you: falling adds none)
  const falls = p.defeats;
  hurt(g, p, taken * level * B.WOUND_DAMAGE_PER_LEVEL, false);
  if (taken > 0 && p.defeats === falls && def?.abilities.includes('wild')) hurt(g, p, B.WILD_ENEMY_HIT, true);
  if (killed) ev(g, { e: 'enemyDie', uid: enemy.uid });
  if (keepActions !== null && (g.pending as Pending).kind !== 'gameOver') g.actionsLeft = keepActions;
  if (killed) {
    p.xp += level;
    p.kills++;
    if (def?.abilities.includes('loot')) {
      const id = drawItem(g);
      if (id) gainItem(g, p, id);
    }
    checkAutoQuests(g, seat, { kill: enemy.kind });
  } else {
    log(g, seat, `${def?.name ?? enemy.kind} survives the fight and recovers.`);
    if (def?.abilities.includes('flee')) enemy.active = false;
  }
}

/**
 * An enemy attacks a wanderer: the attack is queued (GameState.pendingAttacks) and becomes a real fight, free for the
 * wanderer, once nothing else is pending (startQueuedAttack, from settle()). Wounds hurt the wanderer, hits can kill it.
 */
function enemyAttack(g: GameState, e: EnemyState, p: PlayerState, ranged: boolean, when: 'round' | 'move'): void {
  e.active = true;
  g.pendingAttacks.push({ uid: e.uid, seat: p.seat, ranged, at: { ...p.hex }, when });
}

/**
 * Opens the next queued attack as a fight roll for its wanderer. Attacks whose enemy is gone (or fled back to sleep)
 * or whose wanderer is no longer where they were attacked (sent back to the start) are dropped. True if one opened.
 */
function startQueuedAttack(g: GameState): boolean {
  while (g.pendingAttacks.length) {
    const a = g.pendingAttacks.shift()!;
    const e = g.enemies.find((x) => x.uid === a.uid);
    const p = g.players[a.seat];
    if (!e || !e.active || !p || !samePos(p.hex, a.at) || ignores(g, e, p)) continue;
    const def = C(g).enemies[e.kind];
    ev(g, { e: 'enemyAttack', uid: e.uid, seat: p.seat, ranged: a.ranged });
    log(g, p.seat, `${def?.name ?? e.kind} ${a.ranged ? 'shoots at' : 'attacks'} ${p.name}: fight (level ${enemyLevel(g, e.kind)}).`);
    startFight(g, p.seat, e.uid, a.when);
    return true;
  }
  return false;
}

/** The node of the enemy graph a position is on: the space itself on a face-up tile, else the whole facedown tile. */
function enemyNode(g: GameState, p: Pos): Pos {
  return faceUpAt(g, p) ? p : spaceOn(p, HIDDEN_TILE);
}

/**
 * Enemy graph neighbours: face-up spaces are nodes as on the space graph, and each facedown tile is ONE node
 * ({ s: HIDDEN_TILE }) touching every face-up space that touches any of its spaces, and its facedown neighbours.
 */
function enemyTouching(g: GameState, node: Pos): Pos[] {
  const from = node.s === HIDDEN_TILE
    ? Array.from({ length: spaceCount(tileDef(g, node) ?? { id: '' }) }, (_, s) => spaceOn(node, s))
    : [node];
  const seen = new Set<string>([posKey(node)]);
  const out: Pos[] = [];
  for (const s of from) {
    for (const n of touching(g, s)) {
      const m = enemyNode(g, n);
      const k = posKey(m);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(m);
    }
  }
  return out;
}

/**
 * Steps needed from `from` to every node of the enemy graph (face-up spaces, facedown tiles as single nodes; enemies
 * ignore terrain costs and each other), with the previous node on a shortest path (for stepping along it).
 */
function enemyBfs(g: GameState, from: Pos): Map<string, { d: number; prev: Pos | null }> {
  const start = enemyNode(g, from);
  const out = new Map<string, { d: number; prev: Pos | null }>([[posKey(start), { d: 0, prev: null }]]);
  const queue: Pos[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i]!;
    const d = out.get(posKey(cur))!.d;
    for (const n of enemyTouching(g, cur)) {
      const k = posKey(n);
      if (out.has(k)) continue;
      out.set(k, { d: d + 1, prev: cur });
      queue.push(n);
    }
  }
  return out;
}

const hpLeft = (p: PlayerState): number => p.maxHp - p.damage - p.wild;
/** The omen class an enemy kind answers to (campaign specials name one of the 5 generic kinds; default: its own id). */
export function omenClassOf(g: GameState, kind: string): string {
  return C(g).enemies[kind]?.omenClass ?? kind;
}

/**
 * The wanderer an enemy goes for: the nearest one (moves on the space graph) it does not ignore; ties → least HP left
 * (Wildmagic counts against it), then seat order. Null if none can be reached.
 */
export function enemyTarget(g: GameState, uid: number): { seat: number; distance: number } | null {
  const e = g.enemies.find((x) => x.uid === uid);
  if (!e) return null;
  return pickTarget(g, e, enemyBfs(g, e.hex));
}
function pickTarget(g: GameState, e: EnemyState, field: Map<string, { d: number }>): { seat: number; distance: number } | null {
  let best: { seat: number; distance: number; hp: number } | null = null;
  for (const p of g.players) {
    if (ignores(g, e, p)) continue;
    const d = field.get(posKey(p.hex))?.d;
    if (d === undefined) continue;
    const hp = hpLeft(p);
    if (!best || d < best.distance || (d === best.distance && hp < best.hp)) best = { seat: p.seat, distance: d, hp };
  }
  return best ? { seat: best.seat, distance: best.distance } : null;
}

/** Spaces an enemy moves when an omen activates it: 1, or 2 if it is swift. */
export function enemySteps(def: EnemyDef | undefined): number {
  return def?.abilities.includes('swift') ? B.SWIFT_STEPS : B.ENEMY_STEPS;
}

/** One activated enemy acts: attack if it can, else step 1 space toward its target (a blitz enemy then attacks). */
function enemyActs(g: GameState, e: EnemyState): boolean {
  const def = C(g).enemies[e.kind];
  const field = enemyBfs(g, e.hex);
  const t = pickTarget(g, e, field);
  if (!t) return false;
  const target = g.players[t.seat]!;
  const ranged = !!def?.abilities.includes('ranged');
  const start = enemyNode(g, e.hex);
  // (a ranged enemy shoots only from a real space, never from the back of a facedown tile)
  if (t.distance === 0 || (ranged && t.distance <= 1 && start.s !== HIDDEN_TILE)) {
    enemyAttack(g, e, target, t.distance > 0, 'round');
    return true;
  }
  // walk back from the target to the enemy: the shortest path, enemy end first
  const path: Pos[] = [];
  let at: Pos | null = target.hex;
  for (let guard = 0; at && !samePos(at, start) && guard < 1000; guard++) {
    path.unshift(at);
    at = field.get(posKey(at))?.prev ?? null;
  }
  // ENEMY_STEPS nodes (SWIFT_STEPS if swift; a whole facedown tile is one), never past the target's space; a blitz
  // enemy attacks whoever it steps onto (and stops)
  const blitz = !!def?.abilities.includes('blitz');
  for (const step of path.slice(0, enemySteps(def))) {
    const to = { q: step.q, r: step.r, s: step.s };
    ev(g, { e: 'enemyMove', uid: e.uid, from: { ...e.hex }, to: { ...to } });
    e.hex = to;
    const met = g.players.filter((p) => samePos(p.hex, to) && !ignores(g, e, p));
    if (blitz && met.length) {
      for (const p of met) enemyAttack(g, e, p, false, 'round');
      break;
    }
    if (met.length) break; // reached a wanderer: it waits there (attacks at its next activation)
    if (ranged && to.s !== HIDDEN_TILE && samePos(to, path[path.length - 2] ?? start)) {
      enemyAttack(g, e, target, true, 'round'); // a ranged enemy that closes to a touching space shoots at once
      break;
    }
  }
  return true;
}

const plural = (name: string): string => (/^the /i.test(name) || /s$/.test(name) ? name : `${name}s`);

// ---------------------------------------------------------------------------------------------------------------
// Turn flow

function endTurn(g: GameState): void {
  const n = g.players.length;
  g.turn = (g.turn + 1) % n;
  if (g.turn === g.first) {
    endOfRound(g);
    // the agenda deck ran out this round: the first player passes to the left
    if (g.rotateFirst && (g.pending as Pending).kind !== 'gameOver') {
      g.rotateFirst = false;
      if (n > 1) {
        g.first = (g.first + 1) % n;
        g.turn = g.first;
        log(g, g.first, `The agenda deck has gone round: ${pname(g, g.first)} goes first now.`);
      }
    }
  }
  g.actionsLeft = B.ACTIONS_PER_TURN;
  g.moveLeft = 0;
  g.turnStride = 0;
  g.usedEncounterThisTurn = false;
  g.campsThisTurn = 0;
}

function endOfRound(g: GameState): void {
  const c = C(g);
  const omen = drawAgenda(g);
  if (g.pending.kind === 'gameOver') return;
  if (!omen) {
    // every agenda card is in someone's hand: the clock still ticks, as if the deck had been reshuffled
    const [a, b] = g.power;
    log(g, g.turn, 'No omen can be drawn; the trailing faction gathers strength.');
    g.rotateFirst = true;
    if (a <= b) addPower(g, 0, B.RESHUFFLE_POWER, g.turn);
    if (b <= a && (g.pending as Pending).kind !== 'gameOver') addPower(g, 1, B.RESHUFFLE_POWER, g.turn);
    if ((g.pending as Pending).kind === 'gameOver') return;
  }
  if (omen) {
    // the omen names enemy kinds: every enemy of those kinds wakes (stands up) and acts, oldest first; no one else acts
    const def = c.agendas[omen];
    const kinds = [...(def?.omen ?? [])];
    // first the named classes gather: every empty lair of theirs on a face-up tile gets a fresh enemy (awake)
    const spawned = omenSpawns(g, kinds);
    const acting = g.enemies.filter((e) => kinds.includes(omenClassOf(g, e.kind))).sort((a, b) => a.uid - b.uid);
    const activates: string[] = [];
    for (const e of acting) {
      if (!e.active && !activates.includes(e.kind)) activates.push(e.kind);
      e.active = true;
    }
    const omenEv: Extract<GameEvent, { e: 'omen' }> = { e: 'omen', agenda: omen, kinds, activates, acted: [] };
    ev(g, omenEv);
    const names = kinds.map((k) => plural(c.enemies[k]?.name ?? k));
    const title = def?.title ?? omen;
    if (!kinds.length) log(g, g.turn, `Omen: ${title} — nothing stirs.`);
    else if (!acting.length) log(g, g.turn, `Omen: ${title} — no ${names.join(' or ')} on the board.`);
    else log(g, g.turn, `Omen: ${title} — ${names.join(' and ')} stir.`);
    if (spawned) log(g, g.turn, `${spawned === 1 ? 'One more answers' : `${spawned} more answer`} the call from an empty lair.`);
    for (const e of acting) {
      if (!g.enemies.includes(e)) continue;
      if (enemyActs(g, e)) omenEv.acted.push(e.uid);
    }
    g.discards.agendas.push(omen);
    if (def?.rule.k === 'faction' && B.OMEN_FACTION_POWER && g.round % B.OMEN_POWER_EVERY === 0) addPower(g, def.rule.side, B.OMEN_FACTION_POWER, g.turn);
  }
  g.round++;
}

/** After any action: prompts that follow from state (level up, over-full hands), queued enemy attacks, automatic end of turn. */
/** Wanderers this seat could ask to trade right now (same space, no enemy there, no trade under way, no card waiting). */
export function tradePartners(g: GameState, seat: number): number[] {
  const p = g.players[seat];
  if (!p || g.trade || g.pending.kind !== 'none') return [];
  return g.players.filter((o) => !tradeBlock(g, p, o)).map((o) => o.seat);
}

/** Why two wanderers cannot trade right now, or null. */
function tradeBlock(g: GameState, a: PlayerState | undefined, b: PlayerState | undefined): string | null {
  if (!a || !b || a === b) return 'Nobody to trade with.';
  if (!samePos(a.hex, b.hex)) return 'You must stand on the same space to trade.';
  if (blockersHere(g, a.hex, a).length || blockersHere(g, b.hex, b).length) return 'Not with an enemy on your space.';
  return null;
}
const holds = (p: PlayerState, id: string): boolean => p.inventory.includes(id) || p.equipped.weapon === id || p.equipped.apparel === id || p.equipped.familiar === id;
function takeItem(p: PlayerState, id: string): void {
  const i = p.inventory.indexOf(id);
  if (i >= 0) { p.inventory.splice(i, 1); return; }
  for (const s of ['weapon', 'apparel', 'familiar'] as const) if (p.equipped[s] === id) { p.equipped[s] = null; return; }
}

/** Item trades (free, any time no card is waiting): ask → answer → offers → both accept. */
function tradeStep(g: GameState, seat: number, act: Action): string | null {
  const p = g.players[seat]!;
  const t = g.trade;
  if (act.a === 'tradeAsk') {
    if (t) return 'A trade is already under way.';
    const why = tradeBlock(g, p, g.players[act.to]);
    if (why) return why;
    g.trade = { from: seat, to: act.to, open: false, offer: [null, null], ok: [false, false] };
    log(g, seat, `${p.name} asks ${pname(g, act.to)} to trade.`);
    return null;
  }
  if (!t) return 'No trade is under way.';
  if (seat !== t.from && seat !== t.to) return 'That trade is between two other wanderers.';
  const side: 0 | 1 = seat === t.from ? 0 : 1;
  if (act.a === 'tradeCancel') {
    g.trade = null;
    log(g, seat, `${p.name} calls off the trade.`);
    return null;
  }
  if (act.a === 'tradeAnswer') {
    if (side !== 1 || t.open) return 'Nothing to answer.';
    if (!act.yes) { g.trade = null; log(g, seat, `${p.name} declines to trade.`); return null; }
    t.open = true;
    return null;
  }
  if (!t.open) return `Wait for ${pname(g, t.to)} to answer.`;
  if (act.a === 'tradeOffer') {
    if (act.item !== null && !holds(p, act.item)) return 'You do not carry that.';
    t.offer[side] = act.item;
    t.ok = [false, false]; // a changed offer needs both to agree again
    return null;
  }
  if (act.a === 'tradeAccept') {
    if (!t.offer[0] && !t.offer[1]) return 'Offer something first.';
    t.ok[side] = true;
    if (!t.ok[0] || !t.ok[1]) return null;
    const a = g.players[t.from]!, b = g.players[t.to]!;
    const why = tradeBlock(g, a, b);
    if (why) { g.trade = null; return why; }
    const [ia, ib] = t.offer;
    if ((ia && !holds(a, ia)) || (ib && !holds(b, ib))) { g.trade = null; return 'Someone no longer has their item.'; }
    if (ia) takeItem(a, ia);
    if (ib) takeItem(b, ib);
    if (ia) gainItem(g, b, ia, false);
    if (ib) gainItem(g, a, ib, false);
    const name = (id: string | null): string => (id ? C(g).items[id]?.name ?? id : 'nothing');
    log(g, seat, `${a.name} and ${b.name} trade: ${name(ia)} for ${name(ib)}.`);
    g.trade = null;
    return null;
  }
  return `Cannot ${act.a} now.`;
}

function settle(g: GameState): void {
  // a trade whose wanderers parted, or that an enemy walked into, is off
  if (g.trade && tradeBlock(g, g.players[g.trade.from], g.players[g.trade.to])) { g.trade = null; log(g, g.turn, 'The trade is off.'); }
  for (let guard = 0; guard < 16; guard++) {
    if (g.pending.kind !== 'none') return;
    // look at the acting player first, then everyone else
    const order = [...g.players].sort((a, b) => ((a.seat - g.turn + 8) % g.players.length) - ((b.seat - g.turn + 8) % g.players.length));
    let prompted = false;
    for (const p of order) {
      if (p.xp >= B.XP_PER_LEVEL(p.sigils.length)) {
        p.xp -= B.XP_PER_LEVEL(p.sigils.length);
        g.pending = { kind: 'levelUp', player: p.seat, choices: drawSigils(g, B.LEVEL_UP_CHOICES) };
        ev(g, { e: 'levelUp', seat: p.seat });
        prompted = true;
      } else if (p.inventory.length > B.INVENTORY) {
        g.pending = { kind: 'discard', player: p.seat, what: 'item' };
        prompted = true;
      } else if (p.agendasOwed > 0) {
        g.pending = { kind: 'drawAgenda', player: p.seat };
        prompted = true;
      } else if (p.agendas.length > B.AGENDA_HAND) {
        g.pending = { kind: 'discard', player: p.seat, what: 'agenda' };
        prompted = true;
      }
      if (prompted) return;
    }
    // enemy attacks waiting (end of round, blitz): each is fought, one at a time, before play goes on
    if (startQueuedAttack(g)) return;
    if (g.actionsLeft > 0 || (g.moveLeft ?? 0) > 0 || g.pending.kind !== 'none') return;
    endTurn(g); // the next seat may now owe a prompt or a fight (the round's attacks): look again
  }
}

// ---------------------------------------------------------------------------------------------------------------
// apply

export type ApplyResult = { ok: true; state: GameState } | { ok: false; error: string };

export function apply(g0: GameState, seat: number, act: Action): ApplyResult {
  if (!act || typeof act !== 'object' || typeof act.a !== 'string') return { ok: false, error: 'Not an action.' };
  if (!Number.isInteger(seat)) return { ok: false, error: 'No such seat.' };
  const g = clone(g0);
  g.events = [];
  try {
    const err = step(g, seat, act);
    if (err) return { ok: false, error: err };
    // reaching the goal no longer ends the game by itself: the player chooses when ({a:'declareVictory'})
    if (g.pending.kind !== 'gameOver') settle(g);
  } catch (e) {
    // malformed input (e.g. from a guest over the network): reject it; g0 is untouched
    return { ok: false, error: `Bad action: ${String(e)}` };
  }
  return { ok: true, state: g };
}

/** Applies one action to g (mutating the clone). Returns an error string, or null on success. */
function step(g: GameState, seat: number, act: Action): string | null {
  const pend = g.pending;
  if (pend.kind === 'gameOver') return 'The game is over.';
  const p = g.players[seat];
  if (!p) return 'No such seat.';
  const c = C(g);

  if (pend.kind !== 'none') {
    if (pend.player !== seat) return `Waiting on ${pname(g, pend.player)}.`;
    switch (pend.kind) {
      case 'encounter': {
        if (act.a !== 'choose') return 'Choose an option.';
        const card = c.encounters[pend.card];
        if (!card) {
          g.pending = { kind: 'none' };
          return null;
        }
        const ok = choosableOptions(g, seat, card);
        if (!ok.length) {
          // no option can be taken: walk away (content should never allow this)
          finishOption(g, seat, card, { label: 'Walk away', effects: [] }, true);
          return null;
        }
        if (!ok.includes(act.option)) return 'That option is not available.';
        const opt = card.options[act.option]!;
        if (opt.test) startTest(g, seat, card.id, act.option, pend.questId, pend.level ?? 1);
        else finishOption(g, seat, card, opt, true, pend.level ?? 1);
        return null;
      }
      case 'roll': {
        if (act.a === 'reroll') {
          if (pend.rerolls <= 0 && !p.rested) return 'No rerolls left.';
          const idx = [...new Set(act.dice)].filter((i) => i >= 0 && i < pend.dice.length);
          if (!idx.length) return 'Pick dice to reroll.';
          for (const i of idx) pend.dice[i] = rollDie(g);
          // the roll's own rerolls go first; Well Rested is the last one, and is spent
          if (pend.rerolls > 0) pend.rerolls--;
          else { p.rested = false; log(g, seat, `${p.name} is Well Rested: one more throw (now spent).`); }
          ev(g, { e: 'dice', seat, dice: [...pend.dice], rerolled: idx });
          return null;
        }
        if (act.a === 'usePerk') return usePerk(g, p, act.perk);
        if (act.a !== 'acceptRoll') return 'Reroll or accept the roll.';
        if (pend.purpose === 'fight') {
          finishFight(g, seat, pend);
          return null;
        }
        const card = c.encounters[pend.card!];
        const opt = card?.options[pend.option!];
        if (!card || !opt) {
          g.pending = { kind: 'none' };
          return null;
        }
        finishOption(g, seat, card, opt, rollScore(g, pend) >= pend.need, pend.level ?? 1);
        return null;
      }
      case 'result':
        if (act.a !== 'continue') return 'Continue first.';
        g.pending = { kind: 'none' };
        return null;
      case 'shop':
        return shopAction(g, p, pend, act);
      case 'drawAgenda': {
        if (act.a !== 'drawAgenda') return 'Draw your agenda card: click the agenda pile.';
        g.pending = { kind: 'none' };
        const a = drawAgenda(g);
        if (a) {
          p.agendas.push(a);
          p.agendasOwed--;
          ev(g, { e: 'agendaDrawn', seat });
          log(g, seat, `${p.name} draws an agenda card.`);
        } else p.agendasOwed = 0; // nothing left to draw anywhere
        return null;
      }
      case 'levelUp': {
        if (act.a !== 'pickSigil') return 'Pick a sigil.';
        if (!pend.choices.includes(act.sigil)) return 'Not one of the choices.';
        g.pending = { kind: 'none' };
        // the other choice goes back in the bag
        const rest = [...pend.choices];
        rest.splice(rest.indexOf(act.sigil), 1);
        g.decks.sigils.push(...rest);
        const held = p.sigils.includes(act.sigil) || p.sigils.length >= B.MAX_SIGILS;
        if (held) g.decks.sigils.push(act.sigil);
        const perks = held ? perkChoices(g, act.sigil) : [];
        if (perks.length > 1) g.pending = { kind: 'perkPick', player: seat, choices: perks };
        else gainSigilOrPerk(g, p, act.sigil);
        drawAgendasTo(g, p, B.LEVEL_UP_AGENDA_DRAW);
        return null;
      }
      case 'perkPick': {
        if (act.a !== 'pickPerk') return 'Pick a perk.';
        if (!pend.choices.includes(act.perk)) return 'Not one of the choices.';
        g.pending = { kind: 'none' };
        // the others go to the bottom of the deck, so the next choice brings fresh ones
        g.decks.perks = [...g.decks.perks.filter((id) => !pend.choices.includes(id)), ...pend.choices.filter((id) => id !== act.perk)];
        learnPerk(g, p, act.perk);
        return null;
      }
      case 'discard': {
        if (act.a !== 'discard') return 'Discard a card.';
        if (pend.what === 'item') {
          const i = p.inventory.indexOf(act.id);
          if (i < 0) return 'You do not carry that.';
          p.inventory.splice(i, 1);
          g.discards.items.push(act.id);
        } else {
          const i = p.agendas.indexOf(act.id);
          if (i < 0) return 'Not in your hand.';
          p.agendas.splice(i, 1);
          g.discards.agendas.push(act.id);
          if (p.revealed === act.id) p.revealed = null;
        }
        g.pending = { kind: 'none' };
        return null;
      }
    }
  }

  if (act.a.startsWith('trade')) return tradeStep(g, seat, act);

  if (g.turn !== seat) return 'Not your turn.';

  // free actions
  switch (act.a) {
    case 'endTurn':
      g.actionsLeft = 0;
      g.moveLeft = 0;
      log(g, seat, `${p.name} ends their turn.`);
      return null;
    case 'declareVictory':
      if (!canDeclareVictory(g, seat)) return g.mode === 'team' ? `The table needs ${goalFor(g)} influence together first.` : `You need ${goalFor(g)} influence first.`;
      declareVictory(g, seat);
      return null;
    case 'equip': {
      const i = p.inventory.indexOf(act.item);
      const d = c.items[act.item];
      if (i < 0 || !d) return 'You do not carry that.';
      if (d.slot !== 'weapon' && d.slot !== 'apparel' && d.slot !== 'familiar') return 'That cannot be equipped.';
      p.inventory.splice(i, 1);
      const old = p.equipped[d.slot];
      p.equipped[d.slot] = act.item;
      if (old) p.inventory.push(old);
      return null;
    }
    case 'usePotion': {
      const i = p.inventory.indexOf(act.item);
      const d = c.items[act.item];
      if (i < 0 || !d) return 'You do not carry that.';
      if (!d.use) return 'That cannot be used.';
      p.inventory.splice(i, 1);
      g.discards.items.push(act.item);
      log(g, seat, `${p.name} uses ${d.name}.`);
      runEffects(g, seat, d.use);
      const extra = traitSum(g, p, 'potionHeal');
      if (extra > 0) heal(g, p, extra);
      return null;
    }
    case 'usePerk':
      return usePerk(g, p, act.perk);
    case 'revealAgenda': {
      if (p.revealed) return 'You already revealed an agenda.';
      const a = c.agendas[act.id];
      if (!p.agendas.includes(act.id) || !a) return 'Not in your hand.';
      if (a.rule.k !== 'faction') return 'Only faction agendas can be revealed.';
      p.revealed = act.id;
      log(g, seat, `${p.name} pledges to ${c.campaign.factions[a.rule.side].name}.`);
      return null;
    }
    case 'give': {
      if (g.campsThisTurn <= 0) return 'Camp first to trade.';
      const to = g.players[act.to];
      if (!to || to === p || !same(to.hex, p.hex)) return 'They are not here.';
      if (act.glimmer !== undefined && (!Number.isInteger(act.glimmer) || act.glimmer < 0)) return 'Not enough glimmer.';
      if (!act.item && !act.glimmer) return 'Give an item or some glimmer.';
      if (act.item) {
        const i = p.inventory.indexOf(act.item);
        if (i < 0) return 'You do not carry that.';
        if (to.inventory.length >= B.INVENTORY) return `${to.name}'s pack is full.`;
        p.inventory.splice(i, 1);
        to.inventory.push(act.item);
      }
      if (act.glimmer) {
        const n = Math.floor(act.glimmer);
        if (n < 0 || n > p.glimmer) return 'Not enough glimmer.';
        p.glimmer -= n;
        to.glimmer += n;
      }
      log(g, seat, `${p.name} trades with ${to.name}.`);
      return null;
    }
  }

  if (g.actionsLeft <= 0 && !(act.a === 'move' && (g.moveLeft ?? 0) > 0)) return 'No actions left.';
  switch (act.a) {
    case 'move': {
      const budget = movementBudget(g, seat);
      const r = reach(g, seat, budget).get(posKey(act.to));
      if (!r) {
        // in reach with more movement (slow ground, a longer way round): say how much is left
        const more = (g.moveLeft ?? 0) > 0 && reach(g, seat, budget + B.SLOW_GROUND_COST).get(posKey(act.to));
        if (more) return budget === 1 ? 'Only one movement left.' : `Only ${budget} movement left.`;
        return 'You cannot reach that space.';
      }
      // the rest of a move you started is free; a step it cannot pay for (or a fresh move) starts a move action, spent
      // at once, whose movement adds to what was left
      if ((g.moveLeft ?? 0) < r.cost) {
        g.actionsLeft--;
        g.moveLeft = (g.moveLeft ?? 0) + movePerAction(g, seat);
      }
      g.moveLeft -= r.cost;
      const to = { ...r.pos };
      p.hex = { ...to };
      ev(g, { e: 'move', seat, path: r.path.map((x) => ({ ...x })) });
      const slowSteps = r.path.slice(1).filter((x) => spaceFeature(g, x)?.ground === 'slow').length;
      if (slowSteps) log(g, seat, `${p.name} wades through slow ground: ${r.cost} movement used${g.moveLeft ? `, ${g.moveLeft} left` : ''}.`);
      // each wild-ground space entered gives wildmagic (stop counting if it sent you back to the start)
      for (const b of r.path.slice(1)) {
        if (!samePos(p.hex, to)) break;
        if (spaceFeature(g, b)?.ground === 'wild') {
          const before = p.wild, fell = p.defeats;
          hurt(g, p, B.WILD_GROUND, true);
          if (p.defeats === fell) log(g, seat, p.wild > before ? `${p.name} crosses wildmagic ground: +${p.wild - before} Wildmagic.` : `${p.name} crosses wildmagic ground, but is warded against it.`);
        }
      }
      // blitz enemies strike as you arrive on their space (unless the wildmagic already sent you back to the start)
      if (samePos(p.hex, to)) {
        for (const e of hostileHere(g, p.hex, p)) if (c.enemies[e.kind]?.abilities.includes('blitz')) enemyAttack(g, e, p, false, 'move');
      }
      return null;
    }
    case 'explore': {
      if (!explorable(g, seat).some((h) => same(h, act.hex))) return 'You can only flip a hidden tile that touches your space.';
      g.actionsLeft--;
      flip(g, act.hex);
      log(g, seat, `${p.name} reveals ${tileDef(g, act.hex)?.name ?? 'a tile'}.`);
      const found = traitSum(g, p, 'exploreGlimmer');
      if (found > 0) p.glimmer += found;
      return null;
    }
    case 'encounter': {
      if (iconHere(g, seat) !== act.deck) return 'There is nothing like that on your space.';
      if (blockersHere(g, p.hex, p).length) return 'An enemy blocks you: fight it or move away.';
      const id = g.decks[act.deck].shift();
      if (!id) return 'That deck is empty.';
      g.actionsLeft--;
      g.usedEncounterThisTurn = true;
      const level = encounterLevel(g, p.hex);
      g.pending = { kind: 'encounter', player: seat, card: id, ...(level > 1 ? { level } : {}) };
      return null;
    }
    case 'shop': {
      if (!spaceFeature(g, p.hex)?.shop) return 'There is no shop on your space.';
      if (blockersHere(g, p.hex, p).length) return 'An enemy blocks you: fight it or move away.';
      g.actionsLeft--;
      g.usedEncounterThisTurn = true;
      log(g, seat, `${p.name} visits the market.`);
      // something is always going on at a market: draw a shop event (its last choice just opens the shop)
      if (!g.decks.shop?.length) g.decks.shop = shuffle(g, Object.values(c.encounters).filter((e) => e.deck === 'shop').map((e) => e.id));
      const ev0 = g.decks.shop.shift();
      const level = encounterLevel(g, p.hex);
      if (ev0) g.pending = { kind: 'encounter', player: seat, card: ev0, ...(level > 1 ? { level } : {}) };
      else g.pending = { kind: 'shop', player: seat, interactions: level };
      return null;
    }
    case 'quest': {
      if (!questsHere(g, seat).includes(act.questId)) return 'Nothing to do for that quest here.';
      if (blockersHere(g, p.hex, p).length) return 'An enemy blocks you: fight it or move away.';
      const q = g.quests.find((x) => x.id === act.questId)!;
      const tags = tileDef(g, p.hex)?.tags ?? [];
      const obj = c.quests[q.id]!.steps[q.step]!.find((o) => o.at && o.card && tags.includes(o.at))!;
      g.actionsLeft--;
      g.pending = { kind: 'encounter', player: seat, card: obj.card!, questId: q.id };
      return null;
    }
    case 'fight': {
      if (!fightable(g, seat).includes(act.enemy)) return 'You cannot reach that enemy.';
      g.actionsLeft--;
      startFight(g, seat, act.enemy);
      return null;
    }
    case 'camp': {
      if (g.campsThisTurn >= B.CAMPS_PER_TURN) return 'You have camped enough this turn.';
      if (blockersHere(g, p.hex, p).length) return 'You cannot camp with an enemy here: fight it or move away.';
      g.actionsLeft--;
      g.campsThisTurn++;
      heal(g, p, B.CAMP_HEAL);
      log(g, seat, p.rested ? `${p.name} makes camp.` : `${p.name} makes camp and is Well Rested (one free reroll on a later roll).`);
      p.rested = true;
      return null;
    }
  }
  return `Cannot ${act.a} now.`;
}

function usePerk(g: GameState, p: PlayerState, perk: string): string | null {
  const d = C(g).perks[perk];
  if (!d || !p.perks.includes(perk)) return 'You do not have that perk.';
  if (!Array.isArray(d.effect)) return 'That perk works on its own.';
  p.perks.splice(p.perks.indexOf(perk), 1);
  log(g, p.seat, `${p.name} uses ${d.name}.`);
  runEffects(g, p.seat, d.effect);
  return null;
}

function shopAction(g: GameState, p: PlayerState, pend: Extract<Pending, { kind: 'shop' }>, act: Action): string | null {
  const c = C(g);
  if (act.a === 'leaveShop') {
    g.pending = { kind: 'none' };
    return null;
  }
  if (act.a === 'buy') {
    const i = g.shopRow.indexOf(act.item);
    const d = c.items[act.item];
    if (i < 0 || !d) return 'Not for sale.';
    const cost = buyPrice(g, p.seat, act.item);
    if (p.glimmer < cost) return 'Not enough glimmer.';
    p.glimmer -= cost;
    g.shopRow.splice(i, 1);
    const refill = drawItem(g);
    if (refill) g.shopRow.splice(i, 0, refill);
    gainItem(g, p, act.item);
  } else if (act.a === 'sell') {
    // anything you carry sells: your pack first, else what you have equipped
    const i = p.inventory.indexOf(act.item);
    const d = c.items[act.item];
    const slot = (['weapon', 'apparel', 'familiar'] as const).find((s) => p.equipped[s] === act.item);
    if ((i < 0 && !slot) || !d) return 'You do not carry that.';
    if (i >= 0) p.inventory.splice(i, 1);
    else p.equipped[slot!] = null;
    p.glimmer += sellPrice(g, p.seat, act.item);
    g.discards.items.push(act.item);
    log(g, p.seat, `${p.name} sells ${d.name}.`);
  } else if (act.a === 'usePotion' || act.a === 'equip') {
    return 'Leave the shop first.';
  } else return 'Buy, sell or leave.';
  pend.interactions--;
  if (pend.interactions <= 0) g.pending = { kind: 'none' };
  return null;
}
