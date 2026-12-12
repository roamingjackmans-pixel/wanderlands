// Cards over the table for whatever the game is waiting on: encounters, dice rolls, results, the shop, level ups,
// discards. Built from GameState.pending; only the named player gets live buttons, everyone else sees it read-only.
import { ABILITY_TEXT, agendaDetail, enemyDetail, enemyFigure, itemDetail, itemLines, needText, withDetail } from './details';
import type { Action, DieFace, GameState, Sigil, Zone } from '../core/types';
import { WOUND_DAMAGE_PER_LEVEL } from '../data/balance';
import { bodyFigure, fightDieView, partsOf, partsText, type DieView } from './body';
import type { Content } from '../data';
import { btn, h } from './dom';
import { sigilBadge } from './menus';
import { countRoll, effectsText, optionViews, plural, sigilName } from './words';

export interface OverlayCtx {
  g: GameState;
  c: Content;
  mySeat: number;
  faces: DieFace[];
  selected: Set<number>;
  /** successes / hits the engine counts for the current roll (rollScore) */
  score: number | null;
  sellPrice(id: string): number;
  buyPrice(id: string): number;
  busy: boolean;
  act(a: Action): void;
  toggleDie(i: number): void;
  /** hand throws on: the reroll button picks the chosen dice up and throws them (else it sends the reroll) */
  throwDice?(): void;
  /** an enemy kind's level right now (X levels follow faction power) */
  enemyLevel?(kind: string): number;
}

function who(g: GameState, seat: number): string {
  return g.players[seat]?.name ?? `Seat ${seat + 1}`;
}

function card(cls: string, ...kids: (Node | string | null)[]): HTMLElement {
  return h('div', { class: `overlay ${cls}` }, h('div', { class: 'card parchment big-card', role: 'dialog', 'aria-modal': 'false' }, ...kids));
}

