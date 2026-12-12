// Spaces: every hex tile is carved into 3–6 irregular regions ("spaces") with wavy, hand-drawn-looking borders, unique
// to each tile, like the board game the owner modelled this on. Wanderers and enemies stand on spaces; moving 3 means 3
// spaces. The rules (src/core) and the 3D board (src/scene) both use this file, so the borders the board paints are
// exactly the ones the rules use: two spaces touch when their regions share a border.
//
// Geometry is in "hex units": a pointy-top hex of size 1 (centre to corner), the same axial layout as the table
// (x = √3·(q + r/2), y = 1.5·r). Regions are a warped Voronoi split of the hex: a few seed points per tile, with the
// plane bent by smooth noise before finding the nearest seed, so borders curve. Everything is seeded by the tile id,
// so a tile looks and connects the same in every game, on every machine.
import type { Hex, SpaceIcon, TileDef, TileState } from './types';
import { DIRS, key } from './hex';

/** A space: a tile's hex plus the space's index on it (0-based). */
export interface Pos { q: number; r: number; s: number }

export const posKey = (p: Pos): string => `${p.q},${p.r},${p.s}`;
export const samePos = (a: Pos, b: Pos): boolean => a.q === b.q && a.r === b.r && a.s === b.s;
export const tileOf = (p: Pos): Hex => ({ q: p.q, r: p.r });

type TileLike = Pick<TileDef, 'id'> & { spaces?: number };

const SQ3 = Math.sqrt(3);
/** How strongly borders wiggle (hex units) and how big the wiggles are. */
const WARP = 0.2;
const WARP_FREQ = 2.4;
/** Raster resolution across the hex for areas, centroids and inside-tile contacts. */
const GRID = 56;

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [-1, 1]. */
function noise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

/** How many spaces a tile has: its own `spaces` if set (3–6), else 3–6 picked from its id. */
export function spaceCount(def: TileLike): number {
  if (def.spaces && def.spaces >= 3 && def.spaces <= 6) return Math.round(def.spaces);
  return 3 + (hashStr(def.id) % 4);
}

/** Is a local point inside the pointy-top hex of size 1? */
export function insideHex(x: number, y: number, margin = 0): boolean {
  const ax = Math.abs(x);
  return ax <= SQ3 / 2 - margin && Math.abs(y) + ax / SQ3 <= 1 - margin;
}

interface Layout {
  n: number;
  seeds: { x: number; y: number }[];
  seed: number;
  centers: { x: number; y: number }[];
  /** region index per raster cell (-1 outside the hex), row-major GRID×GRID over [-1,1]² */
  grid: Int8Array;
  inner: [number, number][];
}

const layouts = new Map<string, Layout>();

