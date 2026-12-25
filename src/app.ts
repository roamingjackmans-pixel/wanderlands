// The app: owns the flow (title → avatar → menu → lobby → game → game over), the profile, saves, the online room
// and voice, and turns GameState into the HUD and cards. Rules run here in solo and as host (engine apply()); a
// guest only sends intents and draws what the host sends.
import type { Action, AvatarLook, Emote, GameEvent, GameMode, GameState, Hex, Pos } from './core/types';
import { samePos } from './core/spaces';
import { botAction } from './core/bot';
import { buyPrice, sellPrice, moveCost, movementBudget, apply, availableActions, enemyLevel, explorable, goalFor, influence, legalMoves, newGame, rerollsLeft, rollScore, teamInfluence, encounterLevel, tradePartners } from './core/engine';
import { migrate } from './core/save';
import { DIE_FACES, INVENTORY, MOVE_SPACES, XP_PER_LEVEL } from './data/balance';
import { CAMPAIGNS, WANDERERS, contentFor, type Content } from './data';
import { Table } from './scene/table';
import { omenView, type OmenView } from './scene/omenPile';
import { Room } from './net/room';
import { Voice } from './net/voice';
import { friends, type Invite } from './net/friends';
import { friendsScreen, invitePanel, invitePopup } from './ui/friends';
import { startSync, statusText, type CloudSync, type SyncStatus } from './net/sync';
import { sfx } from './audio/sfx';
import { btn, clear, h } from './ui/dom';
import { avatarScreen } from './ui/avatar';
import { EMOTES, renderHud, type Avail, type TradeView } from './ui/hud';
import { introCard, renderPending, throwPanel } from './ui/overlays';
import { detailAtMouse, enemyDetail, omenDetail, omenLine, spaceDetail, tileDetail, withDetail } from './ui/details';
import { spaceFeatures } from './core/spaces';
import {
  accountScreen, chooseSaveModal, confirmModal, coopScreen, gameOverScreen, howToPlayScreen, loadGameScreen, lobbyScreen, mainMenu, mobileNote, pauseMenu,
  pickSlotScreen, settingsScreen, type SlotView,
  titleScreen, type LobbyPlayer, type OverRow,
} from './ui/menus';
import { GAME_KEY, loadProfile, migrateProfile, randomLook, saveProfile, type Profile, type Settings } from './ui/profile';
import { agendaPointsNow } from './ui/words';

type Kind = 'solo' | 'host' | 'guest';
type Screen = 'title' | 'avatar' | 'menu' | 'settings' | 'account' | 'join' | 'coop' | 'slots' | 'load' | 'howto' | 'friends' | 'lobby' | 'game' | 'over' | 'wait';

/** How long a dropped player's seat waits before a bot takes their turns (they get it back when they return). */
const AWAY_BOT_MS = 20_000;

/** First-game tips, one at a time (dismissable; remembered in the profile). */
const TIPS = [
  'Drag your piece onto a glowing tile to move, or just click the tile. Moving and every other action use up one of your 2 actions a turn.',
  'Click a dark tile next to you to flip it over and explore what is there.',
  'The buttons at the bottom are what you can do on this tile: encounters, quests, fights and camping. End your turn when you are done.',
  'Turn the mouse wheel (or press Z) to zoom in on the board. Esc zooms back out.',
  'Hold the right mouse button and move the mouse to look around the table.',
  'Press 1 to 8, or use the Emotes button, to wave, cheer or smack the table.',
];

