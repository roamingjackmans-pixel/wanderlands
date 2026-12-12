// The 3D first-person table (see docs/CONTRACTS.md "3D table"). Owns the renderer, the room, the board, the dice,
// the avatars and the camera; turns mouse input into hex/enemy/die clicks and piece drags.
import * as THREE from 'three';
import type { AvatarLook, Emote, GameEvent, GameState, Hex, Pos } from '../core/types';
import { posKey } from '../core/spaces';
import type { Content } from '../data';
import { Avatar, disposeAvatarShared } from './avatar';
import { Board, SPOT_R, TILE_TOP } from './board';
import { Dice } from './dice';
import { buildRoom, candleCluster, mug, type Room } from './room';
import {
  HEX, SEAT_R, TABLE_Y, clamp, damp, disposeCaches, disposeMerged, lerp, mergeStatic, reducedMotion, seatAngle, seatToWorld, setViewSeat, smooth, worldToHex,
} from './util';

const DEG = Math.PI / 180;
const YAW_MAX = 100 * DEG, PITCH_MIN = -60 * DEG, PITCH_MAX = 25 * DEG;
// Seated view: the board fills the lower middle, the other players' heads and shoulders sit along the top, and your
// forearms rest on the table edge at the bottom.
const REST_PITCH = -16 * DEG;
const EYE = { x: 0, y: 1.32, z: 0.1 }; // seat-local eye
const BOARD_LIMIT = 0.85; // zoom target stays over the board / track
const MUG = { x: 0.46, z: 0.5 };
const HEAD_IDLE = 2.5; // seconds without setHead before a seat looks around by itself

interface Seat { group: THREE.Group; chair: THREE.Group; avatar: Avatar | null; look: AvatarLook | null; mug: THREE.Group | null }
interface Jumper { o: THREE.Object3D; y0: number; t: number; amp: number }

