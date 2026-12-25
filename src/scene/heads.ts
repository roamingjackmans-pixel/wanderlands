// The six species' heads: each is one continuous sculpt (skull, cheeks, jaw, nose, lips, ears, neck), with eyeballs,
// eyelids, teeth, brows and hair on small face bones, so faces can blink, look about, talk and pull expressions.
// Coordinates are head-local: +z forward, +y up, the head about 0.27 tall.
import type { AvatarLook } from '../core/types';
import { type Paint, type RGB, type Skin, type W, Figure, blend, hung, mixHex, rgb, rigid, scale, shade } from './figure';
import {
  type Line, type Raw, type Sd, type V, TAU, both, cap, clamp, curve, cut, ell, fbm, fn, gauss, grow, half, mir, mirRaw, mix, noise, push, ribbon, rnd, sph, ss, su, torus, tube, un, warp, rbox,
} from './sculpt';

/** Bone numbers inside the head mesh. */
export const HB = { head: 0, neck: 1, jaw: 2, browL: 3, browR: 4, cornerL: 5, cornerR: 6, lidUL: 7, lidUR: 8, lidDL: 9, lidDR: 10, eyeL: 11, eyeR: 12, earL: 13, earR: 14, low: 15 } as const;
export const HEAD_BONES = 16;

export interface HeadSpec {
  eye: { x: number; y: number; z: number; r: number; tilt: number; up: number; down: number; yaw: number };
  mouth: { y: number; z: number; w: number; bow: number };
  jaw: { y: number; z: number };
  brow: V; ear: V;
  /** where a hat's band sits: height, half width, half depth, z centre, tilt */
  band: { y: number; rx: number; rz: number; z: number; tilt: number };
  open: number;
}
export const SPEC: Record<AvatarLook['species'], HeadSpec> = {
  human: { eye: { x: 0.0415, y: 0.004, z: 0.0765, r: 0.0235, tilt: 0.04, up: 0.44, down: 0.4, yaw: 0.1 }, mouth: { y: -0.079, z: 0.1, w: 0.031, bow: 0.002 }, jaw: { y: -0.02, z: -0.01 }, brow: [0.043, 0.041, 0.098], ear: [0.101, -0.008, -0.008], band: { y: 0.062, rx: 0.106, rz: 0.121, z: -0.01, tilt: -0.1 }, open: 0.1 },
  elf: { eye: { x: 0.0395, y: 0.006, z: 0.078, r: 0.0235, tilt: 0.2, up: 0.42, down: 0.34, yaw: 0.12 }, mouth: { y: -0.083, z: 0.095, w: 0.027, bow: 0.003 }, jaw: { y: -0.02, z: -0.01 }, brow: [0.041, 0.043, 0.096], ear: [0.094, 0, -0.012], band: { y: 0.066, rx: 0.1, rz: 0.116, z: -0.012, tilt: -0.1 }, open: 0.1 },
  orc: { eye: { x: 0.0445, y: 0.012, z: 0.0835, r: 0.0205, tilt: -0.06, up: 0.2, down: 0.32, yaw: 0.1 }, mouth: { y: -0.077, z: 0.12, w: 0.047, bow: -0.006 }, jaw: { y: -0.015, z: -0.015 }, brow: [0.046, 0.043, 0.112], ear: [0.12, 0.006, -0.012], band: { y: 0.064, rx: 0.115, rz: 0.127, z: -0.008, tilt: -0.08 }, open: 0.1 },
  goblin: { eye: { x: 0.0475, y: 0.012, z: 0.071, r: 0.0285, tilt: 0.14, up: 0.36, down: 0.42, yaw: 0.16 }, mouth: { y: -0.073, z: 0.093, w: 0.052, bow: 0.012 }, jaw: { y: -0.02, z: -0.01 }, brow: [0.047, 0.052, 0.094], ear: [0.1, 0.004, -0.01], band: { y: 0.062, rx: 0.108, rz: 0.115, z: -0.01, tilt: -0.1 }, open: 0.1 },
  lizardfolk: { eye: { x: 0.066, y: 0.044, z: 0.045, r: 0.0265, tilt: 0.05, up: 0.42, down: 0.4, yaw: 0.72 }, mouth: { y: -0.043, z: 0.18, w: 0.052, bow: 0.008 }, jaw: { y: -0.03, z: -0.03 }, brow: [0.066, 0.076, 0.06], ear: [0.09, 0.01, -0.03], band: { y: 0.07, rx: 0.096, rz: 0.11, z: -0.035, tilt: -0.12 }, open: 0.07 },
  mushroom: { eye: { x: 0.044, y: -0.012, z: 0.081, r: 0.0235, tilt: -0.08, up: 0.34, down: 0.46, yaw: 0.16 }, mouth: { y: -0.071, z: 0.11, w: 0.024, bow: 0.004 }, jaw: { y: -0.03, z: 0 }, brow: [0.044, 0.028, 0.098], ear: [0.1, 0, 0], band: { y: 0.142, rx: 0.13, rz: 0.13, z: -0.01, tilt: -0.06 }, open: 0.08 },
};

/** How much a point belongs to the jaw: a clean split between the lips, a soft stretch through the cheeks. */
function jawW(sp: HeadSpec, x: number, y: number, z: number, lift = 0): number {
  const { jaw, mouth, open } = sp;
  const bow = mouth.bow * (x / mouth.w) ** 2;
  const am = Math.atan2(mouth.y + bow - jaw.y, mouth.z - jaw.z) - open * 0.5 + lift, a = Math.atan2(y - jaw.y, Math.max(0.004, z - jaw.z));
  const soft = mix(0.012, 0.4, ss(mouth.w * 0.72, mouth.w * 1.9, Math.abs(x)));
  return ss(am + soft, am - soft, a) * ss(-0.03, 0.03, z - jaw.z) * ss(-0.2, -0.155, y);
}
/** Sculpted with the mouth shut, meshed with it a little open (so the lips never fuse); the jaw bone shuts it again. */
const opened = (s: Sd, sp: HeadSpec): Sd => warp(s, 0.02, (p) => {
  const w = jawW(sp, p[0], p[1], p[2]) * sp.open; if (w < 1e-4) return;
  const y = p[1] - sp.jaw.y, z = p[2] - sp.jaw.z, c = Math.cos(w), q = Math.sin(w);
  p[1] = sp.jaw.y + y * c + z * q; p[2] = sp.jaw.z - y * q + z * c;
});
function gap(sp: HeadSpec, deep = 0.034): Sd { // the opening between the lips
  const { mouth: m, jaw: j, open } = sp, L = m.z - j.z, h = L * open * 0.5;
  const c: V = [0, m.y - h, m.z - 0.004];
  return fn((x, y, z) => {
    const bow = m.bow * (x / m.w) ** 2, u = x / (m.w * 1.02), k = Math.sqrt(Math.max(0.0001, 1 - Math.min(1, u * u)));
    const wide = Math.max(Math.abs(x) - m.w * 0.98, (c[2] - deep) - z);
    return Math.max(Math.abs(y - c[1] - bow) - h * 0.94 * k, wide);
  }, [-m.w - 0.004, c[1] - h - 0.02, c[2] - deep - 0.004, m.w + 0.004, c[1] + h + 0.02, 1]);
}

const _r: [number, number][] = [];
function weigh(out: W, l: [number, number][]): void {
  l.sort((a, b) => b[1] - a[1]); let t = 0;
  for (let i = 0; i < 4; i++) t += l[i]?.[1] ?? 0;
  for (let i = 0; i < 4; i++) { out.i[i] = l[i]?.[0] ?? 0; out.w[i] = (l[i]?.[1] ?? 0) / (t || 1); }
}
/** Which bones pull the face skin. */
export function faceSkin(sp: HeadSpec, o: { ears?: number } = {}): Skin {
  return (x, y, z, out) => {
    const l = _r; l.length = 0;
    const nk = ss(-0.12, -0.215, y - Math.max(0, z) * 0.25) * ss(0.075, 0.03, z);
    if (nk > 0.001) l.push([HB.neck, nk]);
    let rest = 1 - nk;
    const s = x > 0 ? 0 : 1, ax = Math.abs(x);
    const j = jawW(sp, x, y, z) * rest;
    const cr = 0.62 * gauss(Math.hypot(ax - sp.mouth.w * 1.12, y - sp.mouth.y - sp.mouth.bow, (z - sp.mouth.z + 0.012) * 0.6), 0.021) * rest;
    const br = 0.92 * gauss(Math.hypot((ax - sp.brow[0]) * 0.55, y - sp.brow[1], (z - sp.brow[2]) * 0.4), 0.02) * ss(sp.eye.y + sp.eye.r * 0.7, sp.eye.y + sp.eye.r * 1.25, y) * rest;
    const er = o.ears ? ss(o.ears, o.ears + 0.03, ax) * rest : 0;
    if (cr > 0.004) l.push([HB.cornerL + s, cr]);
    if (br > 0.004) l.push([HB.browL + s, br]);
    if (er > 0.004) l.push([HB.earL + s, er]);
    const mv = Math.min(1, cr + br + er), jj = j * (1 - mv);
    if (jj > 0.001) l.push([HB.jaw, jj]);
    l.push([HB.head, Math.max(0, rest - mv - jj)]);
    weigh(out, l);
  };
}

