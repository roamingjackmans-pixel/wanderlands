// Three rune dice: canvas-painted faces (a little standing figure with the body parts that face strikes painted in,
// and 1 or 2 gold stars; two faces are blank). A throw is simulated once when it starts
// (gravity, bounces on the felt, the board's edge and the table rim, dice knocking into each other, sliding and
// tipping flat), recorded at 120 Hz and played back. The rules engine already chose the faces: a constant body-frame
// turn between two flat orientations (a symmetry of the cube, so the motion looks the same) makes each die finish on
// its face. Dice can also wait on the table to be picked up, or sit in a hand being shaken (the Table drives that).
import * as THREE from 'three';
import type { DieFace } from '../core/types';
import { DIE_FACES } from '../data/balance';
import { BODY_COLORS, BODY_PATHS, ZONES } from '../ui/body';
import { SEAT_R, TABLE_Y, canvasTex, seatAngle, seatToWorld } from './util';

export const DIE = 0.044;

/** The body figure (src/ui/body.ts paths) at (x, y) top-left, scaled from its 100-unit box. */
function drawFigure(c: CanvasRenderingContext2D, f: DieFace, x: number, y: number, s: number, dark = false): void {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100);
  c.lineJoin = 'round';
  for (const z of ZONES) {
    const lit = f.zones.includes(z);
    for (const d of BODY_PATHS[z]) {
      const p = new Path2D(d);
      if (lit) {
        c.fillStyle = BODY_COLORS.lit; c.fill(p);
        c.strokeStyle = BODY_COLORS.litEdge; c.lineWidth = 3.2; c.stroke(p);
      } else {
        c.fillStyle = dark ? 'rgba(255,240,210,0.12)' : 'rgba(90,60,30,0.10)'; c.fill(p);
        c.strokeStyle = dark ? 'rgba(255,240,210,0.6)' : 'rgba(90,60,30,0.55)'; c.lineWidth = 2.4; c.stroke(p);
      }
    }
  }
  c.restore();
}
function drawStar(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.fillStyle = '#f2b51c'; c.strokeStyle = '#6a4304'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.stroke();
}
/** A die face painted on `bg` (the owner's dice colour): lighter in the middle, a darker rim. */
function drawFace(c: CanvasRenderingContext2D, f: DieFace, bg = 0xf4e8cc): void {
  const col = new THREE.Color(bg);
  const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
  const dark = lum < 0.45;
  const mid = col.clone().lerp(new THREE.Color(0xffffff), 0.12), rim = col.clone().multiplyScalar(0.8);
  const gr = c.createRadialGradient(64, 64, 10, 64, 64, 90); gr.addColorStop(0, `#${mid.getHexString()}`); gr.addColorStop(1, `#${rim.getHexString()}`);
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  c.strokeStyle = dark ? 'rgba(255,240,210,0.4)' : 'rgba(80,50,20,0.55)'; c.lineWidth = 5; c.strokeRect(6, 6, 116, 116);
  if (!f.stars) return; // a blank face: nothing to anyone
  drawFigure(c, f, 9, 9, 110, dark);
  for (let i = 0; i < f.stars; i++) drawStar(c, 103, 26 + i * 34, 16);
}
export function faceTexture(f: DieFace): THREE.CanvasTexture { return canvasTex(128, 128, (c) => drawFace(c, f)); }
/** All six faces in one 3×2 atlas so a die is one draw call (was six); 256 px a face so it stays crisp zoomed in. */
function atlasTexture(faces: DieFace[], bg?: number): THREE.CanvasTexture {
  return canvasTex(768, 512, (c) => faces.forEach((f, i) => { c.save(); c.translate((i % 3) * 256, Math.floor(i / 3) * 256); c.scale(2, 2); drawFace(c, f, bg); c.restore(); }));
}
/** One atlas per dice colour in use (at most the four seats' colours), made once each. */
const ATLASES = new Map<number, THREE.CanvasTexture>();
function atlasFor(bg: number): THREE.CanvasTexture {
  let t = ATLASES.get(bg);
  if (!t) { t = atlasTexture(DIE_FACES.slice(0, 6), bg); ATLASES.set(bg, t); }
  return t;
}

