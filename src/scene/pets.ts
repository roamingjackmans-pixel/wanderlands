// The five pets, sculpted like the people. Each returns a group with the parts that move on their own.
import * as THREE from 'three';
import type { AvatarLook } from '../core/types';
import { type Paint, Figure, blend, clayMat, mixHex, rgb, scale } from './figure';
import { type Sd, type V, TAU, both, cap, clamp, cut, ell, fbm, fn, gauss, half, mir, mix, noise, push, rnd, sph, ss, su, tube, un } from './sculpt';

export interface PetRig { root: THREE.Group; kind: AvatarLook['pet']; head: THREE.Object3D | null; extra: THREE.Object3D[]; own: THREE.Material[] }
const V3 = (x: number, y: number, z: number): V => [x, y, z];
const made = (key: string, coarse: number, draw: (f: Figure) => void, parent: THREE.Object3D, at: V = [0, 0, 0], m: THREE.Material = clayMat()): THREE.Mesh => {
  const f = new Figure(coarse, key); draw(f); const o = new THREE.Mesh(f.build(), m); o.castShadow = o.receiveShadow = true; o.position.set(...at); parent.add(o); return o;
};
const eyePaint = (iris: number, look: V, r: number, at: V[], o: { slit?: boolean; pupil?: number; emi?: number } = {}): Paint => ({ col: iris, rough: 0.08, emi: o.emi ?? 0.25, ao: 0.5, tint: (x, y, z, _a, _b, _c, c) => {
  let best = 9, dx = 0; for (const p of at) { const q = Math.hypot(x - p[0] - Math.sign(p[0]) * look[0] * r, y - p[1] - look[1] * r, z - p[2] - look[2] * r); if (q < best) { best = q; dx = Math.abs(x - p[0] - Math.sign(p[0]) * look[0] * r); } }
  const k = o.slit ? ss(0.26, 0.16, dx / r) * ss(0.95, 0.8, best / r) : ss((o.pupil ?? 0.6) + 0.08, o.pupil ?? 0.6, best / r); blend(c, [0.004, 0.004, 0.004], k); if (best / r > 1.05) scale(c, 0.35);
} });

