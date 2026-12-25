// Turns sculpted shapes into one paintable, posable mesh. Each part carries its paint (colour, roughness, metal, skin
// softness, cloth fuzz, and which fine grain it shows) and says which bones move it; the parts are merged, so a whole
// person is a single draw call. One shared material reads all of that from the vertices.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { type Dens, type Fn, type MeshOpt, type Raw, type Sd, clamp, meshSd, mix, noise, rnd, ss, un } from './sculpt';

export type RGB = [number, number, number];
/** Fine grain amounts: [weave, leather, pores, scales]. */
export type Grain = [number, number, number, number];
export interface Paint {
  col: number;
  rough?: number; metal?: number; emi?: number;
  /** how closely the thinned mesh must keep to the sculpt: 1 as usual, less for small round things like fingers */ fine?: number;
  /** light bleeding through (skin, wax): 0..1 */ soft?: number;
  /** a lit edge like felt or fur: 0..1 */ fuzz?: number;
  grain?: Grain;
  /** grain size (repeats per metre); four numbers stretch it: side u, side v, top u, top v (hair strands) */ uv?: number | [number, number, number, number];
  /** how much edges are rubbed lighter and creases darker */ worn?: number;
  /** blotchy variation */ mot?: number;
  ao?: number;
  tint?: (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB) => void;
}
export interface W { i: [number, number, number, number]; w: [number, number, number, number] }
export type Skin = (x: number, y: number, z: number, out: W) => void;
export const rigid = (b: number): Skin => (_x, _y, _z, o) => { o.i = [b, 0, 0, 0]; o.w = [1, 0, 0, 0]; };
/** Something that hangs loose: a strap's end, a sleeve's mouth, the tip of a hat. It is a bone from `at` to `to` (in the
 *  sculpt's own space) that loose.ts swings: carried by one bone, pulled down by its weight, late when its owner moves. */
export interface Loose {
  at: [number, number, number]; to: [number, number, number];
  /** the bone it is fixed to; `also` shares that with a second bone */ on: number; also?: [number, number];
  /** the bone it turns with, when that is not the one it is fixed to (a cape hangs from an arm but doesn't turn with it) */ turn?: number;
  /** 0: springs back to its shape, 1: always hangs the way its weight takes it */ sag?: number;
  /** swings a second, and how soon they die down (1: at once) */ hz?: number; drag?: number;
  /** the furthest it swings from where it wants to be (radians) */ max?: number;
  /** what lies behind it: a plane through `to` that rides on a bone; its end never goes more than `give` behind that */ wall?: { on: number; n: [number, number, number]; give?: number };
  /** a sleeve: how far it slides back along itself when pointed straight up */ slip?: number;
}
/** Share points between their usual bones and loose parts; each `k` says how much of a point its loose part carries. */
export function hung(base: Skin, ...l: [number | ((x: number) => number), (x: number, y: number, z: number) => number][]): Skin {
  const t: [number, number][] = [];
  return (x, y, z, o) => {
    base(x, y, z, o); let s = 0; t.length = 0; for (const [b, k] of l) { const w = clamp(k(x, y, z), 0, 1); if (w > 0.002) { t.push([typeof b === 'number' ? b : b(x), w]); s += w; } }
    if (!s) return; const m = s > 1 ? 1 / s : 1, r = 1 - s * m; for (const q of t) q[1] *= m; for (let j = 0; j < 4; j++) if (o.w[j]! * r > 0.002) t.push([o.i[j]!, o.w[j]! * r]);
    settle(t, o);
  };
}
/** The four bones that matter most, their shares made whole. */
export function settle(t: [number, number][], o: W): void { t.sort((a, b) => b[1] - a[1]); let s = 0; for (let j = 0; j < 4; j++) s += t[j]?.[1] ?? 0; for (let j = 0; j < 4; j++) { o.i[j] = t[j]?.[0] ?? 0; o.w[j] = (t[j]?.[1] ?? 0) / (s || 1); } }

