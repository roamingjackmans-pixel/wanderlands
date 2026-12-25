// Save format versioning. migrate() takes whatever was stored (string or parsed JSON) and returns a playable
// GameState or null. It never throws and never wipes anything: callers keep the raw save if this returns null.
import type { GameState } from './types';

/**
 * 1: wanderers and enemies stood on a tile (Hex). 2: they stand on a space of a tile (Pos: hex + space index).
 * 3: enemy attacks are fights, queued in `pendingAttacks`.
 */
export const SAVE_VERSION = 9;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isArr = Array.isArray;
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isPos = (x: unknown): boolean => isObj(x) && isNum(x.q) && isNum(x.r) && isNum(x.s);

export function migrate(raw: unknown): GameState | null {
  try {
    let v: unknown = raw;
    if (typeof v === 'string') v = JSON.parse(v);
    if (!isObj(v)) return null;
    const s = structuredClone(v);
    if (!isNum(s.version) || s.version > SAVE_VERSION || s.version < 1) return null;
    // upgrade step by step, oldest first
    if (s.version === 1) {
      // v1 → v2: positions were tiles; everyone stands on space 0 of the tile they were on
      const toPos = (h: unknown): unknown => (isObj(h) && isNum(h.q) && isNum(h.r) ? { q: h.q, r: h.r, s: isNum(h.s) ? h.s : 0 } : h);
      if (isArr(s.players)) for (const p of s.players) if (isObj(p)) p.hex = toPos(p.hex);
      if (isArr(s.enemies)) for (const e of s.enemies) if (isObj(e)) e.hex = toPos(e.hex);
      s.version = 2;
    }
    if (s.version === 2) {
      // v2 → v3: enemy attacks became fights resolved from a queue; an old save has none waiting
      s.pendingAttacks = [];
      s.version = 3;
    }
    if (s.version === 3) {
      // v3 → v4: a move action's movement can be split around other actions; an old save has none left over
      s.moveLeft = 0;
      s.turnStride = 0;
      s.version = 4;
    }
    if (s.version === 4) {
      // v4 → v5: camping makes you Well Rested (one free reroll); nobody in an old save is rested yet
      if (isArr(s.players)) for (const p of s.players) if (isObj(p)) p.rested = false;
      s.version = 5;
    }
    if (s.version === 5) {
      // v5 → v6: won agenda cards are drawn by clicking the pile; an old save owes none
      if (isArr(s.players)) for (const p of s.players) if (isObj(p)) p.agendasOwed = 0;
      s.version = 6;
    }
    if (s.version === 6) {
      // v6 → v7: the first player passes left each time the agenda deck goes round; old games started with seat 0
      s.first = 0;
      s.rotateFirst = false;
      s.version = 7;
    }
    if (s.version === 7) {
      // v7 → v8: wanderers on one space can trade items; nothing is under way in an old save
      s.trade = null;
      s.version = 8;
    }
    if (s.version === 8) {
      // v8 → v9: a sigil you already hold lets you choose a perk (a new 'perkPick' prompt); nothing to change
      s.version = 9;
    }
    if (typeof s.campaign !== 'string') return null;
    if (!isArr(s.players) || s.players.length < 1 || s.players.length > 4) return null;
    if (!isArr(s.tiles) || !isArr(s.enemies)) return null;
    if (!s.enemies.every((e) => isObj(e) && isPos(e.hex))) return null;
    if (!isNum(s.turn) || !isNum(s.round) || !isNum(s.rngState)) return null;
    if (!isObj(s.decks) || !isObj(s.pending) || typeof s.pending.kind !== 'string') return null;
    if (!isArr(s.power) || s.power.length !== 2) return null;
    for (const p of s.players) {
      if (!isObj(p) || !isPos(p.hex) || !isNum(p.damage) || !isNum(p.wild) || !isNum(p.maxHp)) return null;
      if (!isArr(p.inventory) || !isArr(p.agendas) || !isArr(p.sigils) || !isObj(p.equipped)) return null;
      p.perks ??= [];
      p.traits ??= [];
      p.kills ??= 0;
      p.questsDone ??= 0;
      p.defeats ??= 0;
      if (typeof p.rested !== 'boolean') p.rested = false;
      if (!isNum(p.agendasOwed)) p.agendasOwed = 0;
      p.bot ??= false;
      p.revealed ??= null;
    }
    // fill anything optional that an older or hand-edited save may lack
    s.mode ??= 'rivals';
    s.seed ??= 0;
    s.actionsLeft ??= 2;
    if (!isNum(s.moveLeft)) s.moveLeft = 0;
    if (!isNum(s.turnStride)) s.turnStride = 0;
    if (!isNum(s.first) || s.first < 0 || s.first >= (s.players as unknown[]).length) s.first = 0;
    if (typeof s.rotateFirst !== 'boolean') s.rotateFirst = false;
    if (!isObj(s.trade)) s.trade = null;
    s.usedEncounterThisTurn ??= false;
    s.campsThisTurn ??= 0;
    s.nextUid ??= 1 + (s.enemies as { uid?: number }[]).reduce((m, e) => Math.max(m, e.uid ?? 0), 0);
    s.firedPowerEvents ??= [];
    s.quests ??= [];
    s.flags ??= [];
    s.discards ??= { agendas: [], items: [] };
    s.shopRow ??= [];
    s.log ??= [];
    if (!isArr(s.pendingAttacks)) s.pendingAttacks = [];
    s.events = [];
    const d = s.decks as Record<string, unknown>;
    for (const k of ['wild', 'town', 'crypt', 'shop', 'items', 'agendas', 'perks', 'sigils']) if (!isArr(d[k])) d[k] = []; // shop: refilled on the next visit
    return s as unknown as GameState;
  } catch {
    return null;
  }
}
