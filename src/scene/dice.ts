// Three rune dice: canvas-painted faces (a little standing figure with the body parts that face strikes painted in,
// a gold star for a skill-test success, a red claw slash for a wound) and a scripted throw that tumbles along an
// arc, bounces twice and settles on the required face.
import * as THREE from 'three';
import type { DieFace } from '../core/types';
import { DIE_FACES } from '../data/balance';
import { BODY_COLORS, BODY_PATHS, ZONES } from '../ui/body';
import { TABLE_Y, canvasTex, clamp, easeOut, lerp, seatToWorld } from './util';

export const DIE = 0.044;

/** The body figure (src/ui/body.ts paths) at (x, y) top-left, scaled from its 100-unit box. */
function drawFigure(c: CanvasRenderingContext2D, f: DieFace, x: number, y: number, s: number): void {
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
        c.fillStyle = 'rgba(90,60,30,0.10)'; c.fill(p);
        c.strokeStyle = 'rgba(90,60,30,0.55)'; c.lineWidth = 2.4; c.stroke(p);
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
/** Three curved claw rakes, top-right to bottom-left: a dark edge under a bright red stroke. */
function drawClaw(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.save(); c.translate(x, y); c.lineCap = 'round';
  for (const [w, col] of [[r * 0.42, '#4a0406'], [r * 0.26, '#e02424']] as const) {
    c.lineWidth = w; c.strokeStyle = col;
    for (let i = -1; i <= 1; i++) {
      const o = i * r * 0.55;
      c.beginPath(); c.moveTo(r * 0.75 + o, -r * 0.95); c.quadraticCurveTo(o * 0.5 + r * 0.15, -r * 0.15, -r * 0.75 + o, r * 0.95); c.stroke();
    }
  }
  c.restore();
}

function drawFace(c: CanvasRenderingContext2D, f: DieFace): void {
  const gr = c.createRadialGradient(64, 64, 10, 64, 64, 90); gr.addColorStop(0, '#f4e8cc'); gr.addColorStop(1, '#cdb890');
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  c.strokeStyle = 'rgba(80,50,20,0.55)'; c.lineWidth = 5; c.strokeRect(6, 6, 116, 116);
  drawFigure(c, f, 9, 9, 110);
  if (f.hit) drawStar(c, 103, 26, 17);
  if (f.wound) drawClaw(c, 25, 27, 15);
}
export function faceTexture(f: DieFace): THREE.CanvasTexture { return canvasTex(128, 128, (c) => drawFace(c, f)); }
/** All six faces in one 3×2 atlas so a die is one draw call (was six); 256 px a face so it stays crisp zoomed in. */
function atlasTexture(faces: DieFace[]): THREE.CanvasTexture {
  return canvasTex(768, 512, (c) => faces.forEach((f, i) => { c.save(); c.translate((i % 3) * 256, Math.floor(i / 3) * 256); c.scale(2, 2); drawFace(c, f); c.restore(); }));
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

interface Throw { t: number; dur: number; from: THREE.Vector3; to: THREE.Vector3; qEnd: THREE.Quaternion; axis: THREE.Vector3; spin: number; delay: number }

export class Dice {
  readonly group = new THREE.Group();
  readonly meshes: THREE.Mesh[] = [];
  private mats: THREE.MeshStandardMaterial[][] = [];
  private throws: (Throw | null)[] = [null, null, null];
  private selected = [false, false, false];
  private selectable = false;
  private jumpT = 1; private jumpAmp = 0;
  private tmpQ = new THREE.Quaternion(); private tmpV = new THREE.Vector3();
  private resolve: (() => void) | null = null;
  faces = [2, 0, 1];
  seat = 0;

  constructor() {
    const tex = atlasTexture(DIE_FACES.slice(0, 6));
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
    this.placeRest(0);
  }

  /** Where die i rests in front of a seat. */
  restPos(seat: number, i: number, out: THREE.Vector3): THREE.Vector3 {
    // in the gap between your hands and the near edge of the board, so they sit above the bottom HUD bar
    return seatToWorld(seat, -0.09 + i * 0.09, TABLE_Y + DIE / 2, 0.73 + (i === 1 ? 0.02 : 0), out);
  }
  placeRest(seat: number): void {
    this.seat = seat;
    for (let i = 0; i < 3; i++) {
      const m = this.meshes[i]!;
      this.restPos(seat, i, m.position);
      m.quaternion.setFromAxisAngle(Y, i * 0.7 + seat).multiply(UP_Q[this.faces[i]! % 6]!);
    }
  }

  roll(faces: number[], seat: number, rerolled: number[] | undefined, reduced: boolean): Promise<void> {
    const idx = rerolled && rerolled.length ? rerolled : [0, 1, 2];
    // a roll while dice are still tumbling: settle the old throw at once (its promise resolves), then throw again
    this.finish();
    for (let i = 0; i < 3; i++) if (faces[i] !== undefined) this.faces[i] = faces[i]!;
    if (seat !== this.seat) this.placeRest(seat);
    else for (let i = 0; i < 3; i++) if (!idx.includes(i)) this.meshes[i]!.quaternion.setFromAxisAngle(Y, i * 0.7 + seat).multiply(UP_Q[this.faces[i]! % 6]!);
    for (const i of idx) {
      const m = this.meshes[i];
      if (!m) continue;
      const from = seatToWorld(seat, (i - 1) * 0.05, 1.02, 0.28, new THREE.Vector3());
      const to = this.restPos(seat, i, new THREE.Vector3());
      to.x += (Math.random() - 0.5) * 0.02; to.z += (Math.random() - 0.5) * 0.02;
      const qEnd = new THREE.Quaternion().setFromAxisAngle(Y, Math.random() * Math.PI * 2).multiply(UP_Q[(this.faces[i] ?? 0) % 6]!);
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize();
      this.throws[i] = { t: 0, dur: reduced ? 0.75 : 1.25, from, to, qEnd, axis, spin: (reduced ? 2 : 5) * Math.PI + Math.random() * 3, delay: idx.indexOf(i) * 0.06 };
      m.position.copy(from);
    }
    return new Promise((res) => { this.resolve = res; });
  }

  /** Land every die now on its face (a new roll, or the tab was hidden). */
  finish(): void {
    for (let i = 0; i < 3; i++) {
      const th = this.throws[i];
      if (!th) continue;
      this.throws[i] = null;
      this.meshes[i]!.position.copy(th.to); this.meshes[i]!.quaternion.copy(th.qEnd);
    }
    const r = this.resolve; this.resolve = null; r?.();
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
    let busy = false;
    const prevJT = this.jumpT;
    this.jumpT = Math.min(1, this.jumpT + dt / 0.35);
    const jy = Math.sin(this.jumpT * Math.PI) * this.jumpAmp;
    for (let i = 0; i < 3; i++) {
      const m = this.meshes[i]!, th = this.throws[i];
      const glow = this.selectable ? (this.selected[i] ? 0.55 + Math.sin(t * 4) * 0.15 : 0.08) : 0;
      for (const mm of this.mats[i]!) mm.emissiveIntensity = glow;
      if (th) {
        busy = true;
        th.t += dt;
        const u = clamp((th.t - th.delay) / th.dur, 0, 1);
        // horizontal: ease out; vertical: arc, then two bounces
        const h = easeOut(u * 1.05);
        m.position.x = lerp(th.from.x, th.to.x, h);
        m.position.z = lerp(th.from.z, th.to.z, h);
        let y: number;
        const base = th.to.y;
        if (u < 0.42) { const s = u / 0.42; y = lerp(th.from.y, base, s * s) + Math.sin(s * Math.PI) * 0.12; }
        else if (u < 0.66) { const s = (u - 0.42) / 0.24; y = base + Math.sin(s * Math.PI) * 0.045; }
        else if (u < 0.8) { const s = (u - 0.66) / 0.14; y = base + Math.sin(s * Math.PI) * 0.014; }
        else y = base;
        m.position.y = y;
        const rem = (1 - clamp(u / 0.92, 0, 1)) ** 2 * th.spin;
        this.tmpQ.setFromAxisAngle(th.axis, rem);
        m.quaternion.copy(this.tmpQ).multiply(th.qEnd);
        if (u >= 1) { this.throws[i] = null; m.position.copy(th.to); m.quaternion.copy(th.qEnd); }
      } else if (prevJT < 1) {
        m.position.y = TABLE_Y + DIE / 2 + jy * (0.8 + i * 0.2);
      }
    }
    if (!busy && this.resolve) { const r = this.resolve; this.resolve = null; r(); }
    void this.tmpV;
  }
}
