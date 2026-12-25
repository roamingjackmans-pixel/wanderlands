// Bodies, hands and the five outfits. The clothes are the body grown a little and folded, so bands, belts, straps and
// armour plates always hug it. Everything is sculpted in the resting pose (forearms on the table) and bends on bones:
// torso → two shoulder helpers → upper arm → forearm → hand → fingers.
import type { AvatarLook } from '../core/types';
import { type Loose, type Paint, type RGB, type Skin, Figure, blend, hung, mixHex, rgb, rigid, scale, shade } from './figure';
import {
  type Line, type Raw, beside, crease, edgeLines, layLine, loop, mirRaw, around, neckwear, ribbon, ringOn, snap, strap, stretches,
  type M, type Sd, type V, TAU, add, both, cap, clamp, curve, cut, ell, fbm, flip, fn, gauss, grow, half, lathe, mir, mix, mmul, mul, noise, push, put, rbox, rnd, rotM, sph, ss, su, torus, tube, un, vlerp, vsub,
} from './sculpt';

export const UPPER = 0.27, FORE = 0.27;
/** How big each race sits at the table. s: chest, arms and neck; head: the head; f: how far forward they perch;
 *  el: elbows lifted (radians) so short arms clear the table's edge; eye: the nudge to your own eye level. */
export interface Size { s: number; head: number; f: number; el: number; eye: number }
export const SIZE: Record<AvatarLook['species'], Size> = {
  human: { s: 1, head: 1, f: 0, el: 0, eye: 0 }, elf: { s: 1.12, head: 1.02, f: 0, el: 0, eye: 0.02 }, orc: { s: 1.15, head: 1.1, f: 0, el: 0, eye: 0.025 },
  goblin: { s: 0.76, head: 0.86, f: 0.07, el: 0.3, eye: -0.03 }, lizardfolk: { s: 1.07, head: 1.04, f: 0, el: 0, eye: 0.012 }, mushroom: { s: 0.87, head: 0.92, f: 0.035, el: 0.15, eye: -0.018 },
};
/** The seat (small folk shrink towards it, so their feet dangle) and the waist the trunk bends at. */
export const SEAT: V = [0, 0.47, 0], WAIST: V = [0, 0.62, 0];
export const HIP = (z: Size): number => Math.min(1, z.s);
/** How much a point of the trunk belongs to the chest rather than the hips. */
export const chestK = (y: number): number => ss(0.56, 0.9, y);
/** Where a sculpted point of the trunk ends up once its owner is sized and sitting still. */
function seated(z: Size, x: number, y: number, zz: number): V {
  const l = HIP(z), k = chestK(y), w = SEAT[1] + l * (WAIST[1] - SEAT[1]);
  return [mix(l, z.s, k) * x, mix(SEAT[1] + l * (y - SEAT[1]), w + z.s * (y - WAIST[1]), k), mix(l, z.s, k) * zz + z.f];
}
/** The chair as cloth feels it: the seat with everything under it, and the curved back. Above 0 is free air. */
export function chairAt(x: number, y: number, z: number): number {
  const ax = Math.min(Math.abs(x), 0.2), back = z - (-0.205 - 0.075 * ss(0.5, 1.15, y) + 0.055 * (ax / 0.2) ** 2 + 0.026);
  const p = y - 0.486, q = Math.abs(x) - 0.241, h = Math.max(0.045 - Math.abs(p - q), 0), seat = Math.max(p, q, z - 0.225) + (h * h) / 0.18, k = Math.max(0.06 - Math.abs(back - seat), 0); // cloth rounds the seat's edge and the corner behind
  return Math.min(back, seat) - (k * k) / 0.24;
}
/** Bones of the body mesh. Per arm (side 0 = +x, 1 = -x): helpers, upper, fore, hand, then three for each finger (index first) and three for the thumb. */
export const BB = { body: 0, sh1: 1, sh2: 2, up: 3, fo: 4, ha: 5, fi: 6, th: 18, per: 20, chest: 41, count: 42 } as const;

/** An arm pose: shoulder, the joint angles (as the rig uses them) and how the fingers curl. */
export interface ArmPose { S: V; sx: number; sz: number; ex: number; ez: number; hx: number; hy: number; hz: number; curl: number; tip: number }
export interface ArmFrame extends ArmPose { E: V; W: V; Mu: M; Mf: M; Mh: M; dU: V; dF: V }
export function frameOf(p: ArmPose): ArmFrame {
  const Mu = rotM(p.sx, 0, p.sz), Mf = mmul(Mu, rotM(p.ex, 0, p.ez)), Mh = mmul(Mf, rotM(p.hx, p.hy, p.hz));
  const dU = mul(Mu, [0, -1, 0]), dF = mul(Mf, [0, -1, 0]);
  const E = add(p.S, [dU[0] * UPPER, dU[1] * UPPER, dU[2] * UPPER]), W = add(E, [dF[0] * FORE, dF[1] * FORE, dF[2] * FORE]);
  return { ...p, Mu, Mf, Mh, dU, dF, E, W };
}
/** Joint angles that take the forearm along `dir` from an upper arm at (sx, sz). */
function aim(sx: number, sz: number, dir: V): { ex: number; ez: number } {
  const m = rotM(sx, 0, sz), v: V = [m[0] * dir[0] + m[3] * dir[1] + m[6] * dir[2], m[1] * dir[0] + m[4] * dir[1] + m[7] * dir[2], m[2] * dir[0] + m[5] * dir[1] + m[8] * dir[2]];
  const l = Math.hypot(...v); return { ez: Math.asin(clamp(v[0] / l, -1, 1)), ex: Math.atan2(-v[2], -v[1]) };
}
/** At the table: elbows out, forearms resting on the edge, hands on the felt and turned a little inward. */
export const REST: ArmPose = { S: [0.2, 1.12, 0], sx: -0.68, sz: 0.2, ...aim(-0.68, 0.2, [-0.31, -0.235, 0.92]), hx: -0.14, hy: 0, hz: 0.16, curl: 0.16, tip: 0.3 };
/** Your own arms, seen from your eyes. */
export const FP: ArmPose = { S: [0.27, 1.07, 0.24], sx: -0.787, sz: 0.067, ex: -0.694, ez: -0.1, hx: -0.3, hy: 0, hz: 0.05, curl: 0.42, tip: 0.5 };

// ------------------------------------------------------------------------------------------------ hands
/** One finger: its knuckle, how it leans when spread for sculpting, when relaxed and when folded, bone lengths, girth. */
interface Finger { base: V; splay: number; rest: number; fold: number; len: V; r: number }
export const FINGERS: Finger[] = [
  { base: [-0.03, -0.079, 0.001], splay: -0.18, rest: -0.06, fold: 0.03, len: [0.0425, 0.0265, 0.0225], r: 0.0094 },
  { base: [-0.0098, -0.083, 0.0035], splay: -0.05, rest: -0.012, fold: 0.005, len: [0.047, 0.0305, 0.023], r: 0.0096 },
  { base: [0.0103, -0.0795, 0.0025], splay: 0.09, rest: 0.04, fold: -0.02, len: [0.0435, 0.0285, 0.0225], r: 0.009 },
  { base: [0.0288, -0.0705, -0.001], splay: 0.25, rest: 0.115, fold: -0.05, len: [0.0335, 0.021, 0.0195], r: 0.0079 },
];
export interface HandKind { fat: number; long: number; claw: boolean }
export const HANDS: Record<AvatarLook['species'], HandKind> = {
  human: { fat: 1, long: 1, claw: false }, elf: { fat: 0.9, long: 1.08, claw: false }, orc: { fat: 1.2, long: 1.0, claw: false },
  goblin: { fat: 0.9, long: 1.16, claw: true }, lizardfolk: { fat: 1.02, long: 1.04, claw: true }, mushroom: { fat: 1.16, long: 0.84, claw: false },
};
/** The hand is sculpted open, fingers apart and barely bent, so no two of them ever fuse; the rig then relaxes it. */
export const OPEN: V = [0.1, 0.2, 0.13];
export const wide = (k: HandKind): number => mix(1, k.fat, 0.85);
export const knuckleAt = (i: number, k: HandKind): V => { const b = FINGERS[i]!.base; return [b[0] * wide(k), b[1], b[2] * k.fat]; };
/** The thumb: where it leaves the wrist, bone lengths, and for each bone its direction and the way its nail side faces. */
export const THUMB = { at: [-0.019, -0.013, -0.005] as V, len: [0.0415, 0.0325, 0.0275] as V, r: [0.0135, 0.0116, 0.0104, 0.0088] };
type ThumbPose = readonly [V, V, V, V, V, V];
export const THUMBS: Record<'open' | 'rest' | 'fist' | 'up', ThumbPose> = {
  open: [[-0.66, -0.72, -0.2], [-0.5, -0.86, -0.12], [-0.3, -0.95, -0.05], [-0.8, 0, 0.6], [-0.85, 0, 0.5], [-0.88, 0, 0.45]],
  rest: [[-0.58, -0.78, -0.2], [-0.32, -0.94, -0.12], [-0.06, -0.99, -0.08], [-0.8, 0, 0.5], [-0.88, 0, 0.4], [-0.9, 0, 0.35]],
  fist: [[-0.36, -0.68, -0.64], [0.34, -0.74, -0.58], [0.9, -0.42, -0.08], [-0.9, 0, 0.1], [-0.75, 0.1, -0.6], [-0.35, -0.2, -0.9]],
  up: [[-0.76, -0.62, -0.14], [-0.98, -0.16, 0.02], [-0.98, 0.16, 0.06], [-0.55, 0.45, 0.7], [-0.1, 0.75, 0.65], [0.1, 0.8, 0.6]],
};
export const thumbAt = (k: HandKind): V => [THUMB.at[0] * wide(k), THUMB.at[1], THUMB.at[2]];
const unit = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** A digit in the sculpted pose: joints p, and per bone its direction d and nail side up. */
export interface Digit { p: V[]; d: V[]; up: V[]; r: number[] }
export function digits(k: HandKind): Digit[] {
  const out: Digit[] = FINGERS.map((f, i) => {
    const cs = Math.cos(f.splay), sn = Math.sin(f.splay), p: V[] = [knuckleAt(i, k)], d: V[] = [], up: V[] = [], R = f.r * k.fat; let a = 0;
    f.len.forEach((l, j) => { a += OPEN[j]!; const v: V = [sn * Math.cos(a), -cs * Math.cos(a), -Math.sin(a)], u: V = [sn * Math.sin(a), -cs * Math.sin(a), Math.cos(a)]; d.push(v); up.push(u); const q = p[j]!; p.push([q[0] + v[0] * l * k.long, q[1] + v[1] * l * k.long, q[2] + v[2] * l * k.long]); });
    return { p, d, up, r: [R, R * 0.965, R * 0.9, R * 0.8] };
  });
  const p: V[] = [thumbAt(k)], d: V[] = [], up: V[] = [], lg = mix(1, k.long, 0.6);
  for (let j = 0; j < 3; j++) { const v = unit(THUMBS.open[j] as V), u = THUMBS.open[j + 3] as V, q = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], l = THUMB.len[j]! * lg; d.push(v); up.push(unit([u[0] - v[0] * q, u[1] - v[1] * q, u[2] - v[2] * q])); const e = p[j]!; p.push([e[0] + v[0] * l, e[1] + v[1] * l, e[2] + v[2] * l]); }
  out.push({ p, d, up, r: THUMB.r.map((x) => x * k.fat) }); return out;
}
const along = (p: V, d: V, l: number, u?: V, h = 0): V => [p[0] + d[0] * l + (u ? u[0] * h : 0), p[1] + d[1] * l + (u ? u[1] * h : 0), p[2] + d[2] * l + (u ? u[2] * h : 0)];
const perp = (d: V, up: V): M => { // columns: side, along the finger, out of the nail
  const s: V = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  return [s[0], d[0], up[0], s[1], d[1], up[1], s[2], d[2], up[2]];
};
export function handSd(k: HandKind): { skin: Sd; nails: Sd } {
  const F = k.fat, w = wide(k), D = digits(k);
  const palm = su(0.016, tube([[0, 0.05, 0], [0, 0.012, 0], [0, -0.012, -0.001]], [0.0255 * F, 0.0258 * F, 0.027 * F], { flat: [0, 0, 1], k: 1.28, n: 8 }),
    ...FINGERS.map((_, i) => { const b = knuckleAt(i, k); return cap([b[0] * 0.62, -0.012, 0], [b[0] * 0.98, b[1] + 0.004, b[2] - 0.0015], 0.0122 * F, 0.0104 * F); }),
    ell([-0.021 * w, -0.034, -0.0095], [0.0145 * F, 0.027, 0.0125 * F], [0, 0, -0.42]), ell([0.0225 * w, -0.036, -0.0075], [0.0118 * F, 0.029, 0.0112 * F], [0, 0, 0.08])); // the ball of the thumb, the heel of the hand
  const fs: Sd[] = [], nails: Sd[] = [];
  D.forEach((g, i) => {
    const th = i === 4, [a, b, c, e] = g.p as [V, V, V, V], r = g.r, u = g.up, L = Math.hypot(...vsub(e, c)), tip = along(c, g.d[2]!, L - r[3]! * 0.78);
    // one tapering tube: only a hint of the joints, a soft pad under the tip, and a round end
    let s = tube([along(a, g.d[0]!, th ? 0.004 : -0.012), th ? along(a, g.d[0]!, 0.02) : a, vlerp(a, b, th ? 0.72 : 0.5), b, vlerp(b, c, 0.5), c, vlerp(c, tip, 0.5), tip], [r[0]! * 0.98, r[0]!, r[0]! * (th ? 0.92 : 0.965), r[1]! * 1.0, r[1]! * 0.955, r[2]! * 1.0, r[2]! * 0.97, r[3]! * 0.93], { n: 28, flat: u[1], k: 1.06 });
    s = su(r[2]! * 0.9, s, ell(along(c, g.d[2]!, L * 0.48, u[2], -r[2]! * 0.1), [r[2]! * 0.72, L * 0.3, r[2]! * 0.72], [0, 0, 0]));
    const m = perp(g.d[2]!, u[2]!);
    if (k.claw) nails.push(tube([along(tip, g.d[2]!, -r[3]! * 0.5, u[2], r[3]! * 0.42), along(tip, g.d[2]!, 0.008, u[2], r[3]! * 0.4), along(tip, g.d[2]!, 0.0165, u[2], -0.0022)], [r[3]! * 0.58, r[3]! * 0.44, 0.0009], { n: 10 }));
    else { // a flat nail bedded in the finger: the finger's own surface, a hair's breadth proud
      const R = r[2]! * 0.93, at = along(c, g.d[2]!, L * 0.68, u[2], R * 0.88), hl = L * (th ? 0.35 : 0.33); nails.push(both(grow(s, 0.00062), put(rbox([0, 0, 0], [R * 0.62, hl, R * 0.6], R * 0.52), at, m), 0.0005));
    }
    fs.push(s);
  });
  const kn = FINGERS.map((_, i) => { const b = knuckleAt(i, k); return ell([b[0], b[1] + 0.001, b[2] + 0.0026 * F], [0.0078 * F, 0.0092, 0.0078 * F]); });
  const P = su(0.009, palm, ...kn);
  let b = P.b; for (const f of fs) b = [Math.min(b[0], f.b[0]), Math.min(b[1], f.b[1]), Math.min(b[2], f.b[2]), Math.max(b[3], f.b[3]), Math.max(b[4], f.b[4]), Math.max(b[5], f.b[5])];
  const kk = [0.0085, 0.0085, 0.0085, 0.0085, 0.019]; // each finger melts into the palm, but never into its neighbour
  return { skin: fn((x, y, z) => { const d = P.f(x, y, z); let m = d; if (d > 0.13) return d - 0.06; for (let i = 0; i < 5; i++) { const e = fs[i]!.f(x, y, z), h = kk[i]! - Math.abs(d - e), q = Math.min(d, e) - (h > 0 ? (h * h) / (4 * kk[i]!) : 0); if (q < m) m = q; } return m; }, b), nails: un(...nails) };
}

