// The seven hats, each fitted to the wearer's own skull (SPEC.band) and sculpted into the head mesh.
import type { AvatarLook } from '../core/types';
import { type Paint, type Skin, Figure, blend, hung, mixHex, rgb, rigid, scale, shade } from './figure';
import { type HatFit, type HeadBuild, type HeadSpec, HB, SPEC } from './heads';
import { type M, type Sd, type V, TAU, both, cap, clamp, cut, ell, fn, gauss, grow, half, mir, mirRaw, mix, mmul, noise, push, put, rbox, rnd, rotM, sph, ss, su, torus, tube, un, type Line, around, crease, edgeLines, ribbon as lay, snap, strap, stretches,
} from './sculpt';

export const fitOf = (h: AvatarLook['hat']): HatFit => (h === 'none' || h === 'mask' ? 'none' : h === 'hood' ? 'hood' : 'band');
const HEAD = rigid(HB.head), gold = 0xd9a93f;
const cloth = (c: number, o: Partial<Paint> = {}): Paint => { const deep = rgb(shade(c, 0.5)), lit = rgb(mixHex(c, 0xffe8c8, 0.16)); return { col: c, rough: 0.88, fuzz: 0.6, grain: [0.0005, 0, 0.0005, 0], uv: 13, mot: 0.14, worn: 0.25, ao: 1.1, ...o, tint: (x, y, z, nx, ny, nz, k) => { blend(k, deep, 0.35 * ss(0.1, -0.9, ny)); blend(k, lit, 0.45 * ss(0.3, 1, ny)); o.tint?.(x, y, z, nx, ny, nz, k); } }; };
const metal = (c: number, o: Partial<Paint> = {}): Paint => ({ col: c, rough: 0.36, metal: 0.78, grain: [0, 0, 0.0004, 0], uv: 7, mot: 0.1, worn: 0.8, ao: 1.15, ...o });
const leather = (c: number, o: Partial<Paint> = {}): Paint => ({ col: c, rough: 0.55, grain: [0, 0.0009, 0.0004, 0], uv: 14, mot: 0.18, worn: 0.6, ao: 1.1, ...o });
const ribbon = (c: number): Paint => { const r = (c >> 16) & 255, b = c & 255, g = r > 150 && r - b > 60; return { col: c, rough: 0.45, metal: g ? 0.5 : 0.05, grain: [0.0006, 0, 0, 0], uv: 20, worn: 0.35 }; };

/** Shapes are made round the hat band (y up from it, the ellipse rx × rz), then set on the head. */
class Fit {
  readonly p: V; readonly m: M; readonly rx: number; readonly rz: number; readonly top: number;
  constructor(readonly sp: HeadSpec, skull: Sd) {
    const b = sp.band; let by = b.y; if (sp === SPEC.mushroom) { by = 0.3; while (by > b.y && skull.f(b.rx * 1.03, by, b.z) > 0.001) by -= 0.0015; } // a mushroom wears its hat on its cap
    this.p = [0, by, b.z]; this.m = rotM(b.tilt, 0, 0); this.rx = b.rx; this.rz = b.rz;
    let y = 0.36; while (y > 0.02 && skull.f(0, y, b.z) > 0.001) y -= 0.002; this.top = Math.max(0.012, y - by);
  }
  on(s: Sd): Sd { return put(s, this.p, this.m); }
  /** A round hat body: at height y its edge is `s(y)` times the band, its middle moved by `c(y)`. */
  crown(h: number, s: (y: number) => number, c: (y: number) => [number, number] = () => [0, 0]): Sd {
    const { rx, rz } = this, m = Math.min(rx, rz);
    return fn((x, y, z) => { const t = clamp(y, 0, h), [cx, cz] = c(t), k = s(t); return Math.max((Math.hypot((x - cx) / rx, (z - cz) / rz) - k) * m * 0.86, y - h, -0.012 - y); }, [-rx * 1.5, -0.014, -rz * 1.9, rx * 1.5, h, rz * 1.5]);
  }
  /** A brim from the band out to `out` times its size; `y` shapes it. */
  brim(out: number, y: (u: number, g: number) => number, t = 0.0046, edge: (g: number) => number = () => 0): Sd {
    const { rx, rz } = this, m = Math.min(rx, rz);
    return fn((x, Y, z) => { const r = Math.hypot(x / rx, z / rz), g = Math.atan2(x, z), o = out + edge(g), u = clamp((r - 1) / (o - 1), 0, 1); return (Math.hypot(Math.max(0, (r - o) * m), Math.abs(Y - y(u, g))) - t) * 0.82; }, [-rx * (out + 0.12), -0.07, -rz * (out + 0.12), rx * (out + 0.12), 0.07, rz * (out + 0.12)]);
  }
  /** A ring the size of the band (times k) at height y. */
  ring(y: number, k: number, r: number): Sd { const { rx, rz } = this, m = Math.min(rx, rz); return fn((x, Y, z) => Math.hypot((Math.hypot(x / rx, z / rz) - k) * m, Y - y) - r, [-rx * k - r, y - r, -rz * k - r, rx * k + r, y + r, rz * k + r]); }
  /** A point of the hat's own space on the head, and back again. */
  out(p: V): V { const m = this.m; return [m[0]! * p[0] + m[1]! * p[1] + m[2]! * p[2] + this.p[0], m[3]! * p[0] + m[4]! * p[1] + m[5]! * p[2] + this.p[1], m[6]! * p[0] + m[7]! * p[1] + m[8]! * p[2] + this.p[2]]; }
  in(x: number, y: number, z: number): V { const m = this.m, a = x - this.p[0], b = y - this.p[1], c = z - this.p[2]; return [m[0]! * a + m[3]! * b + m[6]! * c, m[1]! * a + m[4]! * b + m[7]! * c, m[2]! * a + m[5]! * b + m[8]! * c]; }
  /** A line round the hat, in head space. */
  round(p: (g: number) => V, n = 96): Line { return { closed: true, p: Array.from({ length: n }, (_, i) => this.out(p(i / n * TAU))) }; }
  /** A brim gives a little: four springs round the band, each carrying its own side. */
  flop(f: Figure, out: number, hz: number, max: number): Skin {
    const b = [0, 1, 2, 3].map((i) => f.hang({ at: this.out(this.at(i * TAU / 4, 1.02, 0)), to: this.out(this.at(i * TAU / 4, out, -0.012)), on: HB.head, sag: 0.05, hz: hz * (1 + 0.06 * i), drag: 0.14, max }));
    return hung(HEAD, ...b.map((id, i): [number, (x: number, y: number, z: number) => number] => [id, (x, y, z) => { const q = this.in(x, y, z), r = Math.hypot(q[0] / this.rx, q[2] / this.rz), c = Math.max(0, Math.cos(Math.atan2(q[0], q[2]) - i * TAU / 4)); return q[1] > 0.05 ? 0 : 0.95 * clamp((r - 1.08) / (out - 1.08), 0, 1) ** 1.3 * c * c; }]));
  }
  at(g: number, k: number, y: number): V { return [Math.sin(g) * this.rx * k, y, Math.cos(g) * this.rz * k]; }
}
const star = (u: number, v: number, r: number, n = 5): number => { const a = Math.atan2(u, v), q = Math.abs((((a / TAU) * n + 100.5) % 1) - 0.5) * 2; return Math.hypot(u, v) - r * mix(0.42, 1, q ** 1.5); };