// ------------------------------------------------------------------------------------------------ eyes
/** An eyeball looking along +z, its rings laid exactly on the pupil, iris and white so the edges stay crisp. */
export function eyeball(sp: HeadSpec, side: number, iris: number, o: { slit?: boolean; big?: number } = {}): { raw: Raw; paint: Paint } {
  const { eye } = sp, r = eye.r, S = 36, ang = o.big ?? 0.62;
  const rings: [number, number][] = [[0, 0], [0.16, 0], [0.3, 0], [0.31, 1], [0.5, 1], [0.7, 1], [0.86, 1], [0.95, 2], [1.06, 2], [1.12, 3], [1.5, 3], [2.1, 3], [2.9, 3], [4, 3], [5, 3]];
  const pos: number[] = [], nor: number[] = [], tag: number[] = [], idx: number[] = [];
  const cy = Math.cos(eye.yaw * side), sy = Math.sin(eye.yaw * side);
  rings.forEach(([q, t]) => {
    for (let i = 0; i < S; i++) {
      const p = (i / S) * TAU; let a = q * ang;
      if (o.slit && t < 2) { const inner = q <= 0.305 ? 0.3 : q; a = (q <= 0.305 ? (q / 0.3) : 1) * ang * (q <= 0.305 ? mix(0.13, 0.86, Math.abs(Math.sin(p)) ** 6) : mix(mix(0.13, 0.86, Math.abs(Math.sin(p)) ** 6), 0.95, (inner - 0.31) / 0.6)); }
      const bulge = 1 + 0.035 * Math.max(0, 1 - (a / (ang * 1.1)) ** 2);
      const dx = Math.sin(a) * Math.cos(p), dy = Math.sin(a) * Math.sin(p), dz = Math.cos(a);
      const X = dx * cy + dz * sy, Z = -dx * sy + dz * cy;
      pos.push(side * eye.x + X * r * bulge, eye.y + dy * r * bulge, eye.z + Z * r * bulge); nor.push(X, dy, Z); tag.push(t + (i / S) * 0.5 + q * 10);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < S; i++) { const a = k * S + i, b = k * S + ((i + 1) % S); idx.push(a, a + S, b, b, a + S, b + S); }
  const c = rgb(iris), dark = rgb(shade(iris, 0.32)), light = rgb(mixHex(iris, 0xffffff, 0.35)), white = rgb(0xefe6d8), red = rgb(0xc98a78);
  let v = 0;
  return {
    raw: { pos: Float32Array.from(pos), nor: Float32Array.from(nor), idx: Uint32Array.from(idx), n: pos.length / 3 },
    paint: { col: 0xffffff, rough: 0.12, emi: 0.1, tint: (_x, y, _z, _a, _b, _c, o2: RGB) => {
      const i = v % S, k = Math.floor(v / S) % rings.length, [q, t] = rings[k]!; v = (v + 1) % (rings.length * S);
      if (t === 0) o2[0] = o2[1] = o2[2] = 0.004;
      else if (t === 1) { const f = 0.75 + 0.5 * rnd(i, 4); for (let j = 0; j < 3; j++) o2[j] = mix(light[j]!, c[j]!, ss(0.31, 0.8, q)) * f * (0.75 + 0.5 * ss(eye.y + r * 0.3, eye.y - r * 0.4, y)); } // lit from below the lid, as real irises are
      else if (t === 2) { o2[0] = dark[0]! * 0.6; o2[1] = dark[1]! * 0.6; o2[2] = dark[2]! * 0.6; }
      else { o2[0] = white[0]!; o2[1] = white[1]!; o2[2] = white[2]!; blend(o2, red, ss(1.4, 3, q) * 0.7); scale(o2, mix(1, 0.5, ss(eye.y + r * 0.1, eye.y + r * 0.75, y))); }
    } },
  };
}
/** An eyelid: a thick slice of shell hinged at the eye's corners, so turning its bone opens and shuts it. */
export function lid(sp: HeadSpec, side: number, upper: boolean, out = 1.15): Raw {
  const { eye } = sp, R = eye.r * out, r = eye.r * 1.045, U = 22, edge = upper ? eye.up : -eye.down, dir = upper ? 1 : -1;
  const prof: [number, number][] = [[r, 0.16], [r, 0.02], [mix(r, R, 0.55), -0.035], [R * 0.995, 0.015], [R * 1.012, 0.1], [R, 0.3], [R, 0.62], [R, 1], [R, 1.5], [R * 0.97, 2]];
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], M = prof.length;
  const ct = Math.cos(eye.tilt * side), st = Math.sin(eye.tilt * side), cy = Math.cos(eye.yaw * side), sy = Math.sin(eye.yaw * side);
  const put = (x: number, y: number, z: number): V => { const a = x * ct - y * st, b = x * st + y * ct; return [a * cy + z * sy, b, -a * sy + z * cy]; };
  for (let i = 0; i <= U; i++) {
    const l = mix(-1.5, 1.5, i / U), cl = Math.cos(l), sl = Math.sin(l);
    for (const [q, t] of prof) { const th = edge + dir * t; const p = put(sl * q, Math.sin(th) * cl * q, Math.cos(th) * cl * q); pos.push(side * eye.x + p[0], eye.y + p[1], eye.z + p[2]); }
  }
  for (let i = 0; i < U; i++) for (let k = 0; k < M - 1; k++) { const a = i * M + k, b = a + 1, c = a + M, d = c + 1; if (!upper) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
  // smooth normals from the triangles
  const n = pos.length / 3, N = new Float32Array(n * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t]! * 3, idx[t + 1]! * 3, idx[t + 2]! * 3], ux = pos[b]! - pos[a]!, uy = pos[b + 1]! - pos[a + 1]!, uz = pos[b + 2]! - pos[a + 2]!, vx = pos[c]! - pos[a]!, vy = pos[c + 1]! - pos[a + 1]!, vz = pos[c + 2]! - pos[a + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { N[q] = N[q]! + x; N[q + 1] = N[q + 1]! + y; N[q + 2] = N[q + 2]! + z; }
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!) || 1; N[i * 3]! /= l; N[i * 3 + 1]! /= l; N[i * 3 + 2]! /= l; }
  return { pos: Float32Array.from(pos), nor: N, idx: Uint32Array.from(idx), n };
}
const M_LID = 10;
function lidPaint(skin: Paint, sp: HeadSpec, upper: boolean, lash: number, shadow: number): Paint {
  let v = 0; const l = rgb(lash), sh = rgb(shadow);
  return { ...skin, mot: 0, grain: [0, 0, 0.0002, 0], tint: (_x, _y, _z, _a, _b, _c, o) => { const k = v++ % M_LID; blend(o, sh, upper ? 0.24 : 0.12); if (k >= 1 && k <= 3) blend(o, l, upper ? 0.92 : 0.45); if (sp && k === 0) scale(o, 0.7); } };
}
export function addEyes(f: Figure, sp: HeadSpec, look: AvatarLook, skin: Paint, o: { slit?: boolean; big?: number; lash?: number; shadow?: number } = {}): void {
  if (look.face && look.species !== 'lizardfolk') return;
  for (const [side, e, u, d] of [[1, HB.eyeL, HB.lidUL, HB.lidDL], [-1, HB.eyeR, HB.lidUR, HB.lidDR]] as const) {
    const b = eyeball(sp, side, look.eyes, o); f.raw(b.raw, b.paint, rigid(e));
    f.raw(lid(sp, side, true), lidPaint(skin, sp, true, o.lash ?? 0x1c100a, o.shadow ?? shade(look.skin, 0.72)), rigid(u));
    f.raw(lid(sp, side, false), lidPaint(skin, sp, false, o.lash ?? 0x1c100a, o.shadow ?? shade(look.skin, 0.72)), rigid(d));
  }
}
/** A row of teeth following the lip line. */
function teeth(sp: HeadSpec, up: boolean, n: number, h: number, o: { sharp?: boolean; back?: number; w?: number } = {}): Sd {
  const { mouth: m, jaw: j, open } = sp, L = m.z - j.z, w = m.w * (o.w ?? 0.8), y0 = up ? m.y + 0.004 : m.y - L * open - 0.004, d = up ? -1 : 1;
  const l: Sd[] = [];
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * 2 - 1, x = u * w, z = m.z - (o.back ?? 0.013) - 0.022 * u * u, y = y0 + m.bow * u * u, tw = (w / n) * 0.98, hh = h * (o.sharp ? 0.75 + 0.5 * rnd(i, up ? 1 : 2) : 1 - 0.25 * Math.abs(u));
    l.push(o.sharp ? cap([x, y - d * 0.004, z], [x, y + d * hh, z + 0.002], tw * 0.95, 0.0009) : rbox([x, y + d * hh * 0.35, z], [tw, hh * 0.65, 0.0045], 0.0025, [0, u * 0.7, 0]));
  }
  return su(0.0008, ...l);
}
const TOOTH: Paint = { col: 0xeadfc0, rough: 0.32, soft: 0.3, ao: 0.8 };

// ------------------------------------------------------------------------------------------------ skin paint
interface Blush { at: V; r: number; c: number; k: number }
function skinPaint(look: AvatarLook, sp: HeadSpec, marks: Blush[], o: Partial<Paint> & { lips?: number; lipK?: number; under?: number; extra?: Paint['tint'] } = {}): Paint {
  const m = marks.map((b) => ({ ...b, c: rgb(b.c) })), lip = rgb(o.lips ?? 0x9a4a40), dark = rgb(0x2a0c0a), g = gap(sp, 0.05), under = rgb(o.under ?? shade(look.skin, 0.6));
  const M = sp.mouth, L = (M.z - sp.jaw.z) * sp.open;
  return {
    col: look.skin, rough: 0.52, soft: 0.85, grain: [0, 0, 0.0007, 0], uv: 9, mot: 0.07, ...o,
    tint: (x, y, z, nx, ny, nz, c) => {
      const ax = Math.abs(x);
      for (const b of m) { const k = b.k * gauss(Math.hypot(ax - b.at[0], y - b.at[1], z - b.at[2]), b.r); if (k > 0.004) blend(c, b.c, k); }
      blend(c, under, 0.35 * ss(0.1, -0.9, ny) * ss(-0.08, -0.14, y)); // under the chin
      // lips: a band either side of the opening
      const u = x / (M.w * 1.02), bow = M.bow * u * u;
      if (Math.abs(u) < 1.15 && z > M.z - 0.035) {
        const mid = M.y - L / 2 + bow, d = Math.abs(y - mid) - L / 2 * Math.sqrt(Math.max(0, 1 - Math.min(1, u * u)));
        const th = (y > mid ? 0.0095 : 0.0125) * (1 - 0.75 * u * u);
        blend(c, lip, (o.lipK ?? 0.6) * ss(th + 0.002, th - 0.002, d) * ss(1.12, 0.9, Math.abs(u)));
        const inn = ss(M.z - 0.012 - 0.022 * u * u, M.z - 0.019 - 0.022 * u * u, z) * ss(0.004, -0.001, g.f(x, y, Math.min(z, M.z - 0.01)));
        if (inn > 0) blend(c, dark, inn);
      }
      o.extra?.(x, y, z, nx, ny, nz, c);
    },
  };
}

/** A photo pulled over the whole front of the head like a tight mask: it follows the skull, nose, snout and chin of
 *  whoever wears it, and moves on the face bones, so the photo talks, grins and raises its brows. */
