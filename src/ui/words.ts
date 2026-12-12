// Pure helpers that turn game data into plain words and numbers for the HUD and cards. No DOM, no engine imports
// (only types), so tests/ui.test.ts can check them directly.
import type {
  AgendaDef, AgendaRule, DieFace, Effect, EncounterOption, GameState, PlayerState, PowerEvent, Requirement, Sigil, SkillTest, Zone,
} from '../core/types';
import type { Content } from '../data';
import { starsForTest } from '../data/balance';
import { dealtTotal, totalStars } from '../core/dice';

export const SIGIL_NAMES: Record<Sigil, string> = {
  M: 'Might', A: 'Agility', G: 'Grit', I: 'Insight', C: 'Charm', K: 'Knack', S: 'Spark',
};
export const SIGIL_COLORS: Record<Sigil, string> = {
  M: '#c0392b', A: '#27ae60', G: '#a0522d', I: '#2e86c1', C: '#d4719c', K: '#d4a017', S: '#8e44ad',
};

export const sigilName = (s: Sigil): string => SIGIL_NAMES[s] ?? s;

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${Math.abs(n) === 1 ? one : many}`;
}

/** "Might or Agility" */
export function orList(words: string[]): string {
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`;
}

type Names = Partial<Pick<Content, 'items' | 'quests' | 'enemies' | 'traits'>> & { campaign?: Pick<Content['campaign'], 'factions'> };

const itemName = (c: Names | undefined, id: string): string => c?.items?.[id]?.name ?? id.replace(/[-_]/g, ' ');
const questName = (c: Names | undefined, id: string): string => c?.quests?.[id]?.title ?? id.replace(/[-_]/g, ' ');
const factionName = (c: Names | undefined, side: 0 | 1): string => c?.campaign?.factions?.[side]?.short ?? c?.campaign?.factions?.[side]?.name ?? (side === 0 ? 'the first faction' : 'the second faction');

/** One effect in plain words, or null for bookkeeping effects a player needn't see (flags, quest steps, chained cards). */
export function effectText(e: Effect, c?: Names): string | null {
  switch (e.k) {
    case 'glimmer': return e.n >= 0 ? `+${e.n} glimmer` : `pay ${-e.n} glimmer`;
    case 'xp': return `+${e.n} XP`;
    case 'heal': return `heal ${e.n}`;
    case 'damage': return `take ${e.n} damage`;
    case 'wild': return `take ${e.n} Wildmagic`;
    case 'cleanse': return `cleanse ${e.n} Wildmagic`;
    case 'item': return `gain ${itemName(c, e.id)}`;
    case 'itemDraw': return e.slot ? `draw ${/^[aeiou]/.test(e.slot) ? 'an' : 'a'} ${e.slot}` : 'draw an item';
    case 'loseItem': return 'lose an item';
    case 'agenda': return e.n === 1 ? 'draw an agenda card' : `draw ${e.n} agenda cards`;
    case 'power': return `${factionName(c, e.side)} ${e.n >= 0 ? '+' : '−'}${Math.abs(e.n)} power`;
    case 'sigil': return 'gain a sigil';
    case 'perk': return 'gain a perk';
    case 'trait': return `gain the ${c?.traits?.[e.id]?.name ?? e.id} trait`;
    case 'startQuest': return `start the quest “${questName(c, e.id)}”`;
    case 'questDone': return `complete “${questName(c, e.id)}”`;
    case 'questFail': return `fail “${questName(c, e.id)}”`;
    case 'spawn': return `${c?.enemies?.[e.enemy]?.name ?? 'an enemy'} appears`;
    case 'reveal': return 'reveal hidden places';
    case 'teleport': return `travel to ${e.tag.replace(/[-_]/g, ' ')}`;
    case 'shop': return 'open the shop';
    case 'movement': return `+${e.n} movement now (this turn)`;
    case 'stride': return `this turn, each move action gives ${e.n} movement`;
    case 'endTurn': return 'ends your turn';
    case 'everyone': {
      const inner = effectsText(e.effects, c);
      return inner ? `everyone: ${inner}` : null;
    }
    case 'questStep':
    case 'card':
    case 'flag':
    case 'unflag':
      return null;
  }
  return null;
}

/** "+3 glimmer, take 2 Wildmagic" */
export function effectsText(list: Effect[] | undefined, c?: Names): string {
  return (list ?? []).map((e) => effectText(e, c)).filter((s): s is string => !!s).join(', ');
}