export function renderPending(x: OverlayCtx): HTMLElement | null {
  const { g, c, mySeat } = x;
  const p = g.pending;
  if (p.kind === 'none' || p.kind === 'gameOver') return null;
  const mine = p.player === mySeat && !x.busy;
  const me = g.players[mySeat];
  const waiting = p.player !== mySeat ? h('p', { class: 'muted small' }, `${who(g, p.player)} is deciding…`) : null;

  // Someone else's card: a small plain note under the faction track so the board stays visible (their dice still
  // roll on the table). The story is cut to two lines; the full text is in the tooltip.
  if (p.player !== mySeat && p.kind !== 'roll') {
    const what = p.kind === 'encounter' ? (c.encounters[p.card]?.title ?? 'an encounter')
      : p.kind === 'result' ? p.title
      : p.kind === 'shop' ? 'browsing the market'
      : p.kind === 'levelUp' ? 'growing stronger'
      : 'sorting their pack';
    const story = p.kind === 'encounter' ? c.encounters[p.card]?.text : p.kind === 'result' ? p.text : undefined;
    return h('div', { class: 'overlay peek' }, h('div', { class: 'peek-panel', role: 'status', title: story ?? '' },
      h('div', { class: 'peek-who' }, h('b', null, who(g, p.player)), ` · ${what}`),
      story ? h('p', { class: 'peek-story' }, story) : null));
  }

  switch (p.kind) {
    case 'encounter': {
      const def = c.encounters[p.card];
      if (!def) return card('enc', h('p', null, 'A strange card…'), mine ? btn('Continue', () => x.act({ a: 'choose', option: 0 })) : null);
      const actor = g.players[p.player] ?? me!;
      const views = optionViews(def.options, actor, g, c);
      return card('enc',
        h('div', { class: 'deck-label small' }, p.questId ? `Quest: ${c.quests[p.questId]?.title ?? ''}` : `${def.deck} encounter`),
        h('h2', { class: 'display' }, def.title),
        h('p', { class: 'story' }, def.text),
        h('div', { class: 'options' }, ...views.filter((v) => !v.hidden).map((v) => {
          const opt = def.options[v.index]!;
          return h('button', {
            type: 'button', class: 'option', disabled: !mine || !v.enabled,
            onclick: () => x.act({ a: 'choose', option: v.index }),
          },
            h('span', { class: 'olabel' }, v.label),
            opt.test ? h('span', { class: 'otest' }, ...opt.test.sigils.map((s) => sigilBadge(s)), ` ${plural(opt.test.diff, 'success', 'successes')} needed`) : null,
            v.effects ? h('span', { class: 'oeff small' }, opt.test ? `Pass: ${v.effects}` : v.effects) : null,
            opt.test && opt.fail?.length ? h('span', { class: 'oeff small fail' }, `Fail: ${effectsText(opt.fail, c)}`) : null,
            v.need ? h('span', { class: 'oneed small' }, v.need) : null);
        })),
        waiting);
    }
    case 'result':
      return card('result', h('h2', { class: 'display' }, p.title), h('p', { class: 'story' }, p.text),
        mine ? btn('Continue', () => x.act({ a: 'continue' }), { cls: 'primary' }) : waiting);
    case 'roll':
      return rollPanel(x, p, mine, waiting);
    case 'shop': {
      const buyer = g.players[p.player];
      const sellable = buyer ? buyer.inventory : [];
      return card('shop',
        h('h2', { class: 'display' }, 'The market'),
        h('p', { class: 'small muted' }, `You have ${buyer?.glimmer ?? 0} glimmer · ${plural(p.interactions, 'trade')} left`),
        h('div', { class: 'shop-row' }, ...g.shopRow.map((id) => {
          const it = c.items[id];
          if (!it) return null;
          return h('div', { class: 'card parchment item' },
            h('div', { class: 'display' }, it.name), h('div', { class: 'small muted' }, it.slot),
            h('ul', { class: 'small does' }, ...itemLines(it).filter((l) => !l.startsWith('Worth') && !l.startsWith('Starting gear')).map((l) => h('li', null, l))),
            h('p', { class: 'small flavor' }, it.text),
            btn(`Buy · ${x.buyPrice(id)}${x.buyPrice(id) < it.cost ? ` (was ${it.cost})` : ''}`, () => x.act({ a: 'buy', item: id }), { cls: 'small', disabled: !mine || (buyer?.glimmer ?? 0) < x.buyPrice(id) || p.interactions <= 0 }));
        })),
        sellable.length ? h('div', null, h('h3', null, 'Sell from your pack'),
          h('div', { class: 'row wrap' }, ...sellable.map((id) => btn(`Sell ${c.items[id]?.name ?? id} · ${x.sellPrice(id)}`, () => x.act({ a: 'sell', item: id }), { cls: 'small', disabled: !mine || p.interactions <= 0 })))) : null,
        mine ? btn('Leave the market', () => x.act({ a: 'leaveShop' }), { cls: 'primary' }) : waiting);
    }
    case 'levelUp':
      return card('level',
        h('h2', { class: 'display' }, 'You grow stronger'),
        h('p', null, 'Choose a new sigil.'),
        h('div', { class: 'row' }, ...p.choices.map((s: Sigil) => btn(h('span', null, sigilBadge(s), ` ${sigilName(s)}`), () => x.act({ a: 'pickSigil', sigil: s }), { disabled: !mine, cls: 'big' }))),
        waiting);
    case 'discard': {
      const pl = g.players[p.player];
      const list = p.what === 'agenda' ? pl?.agendas ?? [] : pl?.inventory ?? [];
      return card('discard',
        h('h2', { class: 'display' }, p.what === 'agenda' ? 'Too many agendas' : 'Your pack is full'),
        h('p', null, p.what === 'agenda' ? 'Choose an agenda card to discard.' : 'Choose an item to leave behind.'),
        h('div', { class: 'row wrap' }, ...list.map((id) => {
          const label = p.what === 'agenda' ? c.agendas[id]?.title ?? id : c.items[id]?.name ?? id;
          const a = p.what === 'agenda' ? c.agendas[id] : undefined;
          const it = p.what === 'item' ? c.items[id] : undefined;
          return withDetail(h('span', { class: 'slot-wrap inline' }, btn(label, () => x.act({ a: 'discard', id }), { disabled: !mine })),
            () => (a ? agendaDetail(a, c) : it ? itemDetail(it) : null));
        })),
        waiting);
    }
  }
  return null;
}