function seedPoints(def: TileLike, n: number): { x: number; y: number }[] {
  const h = hashStr(`${def.id}#rot`);
  const turn = ((h % 360) / 360) * Math.PI * 2;
  const jitter = (i: number): number => (hash2(i, 7, h) - 0.5) * 0.18;
  const ring = (count: number, radius: number): { x: number; y: number }[] =>
    Array.from({ length: count }, (_, i) => {
      const a = turn + (i / count) * Math.PI * 2 + jitter(i);
      const r = radius + jitter(i + 11);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  if (n === 3) return ring(3, 0.47);
  if (n === 4) return ring(4, 0.5);
  const c = { x: jitter(31) * 0.8, y: jitter(37) * 0.8 };
  return [c, ...ring(n - 1, 0.6)];
}

/** Which region a local point (inside or near the tile) belongs to. */
function regionOf(L: Pick<Layout, 'seeds' | 'seed'>, x: number, y: number): number {
  const wx = x + WARP * noise(x * WARP_FREQ + 3.1, y * WARP_FREQ - 1.7, L.seed);
  const wy = y + WARP * noise(x * WARP_FREQ - 5.3, y * WARP_FREQ + 2.9, L.seed ^ 0x9e3779b9);
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < L.seeds.length; i++) {
    const s = L.seeds[i]!;
    const d = (wx - s.x) ** 2 + (wy - s.y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

function layoutOf(def: TileLike): Layout {
  const cacheKey = `${def.id}|${def.spaces ?? ''}`;
  const hit = layouts.get(cacheKey);
  if (hit) return hit;
  const n = spaceCount(def);
  const base = { seeds: seedPoints(def, n), seed: hashStr(def.id) };
  const grid = new Int8Array(GRID * GRID).fill(-1);
  const sum = Array.from({ length: n }, () => ({ x: 0, y: 0, c: 0 }));
  const cell = 2 / GRID;
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const x = -1 + (i + 0.5) * cell;
      const y = -1 + (j + 0.5) * cell;
      if (!insideHex(x, y)) continue;
      const r = regionOf(base, x, y);
      grid[j * GRID + i] = r;
      sum[r]!.x += x;
      sum[r]!.y += y;
      sum[r]!.c++;
    }
  }
  // where a piece stands: the region cell nearest the middle of its region (centroid pulled toward its seed), kept
  // away from the tile's edge so pieces never hang over a border
  const centers = sum.map((s, r) => {
    const seed = base.seeds[r]!;
    const tx = s.c ? (s.x / s.c + seed.x) / 2 : seed.x;
    const ty = s.c ? (s.y / s.c + seed.y) / 2 : seed.y;
    let best = { x: seed.x, y: seed.y };
    let bd = Infinity;
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        if (grid[j * GRID + i] !== r) continue;
        const x = -1 + (i + 0.5) * cell;
        const y = -1 + (j + 0.5) * cell;
        if (!insideHex(x, y, 0.12)) continue;
        const d = (x - tx) ** 2 + (y - ty) ** 2;
        if (d < bd) {
          bd = d;
          best = { x, y };
        }
      }
    }
    return best;
  });
  // regions that share a stretch of border inside the tile touch
  const counts = new Map<string, number>();
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const a = grid[j * GRID + i]!;
      if (a < 0) continue;
      for (const [di, dj] of [[1, 0], [0, 1]] as const) {
        if (i + di >= GRID || j + dj >= GRID) continue;
        const b = grid[(j + dj) * GRID + i + di]!;
        if (b < 0 || b === a) continue;
        const k = a < b ? `${a},${b}` : `${b},${a}`;
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
  }
  const inner = [...counts.entries()].filter(([, c]) => c >= 3).map(([k]) => k.split(',').map(Number) as [number, number]);
  const L: Layout = { n, ...base, centers, grid, inner };
  layouts.set(cacheKey, L);
  return L;
}

/** Where each space's piece stands inside its tile, in hex units relative to the tile centre (index = space). */
export function localSpaces(def: TileLike): { x: number; y: number }[] {
  return layoutOf(def).centers;
}

/**
 * The region under a local point and how far the point is from that region's nearest border (hex units, measured in
 * the warped plane: the exact distance to the Voronoi bisector there, which tracks the drawn line closely). The board
 * paints smooth, anti-aliased borders from this. Points outside the hex still get their nearest region.
 */
