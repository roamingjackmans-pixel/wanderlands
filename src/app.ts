// The app: owns the flow (title → avatar → menu → lobby → game → game over), the profile, saves, the online room
// and voice, and turns GameState into the HUD and cards. Rules run here in solo and as host (engine apply()); a
// guest only sends intents and draws what the host sends.
import type { Action, AvatarLook, Emote, GameMode, GameState, Hex } from './core/types';
import { botAction } from './core/bot';
import { apply, availableActions, enemyLevel, explorable, goalFor, influence, legalMoves, newGame, rollScore, teamInfluence } from './core/engine';
import { migrate } from './core/save';
import { DIE_FACES, SELL_LOSS, XP_PER_LEVEL } from './data/balance';
import { CAMPAIGNS, WANDERERS, contentFor, type Content } from './data';
import { Table } from './scene/table';
import { Room } from './net/room';
import { Voice } from './net/voice';
import { startSync, statusText, type CloudSync, type SyncStatus } from './net/sync';
import { sfx } from './audio/sfx';
import { btn, clear, h } from './ui/dom';
import { avatarScreen } from './ui/avatar';
import { EMOTES, renderHud, type Avail } from './ui/hud';
import { introCard, renderPending } from './ui/overlays';
import {
  accountScreen, chooseSaveModal, gameOverScreen, joinScreen, lobbyScreen, mainMenu, mobileNote, pauseMenu, settingsScreen,
  titleScreen, type LobbyPlayer, type OverRow,
} from './ui/menus';
import { GAME_KEY, loadProfile, migrateProfile, randomLook, saveProfile, type Profile, type Settings } from './ui/profile';
import { agendaPointsNow } from './ui/words';

type Kind = 'solo' | 'host' | 'guest';
type Screen = 'title' | 'avatar' | 'menu' | 'settings' | 'account' | 'join' | 'lobby' | 'game' | 'over' | 'wait';

/** Lobby state the host broadcasts (room.sendState(null, lobby)) and keeps sending alongside game states. */
export interface LobbyState {
  campaign: string;
  mode: GameMode;
  /** room seat → wanderer id */
  picks: Record<string, string>;
  /** game seat → room seat, set when the game starts */
  seatMap: number[] | null;
}

/** Guests send their wanderer pick through the intent channel with this shape (not a rules Action). */
interface PickIntent { a: 'pickWanderer'; id: string }

const params = new URLSearchParams(location.search);
const FLAGS = { debug: params.has('debug'), fast: params.has('fast'), autoplay: params.has('autoplay') };

const sameHex = (a: Hex, b: Hex): boolean => a.q === b.q && a.r === b.r;
const timeout = <T>(p: Promise<T> | void, ms: number): Promise<unknown> =>
  Promise.race([Promise.resolve(p).catch((e) => console.warn(e)), new Promise((r) => setTimeout(r, ms))]);

/** Call an optional method other modules may add (zoom, look settings, voice volume) without failing if absent. */
function opt(obj: unknown, name: string, ...args: unknown[]): unknown {
  const f = obj && (obj as Record<string, unknown>)[name];
  return typeof f === 'function' ? (f as (...a: unknown[]) => unknown).apply(obj, args) : undefined;
}

function stubTable(): Table {
  const noop = (): Promise<void> => Promise.resolve();
  return new Proxy({} as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : k === 'myHead' ? () => ({ yaw: 0, pitch: 0 }) : noop),
  }) as unknown as Table;
}

export class App {
  readonly table: Table;
  profile: Profile;
  readonly sync: CloudSync<Profile>;
  private readonly ui: HTMLElement;
  private readonly L: { screen: HTMLElement; hud: HTMLElement; overlay: HTMLElement; modal: HTMLElement; toast: HTMLElement; debug: HTMLElement };
  screen: Screen = 'title';
  kind: Kind | null = null;
  room: Room | null = null;
  voice: Voice | null = null;
  mic: 'off' | 'live' | 'muted' = 'off';
  lobby: LobbyState | null = null;
  /** the newest state (authoritative in solo/host) */
  state: GameState | null = null;
  /** the state on screen (after its animations played) */
  shown: GameState | null = null;
  content: Content | null = null;
  mySeat = 0;
  private queue: Promise<void> = Promise.resolve();
  private animating = 0;
  private selected = new Set<number>();
  private emoteOpen = false;
  private paused = false;
  private introOpen = false;
  private overDone = false;
  private lastRollKey = '';
  private syncStatus: SyncStatus = 'signed-out';
  private lastHead = { yaw: 0, pitch: 0 };
  private ticker = 0;
  private pttDown = false;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.ui = ui;
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.profile = loadProfile(reduced);
    let table: Table;
    try {
      table = new Table(canvas);
    } catch (e) {
      console.error('3D table failed to start', e);
      table = stubTable();
    }
    this.table = table;
    clear(ui);
    this.L = {
      screen: h('div', { class: 'layer screen-layer' }),
      hud: h('div', { class: 'layer hud-layer' }),
      overlay: h('div', { class: 'layer overlay-layer' }),
      modal: h('div', { class: 'layer modal-layer' }),
      toast: h('div', { class: 'layer toast-layer', 'aria-live': 'polite' }),
      debug: h('div', { class: 'layer debug-layer' }),
    };
    ui.append(this.L.screen, this.L.hud, this.L.overlay, this.L.modal, this.L.toast, this.L.debug);

