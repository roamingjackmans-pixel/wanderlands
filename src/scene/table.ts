// The 3D first-person table (see docs/CONTRACTS.md "3D table"). Owns the renderer, the room, the board, the dice,
// the avatars and the camera; turns mouse input into hex/enemy/die clicks and piece drags.
import * as THREE from 'three';
import type { AvatarLook, Emote, GameEvent, GameState, Hex, Pos } from '../core/types';
import { posKey } from '../core/spaces';
import type { Content } from '../data';
import { Avatar, HEAD_Y, disposeAvatarShared, presculpt, reach } from './avatar';
import { clayMat, plainClay, replay } from './figure';
import { buildChairMesh, disposeFurniture, flameMat } from './furniture';
import { Board, SPOT_R, TILE_TOP } from './board';
import { DIE, Dice, type DiceHit } from './dice';
import { OmenPile, omenView, type OmenView } from './omenPile';
import { buildRoom, candleCluster, mug, type Room } from './room';
import { sculpt } from './studio';
import {
  HEX, SEAT_R, TABLE_Y, clamp, hexToWorld, damp, disposeCaches, disposeMerged, lerp, mergeStatic, reducedMotion, seatAngle, seatToWorld, setViewSeat, smooth, worldToHex,
} from './util';

const DEG = Math.PI / 180;
const YAW_MAX = 100 * DEG, PITCH_MIN = -60 * DEG, PITCH_MAX = 25 * DEG;
// Seated view: the board fills the lower middle, the other players' heads and shoulders sit along the top, and your
// forearms rest on the table edge at the bottom.
const REST_PITCH = -16 * DEG;
/** While your dice are in play the seated view tips a little further down, onto the felt in front of you. */
const DICE_TILT = 6 * DEG;
/** How far a double click (or Z) zooms toward the pointer: 80% of the old 0.85 (owner's request). */
const QUICK_ZOOM = 0.68;
const EYE = { x: 0, y: 1.32, z: 0.1 }; // seat-local eye
const BOARD_LIMIT = 0.85; // zoom target stays over the board / track
const MUG = { x: 0.46, z: 0.5 };
const HEAD_IDLE = 2.5; // seconds without setHead before a seat looks around by itself

interface Seat { group: THREE.Group; chair: THREE.Group; avatar: Avatar | null; look: AvatarLook | null; mug: THREE.Group | null; /** the tankard ordered for this seat */ pour: object | null }
interface Jumper { o: THREE.Object3D; y0: number; t: number; amp: number }
/** Dice in a hand: yours (held with the mouse, or shaken for you by Space / the Throw button) or another seat's. */
interface Hand {
  seat: number; idx: number[];
  auto: boolean; t: number; dur: number;
  faces: number[] | null;               // the result (known for a fresh roll and other seats); null: a reroll you throw
  resolve: (() => void) | null;         // the awaitThrow / rollDice promise, once the dice lie still
}
export type DiceSound = DiceHit | 'pickup' | 'rattle';
/** Which arm holds the dice: the right one (seat-local -x is a seat's right). */
const HAND_S = -1;
const HOLD = { x: -0.1, y: 0.9, z: 0.6 }; // seat-local: where your hand holds the dice, low in the view
const HOLD_NPC = { x: -0.1, y: 1.04, z: 0.36 };