export function photoMask(H: HeadBuild): { pos: Float32Array; uv: Float32Array; idx: number[]; si: number[]; sw: number[] } {
  const sp = H.spec, P = H.face || sp.mouth.z > 0.15 ? 12 : 40, N = 44, Y = 1.22, up = 0.74, dn = 1.12, O: V = [0, -0.012, 0.004];
  const all = H.face ?? H.skull, R0 = new Float32Array((N + 1) ** 2), at = (i: number, j: number): V => { const a = (i / N * 2 - 1) * Y, b = mix(-dn, up, j / N); return [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const d = at(i, j); let r = 0.3; for (let k = 0; k < 60; k++) { const q = all.f(O[0] + d[0] * r, O[1] + d[1] * r, O[2] + d[2] * r); if (q < 0.0008) break; r -= q * 0.75; if (r < 0.05) break; } R0[j * (N + 1) + i] = r; }
  // the smallest smooth sheet that clears every bump beneath it
  let S = R0; const get = (A: Float32Array, i: number, j: number): number => A[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)]!;
  for (let p = 0; p < P; p++) { const T = new Float32Array(S.length); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const m = (4 * get(S, i, j) + 2 * (get(S, i - 1, j) + get(S, i + 1, j) + get(S, i, j - 1) + get(S, i, j + 1)) + get(S, i - 1, j - 1) + get(S, i + 1, j - 1) + get(S, i - 1, j + 1) + get(S, i + 1, j + 1)) / 16; T[j * (N + 1) + i] = p < P - 1 ? Math.max(m, R0[j * (N + 1) + i]!) : m; } S = T; }
  const pos = new Float32Array(S.length * 3), uv = new Float32Array(S.length * 2), idx: number[] = [], si: number[] = [], sw: number[] = [], skin = faceSkin(sp), w: W = { i: [0, 0, 0, 0], w: [1, 0, 0, 0] };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const v = j * (N + 1) + i, d = at(i, j), edge = Math.min(i, N - i, j, N - j) / N, r = S[v]! + 0.0052 * ss(-0.02, 0.1, edge) + 0.0012, x = O[0] + d[0] * r, y = O[1] + d[1] * r, z = O[2] + d[2] * r;
    skin(x, y, z, w); si.push(...w.i); sw.push(...w.w);
    const a = -jawW(sp, x, y, z) * sp.open, yy = y - sp.jaw.y, zz = z - sp.jaw.z, c = Math.cos(a), q = Math.sin(a); // sculpted jaw-open, like the head
    pos.set([x, sp.jaw.y + yy * c + zz * q, sp.jaw.z - yy * q + zz * c], v * 3); uv.set([i / N, j / N], v * 2);
    if (i < N && j < N) idx.push(v, v + 1, v + N + 2, v, v + N + 2, v + N + 1);
  }
  return { pos, uv, idx, si, sw };
}
// ------------------------------------------------------------------------------------------------ hair
/** The almond-shaped opening in the skin that the eyelids fill. */
function eyeHole(sp: HeadSpec, w = 1.02, h = 0.8): Sd {
  const { eye: e } = sp, r = e.r, d = r * 0.92;
  return mir(ell([e.x + Math.sin(e.yaw) * d, e.y + 0.0004, e.z + Math.cos(e.yaw) * d], [r * w, r * h, r * 0.92], [0, e.yaw, e.tilt]));
}
/** One lock of hair: a tapering, slightly flattened tube. */
const lock = (p: V[], r: number, flat: V, k = 1.7, n = 13): Sd => tube(p, [r * 0.7, r, r * 0.92, r * 0.62, r * 0.12], { flat, k, n });
export const hairPaint = (c: number, o: Partial<Paint> = {}): Paint => {
  const lo = rgb(shade(c, 0.5)), hi = rgb(mixHex(c, 0xffe0b0, 0.3));
  return { col: c, rough: 0.55, fuzz: 0.35, grain: [0, 0, 0.0035, 0], uv: [14, 1.6, 1.6, 14], ao: 1.15, ...o, tint: (x, y, z, _nx, ny, _nz, k) => { const s = noise(x * 90, y * 14, z * 90); blend(k, lo, clamp(0.35 - s * 0.5, 0, 0.8)); blend(k, hi, clamp(s * 0.4 + ny * 0.2, 0, 0.5)); } };
};
/** Keep hair out of a hat: everything above the band is pressed flat to the skull. */
export type HatFit = 'none' | 'band' | 'hood';

export interface HeadBuild { spec: HeadSpec; skull: Sd; hair: Sd | null; /** the bare face, when the skull carries more (a mushroom's cap) */ face?: Sd }
export const FINE = { cell: 0.0034, dx: (v: number) => (Math.abs(v) < 0.066 ? 1 : Math.abs(v) < 0.084 ? 1.3 : 0.85), dy: (v: number) => (v < -0.13 ? 2 : v < 0.075 ? 1 : 1.6), dz: (v: number) => (v > 0.045 ? 1 : 1.25) };

function human(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.human, e = sp.eye;
  const skull = ell([0, 0.034, -0.012], [0.1, 0.103, 0.117]);
  let h = su(0.034, skull, ell([0, -0.036, 0.022], [0.078, 0.082, 0.079]));
  h = su(0.03, h, mir(tube([[0.074, -0.03, -0.004], [0.066, -0.082, 0.016], [0.036, -0.112, 0.056], [0, -0.12, 0.072]], [0.02, 0.021, 0.02, 0.019])), sph([0, -0.115, 0.075], 0.0195)); // jaw and chin
  h = su(0.024, h, mir(ell([0.053, -0.03, 0.066], [0.03, 0.021, 0.025], [0, 0.5, -0.35]))); // cheeks
  h = su(0.018, h, mir(tube([[0.008, 0.032, 0.103], [0.036, 0.041, 0.099], [0.068, 0.03, 0.071]], [0.0105, 0.0125, 0.01]))); // brow ridge
  h = cut(h, mir(ell([e.x, e.y + 0.001, e.z + 0.028], [0.0285, 0.0205, 0.018], [0, 0.18, 0.05])), 0.014); // sockets
  h = su(0.013, h, mir(ell([e.x, e.y, e.z], [e.r * 1.2, e.r * 1.16, e.r * 1.06]))); h = cut(h, eyeHole(sp), 0.0035);
  const nose = su(0.011, tube([[0, 0.022, 0.1], [0, -0.004, 0.115], [0, -0.03, 0.13]], [0.0085, 0.0098, 0.0135]), sph([0, -0.0345, 0.1295], 0.0138), mir(ell([0.0145, -0.038, 0.1155], [0.0098, 0.0092, 0.012], [0, 0.4, 0])));
  if (!L.face) h = su(0.012, h, nose);
  if (!L.face) h = cut(h, mir(ell([0.0088, -0.0475, 0.1215], [0.0044, 0.0055, 0.0062], [0.3, 0.3, 0.2])), 0.004);
  h = su(0.012, h, ell([0, -0.07, 0.083], [0.036, 0.026, 0.02])); // muzzle
  h = cut(h, cap([0, -0.052, 0.114], [0, -0.066, 0.1115], 0.003, 0.0042), 0.008); // the dip under the nose
  const ly = sp.mouth.y;
  h = su(0.0045, h, mir(tube([[0, ly + 0.0045, 0.1025], [0.009, ly + 0.0062, 0.1025], [0.022, ly + 0.0034, 0.097], [0.034, ly + 0.0012, 0.0865]], [0.0048, 0.0052, 0.0042, 0.0018])), tube([[-0.029, ly - 0.0045, 0.09], [-0.012, ly - 0.0082, 0.1015], [0, ly - 0.0085, 0.101], [0.012, ly - 0.0078, 0.0995], [0.029, ly - 0.0045, 0.09]], [0.0025, 0.0064, 0.0072, 0.0064, 0.0025]));
  h = cut(h, ell([0, ly - 0.0215, 0.104], [0.016, 0.0055, 0.008]), 0.012);
  const ear = earRound(sp.ear, 1);
  h = su(0.007, h, mir(ear));
  h = su(0.026, h, cap([0, -0.09, -0.022], [0, -0.235, -0.028], 0.05, 0.054), mir(tube([[0.055, -0.06, -0.03], [0.036, -0.14, 0.006], [0.014, -0.2, 0.024]], 0.012)), sph([0, -0.147, 0.026], 0.0085));
  const g = gap(sp), face = cut(opened(h, sp), g, 0.002);
  const skin = skinPaint(L, sp, [
    { at: [0.052, -0.032, 0.09], r: 0.032, c: mixHex(L.skin, 0xe0705c, 0.42), k: 0.42 }, { at: [0, -0.034, 0.142], r: 0.017, c: mixHex(L.skin, 0xdc6450, 0.5), k: 0.45 },
    { at: [0.103, -0.005, -0.008], r: 0.03, c: mixHex(L.skin, 0xb83020, 0.5), k: 0.45 }, { at: [0.042, -0.016, 0.1], r: 0.014, c: shade(L.skin, 0.72), k: 0.22 }, { at: [0.012, 0.012, 0.1], r: 0.012, c: shade(L.skin, 0.6), k: 0.4 },
  ], { lips: mixHex(L.skin, 0x9a2f2a, 0.6), extra: (x, y, z, _a, _b, _c, c) => { // a day's stubble
    const st = ss(-0.045, -0.075, y) * ss(-0.16, -0.12, y) * ss(-0.02, 0.03, z) * (1 - gauss(Math.hypot(x, (y + 0.083) * 1.4), 0.022));
    blend(c, rgb(mixHex(L.skin, 0x2a2420, 0.6)), 0.34 * st * (0.75 + 0.6 * noise(x * 260, y * 260, z * 260)));
  } });
  f.part(face, skin, FINE, faceSkin(sp));
  f.part(teeth(sp, true, 8, 0.009), TOOTH, { cell: 0.0032 }, rigid(HB.head), false);
  addEyes(f, sp, L, skin);
  const hc = 0x4a2c18;
  if (L.hat !== 'mask' && !L.face) brows(f, sp, hc, [[0.014, 0.0395, 0.1125], [0.032, 0.048, 0.1095], [0.053, 0.0475, 0.0965], [0.071, 0.036, 0.073]], 0.0058);
  // hair: swept back from a side parting, over the ears, with sideburns
  const ls: Sd[] = [];
  const top = (a: number, b: number): V => [Math.sin(a) * Math.cos(b) * 0.1, 0.034 + Math.cos(a) * 0.106, -0.012 + Math.sin(a) * Math.sin(b) * 0.119];
  for (let i = 0; i < 17; i++) { // the big sweep: from the parting (x = +0.04) across to the other side
    const t = i / 16, z = mix(0.092, -0.1, t), q = rnd(i, 3), hz = Math.sqrt(Math.max(0, 1 - ((z + 0.012) / 0.121) ** 2)), wx = 0.103 * hz, wy = 0.108 * hz;
    ls.push(lock([[0.046, 0.034 + wy * 0.93, z], [0.012, 0.046 + wy * 1.08 + 0.004 * q, z + 0.006], [-wx * 0.62, 0.043 + wy * 0.9, z - 0.004], [-wx * 1.08, 0.036 + wy * 0.3, z - 0.014], [-wx * 1.06, 0.03 - wy * (0.34 + 0.12 * q), z - 0.03]], 0.0125 + 0.004 * q, [-0.35, 0.94, 0], 1.35));
    ls.push(lock([[0.046, 0.034 + wy * 0.93, z], [0.064 * Math.min(1, hz * 1.4), 0.036 + wy * 0.94, z], [wx * 0.92, 0.034 + wy * 0.62, z - 0.006], [wx * 1.09, 0.03 + wy * 0.08, z - 0.016], [wx * 1.05, 0.026 - wy * (0.36 + 0.12 * q), z - 0.03]], 0.0118 + 0.004 * rnd(i, 12), [0.75, 0.66, 0], 1.35));
  }
  ls.push(lock([[0.05, 0.123, 0.078], [0.022, 0.138, 0.1], [-0.022, 0.126, 0.112], [-0.062, 0.092, 0.1], [-0.094, 0.05, 0.07]], 0.0185, [-0.3, 0.6, 0.75], 1.4, 9)); // the quiff
  ls.push(lock([[0.05, 0.122, 0.078], [0.068, 0.108, 0.082], [0.084, 0.08, 0.074], [0.098, 0.046, 0.05], [0.1, 0.01, 0.028]], 0.0135, [0.7, 0.4, 0.6], 1.5));
  for (let i = 0; i < 9; i++) { const a = mix(-1.35, 1.35, i / 8), sx = Math.sin(a), cz = -Math.cos(a), q = rnd(i, 7); ls.push(lock([[sx * 0.03, 0.137, -0.018 + cz * 0.045], [sx * 0.076, 0.096, -0.012 + cz * 0.098], [sx * 0.103, 0.03, -0.012 + cz * 0.126], [sx * 0.095, -0.014, -0.016 + cz * 0.115], [sx * 0.078, -0.042, -0.02 + cz * 0.094], [sx * 0.066, -0.064 - q * 0.01, -0.02 + cz * 0.08]], 0.018, [sx, 0.1, cz], 1.7)); }
  let hair: Sd = su(0.005, both(grow(skull, 0.007), half([0, 0.058, 0.052], [0, -0.62, 0.95]), 0.012), ...ls, mir(lock([[0.1, 0.03, 0.022], [0.1, 0.006, 0.021], [0.0965, -0.016, 0.022], [0.093, -0.034, 0.024], [0.09, -0.046, 0.027]], 0.0085, [1, 0, 0], 2)));
  hair = press(hair, sp, fit, skull);
  hair = cut(hair, mir(grow(ear, 0.0035)), 0.004);
  f.part(hair, hairPaint(hc), { cell: 0.0056 }, lowSkin(sp));
  return { spec: sp, skull: h, hair };
}
/** Hats squash hair against the head above their band. */
function press(hair: Sd, sp: HeadSpec, fit: HatFit, skull: Sd): Sd {
  if (fit === 'none') return hair;
  const y = sp.band.y - (fit === 'hood' ? 0.05 : 0.004);
  const above = fn((x, yy, z) => yy - y - Math.tan(sp.band.tilt) * -z, [-1, -1, -1, 1, 1, 1]);
  // above the band only a thin layer stays; below it the hair is untouched
  return fn((x, yy, z) => { const d = hair.f(x, yy, z), k = above.f(x, yy, z); if (k < -0.02) return d; const thin = Math.max(d, skull.f(x, yy, z) - (fit === 'hood' ? 0.0105 : 0.004)); return mix(d, thin, ss(-0.02, 0.004, k)); }, hair.b);
}
/** Hair that hangs low follows the neck a little, so it doesn't swing through the shoulders. */
const lowSkin = (_sp: HeadSpec, y0 = -0.1, y1 = -0.24): Skin => (_x, y, _z, o) => { const k = ss(y0, y1, y) * 0.75; o.i = [HB.head, HB.neck, 0, 0]; o.w = [1 - k, k, 0, 0]; };
function brows(f: Figure, _sp: HeadSpec, col: number, p: V[], r: number, o: { ridge?: boolean } = {}): void {
  const n = p.length, l: Sd[] = [];
  for (let i = 0; i < 9; i++) { // little overlapping hairs along the arc
    const t = i / 8, u = t * (n - 1), k = Math.min(n - 2, Math.floor(u)), a = p[k]!, b = p[k + 1]!, q = u - k;
    const at: V = [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)], dir: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], m = Math.hypot(...dir), up = mix(0.75, -0.15, t);
    const s = r * (0.75 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)));
    l.push(cap([at[0] - dir[0] / m * s * 0.8, at[1] - dir[1] / m * s * 0.8 - s * 0.35, at[2] - dir[2] / m * s * 0.8], [at[0] + dir[0] / m * s * 1.5, at[1] + dir[1] / m * s * 1.5 + s * up, at[2] + dir[2] / m * s * 1.5], s * 0.85, s * 0.28));
  }
  const s = su(o.ridge ? 0.004 : 0.002, ...l);
  f.part(mir(s), { ...hairPaint(col), ao: 0.6 }, { cell: 0.0034 }, (x, _y, _z, w) => { w.i = [x > 0 ? HB.browL : HB.browR, HB.head, 0, 0]; w.w = [0.92, 0.08, 0, 0]; }, false);
}
/** A human or orc ear: rim, bowl, tragus, lobe. */
function earRound(at: V, s: number): Sd {
  const [x, y, z] = at;
  let e = ell([x + 0.004 * s, y, z], [0.0085 * s, 0.031 * s, 0.0195 * s], [0.12, -0.35, -0.12]);
  e = cut(e, ell([x + 0.012 * s, y + 0.003 * s, z + 0.001 * s], [0.0075 * s, 0.021 * s, 0.012 * s], [0.12, -0.35, -0.12]), 0.004 * s);
  return su(0.0035 * s, e, tube([[x + 0.004 * s, y + 0.006 * s, z + 0.016 * s], [x + 0.009 * s, y + 0.027 * s, z + 0.006 * s], [x + 0.0135 * s, y + 0.021 * s, z - 0.013 * s], [x + 0.0125 * s, y - 0.004 * s, z - 0.0175 * s], [x + 0.006 * s, y - 0.026 * s, z - 0.004 * s]], [0.0034 * s, 0.0042 * s, 0.0042 * s, 0.0036 * s, 0.0046 * s]), sph([x + 0.003 * s, y - 0.028 * s, z + 0.003 * s], 0.0068 * s), sph([x + 0.0055 * s, y - 0.004 * s, z + 0.0145 * s], 0.0044 * s));
}
/** A long pointed ear: a curved leaf with a hollow. `tip` is where it ends, relative to its root. */
function earLong(at: V, tip: V, w: number, t: number, o: { notch?: boolean; droop?: number } = {}): Sd {
  const [x, y, z] = at, m: V = [x + tip[0] * 0.45, y + tip[1] * 0.42 - (o.droop ?? 0), z + tip[2] * 0.45], e: V = [x + tip[0], y + tip[1], z + tip[2]];
  const L = Math.hypot(...tip), ux = tip[0] / L, uy = tip[1] / L, uz = tip[2] / L;
  // face of the leaf looks forward and a little out
  const nx = 0.35, nz = 0.94, d = nx * ux + nz * uz; let fx = nx - ux * d, fy = -uy * d, fz = nz - uz * d; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
  const flat: V = [fx, fy, fz], pts: V[] = [[x - ux * 0.012, y - uy * 0.012, z - uz * 0.012], [x + tip[0] * 0.2, y + tip[1] * 0.18 - (o.droop ?? 0) * 0.6, z + tip[2] * 0.2], m, e];
  let s = tube(pts, [w * 0.55, w * 0.98, w * 0.72, w * 0.27], { flat, k: w / t, n: 12 });
  const off = (p: V, k: number): V => [p[0] + fx * k, p[1] + fy * k, p[2] + fz * k];
  s = cut(s, tube(pts.map((p) => off(p, t * 0.95)), [w * 0.3, w * 0.7, w * 0.42, w * 0.02], { flat, k: (w * 0.7) / (t * 0.95), n: 12 }), t * 0.5);
  s = su(t * 0.6, s, tube([off(pts[0]!, t * 0.3), off([mix(x, m[0], 0.55), mix(y, m[1], 0.55) + w * 0.12, mix(z, m[2], 0.55)], t * 0.25)], [t * 0.5, t * 0.25]));
  const sx = uy * fz - uz * fy, sy = uz * fx - ux * fz, sz = ux * fy - uy * fx, rim = Math.max(0.0034, t * 0.36);
  for (const q of [-1, 1]) s = su(0.004, s, tube(pts.slice(1).map((p, i): V => { const r = w * [0.84, 0.6, 0.0][i]! * q; return [p[0] + sx * r, p[1] + sy * r, p[2] + sz * r]; }), [rim * 0.7, rim, rim * 0.8], { n: 10 })); // a rolled rim, so the edge is round from every side
  if (o.notch) s = cut(s, sph([x + tip[0] * 0.66, y + tip[1] * 0.6 + w * 0.52, z + tip[2] * 0.66], w * 0.3), 0.003);
  return s;
}

