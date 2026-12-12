// Full details for a wanderer (hover a wanderer card in the lobby, your own card in the HUD, or another player's chip):
// what their starting sigil does, what their trait unlocks in this campaign, and every piece of starting gear with
// all its numbers. Also an item's own detail (hover a gear slot). Text is worked out from the content and the rules,
// so it stays true when either changes.
import type { AgendaDef, ItemDef, PerkDef, Sigil, TraitRule, WandererDef } from '../core/types';
import type { Content } from '../data';
import { h, hex } from './dom';
import { agendaRuleText, effectsText, plural, SIGIL_COLORS, sigilName } from './words';

/** What each sigil is about, in the fiction. */
export const SIGIL_FLAVOR: Record<Sigil, string> = {
  M: 'strength: lifting, breaking, shoving, hitting hard',
  A: 'speed and nimbleness: sneaking, climbing, dodging, quick hands',
  G: 'toughness: enduring pain, hunger, cold and creeping wildmagic',
  I: 'wits: noticing, reading old runes, knowing lore, seeing through lies',
  C: 'charm: talking, bargaining, bluffing and making friends',
  K: 'luck: gambling, scavenging and things going your way',
  S: 'magic: wands, spells, sensing and bending wildmagic',
};

const SLOT_NAME: Record<ItemDef['slot'], string> = { weapon: 'Weapon', apparel: 'Apparel', familiar: 'Familiar', potion: 'Potion', trinket: 'Trinket' };

/** How often each sigil shows up in this campaign's story choices (tests that roll with it, choices that need it). */
export function sigilUses(c: Content, s: Sigil): { tests: number; needs: number } {
  let tests = 0;
  let needs = 0;
  for (const card of Object.values(c.encounters)) {
    for (const o of card.options) {
      if (o.test?.sigils.includes(s)) tests++;
      if (o.req?.sigil === s) needs++;
    }
  }
  return { tests, needs };
}

/** The story choices a trait unlocks in this campaign: "Card title: option label". */
export function traitUnlocks(c: Content, trait: string): string[] {
  const out: string[] = [];
  for (const card of Object.values(c.encounters)) {
    for (const o of card.options) if (o.req?.trait === trait) out.push(`${card.title}: ${o.label}`);
  }
  return out;
}

/** A sigil on its own: what it is and what it's generally used for (hover any sigil letter). */
export function sigilDetail(s: Sigil, held?: boolean): HTMLElement {
  return h('div', { class: 'detail-sigil' },
    h('div', { class: 'detail-title' }, sigilChip(s), h('b', { class: 'display' }, sigilName(s)),
      held === undefined ? null : h('span', { class: 'muted small' }, held ? ' · you hold it' : ' · not held yet')),
    h('p', { class: 'small' }, `${sigilName(s)} is ${SIGIL_FLAVOR[s]}.`),
    h('ul', { class: 'small' },
      h('li', null, `Skill tests that roll ${sigilName(s)}: 1 reroll if you hold it.`),
      h('li', null, `Weapons marked ${sigilName(s)}: 1 reroll in every fight if you hold it.`),
      h('li', null, `Some story choices can only be picked by someone holding ${sigilName(s)}.`),
      h('li', null, 'Gain sigils by levelling up. Draw one you already hold and you get a perk instead.')));
}

/** What a perk does, in plain words. */
export function perkRuleText(p: PerkDef): string {
  if (p.effect === 'reroll') return `Always on: +1 reroll in every skill test and fight that uses ${sigilName(p.sigil)}.`;
  if (p.effect === 'ignoreWound') return 'Always on: ignore 1 wound in every fight and enemy attack.';
  return `Use once (click it on your turn): ${effectsText(p.effect)}.`;
}

export function perkDetail(p: PerkDef): HTMLElement {
  return h('div', null,
    h('div', { class: 'detail-title' }, sigilChip(p.sigil), h('b', null, p.name), h('span', { class: 'muted small' }, ' · perk')),
    h('p', { class: 'small flavor' }, p.text),
    h('p', { class: 'small rule' }, perkRuleText(p)));
}

export function agendaDetail(a: AgendaDef, c?: Content): HTMLElement {
  return h('div', null,
    h('div', { class: 'detail-title' }, h('b', null, a.title), h('span', { class: 'muted small' }, ' · agenda')),
    h('p', { class: 'small flavor' }, a.text),
    h('p', { class: 'small rule' }, agendaRuleText(a.rule, a.points, c)));
}

