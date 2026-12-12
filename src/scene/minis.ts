// Sculpted miniatures for the board: every enemy kind and every wanderer is built procedurally from smooth organic
// parts (swept tubes, lathed shells, noise-deformed spheres), painted with vertex colours (dark-washed recesses,
// darker backs, lighter bellies, dry-brushed tops) and merged into at most three geometries per mini:
//   body  – MiniMats.skin  (MeshStandardMaterial, vertex colours + a canvas bump map for scales / skin grain)
//   glow  – MiniMats.glow  (MeshBasicMaterial, vertex colours × an atlas: a white cell for eyes / runes / flames, and
//           one cell per weak-zone set for the little body-silhouette plate on the front of each enemy base)
//   glass – MiniMats.glass (transparent standard material: jars, bottles, glass tusks, ghosts)
// Geometry is built once per kind and detail level and cached (two LODs: far ≤ ~800 triangles, near ≤ ~6k).
// Everything here is decoration: designs are our own; no model files are loaded.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EnemyDef, WandererDef, Zone } from '../core/types';

type V = [number, number, number];
/** Base top height in mini units (base radius 1). */
export const BT = 0.18;
/** Mini units → model units (enemy base radius 1 → 0.036, the board's E_BASE). */
export const MINI_UNIT = 0.036;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------- noise
function h3(x: number, y: number, z: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in [-1, 1]. */
export function vnoise(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => h3(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm = (x: number, y: number, z: number): number => vnoise(x, y, z) * 0.62 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.1;
const sm = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const spow = (x: number, e: number): number => Math.sign(x) * Math.abs(x) ** e;

// ---------------------------------------------------------------------------------------------------- paint
type Kind = 'skin' | 'glow' | 'glass';
interface Paint { col: number; belly?: number; back?: number; mot?: number; hl?: number; kind?: Kind; tex?: 'scale' | 'fine' | 'cloth' | 'none'; ao?: boolean; uv?: [number, number]; band?: [number, number, number] }
const P = (col: number, o: Omit<Paint, 'col'> = {}): Paint => ({ col, ...o });
const GLOW = (col: number): Paint => ({ col, kind: 'glow' });
const GLASS = (col: number): Paint => ({ col, kind: 'glass', tex: 'none' });
const BONE = P(0xe6dcc0, { tex: 'fine', hl: 0.25 });
const DARK = P(0x2a1c16, { tex: 'fine' });
const MOUTH = P(0x5a1414, { tex: 'none', hl: 0 });
const METAL = (c: number) => P(c, { tex: 'fine', hl: 0.45, mot: 0.1 });
const CLOTH = (c: number, o: Omit<Paint, 'col'> = {}) => P(c, { tex: 'cloth', hl: 0.18, ...o });

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _b = new THREE.Color();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();

/** Average the normals of vertices that share a position (sphere / lathe / tube seams). */
function smoothSeams(g: THREE.BufferGeometry): void {
  const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
  const map = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
    let l = map.get(k); if (!l) { l = []; map.set(k, l); } l.push(i);
  }
  for (const l of map.values()) {
    if (l.length < 2) continue;
    _n.set(0, 0, 0);
    for (const i of l) _n.x += n.getX(i), _n.y += n.getY(i), _n.z += n.getZ(i);
    _n.normalize();
    for (const i of l) n.setXYZ(i, _n.x, _n.y, _n.z);
  }
}

function xf(g: THREE.BufferGeometry, pos?: V, rot?: V, scl?: V): THREE.BufferGeometry {
  _e.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0);
  _q.setFromEuler(_e);
  _s.set(scl?.[0] ?? 1, scl?.[1] ?? 1, scl?.[2] ?? 1);
  _m.compose(_v.set(pos?.[0] ?? 0, pos?.[1] ?? 0, pos?.[2] ?? 0), _q, _s);
  g.applyMatrix4(_m);
  return g;
}

/** A sweep along a smooth curve through `pts` with radius r(t) (number, or values spread evenly over t), round ends. */
function sweepGeo(pts: V[], rf: (t: number) => number, radial: number, seg: number, sx = 1, sy = 1, caps = true): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal');
  const fr = curve.computeFrenetFrames(seg, false);
  const len = curve.getLength();
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const R = radial + 1;
  const pt = new THREE.Vector3();
  let rAvg = 0;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; curve.getPointAt(t, pt); const r = rf(t); rAvg += r / (seg + 1);
    const N = fr.normals[i]!, B = fr.binormals[i]!;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU, c = -Math.cos(a) * r * sx, s = Math.sin(a) * r * sy;
      pos.push(pt.x + N.x * c + B.x * s, pt.y + N.y * c + B.y * s, pt.z + N.z * c + B.z * s);
      uv.push(j / radial, t);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < radial; j++) {
    const a = i * R + j, b = (i + 1) * R + j, c = (i + 1) * R + j + 1, d = i * R + j + 1;
    idx.push(a, b, d, b, c, d);
  }
  if (caps) {
    const T0 = fr.tangents[0]!, T1 = fr.tangents[seg]!;
    curve.getPointAt(0, pt); const r0 = rf(0);
    const S = pos.length / 3; pos.push(pt.x - T0.x * r0 * 0.6, pt.y - T0.y * r0 * 0.6, pt.z - T0.z * r0 * 0.6); uv.push(0.5, 0);
    curve.getPointAt(1, pt); const r1 = rf(1);
    const E = pos.length / 3; pos.push(pt.x + T1.x * r1 * 0.6, pt.y + T1.y * r1 * 0.6, pt.z + T1.z * r1 * 0.6); uv.push(0.5, 1);
    for (let j = 0; j < radial; j++) { idx.push(S, j, j + 1); idx.push(E, seg * R + j + 1, seg * R + j); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // uv in mini units (round = circumference, along = length), so the bump grain has the same size everywhere
  for (let i = 0; i < uv.length; i += 2) { uv[i]! *= TAU * Math.max(0.02, rAvg); uv[i + 1]! *= len; }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
const radiusFn = (r: number | number[], bulge = 0): ((t: number) => number) => {
  if (typeof r === 'number') return (t) => r + bulge * Math.sin(Math.PI * t);
  const n = r.length - 1;
  return (t) => { const f = t * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return r[i]! + (r[i + 1]! - r[i]!) * k + bulge * Math.sin(Math.PI * t); };
};

// ---------------------------------------------------------------------------------------------------- sculpt
interface Part { g: THREE.BufferGeometry; p: Paint }
export interface MiniGeo { body: THREE.BufferGeometry; glow: THREE.BufferGeometry | null; glass: THREE.BufferGeometry | null; tris: number; radius: number; height: number }

class Sculpt {
  readonly parts: Part[] = [];
  constructor(readonly hi: boolean, readonly seed: number) {}
  seg(n: number, min = 3): number { return this.hi ? Math.max(min, Math.round(n * 0.72)) : Math.max(min, Math.round(n * 0.26)); }
  /** Far view: tiny details are dropped. */
  skip(r: number): boolean { return !this.hi && r < 0.06; }
  add(g: THREE.BufferGeometry, p: Paint): void { this.parts.push({ g, p }); }
  tube(pts: V[], r: number | number[], p: Paint, o: { rad?: number; seg?: number; bulge?: number; sx?: number; sy?: number; caps?: boolean } = {}): void {
    const seg = this.seg(o.seg ?? Math.max(6, pts.length * 4), 2), rad = this.seg(o.rad ?? 12, 4);
    const g = sweepGeo(pts, radiusFn(r, o.bulge), rad, seg, o.sx, o.sy, o.caps ?? true);
    this.fin(g, p);
  }
  /** A tapered spike from `a` to `b` (horn, claw, tooth, thorn). */
  spike(a: V, b: V, r: number, p: Paint, bend?: V): void {
    if (this.skip(r)) return;
    const pts: V[] = bend ? [a, [(a[0] + b[0]) / 2 + bend[0], (a[1] + b[1]) / 2 + bend[1], (a[2] + b[2]) / 2 + bend[2]], b] : [a, b];
    this.tube(pts, [r, r * 0.55, r * 0.05], p, { rad: 6, seg: bend ? 6 : 3 });
  }
  blob(c: V, r: V, p: Paint, o: { rot?: V; n?: number; f?: number; w?: number; h?: number; sq?: number; fn?: (v: THREE.Vector3) => void } = {}): void {
    if (p.kind !== 'glow' && this.skip(Math.max(r[0], r[1], r[2]))) return;
    const g = new THREE.SphereGeometry(1, this.seg(o.w ?? 16, 6), this.seg(o.h ?? 12, 3));
    const pa = g.attributes.position as THREE.BufferAttribute;
    const n = o.n ?? 0.05, f = o.f ?? 2.2, sd = this.seed * 7.31 + this.parts.length * 3.7;
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i);
      if (o.sq) _v.set(spow(_v.x, o.sq), spow(_v.y, o.sq), spow(_v.z, o.sq));
      const d = 1 + n * fbm(_v.x * f + sd, _v.y * f, _v.z * f - sd);
      _v.multiplyScalar(d).multiply(_s.set(r[0], r[1], r[2]));
      o.fn?.(_v);
      pa.setXYZ(i, _v.x, _v.y, _v.z);
    }
    const ra = (r[0] + r[1] + r[2]) / 3, ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * TAU * ra, ua.getY(i) * Math.PI * ra);
    xf(g, c, o.rot);
    this.fin(g, p);
  }
  lathe(prof: [number, number][], p: Paint, o: { pos?: V; rot?: V; scl?: V; segs?: number; fn?: (v: THREE.Vector3) => void } = {}): void {
    const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), this.seg(o.segs ?? 20, 6));
    if (o.fn) { const pa = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pa.count; i++) { _v.fromBufferAttribute(pa, i); o.fn(_v); pa.setXYZ(i, _v.x, _v.y, _v.z); } }
    let rm = 0; for (const [x] of prof) rm = Math.max(rm, x);
    const ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * TAU * rm, ua.getY(i) * 1.2);
    xf(g, o.pos, o.rot, o.scl);
    this.fin(g, p);
  }
  torus(c: V, R: number, r: number, p: Paint, o: { rot?: V; arc?: number; seg?: number } = {}): void {
    const g = new THREE.TorusGeometry(R, r, this.seg(8, 4), this.seg(o.seg ?? 24, 8), o.arc ?? TAU);
    const ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * TAU * R, ua.getY(i) * TAU * r);
    xf(g, c, o.rot ?? [Math.PI / 2, 0, 0]);
    this.fin(g, p);
  }
  private fin(g: THREE.BufferGeometry, p: Paint): void {
    g.computeVertexNormals();
    smoothSeams(g);
    this.add(g, p);
  }
  mir(fn: (s: number) => void): void { fn(1); fn(-1); }
  eyes(c: V, dx: number, r: number, col = 0xffc83a): void { this.mir((s) => this.blob([c[0] + s * dx, c[1], c[2]], [r, r, r * 0.8], GLOW(col), { n: 0, w: 8, h: 6 })); }
  /** A row of `n` teeth along a→b, each pointing `dir`. Detailed only. */
  teeth(a: V, b: V, n: number, len: number, dir: V, p: Paint = BONE): void {
    if (!this.hi) return;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const q: V = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const l = len * (i % 3 === 0 ? 1.4 : 1);
      this.spike(q, [q[0] + dir[0] * l, q[1] + dir[1] * l, q[2] + dir[2] * l], l * 0.32, p);
    }
  }
  /** Three curved claws at a foot pointing forward (+z rotated by yaw). Detailed only. */
  claws(at: V, r: number, yaw = 0, p: Paint = BONE): void {
    if (!this.hi) return;
    for (let k = -1; k <= 1; k++) {
      const a = yaw + k * 0.45, dx = Math.sin(a), dz = Math.cos(a);
      this.spike([at[0] + dx * r * 0.7, at[1], at[2] + dz * r * 0.7], [at[0] + dx * r * 1.7, at[1] - r * 0.35, at[2] + dz * r * 1.7], r * 0.28, p, [0, r * 0.25, 0]);
    }
  }

  /** Paint and merge everything; scale mini units → model units. */
  build(scale: number, radius: number): MiniGeo {
    const lists: Record<Kind, THREE.BufferGeometry[]> = { skin: [], glow: [], glass: [] };
    let pi = 0, top = 0;
    for (const { g, p } of this.parts) {
      pi++;
      const kind = p.kind ?? 'skin';
      paintPart(g, p, this.seed + pi * 13.1, kind);
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n);
      if (!g.index) g.setIndex([...Array(g.attributes.position!.count).keys()]);
      g.computeBoundingBox(); top = Math.max(top, g.boundingBox!.max.y);
      lists[kind].push(g);
    }
    const merge = (l: THREE.BufferGeometry[]): THREE.BufferGeometry | null => {
      if (!l.length) return null;
      const m = mergeGeometries(l, false);
      for (const g of l) g.dispose();
      if (!m) return null;
      m.scale(scale, scale, scale);
      m.computeBoundingSphere();
      return m;
    };
    const body = merge(lists.skin)!, glow = merge(lists.glow), glass = merge(lists.glass);
    const tri = (g: THREE.BufferGeometry | null) => (g ? g.index!.count / 3 : 0);
    return { body, glow, glass, tris: tri(body) + tri(glow) + tri(glass), radius: radius * scale, height: top * scale };
  }
}

const _lin = new THREE.Color();
function paintPart(g: THREE.BufferGeometry, p: Paint, seed: number, kind: Kind): void {
  const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
  const n = pos.count, out = new Float32Array(n * 3);
  _c.setHex(p.col); if (p.belly !== undefined) _b.setHex(p.belly);
  const mot = p.mot ?? 0.2, hl = p.hl ?? 0.2, back = p.back ?? 0, ao = p.ao ?? true;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i);
    let r = _c.r, gg = _c.g, b = _c.b;
    if (kind === 'skin') {
      if (p.belly !== undefined) { const k = sm(0.05, 0.75, -ny); r += (_b.r - r) * k; gg += (_b.g - gg) * k; b += (_b.b - b) * k; }
      if (back) { const k = 1 - back * Math.max(0, ny); r *= k; gg *= k; b *= k; }
      const m = 1 + mot * fbm(x * 6 + seed, y * 6, z * 6 - seed);
      const a = ao ? 0.5 + 0.5 * sm(BT - 0.02, BT + 0.55, y) : 1;
      const h = hl * Math.max(0, ny) ** 2 * (0.65 + 0.35 * vnoise(x * 11, y * 11 + seed, z * 11));
      r = r * m * a; gg = gg * m * a; b = b * m * a;
      r += (0.75 - r) * h; gg += (0.7 - gg) * h; b += (0.62 - b) * h;
      if (p.band && y >= p.band[0] && y <= p.band[1]) { _lin.setHex(p.band[2]); const k = 1 + 0.25 * Math.max(0, ny); r = _lin.r * k; gg = _lin.g * k; b = _lin.b * k; }
    } else if (kind === 'glass') {
      const k = 0.85 + 0.25 * Math.max(0, ny); r *= k; gg *= k; b *= k;
    }
    out[i * 3] = r; out[i * 3 + 1] = gg; out[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  const ua = g.attributes.uv as THREE.BufferAttribute;
  if (kind === 'glow') {
    // white cell of the atlas (or the part's own cell, e.g. the weak plate)
    if (!p.uv) for (let i = 0; i < ua.count; i++) ua.setXY(i, 0.125, 0.875);
  } else {
    const k = p.tex === 'none' || p.tex === 'cloth' ? 0 : p.tex === 'fine' ? 0.5 : 1.6;
    for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * k, ua.getY(i) * k);
  }

}