function wizard(f: Figure, L: AvatarLook, F: Fit): void {
  const { rx, rz } = F, C = shade(L.outfitColor, 0.75), H = Math.max(0.15, F.top + 0.075);
  const lean = (y: number): [number, number] => { const t = y / H; return [0.012 * Math.sin(t * 3.2), -0.05 * t * t]; };
  const cone = F.crown(H, (y) => { const t = y / H; return mix(1.05, 0.33, t ** 0.92) + 0.03 * Math.sin(t * 11) * t; }, lean), e = lean(H);
  const tip = tube([[e[0], H - 0.03, e[1] + 0.01], [e[0] + 0.004, H + 0.045, e[1] - 0.026], [e[0] + 0.026, H + 0.082, e[1] - 0.075], [e[0] + 0.048, H + 0.066, e[1] - 0.12], [e[0] + 0.055, H + 0.036, e[1] - 0.138]], [rx * 0.35, rx * 0.25, rx * 0.17, rx * 0.1, 0.005], { n: 22 });
  const rumple = (x: number, y: number, z: number): number => { const g = Math.atan2(x, z); return ss(0.035, 0.075, y) * (0.0055 * Math.sin(y * 78 + 1.9 * around(g, 1.3, y * 9, 2) + 0.8 * Math.cos(g + 2.6)) + 0.0045 * crease(around(g, 1.8, y * 13, 5))); };
  const body = push(su(0.03, cone, tip), 0.014, rumple), wave = (u: number, g: number): number => -0.001 - 0.026 * u * u * (0.75 + 0.25 * Math.cos(2 * g)) + u * (0.013 * Math.sin(2 * g + 0.9) + 0.006 * Math.sin(5 * g + 2));
  const lip = (g: number): number => 0.05 * Math.sin(3 * g + 1), brim = F.brim(2.02, wave, 0.0058, lip), hat = su(0.016, body, brim), droop = F.flop(f, 2, 2.3, 0.13);
  // the tip bends over and bobs: two springs, one on the other
  const t1 = f.hang({ at: F.out([e[0], H - 0.02, e[1]]), to: F.out([e[0] + 0.02, H + 0.078, e[1] - 0.066]), on: HB.head, sag: 0.12, hz: 1.9, drag: 0.16, max: 0.4 }), t2 = f.hang({ at: F.out([e[0] + 0.02, H + 0.078, e[1] - 0.066]), to: F.out([e[0] + 0.055, H + 0.036, e[1] - 0.138]), on: t1, sag: 0.35, hz: 1.6, drag: 0.15, max: 0.9 });
  const skin = hung(droop, [t1, (x, y, z) => { const q = F.in(x, y, z); return ss(H - 0.055, H + 0.045, q[1]) * (1 - ss(e[1] - 0.045, e[1] - 0.09, q[2]) * ss(H, H + 0.02, q[1])); }], [t2, (x, y, z) => { const q = F.in(x, y, z); return ss(e[1] - 0.045, e[1] - 0.09, q[2]) * ss(H, H + 0.02, q[1]); }]);
  f.part(F.on(hat), cloth(C), { cell: 0.0064, shell: 0.0116 }, skin);
  const lipOn = F.on(brim), edge = F.round((g) => F.at(g, 2.02 + lip(g), wave(1, g)), 120), bandOn = F.on(cone);
  f.line(() => lay([edge], lipOn, 0.0082, 0.0082, 10, -0.35), cloth(L.trimColor, { fuzz: 0.2, rough: 0.5, worn: 0.2 }), skin);
  f.line(() => strap([F.round((g) => { const k = mix(1.05, 0.33, (0.021 / H) ** 0.92), c = lean(0.021); return [Math.sin(g) * rx * k + c[0], 0.021, Math.cos(g) * rz * k + c[1]]; })], bandOn, 0.0135, 0.0062, { wave: (_u, v) => 0.18 * ss(0.62, 0.8, Math.abs(v)) }), ribbon(L.trimColor), HEAD);
  // embroidered stars and a moon
  const sew: Sd[] = [], RR = (y: number): number => mix(1.05, 0.33, (y / H) ** 0.92) * rx; const marks: [number, number, number][] = [[-0.55, 0.075, 0.016], [0.95, 0.09, 0.012], [0.1, 0.118, 0.0125], [2.3, 0.08, 0.016], [-1.7, 0.095, 0.014], [-2.7, 0.12, 0.011], [1.6, 0.13, 0.009]];
  marks.forEach(([g0, y0, r], i) => { const R = RR(y0); sew.push(both(grow(body, 0.0034), fn((x, y, z) => { let g = Math.atan2(x - lean(y0)[0], z - lean(y0)[1]) - g0; if (g > Math.PI) g -= TAU; if (g < -Math.PI) g += TAU; const u = g * R, v = y - y0; return i === 0 ? Math.max(Math.hypot(u, v) - r, r * 0.86 - Math.hypot(u - r * 0.5, v - r * 0.2)) : star(u, v, r); }, [-0.2, y0 - r, -0.25, 0.2, y0 + r, 0.2]), 0.001)); });
  f.part(F.on(un(...sew)), ribbon(mixHex(L.trimColor, 0xfff0c0, 0.25)), { cell: 0.0034 }, skin, false);
  const bz = rz * 1.05 + 0.007; f.part(F.on(un(fn((x, y, z) => { const qx = Math.abs(x) - 0.0165, qy = Math.abs(y - 0.021) - 0.015, d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0); return Math.hypot(d, z - bz + 0.0) - 0.0032; }, [-0.022, 0, bz - 0.004, 0.022, 0.042, bz + 0.004]), cap([-0.016, 0.021, bz], [0.012, 0.021, bz + 0.003], 0.0022))), metal(gold), { cell: 0.0032 }, HEAD, false);
}

