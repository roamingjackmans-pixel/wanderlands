// Online tables: up to 4 people around one table through Shoallhell's room relay (game id `wl`, a signed-in account
// is needed: the relay refuses sockets without a session token). The host's game runs the rules and is the only
// truth: it sends the whole GameState (or null plus lobby data while everyone is picking) to everyone; guests send
// intents (Actions) to the host. Presence (head look, emotes, avatar looks) and voice-chat signaling ride along.
//
// Relay messages used (all generic, shared with the owner's other games; no Wander Lands-only server code):
//   host:create {chars: []} -> ack {room}          room:join {code} -> ack {room, back}      host:reclaim {code}
//   room:leave                                     room:update (who is in, online or not)   host:away / host:back
//   room:closed {reason}                           guest:left {userId} (to the host)
//   guest:msg  guest -> host:      {t:'hello', name, look} | {t:'intent', act} | {t:'pres', p}
//   host:msg   host -> all guests: {t:'members', list} | {t:'state', n, g, lobby} | {t:'pres', seat, p}
//   rtc:signal {to: userId, data} -> {from: userId, data}, one member to one member:
//              {t:'welcome', userId, seat} (host -> a guest that said hello) | {t:'state', n, g, lobby} (host -> a
//              guest that came back) | {t:'sig', d} (voice offers, answers and ICE candidates, see voice.ts) |
//              {t:'reject', error} (host -> one guest: the rules refused that guest's intent)
//
// Seats are decided by the host: it sits at 0, guests take the lowest free chair and keep it (by account) for as long
// as they don't press Leave, so a guest whose connection drops, or who refreshes and joins with the same code again,
// gets the same chair back. A host whose connection drops reclaims the room on reconnect; the relay holds it for 3
// minutes. When the host leaves (or never comes back) guests get onState(null, { hostLeft: true, reason }).
import type { Socket } from 'socket.io-client';
import type { Action, AvatarLook, Emote, GameState } from '../core/types';
import { getToken, serverBase } from './api';

export interface Member {
  seat: number;
  name: string;
  look: AvatarLook;
  connected: boolean;
  /** account id (used to route voice signaling); stable across reconnects */
  userId: string;
  isHost: boolean;
}

export interface Presence {
  head?: { yaw: number; pitch: number };
  emote?: Emote;
  look?: AvatarLook;
  /** a pinged space (s < 0: the whole tile) */
  ping?: { q: number; r: number; s: number };
}

/** lobby data sent with a null state when the host has left or the room closed */
export interface RoomGone {
  hostLeft: true;
  reason: string;
}

export interface RoomOptions {
  /** server origin; default: config.json's server (or this site) */
  server?: string;
  /** session token; default: the signed-in account's */
  token?: string;
  /** testing: delay every message in and out by min..max ms (order kept, like a slow connection) */
  lag?: [number, number];
  /** how long join waits for the host to give a seat (default 10 s) */
  joinTimeoutMs?: number;
}

interface RoomView {
  code: string;
  game: string;
  host: string;
  hostOnline: boolean;
  players: { userId: string; name: string; online: boolean }[];
}

type HostMsg =
  | { t: 'members'; list: Member[] }
  | { t: 'state'; n: number; g: GameState | null; lobby: unknown }
  | { t: 'pres'; seat: number; p: Presence };
type GuestMsg = { t: 'hello'; name: string; look: AvatarLook } | { t: 'intent'; act: Action } | { t: 'pres'; p: Presence };
type Signal =
  | { t: 'welcome'; userId: string; seat: number }
  | { t: 'state'; n: number; g: GameState | null; lobby: unknown }
  | { t: 'sig'; d: unknown }
  | { t: 'reject'; error: string };

const HEAD_MS = 125; // head look at most ~8 times a second
const MAX_SEATS = 4;

function cleanName(n: unknown, fallback: string): string {
  const s = String(n ?? '').trim().slice(0, 24);
  return s || fallback;
}

export class Room {
  code = '';
  mySeat = -1;
  isHost = false;
  /** my account id */
  myId = '';