function elf(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.elf, e = sp.eye;
  const skull = ell([0, 0.036, -0.014], [0.093, 0.104, 0.112]);
  let h = su(0.034, skull, ell([0, -0.036, 0.022], [0.068, 0.084, 0.073]));
  h = su(0.026, h, mir(tube([[0.066, -0.028, 0], [0.056, -0.08, 0.02], [0.026, -0.116, 0.058], [0, -0.127, 0.072]], [0.017, 0.0155, 0.0145, 0.0135])), sph([0, -0.1235, 0.0725], 0.0145));
  h = su(0.022, h, mir(ell([0.05, -0.021, 0.069], [0.03, 0.0145, 0.02], [0, 0.55, -0.5])));
  h = su(0.018, h, mir(tube([[0.008, 0.034, 0.0985], [0.034, 0.044, 0.095], [0.064, 0.044, 0.066]], [0.008, 0.0092, 0.008])));
  h = cut(h, mir(ell([e.x, e.y + 0.001, e.z + 0.027], [0.0285, 0.0185, 0.0165], [0, 0.2, 0.22])), 0.013);
  h = su(0.012, h, mir(ell([e.x, e.y, e.z], [e.r * 1.2, e.r * 1.16, e.r * 1.06]))); h = cut(h, eyeHole(sp), 0.0035);
  if (!L.face) h = su(0.01, h, tube([[0, 0.025, 0.096], [0, -0.004, 0.1115], [0, -0.035, 0.126]], [0.0066, 0.0072, 0.009]), sph([0, -0.0378, 0.1245], 0.0096), mir(ell([0.0098, -0.041, 0.1135], [0.0074, 0.0075, 0.0095], [0, 0.4, 0])));
  if (!L.face) h = cut(h, mir(ell([0.0062, -0.0485, 0.118], [0.0032, 0.0045, 0.0052], [0.3, 0.3, 0.2])), 0.0035);
  h = su(0.012, h, ell([0, -0.073, 0.0785], [0.031, 0.026, 0.0185]));
  h = cut(h, cap([0, -0.055, 0.1085], [0, -0.07, 0.106], 0.0027, 0.0038), 0.007);
  const ly = sp.mouth.y;
  h = su(0.0042, h, mir(tube([[0, ly + 0.0055, 0.0995], [0.0085, ly + 0.0085, 0.0992], [0.019, ly + 0.0048, 0.0935], [0.0295, ly + 0.002, 0.083]], [0.0056, 0.0066, 0.005, 0.0016])), tube([[-0.025, ly - 0.004, 0.0855], [-0.011, ly - 0.0085, 0.0965], [0, ly - 0.0092, 0.0985], [0.011, ly - 0.0085, 0.0965], [0.025, ly - 0.004, 0.0855]], [0.0024, 0.0076, 0.0086, 0.0076, 0.0024]));
  h = cut(h, ell([0, ly - 0.0215, 0.099], [0.013, 0.005, 0.007]), 0.011);
  const ear = earLong([0.086, -0.004, -0.008], fit === 'hood' ? [0.012, 0.03, -0.062] : L.hat === 'wizard' || L.hat === 'plague' ? [0.094, 0.03, -0.056] : [0.092, 0.066, -0.052], 0.0245, 0.0092);
  h = su(0.009, h, mir(ear));
  h = su(0.024, h, cap([0, -0.09, -0.022], [0, -0.235, -0.028], 0.042, 0.046), mir(tube([[0.048, -0.06, -0.028], [0.031, -0.14, 0.002], [0.012, -0.2, 0.018]], 0.0095)));
  const face = cut(opened(h, sp), gap(sp), 0.002);
  const skin = skinPaint(L, sp, [
    { at: [0.052, -0.024, 0.084], r: 0.031, c: mixHex(L.skin, 0xe88078, 0.4), k: 0.4 }, { at: [0, -0.038, 0.134], r: 0.013, c: mixHex(L.skin, 0xc8453a, 0.5), k: 0.45 },
    { at: [0.16, 0.05, -0.05], r: 0.045, c: mixHex(L.skin, 0xc8453a, 0.55), k: 0.55 }, { at: [0.044, 0.02, 0.095], r: 0.016, c: mixHex(L.skin, 0x7a4a6a, 0.5), k: 0.4 },
  ], { lips: mixHex(L.skin, 0xa8343c, 0.62), rough: 0.46, lipK: 0.7, extra: (x, y, z, _a, _b, _c, c) => { // freckles over the nose
    const n = noise(x * 210, y * 210, z * 210); blend(c, rgb(mixHex(L.skin, 0x8a4a28, 0.6)), 0.55 * ss(0.5, 0.62, n) * gauss(Math.hypot(Math.abs(x) - 0.025, (y + 0.02) * 1.3), 0.028)); } });
  f.part(face, skin, { ...FINE, dz: (v) => (v > 0.045 ? 1 : 1.0) }, faceSkin(sp, { ears: 0.1 }));
  f.part(teeth(sp, true, 8, 0.0085), TOOTH, { cell: 0.0032 }, rigid(HB.head), false);
  addEyes(f, sp, L, skin, { big: 0.68, lash: 0x120a08, shadow: mixHex(L.skin, 0x6a3a5a, 0.45) });
  const hc = 0xd9bd78;
  if (L.hat !== 'mask' && !L.face) brows(f, sp, 0x8a6a38, [[0.013, 0.041, 0.107], [0.031, 0.052, 0.1035], [0.05, 0.0575, 0.091], [0.069, 0.0545, 0.066]], 0.0042);
  // long hair: centre parting, swept back behind the ears and tied at the nape, so it never rubs on a collar; the tail
  // falls outside whatever is worn, between the shoulders and the chair
  const ls: Sd[] = [];
  for (let i = 0; i < 14; i++) {
    const t = i / 13, z = mix(0.088, -0.078, t), q = rnd(i, 5), hz = Math.sqrt(Math.max(0.02, 1 - ((z + 0.014) / 0.116) ** 2)), wx = 0.096 * hz, wy = 0.109 * hz, e2 = mix(1, 0.3, t);
    ls.push(lock([[0.001, 0.038 + wy * 0.985, z], [wx * 0.55, 0.044 + wy * 0.84, z - 0.008], [Math.max(wx * 1.03, 0.05), 0.034 + wy * 0.42 - 0.004 * q, z - 0.03 * e2], [mix(0.094, wx, t), 0.018 - 0.03 * t, mix(-0.052, -0.112, t)], [0.05 * e2 + 0.012, -0.062 - 0.012 * t, mix(-0.098, -0.118, t)]], 0.0155, [0.66, 0.75, 0], 1.6, 12));
  }
  for (let i = 0; i < 9; i++) { // the back, gathered in to the tie
    const a = mix(0.0, 1.45, i / 8), sx = Math.sin(a), cz = -Math.cos(a), q = rnd(i, 9);
    ls.push(tube([[sx * 0.035, 0.134, -0.02 + cz * 0.045], [sx * 0.074, 0.098, -0.014 + cz * 0.092], [sx * 0.098, 0.01, -0.02 + cz * 0.114], [sx * 0.086, -0.036 - 0.004 * q, -0.034 + cz * 0.096], [sx * 0.05, -0.072, -0.052 + cz * 0.074], [sx * 0.012, -0.094, -0.072 + cz * 0.052]], [0.011, 0.0165, 0.019, 0.0185, 0.0155, 0.011], { flat: [sx, 0.35, cz], k: 1.5, n: 18 }));
  }
  const nape: Skin = (_x, y, z, o) => { const n = ss(-0.094, -0.128, y) * ss(-0.1, -0.125, z), l = ss(-0.125, -0.185, y) * n; o.i = [HB.head, HB.neck, HB.low, 0]; o.w = [1 - n, n - l, l, 0]; };
  let hair: Sd = mir(su(0.006, both(grow(skull, 0.0055), half([0, 0.06, 0.05], [0, -0.62, 0.95]), 0.01), ...ls));
  hair = cut(hair, mir(fn((x, y, z) => ear.f(x, y, z) - 0.0035, ear.b)), 0.004);
  const loose = hair; hair = press(hair, sp, fit, skull);
  f.part(hair, hairPaint(hc, { rough: 0.45 }), { cell: 0.0046 }, nape);
  if (fit !== 'hood') {
    const tail = push(su(0.004, ...[-1, 0, 1].map((s) => tube([[s * 0.004, -0.09, -0.118], [s * 0.007, -0.112, -0.15], [s * 0.013, -0.142, -0.188], [s * 0.017 + 0.002, -0.19, -0.208], [s * 0.013 - 0.002, -0.25, -0.208], [s * 0.004, -0.315 + 0.012 * Math.abs(s), -0.2]], [0.0105, 0.009, 0.0125, 0.014, 0.011, 0.002], { flat: [0, 0.2, 1], k: 1.35, n: 22 }))), 0.002, (x, y, z) => 0.0012 * Math.sin(x * 420 + 3 * noise(y * 20, z * 20, 2)));
    const q1 = f.hang({ at: [0, -0.118, -0.156], to: [0.002, -0.19, -0.208], on: HB.neck, also: [HB.head, 0.5], sag: 0.35, hz: 1.7, drag: 0.22, max: 0.5, wall: { on: HB.low, n: [0, 0, -1], give: 0.006 } }), q2 = f.hang({ at: [0.002, -0.19, -0.208], to: [0, -0.3, -0.203], on: q1, sag: 0.7, hz: 1.5, drag: 0.2, max: 0.7, wall: { on: HB.low, n: [0, 0, -1], give: 0.004 } });
    f.part(tail, hairPaint(hc, { rough: 0.45 }), { cell: 0.0046 }, hung(rigid(HB.head), [q1, (_x, y) => ss(-0.108, -0.14, y) * (1 - ss(-0.18, -0.205, y))], [q2, (_x, y) => ss(-0.18, -0.205, y)]));
    // a thin braid from each temple, laid over the hair and back to the tie
    const on = (p: V, lift: number): V => { const q: V = [...p], e = 0.0015; for (let i = 0; i < 9; i++) { const d = Math.min(hair.f(q[0], q[1], q[2]), skull.f(q[0], q[1], q[2])) - lift, g = [0, 1, 2].map((j) => { const u: V = [...q], v: V = [...q]; u[j]! += e; v[j]! -= e; return Math.min(hair.f(...u), skull.f(...u)) - Math.min(hair.f(...v), skull.f(...v)); }), l = Math.hypot(...g) || 1; for (let j = 0; j < 3; j++) q[j] = q[j]! - g[j]! / l * d; } return q; };
    const way: V[] = [[0.074, 0.062, 0.056], [0.092, 0.056, 0.022], [0.104, 0.05, -0.02], [0.104, 0.034, -0.062], [0.082, 0.002, -0.106], [0.046, -0.044, -0.136], [0.012, -0.088, -0.132]];
    f.line(() => { // three cords plaited along the way, eased over the locks beneath
      const n = 96; let mid = curve(way, n).map((p) => on(p, 0.004)); for (let r = 0; r < 14; r++) mid = mid.map((p, i) => (i && i < mid.length - 1 ? [0, 1, 2].map((j) => (mid[i - 1]![j]! + 2 * p[j]! + mid[i + 1]![j]!) / 4) as V : p)); mid = mid.map((p, i) => { const q = on(p, 0.0036), l = Math.hypot(p[0], p[1] - 0.02, p[2] + 0.02); return Math.hypot(q[0], q[1] - 0.02, q[2] + 0.02) > l && i ? q : p; });
      for (let r = 0; r < 6; r++) mid = mid.map((p) => (Math.min(hair.f(...p), skull.f(...p)) < 0.003 ? on(p, 0.0036) : p)).map((p, i, mid) => (i && i < mid.length - 1 ? [0, 1, 2].map((j) => (mid[i - 1]![j]! + 2 * p[j]! + mid[i + 1]![j]!) / 4) as V : p));
      const up = mid.map((p) => { const l = Math.hypot(p[0], p[1] - 0.02, p[2] + 0.02); let t = 0; while (t < 0.03 && Math.min(hair.f(p[0] * (1 + t / l), 0.02 + (p[1] - 0.02) * (1 + t / l), -0.02 + (p[2] + 0.02) * (1 + t / l)), skull.f(p[0] * (1 + t / l), 0.02 + (p[1] - 0.02) * (1 + t / l), -0.02 + (p[2] + 0.02) * (1 + t / l))) < 0.0034) t += 0.0008; return t; });
      let lift = up.map((_, i) => Math.max(...up.slice(Math.max(0, i - 5), i + 6))); for (let r = 0; r < 8; r++) lift = lift.map((v, i) => (lift[Math.max(0, i - 1)]! + 2 * v + lift[Math.min(lift.length - 1, i + 1)]!) / 4);
      mid = mid.map((p, i) => { const k = 1 + lift[i]! / Math.hypot(p[0], p[1] - 0.02, p[2] + 0.02); return [p[0] * k, 0.02 + (p[1] - 0.02) * k, -0.02 + (p[2] + 0.02) * k]; });
      return mirRaw(ribbon([0, 1, 2].map((k): Line => ({ closed: false, c: [0, 0.02, -0.02], p: mid.map((p, i): V => {
        const a = mid[Math.max(0, i - 1)]!, b = mid[Math.min(mid.length - 1, i + 1)]!, d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u: V = [p[0], p[1] - 0.02, p[2] + 0.02], w = Math.hypot(...u), t: V = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(...t) || 1, f0 = i * 0.36 + (k * TAU) / 3, thin = 0.45 + 0.55 * Math.min(1, i / 14, (mid.length - 1 - i) / 10), c = Math.cos(f0) * 0.0046 * thin, h = Math.sin(f0 * 2) * 0.0019;
        return [p[0] + t[0] / l * c + u[0] / w * h, p[1] + t[1] / l * c + u[1] / w * h, p[2] + t[2] / l * c + u[2] / w * h]; }) })), hair, 0.0041, 0.0034, 8, 0));
    }, hairPaint(hc, { rough: 0.45 }), nape);
    f.part(su(0.002, torus([0, -0.101, -0.1335], 0.0145, 0.0044, [0.95, 0, 0]), torus([0, -0.106, -0.1405], 0.0135, 0.0032, [0.95, 0, 0])), { col: L.trimColor, metal: 0.85, rough: 0.3 }, { cell: 0.003 }, rigid(HB.head), false);
  } void loose;
  return { spec: sp, skull: h, hair };
}

