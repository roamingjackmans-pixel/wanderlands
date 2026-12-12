// The board on the felt: hex tiles (rune backs / terrain tops with little props), flip animations, highlight rings,
// wanderer miniatures, enemy tokens, the faction power track, a hover label and floating damage numbers.
import * as THREE from 'three';
import type { AvatarLook, EnemyDef, FactionSide, GameEvent, GameState, Hex, Pos, SpaceIcon, Terrain, TileDef, WandererDef } from '../core/types';
import { buildSpaceGraph, localSpaces, posKey, regionAt, samePos, type SpaceGraph } from '../core/spaces';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Content } from '../data';
import {
  BOARD_K, HEX, TABLE_Y, canvasTex, clamp, damp, disposeMerged, easeOut, geo, hash, hexStr, hexToWorld, lerp, mat, mergeStatic, mesh, nearestSpace,
  rimMaterial, seatAngle, smooth, spaceToWorld, spaceUnder, type Anim,
} from './util';
import { levelOn } from '../core/engine';
import { hexTopGeometry, highlightMaterial, paintTileTop, regionMap, regionTexture, setTopUvs } from './regions';
import { disposeMinis, enemyMini, isBoss, makeMiniMats, wandererMini, type MiniGeo, type MiniMats } from './minis';

const key = (h: Hex): string => `${h.q},${h.r}`;
const TILE_R = HEX * 0.95, TILE_H = 0.016;
/** Pieces and enemy tokens: each sits on one space (3–6 per tile), so they are small; zoom in for a close look. */
const PIECE_S = BOARD_K * 0.42, ENEMY_S = BOARD_K * 0.4;
const EMPTY = new THREE.BufferGeometry();
/** Several pieces on one space fan out this far (world units). */
const SPREAD = 0.0115;
/** A space's painted spot: radius in hex units (spaces.ts) and in props-local units (the props group is scaled BOARD_K). */
export const SPOT_R = 0.16;
/** Props are shrunk to this and kept off the spots. */
const PROP_K = 0.45;
/** Enemy token base radius (model units) – the edge it tips over on. */
const E_BASE = 0.036;
export const TILE_TOP = TABLE_Y + TILE_H;

const TERRAIN_COL: Record<Terrain, [string, string]> = {
  plains: ['#9a9a4a', '#7a7a34'], forest: ['#3f6a2c', '#2c4f1e'], ruins: ['#857a68', '#5e5546'],
  blighted: ['#5f7a3a', '#3a4a22'], mountain: ['#7d7a78', '#56524f'], marsh: ['#4a6a5a', '#2f4a40'], crater: ['#6a4a3a', '#3a2620'],
};