// BoxGeometry material order: +x, -x, +y, -y, +z, -z. Face i lives on side i. Rotation that brings side i up:
const UP_Q: THREE.Quaternion[] = [
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)),
  new THREE.Quaternion(),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
];
const Y = new THREE.Vector3(0, 1, 0);
const HALF = DIE / 2;
const HZ = 120, MAXN = 4 * HZ; // recorded samples per die (4 s at most)
const G = 6.2; // a little under real gravity: the throw reads at table scale
/** Dice bounce off the board's near edge (distance from the table centre) and the table rim. */
export const BOARD_R = 0.7, RIM_R = 1.0;
/** Seat-local depth of the near edge of the dice area (where your forearms lie). */
const NEAR_Z = 0.6;
/** Thrown dice always come to rest past your hands (they rest at seat-local z 0.7): a die still short of this keeps
 *  rolling forward. */
const LAND_Z = 0.84;
const FLOOR = TABLE_Y + HALF;
/** Board tiles are a raised surface the dice can land on (tile thickness, kept in step with board.ts TILE_H). */
const TILE_H = 0.016;
const TILE_FLOOR = FLOOR + TILE_H;
const MAXHITS = 24;
/** Held dice are drawn a little smaller: they are much nearer the eye than dice on the table. */
const HELD_K = 0.72;

type DieState = 'rest' | 'ready' | 'held' | 'fly' | 'home';
export type DiceHit = 'felt' | 'wood' | 'die';

/** Nearest orientation lying flat on the table (some side straight up), and which side that is. */
const tq = new THREE.Quaternion(), tv = new THREE.Vector3();
function nearestFlat(q: THREE.Quaternion, out: THREE.Quaternion): number {
  tv.copy(Y).applyQuaternion(tq.copy(q).invert());
  const ax = Math.abs(tv.x), ay = Math.abs(tv.y), az = Math.abs(tv.z);
  const side = ax >= ay && ax >= az ? (tv.x > 0 ? 0 : 1) : ay >= az ? (tv.y > 0 ? 2 : 3) : (tv.z > 0 ? 4 : 5);
  tq.copy(UP_Q[side]!).invert().premultiply(q); // q * UP^-1: a yaw times a small tilt
  tv.set(1, 0, 0).applyQuaternion(tq);
  out.setFromAxisAngle(Y, Math.atan2(-tv.z, tv.x)).multiply(UP_Q[side]!);
  return side;
}

interface Flight {
  n: number; t: number; delay: number;
  hits: number; hitI: number;
  endSide: number;
  face: number | null; // the face to finish on (null: not known yet, e.g. a guest's reroll waiting on the host)
  R: THREE.Quaternion; blend: number; // body-frame correction and how far it is blended in (late faces)
  hop: number; // 0..1 a little hop when the faces arrive after the dice already lay still
}

export class Dice {
  readonly group = new THREE.Group();
  readonly meshes: THREE.Mesh[] = [];
  private mats: THREE.MeshStandardMaterial[][] = [];
  private state: DieState[] = ['rest', 'rest', 'rest'];
  private flights: Flight[] = [0, 1, 2].map(() => ({ n: 0, t: 0, delay: 0, hits: 0, hitI: 0, endSide: 2, face: null, R: new THREE.Quaternion(), blend: 1, hop: 1 }));
  private buf = new Float32Array(3 * MAXN * 7);
  private hitBuf = new Float32Array(3 * MAXHITS * 3); // time, strength, kind (0 felt, 1 wood, 2 die)
  private selected = [false, false, false];
  private selectable = false;
  private jumpT = 1; private jumpAmp = 0;
  private tmpQ = new THREE.Quaternion(); private tmpQ2 = new THREE.Quaternion();
  private spin = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  private resolve: (() => void) | null = null;
  private safety = 0;
  /** A die hit something while flying: felt, wood (board edge / rim) or another die; strength 0..~2. */
  onHit?: (kind: DiceHit, strength: number) => void;
  faces = [2, 0, 1];
  seat = 0;
  /**
   * Board tiles in the way: is world (x, z) on a tile? If so, out gets the tile's centre (the die bounces away from
   * it). Set by the Table; without it the board's edge is a circle of BOARD_R.
   */
  blocked?: (x: number, z: number, out: THREE.Vector3) => boolean;
  /** Playback rate (reduced motion plays the tumble faster). */
  speed = 1;

  /** The dice colour of a seat (its avatar look); undefined: bone. */
  colorOf?: (seat: number) => number | undefined;
  private color = -1;
  /** Sliding back to rest after a roll: from where each die lay, with its face kept up. */
  private home = [0, 1, 2].map(() => ({ from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1 }));

