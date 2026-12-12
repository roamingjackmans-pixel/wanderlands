// Painted spaces: each face-up tile's top is a canvas with its terrain painting, the curvy borders of its regions
// (src/core/spaces.ts regionAt), a soft red (slow) or green (wild) band inside special regions, and small round emblem
// badges for what each space holds (city, shop, wild, crypt, enemy lair). A per-tile region data texture drives the
// highlight overlay (gold tint + glowing edge on reachable regions, a pale glow on the hovered one).
//
// Texture layout (tile top and overlay share it): canvas x → world +x, canvas y → world +z, over the tile's square
// [-TILE_R, TILE_R]²; so canvas "up" points away from seat 0 and badges read upright from there.
import * as THREE from 'three';
import type { EnemyDef, SpaceIcon, TileDef } from '../core/types';
import { insideHex, localSpaces, regionAt, regionField, spaceFeatures, type SpaceFeature } from '../core/spaces';
import { badgeFace, classBody, drawEnemyIcon, type ClassSymbol } from './classIcons';

/** Region raster size (per tile) and painted top texture size. */
export const RN = 256;
const TOP = 512;

type TileLike = Pick<TileDef, 'id'> & { spaces?: number };
export interface RegionMap {
  /** region per cell (-1 outside), row j ↔ world z, column i ↔ world x */
  reg: Int8Array;
  /** cells to the nearest cell of another region (or outside), capped at 255 */
  dist: Uint8Array;
  /** badge anchor per space, in hex units (inside its region, clear of the piece standing at the centre) */
  badges: { x: number; y: number }[];
}

const maps = new Map<string, RegionMap>();
/** The raster of a tile's regions (N×N; 64 is plenty for badge anchors); `rh` = the drawn tile radius in hex units. Cached. */
export function regionMap(def: TileLike, rh: number, N = RN): RegionMap {
  const k = `${def.id}|${def.spaces ?? ''}|${rh}|${N}`;
  const hit = maps.get(k);
  if (hit) return hit;
  const reg = new Int8Array(N * N), dist = new Uint8Array(N * N);
  const toHex = (i: number) => (-1 + ((i + 0.5) * 2) / N) * rh;
  // cells off the drawn tile (it is a little smaller than the hex) count as outside, so bands follow its edge too
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) reg[j * N + i] = insideHex(toHex(i) / rh, toHex(j) / rh, 0.012) ? regionAt(def, toHex(i), toHex(j)) : -1;
  // chamfer distance to a cell of another region
  const D = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const r = reg[j * N + i]!;
    let edge = r < 0;
    if (!edge) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= N || jj >= N || reg[jj * N + ii] !== r) { edge = true; break; }
    }
    D[j * N + i] = edge ? 0 : 1e9;
  }
  const relax = (i: number, j: number, di: number, dj: number, c: number) => {
    const ii = i + di, jj = j + dj;
    if (ii < 0 || jj < 0 || ii >= N || jj >= N) return;
    const v = D[jj * N + ii]! + c;
    if (v < D[j * N + i]!) D[j * N + i] = v;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { relax(i, j, -1, 0, 1); relax(i, j, 0, -1, 1); relax(i, j, -1, -1, 1.414); relax(i, j, 1, -1, 1.414); }
  for (let j = N - 1; j >= 0; j--) for (let i = N - 1; i >= 0; i--) { relax(i, j, 1, 0, 1); relax(i, j, 0, 1, 1); relax(i, j, 1, 1, 1.414); relax(i, j, -1, 1, 1.414); }
  for (let x = 0; x < N * N; x++) dist[x] = Math.min(255, Math.round(D[x]!));
  // badge anchors: near the centre, toward the viewer (+z) first, inside the region with room around it
  const cell = (h: number) => Math.max(0, Math.min(N - 1, Math.floor(((h / rh + 1) / 2) * N)));
  const need = Math.round((0.1 / (2 * rh)) * N);
  const dirs = [90, 55, 125, 20, 160, 0, 180, -35, -145, -90].map((d) => (d * Math.PI) / 180);
  const badges = localSpaces(def).map((c, s) => {
    let best = { x: c.x, y: c.y + 0.2 }, bestRoom = -1;
    for (const off of [0.21, 0.17, 0.25]) for (const a of dirs) {
      const x = c.x + Math.cos(a) * off, y = c.y + Math.sin(a) * off;
      const at = cell(y) * N + cell(x);
      if (reg[at] !== s) continue;
      const room = dist[at]!;
      if (room >= need) return { x, y };
      if (room > bestRoom) { bestRoom = room; best = { x, y }; }
    }
    return best;
  });
  const m = { reg, dist, badges };
  maps.set(k, m);
  return m;
}

