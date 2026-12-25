// Shared helpers for the 3D table: cached materials/geometries, canvas textures, hex ↔ world, easing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Hex, Pos, TileDef } from '../core/types';
import { localSpaces, regionAt, spaceWorld } from '../core/spaces';

// three's bump code divides by a surface's slope across the screen. Some graphics report a slope of exactly zero on big
// triangles; the broken numbers then spread through the picture the room is reflected from and turn everything black.
THREE.ShaderChunk.bumpmap_pars_fragment = THREE.ShaderChunk.bumpmap_pars_fragment
  .replace('normalize( dFdx( surf_pos.xyz ) )', 'normalize( dFdx( surf_pos.xyz ) + vec3( 0.0, 0.0, 1e-12 ) )')
  .replace('normalize( dFdy( surf_pos.xyz ) )', 'normalize( dFdy( surf_pos.xyz ) + vec3( 0.0, 0.0, 1e-12 ) )')
  .replace('normalize( abs( fDet ) * surf_norm - vGrad )', 'normalize( ( abs( fDet ) + 1e-6 ) * surf_norm - vGrad )');

/** Table felt surface height (world y). */
export const TABLE_Y = 0.8;
/** Hex circumradius in world units (pointy-top). A radius-3 board spans ~1.45 m. */
export const HEX = 0.12;
/** Props, pieces and tokens were modelled for HEX = 0.1; scale them with the board. */
export const BOARD_K = HEX / 0.1;
/** Seats sit this far from the table centre. */
export const SEAT_R = 1.45;

const SQ3 = Math.sqrt(3);
export function hexToWorld(h: Hex, out: THREE.Vector3, y = TABLE_Y): THREE.Vector3 {
  return out.set(HEX * SQ3 * (h.q + h.r / 2), y, HEX * 1.5 * h.r);
}
export function worldToHex(x: number, z: number): Hex {
  const q = (SQ3 / 3 * x - z / 3) / HEX;
  const r = (2 / 3 * z) / HEX;
  // cube rounding
  let rx = Math.round(q), rz = Math.round(r);
  const ry = Math.round(-q - r);
  const dx = Math.abs(rx - q), dy = Math.abs(ry - (-q - r)), dz = Math.abs(rz - r);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy <= dz) rz = -rx - ry;
  return { q: rx + 0, r: rz + 0 }; // + 0 turns -0 into 0
}

type SpaceDef = Pick<TileDef, 'id'> & { spaces?: number };
/** A space's spot on the board (world x/z at height y), from src/core/spaces.ts in hex units × HEX. */
export function spaceToWorld(p: Pos, def: SpaceDef, out: THREE.Vector3, y = TABLE_Y): THREE.Vector3 {
  const w = spaceWorld(p, def);
  return out.set(w.x * HEX, y, w.y * HEX);
}

/**
 * The space nearest to world (x, z) on the tile under it or a neighbour (null off the board). `defOf` gives the tile
 * def at a hex (undefined = no tile there); `ok` filters which spaces count (e.g. only face-up or highlighted ones).
 */
export function nearestSpace(x: number, z: number, defOf: (h: Hex) => SpaceDef | undefined, ok?: (p: Pos) => boolean): { pos: Pos; d: number } | null {
  const c = worldToHex(x, z);
  let best: { pos: Pos; d: number } | null = null;
  for (const [dq, dr] of [[0, 0], [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]] as const) {
    const h = { q: c.q + dq, r: c.r + dr };
    const def = defOf(h);
    if (!def) continue;
    const n = localSpaces(def).length;
    for (let s = 0; s < n; s++) {
      const p = { q: h.q, r: h.r, s };
      if (ok && !ok(p)) continue;
      const w = spaceWorld(p, def);
      const d = Math.hypot(w.x * HEX - x, w.y * HEX - z);
      if (!best || d < best.d) best = { pos: p, d };
    }
  }
  return best;
}

/** The seat the camera sits at. The two side seats are pulled round toward the far side of the table (from this
 *  seat's point of view) so every other player's head and shoulders are in the seated view. */
let viewSeat = 0;
export const SIDE_TILT = (40 * Math.PI) / 180;
export function setViewSeat(s: number): void { viewSeat = ((s % 4) + 4) % 4; }
/** World angle of a seat (seat 0 at +z, going round; side seats tilted toward the far side of the view seat). */
export const seatAngle = (s: number): number => {
  const rel = (((s - viewSeat) % 4) + 4) % 4;
  return (s * Math.PI) / 2 + (rel === 1 ? SIDE_TILT : rel === 3 ? -SIDE_TILT : 0);
};
/** Seat-local → world (local +z points at the table centre, origin at the seat). */
export function seatToWorld(seat: number, lx: number, ly: number, lz: number, out: THREE.Vector3): THREE.Vector3 {
  const a = seatAngle(seat);
  const px = Math.sin(a) * SEAT_R, pz = Math.cos(a) * SEAT_R;
  const phi = a + Math.PI; // group rotation.y
  const c = Math.cos(phi), s = Math.sin(phi);
  // rotate (lx, lz) about y by phi: x' = x cos + z sin ; z' = -x sin + z cos
  return out.set(px + lx * c + lz * s, ly, pz - lx * s + lz * c);
}

