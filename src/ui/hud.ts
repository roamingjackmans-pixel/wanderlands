// The in-game HUD, rebuilt from GameState: your wanderer card, health bar, XP, sigils, gear, agendas, quests, the
// faction track, whose turn it is, the other players, the log, the action bar, emotes, mic and zoom.
import { MOVE_SPACES } from '../data/balance';
import { itemDetail, perkDetail, perkRuleText, sigilDetail, traitRuleText, wandererDetail, withDetail } from './details';
import type { Action, Emote, GameState, Hex, PlayerState, Pos } from '../core/types';
import { SIGILS } from '../core/types';
import type { Content } from '../data';
import { append, btn, h, hex } from './dom';
import { sigilBadge } from './menus';
import { keyLabel } from './profile';
import {
  agendaPointsNow, agendaRuleText, effectsText, healthSegments, hpLeft, nextPowerEvents, sigilName, SIGIL_COLORS, trackFrac, xpPips,
} from './words';

export const EMOTES: { e: Emote; label: string; icon: string }[] = [
  { e: 'smack', label: 'Smack the table', icon: '✊' },
  { e: 'wave', label: 'Wave', icon: '👋' },
  { e: 'thumbs', label: 'Thumbs up', icon: '👍' },
  { e: 'facepalm', label: 'Facepalm', icon: '🤦' },
  { e: 'cheer', label: 'Cheer', icon: '🙌' },
  { e: 'shrug', label: 'Shrug', icon: '🤷' },
  { e: 'point', label: 'Point', icon: '👉' },
  { e: 'laugh', label: 'Laugh', icon: '😂' },
];

export interface Avail {
  move: Pos[];
  explore: Hex[];
  encounter: ('wild' | 'town' | 'crypt')[];
  quests: string[];
  fight: number[];
  camp: boolean;
  /** a shop is on your space: Visit the market */
  shop?: boolean;
  /** an unallied enemy shares your space (no camp, market, encounters or quests) */
  blocked?: boolean;
  /** at or past the goal: you may end the game now */
  victory?: boolean;
}

export interface HudCtx {
  g: GameState;
  /** Actions and movement left in the newest state (it can run ahead of `g` while that state's events play). */
  live?: { actionsLeft: number; moveLeft: number };
  c: Content;
  mySeat: number;
  xpNeed: number;
  influenceOf(seat: number): number;
  goal: number;
  teamInfluence: number | null;
  /** the action bar choices when it is your turn and nothing is pending; null otherwise */
  avail: Avail | null;
  enemyLevel(kind: string): number;
  online: boolean;
  /** 'nomic': voice is on but listen-only (mic blocked or missing) */
  mic: 'off' | 'live' | 'muted' | 'nomic';
  ptt: string | null;
  busy: boolean;
  emoteOpen: boolean;
  /** wanderers on your space you could ask to trade items with (seat + name) */
  tradeWith: { seat: number; name: string }[];
  /** your agenda cards spread out large to read (click your hand) */
  agendaOpen: boolean;
  zoom: number | null; // null: the table has no zoom
  /** game seats whose player dropped: 'away' (waiting for them) or 'bot' (a bot plays for them until they are back) */
  away: Map<number, 'away' | 'bot'>;
  /** which side panels are folded away */
  fold: { quests: boolean; log: boolean; track: boolean };
  /** the trade panel (after camping, with wanderers on your tile); null when no trade is possible */
  trade: TradeView | null;
  /** the first-game tip on show, or null */
  tip: { text: string; step: number; total: number } | null;
  act(a: Action): void;
  emote(e: Emote): void;
  toggleEmotes(): void;
  setAgendaView(open: boolean): void;
  micClick(): void;
  menu(): void;
  setZoom(t: number): void;
  toggleFold(k: 'quests' | 'log' | 'track'): void;
  setTrade(open: boolean, target?: number): void;
  tipNext(): void;
  tipSkip(): void;
}

export interface TradeView {
  open: boolean;
  /** the seat you are giving to */
  target: number;
  targets: { seat: number; name: string; packFull: boolean }[];
}

const DECK_LABEL = { wild: 'Wild encounter', town: 'Town encounter', crypt: 'Crypt encounter' } as const;

