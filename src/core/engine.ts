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
//  - Dormant enemies on your tile may also be fought (the fight wakes them); they never block or attack.
//  - Fight hits needed = level (+1 armored), capped at the dice rolled so every enemy is beatable.
//  - Perks: 'reroll' perks are passive (+1 reroll when their sigil is used), 'ignoreWound' perks cancel one wound
//    per fight/attack, Effect[] perks are spent with {a:'usePerk'}.
//  - A {k:'shop'} or {k:'card'} effect skips the result screen (its text goes to the log and a 'story' event).
//  - {k:'endTurn'} sets actionsLeft to 0; the turn ends once the table is no longer waiting on anything.
//  - startQuest from an encounter is owned by the acting player in rivals mode, shared otherwise.
//  - A faction agenda drawn as the omen gives that faction OMEN_FACTION_POWER power (keeps games finite).
import type {
  Action, Effect, EncounterCard, EncounterOption, EnemyState, FactionSide, GameEvent, GameState, Hex, ItemDef,
  ItemSlot, Pending, PlayerState, Requirement, SetupOptions, Sigil, TraitRule,
} from './types';
import { SIGILS } from './types';
import type { Content } from '../data';
import { contentFor } from '../data';
import { rand, randInt, shuffle } from './rng';
import { distance, key, neighbors, same } from './hex';
import * as B from '../data/balance';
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

function log(g: GameState, seat: number, text: string): void {
  g.log.push({ t: g.round, seat, text });
  if (g.log.length > B.LOG_KEEP) g.log.splice(0, g.log.length - B.LOG_KEEP);
}
function ev(g: GameState, e: GameEvent): void {
  g.events.push(e);
}
const pname = (g: GameState, seat: number): string => g.players[seat]?.name ?? `Seat ${seat + 1}`;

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
  if (def.level !== 'X') return def.level;
  const side = def.side ?? 0;
  return Math.min(B.X_MAX, B.X_BASE + Math.floor(g.power[side] / B.X_STEP));
}

/** Does this enemy ignore this player (its faction matches the player's revealed agenda)? */
function ignores(g: GameState, e: EnemyState, p: PlayerState): boolean {
  if (traitRules(g, p).some((r) => r.k === 'ignoredBy' && r.enemy === e.kind)) return true;
  const def = C(g).enemies[e.kind];
  if (!def || def.side === undefined) return false;
  return alignment(g, p) === def.side;
}