  /** Paint the dice in this seat's colour (the dice move between seats). */
  private useSeat(seat: number): void {
    this.seat = seat;
    const col = this.colorOf?.(seat) ?? 0xf4e8cc;
    if (col === this.color) return;
    this.color = col;
    const tex = atlasFor(col);
    for (const ms of this.mats) for (const m of ms) { m.map = tex; m.needsUpdate = true; }
  }

  /** After a roll is accepted: every die slides (with a little hop) back to rest in front of its roller, face kept. */
  gather(): void {
    this.finishFlights();
    for (let i = 0; i < 3; i++) {
      if (this.state[i] !== 'rest') continue;
      const hm = this.home[i]!, m = this.meshes[i]!;
      hm.from.copy(m.position);
      this.restPos(this.seat, i, hm.to);
      if (hm.from.distanceToSquared(hm.to) < 1e-6) continue;
      hm.t = 0;
      this.state[i] = 'home';
    }
  }

  constructor() {
    const tex = atlasFor(0xf4e8cc);
    const g = new THREE.BoxGeometry(DIE, DIE, DIE);
    // side i (+x, -x, +y, -y, +z, -z) shows face i: remap its uvs into atlas cell i
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let side = 0; side < 6; side++) for (let k = 0; k < 4; k++) {
      const j = side * 4 + k, col = side % 3, row = Math.floor(side / 3);
      uv.setXY(j, (col + uv.getX(j)) / 3, (uv.getY(j) + 1 - row) / 2); // canvas row 0 is the top half (v 0.5..1)
    }
    g.clearGroups();
    for (let i = 0; i < 3; i++) {
      const ms = [new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffb040, emissiveIntensity: 0 })];
      const m = new THREE.Mesh(g, ms[0]!);
      m.castShadow = true; m.receiveShadow = true;
      m.userData.die = i;
      this.group.add(m); this.meshes.push(m); this.mats.push(ms);
    }
    this.color = 0xf4e8cc;
    this.placeRest(0);
  }

  /** Where die i rests in front of a seat. */
  restPos(seat: number, i: number, out: THREE.Vector3): THREE.Vector3 {
    // in the gap between your hands and the near edge of the board, so they sit above the bottom HUD bar
    return seatToWorld(seat, -0.09 + i * 0.09, TABLE_Y + DIE / 2, 0.73 + (i === 1 ? 0.02 : 0), out);
  }
  placeRest(seat: number): void {
    this.useSeat(seat);
    for (let i = 0; i < 3; i++) {
      const m = this.meshes[i]!;
      m.scale.setScalar(1);
      this.state[i] = 'rest';
      this.restPos(seat, i, m.position);
      m.quaternion.setFromAxisAngle(Y, i * 0.7 + seat).multiply(UP_Q[this.faces[i]! % 6]!);
    }
  }

  // ------------------------------------------------------------------------------------------------ hand throws
  /** Fresh roll by hand: every die waits on the table in front of `seat`, its result not shown yet. */
  ready(seat: number): void {
    this.finish();
    this.useSeat(seat);
    const at = this.freeSpot(seat);
    for (let i = 0; i < 3; i++) {
      const m = this.meshes[i]!;
      this.state[i] = 'ready';
      m.scale.setScalar(1);
      seatToWorld(seat, at.x - 0.052 + i * 0.052, FLOOR, at.z + (i === 1 ? 0.03 : 0), m.position);
      // leaning on an edge at a random angle so no face reads as a result
      m.quaternion.setFromAxisAngle(Y, i * 1.9 + Math.random()).multiply(this.tmpQ.setFromAxisAngle(this.spin[i % 2 ? 0 : 2]!, Math.PI / 4 + 0.15));
    }
  }
