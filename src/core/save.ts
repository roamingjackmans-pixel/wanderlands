// Save format versioning. migrate() takes whatever was stored (string or parsed JSON) and returns a playable
// GameState or null. It never throws and never wipes anything: callers keep the raw save if this returns null.
import type { GameState } from './types';

export const SAVE_VERSION = 1;

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isArr = Array.isArray;
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function migrate(raw: unknown): GameState | null {
  try {
    let v: unknown = raw;
    if (typeof v === 'string') v = JSON.parse(v);
    if (!isObj(v)) return null;
    const s = structuredClone(v);
    if (!isNum(s.version) || s.version > SAVE_VERSION || s.version < 1) return null;
    // version 1 is current; future versions upgrade step by step here.
    if (typeof s.campaign !== 'string') return null;
    if (!isArr(s.players) || s.players.length < 1 || s.players.length > 4) return null;
    if (!isArr(s.tiles) || !isArr(s.enemies)) return null;
    if (!isNum(s.turn) || !isNum(s.round) || !isNum(s.rngState)) return null;
    if (!isObj(s.decks) || !isObj(s.pending) || typeof s.pending.kind !== 'string') return null;
    if (!isArr(s.power) || s.power.length !== 2) return null;
    for (const p of s.players) {
      if (!isObj(p) || !isObj(p.hex) || !isNum(p.damage) || !isNum(p.wild) || !isNum(p.maxHp)) return null;
      if (!isArr(p.inventory) || !isArr(p.agendas) || !isArr(p.sigils) || !isObj(p.equipped)) return null;
      p.perks ??= [];
      p.traits ??= [];
      p.kills ??= 0;
      p.questsDone ??= 0;
      p.defeats ??= 0;
      p.bot ??= false;
      p.revealed ??= null;
    }
    // fill anything optional that an older or hand-edited save may lack
    s.mode ??= 'rivals';
    s.seed ??= 0;
    s.actionsLeft ??= 2;
    s.usedEncounterThisTurn ??= false;
    s.campsThisTurn ??= 0;
    s.nextUid ??= 1 + (s.enemies as { uid?: number }[]).reduce((m, e) => Math.max(m, e.uid ?? 0), 0);
    s.firedPowerEvents ??= [];
    s.quests ??= [];
    s.flags ??= [];
    s.discards ??= { agendas: [], items: [] };
    s.shopRow ??= [];
    s.log ??= [];
    s.events = [];
    const d = s.decks as Record<string, unknown>;
    for (const k of ['wild', 'town', 'crypt', 'items', 'agendas', 'perks', 'sigils']) if (!isArr(d[k])) d[k] = [];
    return s as unknown as GameState;
  } catch {
    return null;
  }
}
