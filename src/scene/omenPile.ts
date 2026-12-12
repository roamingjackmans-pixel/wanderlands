// The omen pile in front of your seat (each client draws it at its own seat, so everyone sees one in front of them):
// a neat stack of face-down agenda cards (its height = cards left in g.decks.agendas) and a face-up discard spot
// beside it with the last omen drawn. At the end of a round the top card lifts off, flips toward you, hovers big and
// readable in front of the camera for a few seconds (title, a lair badge per enemy class it names, flavour text), then
// settles face up on the discard spot. One flying card mesh is reused; card faces are cached per agenda (+ which of
// its classes had none on the board).
import * as THREE from 'three';
import type { GameEvent, GameState } from '../core/types';
import { omenClassOf } from '../core/engine';
import type { Content } from '../data';
import { classBody, drawEnemyIcon, type ClassSymbol } from './classIcons';
import { TABLE_Y, clamp, easeOut, hexStr, lerp, seatAngle, smooth } from './util';

// ------------------------------------------------------------------------------------------------ what a card shows
export interface OmenClassView { cls: string; name: string; body?: ClassSymbol; none: boolean; faction?: string }
export interface OmenView { agenda: string; title: string; text: string; classes: OmenClassView[] }

type OmenEvent = Pick<Extract<GameEvent, { e: 'omen' }>, 'agenda' | 'kinds' | 'activates'>;

const many = (n: string): string => (/^the /i.test(n) || /s$/.test(n) ? n : `${n}s`);

/** The omen as shown on its card: one entry per enemy class it names; `none` = no enemy of that class on the board. */
export function omenView(e: OmenEvent, g: GameState | null, c: Content): OmenView {
  const def = c.agendas[e.agenda];
  const named = e.kinds?.length ? e.kinds : def?.omen ?? [];
  const cls = (kind: string): string => (g ? omenClassOf(g, kind) : c.enemies[kind]?.omenClass ?? kind);
  const onBoard = (k: string): boolean => (e.activates ?? []).some((x) => cls(x) === k) || !!g?.enemies.some((x) => cls(x.kind) === k);
  return {
    agenda: e.agenda,
    title: def?.title ?? e.agenda,
    text: def?.text ?? '',
    classes: named.map((k) => {
      const en = c.enemies[k];
      const side = en?.side;
      const f = side === undefined ? undefined : c.campaign.factions[side];
      return { cls: k, name: many(en?.name ?? k), body: classBody(k, c.enemies), none: !onBoard(k), faction: f ? hexStr(f.color) : undefined };
    }),
  };
}

// ------------------------------------------------------------------------------------------------ card painting
const CW = 512, CH = 716;
/** World size of a card (the board is built at a larger-than-life scale; this matches it). */
export const CARD_W = 0.078, CARD_H = CARD_W * (CH / CW), CARD_T = 0.0016;

