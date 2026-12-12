// The in-game HUD, rebuilt from GameState: your wanderer card, health bar, XP, sigils, gear, agendas, quests, the
// faction track, whose turn it is, the other players, the log, the action bar, emotes, mic and zoom.
import type { Action, Emote, GameState, Hex, PlayerState } from '../core/types';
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
  move: Hex[];
  explore: Hex[];
  encounter: ('wild' | 'town' | 'crypt')[];
  quests: string[];
  fight: number[];
  camp: boolean;
}

export interface HudCtx {
  g: GameState;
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
  mic: 'off' | 'live' | 'muted';
  ptt: string | null;
  busy: boolean;
  emoteOpen: boolean;
  zoom: number | null; // null: the table has no zoom
  act(a: Action): void;
  emote(e: Emote): void;
  toggleEmotes(): void;
  micClick(): void;
  menu(): void;
  setZoom(t: number): void;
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
  return h('button', { type: 'button', class: `slot ${it ? 'full' : 'empty'} ${it?.slot ?? ''}`, title: tip, 'aria-label': tip, disabled: !onclick || !it, onclick: onclick ? () => onclick() : undefined },
    h('span', { class: 'slot-label' }, label), h('span', { class: 'slot-name' }, it ? it.name : '—'));
}

export function renderHud(x: HudCtx): HTMLElement {
  const { g, c, mySeat } = x;
  const me = g.players[mySeat];
  const myTurn = g.turn === mySeat;
  const pendingNone = g.pending.kind === 'none';
  const canAct = myTurn && pendingNone && !x.busy;
  const root = h('div', { class: `hud ${x.busy ? 'busy' : ''}` });
  if (!me) return root;
  const w = c.wanderers[me.wanderer];

  // --- your wanderer
  const pips = xpPips(me.xp, x.xpNeed);
  root.append(h('section', { class: 'me panel wood', 'aria-label': 'Your wanderer' },
    h('div', { class: 'me-head' },
      h('div', { class: 'portrait', style: `--c:${hex(w?.look.color ?? 0x888888)}` }, (w?.name ?? '?').slice(0, 1)),
      h('div', null, h('div', { class: 'display name' }, w?.name ?? me.name), h('div', { class: 'muted small' }, `${me.name} · ${w?.species ?? ''}`)),
      h('div', { class: 'glimmer', title: 'Glimmer' }, h('span', { class: 'coin' }), h('span', { class: 'num' }, String(me.glimmer)))),
    healthBar(me),
    h('div', { class: 'xp', title: `XP ${me.xp} of ${x.xpNeed} to the next sigil` }, h('span', { class: 'small' }, 'XP'), ...pips.map((on) => h('i', { class: on ? 'on' : '' }))),
    h('div', { class: 'sigils' }, ...SIGILS.map((s) => h('span', { class: `sigil ${me.sigils.includes(s) ? 'held' : ''}`, style: `--c:${SIGIL_COLORS[s]}`, title: `${sigilName(s)}${me.sigils.includes(s) ? '' : ' (not held)'}` }, s))),
    me.traits.length || me.perks.length ? h('div', { class: 'traits small' },
      ...me.traits.map((t) => h('span', { class: 'tag', title: c.traits[t]?.text ?? '' }, c.traits[t]?.name ?? t)),
      ...me.perks.map((pk) => {
        const def = c.perks[pk];
        return h('button', { type: 'button', class: 'tag perk', title: def ? `${def.text} (click to use)` : pk, disabled: !canAct, onclick: () => x.act({ a: 'usePerk', perk: pk }) }, def?.name ?? pk);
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
    h('div', { class: 'hand-label small' }, `Secret agendas (${me.agendas.length})`),
    h('div', { class: 'hand' }, ...me.agendas.map((id) => {
      const a = c.agendas[id];
      if (!a) return null;
      const now = agendaPointsNow(a, me, g);
      const faction = a.rule.k === 'faction';
      return h('div', { class: `agenda card parchment ${me.revealed === id ? 'revealed' : ''}`, tabindex: 0 },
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
  root.append(h('section', { class: 'top panel wood', 'aria-label': 'Turn and factions' },
    h('div', { class: `turn ${myTurn ? 'mine' : ''}`, 'aria-live': 'polite' },
      myTurn ? 'Your turn' : `${nameOf(g, c, g.turn)}’s turn`,
      h('span', { class: 'muted small' }, ` · Round ${g.round}`),
      myTurn ? h('span', { class: 'actions-left' }, `Actions left: ${g.actionsLeft}`) : null),
    h('div', { class: 'small score' }, scoreLine),
    h('div', { class: 'track' }, ...camp.factions.map((f, i) => {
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
      return h('div', { class: `chip panel wood ${g.turn === p.seat ? 'turn' : ''}` },
        h('span', { class: 'dot', style: `--c:${hex(pw?.look.color ?? 0x888888)}` }),
        h('div', null,
          h('div', { class: 'small' }, h('b', null, p.name), ` · ${pw?.name ?? ''}`),
          healthBar(p, true),
          h('div', { class: 'small muted' },
            g.mode === 'rivals' ? `${p.agendas.length} agendas` : `Influence ${x.influenceOf(p.seat)}`,
            ` · ${p.glimmer} glimmer`,
            revSide !== null ? h('span', { class: 'loyal-badge', style: `--c:${hex(camp.factions[revSide].color)}` }, ` ${camp.factions[revSide].short}`) : null)));
    }),
    h('div', { class: 'tools' },
      x.online ? btn(x.mic === 'off' ? '🎙 Mic off' : x.mic === 'muted' ? '🔇 Muted' : x.ptt ? `🎙 Hold ${keyLabel(x.ptt)}` : '🎙 Live', x.micClick, { cls: `small mic ${x.mic}`, title: 'Voice chat' }) : null,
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
  root.append(h('section', { class: 'quests panel wood', 'aria-label': 'Quests' },
    h('h3', { class: 'display' }, 'Quests'),
    mine.length ? null : h('p', { class: 'small muted' }, 'No quests yet. Encounters may start some.'),
    ...mine.map((q) => {
      const def = c.quests[q.id];
      if (!def) return null;
      const objs = def.steps[q.step] ?? [];
      return h('div', { class: `quest ${def.main ? 'main' : ''}` },
        h('div', { class: 'qtitle' }, def.main ? '★ ' : '', def.title),
        ...objs.map((o) => h('div', { class: 'small obj' }, o.text, o.at ? h('span', { class: 'muted' }, ` — ${whereText(g, c, o.at)}`) : null)));
    })));

  // --- log
  const log = h('section', { class: 'log panel wood', 'aria-label': 'Log', 'aria-live': 'polite' },
    ...g.log.slice(-40).map((l) => h('div', { class: `small ${l.seat === mySeat ? 'mine' : ''}` }, l.text)));
  root.append(log);
  requestAnimationFrame(() => (log.scrollTop = log.scrollHeight));

  // --- action bar
  const bar = h('section', { class: 'actionbar panel wood', 'aria-label': 'Actions' });
  if (canAct && x.avail) {
    const a = x.avail;
    const out = g.actionsLeft <= 0;
    append(bar, [
      h('span', { class: 'actions-left' }, `Actions left: ${g.actionsLeft}`),
      ...a.encounter.map((d) => btn(DECK_LABEL[d], () => x.act({ a: 'encounter', deck: d }), { disabled: out })),
      ...a.quests.map((q) => btn(`Quest: ${c.quests[q]?.title ?? q}`, () => x.act({ a: 'quest', questId: q }), { disabled: out, cls: c.quests[q]?.main ? 'gold' : '' })),
      ...a.fight.map((uid) => {
        const e = g.enemies.find((n) => n.uid === uid);
        const def = e ? c.enemies[e.kind] : null;
        return btn(`Fight ${def?.name ?? 'enemy'}${e ? ` (level ${x.enemyLevel(e.kind)})` : ''}`, () => x.act({ a: 'fight', enemy: uid }), { disabled: out, cls: 'danger' });
      }),
      a.camp ? btn('Camp', () => x.act({ a: 'camp' }), { disabled: out, title: 'Rest: recover health and trade with wanderers here' }) : null,
      btn('End turn', () => x.act({ a: 'endTurn' }), { cls: out ? 'primary' : '' }),
      h('span', { class: 'hint small muted' }, a.move.length || a.explore.length ? 'Drag your piece or click a glowing tile to move; click a dark tile beside you to explore. Wheel or Z to zoom.' : 'Wheel or Z to zoom.')]);
  } else if (myTurn && !pendingNone) {
    bar.append(h('span', { class: 'small muted' }, 'Finish the card in front of you.'));
  } else {
    bar.append(h('span', { class: 'small muted' }, `Waiting for ${nameOf(g, c, g.turn)}… Hold right mouse to look around · Wheel or Z to zoom · 1–8 to emote`));
  }
  root.append(bar);
  return root;
}

function zoomControl(z: number, set: (t: number) => void): HTMLElement {
  const input = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: String(z), 'aria-label': 'Zoom', title: 'Zoom (wheel or Z)' });
  input.addEventListener('input', () => set(Number(input.value)));
  return h('div', { class: 'zoom' },
    h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom out', title: 'Zoom out', onclick: () => set(Math.max(0, z - 0.25)) }, '−'),
    h('span', { class: 'mag', 'aria-hidden': 'true' }, '🔍'),
    input,
    h('button', { type: 'button', class: 'btn small', 'aria-label': 'Zoom in', title: 'Zoom in', onclick: () => set(Math.min(1, z + 0.25)) }, '+'));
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
