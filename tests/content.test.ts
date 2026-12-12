// Content integrity: for every campaign, every id that effects, requirements, quests, layout, spawns, wanderer gear and
// agenda omens mention must resolve through contentFor(). Also checks deck rules (an always-available option on every
// card, reachable quest steps, unique layout hexes, one start tile, 8 wanderers, the 5 generic enemy kinds).
import { describe, expect, it } from 'vitest';
import type { Effect, EncounterCard, Requirement } from '../src/core/types';
import { SIGILS } from '../src/core/types';
import { CAMPAIGNS, contentFor, PERKS, TRAITS, WANDERERS } from '../src/data';
import { ITEMS } from '../src/data/items';
import { AGENDAS } from '../src/data/agendas';
import { SHARED_ENCOUNTERS } from '../src/data/encounters';
import { buildSpaceGraph, posKey, spaceCount, spaceFeatures, spawnSpace } from '../src/core/spaces';

const GENERIC_ENEMIES = ['beast', 'raider', 'horror', 'faction0', 'faction1'];

function flatEffects(list: Effect[] | undefined, out: Effect[] = []): Effect[] {
  for (const e of list ?? []) {
    out.push(e);
    if (e.k === 'everyone') flatEffects(e.effects, out);
  }
  return out;
}

function dupes(ids: string[]): string[] {
  const seen = new Set<string>();
  return ids.filter((id) => (seen.has(id) ? true : (seen.add(id), false)));
}

describe('shared content', () => {
  it('has exactly 8 wanderers covering every sigil, with valid traits and gear', () => {
    expect(WANDERERS).toHaveLength(8);
    const traits = new Set(TRAITS.map((t) => t.id));
    const items = new Map(ITEMS.map((i) => [i.id, i]));
    for (const w of WANDERERS) {
      expect(traits.has(w.trait), `${w.id} trait ${w.trait}`).toBe(true);
      expect(w.gear.length).toBeGreaterThanOrEqual(1);
      expect(w.gear.length).toBeLessThanOrEqual(3);
      for (const g of w.gear) expect(items.has(g), `${w.id} gear ${g}`).toBe(true);
    }
    for (const s of SIGILS) expect(WANDERERS.some((w) => w.sigil === s), `starting sigil ${s}`).toBe(true);
  });

  it('has no duplicate ids in shared lists', () => {
    for (const list of [ITEMS, AGENDAS, PERKS, TRAITS, WANDERERS, SHARED_ENCOUNTERS] as { id: string }[][]) {
      expect(dupes(list.map((x) => x.id))).toEqual([]);
    }
  });

  it('has two perks per sigil', () => {
    for (const s of SIGILS) expect(PERKS.filter((p) => p.sigil === s)).toHaveLength(2);
  });

  it('agenda deck covers every rule kind and only omens generic enemies', () => {
    const kinds = new Set(AGENDAS.map((a) => a.rule.k));
    for (const k of ['flat', 'faction', 'mapRevealed', 'allSigils', 'sigils', 'glimmer', 'quests', 'kills', 'items']) expect(kinds.has(k as never), k).toBe(true);
    for (const a of AGENDAS) {
      expect(a.omen.length).toBeGreaterThanOrEqual(1);
      for (const o of a.omen) expect(GENERIC_ENEMIES, `${a.id} omen ${o}`).toContain(o);
    }
  });

  it('has at least 5 keep:true town cards that open the shop', () => {
    const shops = SHARED_ENCOUNTERS.filter((c) => c.deck === 'town' && c.keep && c.options.some((o) => !o.req && o.effects.some((e) => e.k === 'shop')));
    expect(shops.length).toBeGreaterThanOrEqual(5);
  });

  it('starter gear costs 0 and shop items cost 2–12', () => {
    for (const i of ITEMS) {
      if (i.tags?.includes('starter')) expect(i.cost, i.id).toBe(0);
      else {
        expect(i.cost, i.id).toBeGreaterThanOrEqual(2);
        expect(i.cost, i.id).toBeLessThanOrEqual(12);
      }
    }
  });
});