function hood(f: Figure, L: AvatarLook, F: Fit, H: HeadBuild): void {
  const C = L.outfitColor, sp = F.sp;
  if (L.species === 'mushroom') { // drawn over the cap like a shawl
    const limp: V[] = [[0, 0.15, -0.09], [0, 0.17, -0.19], [0, 0.135, -0.262], [0, 0.066, -0.286]], vol = su(0.05, ell([0, 0.052, -0.005], [0.24, 0.186, 0.24]), tube(limp, [0.1, 0.06, 0.034, 0.013], { n: 18 })), out = push(vol, 0.014, (x, y, z) => { const g = Math.atan2(x, z); return Math.max(-0.001, 0.0065 * Math.sin(g * 13 + 2 * around(g, 2, y * 6, 1)) * ss(0.2, 0.06, y) + 0.005 * crease(around(g, 2, y * 9, 4))); }), swing = f.hang({ at: limp[1]!, to: limp[3]!, on: HB.head, sag: 0.5, hz: 1.7, drag: 0.18, max: 0.7, wall: { on: HB.head, n: [0, 0, -1], give: 0.012 } }), sk = hung(HEAD, [swing, (_x, y, z) => ss(-0.215, -0.262, z) * ss(0.03, 0.06, y)]);
    const keep = fn((x, y, z) => { const g = Math.atan2(x, z); return (0.072 - 0.03 * ss(0.4, -0.9, Math.cos(g)) + 0.008 * Math.sin(g * 9) - y) * 0.9; }, [-0.3, 0, -0.32, 0.3, 0.3, 0.3]), shell = cut(both(out, keep, 0.006), grow(vol, -0.024), 0.004);
    f.part(shell, cloth(C), { cell: 0.0086, shell: 0.023 }, sk);
    const lip = (x: number, z: number): number => { const g = Math.atan2(x, z); return 0.072 - 0.03 * ss(0.4, -0.9, Math.cos(g)) + 0.008 * Math.sin(g * 9); };
    f.line(() => strap(edgeLines(out, (x, y, z) => lip(x, z) + 0.0095 - y, 0.012, 0.009, [-0.32, 0, -0.34, 0.32, 0.13, 0.32]), out, 0.0105, 0.0046, { wave: (_u, v) => 0.2 * ss(0.65, 0.82, Math.abs(v)) }), ribbon(L.trimColor), sk); return;
  }
  const k = L.species === 'lizardfolk' ? 1.06 : sp.band.rx / 0.106, d = sp.band.z + 0.01, open = (x: number, y: number): number => (Math.hypot(x / (0.089 * k), (y + 0.008) / (0.13 * k)) - 1) * 0.086;
  const limp: V[] = [[0, 0.085 * k, -0.075 + d], [0, 0.118 * k, -0.15 + d], [0, 0.088 * k, -0.206 + d], [0, 0.022 * k, -0.226 + d]];
  const vol = su(0.055, ell([0, 0.016, -0.026 + d], [0.143 * k, 0.171 * k, 0.159 * k]), tube(limp, [0.095 * k, 0.06 * k, 0.036 * k, 0.014], { n: 18 }), ell([0, -0.198, -0.024], [0.164, 0.102, 0.136]));
  const out = push(vol, 0.016, (x, y, z) => { const g = Math.atan2(x, z + 0.03); return Math.max(-0.0015, 0.0068 * Math.sin(y * 62 + 2.4 * Math.abs(g) + 1.5 * around(g, 2, y * 6, 2)) * ss(-0.06, -0.13, y) + 0.0062 * crease(around(g, 1.8, y * 7, 9)) + 0.004 * Math.sin(Math.hypot(x, y) * 120) * ss(0.02, 0.07, z) * ss(-0.12, 0, y)); });
  const face = fn((x, y, z) => Math.max(open(x, y), 0.0 - z), [-0.12 * k, -0.17, 0, 0.12 * k, 0.15, 0.4]), hemAt = (x: number, z: number): number => -0.216 - 0.046 * Math.exp(-((x / 0.058) ** 2)) * ss(-0.02, 0.06, z) + 0.0065 * Math.sin(Math.atan2(x, z) * 6), hem = fn((x, y, z) => (hemAt(x, z) - y) * 0.8, [-0.3, -0.3, -0.3, 0.3, 0.4, 0.3]);
  const shell = both(cut(cut(out, both(grow(vol, -0.0205), half([0, -0.135, 0], [0, -1, 0]), 0.01), 0.004), face, 0.009), hem, 0.006);
  const point = f.hang({ at: limp[1]!, to: limp[3]!, on: HB.head, sag: 0.5, hz: 1.7, drag: 0.18, max: 0.7, wall: { on: HB.head, n: [0, 0, -1], give: 0.01 } });
  const rest = (_x: number, y: number, _z: number, o: { i: number[]; w: number[] }): void => { const n = ss(-0.07, -0.15, y), l = ss(-0.13, -0.2, y); o.i = [HB.head, HB.neck, HB.low, 0]; o.w = [1 - n, n * (1 - l), n * l, 0]; }, drape = hung(rest as never, [point, (_x, y, z) => ss(-0.152 + d, -0.205 + d, z) * ss(-0.03, 0.0, y)]);
  f.part(shell, cloth(C, { tint: (x, y, z, _a, _b, _c, c) => { if (vol.f(x, y, z) < -0.006) scale(c, 0.5); } }), { cell: 0.0078, shell: 0.0195 }, drape);
  f.line(() => strap(edgeLines(out, (x, y) => 0.0105 - open(x, y), 0.0095, 0.008, [-0.15 * k, -0.2, 0.012, 0.15 * k, 0.17, 0.3]), out, 0.0086, 0.0046, { wave: (_u, v) => 0.2 * ss(0.65, 0.82, Math.abs(v)) }), ribbon(L.trimColor), drape);
  f.line(() => strap(edgeLines(out, (x, y, z) => hemAt(x, z) + 0.0095 - y, 0.0115, 0.009, [-0.21, -0.3, -0.21, 0.21, -0.15, 0.2]), out, 0.0084, 0.0042), ribbon(L.trimColor), drape); void H;
}