function orc(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.orc, e = sp.eye, ly = sp.mouth.y;
  const skull = ell([0, 0.034, -0.012], [0.107, 0.1, 0.12]);
  let h = su(0.036, skull, ell([0, -0.044, 0.024], [0.094, 0.077, 0.086]));
  h = su(0.03, h, mir(tube([[0.09, -0.028, -0.002], [0.09, -0.086, 0.022], [0.053, -0.114, 0.074], [0, -0.121, 0.095]], [0.024, 0.029, 0.027, 0.024])), ell([0, -0.117, 0.097], [0.03, 0.02, 0.021])); // a jaw like an anvil
  h = su(0.024, h, mir(ell([0.066, -0.021, 0.069], [0.031, 0.021, 0.026], [0, 0.6, -0.3])));
  h = su(0.018, h, tube([[-0.083, 0.031, 0.069], [-0.05, 0.043, 0.1035], [0, 0.0335, 0.1145], [0.05, 0.043, 0.1035], [0.083, 0.031, 0.069]], [0.014, 0.0195, 0.0165, 0.0195, 0.014])); // heavy brow
  h = cut(h, mir(ell([e.x, e.y - 0.003, e.z + 0.027], [0.028, 0.0165, 0.018], [0, 0.18, -0.08])), 0.013);
  h = su(0.012, h, mir(ell([e.x, e.y, e.z], [e.r * 1.24, e.r * 1.2, e.r * 1.08]))); h = cut(h, eyeHole(sp, 1.02, 0.7), 0.0035);
  if (!L.face) h = su(0.013, h, tube([[0, 0.026, 0.11], [0, 0.004, 0.12], [0, -0.022, 0.134]], [0.013, 0.0145, 0.0185]), ell([0, -0.029, 0.135], [0.0205, 0.0145, 0.0155]), mir(ell([0.0235, -0.033, 0.1225], [0.0145, 0.0125, 0.0145], [0, 0.4, 0])));
  if (!L.face) h = cut(h, mir(ell([0.0145, -0.043, 0.133], [0.0072, 0.0062, 0.0078], [0.25, 0.3, 0.3])), 0.004);
  h = cut(h, fn((x, y, z) => Math.hypot(y - 0.017 - 0.3 * x * x * 20, z - 0.131) - 0.0026, [-0.02, 0.006, 0.12, 0.02, 0.03, 0.14]), 0.006); // scowl creases
  h = cut(h, mir(cap([0.0075, 0.033, 0.135], [0.0095, 0.058, 0.1245], 0.0028, 0.001)), 0.006);
  h = su(0.014, h, ell([0, -0.072, 0.101], [0.054, 0.027, 0.0245]));
  h = cut(h, mir(tube([[0.038, -0.03, 0.12], [0.056, -0.055, 0.108], [0.063, -0.086, 0.09]], [0.0008, 0.0014, 0.0006])), 0.006);
  h = su(0.005, h, mir(tube([[0, ly + 0.0045, 0.1245], [0.018, ly + 0.0055, 0.1225], [0.036, ly + 0.0025, 0.1115], [0.05, ly - 0.0035, 0.094]], [0.0055, 0.0058, 0.005, 0.0018])), mir(tube([[0, ly - 0.0085, 0.1275], [0.02, ly - 0.0085, 0.1255], [0.038, ly - 0.0085, 0.1125], [0.049, ly - 0.0085, 0.0955]], [0.009, 0.009, 0.0072, 0.0025])));
  h = cut(h, ell([0, ly - 0.0245, 0.1275], [0.024, 0.0055, 0.008]), 0.012);
  const ear = earLong([0.105, 0.006, -0.008], fit === 'hood' ? [0.004, 0.026, -0.05] : [0.06, 0.036, -0.03], 0.0265, 0.0108, { notch: true });
  h = su(0.01, h, mir(ear));
  h = su(0.032, h, cap([0, -0.08, -0.03], [0, -0.235, -0.036], 0.068, 0.076), mir(tube([[0.078, -0.05, -0.03], [0.058, -0.14, 0.004], [0.024, -0.2, 0.026]], 0.017)));
  h = push(h, 0.002, (x, y, z) => 0.0013 * Math.max(0, noise(x * 70, y * 70, z * 70)) * ss(-0.02, 0.05, y) );
  const scar = cap([-0.068, 0.062, 0.091], [-0.05, -0.052, 0.108], 0.0024, 0.0022);
  h = cut(h, scar, 0.003);
  const face = cut(opened(h, sp), gap(sp), 0.002);
  const skin = skinPaint(L, sp, [
    { at: [0, -0.032, 0.148], r: 0.024, c: mixHex(L.skin, 0x9a4a30, 0.45), k: 0.6 }, { at: [0.066, -0.02, 0.09], r: 0.024, c: mixHex(L.skin, 0x8a5a30, 0.4), k: 0.4 },
    { at: [0.045, 0.012, 0.105], r: 0.026, c: shade(L.skin, 0.5), k: 0.55 }, { at: [0.15, 0.03, -0.03], r: 0.03, c: mixHex(L.skin, 0x9a4a30, 0.5), k: 0.5 },
  ], { lips: mixHex(L.skin, 0x3a2418, 0.55), lipK: 0.65, rough: 0.56, grain: [0, 0.00028, 0.0007, 0], uv: 14, mot: 0.16, soft: 0.6, extra: (x, y, z, _a, ny, _c, c) => {
    blend(c, rgb(shade(L.skin, 0.62)), 0.55 * ss(0.1, 0.5, fbm(x * 26, y * 26, z * 26)) * ss(0.0, 0.07, y)); blend(c, rgb(mixHex(L.skin, 0xe8b8a0, 0.6)), 0.75 * ss(0.0055, 0.001, scar.f(x, y, z))); if (ny > 0.4) scale(c, 1.06); } });
  f.part(face, skin, { ...FINE, dx: (v) => (Math.abs(v) < 0.075 ? 1 : Math.abs(v) < 0.1 ? 1.2 : 0.85), dz: (v) => (v > 0.045 ? 1 : 1.1) }, faceSkin(sp, { ears: 0.115 }));
  f.part(teeth(sp, true, 8, 0.01, { w: 0.72 }), TOOTH, { cell: 0.0034 }, rigid(HB.head), false);
  // tusks grow from the lower jaw, so they ride on it
  const o = (sp.mouth.z - sp.jaw.z) * sp.open, tusk = tube([[0.0315, ly - 0.012 - o, 0.114], [0.037, ly + 0.004 - o, 0.1265], [0.0405, ly + 0.021 - o, 0.1265], [0.0405, ly + 0.0375 - o, 0.1185]], [0.0088, 0.0082, 0.0056, 0.0009], { n: 10 });
  f.part(mir(push(tusk, 0.001, (_x, y) => 0.0006 * Math.sin(y * 900))), { col: 0xe9dcb8, rough: 0.35, soft: 0.35, tint: (_x, y, _z, _a, _b, _c, c) => blend(c, rgb(0x7a5a30), 0.75 * ss(ly + 0.012 - o, ly - 0.008 - o, y)) }, { cell: 0.003 }, rigid(HB.jaw), false);
  f.part(torus([0.0385, ly + 0.0105 - o, 0.1275], 0.0076, 0.0021, [0.12, 0, -0.1]), { col: 0xc89a3a, metal: 0.9, rough: 0.28 }, { cell: 0.0022 }, rigid(HB.jaw), false);
  addEyes(f, sp, L, skin, { big: 0.6, lash: shade(L.skin, 0.3), shadow: shade(L.skin, 0.55) });
  if (L.hat !== 'mask' && !L.face) brows(f, sp, 0x1c1612, [[0.013, 0.0445, 0.1325], [0.033, 0.0565, 0.1255], [0.058, 0.058, 0.1075], [0.079, 0.0465, 0.083]], 0.0068);
  // a topknot bound with a bone ring, over a shaved scalp
  const ls: Sd[] = [];
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, s = Math.sin(a), c = Math.cos(a); ls.push(lock([[s * 0.056, 0.114 - 0.012 * Math.abs(s), -0.03 + c * 0.06], [s * 0.036, 0.136, -0.032 + c * 0.04], [s * 0.016, 0.151, -0.036 + c * 0.018]], 0.0135, [s, 1, c], 1.5, 5)); }
  if (fit === 'none') for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, s = Math.sin(a), c = Math.cos(a), q = rnd(i, 2); ls.push(tube([[s * 0.008, 0.15, -0.036 + c * 0.008], [s * 0.017, 0.182, -0.048 + c * 0.016], [s * 0.026, 0.183 - 0.01 * q, -0.082 + c * 0.018], [s * 0.026 + 0.006 * (q - 0.5), 0.136 - 0.018 * q, -0.12 + c * 0.018], [s * 0.022, 0.075 - 0.04 * q, -0.144 + c * 0.012]], [0.0085, 0.0125, 0.0125, 0.01, 0.0016], { n: 10 })); }
  let hair: Sd = su(0.004, ...ls); if (fit !== 'none') hair = press(hair, sp, fit, skull);
  if (fit === 'none') {
    const q1 = f.hang({ at: [0, 0.158, -0.037], to: [0, 0.182, -0.082], on: HB.head, sag: 0.12, hz: 2.6, drag: 0.2, max: 0.3 }), q2 = f.hang({ at: [0, 0.182, -0.082], to: [0, 0.075, -0.148], on: q1, turn: HB.head, sag: 0.45, hz: 1.7, drag: 0.18, max: 0.9, wall: { on: HB.head, n: [0, 0.35, -1], give: 0.004 } });
    f.part(hair, hairPaint(0x1a1512), { cell: 0.0054 }, hung(rigid(HB.head), [q1, (_x, y, z) => ss(0.158, 0.178, y) * (1 - ss(-0.075, -0.1, z))], [q2, (_x, y, z) => ss(-0.075, -0.1, z) * ss(0.02, 0.05, y)])); f.part(push(torus([0, 0.157, -0.037], 0.0165, 0.0068, [-0.25, 0, 0]), 0.0008, (x, _y, z) => 0.0006 * Math.sin(Math.atan2(x, z + 0.037) * 16)), { col: 0xe4d6b0, rough: 0.5, worn: 0.4 }, { cell: 0.0036 }, rigid(HB.head));
  }
  return { spec: sp, skull: h, hair: null };
}