describe.each(CAMPAIGNS.map((c) => [c.id, c] as const))('campaign %s', (id, campaign) => {
  const content = contentFor(id);
  const tagSet = new Set(campaign.tiles.flatMap((t) => t.tags));
  const problems: string[] = [];
  const need = (ok: boolean, msg: string) => { if (!ok) problems.push(msg); };

  const checkEffects = (where: string, list: Effect[] | undefined) => {
    for (const e of flatEffects(list)) {
      switch (e.k) {
        case 'item': need(!!content.items[e.id], `${where}: item ${e.id}`); break;
        case 'trait': need(!!content.traits[e.id], `${where}: trait ${e.id}`); break;
        case 'startQuest': case 'questDone': case 'questFail': need(!!content.quests[e.id], `${where}: quest ${e.id}`); break;
        case 'questStep': {
          const q = content.quests[e.id];
          need(!!q, `${where}: quest ${e.id}`);
          if (q) need(e.step >= 0 && e.step < q.steps.length, `${where}: quest ${e.id} step ${e.step} out of range`);
          break;
        }
        case 'card': need(!!content.encounters[e.id], `${where}: card ${e.id}`); break;
        case 'spawn':
          need(!!content.enemies[e.enemy], `${where}: enemy ${e.enemy}`);
          if (e.where === 'tag') need(!!e.tag && tagSet.has(e.tag), `${where}: spawn tag ${e.tag}`);
          break;
        case 'reveal': case 'teleport': need(tagSet.has(e.tag), `${where}: tag ${e.tag}`); break;
        default: break;
      }
    }
  };
  const checkReq = (where: string, r: Requirement | undefined) => {
    if (!r) return;
    if (r.item) need(!!content.items[r.item], `${where}: req item ${r.item}`);
    if (r.trait) need(!!content.traits[r.trait], `${where}: req trait ${r.trait}`);
  };

  it('every referenced id resolves', () => {
    problems.length = 0;
    const encounters = Object.values(content.encounters) as EncounterCard[];
    for (const card of encounters) {
      card.options.forEach((o, i) => {
        const w = `${card.id}#${i}`;
        checkReq(w, o.req);
        checkEffects(w, o.effects);
        checkEffects(w + ' fail', o.fail);
      });
    }
    for (const q of campaign.quests) {
      q.steps.forEach((step, i) => step.forEach((obj) => {
        const w = `${q.id} step ${i}`;
        if (obj.at) need(tagSet.has(obj.at), `${w}: at tag ${obj.at}`);
        if (obj.card) need(!!content.encounters[obj.card], `${w}: card ${obj.card}`);
        if (obj.onKill) need(!!content.enemies[obj.onKill], `${w}: onKill ${obj.onKill}`);
        checkEffects(w, obj.effects);
      }));
    }
    for (const pe of campaign.powerEvents) checkEffects(`power ${pe.side}:${pe.at}`, pe.effects);
    for (const i of Object.values(content.items)) checkEffects(`item ${i.id}`, i.use);
    for (const p of Object.values(content.perks)) if (Array.isArray(p.effect)) checkEffects(`perk ${p.id}`, p.effect);
    for (const l of campaign.layout) need(!!content.tiles[l.tile], `layout tile ${l.tile}`);
    for (const t of campaign.tiles) for (const s of t.spawns ?? []) need(!!content.enemies[s], `tile ${t.id} spawns ${s}`);
    for (const w of Object.values(content.wanderers)) for (const g of w.gear) need(!!content.items[g], `wanderer ${w.id} gear ${g}`);
    for (const a of Object.values(content.agendas)) for (const o of a.omen) need(!!content.enemies[o], `agenda ${a.id} omen ${o}`);
    for (const s of campaign.startQuests) need(!!content.quests[s], `startQuest ${s}`);
    expect(problems).toEqual([]);
  });

  it('has no id collisions with shared content', () => {
    expect(dupes([...ITEMS, ...campaign.items].map((x) => x.id))).toEqual([]);
    expect(dupes([...SHARED_ENCOUNTERS, ...campaign.encounters].map((x) => x.id))).toEqual([]);
    expect(dupes(campaign.tiles.map((x) => x.id))).toEqual([]);
    expect(dupes(campaign.enemies.map((x) => x.id))).toEqual([]);
    expect(dupes(campaign.quests.map((x) => x.id))).toEqual([]);
  });

  it('defines the 5 generic enemy kinds with the right sides', () => {
    for (const g of GENERIC_ENEMIES) expect(content.enemies[g], g).toBeTruthy();
    expect(content.enemies.faction0?.side).toBe(0);
    expect(content.enemies.faction1?.side).toBe(1);
  });

  it('every encounter has 2–4 options and one that is always available', () => {
    for (const card of Object.values(content.encounters)) {
      expect(card.options.length, card.id).toBeGreaterThanOrEqual(2);
      expect(card.options.length, card.id).toBeLessThanOrEqual(4);
      expect(card.options.some((o) => !o.req), `${card.id} needs an option with no requirement`).toBe(true);
    }
  });

  it('has a sound layout: unique hexes, every tile placed once, exactly one faceUp start', () => {
    const keys = campaign.layout.map((l) => `${l.hex.q},${l.hex.r}`);
    expect(dupes(keys)).toEqual([]);
    expect(dupes(campaign.layout.map((l) => l.tile))).toEqual([]);
    const starts = campaign.layout.filter((l) => content.tiles[l.tile]?.tags.includes('start'));
    expect(starts).toHaveLength(1);
    expect(starts[0]!.faceUp).toBe(true);
    expect(starts[0]!.hex).toEqual({ q: 0, r: 0 });
    for (const l of campaign.layout) {
      const d = (Math.abs(l.hex.q) + Math.abs(l.hex.r) + Math.abs(l.hex.q + l.hex.r)) / 2;
      expect(d, `${l.tile} within radius 3`).toBeLessThanOrEqual(3);
    }
  });

  it('every tile has 3–6 spaces and room for its icons; towns have 4+, the start tile 5', () => {
    for (const t of campaign.tiles) {
      const n = spaceCount(t);
      expect(n, t.id).toBeGreaterThanOrEqual(3);
      expect(n, t.id).toBeLessThanOrEqual(6);
      expect(t.icons.length, `${t.id} icons`).toBeLessThanOrEqual(n);
      if (t.icons.includes('town')) expect(n, `${t.id} is a town`).toBeGreaterThanOrEqual(4);
      if (t.tags.includes('start')) expect(n, 'start tile').toBe(5);
    }
  });

  it('every space holds something (encounter, city, shop or lair); towns have a city and a shop; lairs match spawns', () => {
    for (const t of campaign.tiles) {
      const fs = spaceFeatures(t);
      expect(fs, t.id).toHaveLength(spaceCount(t));
      fs.forEach((f, s) => expect(!!(f.icon || f.shop || f.lair), `${t.id} space ${s} is empty`).toBe(true));
      for (const icon of t.icons) expect(fs.some((f) => f.icon === icon), `${t.id} has its ${icon}`).toBe(true);
      if (t.icons.includes('town')) expect(fs.some((f) => f.shop), `${t.id} has a shop`).toBe(true);
      (t.spawns ?? []).forEach((kind, i) => {
        const s = spawnSpace(t, i);
        expect(s, `${t.id} lair ${i}`).toBeLessThan(fs.length);
        expect(fs.some((f) => f.lair === kind), `${t.id} lair for ${kind}`).toBe(true);
      });
      if (t.tags.includes('start')) expect(fs.every((f) => f.ground === 'normal'), 'start tile ground').toBe(true);
    }
  });

  it('every space on the board can reach every other along the space graph', () => {
    const content = contentFor(id);
    const tiles = campaign.layout.map((l) => ({ hex: l.hex, tile: l.tile, faceUp: true }));
    const graph = buildSpaceGraph(tiles, content.tiles);
    const first = [...graph.keys()][0]!;
    const seen = new Set([first]);
    const queue = [first];
    for (let i = 0; i < queue.length; i++) {
      for (const n of graph.get(queue[i]!) ?? []) {
        const k = posKey(n);
        if (!seen.has(k)) {
          seen.add(k);
          queue.push(k);
        }
      }
    }
    expect(seen.size).toBe(graph.size);
  });

  it('every enemy answers to one of the 5 omen classes (so omens can activate it)', () => {
    for (const e of campaign.enemies) expect(GENERIC_ENEMIES, e.id).toContain(e.omenClass ?? e.id);
    for (const g of GENERIC_ENEMIES) expect(content.enemies[g]?.omenClass ?? g, g).toBe(g);
  });

  it('faction power events never flip tiles (only a player choice does)', () => {
    const effs = (list: { k: string; effects?: unknown[] }[]): string[] => list.flatMap((e) => [e.k, ...(e.effects ? effs(e.effects as never) : [])]);
    for (const ev of campaign.powerEvents) expect(effs(ev.effects as never), ev.title).not.toContain('reveal');
    for (const ev of campaign.powerEvents) expect(effs(ev.effects as never), ev.title).not.toContain('teleport');
  });

  it('enemy abilities are known (blitz, armored, wild, ranged, loot, flee, swift)', () => {
    for (const e of campaign.enemies) for (const a of e.abilities) expect(['blitz', 'armored', 'wild', 'ranged', 'loot', 'flee', 'swift'], e.id).toContain(a);
  });

  it('every quest step can be completed and every quest can be started', () => {
    const placedTags = new Set(campaign.layout.flatMap((l) => content.tiles[l.tile]?.tags ?? []));
    const started = new Set(campaign.startQuests);
    for (const card of Object.values(content.encounters)) {
      for (const o of card.options) for (const e of flatEffects([...o.effects, ...(o.fail ?? [])])) if (e.k === 'startQuest') started.add(e.id);
    }
    for (const pe of campaign.powerEvents) for (const e of flatEffects(pe.effects)) if (e.k === 'startQuest') started.add(e.id);
    expect(campaign.quests.filter((q) => q.main)).toHaveLength(1);
    for (const q of campaign.quests) {
      expect(started.has(q.id), `${q.id} is never started`).toBe(true);
      q.steps.forEach((step, i) => {
        const ok = step.some((obj) => {
          if (obj.onKill || obj.onFlag) return true;
          if (!obj.at || !obj.card || !placedTags.has(obj.at)) return false;
          const card = content.encounters[obj.card];
          return !!card && card.options.some((o) => flatEffects([...o.effects, ...(o.fail ?? [])]).some((e) =>
            (e.k === 'questStep' && e.id === q.id && e.step > i) || (e.k === 'questDone' && e.id === q.id)));
        });
        expect(ok, `${q.id} step ${i} has no reachable objective that advances the quest`).toBe(true);
      });
    }
  });

  it('has power events and endings for both sides', () => {
    for (const side of [0, 1] as const) expect(campaign.powerEvents.filter((p) => p.side === side).length).toBeGreaterThanOrEqual(3);
    for (const side of [0, 1, 'none'] as const) expect(campaign.endings.some((e) => e.side === side), `ending ${side}`).toBe(true);
    expect(campaign.trackLength).toBeGreaterThan(0);
  });
});