function horned(f: Figure, L: AvatarLook, F: Fit): void {
  const { rx, rz } = F, h = F.top + 0.018, steel = 0x8f9198;
  const dome = push(both(ell([0, -0.004, 0], [rx + 0.013, h, rz + 0.013]), half([0, -0.016, 0], [0, -1, 0]), 0.003), 0.008, (x, y, z) => 0.0055 * gauss(x, 0.0065) + 0.0035 * gauss(z, 0.0065) * ss(0.01, 0.03, y) + 0.0012 * noise(x * 70, y * 70, z * 70));
  f.part(F.on(dome), metal(steel), { cell: 0.0062 }, HEAD);
  const band = both(grow(dome, 0.0055), fn((_x, y) => Math.abs(y + 0.003) - 0.0135, [-1, -0.03, -1, 1, 0.02, 1]), 0.003);
  f.part(F.on(band), metal(mixHex(L.trimColor, gold, 0.35), { rough: 0.36 }), { cell: 0.0056 }, HEAD);
  const rv: Sd[] = []; for (let i = 0; i < 14; i++) { const p = F.at((i + 0.5) / 14 * TAU, 1, 0); const q = Math.hypot(p[0], p[2]); rv.push(sph([p[0] * (1 + 0.0195 / q), -0.003, p[2] * (1 + 0.0195 / q)], 0.0048)); } f.part(F.on(un(...rv)), metal(steel), { cell: 0.0038 }, HEAD, false);
  if (L.species !== 'lizardfolk' && L.species !== 'mushroom') { const zz = rz + (L.species === 'goblin' ? 0.03 : 0.022); f.part(F.on(su(0.004, rbox([0, -0.03, zz - 0.004], [0.0105, 0.034, 0.0036], 0.003, [0.1, 0, 0]), ell([0, -0.058, zz - 0.007], [0.0135, 0.012, 0.0042]))), metal(steel), { cell: 0.0045 }, HEAD); }
  const horn = tube([[rx - 0.004, 0.028, -0.006], [rx + 0.045, 0.03, -0.004], [rx + 0.088, 0.062, 0.006], [rx + 0.1, 0.118, 0.022], [rx + 0.09, 0.158, 0.034]], [0.029, 0.0285, 0.0225, 0.0125, 0.0018], { n: 24 });
  f.part(F.on(mir(push(horn, 0.004, (x, y) => 0.0018 * Math.sin((x * 0.9 + y * 1.5) * 330) * ss(rx + 0.095, rx + 0.06, x - y * 0.1)))), { col: 0xe4d3ac, rough: 0.42, soft: 0.25, mot: 0.15, worn: 0.2, grain: [0, 0, 0.0004, 0], uv: [30, 6, 30, 6], tint: (x, y, _z, _a, _b, _c, c) => { const t = ss(rx + 0.0, rx + 0.02, Math.abs(x)); blend(c, rgb(0x4a3420), 0.75 * (1 - t)); blend(c, rgb(0x2e2016), 0.8 * ss(0.16, 0.22, y)); } }, { cell: 0.0056 }, HEAD);
  f.part(F.on(mir(su(0.003, put(torus([0, 0, 0], 0.0285, 0.0062), [rx + 0.014, 0.028, -0.006], rotM(0, 0, Math.PI / 2 - 0.05)), put(torus([0, 0, 0], 0.0295, 0.0045), [rx + 0.026, 0.0285, -0.006], rotM(0, 0, Math.PI / 2 - 0.05))))), metal(mixHex(L.trimColor, gold, 0.35)), { cell: 0.0046 }, HEAD, false);
}

