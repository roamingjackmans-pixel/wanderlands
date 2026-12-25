// Digital clay: signed-distance shapes that blend into each other, meshed into one smooth surface (surface nets on a
// grid that can be finer where detail matters), with creases shaded from the shapes themselves. Everything a person or
// prop is made of comes out of here as plain triangles; nothing is evaluated per frame.
export type V = [number, number, number];
export type Fn = (x: number, y: number, z: number) => number;
/** A shape: its distance function and a box that surely contains it. */
export interface Sd { f: Fn; b: [number, number, number, number, number, number]; c?: boolean }

const { min, max, abs, sqrt, hypot, sin, cos, PI, floor, ceil } = Math;
export const TAU = PI * 2;
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const gauss = (d: number, r: number): number => Math.exp(-(d * d) / (r * r));

// ------------------------------------------------------------------------------------------------ noise
function h3(x: number, y: number, z: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const rnd = (i: number, s = 0): number => h3(i, s * 17 + 3, 91);
/** Smooth value noise in [-1, 1]. */
/** Noise round something, by angle: it meets itself at the back, where plain noise would leave a seam. */
export const around = (g: number, k: number, y: number, s: number): number => noise(Math.sin(g) * k + s * 1.7, y, Math.cos(g) * k + s);
export function noise(x: number, y: number, z: number): number {
  const xi = floor(x), yi = floor(y), zi = floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi);
  const e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), h = h3(xi + 1, yi + 1, zi + 1);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (h - g) * u;
  const m = p + (q - p) * v, n = r + (s - r) * v;
  return (m + (n - m) * w) * 2 - 1;
}
export const fbm = (x: number, y: number, z: number): number => noise(x, y, z) * 0.62 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.1;
/** Cloth-like folds: soft rolls with tighter valleys between them, never narrower than the mesh can carry. */
export const crease = (n: number): number => 2.1 * (n * n + 0.0042) ** 0.25 - 1;

// ------------------------------------------------------------------------------------------------ rotations
export type M = [number, number, number, number, number, number, number, number, number];
/** Rotation matrix (rows) for Euler x, y, z applied in XYZ order (as three.js does). */
export function rotM(x: number, y: number, z: number): M {
  const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z);
  return [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
}
export const mul = (m: M, v: V): V => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const mmul = (p: M, q: M): M => {
  const r = [] as unknown as M;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = p[i * 3]! * q[j]! + p[i * 3 + 1]! * q[3 + j]! + p[i * 3 + 2]! * q[6 + j]!;
  return r;
};
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vsub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vlerp = (a: V, b: V, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ------------------------------------------------------------------------------------------------ shapes
const box6 = (c: V, r: number | V): Sd['b'] => (typeof r === 'number' ? [c[0] - r, c[1] - r, c[2] - r, c[0] + r, c[1] + r, c[2] + r] : [c[0] - r[0], c[1] - r[1], c[2] - r[2], c[0] + r[0], c[1] + r[1], c[2] + r[2]]);
export const sph = (c: V, r: number): Sd => ({ f: (x, y, z) => sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) - r, b: box6(c, r) });

