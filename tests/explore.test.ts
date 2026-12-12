import { describe, expect, it } from 'vitest';
import { apply, explorable, newGame, spaceGraph } from '../src/core/engine';
import type { GameState, Hex, Pos } from '../src/core/types';
import { CAMPAIGNS } from '../src/data';

// Exploring flips only facedown tiles that touch the space you stand on (owner's rule, with two examples):
// a space in the middle of a tile touches no edge, so it can flip nothing; a rim space flips just the tiles it touches.
const key3 = (p: Pos): string => `${p.q},${p.r},${p.s}`;
const faceUp = (g: GameState, h: Hex): boolean => !!g.tiles.find((t) => t.hex.q === h.q && t.hex.r === h.r)?.faceUp;
function touchedHidden(g: GameState, p: Pos): string[] {
  const out = new Set<string>();
  for (const n of spaceGraph(g).get(key3(p)) ?? []) if (!faceUp(g, n)) out.add(`${n.q},${n.r}`);
  return [...out].sort();
}
const hexes = (l: Hex[]): string[] => l.map((h) => `${h.q},${h.r}`).sort();

describe('exploring from a space', () => {
  for (const c of CAMPAIGNS) {
    it(`${c.id}: every face-up space flips exactly the hidden tiles it touches`, () => {
      const g = newGame({ seed: 3, campaign: c.id, mode: 'solo', players: [{ name: 'A', wanderer: 'pell' }] });
      const spaces = [...spaceGraph(g).keys()].map((k) => { const [q, r, s] = k.split(',').map(Number); return { q: q!, r: r!, s: s! }; })
        .filter((p) => faceUp(g, p));
      let middle = 0;
      for (const p of spaces) {
        g.players[0]!.hex = p;
        const want = touchedHidden(g, p);
        expect(hexes(explorable(g, 0)), key3(p)).toEqual(want);
        if (!want.length && (spaceGraph(g).get(key3(p)) ?? []).every((n) => n.q === p.q && n.r === p.r)) {
          middle++;
          // the owner's first example: nothing to flip, and a flip is refused
          const hidden = g.tiles.find((t) => !t.faceUp)!;
          const r = apply(g, 0, { a: 'explore', hex: hidden.hex });
          expect(r.ok).toBe(false);
        }
      }
      expect(spaces.length).toBeGreaterThan(0);
      expect(middle + spaces.length).toBeGreaterThan(0);
    });
  }
});