export class Table {
  onDieClick?: (index: number) => void;
  onHexClick?: (h: Hex) => void;
  onEnemyClick?: (uid: number) => void;
  /** You clicked a space (a spot on a face-up tile, or a piece standing on a highlighted spot). */
  onSpaceClick?: (p: Pos) => void;
  /** a quick right click (not a look-around drag) on a space or tile: ping it (s < 0: the whole tile) */
  onPing?: (p: Pos) => void;
  /** You dragged your own piece onto a highlighted space (it snaps to the nearest one). */
  onPieceDrop?: (p: Pos) => void;
  /** Extra: the hex under the mouse (null when off the board). For UI tooltips. */
  onHover?: (h: Hex | null) => void;
  /** the space (region) under the pointer on a face-up tile, or null */
  onSpaceHover?: (p: Pos | null) => void;
  /** The pointer moved onto an enemy token (its uid) or off it (null). For the enemy detail card. */
  onEnemyHover?: (uid: number | null) => void;
  /** You let go of dice picked up for a reroll: send the reroll; rollDice with the new faces lands them. */
  onThrow?: (dice: number[]) => void;
  /** Dice sounds: picked up, a rattle tick while shaken (strength = shake 0..1), and contacts when thrown. */
  onDiceSound?: (kind: DiceSound, strength: number) => void;
  /** Your hand picked dice up (true) or let them go (false): the app fades its cards so you can see your hand. */
  onHold?: (held: boolean) => void;
  /** Setting: your rolls wait for you to pick up, shake and throw the dice (off: they roll on their own). */
  handThrow = true;
  private hoverEnemy: number | null = null;
  private setEnemyHover(uid: number | null): void { if (uid !== this.hoverEnemy) { this.hoverEnemy = uid; this.onEnemyHover?.(uid); } }
  /** Extra: the pointer moved onto the omen pile / discard spot (the last omen drawn, and cards left) or off it (null). */
  onOmenHover?: (o: { last: OmenView | null; left: number } | null) => void;
  /** a left click on the agenda (omen) pile */
  onOmenClick?: () => void;
  private hoverOmen = false;
  private setOmenHover(on: boolean): void { if (on !== this.hoverOmen) { this.hoverOmen = on; this.onOmenHover?.(on ? { last: this.omens.last, left: this.omens.cards } : null); } }

  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.02, 30);
  private room: Room;
  readonly board = new Board();
  readonly dice = new Dice();
  /** The omen pile and discard spot in front of your seat, and the card that flies off it at the end of a round. */
  readonly omens = new OmenPile();
  private omenKey = '';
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
  /** where and when the right button went down: a short, still press is a ping, not a look-around */
  private rDown = { x: 0, y: 0, t: 0 };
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
    this.scene.add(this.room.group, this.board.group, this.dice.group, this.omens.group, this.omens.card);
    this.omens.reduced = this.reduced;
    this.omens.place(0);
    this.board.reduced = this.reduced;

    setViewSeat(0);
    for (let s = 0; s < 4; s++) {
      const group = new THREE.Group();
      const chair = this.buildChair(); group.add(chair);
      this.scene.add(group);
      this.seats.push({ group, chair, avatar: null, look: null, mug: null, pour: null });
    }
    this.placeSeats();
    this.placeCandles();
    this.dice.placeRest(0);
    this.dice.blocked = (x, z, out) => {
      const h = worldToHex(x, z);
      if (!this.board.hexExists(h)) return false;
      hexToWorld(h, out);
      // the hex's own shape: inside its inradius for sure, else test against the pointy-top outline
      return Math.hypot(x - out.x, z - out.z) < HEX * 0.98;
    };
    this.dice.colorOf = (seat) => this.seats[seat]?.look?.diceColor;
    this.dice.onHit = (k, str) => {
      this.onDiceSound?.(k, str);
      if (k === 'felt' && str > 1.3 && this.dice.seat === this.mySeat && !this.reduced) this.shake = Math.max(this.shake, 0.06);
    };
    for (const m of this.dice.meshes) this.jumpers.push({ o: m, y0: m.position.y, t: 1, amp: 0 }); // flagged dice: handled by Dice.jump

    this.setQuality('high');
    this.resize();
    this.bakeLight();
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
          st.avatar = new Avatar(useLook, s, s === mySeat && this.mode !== 'mirror');
          st.avatar.onSmack = () => this.smackImpact(s);
          st.group.add(st.avatar.root);
        } else if (JSON.stringify(st.avatar.wants) !== JSON.stringify(useLook)) st.avatar.setLook(useLook);
        st.avatar.setFirstPerson(s === mySeat && this.mode !== 'mirror');
        st.avatar.amp = this.reduced ? 0.6 : 1;
        if (!st.pour) this.pour(st, [0x6a4a2a, 0x8a8070, 0x5a3a2a, 0x4a5a6a][s]!);
      } else this.clearSeat(st);
      st.look = look;
    }
    this.board.looks = seats;
    this.board.mySeat = mySeat;
    if (seatChanged) { this.board.buildTrack(); this.placeCandles(); this.dice.placeRest(mySeat); this.omens.place(mySeat); }
    if (this.board.game) this.board.sync(this.board.game, this.board.content);
  }

  /** Set a tankard down for whoever sits here (turned in a worker, like the people). */
  private pour(st: Seat, color: number): void {
    const order = (st.pour = {});
    void sculpt('mug', { color }, () => st.pour === order && !this.disposed).then((baked) => {
      if (!baked || st.pour !== order || this.disposed) return;
      const m = (st.mug = replay(baked, () => mug(color)));
      mergeStatic(m);
      m.position.set(MUG.x, TABLE_Y, MUG.z); st.group.add(m);
      this.jumpers.push({ o: m, y0: TABLE_Y, t: 1, amp: 0 });
    });
  }

  private clearSeat(st: Seat): void {
    st.pour = null;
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
    this.playGen++; // a playEvents still running for an older state stops (its state is gone)
    this.board.sync(g, content);
    if (this.dropTimer) { clearTimeout(this.dropTimer); this.dropTimer = 0; }
    this.syncOmens(g, content, true);
  }

  /** The pile's height (one more while this state's omen has yet to fly off it); a new game clears the discard spot. */
  private syncOmens(g: GameState | null, content: Content | null, held: boolean): void {
    if (!g || !content) { this.omenKey = ''; this.omens.reset(); this.omens.setCount(0); return; }
    const key = `${g.campaign}|${g.seed}`;
    if (key !== this.omenKey) {
      this.omenKey = key;
      this.omens.reset();
      // joining or resuming mid-game: the discard spot shows the last omen the log names
      for (let i = g.log.length - 1; i >= 0; i--) {
        const t = g.log[i]!.text;
        if (!t.startsWith('Omen: ')) continue;
        const def = Object.values(content.agendas).find((a) => t.startsWith(`Omen: ${a.title} —`));
        if (def) this.omens.setLast(omenView({ agenda: def.id, kinds: def.omen, activates: [] }, g, content));
        break;
      }
    }
    const pending = held && this.omens.phase === 'idle' && (g.events ?? []).some((e) => e.e === 'omen');
    this.omens.setCount(g.decks.agendas.length + (pending ? 1 : 0));
  }

  /**
   * Extra: the end-of-round omen card. It lifts off your omen pile, flips toward you and hovers in front of you for
   * ~3 s; resolves then (it settles onto the discard spot by itself). instant (fast mode): it goes straight to the
   * discard spot. Every seat plays it from its own pile at the same moment (it follows the shared state).
   */
  showOmen(v: OmenView, instant = false): Promise<void> {
    return this.omens.play(v, this.camera, instant || this.mode !== 'table' || document.hidden);
  }
  /** Extra (tests): where the omen card is in its flight. */
  omenPhase(): string { return this.omens.phase; }
  /** Extra (tests): the discard spot on screen (CSS pixels), or null when nothing lies there. */
  discardScreen(): { x: number; y: number } | null {
    if (!this.omens.last) return null;
    this.omens.group.updateMatrixWorld(true);
    const d = this.omens.hoverTargets()[1]!;
    d.getWorldPosition(this.v1).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((this.v1.x + 1) / 2) * r.width, y: r.top + ((1 - this.v1.y) / 2) * r.height };
  }

  /** Bumped by setGame / settleEvents: a playEvents call from before stops at its next event. */
  private playGen = 0;

  /**
   * Animate a stretch of the shown state's events in order. The app may call this several times per state (split at
   * dice and the omen card); nothing here releases the state's holds — settleEvents does, once the whole state has
   * played — so a token whose event comes in a later stretch never jumps ahead. An enemy's consecutive steps play as
   * one route of hops.
   */
  async playEvents(events: GameEvent[]): Promise<void> {
    const gen = this.playGen;
    for (let i = 0; i < events.length; i++) {
      if (gen !== this.playGen || document.hidden) return; // hidden tab: nothing draws, settleEvents shows the end
      const ev = events[i]!;
      if (ev.e === 'enemyMove') {
        const route: Pos[] = [ev.from, ev.to];
        for (let n = events[i + 1]; n && n.e === 'enemyMove' && n.uid === ev.uid; n = events[i + 1]) { route.push(n.to); i++; }
        await this.board.moveEnemyRoute(ev.uid, route);
        continue;
      }
      switch (ev.e) {
        case 'flip': await this.board.flipTile(ev.hex); break;
        case 'move': await this.board.movePiece(ev.seat, ev.path); break;
        case 'enemyAttack': await this.board.enemyAttack(ev.uid, ev.seat, ev.ranged); break;
        case 'omen': await this.board.omen(ev.activates?.length ? ev.activates : ev.kinds ?? [], ev.acted ?? []); break;
        case 'dice': await this.rollDice(ev.dice, ev.seat, ev.rerolled); break;
        case 'damage': this.board.popNumber(ev.seat, `-${ev.n}`, ev.wild ? '#b98aff' : '#ff5a4a'); await this.wait(0.35); break;
        case 'heal': this.board.popNumber(ev.seat, `+${ev.n}`, '#7aff8a'); await this.wait(0.3); break;
        case 'enemySpawn': await this.board.spawnEnemy(ev.uid); break;
        case 'enemyDie': await this.board.killEnemy(ev.uid); break;
        case 'fightHit': await this.board.fightHit(ev.uid, ev.seat, ev.dealt, ev.need, ev.struck, ev.killed); break;
        case 'defeated': await this.board.defeated(ev.seat); break;
        case 'power': this.board.setPower(ev.side, ev.to); await this.wait(0.3); break;
        case 'levelUp': this.board.popNumber(ev.seat, 'LV↑', '#ffd060'); await this.wait(0.3); break;
        default: break;
      }
    }
  }

  /** Show the last setGame state as it is (after its events played, or skipping the rest: fast mode, a timeout). */
  settleEvents(): void { this.playGen++; this.board.settle(); this.syncOmens(this.board.game, this.board.content, false); }

  /** A roll was accepted: the dice slide back to rest in front of whoever rolled them. */
  gatherDice(): void { if (!this.hand) this.dice.gather(); }

  rollDice(faces: number[], seat: number, rerolled?: number[]): Promise<void> {
    const idx = rerolled && rerolled.length ? rerolled : [0, 1, 2];
    // your hand-thrown reroll is already tumbling: these are its faces
    if (this.dice.awaitingFaces(seat)) return this.dice.setFaces(faces, idx);
    this.dropHand();
    // your own roll with hand throws off (or nobody sits there): the dice just roll
    if ((seat === this.mySeat && !this.handThrow) || !this.seats[seat]?.avatar) return this.dice.roll(faces, seat, rerolled, this.reduced);
    // a seat's avatar shakes the dice in its fist, then throws them
    this.dice.finish();
    return new Promise((res) => this.startHand(seat, idx, faces, res, true));
  }

  // ------------------------------------------------------------------------------------------------ hand throws
  private hand: Hand | null = null;
  private readyRoll: { faces: number[]; seat: number; resolve: () => void } | null = null;
  private pressDie: { i: number; x: number; y: number; t: number } | null = null;
  private shakeE = 0;
  private handOff = new THREE.Vector3(); private grabMouse = new THREE.Vector2();
  private mh = new Float32Array(32 * 3); private mhN = 0; // recent mouse samples while holding: time, x, y (NDC)
  private armW = [0, 0, 0, 0]; // how far each seat's arm is posed for dice (blends back out after a throw)
  private follow = [0, 0, 0, 0]; // throw follow-through 1 → 0
  private hv1 = new THREE.Vector3(); private hv2 = new THREE.Vector3(); private hv3 = new THREE.Vector3();
  private hq1 = new THREE.Quaternion(); private hq2 = new THREE.Quaternion(); private hm = new THREE.Matrix4();

  /**
   * Your fresh roll by hand: the dice wait on the table in front of you until you pick them up (press and hold),
   * shake (move the mouse) and throw (let go), or autoThrow() does it for you. Resolves once they lie on `faces`.
   */
  awaitThrow(faces: number[], seat: number): Promise<void> {
    this.dropHand();
    this.dice.ready(seat);
    this.dice.speed = this.reduced ? 1.5 : 1;
    return new Promise((res) => { this.readyRoll = { faces, seat, resolve: res }; this.mouseDirty = true; });
  }
  /** Extra: dice are waiting for you to pick them up (a fresh roll). */
  get awaitingThrow(): boolean { return !!this.readyRoll; }
  /** Space / the Throw button: pick the dice up, shake them a moment and throw (a reroll takes the chosen dice). */
  autoThrow(): boolean {
    if (this.hand || this.mode !== 'table') return false;
    if (this.readyRoll) { this.grabReady(true); return true; }
    const sel = this.selectedDice();
    if (this.dice.canSelect && this.onThrow && sel.length && !this.dice.flying) { this.startHand(this.mySeat, sel, null, null, true); return true; }
    return false;
  }
  /** The reroll you threw was refused: the dice land on the faces they had. */
  cancelThrow(): void { this.dice.cancelFlight(); }
  /** Leaving the table: put any held or waiting dice down and release whoever waits on them. */
  resetThrow(): void {
    const r = this.readyRoll; this.readyRoll = null;
    this.dropHand();
    this.dice.reset();
    r?.resolve();
  }

  private dropHand(): void {
    const h = this.hand; this.hand = null; this.pressDie = null;
    if (h) { this.dice.reset(); h.resolve?.(); if (h.seat === this.mySeat) this.onHold?.(false); }
  }
  private grabReady(auto: boolean): void {
    const r = this.readyRoll;
    if (!r) return;
    this.readyRoll = null;
    this.startHand(r.seat, [0, 1, 2], r.faces, r.resolve, auto);
  }
  private startHand(seat: number, idx: number[], faces: number[] | null, resolve: (() => void) | null, auto: boolean): void {
    this.dice.hold(idx, seat);
    this.dice.speed = this.reduced ? 1.5 : 1;
    this.hand = { seat, idx, auto, t: 0, dur: (seat === this.mySeat ? 0.75 : 0.6) * (this.reduced ? 0.5 : 1), faces, resolve };
    this.handOff.set(0, 0, 0); this.grabMouse.copy(this.mouse); this.mhN = 0; this.shakeE = auto ? 0.8 : 0.2;
    this.onDiceSound?.('pickup', idx.length / 3);
    if (seat === this.mySeat) this.onHold?.(true);
    this.mouseDirty = true;
  }
  /** Let go: the dice fly with seat-local velocity vel. */
  private throwHand(vel: THREE.Vector3): void {
    const h = this.hand;
    if (!h) return;
    this.hand = null;
    if (h.seat === this.mySeat) this.onHold?.(false);
    this.follow[h.seat] = 1;
    const done = this.dice.launch(h.idx, h.seat, vel, h.faces, this.reduced);
    if (h.resolve) void done.then(h.resolve);
    if (!h.faces) this.onThrow?.(h.idx);
    this.mouseDirty = true;
  }
  /** Flick velocity from the last ~0.12 s of mouse movement → a throw (almost no movement: a gentle drop). */
  private flickVelocity(out: THREE.Vector3): THREE.Vector3 {
    const n = Math.min(this.mhN, 32);
    let vx = 0, vy = 0;
    if (n >= 2) {
      const at = (k: number): number => ((this.mhN - 1 - k) % 32) * 3;
      const l = at(0), tl = this.mh[l]!;
      let k = 1;
      while (k < n - 1 && tl - this.mh[at(k)]! < 0.12) k++;
      const f = at(k), span = Math.max(0.016, tl - this.mh[f]!);
      if (this.time - tl < 0.1) { vx = (this.mh[l + 1]! - this.mh[f + 1]!) / span; vy = (this.mh[l + 2]! - this.mh[f + 2]!) / span; }
    }
    const sp = Math.hypot(vx, vy);
    const s = clamp((sp - 0.5) / 7, 0, 1);
    let dx = sp > 0.01 ? vx / sp : 0, dz = sp > 0.01 ? Math.max(0.4, vy / sp) : 1;
    const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
    // owner: dice land between your arms and forward, out onto the board is fine. Keep the throw's sideways drift small
    // (so they stay between your forearms) and always carry them forward; a harder flick goes further and higher.
    const side = clamp(dx, -0.35, 0.35);
    return out.set(side * (0.05 + 0.18 * s), 0.14 + 0.45 * s, 0.3 + 0.55 * s); // even a gentle drop carries past your hands
  }
  private nearReady(): boolean {
    if (!this.readyRoll) return false;
    this.ray.setFromCamera(this.mouse, this.camera);
    this.hits.length = 0;
    if (this.ray.intersectObjects(this.dice.meshes, false, this.hits).length) return true;
    if (!this.ray.ray.intersectPlane(this.plane, this.v1)) return false;
    return this.dice.meshes.some((m) => Math.hypot(m.position.x - this.v1.x, m.position.z - this.v1.z) < 0.075);
  }
  /** Pose a seat's dice arm toward a seat-local point (weight w), cup the hand; returns the palm (world) in out. */
  private poseArm(seat: number, x: number, y: number, z: number, w: number, cup: number, out: THREE.Vector3 | null): void {
    const av = this.seats[seat]?.avatar;
    const a = av?.arms.find((r) => r.s === HAND_S);
    if (!av || !a) { if (out) seatToWorld(seat, x, y, z, out); return; }
    const px = a.pivot.position.x, py = a.pivot.position.y + av.root.position.y, pz = a.pivot.position.z;
    const k = a.pivot.scale.y, r = reach((y - py) / k, (z - pz) / k); // as long as their owner's arms
    const sz = Math.atan2((x - px) * a.s, Math.max(0.12, Math.hypot(y - py, z - pz)));
    a.pivot.rotation.x = lerp(a.pivot.rotation.x, r.sx, w);
    a.pivot.rotation.z = lerp(a.pivot.rotation.z, a.s * sz, w);
    a.elbow.rotation.set(lerp(a.elbow.rotation.x, r.ex, w), lerp(a.elbow.rotation.y, 0, w), lerp(a.elbow.rotation.z, 0, w)); a.index.rotation.x = lerp(a.index.rotation.x, 0, w);
    a.pivot.updateMatrixWorld(true);
    if (cup * w > 0.001) {
      // cupped: palm (hand-local -z) up, fingers (-y) forward and a little down, curled up round the dice
      const F = this.hv1.set(-a.s * 0.15, -0.35, 1).normalize(), U = this.hv2.set(0, 1, 0).addScaledVector(F, -F.y).normalize();
      const X = this.hv3.crossVectors(F, U);
      this.hm.makeBasis(X, F.negate(), U.negate());
      this.hq1.setFromRotationMatrix(this.hm).premultiply(this.hq2.setFromAxisAngle(this.hv1.set(0, 1, 0), seatAngle(seat) + Math.PI));
      a.elbow.getWorldQuaternion(this.hq2).invert();
      this.hq1.premultiply(this.hq2);
      a.hand.quaternion.slerp(this.hq1, w * cup);
      a.fingers.rotation.x = lerp(a.fingers.rotation.x, 1.25, w * cup);
      a.hand.updateMatrixWorld(true);
    }
    if (out) a.hand.localToWorld(out.set(0, -0.052, -0.03 - DIE * 0.36));
  }

  private diceFocus = false;
  private tickHand(dt: number): void {
    const focus = this.mode === 'table' && (!!this.readyRoll || this.hand?.seat === this.mySeat || this.dice.canSelect || (this.dice.flying && this.dice.seat === this.mySeat && this.handThrow));
    if (focus !== this.diceFocus) { this.diceFocus = focus; if (this.zoomT < 0.01 && !this.lookDrag) this.aim = 'rest'; }
    this.shakeE = Math.max(0, this.shakeE - dt * 2.2);
    if (this.pressDie && this.time - this.pressDie.t > 0.22) this.grabChosen();
    const h = this.hand;
    for (let s = 0; s < 4; s++) {
      if (h && h.seat === s) continue;
      // after a throw: the arm follows through forward, then eases back to rest
      if (this.follow[s]! > 0) this.follow[s] = Math.max(0, this.follow[s]! - dt / 0.35);
      if (this.armW[s]! > 0) {
        this.armW[s] = Math.max(0, this.armW[s]! - dt / 0.45);
        const f = this.follow[s]!, me = s === this.mySeat, base = me ? HOLD : HOLD_NPC;
        this.poseArm(s, base.x - 0.03, base.y + 0.03 * f, base.z + 0.16 * Math.sin((1 - f) * Math.PI * 0.5) + 0.02, smooth(this.armW[s]!), 1 - (1 - f) * 0.8, null);
        if (this.armW[s] === 0) { const a = this.seats[s]?.avatar?.arms.find((r) => r.s === HAND_S); if (a) a.hand.rotation.set(a.hand.rotation.x, 0, 0); }
      }
    }
    if (!h) return;
    h.t += dt;
    this.armW[h.seat] = Math.min(1, this.armW[h.seat]! + dt / 0.15);
    const me = h.seat === this.mySeat, base = me ? HOLD : HOLD_NPC;
    let x = base.x, y = base.y, z = base.z;
    if (h.auto) {
      // a brisk shake: side to side, a little up and down
      const k = h.t * (this.reduced ? 14 : 22);
      x += Math.sin(k) * 0.03; y += Math.abs(Math.cos(k)) * 0.025; z += Math.sin(k * 0.5) * 0.01;
      this.shakeE = 0.85;
    } else {
      // follow the mouse a little from where you grabbed
      this.handOff.set(clamp((this.mouse.x - this.grabMouse.x) * 0.16, -0.12, 0.14), clamp((this.mouse.y - this.grabMouse.y) * 0.1, -0.05, 0.09), 0);
      this.handOff.z = this.handOff.y * 0.6;
      x += this.handOff.x; y += this.handOff.y; z += this.handOff.z;
    }
    const lift = smooth(h.t / 0.15);
    this.poseArm(h.seat, x, y, z, smooth(this.armW[h.seat]!), 1, this.v4);
    if (lift < 1) {
      // the first moment: the dice jump up into the hand from where they lay
      this.dice.holdAt(this.v4, seatAngle(h.seat) + Math.PI, this.shakeE, dt, this.time);
      for (const i of h.idx) { const m = this.dice.meshes[i]!; m.position.y -= (1 - lift) * (m.position.y - TABLE_Y) * 0.6; }
    } else this.dice.holdAt(this.v4, seatAngle(h.seat) + Math.PI, this.shakeE, dt, this.time);
    if (Math.random() < this.shakeE * dt * 26) this.onDiceSound?.('rattle', this.shakeE);
    if (h.auto && h.t >= h.dur) {
      const fwd = me ? 0.38 : 0.4 + Math.random() * 0.15;
      this.throwHand(this.v2.set((Math.random() - 0.5) * 0.3, 0.4 + Math.random() * 0.1, fwd));
    }
  }
  /** Press and hold (or drag) on a die during a reroll: the chosen dice (this one too) come up into your hand. */
  private grabChosen(): void {
    const pd = this.pressDie; this.pressDie = null;
    if (!pd || this.hand || !this.dice.canSelect || !this.onThrow || this.dice.flying) return;
    if (!this.dice.isSelected(pd.i)) { this.dice.toggle(pd.i); this.onDieClick?.(pd.i); }
    const sel = this.selectedDice();
    if (!sel.length) return;
    this.pressed = null;
    this.startHand(this.mySeat, sel, null, null, false);
  }

  setDiceSelectable(on: boolean): void { this.dice.setSelectable(on); }
  /** Extra: set the glowing reroll selection (e.g. from HUD chips). Clicking dice still calls onDieClick. */
  setDiceSelected(indices: number[]): void { this.dice.setSelected(indices); }
  /** Extra: mouse-look sensitivity (0.5..2, default 1) and pitch inversion. */
  setLookSettings(o: { sensitivity: number; invertPitch: boolean }): void { this.lookSens = clamp(o.sensitivity || 1, 0.25, 3); this.invertPitch = !!o.invertPitch; }
  /** Extra: override prefers-reduced-motion. */
  setReducedMotion(on: boolean): void {
    this.reduced = on; this.board.reduced = on; this.omens.reduced = on;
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
  ping(seat: number, p: Pos): void { this.board.ping(p, seat); }
  /** The agenda pile glows while you owe a draw. */
  setAgendaReady(on: boolean): void { this.omens.setReady(on); }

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

  /** Get someone's shapes ready before they are needed: your own arms (`own`) or the whole seated person. */
  warm(look: AvatarLook, own: boolean): void { presculpt(look, own); }
  /** Resolves once the mirror shows this look: a new shape takes a second or two to sculpt, a new colour a moment. */
  async previewLook(look: AvatarLook): Promise<void> {
    this.myLook = look;
    const st = this.seats[this.mySeat]!;
    if (this.mode !== 'mirror') return;
    if (!st.avatar) this.setSeats(this.seats.map((s) => s.look), this.mySeat);
    else st.avatar.setLook(look);
    st.avatar?.setFirstPerson(false);
    await st.avatar?.fitted();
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
  /** Pixel ratio capped at 1.5 (1 on low); auto levels: 1 → ratio 1, 2 → no shadows, reflections or fabric grain, 3 → ratio 0.75. */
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
    plainClay(!candles); this.reflect(candles);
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
    this.omens.dispose();
    disposeAvatarShared(); disposeFurniture(); this.env?.dispose();
    disposeCaches();
    this.renderer.dispose();
  }

  // ===================================================================================================== building
  private buildChair(): THREE.Group { const g = new THREE.Group(); g.add(buildChairMesh()); return g; }

  /** Let every surface reflect the room it is in: one small picture of the tavern, taken from the table. */
  private env: THREE.WebGLRenderTarget | null = null;
  bakeLight(): void {
    const hide = [...this.seats.map((x) => x.group), this.board.group, this.dice.group, this.omens.group, this.omens.card], was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
    const pm = new THREE.PMREMGenerator(this.renderer); this.env?.dispose(); this.scene.environment = null;
    this.env = pm.fromScene(this.scene, 0.03, 0.05, 20, { position: new THREE.Vector3(0, 1.25, 0) }); pm.dispose();
    hide.forEach((o, i) => { o.visible = was[i]!; });
    this.reflect(this.candlesOn);
  }
  /** Reflections and carved relief, on or off. People, table and props only: the board keeps its own look, and the far walls would pay for nothing. */
  private reflect(on: boolean): void {
    const tex = on && this.env ? this.env.texture : null;
    const put = (m: THREE.MeshStandardMaterial): void => {
      const relief = (m.userData.relief ??= [m.bumpMap, m.normalMap]) as (THREE.Texture | null)[], bump = on ? relief[0]! : null, normal = on ? relief[1]! : null;
      if (m.envMap === tex && m.bumpMap === bump && m.normalMap === normal) return;
      m.envMap = tex; m.envMapIntensity = 2.6; m.bumpMap = bump; m.normalMap = normal; m.needsUpdate = true;
    };
    put(clayMat()); this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.userData.shine) put(m as THREE.MeshStandardMaterial); });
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
    if (document.hidden) { this.stop(); this.board.finishAll(); this.omens.finish(); if (this.hand?.auto) this.throwHand(this.v2.set(0, 0.3, 0.3)); this.dice.finish(); this.ftSum = this.ftN = 0; }
    else this.start();
  };

  /** Extra (tests/screenshots): advance the scene by dt seconds and render. */
  step(dt: number): void { this.tick(dt); this.renderer.render(this.scene, this.camera); }

  private frame(): void {
    const now = performance.now(); const raw = now - this.last; this.last = now;
    const dt = Math.min(0.05, raw / 1000);
    this.tick(dt);
    this.renderer.render(this.scene, this.camera);
    if (this.autoQuality && raw < 500) { // longer gaps are a window kept in the background or a hitch, not a slow picture
      this.ftSum += Math.min(raw, 250); this.ftN++; // one long hitch must not count as a slow machine
      if (this.ftSum > 3000 || (this.ftN >= 10 && this.ftSum > this.ftN * 150)) { // judge every ~3 s, sooner when it crawls
        const avg = this.ftSum / this.ftN; this.ftSum = this.ftN = 0;
        if (avg > 36 && this.autoLevel < 3) { this.autoLevel = Math.min(3, this.autoLevel + (avg > 80 ? 2 : 1)); this.applyQuality(); } // far too slow: skip a step
      }
    }
  }

  private tick(dt: number): void {
    this.time += dt;
    const t = this.time;
    flameMat().uniforms.uT!.value = this.reduced ? t * 0.25 : t;
    // flicker: slow (< 1 Hz components), subtle
    for (const f of this.room.flickers) {
      const k = 1 + (this.reduced ? 0.03 : 0.08) * (Math.sin(t * f.f1 + f.p) * 0.6 + Math.sin(t * f.f2 + f.p * 2.3) * 0.4);
      f.light.intensity = f.base * k;
      if (f.flame) f.flame.scale.y = 0.9 + (k - 1) * 2.5;
    }
    if (!this.candlesOn) this.room.fill.intensity *= 1.35;
    this.autoGaze(t);
    for (const s of this.seats) s.avatar?.update(dt, t, this.reduced);
    this.tickHand(dt);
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
    this.omens.update(dt, this.camera, t);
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
      else seatToWorld(z.other, 0, z.other === this.mySeat ? EYE.y : this.seats[z.other]?.avatar?.eyeY ?? 1.35, 0.06, v);
      // world → that seat's local frame, relative to its head
      const ang = seatAngle(s), phi = ang + Math.PI, c = Math.cos(phi), sn = Math.sin(phi);
      const dx = v.x - Math.sin(ang) * SEAT_R, dz = v.z - Math.cos(ang) * SEAT_R;
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c - 0.02, ly = v.y - a.eyeY;
      a.tYaw = clamp(Math.atan2(lx, lz), -YAW_MAX, YAW_MAX);
      a.tPitch = clamp(Math.atan2(ly, Math.hypot(lx, lz)), PITCH_MIN, PITCH_MAX);
    }
  }

  // ===================================================================================================== camera
  private seatEye(out: THREE.Vector3): THREE.Vector3 { return seatToWorld(this.mySeat, EYE.x, EYE.y + (this.seats[this.mySeat]?.avatar?.eyeShift ?? 0), EYE.z, out); }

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
      // framed on whoever sits there: tall ones from a little further off, so hats and horns stay in view
      const y = this.seats[this.mySeat]!.avatar?.sits ?? HEAD_Y;
      seatToWorld(this.mySeat, 0, y + 0.02, 1.1 + (y - HEAD_Y) * 0.8, this.v1);
      seatToWorld(this.mySeat, 0, y - 0.19, 0, this.v2);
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
      const rest = REST_PITCH - (this.diceFocus ? DICE_TILT : 0);
      this.yawT = 0; this.pitchT = rest;
      if (Math.abs(this.yaw) < 0.01 && Math.abs(this.pitch - rest) < 0.01) this.aim = null;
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
  private hit(): { kind: 'die' | 'piece' | 'enemy' | 'tile' | 'space' | 'omen' | null; obj: THREE.Object3D | null; hex: Hex | null; pos?: Pos; seat?: number; uid?: number; die?: number } {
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
    // the omen pile / discard spot in front of you (hover: the last omen in full)
    this.hits.length = 0;
    if (this.ray.intersectObjects(this.omens.hoverTargets(), false, this.hits).some((x) => x.object.visible)) return { kind: 'omen', obj: null, hex: null };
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
    if (!this.mouseIn || this.mode !== 'table') { if (this.hoverKey) { this.hoverKey = ''; this.board.setHover(null, null, null); this.board.hoverSpace(null); this.onHover?.(null); this.onSpaceHover?.(null); } this.setEnemyHover(null); this.setOmenHover(false); return; }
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
      this.board.setHover(h.kind === 'die' || h.kind === 'omen' ? null : h.hex, h.kind === 'die' || h.kind === 'omen' ? null : h.kind === 'space' ? 'tile' : h.kind, h.obj);
      this.board.hoverSpace(h.kind === 'space' ? h.pos ?? null : null);
      if ((prevHex?.q !== h.hex?.q) || (prevHex?.r !== h.hex?.r)) this.onHover?.(h.hex);
      this.onSpaceHover?.(h.kind === 'space' ? h.pos ?? null : null);
    }
    // off first, then on: the app's hover card follows whichever came last
    if (h.kind !== 'omen') this.setOmenHover(false);
    this.setEnemyHover(h.kind === 'enemy' ? h.uid ?? null : null);
    if (h.kind === 'omen') this.setOmenHover(true);
    const canDrag = h.kind === 'piece' && h.seat === this.mySeat && this.dragEnabled;
    const grabDie = this.nearReady() || (h.kind === 'die' && this.handThrow && !!this.onThrow);
    this.canvas.style.cursor = this.lookDrag || (this.hand && !this.hand.auto) ? 'grabbing' : canDrag || grabDie ? 'grab' : h.kind && h.kind !== 'tile' ? 'pointer' : h.kind === 'tile' ? 'pointer' : 'default';
  }

  private onDown = (e: PointerEvent): void => {
    this.setMouse(e); this.mouseIn = true;
    if (e.button === 2) { this.lookDrag = true; this.aim = null; this.rDown.x = e.clientX; this.rDown.y = e.clientY; this.rDown.t = this.time; this.canvas.setPointerCapture?.(e.pointerId); return; }
    if (e.button !== 0 || this.mode !== 'table') return;
    if (this.hand) return;
    if (this.nearReady()) {
      // pick up the waiting dice
      this.pressed = null;
      this.canvas.setPointerCapture?.(e.pointerId);
      this.grabReady(false);
      this.recordMouse();
      return;
    }
    const h = this.hit();
    if (h.kind === 'die' && h.die !== undefined && this.handThrow && this.onThrow) this.pressDie = { i: h.die, x: e.clientX, y: e.clientY, t: this.time };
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
    if (this.hand && !this.hand.auto) {
      this.recordMouse();
      // shaking: how fast the mouse moves (NDC per second), smoothed
      const n = this.mhN, a = ((n - 1) % 32) * 3, b = ((n - 2 + 32) % 32) * 3;
      if (n >= 2) { const dtm = Math.max(0.008, this.mh[a]! - this.mh[b]!); const sp = Math.hypot(this.mh[a + 1]! - this.mh[b + 1]!, this.mh[a + 2]! - this.mh[b + 2]!) / dtm; this.shakeE = Math.min(1, Math.max(this.shakeE, sp / 6)); }
    }
    if (this.pressDie && Math.hypot(e.clientX - this.pressDie.x, e.clientY - this.pressDie.y) > 8) this.grabChosen();
  };
  private recordMouse(): void {
    const k = (this.mhN % 32) * 3;
    this.mh[k] = this.time; this.mh[k + 1] = this.mouse.x; this.mh[k + 2] = this.mouse.y;
    this.mhN++;
  }

  private onUp = (e: PointerEvent): void => {
    if (e.button === 2) {
      this.lookDrag = false;
      if (this.mode === 'table' && this.onPing && this.time - this.rDown.t < 0.45 && Math.hypot(e.clientX - this.rDown.x, e.clientY - this.rDown.y) < 6) {
        this.setMouse(e);
        const h = this.hit();
        const at = h.kind === 'space' || h.kind === 'piece' || h.kind === 'enemy' ? h.pos : undefined;
        if (at) this.onPing({ ...at });
        else if (h.hex && (h.kind === 'tile' || this.board.hexExists(h.hex))) this.onPing({ q: h.hex.q, r: h.hex.r, s: -1 });
      }
      return;
    }
    if (e.button === 0 && this.hand && !this.hand.auto) {
      this.setMouse(e); this.recordMouse();
      this.throwHand(this.flickVelocity(this.v2));
      this.pressed = null; this.pressDie = null;
      return;
    }
    this.pressDie = null;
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
      else if (h.kind === 'omen') this.onOmenClick?.();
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
    if (this.zoomT > 0.5) { this.zoomT = 0; this.aim = 'rest'; } else this.zoomAtCursor(QUICK_ZOOM);
  };
  private onKey = (e: KeyboardEvent): void => {
    if (this.mode !== 'table') return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'z' || e.key === 'Z') { if (this.zoomT > 0.5) { this.zoomT = 0; this.aim = 'rest'; } else this.zoomAtCursor(QUICK_ZOOM); }
    else if (e.key === 'Escape' && this.zoomT > 0) { this.zoomT = 0; this.aim = 'rest'; }
  };
  private onContext = (e: Event): void => e.preventDefault();
  /** Pointer lost (alt-tab, touch cancel): drop nothing, put the piece back, stop looking. */
  private onCancel = (): void => {
    this.pressDie = null;
    if (this.hand && !this.hand.auto) this.throwHand(this.v2.set(0, 0.12, 0.1));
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