/** Ellipsoid, optionally turned (Euler). */
export function ell(c: V, r: V, rot?: V): Sd {
  const [cx, cy, cz] = c, ax = 1 / r[0], ay = 1 / r[1], az = 1 / r[2], bx = ax * ax, by = ay * ay, bz = az * az;
  const m = min(r[0], r[1], r[2]);
  const d = (x: number, y: number, z: number): number => {
    const k0 = sqrt(x * x * bx + y * y * by + z * z * bz);
    if (k0 < 0.001) return -m;
    return (k0 * (k0 - 1)) / sqrt(x * x * bx * bx + y * y * by * by + z * z * bz * bz);
  };
  if (!rot) return { f: (x, y, z) => d(x - cx, y - cy, z - cz), b: box6(c, r) };
  const q = rotM(...rot), R = max(r[0], r[1], r[2]);
  return { f: (x, y, z) => { x -= cx; y -= cy; z -= cz; return d(q[0] * x + q[3] * y + q[6] * z, q[1] * x + q[4] * y + q[7] * z, q[2] * x + q[5] * y + q[8] * z); }, b: box6(c, R) };
}
/** A capsule from a to b whose radius goes from ra to rb. */
export function cap(a: V, b: V, ra: number, rb = ra): Sd {
  const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l = 1 / max(1e-9, bx * bx + by * by + bz * bz);
  const R = max(ra, rb);
  return {
    f: (x, y, z) => {
      x -= ax; y -= ay; z -= az;
      const h = clamp((x * bx + y * by + z * bz) * l, 0, 1);
      x -= bx * h; y -= by * h; z -= bz * h;
      return sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * h);
    },
    b: [min(ax, b[0]) - R, min(ay, b[1]) - R, min(az, b[2]) - R, max(ax, b[0]) + R, max(ay, b[1]) + R, max(az, b[2]) + R],
  };
}
/** Points along a smooth curve through `p` (Catmull-Rom). */
export function curve(p: V[], n: number): V[] {
  const out: V[] = [], m = p.length - 1;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * m, k = min(m - 1, floor(u)), t = u - k;
    const a = p[max(0, k - 1)]!, b = p[k]!, c = p[k + 1]!, d = p[min(m, k + 2)]!;
    const q = (j: 0 | 1 | 2): number => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    out.push([q(0), q(1), q(2)]);
  }
  return out;
}
const pick = (r: number | number[], t: number): number => {
  if (typeof r === 'number') return r;
  const n = r.length - 1, u = t * n, i = min(n - 1, floor(u)); return mix(r[i]!, r[i + 1]!, u - i);
};
/** A smooth tapering tube through `pts`. `flat` squashes it along a direction (k > 1: thinner that way). */
export function tube(pts: V[], r: number | number[], o: { n?: number; flat?: V; k?: number } = {}): Sd {
  const n = o.n ?? max(4, (pts.length - 1) * 4), c = curve(pts, n), R = c.map((_, i) => pick(r, i / n));
  const P = new Float64Array(n * 8);
  const b: Sd['b'] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) { b[j] = min(b[j]!, c[i]![j]! - R[i]!); b[j + 3] = max(b[j + 3]!, c[i]![j]! + R[i]!); }
  for (let i = 0; i < n; i++) {
    const a = c[i]!, d = c[i + 1]!, x = d[0] - a[0], y = d[1] - a[1], z = d[2] - a[2];
    P.set([a[0], a[1], a[2], x, y, z, 1 / max(1e-9, x * x + y * y + z * z), 0], i * 8);
  }
  const fl = o.flat, k = (o.k ?? 1) - 1, K2 = (k + 1) ** 2; let fx = 0, fy = 0, fz = 0;
  if (fl) { const l = hypot(...fl); fx = fl[0] / l; fy = fl[1] / l; fz = fl[2] / l; }
  return {
    c: true, b, f: (x, y, z) => {
      let best = 1e9;
      for (let i = 0; i < n; i++) {
        const o8 = i * 8, vx = P[o8 + 3]!, vy = P[o8 + 4]!, vz = P[o8 + 5]!;
        let dx = x - P[o8]!, dy = y - P[o8 + 1]!, dz = z - P[o8 + 2]!;
        let h = (dx * vx + dy * vy + dz * vz) * P[o8 + 6]!; h = h < 0 ? 0 : h > 1 ? 1 : h;
        dx -= vx * h; dy -= vy * h; dz -= vz * h;
        const r = R[i]! + (R[i + 1]! - R[i]!) * h; let d;
        if (k) {
          const v = dx * fx + dy * fy + dz * fz, u2 = max(0, dx * dx + dy * dy + dz * dz - v * v), w2 = v * v * K2, ir = 1 / (r * r), k0 = sqrt((u2 + w2) * ir);
          d = k0 < 1e-4 ? -r / (k + 1) : (k0 * (k0 - 1)) / (sqrt(u2 + w2 * K2) * ir);
        } else d = sqrt(dx * dx + dy * dy + dz * dz) - r;
        if (d < best) best = d;
      }
      return best;
    },
  };
}
/** A rounded box, optionally turned. */
export function rbox(c: V, h: V, r: number, rot?: V): Sd {
  const q = rot ? rotM(...rot) : null, [cx, cy, cz] = c, hx = h[0] - r, hy = h[1] - r, hz = h[2] - r;
  return {
    f: (x, y, z) => {
      x -= cx; y -= cy; z -= cz;
      if (q) { const a = q[0] * x + q[3] * y + q[6] * z, b = q[1] * x + q[4] * y + q[7] * z, d = q[2] * x + q[5] * y + q[8] * z; x = a; y = b; z = d; }
      x = abs(x) - hx; y = abs(y) - hy; z = abs(z) - hz;
      const mx = max(x, 0), my = max(y, 0), mz = max(z, 0);
      return sqrt(mx * mx + my * my + mz * mz) + min(max(x, y, z), 0) - r;
    }, b: box6(c, rot ? hypot(...h) : h),
  };
}
export function torus(c: V, R: number, r: number, rot?: V): Sd {
  const q = rot ? rotM(...rot) : null, [cx, cy, cz] = c;
  return {
    f: (x, y, z) => {
      x -= cx; y -= cy; z -= cz;
      if (q) { const a = q[0] * x + q[3] * y + q[6] * z, b = q[1] * x + q[4] * y + q[7] * z, d = q[2] * x + q[5] * y + q[8] * z; x = a; y = b; z = d; }
      const l = sqrt(x * x + z * z) - R; return sqrt(l * l + y * y) - r;
    }, b: box6(c, R + r),
  };
}
/** A turned (lathe) solid: profile [radius, y] from bottom to top, stretched sx / sz (an oval body). */
export function lathe(prof: [number, number][], sx = 1, sz = 1, c: V = [0, 0, 0]): Sd {
  const n = prof.length, k = min(sx, sz, 1); let R = 0, y0 = 1e9, y1 = -1e9;
  for (const [r, y] of prof) { R = max(R, r); y0 = min(y0, y); y1 = max(y1, y); }
  const p = [[0, prof[0]![1]], ...prof, [0, prof[n - 1]![1]]] as [number, number][];
  const [cx, cy, cz] = c;
  return {
    f: (x, y, z) => {
      const q = hypot((x - cx) / sx, (z - cz) / sz); y -= cy;
      let d = 1e9, s = 1;
      for (let i = 0, m = p.length - 1; i < m; i++) {
        const a = p[i]!, b = p[i + 1]!, ex = b[0] - a[0], ey = b[1] - a[1], wx = q - a[0], wy = y - a[1];
        const L = ex * ex + ey * ey;
        if (L > 1e-12) { const h = clamp((wx * ex + wy * ey) / L, 0, 1), ux = wx - ex * h, uy = wy - ey * h; d = min(d, ux * ux + uy * uy); }
        // inside test: count edges to the outside of (q, y)
        if ((a[1] > y) !== (b[1] > y) && q < (ex * (y - a[1])) / ey + a[0]) s = -s;
      }
      return s * sqrt(d) * k;
    }, b: [cx - R * sx, cy + y0, cz - R * sz, cx + R * sx, cy + y1, cz + R * sz], c: true,
  };
}
/** Everything on the negative side of a plane through c with outward normal n. */
export function half(c: V, n: V): Sd {
  const l = hypot(...n), a = n[0] / l, b = n[1] / l, d = n[2] / l, w = c[0] * a + c[1] * b + c[2] * d;
  return { f: (x, y, z) => x * a + y * b + z * d - w, b: [-9, -9, -9, 9, 9, 9] };
}
export const fn = (f: Fn, b: Sd['b']): Sd => ({ f, b, c: true });