function raven(g: THREE.Group, k: number): PetRig {
  const black = 0x22232e, sheen = (x: number, y: number, z: number, _a: number, ny: number, _c: number, c: [number, number, number]): void => { blend(c, rgb(0x2a4a7a), 0.35 * ss(0.1, 0.9, ny) + 0.12 * noise(x * 90, y * 60, z * 60)); blend(c, rgb(0x3a2a5a), 0.25 * ss(0, 0.5, noise(x * 40 + 9, y * 40, z * 40))); };
  const P: Paint = { col: black, rough: 0.36, fuzz: 0.7, mot: 0.18, grain: [0, 0, 0.0009, 0], uv: [22, 8, 22, 8], ao: 1.2, tint: sheen };
  made('pet:ravenB', k, (f) => {
    const body = push(su(0.02, ell([0, 0.066, 0.004], [0.033, 0.036, 0.05], [0.42, 0, 0]), ell([0, 0.09, 0.03], [0.025, 0.028, 0.026])), 0.003, (x, y, z) => 0.0015 * Math.sin((z * 1.2 - y) * 380 + Math.sin(x * 260) * 1.4)); f.part(body, P, { cell: 0.0033 });
    const fe: Sd[] = []; // wings: rows of long feathers folded along the back
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const t = i / 5, y0 = 0.098 - 0.026 * t - r * 0.004, z0 = 0.03 - 0.022 * r - 0.004 * i, x0 = 0.024 + 0.0085 * Math.sin((t * 0.8 + 0.1) * Math.PI); fe.push(tube([[x0, y0, z0], [x0 + 0.007, y0 - 0.012, z0 - 0.034], [x0 - 0.002, y0 - 0.029 - 0.006 * r, z0 - 0.066 - 0.006 * r]], [0.0068, 0.0078, 0.0022], { flat: [1, 0.35, 0], k: 2.1, n: 8 })); }
    f.part(mir(su(0.0012, ...fe)), P, { cell: 0.0028 });
    const tail: Sd[] = []; for (let i = -2; i <= 2; i++) tail.push(tube([[i * 0.003, 0.055, -0.036], [i * 0.0066, 0.034, -0.078], [i * 0.0098, 0.018, -0.11 + Math.abs(i) * 0.006]], [0.0062, 0.0078, 0.0042], { flat: [0, 1, -0.5], k: 2.6, n: 6 })); f.part(su(0.001, ...tail), P, { cell: 0.0029 });
    const leg: Sd[] = [cap([0.014, 0.042, 0.006], [0.015, 0.006, 0.01], 0.0065, 0.003)]; for (const a of [-0.45, 0, 0.45]) leg.push(tube([[0.015, 0.006, 0.01], [0.015 + Math.sin(a) * 0.012, 0.0062, 0.01 + Math.cos(a) * 0.014], [0.015 + Math.sin(a) * 0.017, 0.0004, 0.01 + Math.cos(a) * 0.021]], [0.0028, 0.0025, 0.0008], { n: 5 })); leg.push(tube([[0.015, 0.006, 0.01], [0.015, 0.005, -0.004], [0.015, 0, -0.01]], [0.0028, 0.0024, 0.0008], { n: 5 }));
    f.part(mir(su(0.002, ...leg)), { col: 0x35322f, rough: 0.5, worn: 0.4 }, { cell: 0.0023 });
  }, g);
  const head = new THREE.Group(); head.position.set(0, 0.104, 0.04); g.add(head);
  made('pet:ravenH', k, (f) => {
    const h = push(su(0.012, ell([0, 0.01, 0.006], [0.0215, 0.0215, 0.0245]), ell([0, -0.012, -0.004], [0.021, 0.02, 0.022])), 0.002, (x, y, z) => 0.0009 * Math.sin((y - z * 0.6) * 620 + Math.sin(x * 330)) * ss(0.02, 0.0, y)); f.part(h, P, { cell: 0.0024 });
    const beak = su(0.002, tube([[0, 0.011, 0.02], [0, 0.0115, 0.038], [0, 0.0055, 0.054], [0, -0.0015, 0.0605]], [0.0092, 0.0074, 0.0044, 0.001], { flat: [1, 0, 0], k: 1.25 }), tube([[0, 0.0035, 0.02], [0, 0.0025, 0.036], [0, 0.0015, 0.051]], [0.0068, 0.0046, 0.0012])); f.part(beak, { col: 0x2c2a2a, rough: 0.3, worn: 0.3 }, { cell: 0.0021 });
    const br: Sd[] = []; for (let i = 0; i < 6; i++) br.push(cap([(i - 2.5) * 0.0028, 0.0155, 0.021], [(i - 2.5) * 0.0032, 0.0165, 0.034], 0.0016, 0.0006)); f.part(un(...br), P, { cell: 0.0018 }, null, false);
    const at = [V3(0.0172, 0.0155, 0.0165), V3(-0.0172, 0.0155, 0.0165)]; f.part(mir(sph(at[0]!, 0.0058)), eyePaint(0xffb020, [0.86, 0.2, 0.45], 0.0058, at, { pupil: 0.62, emi: 0.5 }), { cell: 0.0015 }, null, false);
  }, head);
  return { root: g, kind: 'raven', head, extra: [], own: [] };
}