function crown(f: Figure, L: AvatarLook, F: Fit, H: HeadBuild): void {
  const { rx, rz } = F, m = Math.min(rx, rz), n = 8, K = 1.05, tri = (g: number): number => 1 - Math.abs(((((g / TAU) * n) % 1) + 1.5) % 1 - 0.5) * 2;
  const wall = fn((x, y, z) => { const g = Math.atan2(x, z), t = 0.02 + 0.036 * tri(g) ** 1.6, flare = K + 0.14 * clamp(y, 0, 0.06) / 0.06; return Math.max((Math.abs(Math.hypot(x / rx, z / rz) - flare) * m - 0.0042) * 0.9, (y - t) * 0.62, -0.012 - y); }, [-rx * 1.3, -0.014, -rz * 1.3, rx * 1.3, 0.062, rz * 1.3]);
  const G = metal(gold, { rough: 0.24, worn: 0.55 }), knobs: Sd[] = [], gems: Sd[] = [], beads: Sd[] = [], set: Sd[] = [];
  for (let i = 0; i < n; i++) { const g = i / n * TAU; const p = F.at(g, K + 0.135, 0.062); knobs.push(sph(p, 0.0078), ell(F.at(g, K + 0.12, 0.052), [0.005, 0.006, 0.005])); const q = F.at(g + TAU / n / 2, K + 0.05, 0.006), r = i % 2 ? 0.0068 : 0.0092, w = F.at(g, K + 0.052, 0.006); (i % 2 ? gems : beads).push(sph(w, r)); set.push(put(torus([0, 0, 0], r * 1.05, 0.0022, [Math.PI / 2, 0, 0]), F.at(g, K + 0.045, 0.006), rotM(0, g, 0))); set.push(sph(q, 0.0036)); }
  f.part(F.on(un(wall, F.ring(-0.011, K, 0.0062), F.ring(0.0195, K + 0.045, 0.0034))), G, { cell: 0.0044, shell: 0.0084 }, HEAD); f.part(F.on(un(...knobs, ...set)), G, { cell: 0.0036 }, HEAD, false);
  f.part(F.on(un(...beads)), { col: mixHex(L.trimColor, 0xd01030, L.trimColor === 0xc9a227 ? 1 : 0.35), rough: 0.06, emi: 0.35, soft: 0.8 }, { cell: 0.0034 }, HEAD, false); f.part(F.on(un(...gems)), { col: 0x2060d0, rough: 0.06, emi: 0.35, soft: 0.8 }, { cell: 0.0034 }, HEAD, false);
  const under = both(grow(H.hair ? su(0.012, H.skull, both(H.hair, F.on(fn((x, y, z) => Math.max(0.002 - y, (Math.hypot(x / rx, z / rz) - 1.02) * rx), [-1, 0, -1, 1, 1, 1])), 0.003)) : H.skull, 0.0065), F.on(fn((x, y, z) => Math.max(-0.006 - y, (Math.hypot(x / rx, z / rz) - 1.03) * rx * 0.9), [-rx * 1.1, -0.02, -rz * 1.1, rx * 1.1, 0.25, rz * 1.1])), 0.003);
  f.part(su(0.014, under, F.on(push(both(ell([0, -0.012, 0], [rx * 1.0, Math.max(0.05, F.top + 0.022), rz * 1.0]), half([0, -0.01, 0], [0, -1, 0])), 0.006, (x, _y, z) => 0.0045 * Math.cos(Math.atan2(x, z) * 8) * ss(0.02, 0.08, Math.hypot(x, z))))), cloth(0x6a1426, { fuzz: 1, grain: [0, 0, 0.0004, 0] }), { cell: 0.0072 }, HEAD);
}