// ------------------------------------------------------------------------------------------------ combining
const uni = (a: Sd['b'], b: Sd['b'], k = 0): Sd['b'] => [min(a[0], b[0]) - k, min(a[1], b[1]) - k, min(a[2], b[2]) - k, max(a[3], b[3]) + k, max(a[4], b[4]) + k, max(a[5], b[5]) + k];
const far = (b: Sd['b'], x: number, y: number, z: number): number => {
  const dx = max(b[0] - x, 0, x - b[3]), dy = max(b[1] - y, 0, y - b[4]), dz = max(b[2] - z, 0, z - b[5]);
  return sqrt(dx * dx + dy * dy + dz * dz);
};
/** Union with a soft blend of width k (0: a hard crease). Parts far from the point are skipped by their boxes. */
export function su(k: number, ...l: Sd[]): Sd {
  const n = l.length, fs = l.map((s) => s.f), bs = l.map((s) => s.b), skip = l.map((s) => !!s.c || n > 6);
  let b = l[0]!.b; for (const s of l) b = uni(b, s.b); b = uni(b, b, k * 0.3);
  return {
    c: true, b, f: (x, y, z) => {
      let d = 1e9;
      for (let i = 0; i < n; i++) {
        let q = -1; if (skip[i]) { q = far(bs[i]!, x, y, z); if (q > d + k) continue; }
        let e = fs[i]!(x, y, z); if (q > 0 && e < q) e = q; // never nearer than its box: keeps blends free of seams
        if (k > 0) { const h = k - abs(d - e); d = (d < e ? d : e) - (h > 0 ? (h * h) / (4 * k) : 0); } else if (e < d) d = e;
      }
      return d;
    },
  };
}
export const un = (...l: Sd[]): Sd => su(0, ...l);
/** a with b cut away (softly over k). */
export const cut = (a: Sd, b: Sd, k = 0): Sd => ({
  c: true, b: a.b, f: (x, y, z) => {
    const d = a.f(x, y, z);
    const q = b.b[0] > -8 ? far(b.b, x, y, z) : -1;
    if (q > k + max(0, -d)) return d;
    let e = -b.f(x, y, z); if (q > 0 && -e < q) e = -q;
    if (k <= 0) return max(d, e);
    const h = k - abs(d - e); return max(d, e) + (h > 0 ? (h * h) / (4 * k) : 0);
  },
});
export const both = (a: Sd, b: Sd, k = 0): Sd => ({
  c: true, b: [max(a.b[0], b.b[0]), max(a.b[1], b.b[1]), max(a.b[2], b.b[2]), min(a.b[3], b.b[3]), min(a.b[4], b.b[4]), min(a.b[5], b.b[5])],
  f: (x, y, z) => { const d = a.f(x, y, z), e = b.f(x, y, z); if (k <= 0) return max(d, e); const h = k - abs(d - e); return max(d, e) + (h > 0 ? (h * h) / (4 * k) : 0); },
});
/** Grow (r > 0) or shrink a shape: a garment is its body grown a little. */
export const grow = (a: Sd, r: number): Sd => ({ c: a.c, b: uni(a.b, a.b, max(0, r)), f: (x, y, z) => a.f(x, y, z) - r });
/** Push the surface out by g(x, y, z) (metres, up to `amp`), only worked out near the surface. */
export const push = (a: Sd, amp: number, g: Fn): Sd => ({ c: true, b: uni(a.b, a.b, amp), f: (x, y, z) => { const d = a.f(x, y, z); return d > amp * 3 || d < -amp * 3 ? d : d - g(x, y, z); } });
/** The shape and its mirror image across x = 0. */
export const mir = (a: Sd): Sd => ({ c: true, b: [min(a.b[0], -a.b[3]), a.b[1], a.b[2], max(a.b[3], -a.b[0]), a.b[4], a.b[5]], f: (x, y, z) => a.f(abs(x), y, z) });
export const flip = (a: Sd): Sd => ({ c: a.c, b: [-a.b[3], a.b[1], a.b[2], -a.b[0], a.b[4], a.b[5]], f: (x, y, z) => a.f(-x, y, z) });
/** Bend space before looking up the shape. The box grows by `amp`. */
export const warp = (a: Sd, amp: number, w: (p: V) => void): Sd => { const p: V = [0, 0, 0]; return { c: true, b: uni(a.b, a.b, amp), f: (x, y, z) => { p[0] = x; p[1] = y; p[2] = z; w(p); return a.f(p[0], p[1], p[2]); } }; };
/** Place a shape: turn by m, then move to t (scale s). */
export function put(a: Sd, t: V, m: M = [1, 0, 0, 0, 1, 0, 0, 0, 1], s = 1): Sd {
  const b: Sd['b'] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < 8; i++) { const v = mul(m, [a.b[i & 1 ? 3 : 0]! * s, a.b[i & 2 ? 4 : 1]! * s, a.b[i & 4 ? 5 : 2]! * s]); for (let j = 0; j < 3; j++) { b[j] = min(b[j]!, v[j]! + t[j]!); b[j + 3] = max(b[j + 3]!, v[j]! + t[j]!); } }
  const i = 1 / s;
  return { c: true, b, f: (x, y, z) => { x = (x - t[0]) * i; y = (y - t[1]) * i; z = (z - t[2]) * i; return a.f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z) * s; } };
}

