import { describe, expect, it } from 'vitest';
import { apply, buyPrice, encounterLevel, enemyLevel, newGame, sellPrice, spaceGraph } from '../src/core/engine';
import { MAX_HP, STARTER_SELL } from '../src/data/balance';
import { TRAITS, WANDERERS, contentFor } from '../src/data';
import { traitRuleText, wandererDetail } from '../src/ui/details';

// Every trait has an always-on rule, and the rules do what the hover card says.
const solo = (wanderer: string) => newGame({ seed: 5, campaign: 'alembic', mode: 'solo', players: [{ name: 'T', wanderer }] });

describe('trait rules', () => {
  it('every trait has a rule with words for it', () => {
    for (const t of TRAITS) expect(traitRuleText(t.rule, contentFor('alembic')), t.id).toBeTruthy();
  });

  it('Stubbornly Alive starts with more health', () => {
    expect(solo('grukka').players[0]!.maxHp).toBe(MAX_HP + 3);
    expect(solo('pell').players[0]!.maxHp).toBe(MAX_HP);
  });

  it('Silver Tongue pays less at the market, Tinker sells for full price', () => {
    const c = contentFor('alembic');
    const item = Object.values(c.items).find((i) => i.cost >= 5)!;
    const g = newGame({ seed: 5, campaign: 'alembic', mode: 'rivals', players: [{ name: 'A', wanderer: 'pell' }, { name: 'B', wanderer: 'hinge' }, { name: 'C', wanderer: 'nib' }] });
    expect(buyPrice(g, 0, item.id)).toBe(item.cost - 1);
    expect(buyPrice(g, 2, item.id)).toBe(item.cost);
    expect(sellPrice(g, 1, item.id)).toBe(item.cost);
    expect(sellPrice(g, 2, item.id)).toBe(item.cost - 1);
    // starting gear is worth a couple of glimmer to anyone
    const starter = Object.values(c.items).find((i) => i.tags?.includes('starter'))!;
    expect(sellPrice(g, 1, starter.id)).toBe(STARTER_SELL);
    expect(sellPrice(g, 2, starter.id)).toBe(STARTER_SELL);
  });

  it('Glimmer-nose finds glimmer when revealing a tile', () => {
    for (const [w, extra] of [['nib', 1], ['pell', 0]] as const) {
      const g = solo(w);
      const start = g.players[0]!.glimmer;
      // stand on a start-tile space that touches a hidden tile, then flip that one
      const graph = spaceGraph(g);
      let hidden: { q: number; r: number } | undefined;
      for (const [k, ns] of graph) {
        const [q, r] = k.split(',').map(Number);
        if (q !== 0 || r !== 0) continue;
        const n = ns.find((x) => !g.tiles.find((t) => t.hex.q === x.q && t.hex.r === x.r)?.faceUp);
        if (n) { g.players[0]!.hex = { q: 0, r: 0, s: Number(k.split(',')[2]) }; hidden = { q: n.q, r: n.r }; break; }
      }
      expect(hidden).toBeTruthy();
      const r = apply(g, 0, { a: 'explore', hex: hidden! });
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.state.players[0]!.glimmer).toBe(start + extra);
    }
  });

  it('the hover card names the rule for every wanderer', () => {
    // jsdom-free check: the words exist (the DOM card is checked in tests/e2e/details.spec.ts)
    for (const w of WANDERERS) expect(traitRuleText(TRAITS.find((t) => t.id === w.trait)?.rule)).toBeTruthy();
    expect(typeof wandererDetail).toBe('function');
  });
});

describe('encounter levels on the real maps', () => {
  it('every campaign runs from level 1 at the start to level 4 on the border', () => {
    for (const campaign of ['alembic', 'verdant', 'hollow']) {
      const g = newGame({ seed: 3, campaign, mode: 'solo', players: [{ name: 'A', wanderer: 'pell' }] });
      const levels = g.tiles.map((t) => encounterLevel(g, t.hex));
      expect(encounterLevel(g, g.players[0]!.hex), campaign).toBe(1);
      expect(new Set(levels).size, campaign).toBe(4);
    }
  });
});

describe('enemy levels', () => {
  it('no enemy in any campaign is ever above level 3, even with a faction at full power', () => {
    for (const campaign of ['alembic', 'verdant', 'hollow']) {
      const g = newGame({ seed: 3, campaign, mode: 'solo', players: [{ name: 'A', wanderer: 'pell' }] });
      g.power = [99, 99];
      for (const kind of Object.keys(contentFor(campaign).enemies)) expect(enemyLevel(g, kind), `${campaign} ${kind}`).toBeLessThanOrEqual(3);
    }
  });
});