/** Active enemies on a hex that are hostile to this player. */
function hostileHere(g: GameState, h: Hex, p: PlayerState): EnemyState[] {
  return g.enemies.filter((e) => e.active && same(e.hex, h) && !ignores(g, e, p));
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
    actionsLeft: B.ACTIONS_PER_TURN,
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
    decks: { wild: [], town: [], crypt: [], items: [], agendas: [], perks: [], sigils: [] },
    discards: { agendas: [], items: [] },
    shopRow: [],
    pending: { kind: 'none' },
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
  g.decks.items = shuffle(g, Object.values(c.items).filter((i) => i.cost > 0 && !i.tags?.includes('starter')).map((i) => i.id));
  g.decks.agendas = shuffle(g, Object.values(c.agendas).filter((a) => (a.minPlayers ?? 0) <= opts.players.length).map((a) => a.id));
  g.decks.perks = shuffle(g, Object.values(c.perks).map((p) => p.id));
  g.decks.sigils = shuffle(g, SIGILS.flatMap((s) => Array<Sigil>(B.SIGIL_BAG_COPIES).fill(s)));
  for (let i = 0; i < B.SHOP_SIZE; i++) {
    const id = drawItem(g);
    if (id) g.shopRow.push(id);
  }

  const start = startHex(g);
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

function startHex(g: GameState): Hex {
  const c = C(g);
  const t = g.tiles.find((t) => c.tiles[t.tile]?.tags.includes('start')) ?? g.tiles[0];
  return t ? { ...t.hex } : { q: 0, r: 0 };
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

function spawnEnemy(g: GameState, kind: string, h: Hex, active: boolean): void {
  if (!C(g).enemies[kind]) return;
  const uid = g.nextUid++;
  g.enemies.push({ uid, kind, hex: { ...h }, active });
  ev(g, { e: 'enemySpawn', uid });
}

function flip(g: GameState, h: Hex): void {
  const t = tileAt(g, h);
  if (!t || t.faceUp) return;
  t.faceUp = true;
  const def = C(g).tiles[t.tile];
  ev(g, { e: 'flip', hex: { ...h } });
  for (const kind of def?.spawns ?? []) spawnEnemy(g, kind, h, false);
}

/** Tiles reachable this action: ≤ MOVE_STEPS, face-up only, heavy terrain costs all steps, enemies stop movement. */
export function legalMoves(g: GameState, seat: number): Hex[] {
  return [...reach(g, seat).values()].map((r) => r.hex);
}

interface Reach { hex: Hex; cost: number; path: Hex[] }
function reach(g: GameState, seat: number): Map<string, Reach> {
  const p = g.players[seat];
  const out = new Map<string, Reach>();
  if (!p) return out;
  const best = new Map<string, number>([[key(p.hex), 0]]);
  const queue: Reach[] = [{ hex: p.hex, cost: 0, path: [p.hex] }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift()!;
    // an active hostile enemy stops you on its tile (you can enter, not pass)
    if (cur.cost > 0 && hostileHere(g, cur.hex, p).length) continue;
    for (const n of neighbors(cur.hex)) {
      const t = tileAt(g, n);
      if (!t || !t.faceUp) continue;
      const def = C(g).tiles[t.tile];
      const step = def && B.HEAVY_TERRAIN.includes(def.terrain) ? B.MOVE_STEPS : 1;
      const cost = cur.cost + step;
      if (cost > B.MOVE_STEPS) continue;
      const k = key(n);
      if ((best.get(k) ?? Infinity) <= cost) continue;
      best.set(k, cost);
      const r = { hex: n, cost, path: [...cur.path, n] };
      if (!same(n, p.hex)) out.set(k, r);
      queue.push(r);
    }
  }
  return out;
}

/** Adjacent facedown tiles. */
export function explorable(g: GameState, seat: number): Hex[] {
  const p = g.players[seat];
  if (!p) return [];
  return neighbors(p.hex).filter((n) => {
    const t = tileAt(g, n);
    return !!t && !t.faceUp;
  });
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

function fightable(g: GameState, seat: number): number[] {
  const p = g.players[seat]!;
  const ranged = !!itemDef(g, p.equipped.weapon)?.ranged;
  return g.enemies
    .filter((e) => {
      const d = distance(e.hex, p.hex);
      if (d === 0) return true; // dormant enemies on your tile may be fought too
      return ranged && d === 1 && e.active;
    })
    .map((e) => e.uid);
}

export interface Available {
  move: Hex[];
  explore: Hex[];
  encounter: ('wild' | 'town' | 'crypt')[];
  quests: string[];
  fight: number[];
  camp: boolean;
}

export function availableActions(g: GameState, seat: number): Available {
  const none: Available = { move: [], explore: [], encounter: [], quests: [], fight: [], camp: false };
  const p = g.players[seat];
  if (!p || g.pending.kind !== 'none' || g.turn !== seat || g.actionsLeft <= 0) return none;
  const def = tileDef(g, p.hex);
  const safe = hostileHere(g, p.hex, p).length === 0;
  const encounter: ('wild' | 'town' | 'crypt')[] = [];
  if (safe && g.usedEncounterThisTurn === false) {
    for (const icon of def?.icons ?? []) if (g.decks[icon].length) encounter.push(icon);
  }
  return {
    move: legalMoves(g, seat),
    explore: explorable(g, seat),
    encounter,
    quests: questsHere(g, seat),
    fight: fightable(g, seat),
    camp: safe && g.campsThisTurn < B.CAMPS_PER_TURN,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Health, items, xp

function hurt(g: GameState, p: PlayerState, n: number, wild: boolean): void {
  if (n <= 0) return;
  if (wild) {
    n = Math.max(0, n - wardOf(g, p));
    if (n <= 0) return;
    p.wild += n;
  } else p.damage += n;
  ev(g, { e: 'damage', seat: p.seat, n, wild: wild || undefined });
  if (isDefeated(p)) defeat(g, p);
}

function defeat(g: GameState, p: PlayerState): void {
  ev(g, { e: 'defeated', seat: p.seat });
  log(g, p.seat, `${p.name} collapses and wakes at the start, their pack lost.`);
  g.discards.items.push(...p.inventory);
  p.inventory = [];
  p.damage = 0;
  // Friendly rule: wildmagic stays, but never so much that you would be defeated again at once.
  if (p.wild >= p.maxHp) p.wild = p.maxHp - B.DEFEAT_WILD_GAP;
  const from = p.hex;
  p.hex = startHex(g);
  ev(g, { e: 'move', seat: p.seat, path: [from, p.hex] });
  p.defeats++;
  if (g.turn === p.seat && g.pending.kind !== 'gameOver') g.actionsLeft = 0;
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

function gainSigilOrPerk(g: GameState, p: PlayerState, sigil: Sigil | null): void {
  if (sigil && !p.sigils.includes(sigil) && p.sigils.length < B.MAX_SIGILS) {
    p.sigils.push(sigil);
    log(g, p.seat, `${p.name} gains the ${sigil} sigil.`);
    return;
  }
  const perk = drawPerk(g, sigil ?? undefined);
  if (perk) {
    p.perks.push(perk);
    log(g, p.seat, `${p.name} learns the perk ${C(g).perks[perk]?.name ?? perk}.`);
  } else noPerkLeft(g, p);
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

function drawAgendasTo(g: GameState, p: PlayerState, n: number): void {
  for (let i = 0; i < n; i++) {
    const a = drawAgenda(g);
    if (a) p.agendas.push(a);
  }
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

function checkVictory(g: GameState): void {
  if (g.pending.kind === 'gameOver') return;
  const goal = goalFor(g);
  let winners: number[] = [];
  if (g.mode === 'team') {
    if (teamInfluence(g) >= goal) winners = g.players.map((p) => p.seat);
  } else winners = g.players.filter((p) => influence(g, p.seat) >= goal).map((p) => p.seat);
  if (!winners.length) return;
  const camp = C(g).campaign;
  const lead: FactionSide | 'none' = g.power[0] > g.power[1] ? 0 : g.power[1] > g.power[0] ? 1 : 'none';
  const ending = camp.endings.find((e) => e.side === lead)?.text ?? camp.endings[0]?.text ?? '';
  const who = g.mode === 'team' ? 'The table' : winners.map((s) => pname(g, s)).join(' and ');
  const reason = `${who} reach${g.mode === 'team' || winners.length > 1 ? '' : 'es'} ${goal} influence.${ending ? ' ' + ending : ''}`;
  g.pending = { kind: 'gameOver', winners, reason };
  log(g, winners[0]!, reason);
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
        const t = nearestTileWithTag(g, p.hex, e.tag);
        if (t) spawnEnemy(g, e.enemy, t.hex, true);
      }
      break;
    }
    case 'reveal':
      for (const t of g.tiles) if (!t.faceUp && c.tiles[t.tile]?.tags.includes(e.tag)) flip(g, t.hex);
      break;
    case 'teleport': {
      const t = nearestTileWithTag(g, p.hex, e.tag);
      if (t) {
        flip(g, t.hex);
        ev(g, { e: 'move', seat, path: [p.hex, { ...t.hex }] });
        p.hex = { ...t.hex };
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
      g.pending = { kind: 'shop', player: seat, interactions: B.SHOP_INTERACTIONS };
      break;
    case 'endTurn':
      if (g.turn === seat) g.actionsLeft = 0;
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
  if (pending.purpose === 'test') return pending.dice.filter((f) => B.DIE_FACES[f]!.hit).length;
  const enemy = g.enemies.find((e) => e.uid === pending.enemy);
  const def = enemy ? C(g).enemies[enemy.kind] : undefined;
  const p = g.players[pending.player]!;
  const bonus = itemDef(g, p.equipped.weapon)?.bonusZones ?? [];
  const weak = def?.weak ?? [];
  return pending.dice.filter((f) => B.DIE_FACES[f]!.zones.some((z) => weak.includes(z) || bonus.includes(z))).length;
}

function startTest(g: GameState, seat: number, cardId: string, option: number, questId?: string): void {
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
  g.pending = { kind: 'roll', player: seat, purpose: 'test', dice, rerolls, card: cardId, option, questId, need: opt.test!.diff };
  ev(g, { e: 'dice', seat, dice: [...dice] });
}

function finishOption(g: GameState, seat: number, card: EncounterCard, opt: EncounterOption, success: boolean): void {
  g.pending = { kind: 'none' };
  const effects = success ? opt.effects : (opt.fail ?? []);
  const text = (success ? opt.text : (opt.failText ?? opt.text)) ?? (success ? 'It is done.' : 'It goes badly.');
  log(g, seat, `${pname(g, seat)}: ${card.title} - ${opt.label}${opt.test ? (success ? ' (success)' : ' (failure)') : ''}.`);
  runEffects(g, seat, effects);
  // resolved: removed unless keep (kept cards go to the bottom of their deck)
  if (card.keep && card.deck !== 'library' && !g.decks[card.deck].includes(card.id)) g.decks[card.deck].push(card.id);
  const after = g.pending as Pending;
  if (after.kind === 'none') g.pending = { kind: 'result', player: seat, title: card.title, text };
  else if (after.kind !== 'gameOver') {
    ev(g, { e: 'story', title: card.title, text });
    log(g, seat, text);
  }
}

function startFight(g: GameState, seat: number, uid: number): void {
  const p = g.players[seat]!;
  const enemy = g.enemies.find((e) => e.uid === uid)!;
  const def = C(g).enemies[enemy.kind];
  enemy.active = true;
  const weapon = itemDef(g, p.equipped.weapon);
  const ws = weapon?.sigils ?? [];
  const rerolls = ws.filter((s) => p.sigils.includes(s)).length + perkCount(g, p, 'reroll', ws.length ? ws : undefined) + traitSum(g, p, 'fightReroll');
  const level = enemyLevel(g, enemy.kind);
  const need = Math.min(B.DICE, level + (def?.abilities.includes('armored') ? B.ARMORED_EXTRA : 0));
  const dice = Array.from({ length: B.DICE }, () => rollDie(g));
  g.pending = { kind: 'roll', player: seat, purpose: 'fight', dice, rerolls, enemy: uid, need };
  ev(g, { e: 'dice', seat, dice: [...dice] });
  log(g, seat, `${p.name} fights ${def?.name ?? enemy.kind} (level ${level}).`);
}

function finishFight(g: GameState, seat: number, pend: Extract<Pending, { kind: 'roll' }>): void {
  const p = g.players[seat]!;
  const hits = rollScore(g, pend);
  g.pending = { kind: 'none' };
  const enemy = g.enemies.find((e) => e.uid === pend.enemy);
  if (!enemy) return;
  const def = C(g).enemies[enemy.kind];
  const level = enemyLevel(g, enemy.kind);
  const wounds = pend.dice.filter((f) => B.DIE_FACES[f]!.wound).length;
  const taken = Math.max(0, wounds - armorOf(g, p) - perkCount(g, p, 'ignoreWound'));
  const killed = hits >= pend.need;
  if (killed) {
    g.enemies = g.enemies.filter((e) => e.uid !== enemy.uid);
    ev(g, { e: 'enemyDie', uid: enemy.uid });
    log(g, seat, `${p.name} defeats ${def?.name ?? enemy.kind}.`);
  }
  hurt(g, p, taken * level * B.WOUND_DAMAGE_PER_LEVEL, !!def?.abilities.includes('wild'));
  if (killed) {
    p.xp += level;
    p.kills++;
    if (def?.abilities.includes('loot')) {
      const id = drawItem(g);
      if (id) gainItem(g, p, id);
    }
    checkAutoQuests(g, seat, { kill: enemy.kind });
  } else {
    log(g, seat, `${def?.name ?? enemy.kind} survives the fight.`);
    if (def?.abilities.includes('flee')) enemy.active = false;
  }
}

/** An enemy strikes a wanderer: one die per level (× ENEMY_ATTACK_DICE_PER_LEVEL), each wound = 1. */
function enemyAttack(g: GameState, e: EnemyState, p: PlayerState): void {
  const def = C(g).enemies[e.kind];
  const n = enemyLevel(g, e.kind) * B.ENEMY_ATTACK_DICE_PER_LEVEL;
  const dice = Array.from({ length: n }, () => rollDie(g));
  ev(g, { e: 'dice', seat: p.seat, dice });
  const wounds = dice.filter((f) => B.DIE_FACES[f]!.wound).length;
  const taken = Math.max(0, wounds - armorOf(g, p) - perkCount(g, p, 'ignoreWound'));
  log(g, p.seat, `${def?.name ?? e.kind} attacks ${p.name}${taken ? ` for ${taken}` : ' but misses'}.`);
  hurt(g, p, taken, !!def?.abilities.includes('wild'));
}

// ---------------------------------------------------------------------------------------------------------------
// Turn flow

function endTurn(g: GameState): void {
  g.turn = (g.turn + 1) % g.players.length;
  if (g.turn === 0) endOfRound(g);
  g.actionsLeft = B.ACTIONS_PER_TURN;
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
    if (a <= b) addPower(g, 0, B.RESHUFFLE_POWER, g.turn);
    if (b <= a && (g.pending as Pending).kind !== 'gameOver') addPower(g, 1, B.RESHUFFLE_POWER, g.turn);
    if ((g.pending as Pending).kind === 'gameOver') return;
  }
  const activates: string[] = [];
  if (omen) {
    const def = c.agendas[omen];
    for (const e of g.enemies) {
      if (def?.omen.includes(e.kind)) {
        if (!e.active) activates.push(e.kind);
        e.active = true;
      }
    }
    ev(g, { e: 'omen', agenda: omen, activates });
    log(g, g.turn, `Omen: ${def?.title ?? omen}.`);
  }
  // active enemies act in spawn order
  for (const e of [...g.enemies].sort((a, b) => a.uid - b.uid)) {
    if (!e.active || !g.enemies.includes(e)) continue;
    const def = c.enemies[e.kind];
    const ranged = !!def?.abilities.includes('ranged');
    const targets = g.players.filter((p) => !ignores(g, e, p));
    if (!targets.length) continue;
    const inRange = targets.filter((p) => distance(p.hex, e.hex) <= (ranged ? 1 : 0));
    if (inRange.length) {
      for (const p of inRange) enemyAttack(g, e, p);
      continue;
    }
    let target = targets[0]!;
    for (const p of targets) if (distance(p.hex, e.hex) < distance(target.hex, e.hex)) target = p;
    let best: Hex | null = null;
    let bd = distance(e.hex, target.hex);
    for (const n of neighbors(e.hex)) {
      if (!tileAt(g, n)) continue;
      const d = distance(n, target.hex);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    if (best) {
      ev(g, { e: 'enemyMove', uid: e.uid, from: { ...e.hex }, to: { ...best } });
      e.hex = { ...best };
    }
  }
  if (omen) {
    g.discards.agendas.push(omen);
    const def = c.agendas[omen];
    if (def?.rule.k === 'faction' && B.OMEN_FACTION_POWER && g.round % B.OMEN_POWER_EVERY === 0) addPower(g, def.rule.side, B.OMEN_FACTION_POWER, g.turn);
  }
  g.round++;
}

/** After any action: prompts that follow from state (level up, over-full hands), automatic end of turn. */
function settle(g: GameState): void {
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
      } else if (p.agendas.length > B.AGENDA_HAND) {
        g.pending = { kind: 'discard', player: p.seat, what: 'agenda' };
        prompted = true;
      }
      if (prompted) return;
    }
    if (g.actionsLeft > 0 || g.pending.kind !== 'none') return;
    endTurn(g); // the next seat may now owe a prompt (e.g. a discard after the round's attacks): look again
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
    if (g.pending.kind !== 'gameOver') {
      settle(g);
      checkVictory(g);
    }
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
        if (opt.test) startTest(g, seat, card.id, act.option, pend.questId);
        else finishOption(g, seat, card, opt, true);
        return null;
      }
      case 'roll': {
        if (act.a === 'reroll') {
          if (pend.rerolls <= 0) return 'No rerolls left.';
          const idx = [...new Set(act.dice)].filter((i) => i >= 0 && i < pend.dice.length);
          if (!idx.length) return 'Pick dice to reroll.';
          for (const i of idx) pend.dice[i] = rollDie(g);
          pend.rerolls--;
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
        finishOption(g, seat, card, opt, rollScore(g, pend) >= pend.need);
        return null;
      }
      case 'result':
        if (act.a !== 'continue') return 'Continue first.';
        g.pending = { kind: 'none' };
        return null;
      case 'shop':
        return shopAction(g, p, pend, act);
      case 'levelUp': {
        if (act.a !== 'pickSigil') return 'Pick a sigil.';
        if (!pend.choices.includes(act.sigil)) return 'Not one of the choices.';
        g.pending = { kind: 'none' };
        // the other choice goes back in the bag
        const rest = [...pend.choices];
        rest.splice(rest.indexOf(act.sigil), 1);
        g.decks.sigils.push(...rest);
        if (p.sigils.includes(act.sigil) || p.sigils.length >= B.MAX_SIGILS) g.decks.sigils.push(act.sigil);
        gainSigilOrPerk(g, p, act.sigil);
        drawAgendasTo(g, p, B.LEVEL_UP_AGENDA_DRAW);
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

  if (g.turn !== seat) return 'Not your turn.';

  // free actions
  switch (act.a) {
    case 'endTurn':
      g.actionsLeft = 0;
      log(g, seat, `${p.name} ends their turn.`);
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

  if (g.actionsLeft <= 0) return 'No actions left.';
  switch (act.a) {
    case 'move': {
      const r = reach(g, seat).get(key(act.to));
      if (!r) return 'You cannot reach that tile.';
      g.actionsLeft--;
      p.hex = { ...act.to };
      ev(g, { e: 'move', seat, path: r.path.map((h) => ({ ...h })) });
      for (const h of r.path.slice(1)) {
        const d = tileDef(g, h);
        if (d && B.BLIGHT_TERRAIN.includes(d.terrain)) hurt(g, p, B.BLIGHT_WILD, true);
      }
      // aggressive enemies strike as you arrive
      for (const e of hostileHere(g, p.hex, p)) {
        if (c.enemies[e.kind]?.abilities.includes('aggressive') && same(p.hex, act.to)) enemyAttack(g, e, p);
      }
      return null;
    }
    case 'explore': {
      if (!explorable(g, seat).some((h) => same(h, act.hex))) return 'You can only explore an adjacent hidden tile.';
      g.actionsLeft--;
      flip(g, act.hex);
      log(g, seat, `${p.name} reveals ${tileDef(g, act.hex)?.name ?? 'a tile'}.`);
      const found = traitSum(g, p, 'exploreGlimmer');
      if (found > 0) p.glimmer += found;
      return null;
    }
    case 'encounter': {
      if (g.usedEncounterThisTurn) return 'One encounter per turn.';
      if (!tileDef(g, p.hex)?.icons.includes(act.deck)) return 'There is nothing like that here.';
      if (hostileHere(g, p.hex, p).length) return 'An enemy blocks you.';
      const id = g.decks[act.deck].shift();
      if (!id) return 'That deck is empty.';
      g.actionsLeft--;
      g.usedEncounterThisTurn = true;
      g.pending = { kind: 'encounter', player: seat, card: id };
      return null;
    }
    case 'quest': {
      if (!questsHere(g, seat).includes(act.questId)) return 'Nothing to do for that quest here.';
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
      if (hostileHere(g, p.hex, p).length) return 'You cannot camp with an enemy here.';
      g.actionsLeft--;
      g.campsThisTurn++;
      heal(g, p, B.CAMP_HEAL);
      log(g, seat, `${p.name} makes camp.`);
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
    const i = p.inventory.indexOf(act.item);
    const d = c.items[act.item];
    if (i < 0 || !d) return 'You do not carry that.';
    p.inventory.splice(i, 1);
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
