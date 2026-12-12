// Pure UI helpers: effect and requirement wording, option gating, health bar segments, XP pips, roll counts,
// agenda estimates, power events and profile migration. (No DOM: vitest runs in node here.)
import { describe, expect, it } from 'vitest';
import type { AgendaDef, DieFace, EncounterOption, GameState, PlayerState, PowerEvent } from '../src/core/types';
import {
  agendaPointsNow, countRoll, effectsText, effectText, endingSide, healthSegments, meetsReq, nextPowerEvents, optionViews, orList, reqText,
  testText, trackFrac, xpPips,
} from '../src/ui/words';
import { migrateProfile, randomLook, SKINS } from '../src/ui/profile';
import { whereNote } from '../src/ui/hud';
import { bodyMarkup, fightDieView, partsText } from '../src/ui/body';
import { DIE_FACES } from '../src/data/balance';

const names = {
  items: { lantern: { name: 'Moth Lantern' } },
  quests: { q1: { title: 'The Salt Road' } },
  enemies: { ghoul: { name: 'Ash Ghoul' } },
  traits: { brave: { name: 'Brave' } },
  campaign: { factions: [{ name: 'Alembic Guild', short: 'Guild' }, { name: 'Ashen Wardens', short: 'Wardens' }] },
} as never;

function player(p: Partial<PlayerState> = {}): PlayerState {
  return {
    seat: 0, name: 'Pip', wanderer: 'w', hex: { q: 0, r: 0, s: 0 }, maxHp: 16, damage: 0, wild: 0, xp: 0, sigils: ['M'], perks: [], traits: [],
    equipped: { weapon: null, apparel: null, familiar: null }, inventory: [], glimmer: 3, agendas: [], revealed: null, kills: 0, questsDone: 0,
    bot: false, defeats: 0, rested: false, agendasOwed: 0, ...p,
  };
}

describe('effect words', () => {
  it('reads like plain English', () => {
    expect(effectsText([{ k: 'glimmer', n: 3 }, { k: 'wild', n: 2 }])).toBe('+3 glimmer, take 2 Wildmagic');
    expect(effectText({ k: 'glimmer', n: -2 })).toBe('pay 2 glimmer');
    expect(effectText({ k: 'item', id: 'lantern' }, names)).toBe('gain Moth Lantern');
    expect(effectText({ k: 'itemDraw', slot: 'apparel' })).toBe('draw an apparel');
    expect(effectText({ k: 'itemDraw', slot: 'weapon' })).toBe('draw a weapon');
    expect(effectText({ k: 'power', side: 1, n: 2 }, names)).toBe('Wardens +2 power');
    expect(effectText({ k: 'startQuest', id: 'q1' }, names)).toBe('start the quest “The Salt Road”');
    expect(effectText({ k: 'spawn', enemy: 'ghoul', where: 'here' }, names)).toBe('Ash Ghoul appears');
    expect(effectText({ k: 'agenda', n: 1 })).toBe('draw an agenda card');
  });
  it('hides bookkeeping effects', () => {
    expect(effectText({ k: 'flag', id: 'x' })).toBeNull();
    expect(effectsText([{ k: 'flag', id: 'x' }, { k: 'questStep', id: 'q1', step: 1 }, { k: 'xp', n: 1 }])).toBe('+1 XP');
    expect(effectText({ k: 'everyone', effects: [{ k: 'heal', n: 2 }] })).toBe('everyone: heal 2');
    expect(effectText({ k: 'everyone', effects: [{ k: 'flag', id: 'x' }] })).toBeNull();
  });
});

