// The board on the felt: hex tiles (rune backs / terrain tops with little props), flip animations, highlight rings,
// wanderer miniatures, enemy tokens, the faction power track, a hover label and floating damage numbers.
import * as THREE from 'three';
import type { AvatarLook, EnemyDef, FactionSide, GameState, Hex, SpaceIcon, Terrain, TileDef, WandererDef } from '../core/types';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Content } from '../data';
import {
  BOARD_K, HEX, TABLE_Y, canvasTex, clamp, damp, disposeMerged, easeOut, geo, hash, hexStr, hexToWorld, lerp, mat, mergeStatic, mesh, rimMaterial,
  seatAngle, smooth, type Anim,
} from './util';

const key = (h: Hex): string => `${h.q},${h.r}`;
const TILE_R = HEX * 0.95, TILE_H = 0.016;
/** Pieces and enemy tokens: a touch larger than the props so they read from the seat. */
const PIECE_S = BOARD_K * 1.15, ENEMY_S = BOARD_K * 1.12;
const SPREAD = 0.038 * BOARD_K * 1.25;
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
    if (t === 'blighted') { c.strokeStyle = 'rgba(170,255,90,0.6)'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(128, 128); c.lineTo(hash(i, 1) * 256, hash(i, 2) * 256); c.stroke(); } }
    if (t === 'crater') { const g = c.createRadialGradient(128, 128, 10, 128, 128, 110); g.addColorStop(0, 'rgba(20,10,8,0.9)'); g.addColorStop(0.6, 'rgba(60,30,20,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
    if (t === 'plains') { c.strokeStyle = 'rgba(90,70,30,0.5)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 150); c.bezierCurveTo(80, 120, 160, 190, 256, 140); c.stroke(); }
    // painted edge
    c.strokeStyle = 'rgba(20,12,6,0.6)'; c.lineWidth = 10; c.beginPath();
    for (let i = 0; i <= 6; i++) { const ang = (i / 6) * Math.PI * 2; c.lineTo(128 + Math.sin(ang) * 124, 128 + Math.cos(ang) * 124); }
    c.stroke();
  });
}
function backTex(): THREE.CanvasTexture {
  return canvasTex(256, 256, (c) => {
    c.fillStyle = '#2a2036'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#a58a4a'; c.lineWidth = 5;
    c.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2; c.lineTo(128 + Math.sin(a) * 112, 128 + Math.cos(a) * 112); } c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(200,170,100,0.8)';
    c.beginPath(); c.arc(128, 128, 62, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(128, 128, 40, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 6; i++) { // rune ticks
      const a = (i / 6) * Math.PI * 2 + 0.5;
      c.save(); c.translate(128 + Math.cos(a) * 85, 128 + Math.sin(a) * 85); c.rotate(a);
      c.beginPath(); c.moveTo(-8, -10); c.lineTo(0, 10); c.lineTo(8, -10); c.moveTo(0, 10); c.lineTo(0, -12); c.stroke(); c.restore();
    }
    c.beginPath(); c.moveTo(128, 98); c.lineTo(148, 140); c.lineTo(108, 140); c.closePath(); c.stroke();
    c.fillStyle = 'rgba(200,170,100,0.9)'; c.beginPath(); c.arc(128, 125, 6, 0, Math.PI * 2); c.fill();
  });
}
function iconTex(i: SpaceIcon): THREE.CanvasTexture {
  return canvasTex(128, 128, (c) => {
    const bg = i === 'town' ? '#d8b25a' : i === 'wild' ? '#6aa04a' : '#7a6aa0';
    c.fillStyle = '#20140a'; c.beginPath(); c.arc(64, 64, 62, 0, Math.PI * 2); c.fill();
    c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 54, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#20140a';
    c.beginPath();
    if (i === 'town') { c.moveTo(30, 60); c.lineTo(64, 30); c.lineTo(98, 60); c.lineTo(88, 60); c.lineTo(88, 96); c.lineTo(40, 96); c.lineTo(40, 60); c.closePath(); c.fill(); c.fillStyle = bg; c.fillRect(56, 72, 16, 24); }
    else if (i === 'wild') { c.ellipse(64, 76, 18, 15, 0, 0, Math.PI * 2); c.fill(); for (const [x, y] of [[40, 54], [54, 40], [74, 40], [88, 54]]) { c.beginPath(); c.ellipse(x!, y!, 8, 10, 0, 0, Math.PI * 2); c.fill(); } }
    else { c.arc(64, 58, 26, Math.PI, 0); c.lineTo(84, 84); c.lineTo(44, 84); c.closePath(); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(54, 60, 7, 0, Math.PI * 2); c.arc(74, 60, 7, 0, Math.PI * 2); c.fill(); c.fillRect(52, 76, 4, 8); c.fillRect(62, 76, 4, 8); c.fillRect(72, 76, 4, 8); }
  });
}

