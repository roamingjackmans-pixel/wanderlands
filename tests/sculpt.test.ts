// The sculpted people: no shape may come out with a hole in it.
import { describe, expect, it } from 'vitest';
import type { AvatarLook } from '../src/core/types';
import { BB, REST, buildBody } from '../src/scene/bodies';
import { Figure, sculptReady } from '../src/scene/figure';
import { type Raw, fn, meshSd } from '../src/scene/sculpt';

/** Edges with a triangle on one side only. */
function openEdges(r: Raw): number {
  const e = new Map<number, number>(); let n = 0;
  for (let i = 0; i < r.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = r.idx[i + k]!, b = r.idx[i + (k + 1) % 3]!, q = a < b ? a * r.n + b : b * r.n + a; e.set(q, (e.get(q) ?? 0) + 1); }
  for (const c of e.values()) if (c === 1) n++;
  return n;
}

describe('sculpting', () => {
  it('follows a shape whose distance climbs far too steeply', () => {
    const r = meshSd(fn((x, y, z) => (Math.hypot(x, y, z) - 0.1) * (1 + 7 * Math.max(0, Math.sin(x * 40))), [-0.11, -0.11, -0.11, 0.11, 0.11, 0.11]), { cell: 0.006 });
    expect(r.n).toBeGreaterThan(500); expect(openEdges(r)).toBe(0);
  });

  // one test per outfit: each takes a few seconds, more on a slow build machine
  it.each(['robe', 'leather', 'plate', 'rags', 'cloak'] as const)('gives the %s whole cloth', async (outfit) => {
    await sculptReady; let n = 0;
    const L = { name: 'x', species: 'human', outfit, hat: 'none', pet: 'none', skin: 0xe8b48a, eyes: 0x3a7ad0, outfitColor: 0x7a3048, trimColor: 0xd8a83a } as AvatarLook;
    const f = new Figure(2.4, '', BB.count), part = f.part.bind(f);
    f.part = (s, p, o, skin, solid) => { part(s, p, o, skin, solid); const it = (f as unknown as { items: { sc: { raw: Raw } }[] }).items.at(-1)!; expect(openEdges(it.sc.raw), `${outfit} ${n++}`).toBe(0); return f; };
    buildBody(f, L, REST, false);
    expect(n).toBeGreaterThan(5);
  });

  it('bumped surfaces never divide by a zero slope (it blacks out the table on some graphics)', async () => {
    await import('../src/scene/util');
    const { ShaderChunk } = await import('three'), s = ShaderChunk.bumpmap_pars_fragment;
    expect(s.match(/1e-12/g)).toHaveLength(2);
    expect(s).toContain('( abs( fDet ) + 1e-6 )');
  });
});