/** Lobby state the host broadcasts (room.sendState(null, lobby)) and keeps sending alongside game states. */
export interface LobbyState {
  campaign: string;
  mode: GameMode;
  /** room seat → wanderer id */
  picks: Record<string, string>;
  /** game seat → room seat, set when the game starts */
  seatMap: number[] | null;
  /** game seats a bot is playing for while their player is away (online, host decides) */
  bots?: number[];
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
  mic: 'off' | 'live' | 'muted' | 'nomic' = 'off';
  lobby: LobbyState | null = null;
  /** the newest state (authoritative in solo/host) */
  state: GameState | null = null;
  /** the state on screen (after its animations played) */
  shown: GameState | null = null;
  content: Content | null = null;
  mySeat = 0;
  private queue: Promise<void> = Promise.resolve();
  private animating = 0;
  /** The state whose events are playing now (shown once they finish): its card replaces the one on screen. */
  private incoming: GameState | null = null;
  private selected = new Set<number>();
  private emoteOpen = false;
  private agendaOpen = false;
  private paused = false;
  private introOpen = false;
  private overDone = false;
  private lastRollKey = '';
  /** your fresh roll waits on the table to be thrown by hand: the throw panel's title */
  private throwPrompt: string | null = null;
  private syncStatus: SyncStatus = 'signed-out';
  private lastHead = { yaw: 0, pitch: 0 };
  private ticker = 0;
  private pttDown = false;
  /** bumps on every enter/leave so stale animation callbacks from an old game do nothing */
  private session = 0;
  // render caching: the HUD and the card are only rebuilt when what they show changed
  private hudG: GameState | null = null;
  private hudKey = '';
  private ovG: GameState | null = null;
  private ovKey = '';
  private zoomInput: HTMLInputElement | null = null;
  private tradeOpen = false;
  private tradeTarget = -1;
  private tipStep = 0;
  /** guest: an intent is on its way to the host (blocks double clicks until the host answers) */
  private awaiting = 0;
  private micBusy = false;
  // host: dropped players (room seat → timer) and the game seats bots are playing for
  private awayTimers = new Map<number, ReturnType<typeof setTimeout>>();
  private botSeats = new Set<number>();
  private botTimer: ReturnType<typeof setTimeout> | undefined;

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
        if (this.sync?.signedIn) {
          void friends.start();
          if (this.pendingJoin) { const c = this.pendingJoin; this.pendingJoin = null; void this.joinOnline(c); }
        } else friends.stop();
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
    this.migrateOldSave();
    this.startFriends();
    this.showTitle();
    // sculpt you while you read the menu: your arms for the table, or all of you for the mirror you see first
    setTimeout(() => this.table.warm(this.profile.look, this.profile.created), 400);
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
    // the same message again (several "Your turn"s in a row, a double click) just stays up longer
    const last = this.L.toast.lastElementChild as (HTMLElement & { _t?: ReturnType<typeof setTimeout> }) | null;
    if (last && last.textContent === text) {
      clearTimeout(last._t);
      last._t = setTimeout(() => last.remove(), 3800);
      return;
    }
    while (this.L.toast.childElementCount >= 3) this.L.toast.firstElementChild!.remove();
    const t = h('div', { class: `toast ${kind}` }, text) as HTMLElement & { _t?: ReturnType<typeof setTimeout> };
    this.L.toast.append(t);
    t._t = setTimeout(() => t.remove(), 3800);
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
    this.table.handThrow = this.handThrow();
    opt(this.voice, 'setVolume', s.voice * s.master);
    document.documentElement.dataset.text = s.textSize;
    document.documentElement.classList.toggle('reduced-motion', s.reducedMotion);
  }

  private changeSettings(p: Partial<Settings>): void {
    this.profile.settings = { ...this.profile.settings, ...p };
    this.applySettings();
    this.saveProfileNow();
    if (p.pushToTalk !== undefined && this.voice && this.mic === 'live') {
      this.pttDown = false;
      this.voice.setMuted(!!p.pushToTalk);
    }
    this.renderGame(true); // the mic button shows the talk key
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

  showAvatar(first: boolean, back: () => void = () => this.showMenu()): void {
    this.table.setMode('mirror');
    this.mount('avatar', avatarScreen(this.profile.look, (l) => this.table.previewLook(l), (l) => {
      this.profile.look = l;
      this.profile.created = true;
      this.saveProfileNow();
      this.room?.sendPresence({ look: l });
      if (first) this.showMenu(); else back();
    }, first ? null : back));
  }

  /** The game in the slot a new solo game would use (for the lobby's "this replaces…" note). */
  savedGame(): GameState | null {
    return this.readSlot(this.slot)?.g ?? null;
  }

  showMenu(): void {
    if (params.has('join') && this.joinFromLink()) return;
    this.table.setMode('menu');
    this.table.setGame(null, null);
    this.mount('menu', mainMenu({
      name: this.profile.look.name,
      canContinue: this.latestSlot() !== null,
      hasSaves: this.latestSlot() !== null,
      syncText: statusText(this.syncStatus),
      totals: this.profile.totals,
      onContinue: () => this.continueSolo(),
      onNew: () => this.newGame(),
      onLoad: () => this.showLoad(),
      onCoop: () => this.showCoop(),
      onSettings: () => this.showSettings(() => this.showMenu(), true),
    }));
  }

  // ------------------------------------------------------------------------------------------------------------
  // Friends: the Friends screen, invites from the lobby, the invite pop-up, and ?join=CODE links

  private friendsView: { el: HTMLElement; refresh(): void } | null = null;
  private invites: { el: HTMLElement; refresh(): void } | null = null;

  showFriends(): void {
    const v = friendsScreen({
      signedIn: this.sync.signedIn,
      onSignIn: () => this.showAccount(),
      onBack: () => { this.friendsView = null; this.showCoop(); },
      onJoin: (code) => { this.friendsView = null; void this.joinOnline(code); },
    });
    this.friendsView = v;
    this.mount('friends', v.el);
  }

  private startFriends(): void {
    friends.onChange = () => { this.friendsView?.refresh(); this.invites?.refresh(); };
    friends.onInvite = (inv) => this.showInvite(inv);
    if (this.sync.signedIn) void friends.start();
  }

  private showInvite(inv: Invite): void {
    if (this.room?.code === inv.code) return; // already at that table
    if (this.L.modal.querySelector(`.invite-pop[data-code="${CSS.escape(inv.code)}"]`)) return; // asked twice
    sfx.play('turn');
    const busy = this.screen === 'game' && !!this.state && this.state.pending.kind !== 'gameOver';
    const pop = invitePopup(inv, {
      busy,
      onClose: () => pop.remove(),
      onJoin: (code) => {
        pop.remove();
        if (this.room?.code === code) return;
        if (this.screen !== 'menu' && this.screen !== 'title' && this.screen !== 'friends') this.leaveGame();
        void this.joinOnline(code);
      },
    });
    this.L.modal.append(pop);
  }

  /** ?join=CODE (a friend's invite from another game, or a shared link): join that table once signed in. */
  private joinFromLink(): boolean {
    const code = params.get('join');
    if (!code) return false;
    params.delete('join');
    history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}${location.hash}`);
    if (!this.sync.signedIn) {
      this.toast(`Sign in to join table ${code}.`);
      this.pendingJoin = code;
      this.showAccount();
      return true;
    }
    void this.joinOnline(code);
    return true;
  }

  private pendingJoin: string | null = null;

  /** Settings; from the main menu it also links How to play, Your avatar and Account (each comes back here). */
  showSettings(back: () => void, fromMenu = false): void {
    this.table.setMode('menu');
    const again = (): void => this.showSettings(back, fromMenu);
    this.mount('settings', settingsScreen(this.profile.settings, (p) => this.changeSettings(p), back, fromMenu ? {
      onHowTo: () => this.mount('howto', howToPlayScreen(again)),
      onAvatar: () => this.showAvatar(false, again),
      onAccount: () => this.showAccount(again),
    } : undefined));
  }

  /** where Account's Back goes (Settings when opened from there) */
  private accountBack: (() => void) | null = null;

  showAccount(back?: () => void): void {
    if (back) this.accountBack = back;
    const u = this.sync.signedIn ? this.sync.user : null;
    this.mount('account', accountScreen({
      user: u,
      status: statusText(this.syncStatus),
      onSubmit: (email, password, create, name) => this.sync.signIn(email, password, create, name || this.profile.look.name),
      onSignOut: () => this.sync.signOut(),
      onBack: () => { const b = this.accountBack; this.accountBack = null; if (b) b(); else this.showMenu(); },
    }));
  }

  /** Co-op: host or join (a join that fails comes back here with the reason). */
  showJoin(error = ''): void {
    this.showCoop(error);
  }

  showCoop(error = ''): void {
    this.table.setMode('menu');
    this.mount('coop', coopScreen({
      error,
      onHost: () => void this.hostOnline(),
      onJoin: (code) => { if (!this.needSignIn()) void this.joinOnline(code); },
      onFriends: () => this.showFriends(),
      onBack: () => this.showMenu(),
    }));
  }

  // ------------------------------------------------------------------------------------------------------------
  // Save slots: three solo games at once (wl.game.1..3, each with a small meta record: when it was last played)

  private slot = 1;

  private static slotKey(n: number): string { return `${GAME_KEY}.${n}`; }
  private static metaKey(n: number): string { return `${GAME_KEY}.${n}.meta`; }

  /** An older single save (wl.game) moves into slot 1 once. */
  private migrateOldSave(): void {
    try {
      const old = localStorage.getItem(GAME_KEY);
      if (!old) return;
      if (![1, 2, 3].some((n) => localStorage.getItem(App.slotKey(n)))) {
        localStorage.setItem(App.slotKey(1), old);
        localStorage.setItem(App.metaKey(1), JSON.stringify({ at: Date.now() }));
      }
      localStorage.removeItem(GAME_KEY);
    } catch { /* storage blocked */ }
  }

  private readSlot(n: number): { g: GameState; at: number } | null {
    if (n === this.slot) this.saveGameNow();
    try {
      const raw = localStorage.getItem(App.slotKey(n));
      if (!raw) return null;
      const g = migrate(JSON.parse(raw));
      if (!g || g.pending.kind === 'gameOver') return null;
      let at = 0;
      try { at = Number((JSON.parse(localStorage.getItem(App.metaKey(n)) ?? '{}') as { at?: number }).at) || 0; } catch { /* no meta */ }
      return { g, at };
    } catch {
      return null;
    }
  }

  private slotViews(): SlotView[] {
    return [1, 2, 3].map((n) => {
      const r = this.readSlot(n);
      if (!r) return { n, empty: true };
      const g = r.g;
      const camp = CAMPAIGNS.find((c) => c.id === g.campaign);
      const me = g.players[0];
      const w = WANDERERS.find((x) => x.id === me?.wanderer);
      let pts = '';
      try { pts = ` · influence ${influence(g, 0)} / ${goalFor(g)}`; } catch { /* old save */ }
      return {
        n, empty: false,
        title: camp?.title ?? g.campaign,
        detail: `${w?.name ?? 'A wanderer'} · round ${g.round}${pts}`,
        when: r.at ? `Last played ${new Date(r.at).toLocaleString()}` : undefined,
      };
    });
  }

  /** The most recently played slot with a game in it. */
  private latestSlot(): number | null {
    let best: number | null = null, at = -1;
    for (const n of [1, 2, 3]) {
      const r = this.readSlot(n);
      if (r && r.at > at) { at = r.at; best = n; }
    }
    return best;
  }

  newGame(): void {
    const free = [1, 2, 3].find((n) => !this.readSlot(n));
    if (free !== undefined) {
      this.slot = free;
      return this.startSoloLobby();
    }
    this.mount('slots', pickSlotScreen(this.slotViews(), {
      onPick: (n) => { this.slot = n; this.startSoloLobby(); },
      onBack: () => this.showMenu(),
    }));
  }

  showLoad(): void {
    const views = this.slotViews();
    if (views.every((v) => v.empty)) return this.showMenu();
    this.mount('load', loadGameScreen(views, {
      onLoad: (n) => this.loadSlot(n),
      onDelete: (n) => {
        const v = views.find((x) => x.n === n);
        const m = confirmModal(`Delete save ${n}?`, `${v?.title ?? 'This game'}${v?.detail ? ` (${v.detail})` : ''} will be gone for good. This can’t be undone.`, 'Delete',
          () => {
            m.remove();
            try { localStorage.removeItem(App.slotKey(n)); localStorage.removeItem(App.metaKey(n)); } catch { /* fine */ }
            this.toast(`Save ${n} deleted.`);
            this.showLoad();
          },
          () => m.remove());
        this.L.modal.append(m);
      },
      onBack: () => this.showMenu(),
    }));
  }

  loadSlot(n: number): void {
    const r = this.readSlot(n);
    if (!r) return this.showMenu();
    this.slot = n;
    const g = r.g;
    this.kind = 'solo';
    this.room = null;
    this.mySeat = 0;
    this.lobby = { campaign: g.campaign, mode: g.mode, picks: {}, seatMap: g.players.map((_, i) => i) };
    // the saved copy still carries the last action's events: don't replay them on the table
    this.enterGame({ ...g, events: [] }, false);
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
    const hint = unpicked.length ? `Waiting for ${unpicked.map((p) => (p.me ? 'you' : p.name)).join(', ')} to choose a wanderer` : isHost ? (this.kind === 'solo' && this.savedGame() ? `Starting replaces the game in save slot ${this.slot}.` : 'Ready when you are.') : 'Waiting for the host to start';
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
      invite: this.room ? this.invitePanelEl() : null,
    }));
  }

  private invitePanelEl(): HTMLElement {
    const room = this.room!;
    if (!this.invites) this.invites = invitePanel((id) => room.invite(id), () => room.members().map((m) => m.userId));
    return this.invites.el;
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
    if (this.lobby) this.lobby.bots = [...this.botSeats];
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

  /** Continue: the most recently played save slot. */
  continueSolo(): void {
    const n = this.latestSlot();
    if (n === null) return this.showMenu();
    this.loadSlot(n);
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
    this.session++;
    this.mount('game', null);
    this.table.setMode('table');
    this.table.setSeats(this.seatLooks(g), this.mySeat);
    this.state = null;
    this.shown = null;
    this.overDone = false;
    this.paused = false;
    this.emoteOpen = false;
    this.tradeOpen = false;
    this.awaiting = 0;
    this.tipStep = 0;
    this.hudG = this.ovG = null;
    this.introOpen = fresh;
    this.lastRollKey = '';
    this.throwPrompt = null;
    this.table.resetThrow();
    this.selected.clear();
    this.startTicker();
    this.commit(g);
  }

  /** a new authoritative state: save (solo), broadcast (host), then show it */
  private commit(g: GameState): void {
    this.state = g;
    if (this.kind === 'solo' && !FLAGS.autoplay) this.saveGameSoon(g);
    if (this.kind === 'host') this.broadcast();
    this.present(g);
  }

  private unsaved: GameState | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | undefined;

  /** solo save: right away for the end of a game, otherwise once the burst of actions settles (off the click) */
  private saveGameSoon(g: GameState): void {
    this.unsaved = g;
    if (g.pending.kind === 'gameOver') return this.saveGameNow();
    if (this.saveTimer === undefined) this.saveTimer = setTimeout(() => this.saveGameNow(), 250);
  }

  private saveGameNow(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    const g = this.unsaved;
    this.unsaved = null;
    if (!g) return;
    try {
      if (g.pending.kind === 'gameOver') {
        localStorage.removeItem(App.slotKey(this.slot));
        localStorage.removeItem(App.metaKey(this.slot));
      } else {
        localStorage.setItem(App.slotKey(this.slot), JSON.stringify(g));
        localStorage.setItem(App.metaKey(this.slot), JSON.stringify({ at: Date.now() }));
      }
    } catch {
      /* storage full or blocked */
    }
  }

  private present(g: GameState): void {
    const session = this.session;
    this.queue = this.queue.then(async () => {
      if (session !== this.session || (this.screen !== 'game' && this.screen !== 'over')) return;
      this.animating++;
      // a roll was just accepted: the dice go back in front of whoever threw them while the result plays
      if (this.shown?.pending.kind === 'roll' && g.pending.kind !== 'roll') opt(this.table, 'gatherDice');
      this.incoming = g;
      this.renderGame();
      try {
        this.table.setGame(g, this.content);
        await this.animate(g);
      } catch (e) {
        console.warn(e);
      }
      this.animating--;
      this.incoming = null;
      // left the table (or started another game) while this played: nothing more to show
      if (session !== this.session) return;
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
    const events = g.events ?? [];
    if (FLAGS.fast) {
      // no waiting: the omen goes straight onto the discard spot, the HUD card says what it was
      for (const e of events) if (e.e === 'omen') { const v = this.omenOf(e, g); if (v) void this.table.showOmen(v, true); this.showOmen(e, g, false); }
      return this.table.settleEvents();
    }
    try {
      await this.animateEvents(g, events);
    } finally {
      this.table.settleEvents();
    }
  }

  private omenOf(e: Extract<GameEvent, { e: 'omen' }>, g: GameState): OmenView | null {
    return this.content ? omenView(e, g, this.content) : null;
  }

  /**
   * The end-of-round omen in the HUD, under the top of the screen: which agenda, a lair badge and name per enemy class
   * it wakes (the same badges as the tiles), and for a class with none on the board, that nothing happens. compact:
   * the 3D card already showed it big in front of you, so this is a short banner (no flavour text); else the full card.
   * Hover it for the omen in full.
   */
  private showOmen(e: Extract<GameEvent, { e: 'omen' }>, g: GameState, compact: boolean): void {
    const v = this.omenOf(e, g);
    if (!v) return;
    const acted = (e.acted ?? []).length;
    const live = v.classes.filter((k) => !k.none), none = v.classes.filter((k) => k.none);
    const el = withDetail(h('div', { class: `omen-card${compact ? ' compact' : ''}`, role: 'status', tabindex: 0, 'data-agenda': v.agenda },
      h('div', { class: 'omen-head' }, h('span', { class: 'omen-tag' }, 'Omen'), ' ', h('b', {}, v.title)),
      !compact && v.text ? h('div', { class: 'omen-flavor' }, v.text) : null,
      v.classes.length ? h('div', { class: 'omen-classes' }, ...v.classes.map((k) => omenLine(k))) : null,
      live.length ? h('div', { class: 'omen-line' }, `${live.map((k) => k.name).join(', ')} activate${acted ? ` (${acted} act)` : ''}`) : null,
      ...none.map((k) => h('div', { class: 'omen-line muted' }, `No ${k.name} on the board: nothing happens`)),
      !v.classes.length ? h('div', { class: 'omen-line muted' }, 'No enemies answer this omen.') : null,
    ) as HTMLElement, () => omenDetail(v, null));
    document.querySelector('.omen-card')?.remove();
    document.body.append(el);
    const life = compact ? 3400 : 4200;
    setTimeout(() => el.classList.add('out'), life);
    setTimeout(() => el.remove(), life + 600);
  }

  private async animateEvents(g: GameState, events: GameEvent[]): Promise<void> {
    let run: typeof events = [];
    let sawDice = false;
    const flush = async (): Promise<void> => {
      // a long round (many enemies hopping) gets the time it needs: a cut-off would skip the rest (pieces jump)
      if (run.length) await timeout(this.table.playEvents(run), 6000 + run.length * 1200);
      run = [];
    };
    for (const e of events) {
      if (e.e === 'dice') {
        await flush();
        sawDice = true;
        if (e.seat === this.mySeat && !e.rerolled?.length && this.handThrow()) {
          // your fresh roll: the dice wait on the table for you to pick up, shake and throw (no time limit)
          this.throwPrompt = this.rollTitle(g);
          this.renderGame();
          await this.table.awaitThrow(e.dice, e.seat);
          this.throwPrompt = null;
        } else await timeout(this.table.rollDice(e.dice, e.seat, e.rerolled), 6000);
      } else if (e.e === 'omen') {
        // the round's earlier moves play first; then the top card of your omen pile flips up and hovers in front of
        // you (a few seconds to read it), and as it settles onto the discard spot its enemies wake and act while a
        // compact banner keeps what it said on screen
        await flush();
        const v = this.omenOf(e, g);
        if (v) await timeout(this.table.showOmen(v), 6000);
        this.showOmen(e, g, !!v);
        run.push(e);
      } else if (e.e === 'agendaDrawn') {
        sfx.play('card');
        const id = e.seat === this.mySeat ? g.players[e.seat]?.agendas.at(-1) : undefined;
        const title = id ? this.content?.agendas[id]?.title : undefined;
        if (title) this.toast(`You draw the agenda “${title}”.`);
        run.push(e);
      } else run.push(e);
    }
    await flush();
    const p = g.pending;
    if (p.kind === 'roll') {
      const key = `${p.player}:${p.dice.join()}:${p.rerolls}:${g.players[p.player]?.rested ? 1 : 0}`;
      if (!sawDice && key !== this.lastRollKey) await timeout(this.table.rollDice(p.dice, p.player), 6000);
      this.lastRollKey = key;
    }
  }

/** Throw dice by hand: the setting, never in ?fast or ?autoplay (nothing may wait on a person there). */
  private handThrow(): boolean {
    return this.profile.settings.handThrow !== false && !FLAGS.fast && !FLAGS.autoplay;
  }

  private rollTitle(g: GameState): string {
    const p = g.pending;
    if (p.kind !== 'roll') return 'Your roll';
    if (p.purpose === 'fight') {
      const e = g.enemies.find((n) => n.uid === p.enemy);
      const name = e ? this.content?.enemies[e.kind]?.name : undefined;
      return name ? `Fight: ${name}` : 'Fight';
    }
    return 'Skill test';
  }

  /** Space / the Throw button: throw the waiting dice, or pick up and throw the chosen ones for a reroll. */
  private throwDice(): boolean {
    if (this.table.autoThrow()) return true;
    const p = this.shown?.pending;
    // hand throws off (or the table can't): a plain reroll
    if (p?.kind === 'roll' && p.player === this.mySeat && this.selected.size && !this.handThrow()) {
      this.act({ a: 'reroll', dice: [...this.selected] });
      return true;
    }
    return false;
  }

  private afterShown(g: GameState): void {
    const me = this.mySeat;
    const p = g.pending;
    const ready = g.turn === me && p.kind === 'none' && g.actionsLeft > 0;
    try {
      if (ready) this.table.setHighlights(legalMoves(g, me), explorable(g, me));
      else this.table.setHighlights([], []);
      this.table.setDragEnabled(ready);
      this.table.setDiceSelectable(p.kind === 'roll' && p.player === me && rerollsLeft(g) > 0);
      this.table.setAgendaReady(p.kind === 'drawAgenda' && p.player === me);
    } catch (e) {
      console.warn(e);
    }
    if (p.kind === 'gameOver') {
      this.showGameOver(g);
      return;
    }
    this.renderGame();
    if (FLAGS.autoplay) setTimeout(() => this.botStep(), FLAGS.fast ? 30 : 700);
    else this.driveBots();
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

  /** game seats whose player is away (online): 'bot' once a bot is playing for them */
  private awaySeats(): Map<number, 'away' | 'bot'> {
    const out = new Map<number, 'away' | 'bot'>();
    const map = this.lobby?.seatMap;
    if (!this.room || !map) return out;
    const members = this.room.members();
    const bots = new Set(this.kind === 'host' ? this.botSeats : this.lobby?.bots ?? []);
    map.forEach((rs, gs) => {
      const m = members.find((x) => x.seat === rs);
      if (bots.has(gs)) out.set(gs, 'bot');
      else if (!m || !m.connected) out.set(gs, 'away');
    });
    return out;
  }

  private tradeView(g: GameState): TradeView | null {
    const me = g.players[this.mySeat];
    if (!me || g.turn !== this.mySeat || g.pending.kind !== 'none' || g.campsThisTurn <= 0) return null;
    const targets = g.players.filter((p) => p.seat !== this.mySeat && p.hex.q === me.hex.q && p.hex.r === me.hex.r)
      .map((p) => ({ seat: p.seat, name: p.name, packFull: p.inventory.length >= INVENTORY }));
    if (!targets.length) return null;
    const target = targets.some((t) => t.seat === this.tradeTarget) ? this.tradeTarget : targets[0]!.seat;
    return { open: this.tradeOpen, target, targets };
  }

  private tip(): { text: string; step: number; total: number } | null {
    if (this.profile.tipsDone || FLAGS.autoplay || this.introOpen || this.tipStep >= TIPS.length) return null;
    return { text: TIPS[this.tipStep]!, step: this.tipStep, total: TIPS.length };
  }

  private endTips(): void {
    this.profile.tipsDone = true;
    this.saveProfileNow();
    this.renderGame();
  }

  /** draw the HUD and the card for the state on screen; skips the work when nothing they show has changed */
  renderGame(force = false): void {
    const g = this.shown;
    const c = this.content;
    if (this.screen !== 'game' || !g || !c) return;
    const me = g.players[this.mySeat];
    const busy = this.animating > 0;
    const hasZoom = typeof (this.table as unknown as { zoom?: unknown }).zoom === 'function';
    const away = this.awaySeats();
    const trade = this.tradeView(g);
    const tip = this.tip();
    const fold = this.profile.fold;
    // the counter drops the moment you start an action, not once its animation has played
    const newest = this.incoming ?? this.state;
    const live = newest && newest.turn === g.turn ? { actionsLeft: newest.actionsLeft, moveLeft: newest.moveLeft ?? 0 } : { actionsLeft: g.actionsLeft, moveLeft: g.moveLeft ?? 0 };
    const hudKey = [busy, live.actionsLeft, live.moveLeft, this.emoteOpen, this.agendaOpen, this.mic, this.profile.settings.pushToTalk, hasZoom, fold.quests, fold.log, fold.track,
      trade ? `${trade.open}:${trade.target}:${trade.targets.map((t) => `${t.seat}${t.packFull}`).join()}` : '-',
      tip?.step ?? -1, [...away].join(), !!this.room].join('|');
    // the card you just finished (left the market, picked a sigil, accepted a roll...) closes at once, not after the
    // new state's events (an omen, the blows of a fight) have played; a new card waits for them
    const closing = busy && !!this.incoming && this.incoming !== g
      && (this.incoming.pending.kind === 'none' || this.incoming.pending.kind !== g.pending.kind);
    const ovKey = [busy, closing, this.introOpen, [...this.selected].join(), this.throwPrompt ?? '', this.handThrow()].join('|');
    const hudFresh = force || g !== this.hudG || hudKey !== this.hudKey;
    const ovFresh = force || g !== this.ovG || ovKey !== this.ovKey;
    if (!hudFresh && !ovFresh) return;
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
    const zoom = hasZoom ? Number(opt(this.table, 'zoom')) || 0 : null;
    if (hudFresh) {
    this.hudG = g;
    this.hudKey = hudKey;
    const hud = renderHud({
      g, c, mySeat: this.mySeat, xpNeed, live,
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
      agendaOpen: this.agendaOpen,
      tradeWith: tradePartners(g, this.mySeat).map((s) => ({ seat: s, name: g.players[s]?.name ?? `Seat ${s + 1}` })),
      zoom,
      away,
      fold,
      trade,
      tip,
      act: (a) => this.act(a),
      emote: (e) => this.emote(e),
      toggleEmotes: () => { this.emoteOpen = !this.emoteOpen; this.renderGame(); },
      setAgendaView: (open) => { this.agendaOpen = open; this.renderGame(); },
      micClick: () => void this.micClick(),
      menu: () => this.openPause(),
      setZoom: (t) => {
        opt(this.table, 'setZoom', t);
        if (this.zoomInput) this.zoomInput.value = String(t);
      },
      toggleFold: (k) => {
        this.profile.fold = { ...this.profile.fold, [k]: !this.profile.fold[k] };
        this.saveProfileNow();
        this.renderGame();
      },
      setTrade: (open, target) => {
        this.tradeOpen = open;
        if (target !== undefined) this.tradeTarget = target;
        this.renderGame();
      },
      tipNext: () => {
        this.tipStep++;
        if (this.tipStep >= TIPS.length) this.endTips();
        else this.renderGame();
      },
      tipSkip: () => this.endTips(),
    });
    this.L.hud.replaceChildren(hud);
    this.zoomInput = hud.querySelector<HTMLInputElement>('.zoom input');
    }
    if (!ovFresh) return;
    this.ovG = g;
    this.ovKey = ovKey;
    clear(this.L.overlay);
    const ov = this.introOpen
      ? introCard(c, () => { this.introOpen = false; this.renderGame(); })
      : this.throwPrompt !== null ? throwPanel(this.throwPrompt, () => void this.throwDice())
      : closing ? null
      : renderPending({
        g, c, mySeat: this.mySeat, faces: DIE_FACES, selected: this.selected, busy,
        score: g.pending.kind === 'roll' ? safe(() => rollScore(g, g.pending as Extract<GameState['pending'], { kind: 'roll' }>), null) : null,
        sellPrice: (id) => safe(() => sellPrice(g, g.pending.kind === 'shop' ? g.pending.player : this.mySeat, id), 0),
        buyPrice: (id) => safe(() => buyPrice(g, g.pending.kind === 'shop' ? g.pending.player : this.mySeat, id), c.items[id]?.cost ?? 0),
        act: (a) => this.act(a), toggleDie: (i) => this.toggleDie(i),
        throwDice: this.handThrow() ? () => void this.throwDice() : undefined,
        enemyLevel: (k) => safe(() => enemyLevel(g, k), 1),
      });
    if (ov) this.L.overlay.append(ov);
  }

  /** do something: apply locally (solo/host) or ask the host (guest) */
  act(a: Action): boolean {
    const g = this.state;
    // nothing while the table animates, while a new state waits to be shown (a second click on the old buttons
    // would act on the new state), or while the host has not answered a guest's last intent
    if (!g || this.animating > 0 || g !== this.shown || (this.awaiting && Date.now() < this.awaiting)) return false;
    sfx.play('click');
    if (a.a !== 'give') this.tradeOpen = false;
    if (this.kind === 'guest') {
      this.awaiting = Date.now() + 4000;
      this.room?.sendIntent(a);
      return true;
    }
    const r = apply(g, this.mySeat, a);
    if (!r.ok) {
      sfx.play('error');
      this.toast(r.error, 'error');
      return false;
    }
    if (a.a === 'reroll') this.selected.clear();
    this.commit(r.state);
    return true;
  }

  /** A tile was clicked (or your piece dropped on it): a face-down highlighted tile is explored. */
  private onHex(hx: Hex): void {
    const g = this.state;
    if (!g || this.animating > 0 || g.turn !== this.mySeat || g.pending.kind !== 'none') return;
    if (explorable(g, this.mySeat).some((x) => sameHex(x, hx))) this.act({ a: 'explore', hex: hx });
  }

  /** A space was clicked (or your piece dropped on it): move there if it is in reach. */
  private onSpace(p: Pos): void {
    const g = this.state;
    if (!g || this.animating > 0 || g.turn !== this.mySeat || g.pending.kind !== 'none') return;
    if (legalMoves(g, this.mySeat).some((x) => samePos(x, p))) { this.act({ a: 'move', to: p }); return; }
    // out of reach: say why when it is the movement you have left (a slow space with one movement left)
    const r = apply(g, this.mySeat, { a: 'move', to: p });
    if (!r.ok && r.error && /movement left/.test(r.error)) this.toast(r.error, 'error');
  }

  private toggleDie(i: number): void {
    const g = this.shown;
    const p = g?.pending;
    if (!g || !p || p.kind !== 'roll' || p.player !== this.mySeat || rerollsLeft(g) <= 0 || i < 0 || i >= p.dice.length) return;
    if (this.selected.has(i)) this.selected.delete(i);
    else this.selected.add(i);
    opt(this.table, 'setDiceSelected', [...this.selected]);
    sfx.play('click');
    this.renderGame();
  }

  private pingAt = 0;
  /** Right click on a tile or space: everyone at the table sees a pin and rings there (at most 2 a second). */
  ping(p: Pos): void {
    const now = performance.now();
    if (now - this.pingAt < 500) return;
    this.pingAt = now;
    this.table.ping(this.mySeat, p);
    sfx.play('ping');
    this.room?.sendPresence({ ping: { q: p.q, r: p.r, s: p.s } });
  }
  /** Someone else's ping: show it, chime, and say who and where. */
  private showPing(seat: number, p: { q: number; r: number; s: number }): void {
    if (![p.q, p.r, p.s].every((n) => Number.isInteger(n) && Math.abs(n) < 64)) return;
    this.table.ping(seat, p);
    sfx.play('ping');
    const g = this.shown;
    const tile = g?.tiles.find((t) => t.hex.q === p.q && t.hex.r === p.r);
    const name = g?.players[seat]?.name ?? 'Someone';
    const where = tile?.faceUp ? (this.content?.tiles[tile.tile]?.name ?? 'a tile') : 'a face-down tile';
    this.toast(`${name} pings ${where}${tile?.faceUp && p.s >= 0 ? `, space ${p.s + 1}` : ''}.`);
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
        localStorage.removeItem(App.slotKey(this.slot));
        localStorage.removeItem(App.metaKey(this.slot));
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
    this.saveGameNow(); // "Save and leave" means saved
    this.session++;
    this.throwPrompt = null;
    this.table.resetThrow();
    clearInterval(this.ticker);
    clearTimeout(this.botTimer);
    this.botTimer = undefined;
    for (const t of this.awayTimers.values()) clearTimeout(t);
    this.awayTimers.clear();
    this.botSeats.clear();
    this.awaiting = 0;
    this.tradeOpen = false;
    this.introOpen = false;
    this.emoteOpen = false;
    this.selected.clear();
    this.zoomInput = null;
    this.releasePtt();
    this.voice?.stop();
    this.voice = null;
    this.mic = 'off';
    this.room?.leave();
    this.room = null;
    this.invites = null;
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
    const v = this.voice;
    const room = this.room;
    const states = v?.peerStates() ?? {};
    const m = pauseMenu({
      online: !!this.room,
      voices: v && room ? room.members().filter((x) => x.seat !== room.mySeat && x.connected).map((x) => ({
        seat: x.seat, name: x.name, volume: v.peerVolume(x.seat), state: states[x.seat] ?? 'connecting',
      })) : [],
      onVoiceVolume: (seat, x) => this.voice?.setPeerVolume(seat, x),
      onResume: close,
      onSettings: () => {
        close();
        const back = h('div', { class: 'modal-back', 'data-esc': '1' });
        back.append(settingsScreen(this.profile.settings, (p) => this.changeSettings(p), () => back.remove()));
        this.L.modal.append(back);
      },
      onHowTo: () => {
        close();
        const back = h('div', { class: 'modal-back', 'data-esc': '1' });
        back.append(howToPlayScreen(() => back.remove()));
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
      // the settings screen is waiting for a push-to-talk key: it gets this key, not the game
      if (document.documentElement.dataset.keyCapture) return;
      const typing = e.target instanceof HTMLInputElement && e.target.type !== 'range' || e.target instanceof HTMLTextAreaElement;
      if (this.screen !== 'game') {
        // Esc on a sub-screen of the menu goes back to the menu (not while a modal such as the save choice is up)
        if (e.code === 'Escape' && !e.repeat && !this.L.modal.childElementCount && ['settings', 'account', 'join', 'coop', 'load', 'slots', 'friends', 'howto'].includes(this.screen)) {
          e.preventDefault();
          // the screen's own Back knows where it came from (Settings, Co-op or the menu)
          const back = [...this.L.screen.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Back') as HTMLButtonElement | undefined;
          if (back) back.click(); else this.showMenu();
        }
        return;
      }
      if (e.code === 'Escape') {
        if (e.repeat) return;
        const z = Number(opt(this.table, 'zoom')) || 0;
        if (z > 0) {
          opt(this.table, 'setZoom', 0);
          if (this.zoomInput) this.zoomInput.value = '0';
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
        if (this.emoteOpen || this.tradeOpen || this.agendaOpen) {
          this.emoteOpen = false;
          this.tradeOpen = false;
          this.agendaOpen = false;
          this.renderGame();
          return;
        }
        const modal = this.L.modal.lastElementChild as HTMLElement | null;
        if (modal) {
          // only menus close with Esc; a question that needs an answer (which save to keep) stays
          if (modal.dataset.esc) {
            modal.remove();
            this.paused = false;
          }
          return;
        }
        this.openPause();
        return;
      }
      if (typing) return;
      const ptt = this.profile.settings.pushToTalk;
      if (ptt && e.code === ptt) {
        if (this.voice && this.mic === 'live' && !this.pttDown) {
          this.pttDown = true;
          this.voice.setMuted(false);
        }
        return;
      }
      if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement) && !this.L.modal.childElementCount) {
        if (this.throwDice()) e.preventDefault();
        return;
      }
      if (/^Digit[1-8]$/.test(e.code) && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && !this.L.modal.childElementCount) {
        const em = EMOTES[Number(e.code.slice(5)) - 1];
        if (em) this.emote(em.e);
      }
    }, true);
    addEventListener('keyup', (e) => {
      const ptt = this.profile.settings.pushToTalk;
      if (ptt && e.code === ptt) this.releasePtt();
    });
    // a talk key held while the window loses focus never sends its keyup: stop talking anyway
    addEventListener('blur', () => this.releasePtt());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      this.releasePtt();
      this.saveGameNow();
    });
    addEventListener('pagehide', () => this.saveGameNow());
  }

  private releasePtt(): void {
    if (!this.pttDown) return;
    this.pttDown = false;
    if (this.voice && this.profile.settings.pushToTalk) this.voice.setMuted(true);
  }

  private wireTable(): void {
    const t = this.table;
    t.onHexClick = (hx: Hex) => this.onHex(hx);
    t.onSpaceClick = (p: Pos) => this.onSpace(p);
    t.onPing = (p: Pos) => this.ping(p);
    t.onPieceDrop = (p: Pos) => this.onSpace(p);
    t.onEnemyClick = (uid: number) => {
      const g = this.state;
      if (!g) return;
      const a = this.avail(g);
      if (a?.fight.includes(uid)) this.act({ a: 'fight', enemy: uid });
      else {
        // not one you can fight now: clicking it means its space (move there if in reach)
        const e = g.enemies.find((x) => x.uid === uid);
        if (e) this.onSpace(e.hex);
      }
    };
    t.onDieClick = (i: number) => this.toggleDie(i);
    // a reroll thrown by hand: sent as you let go; refused → the dice land on the faces they had
    t.onThrow = (dice: number[]) => { if (!this.act({ a: 'reroll', dice })) this.table.cancelThrow(); };
    t.onDiceSound = (k, s) => sfx.dice(k, s);
    // while the dice are in your hand the card above them fades and lets the mouse through
    t.onHold = (held) => { this.L.overlay.style.opacity = held ? '0.18' : ''; this.L.overlay.style.pointerEvents = held ? 'none' : ''; };
    // hover cards by the mouse: an enemy piece (onEnemyHover) wins over a space (onSpaceHover) over a whole tile
    // (onHover gives only the hex; used until the board reports spaces). The board hooks are optional.
    const tt = t as { onEnemyHover?: (uid: number | null) => void; onSpaceHover?: (p: Pos | null) => void; onHover?: (h: Hex | null) => void };
    tt.onEnemyHover = (uid) => { this.hoverEnemy = uid; this.showHoverCard(); };
    t.onOmenHover = (o) => { this.hoverOmen = o; this.showHoverCard(); };
    t.onOmenClick = () => {
      const p = this.shown?.pending;
      if (p?.kind === 'drawAgenda' && p.player === this.mySeat) this.act({ a: 'drawAgenda' });
    };
    tt.onSpaceHover = (p) => { this.spaceHoverSeen = true; this.hoverSpace = p; this.showHoverCard(); };
    const prevHover = tt.onHover;
    tt.onHover = (hx) => { prevHover?.(hx); this.hoverHex = hx; this.showHoverCard(); };
  }

  private hoverEnemy: number | null = null;
  private hoverOmen: { last: OmenView | null; left: number } | null = null;
  private hoverSpace: Pos | null = null;
  private hoverHex: Hex | null = null;
  private spaceHoverSeen = false;

  /** The floating card for whatever the mouse is over on the board (enemy, else space, else tile). */
  private showHoverCard(): void {
    const g = this.state;
    if (!g || this.screen !== 'game') { detailAtMouse(null, null); return; }
    const c = contentFor(g.campaign);
    const e = this.hoverEnemy === null ? undefined : g.enemies.find((n) => n.uid === this.hoverEnemy);
    const def = e ? c.enemies[e.kind] : undefined;
    if (e && def) {
      let lvl = 1;
      try { lvl = enemyLevel(g, e.kind); } catch { /* unknown kind */ }
      detailAtMouse(`enemy:${e.uid}:${lvl}`, () => enemyDetail(def, lvl, c));
      return;
    }
    const om = this.hoverOmen;
    if (om) { detailAtMouse(`omen:${om.last?.agenda ?? ''}:${om.left}`, () => omenDetail(om.last, om.left)); return; }
    const at: Hex | null = this.hoverSpace ?? this.hoverHex;
    const ts = at ? g.tiles.find((x) => x.hex.q === at.q && x.hex.r === at.r && x.faceUp) : undefined;
    const tile = ts ? c.tiles[ts.tile] : undefined;
    if (!at || !tile) { detailAtMouse(null, null); return; }
    // the whole tile's spaces, with the one under the pointer highlighted
    const hi = this.hoverSpace && this.hoverSpace.q === at.q && this.hoverSpace.r === at.r ? this.hoverSpace.s : null;
    let note: string | null = null;
    const budget = movementBudget(g, this.mySeat);
    if (hi !== null && g.pending.kind === 'none' && budget > 0) {
      const sp = this.hoverSpace!;
      const here = g.players[this.mySeat]?.hex;
      const started = (g.moveLeft ?? 0) > 0;
      const cost = here && here.q === sp.q && here.r === sp.r && here.s === sp.s ? null : moveCost(g, this.mySeat, sp);
      const slow = spaceFeatures(tile)[sp.s]?.ground === 'slow';
      note = here && here.q === sp.q && here.r === sp.r && here.s === sp.s ? 'You are standing here.'
        : cost === null ? (started ? (budget === 1 && slow ? 'Only one movement left: slow ground costs 2.' : `Out of reach: ${budget} movement left.`) : `Out of reach this move (${budget} movement per move action).`)
          : started && cost > (g.moveLeft ?? 0) ? `Moving here starts your next move action mid-move: your ${g.moveLeft} movement left plus ${budget - (g.moveLeft ?? 0)} more, ${cost} of ${budget} used${slow ? ' (slow ground costs 2)' : ''}.`
          : started ? `Moving here: ${cost} of the ${g.moveLeft} movement you have left${slow ? ' (slow ground costs 2)' : ''}.`
            : `Moving here starts a move action: ${cost} of ${budget} movement${slow ? ' (slow ground costs 2)' : ''}; the rest you can use later this turn.`;
    }
    const lvl = encounterLevel(g, at);
    detailAtMouse(`tile:${at.q},${at.r}:${hi ?? '-'}:${note ?? ''}:${lvl}`, () => tileDetail(tile, spaceFeatures(tile), c, hi, note, lvl));
  }

  /** ~8/s: send your head look, keep the zoom slider in step with wheel zoom (in place, no HUD rebuild) */
  private startTicker(): void {
    clearInterval(this.ticker);
    this.ticker = setInterval(() => {
      if (document.hidden) return;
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
      const zi = this.zoomInput;
      if (zi && document.activeElement !== zi) {
        const v = String(Number(opt(this.table, 'zoom')) || 0);
        if (zi.value !== v) zi.value = v;
      }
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
      if (this.kind === 'host') {
        this.watchAway();
        this.broadcast();
      }
      if (this.screen === 'game' && this.shown) {
        this.table.setSeats(this.seatLooks(this.shown), this.mySeat);
        this.renderGame(); // "(away)" on chips
      }
    };
    room.onReject = (error) => {
      this.awaiting = 0;
      this.table.cancelThrow();
      sfx.play('error');
      this.toast(error || 'The host could not do that.', 'error');
    };
    room.onPresence = (seat, p) => {
      const ts = this.tableSeatOfRoomSeat(seat);
      if (ts < 0 || seat === room.mySeat) return;
      if (p.head) this.table.setHead(ts, p.head.yaw, p.head.pitch);
      if (p.emote) this.table.emote(ts, p.emote);
      if (p.ping && this.screen === 'game') this.showPing(ts, p.ping);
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
    // they are clearly back: take their seat back from the bot
    if (this.botSeats.delete(seat)) this.broadcast();
    const p = g.pending;
    const owner = p.kind === 'none' ? g.turn : p.kind === 'gameOver' ? -1 : p.player;
    if (seat !== owner && act.a !== 'revealAgenda') {
      this.room?.sendReject(roomSeat, 'Not your turn just now.');
      return;
    }
    const r = apply(g, seat, act);
    if (!r.ok) {
      this.room?.sendReject(roomSeat, r.error);
      return;
    }
    this.commit(r.state);
  }

  /** host: start a 20 s clock for each player who dropped; a bot plays their seat after it, until they are back */
  private watchAway(): void {
    const room = this.room;
    const map = this.lobby?.seatMap;
    if (this.kind !== 'host' || !room || !map || !this.state || this.state.pending.kind === 'gameOver') return;
    const members = room.members();
    let changed = false;
    map.forEach((rs, gs) => {
      if (rs === room.mySeat) return;
      const m = members.find((x) => x.seat === rs);
      const here = !!m && m.connected;
      if (here) {
        clearTimeout(this.awayTimers.get(rs));
        this.awayTimers.delete(rs);
        if (this.botSeats.delete(gs)) changed = true;
      } else if (!this.awayTimers.has(rs) && !this.botSeats.has(gs)) {
        this.awayTimers.set(rs, setTimeout(() => {
          this.awayTimers.delete(rs);
          if (this.kind !== 'host' || !this.state) return;
          this.botSeats.add(gs);
          this.toast(`${this.state.players[gs]?.name ?? 'A player'} is away: a bot plays for them until they are back.`);
          this.broadcast();
          this.renderGame();
          this.driveBots();
        }, AWAY_BOT_MS));
      }
    });
    if (changed) this.broadcast();
  }

  /** host: if the seat that must act now is played by a bot, let it act (one step at a time, after animations) */
  private driveBots(): void {
    if (this.kind !== 'host' || !this.botSeats.size || this.botTimer) return;
    this.botTimer = setTimeout(() => {
      this.botTimer = undefined;
      const g = this.state;
      if (this.kind !== 'host' || !g || this.screen !== 'game' || g.pending.kind === 'gameOver') return;
      if (this.animating > 0 || g !== this.shown) return this.driveBots();
      const p = g.pending;
      const seat = 'player' in p ? p.player : g.turn;
      if (!this.botSeats.has(seat)) return;
      let r = apply(g, seat, botAction(g, seat));
      if (!r.ok && p.kind === 'none') r = apply(g, seat, { a: 'endTurn' });
      if (r.ok) this.commit(r.state);
      else console.warn('away bot is stuck', r.error);
    }, FLAGS.fast ? 50 : 900);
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
    this.awaiting = 0;
    this.state = g;
    this.present(g);
  }

  private async micClick(): Promise<void> {
    if (!this.room || this.micBusy) return; // a second click while the browser asks for the mic does nothing
    if (!this.voice) {
      this.micBusy = true;
      const room = this.room;
      try {
        const v = new Voice(room);
        v.onError = (msg) => this.toast(msg, 'error');
        v.onLevel = (seat, level) => {
          const ts = this.tableSeatOfRoomSeat(seat);
          if (ts >= 0) this.table.setSpeaking(ts, level);
        };
        v.setMuted(!!this.profile.settings.pushToTalk); // before start: the mic never opens live by mistake
        await v.start();
        if (this.room !== room) {
          v.stop(); // left the table while the mic prompt was up
          return;
        }
        this.voice = v;
        this.pttDown = false;
        opt(v, 'setVolume', this.profile.settings.voice * this.profile.settings.master);
        if (v.micOn) {
          this.mic = 'live';
          this.toast(this.profile.settings.pushToTalk ? `Voice on: hold ${this.profile.settings.pushToTalk.replace(/^Key|^Digit/, '')} to speak.` : 'Voice on: you are live.');
        } else this.mic = 'nomic'; // onError already said why; the call carries on listen-only
      } catch (e) {
        this.toast(`Microphone unavailable: ${(e as Error).message || 'permission denied'}`, 'error');
      } finally {
        this.micBusy = false;
      }
    } else if (this.mic === 'nomic') {
      this.voice.stop(); // hang up a listen-only call; the next click asks for the mic again
      this.voice = null;
      this.mic = 'off';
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