/** A clear patch of felt in front of a seat, between the hands and the board (seat-local x, z). */
  private freeSpot(seat: number): { x: number; z: number } {
    const v = new THREE.Vector3(), o = new THREE.Vector3();
    const clear = (x: number, z: number): boolean => {
      for (let dx = -0.09; dx <= 0.091; dx += 0.045) for (const dz of [-0.03, 0, 0.06]) {
        seatToWorld(seat, x + dx, 0, z + dz, v);
        if (this.blocked ? this.blocked(v.x, v.z, o) : Math.hypot(x + dx, z + dz - SEAT_R) < BOARD_R + HALF) return false;
      }
      return true;
    };
    for (let z = 0.7; z >= 0.62; z -= 0.02) for (const x of [0, -0.06, 0.06, -0.12, 0.12, -0.18, 0.18]) if (clear(x, z)) return { x, z };
    return { x: 0, z: 0.58 };
  }
  get isReady(): boolean { return this.state.includes('ready'); }
  readyIdx(): number[] { return [0, 1, 2].filter((i) => this.state[i] === 'ready'); }
  /** These dice are now in a hand (Table moves them with holdAt each frame). Any others still flying land now. */
  hold(idx: number[], seat: number): void {
    this.finishFlights();
    this.useSeat(seat);
    for (const i of idx) this.state[i] = 'held';
  }
  heldIdx(): number[] { return [0, 1, 2].filter((i) => this.state[i] === 'held'); }
  get isHeld(): boolean { return this.state.includes('held'); }
  /** Waiting for faces: dice in the air (or lying still) from a throw whose result has not arrived. */
  awaitingFaces(seat: number): boolean { return seat === this.seat && [0, 1, 2].some((i) => this.state[i] === 'fly' && this.flights[i]!.face === null); }
  get flying(): boolean { return this.state.includes('fly'); }

  /** Held dice: cupped round `anchor` (world), rattling with `shake` (0..1). `yaw` is the seat's world yaw. */
  holdAt(anchor: THREE.Vector3, yaw: number, shake: number, dt: number, t: number): void {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let j = 0;
    const n = this.state.filter((x) => x === 'held').length;
    for (let i = 0; i < 3; i++) {
      if (this.state[i] !== 'held') continue;
      const m = this.meshes[i]!;
      // a little pile: side by side, the third on top
      const ox = n === 1 ? 0 : j === 2 ? 0 : (j - 0.5) * DIE * HELD_K * 0.95;
      const oy = j === 2 ? DIE * HELD_K * 0.8 : 0, oz = j === 2 ? -DIE * HELD_K * 0.15 : (j ? 0.005 : -0.004);
      const jig = shake * 0.012;
      const jx = Math.sin(t * 41 + i * 2.1) * jig, jy = Math.abs(Math.sin(t * 33 + i * 1.3)) * jig * 1.3, jz = Math.sin(t * 37 + i * 4.7) * jig;
      const lx = ox + jx, lz = oz + jz;
      m.position.set(anchor.x + lx * c + lz * s, anchor.y + oy + jy, anchor.z - lx * s + lz * c);
      m.scale.setScalar(HELD_K);
      const rate = 1.2 + shake * 24;
      this.tmpQ.setFromAxisAngle(this.spin[(i + Math.floor(t * 3)) % 3]!, rate * dt);
      m.quaternion.premultiply(this.tmpQ).normalize();
      j++;
    }
  }

  /**
   * Throw these dice from where they are now with seat-local velocity `vel` (x right, y up, z toward the table
   * centre). `faces` (all three, as the engine has them) may be null: they land when setFaces arrives. Resolves once
   * every flying die lies still on its face.
   */
  launch(idx: number[], seat: number, vel: THREE.Vector3, faces: number[] | null, reduced: boolean): Promise<void> {
    this.useSeat(seat);
    if (faces) for (let i = 0; i < 3; i++) if (faces[i] !== undefined) this.faces[i] = faces[i]!;
    this.simulate(idx, seat, vel, reduced);
    idx.forEach((i, j) => {
      const f = this.flights[i]!;
      f.t = 0; f.delay = j * 0.025; f.hitI = 0; f.blend = 1; f.hop = 1;
      f.face = faces ? this.faces[i]! % 6 : null;
      if (f.face !== null) f.R.copy(UP_Q[f.endSide]!).invert().multiply(UP_Q[f.face]!); else f.R.identity();
      this.state[i] = 'fly';
      this.pose(i, f);
    });
    for (let i = 0; i < 3; i++) if (!idx.includes(i) && this.state[i] !== 'fly') this.state[i] = 'rest';
    this.safety = 7;
    return this.settled();
  }

  private settled(): Promise<void> {
    if (!this.flying) return Promise.resolve();
    const prev = this.resolve;
    return new Promise((res) => { this.resolve = () => { prev?.(); res(); }; });
  }

  /** The result arrived for dice thrown without one: blend each into its face (a hop if it already lies still). */
  setFaces(faces: number[], idx: number[]): Promise<void> {
    for (let i = 0; i < 3; i++) if (faces[i] !== undefined) this.faces[i] = faces[i]!;
    for (const i of idx) {
      const f = this.flights[i]!;
      if (this.state[i] !== 'fly' || f.face !== null) continue;
      f.face = this.faces[i]! % 6;
      f.R.copy(UP_Q[f.endSide]!).invert().multiply(UP_Q[f.face]!);
      const done = f.t - f.delay >= f.n / HZ;
      f.blend = 0; f.hop = done ? 0 : 1;
    }
    return this.settled();
  }

  /** Land a throw that never got its faces (the reroll was refused): the dice keep the faces they had. */
  cancelFlight(): void { void this.setFaces(this.faces, [0, 1, 2]); }

  /** Simulate the throw in the seat's frame and record world-space samples for each die in idx. */
  private simulate(idx: number[], seat: number, vel: THREE.Vector3, reduced: boolean): void {
    const n = idx.length;
    const phi = seatAngle(seat) + Math.PI, c = Math.cos(phi), s = Math.sin(phi);
    const spx = Math.sin(seatAngle(seat)) * SEAT_R, spz = Math.cos(seatAngle(seat)) * SEAT_R;
    const seatQ = new THREE.Quaternion().setFromAxisAngle(Y, phi), seatQi = seatQ.clone().invert();
    const P = idx.map((i) => { const w = this.meshes[i]!.position, dx = w.x - spx, dz = w.z - spz; return new THREE.Vector3(dx * c - dz * s, w.y, dx * s + dz * c); });
    const V = idx.map((_, j) => new THREE.Vector3(vel.x + (j - (n - 1) / 2) * 0.08 + (Math.random() - 0.5) * 0.06, vel.y * (0.85 + Math.random() * 0.3), vel.z * (0.88 + Math.random() * 0.24)));
    const Q = idx.map((i) => this.meshes[i]!.quaternion.clone().premultiply(seatQi));
    const sp = Math.hypot(vel.x, vel.z);
    const W = idx.map(() => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
      .multiplyScalar(5 + sp * 18 + Math.random() * 6).add(new THREE.Vector3(vel.z * 16, 0, -vel.x * 16)));
    const still = new Float32Array(n);
    const ground = new Uint8Array(n);
    const floorOf = new Float32Array(n).fill(FLOOR);
    const flat = new THREE.Quaternion(), dq = new THREE.Quaternion(), ax = new THREE.Vector3(), o = new THREE.Quaternion(), wc = new THREE.Vector3();
    const rest = reduced ? 0.2 : 0.34;
    const dt = 1 / HZ;
    for (const i of idx) this.flights[i]!.hits = 0;
    const hit = (j: number, t: number, str: number, kind: number): void => {
      const f = this.flights[idx[j]!]!;
      if (f.hits >= MAXHITS || str < 0.06) return;
      const b = (idx[j]! * MAXHITS + f.hits++) * 3;
      this.hitBuf[b] = t; this.hitBuf[b + 1] = str; this.hitBuf[b + 2] = kind;
    };
    let step = 0;
    for (; step < MAXN; step++) {
      const t = step * dt;
      let allStill = true;
      for (let j = 0; j < n; j++) {
        const p = P[j]!, v = V[j]!, q = Q[j]!, w = W[j]!;
        if (still[j]! >= 0.15) continue;
        allStill = false;
        v.y -= G * dt;
        p.addScaledVector(v, dt);
        const wl = w.length();
        if (wl > 1e-4) { dq.setFromAxisAngle(ax.copy(w).divideScalar(wl), wl * dt); q.premultiply(dq); }
        ground[j] = 0;
        // the felt, or the top of a board tile when the die is over one (dice may land out on the board)
        const onTile = !!this.blocked && this.overTile(p, c, s, spx, spz, wc);
        const floor = onTile ? TILE_FLOOR : FLOOR;
        floorOf[j] = floor;
        if (p.y <= floor) {
          p.y = floor;
          if (v.y < -0.22) {
            const str = -v.y;
            hit(j, t, str, 0);
            v.y = str * rest;
            v.x *= 0.78; v.z *= 0.78;
            // the edge that strikes first flips it over in the direction of travel
            w.multiplyScalar(0.5).add(ax.set(v.z * (28 + Math.random() * 20), (Math.random() - 0.5) * 10, -v.x * (28 + Math.random() * 20)));
          } else {
            v.y = 0; ground[j] = 1;
            const hs = Math.hypot(v.x, v.z);
            const dec = Math.max(0, hs - 1.2 * dt) / (hs || 1); // sliding friction
            v.x *= dec * (1 - 1.5 * dt); v.z *= dec * (1 - 1.5 * dt);
            if (p.z < LAND_Z) v.z = Math.max(v.z, 0.28); // short of your hands: it rolls on out past them
            w.multiplyScalar(Math.max(0, 1 - 10 * dt));
            // tip down onto the nearest flat side, harder as it slows
            nearestFlat(q, flat);
            q.slerp(flat, 1 - Math.exp(-(10 + 30 / (1 + hs * 12)) * dt));
          }
        }
        // the board's near edge and the table rim (centre at seat-local (0, SEAT_R))
        const dx = p.x, dz = p.z - SEAT_R, r = Math.hypot(dx, dz) || 1, nx = dx / r, nz = dz / r;
        if (this.blocked && !onTile && p.y < TILE_FLOOR - 0.004 && this.hitsTile(p, c, s, spx, spz, wc)) {
          // low into a board tile's side (not dropping onto its top): back out and bounce away from the tile's centre
          p.x -= v.x * dt; p.z -= v.z * dt;
          let tx = p.x - wc.x, tz = p.z - wc.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          const vn = v.x * tx + v.z * tz;
          if (vn < 0) { v.x -= 1.5 * vn * tx; v.z -= 1.5 * vn * tz; w.y += (Math.random() - 0.5) * 14; hit(j, t, -vn, 1); }
        } else if (!this.blocked && r < BOARD_R + HALF && p.y < TABLE_Y + 0.09) {
          p.x = nx * (BOARD_R + HALF); p.z = SEAT_R + nz * (BOARD_R + HALF);
          const vn = v.x * nx + v.z * nz;
          if (vn < 0) { v.x -= 1.5 * vn * nx; v.z -= 1.5 * vn * nz; w.y += (Math.random() - 0.5) * 14; hit(j, t, -vn, 1); }
        } else if (p.z < NEAR_Z + HALF && v.z < 0) {
          // your forearms on the table edge stop dice rolling back into your lap
          p.z = NEAR_Z + HALF; hit(j, t, -v.z * 0.5, 0); v.z = -v.z * 0.4;
        } else if (r > RIM_R - HALF) {
          p.x = nx * (RIM_R - HALF); p.z = SEAT_R + nz * (RIM_R - HALF);
          const vn = v.x * nx + v.z * nz;
          if (vn > 0) { v.x -= 1.4 * vn * nx; v.z -= 1.4 * vn * nz; w.y += (Math.random() - 0.5) * 10; hit(j, t, vn, 1); }
        }
        if (ground[j] && Math.hypot(v.x, v.z) < 0.015 && w.length() < 0.6) still[j] = still[j]! + dt; else still[j] = 0;
      }
      // dice knock into each other (equal masses, a soft elastic push)
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        const pa = P[a]!, pb = P[b]!;
        const dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z, d = Math.hypot(dx, dy, dz);
        const min = DIE * 1.08;
        if (d >= min || d < 1e-6) continue;
        const nx = dx / d, ny = dy / d, nz = dz / d, push = (min - d) / 2;
        pa.x -= nx * push; pa.z -= nz * push; pb.x += nx * push; pb.z += nz * push;
        if (ny > 0.3) pb.y = Math.max(pb.y, pa.y + min * ny); else if (ny < -0.3) pa.y = Math.max(pa.y, pb.y - min * ny);
        const va = V[a]!, vb = V[b]!;
        const rel = (vb.x - va.x) * nx + (vb.y - va.y) * ny + (vb.z - va.z) * nz;
        if (rel < 0) {
          const jn = -rel * 0.8;
          va.x -= jn * nx; va.y -= jn * ny; va.z -= jn * nz; vb.x += jn * nx; vb.y += jn * ny; vb.z += jn * nz;
          W[a]!.y += (Math.random() - 0.5) * 10; W[b]!.y += (Math.random() - 0.5) * 10;
          still[a] = 0; still[b] = 0;
          if (-rel > 0.08) hit(a, t, -rel, 2);
        }
      }
      // record world-space samples
      for (let j = 0; j < n; j++) {
        const p = P[j]!, b = (idx[j]! * MAXN + step) * 7;
        this.buf[b] = spx + p.x * c + p.z * s; this.buf[b + 1] = p.y; this.buf[b + 2] = spz - p.x * s + p.z * c;
        o.copy(seatQ).multiply(Q[j]!);
        this.buf[b + 3] = o.x; this.buf[b + 4] = o.y; this.buf[b + 5] = o.z; this.buf[b + 6] = o.w;
      }
      if (allStill && step > 10) break;
    }
    // the last sample lies exactly flat (so the body-frame correction is a symmetry of the cube)
    const last = Math.min(step, MAXN - 1);
    for (let j = 0; j < n; j++) {
      const i = idx[j]!, f = this.flights[i]!;
      f.endSide = nearestFlat(Q[j]!, flat);
      const b = (i * MAXN + last) * 7;
      o.copy(seatQ).multiply(flat);
      this.buf[b + 1] = floorOf[j]!; this.buf[b + 3] = o.x; this.buf[b + 4] = o.y; this.buf[b + 5] = o.z; this.buf[b + 6] = o.w;
      // ease the last few samples into that flat pose so nothing snaps
      for (let k = 1; k <= 8 && last - k >= 0; k++) {
        const bb = (i * MAXN + last - k) * 7;
        dq.set(this.buf[bb + 3]!, this.buf[bb + 4]!, this.buf[bb + 5]!, this.buf[bb + 6]!).slerp(o, 1 - k / 9);
        this.buf[bb + 3] = dq.x; this.buf[bb + 4] = dq.y; this.buf[bb + 5] = dq.z; this.buf[bb + 6] = dq.w;
      }
      f.n = last + 1;
    }
  }