// ---------------------------------------------------------------------------------------------------- bases
const ZBIT: Record<Zone, number> = { head: 1, body: 2, arms: 4, legs: 8 };
export const weakMask = (w: Zone[]): number => w.reduce((m, z) => m | ZBIT[z], 0);
function base(s: Sculpt, R: number, rim: number, ground: number, plate: number | null): void {
  // bevelled base; the rim band (faction / boss / monster colour) is painted on its side
  s.lathe([[0, 0], [R * 0.97, 0], [R, 0.02], [R + 0.02, 0.07], [R + 0.025, 0.085], [R + 0.025, 0.13], [R + 0.015, 0.145], [R * 0.95, BT], [0, BT]],
    P(0x1d1814, { ao: false, hl: 0.35, tex: 'fine', mot: 0.1, band: [0.078, 0.138, rim] }), { segs: 36 });
  // sculpted ground on the top: a low mound with pebbles
  if (s.hi) s.blob([0, BT - 0.02, 0], [R * 0.9, 0.07, R * 0.9], P(ground, { ao: false, hl: 0.3, mot: 0.35, tex: 'fine' }), { n: 0.25, f: 3, w: 18, h: 6 });
  if (s.hi) for (let i = 0; i < 6; i++) {
    const a = h3(s.seed, i, 1) * TAU, d = R * (0.45 + 0.35 * h3(s.seed, i, 2));
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z > R * 0.5 && Math.abs(x) < 0.4) continue;
    s.blob([x, BT + 0.04, z], [0.07, 0.05, 0.06], P(0x5a5048, { hl: 0.4, ao: false }), { n: 0.3, w: 6, h: 4 });
  }
  if (plate !== null) {
    // a little bronze tablet leaning on the front: the body silhouette, weak zones lit
    const t = 0.95, nY = Math.sin(t), nZ = Math.cos(t);
    s.blob([0, 0.13, R + 0.1], [0.27, 0.27, 0.06], METAL(0x6a4c2a), { rot: [-t, 0, 0], sq: 0.35, n: 0, w: 10, h: 8 });
    const g = new THREE.PlaneGeometry(0.42, 0.42);
    const col = plate % 4, row = Math.floor(plate / 4), u0 = col * 0.25, v0 = 1 - (row + 1) * 0.25;
    const ua = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < ua.count; i++) ua.setXY(i, u0 + 0.01 + ua.getX(i) * 0.23, v0 + 0.01 + ua.getY(i) * 0.23);
    xf(g, [0, 0.13 + nY * 0.062, R + 0.1 + nZ * 0.062], [-t, 0, 0]);
    g.computeVertexNormals();
    s.add(g, { col: 0xffffff, kind: 'glow', uv: [u0, v0] });
  }
}

// ---------------------------------------------------------------------------------------------------- rigs
interface QuadO { len: number; h: number; girth: number; hr: number; legR: number; col: number; belly: number; back?: number; tex?: Paint['tex'];
  sprawl?: number; neckUp?: number; neckFwd?: number; snout?: number; jaw?: number; tail?: V[]; tailR?: number; legs?: boolean; eye?: number; mot?: number }
interface QuadA { head: V; hr: number; snout: V; spine: (t: number) => V; jawTip: V }
/** A four-legged creature facing +z: torso sweep, muscled legs with claws, neck, head with snout and (optional) open jaw. */
function quad(s: Sculpt, o: QuadO): QuadA {
  const skin = P(o.col, { belly: o.belly, back: o.back ?? 0.35, tex: o.tex ?? 'scale', mot: o.mot });
  const L = o.len, H = o.h, G = o.girth;
  const spinePts: V[] = [[0, H * 0.96, -L / 2], [0, H * 1.04, -L * 0.17], [0, H * 1.08, L * 0.17], [0, H * 1.02, L / 2]];
  s.tube(spinePts, [G * 0.78, G * 0.98, G * 1.05, G * 0.9], skin, { rad: 16, seg: 12, sy: 0.92 });
  const spine = (t: number): V => [0, H * (0.96 + 0.12 * Math.sin(Math.PI * t)) + G * 0.9, -L / 2 + L * t];
  const spr = o.sprawl ?? 0;
  if (o.legs !== false) for (const zs of [1, -1]) s.mir((x) => {
    const z = zs * L * 0.36, lr = o.legR * (zs < 0 ? 1.12 : 1);
    s.blob([x * G * 0.62, H * 0.92, z], [lr * 1.7, lr * 2.6, lr * 2.3], skin, { n: 0.08, w: 12, h: 9 });
    const knee: V = [x * (G * 0.7 + spr), (H + BT) * 0.5 + spr * 0.2, z + zs * 0.04 - (zs < 0 ? 0.08 : 0)];
    const foot: V = [x * (G * 0.62 + spr * 1.5), BT + lr * 0.7, z + 0.05];
    s.tube([[x * G * 0.62, H * 0.9, z], knee, foot], [lr * 1.4, lr * 0.95, lr * 0.85], skin, { rad: 9, seg: 8 });
    s.blob([foot[0], BT + lr * 0.45, foot[2] + lr * 0.3], [lr * 1.25, lr * 0.6, lr * 1.6], skin, { n: 0.05, w: 10, h: 6 });
    s.claws([foot[0], BT + lr * 0.4, foot[2] + lr * 0.9], lr * 0.9, x * 0.15);
  });
  const shoulder: V = [0, H * 1.05, L * 0.42];
  const head: V = [0, H + (o.neckUp ?? 0.25), L / 2 + (o.neckFwd ?? 0.25)];
  s.tube([shoulder, [0, (shoulder[1] + head[1]) / 2 + 0.05, (shoulder[2] + head[2]) / 2], head], [G * 0.8, G * 0.65, o.hr * 0.75], skin, { rad: 12, seg: 8 });
  const hr = o.hr;
  s.blob(head, [hr * 0.86, hr * 0.8, hr * 1.0], skin, { n: 0.06, w: 16, h: 12 });
  const sn = o.snout ?? 1;
  const snout: V = [0, head[1] - hr * 0.12, head[2] + hr * (0.75 + 0.35 * sn)];
  s.blob(snout, [hr * 0.6, hr * 0.48, hr * 0.62 * sn], skin, { n: 0.05, w: 14, h: 10 });
  // brow ridges
  s.mir((x) => s.blob([x * hr * 0.42, head[1] + hr * 0.45, head[2] + hr * 0.45], [hr * 0.32, hr * 0.16, hr * 0.3], skin, { n: 0.05, w: 8, h: 6, rot: [0.3, 0, x * 0.3] }));
  s.eyes([0, head[1] + hr * 0.28, head[2] + hr * 0.72], hr * 0.42, hr * 0.13, o.eye);
  let jawTip: V = snout;
  if (o.jaw) {
    const j = o.jaw;
    jawTip = [0, snout[1] - hr * (0.35 + j * 0.5), snout[2] + hr * 0.15];
    s.tube([[0, head[1] - hr * 0.45, head[2]], [0, jawTip[1] + hr * 0.08, (head[2] + jawTip[2]) / 2], jawTip], [hr * 0.5, hr * 0.42, hr * 0.28], P(o.col, { belly: o.belly, back: 0.3 }), { rad: 10, seg: 6, sx: 1, sy: 0.6 });
    s.blob([0, (snout[1] + jawTip[1]) / 2, snout[2] - hr * 0.1], [hr * 0.42, hr * 0.25 + j * hr * 0.15, hr * 0.55], MOUTH, { n: 0, w: 10, h: 8 });
    s.teeth([-hr * 0.38, snout[1] - hr * 0.35, snout[2] - hr * 0.15], [0, snout[1] - hr * 0.38, snout[2] + hr * 0.5], 4, hr * 0.18, [0, -1, 0]);
    s.teeth([hr * 0.38, snout[1] - hr * 0.35, snout[2] - hr * 0.15], [0.001, snout[1] - hr * 0.38, snout[2] + hr * 0.5], 4, hr * 0.18, [0, -1, 0]);
    s.teeth([-hr * 0.3, jawTip[1] + hr * 0.12, jawTip[2] - hr * 0.55], [hr * 0.3, jawTip[1] + hr * 0.12, jawTip[2] - hr * 0.55], 3, hr * 0.15, [0, 1, 0.2]);
  }
  if (o.tail) s.tube([[0, H, -L / 2], ...o.tail], [G * 0.6, o.tailR ?? G * 0.25, 0.02], skin, { rad: 10, seg: 14 });
  return { head, hr, snout, spine, jawTip };
}

interface HumO { col: number; skin: number; h?: number; bulk?: number; coat?: 'robe' | 'coat' | 'tunic' | 'none'; lh?: V; rh?: V; trim?: number; boots?: number; legCol?: number; armCol?: number; headCol?: number; noHead?: boolean; headR?: number }
interface HumA { head: V; hr: number; lh: V; rh: V; chest: V; hip: number }
/** A standing figure facing +z: legs and boots, torso, coat/robe skirt, belt, arms reaching to hand targets, head. */
function humanoid(s: Sculpt, o: HumO): HumA {
  const H = o.h ?? 1.6, k = o.bulk ?? 1;
  const cloth = CLOTH(o.col, { back: 0.15 }), skin = P(o.skin, { tex: 'fine', hl: 0.22 });
  const legC = CLOTH(o.legCol ?? 0x3a2e26), bootC = P(o.boots ?? 0x2a1c14, { tex: 'fine', hl: 0.35 });
  const hip = BT + H * 0.42, chestY = BT + H * 0.66, shY = BT + H * 0.76, neckY = BT + H * 0.8;
  s.mir((x) => {
    s.tube([[x * 0.11 * k, hip, 0], [x * 0.12 * k, BT + H * 0.22, 0.03], [x * 0.13 * k, BT + 0.08, 0]], [0.1 * k, 0.08 * k, 0.07 * k], legC, { rad: 9, seg: 6 });
    s.blob([x * 0.13 * k, BT + 0.06, 0.05], [0.085 * k, 0.07, 0.14 * k], bootC, { n: 0.03, w: 10, h: 7 });
  });
  // torso: chest and belly as a lathe, then the skirt / coat tails
  s.lathe([[0.001, hip - 0.04], [0.19 * k, hip - 0.02], [0.22 * k, hip + 0.1], [0.25 * k, chestY], [0.24 * k, shY - 0.03], [0.14 * k, neckY], [0.001, neckY + 0.02]], cloth, { scl: [1, 1, 0.8], segs: 18 });
  if (o.coat && o.coat !== 'none') {
    const lo = o.coat === 'robe' ? BT + 0.02 : o.coat === 'coat' ? BT + H * 0.16 : hip - H * 0.12;
    const flare = o.coat === 'robe' ? 0.36 : 0.3;
    s.lathe(([[0.2 * k, hip + 0.06], [0.25 * k, hip - 0.08], [flare * k, lo + 0.02], [flare * k * 0.97, lo], [0.001, lo + 0.005]] as [number, number][]).reverse(), CLOTH(o.col, { back: 0.15 }), {
      scl: [1, 1, 0.85], segs: 22,
      fn: (v) => { const a = Math.atan2(v.z, v.x); const w = 1 + 0.06 * Math.sin(a * 7) * sm(hip, lo, v.y); v.x *= w; v.z *= w; },
    });
  }
  s.torus([0, hip + 0.03, 0], 0.215 * k, 0.03, P(o.trim ?? 0x4a3020, { hl: 0.35, tex: 'fine' }), { rot: [Math.PI / 2, 0, 0] });
  const arm = CLOTH(o.armCol ?? o.col, { back: 0.1 });
  const lh: V = o.lh ?? [-0.3 * k, hip - 0.02, 0.12], rh: V = o.rh ?? [0.3 * k, hip - 0.02, 0.12];
  for (const [x, hand] of [[-1, lh], [1, rh]] as const) {
    const sh: V = [x * 0.27 * k, shY, 0];
    const el: V = [(sh[0] + hand[0]) / 2 + x * 0.08, (sh[1] + hand[1]) / 2 - 0.02, (sh[2] + hand[2]) / 2 - 0.06];
    s.blob(sh, [0.1 * k, 0.09 * k, 0.1 * k], arm, { n: 0.04, w: 10, h: 8 });
    s.tube([sh, el, hand], [0.075 * k, 0.062 * k, 0.055 * k], arm, { rad: 8, seg: 8 });
    s.blob(hand, [0.055 * k, 0.06 * k, 0.055 * k], skin, { n: 0.08, w: 8, h: 6 });
  }
  const hr = (o.headR ?? 0.15) * Math.sqrt(k);
  const head: V = [0, neckY + hr * 0.95, 0.02];
  if (!o.noHead) {
    s.blob(head, [hr * 0.92, hr, hr * 0.98], P(o.headCol ?? o.skin, { tex: 'fine', hl: 0.25 }), { n: 0.04, w: 14, h: 11 });
    s.blob([0, head[1] - hr * 0.05, head[2] + hr * 0.92], [hr * 0.16, hr * 0.22, hr * 0.18], P(o.headCol ?? o.skin, { tex: 'fine' }), { n: 0, w: 6, h: 5 });
  }
  return { head, hr, lh, rh, chest: [0, chestY, 0.18 * k], hip };
}

/** A skull: cranium, cheek bones, jaw and dark (or glowing) sockets. */
function skull(s: Sculpt, c: V, r: number, eye: number | null, rot: V = [0, 0, 0], open = 0): void {
  const bone = P(0xe2d8bc, { tex: 'fine', hl: 0.3, mot: 0.25 });
  const cy = Math.cos(rot[1]), sy = Math.sin(rot[1]);
  const at = (x: number, y: number, z: number): V => [c[0] + x * cy + z * sy, c[1] + y, c[2] - x * sy + z * cy];
  s.blob(c, [r * 0.9, r * 0.85, r], bone, { n: 0.04, w: 10, h: 8, rot });
  s.blob(at(0, -r * 0.55, r * 0.45), [r * 0.55, r * (0.32 + open * 0.2), r * 0.45], bone, { n: 0.03, w: 9, h: 6, rot });
  for (const x of [-1, 1]) {
    const e = at(x * r * 0.36, r * 0.02, r * 0.78);
    if (eye !== null) s.blob(e, [r * 0.2, r * 0.18, r * 0.12], GLOW(eye), { n: 0, w: 6, h: 5 });
    else s.blob(e, [r * 0.22, r * 0.2, r * 0.14], DARK, { n: 0, w: 6, h: 5 });
  }
  if (open > 0) s.blob(at(0, -r * 0.5, r * 0.75), [r * 0.3, r * 0.15 * open + 0.01, r * 0.1], DARK, { n: 0, w: 6, h: 5 });
}