type RollPending = Extract<GameState['pending'], { kind: 'roll' }>;

function rollPanel(x: OverlayCtx, p: RollPending, mine: boolean, waiting: HTMLElement | null): HTMLElement {
  const { g, c } = x;
  const fight = p.purpose === 'fight';
  let weak: Zone[] = [];
  let bonus: Zone[] = [];
  let title = 'Skill test';
  let head: HTMLElement | null = null;
  let level = 1;
  let wild = false;
  if (fight) {
    const e = g.enemies.find((n) => n.uid === p.enemy);
    const def = e ? c.enemies[e.kind] : undefined;
    weak = def?.weak ?? [];
    const wpn = g.players[p.player]?.equipped.weapon;
    bonus = (wpn && c.items[wpn]?.bonusZones) || [];
    level = def ? (x.enemyLevel?.(def.id) ?? (typeof def.level === 'number' ? def.level : 1)) : 1;
    wild = !!def?.abilities.includes('wild');
    title = `Fight: ${def?.name ?? 'enemy'}`;
    if (def) {
      head = withDetail(h('div', { class: 'fight-head', tabindex: 0, 'aria-label': `${def.name}: hover for details` },
        enemyFigure(def, 64),
        h('div', { class: 'fight-info' },
          h('h3', { class: 'display' }, def.name, h('span', { class: 'lvl' }, ` level ${level}`)),
          h('div', { class: 'can-hit' }, 'You can hit: ', h('b', null, partsText(weak))),
          h('div', { class: 'small' }, needText(def, level)),
          bonus.length ? h('div', { class: 'small weapon-note' }, `Your weapon: every die also strikes the ${partsText(bonus)}`) : null,
          def.abilities.length ? h('div', { class: 'abil-row' }, ...def.abilities.map((a) => h('span', { class: 'abil', title: ABILITY_TEXT[a].text }, ABILITY_TEXT[a].name))) : null)),
      () => enemyDetail(def, level, c));
    }
  } else if (p.card !== undefined && p.option !== undefined) {
    const opt = c.encounters[p.card]?.options[p.option];
    if (opt?.test) title = `Test: ${opt.test.sigils.map(sigilName).join(' or ')}`;
  }
  const cnt = countRoll(p.dice, x.faces, p.purpose, weak, bonus);
  if (x.score !== null) cnt.got = x.score;
  const dmg = level * WOUND_DAMAGE_PER_LEVEL;
  const chips = p.dice.map((f, i) => {
    const face = x.faces[f];
    if (!face) return null;
    const v: DieView = fight ? fightDieView(face, weak, bonus)
      : { parts: partsOf(face.zones), good: face.hit, viaWeapon: false, wound: false, star: face.hit, label: face.hit ? 'Success (star)' : 'No star' };
    return h('button', {
      type: 'button', class: `die ${fight ? 'fight' : 'test'} ${v.good ? 'good' : ''} ${v.wound ? 'wound' : ''} ${x.selected.has(i) ? 'sel' : ''}`,
      disabled: !mine || p.rerolls <= 0, 'aria-pressed': String(x.selected.has(i)), 'aria-label': `Die ${i + 1}: ${v.label}`, title: v.label,
      onclick: () => x.toggleDie(i),
    },
      fight ? bodyFigure(v.parts, { size: 44 }) : h('span', { class: `star-big ${v.star ? 'on' : ''}` }, v.star ? '★' : '·'),
      fight && v.wound ? h('span', { class: 'claw', 'aria-hidden': 'true' }, clawSvg()) : null,
      h('span', { class: 'die-tag' }, fight ? (v.good ? (v.viaWeapon ? 'HIT · weapon' : 'HIT') : 'miss') : (v.star ? 'star' : '—')));
  });
  const word = fight ? 'Hits' : 'Stars';
  // up top: the dice lie on the felt low in the view, where you click and pick them up
  return h('div', { class: 'overlay roll', style: 'align-items:flex-start' }, h('div', { class: `panel wood roll-panel ${fight ? 'fight' : 'test'}`, role: 'dialog', 'aria-modal': 'false', 'aria-label': title },
    head ?? h('h3', { class: 'display' }, title),
    h('div', { class: `tally ${cnt.got >= p.need ? 'pass' : 'short'}` }, `${word}: ${cnt.got} / ${p.need} needed`,
      fight ? h('span', { class: 'wounds' }, ` · Wounds: ${cnt.wounds}`, cnt.wounds ? h('span', { class: 'small muted' }, ` (×${dmg} ${wild ? 'Wildmagic' : 'damage'} each, less armor)`) : null) : null),
    !fight ? h('p', { class: 'small muted test-note' }, 'Each star is a success.') : null,
    h('div', { class: 'dice-chips' }, ...chips),
    fight ? h('p', { class: 'small muted key' }, h('i', { class: 'k match' }), 'part it can take (a hit) ', h('i', { class: 'k lit' }), 'struck, no good ',
      bonus.length ? [h('i', { class: 'k bonus' }), 'weapon '] : null) : null,
    mine ? h('div', { class: 'row roll-buttons' },
      btn(x.throwDice ? `Throw chosen again (${p.rerolls} left)` : `Reroll selected (${p.rerolls} left)`, () => (x.throwDice ? x.throwDice() : x.act({ a: 'reroll', dice: [...x.selected] })), { disabled: p.rerolls <= 0 || x.selected.size === 0 }),
      btn('Accept', () => x.act({ a: 'acceptRoll' }), { cls: 'primary' })) : waiting,
    mine && p.rerolls > 0 ? h('p', { class: 'small muted roll-help' }, x.throwDice
      ? 'Click dice on the table or here to choose them, then press and hold on a chosen die to pick them up, shake, and let go to throw (or press Space).'
      : 'Click dice on the table or here to pick them for a reroll.') : null));
}