// ------------------------------------------------------------------------------------------------ which bone moves what
const near = (x: number, y: number, z: number, a: V, b: V): number => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1); return Math.hypot(px - vx * h, py - vy * h, pz - vz * h); };
export function bodySkin(a: ArmFrame, all = false, cape = false): Skin {
  const n: V = [a.dU[0] + a.dF[0], a.dU[1] + a.dF[1], a.dU[2] + a.dF[2]], l = Math.hypot(...n);
  return (x, y, z, o) => {
    const side = x > 0 ? 0 : BB.per, ax = Math.abs(x);
    let A = 1;
    if (cape) { const h = clamp(((ax - a.S[0]) * a.dU[0] + (y - a.S[1]) * a.dU[1] + (z - a.S[2]) * a.dU[2]) / UPPER, 0, 1), under = a.S[1] + a.dU[1] * UPPER * h - y; A = ss(0.19, 0.07, under); }
    if (!all) {
      const dA = Math.min(near(ax, y, z, a.S, a.E), near(ax, y, z, a.E, a.W)), cx = Math.max(0, ax - 0.1), cy = Math.max(0.5 - y, 0, y - 1.1), cz = Math.max(0, Math.abs(z) - 0.03), dT = Math.hypot(cx, cy, cz);
      A *= (cape ? ss(0.16, 0.92, dT / (dT + dA + 1e-6)) : ss(0.38, 0.68, dT / (dT + dA + 1e-6))) * ss(0.6, 0.72, y); // loose cloth shares the bend over a wider stretch
      if (cape) A *= mix(1, mix(0.45, 1, ss(0, 0.11, ax - mix(0.08, 0.215, ss(1.13, 0.9, y)))), ss(0.02, 0.07, z)); // and its front edge stays with the chest
    }
    const h = ((ax - a.E[0]) * n[0] + (y - a.E[1]) * n[1] + (z - a.E[2]) * n[2]) / l, ke = cape ? 0 : ss(-0.05, 0.05, h) * ss(0.6, 0.95, A); // a cape hangs from the upper arm and never follows the forearm
    if (ke >= 1) { o.i = [BB.fo + side, 0, 0, 0]; o.w = [1, 0, 0, 0]; return; }
    const c = A * 3, i = Math.min(2, Math.floor(c)), f = c - i, B = [BB.body, BB.sh1 + side, BB.sh2 + side, BB.up + side];
    o.i = [B[i]!, B[i + 1]!, BB.fo + side, 0]; o.w = [(1 - f) * (1 - ke), f * (1 - ke), ke, 0];
  };
}
/** Which bones move a point of the hand: palm, then the bones of the nearest finger, with the webs shared between two. */
function handSkin(a: ArmFrame, k: HandKind): Skin {
  const m = a.Mh, D = digits(k), dist = [0, 0, 0, 0, 0];
  const pr = (g: Digit, j: number, x: number, y: number, z: number, v: V): number => { const p = g.p[j]!; return (x - p[0]) * v[0] + (y - p[1]) * v[1] + (z - p[2]) * v[2]; };
  const mid = D.map((g) => [g.d[0]!, unit(add(g.d[0]!, g.d[1]!)), unit(add(g.d[1]!, g.d[2]!))] as [V, V, V]);
  return (X, Y, Z, o) => {
    const side = X > 0 ? 0 : BB.per, wx = Math.abs(X) - a.W[0], wy = Y - a.W[1], wz = Z - a.W[2];
    const x = m[0] * wx + m[3] * wy + m[6] * wz, y = m[1] * wx + m[4] * wy + m[7] * wz, z = m[2] * wx + m[5] * wy + m[8] * wz, wr = ss(0.024, -0.012, y);
    for (let i = 0; i < 5; i++) { const g = D[i]!; dist[i] = Math.min(near(x, y, z, g.p[0]!, g.p[1]!) - g.r[0]!, near(x, y, z, g.p[1]!, g.p[2]!) - g.r[1]!, near(x, y, z, g.p[2]!, g.p[3]!) - g.r[2]!); }
    let b = 0; for (let i = 1; i < 4; i++) if (dist[i]! < dist[b]!) b = i;
    const T = D[4]!, bt = BB.th + side, f0 = ss(0.002, 0.034, pr(T, 0, x, y, z, T.d[0]!)) * ss(0.013, 0.002, dist[4]!);
    if (f0 > 0 && dist[4]! < dist[b]!) { const f2 = ss(-0.009, 0.009, pr(T, 1, x, y, z, mid[4]![1])) * f0, f3 = ss(-0.007, 0.007, pr(T, 2, x, y, z, mid[4]![2])) * f0; o.i = [wr < 1 ? BB.fo + side : BB.ha + side, bt, bt + 1, bt + 2]; o.w = [1 - f0, f0 - f2, f2 - f3, f3]; if (wr < 1) { o.i = [BB.fo + side, bt, BB.ha + side, 0]; o.w = [1 - wr, f0 * wr, (1 - f0) * wr, 0]; } return; }
    const g = D[b]!, u = pr(g, 0, x, y, z, g.up[0]!), f1 = ss(-0.012, 0.011, pr(g, 0, x, y, z, g.d[0]!) - 0.4 * Math.max(0, -u)), f2 = ss(-0.0085, 0.0085, pr(g, 1, x, y, z, mid[b]![1])) * f1, f3 = ss(-0.007, 0.007, pr(g, 2, x, y, z, mid[b]![2])) * f1, B = BB.fi + side + b * 3;
    if (f2 > 0) { o.i = [BB.ha + side, B, B + 1, B + 2]; o.w = [1 - f1, f1 - f2, f2 - f3, f3]; return; }
    let c = -1; for (let i = Math.max(0, b - 1); i <= Math.min(3, b + 1); i++) if (i !== b && (c < 0 || dist[i]! < dist[c]!)) c = i;
    const q = 0.5 * ss(0.006, 0, dist[c]! - dist[b]!); o.i = [BB.ha + side, B, BB.fi + side + c * 3, BB.fo + side]; o.w = [(1 - f1) * wr, f1 * (1 - q) * wr, f1 * q * wr, 1 - wr];
  };
}

// ------------------------------------------------------------------------------------------------ cloth
interface ArmUV { t: number; a: number; d: number }
const uvA: ArmUV = { t: 0, a: 0, d: 0 };
/** Where a point is along the arm: t 0..1 to the elbow, 1..2 to the wrist, and the angle round it. */
function armAt(f: ArmFrame, x: number, y: number, z: number): ArmUV {
  x = Math.abs(x);
  const pr = (o: V, d: V, L: number): number => clamp(((x - o[0]) * d[0] + (y - o[1]) * d[1] + (z - o[2]) * d[2]) / L, -0.3, 1.4);
  const a = pr(f.S, f.dU, UPPER), b = pr(f.E, f.dF, FORE), k = ss(-0.12, 0.12, b), m = k > 0.5 ? f.Mf : f.Mu, o = k > 0.5 ? f.E : f.S, wx = x - o[0], wy = y - o[1], wz = z - o[2];
  uvA.t = mix(Math.min(a, 1), 1 + b, k); uvA.a = Math.atan2(m[0] * wx + m[3] * wy + m[6] * wz, m[2] * wx + m[5] * wy + m[8] * wz); uvA.d = Math.hypot(wx, wy, wz); return uvA;
}
function sleeveFolds(f: ArmFrame, amt: number, seed: number): (x: number, y: number, z: number) => number {
  return (x, y, z) => {
    const u = armAt(f, x, y, z), s = x > 0 ? seed : seed + 9, c = Math.cos(u.a), n = noise(u.t * 5.2 + 0.7 * c, Math.sin(u.a) * 1.1 + s, c * 1.1);
    const el = Math.exp(-(((u.t - 1.02) / 0.24) ** 2)), wr = Math.exp(-(((u.t - 1.8) / 0.16) ** 2)), sh = Math.exp(-(((u.t - 0.12) / 0.2) ** 2));
    const rings = Math.sin(u.t * 46 + 1.6 * c + 2.2 * noise(u.t * 6, c * 1.4 + s, 3)) * (0.55 + 0.45 * c);
    return amt * (0.0058 * crease(n) * (0.45 + 0.6 * el + 0.5 * wr + 0.4 * sh) + 0.0052 * rings * (el * 0.9 + wr * 0.75));
  };
}
function drape(amt: number, seed: number): (x: number, y: number, z: number) => number {
  return (x, y, z) => { const a = Math.atan2(x, z); return amt * (0.0085 * crease(around(a + y * 1.16, 1.9, y * 2.4 + seed, seed)) + 0.0036 * crease(around(a - y * 0.87, 4.6, y * 6, seed + 4))); };
}
const clothPaint = (c: number, o: Partial<Paint> = {}): Paint => {
  const deep = rgb(shade(c, 0.55)), lit = rgb(mixHex(c, 0xffe8c8, 0.14));
  return { col: c, rough: 0.86, fuzz: 0.55, grain: [0.00055, 0, 0.0004, 0], uv: 13, mot: 0.1, ao: 1.1, ...o, tint: (x, y, z, nx, ny, nz, k) => { blend(k, deep, 0.35 * ss(0.2, -0.9, ny)); blend(k, lit, 0.5 * ss(0.3, 1, ny)); o.tint?.(x, y, z, nx, ny, nz, k); } };
};
const leatherPaint = (c: number, o: Partial<Paint> = {}): Paint => ({ col: c, rough: 0.52, grain: [0, 0.0011, 0.0005, 0], uv: 12, mot: 0.16, worn: 0.55, ao: 1.1, ...o });
const metalPaint = (c: number, o: Partial<Paint> = {}): Paint => ({ col: c, rough: 0.4, metal: 0.72, grain: [0, 0, 0.00032, 0], uv: 5, mot: 0.08, worn: 0.8, ao: 1.15, ...o });
/** The trim colour as thread or metal: metallic only for the metal-like ones. */
const trimPaint = (c: number, o: Partial<Paint> = {}): Paint => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, gold = r > 150 && r - b > 60, silver = Math.abs(r - b) < 16 && r > 140; return { col: c, rough: gold || silver ? 0.4 : 0.6, metal: gold ? 0.55 : silver ? 0.6 : 0.1, grain: [0.0009, 0, 0, 0], uv: 16, worn: 0.35, ...o }; void g; };
const brass = 0xc79a45, steel = 0x9a9ca4;

export interface BodyBuild { shoulders: Sd }
const T: MeshOptLite = { cell: 0.0098 }, SL: MeshOptLite = { cell: 0.0084 };
interface MeshOptLite { cell: number }