function plague(f: Figure, L: AvatarLook, F: Fit, H: HeadBuild): void {
  const { rx, rz, sp } = F, felt = 0x35302c, e = sp.eye, M = sp.mouth;
  const body = push(F.crown(F.top + 0.05, (y) => 1.06 - 0.9 * y ** 1.2 + 0.05 * ss(F.top + 0.02, F.top + 0.05, y) * -1), 0.006, (x, y, z) => 0.003 * crease(around(Math.atan2(x, z), 2, y * 14, 3)) - 0.006 * gauss(Math.hypot(x, z) - 0.03, 0.02) * ss(F.top + 0.02, F.top + 0.05, y));
  const curl = (u: number, g: number): number => 0.002 - 0.012 * u * u * Math.cos(2 * g) - 0.01 * u * u, brim = F.brim(1.9, curl, 0.0056), skin = F.flop(f, 1.9, 3, 0.09);
  f.part(F.on(su(0.01, body, brim)), cloth(felt), { cell: 0.0068, shell: 0.0112 }, skin); const lipOn = F.on(brim), bodyOn = F.on(body);
  f.line(() => lay([F.round((g) => F.at(g, 1.9, curl(1, g)), 110)], lipOn, 0.0072, 0.0072, 10, -0.35), cloth(shade(felt, 1.25), { fuzz: 0.2 }), skin);
  f.line(() => strap([F.round((g) => F.at(g, 1.06 - 0.9 * 0.02 ** 1.2, 0.02))], bodyOn, 0.0132, 0.0056, { wave: (_u, v) => 0.18 * ss(0.62, 0.8, Math.abs(v)) }), ribbon(L.trimColor), HEAD);
  // the mask: hide over the face, drawn out into a long beak
  const z0 = M.z - 0.012, tipZ = z0 + 0.165, hide = su(0.028, grow(H.skull, 0.0075), ell([0, -0.012, 0.028], [0.074, 0.075, 0.09])), side = (y: number, z: number): number => (Math.hypot(Math.max(0, e.z + 0.02 - z) / (L.species === 'lizardfolk' ? 0.034 : 0.052), (y + 0.022) / 0.088) - 1) * 0.055, region = fn((_x, y, z) => Math.max(side(y, z), L.species === 'mushroom' ? y - 0.03 : -1), [-0.13, -0.13, e.z - 0.05, 0.13, 0.08, 0.4]);
  const wd = L.species === 'orc' ? 1.46 : 1, beak = tube([[0, -0.022, z0 - 0.05], [0, -0.024, z0 + 0.02], [0, -0.034, z0 + 0.075], [0, -0.055, z0 + 0.13], [0, -0.082, tipZ]], [0.052 * wd, 0.045 * wd, 0.032 * (1 + (wd - 1) * 0.6), 0.017, 0.0035], { n: 24 });
  const whole = su(0.024, both(hide, region, 0.006), beak), mask = push(both(whole, region, 0.004), 0.004, (x, y, z) => -0.0022 * gauss(x, 0.0022) * ss(z0, z0 + 0.03, z) + 0.0016 * noise(x * 60, y * 60, z * 30)), port = mir(cap([e.x * 1.02, e.y, e.z - 0.02], [e.x * 1.16, e.y, e.z + 0.1], e.r * 1.0));
  f.part(cut(mask, port, 0.004), leather(0x7d5a3c), { cell: 0.0054 }, HEAD);
  f.line(() => lay(edgeLines(whole, (_x, y, z) => side(y, z) + 0.0016, 0.0075, 0.007, [-0.13, -0.13, e.z - 0.045, 0.13, L.species === 'mushroom' ? 0.03 : 0.08, 0.3]), whole, 0.0042, 0.0042, 8, 0), leather(0x5a3d28), HEAD);
  const sz = (x: number, y: number): number => { let z = 0.3; while (z > 0 && mask.f(x, y, z) > 0.0006) z -= Math.max(0.0008, mask.f(x, y, z) * 0.7); return z; };
  const gz = sz(e.x * 1.05, e.y), gog = put(su(0.002, torus([0, 0, 0], e.r * 1.08, 0.0052, [Math.PI / 2, 0, 0]), torus([0, 0, 0.004], e.r * 0.98, 0.0032, [Math.PI / 2, 0, 0])), [e.x * 1.06, e.y, gz + 0.001], rotM(0, e.yaw + 0.12, 0));
  f.part(mir(gog), metal(0xb08a44), { cell: 0.0036 }, HEAD, false);
  const st: Sd[] = []; for (let i = 0; i < 11; i++) { const t = i / 10, y = mix(-0.0, -0.05, t ** 1.6), z = mix(z0 + 0.03, tipZ - 0.045, t), r = mix(0.043, 0.02, t); st.push(cap([-0.0068, y + r * 0.92 - 0.024, z], [0.0068, y + r * 0.92 - 0.024, z + 0.003], 0.0017)); } const nst = st.map((s) => s); f.part(un(...nst), { col: 0xc8b48a, rough: 0.8 }, { cell: 0.003 }, HEAD, false);
  if (L.species !== 'elf' && L.species !== 'goblin' && L.species !== 'orc') { const head: Sd = H.hair ? un(H.skull, H.hair) : H.skull; f.line(() => {
      const r = Array.from({ length: 60 }, (_, i) => { const g = mix(0.98, TAU - 0.98, i / 59), up = L.species === 'human' ? 0.034 * ss(1.02, 1.5, Math.min(g, TAU - g)) : 0; let q = 0.2; for (;;) { const d = head.f(Math.sin(g) * q, -0.012 + up, Math.cos(g) * q); if (d < 0.0008 || q < 0.03) break; q -= Math.max(0.001, d * 0.7); } return { g, q, y: -0.012 + up }; });
      for (let k = 0; k < 8; k++) { const o = r.map((v) => v.q); for (let i = 1; i < 59; i++) r[i]!.q = Math.max(o[i]! - 0.0006, (o[i - 1]! + 2 * o[i]! + o[i + 1]!) / 4); } // it is pulled tight: it bridges the dips
      return lay([{ closed: false, c: [0, -0.012, 0], p: r.map(({ g, q, y }): V => [Math.sin(g) * q, y, Math.cos(g) * q]) }], head, 0.0072, 0.0026, 10, 0.4);
    }, leather(0x3a2618), HEAD); }
}