export function healthBar(p: Pick<PlayerState, 'maxHp' | 'damage' | 'wild'>, small = false): HTMLElement {
  const segs = healthSegments(p.maxHp, p.damage, p.wild);
  return h('div', {
    class: `hp ${small ? 'small' : ''}`, role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': p.maxHp, 'aria-valuenow': hpLeft(p),
    'aria-label': `Health ${hpLeft(p)} of ${p.maxHp}: ${p.damage} damage, ${p.wild} Wildmagic`,
    title: `${hpLeft(p)} of ${p.maxHp} left · ${p.damage} damage · ${p.wild} Wildmagic`,
  }, ...segs.map((s) => h('i', { class: s })));
}

function nameOf(g: GameState, c: Content, seat: number): string {
  const p = g.players[seat];
  return p ? p.name || c.wanderers[p.wanderer]?.name || `Seat ${seat + 1}` : `Seat ${seat + 1}`;
}

function itemSlot(c: Content, id: string | null, label: string, onclick?: () => void): HTMLElement {
  const it = id ? c.items[id] : null;
  const tip = it ? `${it.name}: ${it.text}${it.use ? ` (${effectsText(it.use, c)})` : ''}` : `${label}: empty`;
  // the hover detail sits on a wrapper: a disabled button gets no pointer events
  return withDetail(h('span', { class: 'slot-wrap', tabindex: it && !onclick ? 0 : undefined },
    h('button', { type: 'button', class: `slot ${it ? 'full' : 'empty'} ${it?.slot ?? ''}`, 'aria-label': tip, disabled: !onclick || !it, onclick: onclick ? () => onclick() : undefined },
      h('span', { class: 'slot-label' }, label), h('span', { class: 'slot-name' }, it ? it.name : '—'))), () => (it ? itemDetail(it) : null));
}