function wrap(c: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (line && c.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** The card's face: OMEN tag, title, a badge per enemy class (greyed with "none on the board"), flavour text. */
export function paintOmenFace(v: OmenView): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const c = cv.getContext('2d')!;
  // dark rim, parchment face with a soft vignette, a violet frame with a thin gold line inside
  c.fillStyle = '#2a1430'; c.fillRect(0, 0, CW, CH);
  const pg = c.createRadialGradient(CW / 2, CH * 0.42, 60, CW / 2, CH / 2, CH * 0.62);
  pg.addColorStop(0, '#f6ead0'); pg.addColorStop(1, '#d8c296');
  c.fillStyle = pg; roundRect(c, 16, 16, CW - 32, CH - 32, 24); c.fill();
  c.strokeStyle = '#6a3a9a'; c.lineWidth = 6; roundRect(c, 26, 26, CW - 52, CH - 52, 18); c.stroke();
  c.strokeStyle = '#b8902a'; c.lineWidth = 2; roundRect(c, 36, 36, CW - 72, CH - 72, 12); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // tag
  c.font = 'bold 22px Georgia, serif';
  const tw = c.measureText('O M E N').width + 36;
  c.fillStyle = '#6a3a9a'; roundRect(c, CW / 2 - tw / 2, 54, tw, 34, 10); c.fill();
  c.fillStyle = '#f4e4ff'; c.fillText('O M E N', CW / 2, 72);
  // title (one or two lines)
  c.fillStyle = '#2a160a';
  let size = 44;
  c.font = `bold ${size}px Georgia, serif`;
  let lines = wrap(c, v.title, CW - 110);
  if (lines.length > 2) { size = 36; c.font = `bold ${size}px Georgia, serif`; lines = wrap(c, v.title, CW - 100).slice(0, 2); }
  const ty = lines.length > 1 ? 118 : 146;
  lines.forEach((l, i) => c.fillText(l, CW / 2, ty + i * (size + 4)));
  // ornament
  const oy = 200;
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(80, oy); c.lineTo(CW / 2 - 18, oy); c.moveTo(CW / 2 + 18, oy); c.lineTo(CW - 80, oy); c.stroke();
  c.fillStyle = '#6a3a9a'; c.beginPath(); c.moveTo(CW / 2, oy - 9); c.lineTo(CW / 2 + 9, oy); c.lineTo(CW / 2, oy + 9); c.lineTo(CW / 2 - 9, oy); c.closePath(); c.fill();
  // the enemy classes it wakes: their lair badges in a row, name below; none on the board → greyed
  const n = v.classes.length;
  const r = n <= 2 ? 62 : n === 3 ? 50 : 40;
  const gap = (CW - 80) / Math.max(1, n);
  const by = 292;
  v.classes.forEach((k, i) => {
    const x = 40 + gap * (i + 0.5);
    c.save();
    if (k.none) { c.globalAlpha = 0.42; c.filter = 'grayscale(1)'; }
    drawEnemyIcon(c, k.body, x, by, r);
    c.restore();
    c.fillStyle = k.none ? '#7a6a58' : '#2a160a';
    let fs = n <= 2 ? 25 : 21;
    c.font = `bold ${fs}px Georgia, serif`;
    while (fs > 14 && c.measureText(k.name).width > gap - 12) { fs--; c.font = `bold ${fs}px Georgia, serif`; }
    c.fillText(k.name, x, by + r + 24);
    if (k.faction) { c.fillStyle = k.faction; c.fillRect(x - 26, by + r + 40, 52, 4); }
    if (k.none) {
      c.font = 'italic bold 22px Georgia, serif'; c.fillStyle = '#9a2a16';
      let ns = 22, label = 'none on the board';
      while (ns > 15 && c.measureText(label).width > gap - 8) { ns--; c.font = `italic bold ${ns}px Georgia, serif`; }
      if (c.measureText(label).width > gap - 8) { label = 'none here'; c.font = 'italic bold 20px Georgia, serif'; }
      c.fillText(label, x, by + r + 62);
    }
  });
  if (!n) { c.font = 'italic 24px Georgia, serif'; c.fillStyle = '#7a6a58'; c.fillText('Nothing answers this omen.', CW / 2, by); }
  // flavour
  c.font = 'italic 28px Georgia, serif'; c.fillStyle = '#24140a';
  const fl = wrap(c, v.text, CW - 110).slice(0, 6);
  const fy = 478 + Math.max(0, (5 - fl.length) * 17);
  fl.forEach((l, i) => c.fillText(l, CW / 2, fy + i * 34));
  // foot: "they wake and act"
  c.font = 'bold 17px Georgia, serif'; c.fillStyle = '#6a3a9a';
  c.fillText(v.classes.some((k) => !k.none) ? 'THESE WAKE AND ACT' : 'NOTHING STIRS', CW / 2, CH - 62);
  return cv;
}

/** The card back: deep night, a gold frame, a crescent moon cradling an open eye, rune ticks round it. */
export function paintOmenBack(): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * (CH / CW));
  const c = cv.getContext('2d')!;
  const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
  c.fillStyle = '#1a0e1e'; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(cx, cy, 10, cx, cy, H * 0.6);
  g.addColorStop(0, '#4a2a6a'); g.addColorStop(1, '#1e1030');
  c.fillStyle = g; roundRect(c, 8, 8, W - 16, H - 16, 12); c.fill();
  c.strokeStyle = '#c8a040'; c.lineWidth = 3; roundRect(c, 14, 14, W - 28, H - 28, 9); c.stroke();
  c.lineWidth = 1.2; roundRect(c, 21, 21, W - 42, H - 42, 6); c.stroke();
  // rune ring
  c.strokeStyle = 'rgba(200,160,64,0.65)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(cx, cy, 82, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r0 = 86, r1 = i % 3 ? 92 : 100;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke();
  }
  // crescent
  c.fillStyle = '#e8c860';
  c.beginPath(); c.arc(cx, cy + 6, 62, 0, Math.PI * 2); c.fill();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath(); c.arc(cx, cy - 14, 60, 0, Math.PI * 2); c.fill();
  c.globalCompositeOperation = 'source-over';
  // eye
  c.fillStyle = '#f4e8c8';
  c.beginPath(); c.moveTo(cx - 40, cy - 8); c.quadraticCurveTo(cx, cy - 44, cx + 40, cy - 8); c.quadraticCurveTo(cx, cy + 28, cx - 40, cy - 8); c.fill();
  c.strokeStyle = '#c8a040'; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = '#7a3ab8'; c.beginPath(); c.arc(cx, cy - 8, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#140a1a'; c.beginPath(); c.ellipse(cx, cy - 8, 4, 10, 0, 0, Math.PI * 2); c.fill();
  // stars
  c.fillStyle = '#e8c860';
  for (const [x, y, s] of [[cx, cy - 112, 5], [cx, cy + 118, 5], [cx - 70, cy - 120, 3], [cx + 70, cy - 120, 3], [cx - 70, cy + 124, 3], [cx + 70, cy + 124, 3]] as const) {
    c.beginPath(); c.moveTo(x, y - s * 2); c.lineTo(x + s * 0.6, y - s * 0.6); c.lineTo(x + s * 2, y); c.lineTo(x + s * 0.6, y + s * 0.6); c.lineTo(x, y + s * 2); c.lineTo(x - s * 0.6, y + s * 0.6); c.lineTo(x - s * 2, y); c.lineTo(x - s * 0.6, y - s * 0.6); c.closePath(); c.fill();
  }
  return cv;
}