/** Each race's neck where a collar sits: how thick, and how far forward its middle is. */
export interface Neck { r: number; z: number }
export const NECKS: Record<AvatarLook['species'], Neck> = { human: { r: 0.055, z: -0.007 }, elf: { r: 0.047, z: -0.007 }, orc: { r: 0.079, z: -0.015 }, goblin: { r: 0.043, z: -0.011 }, lizardfolk: { r: 0.065, z: -0.02 }, mushroom: { r: 0.082, z: 0.004 } };
/** The body under the clothes; cloth climbs a little way up the neck and ends in a clean, round neckline. */
function torso(bulk: number, n: Neck): Sd {
  const b = bulk, tr = trunk(b), up = su(0.05, tr, tube([[0, 1.04, n.z], [0, 1.12, n.z], [0, 1.2, n.z]], [n.r * 0.7, n.r + 0.017, n.r + 0.0075], { n: 8 }));
  return cut(both(up, half([0, 1.172, n.z], [0, 1, 0.34]), 0.007), cap([0, 1.15, n.z], [0, 1.3, n.z], n.r + 0.0005), 0.005);
}
/** Positive inside the hole a garment leaves for the neck: round, lower in front than behind, never down the back. */
const neckhole = (n: Neck, r: number, front: number) => (x: number, y: number, z: number): number => { const q = Math.hypot(x, z - n.z); const A = n.r + r - q, B = y - mix(1.174, front, ss(-0.55, 0.45, (z - n.z) / (q + 1e-6))), h = Math.max(0, 0.026 - Math.abs(A - B)) / 0.026; return Math.min(A, B) - h * h * 0.0065; };
function trunk(b: number): Sd {
  return su(0.055, ell([0, 0.985, -0.002], [0.158 + b, 0.165, 0.102 + b * 0.8]), ell([0, 0.75, 0.012], [0.138 + b, 0.19, 0.105 + b * 1.1]), ell([0, 0.56, 0.0], [0.168 + b, 0.115, 0.13 + b]),
    mir(cap([0.05, 1.175, -0.022], [0.165, 1.128, -0.008], 0.042 + b * 0.5, 0.056 + b * 0.6)));
}
const legs = (r: number): Sd => su(0.045, ell([0, 0.565, 0.0], [0.158 + (r - 0.06), 0.1, 0.122 + (r - 0.06)]), mir(push(tube([[0.085, 0.54, 0.02], [0.108, 0.55, 0.22], [0.12, 0.52, 0.405], [0.122, 0.42, 0.45], [0.122, 0.26, 0.44], [0.122, 0.1, 0.43]], [r + 0.022, r + 0.012, r, r * 0.9, r * 0.82, r * 0.7], { n: 16 }), 0.012, (x, y, z) => 0.0065 * crease(noise(x * 12, y * 13, z * 13 + 3)) + 0.0035 * Math.sin(y * 90 + 2 * noise(x * 9, y * 9, z * 9)) * gauss(z - 0.33, 0.06) * ss(0.53, 0.47, y))));
function boots(f: Figure, col: number, cuff: number): void {
  const b = su(0.02, cap([0.122, 0.27, 0.436], [0.122, 0.09, 0.43], 0.056, 0.046), ell([0.122, 0.05, 0.452], [0.047, 0.05, 0.07]), ell([0.125, 0.036, 0.525], [0.045, 0.036, 0.062]));
  f.part(mir(push(both(b, half([0, 0.004, 0], [0, -1, 0]), 0.004), 0.006, (x, y, z) => 0.0035 * crease(noise(x * 14, y * 34, z * 14)) * ss(0.06, 0.12, y) * ss(0.26, 0.2, y))), leatherPaint(col), { cell: 0.013 }, rigid(BB.body));
  f.part(mir(torus([0.122, 0.275, 0.436], 0.056, 0.013)), leatherPaint(cuff), { cell: 0.0115 }, rigid(BB.body));
  f.part(mir(both(grow(b, 0.0045), fn((_x, y, z) => Math.max(y - (z < 0.43 ? 0.026 : 0.017), -y), [-0.3, 0, 0.3, 0.3, 0.03, 0.65]), 0.003)), leatherPaint(0x1c1410), { cell: 0.0095 }, rigid(BB.body));
}
/** A band round a shape between two heights (or any region): the shape grown by r, kept inside the region. */
const band = (s: Sd, r: number, region: Sd['f'], b: Sd['b'], k = 0.004): Sd => both(grow(s, r), fn(region, b), k);
const ALL: Sd['b'] = [-0.5, 0, -0.5, 0.5, 1.4, 0.75];
/** Where a point of the trunk hangs from: shared between hips and chest by its height, as the cloth round it is. */
const onTrunk = (at: V): Pick<Loose, 'on' | 'also'> => ({ on: BB.body, also: [BB.chest, chestK(at[1])] });
/** A strip that hangs down the front (or side) of someone and rests against them: one bone, or two in a row. */
function hangs(f: Figure, p: V[], out: V, o: Partial<Loose> = {}): number[] {
  const ids: number[] = []; for (let i = 0; i < p.length - 1; i++) { const first = !i, to = p[i + 1]!; ids.push(f.hang({ at: p[i]!, to, ...(first ? onTrunk(p[0]!) : { on: ids[i - 1]! }), sag: 1, hz: 1.7 + 0.5 * i, drag: 0.22, max: 1, wall: { on: to[1] > 0.7 ? BB.chest : BB.body, n: out, give: 0 }, ...o })); } return ids;
}
/** Weights for a strip hung on bones that take over from each other at the heights `y` (top first). */
const downStrip = (base: Skin, ids: number[], y: number[], soft = 0.012): Skin => hung(base, ...ids.map((b, i): [number, (x: number, y: number) => number] => [b, (_x, yy) => ss(y[i]! + soft, y[i]! - soft, yy) * (i + 1 < ids.length ? ss(y[i + 1]! - soft, y[i + 1]! + soft, yy) : 1)]));
/** A level line right round a shape, at the height y(x, z). */
function hemLine(s: Sd, y: (x: number, z: number) => number, n = 56): Line[] { return [{ closed: true, p: Array.from({ length: n }, (_, i) => { const g = i / n * TAU, dx = Math.sin(g), dz = Math.cos(g); let q = 0.36, h = y(0.2 * dx, 0.2 * dz); for (let k = 0; k < 40; k++) { const d = s.f(dx * q, h, dz * q); q -= d * 0.9; h = y(dx * q, dz * q); if (Math.abs(d) < 0.0003) break; } return [dx * q, h, dz * q] as V; }) }]; }

/** Everything the arm of an outfit needs. */
interface Arm { a: ArmFrame; skin: Skin; f: Figure; all: boolean; neck: Neck }
/** A loop round the forearm (or upper arm) on a shape: t as in armAt. */
function armLoop(a: ArmFrame, on: Sd, t: number, n = 36): Line { const m = t < 1 ? a.Mu : a.Mf, c = t < 1 ? vlerp(a.S, a.E, t) : vlerp(a.E, a.W, t - 1); return ringOn(on, c, [m[0], m[3], m[6]], [m[2], m[5], m[8]], 0.13, n); }
const armLine = (a: ArmFrame): V[] => [add(a.S, [0, 0.002, 0]), vlerp(a.S, a.E, 0.5), a.E, vlerp(a.E, a.W, 0.5), a.W];
function hands(c: Arm, L: AvatarLook): void {
  const k = HANDS[L.species], h = handSd(k), fine = c.all ? 0.0026 : 0.003, scaly = L.species === 'lizardfolk';
  const red = rgb(mixHex(L.skin, L.species === 'human' || L.species === 'elf' ? 0xc84a38 : shade(L.skin, 0.6), 0.5)), m = c.a.Mh, W = c.a.W;
  const loc = (x: number, y: number, z: number): V => { const a = Math.abs(x) - W[0], b = y - W[1], d = z - W[2]; return [m[0] * a + m[3] * b + m[6] * d, m[1] * a + m[4] * b + m[7] * d, m[2] * a + m[5] * b + m[8] * d]; };
  const D = digits(k), spots = D.flatMap((g, q): [V, number, number][] => [...(q < 4 ? [[g.p[0]!, 0.011, 0.75] as [V, number, number]] : []), [g.p[1]!, 0.008, 0.7], [g.p[3]!, 0.01, 0.8]]);
  const skin: Paint = { col: L.skin, fine: 0.3, rough: scaly ? 0.42 : 0.56, soft: scaly ? 0.4 : 0.85, mot: 0.05, ao: 0.75, grain: scaly ? [0, 0, 0.0003, 0.0018] : [0, 0.00005, 0.00022, 0], uv: scaly ? 11 : 14, tint: (x, y, z, _a, _b, _c, o: RGB) => { // warmer where the blood shows: knuckles, joints and fingertips
    const p = loc(x, y, z); let r = 0; for (const [q, w, n] of spots) r = Math.max(r, n * gauss(Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) * 0.6), w));
    blend(o, red, 0.27 * r); } };
  const place = (s: Sd): Sd => { const w = put(s, W, m); return un(w, flip(w)); }, sk = handSkin(c.a, k);
  c.f.part(place(h.skin), skin, { cell: fine }, sk);
  c.f.part(place(h.nails), k.claw ? { col: 0x3a3026, fine: 0.3, rough: 0.35, soft: 0.2 } : { col: mixHex(L.skin, 0xf8cfc2, L.species === 'orc' ? 0.12 : 0.28), fine: 0.2, rough: 0.3, soft: 0.7, ao: 0.5 }, { cell: fine * 0.72 }, sk, false);
}