/** What a requirement asks for, in words ("Needs Might and 5 glimmer"). Story flags are not described. */
export function reqText(req: Requirement | undefined, c?: Names): string {
  if (!req) return '';
  const parts: string[] = [];
  if (req.sigil) parts.push(sigilName(req.sigil));
  if (req.item) parts.push(itemName(c, req.item));
  if (req.glimmer) parts.push(`${req.glimmer} glimmer`);
  if (req.trait) parts.push(`the ${c?.traits?.[req.trait]?.name ?? req.trait} trait`);
  if (req.aligned !== undefined) parts.push(`loyalty to ${factionName(c, req.aligned)}`);
  if (!parts.length) return '';
  return `Needs ${parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`}`;
}

export function testText(t: SkillTest | undefined): string {
  if (!t) return '';
  return `Test ${orList(t.sigils.map(sigilName))}: ${plural(starsForTest(t.diff), 'star')} needed`;
}

export function hasItem(p: PlayerState, id: string): boolean {
  return p.inventory.includes(id) || p.equipped.weapon === id || p.equipped.apparel === id || p.equipped.familiar === id;
}

export function alignedSide(p: PlayerState, agendas: Record<string, AgendaDef> | undefined): 0 | 1 | null {
  if (!p.revealed) return null;
  const r = agendas?.[p.revealed]?.rule;
  return r && r.k === 'faction' ? r.side : null;
}

export function meetsReq(req: Requirement | undefined, p: PlayerState, g: Pick<GameState, 'flags'>, agendas?: Record<string, AgendaDef>): boolean {
  if (!req) return true;
  if (req.sigil && !p.sigils.includes(req.sigil)) return false;
  if (req.item && !hasItem(p, req.item)) return false;
  if (req.flag && !g.flags.includes(req.flag)) return false;
  if (req.notFlag && g.flags.includes(req.notFlag)) return false;
  if (req.glimmer !== undefined && p.glimmer < req.glimmer) return false;
  if (req.trait && !p.traits.includes(req.trait)) return false;
  if (req.aligned !== undefined && alignedSide(p, agendas) !== req.aligned) return false;
  return true;
}

export interface OptionView {
  index: number;
  label: string;
  hidden: boolean; // story-gated (flags): not shown at all
  enabled: boolean;
  need: string; // requirement words when disabled
  test: string;
  effects: string;
}

/** How each encounter option should look: hidden when story flags don't allow it, disabled (with the need) otherwise. */
export function optionViews(opts: EncounterOption[], p: PlayerState, g: Pick<GameState, 'flags'>, c?: Names & { agendas?: Record<string, AgendaDef> }): OptionView[] {
  const met = opts.map((o) => meetsReq(o.req, p, g, c?.agendas));
  const forced = opts.findIndex((o, i) => o.forced && met[i]);
  return opts.map((o, i) => {
    const flagGated = !!o.req && ((o.req.flag !== undefined && !g.flags.includes(o.req.flag)) || (o.req.notFlag !== undefined && g.flags.includes(o.req.notFlag)));
    return {
      index: i,
      label: o.label,
      hidden: flagGated,
      enabled: met[i]! && (forced < 0 || forced === i),
      need: met[i] ? (forced >= 0 && forced !== i ? 'You must take the other path' : '') : reqText(o.req, c),
      test: testText(o.test),
      effects: effectsText(o.effects, c),
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Health, XP, dice

export type Seg = 'ok' | 'dmg' | 'wild';

/** maxHp segments: damage fills red from the left, Wildmagic violet from the right; they never overlap. */
export function healthSegments(maxHp: number, damage: number, wild: number): Seg[] {
  const n = Math.max(0, Math.floor(maxHp));
  const d = Math.min(n, Math.max(0, Math.floor(damage)));
  const w = Math.min(n - d, Math.max(0, Math.floor(wild)));
  const out: Seg[] = [];
  for (let i = 0; i < n; i++) out.push(i < d ? 'dmg' : i >= n - w ? 'wild' : 'ok');
  return out;
}

export function hpLeft(p: Pick<PlayerState, 'maxHp' | 'damage' | 'wild'>): number {
  return Math.max(0, p.maxHp - p.damage - p.wild);
}

/** XP pips: how many of `need` are lit (xp beyond need shows full). */
export function xpPips(xp: number, need: number): boolean[] {
  const n = Math.max(1, Math.floor(need));
  const lit = Math.max(0, Math.min(n, Math.floor(xp)));
  return Array.from({ length: n }, (_, i) => i < lit);
}

export interface RollCount { got: number; wounds: number }

/**
 * Stars for the roll panel (the engine's rules, src/core/dice.ts): `got` is a test's stars or the stars dealt to the
 * enemy; `wounds` is every star showing in a fight (each hurts you for the enemy's level, less armor).
 */
export function countRoll(dice: number[], faces: DieFace[], purpose: 'test' | 'fight', weak: Zone[] = [], bonus: Zone[] = []): RollCount {
  if (purpose === 'test') return { got: totalStars(faces, dice), wounds: 0 };
  return { got: dealtTotal(faces, dice, weak, bonus), wounds: totalStars(faces, dice) };
}

// ---------------------------------------------------------------------------------------------------------------
// Agendas, factions, quests

export function agendaRuleText(rule: AgendaRule, points: number, c?: Names): string {
  switch (rule.k) {
    case 'flat': return `${plural(points, 'point')}`;
    case 'faction': return `${points} + how far ${factionName(c, rule.side)} leads`;
    case 'mapRevealed': return `${plural(points, 'point')} if ${rule.pct}% of the map is uncovered`;
    case 'allSigils': return `${plural(points, 'point')} if you hold all seven sigils`;
    case 'sigils': return `${plural(points, 'point')} with ${rule.n}+ sigils`;
    case 'glimmer': return `${plural(points, 'point')} with ${rule.n}+ glimmer`;
    case 'quests': return `${plural(points, 'point')} for ${plural(rule.n, 'quest')} done`;
    case 'kills': return `${plural(points, 'point')} for ${plural(rule.n, 'enemy', 'enemies')} defeated`;
    case 'items': return `${plural(points, 'point')} carrying ${rule.n}+ items`;
  }
}

export function itemCount(p: PlayerState): number {
  return p.inventory.length + [p.equipped.weapon, p.equipped.apparel, p.equipped.familiar].filter(Boolean).length;
}

/** What this agenda would score right now (display estimate; influence() in the engine is the real total). */
export function agendaPointsNow(a: AgendaDef, p: PlayerState, g: Pick<GameState, 'power' | 'tiles'>): number {
  const r = a.rule;
  switch (r.k) {
    case 'flat': return a.points;
    case 'faction': {
      const lead = g.power[r.side] - g.power[r.side === 0 ? 1 : 0];
      return lead > 0 ? a.points + lead : lead === 0 ? a.points : 0;
    }
    case 'mapRevealed': {
      const up = g.tiles.filter((t) => t.faceUp).length;
      return g.tiles.length && (up / g.tiles.length) * 100 >= r.pct ? a.points : 0;
    }
    case 'allSigils': return new Set(p.sigils).size >= 7 ? a.points : 0;
    case 'sigils': return new Set(p.sigils).size >= r.n ? a.points : 0;
    case 'glimmer': return p.glimmer >= r.n ? a.points : 0;
    case 'quests': return p.questsDone >= r.n ? a.points : 0;
    case 'kills': return p.kills >= r.n ? a.points : 0;
    case 'items': return itemCount(p) >= r.n ? a.points : 0;
  }
}

/** The next power event each faction is heading for (null if none left). */
export function nextPowerEvents(events: PowerEvent[], power: [number, number], fired: string[]): [PowerEvent | null, PowerEvent | null] {
  const pick = (side: 0 | 1): PowerEvent | null =>
    events
      .filter((e) => e.side === side && !fired.includes(`${e.side}:${e.at}`) && e.at > power[side])
      .sort((a, b) => a.at - b.at)[0] ?? null;
  return [pick(0), pick(1)];
}

/** Which ending to read: the faction ahead on the power track, or 'none' on a tie. */
export function endingSide(power: [number, number]): 0 | 1 | 'none' {
  return power[0] > power[1] ? 0 : power[1] > power[0] ? 1 : 'none';
}

/** "3 of 5 steps" style counter for the faction track marker, as a 0..1 fraction. */
export function trackFrac(v: number, len: number): number {
  return len > 0 ? Math.max(0, Math.min(1, v / len)) : 0;
}

export const titleCase = (s: string): string => s.replace(/(^|\s)\S/g, (m) => m.toUpperCase());