function glowTex(): THREE.CanvasTexture {
  return canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
}

interface TileObj { root: THREE.Group; flip: THREE.Group; props: THREE.Group; hex: Hex; terrain: Terrain | null; faceUp: boolean; id: string; anim: boolean }
interface PieceObj { root: THREE.Group; seat: number; hex: Hex; anim: boolean; ring: THREE.Mesh; wanderer: string; tint: number; mine: boolean; own: THREE.Material[] }
interface EnemyObj { root: THREE.Group; figure: THREE.Group; uid: number; hex: Hex; active: boolean; anim: boolean; kind: string; dim: number }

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
  private iconMats = new Map<SpaceIcon, THREE.MeshStandardMaterial>();
  private rings: THREE.Mesh[] = [];
  private ringMove: THREE.MeshBasicMaterial;
  private ringExplore: THREE.MeshBasicMaterial;
  private hoverRing: THREE.Mesh;
  private label: THREE.Sprite; private labelCtx: CanvasRenderingContext2D; private labelTex: THREE.CanvasTexture; private labelText = '';
  private pops: { s: THREE.Sprite; ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture; t: number }[] = [];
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
  private iconMat(i: SpaceIcon): THREE.MeshStandardMaterial {
    let m = this.iconMats.get(i);
    if (!m) { m = new THREE.MeshStandardMaterial({ map: iconTex(i), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.15, emissiveMap: null, transparent: true }); this.iconMats.set(i, m); }
    return m;
  }

  // ------------------------------------------------------------------------------------------------- tiles
  private buildTile(ts: { hex: Hex; tile: string; faceUp: boolean }): TileObj {
    const root = new THREE.Group(); hexToWorld(ts.hex, root.position, TABLE_Y);
    const flip = new THREE.Group(); flip.position.y = TILE_H / 2; root.add(flip);
    const props = new THREE.Group(); props.position.y = TILE_H / 2; props.scale.setScalar(BOARD_K); flip.add(props);
    const o: TileObj = { root, flip, props, hex: ts.hex, terrain: null, faceUp: ts.faceUp, id: ts.tile, anim: false };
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
    const body = mesh(geo('b:tile', () => new THREE.CylinderGeometry(TILE_R, TILE_R, TILE_H, 6)), this.terrainMat(terrain), 0, 0, 0, o.flip, false);
    body.userData.hex = o.hex;
    const P = o.props, h = (n: number) => hash(o.hex.q * 7 + 13, o.hex.r * 11 + 5, n);
    const at = (n: number, r = 0.055): [number, number] => { const a = h(n) * Math.PI * 2, d = 0.015 + h(n + 50) * r; return [Math.cos(a) * d, Math.sin(a) * d]; };
    const trunk = mat(0x4a3020), leaf = mat(0x2f5a24, { flat: true }), leaf2 = mat(0x3d6e2a, { flat: true }), stone = mat(0x8a857c, { flat: true }), snow = mat(0xeef0f4);
    switch (terrain) {
      case 'forest':
        for (let i = 0; i < 5; i++) {
          const [x, z] = at(i, 0.05); const s = 0.7 + h(i + 9) * 0.5;
          const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); P.add(t);
          mesh(geo('b:trunk', () => new THREE.CylinderGeometry(0.004, 0.006, 0.02, 5)), trunk, 0, 0.01, 0, t);
          mesh(geo('b:pine1', () => new THREE.ConeGeometry(0.02, 0.035, 6)), i % 2 ? leaf : leaf2, 0, 0.032, 0, t);
          mesh(geo('b:pine2', () => new THREE.ConeGeometry(0.015, 0.03, 6)), i % 2 ? leaf : leaf2, 0, 0.05, 0, t, false);
        }
        break;
      case 'plains':
        for (let i = 0; i < 7; i++) { const [x, z] = at(i, 0.06); mesh(geo('b:tuft', () => new THREE.ConeGeometry(0.005, 0.016, 4)), mat(0xb8b860, { flat: true }), x, 0.008, z, P, false); }
        { const [x, z] = at(20, 0.04); mesh(geo('b:hay', () => new THREE.CylinderGeometry(0.01, 0.01, 0.014, 10).rotateZ(Math.PI / 2)), mat(0xd8b060), x, 0.007, z, P); }
        break;
      case 'ruins':
        for (let i = 0; i < 3; i++) { const [x, z] = at(i, 0.05); const hh = 0.02 + h(i + 3) * 0.03; mesh(geo(`b:pillar${Math.round(hh * 1000)}`, () => new THREE.CylinderGeometry(0.007, 0.008, hh, 7)), stone, x, hh / 2, z, P); }
        for (let i = 0; i < 4; i++) { const [x, z] = at(i + 10, 0.06); const r = mesh(geo('b:rubble', () => new THREE.BoxGeometry(0.012, 0.008, 0.01)), stone, x, 0.004, z, P, false); r.rotation.y = h(i) * 3; }
        mesh(geo('b:arch', () => new THREE.TorusGeometry(0.018, 0.004, 4, 10, Math.PI)), stone, 0.02, 0.0, -0.02, P);
        break;
      case 'blighted': {
        for (let i = 0; i < 4; i++) { const [x, z] = at(i, 0.05); const c = mesh(geo('b:crystal', () => new THREE.OctahedronGeometry(0.01).scale(0.7, 2, 0.7)), this.blightMat, x, 0.014, z, P, false); c.rotation.z = (h(i + 4) - 0.5) * 0.6; }
        const [x, z] = at(30, 0.04);
        const dt = mesh(geo('b:deadTree', () => new THREE.CylinderGeometry(0.002, 0.005, 0.045, 4)), mat(0x2a2418), x, 0.022, z, P); dt.rotation.z = 0.2;
        break;
      }
      case 'mountain':
        for (let i = 0; i < 3; i++) {
          const [x, z] = at(i, 0.035); const s = 0.8 + h(i + 2) * 0.5;
          const m = new THREE.Group(); m.position.set(x, 0, z); m.scale.setScalar(s); P.add(m);
          mesh(geo('b:mtn', () => new THREE.ConeGeometry(0.035, 0.06, 6)), stone, 0, 0.03, 0, m);
          mesh(geo('b:snow', () => new THREE.ConeGeometry(0.0125, 0.02, 6)), snow, 0, 0.051, 0, m, false);
        }
        break;
      case 'marsh':
        mesh(geo('b:pool', () => new THREE.CircleGeometry(0.035, 14).rotateX(-Math.PI / 2)), mat(0x2a5a6a, { rough: 0.1, metal: 0.3 }), 0.01, 0.001, 0.01, P, false);
        for (let i = 0; i < 8; i++) { const [x, z] = at(i, 0.06); mesh(geo('b:reed', () => new THREE.CylinderGeometry(0.0015, 0.0015, 0.03, 3)), mat(0x6a7a3a), x, 0.015, z, P, false); }
        break;
      case 'crater':
        mesh(geo('b:craterRim', () => new THREE.TorusGeometry(0.045, 0.01, 6, 16).rotateX(Math.PI / 2)), mat(0x4a3020, { flat: true }), 0, 0.004, 0, P);
        mesh(geo('b:craterGem', () => new THREE.OctahedronGeometry(0.014)), mat(0xff7a5a, { emissive: 0xff5a2a, ei: 1.2 }), 0, 0.016, 0, P, false);
        break;
    }
    // towns get huts
    const icons = def?.icons ?? [];
    if (icons.includes('town')) {
      for (let i = 0; i < 3; i++) {
        const [x, z] = at(i + 40, 0.045);
        const hut = new THREE.Group(); hut.position.set(x, 0, z); hut.rotation.y = h(i + 41) * 3; P.add(hut);
        mesh(geo('b:hut', () => new THREE.BoxGeometry(0.02, 0.016, 0.018)), mat(0xc8b090), 0, 0.008, 0, hut);
        mesh(geo('b:roof', () => new THREE.ConeGeometry(0.017, 0.016, 4).rotateY(Math.PI / 4)), mat(0x8a3a24, { flat: true }), 0, 0.024, 0, hut);
      }
    }
    icons.forEach((ic, i) => {
      const a = -Math.PI / 2 + 0.55 + i * 0.5; // along the near edge
      const d = mesh(geo('b:iconDisc', () => new THREE.CircleGeometry(0.017, 20).rotateX(-Math.PI / 2)), this.iconMat(ic), Math.cos(a) * 0.066, 0.0015, Math.sin(a) * -0.066 + 0.0, P, false);
      d.userData.hex = o.hex;
    });
    // one draw call per material per tile instead of one per prop (props cast no shadow: too small to read)
    o.props.traverse((m) => { m.castShadow = false; });
    const vis = o.props.visible; o.props.visible = true;
    mergeStatic(o.props);
    o.props.visible = vis;
  }

  // ------------------------------------------------------------------------------------------------- pieces
  private buildPiece(seat: number, w: WandererDef | undefined, tint: number): PieceObj {
    const root = new THREE.Group(); root.scale.setScalar(PIECE_S);
    const look = w?.look ?? { color: 0xa0a0a0, hat: 'none', body: 'robe' };
    const c = mat(look.color, { rough: 0.55 }), dark = mat(0x1e1812, { rough: 0.6 });
    mesh(geo('b:pBase', () => new THREE.CylinderGeometry(0.03, 0.033, 0.008, 20)), dark, 0, 0.004, 0, root);
    const ring = mesh(geo('b:pRing', () => new THREE.TorusGeometry(0.031, 0.004, 6, 24).rotateX(Math.PI / 2)), mat(tint, { emissive: tint, ei: 0.45, rough: 0.4 }), 0, 0.008, 0, root, false);
    const body = look.body;
    const bodyG = body === 'robe' || body === 'cloak' ? geo('b:pRobe', () => new THREE.ConeGeometry(0.018, 0.05, 12)) : geo('b:pBody', () => new THREE.CapsuleGeometry(0.012, 0.024, 4, 10));
    mesh(bodyG, body === 'plate' ? mat(look.color, { metal: 0.7, rough: 0.35 }) : c, 0, 0.034, 0, root);
    mesh(geo('b:pHead', () => new THREE.SphereGeometry(0.011, 12, 10)), mat(0xe0b890), 0, 0.066, 0, root);
    mesh(geo('b:pArm', () => new THREE.CapsuleGeometry(0.004, 0.018, 3, 6)), c, 0.014, 0.04, 0.004, root, false).rotation.z = 0.3;
    mesh(geo('b:pStaff', () => new THREE.CylinderGeometry(0.0015, 0.0015, 0.07, 4)), mat(0x6a4a2a), 0.02, 0.04, 0.006, root, false);
    if (body === 'cloak') mesh(geo('b:pCloak', () => new THREE.ConeGeometry(0.02, 0.045, 12, 1, true, Math.PI / 2, Math.PI)), mat(look.color, { side: THREE.DoubleSide }), 0, 0.034, -0.003, root, false);
    switch (look.hat) {
      case 'wizard': mesh(geo('b:pWiz', () => new THREE.ConeGeometry(0.012, 0.03, 10)), mat(0x3a2a6a), 0, 0.087, 0, root, false); mesh(geo('b:pBrim', () => new THREE.CylinderGeometry(0.018, 0.018, 0.002, 12)), mat(0x3a2a6a), 0, 0.073, 0, root, false); break;
      case 'hood': mesh(geo('b:pHood', () => new THREE.SphereGeometry(0.013, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), c, 0, 0.068, -0.002, root, false); break;
      case 'horned': for (const s of [-1, 1]) mesh(geo('b:pHorn', () => new THREE.ConeGeometry(0.003, 0.014, 5)), mat(0xece0c0), s * 0.011, 0.077, 0, root, false).rotation.z = -s * 0.7; break;
      case 'crown': mesh(geo('b:pCrown', () => new THREE.CylinderGeometry(0.009, 0.009, 0.007, 8, 1, true)), mat(0xe0b040, { metal: 0.8, rough: 0.3, side: THREE.DoubleSide }), 0, 0.077, 0, root, false); break;
      case 'mask': mesh(geo('b:pMask', () => new THREE.SphereGeometry(0.0115, 10, 8, -Math.PI / 2, Math.PI, 0.3, 2)), mat(0xeee6da, { side: THREE.DoubleSide }), 0, 0.066, 0.001, root, false); break;
      case 'flowers': mesh(geo('b:pWreath', () => new THREE.TorusGeometry(0.01, 0.0025, 4, 10).rotateX(Math.PI / 2)), mat(0xff9ac0), 0, 0.074, 0, root, false); break;
      default: break;
    }
    root.traverse((m) => { m.userData.piece = seat; });
    // your own piece: a soft rim light in your token colour so it stands out among the others
    const own: THREE.Material[] = [];
    const mine = seat === this.mySeat;
    if (mine) {
      const swap = new Map<THREE.Material, THREE.Material>();
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || m === ring || Array.isArray(m.material)) return;
        const base = m.material as THREE.MeshStandardMaterial;
        if (!base.isMeshStandardMaterial) return;
        let r = swap.get(base);
        if (!r) { r = rimMaterial(base, tint, 0.55); swap.set(base, r); own.push(r); }
        m.material = r;
      });
    }
    this.pieceGroup.add(root);
    return { root, seat, hex: { q: 0, r: 0 }, anim: false, ring, wanderer: w?.id ?? '', tint, mine, own };
  }

  // ------------------------------------------------------------------------------------------------- enemies
  private blobMats = new Map<number, THREE.MeshStandardMaterial>();
  private blobMat(col: number): THREE.MeshStandardMaterial {
    let m = this.blobMats.get(col);
    if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.85, emissive: col, emissiveIntensity: 0.2 }); this.blobMats.set(col, m); }
    return m;
  }
  private buildEnemy(e: { uid: number; kind: string }, def: EnemyDef | undefined): EnemyObj {
    const root = new THREE.Group(); root.scale.setScalar(ENEMY_S);
    const col = def?.look.color ?? 0x8a3a3a;
    mesh(geo('b:eBase', () => new THREE.CylinderGeometry(0.034, 0.036, 0.01, 6)), mat(0x3a1010, { rough: 0.5 }), 0, 0.005, 0, root);
    mesh(geo('b:eRim', () => new THREE.TorusGeometry(0.034, 0.003, 4, 6).rotateX(Math.PI / 2)), mat(0xd04a30, { emissive: 0xb02a14, ei: 0.9 }), 0, 0.01, 0, root, false);
    const fig = new THREE.Group(); fig.position.y = 0.01; root.add(fig);
    const m = mat(col, { rough: 0.55, flat: true }), eye = mat(0xffe060, { emissive: 0xffc020, ei: 1.2 });
    const eyes = (y: number, z: number, x = 0.007) => { for (const s of [-1, 1]) mesh(geo('b:eEye', () => new THREE.SphereGeometry(0.003, 6, 4)), eye, s * x, y, z, fig, false); };
    switch (def?.look.body ?? 'beast') {
      case 'beast':
        mesh(geo('b:bBody', () => new THREE.SphereGeometry(0.02, 10, 8).scale(1, 0.8, 1.4)), m, 0, 0.024, 0, fig);
        mesh(geo('b:bHead', () => new THREE.SphereGeometry(0.013, 10, 8)), m, 0, 0.034, 0.026, fig);
        for (const s of [-1, 1]) { mesh(geo('b:bHorn', () => new THREE.ConeGeometry(0.003, 0.014, 5)), mat(0xe8dcc0), s * 0.008, 0.048, 0.026, fig, false).rotation.z = -s * 0.5; for (const f of [-1, 1]) mesh(geo('b:bLeg', () => new THREE.CylinderGeometry(0.003, 0.003, 0.014, 4)), m, s * 0.011, 0.007, f * 0.014, fig, false); }
        eyes(0.037, 0.037, 0.006);
        break;
      case 'humanoid':
        mesh(geo('b:hBody', () => new THREE.CapsuleGeometry(0.012, 0.026, 4, 8)), m, 0, 0.03, 0, fig);
        mesh(geo('b:hHead', () => new THREE.SphereGeometry(0.01, 10, 8)), m, 0, 0.058, 0, fig);
        mesh(geo('b:hBlade', () => new THREE.BoxGeometry(0.002, 0.04, 0.005)), mat(0xc8c8d0, { metal: 0.8, rough: 0.3 }), 0.017, 0.04, 0.006, fig, false).rotation.z = -0.3;
        eyes(0.06, 0.009, 0.004);
        break;
      case 'blob':
        mesh(geo('b:blob', () => new THREE.SphereGeometry(0.024, 14, 10).scale(1, 0.75, 1)), this.blobMat(col), 0, 0.017, 0, fig);
        eyes(0.026, 0.02, 0.008);
        break;
      case 'flyer':
        mesh(geo('b:fBody', () => new THREE.SphereGeometry(0.011, 10, 8).scale(1, 1, 1.4)), m, 0, 0.045, 0, fig);
        for (const s of [-1, 1]) { const w = mesh(geo('b:fWing', () => new THREE.BoxGeometry(0.03, 0.002, 0.018)), m, s * 0.022, 0.05, 0, fig); w.rotation.z = s * 0.45; }
        mesh(geo('b:fPost', () => new THREE.CylinderGeometry(0.0015, 0.0015, 0.035, 4)), mat(0x2a2a2a), 0, 0.02, 0, fig, false);
        eyes(0.048, 0.013, 0.004);
        break;
      case 'golem':
        mesh(geo('b:gBody', () => new THREE.BoxGeometry(0.03, 0.028, 0.02)), m, 0, 0.026, 0, fig);
        mesh(geo('b:gHead', () => new THREE.BoxGeometry(0.016, 0.014, 0.014)), m, 0, 0.048, 0.002, fig);
        for (const s of [-1, 1]) mesh(geo('b:gArm', () => new THREE.BoxGeometry(0.009, 0.026, 0.01)), m, s * 0.021, 0.022, 0, fig);
        mesh(geo('b:gRune', () => new THREE.CircleGeometry(0.005, 8)), mat(0x7ad0ff, { emissive: 0x3ab0ff, ei: 1.5 }), 0, 0.028, 0.0105, fig, false);
        eyes(0.05, 0.0095, 0.004);
        break;
      case 'undead':
        mesh(geo('b:uRibs', () => new THREE.CylinderGeometry(0.009, 0.012, 0.03, 6)), mat(0xd8d0b8, { flat: true }), 0, 0.025, 0, fig);
        mesh(geo('b:uSkull', () => new THREE.SphereGeometry(0.012, 10, 8)), mat(0xe8e0c8), 0, 0.05, 0, fig);
        mesh(geo('b:uShroud', () => new THREE.ConeGeometry(0.02, 0.04, 8, 1, true)), mat(col, { side: THREE.DoubleSide }), 0, 0.022, -0.002, fig, false);
        for (const s of [-1, 1]) mesh(geo('b:uEye', () => new THREE.SphereGeometry(0.0035, 6, 4)), mat(0x40ffb0, { emissive: 0x20ff80, ei: 1.6 }), s * 0.005, 0.052, 0.01, fig, false);
        break;
    }
    root.traverse((o) => { o.userData.enemy = e.uid; });
    this.enemyGroup.add(root);
    return { root, figure: fig, uid: e.uid, hex: { q: 0, r: 0 }, active: false, anim: false, kind: e.kind, dim: 0 };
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
  sync(g: GameState | null, c: Content | null): void {
    const contentChanged = c !== this.content;
    this.game = g; this.content = c;
    if (contentChanged) {
      for (const t of this.tiles.values()) { disposeMerged(t.root); this.tileGroup.remove(t.root); }
      this.tiles.clear();
      for (const p of this.pieces.values()) this.dropPiece(p);
      this.pieces.clear();
      for (const e of this.enemies.values()) this.enemyGroup.remove(e.root);
      this.enemies.clear();
      this.buildTrack();
    }
    if (!g) {
      for (const t of this.tiles.values()) { disposeMerged(t.root); this.tileGroup.remove(t.root); }
      this.tiles.clear();
      for (const p of this.pieces.values()) this.dropPiece(p);
      this.pieces.clear();
      for (const e of this.enemies.values()) this.enemyGroup.remove(e.root);
      this.enemies.clear();
      return;
    }
    // tiles
    const seen = new Set<string>();
    for (const ts of g.tiles) {
      const k = key(ts.hex); seen.add(k);
      let o = this.tiles.get(k);
      if (!o) { o = this.buildTile(ts); this.tiles.set(k, o); }
      else if (o.id !== ts.tile) { o.id = ts.tile; o.terrain = null; this.dressTile(o); }
      if (!o.anim && o.faceUp !== ts.faceUp) { o.faceUp = ts.faceUp; o.flip.rotation.z = ts.faceUp ? 0 : Math.PI; o.props.visible = ts.faceUp; }
      o.faceUp = ts.faceUp;
    }
    for (const [k, o] of this.tiles) if (!seen.has(k)) { disposeMerged(o.root); this.tileGroup.remove(o.root); this.tiles.delete(k); }
    // pieces
    const seats = new Set<number>();
    for (const p of g.players) {
      seats.add(p.seat);
      const tint = this.looks[p.seat]?.tokenColor ?? [0xe05a4a, 0x4a9ae0, 0x6ad05a, 0xe0c04a][p.seat % 4]!;
      let o = this.pieces.get(p.seat);
      if (o && (o.wanderer !== p.wanderer || o.tint !== tint || o.mine !== (p.seat === this.mySeat))) { this.dropPiece(o); o = undefined; }
      if (!o) { o = this.buildPiece(p.seat, c?.wanderers[p.wanderer], tint); this.pieces.set(p.seat, o); o.hex = p.hex; this.placePiece(o, p.hex); }
      if (!o.anim) { o.hex = p.hex; this.placePiece(o, p.hex); }
      o.hex = p.hex;
    }
    for (const [s, o] of this.pieces) if (!seats.has(s)) { this.dropPiece(o); this.pieces.delete(s); }
    for (const o of this.pieces.values()) if (!o.anim) this.placePiece(o, o.hex);
    // enemies
    const uids = new Set<number>();
    for (const e of g.enemies) {
      uids.add(e.uid);
      let o = this.enemies.get(e.uid);
      if (!o) { o = this.buildEnemy(e, c?.enemies[e.kind]); this.enemies.set(e.uid, o); o.dim = e.active ? 0 : 1; }
      o.hex = e.hex; o.active = e.active;
      if (!o.anim) this.placeEnemy(o, e.hex);
    }
    for (const [u, o] of this.enemies) if (!uids.has(u) && !o.anim) { this.enemyGroup.remove(o.root); this.enemies.delete(u); }
    // power
    this.markerTarget = [g.power[0], g.power[1]];
  }

  private dropPiece(o: PieceObj): void { this.pieceGroup.remove(o.root); for (const m of o.own) m.dispose(); o.own.length = 0; }

  /** World spot for a piece, fanned out when several share a tile. */
  piecePos(seat: number, h: Hex, out: THREE.Vector3): THREE.Vector3 {
    hexToWorld(h, out, TILE_TOP);
    const g = this.game;
    if (!g) return out;
    let n = 0, idx = 0;
    for (const p of g.players) if (p.hex.q === h.q && p.hex.r === h.r) { if (p.seat === seat) idx = n; n++; }
    const hasEnemy = g.enemies.some((e) => e.hex.q === h.q && e.hex.r === h.r);
    if (n > 1 || hasEnemy) {
      const a = (idx / Math.max(1, n)) * Math.PI * 2 + 0.6;
      const r = n > 1 ? SPREAD : SPREAD * 0.92;
      out.x += Math.cos(a) * r; out.z += Math.sin(a) * r;
      if (n === 1 && hasEnemy) { out.x -= 0.0; }
    }
    return out;
  }
  private placePiece(o: PieceObj, h: Hex): void { this.piecePos(o.seat, h, o.root.position); }
  private enemyPos(o: EnemyObj, h: Hex, out: THREE.Vector3): THREE.Vector3 {
    hexToWorld(h, out, TILE_TOP);
    const g = this.game;
    if (g) {
      const others = g.enemies.filter((e) => e.hex.q === h.q && e.hex.r === h.r);
      const hasPiece = g.players.some((p) => p.hex.q === h.q && p.hex.r === h.r);
      if (others.length > 1 || hasPiece) {
        const i = Math.max(0, others.findIndex((e) => e.uid === o.uid));
        const a = Math.PI + 0.6 + i * 1.2;
        out.x += Math.cos(a) * SPREAD; out.z += Math.sin(a) * SPREAD;
      }
    }
    return out;
  }
  private placeEnemy(o: EnemyObj, h: Hex): void { this.enemyPos(o, h, o.root.position); }

  // ------------------------------------------------------------------------------------------------- highlights / hover
  setHighlights(move: Hex[], explore: Hex[]): void {
    let i = 0;
    const take = (h: Hex, m: THREE.Material) => {
      let r = this.rings[i];
      if (!r) {
        r = new THREE.Mesh(geo('b:hlRing', () => new THREE.RingGeometry(TILE_R * 0.78, TILE_R * 0.95, 6, 1, Math.PI / 2).rotateX(-Math.PI / 2)), m);
        r.renderOrder = 2; this.group.add(r); this.rings.push(r);
      }
      r.material = m; r.visible = true;
      hexToWorld(h, r.position, TILE_TOP + 0.002);
      r.userData.hex = h;
      i++;
    };
    for (const h of move) take(h, this.ringMove);
    for (const h of explore) take(h, this.ringExplore);
    for (; i < this.rings.length; i++) this.rings[i]!.visible = false;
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
    hexToWorld(h, this.label.position, TILE_TOP + 0.12);
  }
  /** Scale the label with camera distance so it stays readable but small. */
  scaleLabel(dist: number): void { const s = clamp(dist * 0.22, 0.06, 0.4); this.label.scale.set(s, s * 0.1875, 1); }

  popNumber(seat: number, text: string, color: string): void {
    const p = this.pops.find((x) => x.t >= 1) ?? this.pops[0]!;
    const c = p.ctx; c.clearRect(0, 0, 128, 64);
    c.font = 'bold 46px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,0.8)'; c.strokeText(text, 64, 34); c.fillStyle = color; c.fillText(text, 64, 34);
    p.tex.needsUpdate = true;
    const po = this.pieces.get(seat);
    if (po) p.s.position.copy(po.root.position); else p.s.position.set(0, TILE_TOP, 0);
    p.s.position.y += 0.1; p.t = 0; p.s.visible = true;
    p.s.userData.y0 = p.s.position.y;
  }

  // ------------------------------------------------------------------------------------------------- animations
  flipTile(h: Hex): Promise<void> {
    const o = this.tiles.get(key(h));
    if (!o) return Promise.resolve();
    const dur = this.reduced ? 0.45 : 0.8;
    o.anim = true; o.props.visible = true;
    o.flip.rotation.z = Math.PI;
    let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur;
        const u = clamp(t, 0, 1);
        const lift = Math.sin(u * Math.PI) * (this.reduced ? 0.04 : 0.09);
        o.flip.position.y = TILE_H / 2 + lift;
        o.flip.rotation.z = Math.PI * (1 - smooth((u - 0.12) / 0.7));
        o.props.visible = u > 0.45;
        if (u >= 1) { o.flip.position.y = TILE_H / 2; o.flip.rotation.z = 0; o.anim = false; o.faceUp = true; res(); return true; }
        return false;
      });
    });
  }

  movePiece(seat: number, path: Hex[]): Promise<void> {
    const o = this.pieces.get(seat);
    if (!o || path.length === 0) return Promise.resolve();
    o.anim = true;
    const pts = path.map((h, i) => (i === path.length - 1 ? this.piecePos(seat, h, new THREE.Vector3()) : hexToWorld(h, new THREE.Vector3(), TILE_TOP)));
    if (pts.length === 1) pts.unshift(o.root.position.clone());
    const hop = this.reduced ? 0.22 : 0.34;
    let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / hop;
        const seg = Math.min(Math.floor(t), pts.length - 2), u = clamp(t - seg, 0, 1);
        const a = pts[seg]!, b = pts[seg + 1]!;
        o.root.position.lerpVectors(a, b, smooth(u));
        o.root.position.y = a.y + Math.sin(u * Math.PI) * (this.reduced ? 0.02 : 0.05);
        if (t >= pts.length - 1) { o.anim = false; this.placePiece(o, o.hex); res(); return true; }
        return false;
      });
    });
  }

  moveEnemy(uid: number, to: Hex): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    o.anim = true;
    const a = o.root.position.clone(), b = this.enemyPos(o, to, new THREE.Vector3());
    let t = 0; const dur = this.reduced ? 0.3 : 0.5;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / dur; const u = clamp(t, 0, 1);
        o.root.position.lerpVectors(a, b, smooth(u)); o.root.position.y = a.y + Math.sin(u * Math.PI) * 0.04;
        if (u >= 1) { o.anim = false; this.placeEnemy(o, o.hex); res(); return true; }
        return false;
      });
    });
  }

  spawnEnemy(uid: number): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    o.anim = true; let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / 0.45; const u = clamp(t, 0, 1);
        o.root.scale.setScalar(ENEMY_S * Math.max(0.01, easeOut(u) * (1 + Math.sin(u * Math.PI) * 0.15)));
        if (u >= 1) { o.root.scale.setScalar(ENEMY_S); o.anim = false; res(); return true; }
        return false;
      });
    });
  }

  killEnemy(uid: number): Promise<void> {
    const o = this.enemies.get(uid);
    if (!o) return Promise.resolve();
    o.anim = true; let t = 0;
    return new Promise((res) => {
      this.anims.push((dt) => {
        t += dt / 0.6; const u = clamp(t, 0, 1);
        o.figure.rotation.z = smooth(u) * 1.5; o.root.position.y -= 0; o.root.scale.setScalar(ENEMY_S * (1 - smooth((u - 0.4) / 0.6) * 0.99));
        if (u >= 1) {
          o.anim = false; this.enemyGroup.remove(o.root);
          if (!this.game?.enemies.some((e) => e.uid === uid)) this.enemies.delete(uid);
          else { o.root.scale.setScalar(ENEMY_S); o.figure.rotation.z = 0; this.enemyGroup.add(o.root); this.placeEnemy(o, o.hex); }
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
        if (u >= 1) { o.root.rotation.z = 0; o.anim = false; this.placePiece(o, o.hex); res(); return true; }
        return false;
      });
    });
  }

  setPower(side: FactionSide, to: number): void { this.markerTarget[side] = to; }

  update(dt: number, t: number): void {
    for (let i = this.anims.length - 1; i >= 0; i--) if (this.anims[i]!(dt)) this.anims.splice(i, 1);
    // enemies: dormant ones lie tipped and dim
    for (const e of this.enemies.values()) {
      e.dim = lerp(e.dim, e.active ? 0 : 1, damp(4, dt));
      if (!e.anim) e.figure.rotation.z = e.dim * 1.25;
      e.figure.position.y = 0.01 + (1 - e.dim) * (Math.sin(t * 2 + e.uid) * 0.002);
      e.figure.position.x = e.dim * 0.012;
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
    const tp = this.game && this.game.pending.kind !== 'gameOver' ? this.pieces.get(this.game.turn) : undefined;
    this.turnGlow.visible = !!tp;
    if (tp) {
      this.turnGlow.position.set(tp.root.position.x, TILE_TOP + 0.001, tp.root.position.z);
      const k = this.reduced ? 0.8 : 0.75 + Math.sin(t * 2.4) * 0.25; // < 0.5 Hz-ish pulse, gentle
      this.turnMat.color.setHex(tp.tint); this.turnDiscMat.color.setHex(tp.tint);
      this.turnMat.opacity = 0.55 * k; this.turnDiscMat.opacity = 0.42 * k;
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
  }
  dispose(): void {
    for (const p of this.pieces.values()) this.dropPiece(p);
    for (const m of this.blobMats.values()) m.dispose();
    for (const g of this.trackGeo) g.dispose();
    this.trackTex?.dispose();
  }

  hexExists(h: Hex): boolean { return this.tiles.has(key(h)); }
  pieceObj(seat: number): THREE.Group | undefined { return this.pieces.get(seat)?.root; }
  setPieceAnim(seat: number, on: boolean): void { const p = this.pieces.get(seat); if (p) p.anim = on; }
  snapPiece(seat: number): void { const p = this.pieces.get(seat); if (p) { p.anim = false; this.placePiece(p, p.hex); } }
  colorOf(c: number): string { return hexStr(c); }
  tmpVec(): THREE.Vector3 { return this.tmp; }
}