export function regionField(def: TileLike, x: number, y: number): { r: number; gap: number } {
  const L = layoutOf(def);
  const wx = x + WARP * noise(x * WARP_FREQ + 3.1, y * WARP_FREQ - 1.7, L.seed);
  const wy = y + WARP * noise(x * WARP_FREQ - 5.3, y * WARP_FREQ + 2.9, L.seed ^ 0x9e3779b9);
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < L.seeds.length; i++) {
    const s = L.seeds[i]!;
    const d = (wx - s.x) ** 2 + (wy - s.y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  const sb = L.seeds[best]!;
  let gap = Infinity;
  for (let i = 0; i < L.seeds.length; i++) {
    if (i === best) continue;
    const s = L.seeds[i]!;
    const d = (wx - s.x) ** 2 + (wy - s.y) ** 2;
    const sep = Math.hypot(s.x - sb.x, s.y - sb.y) || 1e-6;
    gap = Math.min(gap, (d - bd) / (2 * sep));
  }
  return { r: best, gap };
}

/** The region (space index) under a local point, or -1 outside the hex. The board paints borders with this. */
export function regionAt(def: TileLike, x: number, y: number): number {
  if (!insideHex(x, y)) return -1;
  return regionOf(layoutOf(def), x, y);
}

/** Hex centre in hex units. */
export function hexCenter(h: Hex): { x: number; y: number } {
  return { x: SQ3 * (h.q + h.r / 2), y: 1.5 * h.r };
}

/** A space's position on the board, in hex units. */
export function spaceWorld(p: Pos, def: TileLike): { x: number; y: number } {
  const c = hexCenter(p);
  const l = localSpaces(def)[p.s] ?? { x: 0, y: 0 };
  return { x: c.x + l.x, y: c.y + l.y };
}

/**
 * What is on a space. Every space holds something: an encounter (city = town, wild or crypt), a shop, an enemy lair, or
 * an encounter/shop plus a lair. Its ground can also be slow (red border: entering costs 2 movement) or wild (green
 * border: entering gives 1 Wildmagic).
 */
export interface SpaceFeature {
  icon: SpaceIcon | null; // the encounter deck here (town = a city)
  shop: boolean; // a market: browse it straight away
  lair: string | null; // the enemy kind that appears here when the tile is revealed
  ground: 'normal' | 'slow' | 'wild';
}

/** Chance a space's ground is slow / wild, by the tile's terrain. */
const GROUND: Record<TileDef['terrain'], { slow: number; wild: number }> = {
  plains: { slow: 0.1, wild: 0.05 },
  forest: { slow: 0.3, wild: 0.05 },
  ruins: { slow: 0.2, wild: 0.15 },
  blighted: { slow: 0.05, wild: 0.6 },
  mountain: { slow: 0.65, wild: 0.05 },
  marsh: { slow: 0.5, wild: 0.15 },
  crater: { slow: 0.25, wild: 0.5 },
};

const featureCache = new Map<string, SpaceFeature[]>();
const lairCache = new Map<string, number[]>(); // spawn index → its space

/**
 * Every space's contents for a tile, fixed per tile id:
 * - a town tile's first space is the city (town encounters) and its second the shop; other icons fill the next spaces;
 * - each enemy in `spawns` gets a lair on the last free spaces (doubling up with an encounter or shop when the tile is
 *   full);
 * - any space still empty gets the tile's main encounter (its first icon, else wild);
 * - ground: slow or wild by the tile's terrain (never on a city, a shop or the start tile).
 */
export function spaceFeatures(def: TileDef): SpaceFeature[] {
  const cacheKey = `${def.id}|${def.spaces ?? ''}|${def.icons.join()}|${(def.spawns ?? []).join()}|${def.terrain}`;
  const hit = featureCache.get(cacheKey);
  if (hit) return hit;
  const n = spaceCount(def);
  const out: SpaceFeature[] = Array.from({ length: n }, () => ({ icon: null, shop: false, lair: null, ground: 'normal' as const }));
  let next = 0;
  for (const icon of def.icons) {
    if (next >= n) break;
    out[next]!.icon = icon;
    next++;
    if (icon === 'town' && next < n) {
      out[next]!.shop = true;
      next++;
    }
  }
  const spawns = def.spawns ?? [];
  const lairs: number[] = [];
  spawns.forEach((kind, i) => {
    // last free spaces first; once the tile is full, share a space with an encounter or shop (from the back)
    const free = out.map((_, s) => s).filter((s) => !out[s]!.icon && !out[s]!.shop && !out[s]!.lair).reverse();
    const shared = out.map((_, s) => s).filter((s) => !out[s]!.lair).reverse();
    // some lairs sit right on an encounter, city or shop space (an enemy guarding it), picked per tile
    const share = i === 0 && hash2(7, 13, hashStr(`${def.id}#lair`)) < 0.35 && shared.some((x) => out[x]!.icon || out[x]!.shop);
    const s = (share ? shared.find((x) => out[x]!.icon || out[x]!.shop) : undefined) ?? free[0] ?? shared[0] ?? (n - 1 - (i % n));
    if (!out[s]!.lair) out[s]!.lair = kind;
    lairs.push(s);
  });
  lairCache.set(cacheKey, lairs);
  const main = def.icons[0] ?? 'wild';
  for (const f of out) if (!f.icon && !f.shop && !f.lair) f.icon = main === 'town' ? 'wild' : main;
  if (!def.tags.includes('start')) {
    const odds = GROUND[def.terrain] ?? GROUND.plains;
    const seed = hashStr(`${def.id}#ground`);
    out.forEach((f, s) => {
      if (f.shop || f.icon === 'town') return;
      const r = hash2(s, 3, seed);
      if (r < odds.slow) f.ground = 'slow';
      else if (r < odds.slow + odds.wild) f.ground = 'wild';
    });
  }
  featureCache.set(cacheKey, out);
  return out;
}

/** The encounter icon on a space (town / wild / crypt), or null. */
export function iconAt(def: TileDef, s: number): SpaceIcon | null {
  return spaceFeatures(def)[s]?.icon ?? null;
}

/** The space where a tile's i-th spawn appears (its lair). */
export function spawnSpace(def: TileLike & Partial<TileDef>, i: number): number {
  if (def.icons && def.tags && def.terrain) {
    const full = def as TileDef;
    spaceFeatures(full);
    const lairs = lairCache.get(`${full.id}|${full.spaces ?? ''}|${full.icons.join()}|${(full.spawns ?? []).join()}|${full.terrain}`) ?? [];
    if (lairs.length) return lairs[i % lairs.length]!;
  }
  const n = spaceCount(def);
  return n - 1 - (i % n);
}

export type SpaceGraph = Map<string, Pos[]>;

/** Samples along each shared tile edge; spaces facing each other on at least EDGE_MIN of them touch. */
const EDGE_SAMPLES = 24;
const EDGE_MIN = 2;

/**
 * Which spaces touch which, for a whole board (face-up and face-down tiles alike; the rules decide what may be
 * entered): inside a tile, regions sharing a border; across a tile edge, regions facing each other along it.
 * Built once per board layout and cached by the caller.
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
  const defOf = (t: TileState): TileLike => defs[t.tile] ?? { id: t.tile };
  for (const t of tiles) {
    const n = spaceCount(defOf(t));
    for (let s = 0; s < n; s++) g.set(posKey({ ...t.hex, s }), []);
  }
  for (const t of tiles) {
    const L = layoutOf(defOf(t));
    for (const [a, b] of L.inner) link({ ...t.hex, s: a }, { ...t.hex, s: b });
    // inside-tile safety net: a region that ended up touching nothing joins its nearest neighbour region
    for (let s = 0; s < L.n; s++) {
      if (L.inner.some(([a, b]) => a === s || b === s)) continue;
      let best = -1;
      let bd = Infinity;
      for (let o = 0; o < L.n; o++) {
        if (o === s) continue;
        const d = (L.centers[o]!.x - L.centers[s]!.x) ** 2 + (L.centers[o]!.y - L.centers[s]!.y) ** 2;
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best >= 0) link({ ...t.hex, s }, { ...t.hex, s: best });
    }
    // across each shared edge (each pair of neighbouring tiles once)
    for (const d of DIRS.slice(0, 3)) {
      const o = at.get(key({ q: t.hex.q + d.q, r: t.hex.r + d.r }));
      if (!o) continue;
      const OL = layoutOf(defOf(o));
      const v = { x: SQ3 * (d.q + d.r / 2), y: 1.5 * d.r }; // centre to neighbour centre (length √3)
      const len = Math.hypot(v.x, v.y);
      const ux = v.x / len;
      const uy = v.y / len;
      const mid = { x: v.x / 2, y: v.y / 2 };
      const counts = new Map<string, number>();
      for (let k = 0; k < EDGE_SAMPLES; k++) {
        const f = (k + 0.5) / EDGE_SAMPLES - 0.5; // along the edge, side length 1
        const ex = mid.x - uy * f * 0.92;
        const ey = mid.y + ux * f * 0.92;
        const inset = 0.04;
        const a = regionOf(L, ex - ux * inset, ey - uy * inset);
        const b = regionOf(OL, ex - v.x + ux * inset, ey - v.y + uy * inset);
        const kk = `${a},${b}`;
        counts.set(kk, (counts.get(kk) ?? 0) + 1);
      }
      let linked = false;
      for (const [kk, c] of counts) {
        if (c < EDGE_MIN) continue;
        const [a, b] = kk.split(',').map(Number) as [number, number];
        link({ ...t.hex, s: a }, { ...o.hex, s: b });
        linked = true;
      }
      if (!linked) {
        const [kk] = [...counts.entries()].sort((x, y) => y[1] - x[1])[0]!;
        const [a, b] = kk.split(',').map(Number) as [number, number];
        link({ ...t.hex, s: a }, { ...o.hex, s: b });
      }
    }
  }
  return g;
}