function toad(g: THREE.Group, k: number): PetRig {
  const warts: Sd[] = []; for (let i = 0; i < 34; i++) { const a = rnd(i, 1) * TAU, e = 0.25 + rnd(i, 2) * 1.05; warts.push(sph([Math.cos(a) * Math.cos(e) * 0.052, 0.034 + Math.sin(e) * 0.029, -0.004 + Math.sin(a) * Math.cos(e) * 0.05], 0.0024 + 0.0034 * rnd(i, 3))); }
  const col = 0x6f8d3c, P: Paint = { col, rough: 0.34, soft: 0.5, mot: 0.22, grain: [0, 0.0007, 0.0008, 0], uv: 26, ao: 1.2, tint: (x, y, z, _a, ny, _c, c) => { blend(c, rgb(0xd8cc8a), ss(0.03, 0.012, y) * 0.85 + 0.3 * ss(-0.1, -0.9, ny)); blend(c, rgb(0x3d5220), 0.75 * ss(0.08, 0.3, noise(x * 44, y * 44, z * 44)) * ss(0.02, 0.04, y)); blend(c, rgb(0xa86a34), 0.5 * ss(0.3, 0.55, noise(x * 85, y * 85, z * 85))); } };
  made('pet:toadB', k, (f) => {
    const mouth = fn((x, y, z) => Math.max(Math.abs(y - 0.0375 - 0.006 * (x / 0.035) ** 2 + 0.0035 * Math.cos(x * 70)) - 0.0011, 0.03 - z, Math.abs(x) - 0.037) * 0.8, [-0.04, 0.02, 0.02, 0.04, 0.06, 0.08]);
    let b = su(0.016, ell([0, 0.032, -0.008], [0.056, 0.034, 0.05]), ell([0, 0.038, 0.034], [0.041, 0.024, 0.03]), mir(sph([0.0245, 0.0615, 0.034], 0.0135)));
    b = su(0.004, b, ...warts); b = su(0.008, b, mir(tube([[0.044, 0.024, -0.02], [0.066, 0.03, -0.006], [0.062, 0.014, 0.012], [0.05, 0.006, 0.022]], [0.02, 0.0175, 0.01, 0.0065])), mir(tube([[0.036, 0.022, 0.03], [0.05, 0.018, 0.046], [0.045, 0.006, 0.062]], [0.0115, 0.0085, 0.0062])));
    const toes: Sd[] = []; for (const [x, z, n, l] of [[0.045, 0.062, 4, 0.016], [0.05, 0.022, 4, 0.022]] as const) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.7 + 0.2; toes.push(cap([x, 0.0045, z], [x + Math.sin(a) * l, 0.0032, z + Math.cos(a) * l], 0.0036, 0.0028)); }
    f.part(cut(su(0.005, b, mir(su(0.002, ...toes))), mouth, 0.002), P, { cell: 0.0032 });
    const at = [V3(0.027, 0.0655, 0.0395), V3(-0.027, 0.0655, 0.0395)]; f.part(mir(sph(at[0]!, 0.0103)), { ...eyePaint(0xe0a020, [0.55, 0.1, 0.82], 0.0103, at, { pupil: 0.55, emi: 0.3 }) }, { cell: 0.0022 }, null, false);
  }, g);
  const sac = made('pet:toadS', k, (f) => { f.part(ell([0, 0, 0], [0.027, 0.014, 0.018]), { ...P, tint: (_x, _y, _z, _a, _b, _c, c) => blend(c, rgb(0xe4d89c), 0.85) }, { cell: 0.0034 }); }, g, [0, 0.0265, 0.043]);
  return { root: g, kind: 'toad', head: null, extra: [sac], own: [] };
}