// ---------------------------------------------------------------------------------------------------- badges
type Badge = SpaceIcon | 'shop' | 'lair';
const BADGE_BG: Record<Exclude<Badge, 'lair'>, string> = { town: '#e0b85a', shop: '#4aa89a', wild: '#6aa84a', crypt: '#8a76b8' };
function drawBadge(c: CanvasRenderingContext2D, b: Badge, x: number, y: number, r: number, lairBody?: ClassSymbol): void {
  // an enemy lair: the shared class badge (the omen cards and the HUD paint the very same one)
  if (b === 'lair') { drawEnemyIcon(c, lairBody, x, y, r); return; }
  c.save();
  // rim, face and a little bevel highlight
  badgeFace(c, x, y, r, BADGE_BG[b], 'rgba(255,240,200,0.7)');
  const ink = '#24160a';
  c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round';
  switch (b) {
    case 'town': // a walled city: two houses and a tall tower with a pennant
      c.beginPath(); c.moveTo(-18, 14); c.lineTo(-18, 0); c.lineTo(-11, -7); c.lineTo(-4, 0); c.lineTo(-4, 14); c.fill();
      c.beginPath(); c.moveTo(4, 14); c.lineTo(4, 2); c.lineTo(11, -5); c.lineTo(18, 2); c.lineTo(18, 14); c.fill();
      c.fillRect(-4, -8, 8, 22); c.beginPath(); c.moveTo(-6, -8); c.lineTo(0, -19); c.lineTo(6, -8); c.fill();
      c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -19); c.lineTo(0, -24); c.stroke(); c.beginPath(); c.moveTo(0, -24); c.lineTo(7, -22); c.lineTo(0, -20); c.fill();
      c.fillStyle = BADGE_BG.town; c.fillRect(-1.5, 6, 3, 8); c.fillRect(-13, 4, 3, 3); c.fillRect(10, 6, 3, 3);
      break;
    case 'shop': // a market stall: striped awning, counter and a coin
      c.fillRect(-16, -2, 32, 4); c.fillRect(-14, 2, 3, 13); c.fillRect(11, 2, 3, 13); c.fillRect(-15, 8, 30, 3);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f4ead0' : '#b03a2a'; c.beginPath(); c.moveTo(-16 + i * 8, -2); c.lineTo(-14 + i * 8, -14); c.lineTo(-6 + i * 8, -14); c.lineTo(-8 + i * 8, -2); c.closePath(); c.fill(); }
      c.fillStyle = '#f0c040'; c.beginPath(); c.arc(0, 5, 5, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#7a5410'; c.lineWidth = 1.2; c.stroke();
      break;
    case 'wild': // a compass star with a paw print at its heart
      c.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 8 : 21; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill();
      c.fillStyle = BADGE_BG.wild; c.beginPath(); c.ellipse(0, 3, 5, 4, 0, 0, Math.PI * 2); c.fill();
      for (const [px, py] of [[-5, -3], [-1.8, -6], [1.8, -6], [5, -3]]) { c.beginPath(); c.arc(px!, py!, 1.7, 0, Math.PI * 2); c.fill(); }
      break;
    case 'crypt': // an arched tomb door with a skull above it
      c.beginPath(); c.moveTo(-13, 17); c.lineTo(-13, 0); c.arc(0, 0, 13, Math.PI, 0); c.lineTo(13, 17); c.closePath(); c.fill();
      c.fillStyle = BADGE_BG.crypt; c.beginPath(); c.moveTo(-7, 17); c.lineTo(-7, 3); c.arc(0, 3, 7, Math.PI, 0); c.lineTo(7, 17); c.closePath(); c.fill();
      c.fillStyle = '#f4ead0'; c.beginPath(); c.arc(0, -9, 6, 0, Math.PI * 2); c.fill(); c.fillRect(-3.5, -5, 7, 4);
      c.fillStyle = '#24160a'; c.beginPath(); c.arc(-2.3, -9.5, 1.6, 0, Math.PI * 2); c.arc(2.3, -9.5, 1.6, 0, Math.PI * 2); c.fill();
      break;
  }
  c.restore();
}