// ------------------------------------------------------------------------------------------------ the five outfits
function robe(f: Figure, L: AvatarLook, c: Arm, bulk: number): void {
  const a = c.a, C = L.outfitColor, cell = c.all ? 0.0072 : 0.0082;
  const body = torso(bulk + 0.012, c.neck), W2 = add(a.W, [a.dF[0] * 0.012, a.dF[1] * 0.012, a.dF[2] * 0.012]), low = (p: V, d: number): V => [p[0], p[1] - d, p[2]];
  // wide sleeves: a loose tube with a deep pouch under the wrist, where the weight of the cloth hangs
  const line: V[] = [a.S, vlerp(a.S, a.E, 0.5), a.E, low(vlerp(a.E, a.W, 0.5), 0.004), low(W2, 0.002)];
  let sl = tube(line, [0.069, 0.066, 0.069, 0.066, 0.07], { n: 14 });
  sl = su(0.034, sl, tube([low(a.E, 0.012), low(vlerp(a.E, a.W, 0.55), 0.026), low(W2, 0.026)], [0.05, 0.055, 0.06], { n: 8 }));
  const mouth = add(a.W, [-a.dF[0] * 0.012, -a.dF[1] * 0.012, -a.dF[2] * 0.012]), end = half(mouth, [a.dF[0], a.dF[1] + 0.28, a.dF[2]]);
  const rf0 = sleeveFolds(a, 1.25, 1), rf = (x: number, y: number, z: number): number => Math.max(-0.0035, rf0(x, y, z)), full = push(sl, 0.014, rf);
  const inner = both(grow(sl, -0.0205), half(add(a.W, [-a.dF[0] * 0.15, -a.dF[1] * 0.15, -a.dF[2] * 0.15]), [-a.dF[0], -a.dF[1], -a.dF[2]]), 0.02);
  // each sleeve's mouth swings below the wrist, and slides back down the arm when the hand goes up
  const at = vlerp(a.E, a.W, 0.22), mid = low(a.W, 0.012), M = (v: V): V => [-v[0], v[1], v[2]], sway = [1, -1].map((s) => f.hang({ at: s > 0 ? at : M(at), to: s > 0 ? mid : M(mid), on: BB.fo + (s > 0 ? 0 : BB.per), sag: 0.24, hz: 2.1, drag: 0.24, max: 0.2, slip: 0.062 }));
  const sleeveSkin = hung(c.skin, [(x) => sway[x > 0 ? 0 : 1]!, (x, y, z) => { if (z < 0.1 || y < 0.6) return 0; const u = armAt(a, x, y, z); return u.t < 1.15 || u.d > 0.13 || y < 0.66 ? 0 : 0.94 * ss(1.2, 1.78, u.t); }]);
  // the arm inside
  f.part(mir(tube([vlerp(a.E, a.W, 0.3), vlerp(a.E, a.W, 0.7), add(a.W, [a.dF[0] * 0.012, a.dF[1] * 0.012, a.dF[2] * 0.012])], [0.043, 0.036, 0.0265], { n: 8 })), { col: L.skin, rough: 0.56, soft: 0.85, mot: 0.05 }, { cell: 0.0078 }, c.skin);
  const trims = (): void => { // a turned cuff, and a cord round its lip
    const on = grow(full, 0.0008), rims = (d: number): Line[] => edgeLines(full, (x, y, z) => end.f(x, y, z) + d, 0.011, 0.009, [0.02, 0.62, 0.3, 0.42, 1, 0.75]);
    f.line(() => mirRaw(strap(rims(0.021), on, 0.0175, 0.0052, { wave: (_u, v) => 0.28 * ss(0.7, 0.86, Math.abs(v)) })), clothPaint(L.trimColor, { fuzz: 0.25, rough: 0.55 }), sleeveSkin);
    f.line(() => mirRaw(ribbon(rims(0.0035), on, 0.0048, 0.0048, 8, 0)), trimPaint(L.trimColor), sleeveSkin);
  };
  if (c.all) { f.part(mir(cut(both(full, end, 0.006), inner, 0.006)), clothPaint(C), { cell, shell: 0.0205 }, sleeveSkin); trims(); return; }
  // the skirt lies over the lap in long folds and falls from the knees
  let skirt = su(0.07, ell([0, 0.56, 0.0], [0.19 + bulk, 0.13, 0.15 + bulk]), mir(cap([0.09, 0.545, 0.05], [0.115, 0.535, 0.41], 0.098, 0.084)), rbox([0, 0.53, 0.22], [0.1, 0.066, 0.21], 0.05), cap([-0.09, 0.505, 0.4], [0.09, 0.505, 0.4], 0.08));
  const hang = fn((x, y, z) => { const t = clamp((0.52 - y) / 0.48, 0, 1), w = 0.19 + 0.035 * t, zz = 0.435 + 0.025 * t + 0.02 * Math.cos(x * 9); const q = 0.016 * (0.35 + t) * Math.sin(x * 62 + 2.4 * noise(x * 7, y * 3, 1)); return Math.max(Math.hypot(Math.max(0, Math.abs(x) - w + 0.05), Math.max(0, Math.abs(z - zz - q) - 0.012)) - 0.05 * (0.6 + 0.4 * t), y - 0.55, 0.03 - y) * 0.62; }, [-0.27, 0.02, 0.33, 0.27, 0.56, 0.56]);
  skirt = push(su(0.045, skirt, hang), 0.014, (x, y, z) => (0.0055 * crease(noise(x * 9, y * 3 + 4, z * 4)) + 0.0042 * Math.sin(x * 52 + 2.2 * noise(x * 5, 2, z * 4)) * ss(0.12, 0.22, z)) * ss(0.7, 0.55, y));
  const calm = (x: number, y: number, z: number): number => 1 - ss(0.15, 0.09, Math.abs(x)) * ss(0, 0.05, z) * ss(0.83, 0.88, y), dr = drape(1, 2); // no folds where the front is laid across
  const chest = push(body, 0.014, (x, y, z) => dr(x, y, z) * calm(x, y, z)); let main = su(0.03, chest, mir(sl)); main = push(main, 0.014, (x, y, z) => { const ang = Math.atan2(x, z); return rf(x, y, z) * ss(0.17, 0.24, Math.abs(x)) * ss(0.7, 0.8, y) + 0.0042 * calm(x, y, z) * Math.sin(ang * 21 + 4 * around(ang, 2, y * 8, 0)) * gauss(y - 0.79, 0.075) * ss(0.23, 0.15, Math.abs(x)); });
  main = both(main, mirEnd(end), 0.006); main = cut(main, mir(inner), 0.006);
  // the front wraps over: open in a V down to the clasp, one side laid across the other
  const V0 = 0.905, vee = fn((x, y, z) => Math.max(Math.abs(x) - 0.36 * Math.max(0, y - V0), V0 - y, 0.02 - z), [-0.13, V0, 0.02, 0.13, 1.3, 0.3]);
  const whole = un(main, su(0.05, chest, skirt)), cloth = cut(whole, vee, 0.008);
  const front = f.hang({ at: [0, 0.5, 0.47], to: [0, 0.08, 0.49], on: BB.body, also: [BB.chest, 0.14], sag: 0.6, hz: 1.1, drag: 0.3, max: 0.12 });
  f.part(cloth, clothPaint(C, { tint: (x, y, z, _x, _y, _z, k) => { if (inner.f(Math.abs(x), y, z) < 0.003) scale(k, 0.55); } }), { cell: 0.0087, shell: 0.0205 }, hung(sleeveSkin, [front, (_x, y, z) => (z > 0.36 ? 0.9 * ss(0.46, 0.2, y) : 0)]));
  f.part(both(torso(bulk + 0.0035, c.neck), fn((x, y, z) => Math.max(Math.abs(x) - 0.12, 0.88 - y, -z), [-0.12, 0.88, 0, 0.12, 1.25, 0.3])), clothPaint(mixHex(C, 0xf0e4cc, 0.72)), { cell: 0.0085 }, rigid(BB.body)); // the shirt underneath
  const lay = grow(whole, 0.0005), nr = c.neck.r, nz = c.neck.z, lapel = (s: number, foot: V[]): Line => layLine(lay, [[s * (nr + 0.022), 1.168, nz + 0.02], [s * (nr + 0.02), 1.14, nz + nr * 0.8], [s * 0.0615, 1.06, 0.13], ...foot], 34);
  const silk = clothPaint(L.trimColor, { fuzz: 0.2, rough: 0.52 }), hemmed = (_u: number, v: number): number => 0.3 * ss(0.72, 0.88, Math.abs(v));
  f.line(() => strap([lapel(-1, [[-0.0195, 0.945, 0.14], [0.001, 0.888, 0.14]])], lay, 0.0145, 0.0048, { wave: hemmed }), silk, c.skin);
  f.line(() => strap([lapel(1, [[0.0195, 0.945, 0.14], [-0.0095, 0.865, 0.14], [-0.036, 0.79, 0.14]])], lay, 0.0145, 0.0072, { wave: hemmed }), silk, c.skin);
  trims();
  // a sash wound round the waist in soft pleats, knotted at the side; its ends hang from the knot
  const waist = su(0.03, body, both(whole, fn((_x, y) => Math.abs(y - 0.79) - 0.09, ALL))), sashY = (_x: number, z: number): number => 0.79 - z * 0.06, wound = clothPaint(L.trimColor, { fuzz: 0.35, rough: 0.62 });
  f.line(() => strap(hemLine(waist, sashY, 90), waist, 0.0365, 0.0088, { wave: (u, v) => 0.34 * Math.cos(v * 9.2 + 0.9 * Math.sin(u * 9)) - 0.18 }), wound, rigid(BB.body));
  const kx = 0.075, kz = surfZ(waist, kx, 0.785) + 0.013, ends: V[] = [[kx, 0.782, kz + 0.006], [kx + 0.008, 0.7, kz + 0.022], [kx + 0.014, 0.615, kz + 0.024]], tails = hangs(f, ends, [0, 0, 1], { max: 0.9 });
  const pleat = (x: number, y: number): number => 0.0017 * Math.sin((x - 0.12 * y) * 520);
  f.part(push(su(0.006, tube([[kx, 0.778, kz + 0.004], [kx + 0.013, 0.735, kz + 0.02], [kx + 0.012, 0.67, kz + 0.022], [kx + 0.021, 0.612, kz + 0.024]], [0.013, 0.021, 0.0235, 0.025], { flat: [0.2, 0.05, 1], k: 3, n: 16 }), tube([[kx, 0.778, kz + 0.002], [kx - 0.015, 0.735, kz + 0.016], [kx - 0.024, 0.69, kz + 0.016], [kx - 0.027, 0.652, kz + 0.017]], [0.012, 0.018, 0.0205, 0.0215], { flat: [-0.2, 0.05, 1], k: 3, n: 14 })), 0.003, pleat), wound, { cell: 0.0066 }, downStrip(rigid(BB.body), tails, [0.768, 0.7]));
  f.part(push(ell([kx, 0.784, kz], [0.027, 0.0235, 0.0195]), 0.003, (x, y) => 0.0018 * Math.sin((x * 0.8 + y) * 330)), wound, { cell: 0.0064 }, rigid(BB.body));
  // the hood, thrown back: a soft roll round the neck that sags into a bag between the shoulders
  if (L.hat !== 'hood') {
    const ry = (g: number): number => 1.168 - 0.05 * ss(0.5, 1, Math.cos(g)) * Math.cos(g) - 0.012 * ss(0, -1, Math.cos(g)), rr = (g: number): number => nr + 0.034 + 0.016 * ss(0.3, 1, Math.cos(g)) + 0.012 * ss(0, -1, Math.cos(g));
    const ring = (dy: number, out: number, r: number): Sd => tube(Array.from({ length: 21 }, (_, i): V => { const g = i / 20 * TAU, R = rr(g) + out; return [Math.sin(g) * R * 1.04, ry(g) + dy, nz + Math.cos(g) * R]; }), Array.from({ length: 21 }, (_, i) => r * (1 + 0.28 * ss(0.2, -1, Math.cos(i / 20 * TAU)))), { n: 60 });
    const bag = su(0.03, ell([0, 1.1, nz - nr - 0.058], [0.082, 0.062, 0.03], [0.22, 0, 0]), ell([0, 1.055, nz - nr - 0.062], [0.042, 0.05, 0.024], [0.1, 0, 0]));
    const cowl = push(su(0.02, su(0.006, ring(0.013, -0.012, 0.019), ring(-0.011, 0.012, 0.0225), ring(0.005, 0.006, 0.02)), bag), 0.01, (x, y, z) => { const g = Math.atan2(x, z - nz); return 0.004 * crease(around(g + y * 2.5, 1.6, y * 6, 7)) + 0.0032 * Math.sin((y + 0.018 * Math.cos(g * 2)) * 150) * ss(0.2, -0.7, Math.cos(g)); });
    const bagB = f.hang({ at: [0, 1.14, nz - nr - 0.045], to: [0, 1.02, nz - nr - 0.066], on: BB.chest, sag: 0.7, hz: 2, drag: 0.3, max: 0.22, wall: { on: BB.chest, n: [0, 0, -1], give: 0.002 } });
    f.part(cowl, clothPaint(shade(C, 0.8)), { cell: 0.0082 }, hung(rigid(BB.chest), [bagB, (_x, y, z) => 0.9 * ss(1.13, 1.05, y) * ss(nz - nr * 0.6, nz - nr - 0.02, z)]));
  }
  f.line(() => strap(edgeLines(cloth, (_x, y, z) => Math.max(0.052 - y, 0.36 - z), 0.014, 0.012, [-0.32, 0, 0.3, 0.32, 0.12, 0.6]), cloth, 0.016, 0.005), trimPaint(L.trimColor), hung(rigid(BB.body), [front, () => 0.9]));
  gemClasp(f, [0, 0.892, surfZ(whole, 0, 0.892) + 0.011], 0.0165, L.trimColor);
}
/** The end-of-sleeve plane on both sides (only out where the forearms are). */
const mirEnd = (e: Sd): Sd => fn((x, y, z) => (z > 0.2 && y > 0.7 ? e.f(Math.abs(x), y, z) : -1), [-9, -9, -9, 9, 9, 9]);
function gemClasp(f: Figure, at: V, r: number, trim: number): void {
  f.part(su(0.002, torus(at, r, r * 0.26, [Math.PI / 2, 0, 0]), ...Array.from({ length: 8 }, (_, i) => sph([at[0] + Math.sin(i * TAU / 8) * r * 1.22, at[1] + Math.cos(i * TAU / 8) * r * 1.22, at[2]], r * 0.2)), ell([at[0], at[1], at[2] - r * 0.3], [r, r, r * 0.4])), metalPaint(mixHex(trim, brass, 0.5), { rough: 0.28 }), { cell: 0.0034 }, rigid(BB.body), false);
  f.part(ell([at[0], at[1], at[2] + r * 0.05], [r * 0.74, r * 0.74, r * 0.5]), { col: 0xb02a3a, rough: 0.08, emi: 0.18, soft: 0.8 }, { cell: 0.0034 }, rigid(BB.body), false);
}

function shirtArms(a: ArmFrame, r: number, seed: number, amt = 1): Sd { return push(tube(armLine(a), [r * 1.06, r, r, r * 0.92, r * 0.72], { n: 14 }), 0.014, sleeveFolds(a, amt, seed)); }
/** A leather guard laced to the forearm: rolled ends, two straps with buckles. */
function bracer(f: Figure, c: Arm, base: Sd, col: number, strapCol: number): void {
  const a = c.a, t0 = 1.3, t1 = 1.92, cell = c.all ? 0.0062 : 0.0072;
  const ax = (y: number, z: number, x: number): number => ((Math.abs(x) - a.E[0]) * a.dF[0] + (y - a.E[1]) * a.dF[1] + (z - a.E[2]) * a.dF[2]) / FORE + 1;
  const hide = both(grow(base, 0.0072), fn((x, y, z) => { const t = ax(y, z, x); return Math.max(t0 - t, t - t1) * FORE; }, [-0.45, 0.62, 0.1, 0.45, 1.05, 0.8]), 0.006), one = tube(armLine(a), [0.064, 0.06, 0.06, 0.055, 0.044], { n: 14 }), on = su(0.004, grow(both(base, fn((x) => -x, [0, 0.6, -0.3, 0.5, 1.4, 0.8])), 0.0066), grow(one, -0.02));
  f.part(hide, leatherPaint(col), { cell }, c.skin);
  f.line(() => mirRaw(ribbon([armLoop(a, on, t0 + 0.012), armLoop(a, on, t1 - 0.012)], on, 0.0056, 0.0056, 8, 0.1)), leatherPaint(shade(col, 0.7)), c.skin);
  f.line(() => mirRaw(strap([armLoop(a, on, 1.5), armLoop(a, on, 1.73)], on, 0.0078, 0.0046)), leatherPaint(strapCol, { metal: 0 }), c.skin);
  const bk: Sd[] = []; for (const t of [1.5, 1.73]) { const p = vlerp(a.E, a.W, t - 1), m = a.Mf, n = mul(m, [0.45, 0, 0.89]), q = ringOn(on, p, [n[0], n[1], n[2]], [m[1], m[4], m[7]], 0.12, 4).p[0]!; bk.push(put(torusRect(0.0112, 0.0098, 0.0021), add(q, [n[0] * 0.0058, n[1] * 0.0058, n[2] * 0.0058]), mmul(m, rotM(Math.PI / 2, 0, -0.47)))); }
  f.part(mir(un(...bk)), metalPaint(brass, { rough: 0.3 }), { cell: 0.003 }, c.skin, false);
}
/** A little rectangular buckle frame (lying in x/z, y up out of the strap). */
const torusRect = (w: number, h: number, r: number): Sd => fn((x, y, z) => { const qx = Math.abs(x) - w, qz = Math.abs(z) - h, d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0); return Math.hypot(d, y) - r; }, [-w - r, -r, -h - r, w + r, r, h + r]);
const upright = rotM(Math.PI / 2, 0, 0);
function buckle(f: Figure, at: V, w: number, h: number, tiltZ = 0, col = brass): void {
  f.part(un(put(torusRect(w, h, 0.0038), at, mmul(rotM(0, 0, tiltZ), upright)), cap(add(at, [-w * Math.cos(tiltZ), -w * Math.sin(tiltZ), 0]), add(at, [w * 0.9 * Math.cos(tiltZ), w * 0.9 * Math.sin(tiltZ), 0.004]), 0.0028, 0.0022)), metalPaint(col, { rough: 0.3 }), { cell: 0.0036 }, rigid(BB.body), false);
}

