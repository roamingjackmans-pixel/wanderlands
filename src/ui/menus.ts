// Menu screens: title, main menu, settings, account, join, lobby, game over, pause. Each returns an element; the app
// mounts it and passes callbacks.
import type { AvatarLook, CampaignDef, GameMode, GameState, Sigil, WandererDef } from '../core/types';
import type { Content } from '../data';
import { btn, h, hex } from './dom';
import { keyLabel, type Settings } from './profile';
import { sigilDetail, wandererDetail, withDetail } from './details';
import { MOVE_SPACES, SLOW_GROUND_COST, SOLO_GOAL, WILD_GROUND } from '../data/balance';
import {
  allowDeviceNames, chooseMic, chooseSpeaker, devices, inputPickSupported, onDevicesChange, outputPickSupported, refreshDevices,
} from '../net/audioDevices';
import { agendaRuleText, endingSide, sigilName, SIGIL_COLORS } from './words';

export function panel(title: string, ...body: (Node | string | null | false)[]): HTMLElement {
  return h('div', { class: 'screen' }, h('div', { class: 'panel wood' }, h('h1', { class: 'display' }, title), ...body));
}

export function titleScreen(onStart: () => void, version: string): HTMLElement {
  const el = h('div', { class: 'screen title-screen' },
    h('div', { class: 'title-block' },
      h('h1', { class: 'game-title display' }, 'Wander Lands'),
      h('p', { class: 'tagline' }, 'Pull up a chair. The candles are lit, the map is face down, and the wasteland is waiting.'),
      btn('Take a seat', onStart, { cls: 'primary big' }),
      h('p', { class: 'version' }, version)));
  return el;
}

export function mobileNote(onContinue: () => void): HTMLElement {
  return h('div', { class: 'modal-back' }, h('div', { class: 'card parchment', role: 'dialog', 'aria-modal': 'true' },
    h('h2', { class: 'display' }, 'Made for a computer with a mouse'),
    h('p', null, 'Wander Lands is made for a computer with a mouse and a window at least 900 pixels wide. You can carry on, but some things may be hard to reach.'),
    h('div', { class: 'row' }, btn('Carry on anyway', onContinue, { cls: 'primary' }))));
}

export interface MenuOpts {
  name: string;
  canContinue: boolean;
  hasSaves: boolean;
  syncText: string;
  totals: { runs: number; wins: number };
  onContinue(): void; onNew(): void; onLoad(): void; onCoop(): void; onSettings(): void;
}

export function mainMenu(o: MenuOpts): HTMLElement {
  return h('div', { class: 'screen menu-screen' },
    h('nav', { class: 'panel wood menu', 'aria-label': 'Main menu' },
      h('h1', { class: 'display' }, 'Wander Lands'),
      h('p', { class: 'muted' }, `Welcome back, ${o.name}. Games played: ${o.totals.runs} · Wins: ${o.totals.wins}`),
      o.canContinue ? btn('Continue', o.onContinue, { cls: 'primary' }) : null,
      btn('New Game', o.onNew, { cls: o.canContinue ? '' : 'primary' }),
      o.hasSaves ? btn('Load Game', o.onLoad) : null,
      btn('Co-op', o.onCoop),
      btn('Settings', o.onSettings),
      h('p', { class: 'sync-line muted' }, o.syncText)));
}

/** One saved solo game, as the Load Game list shows it. */
export interface SlotView { n: number; empty: boolean; title?: string; detail?: string; when?: string }

function slotRow(v: SlotView, actions: HTMLElement[]): HTMLElement {
  return h('li', { class: `save-slot ${v.empty ? 'empty' : ''}` },
    h('div', { class: 'slot-num display' }, String(v.n)),
    h('div', { class: 'slot-info' },
      h('b', null, v.empty ? 'Empty slot' : v.title ?? 'A game in progress'),
      v.detail ? h('div', { class: 'small' }, v.detail) : null,
      v.when ? h('div', { class: 'small muted' }, v.when) : null),
    h('div', { class: 'slot-actions' }, ...actions));
}