function bottle(s: Sculpt, at: V, h: number, col: number, rot: V = [0, 0, 0], liquid = true): void {
  const r = h * 0.28;
  s.lathe([[0.001, 0], [r, 0], [r * 1.05, h * 0.5], [r * 0.35, h * 0.72], [r * 0.3, h * 0.95], [0.001, h]], GLASS(col), { pos: at, rot, segs: 10 });
  if (liquid) s.lathe([[0.001, 0.01], [r * 0.85, 0.01], [r * 0.9, h * 0.42], [0.001, h * 0.44]], GLOW(col), { pos: at, rot, segs: 8 });
  s.lathe([[0.001, h * 0.92], [r * 0.32, h * 0.92], [r * 0.3, h * 1.06], [0.001, h * 1.08]], P(0x7a5a3a), { pos: at, rot, segs: 6 });
}
function flame(s: Sculpt, at: V, r: number, col = 0xffa02a): void {
  s.blob([at[0], at[1] + r, at[2]], [r * 0.7, r * 1.5, r * 0.7], GLOW(col), { n: 0.15, f: 3, w: 8, h: 6, fn: (v) => { const k = (v.y / r + 1.5) / 3; v.x *= 1.2 - k * 0.7; v.z *= 1.2 - k * 0.7; } });
  s.blob([at[0], at[1] + r * 0.8, at[2]], [r * 0.4, r * 0.8, r * 0.4], GLOW(0xfff0a0), { n: 0, w: 6, h: 5 });
}

// ---------------------------------------------------------------------------------------------------- enemies
type Recipe = (s: Sculpt, col: number) => void;
const shade = (c: number, k: number): number => { _c.setHex(c); _c.multiplyScalar(k); return _c.getHex(); };
const mixc = (a: number, b: number, t: number): number => { _c.setHex(a); _b.setHex(b); _c.lerp(_b, t); return _c.getHex(); };