const BENDS = 0.022; // how much a change of bone matters when triangles are let go
const lin = new THREE.Color();
export const rgb = (h: number): RGB => { lin.setHex(h); return [lin.r, lin.g, lin.b]; };
export const blend = (c: RGB, t: RGB, k: number): void => { c[0] += (t[0] - c[0]) * k; c[1] += (t[1] - c[1]) * k; c[2] += (t[2] - c[2]) * k; };
export const scale = (c: RGB, k: number): void => { c[0] *= k; c[1] *= k; c[2] *= k; };
export function shade(h: number, k: number): number {
  const f = (v: number) => clamp(Math.round(v * k), 0, 255);
  return (f((h >> 16) & 255) << 16) | (f((h >> 8) & 255) << 8) | f(h & 255);
}
export function mixHex(a: number, b: number, t: number): number {
  const f = (s: number) => Math.round(mix((a >> s) & 255, (b >> s) & 255, t)) << s; return f(16) | f(8) | f(0);
}

// ------------------------------------------------------------------------------------------------ the grain texture
let grainTex: THREE.DataTexture | null = null;
function grain(): THREE.DataTexture {
  if (grainTex) return grainTex;
  const N = 256, d = new Uint8Array(N * N * 4);
  const wrapN = (x: number, y: number, p: number, s: number): number => { // tileable value noise
    const xi = Math.floor(x), yi = Math.floor(y), u = ss(0, 1, x - xi), v = ss(0, 1, y - yi), h = (a: number, b: number) => rnd(((a % p) + p) % p + (((b % p) + p) % p) * 997, s);
    return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
  const vor = (x: number, y: number, p: number, s: number): number => { // tileable cell edges
    const xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, k = ((cx % p) + p) % p + (((cy % p) + p) % p) * 991;
      const q = Math.hypot(cx + 0.5 + (rnd(k, s) - 0.5) * 0.85 - x, cy + 0.5 + (rnd(k, s + 1) - 0.5) * 0.85 - y);
      if (q < a) { b = a; a = q; } else if (q < b) b = q;
    }
    return b - a;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, o = (y * N + x) * 4;
    // weave: threads going over and under each other
    const T = 24, a = u * T, b = v * T, over = (Math.floor(a) + Math.floor(b)) & 1;
    const ta = Math.sin((a % 1) * Math.PI), tb = Math.sin((b % 1) * Math.PI);
    d[o] = 255 * clamp((over ? ta * (0.55 + 0.45 * tb) : tb * (0.55 + 0.45 * ta)) * 0.85 + wrapN(u * 60, v * 60, 60, 5) * 0.15, 0, 1);
    // leather: pebbled cells with soft creases
    d[o + 1] = 255 * clamp(ss(0, 0.35, vor(u * 22, v * 22, 22, 3)) * 0.75 + wrapN(u * 12, v * 12, 12, 8) * 0.25, 0, 1);
    // pores and small dents
    d[o + 2] = 255 * clamp(wrapN(u * 64, v * 64, 64, 11) * 0.5 + wrapN(u * 24, v * 24, 24, 12) * 0.3 + wrapN(u * 9, v * 9, 9, 13) * 0.2, 0, 1);
    // scales: staggered plates, each a little proud at its lower edge
    const R = 14, r = v * R; let f1 = 9, f2 = 9, fy = 0;
    for (let k = -1; k <= 1; k++) { const row = Math.floor(r) + k, off = (((row % 2) + 2) % 2) * 0.5, cx = Math.round(u * R - off); for (let q = -1; q <= 1; q++) {
      const id = (((cx + q) % R) + R) % R + (((row % R) + R) % R) * 83, px = cx + q + off + (rnd(id, 21) - 0.5) * 0.16, py = row + 0.5 + (rnd(id, 22) - 0.5) * 0.16, e = Math.hypot(u * R - px, (r - py) * 1.12);
      if (e < f1) { f2 = f1; f1 = e; fy = r - py; } else if (e < f2) f2 = e; } }
    d[o + 3] = 255 * clamp(ss(0, 0.32, f2 - f1) * (0.72 - fy * 0.45), 0, 1);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return (grainTex = t);
}

// ------------------------------------------------------------------------------------------------ the shared material
let clay: THREE.MeshStandardMaterial | null = null;
/** One material for every sculpted thing: what differs is painted on the vertices. */
export function clayMat(): THREE.MeshStandardMaterial {
  if (clay) return clay;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain() };
    sh.vertexShader = `attribute vec4 aSurf; attribute vec4 aGrain; varying vec4 vSurf; varying vec4 vGrain; varying vec2 vGuv;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = aSurf; vGrain = aGrain; vGuv = uv;')}`;
    const phys = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `float wl = dot( geometryNormal, directLight.direction ); float sk = max( vSurf.w, 0.0 );
       vec3 wrapW = vec3( 0.42, 0.16, 0.10 ) * sk;
       vec3 softNL = saturate( ( vec3( wl ) + wrapW ) / ( 1.0 + wrapW ) );
       vec3 irradiance = softNL * directLight.color;`);
    sh.fragmentShader = `varying vec4 vSurf; varying vec4 vGrain; varying vec2 vGuv; uniform sampler2D uGrain;
float grainH( vec2 u ) { return dot( texture2D( uGrain, u, 0.6 ) - 0.5, vGrain ); }
${sh.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', phys)
    .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = clamp( diffuseColor.rgb, 0.0, 1.0 );')
    .replace('#include <roughnessmap_fragment>', `