/** Does a die at seat-local p touch a board tile? wc gets that tile's centre in seat-local x/z. */
  /** Is the die's centre over a board tile (so it rests on the tile's top)? */
  private overTile(p: THREE.Vector3, c: number, s: number, spx: number, spz: number, wc: THREE.Vector3): boolean {
    return this.blocked!(spx + p.x * c + p.z * s, spz - p.x * s + p.z * c, wc);
  }

  private hitsTile(p: THREE.Vector3, c: number, s: number, spx: number, spz: number, wc: THREE.Vector3): boolean {
    for (let k = 0; k < 5; k++) {
      const ox = k === 1 ? HALF : k === 2 ? -HALF : 0, oz = k === 3 ? HALF : k === 4 ? -HALF : 0;
      const lx = p.x + ox, lz = p.z + oz;
      if (this.blocked!(spx + lx * c + lz * s, spz - lx * s + lz * c, wc)) {
        const dx = wc.x - spx, dz = wc.z - spz;
        wc.set(dx * c - dz * s, 0, dx * s + dz * c);
        return true;
      }
    }
    return false;
  }

  // ------------------------------------------------------------------------------------------------ seat throws
  /** Throw from the seat's hand and settle on these faces. A throw already in the air waiting on them lands instead. */
  roll(faces: number[], seat: number, rerolled: number[] | undefined, reduced: boolean): Promise<void> {
    const idx = rerolled && rerolled.length ? rerolled : [0, 1, 2];
    if (this.awaitingFaces(seat)) return this.setFaces(faces, idx);
    this.finish();
    if (seat !== this.seat) this.placeRest(seat);
    idx.forEach((i, j) => seatToWorld(seat, 0.1 + (j - 1) * 0.045, 1.0, 0.45, this.meshes[i]!.position));
    const vel = new THREE.Vector3((Math.random() - 0.5) * 0.08, 0.35, 0.4 + Math.random() * 0.2);
    return this.launch(idx, seat, vel, faces, reduced);
  }

  private finishFlights(): void {
    for (let i = 0; i < 3; i++) {
      if (this.state[i] !== 'fly') continue;
      const f = this.flights[i]!;
      if (f.face === null) { f.face = this.faces[i]! % 6; f.R.copy(UP_Q[f.endSide]!).invert().multiply(UP_Q[f.face]!); }
      f.t = f.delay + f.n / HZ; f.blend = 1; f.hop = 1;
      this.pose(i, f);
      this.state[i] = 'rest';
    }
  }
  /** Land every flying die now on its face (a new roll, or the tab was hidden). Held / waiting dice stay. */
  finish(): void {
    this.finishFlights();
    for (let i = 0; i < 3; i++) if (this.state[i] === 'home') { this.meshes[i]!.position.copy(this.home[i]!.to); this.state[i] = 'rest'; }
    const r = this.resolve; this.resolve = null; r?.();
  }
  /** Put everything down at once: held or waiting dice go back to rest (leaving the table, a cancelled throw). */
  reset(): void {
    this.finish();
    this.placeRest(this.seat);
  }

  private pose(i: number, f: Flight): void {
    const m = this.meshes[i]!;
    const u = Math.max(0, (f.t - f.delay) * HZ);
    const k = Math.min(Math.floor(u), f.n - 1), k2 = Math.min(k + 1, f.n - 1), a = Math.min(1, u - k);
    const b = (i * MAXN + k) * 7, b2 = (i * MAXN + k2) * 7, B = this.buf;
    m.position.set(B[b]! + (B[b2]! - B[b]!) * a, B[b + 1]! + (B[b2 + 1]! - B[b + 1]!) * a, B[b + 2]! + (B[b2 + 2]! - B[b + 2]!) * a);
    this.tmpQ.set(B[b + 3]!, B[b + 4]!, B[b + 5]!, B[b + 6]!);
    this.tmpQ2.set(B[b2 + 3]!, B[b2 + 4]!, B[b2 + 5]!, B[b2 + 6]!);
    m.quaternion.slerpQuaternions(this.tmpQ, this.tmpQ2, a);
    if (f.blend >= 1) m.quaternion.multiply(f.R);
    else { this.tmpQ.identity().slerp(f.R, f.blend); m.quaternion.multiply(this.tmpQ); }
    if (f.hop < 1) m.position.y += Math.sin(f.hop * Math.PI) * 0.035;
    m.scale.setScalar(Math.min(1, HELD_K + (1 - HELD_K) * u / (0.25 * HZ)));
  }

  setSelectable(on: boolean): void {
    this.selectable = on;
    if (!on) this.selected = [false, false, false];
  }
  toggle(i: number): void { if (this.selectable) this.selected[i] = !this.selected[i]; }
  setSelected(idx: number[]): void { this.selected = [0, 1, 2].map((i) => idx.includes(i)); }
  isSelected(i: number): boolean { return this.selected[i] ?? false; }
  get canSelect(): boolean { return this.selectable; }

  jump(amp: number): void { this.jumpT = 0; this.jumpAmp = amp; }

  update(dt: number, t: number): void {
    let busy = false, waiting = false;
    const prevJT = this.jumpT;
    this.jumpT = Math.min(1, this.jumpT + dt / 0.35);
    const jy = Math.sin(this.jumpT * Math.PI) * this.jumpAmp;
    for (let i = 0; i < 3; i++) {
      const m = this.meshes[i]!, st = this.state[i]!;
      const glow = st === 'ready' ? 0.3 + Math.sin(t * 3) * 0.15
        : this.selectable && st === 'rest' ? (this.selected[i] ? 0.55 + Math.sin(t * 4) * 0.15 : 0.08) : 0;
      for (const mm of this.mats[i]!) mm.emissiveIntensity = glow;
      if (st === 'fly') {
        const f = this.flights[i]!;
        f.t += dt * this.speed;
        const end = f.delay + f.n / HZ;
        if (f.face !== null && f.blend < 1) f.blend = Math.min(1, f.blend + dt / 0.3);
        if (f.face !== null && f.hop < 1) f.hop = Math.min(1, f.hop + dt / 0.4);
        // sounds for the contacts reached this frame
        while (f.hitI < f.hits) {
          const hb = (i * MAXHITS + f.hitI) * 3;
          if (this.hitBuf[hb]! + f.delay > f.t) break;
          f.hitI++;
          const kind = this.hitBuf[hb + 2]!;
          this.onHit?.(kind === 0 ? 'felt' : kind === 1 ? 'wood' : 'die', this.hitBuf[hb + 1]!);
        }
        this.pose(i, f);
        if (f.t >= end && f.face !== null && f.blend >= 1 && f.hop >= 1) this.state[i] = 'rest';
        else { busy = true; if (f.face === null) waiting = true; }
      } else if (st === 'home') {
        const hm = this.home[i]!;
        hm.t = Math.min(1, hm.t + dt / 0.55);
        const u = hm.t * hm.t * (3 - 2 * hm.t);
        m.position.lerpVectors(hm.from, hm.to, u);
        m.position.y += Math.sin(u * Math.PI) * 0.025;
        if (hm.t >= 1) this.state[i] = 'rest';
      } else if (st === 'rest' && prevJT < 1) {
        m.position.y = TABLE_Y + DIE / 2 + jy * (0.8 + i * 0.2);
      }
    }
    if (waiting) { this.safety -= dt; if (this.safety <= 0) this.cancelFlight(); }
    if (!busy && this.resolve) { const r = this.resolve; this.resolve = null; r(); }
  }
}