export function renderHud(x: HudCtx): HTMLElement {
  const { g, c, mySeat } = x;
  const live = x.live ?? { actionsLeft: g.actionsLeft, moveLeft: g.moveLeft ?? 0 };
  const me = g.players[mySeat];
  const myTurn = g.turn === mySeat;
  const pendingNone = g.pending.kind === 'none';
  const canAct = myTurn && pendingNone && !x.busy;
  // 'drawing': you owe an agenda draw; the log steps aside so the agenda pile (at your right hand) is in view to click
  const drawing = x.g.pending.kind === 'drawAgenda' && x.g.pending.player === x.mySeat;
  const root = h('div', { class: `hud ${x.busy ? 'busy' : ''} ${drawing ? 'drawing' : ''}` });
  if (!me) return root;
  const w = c.wanderers[me.wanderer];

  // --- your wanderer
  const pips = xpPips(me.xp, x.xpNeed);
  root.append(h('section', { class: 'me panel wood', 'aria-label': 'Your wanderer' },
    h('div', { class: 'me-head' },
      withDetail(h('div', { class: 'me-who', tabindex: 0, 'aria-label': `${w?.name ?? me.name}: hover for details` },
        h('div', { class: 'portrait', style: `--c:${hex(w?.look.color ?? 0x888888)}` }, (w?.name ?? '?').slice(0, 1)),
        h('div', { class: 'me-id' }, h('div', { class: 'display name' }, w?.name ?? me.name), h('div', { class: 'muted small' }, `${me.name} · ${w?.species ?? ''}`))),
      () => (w ? wandererDetail(w, c) : null)),
      h('div', { class: 'glimmer', title: 'Glimmer' }, h('span', { class: 'coin' }), h('span', { class: 'num' }, String(me.glimmer)))),
    healthBar(me),
    h('div', { class: 'xp', title: `XP ${me.xp} of ${x.xpNeed} to the next sigil` }, h('span', { class: 'small' }, 'XP'), ...pips.map((on) => h('i', { class: on ? 'on' : '' }))),
    h('div', { class: 'sigils' }, ...SIGILS.map((s) => withDetail(h('span', { class: `sigil ${me.sigils.includes(s) ? 'held' : ''}`, style: `--c:${SIGIL_COLORS[s]}`, tabindex: 0, 'aria-label': `${sigilName(s)}${me.sigils.includes(s) ? '' : ' (not held)'}` }, s), () => sigilDetail(s, me.sigils.includes(s))))),
    me.traits.length || me.perks.length || me.rested ? h('div', { class: 'traits small' },
      me.rested ? h('span', { class: 'tag rested', title: 'Well Rested (from camping): one extra reroll on your next roll that needs it. Spent when used; camp again to get it back.' }, 'Well Rested') : null,
      ...me.traits.map((t) => h('span', { class: 'tag', title: [c.traits[t]?.text, traitRuleText(c.traits[t]?.rule, c)].filter(Boolean).join('\n') }, c.traits[t]?.name ?? t)),
      ...me.perks.map((pk) => {
        const def = c.perks[pk];
        const usable = !!def && Array.isArray(def.effect);
        return withDetail(h('span', { class: 'slot-wrap inline' }, h('button', { type: 'button', class: 'tag perk', 'aria-label': def ? `${def.name}: ${perkRuleText(def)}` : pk, disabled: !canAct || !usable, onclick: () => x.act({ a: 'usePerk', perk: pk }) }, def?.name ?? pk)), () => (def ? perkDetail(def) : null));
      })) : null,
    h('div', { class: 'gear' },
      itemSlot(c, me.equipped.weapon, 'Weapon'),
      itemSlot(c, me.equipped.apparel, 'Apparel'),
      itemSlot(c, me.equipped.familiar, 'Familiar')),
    h('div', { class: 'gear inv', 'aria-label': 'Inventory' },
      ...[0, 1, 2].map((i) => {
        const id = me.inventory[i] ?? null;
        const it = id ? c.items[id] : null;
        const use = it ? (it.slot === 'potion' ? () => x.act({ a: 'usePotion', item: id! }) : it.slot === 'trinket' ? undefined : () => x.act({ a: 'equip', item: id! })) : undefined;
        return itemSlot(c, id, it?.slot === 'potion' ? 'Drink' : it && it.slot !== 'trinket' ? 'Equip' : 'Pack', myTurn && !x.busy ? use : undefined);
      }))));

  // --- agendas (secret hand)
  const revealable = !me.revealed;
  root.append(h('section', { class: 'agendas', 'aria-label': 'Your secret agendas' },
    h('div', { class: 'hand-label small' }, `Secret agendas (${me.agendas.length})`, me.agendas.length ? ' · click to read' : ''),
    h('div', {
      class: 'hand', title: me.agendas.length ? 'Click to spread your agenda cards out and read them' : '',
      // a click anywhere on the hand (not on a button) lays every card out large
      onclick: (ev: Event) => { if (me.agendas.length && !(ev.target as HTMLElement).closest('button')) x.setAgendaView(true); },
      onkeydown: (ev: KeyboardEvent) => { if ((ev.key === 'Enter' || ev.key === ' ') && me.agendas.length && !(ev.target as HTMLElement).closest('button')) { ev.preventDefault(); x.setAgendaView(true); } },
    }, ...me.agendas.map((id, i) => {
      const a = c.agendas[id];
      if (!a) return null;
      const now = agendaPointsNow(a, me, g);
      const faction = a.rule.k === 'faction';
      const off = i - (me.agendas.length - 1) / 2;
      return h('div', { class: `agenda card parchment ${me.revealed === id ? 'revealed' : ''}`, tabindex: 0, style: `--r:${(off * 6).toFixed(1)}deg; --y:${(Math.abs(off) * 5).toFixed(1)}px`, 'aria-label': `${a.title}: ${a.text}` },
        h('div', { class: 'display' }, a.title),
        h('div', { class: 'small' }, a.text),
        h('div', { class: 'small muted' }, agendaRuleText(a.rule, a.points, c)),
        h('div', { class: 'pts' }, `Now: ${now}`),
        me.revealed === id ? h('div', { class: 'small loyal' }, 'Loyalty revealed') : null,
        faction && revealable ? btn('Reveal loyalty', () => x.act({ a: 'revealAgenda', id }), { cls: 'small', disabled: x.busy, title: 'Show this faction agenda to everyone: some options need loyalty, and that faction’s enemies leave you be.' }) : null);
    }))));

  // --- top: turn + factions
  const camp = c.campaign;
  const next = nextPowerEvents(camp.powerEvents, g.power, g.firedPowerEvents);
  const scoreLine = g.mode === 'team'
    ? `Team influence ${x.teamInfluence ?? 0} / ${x.goal}`
    : `Your influence ${x.influenceOf(mySeat)} / ${x.goal}`;
  const tOpen = !x.fold.track;
  root.append(h('section', { class: `top panel wood ${tOpen ? '' : 'folded'}`, 'aria-label': 'Turn and factions' },
    h('div', { class: `turn ${myTurn ? 'mine' : ''}`, 'aria-live': 'polite' },
      myTurn ? 'Your turn' : `${nameOf(g, c, g.turn)}’s turn`,
      h('span', { class: 'muted small' }, ` · Round ${g.round}`),
      g.players.length > 1 ? h('span', { class: 'muted small first-player', title: 'Starts each round. Passes left each time the agenda deck runs out.' }, ` · First: ${nameOf(g, c, g.first)}`) : null,
      myTurn ? h('span', { class: 'actions-left' }, `Actions left: ${live.actionsLeft}`) : null,
      myTurn && live.moveLeft > 0 ? h('span', { class: 'move-left' }, ` · Movement left: ${live.moveLeft}`) : null,
      h('button', { type: 'button', class: 'fold-toggle', 'aria-expanded': String(tOpen), 'aria-label': tOpen ? 'Collapse the faction track' : 'Expand the faction track', title: tOpen ? 'Collapse' : 'Expand: influence and the faction track', onclick: () => x.toggleFold('track') }, tOpen ? '▴' : '▾')),
    tOpen ? h('div', { class: 'small score' }, scoreLine)
      : h('div', { class: 'small track-mini' }, ...camp.factions.flatMap((f, i) => [
        i ? h('span', { class: 'muted' }, ' – ') : null,
        h('span', { style: `color:${hex(f.color)}`, title: `${f.name}: ${g.power[i as 0 | 1]} of ${camp.trackLength}` }, `${f.short || f.name}: ${g.power[i as 0 | 1]}`)])),
    !tOpen ? null : h('div', { class: 'track' }, ...camp.factions.map((f, i) => {
      const side = i as 0 | 1;
      const ev = next[side];
      return h('div', { class: 'track-row', style: `--c:${hex(f.color)}`, title: f.text },
        h('span', { class: 'fname' }, f.short || f.name),
        h('div', { class: 'bar' },
          ...camp.powerEvents.filter((e) => e.side === side).map((e) => h('i', { class: 'mark', style: `left:${trackFrac(e.at, camp.trackLength) * 100}%`, title: `${e.title} at ${e.at}` })),
          h('b', { class: 'marker', style: `left:${trackFrac(g.power[side], camp.trackLength) * 100}%` })),
        h('span', { class: 'num' }, `${g.power[side]}/${camp.trackLength}`),
        h('span', { class: 'next small muted' }, ev ? `Next: ${ev.title} at ${ev.at}` : ''));
    }))));

  // --- other players
  const others = g.players.filter((p) => p.seat !== mySeat);
  root.append(h('section', { class: 'others', 'aria-label': 'Other players' },
    ...others.map((p) => {
      const pw = c.wanderers[p.wanderer];
      const rev = p.revealed ? c.agendas[p.revealed] : null;
      const revSide = rev?.rule.k === 'faction' ? rev.rule.side : null;
      const away = x.away.get(p.seat);
      return withDetail(h('div', { class: `chip panel wood ${g.turn === p.seat ? 'their-turn' : ''} ${away ? 'away' : ''}`, tabindex: 0 },
        h('span', { class: 'dot', style: `--c:${hex(pw?.look.color ?? 0x888888)}` }),
        h('div', null,
          h('div', { class: 'small cname' }, h('b', null, p.name), ` · ${pw?.name ?? ''}`,
            away ? h('span', { class: 'away-tag', title: away === 'bot' ? 'Disconnected: a bot is playing their turns until they come back' : 'Disconnected: waiting for them to come back' }, away === 'bot' ? ' (away · bot)' : ' (away)') : null),
          healthBar(p, true),
          h('div', { class: 'small muted' },
            g.mode === 'rivals' ? `${p.agendas.length} agendas` : `Influence ${x.influenceOf(p.seat)}`,
            ` · ${p.glimmer} glimmer`,
            revSide !== null ? h('span', { class: 'loyal-badge', style: `--c:${hex(camp.factions[revSide].color)}` }, ` ${camp.factions[revSide].short}`) : null))),
      () => (pw ? wandererDetail(pw, c) : null));
    }),
    h('div', { class: 'tools' },
      x.online ? btn(x.mic === 'off' ? '🎙 Mic off' : x.mic === 'muted' ? '🔇 Muted' : x.mic === 'nomic' ? '🔈 Listening' : x.ptt ? `🎙 Hold ${keyLabel(x.ptt)}` : '🎙 Live', x.micClick, {
        cls: `small mic ${x.mic}`, title: x.mic === 'nomic' ? 'Voice chat: no microphone, you can hear the table. Click to hang up.' : 'Voice chat' }) : null,
      btn('☺ Emotes', x.toggleEmotes, { cls: 'small', title: 'Emotes (keys 1–8)' }),
      x.zoom !== null ? zoomControl(x.zoom, x.setZoom) : null,
      btn('☰', x.menu, { cls: 'small', title: 'Menu (Esc)' }))));

  if (x.emoteOpen) {
    root.append(h('div', { class: 'emote-wheel', role: 'menu', 'aria-label': 'Emotes' },
      ...EMOTES.map((e, i) => {
        const ang = (i / EMOTES.length) * Math.PI * 2 - Math.PI / 2;
        return h('button', {
          type: 'button', class: 'emote', role: 'menuitem', title: `${e.label} (${i + 1})`, 'aria-label': `${e.label} (key ${i + 1})`,
          style: `left:calc(50% + ${Math.cos(ang) * 78}px); top:calc(50% + ${Math.sin(ang) * 78}px)`,
          onclick: () => x.emote(e.e),
        }, e.icon, h('small', null, String(i + 1)));
      })));
  }

  // --- quests
  const mine = g.quests.filter((q) => !q.done && !q.failed && (q.owner === null || q.owner === mySeat));
  mine.sort((a, b) => Number(!!c.quests[b.id]?.main) - Number(!!c.quests[a.id]?.main));
  const qOpen = !x.fold.quests;
  root.append(h('section', { class: `quests panel wood ${qOpen ? '' : 'folded'}`, 'aria-label': 'Quests' },
    h('button', { type: 'button', class: 'fold-head display', 'aria-expanded': String(qOpen), title: qOpen ? 'Hide quests' : 'Show quests', onclick: () => x.toggleFold('quests') },
      `Quests (${mine.length})`, h('span', { class: 'caret', 'aria-hidden': 'true' }, qOpen ? '▾' : '▸')),
    !qOpen ? null : mine.length ? null : h('p', { class: 'small muted' }, 'No quests yet. Encounters may start some.'),
    ...(!qOpen ? [] : mine).map((q) => {
      const def = c.quests[q.id];
      if (!def) return null;
      const objs = def.steps[q.step] ?? [];
      return h('div', { class: `quest ${def.main ? 'main' : ''}` },
        h('div', { class: 'qtitle' }, def.main ? '★ ' : '', def.title),
        ...objs.map((o) => {
          const where = o.at ? whereNote(o.text, g, c, o.at) : '';
          return h('div', { class: 'small obj' }, o.text, where ? h('span', { class: 'muted' }, ` (${where})`) : null);
        }));
    })));

  // --- log
  const lOpen = !x.fold.log;
  const lines = h('div', { class: 'log-lines', 'aria-live': 'polite' },
    ...g.log.slice(lOpen ? -40 : -1).map((l) => h('div', { class: `small ${l.seat === mySeat ? 'mine' : ''}` }, l.text)));
  root.append(h('section', { class: `log panel wood ${lOpen ? '' : 'folded'}`, 'aria-label': 'Log' },
    h('button', { type: 'button', class: 'fold-head display', 'aria-expanded': String(lOpen), title: lOpen ? 'Hide the log' : 'Show the log', onclick: () => x.toggleFold('log') },
      'Log', h('span', { class: 'caret', 'aria-hidden': 'true' }, lOpen ? '▾' : '▸')),
    lines));
  if (lOpen) requestAnimationFrame(() => (lines.scrollTop = lines.scrollHeight));

  // --- action bar
  const bar = h('section', { class: 'actionbar panel wood', 'aria-label': 'Actions' });
  if (canAct && x.avail) {
    const a = x.avail;
    const out = live.actionsLeft <= 0;
    append(bar, [
      h('span', { class: 'actions-left' }, `Actions left: ${live.actionsLeft}`),
      live.moveLeft > 0 ? h('span', { class: 'move-left' }, `Movement left: ${live.moveLeft} (click a space)`) : null,
      ...a.encounter.map((d) => btn(DECK_LABEL[d], () => x.act({ a: 'encounter', deck: d }), { disabled: out })),
      ...a.quests.map((q) => btn(`Quest: ${c.quests[q]?.title ?? q}`, () => x.act({ a: 'quest', questId: q }), { disabled: out, cls: c.quests[q]?.main ? 'gold' : '' })),
      ...a.fight.map((uid) => {
        const e = g.enemies.find((n) => n.uid === uid);
        const def = e ? c.enemies[e.kind] : null;
        return btn(`Fight ${def?.name ?? 'enemy'}${e ? ` (level ${x.enemyLevel(e.kind)})` : ''}`, () => x.act({ a: 'fight', enemy: uid }), { disabled: out, cls: 'danger' });
      }),
      a.shop ? btn('Visit the market', () => x.act({ a: 'shop' }), { disabled: out, title: 'Visit the market on this space (an action): something is always going on there, and one choice is to just shop. Buy or sell as many items as the market level.' }) : null,
      a.camp ? btn('Camp', () => x.act({ a: 'camp' }), { disabled: out, title: 'Rest: recover 3 health, become Well Rested (one extra reroll on a later roll), and trade with wanderers here' }) : null,
      x.trade ? btn('Give', () => x.setTrade(!x.trade!.open), { cls: x.trade.open ? 'on' : '', title: 'Give items or glimmer to a wanderer on your tile (free while camping)' }) : null,
      ...tradeButtons(x),
      a.victory ? btn('Declare victory', () => x.act({ a: 'declareVictory' }), { cls: 'gold', title: 'You have reached the goal: end the game now, or keep playing (wait for others to get there too). If you drop below it you must climb back first.' }) : null,
      btn('End turn', () => x.act({ a: 'endTurn' }), { cls: out ? 'primary' : '' }),
      a.blocked ? h('span', { class: 'hint small blocked-note' }, 'An enemy shares your space: no camp, market, encounters or quests until you fight it or move away.') : null,
      h('span', { class: 'hint small muted' }, a.move.length || a.explore.length ? `Drag your piece or click a glowing gold spot to move (${MOVE_SPACES} movement per move action); click a blue-ringed dark tile to explore. Wheel or Z to zoom.` : 'Wheel or Z to zoom.')]);
  } else if (myTurn && !pendingNone && (!('player' in g.pending) || g.pending.player === x.mySeat)) {
    bar.append(h('span', { class: 'small muted' }, drawing ? 'Click the glowing agenda pile by your right hand to draw.' : 'Finish the card in front of you.'));
  } else {
    const waitFor = !pendingNone && 'player' in g.pending ? g.pending.player : g.turn;
    bar.append(...tradeButtons(x), h('span', { class: 'small muted' }, `Waiting for ${nameOf(g, c, waitFor)}… Hold right mouse to look around · Wheel or Z to zoom · 1–8 to emote`));
  }
  root.append(bar);
  const tr = g.trade;
  if (tr && (tr.from === mySeat || tr.to === mySeat)) root.append(itemTradePanel(x));
  if (x.trade?.open && canAct) root.append(tradePanel(x, x.trade));
  if (x.tip) {
    const t = x.tip;
    root.append(h('aside', { class: 'tip parchment', role: 'note', 'aria-label': 'Tip' },
      h('div', { class: 'small muted' }, `Tip ${t.step + 1} of ${t.total}`),
      h('p', null, t.text),
      h('div', { class: 'row' },
        btn(t.step + 1 < t.total ? 'Next tip' : 'Got it', x.tipNext, { cls: 'small primary' }),
        t.step + 1 < t.total ? btn('No more tips', x.tipSkip, { cls: 'small' }) : null)));
  }
  if (x.agendaOpen && me.agendas.length) {
    root.append(h('div', { class: 'overlay agenda-view', onclick: (ev: Event) => { if (ev.target === ev.currentTarget) x.setAgendaView(false); } },
      h('div', { class: 'agenda-spread', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your secret agendas' },
        h('h2', { class: 'display' }, 'Your secret agendas'),
        h('div', { class: 'agenda-row' }, ...me.agendas.map((id) => {
          const a = c.agendas[id];
          if (!a) return null;
          return h('div', { class: `agenda-big card parchment ${me.revealed === id ? 'revealed' : ''}` },
            h('div', { class: 'display' }, a.title),
            h('p', { class: 'flavor' }, a.text),
            h('p', { class: 'rule' }, agendaRuleText(a.rule, a.points, c)),
            h('div', { class: 'pts' }, `Worth now: ${agendaPointsNow(a, me, g)}`),
            me.revealed === id ? h('div', { class: 'small loyal' }, 'Loyalty revealed') : null);
        })),
        btn('Close', () => x.setAgendaView(false), { cls: 'primary' }))));
  }

  return root;
}

/** "Trade with Ossk" for each wanderer on your space (free; they answer yes or no). */
function tradeButtons(x: HudCtx): HTMLElement[] {
  return x.tradeWith.map((o) => btn(`Trade with ${o.name}`, () => x.act({ a: 'tradeAsk', to: o.seat }), { title: `Ask ${o.name} to swap items (free: no action)`, disabled: x.busy }));
}

/** The item trade between you and another wanderer on your space: ask → answer → one item each → both accept. */
function itemTradePanel(x: HudCtx): HTMLElement {
  const { g, c, mySeat } = x;
  const t = g.trade!;
  const mine: 0 | 1 = t.from === mySeat ? 0 : 1;
  const other = mine === 0 ? t.to : t.from;
  const me = g.players[mySeat]!, them = g.players[other]!;
  const itemName = (id: string | null): string => (id ? c.items[id]?.name ?? id : 'nothing yet');
  const head = h('div', { class: 'trade-head' }, h('b', { class: 'display' }, `Trade with ${them.name}`));
  if (!t.open) {
    return h('section', { class: 'trade item-trade panel wood', role: 'dialog', 'aria-label': 'Trade' }, head,
      mine === 0
        ? h('p', { class: 'small' }, `Waiting for ${them.name} to answer…`)
        : h('p', { class: 'small' }, `${them.name} wants to trade items with you.`),
      h('div', { class: 'row' }, mine === 1 ? btn('Accept', () => x.act({ a: 'tradeAnswer', yes: true }), { cls: 'primary' }) : null,
        mine === 1 ? btn('Deny', () => x.act({ a: 'tradeAnswer', yes: false })) : btn('Cancel', () => x.act({ a: 'tradeCancel' }))));
  }
  const held = [...me.inventory, ...(['weapon', 'apparel', 'familiar'] as const).map((s) => me.equipped[s]).filter((id): id is string => !!id)];
  const myOffer = t.offer[mine], theirOffer = t.offer[1 - mine as 0 | 1];
  const ready = !!(t.offer[0] || t.offer[1]);
  return h('section', { class: 'trade item-trade panel wood', role: 'dialog', 'aria-label': 'Trade' }, head,
    h('div', { class: 'small muted' }, 'You offer (click an item; click it again to take it back):'),
    h('div', { class: 'row wrap' }, ...(held.length ? held.map((id) => {
      const it = c.items[id];
      return withDetail(h('span', { class: 'slot-wrap inline' }, btn(it?.name ?? id, () => x.act({ a: 'tradeOffer', item: myOffer === id ? null : id }), { cls: `small ${myOffer === id ? 'on' : ''}` })), () => (it ? itemDetail(it) : null));
    }) : [h('span', { class: 'small muted' }, 'You carry nothing to offer.')])),
    h('p', { class: 'small' }, `${them.name} offers: `, theirOffer && c.items[theirOffer]
      ? withDetail(h('b', { tabindex: 0 }, itemName(theirOffer)), () => itemDetail(c.items[theirOffer]!))
      : h('b', null, itemName(theirOffer))),
    h('p', { class: 'small muted' }, `You: ${t.ok[mine] ? 'accepted ✓' : 'not yet'} · ${them.name}: ${t.ok[1 - mine as 0 | 1] ? 'accepted ✓' : 'not yet'}`),
    h('div', { class: 'row' },
      btn(t.ok[mine] ? 'Accepted' : 'Accept trade', () => x.act({ a: 'tradeAccept' }), { cls: 'primary', disabled: !ready || t.ok[mine] }),
      btn('Cancel', () => x.act({ a: 'tradeCancel' }))));
}

function tradePanel(x: HudCtx, t: TradeView): HTMLElement {
  const { g, c, mySeat } = x;
  const me = g.players[mySeat]!;
  const target = t.targets.find((o) => o.seat === t.target) ?? t.targets[0]!;
  let amount = Math.min(1, me.glimmer);
  const num = h('span', { class: 'num amt' }, String(amount));
  const giveG = btn('Give glimmer', () => amount > 0 && x.act({ a: 'give', to: target.seat, glimmer: amount }), { cls: 'small', disabled: me.glimmer <= 0 });
  const step = (d: number): void => {
    amount = Math.max(me.glimmer > 0 ? 1 : 0, Math.min(me.glimmer, amount + d));
    num.textContent = String(amount);
  };
  return h('section', { class: 'trade panel wood', role: 'dialog', 'aria-label': 'Trade' },
    h('div', { class: 'trade-head' }, h('b', { class: 'display' }, 'Trade'), btn('✕', () => x.setTrade(false), { cls: 'small', title: 'Close (Esc)' })),
    t.targets.length > 1
      ? h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'Give to' }, ...t.targets.map((o) => h('button', {
        type: 'button', class: `btn small ${o.seat === target.seat ? 'on' : ''}`, role: 'radio', 'aria-checked': String(o.seat === target.seat), onclick: () => x.setTrade(true, o.seat),
      }, o.name)))
      : h('p', { class: 'small' }, `Giving to ${target.name}`),
    h('div', { class: 'small muted' }, target.packFull ? `${target.name}’s pack is full.` : 'Give from your pack:'),
    h('div', { class: 'row wrap' }, ...(me.inventory.length ? me.inventory.map((id) => {
      const it = c.items[id];
      return withDetail(h('span', { class: 'slot-wrap inline' }, btn(it?.name ?? id, () => x.act({ a: 'give', to: target.seat, item: id }), { cls: 'small', disabled: target.packFull })), () => (it ? itemDetail(it) : null));
    }) : [h('span', { class: 'small muted' }, 'Your pack is empty.')])),
    h('div', { class: 'row' },
      btn('−', () => step(-1), { cls: 'small', title: 'Less' }), num, btn('+', () => step(1), { cls: 'small', title: 'More' }),
      h('span', { class: 'small muted' }, `of ${me.glimmer}`), giveG));
}