/** Load Game: the three save slots, each with Load and Delete (Delete asks first; it can't be undone). */
export function loadGameScreen(slots: SlotView[], o: { onLoad(n: number): void; onDelete(n: number): void; onBack(): void }): HTMLElement {
  return panel('Load Game',
    h('ul', { class: 'save-slots' }, ...slots.map((v) => slotRow(v, v.empty ? [] : [
      btn('Load', () => o.onLoad(v.n), { cls: 'primary' }),
      btn('Delete', () => o.onDelete(v.n), { cls: 'danger' }),
    ]))),
    h('div', { class: 'row' }, btn('Back', o.onBack)));
}

/** New Game when every slot is used: pick the save to replace. */
export function pickSlotScreen(slots: SlotView[], o: { onPick(n: number): void; onBack(): void }): HTMLElement {
  return panel('New Game',
    h('p', null, 'All three save slots are in use. Choose one to replace with your new game.'),
    h('ul', { class: 'save-slots' }, ...slots.map((v) => slotRow(v, [btn(v.empty ? 'Use' : 'Replace', () => o.onPick(v.n))]))),
    h('div', { class: 'row' }, btn('Back', o.onBack)));
}

/** A yes/no question over the current screen. */
export function confirmModal(title: string, text: string, yes: string, onYes: () => void, onNo: () => void): HTMLElement {
  return h('div', { class: 'modal-back', 'data-esc': '1' }, h('div', { class: 'card parchment confirm', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': title },
    h('h2', { class: 'display' }, title), h('p', null, text),
    h('div', { class: 'row' }, btn(yes, onYes, { cls: 'danger' }), btn('Cancel', onNo, { cls: 'primary' }))));
}

/** Co-op: host a table, join one by code, or go to your friends (invite them / join theirs). */
export function coopScreen(o: { onHost(): void; onJoin(code: string): void; onFriends(): void; onBack(): void; error?: string }): HTMLElement {
  const input = h('input', { type: 'text', class: 'code-input', maxlength: 8, placeholder: 'CODE', 'aria-label': 'Room code', autocomplete: 'off' });
  const form = h('form', { class: 'row coop-join' }, input, h('button', { type: 'submit', class: 'btn' }, 'Join'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = input.value.trim().toUpperCase();
    if (code) o.onJoin(code);
  });
  return panel('Co-op',
    h('p', { class: 'muted' }, 'Play with up to 3 friends online. You need a free account; solo never does.'),
    h('section', { class: 'coop-part' }, h('h2', null, 'Host a game'),
      h('p', { class: 'small muted' }, 'Open a table, pick the campaign and invite friends (or share the code).'),
      btn('Host a game', o.onHost, { cls: 'primary' })),
    h('section', { class: 'coop-part' }, h('h2', null, 'Join a game'),
      h('p', { class: 'small muted' }, 'Type the code your host gave you, or join a friend from Friends.'), form,
      o.error ? h('p', { class: 'error' }, o.error) : null),
    h('div', { class: 'row' }, btn('Friends', o.onFriends), btn('Back', o.onBack)));
}

// ---------------------------------------------------------------------------------------------------------------

function slider(label: string, value: number, min: number, max: number, step: number, on: (v: number) => void, fmt = (v: number) => `${Math.round(v * 100)}%`): HTMLElement {
  const out = h('span', { class: 'val' }, fmt(value));
  const input = h('input', { type: 'range', min, max, step, value: String(value), 'aria-label': label });
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = fmt(v);
    on(v);
  });
  return h('label', { class: 'field' }, h('span', null, label), input, out);
}