/** A plate over the shoulder: round on top, then straight along the upper arm and opening a little. */
const dome = (a: ArmFrame, r: number, o: number): Sd => cap(add(a.S, [a.dU[0] * o - 0.004, a.dU[1] * o, a.dU[2] * o]), add(a.S, [a.dU[0] * 0.26, a.dU[1] * 0.26, a.dU[2] * 0.26]), r, r * 1.06);
function leather(f: Figure, L: AvatarLook, c: Arm, bulk: number): void {
  const a = c.a, C = L.outfitColor, arms = shirtArms(a, 0.056 + bulk * 0.5, 3, 1.15), shirt = mixHex(shade(C, 0.8), 0xd8c8a4, 0.62), base = mir(arms), edge = leatherPaint(shade(C, 0.62));
  if (c.all) { f.part(base, clothPaint(shirt), { cell: 0.007 }, c.skin); bracer(f, c, base, C, L.trimColor); return; }
  const body = torso(bulk + 0.004, c.neck), nr = c.neck.r, hole = neckhole(c.neck, 0.033, 1.08);
  f.part(both(su(0.03, push(body, 0.01, drape(0.6, 5)), base), half([0, 0.72, 0], [0, -1, 0]), 0.004), clothPaint(shirt), T, c.skin);
  // the jerkin: thick hide, open at the throat and laced, every edge bound with a rolled cord
  const open = (x: number, y: number, z: number): number => Math.max(Math.abs(x) - 0.013 - 0.27 * Math.max(0, y - 0.97), 0.86 - y, 0.02 - z);
  const reg = (x: number, y: number, z: number): number => { const ax = Math.abs(x), hem = 0.55 + 0.014 * Math.sin(Math.atan2(x, z) * 2 + 0.6), arm = Math.hypot((y - 1.075) * 0.92, z * 0.95); return Math.max(hem - y, hole(x, y, z), ax > 0.12 ? Math.min(ax - 0.178 - bulk, 0.082 - arm + (ax - 0.178 - bulk) * 0.2) : -1); };
  const hide = grow(body, 0.0135), shape = (x: number, y: number, z: number): number => Math.max(reg(x, y, z), -open(x, y, z)), box: Sd['b'] = [-0.24, 0.52, -0.25, 0.24, 1.26, 0.25];
  let j = both(hide, fn(reg, box), 0.009); j = cut(j, fn(open, [-0.12, 0.86, 0.02, 0.12, 1.3, 0.3]), 0.007);
  const seams = (x: number, y: number, z: number): number => { const g = Math.atan2(x, z); return 0.0042 * crease(around(g, 2.2, y * 9, 8)) * ss(0.95, 0.75, y) - 0.0024 * gauss(Math.abs(x) - 0.088 - 0.06 * (y - 0.8), 0.005) * ss(0, 0.03, z); };
  j = push(j, 0.006, seams);
  f.part(j, leatherPaint(C), { cell: 0.0088 }, c.skin);
  f.line(() => ribbon(stretches(edgeLines(hide, (x, y, z) => shape(x, y, z) + 0.004, 0.012, 0.009, box), (p) => (Math.abs(p[0]) < 0.165 + bulk || p[1] < 0.85) && (p[1] < 1.1 || p[2] > c.neck.z + 0.052)), hide, 0.0052, 0.0052, 8, 0), edge, c.skin);
  // lacing, tied off in two loose ends
  const lace: Sd[] = [], cord = leatherPaint(mixHex(L.trimColor, 0x4a3018, 0.4), { worn: 0.2 }); for (let i = 0; i < 5; i++) { const y = 0.882 + i * 0.045, w = 0.024 + 0.27 * Math.max(0, y - 0.97), w2 = 0.024 + 0.27 * Math.max(0, y - 0.94), z = surfZ(hide, w, y), z2 = surfZ(hide, w2, y + 0.03); lace.push(cap([-w, y, z + 0.001], [w2, y + 0.03, z2 + 0.0032], 0.0036), cap([w, y, z + 0.0042], [-w2, y + 0.03, z2 + 0.0052], 0.0036)); }
  f.part(un(...lace), cord, { cell: 0.0044 }, rigid(BB.body), false);
  const ly = 1.092, lz = surfZ(hide, 0.03, ly) + 0.006, tie = hangs(f, [[0, ly, lz], [0, ly - 0.065, lz + 0.006]], [0, 0, 1], { hz: 2.6, max: 0.9 });
  f.part(un(tube([[0.034, ly + 0.01, lz - 0.002], [0.012, ly + 0.004, lz + 0.001], [0.002, ly - 0.004, lz + 0.004], [-0.012, ly - 0.034, lz + 0.006], [-0.017, ly - 0.068, lz + 0.006]], 0.0034, { n: 16 }), tube([[-0.034, ly + 0.01, lz - 0.002], [-0.012, ly + 0.004, lz + 0.003], [0, ly - 0.004, lz + 0.006], [0.01, ly - 0.028, lz + 0.008], [0.013, ly - 0.054, lz + 0.007]], 0.0034, { n: 16 }), sph([0, ly - 0.002, lz + 0.004], 0.0074), cap([-0.017, ly - 0.066, lz + 0.006], [-0.018, ly - 0.078, lz + 0.006], 0.0044, 0.0036), cap([0.013, ly - 0.052, lz + 0.007], [0.014, ly - 0.064, lz + 0.007], 0.0044, 0.0036)), cord, { cell: 0.0038 }, downStrip(rigid(BB.body), tie, [ly - 0.006], 0.008), false);
  // shoulder caps: two overlapping plates of hide that follow the arm, with bound and studded edges
  const plateAt = (r: number, o: number): Sd => dome(a, r, o), CS: [Sd, number][] = [[plateAt(0.083 + bulk * 0.6, 0.004), 0.3], [plateAt(0.0755 + bulk * 0.6, 0.03), 0.52]];
  const upto = (q: number): Sd => fn((x, y, z) => { const v: V = [Math.abs(x) - a.S[0], y - a.S[1], z - a.S[2]]; return v[0] * a.dU[0] + v[1] * a.dU[1] + v[2] * a.dU[2] - q * UPPER; }, [0, 0.8, -0.25, 0.45, 1.35, 0.35]);
  f.part(mir(un(...CS.map(([e, q]) => both(e, upto(q), 0.007)))), leatherPaint(shade(C, 0.86)), { cell: 0.0078 }, c.skin);
  const rim = (e: Sd, q: number): Line[] => { return [armLoop(a, e, q - 0.012, 40)]; };
  f.line(() => mirRaw(ribbon(CS.flatMap(([e, q]) => rim(e, q)), un(...CS.map(([e, q]) => both(e, upto(q), 0.004))), 0.0048, 0.0048, 8, 0.1)), edge, c.skin);
  const st: Sd[] = []; { const e = CS[0]![0], l = armLoop(a, e, 0.21, 24); for (const p of l.p) if (p[1] > 1.04) st.push(sph(p, 0.0056)); } f.part(mir(un(...st)), metalPaint(brass), { cell: 0.0042 }, c.skin, false);
  // a bandolier: one strap right round, from the side of the neck to the far hip, front and back
  const lay = su(0.02, hide, trunk(bulk + 0.0175)), dir: V = [-0.545, -0.838, 0], nrm: V = [0.838, -0.545, 0], P0: V = [nr + 0.066, 1.19, 0], across = (x: number, y: number): number => (x - P0[0]) * nrm[0] + (y - P0[1]) * nrm[1];
  const way = (): Line[] => edgeLines(lay, (x, y) => across(x, y), 0.014, 0.012, [-0.3, 0.6, -0.3, 0.3, 1.3, 0.3]).filter((l) => l.p.length > 40), belt0 = L.trimColor;
  f.line(() => strap(way(), lay, 0.0235, 0.0066, { wave: (_u, v) => 0.16 * ss(0.62, 0.8, Math.abs(v)) }), leatherPaint(belt0, { metal: 0 }), c.skin);
  f.line(() => { const w = way(), on = grow(lay, 0.0074); return ribbon(stretches([...beside(w, on, 0.0165), ...beside(w, on, -0.0165)], (p) => Math.abs(p[0]) < 0.135 + bulk), on, 0.0013, 0.0013, 5, 0.3); }, { col: mixHex(belt0, 0xf0e0c0, 0.6), rough: 0.8 }, c.skin);
  const bt = 0.33, bx = P0[0] + dir[0] * bt, by = P0[1] + dir[1] * bt; buckle(f, [bx, by, surfZ(lay, bx, by) + 0.0095], 0.0175, 0.028, Math.atan2(dir[1], dir[0]) + Math.PI);
  // the belt, its loose end, and two pouches that hang from it
  const beltY = (_x: number, z: number): number => 0.675 - z * 0.05, hip = su(0.02, both(j, fn((_x, y) => Math.abs(y - 0.675) - 0.08, ALL)), trunk(bulk + 0.0175)), dark = leatherPaint(shade(C, 0.5));
  f.line(() => strap(hemLine(hip, beltY, 72), hip, 0.0205, 0.0085, { wave: (_u, v) => 0.14 * ss(0.62, 0.8, Math.abs(v)) }), dark, rigid(BB.body)); const bz = surfZ(hip, 0, 0.668) + 0.011; buckle(f, [0, 0.668, bz], 0.021, 0.018);
  const tongue = hangs(f, [[0.034, 0.666, bz], [0.05, 0.578, bz + 0.014]], [0, 0, 1], { max: 0.8 });
  f.part(tube([[0.014, 0.668, bz - 0.001], [0.032, 0.667, bz + 0.003], [0.045, 0.647, bz + 0.009], [0.049, 0.612, bz + 0.013], [0.05, 0.572, bz + 0.014]], [0.0165, 0.0165, 0.0165, 0.0165, 0.0135], { flat: [0.12, 0.1, 1], k: 4.2, n: 18 }), dark, { cell: 0.0058 }, downStrip(rigid(BB.body), tongue, [0.655]));
  for (const [x, w] of [[-0.102, 0.034], [0.112, 0.03]] as const) {
    const z = surfZ(hip, x, 0.665) + 0.019, y = 0.622, id = f.hang({ at: [x, 0.672, z - 0.012], to: [x, 0.6, z + 0.004], ...onTrunk([x, 0.672, z]), sag: 0.9, hz: 2.3, drag: 0.25, max: 0.5, wall: { on: BB.body, n: [x * 4, 0, 1] } }), sk = rigid(id);
    f.part(su(0.012, rbox([x, y, z], [w, 0.034, 0.0195], 0.0165, [0, x * 3, 0]), cap([x, 0.666, z - 0.006], [x, 0.672, z - 0.012], 0.012)), leatherPaint(shade(C, 0.76)), { cell: 0.0066 }, sk);
    f.part(push(both(rbox([x, y + 0.012, z + 0.002], [w * 1.08, 0.03, 0.022], 0.017, [0.04, x * 3, 0]), half([x, y - 0.004, z], [0, -1, 0.0]), 0.006), 0.002, () => 0), leatherPaint(shade(C, 0.6)), { cell: 0.0062 }, sk);
    f.part(sph([x, y + 0.004, z + 0.0235], 0.0056), metalPaint(brass), { cell: 0.0036 }, sk, false);
  }
  if (L.hat !== 'hood') collar(f, clothPaint(shirt), c.neck, 0.034, 0.03);
  bracer(f, c, base, C, L.trimColor); f.part(legs(0.062), clothPaint(shade(C, 0.42)), { cell: 0.0135 }, rigid(BB.body)); boots(f, 0x3a2618, 0x2a1a10);
}
/** Front surface depth of a shape at (x, y). */
function surfZ(s: Sd, x: number, y: number): number { let z = 0.4; for (let i = 0; i < 40; i++) { const d = s.f(x, y, z); if (d < 0.0006) break; z -= Math.max(0.0006, d * 0.7); if (z < -0.1) break; } return z; }
/** How high a collar sits by angle: lower at the throat than at the nape. */
const nape = (y: number, dip: number) => (g: number): number => y - dip * (0.5 + 0.5 * Math.cos(g));
/** A soft shirt collar: it stands against the neck, folds over and lies down on the shoulders, open at the front. */
function collar(f: Figure, p: Paint, n: Neck, h: number, leaf: number): void {
  const s = neckwear(n.z, () => n.r + 0.0055, nape(1.186, 0.03), [[0.001, -0.02], [0, h * 0.55], [0.003, h * 0.86], [0.0085, h * 0.93], [0.015, h * 0.72], [0.015 + leaf, h * 0.72 - leaf * 0.95]], 0.0046, 0.34, 9);
  f.part(push(s, 0.003, (x, y, z) => 0.0012 * around(Math.atan2(x, z), 3, y * 18, 2)), p, { cell: 0.0046 }, rigid(BB.chest));
}

