// Cards over the table for whatever the game is waiting on: encounters, dice rolls, results, the shop, level ups,
// discards. Built from GameState.pending; only the named player gets live buttons, everyone else sees it read-only.
import { ABILITY_TEXT, agendaDetail, enemyDetail, enemyFigure, itemDetail, itemLines, needText, perkRuleText, withDetail } from './details';
import type { Action, DieFace, Effect, GameState, Sigil, Zone } from '../core/types';
import { levelBump, PERK_CHOICES, starsForTest } from '../data/balance';
import { bodyFigure, fightDieView, partsOf, partsText, type DieView } from './body';
import type { Content } from '../data';
import { btn, h } from './dom';
import { sigilBadge } from './menus';
import { countRoll, effectText, optionViews, plural, sigilName } from './words';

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
  const waiting = p.player !== mySeat ? h('p', { class: 'muted small' }, `${who(g, p.player)} is ${p.kind === 'result' ? 'reading' : 'deciding'}…`) : null;

  // Story cards (encounters, quest events and their results) and dice rolls show to everyone in full, read-only for
  // all but the player taking them. Someone else's private business (the market, a level up, sorting their pack) is a
  // small plain note under the faction track so the board stays visible.
  if (p.player !== mySeat && p.kind !== 'roll' && p.kind !== 'encounter' && p.kind !== 'result') {
    const what = p.kind === 'shop' ? 'browsing the market'
      : p.kind === 'drawAgenda' ? 'drawing an agenda card'
      : p.kind === 'levelUp' || p.kind === 'perkPick' ? 'growing stronger'
      : 'sorting their pack';
    return h('div', { class: 'overlay peek' }, h('div', { class: 'peek-panel', role: 'status' },
      h('div', { class: 'peek-who' }, h('b', null, who(g, p.player)), ` · ${what}`)));
  }

  switch (p.kind) {
    case 'encounter': {
      const def = c.encounters[p.card];
      if (!def) return card('enc', h('p', null, 'A strange card…'), mine ? btn('Continue', () => x.act({ a: 'choose', option: 0 })) : null);
      const actor = g.players[p.player] ?? me!;
      const views = optionViews(def.options, actor, g, c);
      return card('enc',
        h('div', { class: 'deck-label small' }, p.player !== mySeat ? `${who(g, p.player)} · ` : '', p.questId ? `Quest: ${c.quests[p.questId]?.title ?? ''}` : `${def.deck} encounter · level ${p.level ?? 1}`),
        h('h2', { class: 'display' }, def.title),
        h('p', { class: 'story' }, def.text),
        h('div', { class: 'options' }, ...views.filter((v) => !v.hidden).map((v) => {
          const opt = def.options[v.index]!;
          return h('button', {
            type: 'button', class: 'option', disabled: !mine || !v.enabled,
            onclick: () => x.act({ a: 'choose', option: v.index }),
          },
            // what you need to succeed and a line of story; never what passing or failing brings (you find out)
            h('span', { class: 'olabel' }, v.label),
            opt.flavor ? h('span', { class: 'oflavor small' }, opt.flavor) : null,
            opt.test ? h('span', { class: 'otest' }, ...opt.test.sigils.map((s) => sigilBadge(s)), ` ${plural(starsForTest(opt.test.diff + levelBump(p.level ?? 1)), 'star')} needed`) : null,
            costOf(opt) ? h('span', { class: 'oneed small' }, `Costs ${costOf(opt)} glimmer`) : null,
            v.need ? h('span', { class: 'oneed small' }, v.need) : null);
        })),
        waiting);
    }
    case 'result': {
      const gains = resultLines(p.effects, c);
      return card('result', p.player !== mySeat ? h('div', { class: 'deck-label small' }, who(g, p.player)) : null,
        h('h2', { class: 'display' }, p.title), h('p', { class: 'story' }, p.text),
        gains.length ? h('ul', { class: 'result-effects', 'aria-label': 'What it gave and cost' }, ...gains.map((l) => h('li', { class: l.tone }, l.text))) : null,
        mine ? btn('Continue', () => x.act({ a: 'continue' }), { cls: 'primary' }) : waiting);
    }
    case 'drawAgenda': {
      // not a card over the table: the agenda pile itself must stay clickable
      const owed = g.players[p.player]?.agendasOwed ?? 1;
      return h('div', { class: 'overlay peek' }, h('div', { class: 'peek-panel draw-prompt', role: 'status' },
        h('b', null, owed > 1 ? `You won ${owed} agenda cards.` : 'You won an agenda card.'),
        ` Click the glowing agenda pile on the table to draw ${owed > 1 ? 'each one' : 'it'}.`));
    }
    case 'roll':
      return rollPanel(x, p, mine, waiting);
    case 'shop': {
      const buyer = g.players[p.player];
      // everything you carry sells: your pack and your equipped gear
      const sellable = buyer ? [...buyer.inventory, ...(['weapon', 'apparel', 'familiar'] as const).map((s) => buyer.equipped[s]).filter((x): x is string => !!x)] : [];
      return card('shop',
        h('h2', { class: 'display' }, 'The market'),
        h('p', { class: 'small muted' }, `You have ${buyer?.glimmer ?? 0} glimmer · ${plural(p.interactions, 'buy or sell', 'buys or sells')} left here (a market lets you buy or sell as many items as its level)`),
        h('div', { class: 'shop-row' }, ...g.shopRow.map((id) => {
          const it = c.items[id];
          if (!it) return null;
          return h('div', { class: 'card parchment item' },
            h('div', { class: 'display' }, it.name), h('div', { class: 'small muted' }, it.slot),
            h('ul', { class: 'small does' }, ...itemLines(it).filter((l) => !l.startsWith('Worth') && !l.startsWith('Starting gear')).map((l) => h('li', null, l))),
            h('p', { class: 'small flavor' }, it.text),
            btn(`Buy · ${x.buyPrice(id)}${x.buyPrice(id) < it.cost ? ` (was ${it.cost})` : ''}`, () => x.act({ a: 'buy', item: id }), { cls: 'small', disabled: !mine || (buyer?.glimmer ?? 0) < x.buyPrice(id) || p.interactions <= 0 }));
        })),
        sellable.length ? h('div', null, h('h3', null, 'Sell what you carry'),
          h('div', { class: 'row wrap' }, ...sellable.map((id) => btn(`Sell ${c.items[id]?.name ?? id} · ${x.sellPrice(id)}`, () => x.act({ a: 'sell', item: id }), { cls: 'small', disabled: !mine || p.interactions <= 0 })))) : null,
        mine ? btn('Leave the market', () => x.act({ a: 'leaveShop' }), { cls: 'primary' }) : waiting);
    }
    case 'levelUp':
      return card('level',
        h('h2', { class: 'display' }, 'You grow stronger'),
        h('p', null, 'Choose a new sigil.'),
        h('div', { class: 'row' }, ...p.choices.map((s: Sigil) => btn(h('span', null, sigilBadge(s), ` ${sigilName(s)}`), () => x.act({ a: 'pickSigil', sigil: s }), { disabled: !mine, cls: 'big' }))),
        p.choices.some((s) => me?.sigils.includes(s)) ? h('p', { class: 'small muted' }, `Pick a sigil you already hold (${[...new Set(p.choices.filter((s) => me?.sigils.includes(s)))].map(sigilName).join(', ')}) to choose one of ${PERK_CHOICES} perks instead.`) : null,
        waiting);
    case 'perkPick':
      return card('level',
        h('h2', { class: 'display' }, 'Choose a perk'),
        h('div', { class: 'perk-picks' }, ...p.choices.map((id) => {
          const d = c.perks[id];
          if (!d) return null;
          return h('button', { type: 'button', class: 'perk-pick', disabled: !mine, onclick: () => x.act({ a: 'pickPerk', perk: id }) },
            h('span', { class: 'perk-name' }, sigilBadge(d.sigil), h('b', null, d.name)),
            h('span', { class: 'small flavor' }, d.text.split(/(?<=[.!?])\s+/).slice(0, 1).join(' ')),
            h('span', { class: 'small rule' }, perkRuleText(d)));
        })),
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

/** A result's effects as lines for the card, each marked a gain (good), a cost (bad) or neither. */
const GOOD = new Set(['xp', 'heal', 'cleanse', 'item', 'itemDraw', 'agenda', 'sigil', 'perk', 'trait', 'movement', 'stride']);
const BAD = new Set(['damage', 'wild', 'loseItem', 'spawn', 'endTurn', 'questFail']);
export function resultLines(list: Effect[] | undefined, c: Content): { text: string; tone: 'good' | 'bad' | '' }[] {
  const out: { text: string; tone: 'good' | 'bad' | '' }[] = [];
  for (const e of list ?? []) {
    let text = effectText(e, c);
    if (!text) continue;
    if (e.k === 'agenda') text += `: click the agenda pile to draw ${e.n > 1 ? 'them' : 'it'}`;
    const tone = e.k === 'glimmer' ? (e.n >= 0 ? 'good' : 'bad') : GOOD.has(e.k) ? 'good' : BAD.has(e.k) ? 'bad' : '';
    out.push({ text: text[0]!.toUpperCase() + text.slice(1), tone });
  }
  return out;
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
  if (fight) {
    const e = g.enemies.find((n) => n.uid === p.enemy);
    const def = e ? c.enemies[e.kind] : undefined;
    weak = def?.weak ?? [];
    const wpn = g.players[p.player]?.equipped.weapon;
    bonus = (wpn && c.items[wpn]?.bonusZones) || [];
    level = def ? (x.enemyLevel?.(def.id) ?? (typeof def.level === 'number' ? def.level : 1)) : 1;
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
  const rested = !!g.players[p.player]?.rested;
  const left = p.rerolls + (rested ? 1 : 0); // Well Rested adds one, spent after the roll's own
  const leftText = `${left} left${rested ? ', 1 from Well Rested' : ''}`;
  const cnt = countRoll(p.dice, x.faces, p.purpose, weak, bonus);
  if (x.score !== null) cnt.got = x.score;
  const chips = p.dice.map((f, i) => {
    const face = x.faces[f];
    if (!face) return null;
    const v: DieView = fight ? fightDieView(face, weak, bonus)
      : { parts: partsOf(face.zones), good: face.stars > 0, viaWeapon: false, stars: face.stars, dealt: face.stars, label: face.stars ? `${face.stars} star${face.stars > 1 ? 's' : ''}` : 'Blank' };
    const pips = h('span', { class: `die-stars n${v.stars}`, 'aria-hidden': 'true' }, v.stars ? '★'.repeat(v.stars) : '·');
    return h('button', {
      type: 'button', class: `die ${fight ? 'fight' : 'test'} ${v.good ? 'good' : ''} ${fight && v.stars && !v.good ? 'hurts' : ''} ${x.selected.has(i) ? 'sel' : ''}`,
      disabled: !mine || left <= 0, 'aria-pressed': String(x.selected.has(i)), 'aria-label': `Die ${i + 1}: ${v.label}`, title: v.label,
      onclick: () => x.toggleDie(i),
    },
      fight ? bodyFigure(v.parts, { size: 44 }) : null,
      pips,
      h('span', { class: 'die-tag' }, fight ? (!v.stars ? 'blank' : v.good ? (v.viaWeapon ? 'HIT · weapon' : 'HIT') : 'miss') : (v.stars ? 'star' : '—')));
  });
  const word = fight ? 'Stars to the enemy' : 'Stars';
  // up top: the dice lie on the felt low in the view, where you click and pick them up
  return h('div', { class: 'overlay roll', style: 'align-items:flex-start' }, h('div', { class: `panel wood roll-panel ${fight ? 'fight' : 'test'}`, role: 'dialog', 'aria-modal': 'false', 'aria-label': title },
    head ?? h('h3', { class: 'display' }, title),
    // a fight shows no tally: you read the thrown dice yourself, and the blows play out on the table after Accept
    !fight ? h('div', { class: `tally ${cnt.got >= p.need ? 'pass' : 'short'}` }, `${word}: ${cnt.got} / ${p.need} needed`) : null,
    !fight ? h('p', { class: 'small muted test-note' }, 'Each star is a success.') : null,
    !fight ? h('div', { class: 'dice-chips' }, ...chips) : null,
    mine ? h('div', { class: 'row roll-buttons' },
      btn(x.throwDice ? `Throw chosen again (${leftText})` : `Reroll selected (${leftText})`, () => (x.throwDice ? x.throwDice() : x.act({ a: 'reroll', dice: [...x.selected] })), { disabled: left <= 0 || x.selected.size === 0 }),
      btn('Accept', () => x.act({ a: 'acceptRoll' }), { cls: 'primary' })) : waiting,
    mine && left > 0 ? h('p', { class: 'small muted roll-help' }, x.throwDice
      ? `Click dice on the table${fight ? '' : ' or here'} to choose them, then press and hold on a chosen die to pick them up, shake, and let go to throw (or press Space).`
      : fight ? 'Click dice on the table to pick them for a reroll.' : 'Click dice on the table or here to pick them for a reroll.') : null));
}

/** Glimmer a choice takes from you up front (a price), shown as a need; other results stay hidden. */
function costOf(o: { effects: { k: string; n?: number }[] }): number {
  return o.effects.reduce((n, e) => n + (e.k === 'glimmer' && (e.n ?? 0) < 0 ? -(e.n ?? 0) : 0), 0);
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

/** The campaign intro, read once at the start of a new game. */
export function introCard(c: Content, onBegin: () => void): HTMLElement {
  return h('div', { class: 'overlay intro' }, h('div', { class: 'card parchment big-card', role: 'dialog', 'aria-modal': 'true' },
    h('h2', { class: 'display' }, c.campaign.title),
    h('p', { class: 'story' }, c.campaign.intro),
    h('div', { class: 'factions' }, ...c.campaign.factions.map((f) => h('p', { class: 'small' }, h('b', null, f.name), `: ${f.text}`))),
    btn('Begin', onBegin, { cls: 'primary' })));
}