#ifdef CLAY_PLAIN
 float gh = 0.0;
#else
 float gh = grainH( vGuv );
#endif
 float roughnessFactor = clamp( vSurf.x - gh * 40.0, 0.06, 1.0 );`)
    .replace('#include <metalnessmap_fragment>', `float metalnessFactor = saturate( vSurf.y );
#ifdef CLAY_PLAIN
 metalnessFactor *= 0.55;
#endif
`)
    .replace('#include <normal_fragment_maps>', `
#ifndef CLAY_PLAIN
      { vec2 dx = dFdx( vGuv ), dy = dFdy( vGuv );
        float bx = grainH( vGuv + dx ) - gh, by = grainH( vGuv + dy ) - gh;
        vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
        vec3 r1 = cross( sy, normal ), r2 = cross( normal, sx ); float det = dot( sx, r1 );
        normal = normalize( abs( det ) * normal - sign( det ) * ( bx * r1 + by * r2 ) + vec3( 0.0, 0.0, 1e-12 ) ); }
#endif
      { vec3 vd = normalize( vViewPosition ); normal = normalize( normal + vd * max( 0.0, 0.1 - dot( normal, vd ) ) ); }`)
    .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;
#ifdef CLAY_PLAIN
 totalEmissiveRadiance += diffuseColor.rgb * 0.05;
#endif
`)
    .replace('vec3 outgoingLight = totalDiffuse', `float fz = max( - vSurf.w, 0.0 ); float nvw = saturate( dot( normal, normalize( vViewPosition ) ) );
      totalDiffuse *= 1.0 + fz * 2.2 * pow( 1.0 - nvw, 2.5 );
      vec3 outgoingLight = totalDiffuse`)}`;
  };
  m.customProgramCacheKey = () => 'wl-clay';
  return (clay = m);
}
/** Slow machines: no fabric grain; the caller also takes the reflections off, and a little even light stands in for them. */
export function plainClay(on: boolean): void {
  const m = clayMat(), d = (m.defines ??= {}); if ('CLAY_PLAIN' in d === on) return;
  if (on) d.CLAY_PLAIN = ''; else delete d.CLAY_PLAIN;
  m.needsUpdate = true;
}
export function disposeClay(): void { clay?.dispose(); clay = null; grainTex?.dispose(); grainTex = null; }

// ------------------------------------------------------------------------------------------------ thinning
/** Shapes are meshed finely, then flat parts lose the triangles they don't need. Await this once before building. */
let thin = false; export const sculptReady: Promise<void> = MeshoptSimplifier.ready.then(() => { thin = true; }, () => { /* blocked: keep every triangle */ });

// ------------------------------------------------------------------------------------------------ the tape
// Sculpting is slow, so workers do it (studio.ts). A worker runs a builder and records what it makes; the page then runs
// the same builder with that tape playing: parts are skipped and every finished mesh comes off the tape in order.
/** A finished mesh as plain arrays, so a worker can hand it over. */
export interface Baked { pos: Float32Array<ArrayBuffer>; nor: Float32Array<ArrayBuffer>; uv: Float32Array<ArrayBuffer>; col: Float32Array<ArrayBuffer>; surf: Float32Array<ArrayBuffer>; gr: Float32Array<ArrayBuffer>; si: Uint16Array<ArrayBuffer> | null; sw: Float32Array<ArrayBuffer> | null; idx: Uint32Array<ArrayBuffer> }
let tape: { out: Baked[]; play: boolean; at: number } | null = null;
export function record(make: () => unknown): Baked[] { const t = (tape = { out: [] as Baked[], play: false, at: 0 }); try { make(); } finally { tape = null; } return t.out; }
export function replay<T>(out: Baked[], make: () => T): T { tape = { out, play: true, at: 0 }; try { return make(); } finally { tape = null; } }
export function unbake(d: Baked): THREE.BufferGeometry {
  const G = new THREE.BufferGeometry(), F = (n: string, a: Float32Array | Uint16Array, k: number): void => { G.setAttribute(n, new THREE.BufferAttribute(a, k)); };
  F('position', d.pos, 3); F('normal', d.nor, 3); F('uv', d.uv, 2); F('color', d.col, 3); F('aSurf', d.surf, 4); F('aGrain', d.gr, 4);
  if (d.si) F('skinIndex', d.si, 4); if (d.sw) F('skinWeight', d.sw, 4);
  G.setIndex(new THREE.BufferAttribute(d.idx, 1)); G.computeBoundingSphere(); return G;
}

// ------------------------------------------------------------------------------------------------ building
interface Sculpt { raw: Raw; own?: boolean; ao?: Float32Array; edge?: Float32Array }
interface Item { sc: Sculpt; p: Paint; skin: Skin | null; seed: number }
/** Finished sculpts by figure key, so a change of colour only repaints. The oldest are let go. */
const kept = new Map<string, Sculpt[]>(), KEEP = 12;
export const clearMeshCache = (): void => { kept.clear(); };

/** The same shape with far fewer triangles: only the lamp's shadow is drawn from it. */
export const shadeIndex = (d: Baked, err = 0.005): Uint32Array<ArrayBuffer> => (thin ? new Uint32Array(MeshoptSimplifier.simplify(d.idx, d.pos, 3, 0, err, ['ErrorAbsolute'])[0]) : d.idx);
export function shadowShape(g: THREE.BufferGeometry, idx: Uint32Array<ArrayBuffer>): THREE.BufferGeometry {
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'skinIndex', 'skinWeight']) { const a = g.getAttribute(k); if (a) o.setAttribute(k, a); }
  o.setIndex(new THREE.BufferAttribute(idx, 1)); o.boundingSphere = g.boundingSphere; return o;
}
let shadowM: THREE.MeshBasicMaterial | null = null;
/** Draws nothing in the room itself: it only casts. */
export const shadowMat = (): THREE.MeshBasicMaterial => (shadowM ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
export class Figure {
  private items: Item[] = [];
  private occ: Sd[] = [];
  /** `detail`: 1 up close, more (coarser) for people seen across the table. */
  constructor(readonly detail = 1, private key = '', private bones = 0) { const coarse = detail; this.cells = 1 + (detail - 1) * 0.55; this.err = (key.startsWith('head') ? 0.00018 : 0.0003) * detail * detail; if (key) { const k = `${key}@${coarse}`; const h = kept.get(k); this.known = h ?? null; kept.delete(k); if (h) kept.set(k, h); this.key = k; } }
  private known: Sculpt[] | null = null;
  private readonly cells: number; private readonly err: number;
  /** Add a sculpted part. `solid` false keeps it from shading its neighbours (tiny or glowing bits). */
  part(s: Sd, p: Paint, o: MeshOpt, skin: Skin | null = null, solid = true): this {
    if (tape?.play) return this;
    const n = this.items.length; this.items.push({ sc: this.known?.[n] ?? { raw: meshSd(s, { ...o, cell: Math.min((o.shell ?? 1) / 2, o.cell * (1 + (this.cells - 1) * clamp((o.cell - 0.0032) / 0.0055, 0.06, 1))) }) }, p, skin, seed: n * 3.7 });
    if (solid) this.occ.push(s);
    return this;
  }
  /** Its loose parts, each a bone after the skeleton's own. */
  readonly loose: Loose[] = [];
  hang(l: Loose): number { return this.bones + this.loose.push(l) - 1; }
  /** Something that only shades its neighbours. */
  shadow(s: Sd): this { this.occ.push(s); return this; }
  /** Add ready triangles (eyelids and other things built on their own grid). */
  raw(raw: Raw, p: Paint, skin: Skin | null = null): this { this.items.push({ sc: { raw, own: true }, p, skin, seed: this.items.length * 3.7 }); return this; }

  /** Add a trim swept along an edge. Worked out once per figure, then only repainted. */
  line(make: () => Raw, p: Paint, skin: Skin | null = null): this { if (tape?.play) return this; const n = this.items.length; this.items.push({ sc: this.known?.[n] ?? { raw: make() }, p, skin, seed: n * 3.7 }); return this; }

  build(): THREE.BufferGeometry { return unbake(this.bake()); }
  /** The finished mesh as plain arrays (straight off the tape when one is playing). */
  bake(): Baked {
    if (tape?.play) return tape.out[tape.at++]!;
    const occ = this.occ.length ? un(...this.occ) : null, skinned = this.items.some((i) => i.skin);
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], surf: number[] = [], gr: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
    const c: RGB = [0, 0, 0], w: W = { i: [0, 0, 0, 0], w: [1, 0, 0, 0] };
    for (const { sc, p, skin, seed } of this.items) {
      const raw = sc.raw, { pos: P, nor: N } = raw; let I = raw.idx; const base = rgb(p.col), g = p.grain ?? [0, 0, 0, 0], u4 = typeof p.uv === 'object' ? p.uv : ([p.uv ?? 8, p.uv ?? 8, p.uv ?? 8, p.uv ?? 8] as const);
      const cols = new Float32Array(raw.n * 3), ws: Float32Array | null = skin ? new Float32Array(raw.n * 8) : null, rg = new Float32Array(raw.n);
      const ao = (sc.ao ??= new Float32Array(raw.n).fill(-1)), edge = (sc.edge ??= new Float32Array(raw.n).fill(-9));
      // 1. the paint itself
      for (let v = 0; v < raw.n; v++) {
        const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
        c[0] = base[0]; c[1] = base[1]; c[2] = base[2];
        p.tint?.(x, y, z, N[v * 3]!, N[v * 3 + 1]!, N[v * 3 + 2]!, c);
        if (p.mot) scale(c, 1 + p.mot * (noise(x * 22 + seed, y * 22, z * 22) * 0.6 + noise(x * 60, y * 60 + seed, z * 60) * 0.4));
        cols[v * 3] = c[0]; cols[v * 3 + 1] = c[1]; cols[v * 3 + 2] = c[2];
        if (ws) { skin!(x, y, z, w); for (let j = 0; j < 4; j++) { ws[v * 8 + j] = w.i[j]!; ws[v * 8 + 4 + j] = w.w[j]!; } }
      }
      // 2. keep corners, creases, painted edges and the places that bend (so a trim and its cloth bend alike); let go of the other triangles
      if (thin && !sc.own && raw.n > 60) {
        const A = new Float32Array(raw.n * 8); for (let v = 0; v < raw.n; v++) { for (let j = 0; j < 3; j++) { A[v * 8 + j] = N[v * 3 + j]!; A[v * 8 + 3 + j] = Math.sqrt(clamp(cols[v * 3 + j]!, 0, 1)); } if (ws) for (let j = 0; j < 4; j++) { const b = ws[v * 8 + j]!, k = ws[v * 8 + 4 + j]!; A[v * 8 + 6]! += k * ((b * 0.618) % 1); A[v * 8 + 7]! += k * ((b * 0.7549) % 1); } }
        I = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, 8, [0.0035, 0.0035, 0.0035, 0.009, 0.009, 0.009, BENDS, BENDS], null, 0, this.err * (p.fine ?? 1), ['ErrorAbsolute'])[0];
      }
      // 3. shade what is left: soft shadow in the creases, rubbed edges, and which bones move it
      const done = new Uint8Array(raw.n);
      for (let q = 0; q < I.length; q++) {
        const v = I[q]!; if (done[v]) continue; done[v] = 1;
        const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, nx = N[v * 3]!, ny = N[v * 3 + 1]!, nz = N[v * 3 + 2]!; let a = 1;
        c[0] = cols[v * 3]!; c[1] = cols[v * 3 + 1]!; c[2] = cols[v * 3 + 2]!;
        if (occ) {
          if (ao[v]! < 0) { let o = 0; for (const [h, k] of AO) o += Math.max(0, h - occ.f(x + nx * h, y + ny * h, z + nz * h)) / h * k; ao[v] = o; }
          a = clamp(1 - ao[v]! * (p.ao ?? 1), 0.12, 1);
          if (p.worn) { // rubbed edges: the surface falls away on every side
            if (edge[v]! < -8) { const h = 0.007, f = occ.f; edge[v] = (f(x + h, y, z) + f(x - h, y, z) + f(x, y + h, z) + f(x, y - h, z) + f(x, y, z + h) + f(x, y, z - h)) / (6 * h); }
            const k = clamp((edge[v]! - 0.17) * 3.2, -0.6, 1) * p.worn;
            if (k > 0) { const w2 = k * (0.7 + 0.5 * noise(x * 90, y * 90, z * 90)); blend(c, [Math.min(1, c[0] * 2 + 0.07), Math.min(1, c[1] * 2 + 0.06), Math.min(1, c[2] * 2 + 0.05)], clamp(w2, 0, 1)); } else scale(c, 1 + k);
            rg[v] = -k * 0.12;
          }
        }
        cols[v * 3] = c[0] * mix(1, a, 0.9); cols[v * 3 + 1] = c[1] * a; cols[v * 3 + 2] = c[2] * a; // creases go warm-dark rather than grey
      }
      // flat-projected texture coordinates per triangle, along whichever axis it faces most
      const seen = new Map<number, number>();
      const s4 = [p.rough ?? 0.8, p.metal ?? 0, p.emi ?? 0, p.soft ? p.soft : -(p.fuzz ?? 0)] as const;
      const vert = (v: number, ax: number): number => {
        const k = v * 3 + ax; let q = seen.get(k); if (q !== undefined) return q;
        q = pos.length / 3; seen.set(k, q);
        const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
        pos.push(x, y, z); nor.push(N[v * 3]!, N[v * 3 + 1]!, N[v * 3 + 2]!);
        if (ax === 0) uv.push(z * u4[0], y * u4[1]); else if (ax === 1) uv.push(x * u4[2], z * u4[3]); else uv.push(x * u4[0], y * u4[1]);
        col.push(cols[v * 3]!, cols[v * 3 + 1]!, cols[v * 3 + 2]!); surf.push(clamp(s4[0] + rg[v]!, 0.06, 1), s4[1], s4[2], s4[3]); gr.push(...g);
        if (skinned) { if (ws) { for (let j = 0; j < 4; j++) { si.push(ws[v * 8 + j]!); sw.push(ws[v * 8 + 4 + j]!); } } else { si.push(0, 0, 0, 0); sw.push(1, 0, 0, 0); } }
        return q;
      };
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t]!, b = I[t + 1]!, d = I[t + 2]!;
        const nx = Math.abs(N[a * 3]! + N[b * 3]! + N[d * 3]!), ny = Math.abs(N[a * 3 + 1]! + N[b * 3 + 1]! + N[d * 3 + 1]!), nz = Math.abs(N[a * 3 + 2]! + N[b * 3 + 2]! + N[d * 3 + 2]!);
        const ax = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
        idx.push(vert(a, ax), vert(b, ax), vert(d, ax));
      }
    }
    if (this.key) { kept.set(this.key, this.items.map((i) => i.sc)); while (kept.size > KEEP) kept.delete(kept.keys().next().value!); }
    const F = (a: number[]): Float32Array<ArrayBuffer> => new Float32Array(a), d: Baked = { pos: F(pos), nor: F(nor), uv: F(uv), col: F(col), surf: F(surf), gr: F(gr), si: skinned ? new Uint16Array(si) : null, sw: skinned ? F(sw) : null, idx: new Uint32Array(idx) };
    tape?.out.push(d); return d;
  }
}
const AO: [number, number][] = [[0.006, 0.16], [0.016, 0.24], [0.04, 0.3], [0.09, 0.26]];
export type { Dens, Fn, MeshOpt, Raw, Sd };