/** Your fresh roll waits on the table: how to pick the dice up and throw them, and a button that does it for you. */
export function throwPanel(title: string, onThrow: () => void): HTMLElement {
  const go = btn('Throw', onThrow, { cls: 'primary throw-btn' });
  go.style.cssText = 'min-height:48px;min-width:160px;margin:0 auto';
  // up top, so the dice and your hand low in the view stay free to grab
  return h('div', { class: 'overlay roll throw', style: 'align-items:flex-start' }, h('div', { class: 'panel wood roll-panel throw-panel', role: 'dialog', 'aria-modal': 'false', 'aria-label': title },
    h('h3', { class: 'display' }, title),
    h('p', null, 'Press and hold on the dice to pick them up, shake, then let go to throw.'),
    h('div', { class: 'row', style: 'justify-content:center' }, go),
    h('p', { class: 'small muted' }, 'Or press Space. Flick the mouse as you let go to throw harder.')));
}

/** The red claw slash (wound mark), same as on the dice. */
function clawSvg(): SVGSVGElement {
  const span = document.createElement('span');
  span.innerHTML = '<svg viewBox="0 0 30 30" width="18" height="18" aria-hidden="true" fill="none" stroke-linecap="round">'
    + [['#4a0406', 5.5], ['#e02424', 3.2]].map(([col, w]) => [-1, 0, 1].map((i) => { const o = i * 6; return `<path d="M${22 + o} 4 Q${15 + o * 0.5} 14 ${8 + o} 26" stroke="${col}" stroke-width="${w}"/>`; }).join('')).join('')
    + '</svg>';
  return span.firstChild as SVGSVGElement;
}

/** The campaign intro, read once at the start of a new game. */
export function introCard(c: Content, onBegin: () => void): HTMLElement {
  return h('div', { class: 'overlay intro' }, h('div', { class: 'card parchment big-card', role: 'dialog', 'aria-modal': 'true' },
    h('h2', { class: 'display' }, c.campaign.title),
    h('p', { class: 'story' }, c.campaign.intro),
    h('div', { class: 'factions' }, ...c.campaign.factions.map((f) => h('p', { class: 'small' }, h('b', null, f.name), `: ${f.text}`))),
    btn('Begin', onBegin, { cls: 'primary' })));
}
