// Shared helpers for the 3D table: cached materials/geometries, canvas textures, hex ↔ world, easing.
import * as THREE from 'three';
import type { Hex } from '../core/types';

/** Table felt surface height (world y). */
export const TABLE_Y = 0.8;
/** Hex circumradius in world units (pointy-top). A radius-3 board spans ~1.2 m. */
export const HEX = 0.1;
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
  return { q: rx, r: rz };
}

/** World angle of a seat (seat 0 at +z, going round). */
export const seatAngle = (s: number): number => (s * Math.PI) / 2;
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

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = 1): THREE.CanvasTexture {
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