  onIntent?: (seat: number, act: Action) => void;
  onState?: (g: GameState | null, lobby: unknown) => void;
  onPresence?: (seat: number, p: Presence) => void;
  onMembers?: () => void;
  /** the host's connection dropped (it has a few minutes to come back) / came back */
  onHostAway?: (away: boolean) => void;
  /** guest: the host's rules refused your last intent (why, in plain words) */
  onReject?: (error: string) => void;

  private socket: Socket;
  private opts: RoomOptions;
  private list: Member[] = [];
  private myName: string;
  private myLook: AvatarLook;
  private left = false;
  private lagUntil = 0;
  private lagQueue: { at: number; fn: () => void }[] = [];
  // host side
  private seats = new Map<string, number>(); // userId -> seat
  private info = new Map<string, { name: string; look: AvatarLook | null }>();
  private view: RoomView | null = null;
  private last: { n: number; g: GameState | null; lobby: unknown } | null = null;
  private stateN = 0;
  // guest side
  private lastN = -1;
  private welcomed: (() => void) | null = null;
  // presence throttle
  private headAt = 0;
  private headTimer: ReturnType<typeof setTimeout> | undefined;
  private pendingHead: { yaw: number; pitch: number } | null = null;
  private memberWatchers = new Set<() => void>();
  private signalWatchers = new Set<(seat: number, d: unknown) => void>();

  private constructor(socket: Socket, name: string, look: AvatarLook, opts: RoomOptions) {
    this.socket = socket;
    this.myName = name;
    this.myLook = look;
    this.opts = opts;
  }

  // ------------------------------------------------------------------ opening

  private static async connect(opts: RoomOptions): Promise<Socket> {
    const token = opts.token ?? getToken();
    if (!token) throw new Error('Sign in to play online.');
    const base = opts.server ?? (await serverBase());
    const origin = base || (typeof location !== 'undefined' ? location.origin : '');
    const { io } = await import('socket.io-client');
    const socket = io(origin, { path: '/games/shoallhell/socket.io', auth: { token, game: 'wl' }, transports: ['websocket', 'polling'], reconnection: true });
    await new Promise<void>((res, rej) => {
      const fail = (e: Error): void => {
        socket.off('connect', ok);
        socket.disconnect();
        rej(new Error(e?.message === 'Please sign in.' ? 'Sign in to play online.' : e?.message || 'Could not reach the server.'));
      };
      const ok = (): void => {
        socket.off('connect_error', fail);
        res();
      };
      socket.once('connect', ok);
      socket.once('connect_error', fail);
    });
    return socket;
  }

  /** open a new table; you sit at seat 0. The code to share is `room.code`. */
  static async host(name: string, look: AvatarLook, opts: RoomOptions = {}): Promise<Room> {
    const socket = await Room.connect(opts);
    const room = new Room(socket, name, look, opts);
    room.isHost = true;
    room.mySeat = 0;
    try {
      const r = await room.ack<{ room: RoomView }>('host:create', { chars: [] });
      room.code = r.room.code;
      room.myId = r.room.host;
      room.seats.set(room.myId, 0);
      room.info.set(room.myId, { name, look });
      room.view = r.room;
    } catch (e) {
      socket.disconnect();
      throw e;
    }
    room.wire();
    room.rebuildMembers();
    return room;
  }

  /** sit at a friend's table with their code; resolves once the host has given you a chair */
  static async join(code: string, name: string, look: AvatarLook, opts: RoomOptions = {}): Promise<Room> {
    const socket = await Room.connect(opts);
    const room = new Room(socket, name, look, opts);
    room.code = String(code).trim();
    room.wire();
    try {
      await room.enter();
    } catch (e) {
      room.left = true;
      socket.disconnect();
      throw e;
    }
    return room;
  }