/** Microphone and speaker for voice chat (remembered on this device), as in Roleplay20's settings. */
function deviceFields(): HTMLElement {
  const box = h('div', { class: 'devices' });
  const draw = (): void => {
    const pick = (label: string, list: { id: string; label: string }[], cur: string, missing: boolean, on: (id: string) => void): HTMLElement => {
      const sel = h('select', { 'aria-label': label },
        h('option', { value: '' }, 'Computer default'),
        ...list.map((d) => h('option', { value: d.id }, d.label))) as HTMLSelectElement;
      sel.value = cur;
      sel.addEventListener('change', () => on(sel.value));
      return h('label', { class: 'field' }, h('span', null, label), sel, missing ? h('span', { class: 'small muted' }, 'not plugged in: using the default') : null);
    };
    box.replaceChildren(...[
      inputPickSupported ? pick('Microphone', devices.inputs, devices.micMissing ? '' : devices.micId, devices.micMissing, chooseMic) : h('p', { class: 'small muted' }, 'This browser can’t list microphones.'),
      outputPickSupported ? pick('Voices play on', devices.outputs, devices.speakerMissing ? '' : devices.speakerId, devices.speakerMissing, chooseSpeaker) : null,
      inputPickSupported && !devices.named ? h('button', { type: 'button', class: 'btn small', onclick: () => void allowDeviceNames() }, 'Show device names (asks for the mic)') : null,
    ].filter((x): x is HTMLElement => !!x));
  };
  draw();
  const off = onDevicesChange(() => (box.isConnected ? draw() : off()));
  void refreshDevices();
  return box;
}

function toggle(label: string, value: boolean, on: (v: boolean) => void): HTMLElement {
  const input = h('input', { type: 'checkbox', checked: value });
  input.addEventListener('change', () => on(input.checked));
  return h('label', { class: 'field check' }, input, h('span', null, label));
}

function choice<T extends string>(label: string, value: T, opts: [T, string][], on: (v: T) => void): HTMLElement {
  const group = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
  const draw = (cur: T): void => {
    group.replaceChildren(...opts.map(([v, text]) => h('button', {
      type: 'button', class: `btn small ${v === cur ? 'on' : ''}`, role: 'radio', 'aria-checked': String(v === cur),
      onclick: () => { on(v); draw(v); },
    }, text)));
  };
  draw(value);
  return h('div', { class: 'field' }, h('span', null, label), group);
}