function plate(f: Figure, L: AvatarLook, c: Arm, bulk: number): void {
  const a = c.a, C = mixHex(L.outfitColor, steel, 0.55), under = shade(L.outfitColor, 0.42), arms = mir(shirtArms(a, 0.052 + bulk * 0.5, 6, 0.8)), P = metalPaint(C), G = trimPaint(L.trimColor, { metal: 0.85, rough: 0.3, grain: [0, 0, 0.0006, 0], worn: 0.6 });
  const seg = (r: number, t0: number, t1: number, flare = 0): Sd => { // a metal tube round the arm between two stations
    const A = t0 < 1 ? vlerp(a.S, a.E, t0) : vlerp(a.E, a.W, t0 - 1), B = t1 <= 1 ? vlerp(a.S, a.E, t1) : vlerp(a.E, a.W, t1 - 1), d = vsub(B, A), l = Math.hypot(...d), n: V = [d[0] / l, d[1] / l, d[2] / l];
    return fn((x, y, z) => { const px = x - A[0], py = y - A[1], pz = z - A[2], h = px * n[0] + py * n[1] + pz * n[2], q = Math.hypot(px - n[0] * h, py - n[1] * h, pz - n[2] * h), u = clamp(h / l, 0, 1), R = r * (1 + flare * (u - 0.5) * 2 * Math.abs(u - 0.5) * 2); const e = Math.max(q - R, -h, h - l); return e + 0.0; }, [Math.min(A[0], B[0]) - r * 1.4, Math.min(A[1], B[1]) - r * 1.4, Math.min(A[2], B[2]) - r * 1.4, Math.max(A[0], B[0]) + r * 1.4, Math.max(A[1], B[1]) + r * 1.4, Math.max(A[2], B[2]) + r * 1.4]);
  };
  const soft = (s: Sd, r = 0.004): Sd => grow({ ...s, f: s.f }, r);
  const on = (b: number): Skin => (x, _y, _z, o) => { o.i = [b + (x > 0 ? 0 : BB.per), 0, 0, 0]; o.w = [1, 0, 0, 0]; }; // plate never bends: each piece rides on one bone
  const armU: Sd = mir(soft(seg(0.0555 + bulk * 0.5, 0.42, 0.8))), armP: Sd = mir(un(soft(seg(0.056 + bulk * 0.4, 1.24, 1.9, 0.14)), soft(seg(0.0605 + bulk * 0.4, 1.8, 1.94, 0.1))));
  // the elbow: a smooth cup with a round wing and a boss on its outer side
  const wing = put(ell([0, 0, 0], [0.0165, 0.056, 0.05]), add(a.E, [0.05 + bulk * 0.6, 0.002, -0.004]), a.Mf);
  const cop = mir(su(0.016, ell(add(a.E, [0.004, -0.004, -0.008]), [0.063 + bulk * 0.65, 0.061 + bulk * 0.65, 0.063 + bulk * 0.65]), wing, ell(add(a.E, [0.066 + bulk * 0.6, 0.002, -0.004]), [0.012, 0.015, 0.015])));
  // rolled gold edges: a cord swept round each end of the tubes
  const rimA = (l: [number, number][]) => (): Raw => mirRaw(ribbon(l.map(([t, r]) => loop(t < 1 ? vlerp(a.S, a.E, t) : vlerp(a.E, a.W, t - 1), r + bulk * 0.45, t < 1 ? a.Mu : a.Mf)), arms, 0.0046, 0.0046, 8, 0));
  const cell = c.all ? 0.006 : 0.0078;
  const metalArms = (): void => { f.part(armU, P, { cell }, on(BB.up)); f.part(armP, P, { cell }, on(BB.fo)); f.part(cop, P, { cell: cell * 0.86 }, on(BB.fo)); f.line(rimA([[0.42, 0.0592], [0.8, 0.0592]]), G, on(BB.up)); f.line(rimA([[1.24, 0.0565], [1.94, 0.0672]]), G, on(BB.fo)); };
  if (c.all) { f.part(arms, clothPaint(under), { cell: 0.0075 }, c.skin); metalArms(); return; }
  const body = trunk(bulk + 0.002);
  f.part(su(0.03, torso(bulk + 0.002, c.neck), arms), clothPaint(under), { cell: 0.0115 }, c.skin); metalArms();
  // breastplate: a keel down the middle, a rolled edge at neck and arms
  const keel = push(su(0.05, grow(torso(bulk + 0.002, c.neck), 0.015), ell([0, 0.98, 0.05], [0.135 + bulk, 0.125, 0.085 + bulk])), 0.012, (x, y, z) => 0.0085 * Math.exp(-Math.abs(x) / 0.024) * ss(0.02, 0.08, z) * ss(0.7, 0.82, y) - 0.004 * gauss(Math.abs(x) - 0.092 + 0.3 * (y - 0.95) ** 2, 0.011) * ss(0.03, 0.08, z));
  const hole = neckhole(c.neck, 0.02, 1.12), chestR = fn((x, y, z) => { const ax = Math.abs(x), ah = Math.hypot((y - 1.09) * 0.9, z * 0.9); return Math.max(0.742 - 0.03 * gauss(x, 0.05) * (z > 0 ? 1 : 0) - y, hole(x, y, z), ax > 0.1 ? Math.min(ax - 0.16 - bulk * 0.6, 0.095 - ah + (ax - 0.16) * 0.15) : -1); }, [-0.24, 0.7, -0.25, 0.24, 1.28, 0.27]);
  const breast = both(keel, chestR, 0.007);
  const lames: Sd[] = [], edge: Line[] = []; for (let i = 0; i < 4; i++) { const y = 0.745 - i * 0.047, r = 0.0115 + i * 0.0055; lames.push(both(grow(su(0.04, body, ell([0, 0.6, 0.02], [0.178 + bulk, 0.15, 0.142 + bulk])), r), fn((x, yy, z) => Math.abs(yy - y + 0.012 * gauss(x, 0.07) * (z > 0 ? 1 : 0)) - 0.0285, [-0.32, y - 0.06, -0.3, 0.32, y + 0.06, 0.3]), 0.005)); edge.push(...hemLine(grow(su(0.04, body, ell([0, 0.6, 0.02], [0.178 + bulk, 0.15, 0.142 + bulk])), r), (x, z) => y - (i < 3 ? 0.0125 : 0.0265) - 0.012 * gauss(x, 0.07) * (z > 0 ? 1 : 0))); }
  f.part(un(...lames), P, { cell: 0.0074 }, rigid(BB.body)); f.line(() => ribbon(edge, un(...lames), 0.0034, 0.0034, 6, 0), G, rigid(BB.body));
  // layered shoulder plates: domes along the arm, one tucked under the next. They ride loose on their straps, so they lag a
  // little behind the arm and knock back into place when it stops
  const PS: [number, number, number, number][] = [[0.097 + bulk * 0.6, 0.0, 0, 0.28], [0.0895 + bulk * 0.6, 0.03, 0, 0.47], [0.082 + bulk * 0.6, 0.06, 0, 0.66]];
  const domeAt = ([r, o]: (typeof PS)[number]): Sd => dome(a, r, o), far = (x: number, y: number, z: number): number => (Math.abs(x) - a.S[0]) * a.dU[0] + (y - a.S[1]) * a.dU[1] + (z - a.S[2]) * a.dU[2];
  const paul = (p: (typeof PS)[number]): Sd => both(domeAt(p), fn((x, y, z) => far(x, y, z) - p[3] * UPPER, [0.04, 0.85, -0.25, 0.46, 1.34, 0.36]), 0.005);
  const pin = add(a.S, [a.dU[0] * -0.02, a.dU[1] * -0.02 + 0.05, a.dU[2] * -0.02]), low2 = vlerp(a.S, a.E, 0.7), [pR, pL] = [1, -1].map((s) => f.hang({ at: [pin[0] * s, pin[1], pin[2]], to: [low2[0] * s, low2[1], low2[2]], on: BB.sh2 + (s > 0 ? 0 : BB.per), also: [BB.up + (s > 0 ? 0 : BB.per), 0.6], sag: 0.05, hz: 5.5, drag: 0.2, max: 0.11 })), loosePlate: Skin = (x, _y, _z, o) => { o.i = [x > 0 ? pR! : pL!, 0, 0, 0]; o.w = [1, 0, 0, 0]; };
  f.part(mir(un(...PS.map(paul))), P, { cell: 0.0072 }, loosePlate);
  f.line(() => mirRaw(ribbon(PS.flatMap((p) => { const e = domeAt(p); return [armLoop(a, e, p[3] - 0.012, 44)]; }), un(...PS.map(paul)), 0.0046, 0.0046, 8, 0.1)), G, loosePlate);
  // the gorget: a flared collar in two plates, rolled at the top
  const nr = c.neck.r + 0.013, top = (g: number): number => (L.species === 'mushroom' ? 1.16 : 1.187) - 0.022 * ss(0.1, 1, Math.cos(g)) + 0.008 * Math.abs(Math.sin(g));
  f.part(breast, P, { cell: 0.0085 }, rigid(BB.body));
  const over = grow(breast, 0.0064), reach = (x: number, _y: number, z: number): number => Math.hypot(x, z - c.neck.z) - nr - 0.05; // the lower plate lies on the breastplate
  const gor = su(0.012, both(over, fn((x, y, z) => Math.max(reach(x, y, z), 0.99 - y), [-0.22, 0.98, -0.22, 0.22, 1.3, 0.22]), 0.003), neckwear(c.neck.z, () => nr, top, [[0.002, -0.05], [0, 0.028]], 0.0058));
  f.part(gor, P, { cell: 0.0052 }, rigid(BB.chest));
  const gl = (o: number, y: (g: number) => number, u: number): Line => ({ closed: true, p: Array.from({ length: 64 }, (_, i): V => { const g = i / 64 * TAU, R = nr + o; return [Math.sin(g) * R, y(g) + u, c.neck.z + Math.cos(g) * R]; }) });
  f.line(() => ribbon([gl(0, top, 0.03), ...edgeLines(over, reach, 0.011, 0.009, [-0.22, 0.99, -0.22, 0.22, 1.26, 0.22])], gor, 0.0058, 0.0058, 10, 0), G, rigid(BB.chest));
  // the crest: a raised sun on the breastplate
  const cy = 0.985, sun = band(breast, 0.0052, (x, y, z) => { const r = Math.hypot(x, y - cy), g = Math.atan2(x, y - cy), ray = 0.046 + 0.016 * Math.abs(((g / TAU) * 10 + 20) % 1 - 0.5) * -2 + 0.012; return Math.max(Math.min(Math.max(r - 0.0265, 0.0205 - r), Math.max(r - ray, 0.031 - r), r - 0.0125), -z); }, [-0.07, cy - 0.07, 0, 0.07, cy + 0.07, 0.3], 0.0015);
  f.part(sun, G, { cell: 0.0044 }, rigid(BB.body), false);
  const rv: Sd[] = []; for (let i = 0; i < 7; i++) { const x = mix(-0.125, 0.125, i / 6), y = 0.772 - 0.02 * gauss(x, 0.05); rv.push(sph([x, y, surfZ(breast, x, y) + 0.0005], 0.0055)); }
  f.part(un(...rv), G, { cell: 0.004 }, rigid(BB.body), false);
  const lg = legs(0.06); f.part(lg, clothPaint(under), { cell: 0.0135 }, rigid(BB.body));
  const ridge = (x: number): number => 0.006 * Math.exp(-Math.abs(x - 0.122) / 0.012);
  const greave = push(both(tube([[0.122, 0.46, 0.45], [0.122, 0.3, 0.448], [0.122, 0.1, 0.437]], [0.062, 0.064, 0.05], { n: 6 }), fn((_x, y) => Math.max(0.105 - y, y - 0.435), ALL), 0.006), 0.008, (x, _y, z) => ridge(x) * ss(0.44, 0.49, z)), cuisse = both(tube([[0.1, 0.555, 0.06], [0.112, 0.548, 0.24], [0.12, 0.525, 0.4]], [0.097, 0.0885, 0.0775], { n: 6 }), fn((_x, _y, z) => Math.max(0.1 - z, z - 0.375), ALL), 0.006);
  const knee = push(ell([0.122, 0.5, 0.445], [0.073, 0.068, 0.062]), 0.008, (x, _y, z) => ridge(x) * ss(0.45, 0.49, z)), fan = ell([0.188, 0.497, 0.43], [0.012, 0.045, 0.042]);
  f.part(mir(un(greave, cuisse, su(0.008, knee, fan))), P, { cell: 0.0105 }, rigid(BB.body));
  f.line(() => mirRaw(ribbon([loop([0.122, 0.436, 0.45], 0.0655), loop([0.122, 0.105, 0.437], 0.052), loop([0.1195, 0.529, 0.372], 0.0795, rotM(Math.PI / 2 + 0.12, 0, 0))], lg, 0.0052, 0.0052, 8, 0)), G, rigid(BB.body)); boots(f, 0x3a2a20, C);
}