/** A trait's always-on rule, in plain words. */
export function traitRuleText(r: TraitRule | undefined, c?: Content): string | null {
  if (!r) return null;
  switch (r.k) {
    case 'potionHeal': return `Every potion you drink also heals ${r.n}.`;
    case 'armor': return `+${r.n} armor: cancels ${plural(r.n, 'more wound')} in every fight and enemy attack.`;
    case 'exploreGlimmer': return `+${r.n} glimmer each time you reveal a tile.`;
    case 'deckReroll': return `+1 reroll in skill tests on ${r.deck} encounters.`;
    case 'ward': return `Ward ${r.n}: each time you'd take Wildmagic, take ${r.n} less.`;
    case 'maxHp': return `+${r.n} maximum health (a longer health bar).`;
    case 'ignoredBy': return `${c?.enemies[r.enemy]?.name ?? (r.enemy === 'beast' ? 'Beasts' : r.enemy)}s never attack you, block you or chase you (you can still fight them).`;
    case 'shopDiscount': return `Everything at the market costs ${r.n} glimmer less (never below 1).`;
    case 'sellFull': return 'You sell items for their full price (others lose 1).';
    case 'questReroll': return '+1 reroll in skill tests during quests.';
    case 'fightReroll': return `+${plural(r.n, 'reroll')} in every fight.`;
  }
}

/** Every number on an item, in plain words. */
export function itemLines(it: ItemDef): string[] {
  const out: string[] = [];
  if (it.slot === 'weapon') {
    if (it.sigils?.length === 1) out.push(`In fights: 1 reroll if you hold ${sigilName(it.sigils[0]!)}.`);
    else if (it.sigils?.length) out.push(`In fights: 1 reroll for each of ${it.sigils.map(sigilName).join(' and ')} you hold (up to ${it.sigils.length}).`);
    else out.push('In fights: no rerolls from sigils.');
    if (it.ranged) out.push('Ranged: fight enemies on a tile next to yours, not just your own.');
    if (it.bonusZones?.length) out.push(`Every die also counts as striking the ${it.bonusZones.join(' and ')}, so more dice land on weak spots.`);
  }
  if (it.armor) out.push(`Armor ${it.armor}: cancels ${plural(it.armor, 'wound')} in every fight and enemy attack.`);
  if (it.ward) out.push(`Ward ${it.ward}: each time you'd take Wildmagic, take ${it.ward} less${it.slot === 'trinket' ? ' (works from your pack)' : ''}.`);
  if (it.slot === 'familiar') out.push(it.helps?.length ? `+1 reroll in skill tests using ${it.helps.map(sigilName).join(' or ')}.` : 'Keeps you company.');
  if (it.slot === 'potion' && it.use?.length) out.push(`Drink (free, on your turn): ${effectsText(it.use)}. Used up.`);
  if (it.slot === 'trinket' && !it.ward) out.push('Carried in your pack. Some story choices need it.');
  out.push(it.cost > 0 ? `Worth ${it.cost} glimmer (sells for ${Math.max(0, it.cost - 1)}).` : 'Starting gear: sells for nothing.');
  return out;
}

function sigilChip(s: Sigil): HTMLElement {
  return h('span', { class: 'sigil held', style: `--c:${SIGIL_COLORS[s]}` }, s);
}

export function itemDetail(it: ItemDef): HTMLElement {
  return h('div', { class: 'detail-item' },
    h('div', { class: 'detail-title' }, h('b', null, it.name), h('span', { class: 'muted small' }, ` · ${SLOT_NAME[it.slot]}`)),
    h('p', { class: 'small flavor' }, it.text),
    h('ul', { class: 'small' }, ...itemLines(it).map((l) => h('li', null, l))));
}

/** Where starting gear goes: the first weapon/apparel/familiar is equipped, the rest go in the pack. */
function gearPlaces(w: WandererDef, c: Content): { it: ItemDef; equipped: boolean }[] {
  const used = new Set<string>();
  return w.gear.map((id) => c.items[id]).filter((x): x is ItemDef => !!x).map((it) => {
    const slot = it.slot === 'weapon' || it.slot === 'apparel' || it.slot === 'familiar' ? it.slot : null;
    const equipped = !!slot && !used.has(slot);
    if (slot) used.add(slot);
    return { it, equipped };
  });
}