  /** join (or rejoin) as a guest and wait for the host's welcome */
  private enter(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.welcomed = null;
        reject(new Error('The host did not answer. Try again in a moment.'));
      }, this.opts.joinTimeoutMs ?? 10000);
      this.welcomed = () => {
        clearTimeout(timer);
        resolve();
      };
      this.ack<{ room: RoomView; back: boolean }>('room:join', { code: this.code, chars: [] })
        .then(() => this.emit('guest:msg', { t: 'hello', name: this.myName, look: this.myLook } satisfies GuestMsg))
        .catch((e: Error) => {
          clearTimeout(timer);
          this.welcomed = null;
          reject(e);
        });
    });
  }

  private ack<T>(ev: string, msg: unknown): Promise<T> {
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('The server did not answer.')), 10000);
      this.socket.emit(ev, msg, (r: { error?: string } & T) => {
        clearTimeout(t);
        if (r?.error) rej(new Error(r.error));
        else res(r);
      });
    });
  }

  // ------------------------------------------------------------------ lag (tests) and plumbing

  /** run fn after the simulated lag (strictly in order, like one TCP connection), or now */
  private later(fn: () => void): void {
    const lag = this.opts.lag;
    if (!lag) return fn();
    this.lagUntil = Math.max(this.lagUntil, Date.now() + lag[0] + Math.random() * (lag[1] - lag[0]));
    this.lagQueue.push({ at: this.lagUntil, fn });
    if (this.lagQueue.length === 1) this.pumpLag();
  }

  private pumpLag(): void {
    const head = this.lagQueue[0];
    if (!head) return;
    setTimeout(() => {
      while (this.lagQueue.length && this.lagQueue[0].at <= Date.now()) this.lagQueue.shift()!.fn();
      this.pumpLag();
    }, Math.max(0, head.at - Date.now()));
  }

  private emit(ev: string, msg: unknown): void {
    if (this.left) return;
    this.later(() => {
      if (!this.left) this.socket.emit(ev, msg);
    });
  }

  private on<T>(ev: string, fn: (m: T) => void): void {
    this.socket.on(ev, (m: T) => this.later(() => !this.left && fn(m)));
  }

  private wire(): void {
    // the connection dropped and came back by itself: take the room or the chair back
    this.socket.io.on('reconnect', () => {
      if (this.left) return;
      if (this.isHost) {
        this.ack<{ room: RoomView }>('host:reclaim', { code: this.code })
          .then((r) => {
            this.view = r.room;
            this.rebuildMembers();
            if (this.last) this.emit('host:msg', { t: 'state', ...this.last } satisfies HostMsg);
          })
          .catch((e: Error) => this.gone(e.message || 'The game has closed.'));
      } else {
        this.enter().catch((e: Error) => this.gone(e.message || 'The game has closed.'));
      }
    });
    this.on<{ reason: string }>('room:closed', (m) => this.gone(m?.reason || 'The host closed the game.'));
    this.on<RoomView>('room:update', (v) => {
      if (this.isHost) {
        this.view = v;
        this.rebuildMembers();
      } else {
        // guests learn who is online straight from the relay; seats and looks come from the host
        let changed = false;
        for (const m of this.list) {
          const p = v.players.find((x) => x.userId === m.userId);
          const c = m.isHost ? v.hostOnline : !!p?.online;
          if (m.connected !== c) {
            m.connected = c;
            changed = true;
          }
        }
        if (changed) this.membersChanged();
      }
    });
    this.on('host:away', () => this.onHostAway?.(true));
    this.on('host:back', () => this.onHostAway?.(false));
    this.on<HostMsg>('host:msg', (m) => this.fromHost(m));
    this.on<{ from: string; msg: GuestMsg }>('guest:msg', (m) => this.fromGuest(m.from, m.msg));
    this.on<{ userId: string }>('guest:left', (m) => {
      if (!this.isHost) return;
      this.seats.delete(m.userId);
      this.info.delete(m.userId);
    });
    this.on<{ from: string; data: Signal }>('rtc:signal', (m) => this.fromSignal(m.from, m.data));
  }

  private gone(reason: string): void {
    if (this.left) return;
    this.left = true;
    this.socket.disconnect();
    this.onState?.(null, { hostLeft: true, reason } satisfies RoomGone);
  }

  private membersChanged(): void {
    this.onMembers?.();
    for (const fn of this.memberWatchers) fn();
  }

  // ------------------------------------------------------------------ host side

  /** the host works out the chairs from who the relay says is in the room, and tells everyone */
  private rebuildMembers(): void {
    const v = this.view;
    if (!v || !this.isHost) return;
    const present = new Set(v.players.map((p) => p.userId));
    for (const id of [...this.seats.keys()]) if (!present.has(id)) this.seats.delete(id);
    const taken = new Set(this.seats.values());
    for (const p of v.players) {
      if (this.seats.has(p.userId)) continue;
      let s = 1;
      while (taken.has(s) && s < MAX_SEATS) s++;
      if (s >= MAX_SEATS) continue;
      this.seats.set(p.userId, s);
      taken.add(s);
    }
    const list: Member[] = [];
    for (const p of v.players) {
      const seat = this.seats.get(p.userId);
      if (seat === undefined) continue;
      const inf = this.info.get(p.userId);
      const isHost = p.userId === this.myId;
      list.push({
        seat,
        userId: p.userId,
        isHost,
        name: cleanName(inf?.name, p.name),
        look: (inf?.look ?? this.info.get(this.myId)?.look ?? this.myLook) as AvatarLook,
        connected: isHost ? true : p.online,
      });
    }
    list.sort((a, b) => a.seat - b.seat);
    this.list = list;
    this.emit('host:msg', { t: 'members', list } satisfies HostMsg);
    this.membersChanged();
  }

  private fromGuest(from: string, m: GuestMsg): void {
    if (!this.isHost || !m || typeof m !== 'object') return;
    const seat = this.seats.get(from);
    if (m.t === 'hello') {
      this.info.set(from, { name: cleanName(m.name, 'Wanderer'), look: m.look ?? null });
      this.rebuildMembers();
      const s = this.seats.get(from);
      if (s === undefined) return;
      this.signal(from, { t: 'welcome', userId: from, seat: s });
      // someone joining late or coming back gets the table as it is now
      if (this.last) this.signal(from, { t: 'state', ...this.last });
      return;
    }
    if (seat === undefined) return;
    if (m.t === 'intent') this.onIntent?.(seat, m.act);
    else if (m.t === 'pres') {
      if (m.p?.look) {
        const inf = this.info.get(from);
        this.info.set(from, { name: inf?.name ?? 'Wanderer', look: m.p.look });
        this.rebuildMembers();
      }
      this.onPresence?.(seat, m.p);
      this.emit('host:msg', { t: 'pres', seat, p: m.p } satisfies HostMsg);
    }
  }

  // ------------------------------------------------------------------ guest side

  private fromHost(m: HostMsg): void {
    if (this.isHost || !m || typeof m !== 'object') return;
    if (m.t === 'members') {
      this.list = m.list;
      const me = m.list.find((x) => x.userId === this.myId);
      if (me) this.mySeat = me.seat;
      this.membersChanged();
    } else if (m.t === 'state') this.takeState(m.n, m.g, m.lobby);
    else if (m.t === 'pres') {
      if (m.seat === this.mySeat) return;
      if (m.p?.look) {
        const mem = this.list.find((x) => x.seat === m.seat);
        if (mem) mem.look = m.p.look;
      }
      this.onPresence?.(m.seat, m.p);
    }
  }

  private takeState(n: number, g: GameState | null, lobby: unknown): void {
    // a stale copy (overtaken by a newer one) is never shown
    if (typeof n === 'number' && n <= this.lastN) return;
    this.lastN = n;
    this.onState?.(g, lobby);
  }

  private fromSignal(from: string, d: Signal): void {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'welcome' && !this.isHost) {
      this.myId = d.userId;
      this.mySeat = d.seat;
      // (re)joined: the host sends the table as it is now next, even if this copy already saw it
      this.lastN = -1;
      const me = this.list.find((x) => x.userId === this.myId);
      if (me) me.seat = d.seat;
      this.welcomed?.();
      this.welcomed = null;
      this.membersChanged();
    } else if (d.t === 'state' && !this.isHost) this.takeState(d.n, d.g, d.lobby);
    else if (d.t === 'reject' && !this.isHost) this.onReject?.(String(d.error ?? '').slice(0, 200));
    else if (d.t === 'sig') {
      const seat = this.list.find((x) => x.userId === from)?.seat;
      if (seat === undefined) return;
      for (const fn of this.signalWatchers) fn(seat, d.d);
    }
  }

  private signal(toUserId: string, data: Signal): void {
    this.emit('rtc:signal', { to: toUserId, data });
  }

  // ------------------------------------------------------------------ the public API

  /** everyone at the table, by seat (you included) */
  members(): Member[] {
    return this.list.map((m) => ({ ...m }));
  }

  /** guest -> host: ask the rules to do something. On the host it goes straight to onIntent. */
  sendIntent(act: Action): void {
    if (this.isHost) {
      queueMicrotask(() => this.onIntent?.(this.mySeat, act));
      return;
    }
    this.emit('guest:msg', { t: 'intent', act } satisfies GuestMsg);
  }

  /** host -> everyone: the whole game (or null with lobby data while picking campaign, mode and wanderers) */
  sendState(g: GameState | null, lobby?: unknown): void {
    if (!this.isHost) return;
    this.last = { n: ++this.stateN, g, lobby: lobby ?? null };
    this.emit('host:msg', { t: 'state', ...this.last } satisfies HostMsg);
  }

  /** your head look (throttled to ~8 a second, the latest always arrives), emotes and avatar look, to everyone */
  sendPresence(p: Presence): void {
    if (this.left) return;
    if (p.look) {
      this.myLook = p.look;
      if (this.isHost) {
        this.info.set(this.myId, { name: this.myName, look: p.look });
        this.rebuildMembers();
      }
    }
    const { head, ...rest } = p;
    if (rest.emote || rest.look || rest.ping) this.sendPres(rest);
    if (!head) return;
    // three decimals is far finer than anyone can see and keeps each message small
    this.pendingHead = { yaw: Math.round(head.yaw * 1000) / 1000, pitch: Math.round(head.pitch * 1000) / 1000 };
    const wait = HEAD_MS - (Date.now() - this.headAt);
    if (wait <= 0) this.flushHead();
    else if (!this.headTimer) this.headTimer = setTimeout(() => this.flushHead(), wait);
  }

  private flushHead(): void {
    this.headTimer = undefined;
    if (!this.pendingHead) return;
    this.headAt = Date.now();
    const head = this.pendingHead;
    this.pendingHead = null;
    this.sendPres({ head });
  }

  private sendPres(p: Presence): void {
    if (this.isHost) this.emit('host:msg', { t: 'pres', seat: this.mySeat, p } satisfies HostMsg);
    else this.emit('guest:msg', { t: 'pres', p } satisfies GuestMsg);
  }

  /** host -> one guest (by seat): the rules refused their intent. On the host's own seat it goes to onReject. */
  sendReject(seat: number, error: string): void {
    if (!this.isHost) return;
    if (seat === this.mySeat) {
      queueMicrotask(() => this.onReject?.(error));
      return;
    }
    const to = this.list.find((m) => m.seat === seat)?.userId;
    if (to) this.signal(to, { t: 'reject', error });
  }

  /** voice signaling to one member (by seat); see voice.ts */
  sendSignal(seat: number, d: unknown): void {
    const to = this.list.find((m) => m.seat === seat)?.userId;
    if (to && to !== this.myId) this.signal(to, { t: 'sig', d });
  }

  /** invite a friend to this table: they get a pop-up wherever they are and can join without the code */
  invite(userId: string): Promise<void> {
    return this.ack<unknown>('friend:invite', { userId }).then(() => undefined);
  }

  /** listen for voice signaling; returns a function that stops listening */
  watchSignals(fn: (seat: number, d: unknown) => void): () => void {
    this.signalWatchers.add(fn);
    return () => this.signalWatchers.delete(fn);
  }

  /** listen for member changes alongside onMembers (voice uses this); returns a function that stops listening */
  watchMembers(fn: () => void): () => void {
    this.memberWatchers.add(fn);
    return () => this.memberWatchers.delete(fn);
  }

  get connected(): boolean {
    return !this.left && this.socket.connected;
  }

  /** testing: drop the connection as a bad network would (it reconnects by itself and takes the seat back) */
  dropConnection(): void {
    this.socket.io.engine?.close();
  }

  /** leave the table on purpose: a guest's chair is freed; the host closes the table for everyone */
  leave(): void {
    if (this.left) return;
    this.left = true;
    clearTimeout(this.headTimer);
    this.socket.emit('room:leave');
    // let the leave reach the server before the socket closes
    setTimeout(() => this.socket.disconnect(), 50);
    this.memberWatchers.clear();
    this.signalWatchers.clear();
  }
}