function rags(f: Figure, L: AvatarLook, c: Arm, bulk: number): void {
  const a = c.a, C = L.outfitColor, wrapC = 0xb8a684, sl = tube(armLine(a), [0.064 + bulk * 0.5, 0.062, 0.065, 0.062, 0.056], { n: 14 });
  const jag = (g: number, s: number): number => 0.34 + 0.2 * Math.sin(3 * g + s * 2.1) + 0.13 * Math.sin(5 * g + s * 4.7 + 1) + 0.09 * Math.sin(11 * g + s);
  const torn = (t: number, s: number): Sd => fn((x, y, z) => { const u = armAt(a, x, y, z); return (u.t - t - 0.1 * jag(u.a, s + (x > 0 ? 0 : 3))) * 0.17; }, [-0.5, 0.6, -0.2, 0.5, 1.4, 0.8]);
  const rf = sleeveFolds(a, 1.35, 11), sleeves = mir(push(sl, 0.014, (x, y, z) => Math.max(-0.0035, rf(x, y, z))));
  const rag = both(sleeves, torn(1.32, 1), 0.007);
  // forearms wrapped in strips of linen, starting inside the torn sleeve but clear of the elbow: bent, it would poke through
  const fr = tube([vlerp(a.E, a.W, 0.2), vlerp(a.E, a.W, 0.5), add(a.W, [a.dF[0] * 0.01, a.dF[1] * 0.01, a.dF[2] * 0.01])], [0.036, 0.0425, 0.0325], { n: 6 });
  const wr = mir(push(fr, 0.006, (x, y, z) => { const u = armAt(a, x, y, z), q = (u.t * 6.2 + u.a / TAU + 0.12 * noise(u.t * 9, u.a, 2)); const e = q - Math.floor(q); return 0.0042 * (e - 0.4) * ss(0, 0.1, e) + 0.0012 * around(u.a, 5, u.t * 60, 3); }));
  const cl = (o: Partial<Paint> = {}): Paint => clothPaint(C, { grain: [0.0011, 0, 0.0008, 0], uv: 8, mot: 0.24, ...o });
  const cell = c.all ? 0.0068 : 0.0082;
  f.part(wr, clothPaint(wrapC, { grain: [0.0013, 0, 0.0003, 0], uv: 10, mot: 0.2 }), { cell: c.all ? 0.0056 : 0.0068 }, c.skin);
  // a strip of the linen has come loose under each forearm
  { const p = vlerp(a.E, a.W, 0.5), at: V = [p[0], p[1] - 0.034, p[2]], to: V = [p[0] + 0.006, at[1] - 0.062, at[2] + 0.004], M = (v: V): V => [-v[0], v[1], v[2]], [q, r] = [1, -1].map((k) => f.hang({ at: k > 0 ? at : M(at), to: k > 0 ? to : M(to), on: BB.fo + (k > 0 ? 0 : BB.per), sag: 1, hz: 2.4, drag: 0.2, max: 1.4 }));
    f.part(mir(tube([[at[0] - 0.004, at[1] + 0.012, at[2] - 0.02], [at[0], at[1] - 0.004, at[2] - 0.004], [at[0] + 0.003, at[1] - 0.03, at[2]], to], [0.012, 0.0145, 0.0145, 0.0115], { flat: [0.2, 0.1, 1], k: 3.4, n: 16 })), clothPaint(wrapC, { grain: [0.0013, 0, 0.0003, 0], uv: 10, mot: 0.2 }), { cell: 0.0046 }, hung(c.skin, [(x) => (x > 0 ? q! : r!), (_x, y) => ss(at[1] + 0.002, at[1] - 0.014, y)]), false); }
  if (c.all) { f.part(rag, cl(), { cell }, c.skin); return; }
  const body = torso(bulk + 0.01, c.neck), hem = fn((x, y, z) => { const g = Math.atan2(x, z); const n = jag(x * 26 + (x > 0 ? 1.3 : 0), 5), lap = z - 0.235 - 0.075 * n; return Math.max(0.47 + 0.07 * jag(g, 2) - 0.02 - y, lap) * 0.5; }, ALL); // torn round the seat and across the thighs
  const skirt = su(0.05, ell([0, 0.57, 0.005], [0.2 + bulk, 0.14, 0.158 + bulk]), mir(cap([0.09, 0.55, 0.05], [0.11, 0.55, 0.27], 0.092, 0.086)));
  let tunic = su(0.03, push(su(0.05, body, skirt), 0.016, (x, y, z) => drape(1.25, 9)(x, y, z) + 0.006 * Math.sin(Math.atan2(x, z) * 17 + 5 * noise(x * 6, y * 5, z * 6)) * gauss(y - 0.7, 0.09)), rag);
  tunic = both(tunic, hem, 0.004);
  const slit = fn((x, y, z) => Math.max(Math.abs(x + 0.008 * Math.sin(y * 60)) - 0.005 - 0.2 * Math.max(0, y - 1.06), 1.03 - y, -z), [-0.12, 1.03, 0, 0.12, 1.3, 0.3]);
  const whole = tunic; tunic = cut(tunic, slit, 0.006);
  const [flapR, flapL] = [1, -1].map((k) => f.hang({ at: [k * 0.175, 0.61, 0.07], to: [k * 0.195, 0.475, 0.08], on: BB.body, also: [BB.chest, 0.5], sag: 0.5, hz: 1.7, drag: 0.25, max: 0.35, wall: { on: BB.body, n: [k, 0, 0.3], give: 0.003 } })); // the torn hem flaps at the hips
  const ragSkin = hung(c.skin, [(x) => (x > 0 ? flapR! : flapL!), (x, y) => 0.9 * ss(0.59, 0.5, y) * ss(0.08, 0.16, Math.abs(x))]);
  f.part(tunic, cl(), T, ragSkin);
  // the shirt beneath shows at the neck and the slit: kept well inside the tunic and moving with it, so it never pokes through
  f.part(both(torso(bulk - 0.001, c.neck), fn((x, y, z) => Math.max(whole.f(x, y, z) + 0.011, 0.9 - y, -0.03 - z), [-0.32, 0.88, -0.06, 0.32, 1.3, 0.3]), 0.004), clothPaint(mixHex(shade(C, 0.5), 0x8a7a60, 0.5)), { cell: 0.011 }, c.skin);
  // patches with big stitches
  const patch = (px: number, py: number, w: number, h: number, r: number, k: number): void => {
    const loc = (x: number, y: number): [number, number] => [(x - px) * Math.cos(r) + (y - py) * Math.sin(r), -(x - px) * Math.sin(r) + (y - py) * Math.cos(r)];
    const p = band(tunic, 0.0046, (x, y, z) => { const [u, v] = loc(x, y), a = Math.abs(u) - w + 0.008 + 0.0015 * Math.sin(v * 130), b = Math.abs(v) - h + 0.008 + 0.0015 * Math.sin(u * 110); return Math.max(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.008, -z); }, [px - 0.08, py - 0.08, 0, px + 0.08, py + 0.08, 0.32], 0.0045);
    f.part(p, clothPaint(k, { grain: [0.0016, 0, 0, 0], uv: 7 }), { cell: 0.0052 }, ragSkin);
    const st: Sd[] = [], both2 = un(p, tunic), at = (u: number, v: number): V => { const x = px + u * Math.cos(r) - v * Math.sin(r), y = py + u * Math.sin(r) + v * Math.cos(r); return [x, y, surfZ(both2, x, y) + 0.0012]; };
    const each = (n: number, g: (t: number) => [V, V]): void => { for (let i = 0; i < n; i++) { const [q, s] = g((i + 0.5) / n * 2 - 1); st.push(cap(q, s, 0.0017)); } };
    for (const s of [-1, 1]) { each(4, (t) => [at(t * w * 0.92, s * (h - 0.006)), at(t * w * 0.92 + 0.003, s * (h + 0.007))]); each(4, (t) => [at(s * (w - 0.006), t * h * 0.92), at(s * (w + 0.007), t * h * 0.92 + 0.003)]); }
    f.part(un(...st), { col: 0xe0d2ae, rough: 0.8 }, { cell: 0.0031 }, ragSkin, false);
  };
  patch(-0.088, 0.865, 0.032, 0.029, 0.2, mixHex(L.trimColor, C, 0.42)); patch(0.074, 0.806, 0.025, 0.029, -0.15, mixHex(L.trimColor, C, 0.6));
  // a rope belt: two strands twisted round each other
  const rope: Sd[] = [], RX = 0.158 + bulk, RZ = 0.128 + bulk; for (let k = 0; k < 2; k++) { const p: V[] = []; for (let i = 0; i <= 120; i++) { const g = (i / 120) * TAU, w = g * 21 + k * Math.PI; p.push([Math.sin(g) * (RX + Math.cos(w) * 0.0068), 0.725 + Math.sin(w) * 0.0068 - 0.012 * Math.cos(g), Math.cos(g) * (RZ + Math.cos(w) * 0.0068) + 0.004]); } rope.push(tube(p, 0.0078, { n: 130 })); }
  const hemp: Paint = { col: 0xa88a58, rough: 0.9, fuzz: 0.4, mot: 0.2, worn: 0.3 }, kz = RZ + 0.014; const tail = (s: number, l: number): Sd => tube([[s * 0.006, 0.712, kz], [s * 0.022, 0.68, kz + 0.012], [s * 0.02, 0.64, kz + 0.016], [s * 0.03, 0.64 - l, kz + 0.022]], [0.0085, 0.0085, 0.0085, 0.0095]);
  f.part(su(0.003, ...rope, push(ell([0, 0.712, kz + 0.002], [0.021, 0.0175, 0.017]), 0.003, (x, y) => 0.0026 * Math.sin((x * 1.2 + y) * 520))), hemp, { cell: 0.0062 }, rigid(BB.body));
  const ends = [1, -1].map((s) => hangs(f, [[s * 0.012, 0.704, kz + 0.006], [s * 0.03, s > 0 ? 0.565 : 0.59, kz + 0.022]], [0, 0, 1], { max: 0.8, hz: s > 0 ? 1.8 : 2.1 })[0]!);
  f.part(push(un(tail(1, 0.075), tail(-1, 0.05), ...[1, -1].map((s): Sd => ell([s * 0.03, s > 0 ? 0.561 : 0.586, kz + 0.022], [0.0125, 0.0105, 0.0115]))), 0.002, (x, y) => 0.0014 * Math.sin((y + x) * 620)), hemp, { cell: 0.0058 }, hung(rigid(BB.body), [(x) => ends[x > 0 ? 0 : 1]!, (_x, y) => ss(0.708, 0.688, y)]));
  // a woollen scarf: twice round the neck, then through itself, with both ends hanging down the chest
  if (L.hat !== 'hood') {
    const { r: nr, z: nz } = c.neck, wool = clothPaint(mixHex(L.trimColor, 0x6a5a48, 0.35), { grain: [0.0018, 0, 0, 0], uv: 7, mot: 0.2 }), N = 56, on = torso(bulk + 0.01, c.neck), turn: V[] = [], thick: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N * 1.94, g = 0.75 + t * TAU, R = nr + 0.017 + 0.0135 * t, x = Math.sin(g) * R * 1.03, z = nz + Math.cos(g) * R; let y = 1.206 - 0.024 * t - 0.03 * (0.5 + 0.5 * Math.cos(g)) + 0.004 * Math.sin(g * 2 + 1); for (let k = 0; k < 16 && on.f(x, y, z) < 0.0125; k++) y += 0.004; turn.push([x, y, z]); thick.push(0.0215 * (0.85 + 0.15 * Math.sin(Math.min(1, i / 6) * 1.57))); }
    const folds = (x: number, y: number, z: number): number => { const g = Math.atan2(x, z - nz); return 0.0036 * crease(around(g, 1.3, y * 19, 6)) + 0.0016 * Math.sin(y * 420 + 3 * Math.sin(g * 2)); };
    f.part(push(su(0.012, tube(turn, thick, { n: 112 }), tube(Array.from({ length: 25 }, (_, i): V => { const p = turn[Math.round(8 + i / 24 * (N / 1.94))]!, q = turn[Math.min(N, Math.round(8 + i / 24 * (N / 1.94) + N / 1.94))]!; return i < 21 ? vlerp(p, q, 0.5) : vlerp(p, q, 0.25); }), 0.02, { n: 60 })), 0.008, folds), wool, { cell: 0.0074 }, rigid(BB.chest));
    const lay = trunk(bulk + 0.0145), fz = (x: number, y: number, up: number): number => surfZ(lay, x, y) + up, top = 1.142 - 0.01, kx = 0.046, kz0 = nz + nr + 0.05;
    const long: V[] = [[kx - 0.004, top + 0.016, kz0 - 0.014], [kx, top - 0.02, Math.max(kz0 - 0.004, fz(kx, top - 0.02, 0.016))], [kx + 0.007, 1.04, fz(kx + 0.007, 1.04, 0.015)], [kx + 0.011, 0.965, fz(kx + 0.011, 0.965, 0.013)], [kx + 0.013, 0.893, fz(kx + 0.013, 0.893, 0.013)]];
    const short: V[] = [[kx - 0.012, top + 0.012, kz0 - 0.014], [kx - 0.028, top - 0.022, Math.max(kz0 - 0.012, fz(kx - 0.028, top - 0.022, 0.011))], [kx - 0.041, 1.055, fz(kx - 0.041, 1.055, 0.011)], [kx - 0.047, 0.998, fz(kx - 0.047, 0.998, 0.011)]];
    const A = hangs(f, [long[1]!, long[3]!, long[4]!], [0, 0, 1], { max: 1 }), B = hangs(f, [short[1]!, short[3]!], [0, 0, 1], { max: 1, hz: 2 });
    const end = (p: V[], w: number[]): Sd => push(tube(p, w, { flat: [0.1, 0.06, 1], k: 3.1, n: 26 }), 0.004, (x, y) => 0.0024 * Math.sin((x + 0.09 * y) * 300 + 1.4 * Math.sin(y * 22)));
    const fringe = (p: V, w: number): Sd => un(...Array.from({ length: 7 }, (_, i) => { const x = p[0] + (i / 3 - 1) * w * 0.86, q = rnd(i, 71); return cap([x, p[1] + 0.004, p[2]], [x + 0.003 * (q - 0.5), p[1] - 0.026 - 0.006 * q, p[2] + 0.001], 0.0035, 0.0026); }));
    f.part(su(0.003, end(short, [0.014, 0.023, 0.026, 0.0265]), fringe(short[3]!, 0.026)), wool, { cell: 0.0062 }, downStrip(rigid(BB.chest), B, [top - 0.022]));
    f.part(su(0.003, end(long, [0.014, 0.024, 0.0275, 0.0285, 0.0285]), fringe(long[4]!, 0.028)), wool, { cell: 0.0062 }, downStrip(rigid(BB.chest), A, [top - 0.024, 0.965]));
    f.part(push(ell([kx - 0.004, top + 0.002, kz0], [0.03, 0.026, 0.0185], [0, 0.35, 0.2]), 0.005, (x, y) => 0.0028 * Math.sin((x * 1.1 - y * 0.5) * 260)), wool, { cell: 0.0068 }, rigid(BB.chest));
  }
  f.part(legs(0.058), clothPaint(shade(C, 0.5)), { cell: 0.0135 }, rigid(BB.body)); boots(f, 0x4a3422, wrapC);
}