function terrainTex(t: Terrain): THREE.CanvasTexture {
  const [a, b] = TERRAIN_COL[t];
  return canvasTex(256, 256, (c) => {
    c.fillStyle = a; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = hash(i, 5) > 0.5 ? b : 'rgba(255,240,200,0.12)';
      const s = 2 + hash(i, 7) * (t === 'mountain' || t === 'ruins' ? 10 : 5);
      c.globalAlpha = 0.25 + hash(i, 8) * 0.4;
      c.fillRect(hash(i, 1) * 256, hash(i, 2) * 256, s, s);
    }
    c.globalAlpha = 1;
    if (t === 'marsh') { c.fillStyle = 'rgba(60,110,130,0.55)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(hash(i, 3) * 256, hash(i, 4) * 256, 30, 16, i, 0, Math.PI * 2); c.fill(); } }
    // blight: soft sickly patches, no lines (lines read as region borders)
    if (t === 'blighted') { for (let i = 0; i < 7; i++) { const x = hash(i, 1) * 256, y = hash(i, 2) * 256, r = 18 + hash(i, 3) * 26; const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, 'rgba(170,255,90,0.32)'); g.addColorStop(1, 'rgba(170,255,90,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }
    if (t === 'crater') { const g = c.createRadialGradient(128, 128, 10, 128, 128, 110); g.addColorStop(0, 'rgba(20,10,8,0.9)'); g.addColorStop(0.6, 'rgba(60,30,20,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
    // painted edge
    c.strokeStyle = 'rgba(20,12,6,0.6)'; c.lineWidth = 10; c.beginPath();
    for (let i = 0; i <= 6; i++) { const ang = (i / 6) * Math.PI * 2; c.lineTo(128 + Math.sin(ang) * 124, 128 + Math.cos(ang) * 124); }
    c.stroke();
  });
}
function backTex(): THREE.CanvasTexture {
  // a quiet card back: dark field, one thin inset border and a small eye mark in the middle (owner: "less busy")
  return canvasTex(256, 256, (c) => {
    c.fillStyle = '#2a2036'; c.fillRect(0, 0, 256, 256);
    const hexPath = (r: number): void => {
      c.beginPath();
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; c.lineTo(128 + Math.sin(a) * r, 128 + Math.cos(a) * r); }
    };
    c.strokeStyle = 'rgba(165,138,74,0.75)'; c.lineWidth = 3; hexPath(108); c.stroke();
    c.strokeStyle = 'rgba(200,170,100,0.55)'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(128, 128, 22, 12, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(200,170,100,0.7)'; c.beginPath(); c.arc(128, 128, 5, 0, Math.PI * 2); c.fill();
  });
}
function glowTex(): THREE.CanvasTexture {
  return canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
}

interface TileObj { root: THREE.Group; flip: THREE.Group; props: THREE.Group; hex: Hex; terrain: Terrain | null; faceUp: boolean; id: string; anim: boolean; hl: THREE.Mesh | null; body: THREE.Mesh | null }
/** A mini's meshes (body / glow / glass) and how to get its geometry at either detail level. */
interface MiniSlot { meshes: [THREE.Mesh, THREE.Mesh, THREE.Mesh]; get: (hi: boolean) => MiniGeo; hi: boolean }
/** A token's place on the board: `hex` is where the state has it, `at` the space it is drawn on (it lags `hex` until its
 *  move plays), `goal` the world spot it eases to while resting (fan-out changes glide), `seq` cancels a stale hop. */
interface Placed { hex: Pos; at: Pos; goal: THREE.Vector3; placed: boolean; easing: boolean; seq: number }
interface PieceObj extends Placed { root: THREE.Group; seat: number; anim: boolean; ring: THREE.Mesh; wanderer: string; tint: number; mine: boolean; own: THREE.Material[]; hold: boolean; mini: MiniSlot }
/** An enemy token. `tip` tips the whole token over its base edge (dormant: lying on its side); `shown` is the
 *  activity being drawn (it can lag the state while an omen waits to play); `mats` are this token's own materials (dimmed). */
interface EnemyObj extends Placed {
  root: THREE.Group; tip: THREE.Group; figure: THREE.Group; uid: number; active: boolean; shown: boolean; anim: boolean; kind: string; dim: number;
  dying: boolean; pending: boolean; glow: THREE.Mesh; glowT: number; mats: { m: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial; c: THREE.Color }[]; lastDim: number;
  mini: MiniSlot; br: number;
}
const HP_BOX = new THREE.Box3();
const HP_AT = new THREE.Vector3();
/** Farther than this from its resting spot, a token snaps there (a skipped move) instead of easing (a fan-out change). */
const EASE_MAX = 0.045;

export class Board {
  readonly group = new THREE.Group();
  readonly tileGroup = new THREE.Group();
  readonly pieceGroup = new THREE.Group();
  readonly enemyGroup = new THREE.Group();
  readonly trackGroup = new THREE.Group();
  readonly tiles = new Map<string, TileObj>();
  readonly pieces = new Map<number, PieceObj>();
  readonly enemies = new Map<number, EnemyObj>();
  private terrainMats = new Map<string, THREE.Material[]>();
  private backMat: THREE.MeshStandardMaterial;
  private sideMat = mat(0x3a2a1a, { rough: 0.8 });
  /** Highlighted spaces / tiles (for drag snapping and clicks). */
  readonly moveSet = new Set<string>();
  readonly exploreSet = new Set<string>();
  private graph: { key: string; g: SpaceGraph } | null = null;
  /** The events of the state last shown in full (holds only apply to a state's events once). */
  private settled: GameEvent[] | null = null;
  private glowMat: THREE.MeshBasicMaterial | null = null;
  private spark: THREE.Sprite | null = null;
  private rings: THREE.Mesh[] = [];
  private ringMove: THREE.MeshBasicMaterial;
  private ringExplore: THREE.MeshBasicMaterial;
  private hoverRing: THREE.Mesh;
  private label: THREE.Sprite; private labelCtx: CanvasRenderingContext2D; private labelTex: THREE.CanvasTexture; private labelText = '';
  private pops: { s: THREE.Sprite; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; t: number }[] = [];
  /** Pings (right click on a tile or space): a pin in the pinger's token colour and rings spreading from it. */
  private pings: { g: THREE.Group; ring: THREE.Mesh; pin: THREE.Group; rm: THREE.MeshBasicMaterial; pm: THREE.MeshBasicMaterial; t: number }[] = [];
  /** The HP bar over the enemy being fought: one segment per star it takes to kill. */
  private hp!: { s: THREE.Sprite; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; uid: number | null; need: number; left: number; y: number; anim: boolean; drawn: string };
  private markers: THREE.Group[] = [];
  private markerTarget = [0, 0];
  private markerPos = [0, 0];
  private trackLen = 12;
  private trackA0 = 0; private trackSpan = 0.7;
  readonly anims: Anim[] = [];
  game: GameState | null = null;
  content: Content | null = null;
  looks: (AvatarLook | null)[] = [];
  mySeat = 0;
  reduced = false;
  private tmp = new THREE.Vector3();
  private blightMat = mat(0x9aff5a, { emissive: 0x6aff2a, ei: 1.4 });
  private turnGlow: THREE.Group; private turnMat: THREE.MeshBasicMaterial; private turnDiscMat: THREE.MeshBasicMaterial;
  private trackGeo: THREE.BufferGeometry[] = []; private trackTex: THREE.Texture | null = null;

  constructor() {
    this.group.add(this.tileGroup, this.pieceGroup, this.enemyGroup, this.trackGroup);
    this.backMat = new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.6 });
    this.ringMove = new THREE.MeshBasicMaterial({ color: 0xffc04a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.ringExplore = new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
    this.hoverRing = new THREE.Mesh(geo('b:hoverRing', () => new THREE.RingGeometry(0.035, 0.045, 24).rotateX(-Math.PI / 2)),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.hoverRing.visible = false; this.hoverRing.scale.setScalar(PIECE_S); this.group.add(this.hoverRing);
    // whose turn it is: a soft pulsing glow under that piece
    this.turnGlow = new THREE.Group(); this.turnGlow.visible = false; this.turnGlow.renderOrder = 3;
    this.turnMat = new THREE.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
    this.turnDiscMat = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffd080, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
    const tr = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.044, 32).rotateX(-Math.PI / 2), this.turnMat); tr.position.y = 0.003;
    const td = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15).rotateX(-Math.PI / 2), this.turnDiscMat); td.position.y = 0.002;
    this.turnGlow.add(td, tr); this.turnGlow.scale.setScalar(PIECE_S); this.group.add(this.turnGlow);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    this.labelCtx = cv.getContext('2d')!;
    this.labelTex = new THREE.CanvasTexture(cv); this.labelTex.colorSpace = THREE.SRGBColorSpace;
    this.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.labelTex, depthTest: false, transparent: true }));
    this.label.scale.set(0.32, 0.06, 1); this.label.visible = false; this.label.renderOrder = 10;
    this.group.add(this.label);
    for (let i = 0; i < 6; i++) {
      const pc = document.createElement('canvas'); pc.width = 128; pc.height = 64;
      const tex = new THREE.CanvasTexture(pc); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      s.scale.set(0.1, 0.05, 1); s.visible = false; s.renderOrder = 11; this.group.add(s);
      this.pops.push({ s, ctx: pc.getContext('2d')!, tex, t: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.visible = false; g.renderOrder = 9;
      const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const pm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false });
      const ring = new THREE.Mesh(geo('b:pingRing', () => new THREE.RingGeometry(0.03, 0.036, 32).rotateX(-Math.PI / 2)), rm);
      ring.position.y = 0.002; ring.renderOrder = 9;
      const pin = new THREE.Group();
      const tip = new THREE.Mesh(geo('b:pingTip', () => new THREE.ConeGeometry(0.009, 0.03, 12).rotateX(Math.PI)), pm); tip.position.y = 0.015;
      const ball = new THREE.Mesh(geo('b:pingBall', () => new THREE.SphereGeometry(0.011, 14, 10)), pm); ball.position.y = 0.034;
      tip.renderOrder = ball.renderOrder = 9;
      pin.add(tip, ball);
      g.add(ring, pin); this.group.add(g);
      this.pings.push({ g, ring, pin, rm, pm, t: 1 });
    }
    {
      const hc = document.createElement('canvas'); hc.width = 256; hc.height = 40;
      const tex = new THREE.CanvasTexture(hc); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      s.scale.set(0.12, 0.019, 1); s.visible = false; s.renderOrder = 11; this.group.add(s);
      this.hp = { s, ctx: hc.getContext('2d')!, tex, uid: null, need: 0, left: 0, y: 0, anim: false, drawn: '' };
    }
  }

  /** The bar is up while a fight roll waits (full: damage only lands on Accept), and while a fight's result plays. */
  private syncHp(g: GameState, resultComing: boolean): void {
    const pend = g.pending;
    if (pend.kind === 'roll' && pend.purpose === 'fight' && pend.enemy !== undefined) { if (!this.hp.anim) this.showHp(pend.enemy, pend.need); }
    else if (!resultComing && !this.hp.anim) this.hideHp();
  }

  /** Show (or move) the fight HP bar onto an enemy, full. */
  private showHp(uid: number, need: number): void {
    const o = this.enemies.get(uid);
    if (!o) { this.hideHp(); return; }
    const hp = this.hp;
    if (hp.uid !== uid) hp.y = -1; // measured above its head once it stands (update)
    hp.uid = uid; hp.need = need; hp.left = need;
    this.drawHp();
    hp.s.visible = true;
  }
  private hideHp(): void { this.hp.uid = null; this.hp.s.visible = false; this.hp.anim = false; }
  private drawHp(): void {
    const hp = this.hp;
    const sig = `${hp.need}:${hp.left.toFixed(2)}`;
    if (sig === hp.drawn) return;
    hp.drawn = sig;
    const c = hp.ctx, W = 256, H = 40, pad = 4, gap = 4;
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(20,10,6,0.85)'; c.strokeStyle = '#f0d9a8'; c.lineWidth = 3;
    c.beginPath(); c.roundRect(1.5, 1.5, W - 3, H - 3, 8); c.fill(); c.stroke();
    const n = Math.max(1, hp.need), w = (W - pad * 2 - 6 - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const x = pad + 3 + i * (w + gap), fill = clamp(hp.left - i, 0, 1);
      c.fillStyle = '#4a1a14'; c.fillRect(x, pad + 3, w, H - pad * 2 - 6);
      if (fill > 0) { c.fillStyle = '#e0453a'; c.fillRect(x, pad + 3, w * fill, H - pad * 2 - 6); c.fillStyle = 'rgba(255,190,170,0.5)'; c.fillRect(x, pad + 3, w * fill, 5); }
    }
    hp.tex.needsUpdate = true;
  }

  /**
   * A fight resolved: your wanderer strikes (the enemy shakes, its bar drains by the stars you dealt), then, if any
   * stars hurt you, it strikes back. A survivor's bar then goes away (it is back to full for the next fight).
   */
  async fightHit(uid: number, seat: number, dealt: number, need: number, struck: boolean, killed: boolean): Promise<void> {
    const o = this.enemies.get(uid), p = this.pieces.get(seat);
    if (!o) return;
    this.showHp(uid, need);
    this.hp.anim = true;
    if (p) await this.pieceStrike(p, o);
    HP_AT.copy(o.root.position); HP_AT.y += Math.max(0, this.hp.y) + 0.01; // above its bar
    this.popAt(HP_AT, dealt ? `-${dealt}` : 'miss', dealt ? '#ffd060' : '#d8c8a8');
    await this.drainHp(need - dealt, o);
    if (struck && p) await this.enemyAttack(uid, seat, false);
    await this.wait(killed ? 0.15 : 0.45);
    if (this.hp.anim && this.hp.uid === uid) {
      this.hp.anim = false;
      this.hideHp();
      if (this.game) this.syncHp(this.game, false); // the next queued fight's bar, if one is open
    }
  }

  private wait(s: number): Promise<void> { return new Promise((r) => setTimeout(r, s * 1000)); }

  /** Your piece lunges at the enemy and back. */
  private pieceStrike(p: PieceObj, o: EnemyObj): Promise<void> {
    p.anim = true; p.easing = false;
    const a = p.root.position.clone(), b = o.root.position.clone();
    const dir = b.sub(a); const reach = Math.max(0, dir.length() - 0.012);
    dir.normalize().multiplyScalar(this.reduced ? reach * 0.4 : reach * 0.8);
    let t = 0; const dur = this.reduced ? 0.4 : 0.55;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur; const u = clamp(t, 0, 1);
        const k = u < 0.4 ? easeOut(u / 0.4) : 1 - smooth((u - 0.4) / 0.6);
        p.root.position.copy(a).addScaledVector(dir, k); p.root.position.y = a.y + Math.sin(k * Math.PI * 0.5) * 0.012;
        if (u >= 1) { p.root.position.copy(a); p.anim = false; this.placeAll(); res(); return true; }
        return false;
      });
    });
  }

  /** The bar runs down to `to` while the enemy shudders (no shudder with reduced motion). */
  private drainHp(to: number, o: EnemyObj): Promise<void> {
    const hp = this.hp, from = hp.left;
    let t = 0; const dur = this.reduced ? 0.3 : 0.5;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur; const u = clamp(t, 0, 1);
        hp.left = from + (to - from) * easeOut(u);
        this.drawHp();
        if (!this.reduced && from > to) o.figure.position.x = Math.sin(u * Math.PI * 6) * 0.004 * (1 - u);
        if (u >= 1) { o.figure.position.x = 0; res(); return true; }
        return false;
      });
    });
  }

  private terrainMat(t: Terrain): THREE.Material[] {
    let m = this.terrainMats.get(t);
    if (!m) {
      const top = new THREE.MeshStandardMaterial({ map: terrainTex(t), roughness: 0.8, emissive: t === 'blighted' ? 0x4aff30 : 0, emissiveIntensity: t === 'blighted' ? 0.18 : 0 });
      if (t === 'blighted') top.emissiveMap = top.map;
      m = [this.sideMat, top, this.backMat];
      this.terrainMats.set(t, m);
    }
    return m;
  }
  /** A face-up tile's own painted top: terrain, region borders, slow / wild bands, emblem badges (cached per tile). */
  private tileMats = new Map<string, THREE.Material[]>();
  /** Give a tile its painted top (once it shows face up). */
  private paintTop(o: TileObj): void {
    const def = this.content?.tiles[o.id];
    const level = this.levelAt(o.hex);
    if (o.body && def) o.body.material = this.tileMat(def, level);
  }
  /** A space's encounter level (1 near the start tile … 4 at the border), as the rules count it; 0 with no game. */
  private levelAt(h: Hex): number {
    return this.game && this.content ? levelOn(this.game.tiles, this.content.tiles, h) : 0;
  }
  private tileMat(def: TileDef, level = 0): THREE.Material[] {
    const k = `${def.id}|${def.terrain}|${def.spaces ?? ''}|${level}`;
    let m = this.tileMats.get(k);
    if (!m) {
      const base = this.terrainMat(def.terrain)[1] as THREE.MeshStandardMaterial;
      const top = base.clone();
      top.map = paintTileTop(def, base.map!.image as HTMLCanvasElement, TILE_R / HEX, this.content?.enemies, level);
      if (def.terrain === 'blighted') top.emissiveMap = base.map; // the blight glows, the painted lines don't
      m = [this.sideMat, top, this.backMat];
      this.tileMats.set(k, m);
    }
    return m;
  }

  // ------------------------------------------------------------------------------------------------- tiles
  private buildTile(ts: { hex: Hex; tile: string; faceUp: boolean }): TileObj {
    const root = new THREE.Group(); hexToWorld(ts.hex, root.position, TABLE_Y);
    const flip = new THREE.Group(); flip.position.y = TILE_H / 2; root.add(flip);
    const props = new THREE.Group(); props.position.y = TILE_H / 2; props.scale.setScalar(BOARD_K); flip.add(props);
    const o: TileObj = { root, flip, props, hex: ts.hex, terrain: null, faceUp: ts.faceUp, id: ts.tile, anim: false, hl: null, body: null };
    root.userData.hex = ts.hex;
    this.tileGroup.add(root);
    this.dressTile(o);
    flip.rotation.z = ts.faceUp ? 0 : Math.PI;
    props.visible = ts.faceUp;
    return o;
  }

  private dressTile(o: TileObj): void {
    const def: TileDef | undefined = this.content?.tiles[o.id];
    const terrain: Terrain = def?.terrain ?? 'plains';
    if (o.terrain === terrain && o.flip.children.length) return;
    o.terrain = terrain;
    disposeMerged(o.props);
    o.flip.clear(); o.props.clear(); o.flip.add(o.props);
    const tileG = geo('b:tile', () => { const g = new THREE.CylinderGeometry(TILE_R, TILE_R, TILE_H, 6); setTopUvs(g, TILE_R, (y) => y > 0); return g; });
    // face-down tiles keep the plain terrain top until they turn up (painting regions costs a few ms a tile)
    const body = mesh(tileG, def && o.faceUp ? this.tileMat(def, this.levelAt(o.hex)) : this.terrainMat(terrain), 0, 0, 0, o.flip, false);
    o.body = body;
    body.userData.hex = o.hex;
    const P = o.props, h = (n: number) => hash(o.hex.q * 7 + 13, o.hex.r * 11 + 5, n);
    // spaces (hex units) — props keep clear of them, out toward the tile edges
    const sdef = def ?? { id: o.id };
    // props keep off the piece spots and the emblem badges
    const spots = [...localSpaces(sdef), ...regionMap(sdef, TILE_R / HEX, 64).badges];
    const at = (n: number, keep = 0.3): [number, number] => {
      let bx = 0, by = 0, bd = -1;
      for (let k = 0; k < 16; k++) {
        const a = h(n * 17 + k) * Math.PI * 2;
        const dev = ((((a + Math.PI / 6) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6; // from the nearest edge middle
        const rr = (0.5 + h(n * 17 + k + 300) * 0.36) * (0.8 / Math.cos(dev));
        const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
        let d = 9;
        for (const s of spots) d = Math.min(d, Math.hypot(x - s.x, y - s.y));
        if (d > keep) return [x * 0.1, y * 0.1];
        if (d > bd) { bd = d; bx = x; by = y; }
      }
      return [bx * 0.1, by * 0.1];
    };
    const trunk = mat(0x4a3020), leaf = mat(0x2f5a24, { flat: true }), leaf2 = mat(0x3d6e2a, { flat: true }), stone = mat(0x8a857c, { flat: true }), snow = mat(0xeef0f4);
    switch (terrain) {
      case 'forest':
        for (let i = 0; i < 5; i++) {
          const [x, z] = at(i); const s = 0.7 + h(i + 9) * 0.5;
          const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); P.add(t);
          mesh(geo('b:trunk', () => new THREE.CylinderGeometry(0.004, 0.006, 0.02, 5)), trunk, 0, 0.01, 0, t);
          mesh(geo('b:pine1', () => new THREE.ConeGeometry(0.02, 0.035, 6)), i % 2 ? leaf : leaf2, 0, 0.032, 0, t);
          mesh(geo('b:pine2', () => new THREE.ConeGeometry(0.015, 0.03, 6)), i % 2 ? leaf : leaf2, 0, 0.05, 0, t, false);
        }
        break;
      case 'plains':
        for (let i = 0; i < 7; i++) { const [x, z] = at(i, 0.22); mesh(geo('b:tuft', () => new THREE.ConeGeometry(0.005, 0.016, 4)), mat(0xb8b860, { flat: true }), x, 0.008, z, P, false); }
        { const [x, z] = at(20); mesh(geo('b:hay', () => new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10).rotateZ(Math.PI / 2)), mat(0xd8b060), x, 0.007, z, P); }
        break;
      case 'ruins':
        for (let i = 0; i < 3; i++) { const [x, z] = at(i); const hh = 0.02 + h(i + 3) * 0.03; mesh(geo(`b:pillar${Math.round(hh * 1000)}`, () => new THREE.CylinderGeometry(0.007, 0.008, hh, 7)), stone, x, hh / 2, z, P); }
        for (let i = 0; i < 4; i++) { const [x, z] = at(i + 10, 0.22); const r = mesh(geo('b:rubble', () => new THREE.BoxGeometry(0.012, 0.008, 0.01)), stone, x, 0.004, z, P, false); r.rotation.y = h(i) * 3; }
        { const [x, z] = at(31); mesh(geo('b:arch', () => new THREE.TorusGeometry(0.018, 0.004, 4, 10, Math.PI)), stone, x, 0.0, z, P).rotation.y = h(32) * 3; }
        break;
      case 'blighted': {
        for (let i = 0; i < 4; i++) { const [x, z] = at(i); const c = mesh(geo('b:crystal', () => new THREE.OctahedronGeometry(0.01).scale(0.7, 2, 0.7)), this.blightMat, x, 0.014, z, P, false); c.rotation.z = (h(i + 4) - 0.5) * 0.6; }
        const [x, z] = at(30);
        const dt = mesh(geo('b:deadTree', () => new THREE.CylinderGeometry(0.002, 0.005, 0.045, 4)), mat(0x2a2418), x, 0.022, z, P); dt.rotation.z = 0.2;
        break;
      }
      case 'mountain':
        for (let i = 0; i < 3; i++) {
          const [x, z] = at(i, 0.34); const s = 0.8 + h(i + 2) * 0.4;
          const m = new THREE.Group(); m.position.set(x, 0, z); m.scale.setScalar(s); P.add(m);
          mesh(geo('b:mtn', () => new THREE.ConeGeometry(0.035, 0.06, 6)), stone, 0, 0.03, 0, m);
          mesh(geo('b:snow', () => new THREE.ConeGeometry(0.0125, 0.02, 6)), snow, 0, 0.051, 0, m, false);
        }
        break;
      case 'marsh': {
        const [px, pz] = at(40, 0.36);
        mesh(geo('b:pool', () => new THREE.CircleGeometry(0.035, 14).rotateX(-Math.PI / 2)), mat(0x2a5a6a, { rough: 0.1, metal: 0.3 }), px, 0.001, pz, P, false);
        for (let i = 0; i < 8; i++) { const [x, z] = at(i, 0.22); mesh(geo('b:reed', () => new THREE.CylinderGeometry(0.0015, 0.0015, 0.03, 3)), mat(0x6a7a3a), x, 0.015, z, P, false); }
        break;
      }
      case 'crater': {
        // a pit pressed into the ground (scenery, named on the hover card): a dark floor, a low lip, embers at its heart.
        // Kept small and flat so it never reads as a piece or a marker.
        const [x, z] = at(40, 0.4);
        mesh(geo('b:craterFloor', () => new THREE.CircleGeometry(0.028, 18).rotateX(-Math.PI / 2)), mat(0x2a1a12, { rough: 1 }), x, 0.0008, z, P, false);
        mesh(geo('b:craterLip', () => new THREE.TorusGeometry(0.029, 0.0035, 4, 18).rotateX(Math.PI / 2).scale(1, 0.4, 1)), mat(0x5a4030, { flat: true }), x, 0.0008, z, P, false);
        mesh(geo('b:craterGlow', () => new THREE.CircleGeometry(0.011, 12).rotateX(-Math.PI / 2)), mat(0xff7a5a, { emissive: 0xff5a2a, ei: 1.1 }), x, 0.0012, z, P, false);
        break;
      }
    }
    // towns get huts
    const icons = def?.icons ?? [];
    if (icons.includes('town')) {
      for (let i = 0; i < 3; i++) {
        const [x, z] = at(i + 40);
        const hut = new THREE.Group(); hut.position.set(x, 0, z); hut.rotation.y = h(i + 41) * 3; P.add(hut);
        mesh(geo('b:hut', () => new THREE.BoxGeometry(0.02, 0.016, 0.018)), mat(0xc8b090), 0, 0.008, 0, hut);
        mesh(geo('b:roof', () => new THREE.ConeGeometry(0.017, 0.016, 4).rotateY(Math.PI / 4)), mat(0x8a3a24, { flat: true }), 0, 0.024, 0, hut);
      }
    }
    // props are decoration: small, so the spots and the pieces on them read first
    for (const c of P.children) { c.scale.multiplyScalar(PROP_K); c.position.y *= PROP_K; }
    // the spaces themselves are painted on the tile top (regions, borders, badges)
    // one draw call per material per tile instead of one per prop (props cast no shadow: too small to read)
    o.props.traverse((m) => { m.castShadow = false; });
    const vis = o.props.visible; o.props.visible = true;
    mergeStatic(o.props);
    o.props.visible = vis;
  }

  // ------------------------------------------------------------------------------------------------- pieces
  /** Sculpted minis share three materials (made on first use: needs a DOM canvas). */
  private miniMats: MiniMats | null = null;
  /** Detailed minis when zoomed in close; simple ones from the seated view. */
  private detail = false;
  private mm(): MiniMats { return (this.miniMats ??= makeMiniMats()); }
  private miniSlot(root: THREE.Object3D, get: (hi: boolean) => MiniGeo, mats: [THREE.Material, THREE.Material, THREE.Material]): MiniSlot {
    const g = get(this.detail);
    const ms = [g.body, g.glow, g.glass].map((x, i) => {
      const m = new THREE.Mesh(x ?? EMPTY, mats[i]!);
      m.visible = !!x; m.castShadow = i === 0; m.receiveShadow = i === 0;
      root.add(m);
      return m;
    }) as [THREE.Mesh, THREE.Mesh, THREE.Mesh];
    ms[2].renderOrder = 2;
    return { meshes: ms, get, hi: this.detail };
  }
  private applyDetail(s: MiniSlot): void {
    if (s.hi === this.detail) return;
    s.hi = this.detail;
    const g = s.get(this.detail);
    [g.body, g.glow, g.glass].forEach((x, i) => { const m = s.meshes[i]!; m.geometry = x ?? EMPTY; m.visible = !!x; });
  }
  /** Table: switch every mini to its detailed (zoomed in) or simple (seated view) geometry. */
  setDetail(hi: boolean): void {
    if (hi === this.detail) return;
    this.detail = hi;
    for (const p of this.pieces.values()) this.applyDetail(p.mini);
    for (const e of this.enemies.values()) this.applyDetail(e.mini);
  }
  private buildPiece(seat: number, w: WandererDef | undefined, tint: number): PieceObj {
    const root = new THREE.Group(); root.scale.setScalar(PIECE_S);
    const M = this.mm();
    const mine = seat === this.mySeat;
    // your own piece: a soft rim light in your token colour so it stands out among the others
    const own: THREE.Material[] = [];
    const skin = mine ? rimMaterial(M.skin, tint, 0.55) : M.skin;
    if (mine) own.push(skin);
    const mini = this.miniSlot(root, (hi) => wandererMini(w, hi), [skin, M.glow, M.glass]);
    // the painted base ring in the player's token colour
    const ring = mesh(geo('b:pRing2', () => new THREE.TorusGeometry(0.0303, 0.0028, 6, 32).rotateX(Math.PI / 2)), mat(tint, { emissive: tint, ei: 0.75, rough: 0.4 }), 0, 0.0036, 0, root, false);
    root.traverse((m) => { m.userData.piece = seat; });
    this.pieceGroup.add(root);
    return { root, seat, hex: { q: 0, r: 0, s: 0 }, at: { q: 0, r: 0, s: 0 }, goal: new THREE.Vector3(), placed: false, easing: false, seq: 0, anim: false, ring, wanderer: w?.id ?? '', tint, mine, own, hold: false, mini };
  }

  // ------------------------------------------------------------------------------------------------- enemies
  private buildEnemy(e: { uid: number; kind: string }, def: EnemyDef | undefined): EnemyObj {
    const root = new THREE.Group(); root.scale.setScalar(ENEMY_S);
    // a glow under the token while it acts (omen); its own material so each can fade on its own
    this.glowMat ??= new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff7a3a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const boss = isBoss(def);
    const glow = new THREE.Mesh(geo('b:eGlow', () => new THREE.PlaneGeometry(0.16, 0.16).rotateX(-Math.PI / 2)), this.glowMat.clone());
    glow.position.y = 0.0015; glow.visible = false; glow.renderOrder = 3; root.add(glow);
    if (boss) glow.scale.setScalar(1.3);
    const tip = new THREE.Group(); root.add(tip);
    const fig = new THREE.Group(); tip.add(fig);
    // base rim: the faction's colour, gold for bosses, else a dark red
    const fc = def?.side !== undefined ? this.content?.campaign.factions[def.side]?.color : undefined;
    const rim = fc ?? (boss ? 0xb08a3a : 0x7a2418);
    // own materials so a dormant token can dim without dimming every other one of its kind
    const M = this.mm();
    const own = [M.skin.clone(), M.glow.clone(), M.glass.clone()] as const;
    const mats: EnemyObj['mats'] = own.map((m) => ({ m, c: m.color.clone() }));
    const mini = this.miniSlot(fig, (hi) => enemyMini(def, rim, hi), [own[0], own[1], own[2]]);
    root.traverse((o) => { o.userData.enemy = e.uid; });
    this.enemyGroup.add(root);
    const br = mini.get(this.detail).radius;
    return { root, tip, figure: fig, uid: e.uid, hex: { q: 0, r: 0, s: 0 }, at: { q: 0, r: 0, s: 0 }, goal: new THREE.Vector3(), placed: false, easing: false, seq: 0, active: false, shown: false, anim: false, kind: e.kind, dim: 0, dying: false, pending: false, glow, glowT: 0, mats, lastDim: -1, mini, br };
  }

  // ------------------------------------------------------------------------------------------------- track
  buildTrack(): void {
    this.trackGroup.clear(); this.markers = [];
    for (const g of this.trackGeo) g.dispose();
    this.trackGeo = []; this.trackTex?.dispose(); this.trackTex = null;
    const c = this.content?.campaign;
    this.trackLen = c?.trackLength ?? 12;
    const R0 = 0.835, R1 = 0.975;
    // to the right-front of my seat, along the edge
    const myA = seatAngle(this.mySeat);
    this.trackA0 = myA - 0.5; this.trackSpan = -0.68; // decreasing world angle = my seat-local +x side
    const shape = new THREE.Shape();
    const a0 = this.trackA0, a1 = a0 + this.trackSpan;
    const pt = (r: number, a: number) => new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r);
    const N = 24;
    const p0 = pt(R0, a0); shape.moveTo(p0.x, p0.y);
    for (let i = 0; i <= N; i++) { const p = pt(R1, a0 + (this.trackSpan * i) / N); shape.lineTo(p.x, p.y); }
    for (let i = N; i >= 0; i--) { const p = pt(R0, a0 + (this.trackSpan * i) / N); shape.lineTo(p.x, p.y); }
    const ex = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 });
    ex.rotateX(Math.PI / 2); // shape xy → xz (y up becomes z); extrude along -y
    this.trackGeo.push(ex);
    mesh(ex, mat(0x6a4422, { rough: 0.55 }), 0, TABLE_Y + 0.015, 0, this.trackGroup);
    // notches + numbers
    const f0 = c?.factions[0].color ?? 0x9aa3ad, f1 = c?.factions[1].color ?? 0x4fa34a;
    const notches = new THREE.Group();
    for (let i = 0; i <= this.trackLen; i++) {
      const a = a0 + (this.trackSpan * i) / this.trackLen;
      const r = (R0 + R1) / 2;
      mesh(geo('b:notch', () => new THREE.CylinderGeometry(0.011, 0.011, 0.004, 12)), mat(i === this.trackLen ? 0xc89a3a : 0x2a180a, { rough: 0.9 }), Math.sin(a) * r, TABLE_Y + 0.017, Math.cos(a) * r, notches, false);
    }
    this.trackGroup.add(notches); mergeStatic(notches);
    for (const o of notches.children) if ((o as THREE.Mesh).userData.merged) this.trackGeo.push((o as THREE.Mesh).geometry);
    this.buildTrackLabels(c?.factions.map((f) => f.short || f.name) ?? ['', ''], [f0, f1], myA, R0, R1);
    // faction emblems at the ends
    for (const [side, col] of [[0, f0], [1, f1]] as const) {
      const g = new THREE.Group();
      mesh(geo('b:mBase', () => new THREE.CylinderGeometry(0.012, 0.014, 0.006, 12)), mat(0x1a1008), 0, 0.003, 0, g);
      mesh(geo('b:mPole', () => new THREE.CylinderGeometry(0.0018, 0.0018, 0.06, 5)), mat(0x2a1a0a), 0, 0.03, 0, g, false);
      const flag = mesh(geo('b:mFlag', () => new THREE.BoxGeometry(0.026, 0.018, 0.002).translate(0.013, 0, 0)), mat(col, { emissive: col, ei: 0.25 }), 0.002, 0.05, 0, g);
      flag.userData.flag = true;
      g.userData.side = side; g.scale.setScalar(1.6);
      this.trackGroup.add(g); this.markers.push(g);
    }
    this.markerPos = [this.markerTarget[0]!, this.markerTarget[1]!];
    this.placeMarkers();
  }
  /** Notch numbers along the outer edge and the two faction names at the start, all in one draw call (atlas). */
  private buildTrackLabels(names: string[], cols: number[], myA: number, R0: number, R1: number): void {
    const N = this.trackLen, cell = 64, W = 1024;
    const tex = canvasTex(W, 128, (c) => {
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 44px Georgia, serif'; c.lineWidth = 6; c.strokeStyle = 'rgba(20,10,4,0.85)';
      for (let i = 0; i <= N && i < W / cell; i++) {
        c.strokeText(String(i), i * cell + cell / 2, 34); c.fillStyle = i === N ? '#ffd27a' : '#f2e2bc'; c.fillText(String(i), i * cell + cell / 2, 34);
      }
      c.font = 'bold 50px Georgia, serif';
      names.slice(0, 2).forEach((n, k) => {
        const x = k * 512 + 256;
        c.strokeText(n, x, 98, 500); c.fillStyle = hexStr(cols[k] ?? 0xffffff); c.fillText(n, x, 98, 500);
      });
    });
    tex.anisotropy = 8;
    this.trackTex = tex;
    const parts: THREE.BufferGeometry[] = [];
    const quad = (w: number, h: number, u0: number, u1: number, v0: number, v1: number, x: number, z: number): void => {
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      g.rotateX(-Math.PI / 2).rotateY(myA).translate(x, 0, z); // text up points away from my seat
      parts.push(g);
    };
    for (let i = 0; i <= N && i < W / cell; i++) {
      const a = this.trackA0 + (this.trackSpan * i) / N, r = R1 + 0.03;
      quad(0.04, 0.04, (i * cell) / W, ((i + 1) * cell) / W, 0.5, 1, Math.sin(a) * r, Math.cos(a) * r);
    }
    for (let k = 0; k < 2; k++) {
      const a = this.trackA0 + 0.13, r = k === 0 ? R0 + 0.025 : R1 - 0.025;
      quad(0.12, 0.03, k * 0.5, k * 0.5 + 0.5, 0, 0.5, Math.sin(a) * r, Math.cos(a) * r);
    }
    const g = mergeGeometries(parts); for (const p of parts) p.dispose();
    if (!g) return;
    this.trackGeo.push(g);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.y = TABLE_Y + 0.0035; m.renderOrder = 1; m.userData.ownMat = true;
    this.trackGroup.add(m);
    this.trackLabelMat?.dispose(); this.trackLabelMat = m.material as THREE.Material;
  }
  private trackLabelMat: THREE.Material | null = null;

  private trackPos(side: number, v: number, out: THREE.Vector3): THREE.Vector3 {
    const a = this.trackA0 + (this.trackSpan * clamp(v, 0, this.trackLen)) / this.trackLen;
    const r = side === 0 ? 0.862 : 0.948;
    return out.set(Math.sin(a) * r, TABLE_Y + 0.018, Math.cos(a) * r);
  }
  private placeMarkers(): void {
    this.markers.forEach((m, i) => { this.trackPos(i, this.markerPos[i]!, m.position); m.rotation.y = this.trackA0 + Math.PI; });
  }

  // ------------------------------------------------------------------------------------------------- sync
  /**
   * Full sync to a state. A new state's events haven't been animated yet, so whatever they will animate is held where
   * it was (a moving piece or enemy, a flipping tile, a dying or spawning enemy, enemies an omen is about to wake) until
   * playEvents gets to it, or settle() shows everything as it is.
   */
  sync(g: GameState | null, c: Content | null): void {
    const contentChanged = c !== this.content;
    this.game = g; this.content = c;
    if (contentChanged || !g) {
      for (const t of this.tiles.values()) { disposeMerged(t.root); this.tileGroup.remove(t.root); }
      this.tiles.clear();
      for (const p of this.pieces.values()) this.dropPiece(p);
      this.pieces.clear();
      for (const e of this.enemies.values()) this.dropEnemy(e);
      this.enemies.clear();
      this.graph = null;
      if (contentChanged) this.buildTrack();
      if (!g) return;
    }
    const evs = g.events ?? [];
    const fresh = evs !== this.settled && evs.length > 0;
    const held = { seats: new Set<number>(), moves: new Map<number, Pos>(), flips: new Set<string>(), dying: new Set<number>(), spawn: new Set<number>(), wake: new Set<string>() };
    if (fresh) {
      for (const e of evs) {
        if (e.e === 'move') held.seats.add(e.seat);
        else if (e.e === 'enemyMove') { if (!held.moves.has(e.uid)) held.moves.set(e.uid, e.from); } // where its route starts
        else if (e.e === 'flip') held.flips.add(key(e.hex));
        else if (e.e === 'enemyDie') held.dying.add(e.uid);
        else if (e.e === 'enemySpawn') held.spawn.add(e.uid);
        else if (e.e === 'omen') for (const k of [...(e.activates ?? []), ...(e.kinds ?? [])]) held.wake.add(k);
      }
    }
    // tiles
    const seen = new Set<string>();
    for (const ts of g.tiles) {
      const k = key(ts.hex); seen.add(k);
      let o = this.tiles.get(k);
      if (!o) { o = this.buildTile(held.flips.has(k) ? { ...ts, faceUp: false } : ts); this.tiles.set(k, o); }
      else if (o.id !== ts.tile) { o.id = ts.tile; o.terrain = null; this.dressTile(o); }
      if (held.flips.has(k)) continue;
      if (!o.anim && o.faceUp !== ts.faceUp) { o.flip.rotation.z = ts.faceUp ? 0 : Math.PI; o.props.visible = ts.faceUp; }
      if (ts.faceUp && !o.faceUp) this.paintTop(o);
      o.faceUp = ts.faceUp;
    }
    for (const [k, o] of this.tiles) if (!seen.has(k)) { disposeMerged(o.root); this.tileGroup.remove(o.root); this.tiles.delete(k); }
    // pieces
    const seats = new Set<number>();
    for (const p of g.players) {
      seats.add(p.seat);
      const tint = this.tintOf(p.seat);
      let o = this.pieces.get(p.seat);
      if (o && (o.wanderer !== p.wanderer || o.tint !== tint || o.mine !== (p.seat === this.mySeat))) { this.dropPiece(o); o = undefined; }
      if (!o) { o = this.buildPiece(p.seat, c?.wanderers[p.wanderer], tint); this.pieces.set(p.seat, o); o.at = p.hex; }
      o.hex = p.hex;
      o.hold = held.seats.has(p.seat);
      if (!o.hold) o.at = p.hex; // a held piece stays drawn where it was until its move plays
    }
    for (const [s, o] of this.pieces) if (!seats.has(s)) { this.dropPiece(o); this.pieces.delete(s); }
    // enemies
    const uids = new Set<number>();
    for (const e of g.enemies) {
      uids.add(e.uid);
      let o = this.enemies.get(e.uid);
      const isNew = !o;
      if (!o) { o = this.buildEnemy(e, c?.enemies[e.kind]); this.enemies.set(e.uid, o); o.shown = e.active; o.dim = e.active ? 0 : 1; }
      o.active = e.active;
      if (!(o.shown !== e.active && held.wake.has(e.kind))) o.shown = e.active;
      if (isNew && held.spawn.has(e.uid)) o.root.scale.setScalar(0.001);
      // drawn where it stands until its moves play: a new one where its route starts, else where it already was
      // (one standing on a face-down tile that is about to flip rides the flip, then hops onto its new space)
      const from = held.moves.get(e.uid);
      o.pending = !!from;
      if (isNew) o.at = from ?? e.hex;
      else if (!from && !(o.at.s < 0 && held.flips.has(key(o.at)) && !samePos(o.at, e.hex))) o.at = e.hex;
      o.hex = e.hex;
    }
    for (const [u, o] of this.enemies) {
      if (uids.has(u)) { o.dying = false; continue; }
      if (held.dying.has(u) || o.anim) { o.dying = true; continue; }
      this.dropEnemy(o); this.enemies.delete(u);
    }
    this.placeAll();
    this.syncHp(g, fresh && evs.some((e) => e.e === 'fightHit'));
    // power
    this.markerTarget = [g.power[0], g.power[1]];
    if (!fresh) this.settled = evs;
  }

  /** Show the state as it is: release every hold (after the events played, or when they are skipped). */
  settle(): void {
    const g = this.game;
    if (!g) return;
    this.settled = g.events ?? [];
    for (const o of this.pieces.values()) { o.hold = false; o.at = o.hex; }
    for (const [u, o] of this.enemies) {
      o.shown = o.active;
      if (!o.dying) o.at = o.hex;
      if (o.dying && !o.anim) { this.dropEnemy(o); this.enemies.delete(u); }
    }
    for (const t of this.tiles.values()) {
      const ts = g.tiles.find((x) => x.hex.q === t.hex.q && x.hex.r === t.hex.r);
      if (ts && !t.anim && t.faceUp !== ts.faceUp) { if (ts.faceUp) this.paintTop(t); t.faceUp = ts.faceUp; t.flip.rotation.z = ts.faceUp ? 0 : Math.PI; t.props.visible = ts.faceUp; }
    }
    for (const o of this.enemies.values()) if (!o.anim && o.root.scale.x < ENEMY_S * 0.5 && !o.dying) o.root.scale.setScalar(ENEMY_S);
    this.placeAll();
    this.hp.anim = false;
    this.syncHp(g, false);
  }

  /**
   * Rest every piece and enemy that isn't animating or held on the space it is drawn on (several on one space fan
   * out). A token new to the board, or far from that spot (its move was skipped), is put there at once; one already
   * close (a fan-out change: someone arrived or left) glides there in update().
   */
  private placeAll(): void {
    for (const o of this.pieces.values()) if (!o.anim && (!o.hold || !o.placed)) this.rest(o, this.piecePos(o.seat, o.at, o.goal));
    for (const o of this.enemies.values()) if (!o.anim && !o.dying) this.rest(o, this.enemyPos(o, o.at, o.goal));
  }
  private rest(o: Placed & { root: THREE.Object3D }, goal: THREE.Vector3): void {
    const d = o.root.position.distanceTo(goal);
    o.easing = o.placed && d > 1e-6 && d <= EASE_MAX;
    if (!o.easing) o.root.position.copy(goal);
    o.placed = true;
  }
  /** Ease resting tokens toward their spots (no allocation; called every frame). */
  private easeTokens(dt: number): void {
    const k = damp(this.reduced ? 18 : 10, dt);
    for (const o of this.pieces.values()) if (o.easing) this.easeOne(o, !o.anim && !o.hold, k);
    for (const o of this.enemies.values()) if (o.easing) this.easeOne(o, !o.anim && !o.dying, k);
  }
  private easeOne(o: Placed & { root: THREE.Object3D }, free: boolean, k: number): void {
    if (!free) { o.easing = false; return; } // an animation or a hold took it over
    const p = o.root.position;
    if (p.distanceToSquared(o.goal) < 1e-10) { p.copy(o.goal); o.easing = false; } else p.lerp(o.goal, k);
  }
  /** Every gliding token straight onto its spot (tab hidden). */
  private snapTokens(): void {
    for (const o of this.pieces.values()) if (o.easing) { o.easing = false; if (!o.anim && !o.hold) o.root.position.copy(o.goal); }
    for (const o of this.enemies.values()) if (o.easing) { o.easing = false; if (!o.anim && !o.dying) o.root.position.copy(o.goal); }
  }

  private dropPiece(o: PieceObj): void { this.pieceGroup.remove(o.root); for (const m of o.own) m.dispose(); o.own.length = 0; }
  private dropEnemy(o: EnemyObj): void {
    this.enemyGroup.remove(o.root);
    for (const x of o.mats) x.m.dispose();
    (o.glow.material as THREE.Material).dispose();
    o.mats.length = 0;
  }

  /** The tile def at a hex (undefined = no tile there). */
  defAt(h: Hex): (Pick<TileDef, 'id'> & { spaces?: number }) | undefined {
    const t = this.tiles.get(key(h));
    if (!t) return undefined;
    return this.content?.tiles[t.id] ?? { id: t.id };
  }
  /** World spot of a space (tile-top height). */
  spotPos(p: Pos, out: THREE.Vector3): THREE.Vector3 {
    const def = this.defAt(p);
    // s < 0: a face-down tile as a whole (enemies may stand there): the centre of its back
    if (!def || p.s < 0) return hexToWorld(p, out, TILE_TOP);
    return spaceToWorld(p, def, out, TILE_TOP);
  }
  /** The face-up space whose painted region is under world (x, z) (d = 0); with `onlyHighlighted`, a highlighted
   *  region under it, else the nearest highlighted space (d = its distance) for forgiving drops. */
  spaceAt(x: number, z: number, onlyHighlighted = false): { pos: Pos; d: number } | null {
    const under = spaceUnder(x, z, (h) => (this.tiles.get(key(h))?.faceUp ? this.defAt(h) : undefined));
    if (under && (!onlyHighlighted || this.moveSet.has(posKey(under)))) return { pos: under, d: 0 };
    if (!onlyHighlighted) return null;
    return nearestSpace(x, z, (h) => (this.tiles.get(key(h))?.faceUp ? this.defAt(h) : undefined), (p) => this.moveSet.has(posKey(p)));
  }

  /** Who stands on a space, in a stable order: wanderers by seat, then enemies by uid. */
  private occupants(p: Pos): { seats: number[]; uids: number[] } {
    // where tokens are drawn (`at`), not the state: a token whose move hasn't played yet still holds its old slot
    const seats: number[] = [], uids: number[] = [];
    for (const x of this.pieces.values()) if (samePos(x.at, p)) seats.push(x.seat);
    for (const e of this.enemies.values()) if (samePos(e.at, p)) uids.push(e.uid);
    seats.sort((a, b) => a - b); uids.sort((a, b) => a - b);
    return { seats, uids };
  }
  private fan(i: number, n: number, out: THREE.Vector3): THREE.Vector3 {
    if (n <= 1) return out;
    const a = (i / n) * Math.PI * 2 + 0.7, r = SPREAD * (n > 2 ? 1.25 : 1);
    out.x += Math.cos(a) * r; out.z += Math.sin(a) * r;
    return out;
  }
  /** World spot for a piece on a space, fanned out when several share it. */
  piecePos(seat: number, p: Pos, out: THREE.Vector3): THREE.Vector3 {
    this.spotPos(p, out);
    const o = this.occupants(p);
    const i = o.seats.indexOf(seat);
    return this.fan(i < 0 ? o.seats.length : i, Math.max(o.seats.length + o.uids.length, i < 0 ? o.seats.length + o.uids.length + 1 : 0), out);
  }
  private enemyPos(o: EnemyObj, p: Pos, out: THREE.Vector3): THREE.Vector3 {
    this.spotPos(p, out);
    const oc = this.occupants(p);
    const n = oc.seats.length + oc.uids.length;
    const i = oc.uids.indexOf(o.uid);
    return this.fan(i < 0 ? n : oc.seats.length + i, i < 0 ? n + 1 : n, out);
  }

  /** Shortest walk between two spaces over the board's space graph (for enemy moves). Ends included. */
  private walk(a: Pos, b: Pos): Pos[] {
    const g = this.game, c = this.content;
    if (!g || !c || samePos(a, b)) return [a, b];
    const gk = g.tiles.map((t) => `${t.hex.q},${t.hex.r}:${t.tile}`).join('|');
    if (!this.graph || this.graph.key !== gk) this.graph = { key: gk, g: buildSpaceGraph(g.tiles, c.tiles) };
    const graph = this.graph.g;
    const prev = new Map<string, Pos | null>([[posKey(a), null]]);
    const q: Pos[] = [a];
    while (q.length) {
      const x = q.shift()!;
      if (samePos(x, b)) break;
      for (const n of graph.get(posKey(x)) ?? []) if (!prev.has(posKey(n))) { prev.set(posKey(n), x); q.push(n); }
    }
    if (!prev.has(posKey(b))) return [a, b];
    const out: Pos[] = [];
    for (let x: Pos | null = b; x; x = prev.get(posKey(x)) ?? null) out.unshift(x);
    return out.length > 6 ? [a, b] : out;
  }

  // ------------------------------------------------------------------------------------------------- highlights / hover
  /** Glow rings: warm gold on reachable spaces, cool blue round flippable tiles. */
  setHighlights(move: Pos[], explore: Hex[]): void {
    this.moveSet.clear(); this.exploreSet.clear();
    for (const p of move) this.moveSet.add(posKey(p));
    for (const h of explore) this.exploreSet.add(key(h));
    let i = 0;
    for (const h of explore) {
      let r = this.rings[i];
      if (!r) {
        r = new THREE.Mesh(geo('b:hlRing', () => new THREE.RingGeometry(TILE_R * 0.78, TILE_R * 0.95, 6, 1, Math.PI / 2).rotateX(-Math.PI / 2)), this.ringExplore);
        r.renderOrder = 2; this.group.add(r); this.rings.push(r);
      }
      r.visible = true;
      hexToWorld(h, r.position, TILE_TOP + 0.002);
      r.userData.hex = h;
      i++;
    }
    for (; i < this.rings.length; i++) this.rings[i]!.visible = false;
    // reachable spaces: the whole region is tinted gold with a glowing edge (one overlay per tile, bits per region)
    for (const t of this.tiles.values()) { const u = this.hlUniforms(t, false); if (u) u.uBits.value = 0; }
    for (const p of move) {
      if (p.s < 0) continue; // a whole face-down tile has no region to tint
      const t = this.tiles.get(key(p));
      const u = t && this.hlUniforms(t, true);
      if (u) u.uBits.value += 2 ** p.s;
    }
    for (const t of this.tiles.values()) this.showHl(t);
  }
  private hlTiles: TileObj[] = [];
  /** A tile's highlight overlay uniforms (made on demand: `make`). */
  private hlUniforms(t: TileObj, make: boolean): { uBits: { value: number }; uHover: { value: number }; uOp: { value: number } } | null {
    if (!t.hl) {
      const def = this.defAt(t.hex);
      if (!make || !def) return null;
      const m = highlightMaterial(regionTexture(def, TILE_R / HEX));
      t.hl = new THREE.Mesh(geo('b:hlTop', () => hexTopGeometry(TILE_R)), m);
      t.hl.renderOrder = 2; t.hl.visible = false;
      hexToWorld(t.hex, t.hl.position, TILE_TOP + 0.0012);
      this.group.add(t.hl); this.hlTiles.push(t);
    }
    return (t.hl.material as THREE.ShaderMaterial).uniforms as unknown as { uBits: { value: number }; uHover: { value: number }; uOp: { value: number } };
  }
  private showHl(t: TileObj): void {
    if (!t.hl) return;
    const u = (t.hl.material as THREE.ShaderMaterial).uniforms;
    t.hl.visible = t.faceUp && (u.uBits!.value > 0 || u.uHover!.value >= 0);
  }
  private hovered: Pos | null = null;
  /** Light up the region under the pointer / the dragged piece (null: none). */
  hoverSpace(p: Pos | null): void {
    if (this.hovered && p && samePos(this.hovered, p)) return;
    if (this.hovered) { const t = this.tiles.get(key(this.hovered)); const u = t && this.hlUniforms(t, false); if (u && t) { u.uHover.value = -1; this.showHl(t); } }
    this.hovered = p;
    if (!p) return;
    const t = this.tiles.get(key(p));
    const u = t && this.hlUniforms(t, true);
    if (u && t) { u.uHover.value = p.s; this.showHl(t); }
  }

  setHover(h: Hex | null, kind: 'tile' | 'piece' | 'enemy' | null, target: THREE.Object3D | null): void {
    if (kind === 'piece' || kind === 'enemy') {
      this.hoverRing.visible = true;
      this.hoverRing.position.copy(target!.position); this.hoverRing.position.y += 0.002;
    } else this.hoverRing.visible = false;
    if (!h) { this.label.visible = false; return; }
    const t = this.tiles.get(key(h));
    let text = '';
    if (kind === 'enemy' && target) {
      const eo = [...this.enemies.values()].find((e) => e.root === target);
      const def = eo ? this.content?.enemies[eo.kind] : undefined;
      text = def ? `${def.name}${eo && !eo.active ? ' (dormant)' : ''}` : '';
    } else if (kind === 'piece' && target) {
      const po = [...this.pieces.values()].find((p) => p.root === target);
      const pl = po ? this.game?.players.find((p) => p.seat === po.seat) : undefined;
      text = pl ? `${pl.name} · ${this.content?.wanderers[pl.wanderer]?.name ?? pl.wanderer}` : '';
    } else if (t) {
      text = t.faceUp ? this.content?.tiles[t.id]?.name ?? t.id : 'Unexplored';
    }
    if (!text) { this.label.visible = false; return; }
    if (text !== this.labelText) {
      this.labelText = text;
      const c = this.labelCtx;
      c.clearRect(0, 0, 512, 96);
      c.font = 'bold 44px Georgia, serif';
      const w = Math.min(500, c.measureText(text).width + 40);
      c.fillStyle = 'rgba(20,12,6,0.82)'; c.strokeStyle = 'rgba(220,180,100,0.9)'; c.lineWidth = 3;
      c.beginPath(); c.roundRect(256 - w / 2, 14, w, 68, 14); c.fill(); c.stroke();
      c.fillStyle = '#f4e4c0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 50, 470);
      this.labelTex.needsUpdate = true;
    }
    this.label.visible = true;
    hexToWorld(h, this.label.position, TILE_TOP + 0.09);
  }
  /** Scale the label with camera distance so it stays readable but small. */
  scaleLabel(dist: number): void { const s = clamp(dist * 0.22, 0.06, 0.4); this.label.scale.set(s, s * 0.1875, 1); }

  popNumber(seat: number, text: string, color: string): void {
    const po = this.pieces.get(seat);
    this.popAt(po ? po.root.position : null, text, color);
  }
  /** A seat's token colour (their avatar's choice, else the seat's default). */
  tintOf(seat: number): number { return this.looks[seat]?.tokenColor ?? [0xe05a4a, 0x4a9ae0, 0x6ad05a, 0xe0c04a][seat % 4]!; }
  /** Ping a space (s < 0: the whole tile) for everyone to see: a pin in that seat's colour, rings spreading out. */
  ping(p: Pos, seat: number): void {
    const x = this.pings.find((k) => k.t >= 1) ?? this.pings.reduce((a, b) => (a.t > b.t ? a : b));
    this.spotPos(p, x.g.position);
    const c = this.tintOf(seat);
    x.rm.color.setHex(c); x.pm.color.setHex(c);
    x.t = 0; x.g.visible = true;
  }
  /** A floating number rising from a point on the board (null: the board's centre). */
  popAt(at: THREE.Vector3 | null, text: string, color: string): void {
    const p = this.pops.find((x) => x.t >= 1) ?? this.pops[0]!;
    const c = p.ctx; c.clearRect(0, 0, 128, 64);
    c.font = 'bold 46px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.strokeText(text, 64, 34); c.fillStyle = color; c.fillText(text, 64, 34);
    p.tex.needsUpdate = true;
    if (at) p.s.position.copy(at); else p.s.position.set(0, TILE_TOP, 0);
    p.s.position.y += 0.06; p.t = 0; p.s.visible = true;
    p.s.userData.y0 = p.s.position.y;
  }

  // ------------------------------------------------------------------------------------------------- animations
  flipTile(h: Hex): Promise<void> {
    const o = this.tiles.get(key(h));
    if (!o) return Promise.resolve();
    const dur = this.reduced ? 0.45 : 0.8;
    o.anim = true; o.props.visible = true;
    this.paintTop(o);
    o.flip.rotation.z = Math.PI;
    // enemies standing on its back ride the lift, then hop onto the spaces the state gives them
    const riders: { e: EnemyObj; y: number }[] = [];
    for (const e of this.enemies.values()) {
      if (e.at.s >= 0 || e.at.q !== h.q || e.at.r !== h.r || e.anim || e.dying) continue;
      e.anim = true; e.easing = false; e.seq++;
      riders.push({ e, y: e.root.position.y });
    }
    let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur;
        const u = clamp(t, 0, 1);
        const lift = Math.sin(u * Math.PI) * (this.reduced ? 0.04 : 0.09);
        o.flip.position.y = TILE_H / 2 + lift;
        o.flip.rotation.z = Math.PI * (1 - smooth((u - 0.12) / 0.7));
        o.props.visible = u > 0.45;
        for (const r of riders) r.e.root.position.y = r.y + lift;
        if (u >= 1) {
          o.flip.position.y = TILE_H / 2; o.flip.rotation.z = 0; o.anim = false; o.faceUp = true;
          for (const r of riders) {
            r.e.root.position.y = r.y; r.e.anim = false;
            // its own move events (if any) carry it on; else it settles onto the space it now has
            if (!r.e.pending && !r.e.dying && !samePos(r.e.at, r.e.hex)) void this.moveEnemyRoute(r.e.uid, [r.e.hex]);
          }
          this.placeAll();
          res(); return true;
        }
        return false;
      });
    });
  }

  /**
   * Hop a token through world points (one hop per space), then let it rest. A newer hop of the same token (a later
   * state's move started before this one ended) cancels this one where it is; the newer one starts from there.
   */
  private hopThrough(o: Placed & { root: THREE.Object3D; anim: boolean }, pts: THREE.Vector3[]): Promise<void> {
    const hop = this.reduced ? 0.2 : 0.3, height = this.reduced ? 0.012 : 0.025;
    const obj = o.root, seq = ++o.seq;
    o.anim = true; o.easing = false;
    let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        if (o.seq !== seq) { res(); return true; }
        t += dt / hop;
        const seg = Math.min(Math.floor(t), pts.length - 2), u = clamp(t - seg, 0, 1);
        const a = pts[seg]!, b = pts[seg + 1]!;
        obj.position.lerpVectors(a, b, smooth(u));
        obj.position.y = lerp(a.y, b.y, u) + Math.sin(u * Math.PI) * height;
        if (t >= pts.length - 1) { obj.position.copy(pts[pts.length - 1]!); o.anim = false; this.placeAll(); res(); return true; }
        return false;
      });
    });
  }

  /** Walk a wanderer spot to spot along its path (the path may or may not start with where it stood). */
  movePiece(seat: number, path: Pos[]): Promise<void> {
    const o = this.pieces.get(seat);
    if (!o) return Promise.resolve();
    o.hold = false;
    if (path.length === 0) { o.at = o.hex; this.placeAll(); return Promise.resolve(); }
    o.at = path[path.length - 1]!;
    o.anim = true;
    this.placeAll(); // whoever shares the spaces it leaves or joins makes room
    const pts = path.map((p, i) => (i === path.length - 1 ? this.piecePos(seat, p, new THREE.Vector3()) : this.spotPos(p, new THREE.Vector3())));
    const start = o.root.position.clone();
    if (pts[0]!.distanceTo(start) < 0.004) pts[0] = start; else pts.unshift(start);
    if (pts.length < 2) pts.push(start.clone());
    return this.hopThrough(o, pts);
  }

  /** Move an enemy one step (`from` → `to`); see moveEnemyRoute. */
  moveEnemy(uid: number, to: Pos, from?: Pos): Promise<void> {
    return this.moveEnemyRoute(uid, from ? [from, to] : [to]);
  }

  /**
   * An enemy's whole move for the moment: hop spot to spot from where it is drawn through each space of `route` (gaps
   * filled by the shortest walk), the same hops as a wanderer's. A route that goes nowhere doesn't animate at all.
   */
  moveEnemyRoute(uid: number, route: Pos[]): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    o.pending = false;
    const spaces: Pos[] = [o.at];
    for (const p of route) {
      const last = spaces[spaces.length - 1]!;
      if (samePos(last, p)) continue;
      const w = this.walk(last, p);
      for (let i = 1; i < w.length; i++) spaces.push(w[i]!);
    }
    if (spaces.length < 2) { this.placeAll(); return Promise.resolve(); }
    o.at = spaces[spaces.length - 1]!;
    o.anim = true;
    this.placeAll(); // whoever shares the spaces it leaves or joins makes room
    const pts = spaces.map((p, i) => (i === 0 ? o.root.position.clone() : i === spaces.length - 1 ? this.enemyPos(o, p, new THREE.Vector3()) : this.spotPos(p, new THREE.Vector3())));
    return this.hopThrough(o, pts);
  }

  /** An enemy strikes a wanderer: a lunge at the piece, or (ranged) a small spark flying to it. */
  enemyAttack(uid: number, seat: number, ranged: boolean): Promise<void> {
    const o = this.enemies.get(uid), p = this.pieces.get(seat);
    if (!o || !p) return Promise.resolve();
    if (!o.anim && !o.dying) { o.easing = false; o.root.position.copy(this.enemyPos(o, o.at, o.goal)); }
    o.glowT = Math.max(o.glowT, 0.8);
    const a = o.root.position.clone(), b = p.root.position.clone();
    if (ranged) {
      if (!this.spark) {
        this.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.spark.renderOrder = 12; this.group.add(this.spark);
      }
      const s = this.spark;
      s.visible = true; s.scale.setScalar(0.03);
      a.y += 0.03; b.y += 0.03;
      let t = 0; const dur = this.reduced ? 0.35 : 0.5;
      return new Promise((res) => {
        this.anims.push((dt) => {
          t += dt / dur; const u = clamp(t, 0, 1);
          s.position.lerpVectors(a, b, u); s.position.y += Math.sin(u * Math.PI) * 0.05;
          s.scale.setScalar(0.025 + u * 0.02);
          if (u >= 1) { s.visible = false; res(); return true; }
          return false;
        });
      });
    }
    o.anim = true; o.seq++; // a lunge takes over from any hop still running
    const dir = b.clone().sub(a); const reach = Math.max(0, dir.length() - 0.012);
    dir.normalize().multiplyScalar(this.reduced ? reach * 0.4 : reach * 0.8);
    let t = 0; const dur = this.reduced ? 0.4 : 0.55;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur; const u = clamp(t, 0, 1);
        const k = u < 0.4 ? easeOut(u / 0.4) : 1 - smooth((u - 0.4) / 0.6);
        o.root.position.copy(a).addScaledVector(dir, k); o.root.position.y = a.y + Math.sin(k * Math.PI * 0.5) * 0.012;
        o.tip.rotation.x = k * 0.25;
        if (u >= 1) { o.root.position.copy(a); o.tip.rotation.x = 0; o.anim = false; this.placeAll(); res(); return true; }
        return false;
      });
    });
  }

  /** The end-of-round omen: enemies of these kinds stand up (if dormant) and glow as they act. */
  omen(kinds: string[], acted: number[]): Promise<void> {
    let any = false;
    for (const o of this.enemies.values()) {
      if (!kinds.includes(o.kind) && !acted.includes(o.uid)) continue;
      any = true;
      o.shown = o.active;
      o.glowT = 1;
    }
    return new Promise((r) => setTimeout(r, any ? (this.reduced ? 500 : 900) : 200));
  }

  spawnEnemy(uid: number): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    // it appears in place: grows and rises a little out of its own spot (never slides there)
    o.anim = true; o.easing = false; o.seq++; let t = 0;
    const spot = this.enemyPos(o, o.at, new THREE.Vector3());
    o.root.position.copy(spot);
    const rise = this.reduced ? 0.004 : 0.012, dur = this.reduced ? 0.3 : 0.45;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur; const u = clamp(t, 0, 1);
        o.root.scale.setScalar(ENEMY_S * Math.max(0.01, easeOut(u) * (1 + Math.sin(u * Math.PI) * (this.reduced ? 0 : 0.12))));
        o.root.position.y = spot.y - rise * (1 - easeOut(u));
        if (u >= 1) { o.root.scale.setScalar(ENEMY_S); o.root.position.y = spot.y; o.anim = false; this.placeAll(); res(); return true; }
        return false;
      });
    });
  }

  /** It falls over (tips onto its side), then sinks away. */
  killEnemy(uid: number): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    o.anim = true; o.easing = false; o.seq++; let t = 0; // where it stands (a hop still running stops there)
    const d0 = o.dim;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / (this.reduced ? 0.6 : 0.9); const u = clamp(t, 0, 1);
        this.tipTo(o, Math.max(d0, easeOut(u / 0.45) ** 2));
        o.root.scale.setScalar(ENEMY_S * (1 - smooth((u - 0.55) / 0.45) * 0.99));
        if (u >= 1) {
          o.anim = false;
          if (!this.game?.enemies.some((e) => e.uid === uid)) { this.dropEnemy(o); this.enemies.delete(uid); }
          else { o.dying = false; o.root.scale.setScalar(ENEMY_S); }
          this.placeAll(); // the others on its space close the gap (glide)
          res(); return true;
        }
        return false;
      });
    });
  }

  defeated(seat: number): Promise<void> {
    const o = this.pieces.get(seat);
    if (!o) return Promise.resolve();
    let t = 0; o.anim = true;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / 1.0; const u = clamp(t, 0, 1);
        o.root.rotation.z = Math.sin(Math.min(1, u * 2) * Math.PI / 2) * 1.4 * (1 - smooth((u - 0.6) / 0.4));
        if (u >= 1) { o.root.rotation.z = 0; o.anim = false; o.hold = false; this.placeAll(); res(); return true; }
        return false;
      });
    });
  }

  /** Tip a token: 0 = upright, 1 = lying on its side, rolled over its base edge so it rests on the tile. */
  private tipTo(o: EnemyObj, k: number): void {
    const a = k * (Math.PI / 2 - 0.08);
    o.tip.rotation.z = a;
    // rotate about the base edge at x = -E_BASE (it stays on the tile), then centre the lying figure on its spot
    const r = o.br;
    o.tip.position.set(-r + r * Math.cos(a) + k * 0.028 * (r / E_BASE), r * Math.sin(a) * 0.98, 0);
  }

  setPower(side: FactionSide, to: number): void { this.markerTarget[side] = to; }

  update(dt: number, t: number): void {
    if (this.hp.s.visible && this.hp.uid !== null) {
      const o = this.enemies.get(this.hp.uid);
      if (!o) this.hideHp();
      else {
        if (this.hp.y < 0 && o.dim < 0.05) {
          HP_BOX.setFromObject(o.figure);
          this.hp.y = Math.max(0.02, HP_BOX.max.y - o.root.position.y) + 0.014;
        }
        this.hp.s.position.copy(o.root.position);
        this.hp.s.position.y += this.hp.y < 0 ? 0.06 : this.hp.y;
      }
    }
    for (let i = this.anims.length - 1; i >= 0; i--) if (this.anims[i]!(dt)) this.anims.splice(i, 1);
    this.easeTokens(dt);
    // enemies: active ones stand upright, dormant ones lie on their side, dimmer; standing up / falling is eased
    for (const e of this.enemies.values()) {
      const target = e.shown ? 0 : 1;
      if (Math.abs(e.dim - target) > 0.0005) e.dim = Math.abs(e.dim - target) < 0.002 ? target : lerp(e.dim, target, damp(this.reduced ? 9 : 5, dt));
      if (!(e.anim && e.dying)) this.tipTo(e, smooth(e.dim));
      if (!this.reduced && e.dim < 0.01 && e.shown) e.figure.rotation.y = Math.sin(t * 0.7 + e.uid) * 0.12; // a slow look around while active
      if (Math.abs(e.dim - e.lastDim) > 0.002) {
        e.lastDim = e.dim;
        for (const x of e.mats) { x.m.color.copy(x.c).multiplyScalar(1 - 0.5 * e.dim); }
      }
      if (e.glowT > 0) {
        e.glowT = Math.max(0, e.glowT - dt / (this.reduced ? 1.0 : 1.6));
        e.glow.visible = e.glowT > 0;
        (e.glow.material as THREE.MeshBasicMaterial).opacity = 0.9 * Math.sin(Math.min(1, e.glowT) * Math.PI * 0.5);
      }
    }
    // power markers slide
    let moved = false;
    for (let i = 0; i < 2; i++) {
      const d = this.markerTarget[i]! - this.markerPos[i]!;
      if (Math.abs(d) > 0.001) { this.markerPos[i]! += d * damp(3, dt); moved = true; }
    }
    if (moved) this.placeMarkers();
    // highlight pulse
    const pulse = 0.55 + Math.sin(t * 3) * 0.25;
    this.ringMove.opacity = pulse; this.ringExplore.opacity = pulse;
    for (const tl of this.hlTiles) if (tl.hl?.visible) (tl.hl.material as THREE.ShaderMaterial).uniforms.uOp!.value = 0.55 + pulse * 0.45;
    const tp = this.game && this.game.pending.kind !== 'gameOver' ? this.pieces.get(this.game.turn) : undefined;
    this.turnGlow.visible = !!tp;
    if (tp) {
      this.turnGlow.position.set(tp.root.position.x, TILE_TOP + 0.001, tp.root.position.z);
      const k = this.reduced ? 0.8 : 0.75 + Math.sin(t * 2.4) * 0.25; // < 0.5 Hz-ish pulse, gentle
      this.turnMat.color.setHex(tp.tint); this.turnDiscMat.color.setHex(tp.tint);
      this.turnMat.opacity = 0.55 * k; this.turnDiscMat.opacity = 0.42 * k;
    }
    // pings: 2.4 s; a ring spreads every 0.8 s (slower than 3 a second); reduced motion: one still ring that fades
    for (const k of this.pings) {
      if (k.t >= 1) continue;
      k.t = Math.min(1, k.t + dt / 2.4);
      const fade = 1 - smooth((k.t - 0.75) / 0.25);
      const ph = this.reduced ? 0.3 : ((k.t * 3) % 1);
      k.ring.scale.setScalar(this.reduced ? 1.4 : 0.6 + ph * 2.2);
      k.rm.opacity = (this.reduced ? 0.8 : 0.95 * (1 - ph)) * fade;
      k.pm.opacity = fade;
      k.pin.position.y = this.reduced ? 0 : 0.012 * (1 - smooth(Math.min(1, k.t * 6))) + 0.002 * Math.sin(t * 4);
      if (k.t >= 1) k.g.visible = false;
    }
    // pops
    for (const p of this.pops) {
      if (p.t >= 1) continue;
      p.t = Math.min(1, p.t + dt / 1.3);
      p.s.position.y = (p.s.userData.y0 as number) + p.t * 0.08;
      (p.s.material as THREE.SpriteMaterial).opacity = 1 - smooth((p.t - 0.6) / 0.4);
      if (p.t >= 1) p.s.visible = false;
    }
  }