const RECIPES: { match: RegExp; boss?: boolean; ground?: number; make: Recipe }[] = [
  { match: /glass.?tusk|boar/i, make: (s, col) => {
    const a = quad(s, { len: 1.05, h: 0.62, girth: 0.38, hr: 0.3, legR: 0.075, col, belly: mixc(col, 0xe8c8a0, 0.45), back: 0.45, snout: 1.15, neckUp: 0.02, neckFwd: 0.12, jaw: 0.25, tail: [[0, 0.7, -0.72], [0, 0.55, -0.78]], tailR: 0.03, tex: 'fine' });
    // bristly ridge down the back
    for (let i = 0; i < (s.hi ? 12 : 5); i++) { const t = 0.12 + (i / (s.hi ? 11 : 4)) * 0.8, p = a.spine(t); s.spike([p[0], p[1] - 0.05, p[2]], [p[0], p[1] + 0.12, p[2] - 0.05], 0.035, P(shade(col, 0.45), { tex: 'fine' })); }
    // flat nose disc
    s.blob([0, a.snout[1] + 0.02, a.snout[2] + a.hr * 0.65], [a.hr * 0.42, a.hr * 0.34, 0.05], P(0x6a3a34, { tex: 'none' }), { n: 0 });
    if (s.hi) s.mir((x) => s.blob([x * 0.06, a.snout[1] + 0.03, a.snout[2] + a.hr * 0.69], [0.03, 0.04, 0.02], DARK, { n: 0, w: 6, h: 5 }));
    // crystalline tusks: faceted glass, curling up and out
    s.mir((x) => {
      const r: V = [x * a.hr * 0.45, a.snout[1] - a.hr * 0.25, a.snout[2]];
      s.tube([r, [r[0] + x * 0.12, r[1] + 0.02, r[2] + 0.12], [r[0] + x * 0.18, r[1] + 0.22, r[2] + 0.16]], [0.085, 0.06, 0.006], GLASS(0xbdf4ff), { rad: 6, seg: 6 });
      s.tube([r, [r[0] + x * 0.12, r[1] + 0.02, r[2] + 0.12], [r[0] + x * 0.18, r[1] + 0.22, r[2] + 0.16]], [0.04, 0.028, 0.003], GLOW(0x7ae8ff), { rad: 4, seg: 4 });
    });
    // ears
    s.mir((x) => s.spike([x * a.hr * 0.5, a.head[1] + a.hr * 0.6, a.head[2] - a.hr * 0.2], [x * a.hr * 0.95, a.head[1] + a.hr * 1.05, a.head[2] - a.hr * 0.25], 0.07, P(shade(col, 0.8))));
  } },
  { match: /cinder.?wyrm|salamander/i, boss: true, ground: 0x3a2018, make: (s, col) => {
    const belly = 0xffc25a;
    const a = quad(s, { len: 1.5, h: 0.5, girth: 0.33, hr: 0.3, legR: 0.075, col, belly, back: 0.6, sprawl: 0.22, neckUp: 0.38, neckFwd: 0.32, snout: 1.35, jaw: 0.9,
      tail: [[0.25, 0.4, -1.0], [0.75, BT + 0.1, -0.8], [1.0, BT + 0.08, -0.25], [0.9, BT + 0.06, 0.15]], tailR: 0.05, eye: 0xfff07a });
    // back spines (frill) and ember cracks glowing between the scales
    const n = s.hi ? 14 : 6;
    for (let i = 0; i < n; i++) {
      const t = 0.02 + (i / (n - 1)) * 0.95, p = a.spine(t), hgt = 0.1 + 0.1 * Math.sin(Math.PI * t);
      s.spike([p[0], p[1] - 0.06, p[2]], [p[0], p[1] + hgt, p[2] - 0.08], 0.05, P(shade(col, 0.35), { tex: 'fine', hl: 0.3 }), [0, 0.02, 0.02]);
      if (s.hi && i % 2 === 0) s.mir((x) => s.blob([x * 0.16, p[1] - 0.12, p[2]], [0.04, 0.02, 0.07], GLOW(0xffa020), { n: 0.3, w: 6, h: 4, rot: [0, 0, x * 0.7] }));
    }
    // swept-back horns and cheek frills
    s.mir((x) => {
      s.spike([x * a.hr * 0.45, a.head[1] + a.hr * 0.5, a.head[2] - a.hr * 0.2], [x * a.hr * 1.2, a.head[1] + a.hr * 1.1, a.head[2] - a.hr * 1.6], 0.07, BONE, [x * 0.05, 0.12, 0]);
      s.spike([x * a.hr * 0.8, a.head[1] - a.hr * 0.1, a.head[2] - a.hr * 0.3], [x * a.hr * 1.5, a.head[1] - a.hr * 0.1, a.head[2] - a.hr * 0.9], 0.05, P(shade(col, 0.5)));
    });
    // a flicker of fire in the throat
    s.blob([0, (a.snout[1] + a.jawTip[1]) / 2, a.snout[2] - 0.05], [0.08, 0.06, 0.08], GLOW(0xffd040), { n: 0.2 });
  } },
  { match: /pickled|bear/i, ground: 0x3a3a28, make: (s, col) => {
    // a hulking bear sitting up inside a cracked brine jar
    const fur = P(col, { belly: mixc(col, 0xd8d8a0, 0.35), back: 0.35, tex: 'fine', mot: 0.35 });
    s.blob([0, BT + 0.45, -0.05], [0.42, 0.45, 0.38], fur, { n: 0.08, f: 3 });
    s.blob([0, BT + 0.92, 0.02], [0.33, 0.3, 0.3], fur, { n: 0.08, f: 3 });
    const hd: V = [0, BT + 1.25, 0.08];
    s.blob(hd, [0.24, 0.21, 0.22], fur, { n: 0.06 });
    s.blob([0, hd[1] - 0.05, hd[2] + 0.2], [0.12, 0.1, 0.13], P(mixc(col, 0xd8c890, 0.4), { tex: 'fine' }));
    s.blob([0, hd[1] - 0.01, hd[2] + 0.32], [0.05, 0.035, 0.03], DARK, { n: 0 });
    s.blob([0, hd[1] - 0.12, hd[2] + 0.22], [0.08, 0.04, 0.06], MOUTH, { n: 0 });
    s.teeth([-0.06, hd[1] - 0.09, hd[2] + 0.27], [0.06, hd[1] - 0.09, hd[2] + 0.27], 4, 0.04, [0, -1, 0]);
    s.mir((x) => s.blob([x * 0.17, hd[1] + 0.18, hd[2] - 0.04], [0.07, 0.07, 0.04], fur, { n: 0 }));
    s.eyes([0, hd[1] + 0.06, hd[2] + 0.18], 0.1, 0.035, 0xf4f8d0);
    // arms clawing at the rim, legs
    s.mir((x) => {
      s.tube([[x * 0.3, BT + 0.95, 0], [x * 0.45, BT + 1.05, 0.15], [x * 0.38, BT + 1.12, 0.36]], [0.11, 0.09, 0.08], fur, { rad: 10 });
      s.blob([x * 0.38, BT + 1.12, 0.38], [0.09, 0.07, 0.1], fur);
      s.claws([x * 0.38, BT + 1.12, 0.44], 0.06, 0, BONE);
      s.tube([[x * 0.25, BT + 0.3, 0.05], [x * 0.3, BT + 0.15, 0.3]], [0.13, 0.1], fur, { rad: 10 });
    });
    // the jar: thick glass with a jagged broken top, brine inside, and a fallen lid
    const jag = (v: THREE.Vector3) => { if (v.y > BT + 0.9) v.y -= (0.5 + 0.5 * Math.sin(Math.atan2(v.z, v.x) * 5)) * 0.32; };
    s.lathe([[0.001, BT + 0.01], [0.52, BT + 0.01], [0.6, BT + 0.1], [0.62, BT + 0.75], [0.55, BT + 1.05], [0.53, BT + 1.12]], GLASS(0xcfe8b0), { segs: 26, fn: jag });
    s.lathe([[0.001, BT + 0.02], [0.57, BT + 0.02], [0.59, BT + 0.62], [0.001, BT + 0.64]], GLASS(0x9ab040), { segs: 20 });
    s.torus([0, BT + 0.1, 0], 0.6, 0.03, GLASS(0xdff0c8), { seg: 26 });
    s.lathe([[0.001, 0], [0.3, 0], [0.3, 0.05], [0.18, 0.08], [0.001, 0.09]], METAL(0x7a6a4a), { pos: [0.72, BT + 0.15, -0.35], rot: [0.2, 0, 1.2], segs: 14 });
    if (s.hi) for (let i = 0; i < 5; i++) s.blob([Math.cos(i * 1.7) * 0.4, BT + 0.25 + i * 0.12, Math.sin(i * 1.7) * 0.4], [0.025, 0.025, 0.025], GLASS(0xffffe0), { n: 0, w: 6, h: 4 });
  } },
  { match: /bramble|hound/i, ground: 0x2a3a1a, make: (s, col) => {
    // a dog-shaped thicket: twisted vine body, thorns everywhere, leafy tufts, glowing eyes
    const a = quad(s, { len: 1.0, h: 0.62, girth: 0.28, hr: 0.24, legR: 0.06, col, belly: shade(col, 0.8), back: 0.25, snout: 1.4, neckUp: 0.28, neckFwd: 0.2, jaw: 0.7,
      tail: [[0, 0.95, -0.7], [0, 1.15, -0.62]], tailR: 0.04, tex: 'fine', mot: 0.45, eye: 0xd8ff6a });
    const vine = P(0x5a4026, { tex: 'fine', hl: 0.3 });
    const n = s.hi ? 7 : 2;
    for (let i = 0; i < n; i++) {
      const ph = i * 0.9;
      const pts: V[] = []; for (let k = 0; k <= 6; k++) { const t = k / 6, p = a.spine(t); pts.push([Math.cos(ph + t * 9) * 0.27, p[1] - 0.25 + Math.sin(ph + t * 9) * 0.2, p[2]]); }
      s.tube(pts, 0.03, vine, { rad: 5, seg: 18 });
    }
    const thorns = s.hi ? 26 : 8;
    for (let i = 0; i < thorns; i++) {
      const t = h3(i, 3, 7), ang = h3(i, 5, 1) * Math.PI - Math.PI / 2, p = a.spine(t);
      const base: V = [Math.sin(ang) * 0.28, p[1] - 0.25 + Math.cos(ang) * 0.24, p[2]];
      s.spike(base, [base[0] * 1.6, base[1] + Math.cos(ang) * 0.14 + 0.03, base[2] - 0.05], 0.025, P(0xd8c890, { tex: 'none' }));
    }
    for (let i = 0; i < (s.hi ? 9 : 3); i++) { const t = h3(i, 9, 2), p = a.spine(t); s.blob([(h3(i, 1, 1) - 0.5) * 0.4, p[1] - 0.05, p[2]], [0.09, 0.05, 0.08], P(0x6a9a3a, { mot: 0.5 }), { n: 0.3, f: 4, w: 8, h: 6 }); }
    s.mir((x) => s.spike([x * a.hr * 0.5, a.head[1] + a.hr * 0.6, a.head[2] - a.hr * 0.2], [x * a.hr * 0.9, a.head[1] + a.hr * 1.4, a.head[2] - a.hr * 0.5], 0.06, P(shade(col, 0.7))));
  } },
  { match: /moss.?wyrm|wyrm|dragon/i, boss: true, ground: 0x2e4420, make: (s, col) => {
    // a long mossy serpent-dragon coiled round its base, head reared up with an open mouth
    const skin = P(col, { belly: 0xd8d090, back: 0.45, tex: 'scale', mot: 0.4 });
    const pts: V[] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = -0.6 + t * TAU * 1.05, r = 0.95 - t * 0.55; pts.push([Math.cos(a) * r, BT + 0.15 + t * t * 0.5, Math.sin(a) * r]); }
    pts.push([0.05, BT + 0.95, 0.1], [0, BT + 1.35, 0.25]);
    s.tube(pts, [0.04, 0.12, 0.2, 0.24, 0.24, 0.22, 0.19, 0.17], skin, { rad: 16, seg: 60 });
    const hd: V = [0, BT + 1.48, 0.42], hr = 0.26;
    s.blob(hd, [hr * 0.9, hr * 0.75, hr * 1.1], skin, { n: 0.06 });
    s.blob([0, hd[1] - 0.04, hd[2] + hr * 1.1], [hr * 0.6, hr * 0.42, hr * 0.8], skin);
    const jaw: V = [0, hd[1] - hr * 0.95, hd[2] + hr * 1.3];
    s.tube([[0, hd[1] - hr * 0.5, hd[2]], jaw], [hr * 0.5, hr * 0.3], P(col, { belly: 0xd8d090, back: 0.3 }), { rad: 10, sy: 0.6 });
    s.blob([0, hd[1] - hr * 0.55, hd[2] + hr * 1.0], [hr * 0.42, hr * 0.3, hr * 0.6], MOUTH, { n: 0 });
    s.teeth([-hr * 0.4, hd[1] - hr * 0.35, hd[2] + hr * 0.7], [-0.01, hd[1] - hr * 0.4, hd[2] + hr * 1.7], 5, 0.05, [0, -1, 0]);
    s.teeth([hr * 0.4, hd[1] - hr * 0.35, hd[2] + hr * 0.7], [0.01, hd[1] - hr * 0.4, hd[2] + hr * 1.7], 5, 0.05, [0, -1, 0]);
    s.eyes([0, hd[1] + hr * 0.3, hd[2] + hr * 0.75], hr * 0.5, 0.04, 0xffe86a);
    s.mir((x) => {
      s.spike([x * hr * 0.5, hd[1] + hr * 0.5, hd[2] - hr * 0.3], [x * hr * 1.0, hd[1] + hr * 1.6, hd[2] - hr * 1.8], 0.08, P(0x5a4a30, { tex: 'fine' }), [x * 0.08, 0.15, 0]);
      s.spike([x * hr * 0.3, hd[1] + hr * 0.7, hd[2] - hr * 0.2], [x * hr * 0.45, hd[1] + hr * 1.3, hd[2] - hr * 0.9], 0.04, P(0x5a4a30), [0, 0.05, 0]);
    });
    // moss tufts and flowers along the back, little forelegs on the coil
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const tp = new THREE.Vector3();
    const nM = s.hi ? 18 : 6;
    for (let i = 0; i < nM; i++) {
      curve.getPointAt(0.08 + (i / nM) * 0.8, tp);
      s.blob([tp.x, tp.y + 0.17, tp.z], [0.1, 0.06, 0.1], P(0x4a7a2a, { mot: 0.6, hl: 0.35 }), { n: 0.35, f: 5, w: 8, h: 5 });
      if (s.hi && i % 3 === 1) s.blob([tp.x, tp.y + 0.24, tp.z], [0.035, 0.03, 0.035], GLOW([0xff8ac0, 0xfff07a, 0xb08aff][i % 3]!), { n: 0, w: 6, h: 4 });
    }
    s.mir((x) => {
      const sh: V = [x * 0.2, BT + 0.75, 0.3];
      s.tube([sh, [x * 0.38, BT + 0.5, 0.5], [x * 0.36, BT + 0.3, 0.62]], [0.07, 0.055, 0.05], skin, { rad: 8 });
      s.claws([x * 0.36, BT + 0.28, 0.66], 0.05, x * 0.2);
    });
  } },
  { match: /bottle.?breaker|scaveng/i, make: (s, col) => {
    const a = humanoid(s, { col, skin: 0xc89878, coat: 'tunic', rh: [0.32, BT + 1.6, -0.05], lh: [-0.3, BT + 0.75, 0.2], legCol: 0x4a3a2a });
    s.blob([0, a.head[1] + 0.03, a.head[2] - 0.02], [a.hr * 1.08, a.hr * 1.05, a.hr * 1.1], CLOTH(shade(col, 0.7)), { fn: (v) => { if (v.z > a.hr * 0.4 + 0.02 && v.y < a.head[1] + a.hr * 0.5) v.z = a.hr * 0.4 + 0.02 + (v.z - a.hr * 0.4 - 0.02) * 0.1; } });
    s.blob([0, a.head[1] - a.hr * 0.4, a.head[2] + a.hr * 0.7], [a.hr * 0.85, a.hr * 0.35, a.hr * 0.4], CLOTH(0x8a2a22));
    s.eyes([0, a.head[1] + 0.02, a.head[2] + a.hr * 0.85], a.hr * 0.35, 0.025, 0xffe0a0);
    bottle(s, [0.32, BT + 1.6, -0.05], 0.26, 0x6ad04a, [0.4, 0, -0.3]);
    // bandolier of bottles and a loot sack
    s.tube([[-0.22, BT + 1.25, 0.14], [0, BT + 1.05, 0.2], [0.22, BT + 0.8, 0.12]], 0.03, P(0x4a2a18), { rad: 5, caps: false });
    if (s.hi) for (let i = 0; i < 3; i++) bottle(s, [-0.13 + i * 0.12, BT + 1.12 - i * 0.12, 0.2], 0.12, [0xd06a4a, 0x4aa0d0, 0xd0c04a][i]!, [0.1, 0, 0.6], true);
    s.blob([-0.2, BT + 0.95, -0.28], [0.22, 0.26, 0.18], CLOTH(0x8a7a5a), { n: 0.12, f: 3 });
  } },
  { match: /ladle|brigand|smuggl/i, make: (s, col) => {
    const a = humanoid(s, { col, skin: 0xb88a6a, coat: 'coat', rh: [0.34, BT + 1.35, 0.25], lh: [-0.32, BT + 0.8, 0.15], trim: 0x2a1a10 });
    // wide-brim hat, bandana mask
    s.lathe([[0.001, 0], [0.34, 0], [0.32, 0.03], [0.15, 0.05], [0.14, 0.16], [0.001, 0.18]], CLOTH(0x2a2018), { pos: [0, a.head[1] + a.hr * 0.55, a.head[2]], rot: [-0.15, 0, 0.1], segs: 18 });
    s.blob([0, a.head[1] - a.hr * 0.35, a.head[2] + a.hr * 0.5], [a.hr * 0.95, a.hr * 0.5, a.hr * 0.65], CLOTH(0x7a2a2a));
    s.eyes([0, a.head[1] + 0.03, a.head[2] + a.hr * 0.88], a.hr * 0.35, 0.022, 0xfff0d0);
    // the ladle, raised like a club
    s.tube([[0.34, BT + 1.15, 0.18], [0.36, BT + 1.75, 0.38]], 0.022, METAL(0x9a9aa0), { rad: 6 });
    s.lathe([[0.001, 0], [0.12, 0.02], [0.13, 0.08], [0.11, 0.09], [0.001, 0.04]], METAL(0xa8a8b0), { pos: [0.36, BT + 1.78, 0.4], rot: [1.9, 0, 0], segs: 14 });
    // bandolier of unlabelled bottles
    s.tube([[0.22, BT + 1.25, 0.14], [0, BT + 1.05, 0.2], [-0.22, BT + 0.8, 0.12]], 0.03, P(0x3a2214), { rad: 5, caps: false });
    for (let i = 0; i < (s.hi ? 4 : 2); i++) bottle(s, [0.15 - i * 0.1, BT + 1.12 - i * 0.1, 0.2], 0.12, [0x9a4ad0, 0x4ad08a, 0xd08a4a, 0xd04a6a][i]!, [0.1, 0, -0.6]);
  } },
  { match: /ember.?wraith|wraith/i, ground: 0x241a16, make: (s, col) => {
    // a spiralling column of smoke rising off the base, a hollow cowl with ember eyes, clawed hands reaching out
    const smoke = P(0x3a3230, { tex: 'cloth', mot: 0.5, hl: 0.1 });
    const pts: V[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.sin(t * 7) * 0.18 * (1 - t), BT + t * 1.25, Math.cos(t * 7) * 0.12 * (1 - t) - 0.05]); }
    s.tube(pts, [0.06, 0.18, 0.3, 0.36, 0.32], smoke, { rad: 14, seg: 20, bulge: 0.02 });
    for (let i = 0; i < (s.hi ? 3 : 1); i++) { const a0 = i * 2.1; s.tube([[Math.cos(a0) * 0.3, BT + 0.05, Math.sin(a0) * 0.3], [Math.cos(a0 + 1) * 0.35, BT + 0.45, Math.sin(a0 + 1) * 0.3], [Math.cos(a0 + 2) * 0.2, BT + 0.9, Math.sin(a0 + 2) * 0.2]], [0.02, 0.07, 0.02], smoke, { rad: 7, seg: 12 }); }
    const hd: V = [0, BT + 1.5, 0.08];
    s.blob(hd, [0.26, 0.3, 0.26], smoke, { n: 0.1, fn: (v) => { if (v.z > 0.12) v.z = 0.12 + (v.z - 0.12) * 0.3; } });
    s.blob([0, hd[1] - 0.02, hd[2] + 0.13], [0.17, 0.2, 0.06], DARK, { n: 0 });
    s.eyes([0, hd[1], hd[2] + 0.17], 0.07, 0.04, 0xffb030);
    s.mir((x) => {
      s.tube([[x * 0.28, BT + 1.2, 0], [x * 0.5, BT + 1.05, 0.25], [x * 0.42, BT + 1.15, 0.5]], [0.08, 0.05, 0.03], smoke, { rad: 8 });
      for (let k = -1; k <= 1; k++) s.spike([x * 0.42, BT + 1.15, 0.5], [x * (0.44 + k * 0.05), BT + 1.08 + k * 0.04, 0.68], 0.018, GLOW(0xff7a2a), [0, 0.03, 0]);
    });
    // embers and glowing seams
    for (let i = 0; i < (s.hi ? 16 : 5); i++) s.blob([(h3(i, 2, 2) - 0.5) * 0.9, BT + 0.2 + h3(i, 3, 3) * 1.4, (h3(i, 4, 4) - 0.5) * 0.7], [0.025, 0.025, 0.025], GLOW(i % 3 ? col : 0xffe07a), { n: 0, w: 5, h: 4 });
    if (s.hi) for (let i = 0; i < 4; i++) s.tube([[Math.cos(i * 1.6) * 0.3, BT + 0.4 + i * 0.18, Math.sin(i * 1.6) * 0.25], [Math.cos(i * 1.6 + 0.4) * 0.33, BT + 0.5 + i * 0.18, Math.sin(i * 1.6 + 0.4) * 0.27]], 0.012, GLOW(col), { rad: 4, seg: 3 });
  } },
  { match: /enforcer|guild/i, make: (s, col) => {
    const a = humanoid(s, { col: 0x3a3a44, skin: 0xd0a080, coat: 'coat', bulk: 1.12, rh: [0.38, BT + 0.95, 0.3], lh: [-0.36, BT + 1.1, 0.3] });
    // glass-plated armour: chest plate, pauldrons, helm, all in faction glass
    s.blob([0, BT + 1.12, 0.12], [0.27, 0.27, 0.16], GLASS(col), { sq: 0.75 });
    s.mir((x) => s.blob([x * 0.3, BT + 1.28, 0], [0.14, 0.09, 0.14], GLASS(col), { rot: [0, 0, -x * 0.4] }));
    s.blob([0, a.head[1] + 0.03, a.head[2]], [a.hr * 1.12, a.hr * 1.05, a.hr * 1.12], GLASS(col), { fn: (v) => { if (v.y < a.hr * 0.1 && v.z > 0) v.z *= 0.15; } });
    s.blob([0, a.head[1] + a.hr * 0.7, a.head[2]], [0.04, 0.12, 0.16], METAL(0xc8a040));
    s.eyes([0, a.head[1] + 0.01, a.head[2] + a.hr * 0.85], a.hr * 0.35, 0.022, 0xa0fff0);
    // a potion for every argument, and a mace
    bottle(s, [-0.36, BT + 1.1, 0.33], 0.24, col, [0.1, 0, 0.15]);
    s.tube([[0.38, BT + 0.85, 0.28], [0.4, BT + 1.35, 0.45]], 0.022, P(0x3a2618), { rad: 6 });
    s.blob([0.4, BT + 1.42, 0.47], [0.09, 0.09, 0.09], METAL(0x8a8a90), { sq: 0.7 });
    if (s.hi) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) s.spike([0.4 + dx! * 0.07, BT + 1.42 + dy! * 0.07, 0.47], [0.4 + dx! * 0.14, BT + 1.42 + dy! * 0.14, 0.47], 0.03, METAL(0x9a9aa0));
    for (let i = 0; i < (s.hi ? 4 : 2); i++) bottle(s, [-0.18 + i * 0.12, a.hip - 0.12, 0.2], 0.11, [0x6ad0a0, 0xd06a9a, 0x6a9ad0, 0xd0d06a][i]!);
  } },
  { match: /zealot|ashen/i, make: (s, col) => {
    const a = humanoid(s, { col, skin: 0xc8a888, coat: 'robe', rh: [0.38, BT + 1.55, 0.15], lh: [-0.38, BT + 1.55, 0.15] });
    s.blob([0, a.head[1] + 0.04, a.head[2] - 0.03], [a.hr * 1.2, a.hr * 1.25, a.hr * 1.2], CLOTH(shade(col, 0.85)), { fn: (v) => { if (v.z > 0.05) v.z = 0.05 + (v.z - 0.05) * 0.15; } });
    s.blob([0, a.head[1] - 0.01, a.head[2] + 0.07], [a.hr * 0.72, a.hr * 0.82, 0.04], DARK, { n: 0 });
    s.eyes([0, a.head[1] + 0.02, a.head[2] + 0.1], a.hr * 0.3, 0.022, 0xff9a3a);
    // a torch in each hand
    s.mir((x) => {
      s.tube([[x * 0.38, BT + 1.42, 0.15], [x * 0.42, BT + 1.78, 0.2]], [0.025, 0.035], P(0x4a2a14), { rad: 6 });
      s.blob([x * 0.42, BT + 1.8, 0.2], [0.05, 0.05, 0.05], P(0x2a1a10), { n: 0.2 });
      flame(s, [x * 0.42, BT + 1.82, 0.2], 0.07);
    });
    s.tube([[-0.24, BT + 1.38, 0.14], [0, BT + 1.16, 0.24], [0.24, BT + 1.38, 0.14]], 0.02, P(0xa02a1a), { rad: 5 });
    s.blob([0, BT + 1.06, 0.24], [0.05, 0.08, 0.02], METAL(0xa09070));
  } },
  { match: /homunculus/i, make: (s, col) => {
    // a thumb-sized person next to the toppled, cracked flask it escaped from, pockets stuffed with reagents
    const a = humanoid(s, { col: 0x6a4a7a, skin: col, h: 0.85, bulk: 0.8, headR: 0.2, coat: 'none', lh: [-0.25, BT + 0.55, 0.15], rh: [0.22, BT + 0.95, 0.05] });
    s.eyes([0, a.head[1] + 0.03, a.head[2] + a.hr * 0.82], a.hr * 0.38, 0.035, 0xffffff);
    if (s.hi) s.eyes([0, a.head[1] + 0.03, a.head[2] + a.hr * 0.86], a.hr * 0.38, 0.016, 0x101010);
    s.mir((x) => s.spike([x * a.hr * 0.8, a.head[1] + 0.02, a.head[2]], [x * a.hr * 1.45, a.head[1] + 0.12, a.head[2] - 0.04], 0.05, P(col)));
    s.blob([0, a.head[1] - a.hr * 0.45, a.head[2] + a.hr * 0.8], [0.06, 0.02, 0.02], MOUTH, { n: 0 });
    bottle(s, [0.22, BT + 0.95, 0.05], 0.14, 0xff6aa0);
    s.blob([-0.2, BT + 0.45, -0.15], [0.12, 0.14, 0.1], CLOTH(0x9a8a6a), { n: 0.15 });
    // the flask lying on its side, cracked open
    s.lathe([[0.001, 0], [0.3, 0.02], [0.33, 0.3], [0.12, 0.5], [0.1, 0.68], [0.08, 0.7]], GLASS(0xe8d8ff), { pos: [-0.25, BT + 0.25, -0.35], rot: [0, 0.6, Math.PI / 2 - 0.15], segs: 16, fn: (v) => { if (v.y > 0.4 && v.x > 0) v.y -= 0.12; } });
    s.blob([0.15, BT + 0.03, -0.1], [0.3, 0.02, 0.22], GLOW(mixc(col, 0xff88cc, 0.5)), { n: 0.3, w: 10, h: 4 });
  } },
  { match: /bottle.?golem/i, boss: true, ground: 0x2a3434, make: (s, col) => {
    // a hulking golem fused from thousands of bottles: glass shell, glowing liquid core, bottle necks bristling out
    const core = GLOW(mixc(col, 0x40ffd0, 0.4));
    s.blob([0, BT + 0.95, 0], [0.42, 0.45, 0.34], GLASS(col), { n: 0.15, f: 3 });
    s.blob([0, BT + 0.95, 0], [0.24, 0.26, 0.18], core, { n: 0.2 });
    s.blob([0, BT + 1.55, 0.08], [0.2, 0.18, 0.18], GLASS(col), { sq: 0.8 });
    s.eyes([0, BT + 1.56, 0.25], 0.08, 0.035, 0xc0fff0);
    s.mir((x) => {
      s.tube([[x * 0.38, BT + 1.2, 0], [x * 0.62, BT + 0.95, 0.1], [x * 0.58, BT + 0.55, 0.22]], [0.14, 0.12, 0.15], GLASS(col), { rad: 10 });
      s.blob([x * 0.58, BT + 0.45, 0.24], [0.17, 0.15, 0.17], GLASS(shade(col, 0.8)), { n: 0.2 });
      s.tube([[x * 0.18, BT + 0.6, 0], [x * 0.24, BT + 0.3, 0.05], [x * 0.25, BT + 0.06, 0.08]], [0.16, 0.14, 0.17], GLASS(col), { rad: 10 });
      s.tube([[x * 0.38, BT + 1.2, 0], [x * 0.62, BT + 0.95, 0.1], [x * 0.58, BT + 0.55, 0.22]], 0.05, core, { rad: 5 });
    });
    const n = s.hi ? 16 : 5;
    for (let i = 0; i < n; i++) {
      const u = h3(i, 1, 9) * TAU, v = (h3(i, 2, 9) - 0.35) * 1.6;
      const d: V = [Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)];
      const at: V = [d[0] * 0.38, BT + 0.95 + d[1] * 0.4, d[2] * 0.3];
      bottle(s, at, 0.2 + h3(i, 3, 9) * 0.12, [col, 0x8ad060, 0xd0a060, 0x60a0d0][i % 4]!, [Math.atan2(d[2], d[1]) * 0.8, 0, -Math.atan2(d[0], d[1]) * 0.8], i % 2 === 0);
    }
  } },
  { match: /tallow|wretch|candle/i, ground: 0x3a2e22, make: (s, col) => {
    // a candle that remembers being a person: melting body with drips, a sunken face, reaching arms, lit wick
    const wax = P(col, { tex: 'none', hl: 0.35, mot: 0.12, back: -0.05 });
    s.lathe([[0.001, BT], [0.42, BT], [0.38, BT + 0.06], [0.3, BT + 0.2], [0.27, BT + 0.7], [0.25, BT + 1.15], [0.22, BT + 1.3], [0.001, BT + 1.34]], wax, {
      segs: 24, fn: (v) => { const a = Math.atan2(v.z, v.x); v.x *= 1 + 0.05 * Math.sin(a * 5 + v.y * 4); v.z *= 1 + 0.05 * Math.sin(a * 5 + v.y * 4); },
    });
    for (let i = 0; i < (s.hi ? 9 : 4); i++) {
      const a = (i / 9) * TAU + 0.3, top = BT + 1.25 - h3(i, 1, 4) * 0.15, bot = BT + 0.25 + h3(i, 2, 4) * 0.6;
      s.tube([[Math.cos(a) * 0.24, top, Math.sin(a) * 0.24], [Math.cos(a) * 0.275, (top + bot) / 2, Math.sin(a) * 0.275], [Math.cos(a) * 0.27, bot, Math.sin(a) * 0.27]], [0.03, 0.035, 0.05], wax, { rad: 6, seg: 6 });
    }
    // sunken weeping face
    s.mir((x) => s.blob([x * 0.09, BT + 1.0, 0.24], [0.05, 0.065, 0.04], DARK, { n: 0 }));
    s.blob([0, BT + 0.84, 0.24], [0.06, 0.04, 0.035], DARK, { n: 0 });
    s.eyes([0, BT + 1.0, 0.26], 0.09, 0.018, 0xffd070);
    s.mir((x) => {
      s.tube([[x * 0.25, BT + 0.95, 0], [x * 0.45, BT + 0.8, 0.2], [x * 0.42, BT + 0.6, 0.42]], [0.08, 0.06, 0.07], wax, { rad: 8 });
      s.tube([[x * 0.42, BT + 0.6, 0.42], [x * 0.42, BT + 0.4, 0.44]], [0.04, 0.02], wax, { rad: 5, seg: 3 });
    });
    s.tube([[0, BT + 1.3, 0], [0.02, BT + 1.42, 0.01]], 0.015, DARK, { rad: 4, seg: 2 });
    flame(s, [0.02, BT + 1.42, 0.01], 0.07);
    s.blob([0, BT + 0.02, 0.1], [0.55, 0.03, 0.5], wax, { n: 0.25, w: 14, h: 4 });
  } },
  { match: /warden|hearthbound/i, make: (s, col) => {
    const a = humanoid(s, { col, skin: 0xd8a888, coat: 'coat', bulk: 1.05, trim: 0x5a3a18, rh: [0.3, BT + 1.0, 0.25], lh: [-0.2, BT + 1.42, 0.12] });
    // brimmed helm
    s.lathe([[0.001, 0], [0.3, 0], [0.28, 0.03], [0.17, 0.05], [0.17, 0.17], [0.001, 0.22]], METAL(0x6a5a3a), { pos: [0, a.head[1] + a.hr * 0.3, a.head[2]], segs: 18 });
    s.eyes([0, a.head[1], a.head[2] + a.hr * 0.85], a.hr * 0.35, 0.02, 0xfff0d0);
    // flask-mortar on the left shoulder: a squat barrel with a glowing flask loaded in its mouth
    s.tube([[-0.28, BT + 1.38, -0.2], [-0.3, BT + 1.6, 0.25]], [0.1, 0.12], METAL(0x4a4a50), { rad: 12 });
    s.torus([-0.3, BT + 1.61, 0.26], 0.12, 0.025, METAL(0xb08a3a), { rot: [0.45, 0, 0] });
    bottle(s, [-0.3, BT + 1.58, 0.24], 0.16, 0xffa040, [-1.1, 0, 0]);
    s.tube([[-0.05, BT + 1.25, 0.2], [-0.3, BT + 1.4, 0.05]], 0.025, P(0x3a2a18), { rad: 5 });
    if (s.hi) for (let i = 0; i < 4; i++) s.blob([0.12, BT + 1.2 - i * 0.09, 0.2], [0.03, 0.03, 0.02], METAL(0xc8a040), { n: 0, w: 6, h: 4 });
  } },
  { match: /crownsworn|skeleton|dead/i, make: (s, col) => {
    // a skeleton marching in rusted royal livery: tabard, crowned helm, halberd, bones showing
    const bone = P(0xd8ceb0, { tex: 'fine', hl: 0.3, mot: 0.25 });
    s.mir((x) => {
      s.tube([[x * 0.1, BT + 0.7, 0], [x * 0.11, BT + 0.38, 0.04], [x * 0.11, BT + 0.07, 0]], [0.04, 0.032, 0.03], bone, { rad: 6 });
      s.blob([x * 0.11, BT + 0.38, 0.05], [0.05, 0.05, 0.05], bone, { n: 0, w: 6, h: 5 });
      s.blob([x * 0.11, BT + 0.04, 0.05], [0.05, 0.04, 0.09], bone, { n: 0.05, w: 8, h: 5 });
    });
    // ribcage under the tabard
    for (let i = 0; i < (s.hi ? 5 : 2); i++) s.torus([0, BT + 0.95 + i * 0.07, 0], 0.18 - Math.abs(i - 2) * 0.015, 0.016, bone, { rot: [Math.PI / 2, 0, 0], arc: TAU * 0.8, seg: 14 });
    s.tube([[0, BT + 0.72, -0.12], [0, BT + 1.3, -0.12]], 0.035, bone, { rad: 6 });
    s.lathe(([[0.001, BT + 1.28], [0.26, BT + 1.25], [0.25, BT + 0.95], [0.27, BT + 0.55], [0.001, BT + 0.54]] as [number, number][]).reverse(), CLOTH(col, { back: 0.2 }), { scl: [1, 1, 0.22], pos: [0, 0, 0.1], segs: 16 });
    s.blob([0, BT + 1.0, 0.17], [0.08, 0.08, 0.02], METAL(0xb89a3a));
    s.torus([0, BT + 0.75, 0], 0.17, 0.03, P(0x5a3a2a), { rot: [Math.PI / 2, 0, 0] });
    s.mir((x) => s.blob([x * 0.25, BT + 1.3, 0], [0.1, 0.07, 0.1], METAL(0x7a5a3a)));
    skull(s, [0, BT + 1.52, 0.03], 0.17, 0x8affb0);
    s.lathe([[0.17, 0], [0.18, 0.06], [0.001, 0.07]], METAL(0x7a6a4a), { pos: [0, BT + 1.6, 0.0], segs: 12 });
    if (s.hi) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.spike([Math.cos(a) * 0.15, BT + 1.66, Math.sin(a) * 0.15], [Math.cos(a) * 0.15, BT + 1.78, Math.sin(a) * 0.15], 0.03, METAL(0xc8a040)); }
    // arms: one holds a halberd upright
    s.mir((x) => s.tube([[x * 0.25, BT + 1.28, 0], [x * 0.3, BT + 1.05, 0.12], [x * 0.28, BT + 0.9, 0.25]], 0.03, bone, { rad: 5 }));
    s.tube([[0.28, BT + 0.05, 0.27], [0.28, BT + 1.95, 0.27]], 0.022, P(0x4a3020), { rad: 6 });
    s.blob([0.33, BT + 1.75, 0.27], [0.14, 0.11, 0.015], METAL(0x8a7a6a), { sq: 0.6 });
    s.spike([0.28, BT + 1.9, 0.27], [0.28, BT + 2.08, 0.27], 0.03, METAL(0x8a7a6a));
  } },
  { match: /choir|skulls/i, boss: true, ground: 0x28242e, make: (s, col) => {
    // a tower of singing skulls, rings narrowing upward, a conductor skull on a stick at the top
    const rings = [[7, 0.5, 0.17], [6, 0.4, 0.16], [5, 0.3, 0.15], [4, 0.2, 0.14]] as const;
    let y = BT + 0.17;
    for (let r = 0; r < rings.length; r++) {
      const [n, rad, sz] = rings[r]!;
      if (!s.hi && r % 2 === 1) { y += sz * 1.6; continue; }
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r * 0.5; skull(s, [Math.sin(a) * rad, y, Math.cos(a) * rad], sz, i % 2 ? 0xd0c0ff : null, [0, a, 0], 0.8); }
      y += sz * 1.6;
    }
    s.lathe([[0.001, BT], [0.45, BT], [0.38, BT + 0.4], [0.25, BT + 0.8], [0.12, y], [0.001, y]], P(shade(col, 0.4), { tex: 'fine' }), { segs: 14 });
    s.tube([[0, y - 0.1, 0], [0.02, y + 0.35, 0.03]], 0.02, P(0x4a3020), { rad: 5 });
    skull(s, [0.02, y + 0.45, 0.05], 0.13, 0xc8b0ff, [0, 0, 0.2], 1);
    if (s.hi) for (let i = 0; i < 5; i++) s.blob([Math.cos(i) * 0.6, BT + 0.4 + i * 0.2, Math.sin(i) * 0.5], [0.02, 0.03, 0.005], GLOW(col), { n: 0, w: 5, h: 3 });
  } },
  { match: /cauldron/i, ground: 0x2a2a20, make: (s, col) => {
    // a walking iron pot on stubby legs, brimming with bubbling brew, ladling itself
    const iron = P(0x34302c, { tex: 'fine', hl: 0.35, mot: 0.3 });
    s.lathe([[0.001, BT + 0.25], [0.3, BT + 0.27], [0.52, BT + 0.5], [0.58, BT + 0.75], [0.52, BT + 1.0], [0.48, BT + 1.06], [0.5, BT + 1.1], [0.46, BT + 1.1], [0.001, BT + 0.95]], iron, { segs: 26 });
    s.blob([0, BT + 1.05, 0], [0.46, 0.04, 0.46], GLOW(mixc(col, 0x7aff6a, 0.35)), { n: 0.4, f: 4, w: 16, h: 5 });
    for (let i = 0; i < (s.hi ? 7 : 3); i++) { const a = h3(i, 7, 1) * TAU, d = h3(i, 8, 1) * 0.35; s.blob([Math.cos(a) * d, BT + 1.1, Math.sin(a) * d], [0.06, 0.06, 0.06], GLASS(mixc(col, 0xaaffaa, 0.4)), { n: 0, w: 8, h: 6 }); }
    s.mir((x) => {
      for (const z of [0.25, -0.25]) { s.tube([[x * 0.3, BT + 0.35, z], [x * 0.42, BT + 0.2, z * 1.3], [x * 0.4, BT + 0.05, z * 1.4]], [0.09, 0.07, 0.08], iron, { rad: 8 }); s.claws([x * 0.4, BT + 0.04, z * 1.4 + 0.05], 0.05, 0, P(0x2a2622)); }
      s.torus([x * 0.6, BT + 0.95, 0], 0.07, 0.018, iron, { rot: [0, Math.PI / 2, 0] });
    });
    // drips and the ladle arm
    for (let i = 0; i < (s.hi ? 6 : 2); i++) { const a = 0.4 + i * 1.05; s.tube([[Math.cos(a) * 0.5, BT + 1.07, Math.sin(a) * 0.5], [Math.cos(a) * 0.57, BT + 0.85, Math.sin(a) * 0.57], [Math.cos(a) * 0.58, BT + 0.65 - h3(i, 1, 1) * 0.15, Math.sin(a) * 0.58]], [0.035, 0.03, 0.04], GLOW(mixc(col, 0x7aff6a, 0.25)), { rad: 5, seg: 5 }); }
    s.tube([[0.3, BT + 1.0, 0.1], [0.4, BT + 1.4, 0.3], [0.2, BT + 1.6, 0.55]], [0.05, 0.04, 0.03], iron, { rad: 7 });
    s.lathe([[0.001, 0], [0.12, 0.02], [0.13, 0.08], [0.11, 0.09], [0.001, 0.04]], METAL(0x8a8a8a), { pos: [0.2, BT + 1.6, 0.58], rot: [2.4, 0, 0], segs: 12 });
    s.eyes([0, BT + 0.75, 0.56], 0.15, 0.05, 0xc8ff6a);
  } },
  { match: /gravewheel|wheel/i, boss: true, ground: 0x2a2620, make: (s, col) => {
    // a great upright wheel: bone rim studded with headstones, bone spokes, a hub of skulls, crushed bones below
    const bone = P(0xd8cfb4, { tex: 'fine', hl: 0.3, mot: 0.3 });
    const R = 0.85, cy = BT + R + 0.06;
    s.torus([0, cy, 0], R, 0.07, bone, { rot: [0, 0, 0], seg: 40 });
    s.torus([0, cy, 0], R - 0.1, 0.045, P(shade(col, 0.6), { tex: 'fine' }), { rot: [0, 0, 0], seg: 36 });
    const n = s.hi ? 10 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      s.tube([[Math.cos(a) * 0.12, cy + Math.sin(a) * 0.12, 0], [Math.cos(a) * (R - 0.1), cy + Math.sin(a) * (R - 0.1), 0]], [0.035, 0.028], bone, { rad: 6, seg: 3 });
      if (s.hi) { s.blob([Math.cos(a) * (R - 0.1), cy + Math.sin(a) * (R - 0.1), 0], [0.05, 0.05, 0.05], bone, { n: 0, w: 6, h: 5 }); }
    }
    for (let i = 0; i < (s.hi ? 8 : 5); i++) {
      const a = (i / (s.hi ? 8 : 5)) * TAU + 0.2;
      s.blob([Math.cos(a) * (R + 0.1), cy + Math.sin(a) * (R + 0.1), 0], [0.11, 0.15, 0.05], P(i % 2 ? col : shade(col, 0.8), { tex: 'fine', mot: 0.4, hl: 0.3 }), { sq: 0.45, n: 0.08, rot: [0, 0, a - Math.PI / 2], fn: (v) => { if (v.y > 0.05) { const k = 1 - ((v.y - 0.05) / 0.12) ** 2 * 0.4; v.x *= k; } } });
    }
    s.blob([0, cy, 0], [0.16, 0.16, 0.12], P(shade(col, 0.5)), { n: 0.1 });
    skull(s, [0, cy, 0.12], 0.12, 0xff6a3a);
    if (s.hi) { skull(s, [0, cy, -0.12], 0.1, null, [0, Math.PI, 0]); }
    for (let i = 0; i < (s.hi ? 8 : 3); i++) s.tube([[(h3(i, 1, 5) - 0.5) * 1.0, BT + 0.03, (h3(i, 2, 5) - 0.5) * 0.8], [(h3(i, 3, 5) - 0.5) * 1.0, BT + 0.04, (h3(i, 4, 5) - 0.5) * 0.8]], 0.025, bone, { rad: 5, seg: 2 });
  } },
  { match: /scrap|reeve|salvag/i, make: (s, col) => {
    // a salvager in mismatched golem plates tied on with string, a loot sack, a crowbar
    const a = humanoid(s, { col, skin: 0xc0906a, coat: 'tunic', bulk: 1.08, rh: [0.35, BT + 0.95, 0.28], lh: [-0.33, BT + 1.2, 0.05] });
    s.blob([0.05, BT + 1.1, 0.13], [0.2, 0.18, 0.08], METAL(0x8a8e94), { sq: 0.5, rot: [0, 0, 0.15] });
    s.blob([-0.1, BT + 0.88, 0.16], [0.14, 0.1, 0.06], METAL(0x6a5a4a), { sq: 0.5, rot: [0, 0, -0.2] });
    s.mir((x) => s.blob([x * 0.31, BT + 1.3, 0], [0.13, 0.08, 0.13], METAL(x > 0 ? 0x9aa3ad : 0x7a6a5a), { sq: 0.6, rot: [0, 0, -x * 0.5] }));
    if (s.hi) for (const y of [1.02, 1.2]) s.torus([0, BT + y, 0], 0.235, 0.008, P(0xd8c8a0), { rot: [Math.PI / 2, 0, 0] });
    // a pot helm with a goggle eye
    s.blob([0, a.head[1] + a.hr * 0.35, a.head[2]], [a.hr * 1.08, a.hr * 0.75, a.hr * 1.08], METAL(0x6a6e74), { fn: (v) => { if (v.y < 0) v.y *= 0.1; } });
    s.blob([a.hr * 0.38, a.head[1] + 0.01, a.head[2] + a.hr * 0.85], [0.045, 0.045, 0.03], METAL(0xb08a3a));
    s.blob([a.hr * 0.38, a.head[1] + 0.01, a.head[2] + a.hr * 0.9], [0.03, 0.03, 0.015], GLOW(0x8aff8a));
    s.tube([[0.35, BT + 0.65, 0.3], [0.37, BT + 1.25, 0.34], [0.33, BT + 1.3, 0.42]], 0.022, METAL(0x6a3a2a), { rad: 6 });
    s.blob([-0.2, BT + 1.15, -0.3], [0.26, 0.3, 0.2], CLOTH(0x8a7a5a), { n: 0.15, f: 3 });
    if (s.hi) s.torus([-0.2, BT + 1.12, -0.3], 0.09, 0.03, METAL(0xa0a4a8), { rot: [0.3, 0.4, 0] });
  } },
  { match: /hollowbark|gloam|tree/i, ground: 0x2a2a22, make: (s, col) => {
    // a gnarled tree that grew around a ghost: twisting trunk, roots, bare branches, a pale face in the hollow
    const bark = P(mixc(col, 0x4a3a2a, 0.55), { tex: 'scale', mot: 0.45, hl: 0.25, back: 0.1 });
    s.lathe([[0.001, BT], [0.45, BT], [0.3, BT + 0.2], [0.27, BT + 0.7], [0.24, BT + 1.15], [0.3, BT + 1.35], [0.001, BT + 1.4]], bark, {
      segs: 22, fn: (v) => { const a = Math.atan2(v.z, v.x) + v.y * 1.8; const k = 1 + 0.18 * Math.sin(a * 4); v.x *= k; v.z *= k; },
    });
    s.blob([0, BT + 0.75, 0.24], [0.17, 0.25, 0.08], DARK, { n: 0.1 });
    s.blob([0, BT + 0.78, 0.22], [0.11, 0.16, 0.06], GLOW(0xa8c8ff), { n: 0.1 });
    s.mir((x) => s.blob([x * 0.045, BT + 0.84, 0.27], [0.025, 0.035, 0.02], DARK, { n: 0, w: 6, h: 4 }));
    s.blob([0, BT + 0.7, 0.27], [0.03, 0.045, 0.02], DARK, { n: 0, w: 6, h: 4 });
    for (let i = 0; i < (s.hi ? 6 : 3); i++) { const a = (i / 6) * TAU + 0.4; s.tube([[Math.cos(a) * 0.2, BT + 0.2, Math.sin(a) * 0.2], [Math.cos(a) * 0.5, BT + 0.08, Math.sin(a) * 0.5], [Math.cos(a + 0.2) * 0.75, BT + 0.02, Math.sin(a + 0.2) * 0.75]], [0.09, 0.05, 0.015], bark, { rad: 6 }); }
    const br = (a: V, b: V, c: V, r: number) => s.tube([a, b, c], [r, r * 0.6, r * 0.1], bark, { rad: 6 });
    br([0.1, BT + 1.2, 0], [0.45, BT + 1.5, 0.1], [0.6, BT + 1.85, 0.25], 0.08);
    br([-0.1, BT + 1.2, 0], [-0.4, BT + 1.55, -0.1], [-0.62, BT + 1.7, 0.15], 0.08);
    br([0, BT + 1.3, -0.05], [0.05, BT + 1.7, -0.2], [-0.1, BT + 2.0, -0.15], 0.07);
    if (s.hi) { br([0.45, BT + 1.5, 0.1], [0.5, BT + 1.75, -0.1], [0.4, BT + 1.9, -0.25], 0.035); br([-0.4, BT + 1.55, -0.1], [-0.35, BT + 1.85, -0.2], [-0.45, BT + 2.0, -0.3], 0.03); }
    for (let i = 0; i < (s.hi ? 5 : 2); i++) s.blob([Math.cos(i * 2.3) * 0.5, BT + 0.5 + i * 0.25, Math.sin(i * 2.3) * 0.4], [0.03, 0.03, 0.03], GLOW(0x8ab0ff), { n: 0, w: 5, h: 4 });
  } },
  { match: /rune.?golem/i, ground: 0x34322e, make: (s, col) => {
    // carved stone blocks: a massive torso, boulder fists, a small sunken head, glowing runes cut into the stone
    const stone = P(col, { tex: 'fine', mot: 0.4, hl: 0.35, back: 0.1 });
    const blk = (c: V, r: V, rot?: V) => s.blob(c, r, stone, { sq: 0.35, n: 0.06, f: 3, rot, w: 14, h: 10 });
    blk([0, BT + 1.0, 0], [0.42, 0.36, 0.28]);
    blk([0, BT + 0.55, 0], [0.3, 0.16, 0.22]);
    blk([0, BT + 1.47, 0.08], [0.15, 0.13, 0.14]);
    s.mir((x) => {
      blk([x * 0.55, BT + 1.2, 0], [0.18, 0.15, 0.18], [0, 0, -x * 0.2]);
      blk([x * 0.6, BT + 0.88, 0.05], [0.13, 0.2, 0.13]);
      blk([x * 0.62, BT + 0.5, 0.12], [0.18, 0.17, 0.18], [0.2, 0, 0]);
      blk([x * 0.2, BT + 0.25, 0.02], [0.14, 0.2, 0.15]);
      blk([x * 0.22, BT + 0.06, 0.08], [0.17, 0.06, 0.2]);
    });
    s.eyes([0, BT + 1.48, 0.22], 0.06, 0.03, 0x7ad0ff);
    const rune = GLOW(0x5ac0ff);
    s.tube([[-0.18, BT + 1.15, 0.285], [0, BT + 0.95, 0.3], [0.18, BT + 1.15, 0.285]], 0.018, rune, { rad: 4, seg: 6 });
    s.tube([[0, BT + 1.2, 0.29], [0, BT + 0.82, 0.29]], 0.018, rune, { rad: 4, seg: 2 });
    if (s.hi) {
      s.torus([0, BT + 1.02, 0.285], 0.09, 0.012, rune, { rot: [0, 0, 0] });
      s.mir((x) => { s.tube([[x * 0.6, BT + 0.98, 0.18], [x * 0.6, BT + 0.8, 0.18]], 0.012, rune, { rad: 4, seg: 2 }); s.tube([[x * 0.53, BT + 1.22, 0.18], [x * 0.66, BT + 1.15, 0.18]], 0.012, rune, { rad: 4, seg: 2 }); });
    }
  } },
  { match: /thornknight|knight/i, boss: false, ground: 0x2a3a1a, make: (s, col) => {
    // a fey knight in bark armour on a stag that is mostly hedge, branching antlers, a thorn lance
    const leaf = P(mixc(col, 0x2a5a1a, 0.3), { tex: 'fine', mot: 0.55, hl: 0.3 });
    const a = quad(s, { len: 0.95, h: 0.75, girth: 0.25, hr: 0.18, legR: 0.045, col: mixc(col, 0x3a5a20, 0.4), belly: 0x8a6a3a, back: 0.2, snout: 1.3, neckUp: 0.4, neckFwd: 0.15, tail: [[0, 0.95, -0.6]], tailR: 0.04, tex: 'fine', mot: 0.5, eye: 0xd8ff8a });
    for (let i = 0; i < (s.hi ? 10 : 3); i++) { const t = h3(i, 4, 4), p = a.spine(t); s.blob([(h3(i, 5, 5) - 0.5) * 0.4, p[1] - 0.15 - h3(i, 6, 6) * 0.2, p[2]], [0.1, 0.08, 0.1], leaf, { n: 0.35, f: 4, w: 8, h: 6 }); }
    const ant = P(0x6a4a2a, { tex: 'fine' });
    s.mir((x) => {
      const r: V = [x * 0.08, a.head[1] + 0.12, a.head[2] - 0.05];
      s.tube([r, [x * 0.2, r[1] + 0.2, r[2] - 0.05], [x * 0.3, r[1] + 0.38, r[2] - 0.15]], [0.025, 0.018, 0.008], ant, { rad: 5 });
      s.tube([[x * 0.2, r[1] + 0.2, r[2] - 0.05], [x * 0.32, r[1] + 0.28, r[2] + 0.05]], [0.015, 0.006], ant, { rad: 4, seg: 3 });
      if (s.hi) s.tube([[x * 0.26, r[1] + 0.3, r[2] - 0.1], [x * 0.18, r[1] + 0.42, r[2] - 0.12]], [0.012, 0.005], ant, { rad: 4, seg: 3 });
    });
    // rider
    const by = a.spine(0.5)[1] + 0.02;
    const bark = P(0x6a4a2a, { tex: 'scale', mot: 0.4 });
    s.mir((x) => s.tube([[x * 0.1, by + 0.08, 0], [x * 0.28, by - 0.1, 0.08], [x * 0.26, by - 0.32, 0.12]], [0.06, 0.05, 0.045], bark, { rad: 7 }));
    s.lathe([[0.001, by], [0.16, by], [0.19, by + 0.2], [0.18, by + 0.38], [0.1, by + 0.46], [0.001, by + 0.47]], bark, { scl: [1, 1, 0.8], segs: 14 });
    s.mir((x) => s.blob([x * 0.19, by + 0.4, 0], [0.08, 0.06, 0.08], leaf));
    s.blob([0, by + 0.58, 0.02], [0.1, 0.12, 0.1], bark, { n: 0.08 });
    s.eyes([0, by + 0.58, 0.11], 0.035, 0.018, 0xc8ff6a);
    for (let i = 0; i < 5; i++) s.spike([(i - 2) * 0.04, by + 0.66, 0], [(i - 2) * 0.07, by + 0.8, -0.03], 0.02, leaf);
    s.tube([[0.2, by + 0.25, 0.1], [0.24, by + 0.3, -0.5], [0.24, by + 0.4, 0.6], [0.24, by + 0.45, 0.9]], [0.025, 0.03, 0.02, 0.003], P(0x5a3a1a), { rad: 6, seg: 8 });
    s.mir((x) => s.tube([[x * 0.18, by + 0.35, 0], [x * 0.2, by + 0.25, 0.12]], 0.035, bark, { rad: 6 }));
  } },
  { match: /hydra|clockwork/i, boss: true, ground: 0x2e2a24, make: (s, col) => {
    // a brass pump-tank on clawed feet, five brass necks of stacked rings, jaw-hinged mechanical heads, gears
    const brass = METAL(col), dark = METAL(shade(col, 0.45));
    s.lathe([[0.001, BT + 0.2], [0.45, BT + 0.22], [0.55, BT + 0.45], [0.55, BT + 0.75], [0.45, BT + 0.9], [0.2, BT + 0.98], [0.001, BT + 1.0]], brass, { segs: 24 });
    for (const y of [0.35, 0.65]) s.torus([0, BT + y, 0], 0.56, 0.03, dark, { seg: 28 });
    if (s.hi) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.blob([Math.cos(a) * 0.57, BT + 0.5, Math.sin(a) * 0.57], [0.02, 0.02, 0.02], dark, { n: 0, w: 5, h: 4 }); }
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { s.tube([[x! * 0.3, BT + 0.3, z! * 0.3], [x! * 0.45, BT + 0.15, z! * 0.45], [x! * 0.5, BT + 0.05, z! * 0.5]], 0.06, dark, { rad: 7 }); s.blob([x! * 0.5, BT + 0.04, z! * 0.5], [0.08, 0.04, 0.08], dark, { n: 0, w: 8, h: 5 }); }
    // a gear on the side
    s.torus([0.56, BT + 0.6, 0], 0.16, 0.035, dark, { rot: [0, Math.PI / 2, 0], seg: 20 });
    if (s.hi) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.blob([0.58, BT + 0.6 + Math.sin(a) * 0.2, Math.cos(a) * 0.2], [0.03, 0.035, 0.035], dark, { sq: 0.4, n: 0, w: 5, h: 4 }); }
    const heads = s.hi ? 5 : 3;
    const neckRad = s.hi ? 7 : 10;
    for (let i = 0; i < heads; i++) {
      const a = (i / (heads - 1) - 0.5) * 2.2, len = i === (heads - 1) / 2 ? 1.0 : 0.8;
      const end: V = [Math.sin(a) * 0.55, BT + 1.0 + len * 0.8, Math.cos(a) * 0.35 + 0.2];
      const pts: V[] = [[Math.sin(a) * 0.2, BT + 0.9, Math.cos(a) * 0.1], [Math.sin(a) * 0.45, BT + 1.25, Math.cos(a) * 0.1 - 0.05], end];
      s.tube(pts, [0.08, 0.065, 0.055], brass, { rad: neckRad, seg: 8 });
      if (s.hi) for (let k = 1; k < 4; k++) { const t = k / 4; const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPointAt(t); s.blob([c.x, c.y, c.z], [0.085, 0.085, 0.085], dark, { n: 0, w: 8, h: 4, fn: (v) => { v.y *= 0.4; } }); }
      const hd: V = [end[0], end[1] + 0.06, end[2] + 0.08];
      s.blob(hd, [0.1, 0.08, 0.14], brass, { sq: 0.6 });
      s.blob([hd[0], hd[1] - 0.09, hd[2] + 0.06], [0.08, 0.03, 0.12], dark, { sq: 0.6, rot: [0.35, 0, 0] });
      s.teeth([hd[0] - 0.06, hd[1] - 0.05, hd[2] + 0.12], [hd[0] + 0.06, hd[1] - 0.05, hd[2] + 0.12], 2, 0.045, [0, -1, 0], METAL(0xd8d8d0));
      s.eyes([hd[0], hd[1] + 0.04, hd[2] + 0.1], 0.05, 0.022, 0xffe060);
    }
    // a spout venting steam-glow
    s.tube([[-0.3, BT + 0.9, -0.25], [-0.35, BT + 1.2, -0.3]], 0.05, dark, { rad: 8 });
    s.blob([-0.35, BT + 1.28, -0.3], [0.06, 0.08, 0.06], GLASS(0xe0e0e0), { n: 0.3 });
  } },
  { match: /lantern|moth/i, ground: 0x2a2a1a, make: (s, col) => {
    // moths spiralling round a glowing lantern on a crooked post
    s.tube([[0, BT, 0], [0.05, BT + 0.6, -0.02], [-0.02, BT + 1.15, 0]], [0.05, 0.04, 0.035], P(0x4a3220, { tex: 'fine' }), { rad: 7 });
    s.tube([[-0.02, BT + 1.15, 0], [0.18, BT + 1.25, 0.05]], 0.025, P(0x4a3220), { rad: 6, seg: 3 });
    const lp: V = [0.2, BT + 0.75, 0.06];
    s.lathe([[0.001, 0], [0.1, 0], [0.12, 0.05], [0.12, 0.2], [0.07, 0.27], [0.02, 0.32], [0.001, 0.33]], METAL(0x3a3028), { pos: lp, scl: [1.6, 1.6, 1.6], segs: 8, fn: (v) => { if (v.y > 0.05 && v.y < 0.2) { v.x *= 0.35; v.z *= 0.35; } } });
    s.blob([lp[0], lp[1] + 0.21, lp[2]], [0.13, 0.14, 0.13], GLOW(0xfff0a0), { n: 0, w: 10, h: 8 });
    s.blob([lp[0], lp[1] + 0.21, lp[2]], [0.2, 0.17, 0.2], GLASS(col), { n: 0, w: 10, h: 8 });
    if (s.hi) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; s.tube([[lp[0] + Math.cos(a) * 0.12, lp[1] + 0.05, lp[2] + Math.sin(a) * 0.12], [lp[0] + Math.cos(a) * 0.12, lp[1] + 0.2, lp[2] + Math.sin(a) * 0.12]], 0.012, METAL(0x3a3028), { rad: 4, seg: 2 }); }
    const n = s.hi ? 11 : 5;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = 0.3 + (i % 3) * 0.12, y = BT + 0.45 + (i / n) * 1.15;
      const c: V = [Math.cos(a) * r, y, Math.sin(a) * r], wc = i % 4 === 0 ? 0xfff0b0 : col;
      s.blob(c, [0.025, 0.025, 0.06], P(0x5a4a30), { rot: [0, -a, 0], n: 0, w: 6, h: 5 });
      s.mir((x) => s.blob([c[0] + Math.sin(a) * 0.08 * x, c[1] + 0.03, c[2] - Math.cos(a) * 0.08 * x], [0.13, 0.01, 0.085], i % 2 ? GLOW(wc) : P(wc, { tex: 'none', hl: 0.4 }), { rot: [0, -a, x * 0.5], n: 0, w: 8, h: 4 }));
    }
  } },
];
/** Body-type fallbacks for enemies no recipe names (demo kinds, new content). */
const FALLBACK: Record<EnemyDef['look']['body'], Recipe> = {
  beast: (s, col) => { quad(s, { len: 1.0, h: 0.6, girth: 0.32, hr: 0.26, legR: 0.07, col, belly: mixc(col, 0xe8d0a0, 0.5), jaw: 0.6, tail: [[0, 0.6, -0.8], [0, 0.4, -0.95]], tailR: 0.03 }); },
  humanoid: (s, col) => { const a = humanoid(s, { col, skin: 0xc89878, coat: 'tunic', rh: [0.33, BT + 0.95, 0.28] }); s.tube([[0.33, BT + 0.8, 0.3], [0.35, BT + 1.6, 0.4]], 0.022, METAL(0xc8c8d0), { rad: 5 }); s.eyes([0, a.head[1] + 0.02, a.head[2] + a.hr * 0.85], a.hr * 0.35, 0.022); },
  blob: (s, col) => { s.blob([0, BT + 0.42, 0], [0.6, 0.42, 0.55], GLASS(col), { n: 0.15, f: 2 }); s.blob([0, BT + 0.4, 0], [0.35, 0.25, 0.3], GLOW(col), { n: 0.2 }); s.eyes([0, BT + 0.6, 0.48], 0.15, 0.05); },
  flyer: (s, col) => { s.tube([[0, BT, 0], [0, BT + 0.9, 0]], 0.02, P(0x2a2a2a), { rad: 5 }); s.blob([0, BT + 1.1, 0], [0.13, 0.13, 0.25], P(col)); s.mir((x) => s.blob([x * 0.35, BT + 1.15, 0], [0.32, 0.02, 0.18], P(col), { rot: [0, 0, x * 0.3] })); s.eyes([0, BT + 1.15, 0.22], 0.06, 0.03); },
  golem: (s, col) => { s.blob([0, BT + 0.8, 0], [0.4, 0.4, 0.28], P(col, { tex: 'fine' }), { sq: 0.4 }); s.blob([0, BT + 1.3, 0.05], [0.16, 0.14, 0.14], P(col), { sq: 0.4 }); s.mir((x) => s.blob([x * 0.5, BT + 0.6, 0.05], [0.15, 0.35, 0.15], P(col), { sq: 0.4 })); s.eyes([0, BT + 1.3, 0.2], 0.06, 0.03, 0x7ad0ff); },
  undead: (s, col) => { s.lathe([[0.001, BT], [0.4, BT], [0.25, BT + 0.9], [0.001, BT + 1.1]], CLOTH(col), { segs: 14 }); skull(s, [0, BT + 1.2, 0.03], 0.17, 0x40ffb0); },
};