function goblin(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.goblin, e = sp.eye, ly = sp.mouth.y;
  const skull = ell([0, 0.032, -0.014], [0.102, 0.09, 0.109]);
  let h = su(0.036, skull, ell([0, -0.038, 0.02], [0.079, 0.066, 0.071]));
  h = su(0.026, h, mir(tube([[0.076, -0.026, 0], [0.062, -0.07, 0.024], [0.026, -0.104, 0.056], [0, -0.116, 0.07]], [0.015, 0.0145, 0.0135, 0.0125])), ell([0, -0.1165, 0.0755], [0.0125, 0.0125, 0.0145])); // a small, pointed chin
  h = su(0.022, h, mir(ell([0.06, -0.027, 0.059], [0.024, 0.019, 0.022], [0, 0.6, -0.4])));
  h = su(0.017, h, mir(tube([[0.009, 0.03, 0.0935], [0.044, 0.053, 0.088], [0.082, 0.05, 0.05]], [0.0095, 0.0118, 0.0098])));
  h = cut(h, mir(ell([e.x, e.y + 0.001, e.z + 0.03], [0.035, 0.025, 0.019], [0, 0.22, 0.14])), 0.014);
  h = su(0.013, h, mir(ell([e.x, e.y, e.z], [e.r * 1.2, e.r * 1.16, e.r * 1.06]))); h = cut(h, eyeHole(sp), 0.0035);
  if (!L.face) h = su(0.015, h, tube([[0, 0.028, 0.088], [0, 0.011, 0.113], [0, -0.015, 0.141], [0, -0.041, 0.153]], [0.0115, 0.0155, 0.0182, 0.0132], { n: 12 }), sph([0.001, -0.0465, 0.1505], 0.0122), mir(ell([0.0148, -0.0305, 0.118], [0.0128, 0.0118, 0.021], [0.3, 0.25, 0]))); // the great hooked nose
  if (!L.face) h = cut(h, mir(ell([0.0135, -0.0415, 0.124], [0.0055, 0.005, 0.0095], [0.35, 0.2, 0.2])), 0.004);
  if (!L.face) h = cut(h, mir(cap([0.014, 0.006, 0.12], [0.017, 0.0, 0.109], 0.0014)), 0.005);
  h = su(0.012, h, ell([0, -0.071, 0.078], [0.052, 0.024, 0.02]));
  h = cut(h, mir(tube([[0.027, -0.028, 0.106], [0.054, -0.045, 0.089], [0.066, -0.066, 0.068]], [0.0009, 0.0018, 0.0008])), 0.007);
  h = su(0.004, h, mir(tube([[0, ly + 0.0035, 0.0975], [0.022, ly + 0.005, 0.095], [0.042, ly + 0.0098, 0.08], [0.056, ly + 0.0165, 0.0605]], [0.0042, 0.0044, 0.0038, 0.0022])), mir(tube([[0, ly - 0.0055, 0.0955], [0.022, ly - 0.0035, 0.093], [0.042, ly + 0.0035, 0.078], [0.055, ly + 0.012, 0.0605]], [0.0055, 0.0055, 0.0045, 0.002])));
  if (!L.face) h = su(0.006, h, sph([-0.063, -0.037, 0.0765], 0.0048), sph([0.0165, -0.099, 0.0835], 0.0038), sph([0.0105, 0.003, 0.137], 0.0038)); // warts
  const ear = earLong([0.09, 0.006, -0.008], fit === 'hood' ? [0.008, 0.024, -0.088] : [0.158, 0.034, -0.052], fit === 'hood' ? 0.028 : 0.0385, 0.0115, { notch: true, droop: 0.008 });
  h = su(0.011, h, mir(ear));
  h = su(0.024, h, cap([0, -0.075, -0.026], [0, -0.235, -0.032], 0.036, 0.04), mir(tube([[0.05, -0.05, -0.03], [0.03, -0.14, 0], [0.012, -0.2, 0.014]], 0.0085)));
  h = push(h, 0.002, (x, y, z) => 0.0014 * noise(x * 60, y * 60, z * 60) * ss(0.02, 0.06, y));
  const face = cut(opened(h, sp), gap(sp), 0.0018);
  const skin = skinPaint(L, sp, [
    { at: [0, -0.04, 0.17], r: 0.026, c: mixHex(L.skin, 0xc04a30, 0.55), k: 0.75 }, { at: [0.06, -0.028, 0.08], r: 0.022, c: mixHex(L.skin, 0xb05a30, 0.45), k: 0.5 },
    { at: [0.18, 0.02, -0.03], r: 0.055, c: mixHex(L.skin, 0xc85a40, 0.55), k: 0.6 }, { at: [0.047, 0.004, 0.09], r: 0.03, c: mixHex(shade(L.skin, 0.55), 0x5a3050, 0.35), k: 0.55 },
  ], { lips: mixHex(L.skin, 0x5a2a20, 0.55), lipK: 0.6, rough: 0.5, grain: [0, 0.00022, 0.0006, 0], uv: 15, mot: 0.15, soft: 0.8, extra: (x, y, z, _a, _b, _c, c) => blend(c, rgb(shade(L.skin, 0.6)), 0.6 * ss(0.12, 0.45, noise(x * 45, y * 45, z * 45)) * ss(0.02, 0.07, y)) });
  f.part(face, skin, { ...FINE, dx: (v) => (Math.abs(v) < 0.075 ? 1 : 0.95), dz: (v) => (v > 0.045 ? 1 : 1.05) }, faceSkin(sp, { ears: 0.1 }));
  f.part(un(teeth(sp, true, 11, 0.0105, { sharp: true, w: 0.88, back: 0.011 })), { ...TOOTH, col: 0xe0d090 }, { cell: 0.003 }, rigid(HB.head), false);
  f.part(un(teeth(sp, false, 10, 0.0095, { sharp: true, w: 0.8, back: 0.013 })), { ...TOOTH, col: 0xd8c888 }, { cell: 0.003 }, rigid(HB.jaw), false);
  addEyes(f, sp, L, skin, { big: 0.6, lash: shade(L.skin, 0.28), shadow: mixHex(shade(L.skin, 0.6), 0x5a3050, 0.4) });
  if (L.hat !== 'mask' && !L.face) brows(f, sp, 0x2c2a1a, [[0.014, 0.044, 0.1085], [0.036, 0.061, 0.1025], [0.06, 0.0655, 0.0835], [0.081, 0.058, 0.057]], 0.0052);
  if (fit !== 'hood') f.part(torus([0.146, -0.0135, -0.012], 0.0105, 0.0022, [Math.PI / 2, 0.2, 0]), { col: 0xd0a040, metal: 0.9, rough: 0.28 }, { cell: 0.0022 }, rigid(f.hang({ at: [0.146, -0.0035, -0.012], to: [0.146, -0.0235, -0.012], on: HB.earL, sag: 1, hz: 2.6, drag: 0.07, max: 1.2 })), false); // a gold hoop
  if (fit === 'none') { // three stubborn wisps of hair
    const l: Sd[] = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, s = Math.sin(a) * 0.012, c = Math.cos(a) * 0.012, q = rnd(i, 6); l.push(tube([[s, 0.115, -0.02 + c], [s * 1.6, 0.15, -0.026 + c * 1.4], [s * 2.6 + 0.012 * (q - 0.5), 0.172 + 0.012 * q, -0.044 + c * 1.5], [s * 3.4 + 0.03 * (q - 0.5), 0.165 + 0.02 * q, -0.07 + c * 1.6]], [0.007, 0.0062, 0.0046, 0.0009], { n: 8 })); }
    const w = f.hang({ at: [0, 0.125, -0.022], to: [0, 0.17, -0.055], on: HB.head, sag: 0.04, hz: 3.4, drag: 0.11, max: 0.5 }); f.part(su(0.005, ...l), hairPaint(0x3a3420), { cell: 0.0044 }, hung(rigid(HB.head), [w, (_x, y) => ss(0.122, 0.165, y)]));
  }
  return { spec: sp, skull: h, hair: null };
}