function mask(f: Figure, L: AvatarLook, H: HeadBuild): void {
  const sp = H.spec, e = sp.eye, k = sp.band.rx / 0.106, low = sp.mouth.y + 0.0165, snout = L.species === 'lizardfolk';
  const edge = (x: number, y: number): number => { const ax = Math.abs(x), wing = 0.03 * ss(0.045, 0.1, ax); return Math.max((Math.hypot(ax / (0.107 * k), (y - 0.008) / (0.084 * k)) - 1) * 0.082 * k - wing * ss(0, 0.04, y) * 0.55, low + 0.02 * ss(0.012, 0.06, ax) - y); };
  // (scales would show through: a lizard's mask is laid over a smoothed snout)
  const even = snout ? fn((x, y, z) => { const h = 0.0075, f = H.skull.f; return (f(x + h, y, z) + f(x - h, y, z) + f(x, y + h, z) + f(x, y - h, z) + f(x, y, z + h) + f(x, y, z - h) + f(x, y, z)) / 7 - 0.0085; }, H.skull.b) : grow(H.skull, 0.0058), face = su(0.012, even, ell([0, 0.026, e.z - 0.06], [0.07 * k, 0.04, 0.073])), holes = mir(fn((x, y, z) => { const c = Math.cos(e.tilt + 0.1), s = Math.sin(e.tilt + 0.1), u = (x - e.x * 1.0) * c + (y - e.y) * s, v = -(x - e.x) * s + (y - e.y) * c, r = e.r * (snout ? 1.12 : 1.06); return Math.max((Math.hypot(u / (r * 1.12), v / (r * 0.82)) - 1) * r * 0.8, e.z - 0.03 - z); }, [0.0, e.y - 0.05, 0, 0.12, e.y + 0.05, 0.4]));
  const region = fn((x, y, z) => Math.max(edge(x, y), (snout ? -0.01 : 0.024) - z, L.species === 'mushroom' ? y - 0.034 : -1), [-0.16, -0.14, -0.04, 0.16, 0.13, 0.4]), body = cut(both(face, region, 0.004), holes, 0.005);
  f.part(body, { col: 0xf1e9dc, rough: 0.2, soft: 0.35, mot: 0.03, ao: 1.0, tint: (x, y, z, _a, _b, _c, c) => { if (z > 0 && y < e.y - e.r) blend(c, rgb(0xc25a58), 0.32 * gauss(Math.hypot(Math.abs(x) - e.x * 1.25, y - e.y + 0.044), 0.02)); } }, { cell: 0.0042 }, HEAD);
  // gilding: a rolled rim, a line round each eye and a curl above it, all laid on the surface
  const front = (x: number, y: number): V => { let z = 0.3; while (z > 0 && face.f(x, y, z) > 0.0006) z -= Math.max(0.0008, face.f(x, y, z) * 0.7); return [x, y, z]; }, G = ribbon(L.trimColor), inside = (p: V): boolean => edge(p[0], p[1]) < -0.0035 && p[2] > (snout ? -0.008 : 0.026) && (L.species !== 'mushroom' || p[1] < 0.03);
  f.line(() => { const z0 = snout ? -0.01 : 0.024; return lay(edgeLines(face, (x, y) => edge(x, y) + 0.002, 0.0062, 0.006, [-0.15, -0.12, z0, 0.15, L.species === 'mushroom' ? 0.032 : 0.13, 0.3]), face, 0.0029, 0.0029, 8, 0.1); }, G, HEAD);
  f.line(() => { const R = e.r * 1.36, nose = Math.min(R * 1.1, e.x - 0.0105), eye: Line = { closed: true, p: Array.from({ length: 44 }, (_, i): V => { const t = i / 44 * TAU, c = Math.cos(t); return front(e.x + c * (c > 0 ? R * 1.12 : nose), e.y + Math.sin(t) * R * 0.86); }) }, q = 0.0105 * k, curl: Line = { closed: false, p: Array.from({ length: 30 }, (_, i): V => { const u = i / 29, t = -0.6 + u * 5.2, r = q * (1 - 0.62 * u); return front(e.x * 1.22 + Math.cos(t) * r, e.y + e.r * 1.36 * 0.86 + q * 1.25 + Math.sin(t) * r); }) };
    return mirRaw(lay([...stretches([eye], (p) => inside(p) && p[0] > 0.006), ...stretches([curl], inside)], face, 0.0017, 0.0015, 7, 0.15)); }, G, HEAD);
  const gem = front(0, e.y + 0.034); f.part(put(torus([0, 0, 0], 0.0078, 0.0015, [Math.PI / 2, 0, 0]), [gem[0], gem[1], gem[2] + 0.0006], [1, 0, 0, 0, 1.32, 0, 0, 0, 1]), G, { cell: 0.0024 }, HEAD, false);
  f.part(ell(gem, [0.0062, 0.0092, 0.0048]), { col: 0x9a1c34, rough: 0.05, emi: 0.35, soft: 0.8 }, { cell: 0.0024 }, HEAD, false);
}

