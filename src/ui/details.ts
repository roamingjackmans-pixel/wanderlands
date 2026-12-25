// Full details for a wanderer (hover a wanderer card in the lobby, your own card in the HUD, or another player's chip):
// what their starting sigil does, what their trait unlocks in this campaign, and every piece of starting gear with
// all its numbers. Also an item's own detail (hover a gear slot). Text is worked out from the content and the rules,
// so it stays true when either changes.
import type { AgendaDef, EnemyAbility, EnemyDef, ItemDef, PerkDef, Sigil, Terrain, TileDef, TraitRule, WandererDef } from '../core/types';
import type { SpaceFeature } from '../core/spaces';
import { hitsToKill } from '../core/dice';
import { ARMORED_EXTRA, DICE, DIE_FACES, ENCOUNTER_LEVELS, PERK_CHOICES, SLOW_GROUND_COST, STARTER_SELL, SWIFT_STEPS, levelBump, WILD_ENEMY_HIT, WILD_GROUND, X_BASE, X_MAX, X_STEP } from '../data/balance';
import { bodyFigure, partsOf, partsText } from './body';
import type { Content } from '../data';
import { h, hex } from './dom';
import { classIconURL } from '../scene/classIcons';
import type { OmenClassView, OmenView } from '../scene/omenPile';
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
      h('li', null, 'Gain sigils by levelling up. Pick one you already hold and you choose a perk instead.')));
}

/** What a perk does, in plain words. */
export function perkRuleText(p: PerkDef): string {
  if (p.effect === 'reroll') return `Always on: +1 reroll in every skill test and fight that uses ${sigilName(p.sigil)}.`;
  if (p.effect === 'ignoreWound') return 'Always on: ignore 1 star against you in every fight and enemy attack.';
  return `Use once (click it on your turn): ${effectsText(p.effect)}.`;
}

export function perkDetail(p: PerkDef): HTMLElement {
  return h('div', null,
    h('div', { class: 'detail-title' }, sigilChip(p.sigil), h('b', null, p.name), h('span', { class: 'muted small' }, ' · perk')),
    h('p', { class: 'small flavor' }, p.text),
    h('p', { class: 'small rule' }, perkRuleText(p)));
}

/** One enemy class an omen names: its lair badge (the same one as on the tiles), its name, and "none on the board". */
export function omenLine(k: OmenClassView): HTMLElement {
  const src = classIconURL(k.body, 64);
  return h('span', { class: `omen-class${k.none ? ' none' : ''}`, 'data-class': k.cls },
    src ? h('img', { class: 'omen-ico', src, alt: '', width: 28, height: 28 }) : null,
    h('span', { class: 'omen-name', style: k.faction ? `border-bottom: 2px solid ${k.faction}` : undefined }, k.name),
    k.none ? h('span', { class: 'omen-none' }, 'none') : null);
}

/** The last omen drawn, in full (hover the discard spot on the table or the omen banner); `left`: cards in the pile. */
export function omenDetail(v: OmenView | null, left: number | null): HTMLElement {
  const pile = left === null ? null : h('p', { class: 'small muted' }, `Omen pile: ${plural(left, 'card')} left (it is the agenda deck; it reshuffles when it runs out).`);
  if (!v) return h('div', null, h('div', { class: 'detail-title' }, h('b', null, 'Omen pile'), h('span', { class: 'muted small' }, ' · no omen drawn yet')),
    h('p', { class: 'small rule' }, 'At the end of each round the top card is drawn as the omen: only enemies of the kinds it shows wake and act.'), pile);
  return h('div', { class: 'detail-omen' },
    h('div', { class: 'detail-title' }, h('b', null, v.title), h('span', { class: 'muted small' }, ' · last omen')),
    v.text ? h('p', { class: 'small flavor' }, v.text) : null,
    v.classes.length ? h('div', { class: 'omen-classes' }, ...v.classes.map(omenLine)) : h('p', { class: 'small muted' }, 'No enemies answer this omen.'),
    h('p', { class: 'small rule' }, v.classes.some((k) => !k.none)
      ? 'Enemies of these kinds woke and acted at the end of the round; kinds marked none had nobody on the board.'
      : 'None of its kinds were on the board: nothing happened.'),
    pile);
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
    case 'armor': return `+${r.n} armor: blocks ${plural(r.n, 'more star')} against you in every fight and enemy attack.`;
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
    if (it.bonusZones?.length) out.push(`Every die also strikes the ${partsText(it.bonusZones)}, so more dice land on a part the enemy can take.`);
  }
  if (it.armor) out.push(`Armor ${it.armor}: blocks ${plural(it.armor, 'star')} against you in every fight and enemy attack.`);
  if (it.ward) out.push(`Ward ${it.ward}: each time you'd take Wildmagic, take ${it.ward} less${it.slot === 'trinket' ? ' (works from your pack)' : ''}.`);
  if (it.slot === 'familiar') out.push(it.helps?.length ? `+1 reroll in skill tests using ${it.helps.map(sigilName).join(' or ')}.` : 'Keeps you company.');
  if (it.slot === 'potion' && it.use?.length) out.push(`Drink (free, on your turn): ${effectsText(it.use)}. Used up.`);
  if (it.stride) out.push(`While you carry it, each move action gives ${it.stride} movement instead of 2.`);
  if (it.slot === 'trinket' && !it.ward && !it.stride) out.push('Carried in your pack. Some story choices need it.');
  out.push(it.cost > 0 ? `Worth ${it.cost} glimmer (sells for ${Math.max(0, it.cost - 1)}).` : `Starting gear: sells for ${STARTER_SELL} glimmer.`);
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
        h('li', null, `Level up and draw ${sigilName(w.sigil)} again and you choose one of ${PERK_CHOICES} perks instead${perks.length ? `, such as ${perks.map((p) => p.name).join(' or ')}` : ''}.`))),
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