export function settingsScreen(s: Settings, change: (patch: Partial<Settings>) => void, onBack: () => void,
  more?: { onHowTo(): void; onAvatar(): void; onAccount(): void }): HTMLElement {
  const pttBtn = h('button', { type: 'button', class: 'btn small' }, keyLabel(s.pushToTalk));
  let listening = false;
  pttBtn.addEventListener('click', () => {
    if (listening) return;
    listening = true;
    // the app's own key handling (Esc, emotes, push to talk) stands aside while this is set
    document.documentElement.dataset.keyCapture = '1';
    pttBtn.textContent = 'Press a key… (Esc = open mic)';
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault();
      e.stopImmediatePropagation();
      window.removeEventListener('keydown', onKey, true);
      // keep the flag until this key is released so its keyup doesn't reach the game either
      window.addEventListener('keyup', () => delete document.documentElement.dataset.keyCapture, { once: true, capture: true });
      listening = false;
      const code = e.code === 'Escape' ? null : e.code;
      change({ pushToTalk: code });
      pttBtn.textContent = keyLabel(code);
    };
    window.addEventListener('keydown', onKey, true);
  });
  return panel('Settings',
    more ? h('div', { class: 'row settings-links' }, btn('How to play', more.onHowTo), btn('Your avatar', more.onAvatar), btn('Account', more.onAccount)) : null,
    h('div', { class: 'form' },
      slider('Master volume', s.master, 0, 1, 0.05, (v) => change({ master: v })),
      slider('Music volume', s.music, 0, 1, 0.05, (v) => change({ music: v })),
      slider('Voice volume', s.voice, 0, 1, 0.05, (v) => change({ voice: v })),
      deviceFields(),
      h('div', { class: 'field' }, h('span', null, 'Push to talk'), pttBtn,
        h('button', { type: 'button', class: 'btn small', onclick: () => { change({ pushToTalk: null }); pttBtn.textContent = keyLabel(null); } }, 'Use open mic')),
      slider('Mouse look sensitivity', s.lookSensitivity, 0.2, 3, 0.1, (v) => change({ lookSensitivity: v }), (v) => `${v.toFixed(1)}×`),
      toggle('Invert look up/down', s.invertPitch, (v) => change({ invertPitch: v })),
      choice('Graphics', s.quality, [['low', 'Fast'], ['high', 'Pretty']], (v) => change({ quality: v })),
      toggle('Throw dice by hand', s.handThrow, (v) => change({ handThrow: v })),
      toggle('Reduce motion', s.reducedMotion, (v) => change({ reducedMotion: v })),
      choice('Text size', s.textSize, [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']], (v) => change({ textSize: v }))),
    h('div', { class: 'row' }, btn('Back', onBack, { cls: 'primary' })));
}

// ---------------------------------------------------------------------------------------------------------------

export interface AccountOpts {
  user: { name: string; email?: string } | null;
  status: string;
  onSubmit(email: string, password: string, create: boolean, name: string): Promise<void>;
  onSignOut(): Promise<void>;
  onBack(): void;
}

export function accountScreen(o: AccountOpts): HTMLElement {
  const msg = h('p', { class: 'muted', 'aria-live': 'polite' }, o.status);
  if (o.user) {
    return panel('Account',
      h('p', null, `Signed in as ${o.user.name}${o.user.email ? ` (${o.user.email})` : ''}.`), (msg.classList.add('sync-line'), msg),
      h('p', { class: 'muted' }, 'One Shoallhell account works across all of these games. Your avatar, settings and totals sync to it.'),
      h('div', { class: 'row' }, btn('Sign out', () => void o.onSignOut().then(o.onBack)), btn('Back', o.onBack, { cls: 'primary' })));
  }
  let create = false;
  const email = h('input', { type: 'email', autocomplete: 'email', placeholder: 'you@example.com', 'aria-label': 'Email' });
  const pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Password', 'aria-label': 'Password' });
  const name = h('input', { type: 'text', autocomplete: 'nickname', placeholder: 'Display name', 'aria-label': 'Display name', style: 'display:none' });
  const submit = h('button', { type: 'submit', class: 'btn primary' }, 'Sign in');
  const swap = h('button', { type: 'button', class: 'btn' }, 'I need an account');
  swap.addEventListener('click', () => {
    create = !create;
    name.style.display = create ? '' : 'none';
    submit.textContent = create ? 'Create account' : 'Sign in';
    swap.textContent = create ? 'I already have one' : 'I need an account';
    pass.autocomplete = create ? 'new-password' : 'current-password';
  });
  const form = h('form', { class: 'form' }, email, pass, name, h('div', { class: 'row' }, submit, swap));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    msg.textContent = create ? 'Creating your account…' : 'Signing in…';
    submit.disabled = true;
    o.onSubmit(email.value.trim(), pass.value, create, name.value.trim())
      .then(() => o.onBack())
      .catch((err: Error) => { msg.textContent = err.message || 'That did not work.'; submit.disabled = false; });
  });
  return panel('Account',
    h('p', { class: 'muted' }, 'Optional. Sign in to keep your avatar and totals on every device. You can always play without an account.'),
    form, msg, h('div', { class: 'row' }, btn('Back', o.onBack)));
}

export function joinScreen(onJoin: (code: string) => void, onBack: () => void, error = ''): HTMLElement {
  const input = h('input', { type: 'text', class: 'code-input', maxlength: 8, placeholder: 'CODE', 'aria-label': 'Room code', autocomplete: 'off' });
  const form = h('form', { class: 'form' }, input, h('div', { class: 'row' }, h('button', { type: 'submit', class: 'btn primary' }, 'Join'), btn('Back', onBack)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = input.value.trim().toUpperCase();
    if (code) onJoin(code);
  });
  setTimeout(() => input.focus(), 0);
  return panel('Join a table', h('p', null, 'Type the code your host gave you.'), form, error ? h('p', { class: 'error' }, error) : null);
}