function lizard(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.lizardfolk, e = sp.eye, ly = sp.mouth.y;
  const skull = ell([0, 0.026, -0.034], [0.086, 0.078, 0.1]);
  let h = su(0.034, skull, ell([0, 0.004, 0.056], [0.058, 0.045, 0.088], [0.16, 0, 0]), ell([0, -0.014, 0.14], [0.045, 0.031, 0.05], [0.12, 0, 0])); // the long upper muzzle
  h = su(0.026, h, tube([[0, -0.056, -0.02], [0, -0.066, 0.06], [0, -0.064, 0.13], [0, -0.0585, 0.158]], [0.047, 0.036, 0.0265, 0.0185]), mir(ell([0.064, -0.036, 0.008], [0.026, 0.034, 0.04]))); // lower jaw and its muscle
  h = su(0.013, h, mir(tube([[0.022, 0.028, 0.142], [0.04, 0.05, 0.095], [0.064, 0.0755, 0.052], [0.078, 0.073, 0.006], [0.07, 0.06, -0.035]], [0.0055, 0.0082, 0.0125, 0.0118, 0.006]))); // the ridge over the eyes
  h = cut(h, mir(ell([e.x + 0.02, e.y, e.z + 0.02], [0.03, 0.0265, 0.031], [0, 0.72, 0])), 0.013);
  h = su(0.011, h, mir(ell([e.x, e.y, e.z], [e.r * 1.2, e.r * 1.2, e.r * 1.2]))); h = cut(h, eyeHole(sp, 1.05, 0.9), 0.0035);
  h = su(0.008, h, mir(ell([0.0195, 0.0085, 0.1735], [0.0115, 0.0098, 0.0125], [0.2, 0.4, 0.2])));
  h = cut(h, mir(ell([0.0235, 0.011, 0.1815], [0.0062, 0.0045, 0.0075], [0.2, 0.5, 0.4])), 0.004);
  const lipLine = (k: number, r: number): Sd => mir(tube([[0, ly + k, 0.1865], [0.026, ly + k + 0.001, 0.1735], [0.045, ly + k + 0.004, 0.125], [0.058, ly + k + 0.01, 0.075], [0.069, ly + k + 0.021, 0.035]], [r, r, r, r * 0.85, r * 0.4], { n: 14 }));
  h = su(0.006, h, lipLine(0.0045, 0.0062), lipLine(-0.0055, 0.0062));
  h = cut(h, lipLine(0, 0.0016), 0.0032);
  h = su(0.036, h, tube([[0, -0.02, -0.05], [0, -0.12, -0.044], [0, -0.235, -0.034]], [0.064, 0.058, 0.063]), ell([0, -0.105, 0.012], [0.028, 0.05, 0.036])); // neck and dewlap
  // plates: large scales on top, thorns along the jaw
  h = push(h, 0.004, (x, y, z) => { const u = Math.atan2(x, y + 0.02) * 0.085, r = 88, a = z * r, b = u * r + (Math.floor(a) & 1) * 0.5, p = 1 - Math.hypot((a - Math.floor(a) - 0.5) * 1.5, (b - Math.floor(b) - 0.5) * 1.6); return 0.0036 * ss(0, 0.6, p) * ss(-0.005, 0.03, y) * ss(0.02, 0.07, Math.hypot(Math.abs(x) - e.x, y - e.y, z - e.z) * 1.4); });
  const th: Sd[] = []; for (let i = 0; i < 6; i++) { const t = i / 5, z = mix(0.045, -0.055, t); th.push(cap([0.072 + 0.01 * Math.sin(t * 3), -0.052 + 0.014 * t, z], [0.098 + 0.012 * Math.sin(t * 3), -0.066 + 0.02 * t, z - 0.018], 0.0085, 0.0008)); }
  h = su(0.006, h, mir(un(...th)));
  const g = gap({ ...sp, mouth: { ...sp.mouth, z: 0.186 } }, 0.075), face = cut(opened(h, sp), g, 0.0018);
  const belly = rgb(mixHex(L.skin, 0xf0e2b0, 0.68)), back = rgb(shade(L.skin, 0.52)), stripe = rgb(mixHex(L.skin, L.trimColor, 0.45));
  const base = skinPaint(L, { ...sp, mouth: { ...sp.mouth, z: 0.186 } }, [{ at: [0.066, 0.044, 0.06], r: 0.034, c: shade(L.skin, 0.5), k: 0.55 }], { lips: shade(L.skin, 0.6), lipK: 0.4, rough: 0.42, soft: 0.35, grain: [0, 0, 0.0004, 0.0026], uv: 6.5, mot: 0.12, worn: 0.35, extra: (x, y, z, _a, ny, _c, c) => {
    blend(c, belly, 0.85 * Math.max(ss(-0.045, -0.07, y) * ss(0.35, -0.3, ny), ss(-0.08, -0.12, y) * ss(-0.03, 0.02, z)));
    blend(c, back, 0.65 * ss(0.03, 0.085, y + 0.02 * noise(x * 30, y * 30, z * 30))); blend(c, stripe, 0.7 * ss(0.15, 0.4, Math.sin(z * 95 + 3 * noise(x * 20, y * 20, z * 20))) * ss(0.02, 0.05, y) * ss(0.13, 0.08, z));
  } });
  f.part(face, base, { cell: 0.0044, dx: (v) => (Math.abs(v) < 0.08 ? 1 : 1.6), dy: (v) => (v < -0.12 ? 1.9 : 1), dz: (v) => (v > 0.0 ? 1 : 1.5) }, faceSkin(sp));
  const tl = (k: number, d: number, s: number) => { const l: Sd[] = []; for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, x = mix(0.012, 0.05, t ** 0.7), z = mix(0.178, 0.09, t ** 1.4), y = ly + k + 0.004 * t; l.push(cap([x, y, z], [x + 0.001, y + d * (0.008 + 0.005 * rnd(i, s)), z + 0.001], 0.0027, 0.0006)); } return mir(un(...l)); };
  f.part(tl(0.001, -1, 1), TOOTH, { cell: 0.0029 }, rigid(HB.head), false);
  addEyes(f, sp, L, base, { slit: true, big: 0.95, lash: shade(L.skin, 0.25), shadow: shade(L.skin, 0.55) });
  // a frill of spines with webbing between them, in the trim colour
  if (fit === 'none') {
    const sp2: Sd[] = [], tips: V[] = [];
    for (let i = 0; i < 7; i++) { const t = i / 6, a = mix(0.55, -1.95, t), b: V = [0, 0.026 + Math.cos(a) * 0.07, -0.034 + Math.sin(a) * 0.092], l = 0.07 * Math.sin(Math.PI * (0.22 + 0.68 * t)) + 0.012, tp: V = [0, b[1] + Math.cos(a - 0.45) * l, b[2] + Math.sin(a - 0.45) * l]; tips.push(b, tp); sp2.push(tube([b, [0, (b[1] + tp[1]) / 2 + 0.003, (b[2] + tp[2]) / 2], tp], [0.0072, 0.0046, 0.0009], { n: 6 })); }
    const web: Sd[] = []; for (let i = 0; i < 6; i++) { const a = tips[i * 2]!, b = tips[i * 2 + 1]!, c = tips[i * 2 + 2]!, d = tips[i * 2 + 3]!; for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9, s = 1 - 0.4 * Math.sin(u * Math.PI); web.push(cap([0, mix(a[1], c[1], u), mix(a[2], c[2], u)], [0, mix(a[1], c[1], u) + (mix(b[1], d[1], u) - mix(a[1], c[1], u)) * s, mix(a[2], c[2], u) + (mix(b[2], d[2], u) - mix(a[2], c[2], u)) * s], 0.0046, 0.0036)); } }
    f.part(su(0.003, ...sp2, su(0.008, ...web)), { col: L.trimColor, rough: 0.5, soft: 0.7, mot: 0.2, tint: (_x, y, z, _a, _b, _c, c) => { const d = Math.hypot(y - 0.026, (z + 0.034) * 0.8); blend(c, rgb(shade(L.skin, 0.55)), 0.8 * ss(0.095, 0.07, d)); } }, { cell: 0.0042, dx: () => 0.7 }, rigid(HB.head));
  }
  return { spec: sp, skull: h, hair: null };
}