export function wandererDetail(w: WandererDef, c: Content): HTMLElement {
  const trait = c.traits[w.trait];
  const uses = sigilUses(c, w.sigil);
  const unlocks = traitUnlocks(c, w.trait);
  const perks = Object.values(c.perks).filter((p) => p.sigil === w.sigil);
  return h('div', { class: 'detail-card' },
    h('div', { class: 'detail-title' }, h('span', { class: 'portrait mini', style: `--c:${hex(w.look.color)}` }, w.name.slice(0, 1)),
      h('b', { class: 'display' }, w.name), h('span', { class: 'muted small' }, ` · ${w.species}`)),
    h('section', null,
      h('h4', null, sigilChip(w.sigil), ` Starting sigil: ${sigilName(w.sigil)}`),
      h('p', { class: 'small' }, `${sigilName(w.sigil)} is ${SIGIL_FLAVOR[w.sigil]}.`),
      h('ul', { class: 'small' },
        h('li', null, `Every skill test that rolls ${sigilName(w.sigil)} gives you 1 reroll.`),
        h('li', null, `Weapons marked ${sigilName(w.sigil)} give you 1 reroll in every fight.`),
        h('li', null, `In ${c.campaign.title}: ${plural(uses.tests, 'story test')} roll ${sigilName(w.sigil)}${uses.needs ? `, and ${plural(uses.needs, 'choice')} need it to be picked at all` : ''}.`),
        h('li', null, `Level up and draw ${sigilName(w.sigil)} again and you get a perk instead${perks.length ? `: ${perks.map((p) => p.name).join(' or ')}` : ''}.`))),
    h('section', null,
      h('h4', null, `Trait: ${trait?.name ?? w.trait}`),
      trait ? h('p', { class: 'small flavor' }, trait.text) : null,
      traitRuleText(trait?.rule, c) ? h('p', { class: 'small rule' }, h('b', null, 'Always: '), traitRuleText(trait?.rule, c)) : null,
      unlocks.length ? h('p', { class: 'small' }, `Also opens ${plural(unlocks.length, 'story choice')} in ${c.campaign.title} that nobody else can take:`) : null,
      unlocks.length ? h('ul', { class: 'small' }, ...unlocks.slice(0, 6).map((u) => h('li', null, u)), unlocks.length > 6 ? h('li', { class: 'muted' }, `…and ${unlocks.length - 6} more`) : null) : null),
    h('section', null,
      h('h4', null, 'Starting gear'),
      ...gearPlaces(w, c).map(({ it, equipped }) => h('div', { class: 'detail-gear' },
        h('div', { class: 'small muted' }, equipped ? 'Equipped' : 'In your pack'), itemDetail(it)))));
}

// ---------------------------------------------------------------------------------------------------------------
// The hover popup: one floating box, placed beside whatever you point at (or focus with the keyboard), kept on screen.

let tip: HTMLElement | null = null;
let owner: Element | null = null;

function place(target: Element): void {
  if (!tip) return;
  const r = target.getBoundingClientRect();
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  const gap = 10;
  let x = r.right + gap;
  if (x + tw > innerWidth - 8) x = r.left - gap - tw;
  if (x < 8) x = Math.min(innerWidth - tw - 8, Math.max(8, r.left));
  let y = r.top;
  if (y + th > innerHeight - 8) y = innerHeight - th - 8;
  tip.style.left = `${Math.round(x)}px`;
  tip.style.top = `${Math.round(Math.max(8, y))}px`;
}

export function hideDetail(): void {
  tip?.remove();
  tip = null;
  owner = null;
}

function show(target: Element, build: () => HTMLElement | null): void {
  const body = build();
  if (!body) return;
  hideDetail();
  owner = target;
  tip = h('div', { class: 'detail-tip panel parchment', role: 'tooltip' }, body);
  document.body.append(tip);
  place(target);
}

/** Show `build()` in a popup while the pointer is over `el` (or it has keyboard focus). */
export function withDetail<T extends HTMLElement>(el: T, build: () => HTMLElement | null): T {
  el.addEventListener('pointerenter', () => show(el, build));
  el.addEventListener('pointerleave', () => { if (owner === el) hideDetail(); });
  el.addEventListener('focus', () => show(el, build));
  el.addEventListener('blur', () => { if (owner === el) hideDetail(); });
  return el;
}

// A popup whose card was re-rendered away (the HUD and lobby redraw often) must not linger.
if (typeof window !== 'undefined') {
  setInterval(() => { if (owner && !owner.isConnected) hideDetail(); }, 250);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideDetail(); });
}