describe('requirements and options', () => {
  it('words requirements', () => {
    expect(reqText({ sigil: 'M' })).toBe('Needs Might');
    expect(reqText({ sigil: 'C', glimmer: 5 })).toBe('Needs Charm and 5 glimmer');
    expect(reqText({ item: 'lantern', trait: 'brave', aligned: 0 }, names)).toBe('Needs Moth Lantern, the Brave trait and loyalty to Guild');
    expect(reqText({ flag: 'secret' })).toBe('');
    expect(testText({ sigils: ['M', 'A', 'S'], diff: 2 })).toBe('Test Might, Agility or Spark: 3 stars needed');
    expect(orList(['a'])).toBe('a');
  });
  it('checks requirements against a player', () => {
    const p = player({ sigils: ['M'], glimmer: 4, inventory: ['lantern'] });
    expect(meetsReq({ sigil: 'M', item: 'lantern', glimmer: 4 }, p, { flags: [] })).toBe(true);
    expect(meetsReq({ glimmer: 5 }, p, { flags: [] })).toBe(false);
    expect(meetsReq({ flag: 'f' }, p, { flags: ['f'] })).toBe(true);
    expect(meetsReq({ notFlag: 'f' }, p, { flags: ['f'] })).toBe(false);
    const agendas = { a1: { rule: { k: 'faction', side: 1 } } } as never;
    expect(meetsReq({ aligned: 1 }, player({ revealed: 'a1' }), { flags: [] }, agendas)).toBe(true);
    expect(meetsReq({ aligned: 0 }, player({ revealed: 'a1' }), { flags: [] }, agendas)).toBe(false);
  });
  it('hides story-gated options, disables unmet ones and honours forced', () => {
    const opts: EncounterOption[] = [
      { label: 'Fight', effects: [{ k: 'xp', n: 1 }] },
      { label: 'Bribe', req: { glimmer: 9 }, effects: [{ k: 'glimmer', n: -9 }] },
      { label: 'Secret', req: { flag: 'map' }, effects: [] },
    ];
    const v = optionViews(opts, player(), { flags: [] });
    expect(v.map((o) => o.hidden)).toEqual([false, false, true]);
    expect(v[1]!.enabled).toBe(false);
    expect(v[1]!.need).toBe('Needs 9 glimmer');
    expect(v[0]!.effects).toBe('+1 XP');
    const forced = optionViews([{ label: 'Run', effects: [] }, { label: 'Doomed', forced: true, req: { sigil: 'M' }, effects: [] }], player(), { flags: [] });
    expect(forced.map((o) => o.enabled)).toEqual([false, true]);
  });
});

describe('health bar', () => {
  it('fills damage from the left and Wildmagic from the right', () => {
    expect(healthSegments(6, 2, 1)).toEqual(['dmg', 'dmg', 'ok', 'ok', 'ok', 'wild']);
    expect(healthSegments(4, 0, 0)).toEqual(['ok', 'ok', 'ok', 'ok']);
  });
  it('never overlaps or overflows', () => {
    expect(healthSegments(5, 4, 3)).toEqual(['dmg', 'dmg', 'dmg', 'dmg', 'wild']);
    expect(healthSegments(3, 9, 9)).toEqual(['dmg', 'dmg', 'dmg']);
    expect(healthSegments(3, -1, 0)).toEqual(['ok', 'ok', 'ok']);
    expect(healthSegments(16, 3, 5).length).toBe(16);
  });
});

describe('xp, dice, track', () => {
  it('lights xp pips', () => {
    expect(xpPips(2, 4)).toEqual([true, true, false, false]);
    expect(xpPips(9, 3)).toEqual([true, true, true]);
    expect(xpPips(0, 0)).toEqual([false]);
  });
  it('counts stars: dealt to the enemy only by matching dice, against you by every star', () => {
    const faces: DieFace[] = [
      { zones: [], stars: 0 },
      { zones: ['head', 'arms'], stars: 1 },
      { zones: ['body', 'arms', 'legs'], stars: 2 },
    ];
    expect(countRoll([0, 1, 2], faces, 'test')).toEqual({ got: 3, wounds: 0 });
    expect(countRoll([0, 1, 2], faces, 'fight', ['body'])).toEqual({ got: 2, wounds: 3 });
    // a die striking two of its parts still deals its stars once
    expect(countRoll([2, 2, 0], faces, 'fight', ['body', 'legs'])).toEqual({ got: 4, wounds: 4 });
    // the owner's example: 0, 2 and 1 stars, all matching → 3 to the enemy and 3 against you
    expect(countRoll([0, 2, 1], faces, 'fight', ['arms'])).toEqual({ got: 3, wounds: 3 });
    // weapon part the enemy can take: every starred die counts
    expect(countRoll([1, 2], faces, 'fight', ['head'], ['head'])).toEqual({ got: 3, wounds: 3 });
  });
  it('finds the next power events and ending side', () => {
    const ev: PowerEvent[] = [
      { side: 0, at: 3, title: 'A', text: '', effects: [] },
      { side: 0, at: 6, title: 'B', text: '', effects: [] },
      { side: 1, at: 4, title: 'C', text: '', effects: [] },
    ];
    const [a, b] = nextPowerEvents(ev, [3, 1], ['0:3']);
    expect(a?.title).toBe('B');
    expect(b?.title).toBe('C');
    expect(nextPowerEvents(ev, [7, 5], [])).toEqual([null, null]);
    expect(endingSide([2, 5])).toBe(1);
    expect(endingSide([3, 3])).toBe('none');
    expect(trackFrac(6, 12)).toBe(0.5);
    expect(trackFrac(20, 12)).toBe(1);
  });
});