/** What an enemy ability means in play. */
export const ABILITY_TEXT: Record<EnemyAbility, { name: string; text: string }> = {
  blitz: { name: 'Blitz', text: 'fights you the moment it moves onto your space, or you step onto its space.' },
  ranged: { name: 'Ranged', text: 'attacks you from a touching space, not just its own.' },
  armored: { name: 'Armored', text: `needs ${plural(ARMORED_EXTRA, 'more star')} to defeat.` },
  wild: { name: 'Wild', text: `a blow that hurts you also gives ${WILD_ENEMY_HIT} Wildmagic (ward cancels it).` },
  loot: { name: 'Loot', text: 'drops an item when you defeat it.' },
  flee: { name: 'Flee', text: 'if it survives your fight, it goes dormant again.' },
  swift: { name: 'Swift', text: `moves ${SWIFT_STEPS} spaces when an omen wakes it (other enemies move 1).` },
};

/** Stars needed to defeat it at this level (the engine's rule, src/core/dice.ts). */
export function hitsNeeded(def: EnemyDef, level: number): number {
  return hitsToKill(DIE_FACES, DICE, def.weak, level, def.abilities.includes('armored') ? ARMORED_EXTRA : 0);
}

/** "Need 3 hits (level 2, +1 armored)" */
export function needText(def: EnemyDef, level: number): string {
  const n = hitsNeeded(def, level);
  const raw = level + (def.abilities.includes('armored') ? ARMORED_EXTRA : 0);
  return `Need ${plural(n, 'star')} (level ${level}${def.abilities.includes('armored') ? `, +${ARMORED_EXTRA} armored` : ''}${raw > n ? `, at most ${n}` : ''})`;
}

/** The enemy's figure with the parts you can hit lit. */
export function enemyFigure(def: EnemyDef, size = 56): HTMLElement {
  return bodyFigure(partsOf(def.weak), { size, label: `You can hit its ${partsText(def.weak)}`, cls: 'enemy-fig' });
}

/** An enemy's card: level now, the parts you can hit, what each ability does, and its flavour. */
export function enemyDetail(def: EnemyDef, level: number, c?: Content): HTMLElement {
  const faction = def.side !== undefined ? c?.campaign.factions[def.side] : undefined;
  const levelLine = def.level === 'X'
    ? `Level X, now ${level}: rises with ${faction ? `the ${faction.name}’s` : 'its faction’s'} power (${X_BASE} + 1 for every ${X_STEP} power, at most ${X_MAX}).`
    : `Level ${level}.`;
  return h('div', { class: 'detail-enemy' },
    h('div', { class: 'detail-title' }, h('b', { class: 'display' }, def.name), h('span', { class: 'muted small' }, ` · level ${level}`)),
    h('div', { class: 'enemy-hit-row' }, enemyFigure(def, 64),
      h('div', null,
        h('p', { class: 'small' }, h('b', null, 'You can hit: '), partsText(def.weak)),
        h('p', { class: 'small muted' }, 'A die counts only if its painted figure strikes one of these parts.'),
        h('p', { class: 'small' }, needText(def, level), '.'))),
    h('p', { class: 'small' }, levelLine, faction ? ` It leaves alone anyone pledged to the ${faction.name}.` : ''),
    def.abilities.length
      ? h('ul', { class: 'small' }, ...def.abilities.map((a) => h('li', null, h('b', null, `${ABILITY_TEXT[a].name}: `), ABILITY_TEXT[a].text)))
      : h('p', { class: 'small muted' }, 'No special abilities: it attacks when an omen wakes it on your space.'),
    def.text ? h('p', { class: 'small flavor' }, def.text) : null);
}

/** What is on one space, in plain words (City / Shop / Wild or Crypt encounters / Enemy lair: name). */
export function spaceContents(f: SpaceFeature, c?: Content): string[] {
  const out: string[] = [];
  if (f.icon === 'town') out.push('City: town encounters');
  else if (f.icon === 'wild') out.push('Wild encounters');
  else if (f.icon === 'crypt') out.push('Crypt encounters');
  if (f.shop) out.push('Shop: browse the market');
  if (f.lair) out.push(`Enemy lair: ${c?.enemies[f.lair]?.name ?? f.lair}`);
  return out;
}