export function isBoss(def: EnemyDef | undefined): boolean {
  if (!def) return false;
  const r = RECIPES.find((x) => x.match.test(def.name));
  return !!r?.boss || def.level === 4;
}
function recipeFor(def: EnemyDef | undefined): (typeof RECIPES)[number] | null {
  if (!def) return null;
  return RECIPES.find((r) => r.match.test(def.name)) ?? RECIPES.find((r) => r.match.test(def.text)) ?? null;
}
const strSeed = (s: string): number => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0) % 997; };

const cache = new Map<string, MiniGeo>();
/** The mini for an enemy kind (cached by id + name + rim + detail; ids repeat across campaigns). */
export function enemyMini(def: EnemyDef | undefined, rim: number, hi: boolean): MiniGeo {
  const k = `e|${def?.id}|${def?.name}|${rim}|${hi ? 1 : 0}`;
  let m = cache.get(k);
  if (m) return m;
  const r = recipeFor(def);
  const boss = isBoss(def);
  const R = boss ? 1.3 : 1;
  const s = new Sculpt(hi, strSeed(def?.name ?? 'x'));
  base(s, R, rim, r?.ground ?? 0x3a3026, weakMask(def?.weak ?? []));
  const col = def?.look.color ?? 0x8a3a3a;
  if (boss && r) { const n0 = s.parts.length; r.make(s, col); for (let i = n0; i < s.parts.length; i++) s.parts[i]!.g.scale(1.22, 1.22, 1.22).translate(0, -BT * 0.22, 0); }
  else (r?.make ?? FALLBACK[def?.look.body ?? 'beast'])(s, col);
  m = s.build(MINI_UNIT, R);
  cache.set(k, m);
  return m;
}