function cat(g: THREE.Group, k: number): PetRig {
  const fur = 0x4a4650, P: Paint = { col: fur, rough: 0.92, fuzz: 1, mot: 0.18, grain: [0, 0, 0.0016, 0], uv: [34, 8, 24, 10], ao: 1.15, tint: (x, y, z, nx, ny, nz, c) => { blend(c, rgb(0x211f26), 0.7 * ss(0.15, 0.6, Math.sin((y * 1.1 + Math.abs(nx) * 0.012) * 190 + 2 * noise(x * 40, y * 40, z * 40))) * ss(0.5, -0.4, nz)); blend(c, rgb(0x8a8494), 0.35 * ss(0.4, 1, ny)); } };
  const hairs = (x: number, y: number, z: number): number => 0.0011 * noise(x * 210, y * 70, z * 210) + 0.0007 * noise(x * 420, y * 130, z * 420);
  const bib = (c: [number, number, number], k2: number): void => blend(c, rgb(0xe8e0d6), k2);
  made('pet:catB', k, (f) => {
    const body = su(0.018, ell([0, 0.04, -0.018], [0.042, 0.04, 0.046]), ell([0, 0.073, 0.012], [0.03, 0.042, 0.029], [0.18, 0, 0]), mir(ell([0.03, 0.028, -0.006], [0.02, 0.027, 0.034])), mir(cap([0.0145, 0.06, 0.026], [0.0145, 0.01, 0.036], 0.0135, 0.0095)), mir(ell([0.015, 0.0085, 0.043], [0.0105, 0.0085, 0.0145])), mir(ell([0.034, 0.008, 0.026], [0.011, 0.008, 0.018])));
    f.part(push(both(body, half([0, 0.0006, 0], [0, -1, 0]), 0.002), 0.003, hairs), { ...P, tint: (x, y, z, a, b, n, c) => { P.tint!(x, y, z, a, b, n, c); bib(c, 0.92 * ss(0.016, 0.008, Math.abs(x) - 0.012 * ss(0.05, 0.09, y)) * ss(0.02, 0.034, z) * ss(0.04, 0.055, y)); bib(c, 0.9 * ss(0.022, 0.014, y) * ss(0.02, 0.03, z)); } }, { cell: 0.0034 });
    f.part(push(tube([[0, 0.02, -0.055], [0.034, 0.013, -0.062], [0.066, 0.012, -0.03], [0.066, 0.012, 0.014], [0.046, 0.012, 0.046], [0.026, 0.014, 0.062]], [0.0125, 0.0125, 0.0118, 0.011, 0.0105, 0.0075], { n: 24 }), 0.003, hairs), { ...P, tint: (x, y, z, _a, _b, _c, c) => { blend(c, rgb(0x211f26), 0.75 * ss(0.1, 0.6, Math.sin(Math.atan2(x - 0.01, z) * 16))); bib(c, 0.9 * ss(0.045, 0.055, z)); } }, { cell: 0.0033 });
  }, g);
  const head = new THREE.Group(); head.position.set(0, 0.12, 0.024); g.add(head);
  made('pet:catH', k, (f) => {
    const ears = mir(su(0.003, tube([[0.0165, 0.018, -0.002], [0.0225, 0.033, -0.004], [0.0265, 0.047, -0.005]], [0.0125, 0.0082, 0.0012], { flat: [0.3, 0, 1], k: 2.2, n: 8 }))), hol = mir(tube([[0.0175, 0.021, 0.0055], [0.0225, 0.032, 0.0035], [0.0258, 0.042, 0.001]], [0.0075, 0.0048, 0.0006], { flat: [0.3, 0, 1], k: 1.8, n: 6 }));
    let h = su(0.011, ell([0, 0.003, 0], [0.0325, 0.0275, 0.028]), mir(ell([0.0135, -0.007, 0.011], [0.016, 0.0135, 0.0145])), ell([0, -0.012, 0.018], [0.0095, 0.0085, 0.0095])); h = su(0.003, h, mir(ell([0.0062, -0.0068, 0.0275], [0.0078, 0.0062, 0.0062]))); h = cut(su(0.006, h, ears), hol, 0.002);
    f.part(push(h, 0.003, (x, y, z) => hairs(x, y, z) * 0.6), { ...P, tint: (x, y, z, a, b, n, c) => { P.tint!(x, y, z, a, b, n * 0.4, c); bib(c, 0.92 * ss(0.0, -0.004, y) * ss(0.012, 0.024, z)); bib(c, 0.85 * ss(0.0045, 0.0028, Math.abs(x)) * ss(0.012, 0.02, z) * ss(0.02, 0.012, y)); if (y > 0.016) blend(c, rgb(0xc98a88), ss(0.002, -0.0015, hol.f(x, y, z)) * 0.85); } }, { cell: 0.0024 });
    f.part(su(0.0015, ell([0, -0.0016, 0.0325], [0.0036, 0.0024, 0.0024]), cap([0, -0.003, 0.0328], [0, -0.008, 0.0325], 0.0009)), { col: 0xc4716e, rough: 0.35, soft: 0.7 }, { cell: 0.0014 }, null, false);
    const at = [V3(0.0132, 0.0062, 0.0205), V3(-0.0132, 0.0062, 0.0205)]; f.part(mir(sph(at[0]!, 0.0078)), eyePaint(0xb8e84a, [0.36, 0.05, 0.93], 0.0078, at, { slit: true, emi: 0.45 }), { cell: 0.0016 }, null, false);
    const wh: Sd[] = []; for (let i = 0; i < 3; i++) wh.push(cap([0.012, -0.006 - i * 0.0024, 0.0295], [0.042, -0.002 - i * 0.0062, 0.026], 0.00065, 0.0003)); f.part(mir(un(...wh)), { col: 0xf0ece6, rough: 0.6 }, { cell: 0.0011 / Math.max(1, k * 0.75) }, null, false);
  }, head);
  return { root: g, kind: 'cat', head, extra: [], own: [] };
}