/** A fur collar: tufts laid in rows. */
function pelt(f: Figure, on: Sd, n: Neck): void {
  const wide = Math.max(0, n.r - 0.055), furLine: V[] = [[0.05, 1.12, 0.112], [0.088, 1.158, 0.08], [0.124, 1.19, 0.015], [0.1, 1.2, -0.075], [0, 1.2, -0.122], [-0.1, 1.2, -0.075], [-0.124, 1.19, 0.015], [-0.088, 1.158, 0.08], [-0.05, 1.12, 0.112]].map(([x, y, z]): V => { const l = Math.hypot(x!, z! - n.z) || 1; return [x! + x! / l * wide, y!, z! + (z! - n.z) / l * wide]; });
  for (let i = 0; i < furLine.length; i++) { const q = furLine[i]!; if (i && i < 8 && on.f(q[0], q[1], q[2]) < 0.009) furLine[i] = snap(on, q, 0.009); }
  const line2 = curve(furLine, 60), tufts: Sd[] = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 46; i++) { const u = (i + 0.5 * (r & 1)) / 45.5, p = line2[Math.min(60, Math.round(u * 60))]!, q = rnd(i, r + 30), g = Math.atan2(p[0], p[2]) + 0.5 * (rnd(i, r + 40) - 0.5), s = Math.sin(g), k = Math.cos(g), th = [0.5, -0.1, -0.75][r]!, R = 0.024 + 0.006 * Math.sin(u * Math.PI), at: V = [p[0] + s * R * Math.cos(th), p[1] + R * Math.sin(th), p[2] + k * R * Math.cos(th)], fade = 0.25 + 0.75 * Math.sin(u * Math.PI) ** 0.55, l = (0.024 + 0.013 * q) * fade; tufts.push(cap(at, [at[0] + s * l * 0.62, at[1] - l * (0.55 + 0.25 * r), at[2] + k * l * 0.62], 0.0088 * (0.5 + 0.5 * fade), 0.0012)); }
  const fur = push(su(0.008, tube(furLine, [0.01, 0.022, 0.03, 0.034, 0.036, 0.034, 0.03, 0.022, 0.01], { n: 40 }), ...tufts), 0.004, (x, y, z) => 0.0024 * around(Math.atan2(x, z), 26, y * 34, 3));
  f.part(fur, { col: 0x6f553c, rough: 0.92, fuzz: 1, mot: 0.25, grain: [0, 0, 0.002, 0], uv: [26, 5, 14, 14], tint: (x, y, z, _a, ny, _c, k) => { blend(k, rgb(0xb89468), 0.5 * ss(0, 0.9, ny)); blend(k, rgb(0x2a1c12), 0.55 * ss(0, 0.6, noise(x * 60, y * 22, z * 60))); } }, { cell: 0.0062 }, rigid(BB.chest));
}
const ALLB: Sd['b'] = [-0.5, 0, -0.5, 0.5, 1.4, 0.75];
function cloak(f: Figure, L: AvatarLook, c: Arm, bulk: number): void {
  const a = c.a, C = L.outfitColor, tun = mixHex(shade(C, 0.42), 0x2a241e, 0.35), arms = mir(shirtArms(a, 0.053 + bulk * 0.5, 14, 1));
  if (c.all) { f.part(arms, clothPaint(tun), { cell: 0.007 }, c.skin); bracer(f, c, arms, 0x4a3020, L.trimColor); return; }
  const Z = SIZE[L.species], big = Z.s > 0.97, low = SEAT[1] + 0.022 / HIP(Z), thick = 0.021, clear = 0.012;
  const wood = fn((x, y, z) => { const p = seated(Z, x, y, z); return chairAt(p[0], p[1], p[2]); }, [-9, -9, -9, 9, 9, 9]), pressed = fn((x, y, z) => (y > 0.49 ? wood.f(x, y, z) - clear - thick - 0.004 : 1), [-9, -9, -9, 9, 9, 9]);
  const body = trunk(bulk + 0.004);
  const vol0 = su(0.06, grow(body, 0.017), mir(tube([a.S, vlerp(a.S, a.E, 0.55), vlerp(a.S, a.E, 0.94)], [0.09, 0.092, 0.096], { n: 8 })), mir(cap([0.13, 1.0, -0.06], [0.2, 0.6, -0.085], 0.085, 0.1)), rbox([0, 0.7, -0.085], [0.2, 0.32, 0.07], 0.06), ...(big ? [mir(rbox([0.226, 0.4, -0.065], [0.04, 0.2, 0.1], 0.036))] : []));
  const vol = push(vol0, 0.018, (_x, y, z) => 0.014 * ss(0.0, 0.07, z) * ss(0.86, 0.98, y)); // it stands a little off the chest
  const tunic = cut(cut(su(0.03, push(su(0.05, torso(bulk + 0.004, c.neck), ell([0, 0.57, 0.005], [0.178 + bulk, 0.13, 0.143 + bulk]), mir(cap([0.09, 0.55, 0.05], [0.11, 0.55, 0.2], 0.086, 0.08))), 0.012, drape(0.9, 15)), arms), pressed, 0.006), fn((x, y, z) => Math.max(-0.008 - vol.f(x, y, z), y - 1.165, z - 0.01, 1 - y), [-0.2, 1, -0.3, 0.2, 1.165, 0.01]), 0.004);
  f.part(tunic, clothPaint(tun), T, c.skin);
  f.part(neckwear(c.neck.z, (g) => c.neck.r + 0.0105 + (L.species === 'mushroom' ? 0.009 : 0.0025) * Math.cos(g), nape(1.186, 0.03), [[0.001, -0.026], [0, 0.011]], 0.0058), clothPaint(shade(tun, 1.25)), { cell: 0.0048 }, rigid(BB.chest));
  const waist = both(tunic, fn((_x, y) => Math.abs(y - 0.735) - 0.09, ALL)), girdle = su(0.03, waist, trunk(bulk + 0.01));
  f.line(() => strap(hemLine(girdle, (_x, z) => 0.735 - z * 0.05, 72), girdle, 0.0205, 0.0078, { wave: (_u, v) => 0.14 * ss(0.62, 0.8, Math.abs(v)) }), leatherPaint(0x4a3020), rigid(BB.body)); buckle(f, [0, 0.728, surfZ(girdle, 0, 0.728) + 0.0105], 0.023, 0.018, 0, mixHex(L.trimColor, brass, 0.4));
  bracer(f, c, arms, 0x4a3020, L.trimColor);
  // the cloak: hangs from the shoulders over the upper arms, falls in deep folds behind the chair
  // it lies against the chair's back, rests on the seat, and spills over the seat's sides: never through the wood
  const folds = (x: number, y: number, z: number): number => { const g = Math.atan2(x, z + 0.02), low = ss(1.12, 0.65, y); return 0.0135 * low * Math.sin(g * 11 + 1.6 * around(g, 2, y * 1.6, 3) + 0.4 * Math.sin(y * 5)) + 0.0065 * crease(around(g, 2.6, y * 2.6, 9)) * ss(1.2, 1.05, y); };
  const free = cut(push(grow(vol, 0.007), 0.024, (x, y, z) => Math.max(-0.006, folds(x, y, z) * ss(0.44, 0.54, y))), grow(wood, clear), 0.02), outer = free;
  const hollow = both(grow(vol, -0.0185), fn((x, y, z) => clear + thick - wood.f(x, y, z), ALLB), 0.012), WX = (y: number, x: number): number => mix(0.08, 0.215, ss(1.13, 0.9, y)) + 0.012 * Math.sin(y * 21 + (x > 0 ? 0 : 2)) * ss(1.1, 0.9, y);
  const front = (x: number, y: number, z: number): number => { const u = Math.abs(x) - WX(y, x), v = z + 0.045 + 0.115 * ss(0.68, 0.56, y); return u < 0 && v > 0 ? Math.min(-u, v) : -Math.hypot(Math.max(u, 0), Math.max(-v, 0)); }; // positive inside the opening
  // over the arm it ends above the elbow, but only in front and below the shoulder
  const least = (p: number, q: number, k: number): number => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * 0.25; };
  const arm = (x: number, y: number, z: number): number => least(least((Math.abs(x) - a.S[0]) * a.dU[0] + (y - a.S[1]) * a.dU[1] + (z - a.S[2]) * a.dU[2] - 0.222 - 0.006 * Math.sin(x * 60 + y * 25), z - 0.008, 0.05), 1.108 - y, 0.04), hemY = (x: number, z: number): number => big ? 0.25 + 0.007 * Math.sin(x * 38 + z * 9) : low;
  const keep = fn((x, y, z) => Math.max(front(x, y, z), hemY(x, z) - y, arm(x, y, z), z - 0.24), [-0.46, 0.14, -0.35, 0.46, 1.3, 0.25]);
  const shell = both(cut(outer, hollow, 0.004), keep, 0.006), liner = rgb(mixHex(L.trimColor, C, 0.3)), braid = rgb(L.trimColor);
  // It rides on the upper arms only where it lies on them. Below, it hangs from them: carried along when an arm lifts, but
  // always straight down. Tall folk's cloaks spill over the sides of the seat and swing there.
  const from = vlerp(a.S, a.E, 0.72), [armR, armL] = [1, -1].map((s) => f.hang({ at: [from[0] * s, from[1] - 0.03, from[2] - 0.05], to: [from[0] * s, from[1] - 0.36, from[2] - 0.075], on: BB.up + (s > 0 ? 0 : BB.per), turn: BB.chest, sag: 1, hz: 1.05, drag: 0.3, max: 0.45 }));
  const [sideR, sideL] = [1, -1].map((s) => (big ? f.hang({ at: [s * 0.232, 0.58, -0.06], to: [s * 0.24, 0.27, -0.06], on: BB.body, also: [BB.chest, 0.45], sag: 0.55, hz: 0.95, drag: 0.22, max: 0.35, wall: { on: BB.body, n: [s, 0, 0], give: 0 } }) : BB.body));
  const drop = (x: number, y: number, z: number): number => { const v = vsub(a.E, a.S), h = clamp(((Math.abs(x) - a.S[0]) * v[0] + (y - a.S[1]) * v[1] + (z - a.S[2]) * v[2]) / (UPPER * UPPER), 0, 1); return a.S[1] + v[1] * h - y; };
  const cape = hung(bodySkin(a, false, true), [(x) => (x > 0 ? armR! : armL!), (x, y, z) => 0.85 * ss(0.12, 0.24, Math.abs(x)) * ss(0.05, 0.16, drop(x, y, z)) * clamp((y - 0.5) / 0.52, 0, 1)], [(x) => (x > 0 ? sideR! : sideL!), (x, y) => (big ? ss(0.56, 0.4, y) * ss(0.16, 0.215, Math.abs(x)) : 0)]);
  const seen = (p: V): boolean => wood.f(p[0], p[1], p[2]) > clear + 0.004 && (p[1] < 1.13 || Math.hypot(p[0], p[2] - c.neck.z) > c.neck.r + 0.075); // none under the fur, none against the chair
  f.part(shell, clothPaint(C, { tint: (x, y, z, _x, _y, _z, k) => { blend(k, liner, 0.8 * ss(0.0075, 0.0045, Math.abs(hollow.f(x, y, z)))); blend(k, braid, ss(-0.003, 0.0015, keep.f(x, y, z) - Math.max(outer.f(x, y, z), -hollow.f(x, y, z)))); } }), { cell: 0.0092, shell: 0.021 }, cape);
  // the hem: a woven braid laid along every edge
  const hem = (x: number, y: number, z: number): number => Math.max(front(x, y, z), hemY(x, z) - y, arm(x, y, z), z - 0.24) + 0.0085;
  f.line(() => strap(stretches(edgeLines(outer, hem, 0.0115, 0.0095), seen), outer, 0.0104, 0.0058), clothPaint(L.trimColor, { fuzz: 0.2, rough: 0.5, worn: 0.2 }), cape);
  if (L.hat !== 'hood') pelt(f, outer, c.neck);
  // the clasp: two discs and a chain
  const cz = Math.max(0.128 + bulk, surfZ(outer, 0.085, 1.105) - 0.002), disc = (x: number): Sd => su(0.002, push(ell([x, 1.105, cz], [0.0235, 0.0235, 0.0085]), 0.002, (px, y) => 0.0014 * Math.cos(Math.atan2(px - x, y - 1.105) * 8)), torus([x, 1.105, cz + 0.003], 0.021, 0.0036, [Math.PI / 2, 0, 0]));
  f.part(un(disc(0.064), disc(-0.064)), metalPaint(L.trimColor, { rough: 0.3, fine: 0.25 }), { cell: 0.0036 }, rigid(BB.body), false);
  const links: Sd[] = []; for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x = mix(-0.044, 0.044, t); links.push(torus([x, 1.099 - 0.021 * Math.sin(t * Math.PI), cz + 0.0065], 0.0056, 0.0027, i & 1 ? [Math.PI / 2, 0, 0] : [0.25, 0, (t - 0.5) * -1.2])); }
  const chain = f.hang({ at: [0, 1.106, cz + 0.004], to: [0, 1.078, cz + 0.0065], on: BB.chest, sag: 1, hz: 2.8, drag: 0.12, max: 0.9, wall: { on: BB.chest, n: [0, 0, 1], give: 0.001 } });
  f.part(un(...links), metalPaint(L.trimColor, { rough: 0.3 }), { cell: 0.0024 }, hung(rigid(BB.chest), [chain, (x) => ss(0.046, 0.02, Math.abs(x))]), false);
  f.part(legs(0.06), clothPaint(shade(tun, 0.8)), { cell: 0.0135 }, rigid(BB.body)); boots(f, 0x33241a, 0x4a3422);
}

export const BULK: Record<AvatarLook['species'], number> = { human: 0, elf: -0.008, orc: 0.022, goblin: -0.01, lizardfolk: 0.006, mushroom: 0.012 };
/** Build the clothed body (or, in first person, just your sleeves and hands). */
export function buildBody(f: Figure, L: AvatarLook, pose: ArmPose, armsOnly: boolean): ArmFrame {
  const a = frameOf(pose), c: Arm = { a, skin: bodySkin(a, armsOnly), f, all: armsOnly, neck: NECKS[L.species] }, b = BULK[L.species];
  ({ robe, leather, plate, rags, cloak })[L.outfit](f, L, c, b);
  hands(c, L);
  return a;
}
void lathe; void fbm;