// ---------------------------------------------------------------------------------------------------- wanderers
const SPECIES_SKIN: Record<string, number> = { human: 0xe0b48c, elf: 0xf0d4b8, orc: 0x7fae6a, goblin: 0x9ac25a, lizardfolk: 0x4a9a7a, 'mushroom-folk': 0xe8dcc8, golem: 0x8a8f99, ghost: 0xc9d6ff };
/** A wanderer piece: a sculpted adventurer (species head, outfit, hat, starting weapon). The token-colour ring is the board's. */
export function wandererMini(w: WandererDef | undefined, hi: boolean): MiniGeo {
  const k = `w|${w?.id}|${w?.look.color}|${w?.look.hat}|${w?.look.body}|${hi ? 1 : 0}`;
  let m = cache.get(k);
  if (m) return m;
  const s = new Sculpt(hi, strSeed(w?.id ?? 'w'));
  const look = w?.look ?? { color: 0xa0a0a0, hat: 'none', body: 'robe' };
  const sp = (w?.species ?? 'human').toLowerCase();
  const skinC = SPECIES_SKIN[sp] ?? 0xe0b48c;
  s.lathe([[0, 0], [0.97, 0], [1, 0.02], [1.02, 0.1], [0.985, BT - 0.03], [0.95, BT], [0, BT]], P(0x1d1814, { ao: false, hl: 0.35, tex: 'fine' }), { segs: 32 });
  if (hi) s.blob([0, BT - 0.02, 0], [0.88, 0.06, 0.88], P(0x4a4234, { ao: false, mot: 0.35, hl: 0.3, tex: 'fine' }), { n: 0.25, f: 3, w: 16, h: 5 });
  const ghost = sp === 'ghost', golem = sp === 'golem', small = sp === 'goblin' || sp.startsWith('mush');
  const plate = look.body === 'plate';
  const coat = look.body === 'robe' ? 'robe' : look.body === 'cloak' ? 'coat' : look.body === 'leather' ? 'tunic' : look.body === 'rags' ? 'coat' : 'tunic';
  const gear = w?.gear?.[0] ?? '';
  const h = small ? 1.6 : sp === 'orc' || golem ? 2.0 : 1.95;
  const bulk = sp === 'orc' || golem ? 1.18 : small ? 0.95 : 1;
  const weaponUp = /spear|wand|cane|staff/.test(gear);
  const a = humanoid(s, {
    col: look.color, skin: skinC, h, bulk, coat: ghost ? 'robe' : coat, trim: plate ? 0x8a7a5a : 0x4a3020,
    legCol: plate ? shade(look.color, 0.6) : 0x3a3028, armCol: plate ? shade(look.color, 0.85) : look.color,
    rh: weaponUp ? [0.33 * bulk, BT + h * 0.55, 0.22] : [0.34 * bulk, BT + h * 0.42, 0.2], lh: [-0.32 * bulk, BT + h * 0.45, 0.16],
    headR: small ? 0.19 : 0.16, noHead: sp.startsWith('mush'),
  });
  const hd = a.head, hr = a.hr;
  const sk = P(skinC, { tex: sp === 'lizardfolk' ? 'scale' : 'fine', hl: 0.25 });
  // species
  if (sp === 'elf') s.mir((x) => s.spike([x * hr * 0.85, hd[1], hd[2] - 0.02], [x * hr * 1.6, hd[1] + hr * 0.5, hd[2] - 0.06], 0.04, sk));
  if (sp === 'goblin') s.mir((x) => s.tube([[x * hr * 0.8, hd[1] + 0.02, hd[2]], [x * hr * 1.5, hd[1] + hr * 0.25, hd[2] - 0.04], [x * hr * 2.0, hd[1] + hr * 0.2, hd[2] - 0.08]], [0.06, 0.04, 0.005], sk, { rad: 6, sy: 0.4 }));
  if (sp === 'orc') { s.blob([0, hd[1] - hr * 0.45, hd[2] + hr * 0.35], [hr * 0.8, hr * 0.42, hr * 0.62], sk); s.mir((x) => s.spike([x * hr * 0.4, hd[1] - hr * 0.5, hd[2] + hr * 0.8], [x * hr * 0.5, hd[1] - hr * 0.05, hd[2] + hr * 0.95], 0.025, BONE)); }
  if (sp === 'lizardfolk') { s.blob([0, hd[1] - hr * 0.2, hd[2] + hr * 0.7], [hr * 0.6, hr * 0.45, hr * 0.8], sk); for (let i = 0; i < (hi ? 4 : 2); i++) s.spike([0, hd[1] + hr * 0.7 - i * 0.07, hd[2] - i * 0.08], [0, hd[1] + hr * 1.05 - i * 0.07, hd[2] - 0.05 - i * 0.1], 0.03, P(0xd06a3a)); s.tube([[0, BT + h * 0.4, -0.15], [0, BT + 0.15, -0.5], [0.2, BT + 0.05, -0.75]], [0.09, 0.05, 0.01], sk, { rad: 8 }); }
  if (sp.startsWith('mush')) {
    s.tube([[0, hd[1] - hr, hd[2]], [0, hd[1] + hr * 0.3, hd[2]]], [0.13, 0.15], P(0xe8dcc8, { tex: 'fine' }), { rad: 10, seg: 3 });
    s.lathe([[0.001, 0], [0.42, -0.02], [0.44, 0.05], [0.35, 0.2], [0.18, 0.3], [0.001, 0.32]], P(look.color, { hl: 0.35, mot: 0.2 }), { pos: [0, hd[1] + hr * 0.3, hd[2]], segs: 20 });
    if (hi) for (let i = 0; i < 7; i++) { const t = i * 2.2; s.blob([Math.cos(t) * 0.25, hd[1] + hr * 0.3 + 0.18 + (i % 2) * 0.06, hd[2] + Math.sin(t) * 0.25], [0.045, 0.02, 0.045], P(0xf8f0e0, { tex: 'none' }), { n: 0, w: 6, h: 4 }); }
    s.eyes([0, hd[1] - hr * 0.1, hd[2] + 0.13], 0.05, 0.022, 0x202020);
  } else if (golem) {
    s.blob(hd, [hr * 1.05, hr * 1.0, hr * 1.0], METAL(skinC), { sq: 0.5 });
    s.eyes([0, hd[1] + 0.02, hd[2] + hr * 0.9], hr * 0.4, 0.03, 0x7ad0ff);
    s.blob([0, BT + h * 0.65, 0.2], [0.07, 0.07, 0.03], GLOW(0xffa040), { n: 0 });
  } else {
    s.eyes([0, hd[1] + hr * 0.12, hd[2] + hr * 0.85], hr * 0.36, hr * 0.1, ghost ? 0x8affff : sp === 'orc' ? 0xffc040 : 0x2a2018);
  }
  if (ghost) { s.blob([0, BT + 0.35, 0], [0.5, 0.25, 0.5], GLASS(0xc9d6ff), { n: 0.2 }); s.blob(hd, [hr * 1.15, hr * 1.15, hr * 1.15], GLASS(0xe0ecff), { n: 0.05 }); }
  // outfit extras
  if (plate) { s.mir((x) => s.blob([x * 0.3 * bulk, BT + h * 0.77, 0], [0.15, 0.1, 0.15], METAL(shade(look.color, 1.1)), { rot: [0, 0, -x * 0.4] })); s.blob([0, BT + h * 0.65, 0.1], [0.24 * bulk, 0.2, 0.13], METAL(look.color), { sq: 0.8 }); }
  if (look.body === 'cloak') s.tube([[-0.25, BT + h * 0.78, -0.08], [0, BT + h * 0.45, -0.32], [0, BT + 0.08, -0.35]], [0.1, 0.25, 0.35], CLOTH(shade(look.color, 0.8)), { rad: 12, sx: 0.25, sy: 1, caps: false });
  if (look.body === 'rags' && hi) for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU; s.spike([Math.cos(t) * 0.3, BT + h * 0.3, Math.sin(t) * 0.25], [Math.cos(t) * 0.33, BT + h * 0.18, Math.sin(t) * 0.28], 0.05, CLOTH(look.color)); }
  if (look.body === 'leather') { s.tube([[-0.22, BT + h * 0.75, 0.1], [0, BT + h * 0.6, 0.2], [0.22, BT + h * 0.42, 0.12]], 0.025, P(0x5a3a1a), { rad: 5 }); }
  // hat
  const top = hd[1] + hr * 0.75;
  switch (look.hat) {
    case 'wizard': s.lathe([[0.001, 0], [0.34, 0], [0.33, 0.03], [0.15, 0.06], [0.1, 0.3], [0.04, 0.5], [0.001, 0.55]], CLOTH(shade(look.color, 0.55)), { pos: [0, top - 0.04, hd[2]], segs: 18, fn: (v) => { v.z -= (v.y / 0.55) ** 2 * 0.15; } }); break;
    case 'hood': s.blob([0, hd[1] + 0.03, hd[2] - 0.02], [hr * 1.18, hr * 1.18, hr * 1.18], CLOTH(look.color), { fn: (v) => { if (v.z > 0.04) v.z = 0.04 + (v.z - 0.04) * 0.2; } }); break;
    case 'horned': s.blob([0, hd[1] + hr * 0.35, hd[2]], [hr * 1.1, hr * 0.75, hr * 1.1], METAL(0x6a6a70), { fn: (v) => { if (v.y < 0) v.y *= 0.1; } }); s.mir((x) => s.spike([x * hr * 0.9, hd[1] + hr * 0.5, hd[2]], [x * hr * 1.7, hd[1] + hr * 1.6, hd[2] - 0.05], 0.05, BONE, [x * 0.08, -0.02, 0])); break;
    case 'crown': s.lathe([[hr * 0.75, 0], [hr * 0.8, 0.09], [hr * 0.72, 0.09], [hr * 0.68, 0.01]], METAL(0xe0b040), { pos: [0, top - 0.04, hd[2]], segs: 14 }); if (hi) for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU; s.spike([Math.cos(t) * hr * 0.78, top + 0.04, hd[2] + Math.sin(t) * hr * 0.78], [Math.cos(t) * hr * 0.82, top + 0.12, hd[2] + Math.sin(t) * hr * 0.82], 0.02, METAL(0xe0b040)); } break;
    case 'mask': s.blob([0, hd[1], hd[2] + hr * 0.55], [hr * 0.8, hr * 0.85, hr * 0.5], P(0xeee6da, { tex: 'none', hl: 0.4 }), { fn: (v) => { if (v.z < 0) v.z *= 0.1; } }); s.eyes([0, hd[1] + 0.02, hd[2] + hr * 1.0], hr * 0.35, 0.025, 0x7ad0ff); break;
    case 'flowers': for (let i = 0; i < (hi ? 7 : 4); i++) { const t = (i / (hi ? 7 : 4)) * TAU; s.blob([Math.cos(t) * hr * 0.4, top + (sp.startsWith('mush') ? 0.28 : 0.02), hd[2] + Math.sin(t) * hr * 0.4], [0.05, 0.03, 0.05], P([0xff9ac0, 0xfff07a, 0xb08aff][i % 3]!, { tex: 'none', hl: 0.4 }), { n: 0, w: 6, h: 4 }); } break;
    default: if (!golem && !sp.startsWith('mush')) s.blob([0, hd[1] + hr * 0.3, hd[2] - 0.03], [hr * 1.0, hr * 0.8, hr * 1.02], P(sp === 'lizardfolk' ? skinC : 0x5a3a22, { tex: 'cloth', mot: 0.4 }), { fn: (v) => { if (v.z > 0 && v.y < 0.05) v.y = Math.max(v.y, 0.05); } }); break;
  }
  // starting weapon
  const [rx, ry, rz] = a.rh;
  if (/spear/.test(gear)) { s.tube([[rx, BT + 0.05, rz + 0.02], [rx, BT + h * 1.15, rz + 0.05]], 0.022, P(0x6a4a2a), { rad: 6 }); s.spike([rx, BT + h * 1.13, rz + 0.05], [rx, BT + h * 1.32, rz + 0.06], 0.05, BONE); }
  else if (/wand/.test(gear)) { s.tube([[rx, ry - 0.05, rz], [rx + 0.05, ry + 0.2, rz + 0.12], [rx + 0.02, ry + 0.35, rz + 0.2]], [0.022, 0.012], P(0x5a3a1a), { rad: 5 }); s.blob([rx + 0.02, ry + 0.37, rz + 0.2], [0.035, 0.035, 0.035], GLOW(0x9ad8ff), { n: 0 }); }
  else if (/cane|blade/.test(gear)) { s.tube([[rx, ry - 0.08, rz], [rx + 0.02, BT + 0.02, rz + 0.1]], 0.018, METAL(0xc8c8d0), { rad: 5 }); s.blob([rx, ry + 0.02, rz], [0.04, 0.04, 0.04], METAL(0xd0a040)); }
  else if (/ladle/.test(gear)) { s.tube([[rx, ry, rz], [rx + 0.05, ry + 0.45, rz + 0.15]], 0.02, METAL(0x9a9aa0), { rad: 5 }); s.lathe([[0.001, 0], [0.1, 0.02], [0.11, 0.07], [0.001, 0.035]], METAL(0xa8a8b0), { pos: [rx + 0.05, ry + 0.48, rz + 0.17], rot: [1.9, 0, 0], segs: 12 }); }
  else if (/sling/.test(gear)) { s.tube([[rx, ry, rz], [rx + 0.03, ry - 0.15, rz + 0.08], [rx, ry - 0.25, rz + 0.02]], 0.01, P(0x6a4a2a), { rad: 4 }); s.blob([rx, ry - 0.27, rz + 0.02], [0.04, 0.04, 0.04], P(0x8a8a80)); }
  else if (/trowel/.test(gear)) { s.tube([[rx, ry, rz], [rx, ry - 0.08, rz + 0.12]], 0.02, P(0x6a4a2a), { rad: 5 }); s.blob([rx, ry - 0.12, rz + 0.25], [0.06, 0.012, 0.1], METAL(0xa0a0a8), { rot: [0.6, 0, 0] }); }
  else if (/piston|fist/.test(gear)) { s.blob([rx, ry, rz + 0.04], [0.11, 0.11, 0.12], METAL(0x7a6a5a), { sq: 0.6 }); s.tube([[rx, ry + 0.06, rz - 0.1], [rx, ry + 0.2, rz - 0.15]], 0.025, METAL(0xb08a3a), { rad: 6 }); }
  if (/lantern/.test(w?.gear?.[1] ?? '')) { const [lx, ly, lz] = a.lh; s.blob([lx, ly - 0.12, lz], [0.06, 0.08, 0.06], GLOW(0xc8ff8a), { n: 0 }); s.blob([lx, ly - 0.12, lz], [0.08, 0.1, 0.08], GLASS(0x9ad06a), { n: 0 }); }
  if (/raven/.test(w?.gear?.[1] ?? '')) { s.blob([0.3 * bulk, BT + h * 0.84, -0.02], [0.06, 0.06, 0.1], P(0x1a1a22)); s.spike([0.3 * bulk, BT + h * 0.85, 0.07], [0.3 * bulk, BT + h * 0.84, 0.14], 0.02, P(0xd0a040)); }
  if (/toad/.test(w?.gear?.[1] ?? '')) { s.blob([-0.45, BT + 0.08, 0.35], [0.1, 0.07, 0.1], P(0x6a8a3a)); s.eyes([-0.45, BT + 0.14, 0.42], 0.04, 0.02, 0xffd040); }
  m = s.build(0.03, 1);
  cache.set(k, m);
  return m;
}