/** A scarf round the neck leaves no room for a mushroom's ring. */
export const scarfed = (L: { species: string; outfit: string; hat: string }): boolean => L.species === 'mushroom' && L.outfit === 'rags' && L.hat !== 'hood';
function mushroom(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  const sp = SPEC.mushroom, e = sp.eye, ly = sp.mouth.y;
  const stem = tube([[0, 0.09, -0.008], [0, 0.03, -0.004], [0, -0.05, 0.004], [0, -0.115, 0], [0, -0.235, -0.02]], [0.082, 0.09, 0.103, 0.09, 0.062], { n: 14 });
  let h = su(0.03, stem, mir(ell([0.052, -0.046, 0.066], [0.034, 0.029, 0.031])), ell([0, -0.088, 0.078], [0.036, 0.022, 0.02])); // plump cheeks
  h = push(h, 0.003, (x, y, z) => 0.0016 * Math.sin(Math.atan2(x, z) * 26 + 2 * noise(x * 20, y * 9, z * 20)) * (ss(0.075, 0.02, z) + ss(-0.1, -0.14, y)) * 0.8); // fibres running up the stem
  h = su(0.016, h, mir(tube([[0.014, 0.018, 0.093], [0.044, 0.026, 0.089], [0.074, 0.012, 0.066]], [0.0065, 0.0085, 0.006])));
  h = cut(h, mir(ell([e.x, e.y, e.z + 0.03], [0.029, 0.023, 0.017], [0, 0.2, 0])), 0.013);
  h = su(0.012, h, mir(ell([e.x, e.y, e.z], [e.r * 1.2, e.r * 1.16, e.r * 1.06]))); h = cut(h, eyeHole(sp), 0.0035);
  if (!L.face) h = su(0.012, h, ell([0, -0.039, 0.118], [0.0165, 0.0142, 0.0165])); // a button nose
  h = su(0.0045, h, mir(tube([[0, ly + 0.0042, 0.112], [0.012, ly + 0.005, 0.109], [0.026, ly + 0.003, 0.099]], [0.0046, 0.0046, 0.0018])), tube([[-0.022, ly - 0.003, 0.1005], [0, ly - 0.0075, 0.1105], [0.022, ly - 0.003, 0.1005]], [0.002, 0.0064, 0.002]));
  const face = cut(opened(h, sp), gap(sp, 0.026), 0.002);
  const skin = skinPaint(L, sp, [{ at: [0.056, -0.044, 0.09], r: 0.026, c: mixHex(L.skin, 0xe05a48, 0.5), k: 0.65 }, { at: [0, -0.039, 0.134], r: 0.016, c: mixHex(L.skin, 0xe05a48, 0.5), k: 0.55 }, { at: [0.044, -0.006, 0.098], r: 0.024, c: shade(L.skin, 0.66), k: 0.35 }],
    { lips: mixHex(L.skin, 0x9a4038, 0.45), rough: 0.62, soft: 1, extra: (_x, y, _z, _a, _b, _c, c) => { blend(c, rgb(shade(L.skin, 0.62)), 0.5 * ss(-0.1, -0.2, y)); blend(c, rgb(shade(L.skin, 0.55)), 0.55 * ss(0.03, 0.085, y)); } });
  f.part(face, skin, { ...FINE, dy: (v) => (v < -0.12 ? 1.9 : v < 0.04 ? 1 : 1.8) }, faceSkin(sp));
  addEyes(f, sp, L, skin, { big: 0.7, lash: 0x2a1a12, shadow: shade(L.skin, 0.68) });
  // the ring round the neck: a frilled skirt (tucked away under a scarf)
  if (!scarfed(L)) f.part(fn((x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z), w = 0.006 * Math.sin(a * 9) + 0.004 * Math.sin(a * 4 + 1), R = ss(-0.118, -0.156, y + w * 0.7), rr = mix(0.088, 0.128, R) + 0.0035 * Math.sin(a * 18) * R; return Math.max(Math.abs(r - rr) - 0.01, y - -0.116, -0.158 + w - y) * 0.7; }, [-0.14, -0.172, -0.14, 0.14, -0.108, 0.14]), { col: mixHex(L.skin, 0xfff4e0, 0.35), rough: 0.7, soft: 0.8 }, { cell: 0.005, shell: 0.009 }, rigid(HB.head));
  // the cap: a domed shell with rolled lip and gills underneath
  const cap0: Fnn = (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z + 0.006), wob = 0.006 * Math.sin(a * 3 + 1) + 0.004 * Math.sin(a * 5); const R = 0.212 + wob, H = 0.142; const yy = y - 0.052 - wob * 0.6; const q = Math.hypot(r / R, Math.max(0, yy) / H); return yy >= 0 ? (q - 1) * 0.12 : Math.max((r / R - 1) * R, -yy) ; };
  const dome = fn((x, y, z) => { const d = cap0(x, y, z), r = Math.hypot(x, z + 0.006); const under = 0.052 + 0.034 * (1 - (r / 0.212) ** 2) - y; return Math.max(d, under * 0.9) - 0.0095; }, [-0.24, 0.028, -0.24, 0.24, 0.212, 0.24]);
  const spots: Sd[] = []; for (let i = 0; i < 15; i++) { const a = i * 2.39996, el = mix(1.38, 0.24, ((i + 0.6) / 15) ** 0.8), r = 0.01 + 0.0125 * rnd(i, 8), cx = Math.sin(a) * Math.cos(el) * 0.217, cz = Math.cos(a) * Math.cos(el) * 0.217 - 0.006, cy = 0.055 + Math.sin(el) * 0.149; spots.push(push(ell([cx, cy, cz], [r * 1.15, r * 0.62, r * 1.15], [Math.cos(a) * (1.35 - el) * 0.9, 0, -Math.sin(a) * (1.35 - el) * 0.9]), 0.003, (x, y, z) => 0.0022 * noise(x * 130, y * 130, z * 130))); }
  f.part(dome, { col: 0xb03424, rough: 0.34, soft: 0.45, mot: 0.1, grain: [0, 0, 0.0008, 0], tint: (x, y, z, _a, ny, _c, c) => { const r = Math.hypot(x, z); blend(c, rgb(0x6a1410), 0.55 * ss(0.12, 0.215, r) * ss(-0.1, 0.4, ny)); blend(c, rgb(0xd86038), 0.4 * ss(0.12, 0, r)); blend(c, rgb(0xe0c096), ss(0.053, 0.046, y + 0.002 * noise(x * 50, 0, z * 50))); } }, { cell: 0.0092 }, rigid(HB.head));
  const gill = fn((x, y, z) => { const a = Math.atan2(x, z + 0.006), r = Math.hypot(x, z + 0.006), n = 52, w = Math.abs(((a / TAU) * n + 400) % 1 - 0.5) / n * TAU * r; return Math.max(w - 0.0022, 0.042 + 0.034 * (1 - (r / 0.2) ** 2) - y, y - 0.075 - 0.03 * (1 - (r / 0.2) ** 2), r - 0.198, 0.082 - r) * 0.75; }, [-0.2, 0.038, -0.206, 0.2, 0.11, 0.194]);
  f.part(gill, { col: 0xe8cfa8, rough: 0.8, soft: 0.6 }, { cell: 0.0062, dy: () => 1.6 }, rigid(HB.head), false);
  f.part(un(...(fit === 'none' ? spots : spots.slice(5))), { col: 0xf2e6cc, rough: 0.75, soft: 0.5 }, { cell: 0.0052 }, rigid(HB.head));
  return { spec: sp, skull: su(0.01, h, dome), hair: null, face: h };
}
type Fnn = (x: number, y: number, z: number) => number;

export function buildHead(f: Figure, L: AvatarLook, fit: HatFit): HeadBuild {
  switch (L.species) {
    case 'elf': return elf(f, L, fit);
    case 'orc': return orc(f, L, fit);
    case 'goblin': return goblin(f, L, fit);
    case 'lizardfolk': return lizard(f, L, fit);
    case 'mushroom': return mushroom(f, L, fit);
    default: return human(f, L, fit);
  }
}
void both;