function zoomControl(z: number, set: (t: number) => void): HTMLElement {
  const input = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: String(z), 'aria-label': 'Zoom', title: 'Zoom (wheel or Z)' });
  input.addEventListener('input', () => set(Number(input.value)));
  return h('div', { class: 'zoom' },
    h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom out', title: 'Zoom out', onclick: () => set(Math.max(0, Number(input.value) - 0.25)) }, '−'),
    h('span', { class: 'mag', 'aria-hidden': 'true' }, '🔍'),
    input,
    h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom in', title: 'Zoom in', onclick: () => set(Math.min(1, Number(input.value) + 0.25)) }, '+'));
}

/**
 * The note after a quest objective: where to go, without naming a place the objective text already names.
 * "Attend the trial in Ashford" + Ashford face up → "" (or "on the map" if it is elsewhere too); hidden → "not found yet".
 */
export function whereNote(text: string, g: GameState, c: Content, tag: string): string {
  const names = new Set<string>();
  let hidden = false;
  for (const t of g.tiles) {
    const def = c.tiles[t.tile];
    if (!def?.tags.includes(tag)) continue;
    if (t.faceUp) names.add(def.name);
    else hidden = true;
  }
  const low = text.toLowerCase();
  const bare = (n: string): string => n.toLowerCase().replace(/^the /, '');
  const unnamed = [...names].filter((n) => !low.includes(bare(n)));
  if (names.size) return unnamed.length ? `at ${unnamed.join(' or ')}` : '';
  if (!hidden) return '';
  const named = Object.values(c.tiles).some((d) => d.tags.includes(tag) && low.includes(bare(d.name)));
  return named ? 'not found yet' : 'somewhere unexplored';
}

/** Where a quest objective's tag is: the names of face-up tiles that carry it, or "somewhere unexplored". */
export function whereText(g: GameState, c: Content, tag: string): string {
  const names = new Set<string>();
  let hidden = false;
  for (const t of g.tiles) {
    const def = c.tiles[t.tile];
    if (!def?.tags.includes(tag)) continue;
    if (t.faceUp) names.add(def.name);
    else hidden = true;
  }
  if (names.size) return `at ${[...names].join(' or ')}`;
  return hidden ? 'somewhere unexplored' : 'somewhere';
}