export class Table {
  onDieClick?: (index: number) => void;
  onHexClick?: (h: Hex) => void;
  onEnemyClick?: (uid: number) => void;
  /** You clicked a space (a spot on a face-up tile, or a piece standing on a highlighted spot). */
  onSpaceClick?: (p: Pos) => void;
  /** You dragged your own piece onto a highlighted space (it snaps to the nearest one). */
  onPieceDrop?: (p: Pos) => void;
  /** Extra: the hex under the mouse (null when off the board). For UI tooltips. */
  onHover?: (h: Hex | null) => void;
  /** The pointer moved onto an enemy token (its uid) or off it (null). For the enemy detail card. */
  onEnemyHover?: (uid: number | null) => void;
  private hoverEnemy: number | null = null;
  private setEnemyHover(uid: number | null): void { if (uid !== this.hoverEnemy) { this.hoverEnemy = uid; this.onEnemyHover?.(uid); } }

  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.02, 30);
  private room: Room;
  readonly board = new Board();
  readonly dice = new Dice();
  private seats: Seat[] = [];
  private mySeat = 0;
  private myLook: AvatarLook | null = null;
  private mode: 'menu' | 'table' | 'mirror' = 'table';
  private quality: 'low' | 'high' = 'high';
  private reduced = reducedMotion();
  private jumpers: Jumper[] = [];
  private last = 0;
  private time = 0;
  private raf = 0;
  private running = false;
  private disposed = false;
  private ro: ResizeObserver | null = null;

  // camera state
  private yaw = 0; private pitch = REST_PITCH;
  private yawT = 0; private pitchT = REST_PITCH;
  private zoomT = 0; private zoomV = 0;
  private aim: 'target' | 'rest' | null = null;
  private zoomTarget = new THREE.Vector3(0, TABLE_Y, 0);
  private zoomTargetT = new THREE.Vector3(0, TABLE_Y, 0);
  private modeBlend = 1; // eases camera when switching modes
  private camFrom = new THREE.Vector3(); private camFromQ = new THREE.Quaternion();
  private menuA = 0;

  // input state
  private dragEnabled = false;
  private dragging = false;
  private pressed: { x: number; y: number; button: number; onPiece: boolean } | null = null;
  private lookDrag = false;
  private mouse = new THREE.Vector2(); private mouseIn = false; private mouseDirty = false;
  private ray = new THREE.Raycaster();
  private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TABLE_Y);
  private hoverHex: Hex | null = null; private hoverKey = '';
  private dropTimer = 0;
  private dragHex: Hex | null = null;
  private dragPos: Pos | null = null;
  private tilePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TILE_TOP);

  // other seats look around by themselves when nobody drives their head (solo bots, or a quiet remote player)
  private headAt = [-1e9, -1e9, -1e9, -1e9];
  private gaze = [0, 1, 2, 3].map(() => ({ next: 0, kind: 0, other: 0 }));

  // frame timing → automatic quality steps (never back up, so it can't oscillate)
  /** Extra: lower the resolution / shadows by itself when frames run slow. */
  autoQuality = true;
  autoLevel = 0;
  private ftSum = 0; private ftN = 0;

  // scratch (no per-frame allocation)
  private v1 = new THREE.Vector3(); private v2 = new THREE.Vector3(); private v3 = new THREE.Vector3(); private v4 = new THREE.Vector3();
  private q1 = new THREE.Quaternion();
  private hits: THREE.Intersection[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x120a06);
    this.scene.fog = new THREE.Fog(0x120a06, 4.5, 11);

    this.room = buildRoom();
    this.scene.add(this.room.group, this.board.group, this.dice.group);
    this.board.reduced = this.reduced;

    setViewSeat(0);
    for (let s = 0; s < 4; s++) {
      const group = new THREE.Group();
      const chair = this.buildChair(); group.add(chair);
      this.scene.add(group);
      this.seats.push({ group, chair, avatar: null, look: null, mug: null });
    }
    this.placeSeats();
    this.placeCandles();
    this.dice.placeRest(0);
    for (const m of this.dice.meshes) this.jumpers.push({ o: m, y0: m.position.y, t: 1, amp: 0 }); // flagged dice: handled by Dice.jump

    this.setQuality('high');
    this.resize();
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas); }
    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.onCancel);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContext);
    canvas.addEventListener('dblclick', this.onDbl);
    canvas.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('keydown', this.onKey);
    document.addEventListener('visibilitychange', this.onVis);
    this.updateCamera(0, true);
    this.start();
    (window as unknown as { __wl?: Record<string, unknown> }).__wl ??= {};
    (window as unknown as { __wl: Record<string, unknown> }).__wl.table = this;
  }

  // ===================================================================================================== public API
  setSeats(seats: (AvatarLook | null)[], mySeat: number): void {
    const seatChanged = mySeat !== this.mySeat;
    this.mySeat = mySeat;
    if (seatChanged) { setViewSeat(mySeat); this.placeSeats(); }
    for (let s = 0; s < 4; s++) {
      const look = seats[s] ?? null;
      const st = this.seats[s]!;
      const useLook = s === mySeat && this.mode === 'mirror' && this.myLook ? this.myLook : look;
      if (useLook) {
        if (!st.avatar) {
          st.avatar = new Avatar(useLook, s);
          st.avatar.onSmack = () => this.smackImpact(s);
          st.group.add(st.avatar.root);
        } else if (JSON.stringify(st.avatar.look) !== JSON.stringify(useLook)) st.avatar.setLook(useLook);
        st.avatar.setFirstPerson(s === mySeat && this.mode !== 'mirror');
        st.avatar.amp = this.reduced ? 0.6 : 1;
        if (!st.mug) {
          st.mug = mug([0x6a4a2a, 0x8a8070, 0x5a3a2a, 0x4a5a6a][s]!);
          mergeStatic(st.mug);
          st.mug.position.set(MUG.x, TABLE_Y, MUG.z); st.group.add(st.mug);
          this.jumpers.push({ o: st.mug, y0: TABLE_Y, t: 1, amp: 0 });
        }
      } else this.clearSeat(st);
      st.look = look;
    }
    this.board.looks = seats;
    this.board.mySeat = mySeat;
    if (seatChanged) { this.board.buildTrack(); this.placeCandles(); this.dice.placeRest(mySeat); }
    if (this.board.game) this.board.sync(this.board.game, this.board.content);
  }

  private clearSeat(st: Seat): void {
    if (st.avatar) { st.group.remove(st.avatar.root); st.avatar.dispose(); st.avatar = null; }
    if (st.mug) { const m = st.mug; st.group.remove(m); disposeMerged(m); this.jumpers = this.jumpers.filter((j) => j.o !== m); st.mug = null; }
  }

  /** Chairs go round the table; the side seats lean toward the far side of whoever sits at the camera. */
  private placeSeats(): void {
    this.seats.forEach((st, s) => {
      const a = seatAngle(s);
      st.group.position.set(Math.sin(a) * SEAT_R, 0, Math.cos(a) * SEAT_R);
      st.group.rotation.y = a + Math.PI;
    });
  }

  setGame(g: GameState | null, content: Content | null): void {
    if (this.board.content !== content || this.board.mySeat !== this.mySeat) {
      this.board.mySeat = this.mySeat;
    }
    this.board.sync(g, content);
    if (this.dropTimer) { clearTimeout(this.dropTimer); this.dropTimer = 0; }
  }

  async playEvents(events: GameEvent[]): Promise<void> {
    for (const ev of events) {
      switch (ev.e) {
        case 'flip': await this.board.flipTile(ev.hex); break;
        case 'move': await this.board.movePiece(ev.seat, ev.path); break;
        case 'enemyAttack': await this.board.enemyAttack(ev.uid, ev.seat, ev.ranged); break;
        case 'omen': await this.board.omen(ev.activates?.length ? ev.activates : ev.kinds ?? [], ev.acted ?? []); break;
        case 'dice': await this.rollDice(ev.dice, ev.seat, ev.rerolled); break;
        case 'damage': this.board.popNumber(ev.seat, `-${ev.n}`, ev.wild ? '#b98aff' : '#ff5a4a'); await this.wait(0.35); break;
        case 'heal': this.board.popNumber(ev.seat, `+${ev.n}`, '#7aff8a'); await this.wait(0.3); break;
        case 'enemyMove': await this.board.moveEnemy(ev.uid, ev.to, ev.from); break;
        case 'enemySpawn': await this.board.spawnEnemy(ev.uid); break;
        case 'enemyDie': await this.board.killEnemy(ev.uid); break;
        case 'defeated': await this.board.defeated(ev.seat); break;
        case 'power': this.board.setPower(ev.side, ev.to); await this.wait(0.3); break;
        case 'levelUp': this.board.popNumber(ev.seat, 'LV↑', '#ffd060'); await this.wait(0.3); break;
        default: break;
      }
    }
    this.board.settle();
  }

  /** Show the last setGame state as it is, without animating its events (fast mode, or after a timeout). */
  settleEvents(): void { this.board.settle(); }

  rollDice(faces: number[], seat: number, rerolled?: number[]): Promise<void> {
    return this.dice.roll(faces, seat, rerolled, this.reduced);
  }

  setDiceSelectable(on: boolean): void { this.dice.setSelectable(on); }
  /** Extra: set the glowing reroll selection (e.g. from HUD chips). Clicking dice still calls onDieClick. */
  setDiceSelected(indices: number[]): void { this.dice.setSelected(indices); }
  /** Extra: mouse-look sensitivity (0.5..2, default 1) and pitch inversion. */
  setLookSettings(o: { sensitivity: number; invertPitch: boolean }): void { this.lookSens = clamp(o.sensitivity || 1, 0.25, 3); this.invertPitch = !!o.invertPitch; }
  /** Extra: override prefers-reduced-motion. */
  setReducedMotion(on: boolean): void {
    this.reduced = on; this.board.reduced = on;
    for (const s of this.seats) if (s.avatar) s.avatar.amp = on ? 0.6 : 1;
  }
  private lookSens = 1; private invertPitch = false;
  /** Extra: which dice are currently selected for a reroll. */
  selectedDice(): number[] { return [0, 1, 2].filter((i) => this.dice.isSelected(i)); }

  /** Warm gold rings on reachable spaces, cool blue rings round flippable (face-down) tiles. */
  setHighlights(move: Pos[], explore: Hex[]): void { this.board.setHighlights(move, explore); }

  setDragEnabled(on: boolean): void {
    this.dragEnabled = on;
    if (!on && this.dragging) { this.dragging = false; this.pressed = null; this.board.snapPiece(this.mySeat); this.mouseDirty = true; }
  }

  emote(seat: number, e: Emote): void { this.seats[seat]?.avatar?.emote(e); }

  setHead(seat: number, yaw: number, pitch: number): void {
    const a = this.seats[seat]?.avatar;
    if (a) { a.tYaw = clamp(yaw, -YAW_MAX, YAW_MAX); a.tPitch = clamp(pitch, PITCH_MIN, PITCH_MAX); this.headAt[seat] = this.time; }
  }
  myHead(): { yaw: number; pitch: number } { return { yaw: this.yaw, pitch: this.pitch }; }

  setSpeaking(seat: number, level: number): void { const a = this.seats[seat]?.avatar; if (a) a.speakTarget = clamp(level, 0, 1); }

  setMode(m: 'menu' | 'table' | 'mirror'): void {
    if (m === this.mode) return;
    this.camFrom.copy(this.camera.position); this.camFromQ.copy(this.camera.quaternion);
    this.modeBlend = 0;
    this.mode = m;
    this.hoverKey = ''; this.hoverHex = null; this.board.setHover(null, null, null); this.board.hoverSpace(null); this.setEnemyHover(null);
    if (this.dragging) { this.dragging = false; this.board.snapPiece(this.mySeat); }
    this.pressed = null; this.lookDrag = false;
    if (m !== 'table') { this.zoomT = 0; this.zoomV = 0; this.zoomTargetT.set(0, TABLE_Y, 0); }
    const st = this.seats[this.mySeat]!;
    if (m === 'mirror' && this.myLook && st.avatar) st.avatar.setLook(this.myLook);
    if (m === 'mirror' && !st.avatar && this.myLook) this.setSeats(this.seats.map((s) => s.look), this.mySeat);
    if (m !== 'mirror' && st.avatar && st.look) st.avatar.setLook(st.look);
    if (m !== 'mirror' && st.avatar && !st.look) this.clearSeat(st);
    st.avatar?.setFirstPerson(m === 'table');
  }

  previewLook(look: AvatarLook): void {
    this.myLook = look;
    const st = this.seats[this.mySeat]!;
    if (this.mode !== 'mirror') return;
    if (!st.avatar) this.setSeats(this.seats.map((s) => s.look), this.mySeat);
    else st.avatar.setLook(look);
    st.avatar?.setFirstPerson(false);
  }

  /** Extra: 0 = seated view, 1 = closest view over the board. */
  setZoom(t: number): void {
    this.zoomT = clamp(t, 0, 1);
    this.aim = this.zoomT > 0.01 ? 'target' : 'rest';
  }
  zoom(): number { return this.zoomT; }

  setQuality(q: 'low' | 'high'): void {
    if (q === this.quality && this.qualitySet) return;
    this.quality = q; this.qualitySet = true;
    this.applyQuality();
  }
  private qualitySet = false;
  private shadowsOn: boolean | null = null;
  private candlesOn = true;
  /** Pixel ratio capped at 1.5 (1 on low); auto levels: 1 → ratio 1, 2 → no shadows, 3 → ratio 0.75. */
  private applyQuality(): void {
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    let pr = this.quality === 'low' ? 1 : Math.min(dpr, 1.5);
    if (this.autoLevel >= 1) pr = Math.min(pr, 1);
    if (this.autoLevel >= 3) pr = 0.75;
    this.renderer.setPixelRatio(pr);
    const shadows = this.quality === 'high' && this.autoLevel < 2;
    this.renderer.shadowMap.enabled = shadows;
    this.room.lamp.castShadow = shadows;
    // the candle point lights are the costliest per pixel: slow machines and low quality fold them into the fill light
    const candles = this.quality === 'high' && this.autoLevel < 2;
    for (const f of this.room.flickers) if (f.light.parent && f.light.parent !== this.room.group) f.light.visible = candles;
    this.candlesOn = candles;
    if (shadows !== this.shadowsOn) {
      this.shadowsOn = shadows;
      this.scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true; });
    }
    this.resize();
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf); this.running = false;
    this.ro?.disconnect();
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContext);
    this.canvas.removeEventListener('dblclick', this.onDbl);
    this.canvas.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('keydown', this.onKey);
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('pointercancel', this.onCancel);
    if (this.dropTimer) { clearTimeout(this.dropTimer); this.dropTimer = 0; }
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh || (o as THREE.Sprite).isSprite) {
        m.geometry?.dispose();
        const mm = Array.isArray(m.material) ? m.material : [m.material];
        for (const x of mm) { const s = x as THREE.MeshStandardMaterial; s.map?.dispose(); s.dispose(); }
      }
    });
    this.board.dispose();
    disposeAvatarShared();
    disposeCaches();
    this.renderer.dispose();
  }

  // ===================================================================================================== building
  private buildChair(): THREE.Group {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c16, roughness: 0.7 });
    const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(0.25, 0.24, 0.05, 20), 0, 0.46, 0);
    const leg = new THREE.CylinderGeometry(0.022, 0.018, 0.46, 6);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; add(leg, Math.cos(a) * 0.17, 0.23, Math.sin(a) * 0.17); }
    // back with two posts and a curved rail
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), s * 0.17, 0.76, -0.2);
    const rail = add(new THREE.TorusGeometry(0.19, 0.025, 6, 16, Math.PI * 0.75), 0, 1.02, -0.07);
    rail.rotation.set(Math.PI / 2, 0, Math.PI + Math.PI * 0.125);
    const rail2 = add(new THREE.TorusGeometry(0.19, 0.02, 6, 16, Math.PI * 0.75), 0, 0.8, -0.07);
    rail2.rotation.copy(rail.rotation);
    mergeStatic(g);
    return g;
  }

  private candleGroups: THREE.Group[] = [];
  private placeCandles(): void {
    for (const c of this.candleGroups) {
      this.scene.remove(c); this.jumpers = this.jumpers.filter((j) => j.o !== c);
      c.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.merged) m.geometry.dispose(); });
    }
    // drop old candle lights from the flicker list
    this.room.flickers = this.room.flickers.filter((f) => !this.candleGroups.some((c) => c === f.light.parent));
    this.candleGroups = [];
    const base = seatAngle(this.mySeat);
    // left and right of the board (the side chairs moved round toward the far side), clear of the power track
    const spots: [number, number, boolean][] = [[Math.PI * 0.5, 3, true], [-Math.PI * 0.5, 2, false], [Math.PI * 0.22, 2, true]];
    spots.forEach(([da, n, light], i) => {
      const a = base + da;
      const c = candleCluster(n, light, this.room.flickers, i + 1);
      for (const o of c.children) if ((o as THREE.PointLight).isLight) o.visible = this.candlesOn;
      for (const f of this.room.flickers) if (f.flame && f.light.parent === c) f.flame.userData.dynamic = true;
      for (const o of c.children) if ((o as THREE.PointLight).isLight) o.userData.dynamic = true;
      mergeStatic(c);
      c.position.set(Math.sin(a) * 0.93, TABLE_Y, Math.cos(a) * 0.93);
      this.scene.add(c); this.candleGroups.push(c);
      this.jumpers.push({ o: c, y0: TABLE_Y, t: 1, amp: 0 });
    });
  }

  private smackImpact(seat: number): void {
    const amp = this.reduced ? 0.008 : 0.022;
    seatToWorld(seat, 0.2, TABLE_Y, 0.4, this.v1);
    for (const j of this.jumpers) {
      if (this.dice.meshes.includes(j.o as THREE.Mesh)) continue;
      j.o.getWorldPosition(this.v2);
      const d = this.v2.distanceTo(this.v1);
      j.t = 0; j.amp = amp * clamp(1.4 - d * 0.6, 0.35, 1.2);
    }
    this.dice.jump(amp * 0.7);
    // camera shake if it was my fist (not in reduced motion)
    if (seat === this.mySeat && !this.reduced) this.shake = 0.25;
  }
  private shake = 0;

  // ===================================================================================================== loop
  private start(): void {
    if (this.running || this.disposed) return;
    this.running = true; this.last = performance.now();
    const loop = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      this.frame();
    };
    this.raf = requestAnimationFrame(loop);
  }
  private stop(): void { this.running = false; cancelAnimationFrame(this.raf); }
  private onVis = (): void => {
    if (document.hidden) { this.stop(); this.board.finishAll(); this.dice.finish(); this.ftSum = this.ftN = 0; }
    else this.start();
  };

  /** Extra (tests/screenshots): advance the scene by dt seconds and render. */
  step(dt: number): void { this.tick(dt); this.renderer.render(this.scene, this.camera); }

  private frame(): void {
    const now = performance.now(); const raw = now - this.last; this.last = now;
    const dt = Math.min(0.05, raw / 1000);
    this.tick(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.autoQuality && raw < 250) {
      this.ftSum += raw; this.ftN++;
      if (this.ftSum > 3000) { // judge every ~3 s
        const avg = this.ftSum / this.ftN; this.ftSum = this.ftN = 0;
        if (avg > 36 && this.autoLevel < 3) { this.autoLevel++; this.applyQuality(); }
      }
    }
  }

  private tick(dt: number): void {
    this.time += dt;
    const t = this.time;
    // flicker: slow (< 1 Hz components), subtle
    for (const f of this.room.flickers) {
      const k = 1 + (this.reduced ? 0.03 : 0.08) * (Math.sin(t * f.f1 + f.p) * 0.6 + Math.sin(t * f.f2 + f.p * 2.3) * 0.4);
      f.light.intensity = f.base * k;
      if (f.flame) f.flame.scale.y = 0.9 + (k - 1) * 2.5;
    }
    if (!this.candlesOn) this.room.fill.intensity *= 1.35;
    this.autoGaze(t);
    for (const s of this.seats) s.avatar?.update(dt, t, this.reduced);
    for (const j of this.jumpers) {
      if (j.t >= 1 || this.dice.meshes.includes(j.o as THREE.Mesh)) continue;
      j.t = Math.min(1, j.t + dt / 0.4);
      const b = j.t < 0.6 ? Math.sin((j.t / 0.6) * Math.PI) : Math.sin(((j.t - 0.6) / 0.4) * Math.PI) * 0.25;
      j.o.position.y = j.y0 + b * j.amp;
      j.o.rotation.z = (j.t < 1 ? Math.sin(j.t * Math.PI * 3) * j.amp * 3 : 0);
    }
    this.board.setDetail(this.mode === 'table' && this.zoomV > 0.45);
    this.board.update(dt, t);
    this.dice.update(dt, t);
    if (this.mouseDirty) { this.mouseDirty = false; this.pick(); }
    this.updateCamera(dt, false);
    this.board.scaleLabel(this.camera.position.distanceTo(this.board.group.position) * (0.4 + 0.6 * (1 - this.zoomT)));
  }

  /** Seats nobody drives look at the board, at whoever's turn it is, or now and then at someone else. */
  private autoGaze(t: number): void {
    const g = this.board.game;
    for (let s = 0; s < 4; s++) {
      const a = this.seats[s]!.avatar;
      if (!a || s === this.mySeat || t - this.headAt[s]! < HEAD_IDLE) continue;
      const z = this.gaze[s]!;
      if (t >= z.next) {
        const r = Math.random();
        const turn = g ? g.turn : -1;
        z.kind = !g ? (r < 0.6 ? 1 : 2) : turn === s ? (r < 0.8 ? 0 : 1) : r < 0.5 ? 1 : r < 0.85 ? 0 : 2;
        z.other = z.kind === 1 ? (turn >= 0 && turn !== s && this.seats[turn]?.avatar ? turn : this.mySeat) : (s + 1 + Math.floor(Math.random() * 3)) % 4;
        if (z.kind === 2 && !this.seats[z.other]?.avatar) z.other = this.mySeat;
        z.next = t + 2.2 + Math.random() * 3.5;
      }
      const v = this.v3;
      if (z.kind === 0 && g) {
        const turnSeat = g.turn;
        const piece = this.board.pieceObj(turnSeat);
        if (g.pending.kind === 'roll') v.copy(this.dice.meshes[1]!.position);
        else if (piece) v.copy(piece.position);
        else v.set(0, TABLE_Y, 0);
      } else if (z.kind === 0) v.set(0, TABLE_Y, 0);
      else seatToWorld(z.other, 0, 1.25, 0.02, v);
      // world → that seat's local frame, relative to its head
      const ang = seatAngle(s), phi = ang + Math.PI, c = Math.cos(phi), sn = Math.sin(phi);
      const dx = v.x - Math.sin(ang) * SEAT_R, dz = v.z - Math.cos(ang) * SEAT_R;
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c - 0.02, ly = v.y - 1.27;
      a.tYaw = clamp(Math.atan2(lx, lz), -YAW_MAX, YAW_MAX);
      a.tPitch = clamp(Math.atan2(ly, Math.hypot(lx, lz)), PITCH_MIN, PITCH_MAX);
    }
  }

  // ===================================================================================================== camera
  private seatEye(out: THREE.Vector3): THREE.Vector3 { return seatToWorld(this.mySeat, EYE.x, EYE.y, EYE.z, out); }

  /** Direction from seat-local yaw/pitch → world. */
  private lookDir(yaw: number, pitch: number, out: THREE.Vector3): THREE.Vector3 {
    const lx = Math.sin(yaw) * Math.cos(pitch), ly = Math.sin(pitch), lz = Math.cos(yaw) * Math.cos(pitch);
    seatToWorld(this.mySeat, lx, ly, lz, out);
    seatToWorld(this.mySeat, 0, 0, 0, this.v4);
    return out.sub(this.v4).normalize();
  }
  /** World direction → seat-local yaw/pitch. */
  private dirToYawPitch(d: THREE.Vector3): { yaw: number; pitch: number } {
    const phi = seatAngle(this.mySeat) + Math.PI;
    const c = Math.cos(phi), s = Math.sin(phi);
    // inverse rotation about y by phi
    const lx = d.x * c - d.z * s, lz = d.x * s + d.z * c;
    return { yaw: Math.atan2(lx, lz), pitch: Math.asin(clamp(d.y, -1, 1)) };
  }

  private updateCamera(dt: number, snap: boolean): void {
    const cam = this.camera;
    const k = snap ? 1 : damp(10, dt);
    if (this.mode === 'menu') {
      this.menuA += dt * (this.reduced ? 0.02 : 0.06);
      const a = this.menuA + seatAngle(this.mySeat);
      this.v1.set(Math.sin(a) * 2.6, 1.85 + Math.sin(this.menuA * 0.7) * 0.1, Math.cos(a) * 2.6);
      this.v2.set(0, TABLE_Y + 0.1, 0);
      this.blendTo(this.v1, this.v2, dt, snap);
      return;
    }
    if (this.mode === 'mirror') {
      seatToWorld(this.mySeat, 0.0, 1.32, 0.95, this.v1);
      seatToWorld(this.mySeat, 0, 1.08, 0, this.v2);
      this.blendTo(this.v1, this.v2, dt, snap);
      return;
    }
    // table mode: zoom spring
    this.zoomV = lerp(this.zoomV, this.zoomT, snap ? 1 : damp(6, dt));
    const z = smooth(this.zoomV);
    this.zoomTarget.lerp(this.zoomTargetT, snap ? 1 : damp(6, dt));
    // position: seat eye → close spot above the target, approaching from my side
    this.seatEye(this.v1);
    this.v2.copy(this.v1).sub(this.zoomTarget); this.v2.y = 0;
    if (this.v2.lengthSq() < 1e-6) this.v2.set(0, 0, 1);
    this.v2.normalize().multiplyScalar(0.11);
    this.v2.add(this.zoomTarget); this.v2.y = TILE_TOP + 0.3;
    cam.position.lerpVectors(this.v1, this.v2, z);
    if (!this.reduced && z < 0.05) cam.position.y += Math.sin(this.time * 1.5) * 0.0025; // breathing
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt); cam.position.y += Math.sin(this.time * 60) * this.shake * 0.01; }
    // aim
    const minPitch = PITCH_MIN - 28 * DEG * z;
    if (this.aim === 'target') {
      this.v3.copy(this.zoomTarget).sub(cam.position).normalize();
      const yp = this.dirToYawPitch(this.v3);
      this.yawT = yp.yaw; this.pitchT = yp.pitch;
      if (this.zoomT < 0.01 && this.zoomV < 0.02) this.aim = 'rest';
    } else if (this.aim === 'rest') {
      this.yawT = 0; this.pitchT = REST_PITCH;
      if (Math.abs(this.yaw) < 0.01 && Math.abs(this.pitch - REST_PITCH) < 0.01) this.aim = null;
    }
    this.yawT = clamp(this.yawT, -YAW_MAX, YAW_MAX);
    this.pitchT = clamp(this.pitchT, minPitch, PITCH_MAX);
    this.yaw = lerp(this.yaw, this.yawT, k);
    this.pitch = lerp(this.pitch, this.pitchT, k);
    this.lookDir(this.yaw, this.pitch, this.v3);
    this.v3.add(cam.position);
    if (this.modeBlend < 1) {
      this.modeBlend = Math.min(1, this.modeBlend + dt / 0.9);
      const target = this.v1.copy(cam.position);
      cam.lookAt(this.v3); this.q1.copy(cam.quaternion);
      const u = smooth(this.modeBlend);
      cam.position.lerpVectors(this.camFrom, target, u);
      cam.quaternion.slerpQuaternions(this.camFromQ, this.q1, u);
    } else cam.lookAt(this.v3);
  }

  private blendTo(pos: THREE.Vector3, look: THREE.Vector3, dt: number, snap: boolean): void {
    const cam = this.camera;
    if (snap) this.modeBlend = 1;
    if (this.modeBlend < 1) this.modeBlend = Math.min(1, this.modeBlend + dt / 1.1);
    const u = smooth(this.modeBlend);
    cam.position.copy(pos); cam.lookAt(look); this.q1.copy(cam.quaternion);
    cam.position.lerpVectors(this.camFrom, pos, u);
    cam.quaternion.slerpQuaternions(this.camFromQ, this.q1, u);
  }

  private resize(): void {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  private onResize = (): void => this.resize();

  // ===================================================================================================== input
  private setMouse(e: { clientX: number; clientY: number }): void {
    const r = this.canvas.getBoundingClientRect();
    this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  /** Raycast the board; returns what's under the mouse. */
  private hit(): { kind: 'die' | 'piece' | 'enemy' | 'tile' | 'space' | null; obj: THREE.Object3D | null; hex: Hex | null; pos?: Pos; seat?: number; uid?: number; die?: number } {
    this.ray.setFromCamera(this.mouse, this.camera);
    if (this.dice.canSelect) {
      this.hits.length = 0;
      this.ray.intersectObjects(this.dice.meshes, false, this.hits);
      const h0 = this.hits[0];
      if (h0) return { kind: 'die', obj: h0.object, hex: null, die: h0.object.userData.die as number };
    }
    this.hits.length = 0;
    this.ray.intersectObjects([this.board.pieceGroup, this.board.enemyGroup], true, this.hits);
    for (const h of this.hits) {
      const ud = h.object.userData;
      let root: THREE.Object3D = h.object;
      while (root.parent && root.parent !== this.board.pieceGroup && root.parent !== this.board.enemyGroup) root = root.parent;
      if (ud.piece !== undefined) {
        const p = this.board.game?.players.find((x) => x.seat === ud.piece);
        return { kind: 'piece', obj: root, hex: p ? { q: p.hex.q, r: p.hex.r } : null, pos: p?.hex, seat: ud.piece as number };
      }
      if (ud.enemy !== undefined) {
        const e = this.board.game?.enemies.find((x) => x.uid === ud.enemy);
        return { kind: 'enemy', obj: root, hex: e ? { q: e.hex.q, r: e.hex.r } : null, pos: e?.hex, uid: ud.enemy as number };
      }
    }
    // tiles via the tile-top plane (cheap and robust; matches what you see when zoomed in low); a spot on a face-up
    // tile counts as its space (highlighted spots catch the pointer from a little further out)
    if (this.ray.ray.intersectPlane(this.tilePlane, this.v1)) {
      const h = worldToHex(this.v1.x, this.v1.z);
      const sp = this.board.spaceAt(this.v1.x, this.v1.z);
      if (sp && sp.d < SPOT_R * HEX * (this.board.moveSet.has(posKey(sp.pos)) ? 1.9 : 1.25)) return { kind: 'space', obj: null, hex: { q: sp.pos.q, r: sp.pos.r }, pos: sp.pos };
      if (this.board.hexExists(h)) return { kind: 'tile', obj: null, hex: h };
    }
    return { kind: null, obj: null, hex: null };
  }

  private pick(): void {
    if (!this.mouseIn || this.mode !== 'table') { if (this.hoverKey) { this.hoverKey = ''; this.board.setHover(null, null, null); this.board.hoverSpace(null); this.onHover?.(null); } this.setEnemyHover(null); return; }
    if (this.dragging) {
      this.ray.setFromCamera(this.mouse, this.camera);
      const p = this.board.pieceObj(this.mySeat);
      this.plane.constant = -(TILE_TOP + 0.04);
      if (p && this.ray.ray.intersectPlane(this.plane, this.v1)) {
        const r = Math.hypot(this.v1.x, this.v1.z);
        if (r > 0.95) this.v1.multiplyScalar(0.95 / r);
        // snap to the nearest highlighted space close to the cursor; else a flippable tile under it
        const sp = this.board.spaceAt(this.v1.x, this.v1.z, true);
        this.dragPos = sp && sp.d < HEX * 0.55 ? sp.pos : null;
        if (this.dragPos) this.board.spotPos(this.dragPos, this.v1);
        p.position.lerp(this.v1.setY(TILE_TOP + (this.dragPos ? 0.012 : 0.03)), 0.6);
        const h = worldToHex(this.v1.x, this.v1.z);
        this.dragHex = this.board.hexExists(h) ? h : null;
        this.board.setHover(this.dragHex, 'tile', null);
        this.board.hoverSpace(this.dragPos);
      }
      this.plane.constant = -TABLE_Y;
      return;
    }
    const h = this.hit();
    const k = `${h.kind}|${h.hex ? `${h.hex.q},${h.hex.r}` : ''}|${h.pos?.s ?? ''}|${h.seat ?? ''}|${h.uid ?? ''}`;
    if (k !== this.hoverKey) {
      const prevHex = this.hoverHex;
      this.hoverKey = k;
      this.hoverHex = h.hex;
      this.board.setHover(h.kind === 'die' ? null : h.hex, h.kind === 'die' ? null : h.kind === 'space' ? 'tile' : h.kind, h.obj);
      this.board.hoverSpace(h.kind === 'space' ? h.pos ?? null : null);
      if ((prevHex?.q !== h.hex?.q) || (prevHex?.r !== h.hex?.r)) this.onHover?.(h.hex);
    }
    this.setEnemyHover(h.kind === 'enemy' ? h.uid ?? null : null);
    const canDrag = h.kind === 'piece' && h.seat === this.mySeat && this.dragEnabled;
    this.canvas.style.cursor = this.lookDrag ? 'grabbing' : canDrag ? 'grab' : h.kind && h.kind !== 'tile' ? 'pointer' : h.kind === 'tile' ? 'pointer' : 'default';
  }

  private onDown = (e: PointerEvent): void => {
    this.setMouse(e); this.mouseIn = true;
    if (e.button === 2) { this.lookDrag = true; this.aim = null; this.canvas.setPointerCapture?.(e.pointerId); return; }
    if (e.button !== 0 || this.mode !== 'table') return;
    const h = this.hit();
    const onPiece = h.kind === 'piece' && h.seat === this.mySeat && this.dragEnabled;
    this.pressed = { x: e.clientX, y: e.clientY, button: 0, onPiece };
    if (onPiece) {
      this.dragging = true; this.dragHex = null; this.dragPos = null;
      this.board.setPieceAnim(this.mySeat, true);
      this.canvas.style.cursor = 'grabbing';
      this.mouseDirty = true;
    }
  };

  private onMove = (e: PointerEvent): void => {
    if (this.lookDrag) {
      const sens = 0.0042 * this.lookSens * (1 - this.zoomV * 0.5);
      this.yawT = clamp(this.yawT - e.movementX * sens, -YAW_MAX, YAW_MAX);
      this.pitchT = clamp(this.pitchT - e.movementY * sens * (this.invertPitch ? -1 : 1), PITCH_MIN - 28 * DEG * this.zoomV, PITCH_MAX);
      this.aim = null;
    }
    const r = this.canvas.getBoundingClientRect();
    this.mouseIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    this.setMouse(e);
    this.mouseDirty = true;
  };

  private onUp = (e: PointerEvent): void => {
    if (e.button === 2) { this.lookDrag = false; return; }
    if (e.button !== 0 || !this.pressed) return;
    this.setMouse(e);
    const moved = Math.hypot(e.clientX - this.pressed.x, e.clientY - this.pressed.y);
    if (this.dragging) {
      this.pick(); // the hex under the piece where it was let go (same plane the drag uses)
      this.dragging = false;
      let dropped = false;
      const h = this.dragHex, sp = this.dragPos; this.dragHex = null; this.dragPos = null;
      this.board.setHover(null, null, null); this.board.hoverSpace(null); this.hoverKey = ''; this.setEnemyHover(null);
      const me = this.board.game?.players.find((x) => x.seat === this.mySeat);
      if (sp && moved > 6 && me && posKey(me.hex) !== posKey(sp)) {
        dropped = true;
        // settle onto the dropped space until the app answers with setGame (or snap back after a moment)
        const obj = this.board.pieceObj(this.mySeat);
        this.board.spotPos(sp, this.v2);
        obj?.position.copy(this.v2);
        this.board.setPieceAnim(this.mySeat, false); // before the callback: a synchronous setGame must place it
        if (this.dropTimer) clearTimeout(this.dropTimer);
        this.dropTimer = window.setTimeout(() => { this.dropTimer = 0; this.board.snapPiece(this.mySeat); }, 900);
        this.onPieceDrop?.(sp); // setGame (sync or later) clears the snap-back timer and places the piece
      } else if (h && moved > 6 && this.board.exploreSet.has(`${h.q},${h.r}`)) {
        // dropped on a flippable tile: explore it (the piece stays where it was)
        this.board.snapPiece(this.mySeat);
        dropped = true;
        this.onHexClick?.(h);
      }
      if (!dropped) {
        this.board.snapPiece(this.mySeat);
        if (moved <= 6 && me) this.onHexClick?.({ q: me.hex.q, r: me.hex.r });
      }
      this.pressed = null; this.mouseDirty = true;
      return;
    }
    if (moved <= 6) {
      const h = this.hit();
      if (h.kind === 'die' && h.die !== undefined) { this.dice.toggle(h.die); this.onDieClick?.(h.die); }
      else if (h.kind === 'enemy' && h.uid !== undefined) this.onEnemyClick?.(h.uid);
      else if (h.kind === 'space' && h.pos) this.onSpaceClick?.(h.pos);
      else if (h.kind === 'piece' && h.pos && this.board.moveSet.has(posKey(h.pos))) this.onSpaceClick?.(h.pos);
      else if (h.hex) this.onHexClick?.(h.hex);
    }
    this.pressed = null;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.mode !== 'table') return;
    e.preventDefault();
    this.setMouse(e);
    const dz = -Math.sign(e.deltaY) * 0.14;
    const next = clamp(this.zoomT + dz, 0, 1);
    if (dz > 0) {
      this.ray.setFromCamera(this.mouse, this.camera);
      if (this.ray.ray.intersectPlane(this.plane, this.v1)) {
        const r = Math.hypot(this.v1.x, this.v1.z);
        if (r > BOARD_LIMIT) this.v1.multiplyScalar(BOARD_LIMIT / r);
        // first notch from the seat jumps the target to the cursor; later notches drift toward it
        if (this.zoomT < 0.02) this.zoomTargetT.copy(this.v1);
        else this.zoomTargetT.lerp(this.v1, 0.5);
        this.zoomTargetT.y = TILE_TOP;
        if (this.zoomT < 0.02) this.zoomTarget.copy(this.zoomTargetT);
      }
    }
    this.zoomT = next;
    this.aim = next > 0 ? 'target' : 'rest';
  };

  private zoomAtCursor(t: number): void {
    this.ray.setFromCamera(this.mouse, this.camera);
    if (this.ray.ray.intersectPlane(this.plane, this.v1) && Math.hypot(this.v1.x, this.v1.z) < 1.0) {
      const r = Math.hypot(this.v1.x, this.v1.z);
      if (r > BOARD_LIMIT) this.v1.multiplyScalar(BOARD_LIMIT / r);
      this.zoomTargetT.copy(this.v1).setY(TILE_TOP);
    } else this.zoomTargetT.set(0, TILE_TOP, 0);
    this.zoomT = t; this.aim = t > 0 ? 'target' : 'rest';
  }

  private onDbl = (e: MouseEvent): void => {
    if (this.mode !== 'table') return;
    this.setMouse(e);
    if (this.zoomT > 0.5) { this.zoomT = 0; this.aim = 'rest'; } else this.zoomAtCursor(0.85);
  };
  private onKey = (e: KeyboardEvent): void => {
    if (this.mode !== 'table') return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'z' || e.key === 'Z') { if (this.zoomT > 0.5) { this.zoomT = 0; this.aim = 'rest'; } else this.zoomAtCursor(0.85); }
    else if (e.key === 'Escape' && this.zoomT > 0) { this.zoomT = 0; this.aim = 'rest'; }
  };
  private onContext = (e: Event): void => e.preventDefault();
  /** Pointer lost (alt-tab, touch cancel): drop nothing, put the piece back, stop looking. */
  private onCancel = (): void => {
    this.lookDrag = false; this.pressed = null; this.dragHex = null; this.dragPos = null; this.board.hoverSpace(null);
    if (this.dragging) { this.dragging = false; this.board.snapPiece(this.mySeat); }
    this.mouseDirty = true;
  };
  private onLeave = (): void => { if (!this.dragging) { this.mouseIn = false; this.mouseDirty = true; } };

  private wait(s: number): Promise<void> {
    const ms = (this.reduced ? 0.6 : 1) * s * 1000;
    return new Promise((r) => setTimeout(r, ms));
  }
}