// ---------------------------------------------------------------------------------------------------------------
// Material cache (shared across the whole scene; never disposed until Table.dispose)

const mats = new Map<string, THREE.Material>();
export function mat(color: number, opts: { rough?: number; metal?: number; emissive?: number; ei?: number; flat?: boolean; side?: THREE.Side } = {}): THREE.MeshStandardMaterial {
  const k = `${color}|${opts.rough ?? 0.75}|${opts.metal ?? 0}|${opts.emissive ?? 0}|${opts.ei ?? 1}|${opts.flat ? 1 : 0}|${opts.side ?? 0}`;
  let m = mats.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0, emissive: opts.emissive ?? 0,
      emissiveIntensity: opts.ei ?? 1, flatShading: !!opts.flat, side: opts.side ?? THREE.FrontSide,
    });
    mats.set(k, m);
  }
  return m;
}
const geos = new Map<string, THREE.BufferGeometry>();
export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key) as T | undefined;
  if (!g) { g = make(); geos.set(key, g); }
  return g;
}
export function disposeCaches(): void {
  for (const m of mats.values()) { const sm = m as THREE.MeshStandardMaterial; sm.map?.dispose(); m.dispose(); }
  for (const g of geos.values()) g.dispose();
  mats.clear(); geos.clear();
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, parent?: THREE.Object3D, shadow = true): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow; o.receiveShadow = true;
  parent?.add(o);
  return o;
}

/** Merge the static meshes under `root` into one mesh per material (fewer draw calls, shadow pass included).
 *  Meshes flagged `userData.dynamic` (or under such an ancestor), hidden ones, multi-material and mirrored ones are
 *  left alone. Merged meshes are flagged `userData.merged` so their own geometry can be disposed on rebuild. */
export function mergeStatic(root: THREE.Object3D, minCount = 2): void {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, { m: THREE.Material; cast: boolean; list: THREE.Mesh[] }>();
  const skip = (o: THREE.Object3D): boolean => {
    for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) if (p.userData.dynamic || !p.visible) return true;
    return false;
  };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material) || m.children.length || m.userData.merged || skip(m)) return;
    const g = m.geometry;
    if (!g.attributes.position || !g.attributes.normal || !g.attributes.uv || m.matrixWorld.determinant() < 0) return;
    const k = `${m.material.uuid}|${m.castShadow ? 1 : 0}`;
    let e = groups.get(k);
    if (!e) { e = { m: m.material, cast: m.castShadow, list: [] }; groups.set(k, e); }
    e.list.push(m);
  });
  const mtx = new THREE.Matrix4();
  for (const e of groups.values()) {
    if (e.list.length < minCount) continue;
    const parts: THREE.BufferGeometry[] = [];
    for (const m of e.list) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n);
      g.morphAttributes = {};
      g.clearGroups();
      g.applyMatrix4(mtx.multiplyMatrices(inv, m.matrixWorld));
      parts.push(g);
    }
    const merged = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    if (!merged) continue;
    for (const m of e.list) m.parent?.remove(m);
    const out = new THREE.Mesh(merged, e.m);
    out.castShadow = e.cast; out.receiveShadow = true; out.userData.merged = true;
    root.add(out);
  }
}
/** A clone of a standard material with a soft fresnel rim light (for your own piece). Caller owns (disposes) it. */
export function rimMaterial(base: THREE.MeshStandardMaterial, rim: number, strength: number): THREE.MeshStandardMaterial {
  const m = base.clone();
  const u = { value: new THREE.Color(rim).multiplyScalar(strength) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = u;
    sh.fragmentShader = `uniform vec3 uRim;\n${sh.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight += uRim * pow(1.0 - saturate(dot(normal, geometryViewDir)), 2.2);\n#include <opaque_fragment>')}`;
  };
  m.customProgramCacheKey = () => 'wl-rim';
  m.userData.rim = u;
  return m;
}

/** Dispose the geometry of merged meshes under root (shared cached geometry is left for disposeCaches). */
export function disposeMerged(root: THREE.Object3D): void {
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.merged) m.geometry.dispose(); });
}

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = 1): THREE.CanvasTexture {
  if (typeof document === 'undefined') return new THREE.Texture() as THREE.CanvasTexture; // in a worker: only the shapes matter there
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}

/** Deterministic hash → [0,1). */
export function hash(a: number, b: number, c = 0): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const easeOut = (t: number): number => 1 - (1 - clamp(t, 0, 1)) ** 3;
/** Frame-rate independent damping factor. */
export const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
export const hexStr = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export const reducedMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A tiny tween runner: every animation in the scene is a function of time that returns true when finished. */
export type Anim = (dt: number) => boolean;

/** The space whose painted region lies under world (x, z) (null off the board / on a tile `defOf` skips). */
export function spaceUnder(x: number, z: number, defOf: (h: Hex) => SpaceDef | undefined): Pos | null {
  const h = worldToHex(x, z);
  const def = defOf(h);
  if (!def) return null;
  const cx = HEX * SQ3 * (h.q + h.r / 2), cz = HEX * 1.5 * h.r;
  const s = regionAt(def, (x - cx) / HEX, (z - cz) / HEX);
  return s < 0 ? null : { q: h.q, r: h.r, s };
}