// ---------------------------------------------------------------------------------------------------------------
// Lobby

export interface LobbyPlayer { seat: number; name: string; look: AvatarLook; pick: string | null; connected: boolean; me: boolean }

export interface LobbyOpts {
  online: boolean;
  isHost: boolean; // or solo
  code: string | null;
  campaigns: CampaignDef[];
  campaign: string;
  mode: GameMode;
  wanderers: WandererDef[];
  content: Content | null; // for trait and item names
  players: LobbyPlayer[];
  canStart: boolean;
  startHint: string;
  onCampaign(id: string): void;
  onMode(m: GameMode): void;
  onPick(id: string): void;
  onStart(): void;
  onLeave(): void;
  /** the "Invite friends" box (online lobbies) */
  invite?: HTMLElement | null;
}

export function sigilBadge(s: string): HTMLElement {
  return withDetail(h('span', { class: 'sigil', style: `--c:${SIGIL_COLORS[s as keyof typeof SIGIL_COLORS] ?? '#888'}`, 'aria-label': sigilName(s as never) }, s), () => sigilDetail(s as Sigil));
}

export function lobbyScreen(o: LobbyOpts): HTMLElement {
  const campaigns = h('div', { class: 'cards campaigns', role: 'radiogroup', 'aria-label': 'Campaign' },
    ...o.campaigns.map((c) => {
      const on = c.id === o.campaign;
      return h('button', {
        type: 'button', class: `card parchment campaign ${on ? 'on' : ''}`, role: 'radio', 'aria-checked': String(on), disabled: !o.isHost && !on,
        onclick: () => o.isHost && o.onCampaign(c.id),
      },
        h('h3', { class: 'display' }, c.title),
        h('p', null, c.blurb),
        h('div', { class: 'factions' }, ...c.factions.map((f, i) => h('span', { class: 'faction', style: `--c:${hex(f.color)}` }, f.name, i === 0 ? h('em', null, ' vs ') : null))));
    }));
  const modes = o.online
    ? h('div', { class: 'field' }, h('span', null, 'Mode'),
      h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Mode' },
        ...([['rivals', 'Rivals: first to their own goal'], ['team', 'Team: pool your influence']] as [GameMode, string][]).map(([m, text]) =>
          h('button', { type: 'button', class: `btn small ${o.mode === m ? 'on' : ''}`, role: 'radio', 'aria-checked': String(o.mode === m), disabled: !o.isHost, onclick: () => o.onMode(m) }, text))))
    : null;
  const taken = new Map<string, LobbyPlayer>();
  for (const p of o.players) if (p.pick) taken.set(p.pick, p);
  const me = o.players.find((p) => p.me);
  const wanderers = h('div', { class: 'cards wanderers', role: 'radiogroup', 'aria-label': 'Wanderer' },
    ...o.wanderers.map((w) => {
      const by = taken.get(w.id);
      const mine = !!by && by.me;
      const trait = o.content?.traits[w.trait];
      const gear = w.gear.map((g) => o.content?.items[g]?.name ?? g).join(', ');
      const card = h('button', {
        type: 'button', class: `card parchment wanderer ${mine ? 'on' : ''}`, role: 'radio', 'aria-checked': String(mine),
        disabled: !!by && !mine, onclick: () => o.onPick(w.id),
      },
        h('div', { class: 'portrait', style: `--c:${hex(w.look.color)}` }, w.name.slice(0, 1)),
        h('h3', { class: 'display' }, w.name, ' ', sigilBadge(w.sigil)),
        h('p', { class: 'species' }, w.species),
        h('p', { class: 'small' }, w.text),
        h('p', { class: 'small' }, h('b', null, trait?.name ?? w.trait), trait ? `: ${trait.text}` : ''),
        h('p', { class: 'small wgear' }, h('b', null, 'Gear: '), gear || 'none'),
        by && !mine ? h('p', { class: 'taken' }, `Taken by ${by.name}`) : null,
        h('p', { class: 'small muted hover-hint' }, 'Hover for full details'));
      // the detail sits on a wrapper so it also works on a taken (disabled) card
      const content = o.content;
      return content ? withDetail(h('div', { class: 'wcard-wrap' }, card), () => wandererDetail(w, content)) : card;
    }));
  const seats = h('ul', { class: 'seats' }, ...o.players.map((p) => {
    const w = o.wanderers.find((x) => x.id === p.pick);
    return h('li', { class: p.connected ? '' : 'gone' }, h('span', { class: 'dot', style: `--c:${hex(p.look.tokenColor)}` }), `${p.name}${p.me ? ' (you)' : ''}`, h('span', { class: 'muted' }, w ? ` · ${w.name}` : ' · choosing…'));
  }));
  return h('div', { class: 'screen lobby-screen' }, h('div', { class: 'panel wood lobby' },
    h('div', { class: 'lobby-head' },
      h('h1', { class: 'display' }, o.online ? 'Gather at the table' : 'A table for one'),
      o.code ? h('div', { class: 'code' }, 'Room code ', h('strong', null, o.code),
        btn('Copy', () => void navigator.clipboard?.writeText(o.code ?? ''), { cls: 'small' })) : null),
    o.invite ?? null,
    h('h2', null, '1. Choose a campaign'), campaigns,
    modes ? h('h2', null, '2. Choose how to win') : null, modes,
    h('h2', null, `${o.online ? '3' : '2'}. Choose your wanderer${me?.pick ? '' : ' (no two the same)'}`), wanderers,
    o.online ? seats : null,
    h('div', { class: 'row end' },
      h('span', { class: 'muted' }, o.startHint),
      btn('Leave', o.onLeave),
      o.isHost ? btn('Start', o.onStart, { cls: 'primary', disabled: !o.canStart }) : null)));
}