function slime(g: THREE.Group, k: number): PetRig {
  const goo = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, transparent: true, opacity: 0.62, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, emissive: 0x0f5a34, emissiveIntensity: 0.55, depthWrite: false });
  made('pet:slimeIn', k, (f) => {
    const bub: Sd[] = []; for (let i = 0; i < 9; i++) { const a = rnd(i, 1) * TAU, r = 0.012 + 0.022 * rnd(i, 2); bub.push(sph([Math.cos(a) * r, 0.014 + 0.05 * rnd(i, 3), Math.sin(a) * r - 0.008], 0.0018 + 0.0032 * rnd(i, 4))); } f.part(un(...bub), { col: 0xc8ffe0, rough: 0.1, emi: 0.35 }, { cell: 0.0018 }, null, false);
    f.part(su(0.001, fn((x, y, z) => { const u = (x + 0.012) * 0.8 + (y - 0.022) * 0.6, v = -(x + 0.012) * 0.6 + (y - 0.022) * 0.8; return Math.max(Math.hypot(u, z + 0.008) - 0.0115, Math.abs(v) - 0.0016); }, [-0.03, 0, -0.03, 0.01, 0.045, 0.02])), { col: 0xe0b040, metal: 0.8, rough: 0.3, emi: 0.15 }, { cell: 0.0021 }); // a swallowed coin
    const at = [V3(0.0165, 0.043, 0.032), V3(-0.0165, 0.043, 0.032)]; f.part(mir(sph(at[0]!, 0.0088)), { col: 0xf4fff4, rough: 0.05, emi: 0.3, tint: (x, y, z, _a, _b, _c, c) => { const q = Math.hypot(Math.abs(x) - 0.0155, y - 0.042, z - 0.0402); if (q < 0.0062) { c[0] = c[1] = c[2] = 0.006; } } }, { cell: 0.0014 }, null, false);
    f.part(tube([[-0.007, 0.0285, 0.0405], [0, 0.026, 0.0425], [0.007, 0.0285, 0.0405]], [0.0008, 0.0016, 0.0008]), { col: 0x0a3a20, rough: 0.4 }, { cell: 0.0011 }, null, false);
  }, g);
  const skin = made('pet:slimeOut', k, (f) => {
    const b = su(0.02, ell([0, 0.03, 0], [0.051, 0.045, 0.049]), ell([0.004, 0.066, -0.004], [0.022, 0.022, 0.022]), ell([0, 0.008, 0], [0.064, 0.012, 0.062]), mir(ell([0.05, 0.006, 0.03], [0.018, 0.0075, 0.016])), ell([-0.03, 0.006, -0.05], [0.02, 0.0075, 0.014]));
    f.part(push(both(b, half([0, 0.0004, 0], [0, -1, 0]), 0.004), 0.004, (x, y, z) => 0.0022 * noise(x * 45, y * 45, z * 45) + 0.0026 * Math.max(0, Math.sin(Math.atan2(x, z) * 6 + 1)) * ss(0.05, 0.02, y)), { col: 0x4aec92, rough: 0.06, ao: 0.4, tint: (_x, y, _z, _a, _b, _c, c) => { blend(c, rgb(0x0c8a56), 0.65 * ss(0.045, 0.005, y)); blend(c, rgb(0xb8ffd0), 0.4 * ss(0.055, 0.085, y)); } }, { cell: 0.0036 });
  }, g, [0, 0, 0], goo); skin.renderOrder = 2;
  return { root: g, kind: 'slime', head: null, extra: [skin], own: [goo] };
}

