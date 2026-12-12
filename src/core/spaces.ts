// Spaces: every hex tile holds 3–6 spaces, like the board game the owner modelled this on. Wanderers and enemies stand
// on spaces; moving 2 means 2 spaces. The rules (src/core) and the 3D board (src/scene) both use this file, so a space
// is drawn exactly where the rules think it is.
//
// Geometry is in "hex units": a pointy-top hex of size 1 (centre to corner), the same axial layout as the table
// (x = √3·(q + r/2), y = 1.5·r). Space positions inside a tile are fixed per tile (seeded by the tile id), so they never
// move between games or machines.
//
// Which spaces touch:
// - inside a tile, by its layout (3: all three touch; 4: a ring; 5 and 6: a centre space touching a ring);
// - across the edge between two neighbouring tiles, the closest pair of spaces touch, plus the next closest pair when
//   it is nearly as close (so most edges have 1–2 crossings).
import type { Hex, SpaceIcon, TileDef, TileState } from './types';
import { DIRS, key } from './hex';

/** A space: a tile's hex plus the space's index on it (0-based). */
export interface Pos { q: number; r: number; s: number }

export const posKey = (p: Pos): string => `${p.q},${p.r},${p.s}`;
export const samePos = (a: Pos, b: Pos): boolean => a.q === b.q && a.r === b.r && a.s === b.s;
export const tileOf = (p: Pos): Hex => ({ q: p.q, r: p.r });

const SQ3 = Math.sqrt(3);

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** How many spaces a tile has: its own `spaces` if set (3–6), else 3–6 picked from its id. */
export function spaceCount(def: Pick<TileDef, 'id'> & { spaces?: number }): number {
  if (def.spaces && def.spaces >= 3 && def.spaces <= 6) return Math.round(def.spaces);
  return 3 + (hashStr(def.id) % 4);
}

/** Space positions inside a tile, in hex units relative to the tile centre (index = space number). */
export function localSpaces(def: Pick<TileDef, 'id'> & { spaces?: number }): { x: number; y: number }[] {
  const n = spaceCount(def);
  const turn = ((hashStr(`${def.id}#rot`) % 6) / 6) * (Math.PI / 3); // a little twist per tile so the board isn't a grid
  const ring = (count: number, radius: number, start: number): { x: number; y: number }[] =>
    Array.from({ length: count }, (_, i) => {
      const a = start + turn + (i / count) * Math.PI * 2;
      return { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
    });
  if (n === 3) return ring(3, 0.48, -Math.PI / 2);
  if (n === 4) return ring(4, 0.5, Math.PI / 4);
  return [{ x: 0, y: 0 }, ...ring(n - 1, 0.56, -Math.PI / 2)];
}

/** Pairs of space indices that touch inside one tile. */
function innerEdges(n: number): [number, number][] {
  if (n === 3) return [[0, 1], [1, 2], [2, 0]];
  if (n === 4) return [[0, 1], [1, 2], [2, 3], [3, 0]];
  const out: [number, number][] = [];
  const m = n - 1;
  for (let i = 1; i <= m; i++) {
    out.push([0, i]);
    out.push([i, (i % m) + 1]);
  }
  return out;
}

/** Hex centre in hex units. */
export function hexCenter(h: Hex): { x: number; y: number } {
  return { x: SQ3 * (h.q + h.r / 2), y: 1.5 * h.r };
}

/** A space's position on the board, in hex units. */
export function spaceWorld(p: Pos, def: Pick<TileDef, 'id'> & { spaces?: number }): { x: number; y: number } {
  const c = hexCenter(p);
  const l = localSpaces(def)[p.s] ?? { x: 0, y: 0 };
  return { x: c.x + l.x, y: c.y + l.y };
}

/** Which icon (town / wild / crypt) sits on which space: the tile's icons go on its first spaces, in order. */
export function iconAt(def: TileDef, s: number): SpaceIcon | null {
  return def.icons[s] ?? null;
}

/** The spaces where a tile's enemies appear when it is revealed: its last spaces (away from the icons). */
export function spawnSpace(def: Pick<TileDef, 'id'> & { spaces?: number }, i: number): number {
  const n = spaceCount(def);
  return n - 1 - (i % n);
}

export type SpaceGraph = Map<string, Pos[]>;

/**
 * Which spaces touch which, for a whole board (face-up and face-down tiles alike; the rules decide what may be
 * entered). Built once per board layout and cached by the caller.
 */
export function buildSpaceGraph(tiles: TileState[], defs: Record<string, TileDef>): SpaceGraph {
  const g: SpaceGraph = new Map();
  const at = new Map<string, TileState>();
  for (const t of tiles) at.set(key(t.hex), t);
  const link = (a: Pos, b: Pos): void => {
    const ka = posKey(a);
    const kb = posKey(b);
    if (!g.get(ka)!.some((x) => posKey(x) === kb)) g.get(ka)!.push(b);
    if (!g.get(kb)!.some((x) => posKey(x) === ka)) g.get(kb)!.push(a);
  };
  for (const t of tiles) {
    const def = defs[t.tile];
    const n = def ? spaceCount(def) : 3;
    for (let s = 0; s < n; s++) g.set(posKey({ ...t.hex, s }), []);
  }
  for (const t of tiles) {
    const def = defs[t.tile] ?? { id: t.tile };
    const n = spaceCount(def);
    for (const [a, b] of innerEdges(n)) link({ ...t.hex, s: a }, { ...t.hex, s: b });
    // across each edge (each pair of neighbouring tiles once)
    for (const d of DIRS.slice(0, 3)) {
      const o = at.get(key({ q: t.hex.q + d.q, r: t.hex.r + d.r }));
      if (!o) continue;
      const odef = defs[o.tile] ?? { id: o.tile };
      const pairs: { a: number; b: number; d: number }[] = [];
      const on = spaceCount(odef);
      for (let a = 0; a < n; a++) {
        const pa = spaceWorld({ ...t.hex, s: a }, def);
        for (let b = 0; b < on; b++) {
          const pb = spaceWorld({ ...o.hex, s: b }, odef);
          pairs.push({ a, b, d: Math.hypot(pa.x - pb.x, pa.y - pb.y) });
        }
      }
      pairs.sort((x, y) => x.d - y.d || x.a - y.a || x.b - y.b);
      const best = pairs[0]!;
      link({ ...t.hex, s: best.a }, { ...o.hex, s: best.b });
      const second = pairs.find((p) => p.a !== best.a && p.b !== best.b);
      if (second && second.d < best.d + 0.3) link({ ...t.hex, s: second.a }, { ...o.hex, s: second.b });
    }
  }
  return g;
}
