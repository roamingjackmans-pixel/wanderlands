import { describe, expect, it } from 'vitest';
import { apply, buyPrice, newGame, sellPrice } from '../src/core/engine';
import { MAX_HP } from '../src/data/balance';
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
  });

  it('Glimmer-nose finds glimmer when revealing a tile', () => {
    for (const [w, extra] of [['nib', 1], ['pell', 0]] as const) {
      const g = solo(w);
      const start = g.players[0]!.glimmer;
      const hidden = g.tiles.find((t) => !t.faceUp && Math.abs(t.hex.q) + Math.abs(t.hex.r) + Math.abs(-t.hex.q - t.hex.r) === 2)!;
      const r = apply(g, 0, { a: 'explore', hex: hidden.hex });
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