// ---------------------------------------------------------------------------------------------------------------

export interface OverRow { seat: number; name: string; wanderer: string; influence: number; agendas: { title: string; text: string; now: number }[]; revealed: string | null }

export function gameOverScreen(g: GameState, c: Content, rows: OverRow[], winners: number[], reason: string, mySeat: number, onMenu: () => void): HTMLElement {
  const side = endingSide(g.power);
  const ending = c.campaign.endings.find((e) => e.side === side) ?? c.campaign.endings.find((e) => e.side === 'none') ?? c.campaign.endings[0];
  const won = winners.includes(mySeat);
  const names = winners.map((s) => rows.find((r) => r.seat === s)?.name ?? `Seat ${s + 1}`);
  return h('div', { class: 'screen over-screen' }, h('div', { class: 'panel wood over' },
    h('h1', { class: 'display' }, won ? 'Victory!' : names.length ? `${names.join(' & ')} ${names.length > 1 ? 'win' : 'wins'}` : 'The wasteland wins'),
    h('p', { class: 'muted' }, reason),
    ending ? h('div', { class: 'card parchment ending' },
      h('h3', { class: 'display' }, side === 'none' ? 'An uneasy balance' : `${c.campaign.factions[side].name} prevail`),
      h('p', null, ending.text)) : null,
    h('table', { class: 'scores' },
      h('thead', null, h('tr', null, h('th', null, 'Wanderer'), h('th', null, 'Influence'), h('th', null, 'Agendas'))),
      h('tbody', null, ...rows.map((r) => h('tr', { class: winners.includes(r.seat) ? 'win' : '' },
        h('td', null, h('b', null, r.name), h('div', { class: 'muted' }, r.wanderer)),
        h('td', { class: 'num' }, String(r.influence)),
        h('td', null, ...r.agendas.map((a) => h('div', { class: 'agenda-line', title: a.text }, `${a.title}: ${a.now}`)))))),
    ),
    h('div', { class: 'row' }, btn('Back to the menu', onMenu, { cls: 'primary' }))));
}