function tex(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ------------------------------------------------------------------------------------------------ the pile
/** Seat-local spots (-x = your right), right of the board and clear of where dice land: the discard spot just right
 *  of your right hand, the pile a little further across the table behind it (left of the log in the seated view). */
const PILE = { x: -0.58, z: 1.07, yaw: 0.12 };
const DISC = { x: -0.49, z: 0.92, yaw: 0.08 };
const PILE_T = 0.0011; // one card's thickness in the stack
const PILE_MAX = 40;
/** Hover: distance in front of the camera and how much bigger than on the table. */
const HOVER_D = 0.3, HOVER_S = 1.75;

type Phase = 'idle' | 'lift' | 'fly' | 'hover' | 'settle';

export class OmenPile {
  readonly group = new THREE.Group(); // seat frame
  readonly card: THREE.Mesh;          // the flying card (scene root, world space)
  private pile: THREE.Mesh;
  private discard: THREE.Mesh;
  private slot: THREE.Mesh;
  /** a warm glow under the pile while you owe an agenda draw (click the pile to draw) */
  private glow: THREE.Mesh; private glowMat: THREE.MeshBasicMaterial; private ready = false;
  private faces = new Map<string, THREE.CanvasTexture>();
  private backTex: THREE.CanvasTexture | null = null;
  private edgeMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.9 });
  private backMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  private cardFront = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0xffffff, emissiveIntensity: 0 });
  private discFront = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  private count = 0;
  private seat = 0;
  /** The last omen drawn (shown on the discard spot). */
  last: OmenView | null = null;
  phase: Phase = 'idle';
  reduced = false;
  private t = 0;
  private dur = 0;
  private view: OmenView | null = null;
  private resolve: (() => void) | null = null;
  // poses (world): start, lift, end
  private p0 = new THREE.Vector3(); private q0 = new THREE.Quaternion();
  private p1 = new THREE.Vector3(); private q1 = new THREE.Quaternion();
  private p3 = new THREE.Vector3(); private q3 = new THREE.Quaternion();
  private hp = new THREE.Vector3(); private hq = new THREE.Quaternion();
  private v = new THREE.Vector3(); private v2 = new THREE.Vector3(); private q = new THREE.Quaternion();
  private fromP = new THREE.Vector3(); private fromQ = new THREE.Quaternion(); private fromS = 1;

  constructor() {
    const cardGeo = new THREE.BoxGeometry(CARD_W, CARD_H, CARD_T);
    if (typeof document !== 'undefined') { this.backTex = tex(paintOmenBack()); this.backMat.map = this.backTex; }
    const e = this.edgeMat;
    this.card = new THREE.Mesh(cardGeo, [e, e, e, e, this.cardFront, this.backMat]);
    this.card.visible = false; this.card.castShadow = true;
    this.card.renderOrder = 5;
    this.discard = new THREE.Mesh(cardGeo, [e, e, e, e, this.discFront, this.backMat]);
    this.discard.visible = false; this.discard.castShadow = true; this.discard.receiveShadow = true;
    // the stack: a box one unit tall standing on the table, scaled to the cards left; its top is a card back
    const pileGeo = new THREE.BoxGeometry(CARD_W, 1, CARD_H).translate(0, 0.5, 0);
    this.pile = new THREE.Mesh(pileGeo, [e, e, this.backMat, e, e, e]);
    this.pile.castShadow = this.pile.receiveShadow = true;
    // a faint felt-dark slot marks the discard spot while it is empty
    this.slot = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 1.08, CARD_H * 1.06).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    this.glowMat = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 1.5, CARD_H * 1.35).rotateX(-Math.PI / 2), this.glowMat);
    this.glow.visible = false; this.glow.renderOrder = 4;
    this.group.add(this.pile, this.discard, this.slot, this.glow);
    this.glow.position.set(PILE.x, TABLE_Y + 0.0009, PILE.z); this.glow.rotation.y = PILE.yaw;
    this.pile.position.set(PILE.x, TABLE_Y + 0.0005, PILE.z); this.pile.rotation.y = PILE.yaw;
    this.slot.position.set(DISC.x, TABLE_Y + 0.0008, DISC.z); this.slot.rotation.y = DISC.yaw;
    // face up, top of the card toward the table centre (seat-local +z): Ry(π)·Rx(-π/2)
    this.discard.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI + DISC.yaw, 0, 'YXZ'));
    this.discard.position.set(DISC.x, TABLE_Y + CARD_T / 2 + 0.001, DISC.z);
    this.pile.userData.omen = true; this.discard.userData.omen = true; this.slot.userData.omen = true;
    this.setCount(0);
  }

  /** Put the pile in front of this seat. */
  place(seat: number): void {
    this.seat = seat;
    const a = seatAngle(seat);
    this.group.position.set(Math.sin(a) * 1.45, 0, Math.cos(a) * 1.45);
    this.group.rotation.y = a + Math.PI;
    this.group.updateMatrixWorld(true);
  }

  /** Cards left in the agenda deck (the stack's height). */
  setCount(n: number): void {
    this.count = Math.max(0, n);
    const k = Math.min(PILE_MAX, this.count);
    this.pile.visible = k > 0;
    this.pile.scale.y = Math.max(1e-4, k * PILE_T);
  }
  get cards(): number { return this.count; }

  private face(v: OmenView): THREE.CanvasTexture | null {
    if (typeof document === 'undefined') return null;
    const key = `${v.agenda}|${v.classes.map((k) => (k.none ? 0 : 1)).join('')}`;
    let t = this.faces.get(key);
    if (!t) { t = tex(paintOmenFace(v)); this.faces.set(key, t); }
    return t;
  }

  /** Show this omen on the discard spot right away (fast mode, joining mid-game, or the end of a flight). */
  setLast(v: OmenView | null): void {
    this.last = v;
    if (!v) { this.discard.visible = false; return; }
    const t = this.face(v);
    if (this.discFront.map !== t) { this.discFront.map = t; this.discFront.needsUpdate = true; }
    this.discard.visible = true;
  }

  /** Forget the last omen (left the table / a new game). */
  reset(): void { this.finish(); this.setLast(null); }

  /** Objects the pointer can hover (the stack and the discard spot). */
  hoverTargets(): THREE.Object3D[] { return [this.pile, this.discard, this.slot]; }

  /**
   * Draw `v` off the top of the stack: it lifts, flips toward you and hovers in front of the camera for ~3 s, then
   * settles on the discard spot. Resolves when the hover ends (the settle plays on by itself). instant: just place it.
   */
  play(v: OmenView, camera: THREE.Camera, instant: boolean): Promise<void> {
    this.finish();
    if (instant) { this.setLast(v); return Promise.resolve(); }
    this.view = v;
    const t = this.face(v);
    if (this.cardFront.map !== t) { this.cardFront.map = t; this.cardFront.emissiveMap = t; this.cardFront.needsUpdate = true; }
    // the top card of the stack
    const top = Math.min(PILE_MAX, this.count) * PILE_T;
    this.group.updateMatrixWorld(true);
    this.v.set(PILE.x, TABLE_Y + top + CARD_T / 2, PILE.z);
    this.p0.copy(this.v).applyMatrix4(this.group.matrixWorld);
    this.q.setFromEuler(new THREE.Euler(Math.PI / 2, PILE.yaw, 0, 'YXZ')); // face down, top toward the table centre
    this.q0.copy(this.group.quaternion).multiply(this.q);
    this.p1.copy(this.p0); this.p1.y += this.reduced ? 0.025 : 0.07;
    this.q.setFromEuler(new THREE.Euler(Math.PI / 2 - 0.25, PILE.yaw + 0.15, 0, 'YXZ'));
    this.q1.copy(this.group.quaternion).multiply(this.q);
    this.v.set(DISC.x, TABLE_Y + CARD_T / 2 + 0.001, DISC.z);
    this.p3.copy(this.v).applyMatrix4(this.group.matrixWorld);
    this.q3.copy(this.group.quaternion).multiply(this.discard.quaternion);
    this.setCount(this.count - 1);
    this.card.position.copy(this.p0); this.card.quaternion.copy(this.q0); this.card.scale.setScalar(1);
    this.card.visible = true;
    this.go('lift', this.reduced ? 0.18 : 0.4);
    this.hoverPose(camera);
    return new Promise((r) => { this.resolve = r; });
  }

  private go(p: Phase, dur: number): void {
    this.phase = p; this.t = 0; this.dur = dur;
    this.fromP.copy(this.card.position); this.fromQ.copy(this.card.quaternion); this.fromS = this.card.scale.x;
  }

  /** Where the card hovers: in front of the camera, facing it, a little below the centre of the view. */
  private hoverPose(camera: THREE.Camera): void {
    camera.getWorldDirection(this.v);
    this.v2.set(0, 1, 0).applyQuaternion(camera.quaternion);
    this.hp.copy(camera.position).addScaledVector(this.v, HOVER_D).addScaledVector(this.v2, -0.012);
    this.hq.copy(camera.quaternion);
  }

  /** Glow while you have an agenda card to draw (the pile is the thing to click). */
  setReady(on: boolean): void { this.ready = on; this.glow.visible = on; }

  update(dt: number, camera: THREE.Camera, time: number): void {
    // a slow glow (well under 3 a second); steady with reduced motion
    if (this.ready) this.glowMat.opacity = this.reduced ? 0.55 : 0.4 + 0.25 * Math.sin(time * 2.2);
    if (this.phase === 'idle') return;
    this.t += dt;
    const u = clamp(this.t / this.dur, 0, 1);
    const card = this.card;
    this.hoverPose(camera);
    switch (this.phase) {
      case 'lift': {
        const e = easeOut(u);
        card.position.lerpVectors(this.fromP, this.p1, e);
        card.quaternion.slerpQuaternions(this.fromQ, this.q1, this.reduced ? 0 : e);
        if (u >= 1) {
          // reduced motion: no spin, the card simply turns face up as it rises
          if (this.reduced) card.quaternion.copy(this.hq);
          this.go('fly', this.reduced ? 0.3 : 0.7);
        }
        break;
      }
      case 'fly': {
        const e = smooth(u);
        card.position.lerpVectors(this.fromP, this.hp, e);
        if (!this.reduced) card.position.y += Math.sin(u * Math.PI) * 0.05;
        card.quaternion.slerpQuaternions(this.fromQ, this.hq, this.reduced ? 1 : e);
        card.scale.setScalar(lerp(this.fromS, HOVER_S, e));
        this.cardFront.emissiveIntensity = 0.4 * e;
        if (u >= 1) this.go('hover', 3.0);
        break;
      }
      case 'hover': {
        card.position.copy(this.hp);
        if (!this.reduced) card.position.y += Math.sin(time * 2.2) * 0.002;
        card.quaternion.copy(this.hq);
        if (!this.reduced) { this.q.setFromAxisAngle(this.v.set(0, 0, 1), Math.sin(time * 1.3) * 0.015); card.quaternion.multiply(this.q); }
        card.scale.setScalar(HOVER_S);
        this.cardFront.emissiveIntensity = 0.4;
        if (u >= 1) { this.go('settle', this.reduced ? 0.3 : 0.6); this.done(); }
        break;
      }
      case 'settle': {
        const e = smooth(u);
        card.position.lerpVectors(this.fromP, this.p3, e);
        if (!this.reduced) card.position.y += Math.sin(u * Math.PI) * 0.04;
        card.quaternion.slerpQuaternions(this.fromQ, this.q3, e);
        card.scale.setScalar(lerp(this.fromS, 1, e));
        this.cardFront.emissiveIntensity = 0.4 * (1 - e);
        if (u >= 1) this.land();
        break;
      }
    }
  }

  private done(): void { const r = this.resolve; this.resolve = null; r?.(); }
  private land(): void {
    this.phase = 'idle';
    this.card.visible = false;
    if (this.view) this.setLast(this.view);
    this.view = null;
  }

  /** Jump to the end (tab hidden, a new flight, leaving the table). */
  finish(): void {
    if (this.phase !== 'idle') this.land();
    this.done();
  }

  dispose(): void {
    this.glowMat.dispose();
    for (const t of this.faces.values()) t.dispose();
    this.faces.clear();
    this.backTex?.dispose();
    for (const m of [this.edgeMat, this.backMat, this.cardFront, this.discFront]) m.dispose();
    this.card.geometry.dispose(); this.pile.geometry.dispose(); this.slot.geometry.dispose();
    (this.slot.material as THREE.Material).dispose();
  }
}