    this.sync = startSync<Profile>(() => this.profile, (p, why) => {
      this.profile = migrateProfile(p, this.profile.settings.reducedMotion);
      saveProfile(this.profile);
      this.applySettings();
      this.toast(`Loaded ${why}.`);
      if (this.screen === 'menu') this.showMenu();
    }, {
      progress: (p) => p.totals.runs,
      migrate: (raw) => migrateProfile(raw, this.profile.settings.reducedMotion),
      choose: (local, cloud) => new Promise<'local' | 'cloud'>((res) => {
        const m = chooseSaveModal(local, cloud, (k) => { m.remove(); res(k); });
        this.L.modal.append(m);
      }),
      onStatus: (st) => {
        this.syncStatus = st;
        const line = this.ui.querySelector('.sync-line');
        if (line) line.textContent = statusText(st);
      },
    });

    this.wireTable();
    this.wireKeys();
    if (import.meta.env.DEV) (window as unknown as { __wl: unknown }).__wl = { app: this, table: this.table, state: () => this.state };
  }

  start(): void {
    this.applySettings();
    if (FLAGS.autoplay) return this.autoplayStart();
    this.showTitle();
    const small = innerWidth < 900;
    const touchOnly = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    if (small || touchOnly) {
      const m = mobileNote(() => m.remove());
      this.L.modal.append(m);
    }
    if (FLAGS.debug) this.renderDebug();
  }

  // ------------------------------------------------------------------------------------------------------------
  // Basics

  private mount(screen: Screen, el: HTMLElement | null): void {
    this.screen = screen;
    clear(this.L.screen);
    if (el) {
      this.L.screen.append(el);
      requestAnimationFrame(() => (el.querySelector<HTMLElement>('.primary, button, input') as HTMLElement | null)?.focus({ preventScroll: true }));
    }
    this.L.debug.style.display = screen === 'game' ? '' : 'none';
    if (screen !== 'game') {
      clear(this.L.hud);
      clear(this.L.overlay);
    }
  }

  toast(text: string, kind: 'info' | 'error' = 'info'): void {
    const t = h('div', { class: `toast ${kind}` }, text);
    this.L.toast.append(t);
    setTimeout(() => t.remove(), 3800);
  }

  private saveProfileNow(): void {
    this.profile.updated = Date.now();
    saveProfile(this.profile);
    this.sync.markDirty();
  }

  private applySettings(): void {
    const s = this.profile.settings;
    sfx.setVolumes(s.master, s.music);
    this.table.setQuality(s.quality);
    opt(this.table, 'setLookSettings', { sensitivity: s.lookSensitivity, invertPitch: s.invertPitch });
    opt(this.table, 'setReducedMotion', s.reducedMotion);
    opt(this.voice, 'setVolume', s.voice * s.master);
    document.documentElement.dataset.text = s.textSize;
    document.documentElement.classList.toggle('reduced-motion', s.reducedMotion);
  }

  private changeSettings(p: Partial<Settings>): void {
    this.profile.settings = { ...this.profile.settings, ...p };
    this.applySettings();
    this.saveProfileNow();
    if (p.pushToTalk !== undefined && this.voice && this.mic === 'live') this.voice.setMuted(!!p.pushToTalk);
  }

  // ------------------------------------------------------------------------------------------------------------
  // Menus

  showTitle(): void {
    this.table.setMode('menu');
    this.mount('title', titleScreen(() => {
      sfx.unlock();
      sfx.play('click');
      if (!this.profile.created) this.showAvatar(true);
      else this.showMenu();
    }, typeof __GAME_VERSION__ === 'string' ? `v${__GAME_VERSION__}` : ''));
  }

  showAvatar(first: boolean): void {
    this.table.setMode('mirror');
    this.mount('avatar', avatarScreen(this.profile.look, (l) => this.table.previewLook(l), (l) => {
      this.profile.look = l;
      this.profile.created = true;
      this.saveProfileNow();
      this.room?.sendPresence({ look: l });
      this.showMenu();
    }, first ? null : () => this.showMenu()));
  }

  savedGame(): GameState | null {
    try {
      const raw = localStorage.getItem(GAME_KEY);
      if (!raw) return null;
      const g = migrate(JSON.parse(raw));
      return g && g.pending.kind !== 'gameOver' ? g : null;
    } catch {
      return null;
    }
  }

  showMenu(): void {
    this.table.setMode('menu');
    this.table.setGame(null, null);
    this.mount('menu', mainMenu({
      name: this.profile.look.name,
      canContinue: !!this.savedGame(),
      syncText: statusText(this.syncStatus),
      totals: this.profile.totals,
      onSolo: () => this.startSoloLobby(),
      onHost: () => void this.hostOnline(),
      onJoin: () => this.showJoin(),
      onContinue: () => this.continueSolo(),
      onAvatar: () => this.showAvatar(false),
      onSettings: () => this.showSettings(() => this.showMenu()),
      onAccount: () => this.showAccount(),
    }));
  }

  showSettings(back: () => void): void {
    this.mount('settings', settingsScreen(this.profile.settings, (p) => this.changeSettings(p), back));
  }

  showAccount(): void {
    const u = this.sync.signedIn ? this.sync.user : null;
    this.mount('account', accountScreen({
      user: u,
      status: statusText(this.syncStatus),
      onSubmit: (email, password, create, name) => this.sync.signIn(email, password, create, name || this.profile.look.name),
      onSignOut: () => this.sync.signOut(),
      onBack: () => this.showMenu(),
    }));
  }

  showJoin(error = ''): void {
    if (this.needSignIn()) return;
    this.mount('join', joinScreen((code) => void this.joinOnline(code), () => this.showMenu(), error));
  }

  // ------------------------------------------------------------------------------------------------------------
  // Lobby

  private myRoomSeat(): number {
    return this.room ? this.room.mySeat : 0;
  }

  startSoloLobby(): void {
    this.kind = 'solo';
    this.room = null;
    this.lobby = { campaign: CAMPAIGNS[0]?.id ?? '', mode: 'solo', picks: {}, seatMap: null };
    this.renderLobby();
  }

  private needSignIn(): boolean {
    if (this.sync.signedIn) return false;
    this.toast('Sign in (free) to play online. Solo play never needs an account.');
    this.showAccount();
    return true;
  }

  async hostOnline(): Promise<void> {
    if (this.needSignIn()) return;
    this.mount('wait', h('div', { class: 'screen' }, h('div', { class: 'panel wood' }, h('h2', { class: 'display' }, 'Setting the table…'))));
    try {
      this.room = await Room.host(this.profile.look.name, this.profile.look);
    } catch (e) {
      const msg = (e as Error).message || 'no connection';
      this.toast(`Couldn’t open an online table: ${msg}`, 'error');
      if (/sign in/i.test(msg)) this.showAccount();
      else this.showMenu();
      return;
    }
    this.kind = 'host';
    this.lobby = { campaign: CAMPAIGNS[0]?.id ?? '', mode: 'rivals', picks: {}, seatMap: null };
    this.wireRoom();
    this.renderLobby();
    this.broadcast();
  }

  async joinOnline(code: string): Promise<void> {
    this.mount('wait', h('div', { class: 'screen' }, h('div', { class: 'panel wood' }, h('h2', { class: 'display' }, `Finding table ${code}…`))));
    try {
      this.room = await Room.join(code, this.profile.look.name, this.profile.look);
    } catch (e) {
      const msg = (e as Error).message || 'no table with that code';
      if (/sign in/i.test(msg)) {
        this.toast(msg, 'error');
        this.showAccount();
      } else this.showJoin(`Couldn’t join ${code}: ${msg}`);
      return;
    }
    this.kind = 'guest';
    this.lobby = null;
    this.wireRoom();
    this.mount('wait', h('div', { class: 'screen' }, h('div', { class: 'panel wood' }, h('h2', { class: 'display' }, 'Joined. Waiting for the host…'),
      btn('Leave', () => this.leaveGame()))));
  }

  private lobbyPlayers(): LobbyPlayer[] {
    const picks = this.lobby?.picks ?? {};
    if (!this.room) return [{ seat: 0, name: this.profile.look.name, look: this.profile.look, pick: picks['0'] ?? null, connected: true, me: true }];
    return this.room.members().map((m) => ({ ...m, pick: picks[String(m.seat)] ?? null, me: m.seat === this.room!.mySeat }));
  }

  renderLobby(): void {
    const lb = this.lobby;
    if (!lb) return;
    this.table.setMode('table');
    const players = this.lobbyPlayers();
    const seats: (AvatarLook | null)[] = [null, null, null, null];
    for (const p of players) if (p.seat < 4 && p.connected) seats[p.seat] = p.look;
    this.table.setSeats(seats, this.myRoomSeat());
    let content: Content | null = null;
    try {
      content = contentFor(lb.campaign);
    } catch {
      content = null;
    }
    const live = players.filter((p) => p.connected);
    const unpicked = live.filter((p) => !p.pick);
    const isHost = this.kind !== 'guest';
    const hint = unpicked.length ? `Waiting for ${unpicked.map((p) => (p.me ? 'you' : p.name)).join(', ')} to choose a wanderer` : isHost ? (this.kind === 'solo' && this.savedGame() ? 'Starting replaces your saved solo game.' : 'Ready when you are.') : 'Waiting for the host to start';
    this.mount('lobby', lobbyScreen({
      online: this.kind !== 'solo',
      isHost,
      code: this.room?.code ?? null,
      campaigns: CAMPAIGNS,
      campaign: lb.campaign,
      mode: lb.mode,
      wanderers: WANDERERS,
      content,
      players,
      canStart: isHost && live.length > 0 && unpicked.length === 0,
      startHint: hint,
      onCampaign: (id) => { lb.campaign = id; this.broadcast(); this.renderLobby(); },
      onMode: (m) => { lb.mode = m; this.broadcast(); this.renderLobby(); },
      onPick: (id) => this.pick(this.myRoomSeat(), id),
      onStart: () => this.startGame(),
      onLeave: () => this.leaveGame(),
    }));
  }

  private pick(roomSeat: number, id: string): void {
    const lb = this.lobby;
    if (!lb || !WANDERERS.some((w) => w.id === id)) return;
    if (this.kind === 'guest') {
      this.room?.sendIntent({ a: 'pickWanderer', id } satisfies PickIntent as unknown as Action);
      lb.picks[String(roomSeat)] = id; // optimistic; the host's next lobby wins
      this.renderLobby();
      return;
    }
    const takenBy = Object.entries(lb.picks).find(([s, w]) => w === id && s !== String(roomSeat));
    const connected = new Set(this.lobbyPlayers().filter((p) => p.connected).map((p) => String(p.seat)));
    if (takenBy && connected.has(takenBy[0])) return;
    lb.picks[String(roomSeat)] = id;
    sfx.play('card');
    this.broadcast();
    this.renderLobby();
  }

  private broadcast(): void {
    if (this.kind !== 'host' || !this.room) return;
    this.room.sendState(this.state as GameState, this.lobby);
  }

  startGame(): void {
    const lb = this.lobby;
    if (!lb || this.kind === 'guest') return;
    const members = this.lobbyPlayers().filter((p) => p.connected && p.pick).sort((a, b) => a.seat - b.seat).slice(0, 4);
    if (!members.length) return;
    lb.seatMap = members.map((m) => m.seat);
    const mode: GameMode = this.kind === 'solo' || members.length === 1 ? 'solo' : lb.mode;
    let g: GameState;
    try {
      g = newGame({
        seed: (Math.random() * 2 ** 31) >>> 0,
        campaign: lb.campaign,
        mode,
        players: members.map((m) => ({ name: m.name, wanderer: m.pick! })),
      });
    } catch (e) {
      this.toast(`Couldn’t set up the game: ${(e as Error).message}`, 'error');
      return;
    }
    this.mySeat = lb.seatMap.indexOf(this.myRoomSeat());
    this.enterGame(g, true);
  }

  continueSolo(): void {
    const g = this.savedGame();
    if (!g) return this.showMenu();
    this.kind = 'solo';
    this.room = null;
    this.mySeat = 0;
    this.lobby = { campaign: g.campaign, mode: g.mode, picks: {}, seatMap: g.players.map((_, i) => i) };
    this.enterGame(g, false);
  }

  // ------------------------------------------------------------------------------------------------------------
  // Game

  private tableSeatOfRoomSeat(roomSeat: number): number {
    const map = this.lobby?.seatMap;
    if (this.screen === 'game' && map) return map.indexOf(roomSeat);
    return roomSeat;
  }

  private seatLooks(g: GameState): (AvatarLook | null)[] {
    if (this.autoLooks) return this.autoLooks;
    const seats: (AvatarLook | null)[] = [null, null, null, null];
    if (this.kind === 'solo' || !this.room) {
      seats[this.mySeat] = this.profile.look;
      return seats;
    }
    const members = this.room.members();
    g.players.forEach((_, gs) => {
      const rs = this.lobby?.seatMap?.[gs];
      const m = members.find((x) => x.seat === rs);
      if (gs < 4) seats[gs] = m?.look ?? null;
    });
    return seats;
  }

  enterGame(g: GameState, fresh: boolean): void {
    try {
      this.content = contentFor(g.campaign);
    } catch (e) {
      this.toast(`This game’s campaign is missing: ${(e as Error).message}`, 'error');
      return this.showMenu();
    }
    this.mount('game', null);
    this.table.setMode('table');
    this.table.setSeats(this.seatLooks(g), this.mySeat);
    this.state = null;
    this.shown = null;
    this.overDone = false;
    this.paused = false;
    this.emoteOpen = false;
    this.introOpen = fresh;
    this.lastRollKey = '';
    this.selected.clear();
    this.startTicker();
    this.commit(g);
  }

  /** a new authoritative state: save (solo), broadcast (host), then show it */
  private commit(g: GameState): void {
    this.state = g;
    if (this.kind === 'solo' && !FLAGS.autoplay) {
      try {
        if (g.pending.kind === 'gameOver') localStorage.removeItem(GAME_KEY);
        else localStorage.setItem(GAME_KEY, JSON.stringify(g));
      } catch {
        /* storage full or blocked */
      }
    }
    if (this.kind === 'host') this.broadcast();
    this.present(g);
  }

  private present(g: GameState): void {
    this.queue = this.queue.then(async () => {
      if (this.screen !== 'game' && this.screen !== 'over') return;
      this.animating++;
      this.renderGame();
      try {
        this.table.setGame(g, this.content);
        await this.animate(g);
      } catch (e) {
        console.warn(e);
      }
      this.animating--;
      const prev = this.shown;
      this.shown = g;
      const p = g.pending;
      const pp = prev?.pending;
      if (p.kind !== 'roll' || pp?.kind !== 'roll' || pp.dice.join() !== p.dice.join()) this.selected.clear();
      if (g.turn === this.mySeat && prev && prev.turn !== this.mySeat && p.kind !== 'gameOver') {
        sfx.play('turn');
        this.toast('Your turn');
      }
      if (prev && g.players[this.mySeat] && prev.players[this.mySeat] && g.players[this.mySeat]!.glimmer > prev.players[this.mySeat]!.glimmer) sfx.play('coin');
      if (p.kind === 'encounter' && pp?.kind !== 'encounter') sfx.play('card');
      this.afterShown(g);
    });
  }

  private async animate(g: GameState): Promise<void> {
    if (FLAGS.fast) return;
    const events = g.events ?? [];
    let run: typeof events = [];
    let sawDice = false;
    const flush = async (): Promise<void> => {
      if (run.length) await timeout(this.table.playEvents(run), 8000);
      run = [];
    };
    for (const e of events) {
      if (e.e === 'dice') {
        await flush();
        sawDice = true;
        await timeout(this.table.rollDice(e.dice, e.seat, e.rerolled), 6000);
      } else run.push(e);
    }
    await flush();
    const p = g.pending;
    if (p.kind === 'roll') {
      const key = `${p.player}:${p.dice.join()}:${p.rerolls}`;
      if (!sawDice && key !== this.lastRollKey) await timeout(this.table.rollDice(p.dice, p.player), 6000);
      this.lastRollKey = key;
    }
  }

  private afterShown(g: GameState): void {
    const me = this.mySeat;
    const p = g.pending;
    const ready = g.turn === me && p.kind === 'none' && g.actionsLeft > 0;
    try {
      if (ready) this.table.setHighlights(legalMoves(g, me), explorable(g, me));
      else this.table.setHighlights([], []);
      this.table.setDragEnabled(ready);
      this.table.setDiceSelectable(p.kind === 'roll' && p.player === me && p.rerolls > 0);
    } catch (e) {
      console.warn(e);
    }
    if (p.kind === 'gameOver') {
      this.showGameOver(g);
      return;
    }
    this.renderGame();
    if (FLAGS.autoplay) setTimeout(() => this.botStep(), FLAGS.fast ? 30 : 700);
  }

  // ------------------------------------------------------------------------------------------------------------
  // ?autoplay[=players]&campaign=…&seed=…: bots play every seat (the games-page clip and quick checks). Never saves.

  private autoLooks: (AvatarLook | null)[] | null = null;

  autoplayStart(): void {
    const n = Math.min(4, Math.max(1, Number(params.get('autoplay')) || 4));
    const campaign = CAMPAIGNS.some((c) => c.id === params.get('campaign')) ? params.get('campaign')! : CAMPAIGNS[0]!.id;
    let x = Number(params.get('seed')) || 7;
    const r = (): number => ((x = (x * 16807) % 2147483647) / 2147483647);
    this.kind = 'solo';
    this.room = null;
    this.mySeat = 0;
    const mode: GameMode = n > 1 ? 'team' : 'solo';
    this.lobby = { campaign, mode, picks: {}, seatMap: [...Array(n).keys()] };
    this.autoLooks = [0, 1, 2, 3].map((i) => (i >= n ? null : i === 0 ? this.profile.look : randomLook(r)));
    const g = newGame({
      seed: x, campaign, mode,
      players: WANDERERS.slice(0, n).map((w, i) => ({ name: this.autoLooks![i]!.name || w.name, wanderer: w.id })),
    });
    this.enterGame(g, false);
  }

  private botStep(): void {
    const g = this.state;
    if (!g || this.screen !== 'game' || g.pending.kind === 'gameOver') return;
    if (this.animating > 0 || this.state !== this.shown) return void setTimeout(() => this.botStep(), 200);
    const p = g.pending;
    const seat = 'player' in p ? p.player : g.turn;
    let r = apply(g, seat, botAction(g, seat));
    if (!r.ok) r = apply(g, seat, { a: 'endTurn' });
    if (r.ok) {
      if (seat !== this.mySeat && Math.random() < 0.08) this.table.emote(seat, (['wave', 'smack', 'cheer', 'thumbs', 'laugh'] as Emote[])[Math.floor(Math.random() * 5)]!);
      this.commit(r.state);
    }
  }

  private avail(g: GameState): Avail | null {
    if (g.turn !== this.mySeat || g.pending.kind !== 'none') return null;
    try {
      return availableActions(g, this.mySeat) as Avail;
    } catch {
      return null;
    }
  }

  renderGame(): void {
    const g = this.shown;
    const c = this.content;
    if (this.screen !== 'game' || !g || !c) return;
    const me = g.players[this.mySeat];
    const busy = this.animating > 0;
    let xpNeed = 5;
    try {
      xpNeed = XP_PER_LEVEL(me?.sigils.length ?? 1);
    } catch {
      /* keep default */
    }
    const safe = <T>(f: () => T, d: T): T => {
      try {
        return f();
      } catch {
        return d;
      }
    };
    const zoom = typeof (this.table as unknown as { zoom?: unknown }).zoom === 'function' ? Number(opt(this.table, 'zoom')) || 0 : null;
    clear(this.L.hud);
    this.L.hud.append(renderHud({
      g, c, mySeat: this.mySeat, xpNeed,
      influenceOf: (s) => safe(() => influence(g, s), 0),
      goal: safe(() => goalFor(g), 0),
      teamInfluence: g.mode === 'team' ? safe(() => teamInfluence(g), 0) : null,
      avail: this.avail(g),
      enemyLevel: (k) => safe(() => enemyLevel(g, k), 1),
      online: !!this.room,
      mic: this.mic,
      ptt: this.profile.settings.pushToTalk,
      busy,
      emoteOpen: this.emoteOpen,
      zoom,
      act: (a) => this.act(a),
      emote: (e) => this.emote(e),
      toggleEmotes: () => { this.emoteOpen = !this.emoteOpen; this.renderGame(); },
      micClick: () => void this.micClick(),
      menu: () => this.openPause(),
      setZoom: (t) => { opt(this.table, 'setZoom', t); },
    }));
    clear(this.L.overlay);
    const ov = this.introOpen
      ? introCard(c, () => { this.introOpen = false; this.renderGame(); })
      : renderPending({
        g, c, mySeat: this.mySeat, faces: DIE_FACES, selected: this.selected, busy,
        score: g.pending.kind === 'roll' ? safe(() => rollScore(g, g.pending as Extract<GameState['pending'], { kind: 'roll' }>), null) : null,
        sellPrice: (id) => Math.max(0, (c.items[id]?.cost ?? 0) - SELL_LOSS),
        act: (a) => this.act(a), toggleDie: (i) => this.toggleDie(i),
      });
    if (ov) this.L.overlay.append(ov);
  }

  /** do something: apply locally (solo/host) or ask the host (guest) */
  act(a: Action): void {
    const g = this.state;
    if (!g || this.animating > 0) return;
    sfx.play('click');
    if (this.kind === 'guest') {
      this.room?.sendIntent(a);
      return;
    }
    const r = apply(g, this.mySeat, a);
    if (!r.ok) {
      sfx.play('error');
      this.toast(r.error, 'error');
      return;
    }
    if (a.a === 'reroll') this.selected.clear();
    this.commit(r.state);
  }

  private onHex(hx: Hex): void {
    const g = this.state;
    if (!g || this.animating > 0 || g.turn !== this.mySeat || g.pending.kind !== 'none') return;
    if (explorable(g, this.mySeat).some((x) => sameHex(x, hx))) this.act({ a: 'explore', hex: hx });
    else if (legalMoves(g, this.mySeat).some((x) => sameHex(x, hx))) this.act({ a: 'move', to: hx });
  }

  private toggleDie(i: number): void {
    const g = this.shown;
    const p = g?.pending;
    if (!p || p.kind !== 'roll' || p.player !== this.mySeat || p.rerolls <= 0 || i < 0 || i >= p.dice.length) return;
    if (this.selected.has(i)) this.selected.delete(i);
    else this.selected.add(i);
    opt(this.table, 'setDiceSelected', [...this.selected]);
    sfx.play('click');
    this.renderGame();
  }

  emote(e: Emote): void {
    this.table.emote(this.mySeat, e);
    this.room?.sendPresence({ emote: e });
    this.emoteOpen = false;
    this.renderGame();
  }

  private showGameOver(g: GameState): void {
    if (this.overDone) return;
    this.overDone = true;
    const c = this.content!;
    const p = g.pending;
    const winners = p.kind === 'gameOver' ? p.winners : [];
    const reason = p.kind === 'gameOver' ? p.reason : '';
    this.profile.totals.runs++;
    if (winners.includes(this.mySeat)) this.profile.totals.wins++;
    this.saveProfileNow();
    this.sync.flush();
    if (this.kind === 'solo') {
      try {
        localStorage.removeItem(GAME_KEY);
      } catch {
        /* fine */
      }
    }
    sfx.play(winners.includes(this.mySeat) ? 'win' : 'card');
    this.table.setHighlights([], []);
    this.table.setDragEnabled(false);
    const rows: OverRow[] = g.players.map((pl) => ({
      seat: pl.seat,
      name: pl.name,
      wanderer: c.wanderers[pl.wanderer]?.name ?? pl.wanderer,
      influence: (() => { try { return influence(g, pl.seat); } catch { return 0; } })(),
      agendas: pl.agendas.map((id) => {
        const a = c.agendas[id];
        return { title: a?.title ?? id, text: a?.text ?? '', now: a ? agendaPointsNow(a, pl, g) : 0 };
      }),
      revealed: pl.revealed,
    }));
    clear(this.L.hud);
    clear(this.L.overlay);
    this.mount('over', gameOverScreen(g, c, rows, winners, reason, this.mySeat, () => this.leaveGame()));
  }

  leaveGame(): void {
    clearInterval(this.ticker);
    this.voice?.stop();
    this.voice = null;
    this.mic = 'off';
    this.room?.leave();
    this.room = null;
    this.kind = null;
    this.state = null;
    this.shown = null;
    this.lobby = null;
    this.paused = false;
    clear(this.L.modal);
    this.table.setGame(null, null);
    this.table.setSeats([this.profile.look, null, null, null], 0);
    this.showMenu();
  }

  // ------------------------------------------------------------------------------------------------------------
  // Pause, keys, table input

  openPause(): void {
    if (this.paused) return;
    this.paused = true;
    const close = (): void => {
      this.paused = false;
      m.remove();
    };
    const m = pauseMenu({
      online: !!this.room,
      onResume: close,
      onSettings: () => {
        close();
        const back = h('div', { class: 'modal-back' });
        back.append(settingsScreen(this.profile.settings, (p) => this.changeSettings(p), () => back.remove()));
        this.L.modal.append(back);
      },
      onLeave: () => { close(); this.leaveGame(); },
    });
    this.L.modal.append(m);
    requestAnimationFrame(() => m.querySelector<HTMLElement>('.primary')?.focus());
  }

  private wireKeys(): void {
    // capture phase: runs before the table's own Esc handling, so Esc closes zoom first, then the pause menu
    addEventListener('keydown', (e) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (this.screen !== 'game') return;
      if (e.code === 'Escape') {
        const z = Number(opt(this.table, 'zoom')) || 0;
        if (z > 0) {
          opt(this.table, 'setZoom', 0);
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        if (this.emoteOpen) {
          this.emoteOpen = false;
          this.renderGame();
          return;
        }
        const modal = this.L.modal.lastElementChild;
        if (modal) {
          modal.remove();
          this.paused = false;
          return;
        }
        this.openPause();
        return;
      }
      if (typing) return;
      const ptt = this.profile.settings.pushToTalk;
      if (ptt && e.code === ptt && this.voice && this.mic === 'live' && !this.pttDown) {
        this.pttDown = true;
        this.voice.setMuted(false);
        return;
      }
      if (/^Digit[1-8]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const em = EMOTES[Number(e.code.slice(5)) - 1];
        if (em) this.emote(em.e);
      }
    }, true);
    addEventListener('keyup', (e) => {
      const ptt = this.profile.settings.pushToTalk;
      if (ptt && e.code === ptt && this.voice && this.pttDown) {
        this.pttDown = false;
        this.voice.setMuted(true);
      }
    });
  }

  private wireTable(): void {
    const t = this.table;
    t.onHexClick = (hx: Hex) => this.onHex(hx);
    t.onPieceDrop = (hx: Hex) => this.onHex(hx);
    t.onEnemyClick = (uid: number) => {
      const g = this.state;
      if (!g) return;
      const a = this.avail(g);
      if (a?.fight.includes(uid)) this.act({ a: 'fight', enemy: uid });
    };
    t.onDieClick = (i: number) => this.toggleDie(i);
  }

  /** ~8/s: send your head look, keep the zoom slider in step with wheel zoom */
  private startTicker(): void {
    clearInterval(this.ticker);
    this.ticker = setInterval(() => {
      if (this.room) {
        try {
          const hd = this.table.myHead();
          if (Math.abs(hd.yaw - this.lastHead.yaw) + Math.abs(hd.pitch - this.lastHead.pitch) > 0.004) {
            this.lastHead = hd;
            this.room.sendPresence({ head: hd });
          }
        } catch {
          /* table not ready */
        }
      }
      const zi = this.L.hud.querySelector<HTMLInputElement>('.zoom input');
      if (zi && document.activeElement !== zi) zi.value = String(Number(opt(this.table, 'zoom')) || 0);
    }, 125) as unknown as number;
  }

  // ------------------------------------------------------------------------------------------------------------
  // Online

  private wireRoom(): void {
    const room = this.room;
    if (!room) return;
    this.startTicker();
    room.onMembers = () => {
      if (this.screen === 'lobby') this.renderLobby();
      if (this.kind === 'host') this.broadcast();
      if (this.screen === 'game' && this.shown) this.table.setSeats(this.seatLooks(this.shown), this.mySeat);
    };
    room.onPresence = (seat, p) => {
      const ts = this.tableSeatOfRoomSeat(seat);
      if (ts < 0 || seat === room.mySeat) return;
      if (p.head) this.table.setHead(ts, p.head.yaw, p.head.pitch);
      if (p.emote) this.table.emote(ts, p.emote);
      if (p.look) {
        if (this.screen === 'lobby') this.renderLobby();
        else if (this.shown) this.table.setSeats(this.seatLooks(this.shown), this.mySeat);
      }
    };
    room.onHostAway = (away) => this.toast(away ? 'The host lost their connection. Waiting for them to come back…' : 'The host is back.', away ? 'error' : 'info');
    if (this.kind === 'host') {
      room.onIntent = (seat, act) => this.onIntent(seat, act);
    } else {
      room.onState = (g, lobby) => this.onRemoteState(g, lobby as LobbyState | null);
    }
  }

  private onIntent(roomSeat: number, act: Action): void {
    const intent = act as unknown as PickIntent | Action;
    if (intent.a === 'pickWanderer') {
      if (!this.state) this.pick(roomSeat, (intent as PickIntent).id);
      return;
    }
    const g = this.state;
    if (!g) return;
    const seat = this.lobby?.seatMap?.indexOf(roomSeat) ?? -1;
    if (seat < 0) return;
    const p = g.pending;
    const owner = p.kind === 'none' ? g.turn : p.kind === 'gameOver' ? -1 : p.player;
    if (seat !== owner && act.a !== 'revealAgenda') return;
    const r = apply(g, seat, act);
    if (!r.ok) return; // guests' stale clicks are simply ignored
    this.commit(r.state);
  }

  private onRemoteState(g: GameState | null, lobby: LobbyState | null): void {
    const gone = lobby as unknown as { hostLeft?: boolean; reason?: string } | null;
    if (!g && gone?.hostLeft) {
      this.toast(gone.reason || 'The host left the table.', 'error');
      this.leaveGame();
      return;
    }
    if (lobby) this.lobby = lobby;
    if (!g) {
      if (this.screen === 'game' || this.screen === 'over') {
        this.state = null;
        this.shown = null;
      }
      if (this.screen !== 'over') this.renderLobby();
      return;
    }
    if (this.screen !== 'game' && this.screen !== 'over') {
      const seat = this.lobby?.seatMap?.indexOf(this.myRoomSeat()) ?? -1;
      if (seat < 0) {
        this.toast('The game started without you.', 'error');
        this.leaveGame();
        return;
      }
      this.mySeat = seat;
      this.enterGame(g, g.round <= 1 && g.log.length < 3);
      return;
    }
    if (this.screen === 'over') return;
    this.state = g;
    this.present(g);
  }

  private async micClick(): Promise<void> {
    if (!this.room) return;
    if (!this.voice) {
      try {
        const v = new Voice(this.room);
        v.onError = (msg) => this.toast(msg, 'error');
        v.onLevel = (seat, level) => {
          const ts = this.tableSeatOfRoomSeat(seat);
          if (ts >= 0) this.table.setSpeaking(ts, level);
        };
        await v.start();
        this.voice = v;
        this.mic = 'live';
        v.setMuted(!!this.profile.settings.pushToTalk);
        opt(v, 'setVolume', this.profile.settings.voice * this.profile.settings.master);
        this.toast(this.profile.settings.pushToTalk ? 'Voice on: hold your talk key to speak.' : 'Voice on: you are live.');
      } catch (e) {
        this.toast(`Microphone unavailable: ${(e as Error).message || 'permission denied'}`, 'error');
      }
    } else if (this.mic === 'live') {
      this.mic = 'muted';
      this.voice.setMuted(true);
    } else {
      this.mic = 'live';
      this.voice.setMuted(!!this.profile.settings.pushToTalk);
    }
    this.renderGame();
  }

  // ------------------------------------------------------------------------------------------------------------
  // ?debug

  private renderDebug(): void {
    const edit = (f: (g: GameState) => void): void => {
      if (!this.state || this.kind === 'guest') return this.toast('Debug tools work in solo or as host.', 'error');
      const g = structuredClone(this.state);
      g.events = [];
      f(g);
      this.commit(g);
    };
    const me = (g: GameState) => g.players[this.mySeat]!;
    this.L.debug.append(h('div', { class: 'debug panel wood' },
      h('b', { class: 'small' }, 'Debug'),
      btn('+10 glimmer', () => edit((g) => { me(g).glimmer += 10; }), { cls: 'small' }),
      btn('+5 XP', () => edit((g) => { me(g).xp += 5; }), { cls: 'small' }),
      btn('Reveal map', () => edit((g) => { g.tiles.forEach((t) => (t.faceUp = true)); }), { cls: 'small' }),
      btn('Win', () => edit((g) => { g.pending = { kind: 'gameOver', winners: [this.mySeat], reason: 'Debug win' }; }), { cls: 'small' }),
      btn('Next round', () => {
        if (!this.state || this.kind === 'guest') return;
        let g = this.state;
        const round = g.round;
        for (let i = 0; i < 12 && g.round === round && g.pending.kind === 'none'; i++) {
          const r = apply(g, g.turn, { a: 'endTurn' });
          if (!r.ok) break;
          g = r.state;
        }
        if (g.round === round) {
          g = structuredClone(g);
          g.round++;
          g.events = [];
        }
        this.commit(g);
      }, { cls: 'small' })));
  }
}