// ------------------------------------------------------------------------------------------------ meshing
export interface Raw { pos: Float32Array; nor: Float32Array; idx: Uint32Array; n: number }
/** Grid step multiplier along an axis (1 = the cell size; larger = coarser there). */
export type Dens = (v: number) => number;
/** `shell`: how thin the shape gets where it is hollow. Two faces closer than two cells would be stitched together, so the
 *  cells are kept under half of it. */
export interface MeshOpt { cell: number; shell?: number; dx?: Dens; dy?: Dens; dz?: Dens; box?: Sd['b'] }

function axis(a: number, b: number, cell: number, d?: Dens): Float64Array {
  const l = [a]; let v = a;
  while (v < b) { v += cell * (d ? d(v) : 1); l.push(v); }
  while ((l.length - 1) % 4) { v += cell; l.push(v); }
  return Float64Array.from(l);
}
export function meshSd(s: Sd, o: MeshOpt): Raw {
  const f = s.f, c = o.cell, bb = o.box ?? s.b, p = c * 1.6;
  const X = axis(bb[0] - p, bb[3] + p, c, o.dx), Y = axis(bb[1] - p, bb[4] + p, c, o.dy), Z = axis(bb[2] - p, bb[5] + p, c, o.dz);
  const nx = X.length, ny = Y.length, nz = Z.length, sy = nx, sz = nx * ny;
  const val = new Float32Array(nx * ny * nz).fill(NaN);
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const cells: number[] = [], pos: number[] = [];
  // coarse blocks of 4³ cells first: only those the surface may pass through are looked at closely
  const bx = (nx - 1) / 4, by = (ny - 1) / 4, bz = (nz - 1) / 4, seen = new Uint8Array(bx * by * bz), todo: number[] = [];
  const visit = (i: number, j: number, k: number): void => { if (i < 0 || j < 0 || k < 0 || i >= bx || j >= by || k >= bz) return; const b = i + (j + k * by) * bx; if (!seen[b]) { seen[b] = 1; todo.push(b); } };
  for (let k = 0; k < nz - 1; k += 4) for (let j = 0; j < ny - 1; j += 4) for (let i = 0; i < nx - 1; i += 4) {
    const x0 = X[i]!, x1 = X[i + 4]!, y0 = Y[j]!, y1 = Y[j + 4]!, z0 = Z[k]!, z1 = Z[k + 4]!;
    if (abs(f((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) <= hypot(x1 - x0, y1 - y0, z1 - z0) / 2 * 1.45) visit(i / 4, j / 4, k / 4);
  }
  // then wherever the surface leaves a block it is followed into the next, so a steep shape can't lose a piece
  const leaves = (at: number, u: number, v: number): boolean => { const s = val[at]! < 0; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (val[at + a * u + b * v]! < 0 !== s) return true; return false; };
  while (todo.length) {
    const b = todo.pop()!, i = (b % bx) * 4, j = (((b / bx) | 0) % by) * 4, k = ((b / (bx * by)) | 0) * 4;
    for (let kk = k; kk <= k + 4; kk++) for (let jj = j; jj <= j + 4; jj++) for (let ii = i; ii <= i + 4; ii++) {
      const q = ii + jj * sy + kk * sz; if (val[q] !== val[q]) val[q] = f(X[ii]!, Y[jj]!, Z[kk]!);
    }
    const o0 = i + j * sy + k * sz, I = i / 4, J = j / 4, K = k / 4;
    if (leaves(o0, sy, sz)) visit(I - 1, J, K); if (leaves(o0 + 4, sy, sz)) visit(I + 1, J, K); if (leaves(o0, 1, sz)) visit(I, J - 1, K);
    if (leaves(o0 + 4 * sy, 1, sz)) visit(I, J + 1, K); if (leaves(o0, 1, sy)) visit(I, J, K - 1); if (leaves(o0 + 4 * sz, 1, sy)) visit(I, J, K + 1);
    for (let kk = k; kk < k + 4; kk++) for (let jj = j; jj < j + 4; jj++) for (let ii = i; ii < i + 4; ii++) {
      const q = ii + jj * sy + kk * sz;
      const v0 = val[q]!, v1 = val[q + 1]!, v2 = val[q + sy]!, v3 = val[q + sy + 1]!, v4 = val[q + sz]!, v5 = val[q + sz + 1]!, v6 = val[q + sz + sy]!, v7 = val[q + sz + sy + 1]!;
      const m = (v0 < 0 ? 1 : 0) + (v1 < 0 ? 1 : 0) + (v2 < 0 ? 1 : 0) + (v3 < 0 ? 1 : 0) + (v4 < 0 ? 1 : 0) + (v5 < 0 ? 1 : 0) + (v6 < 0 ? 1 : 0) + (v7 < 0 ? 1 : 0);
      if (m === 0 || m === 8) continue;
      let sx = 0, syy = 0, szz = 0, cnt = 0;
      const e = (a: number, b: number, ax: number, ay: number, az: number, d: number) => {
        if (a < 0 === b < 0) return; const t = a / (a - b);
        sx += ax + (d === 0 ? t : 0); syy += ay + (d === 1 ? t : 0); szz += az + (d === 2 ? t : 0); cnt++;
      };
      e(v0, v1, 0, 0, 0, 0); e(v2, v3, 0, 1, 0, 0); e(v4, v5, 0, 0, 1, 0); e(v6, v7, 0, 1, 1, 0);
      e(v0, v2, 0, 0, 0, 1); e(v1, v3, 1, 0, 0, 1); e(v4, v6, 0, 0, 1, 1); e(v5, v7, 1, 0, 1, 1);
      e(v0, v4, 0, 0, 0, 2); e(v1, v5, 1, 0, 0, 2); e(v2, v6, 0, 1, 0, 2); e(v3, v7, 1, 1, 0, 2);
      vid[q] = pos.length / 3; cells.push(ii, jj, kk);
      pos.push(mix(X[ii]!, X[ii + 1]!, sx / cnt), mix(Y[jj]!, Y[jj + 1]!, syy / cnt), mix(Z[kk]!, Z[kk + 1]!, szz / cnt));
    }
  }
  const n = pos.length / 3, P = Float32Array.from(pos), N = new Float32Array(n * 3);
  // settle every vertex onto the true surface, and take its normal from the shape (finer than the triangles)
  const h = c * 0.35;
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!, gx = 0, gy = 0, gz = 0;
    for (let it = 0; it < 4; it++) {
      const a = f(x + h, y - h, z - h), b = f(x - h, y - h, z + h), d = f(x - h, y + h, z - h), e = f(x + h, y + h, z + h);
      gx = a - b - d + e; gy = -a - b + d + e; gz = -a + b - d + e;
      const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (it < 3) { const sl = max(0.35, l / (4 * h)), st = clamp((a + b + d + e) / 4 / sl, -c * 0.6, c * 0.6); x -= gx * st; y -= gy * st; z -= gz * st; }
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = gx; N[i * 3 + 1] = gy; N[i * 3 + 2] = gz;
  }
  const idx: number[] = [];
  const quad = (a: number, b: number, d: number, e: number, fl: boolean) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (!fl) { const t = b; b = e; e = t; }
    const q = (i: number, j: number) => (P[i * 3]! - P[j * 3]!) ** 2 + (P[i * 3 + 1]! - P[j * 3 + 1]!) ** 2 + (P[i * 3 + 2]! - P[j * 3 + 2]!) ** 2;
    if (q(a, d) <= q(b, e)) idx.push(a, b, d, a, d, e); else idx.push(a, b, e, b, d, e);
  };
  for (let m = 0; m < cells.length; m += 3) {
    const i = cells[m]!, j = cells[m + 1]!, k = cells[m + 2]!, q = i + j * sy + k * sz, v = val[q]! < 0;
    if (j && k && v !== val[q + 1]! < 0) quad(vid[q]!, vid[q - sy]!, vid[q - sy - sz]!, vid[q - sz]!, v);
    if (i && k && v !== val[q + sy]! < 0) quad(vid[q]!, vid[q - sz]!, vid[q - sz - 1]!, vid[q - 1]!, v);
    if (i && j && v !== val[q + sz]! < 0) quad(vid[q]!, vid[q - 1]!, vid[q - 1 - sy]!, vid[q - sy]!, v);
  }
  return { pos: P, nor: N, idx: Uint32Array.from(idx), n };
}

// ------------------------------------------------------------------------------------------------ edges and trims
/** The lines on a shape's surface where e crosses zero: a hem, the lip of a plate. Rough mesh, then walked back onto the shape. */
export function edgeLines(s: Sd, e: Fn, cell: number, step = 0.008, box?: Sd['b']): Line[] {
  const m = meshSd(s, { cell, ...(box ? { box } : {}) }), E = new Float32Array(m.n), P = m.pos; for (let i = 0; i < m.n; i++) E[i] = e(P[i * 3]!, P[i * 3 + 1]!, P[i * 3 + 2]!);
  const at = new Map<number, V>(), next = new Map<number, number[]>(), key = (a: number, b: number): number => (a < b ? a * m.n + b : b * m.n + a);
  const hit = (a: number, b: number): number => {
    const k = key(a, b); if (!at.has(k)) { let lo = E[a]! < 0 ? a : b, hi = lo === a ? b : a; const q = (t: number): V => [mix(P[lo * 3]!, P[hi * 3]!, t), mix(P[lo * 3 + 1]!, P[hi * 3 + 1]!, t), mix(P[lo * 3 + 2]!, P[hi * 3 + 2]!, t)]; let u = 0, v = 1; for (let i = 0; i < 9; i++) { const h = (u + v) / 2; if (e(...q(h)) < 0) u = h; else v = h; } at.set(k, q(u)); } return k;
  };
  for (let i = 0; i < m.idx.length; i += 3) { const t = [m.idx[i]!, m.idx[i + 1]!, m.idx[i + 2]!] as const, h: number[] = []; for (let j = 0; j < 3; j++) { const a = t[j]!, b = t[(j + 1) % 3]!; if (E[a]! < 0 !== E[b]! < 0) h.push(hit(a, b)); } if (h.length === 2) { for (const [a, b] of [[h[0]!, h[1]!], [h[1]!, h[0]!]] as const) { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); } } }
  const seen = new Set<number>(), out: Line[] = [];
  const walk = (k: number): number[] => { const c = [k]; seen.add(k); for (;;) { const n = next.get(c[c.length - 1]!)!.find((x) => !seen.has(x)); if (n === undefined) return c; seen.add(n); c.push(n); } };
  for (const loose of [true, false]) for (const [k, l] of next) {
    if (seen.has(k) || (loose && l.length !== 1)) continue; const c = walk(k), closed = !loose && c.length > 2; let p = c.map((x) => at.get(x)!);
    const n0 = p.length, id = (i: number, n: number): number => (closed ? (i + n) % n : clamp(i, 0, n - 1));
    for (let r = 0; r < 4; r++) p = p.map((q, i) => { const a = p[id(i - 1, n0)]!, b = p[id(i + 1, n0)]!; return [0, 1, 2].map((j) => q[j as 0] * 0.5 + (a[j as 0] + b[j as 0]) * 0.25) as V; });
    // even steps along the line
    const L = closed ? [...p, p[0]!] : p, d = [0]; for (let i = 1; i < L.length; i++) d.push(d[i - 1]! + hypot(L[i]![0] - L[i - 1]![0], L[i]![1] - L[i - 1]![1], L[i]![2] - L[i - 1]![2]));
    const len = d[d.length - 1]!; if (len < 0.05) continue; const n = max(6, Math.round(len / step)), o: V[] = []; let j = 0;
    for (let i = 0; i < (closed ? n : n + 1); i++) { const w = (i / n) * len; while (j < d.length - 2 && d[j + 1]! < w) j++; const u = (w - d[j]!) / max(1e-9, d[j + 1]! - d[j]!), a = L[j]!, b = L[j + 1]!; o.push([mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]); }
    out.push({ p: o, closed });
  }
  return out;
}
/** A flat ribbon (or, with w = h, a round cord) laid along lines on a shape's surface. */
export interface Line { p: V[]; closed: boolean; c?: V }
export function ribbon(lines: Line[], s: Sd, w: number, h: number, sides = 8, lift = 0.35): Raw {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], f = s.f, g = 0.004;
  for (const { p, closed, c: mid } of lines) {
    const n = p.length, base = pos.length / 3; let N = p.map(([x, y, z]) => { if (mid) { const l = hypot(x - mid[0], y - mid[1], z - mid[2]) || 1; return [(x - mid[0]) / l, (y - mid[1]) / l, (z - mid[2]) / l] as V; } const a = f(x + g, y, z) - f(x - g, y, z), b = f(x, y + g, z) - f(x, y - g, z), c = f(x, y, z + g) - f(x, y, z - g), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] as V; });
    const id = (i: number): number => (closed ? (i + n) % n : clamp(i, 0, n - 1)), on = p.map((q, i) => { const k = mid ? 0 : f(...q), m = N[i]!; return [q[0] - m[0] * k, q[1] - m[1] * k, q[2] - m[2] * k] as V; });
    for (let r = 0; r < 2; r++) N = N.map((m, i) => { const a = N[id(i - 1)]!, b = N[id(i + 1)]!, q = [m[0] * 2 + a[0] + b[0], m[1] * 2 + a[1] + b[1], m[2] * 2 + a[2] + b[2]], l = hypot(q[0]!, q[1]!, q[2]!) || 1; return [q[0]! / l, q[1]! / l, q[2]! / l]; });
    for (let i = 0; i < n; i++) {
      const a = on[id(i - 1)]!, b = on[id(i + 1)]!, q = on[i]!, m = N[i]!, tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; let bx = ty * m[2] - tz * m[1], by = tz * m[0] - tx * m[2], bz = tx * m[1] - ty * m[0]; const l = hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
      const end = closed ? 1 : sqrt(clamp(min(i, n - 1 - i) / 1.5, 0.02, 1)), W = w * end, H = h * end, u = h * lift;
      for (let j = 0; j < sides; j++) { const t = (j / sides) * Math.PI * 2, c = Math.cos(t), v = Math.sin(t); pos.push(q[0] + bx * c * W + m[0] * (v * H + u), q[1] + by * c * W + m[1] * (v * H + u), q[2] + bz * c * W + m[2] * (v * H + u)); const x = bx * c / w + m[0] * v / h, y = by * c / w + m[1] * v / h, z = bz * c / w + m[2] * v / h, k = hypot(x, y, z); nor.push(x / k, y / k, z / k); }
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < sides; j++) { const a = base + i * sides + j, b = base + i * sides + (j + 1) % sides, c = base + ((i + 1) % n) * sides + j, d = base + ((i + 1) % n) * sides + (j + 1) % sides; idx.push(a, b, c, b, d, c); }
  }
  return faced(pos, nor, idx);
}
/** Finish a mesh made by hand: its triangles face the way their normals point. */
function faced(pos: number[], nor: number[], idx: number[]): Raw {
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!, vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!, q = (j: 0 | 1 | 2): number => nor[a + j]! + nor[b + j]! + nor[c + j]!; if ((uy * vz - uz * vy) * q(0) + (uz * vx - ux * vz) * q(1) + (ux * vy - uy * vx) * q(2) < 0) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; } }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), n: pos.length / 3 };
}
const grad = (f: Fn, x: number, y: number, z: number, g: number): V => { const a = f(x + g, y, z) - f(x - g, y, z), b = f(x, y + g, z) - f(x, y - g, z), c = f(x, y, z + g) - f(x, y, z - g), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
/** Walk a point onto the surface of a shape (or `lift` above it). */
export function snap(s: Sd, p: V, lift = 0): V { let q: V = [...p]; for (let i = 0; i < 8; i++) { const d = s.f(q[0], q[1], q[2]) - lift; if (abs(d) < 0.0003) break; const g = grad(s.f, q[0], q[1], q[2], 0.0015); q = [q[0] - g[0] * d, q[1] - g[1] * d, q[2] - g[2] * d]; } return q; }
/** Edges sag into the shape, the middle rides `h` above it: how a strip of cloth or leather sits, from edge to edge. */
const STRIP: [number, number][] = [[-1, -0.3], [-1, 0.45], [-0.94, 0.86], [-0.84, 1], [-0.5, 1], [-0.17, 1], [0.17, 1], [0.5, 1], [0.84, 1], [0.94, 0.86], [1, 0.45], [1, -0.3]];
/** A strap laid along lines on a shape. Every point across it is set down on the surface, so it lies flat, wraps where the
 *  shape curves, and its edges are smooth and rounded however coarse the shape itself is. `wave` adds folds or a raised
 *  rim: (metres along, -1..1 across) → share of h. */
export function strap(lines: Line[], s: Sd, w: number, h: number, o: { wave?: (u: number, v: number) => number; g?: number } = {}): Raw {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], f = s.f, g = o.g ?? 0.005, prof = o.wave ? [...STRIP.slice(0, 4), ...Array.from({ length: 11 }, (_, i): [number, number] => [-0.7 + i * 0.14, 1]), ...STRIP.slice(8)] : STRIP, K = prof.length;
  for (const { p, closed } of lines) {
    const n = p.length, base = pos.length / 3, id = (i: number): number => (closed ? (i + n) % n : clamp(i, 0, n - 1)); let N = p.map((q) => grad(f, q[0], q[1], q[2], g));
    for (let r = 0; r < 3; r++) N = N.map((m, i) => { const a = N[id(i - 1)]!, b = N[id(i + 1)]!, q: V = [m[0] * 2 + a[0] + b[0], m[1] * 2 + a[1] + b[1], m[2] * 2 + a[2] + b[2]], l = hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l]; });
    let u = 0; const out: V[] = [];
    for (let i = 0; i < n; i++) {
      const a = p[id(i - 1)]!, b = p[id(i + 1)]!, q = p[i]!, m = N[i]!, t: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], bi: V = [t[1] * m[2] - t[2] * m[1], t[2] * m[0] - t[0] * m[2], t[0] * m[1] - t[1] * m[0]], l = hypot(...bi) || 1;
      if (i) u += hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1], q[2] - p[i - 1]![2]);
      const e = closed ? 1 : clamp(min(i, n - 1 - i) / 2, 0, 1), W = w * (0.86 + 0.14 * sqrt(e)), up = closed ? 1 : e > 0 ? 1 : -0.3;
      for (const [v, k] of prof) {
        const x: V = [q[0] + bi[0] / l * v * W, q[1] + bi[1] / l * v * W, q[2] + bi[2] / l * v * W]; let c = m;
        for (let r = 0; r < 3; r++) { const d = f(x[0], x[1], x[2]); c = grad(f, x[0], x[1], x[2], g); x[0] -= c[0] * d; x[1] -= c[1] * d; x[2] -= c[2] * d; }
        const H = h * min(k, up) * (k > 0 && o.wave ? max(0.15, 1 + o.wave(u, v)) : 1); out.push([x[0] + c[0] * H, x[1] + c[1] * H, x[2] + c[2] * H]);
      }
    }
    const at = (i: number, j: number): V => out[id(i) * K + clamp(j, 0, K - 1)]!;
    for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) {
      const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), x: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y: V = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], m: V = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = -(hypot(...m) || 1);
      pos.push(...at(i, j)); nor.push(m[0] / l, m[1] / l, m[2] / l);
    }
    const mid = (n >> 1) * K + (K >> 1), mm = N[n >> 1]!; if (nor[(base + mid) * 3]! * mm[0] + nor[(base + mid) * 3 + 1]! * mm[1] + nor[(base + mid) * 3 + 2]! * mm[2] < 0) for (let i = base * 3; i < nor.length; i++) nor[i] = -nor[i]!;
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < K - 1; j++) { const a = base + i * K + j, b = a + 1, c = base + ((i + 1) % n) * K + j, d = c + 1; idx.push(a, b, c, b, d, c); }
  }
  return faced(pos, nor, idx);
}
/** A line through a few points, laid on a shape. */
export const layLine = (s: Sd, p: V[], n = 40, lift = 0): Line => ({ closed: false, p: curve(p, n).map((q) => snap(s, q, lift)) });
/** A loop right round a shape: out from c in the plane of a and b, then in to the surface. */
export const ringOn = (s: Sd, c: V, a: V, b: V, R: number, n = 40): Line => ({ closed: true, p: Array.from({ length: n }, (_, i) => { const g = (i / n) * TAU, x = cos(g), y = sin(g), d: V = [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]; let q = R; for (let k = 0; k < 40; k++) { const e = s.f(c[0] + d[0] * q, c[1] + d[1] * q, c[2] + d[2] * q); q -= e * 0.85; if (abs(e) < 0.0003) break; } return [c[0] + d[0] * q, c[1] + d[1] * q, c[2] + d[2] * q] as V; }) });
/** The same line moved sideways across the surface by d. */
export const beside = (lines: Line[], s: Sd, d: number): Line[] => lines.map(({ p, closed }) => ({ closed, p: p.map((q, i) => { const n = p.length, a = p[closed ? (i + n - 1) % n : max(0, i - 1)]!, b = p[closed ? (i + 1) % n : min(n - 1, i + 1)]!, m = grad(s.f, q[0], q[1], q[2], 0.005), t: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], x: V = [t[1] * m[2] - t[2] * m[1], t[2] * m[0] - t[0] * m[2], t[0] * m[1] - t[1] * m[0]], l = hypot(...x) || 1; return snap(s, [q[0] + x[0] / l * d, q[1] + x[1] / l * d, q[2] + x[2] / l * d]); }) }));
/** Only the stretches of lines where `ok` holds. */
export function stretches(lines: Line[], ok: (p: V) => boolean): Line[] {
  const out: Line[] = []; for (const { p, closed } of lines) { const n = p.length; if (p.every(ok)) { out.push({ p, closed }); continue; } let s = 0; if (closed) while (s < n && ok(p[s]!)) s++; let c: V[] = []; for (let i = 0; i <= n; i++) { const q = i < n ? p[(s + i) % n]! : null; if (q && ok(q)) c.push(q); else { if (c.length > 5) out.push({ p: c, closed: false }); c = []; } } } return out;
}
/** Something worn round the neck, drawn as a line in cross-section ([outwards, up] from the neck's edge) and carried round
 *  it `t` thick, so every edge is round. `R(g)`: the neck's radius by angle (0 is the front); `y(g)` its height; `open`: half
 *  the gap at the front (radians), wider higher up by `splay`. */