export interface VoiceRow { seat: number; name: string; volume: number; state: string }

export function pauseMenu(o: {
  onResume(): void; onSettings(): void; onHowTo(): void; onLeave(): void; online: boolean;
  voices?: VoiceRow[]; onVoiceVolume?: (seat: number, v: number) => void;
}): HTMLElement {
  return h('div', { class: 'modal-back', 'data-esc': '1' }, h('div', { class: 'panel wood pause', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused' },
    h('h2', { class: 'display' }, o.online ? 'Menu' : 'Paused'),
    btn('Resume', o.onResume, { cls: 'primary' }),
    btn('How to play', o.onHowTo),
    btn('Settings', o.onSettings),
    btn(o.online ? 'Leave the table' : 'Save and leave', o.onLeave),
    o.voices?.length ? h('div', { class: 'voices' }, h('h3', null, 'Voices'),
      ...o.voices.map((v) => slider(`${v.name}${v.state === 'connected' ? '' : v.state === 'failed' ? ' (can’t connect)' : ' (connecting…)'}`, v.volume, 0, 1, 0.05, (x) => o.onVoiceVolume?.(v.seat, x)))) : null,
    h('p', { class: 'muted small' }, o.online ? 'The game carries on while this menu is open.' : 'Your game is saved after every action.')));
}

export function chooseSaveModal(local: { progress: number; updated: number }, cloud: { progress: number; updated: number }, done: (k: 'local' | 'cloud') => void): HTMLElement {
  const when = (t: number): string => (t ? new Date(t).toLocaleString() : 'never');
  return h('div', { class: 'modal-back' }, h('div', { class: 'card parchment', role: 'dialog', 'aria-modal': 'true' },
    h('h2', { class: 'display' }, 'Which save should we keep?'),
    h('p', null, 'This computer and your account both have progress. The other one is kept as a backup on this computer.'),
    h('div', { class: 'row' },
      btn(`This computer (${local.progress} games, ${when(local.updated)})`, () => done('local')),
      btn(`Your account (${cloud.progress} games, ${when(cloud.updated)})`, () => done('cloud'), { cls: 'primary' }))));
}


// ---------------------------------------------------------------------------------------------------------------
// How to play: the rules (docs/DESIGN.md) in plain words.

const HOWTO: [string, string[]][] = [
  ['The idea', [
    'You sit at a table with up to three friends (or alone). The map is a hand of face-down hex tiles. Wander it, take on encounters, finish quests and fight what lurks there.',
    'Your secret agenda cards score influence. Reach your goal before one of the two rising factions reaches the end of its track, then press Declare victory on your turn. You may wait for friends to reach theirs too, but if you drop below the goal you must climb back first.',
  ]],
  ['Your turn: 2 actions, in any mix', [
    `Move up to ${MOVE_SPACES} spaces: drag your piece or click a glowing spot. Every tile holds a few spaces, each with something on it (a city, wild or crypt encounters, a shop, or an enemy lair).`,
    `Ground: a red-bordered space is slow (entering costs ${SLOW_GROUND_COST} movement); a green-bordered space is Wildmagic ground (entering gives ${WILD_GROUND} Wildmagic). Point at a space to see what is on it.`,
    'Explore: click a dark tile next to you to flip it.',
    'Encounter: draw a card from the deck of the space you stand on (city, wild or crypt), if no enemy is there. Each one takes an action, so you can take two in a turn, even on the same space.',
    'Visit the market: on a shop space, draw a shop event. One of its choices is always to just shop.',
    'Quest: on a tile a quest asks for, open its next chapter.',
    'Fight: an enemy on your space, or one on a touching space if your weapon is ranged.',
    'Camp: heal 3 and become Well Rested: one extra reroll on any later roll, spent when used (camp again to get it back). After camping you can give items and glimmer to wanderers on your tile.',
    'Free, any time on your turn: drink a potion, equip an item, use a perk, reveal a faction agenda, end your turn.',
  ]],
  ['Rune dice', [
    'Throwing: the dice wait on the table in front of you. Press and hold on them to pick them up, move the mouse to shake them, then let go to throw (flick to throw harder). Space or the Throw button does it for you; turn off "Throw dice by hand" in Settings to have them roll on their own.',
    'You roll 3 dice. Each die has 2 blank sides, 3 sides with one gold star and 1 side with two stars; a starred side shows a little figure with the body parts it strikes painted in.',
    'Skill test: count the stars against the stars needed.',
    'Fight: each enemy shows which body parts you can hit (point at it on the board). A die deals its stars to the enemy if a part it strikes is one the enemy can take (two matching parts still deal its stars once). You need as many stars as the enemy’s level (+1 if armored); its HP bar shows over it while you fight. Some weapons make every die strike an extra part.',
    'Every star you roll also hurts you: each one deals the enemy’s level in damage, and each point of armor blocks one star. Blanks do nothing to anyone. So aim for just enough stars to win. An enemy that survives is back to full HP next fight.',
    'Sigils you hold give rerolls: click dice on the table to choose them (they glow), then press and hold on one to pick the chosen dice up, shake and throw them again. Press Accept and the blows play out on the board.',
  ]],
  ['Health and Wildmagic', [
    'Damage and Wildmagic fill the same bar. When it is full you collapse: you lose your unequipped items, all damage heals, and you wake at the start tile. The blow that dropped you adds no Wildmagic.',
    'Wild enemies deal their normal damage, and each attack that hurts you also gives 1 Wildmagic.',
    'Ward on apparel and trinkets cancels some Wildmagic.',
  ]],
  ['Growing stronger', [
    'Experience fills the pips under your health. When they fill, choose a new sigil (or pick one you already hold to choose one of three perks).',
    'In the market you can buy or sell as many items as its level (1 near the start, up to 4 on the border), equipped gear included; starting gear sells for 2. Your pack holds 3 items.',
    'Encounters have a level from 1 (by the start) to 4 (the far border): out there glimmer rewards are multiplied by the level, and from level 3 tests need one more star and wounds and XP are 1 bigger. Point at a tile to see its level.',
    'XP: you need one XP per sigil you hold, plus one, to gain the next sigil (one sigil: 2 XP; four: 5).',
  ]],
  ['The end of each round', [
    'An omen card wakes some enemies; awake enemies attack or move toward the nearest wanderer.',
    'Faction omens push that faction up its track. Power events fire as the factions rise.',
  ]],
  ['Winning', [
    `Influence is the total of your agenda cards. Solo: reach ${SOLO_GOAL}. Rivals: everyone races for their own goal. Team: everyone pools influence toward one goal.`,
    'If a faction reaches the end of its track first, the game ends: only those at their goal win.',
    'Revealing a faction agenda pledges you to that faction: its enemies leave you alone.',
  ]],
  ['Around the table', [
    'Hold the right mouse button to look around; right click a tile or space to ping it for everyone; wheel, Z or a double click to zoom; Esc for the menu.',
    'Keys 1 to 8 (or the Emotes button) to emote. Online, the mic button starts voice chat; you can set a push-to-talk key in Settings.',
  ]],
];

export function howToPlayScreen(onBack: () => void): HTMLElement {
  return h('div', { class: 'screen howto-screen' }, h('div', { class: 'panel wood howto' },
    h('h1', { class: 'display' }, 'How to play'),
    ...HOWTO.flatMap(([title, lines]) => [h('h2', null, title), h('ul', null, ...lines.map((l) => h('li', null, l)))]),
    h('div', { class: 'row' }, btn('Back', onBack, { cls: 'primary' }))));
}