const LEVEL_PIP = ['#6aa84a', '#d9b44a', '#d9822b', '#c0392b'];
function levelPip(c: CanvasRenderingContext2D, x: number, y: number, r: number, level: number): void {
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = LEVEL_PIP[Math.min(LEVEL_PIP.length, Math.max(1, level)) - 1]!; c.fill();
  c.lineWidth = Math.max(1.5, r * 0.2); c.strokeStyle = '#24160a'; c.stroke();
  c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold ${Math.round(r * 1.55)}px Georgia, serif`;
  c.fillText(String(level), x, y + r * 0.08);
  c.restore();
}

function badgesOf(f: SpaceFeature): Badge[] {
  const out: Badge[] = [];
  if (f.icon) out.push(f.icon);
  if (f.shop) out.push('shop');
  if (f.lair) out.push('lair');
  return out.slice(0, 2);
}

// ---------------------------------------------------------------------------------------------------- tile top
/**
 * The painted top of a face-up tile: terrain painting, region borders (curvy cream lines), slow / wild bands just
 * inside a region's edge, and each space's emblem badges. `terrain` is the terrain painting to start from.
 */
export function paintTileTop(def: TileDef, terrain: HTMLCanvasElement, rh: number, enemies: Record<string, EnemyDef> | undefined, level = 0): THREE.CanvasTexture {
  const m = regionMap(def, rh), anchors = regionMap(def, rh, 64).badges;
  const feats = spaceFeatures(def);
  const cv = document.createElement('canvas'); cv.width = cv.height = TOP;
  const c = cv.getContext('2d')!;
  c.drawImage(terrain, 0, 0, TOP, TOP);
  // borders and bands, painted per pixel at full resolution from the exact distance to the nearest border
  // (regionField), so the curvy lines come out smooth and anti-aliased instead of stepped
  const oc = document.createElement('canvas'); oc.width = oc.height = TOP;
  const o = oc.getContext('2d')!;
  const img = o.createImageData(TOP, TOP), px = img.data;
  const pxHex = (2 * rh) / TOP; // one pixel in hex units
  const LINE = 1.25; // half-width of the cream line, in pixels
  const SQ3 = Math.sqrt(3);
  const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
  for (let j = 0; j < TOP; j++) for (let i = 0; i < TOP; i++) {
    const x = (-1 + ((i + 0.5) * 2) / TOP) * rh, y = (-1 + ((j + 0.5) * 2) / TOP) * rh;
    // distance to the drawn tile's outline (pointy-top hex of radius rh), in pixels; skip outside it
    const ax = Math.abs(x), ay = Math.abs(y);
    const edge = Math.min((SQ3 / 2) * rh - ax, (rh - ay - ax / SQ3) * (SQ3 / 2)) / pxHex;
    if (edge < -1) continue;
    const { r, gap } = regionField(def, x, y);
    const g = gap / pxHex; // pixels to the nearest inner border
    const inTile = clamp01(edge + 0.5);
    let R = 0, G = 0, B = 0, A = 0;
    // inner band: red = slow ground (costs 2 to enter), green = wild ground (+1 Wildmagic), along the region's edge
    const gr = feats[r]?.ground ?? 'normal';
    const band = Math.min(g, edge) * (RN / TOP) * 1.0; // same reach as before (≈9 region cells)
    if (gr !== 'normal') {
      // the whole region reads as special ground: a tint with a pattern (stripes = slow, swirls = wild), then a strong
      // band along its own edge, so nobody mistakes which side of a border it belongs to
      if (gr === 'slow') { R = 214; G = 52; B = 36; } else { R = 70; G = 214; B = 80; }
      const pat = gr === 'slow'
        ? (((i + j) % 14) < 4 ? 0.2 : 0)
        : (Math.sin(i * 0.21 + Math.sin(j * 0.17) * 2.2) * Math.sin(j * 0.19 + Math.sin(i * 0.13) * 2) > 0.55 ? 0.18 : 0);
      A = 0.16 + pat;
      if (band <= 9) A = Math.max(A, band <= 1 ? 0.95 : 0.85 * (1 - (band - 1) / 8) ** 1.5);
    }
    // a soft dark groove beside the line (normal ground only, not along the tile's outer edge)
    if (gr === 'normal' && edge > 4) {
      const groove = 0.35 * clamp01(1 - (g - LINE) / 3) * clamp01(g - LINE + 1);
      if (groove > A) { R = 30; G = 18; B = 8; A = groove; }
    }
    // the cream border line, anti-aliased (inner borders only)
    const line = clamp01(LINE + 0.5 - g) * clamp01(edge - 1);
    if (line > 0) {
      const k = line;
      R = Math.round(R * (1 - k) + 250 * k); G = Math.round(G * (1 - k) + 238 * k); B = Math.round(B * (1 - k) + 210 * k);
      A = A + (1 - A) * k;
    }
    A *= inTile;
    if (A <= 0) continue;
    const at = (j * TOP + i) * 4;
    px[at] = R; px[at + 1] = G; px[at + 2] = B; px[at + 3] = Math.round(A * 255);
  }
  o.putImageData(img, 0, 0);
  c.drawImage(oc, 0, 0);
  // badges
  const toPx = (h: number) => ((h / rh + 1) / 2) * TOP;
  const R0 = (0.085 / (2 * rh)) * TOP;
  anchors.forEach((b, s) => {
    const f = feats[s];
    if (!f) return;
    // ground badge: a red "2" boot-step for slow ground, a green "+1" swirl for wildmagic ground, beside the others
    if (f.ground !== 'normal') {
      const gx = toPx(b.x), gy = toPx(b.y) - R0 * 2.05, gr = R0 * 0.72;
      c.save();
      c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2);
      c.fillStyle = f.ground === 'slow' ? '#b8321f' : '#2f9e46'; c.fill();
      c.lineWidth = Math.max(1.5, gr * 0.16); c.strokeStyle = '#fbeed2'; c.stroke();
      c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `bold ${Math.round(gr * 1.15)}px Georgia, serif`;
      c.fillText(f.ground === 'slow' ? '2' : '+1', gx, gy + gr * 0.06);
      c.restore();
    }
    const list = badgesOf(f);
    const r = list.length > 1 ? R0 * 0.86 : R0;
    list.forEach((k, i) => {
      const dx = list.length > 1 ? (i - 0.5) * r * 2.1 : 0;
      drawBadge(c, k, toPx(b.x) + dx, toPx(b.y), r, k === 'lair' && f.lair ? classBody(f.lair, enemies) : undefined);
      // towns and markets carry their encounter level (1 near the start, 4 at the border) in a small numbered pip
      if (level > 0 && (k === 'town' || k === 'shop')) levelPip(c, toPx(b.x) + dx + r * 0.95, toPx(b.y) - r * 0.8, r * 0.66, level);
    });
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function isOuter(m: RegionMap, i: number, j: number): boolean {
  for (const [di, dj] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= RN || jj >= RN || m.reg[jj * RN + ii]! < 0) return true; }
  return false;
}

// ---------------------------------------------------------------------------------------------------- highlight
/** Region ids (+1) and border distance as a texture for the highlight overlay (row 0 = +z edge, like the uv). */
export function regionTexture(def: TileLike, rh: number): THREE.DataTexture {
  const m = regionMap(def, rh);
  const data = new Uint8Array(RN * RN * 4);
  for (let jj = 0; jj < RN; jj++) for (let i = 0; i < RN; i++) {
    const src = (RN - 1 - jj) * RN + i, at = (jj * RN + i) * 4;
    data[at] = m.reg[src]! + 1; data[at + 1] = m.dist[src]!; data[at + 3] = 255;
  }
  const t = new THREE.DataTexture(data, RN, RN, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `
varying vec2 vUv;
uniform sampler2D uMap; uniform float uBits; uniform float uHover; uniform float uOp; uniform vec3 uCol;
void main() {
  vec4 t = texture2D(uMap, vUv);
  float idx = floor(t.r * 255.0 + 0.5) - 1.0;
  if (idx < 0.0) discard;
  float on = mod(floor(uBits / exp2(idx) + 0.001), 2.0);
  float hov = abs(idx - uHover) < 0.5 ? 1.0 : 0.0;
  if (on < 0.5 && hov < 0.5) discard;
  float d = t.g * 255.0;
  float edge = 1.0 - smoothstep(0.5, 4.0, d);
  float a = on * (0.2 + 0.8 * edge) * uOp + hov * (0.12 + 0.5 * edge);
  vec3 col = mix(uCol, vec3(1.0, 0.96, 0.85), hov * (1.0 - on * 0.5));
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}`;
/** One per tile (its own region texture and bits); the shader program is shared. */
export function highlightMaterial(map: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: map }, uBits: { value: 0 }, uHover: { value: -1 }, uOp: { value: 0.8 }, uCol: { value: new THREE.Color(0xffe27a) } },
  });
}
/** A flat hex (pointy along z) with uvs in the shared layout: u = (x/R + 1)/2, v = (1 - z/R)/2. */
export function hexTopGeometry(R: number): THREE.BufferGeometry {
  const g = new THREE.CircleGeometry(R, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  setTopUvs(g, R, () => true);
  return g;
}
/** Rewrite the uvs of vertices (picked by `pick`) into the shared top layout. */
export function setTopUvs(g: THREE.BufferGeometry, R: number, pick: (y: number) => boolean): void {
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (pick(p.getY(i))) uv.setXY(i, (p.getX(i) / R + 1) / 2, (1 - p.getZ(i) / R) / 2);
  uv.needsUpdate = true;
}