/** Finish every running animation now (tab hidden, or a new state must show at once). */
  finishAll(): void {
    for (let n = 0; n < 4 && this.anims.length; n++) for (let i = this.anims.length - 1; i >= 0; i--) if (this.anims[i]!(1e3)) this.anims.splice(i, 1);
    this.snapTokens();
  }
  dispose(): void {
    for (const p of this.pieces.values()) this.dropPiece(p);
    for (const k of this.pings) { k.rm.dispose(); k.pm.dispose(); }
    disposeMinis();
    for (const m of this.tileMats.values()) { const t = m[1] as THREE.MeshStandardMaterial; t.map?.dispose(); t.dispose(); }
    this.tileMats.clear();
    for (const t of this.hlTiles) if (t.hl) { const m = t.hl.material as THREE.ShaderMaterial; (m.uniforms.uMap!.value as THREE.Texture).dispose(); m.dispose(); }
    if (this.miniMats) { for (const m of [this.miniMats.skin, this.miniMats.glow, this.miniMats.glass]) m.dispose(); for (const t of this.miniMats.textures) t.dispose(); this.miniMats = null; }
    for (const g of this.trackGeo) g.dispose();
    this.trackTex?.dispose();
  }

  hexExists(h: Hex): boolean { return this.tiles.has(key(h)); }
  pieceObj(seat: number): THREE.Group | undefined { return this.pieces.get(seat)?.root; }
  setPieceAnim(seat: number, on: boolean): void { const p = this.pieces.get(seat); if (p) { p.anim = on; p.easing = false; if (on) p.seq++; } }
  snapPiece(seat: number): void { const p = this.pieces.get(seat); if (p) { p.anim = false; p.easing = false; p.root.position.copy(this.piecePos(seat, p.at, p.goal)); } }
  colorOf(c: number): string { return hexStr(c); }
  tmpVec(): THREE.Vector3 { return this.tmp; }
}