describe('agenda estimates', () => {
  const g = { power: [5, 2], tiles: [{ faceUp: true }, { faceUp: true }, { faceUp: false }, { faceUp: true }] } as unknown as GameState;
  const a = (rule: AgendaDef['rule'], points = 2): AgendaDef => ({ id: 'x', title: 'x', text: '', points, rule, omen: [] });
  it('scores each rule kind', () => {
    expect(agendaPointsNow(a({ k: 'flat' }), player(), g)).toBe(2);
    expect(agendaPointsNow(a({ k: 'faction', side: 0 }), player(), g)).toBe(5);
    expect(agendaPointsNow(a({ k: 'faction', side: 1 }), player(), g)).toBe(0);
    expect(agendaPointsNow(a({ k: 'mapRevealed', pct: 75 }), player(), g)).toBe(2);
    expect(agendaPointsNow(a({ k: 'mapRevealed', pct: 80 }), player(), g)).toBe(0);
    expect(agendaPointsNow(a({ k: 'glimmer', n: 3 }), player({ glimmer: 3 }), g)).toBe(2);
    expect(agendaPointsNow(a({ k: 'items', n: 2 }), player({ inventory: ['a'], equipped: { weapon: 'b', apparel: null, familiar: null } }), g)).toBe(2);
    expect(agendaPointsNow(a({ k: 'allSigils' }), player(), g)).toBe(0);
  });
});

describe('profile', () => {
  it('keeps a face photo and a dice colour; drops anything that is not a small JPEG', () => {
    const face = 'data:image/jpeg;base64,' + 'A'.repeat(4000);
    const p = migrateProfile({ look: { name: 'Mira', species: 'orc', face, diceColor: 0x3a6fb0 } });
    expect(p.look.face).toBe(face);
    expect(p.look.diceColor).toBe(0x3a6fb0);
    expect(migrateProfile({ look: { name: 'Mira', face: 'javascript:alert(1)' } }).look.face).toBeUndefined();
    expect(migrateProfile({ look: { name: 'Mira', face: 'data:image/jpeg;base64,' + 'A'.repeat(60_000) } }).look.face).toBeUndefined();
    expect(migrateProfile({ look: { name: 'Mira' } }).look.diceColor).toBe(0xf4e8cc);
  });

  it('migrates garbage and old shapes without throwing or wiping', () => {
    const fresh = migrateProfile(null);
    expect(fresh.v).toBe(1);
    expect(fresh.created).toBe(false);
    const kept = migrateProfile({ look: { name: 'Mira', species: 'orc', skin: 123 }, totals: { runs: 4, wins: 1 }, settings: { master: 7, textSize: 'huge' } });
    expect(kept.look.name).toBe('Mira');
    expect(kept.look.species).toBe('orc');
    expect(kept.created).toBe(true);
    expect(kept.totals).toEqual({ runs: 4, wins: 1 });
    expect(kept.settings.master).toBe(1);
    expect(kept.settings.textSize).toBe('normal');
    expect(migrateProfile('nope').look.species).toBeTruthy();
    // throwing dice by hand is on unless the player turned it off
    expect(migrateProfile(null).settings.handThrow).toBe(true);
    expect(migrateProfile({ settings: { handThrow: false } }).settings.handThrow).toBe(false);
    expect(migrateProfile({ settings: { handThrow: 'yes' } }).settings.handThrow).toBe(true);
  });
  it('random looks use the species skin palette', () => {
    let s = 1;
    const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 20; i++) {
      const l = randomLook(r);
      expect(SKINS[l.species]).toContain(l.skin);
    }
  });
});