let glowTex: THREE.CanvasTexture | null = null;
/** A soft round glow (also used by the candles). */
export function glow(): THREE.CanvasTexture {
  if (glowTex) return glowTex; if (typeof document === 'undefined') return new THREE.Texture() as THREE.CanvasTexture; // (a worker only wants the shapes)
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) { const t = i / 12; r.addColorStop(t, `rgba(255,255,255,${((1 - t) ** 2.6).toFixed(3)})`); } x.fillStyle = r; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); return glowTex;
}
export function disposePets(): void { glowTex?.dispose(); glowTex = null; }
function wisp(g: THREE.Group, k: number): PetRig {
  const core = made('pet:wisp', k, (f) => {
    const b = su(0.012, sph([0, 0, 0], 0.03), tube([[0, 0.012, 0], [0.006, 0.042, -0.006], [-0.004, 0.066, -0.014], [0.006, 0.086, -0.026]], [0.022, 0.0135, 0.0068, 0.0008], { n: 12 }), tube([[0.014, 0.01, -0.004], [0.026, 0.034, -0.01], [0.024, 0.05, -0.02]], [0.012, 0.006, 0.0006]), tube([[-0.014, 0.008, -0.004], [-0.026, 0.028, -0.008], [-0.03, 0.046, -0.02]], [0.012, 0.006, 0.0006]));
    f.part(push(b, 0.003, (x, y, z) => 0.0016 * fbm(x * 60, y * 40, z * 60)), { col: 0x8adfff, rough: 0.4, emi: 1.05, ao: 0, tint: (x, y, z, _a, _b, nz, c) => { blend(c, rgb(0xf4ffff), ss(0.4, 1, nz) * ss(0.03, 0.0, Math.hypot(x, y)) * 0.85); blend(c, rgb(0x2a7aff), 0.8 * ss(0.02, 0.08, y)); void z; } }, { cell: 0.0029 });
    f.part(mir(ell([0.0095, 0.002, 0.0278], [0.0036, 0.0062, 0.003])), { col: 0x0a2a4a, rough: 0.3 }, { cell: 0.0016 }, null, false);
  }, g); core.castShadow = false;
  const m = new THREE.SpriteMaterial({ map: glow(), color: 0x4ab4ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), halo = new THREE.Sprite(m); halo.scale.setScalar(0.26); g.add(halo);
  const motes: THREE.Object3D[] = []; for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(m); s.scale.setScalar(0.022 - i * 0.004); g.add(s); motes.push(s); }
  return { root: g, kind: 'wisp', head: null, extra: [halo, ...motes], own: [m] };
}

export function buildPet(kind: AvatarLook['pet'], coarse: number): PetRig | null {
  if (kind === 'none') return null; const g = new THREE.Group();
  return { raven, toad, cat, slime, wisp }[kind](g, coarse);
}
/** Small life signs; `calm` lowers them for reduced motion. */
export function animatePet(p: PetRig, t: number, ph: number, calm: number): void {
  const s = (f: number, o = 0): number => Math.sin(t * f + ph + o);
  switch (p.kind) {
    case 'raven': { const h = p.head!; h.rotation.set(0.12 * s(0.7) * calm, clamp(1.4 * s(0.53) * s(0.19, 1), -0.9, 0.9) * calm, 0.18 * s(0.9, 2) * calm); p.root.scale.y = 1 + 0.012 * s(2.1) * calm; break; }
    case 'cat': { const h = p.head!; h.rotation.set(0.1 + 0.08 * s(0.5) * calm, 0.5 * s(0.31) * calm, 0.1 * s(0.43, 1) * calm); p.root.scale.y = 1 + 0.01 * s(1.4) * calm; break; }
    case 'toad': { const q = 1 + 0.35 * Math.max(0, s(2.6)) * calm; p.extra[0]!.scale.set(q, q, q); break; }
    case 'slime': { const q = 0.055 * s(2) * calm; p.root.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); break; }
    case 'wisp': { const [h, ...m] = p.extra, c = p.root.children[0]!; c.rotation.set(0.1 * s(2.3) * calm, 0, 0.13 * s(1.6, 1) * calm); c.scale.set(1 - 0.03 * s(3.1) * calm, 1 + 0.06 * s(3.1) * calm, 1); h!.scale.setScalar(0.25 + 0.025 * s(1.7) * calm); m.forEach((o, i) => { const a = t * (0.9 + i * 0.35) * (0.3 + 0.7 * calm) + ph + i * 2.1; o.position.set(Math.cos(a) * 0.06, 0.02 * Math.sin(a * 1.7) - 0.01 * i, Math.sin(a) * 0.06); }); break; }
    default: break;
  }
}
void mixHex; void mix; void gauss;
