// A tiny self-contained campaign for rules tests (independent of the real content files).
import type { Content } from '../src/data';
import type {
  AgendaDef, CampaignDef, EncounterCard, EnemyDef, ItemDef, PerkDef, TraitDef, WandererDef,
} from '../src/core/types';

export const FIX = 'fixture';

const byId = <T extends { id: string }>(l: T[]): Record<string, T> => Object.fromEntries(l.map((x) => [x.id, x]));
const look = { body: 'beast' as const, color: 0x888888 };

export const enemies: EnemyDef[] = [
  { id: 'rat', name: 'Ash Rat', level: 1, weak: ['head', 'body'], abilities: [], text: '', look },
  { id: 'wolf', name: 'Glass Wolf', level: 2, weak: ['legs'], abilities: ['blitz', 'swift'], text: '', look },
  { id: 'cultist', name: 'Cinder Adept', level: 'X', side: 0, weak: ['arms'], abilities: [], text: '', look },
  { id: 'ghost', name: 'Pale Wisp', level: 1, weak: ['body'], abilities: ['wild', 'flee'], text: '', look },
  { id: 'brute', name: 'Stone Brute', level: 3, weak: ['head'], abilities: ['armored', 'loot'], text: '', look },
  { id: 'archer', name: 'Thorn Archer', level: 1, weak: ['arms'], abilities: ['ranged'], text: '', look },
  { id: 'ogre', name: 'Bog Ogre', level: 2, omenClass: 'rat', weak: ['body'], abilities: [], text: '', look },
];

export const items: ItemDef[] = [
  { id: 'stick', name: 'Ash Stick', slot: 'weapon', cost: 0, text: '', sigils: ['M'], tags: ['starter'] },
  { id: 'bow', name: 'Reed Bow', slot: 'weapon', cost: 3, text: '', ranged: true, sigils: ['A'] },
  { id: 'cloak', name: 'Moth Cloak', slot: 'apparel', cost: 2, text: '', armor: 1, ward: 1 },
  { id: 'tonic', name: 'Red Tonic', slot: 'potion', cost: 1, text: '', use: [{ k: 'heal', n: 4 }] },
  { id: 'charm', name: 'Salt Charm', slot: 'trinket', cost: 2, text: '', ward: 1 },
  { id: 'toad', name: 'Wise Toad', slot: 'familiar', cost: 2, text: '', helps: ['I'] },
  { id: 'plate', name: 'Slag Plate', slot: 'apparel', cost: 4, text: '', armor: 2 },
  { id: 'haste', name: 'Hasteroot', slot: 'potion', cost: 3, text: '', use: [{ k: 'movement', n: 2 }] },
  { id: 'quick', name: 'Quicksilver', slot: 'potion', cost: 5, text: '', use: [{ k: 'stride', n: 3 }] },
  { id: 'boots', name: 'League Laces', slot: 'trinket', cost: 12, text: '', stride: 3, tags: ['rare'] },
];

export const agendas: AgendaDef[] = [
  { id: 'flat', title: 'Old Debt', text: '', points: 2, rule: { k: 'flat' }, omen: ['rat'] },
  { id: 'f0', title: 'Cinder Oath', text: '', points: 3, rule: { k: 'faction', side: 0 }, omen: ['cultist'] },
  { id: 'f1', title: 'Iron Oath', text: '', points: 3, rule: { k: 'faction', side: 1 }, omen: ['wolf'] },
  { id: 'map', title: 'Cartographer', text: '', points: 2, rule: { k: 'mapRevealed', pct: 50 }, omen: ['archer'] },
  { id: 'all', title: 'Seven Marks', text: '', points: 5, rule: { k: 'allSigils' }, omen: [] },
  { id: 'sig', title: 'Two Marks', text: '', points: 2, rule: { k: 'sigils', n: 2 }, omen: [] },
  { id: 'gold', title: 'Hoarder', text: '', points: 2, rule: { k: 'glimmer', n: 6 }, omen: [] },
  { id: 'quest', title: 'Errand Runner', text: '', points: 3, rule: { k: 'quests', n: 1 }, omen: [] },
  { id: 'kill', title: 'Hunter', text: '', points: 2, rule: { k: 'kills', n: 1 }, omen: ['ghost'] },
  { id: 'items', title: 'Packrat', text: '', points: 2, rule: { k: 'items', n: 3 }, omen: [] },
  { id: 'crowd', title: 'Crowd Pleaser', text: '', points: 9, rule: { k: 'flat' }, omen: [], minPlayers: 3 },
];