describe('quest objective place notes', () => {
  const c = {
    tiles: {
      ash: { name: 'Ashford', tags: ['ashford'] },
      lib: { name: 'The Drowned Library', tags: ['drowned-library'] },
      w1: { name: 'Old Well', tags: ['well'] },
      w2: { name: 'Salt Well', tags: ['well'] },
    },
  } as never;
  const g = (up: string[]): GameState => ({ tiles: ['ash', 'lib', 'w1', 'w2'].map((tile) => ({ tile, faceUp: up.includes(tile) })) }) as never;
  it('never names a place the objective already names', () => {
    expect(whereNote('Attend the trial in Ashford', g([]), c, 'ashford')).toBe('not found yet');
    expect(whereNote('Attend the trial in Ashford', g(['ash']), c, 'ashford')).toBe('');
    expect(whereNote('Search the Drowned Library', g(['lib']), c, 'drowned-library')).toBe('');
  });
  it('says where to go when the text does not', () => {
    expect(whereNote('Draw clean water', g(['w2']), c, 'well')).toBe('at Salt Well');
    expect(whereNote('Draw clean water', g([]), c, 'well')).toBe('somewhere unexplored');
  });
});

describe('profile tips and panels', () => {
  it('new players get tips; old profiles with games played skip them; fold state survives', () => {
    expect(migrateProfile(null).tipsDone).toBe(false);
    expect(migrateProfile({ look: { name: 'A' }, totals: { runs: 3, wins: 0 } }).tipsDone).toBe(true);
    const p = migrateProfile({ tipsDone: false, fold: { quests: true, log: 'x' }, totals: { runs: 3 } });
    expect(p.tipsDone).toBe(false);
    expect(p.fold).toEqual({ quests: true, log: false, track: false });
    expect(migrateProfile({ settings: { pushToTalk: 'Escape' } }).settings.pushToTalk).toBeNull();
    expect(migrateProfile({ look: 'bad', settings: 5, totals: 'x' }).created).toBe(false);
  });
});

describe('body-part hit markers', () => {
  it('names parts in order', () => {
    expect(partsText(['legs', 'head'])).toBe('head and legs');
    expect(partsText(['arms', 'body', 'head'])).toBe('head, body and arms');
    expect(partsText(['body'])).toBe('body');
  });
  it('draws lit parts filled and the rest as faint outline', () => {
    const svg = bodyMarkup({ head: 'lit', legs: 'match' }, { size: 30, label: 'You can hit its head' });
    expect(svg).toContain('class="part head lit"');
    expect(svg).toContain('class="part legs match"');
    expect(svg).toContain('class="part body off"');
    expect(svg.match(/class="part arms off"/g)).toHaveLength(2); // two arms
    expect(svg).toContain('aria-label="You can hit its head"');
  });
  it('a die hits when a struck part is one the enemy can take, or via the weapon', () => {
    const face: DieFace = { zones: ['head', 'body'], stars: 1 };
    expect(fightDieView(face, ['body'], []).good).toBe(true);
    expect(fightDieView(face, ['body'], []).parts).toEqual({ head: 'lit', body: 'match' });
    const miss = fightDieView(face, ['legs'], []);
    expect(miss.good).toBe(false);
    expect(miss.label).toContain('Miss');
    const weapon = fightDieView(face, ['legs'], ['legs']);
    expect(weapon.good && weapon.viaWeapon).toBe(true);
    expect(weapon.label).toContain('weapon');
  });
  it('the die: 2 blank, 3 one-star with different parts, 1 two-star striking all but the head', () => {
    expect(DIE_FACES).toHaveLength(6);
    expect(DIE_FACES.filter((f) => f.stars === 0 && f.zones.length === 0)).toHaveLength(2);
    const ones = DIE_FACES.filter((f) => f.stars === 1);
    expect(ones).toHaveLength(3);
    expect(new Set(ones.map((f) => [...f.zones].sort().join())).size).toBe(3);
    expect(DIE_FACES.filter((f) => f.stars === 2).map((f) => [...f.zones].sort())).toEqual([['arms', 'body', 'legs']]);
    for (const z of ['head', 'body', 'arms', 'legs'] as const) expect(DIE_FACES.filter((f) => f.zones.includes(z)).length).toBeGreaterThan(0);
  });
  it('a blank die does nothing in a fight', () => {
    const v = fightDieView({ zones: [], stars: 0 }, ['head'], ['head']);
    expect(v.good).toBe(false);
    expect(v.dealt).toBe(0);
  });
});