export function neckwear(z0: number, R: (g: number) => number, y: (g: number) => number, prof: [number, number][], t: number, open = 0, splay = 0): Sd {
  let a = 9, b = -9, r = 0; for (const [o, u] of prof) { a = min(a, u); b = max(b, u); r = max(r, o); } let ya = 9, yb = -9, rm = 0; for (let i = 0; i < 24; i++) { const g = (i / 24) * TAU - PI; ya = min(ya, y(g)); yb = max(yb, y(g)); rm = max(rm, R(g)); } const B = rm + r + t * 2 + 0.004;
  return fn((x, Y, z) => {
    const g = Math.atan2(x, z - z0), q = hypot(x, z - z0) - R(g), u = Y - y(g); let d = 1e9;
    for (let i = 0; i < prof.length - 1; i++) { const p = prof[i]!, e = prof[i + 1]!, vx = e[0] - p[0], vy = e[1] - p[1], wx = q - p[0], wy = u - p[1], h = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy || 1), 0, 1); d = min(d, hypot(wx - vx * h, wy - vy * h)); }
    const gap = open ? max(0, open + splay * max(0, u - a) - abs(g)) * hypot(x, z - z0) : 0; return (hypot(d, gap) - t) * 0.9;
  }, [-B, ya + a - t * 2, z0 - B, B, yb + b + t * 2, z0 + B]);
}
/** A round loop as a line for `ribbon`: centre, radius, turned by M. */
export const loop = (c: V, R: number, M?: number[] | Float64Array, n = 30): Line => ({ closed: true, c, p: Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, x = Math.cos(t) * R, z = Math.sin(t) * R; return M ? [c[0] + M[0]! * x + M[2]! * z, c[1] + M[3]! * x + M[5]! * z, c[2] + M[6]! * x + M[8]! * z] as V : [c[0] + x, c[1], c[2] + z] as V; }) });
/** A mesh and its mirror image across x = 0. */
export function mirRaw(r: Raw): Raw {
  const pos = new Float32Array(r.n * 6), nor = new Float32Array(r.n * 6), idx = new Uint32Array(r.idx.length * 2); pos.set(r.pos); nor.set(r.nor); idx.set(r.idx);
  for (let i = 0; i < r.n * 3; i++) { const k = i % 3 === 0 ? -1 : 1; pos[r.n * 3 + i] = r.pos[i]! * k; nor[r.n * 3 + i] = r.nor[i]! * k; }
  for (let i = 0; i < r.idx.length; i += 3) { idx[r.idx.length + i] = r.idx[i]! + r.n; idx[r.idx.length + i + 1] = r.idx[i + 2]! + r.n; idx[r.idx.length + i + 2] = r.idx[i + 1]! + r.n; }
  return { pos, nor, idx, n: r.n * 2 };
}