export const perks: PerkDef[] = [
  { id: 'p-m', name: 'Heavy Swing', sigil: 'M', text: '', effect: 'reroll' },
  { id: 'p-g', name: 'Thick Hide', sigil: 'G', text: '', effect: 'ignoreWound' },
  { id: 'p-c', name: 'Smooth Talk', sigil: 'C', text: '', effect: [{ k: 'glimmer', n: 2 }] },
  { id: 'p-i', name: 'Quick Study', sigil: 'I', text: '', effect: [{ k: 'xp', n: 1 }] },
];

export const traits: TraitDef[] = [{ id: 'brave', name: 'Brave', text: '' }];

export const wanderers: WandererDef[] = [
  { id: 'brawler', name: 'Brawler', species: 'orc', text: '', sigil: 'M', trait: 'brave', gear: ['stick', 'tonic'], look: { color: 1, hat: 'none', body: 'x' } },
  { id: 'sage', name: 'Sage', species: 'elf', text: '', sigil: 'I', trait: 'brave', gear: ['stick'], look: { color: 2, hat: 'none', body: 'x' } },
];

export const encounters: EncounterCard[] = [
  {
    id: 'w1', deck: 'wild', title: 'Whispering Stones', text: '',
    options: [
      { label: 'Read the runes', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'xp', n: 1 }], text: 'You learn.', fail: [{ k: 'damage', n: 1 }], failText: 'Ouch.' },
      { label: 'Pocket a pebble', effects: [{ k: 'glimmer', n: 1 }], text: 'Shiny.' },
    ],
  },
  {
    id: 'w2', deck: 'wild', title: 'Fallen Peddler', text: '',
    options: [
      { label: 'Loot', effects: [{ k: 'itemDraw' }], text: 'Loot!' },
      { label: 'Bury', effects: [{ k: 'xp', n: 1 }] },
    ],
  },
  {
    id: 's1', deck: 'shop', title: 'A Busy Market', text: '', keep: true,
    options: [
      { label: 'Help a trader', test: { sigils: ['M'], diff: 1 }, effects: [{ k: 'glimmer', n: 1 }], text: 'Paid.' },
      { label: 'Watch the crowd', effects: [{ k: 'xp', n: 1 }], text: 'You learn.' },
      { label: 'Just shop', effects: [{ k: 'shop' }], text: 'Shopping.' },
    ],
  },
  {
    id: 't1', deck: 'town', title: 'Market Day', text: '', keep: true,
    options: [
      { label: 'Browse', effects: [{ k: 'shop' }], text: 'Stalls open.' },
      { label: 'Rest at the inn', effects: [{ k: 'heal', n: 2 }], text: 'You rest.' },
    ],
  },
  {
    id: 't2', deck: 'town', title: 'Town Crier', text: '',
    options: [
      { label: 'Listen', effects: [{ k: 'startQuest', id: 'q2' }, { k: 'agenda', n: 1 }], text: 'News.' },
      { label: 'Pay for news', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'power', side: 1, n: 1 }] },
    ],
  },
  {
    id: 'c1', deck: 'crypt', title: 'Bone Choir', text: '',
    options: [
      { label: 'Flee', effects: [{ k: 'wild', n: 1 }], text: 'Cold.' },
      { label: 'Sing along', req: { sigil: 'C' }, forced: true, effects: [{ k: 'xp', n: 2 }] },
      { label: 'Pray', effects: [{ k: 'power', side: 0, n: 1 }, { k: 'endTurn' }] },
    ],
  },
  {
    id: 'q1card', deck: 'library', title: 'The Shrine', text: '',
    options: [{ label: 'Light the lamp', effects: [{ k: 'questStep', id: 'q1', step: 1 }, { k: 'power', side: 0, n: 1 }], text: 'The lamp burns.' }],
  },
  {
    id: 'q2card', deck: 'library', title: 'The Tower', text: '',
    options: [{ label: 'Climb', effects: [{ k: 'questDone', id: 'q2' }, { k: 'glimmer', n: 3 }], text: 'Done.' }],
  },
];