function flowers(f: Figure, L: AvatarLook, F: Fit, H: HeadBuild): void {
  // where the wreath lies: pushed out from the middle of the band until it rests on hair or skin, then eased round
  const N0 = 72, on: Sd = H.hair ? un(H.skull, H.hair) : H.skull, R = Array.from({ length: N0 }, (_, i) => { const g = i / N0 * TAU; let k = 1.35; while (k > 0.7) { const p = F.out(F.at(g, k, 0)), d = on.f(p[0], p[1], p[2]); if (d < 0.0045) break; k -= Math.max(0.003, d * 6); } return k; });
  for (let r = 0; r < 5; r++) { const q = R.slice(); for (let i = 0; i < N0; i++) R[i] = Math.max(q[i]! - 0.004, (q[(i + N0 - 1) % N0]! + 2 * q[i]! + q[(i + 1) % N0]!) / 4); }
  const K = (g: number): number => { const t = ((g / TAU) % 1 + 1) % 1 * N0, i = Math.floor(t); return mix(R[i % N0]!, R[(i + 1) % N0]!, t - i); };
  const vine: Sd[] = []; for (let k = 0; k < 3; k++) { const p: V[] = []; for (let i = 0; i <= 90; i++) { const g = i / 90 * TAU, w = g * 7 + k * TAU / 3, q = F.at(g, K(g), 0), l = Math.hypot(q[0], q[2]); p.push([q[0] * (1 + Math.cos(w) * 0.0064 / l), -0.002 + Math.sin(w) * 0.0066, q[2] * (1 + Math.cos(w) * 0.0064 / l)]); } vine.push(tube(p, 0.0047, { n: 92 })); }
  f.part(F.on(un(...vine)), { col: 0x5a6b34, rough: 0.8, mot: 0.25, tint: (x, _y, z, _a, _b, _c, c) => blend(c, rgb(0x5a4026), 0.6 * ss(0, 0.5, noise(x * 30, 4, z * 30))) }, { cell: 0.0042 }, HEAD);
  const leaf: Sd[] = [], cols = [0xff9ac0, 0xfff0a0, L.trimColor, 0xffffff, 0xd08aff], bloom: Sd[][] = cols.map(() => []), heart: Sd[] = [], N = 9, off = 0.0062 / F.rx;
  for (let i = 0; i < 22; i++) { const g = (i + 0.5) / 22 * TAU, p = F.at(g, K(g) + off, 0.003 + 0.008 * (rnd(i, 3) - 0.3)), up = 0.55 * (rnd(i, 5) - 0.3), m = mmul(rotM(0, g + (rnd(i, 7) - 0.5) * 2.1, 0), rotM(-up, 0, 0)); leaf.push(put(push(ell([0, 0, 0.0125], [0.0078, 0.0029, 0.0175]), 0.002, (x) => -0.0012 * gauss(x, 0.0016)), p, m)); }
  f.part(F.on(un(...leaf)), { col: 0x4f8a3c, rough: 0.6, soft: 0.5, mot: 0.2, tint: (_x, _y, _z, _a, ny, _c, c) => { blend(c, rgb(0xa8c860), 0.35 * ss(0.2, 1, ny)); } }, { cell: 0.0033 }, HEAD, false);
  for (let i = 0; i < N; i++) {
    const g = i / N * TAU, big = i % 2 ? 0.85 : 1.15, p = F.at(g, K(g) + off * 1.5, 0.006 + 0.003 * (i % 3)), m = mmul(rotM(0, g, 0), rotM(-0.42 + 0.25 * (rnd(i, 9) - 0.5), 0, rnd(i, 8) * 3)), n = i % 3 === 1 ? 7 : 5, pet: Sd[] = [], r = 0.0165 * big;
    for (let q = 0; q < n; q++) { const a = q / n * TAU; pet.push(put(ell([0, r * 0.62, 0.0018], [r * (n === 5 ? 0.46 : 0.33), r * 0.6, 0.0029], [0.34, 0, 0]), [0, 0, 0], rotM(0, 0, a))); }
    bloom[i % cols.length]!.push(put(su(0.0015, ...pet), p, m)); heart.push(put(ell([0, 0, 0.0035], [r * 0.3, r * 0.3, r * 0.26]), p, m));
  }
  bloom.forEach((b, i) => { if (b.length) f.part(F.on(un(...b)), { col: cols[i]!, rough: 0.55, soft: 0.8, ao: 1.2, mot: 0.05 }, { cell: 0.0029 }, HEAD, false); });
  f.part(F.on(un(...heart)), { col: 0xe8b030, rough: 0.8, grain: [0, 0, 0.002, 0], uv: 40 }, { cell: 0.003 }, HEAD, false);
}

export function buildHat(f: Figure, L: AvatarLook, H: HeadBuild): void {
  const F = new Fit(SPEC[L.species], H.skull);
  switch (L.hat) {
    case 'wizard': return wizard(f, L, F);
    case 'hood': return hood(f, L, F, H);
    case 'horned': return horned(f, L, F);
    case 'crown': return crown(f, L, F, H);
    case 'plague': return plague(f, L, F, H);
    case 'mask': return mask(f, L, H);
    case 'flowers': return flowers(f, L, F, H);
    default: return;
  }
}