export function disposeMinis(): void {
  for (const m of cache.values()) { m.body.dispose(); m.glow?.dispose(); m.glass?.dispose(); }
  cache.clear();
}

// ---------------------------------------------------------------------------------------------------- materials
export interface MiniMats { skin: THREE.MeshStandardMaterial; glow: THREE.MeshBasicMaterial; glass: THREE.MeshStandardMaterial; textures: THREE.Texture[] }
/** Shared materials (a board makes these once). Needs a DOM canvas. */
export function makeMiniMats(): MiniMats {
  // bump: overlapping rounded scales with a fine grain
  const bc = document.createElement('canvas'); bc.width = bc.height = 128;
  const c = bc.getContext('2d')!;
  c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128);
  for (let row = -1; row < 9; row++) for (let col = -1; col < 9; col++) {
    const x = col * 16 + (row % 2 ? 8 : 0), y = row * 14;
    const g = c.createRadialGradient(x, y - 4, 1, x, y, 11);
    g.addColorStop(0, '#c8c8c8'); g.addColorStop(0.75, '#8a8a8a'); g.addColorStop(1, '#303030');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 10, 0, Math.PI); c.lineTo(x - 10, y); c.fill();
  }
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.colorSpace = THREE.NoColorSpace;
  // atlas: cell 0 white, cells 1..15 a body silhouette with the weak zones lit
  const ac = document.createElement('canvas'); ac.width = ac.height = 512;
  const a = ac.getContext('2d')!;
  a.fillStyle = '#fff'; a.fillRect(0, 0, 128, 128);
  for (let m = 1; m < 16; m++) {
    const ox = (m % 4) * 128, oy = Math.floor(m / 4) * 128;
    a.save(); a.translate(ox, oy);
    a.fillStyle = '#1a120c'; a.fillRect(0, 0, 128, 128);
    a.strokeStyle = '#b08a4a'; a.lineWidth = 6; a.strokeRect(5, 5, 118, 118);
    const on = (bit: number) => (m & bit ? '#ffb43a' : '#4a3e34');
    const part = (bit: number, f: () => void) => { a.fillStyle = on(bit); a.shadowColor = m & bit ? '#ff8a1a' : 'transparent'; a.shadowBlur = m & bit ? 10 : 0; a.beginPath(); f(); a.fill(); };
    part(1, () => a.arc(64, 28, 13, 0, TAU));
    part(2, () => a.roundRect(48, 44, 32, 38, 7));
    part(4, () => { a.roundRect(30, 46, 14, 36, 6); a.roundRect(84, 46, 14, 36, 6); });
    part(8, () => { a.roundRect(49, 85, 13, 32, 5); a.roundRect(66, 85, 13, 32, 5); });
    a.restore();
  }
  const atlas = new THREE.CanvasTexture(ac);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.08, bumpMap: bump, bumpScale: 1.4 });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, map: atlas, toneMapped: false });
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false });
  return { skin, glow, glass, textures: [bump, atlas] };
}

/** Every enemy recipe's name pattern (tests: every campaign enemy gets its own sculpt). */
export const recipeOf = (def: EnemyDef): string | null => recipeFor(def)?.match.source ?? null;