export const campaign: CampaignDef = {
  id: FIX,
  title: 'Fixture Vale',
  blurb: '',
  factions: [
    { name: 'Cinder Lodge', short: 'Cinder', text: '', color: 0xff0000 },
    { name: 'Iron Pact', short: 'Iron', text: '', color: 0x0000ff },
  ],
  layout: [
    { hex: { q: 0, r: 0 }, tile: 'start' },
    { hex: { q: 1, r: 0 }, tile: 'grove', faceUp: true },
    { hex: { q: 2, r: 0 }, tile: 'field', faceUp: true },
    { hex: { q: 1, r: 1 }, tile: 'peak', faceUp: true },
    { hex: { q: 0, r: 1 }, tile: 'bog', faceUp: true },
    { hex: { q: -1, r: 0 }, tile: 'blight', faceUp: true },
    { hex: { q: 1, r: -1 }, tile: 'tower' },
    { hex: { q: 0, r: -1 }, tile: 'shrine' },
    { hex: { q: -1, r: 1 }, tile: 'crater' },
    { hex: { q: 2, r: -1 }, tile: 'field2' },
    { hex: { q: 3, r: 0 }, tile: 'field3' },
    { hex: { q: -1, r: -1 }, tile: 'field4' },
  ],
  tiles: [
    { id: 'start', name: 'Lantern Rest', terrain: 'plains', spaces: 5, icons: ['town'], tags: ['start'] },
    { id: 'grove', name: 'Hush Grove', terrain: 'forest', spaces: 3, icons: ['wild'], tags: ['grove'] },
    { id: 'field', name: 'Wide Field', terrain: 'plains', spaces: 4, icons: [], tags: [] },
    { id: 'peak', name: 'Grey Peak', terrain: 'mountain', spaces: 3, icons: [], tags: [] },
    { id: 'bog', name: 'Sour Bog', terrain: 'marsh', spaces: 3, icons: [], tags: [] },
    { id: 'blight', name: 'Blight Scar', terrain: 'blighted', spaces: 3, icons: ['crypt'], tags: [] },
    { id: 'tower', name: 'Leaning Tower', terrain: 'ruins', spaces: 3, icons: [], tags: ['tower'], spawns: ['wolf'] },
    { id: 'shrine', name: 'Moss Shrine', terrain: 'plains', spaces: 3, icons: ['wild'], tags: ['shrine'] },
    { id: 'crater', name: 'Star Crater', terrain: 'crater', spaces: 3, icons: ['crypt'], tags: ['crater'], spawns: ['cultist'] },
    { id: 'field2', name: 'Far Field', terrain: 'plains', spaces: 4, icons: ['wild'], tags: [], spawns: ['rat'] },
    { id: 'field3', name: 'Edge Field', terrain: 'plains', spaces: 3, icons: [], tags: [] },
    { id: 'field4', name: 'North Field', terrain: 'plains', spaces: 4, icons: ['town'], tags: [] },
  ],
  enemies,
  items: [],
  encounters: [],
  quests: [
    { id: 'q1', title: 'Light the Shrine', text: '', main: true, steps: [[{ text: 'Go to the shrine', at: 'shrine', card: 'q1card' }], [{ text: 'Kill a rat', onKill: 'rat', effects: [{ k: 'glimmer', n: 2 }] }]] },
    { id: 'q2', title: 'Climb the Tower', text: '', steps: [[{ text: 'Climb', at: 'tower', card: 'q2card' }]] },
  ],
  startQuests: ['q1'],
  powerEvents: [
    { side: 0, at: 3, title: 'Cinders Spread', text: 'Ash falls.', effects: [{ k: 'everyone', effects: [{ k: 'glimmer', n: 1 }] }] },
  ],
  trackLength: 6,
  intro: '',
  endings: [
    { side: 0, text: 'Ash.' },
    { side: 1, text: 'Iron.' },
    { side: 'none', text: 'Peace.' },
  ],
};

export function fixtureContent(): Content {
  return {
    campaign,
    tiles: byId(campaign.tiles),
    enemies: byId(enemies),
    items: byId(items),
    encounters: byId(encounters),
    quests: byId(campaign.quests),
    agendas: byId(agendas),
    perks: byId(perks),
    traits: byId(traits),
    wanderers: byId(wanderers),
  };
}