/** What the little models on each kind of tile are: scenery only, named so nobody mistakes them for pieces. */
const SCENERY: Record<Terrain, string> = {
  plains: 'grass tufts and a hay bale', forest: 'pine trees', ruins: 'broken pillars and a fallen arch',
  blighted: 'blight crystals and a dead tree', mountain: 'snow-capped peaks', marsh: 'a pool and reeds',
  crater: 'a glowing pit in the ground',
};
function sceneryLine(tile: TileDef): HTMLElement | null {
  const what = SCENERY[tile.terrain];
  return what ? h('p', { class: 'small muted scenery' }, `Scenery: ${what}. Just decoration; it does nothing.`) : null;
}

/** "Encounter level 3: glimmer rewards ×3, tests one star harder" */
export function levelLine(level: number): string {
  const bump = levelBump(level);
  const bits = [level > 1 ? `glimmer rewards ×${level}` : 'the gentlest', bump ? `tests ${plural(bump, 'star')} harder, wounds and XP +${bump}` : ''].filter(Boolean);
  return `Encounter level ${level} of ${ENCOUNTER_LEVELS}: ${bits.join('; ')}.`;
}

/** A space's card: its tile, what is on it, and its ground. */
export function spaceDetail(tile: TileDef, f: SpaceFeature | null, c?: Content): HTMLElement {
  const lines = f ? spaceContents(f, c) : [];
  return h('div', { class: 'detail-space' },
    h('div', { class: 'detail-title' }, h('b', { class: 'display' }, tile.name), h('span', { class: 'muted small' }, ` · ${tile.terrain}`)),
    lines.length ? h('ul', { class: 'small' }, ...lines.map((l) => h('li', null, l))) : h('p', { class: 'small muted' }, 'Nothing here.'),
    f?.ground === 'slow' ? h('p', { class: 'small ground slow' }, `Slow ground: entering costs ${SLOW_GROUND_COST} movement`) : null,
    f?.ground === 'wild' ? h('p', { class: 'small ground wild' }, `Wildmagic ground: entering gives ${WILD_GROUND} Wildmagic`) : null,
    sceneryLine(tile));
}

/** A whole tile's card: each space's contents and ground; `hi` = the space under the pointer, highlighted. */
export function tileDetail(tile: TileDef, fs: SpaceFeature[], c?: Content, hi: number | null = null, note: string | null = null, level = 1): HTMLElement {
  const encounters = fs.some((f) => f.icon);
  return h('div', { class: 'detail-space' },
    h('div', { class: 'detail-title' }, h('b', { class: 'display' }, tile.name), h('span', { class: 'muted small' }, ` · ${tile.terrain}`)),
    encounters ? h('p', { class: `small enc-level l${level}` }, levelLine(level)) : null,
    h('ul', { class: 'small tile-spaces' }, ...fs.map((f, i) => h('li', { class: i === hi ? 'hi' : null }, i === hi ? h('b', null, '▸ You’re pointing here · ') : null, `Space ${i + 1}: ${spaceContents(f, c).join(', ') || 'nothing'}`,
      f.ground === 'slow' ? h('span', { class: 'ground slow' }, ` · slow ground (costs ${SLOW_GROUND_COST})`) : null,
      f.ground === 'wild' ? h('span', { class: 'ground wild' }, ` · Wildmagic ground (+${WILD_GROUND})`) : null))),
    sceneryLine(tile),
    note ? h('p', { class: 'small move-note' }, note) : null);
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
  atMouse = null;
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

// A popup that follows the mouse (hover an enemy on the table): placed below-right of the pointer, kept on screen.
let mouseX = 0;
let mouseY = 0;
let atMouse: unknown = null;

function placeAtMouse(): void {
  if (!tip) return;
  const tw = tip.offsetWidth;
  const th = tip.offsetHeight;
  let x = mouseX + 18;
  if (x + tw > innerWidth - 8) x = mouseX - 18 - tw;
  let y = mouseY + 14;
  if (y + th > innerHeight - 8) y = Math.max(8, mouseY - 14 - th);
  tip.style.left = `${Math.round(Math.max(8, x))}px`;
  tip.style.top = `${Math.round(Math.max(8, y))}px`;
}

/** Show `build()` floating by the mouse for `key` (the same key again just keeps it); null hides it. */
export function detailAtMouse(key: unknown, build: (() => HTMLElement | null) | null): void {
  if (!build || key === null) {
    if (atMouse !== null) { hideDetail(); atMouse = null; }
    return;
  }
  if (atMouse === key && tip) return;
  const body = build();
  if (!body) return;
  hideDetail();
  atMouse = key;
  tip = h('div', { class: 'detail-tip panel parchment at-mouse', role: 'tooltip' }, body);
  document.body.append(tip);
  placeAtMouse();
}

// A popup whose card was re-rendered away (the HUD and lobby redraw often) must not linger.
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    if (atMouse !== null && tip) placeAtMouse();
  }, { passive: true });
  setInterval(() => { if (owner && !owner.isConnected) hideDetail(); }, 250);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideDetail(); });
}
