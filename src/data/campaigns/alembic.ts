// Campaign: The Bottled Ember. Alembic Guild (side 0, the established power: alchemists selling bottled magic) vs the
// Ashen Wardens (side 1, the challenger: zealots who burn magic-users). 29 tiles, ~90 minutes.
// Conventions (shared with every campaign): generic enemy ids 'beast', 'raider', 'horror', 'faction0' (side 0, level
// 'X'), 'faction1' (side 1, level 'X'); start tile tagged 'start'; every tile also carries its own id-ish tag (quests use
// `at` with these tags); library card ids start 'lib-', campaign deck cards 'al-'. onKill / onFlag objectives rely on
// the engine advancing the quest (step+1, or done on the last step); their `effects` are extra rewards only.
import type { CampaignDef, EncounterCard, EnemyDef, ItemDef, PowerEvent, QuestDef, TileDef } from '../../core/types';

// ---------------------------------------------------------------------------------------------------------------
// Tiles

const tiles: TileDef[] = [
  { id: 'al-cauldronford', name: 'Cauldronford', terrain: 'plains', spaces: 5, icons: ['town'], tags: ['start', 'cauldronford'], text: 'A crossroads town built around a cauldron the size of a pond. Everyone passes through; nobody admits to staying.' },
  { id: 'al-caravan-rest', name: 'Caravan Rest', terrain: 'plains', icons: ['wild'], tags: ['caravan-rest', 'guild'], spawns: ['faction0'], text: 'Guild wagons circle here at night, guarded by men in glass helmets.' },
  { id: 'al-orchard', name: 'The Glass Orchard', terrain: 'forest', icons: ['wild'], tags: ['orchard'], text: 'Trees bearing crystal apples. Bite one and you will taste last Tuesday.' },
  { id: 'al-tollbridge', name: 'Cracked Toll-bridge', terrain: 'plains', icons: ['wild'], tags: ['tollbridge'], spawns: ['raider'], text: 'Half a bridge over a dry river. The toll is still collected, by whoever is biggest.' },
  { id: 'al-grey-mile', name: 'The Grey Mile', terrain: 'blighted', icons: ['wild'], tags: ['grey-mile', 'wardens'], spawns: ['faction1'], text: 'A mile of ash where the Wardens burned a wizard\'s town. The wind still smells of singed books.' },
  { id: 'al-witchwood', name: 'Witchwood', terrain: 'forest', icons: ['wild'], tags: ['witchwood'], text: 'Every tree has a face carved in it. Some of them were carved recently. From the inside.' },
  { id: 'al-mossbottom', name: 'Mossbottom', terrain: 'marsh', icons: ['town'], tags: ['mossbottom', 'village'], text: 'A village on stilts. The well water has started to glow, which the locals call "a feature".' },
  { id: 'al-still-yard', name: 'The Still-Yard', terrain: 'ruins', icons: ['wild'], tags: ['still-yard', 'guild'], spawns: ['faction0'], text: 'A forest of copper stills, all bubbling. The Guild brews here day and night.' },
  { id: 'al-great-alembic', name: 'The Great Alembic', terrain: 'ruins', icons: ['town'], tags: ['great-alembic', 'guild'], spawns: ['faction0'], text: 'The Guild\'s tower: one enormous distilling flask, three storeys tall, with offices in the bubbles.' },
  { id: 'al-hissing-flats', name: 'Hissing Flats', terrain: 'crater', icons: ['wild'], tags: ['flats'], spawns: ['beast'], text: 'Salt pans that hiss when stepped on. Something under the crust hisses back.' },
  { id: 'al-weeping-spire', name: 'The Weeping Spire', terrain: 'mountain', icons: ['wild'], tags: ['spire'], spawns: ['raider'], text: 'A wizard\'s tower turned to stone. Its windows drip silver tears that never reach the ground.' },
  { id: 'al-scorch-scar', name: 'Scorch Scar', terrain: 'blighted', icons: ['wild'], tags: ['scorch-scar'], spawns: ['horror'], text: 'A long burn across the land, still warm. Shadows here fall the wrong way.' },
  { id: 'al-charcoal-camp', name: 'Charcoal Camp', terrain: 'forest', icons: ['wild'], tags: ['charcoal-camp', 'wardens'], spawns: ['faction1'], text: 'Warden charcoal-burners make the fuel for their pyres here, singing hymns about soot.' },
  { id: 'al-ashford', name: 'Ashford', terrain: 'plains', spaces: 4, icons: ['town'], tags: ['ashford', 'wardens'], spawns: ['faction1'], text: 'A Warden town. Every door is painted grey; every hearth is inspected weekly for "unnatural flames".' },
  { id: 'al-bonepipe-barrow', name: 'Bonepipe Barrow', terrain: 'ruins', icons: ['crypt'], tags: ['barrow'], spawns: ['horror'], text: 'A burial mound with organ pipes made of thighbones. When the wind blows, it plays a dirge.' },
  { id: 'al-mirror-fen', name: 'Mirror Fen', terrain: 'marsh', icons: ['wild'], tags: ['mirror-fen'], spawns: ['beast'], text: 'Still pools reflect a sky without the crack. Moon-lilies bloom on the ones that lie.' },
  { id: 'al-hermit-hut', name: 'Old Tansy\'s Hut', terrain: 'forest', icons: ['wild'], tags: ['hermit-hut'], text: 'A hut on chicken legs that has been sitting down for twenty years. Tansy says its knees are bad.' },
  { id: 'al-sunken-chapel', name: 'The Sunken Chapel', terrain: 'blighted', icons: ['crypt'], tags: ['chapel'], text: 'A chapel half-swallowed by the ground. The bell still rings at midnight, from below.' },
  { id: 'al-copperworks', name: 'The Copperworks', terrain: 'ruins', icons: ['wild'], tags: ['copperworks', 'guild'], text: 'Where the Guild hammers out its stills. The run-off pipe leads, conveniently, toward Mossbottom.' },
  { id: 'al-bottle-barrens', name: 'The Bottle Barrens', terrain: 'blighted', icons: ['wild'], tags: ['bottle-dump'], spawns: ['beast'], text: 'Where the Guild dumps its failed brews. Millions of bottles, some still burping.' },
  { id: 'al-saltglass-market', name: 'Saltglass Market', terrain: 'plains', spaces: 4, icons: ['town'], tags: ['saltglass-market', 'market'], text: 'A market under a dome of fused salt and glass. Every trader swears neutrality and sells to both sides.' },
  { id: 'al-cinder-vault', name: 'The Cinder Vault', terrain: 'ruins', icons: ['crypt'], tags: ['cinder-vault'], spawns: ['cinder-wyrm'], text: 'An archmage\'s strongroom on the crater rim. The doors are warm to the touch, and getting warmer.' },
  { id: 'al-ember-crater', name: 'The Ember Crater', terrain: 'crater', icons: ['wild'], tags: ['ember-crater'], spawns: ['horror'], text: 'Where a piece of the burning sky came down. At its heart, something still glows like a coal that refuses to die.' },
  { id: 'al-pyre', name: 'The Pyre of Cinders', terrain: 'blighted', icons: ['wild'], tags: ['pyre', 'wardens'], spawns: ['faction1'], text: 'The Wardens\' great bonfire, never allowed to go out. They feed it books, wands and the occasional wizard.' },
  { id: 'al-gallowgap', name: 'Gallowgap', terrain: 'mountain', icons: ['wild'], tags: ['gallowgap', 'raiders'], spawns: ['raider'], text: 'A mountain pass where the Bottle-Breakers gang hangs its victims\' boots as a warning. Lots of boots.' },
  { id: 'al-drowned-library', name: 'The Drowned Library', terrain: 'marsh', icons: ['crypt'], tags: ['drowned-library'], spawns: ['horror'], text: 'A great library sunk into the fen. Books float in the reading rooms, still turning their own pages.' },
  { id: 'al-hollowmere', name: 'Hollowmere', terrain: 'plains', icons: ['town'], tags: ['hollowmere', 'haven'], text: 'A quiet town that hides magic-users from the Wardens and taxes from the Guild. Nobody asks questions here.' },
  { id: 'al-tuskmire', name: 'Tuskmire Wallows', terrain: 'forest', icons: ['wild'], tags: ['wallows'], spawns: ['beast'], text: 'Muddy woods churned up by boars with glass tusks. The trees here have been sharpened.' },
  { id: 'al-violet-quarry', name: 'The Violet Quarry', terrain: 'mountain', icons: ['wild'], tags: ['quarry'], spawns: ['beast'], text: 'Stone stained purple by seeping wildmagic. The Guild grinds it into potion powder.' },
];

const layout: CampaignDef['layout'] = [
  { hex: { q: 0, r: 0 }, tile: 'al-cauldronford', faceUp: true },
  // ring 1
  { hex: { q: 1, r: 0 }, tile: 'al-caravan-rest' },
  { hex: { q: 1, r: -1 }, tile: 'al-orchard' },
  { hex: { q: 0, r: -1 }, tile: 'al-tollbridge' },
  { hex: { q: -1, r: 0 }, tile: 'al-grey-mile' },
  { hex: { q: -1, r: 1 }, tile: 'al-witchwood' },
  { hex: { q: 0, r: 1 }, tile: 'al-mossbottom' },
  // ring 2
  { hex: { q: 2, r: 0 }, tile: 'al-still-yard' },
  { hex: { q: 2, r: -1 }, tile: 'al-great-alembic', faceUp: true }, // the Guild's seat: face up from the start, garrisoned
  { hex: { q: 2, r: -2 }, tile: 'al-hissing-flats' },
  { hex: { q: 1, r: -2 }, tile: 'al-weeping-spire' },
  { hex: { q: 0, r: -2 }, tile: 'al-scorch-scar' },
  { hex: { q: -1, r: -1 }, tile: 'al-charcoal-camp' },
  { hex: { q: -2, r: 0 }, tile: 'al-ashford', faceUp: true }, // the Wardens' seat: face up from the start, garrisoned
  { hex: { q: -2, r: 1 }, tile: 'al-bonepipe-barrow' },
  { hex: { q: -2, r: 2 }, tile: 'al-mirror-fen' },
  { hex: { q: -1, r: 2 }, tile: 'al-hermit-hut' },
  { hex: { q: 0, r: 2 }, tile: 'al-sunken-chapel' },
  { hex: { q: 1, r: 1 }, tile: 'al-copperworks' },
  // ring 3 (partial)
  { hex: { q: 3, r: 0 }, tile: 'al-bottle-barrens' },
  { hex: { q: 3, r: -2 }, tile: 'al-saltglass-market' },
  { hex: { q: 1, r: -3 }, tile: 'al-cinder-vault' },
  { hex: { q: 0, r: -3 }, tile: 'al-ember-crater' },
  { hex: { q: -1, r: -2 }, tile: 'al-pyre' },
  { hex: { q: -2, r: -1 }, tile: 'al-gallowgap' },
  { hex: { q: -3, r: 2 }, tile: 'al-drowned-library' },
  { hex: { q: -1, r: 3 }, tile: 'al-hollowmere' },
  { hex: { q: 1, r: 2 }, tile: 'al-tuskmire' },
  { hex: { q: 2, r: 1 }, tile: 'al-violet-quarry' },
];

// ---------------------------------------------------------------------------------------------------------------
// Enemies: the 5 generic kinds + 3 specials

const enemies: EnemyDef[] = [
  { id: 'beast', name: 'Glass-tusk Boar', level: 1, weak: ['legs', 'body'], abilities: ['blitz', 'swift'], text: 'A wild pig with tusks of Sundering glass. It charges anything shiny, including the sun.', look: { body: 'beast', color: 0x9a6b4f } },
  { id: 'raider', name: 'Bottle-Breaker', level: 2, weak: ['head', 'arms'], abilities: ['loot', 'ranged'], text: 'Scavenger gangs who rob Guild caravans and drink whatever they steal. Unpredictable, for obvious reasons.', look: { body: 'humanoid', color: 0x7a5a3a } },
  { id: 'horror', name: 'Ember Wraith', level: 3, weak: ['body'], abilities: ['wild', 'blitz'], text: 'A shape of smoke and cinders that drifted out of the crater. It burns without fire and hungers without a mouth.', look: { body: 'undead', color: 0xff6a2a } },
  { id: 'faction0', name: 'Guild Enforcer', level: 'X', side: 0, weak: ['arms', 'legs'], abilities: ['armored'], text: 'A collections agent in glass-plated armour, with a potion for every argument and an invoice for every potion.', look: { body: 'humanoid', color: 0x3fa7a0 } },
  { id: 'faction1', name: 'Ashen Zealot', level: 'X', side: 1, weak: ['head', 'body'], abilities: ['blitz'], text: 'A grey-robed fanatic with a torch in each hand and a sermon in each breath. Magic users are kindling.', look: { body: 'humanoid', color: 0x6b6b6b } },
  { id: 'homunculus', name: 'Runaway Homunculus', level: 1, omenClass: 'beast', weak: ['head', 'arms', 'legs'], abilities: ['flee', 'loot'], text: 'A thumb-sized person brewed in a Guild flask. It escaped with a pocketful of reagents and a strong sense of injustice.', look: { body: 'blob', color: 0xd7a0e0 } },
  { id: 'bottle-golem', name: 'Bottle Golem', level: 3, omenClass: 'faction0', weak: ['body'], abilities: ['armored', 'wild'], text: 'A Guild guardian made of ten thousand fused bottles. Every blow sloshes; every shard fizzes.', look: { body: 'golem', color: 0x7fd6c9 } },
  { id: 'cinder-wyrm', name: 'The Cinder Wyrm', level: 4, omenClass: 'horror', weak: ['head'], abilities: ['blitz', 'wild', 'armored'], text: 'An archmage\'s pet salamander that swallowed a spark of the Ember and grew to fill the vault. It does not like visitors.', look: { body: 'beast', color: 0xd9481e } },
];

// ---------------------------------------------------------------------------------------------------------------
// Faction items

const items: ItemDef[] = [
  { id: 'al-guild-license', name: 'Guild Brewing License', slot: 'trinket', cost: 5, ward: 1, tags: ['faction0'], text: 'A stamped brass licence. Guild Enforcers wave you through; Wardens would very much like a word.' },
  { id: 'al-guild-panacea', name: 'Guild Panacea', slot: 'potion', cost: 7, use: [{ k: 'heal', n: 5 }, { k: 'cleanse', n: 3 }], tags: ['faction0'], text: 'The Guild\'s flagship cure-all, now with 10% less regret. Heal 5, cleanse 3.' },
  { id: 'al-retort-gun', name: 'Brass Retort Gun', slot: 'weapon', cost: 9, sigils: ['S', 'A'], ranged: true, bonusZones: ['arms'], tags: ['faction0'], text: 'Fires boiling reagents in a neat arc. Patent pending.' },
  { id: 'al-ashen-brand', name: 'Ashen Brand', slot: 'weapon', cost: 8, sigils: ['M', 'G'], bonusZones: ['body'], tags: ['faction1'], text: 'A Warden\'s branding iron, always hot. Leaves a mark on everything it touches, including the conversation.' },
  { id: 'al-cinder-mantle', name: 'Cinder Mantle', slot: 'apparel', cost: 10, armor: 1, ward: 2, tags: ['faction1'], text: 'Grey wool soaked in pyre ash. Wildmagic will not touch it, and neither will most people.' },
  { id: 'al-warden-ash', name: 'Pouch of Pyre Ash', slot: 'potion', cost: 4, use: [{ k: 'cleanse', n: 5 }, { k: 'damage', n: 1 }], tags: ['faction1'], text: 'Rub it on your skin. It burns the magic out, and a little of you with it. Cleanse 5, take 1 damage.' },
];

// ---------------------------------------------------------------------------------------------------------------
// Quests

const quests: QuestDef[] = [
  {
    id: 'mq-ember', title: 'The Bottled Ember', main: true,
    text: 'A living coal of the Sundering burns in the Ember Crater. The Guild wants to bottle it and sell its power by the spoonful; the Wardens want it drowned in ash. Whoever holds it holds the future.',
    steps: [
      [
        { text: 'Learn what the Guild is brewing at the Still-Yard', at: 'still-yard', card: 'lib-mq-1' },
        { text: 'Or hear the Wardens\' sermon at Ashford', at: 'ashford', card: 'lib-mq-1b' },
      ],
      [{ text: 'Descend into the Ember Crater', at: 'ember-crater', card: 'lib-mq-2' }],
      [{ text: 'Break into the Cinder Vault and take the Ember', at: 'cinder-vault', card: 'lib-mq-3' }],
      [
        { text: 'Deliver the Ember to the Great Alembic', at: 'great-alembic', card: 'lib-mq-4a' },
        { text: 'Or cast the Ember onto the Pyre of Cinders', at: 'pyre', card: 'lib-mq-4b' },
      ],
      [{ text: 'Return to Cauldronford for the reckoning', at: 'cauldronford', card: 'lib-mq-5' }],
    ],
  },
  {
    id: 'sq-leaky-still', title: 'The Leaky Still',
    text: 'Mossbottom\'s well has started to glow, and so have the children. Someone upstream is leaking.',
    steps: [
      [{ text: 'Inspect the glowing well in Mossbottom', at: 'mossbottom', card: 'lib-leak-1' }],
      [{ text: 'Follow the run-off pipe to the Copperworks', at: 'copperworks', card: 'lib-leak-2' }],
    ],
  },
  {
    id: 'sq-witch-trial', title: 'Trial by Smoke',
    text: 'The Wardens of Ashford have arrested a hedge-witch for "unlicensed miracles". The pyre is being stacked.',
    steps: [
      [{ text: 'Attend the trial in Ashford', at: 'ashford', card: 'lib-trial-1' }],
      [{ text: 'Smuggle the witch to Hollowmere', at: 'hollowmere', card: 'lib-trial-2' }],
    ],
  },
  {
    id: 'sq-boar', title: 'Tusks for the Tanner',
    text: 'A Saltglass trader pays well for glass tusks. The boars disagree with this arrangement.',
    steps: [
      [{ text: 'Kill a Glass-tusk Boar', onKill: 'beast', effects: [{ k: 'glimmer', n: 1 }] }],
      [{ text: 'Sell the tusks at Saltglass Market', at: 'saltglass-market', card: 'lib-boar-2' }],
    ],
  },
  {
    id: 'sq-apprentice', title: 'The Drowned Apprentice',
    text: 'A Guild apprentice went into the Drowned Library for an old recipe and has not come out. His mother is offering a reward. So is the Wardens\' bounty board.',
    steps: [
      [{ text: 'Search the Drowned Library', at: 'drowned-library', card: 'lib-app-1' }],
      [
        { text: 'Return the apprentice to the Great Alembic', at: 'great-alembic', card: 'lib-app-2a' },
        { text: 'Or hand him to the Wardens at Ashford', at: 'ashford', card: 'lib-app-2b' },
      ],
    ],
  },
  {
    id: 'sq-bottle', title: 'A Bottle Older Than the World',
    text: 'Rumour says one bottle in the Barrens predates the Sundering, and whatever is inside remembers the world whole.',
    steps: [
      [{ text: 'Dig through the Bottle Barrens', at: 'bottle-dump', card: 'lib-bottle-1' }],
      [{ text: 'Have Old Tansy identify it', at: 'hermit-hut', card: 'lib-bottle-2' }],
    ],
  },
  {
    id: 'sq-deserter', title: 'The Deserter\'s Ash',
    text: 'A young Warden wants out. Wardens do not let people out.',
    steps: [
      [{ text: 'Find the deserter at Charcoal Camp', at: 'charcoal-camp', card: 'lib-des-1' }],
      [
        { text: 'See her safely to Hollowmere', at: 'hollowmere', card: 'lib-des-2' },
        { text: 'Or defeat an Ashen Zealot hunting her', onKill: 'faction1', effects: [{ k: 'xp', n: 2 }] },
      ],
    ],
  },
  {
    id: 'sq-homunculus', title: 'Small Grievances',
    text: 'A batch of homunculi escaped the Still-Yard with a stolen recipe and a manifesto. The Guild wants them back, preferably in jars.',
    steps: [
      [{ text: 'Get the details at the Still-Yard', at: 'still-yard', card: 'lib-hom-1' }],
      [
        { text: 'Catch the ringleader in the Glass Orchard', at: 'orchard', card: 'lib-hom-2' },
        { text: 'Or squash a Runaway Homunculus', onKill: 'homunculus', effects: [{ k: 'glimmer', n: 3 }] },
      ],
    ],
  },
  {
    id: 'sq-moonlily', title: 'Moon-lily for Old Tansy',
    text: 'Old Tansy needs a moon-lily for a remedy. They only bloom on reflections that lie.',
    steps: [
      [{ text: 'Pick a moon-lily in Mirror Fen', at: 'mirror-fen', card: 'lib-lily-1' }],
      [{ text: 'Bring it to Old Tansy\'s hut', at: 'hermit-hut', card: 'lib-lily-2' }],
    ],
  },
  {
    id: 'sq-spire', title: 'Tears of the Spire',
    text: 'The Weeping Spire was a wizard named Orlo, who turned himself to stone to escape the Sundering. He wants to stop crying.',
    steps: [
      [{ text: 'Speak with the Weeping Spire', at: 'spire', card: 'lib-spire-1' }],
      [{ text: 'Recover Orlo\'s heart from Bonepipe Barrow', at: 'barrow', card: 'lib-spire-2' }],
      [{ text: 'Ring the bell of the Sunken Chapel', at: 'chapel', card: 'lib-spire-3' }],
    ],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Encounters: library cards (quests) + a few campaign wild/town cards

const library: EncounterCard[] = [
  // ---- Main quest ----
  {
    id: 'lib-mq-1', deck: 'library', title: 'The Still-Yard Ledger',
    text: 'Among the bubbling stills, a clerk with singed sleeves is updating a ledger titled "EMBER: PROJECTED REVENUE". He looks up. "Are you the new courier?"',
    options: [
      { label: '"Yes. Where am I going?"', flavor: 'You straighten your collar and play the new hire as if you meant to all along.', test: { sigils: ['C', 'K'], diff: 1 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 2 }], text: 'He hands you an advance and a map to the crater. The Guild is pleased with its new courier.', fail: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'damage', n: 1 }], failText: 'He sees through you, but you grab the map on your way out of the window.' },
      { label: 'Steal the ledger for the Wardens', flavor: 'You wait for the clerk to turn his back, then ease the ledger off the desk.', test: { sigils: ['A', 'I'], diff: 2 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'xp', n: 1 }], text: 'The ledger shows where the Ember lies, and how much the Guild plans to charge for it. The Wardens will be furious.', fail: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'spawn', enemy: 'faction0', where: 'here' }], failText: 'You get a glimpse of the map, and an Enforcer gets a glimpse of you.' },
      { label: 'Ask about the missing apprentice on the notice board', flavor: 'You point at the curling notice and ask, idly, who the missing lad was.', effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'startQuest', id: 'sq-apprentice' }], text: 'While the clerk complains about staff, you read the crater map over his shoulder.' },
    ],
  },
  {
    id: 'lib-mq-1b', deck: 'library', title: 'The Sermon of Ash',
    text: 'In Ashford square, the Warden-Mother preaches: "The Guild would bottle the fire that broke the world and SELL it to us! Who will go to the crater and stop them?"',
    options: [
      { label: 'Raise your hand', flavor: 'You lift your arm high above the crowd of grey-robed heads.', effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 2 }], text: 'She anoints you with ash. It stings, and drives out the wildmagic.' },
      { label: 'Heckle on the Guild\'s behalf', flavor: 'You cup your hands and shout a sales pitch for bottled fire across the square.', req: { aligned: 0 }, test: { sigils: ['C'], diff: 2 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'power', side: 0, n: 1 }], text: 'Half the crowd laughs. The Guild will hear of your loyalty.', fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'mq-ember', step: 1 }], failText: 'The crowd throws stones, but in the scuffle you hear where the crater is.' },
      { label: 'Listen quietly and note the directions', flavor: 'You stand at the edge of the crowd, nodding, and memorise every word.', test: { sigils: ['I'], diff: 1 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 1 }, { k: 'xp', n: 1 }], text: 'Sermons are full of useful geography.', fail: [{ k: 'endTurn' }], failText: 'The sermon goes on for four hours.' },
    ],
  },
  {
    id: 'lib-mq-2', deck: 'library', title: 'The Heart of the Crater',
    text: 'At the bottom of the crater, the ground is glass and the air shimmers. Tracks lead to the Cinder Vault on the rim: something dragged the Ember inside, and something enormous is guarding it.',
    options: [
      { label: 'Study the scorch trails', flavor: 'You crouch on the hot glass and trace the black trails with a fingertip.', test: { sigils: ['I', 'S'], diff: 2 }, effects: [{ k: 'agenda', n: 1 }, { k: 'questStep', id: 'mq-ember', step: 2 }, { k: 'xp', n: 2 }, { k: 'reveal', tag: 'cinder-vault' }], text: 'You read the burn marks like a map. The vault looms into view.', fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'mq-ember', step: 2 }], failText: 'You get too close to the glow, but you see where the tracks lead.' },
      { label: 'Scrape up ember-glass for sale', flavor: 'You kneel with a knife and pry up shards of the crater\'s glowing floor.', effects: [{ k: 'agenda', n: 1 }, { k: 'questStep', id: 'mq-ember', step: 2 }, { k: 'glimmer', n: 3 }, { k: 'wild', n: 2 }], text: 'Pockets full of warm glass. Your hands tingle for days.' },
      { label: 'Follow the silver tears to the Spire', flavor: 'You catch a silver drop on your palm and set off after the rest.', effects: [{ k: 'agenda', n: 1 }, { k: 'questStep', id: 'mq-ember', step: 2 }, { k: 'startQuest', id: 'sq-spire' }], text: 'Not all the tracks are scorch marks. Some are tears, and they lead north to a weeping tower.' },
    ],
  },
  {
    id: 'lib-mq-3', deck: 'library', title: 'The Cinder Vault',
    text: 'Inside the vault it is hot as a bread oven. On a pedestal sits a coal the size of a fist, beating like a heart. Coiled around the pedestal, snoring, is a salamander as long as a river barge.',
    options: [
      { label: 'Tiptoe in and snatch it', flavor: 'You slip off your boots and creep past the coils of a sleeping wyrm.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 3 }, { k: 'flag', id: 'ember-taken' }, { k: 'xp', n: 2 }], text: 'Your hands blister, but the Ember is yours. The wyrm snores on.', fail: [{ k: 'damage', n: 3 }, { k: 'spawn', enemy: 'cinder-wyrm', where: 'here' }], failText: 'The wyrm wakes. It is not a morning wyrm.' },
      { label: 'Bottle it properly', flavor: 'You uncork a heat-proof flask and approach the beating coal with care.', req: { item: 'al-guild-license' }, effects: [{ k: 'questStep', id: 'mq-ember', step: 3 }, { k: 'flag', id: 'ember-taken' }, { k: 'power', side: 0, n: 1 }], text: 'The licence includes a containment flask. Of course it does.' },
      { label: 'Smother it in ash and carry it cool', flavor: 'You pour grey ash over the coal, a handful at a time, and hold your breath.', req: { aligned: 1 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 3 }, { k: 'flag', id: 'ember-taken' }, { k: 'power', side: 1, n: 1 }], text: 'The Warden way: the Ember dims to a sulky glow.' },
      { label: 'Fight the wyrm for it', flavor: 'You draw your weapon and step between the wyrm and its treasure.', test: { sigils: ['M', 'G'], diff: 3 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 3 }, { k: 'flag', id: 'ember-taken' }, { k: 'xp', n: 3 }], text: 'A brutal fight. The wyrm slinks into the dark, beaten, and the Ember is yours.', fail: [{ k: 'damage', n: 4 }, { k: 'wild', n: 1 }], failText: 'It swats you out of the vault like a fly.' },
    ],
  },
  {
    id: 'lib-mq-4a', deck: 'library', title: 'The Great Alembic',
    text: 'The Guildmaster, a tall woman with blue-stained fingers, receives the Ember in a crystal flask. "With this," she breathes, "nobody need ever suffer again. For a reasonable fee."',
    options: [
      { label: 'Hand it over', flavor: 'You hold out the warm flask and watch her eyes light up.', effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-guild' }, { k: 'power', side: 0, n: 3 }, { k: 'glimmer', n: 5 }], text: 'She pays generously. Behind her, the Great Alembic begins to glow.' },
      { label: 'Negotiate a cut', flavor: 'You keep one hand on the flask and name your price with a straight face.', test: { sigils: ['C'], diff: 2 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-guild' }, { k: 'power', side: 0, n: 2 }, { k: 'glimmer', n: 8 }], text: 'A share of all future profits. You are now, technically, management.', fail: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-guild' }, { k: 'power', side: 0, n: 3 }], failText: 'She takes it anyway and thanks you for your "donation".' },
      { label: 'Ask for a cure instead of coin', flavor: 'You keep your grip on the flask and ask if her stills can mend a person.', effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-guild' }, { k: 'power', side: 0, n: 3 }, { k: 'item', id: 'al-guild-panacea' }, { k: 'cleanse', n: 4 }], text: 'She shrugs and gives you the first bottle off the line.' },
    ],
  },
  {
    id: 'lib-mq-4b', deck: 'library', title: 'The Pyre of Cinders',
    text: 'The Warden-Mother lifts the Ember with iron tongs. "The fire that broke the world," she says, "will now burn for its sins." The pyre roars green.',
    options: [
      { label: 'Cast it into the flames', flavor: 'You step up to the roaring pyre with the Ember held high.', effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-wardens' }, { k: 'power', side: 1, n: 3 }, { k: 'cleanse', n: 5 }], text: 'The pyre screams. Across the land, wildmagic dims a little.' },
      { label: 'Demand a place in their ranks', flavor: 'You plant your feet before the Warden-Mother and ask to wear the grey.', test: { sigils: ['G', 'C'], diff: 2 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-wardens' }, { k: 'power', side: 1, n: 3 }, { k: 'item', id: 'al-cinder-mantle' }], text: 'They wrap you in a mantle of ash. You are one of them now.', fail: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-wardens' }, { k: 'power', side: 1, n: 2 }, { k: 'damage', n: 1 }], failText: 'They take the Ember and brand your hand "for your trouble".' },
      { label: 'Palm a spark before it burns', flavor: 'You lean close to the tongs as if for a better look, fingers ready.', req: { sigil: 'S' }, test: { sigils: ['S', 'A'], diff: 3 }, effects: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-wardens' }, { k: 'power', side: 1, n: 2 }, { k: 'sigil' }], text: 'A tiny spark, hidden in your fist. It teaches you something the Wardens never will.', fail: [{ k: 'questStep', id: 'mq-ember', step: 4 }, { k: 'flag', id: 'ember-wardens' }, { k: 'power', side: 1, n: 3 }, { k: 'wild', n: 3 }], failText: 'The spark bites. The Wardens do not notice; they are too busy cheering.' },
    ],
  },
  {
    id: 'lib-mq-5', deck: 'library', title: 'The Reckoning at Cauldronford',
    text: 'Everyone in Cauldronford has heard what you did with the Ember. The great cauldron is boiling over. Both factions\' banners hang in the square, one of them noticeably higher.',
    options: [
      { label: 'Raise a toast to the Guild', flavor: 'You climb onto a crate, lift a mug and turn toward the Guild banner.', req: { flag: 'ember-guild' }, effects: [{ k: 'questDone', id: 'mq-ember' }, { k: 'power', side: 0, n: 2 }, { k: 'xp', n: 3 }], text: 'Free potions for everyone! (Small print applies.)' },
      { label: 'Lead the Warden march', flavor: 'You fall in at the front of the grey ranks and set the pace.', req: { flag: 'ember-wardens' }, effects: [{ k: 'questDone', id: 'mq-ember' }, { k: 'power', side: 1, n: 2 }, { k: 'xp', n: 3 }], text: 'Torches up and down the street. Some of the hedge-witches leave town quietly.' },
      { label: 'Tell the town the whole truth', flavor: 'You climb onto the cauldron\'s rim and clear your throat for a long story.', test: { sigils: ['C', 'I'], diff: 2 }, effects: [{ k: 'questDone', id: 'mq-ember' }, { k: 'xp', n: 4 }, { k: 'perk' }], text: 'Nobody likes it, but everybody listens. You become a local legend.', fail: [{ k: 'questDone', id: 'mq-ember' }, { k: 'xp', n: 2 }], failText: 'Nobody listens. You go and have a drink.' },
      { label: 'Slip away before the speeches', flavor: 'You edge toward the back of the square while everyone fixes their hair.', effects: [{ k: 'questDone', id: 'mq-ember' }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'Your pockets somehow fill on the way out.' },
    ],
  },

  // ---- The Leaky Still ----
  {
    id: 'lib-leak-1', deck: 'library', title: 'The Glowing Well',
    text: 'Mossbottom\'s well water is a cheerful violet. A child drinks from it and floats two inches off the ground. "It wears off," says her mother, not convincingly.',
    options: [
      { label: 'Taste the water', flavor: 'You lower a cup into the violet water and take a cautious sip.', test: { sigils: ['G', 'S'], diff: 1 }, effects: [{ k: 'questStep', id: 'sq-leaky-still', step: 1 }, { k: 'xp', n: 1 }], text: 'Copper, saltpetre and Guild-grade lavender. It came from the Copperworks.', fail: [{ k: 'questStep', id: 'sq-leaky-still', step: 1 }, { k: 'wild', n: 2 }], failText: 'You float for an hour, but from up there you can see the pipe.' },
      { label: 'Follow the pipe upstream', flavor: 'You trace the rusted pipe back into the reeds, one squelching step at a time.', effects: [{ k: 'questStep', id: 'sq-leaky-still', step: 1 }], text: 'A rusted run-off pipe snakes toward the Copperworks.' },
    ],
  },
  {
    id: 'lib-leak-2', deck: 'library', title: 'The Run-off Valve',
    text: 'A cracked valve at the Copperworks dribbles violet sludge into the marsh. A foreman sees you looking. "That\'s a licensed leak," he says.',
    options: [
      { label: 'Fix it quietly', flavor: 'You wait for the foreman to go for lunch, then roll up your sleeves.', test: { sigils: ['I', 'M'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-leaky-still' }, { k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'Leak fixed, scandal avoided. The Guild sends a thank-you basket.', fail: [{ k: 'wild', n: 2 }], failText: 'The valve sprays you violet. Try again.' },
      { label: 'Tinker it shut', flavor: 'You kneel at the valve with a wrench and a fistful of borrowed washers.', req: { trait: 'tinker' }, effects: [{ k: 'questDone', id: 'sq-leaky-still' }, { k: 'xp', n: 3 }], text: 'A wrench, a wad of gum and a firm word. Done.' },
      { label: 'Smash the whole works', flavor: 'You heft the nearest hammer and size up the whole humming works.', test: { sigils: ['M'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-leaky-still' }, { k: 'power', side: 1, n: 1 }, { k: 'xp', n: 2 }], text: 'The Wardens will love this. The Guild will not.', fail: [{ k: 'damage', n: 2 }, { k: 'spawn', enemy: 'faction0', where: 'here' }], failText: 'The works are sturdier than you are. An Enforcer arrives to discuss the damage.' },
      { label: 'Read the notice pinned by the valve', flavor: 'You lean in close and squint at the faded, official-looking print.', effects: [{ k: 'startQuest', id: 'sq-homunculus' }, { k: 'xp', n: 1 }], text: 'Pinned by the valve: "MISSING: 40 HOMUNCULI. ARMED. ANGRY." Maybe later for the leak.' },
    ],
  },

  // ---- Trial by Smoke ----
  {
    id: 'lib-trial-1', deck: 'library', title: 'The Trial of Mother Brindle',
    text: 'An old hedge-witch stands bound before the Ashford tribunal. Her crime: healing a farmer\'s cow with a song. The cow is present, as a witness.',
    options: [
      { label: 'Argue her defence', flavor: 'You rise before the tribunal and address the cow as a key witness.', test: { sigils: ['C', 'I'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-witch-trial', step: 1 }, { k: 'power', side: 0, n: 1 }, { k: 'xp', n: 1 }], text: 'You convince them the cow healed itself. Brindle is released into your custody, glaring at the cow.', fail: [{ k: 'damage', n: 1 }], failText: 'Overruled. Very loudly.' },
      { label: 'Break her out at night', flavor: 'You wait for moonrise, then creep toward the cells with a borrowed key.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-witch-trial', step: 1 }, { k: 'power', side: 0, n: 1 }], text: 'Over the wall, through the pig-pen, away.', fail: [{ k: 'spawn', enemy: 'faction1', where: 'here' }, { k: 'damage', n: 2 }], failText: 'A Warden on the wall spots you. Brindle stays in her cell, and you have company.' },
      { label: 'Let the Wardens have her', flavor: 'You fold your arms, stay silent and let the tribunal do its work.', effects: [{ k: 'questDone', id: 'sq-witch-trial' }, { k: 'power', side: 1, n: 1 }, { k: 'glimmer', n: 3 }, { k: 'startQuest', id: 'sq-deserter' }], text: 'The pyre is lit. A young Warden in the crowd turns away, sick, and you see her slip out toward Charcoal Camp.' },
    ],
  },
  {
    id: 'lib-trial-2', deck: 'library', title: 'Safe in Hollowmere',
    text: 'Hollowmere\'s gatekeeper looks at Mother Brindle, looks at you, and opens the gate without a word.',
    options: [
      { label: 'Accept her blessing', flavor: 'You bow your head as the old witch lays a hand upon your brow.', effects: [{ k: 'questDone', id: 'sq-witch-trial' }, { k: 'sigil' }, { k: 'cleanse', n: 2 }], text: 'She sings a short song over you. You feel cleverer, and a cow somewhere moos approvingly.' },
      { label: 'Ask her for a potion recipe', flavor: 'You pull out a scrap of paper and ask her to go slowly.', effects: [{ k: 'questDone', id: 'sq-witch-trial' }, { k: 'item', id: 'greater-draught' }, { k: 'xp', n: 1 }], text: 'She brews it on the spot, in your own canteen.' },
    ],
  },

  // ---- Tusks for the Tanner ----
  {
    id: 'lib-boar-2', deck: 'library', title: 'The Tusk Trader',
    text: 'A tusk trader at Saltglass Market holds your glass tusks to the light. "Flawless. Mostly. I\'ll give you..." He names a number.',
    options: [
      { label: 'Take the offer', flavor: 'You nod, hold out your hand and let him count it out.', effects: [{ k: 'questDone', id: 'sq-boar' }, { k: 'glimmer', n: 5 }], text: 'Coin in hand. The trader looks far too happy.' },
      { label: 'Haggle hard', flavor: 'You laugh at his number and start pointing out every flaw in his eye.', test: { sigils: ['C', 'K'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-boar' }, { k: 'glimmer', n: 8 }], text: 'He weeps. You do not.', fail: [{ k: 'questDone', id: 'sq-boar' }, { k: 'glimmer', n: 3 }], failText: 'He walks away; a rival pays less.' },
      { label: 'Have them carved into a weapon', flavor: 'You ask about a carver and describe the weapon you have in mind.', effects: [{ k: 'questDone', id: 'sq-boar' }, { k: 'item', id: 'glass-saber' }], text: 'The trader\'s cousin is a smith. Of course he is.' },
    ],
  },

  // ---- The Drowned Apprentice ----
  {
    id: 'lib-app-1', deck: 'library', title: 'Among the Floating Books',
    text: 'Waist-deep in the reading room, a soggy apprentice is clinging to a bookshelf, surrounded by circling books that snap like pike.',
    options: [
      { label: 'Fight off the books', flavor: 'You wade in swinging, aiming for the spines of the nastiest books.', test: { sigils: ['M', 'A'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-apprentice', step: 1 }, { k: 'xp', n: 2 }], text: 'Paper cuts everywhere, but you have him.', fail: [{ k: 'damage', n: 2 }], failText: 'The books drive you back into the corridor. The apprentice is still clinging on.' },
      { label: 'Read them to sleep', flavor: 'You open a dull volume and start reading aloud in a soothing monotone.', test: { sigils: ['I', 'S'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-apprentice', step: 1 }, { k: 'xp', n: 2 }, { k: 'itemDraw', slot: 'potion' }], text: 'A lullaby from the index. The apprentice even saved the recipe.', fail: [{ k: 'wild', n: 2 }], failText: 'You stumble over a word and the books glow angrily. Try again.' },
      { label: 'Throw him a rope and pull', flavor: 'You brace on the shelf, toss the rope and haul for all you are worth.', effects: [{ k: 'questStep', id: 'sq-apprentice', step: 1 }, { k: 'damage', n: 1 }], text: 'Inelegant, wet and effective.' },
    ],
  },
  {
    id: 'lib-app-2a', deck: 'library', title: 'A Mother\'s Gratitude',
    text: 'The apprentice\'s mother turns out to be the Guild\'s deputy treasurer. She hugs her son, then you, then reaches for her purse.',
    options: [
      { label: 'Accept the reward', flavor: 'You hold out your hands as she counts out coins from a heavy purse.', effects: [{ k: 'questDone', id: 'sq-apprentice' }, { k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 6 }], text: 'Guild money, freshly minted.' },
      { label: 'Ask for a licence instead', flavor: 'You wave the purse away and ask about the stamped paper on her desk.', effects: [{ k: 'questDone', id: 'sq-apprentice' }, { k: 'power', side: 0, n: 1 }, { k: 'item', id: 'al-guild-license' }], text: 'Stamped and sealed on the spot.' },
    ],
  },
  {
    id: 'lib-app-2b', deck: 'library', title: 'The Bounty Paid',
    text: 'The Wardens of Ashford take the dripping apprentice, recipe and all. "He will be re-educated," says a sergeant. "Gently. Mostly."',
    options: [
      { label: 'Collect the bounty', flavor: 'You hold out your palm to the sergeant and try not to look at the boy.', effects: [{ k: 'questDone', id: 'sq-apprentice' }, { k: 'power', side: 1, n: 1 }, { k: 'glimmer', n: 4 }, { k: 'item', id: 'al-warden-ash' }], text: 'Coin and a pouch of holy ash.' },
      { label: 'Keep the recipe for yourself', flavor: 'You tuck the stained recipe into your boot while nobody is looking.', test: { sigils: ['A', 'C'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-apprentice' }, { k: 'power', side: 1, n: 1 }, { k: 'item', id: 'liquid-memory' }], text: 'They never knew it was there.', fail: [{ k: 'questDone', id: 'sq-apprentice' }, { k: 'power', side: 1, n: 1 }, { k: 'damage', n: 1 }], failText: 'They find it, burn it, and cuff you for good measure.' },
    ],
  },

  // ---- A Bottle Older Than the World ----
  {
    id: 'lib-bottle-1', deck: 'library', title: 'Digging in the Barrens',
    text: 'Bottles to the horizon, clinking in the wind. Somewhere in here is one that hums.',
    options: [
      { label: 'Dowse for it', flavor: 'You cut a forked stick and walk slowly, waiting for it to twitch.', req: { item: 'dowsing-rod' }, effects: [{ k: 'questStep', id: 'sq-bottle', step: 1 }, { k: 'xp', n: 1 }], text: 'The rod twitches straight to it. Easy.' },
      { label: 'Search methodically', flavor: 'You mark out a grid with string and work through it bottle by bottle.', test: { sigils: ['I', 'G'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-bottle', step: 1 }], text: 'Three hours, ten thousand bottles, one hum.', fail: [{ k: 'wild', n: 1 }, { k: 'spawn', enemy: 'beast', where: 'here' }], failText: 'You disturb a boar wallowing in broken glass.' },
      { label: 'Dig at random', flavor: 'You pick a spot that feels lucky and start flinging bottles aside.', test: { sigils: ['K'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-bottle', step: 1 }, { k: 'glimmer', n: 1 }], text: 'First try! And a coin, too.', fail: [{ k: 'damage', n: 1 }], failText: 'Glass. So much glass.' },
    ],
  },
  {
    id: 'lib-bottle-2', deck: 'library', title: 'Tansy\'s Appraisal',
    text: 'Old Tansy holds the bottle up to a candle. Inside, tiny and perfect, is a green field under an unbroken sky. "Oh," she says softly. "I remember that."',
    options: [
      { label: 'Uncork it together', flavor: 'You pull up a stool beside Tansy and reach for the cork together.', effects: [{ k: 'questDone', id: 'sq-bottle' }, { k: 'cleanse', n: 6 }, { k: 'heal', n: 4 }, { k: 'xp', n: 2 }], text: 'A breath of the old world fills the hut. You both cry a little.' },
      { label: 'Sell it to the Guild', flavor: 'You wrap the bottle in a cloth and set off toward the Guild offices.', effects: [{ k: 'questDone', id: 'sq-bottle' }, { k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 7 }], text: 'Tansy does not speak to you for a while.' },
      { label: 'Let Tansy brew with it', flavor: 'You hand the bottle to Tansy and watch her reach for her biggest pot.', effects: [{ k: 'questDone', id: 'sq-bottle' }, { k: 'item', id: 'bottled-epiphany' }], text: 'She distils a single drop of genius from the memory.' },
    ],
  },

  // ---- The Deserter's Ash ----
  {
    id: 'lib-des-1', deck: 'library', title: 'Soot and Doubt',
    text: 'Behind the charcoal kilns, a young Warden named Ida Greyhand scrubs ash from her face. "I lit the pyre for a witch once," she says. "I cannot do it again."',
    options: [
      { label: 'Promise to get her out', flavor: 'You take her sooty hand and swear you will see her somewhere safe.', effects: [{ k: 'questStep', id: 'sq-deserter', step: 1 }, { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'grey-mile' }], text: 'She grabs her bag. Somewhere behind you, a horn sounds: they know.' },
      { label: 'Disguise her as a charcoal-burner', flavor: 'You rub charcoal on her cheeks and teach her to slouch like a burner.', test: { sigils: ['I', 'C'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-deserter', step: 1 }, { k: 'xp', n: 1 }], text: 'Soot is the perfect disguise, here.', fail: [{ k: 'questStep', id: 'sq-deserter', step: 1 }, { k: 'spawn', enemy: 'faction1', where: 'here' }], failText: 'A sergeant recognises her. Run.' },
      { label: 'Turn her in', flavor: 'You glance toward the Warden barracks and weigh what she just told you.', effects: [{ k: 'questFail', id: 'sq-deserter' }, { k: 'power', side: 1, n: 1 }, { k: 'glimmer', n: 2 }], text: 'Two glimmer. That is what she was worth to them.' },
    ],
  },
  {
    id: 'lib-des-2', deck: 'library', title: 'A New Name',
    text: 'In Hollowmere, Ida burns her grey robe in a perfectly ordinary fireplace and laughs for the first time in years.',
    options: [
      { label: 'Wish her well', flavor: 'You raise a cup of tea to Ida and her brand new life.', effects: [{ k: 'questDone', id: 'sq-deserter' }, { k: 'xp', n: 2 }, { k: 'item', id: 'al-ashen-brand' }], text: 'She gives you her old brand. "I will not need it."' },
      { label: 'Ask about Warden secrets', flavor: 'You lean in and ask, very quietly, what the grey robes keep hidden.', test: { sigils: ['C'], diff: 1 }, effects: [{ k: 'questDone', id: 'sq-deserter' }, { k: 'agenda', n: 1 }, { k: 'reveal', tag: 'wardens' }], text: 'She draws you a map of every Warden post.', fail: [{ k: 'questDone', id: 'sq-deserter' }, { k: 'xp', n: 1 }], failText: 'She would rather not talk about it, and fair enough.' },
    ],
  },

  // ---- Small Grievances ----
  {
    id: 'lib-hom-1', deck: 'library', title: 'The Empty Flasks',
    text: 'Forty flasks stand open on a shelf, each with a tiny rope ladder hanging out. A note in very small writing says: "WE DEMAND WAGES."',
    options: [
      { label: 'Track them to the orchard', flavor: 'You follow the trail of tiny bootprints out toward the glass orchard.', test: { sigils: ['I', 'A'], diff: 1 }, effects: [{ k: 'questStep', id: 'sq-homunculus', step: 1 }, { k: 'spawn', enemy: 'homunculus', where: 'tag', tag: 'orchard' }], text: 'Tiny footprints, very determined, heading for the Glass Orchard.', fail: [{ k: 'questStep', id: 'sq-homunculus', step: 1 }, { k: 'damage', n: 1 }], failText: 'One of them was still here, and it bites.' },
      { label: 'Take the Guild\'s contract', flavor: 'You pocket the Guild\'s warrant and a net sized for very small people.', effects: [{ k: 'questStep', id: 'sq-homunculus', step: 1 }, { k: 'glimmer', n: 2 }, { k: 'power', side: 0, n: 1 }], text: 'An advance, and a butterfly net.' },
    ],
  },
  {
    id: 'lib-hom-2', deck: 'library', title: 'The Homunculus Commune',
    text: 'In the Glass Orchard, forty thumb-sized people have built a village in an apple. Their leader, wearing a thimble helmet, points a pin at you.',
    options: [
      { label: 'Negotiate their wages', flavor: 'You kneel down to thimble height and propose a fair rate per hour.', test: { sigils: ['C'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-homunculus' }, { k: 'xp', n: 3 }, { k: 'itemDraw', slot: 'familiar' }], text: 'A fair deal. One of them insists on coming with you as your agent.', fail: [{ k: 'damage', n: 2 }], failText: 'Forty pins. All at once.' },
      { label: 'Net them for the Guild', flavor: 'You shake out a fine-meshed net and creep toward the apple village.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-homunculus' }, { k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 4 }], text: 'Back in their jars, grumbling.', fail: [{ k: 'damage', n: 1 }], failText: 'They scatter like beads and stab your ankles on the way.' },
      { label: 'Leave them be', flavor: 'You tip your hat to the thimble-helmed leader and step back carefully.', effects: [{ k: 'questDone', id: 'sq-homunculus' }, { k: 'xp', n: 1 }], text: 'They wave you off with tiny flags. It is a nice apple.' },
    ],
  },

  // ---- Moon-lily ----
  {
    id: 'lib-lily-1', deck: 'library', title: 'The Lying Pool',
    text: 'One pool in Mirror Fen shows you taller, richer and better-dressed. A moon-lily floats in the middle of it.',
    options: [
      { label: 'Wade in and pick it', flavor: 'You ignore your dashing reflection and wade toward the floating lily.', test: { sigils: ['G', 'S'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-moonlily', step: 1 }, { k: 'xp', n: 1 }], text: 'Your reflection tries to keep the lily. You win.', fail: [{ k: 'wild', n: 2 }], failText: 'Your reflection pulls you under for a bit.' },
      { label: 'Charm your reflection', flavor: 'You smile at your better-dressed self and ask it nicely for the flower.', test: { sigils: ['C'], diff: 1 }, effects: [{ k: 'questStep', id: 'sq-moonlily', step: 1 }], text: 'It hands you the lily and winks.', fail: [{ k: 'endTurn' }], failText: 'You stare at each other for hours.' },
    ],
  },
  {
    id: 'lib-lily-2', deck: 'library', title: 'Tansy\'s Remedy',
    text: 'Old Tansy crushes the moon-lily into a kettle. The hut gets up, stretches its chicken legs, and sits back down, purring.',
    options: [
      { label: 'Drink the first cup', flavor: 'You raise the steaming cup, blow on it and take the first sip.', effects: [{ k: 'questDone', id: 'sq-moonlily' }, { k: 'heal', n: 6 }, { k: 'cleanse', n: 4 }], text: 'Like moonlight going down warm.' },
      { label: 'Ask her to teach you', flavor: 'You pull a stool up to the kettle and ask to learn the recipe.', effects: [{ k: 'questDone', id: 'sq-moonlily' }, { k: 'xp', n: 3 }, { k: 'item', id: 'clarity-elixir' }], text: 'She does, at length, with a ladle for emphasis.' },
    ],
  },

  // ---- Tears of the Spire ----
  {
    id: 'lib-spire-1', deck: 'library', title: 'The Weeping Wizard',
    text: 'A stone face in the tower wall opens its eyes. "I am Orlo," it says. "I hid my heart in the Barrow so the Sundering could not break it. Now I cannot stop crying."',
    options: [
      { label: 'Promise to fetch his heart', flavor: 'You press your palm to the weeping stone and give him your word.', effects: [{ k: 'questStep', id: 'sq-spire', step: 1 }, { k: 'reveal', tag: 'barrow' }], text: 'He tells you exactly where. The tears slow, a little.' },
      { label: 'Collect his tears first', flavor: 'You hold a flask beneath the stone cheek and catch each falling tear.', test: { sigils: ['K', 'A'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-spire', step: 1 }, { k: 'item', id: 'saltwater-purge' }], text: 'A flask of wizard tears: excellent for purging wildmagic.', fail: [{ k: 'questStep', id: 'sq-spire', step: 1 }, { k: 'wild', n: 1 }], failText: 'He finds it rude, but tells you anyway.' },
    ],
  },
  {
    id: 'lib-spire-2', deck: 'library', title: 'The Heart in the Barrow',
    text: 'Deep in Bonepipe Barrow, a stone heart sits in a nest of bones that play a slow, sad song.',
    options: [
      { label: 'Take it gently', flavor: 'You cradle the stone heart in both hands as the bone-music slows.', test: { sigils: ['A', 'I'], diff: 2 }, effects: [{ k: 'questStep', id: 'sq-spire', step: 2 }, { k: 'xp', n: 1 }], text: 'The song changes key, approving.', fail: [{ k: 'questStep', id: 'sq-spire', step: 2 }, { k: 'spawn', enemy: 'horror', where: 'here' }], failText: 'The bones stop playing, and something else starts.' },
      { label: 'Grab it and run', flavor: 'You snatch the heart from its nest and sprint for the barrow mouth.', effects: [{ k: 'questStep', id: 'sq-spire', step: 2 }, { k: 'damage', n: 2 }], text: 'Thighbones make surprisingly good clubs.' },
    ],
  },
  {
    id: 'lib-spire-3', deck: 'library', title: 'The Midnight Bell',
    text: 'In the Sunken Chapel, the bell hangs underground. Ring it with Orlo\'s heart in hand and the heart will remember how to beat.',
    options: [
      { label: 'Ring the bell', flavor: 'You grip the rope with the heart pressed tight against your chest.', test: { sigils: ['S', 'G'], diff: 2 }, effects: [{ k: 'questDone', id: 'sq-spire' }, { k: 'sigil' }, { k: 'xp', n: 2 }], text: 'Far away, the Spire stops weeping and starts, very slowly, to laugh.', fail: [{ k: 'wild', n: 2 }], failText: 'The bell rings you instead. Try again.' },
      { label: 'Ring it with your whole weight', flavor: 'You wrap the rope around both fists and throw your whole body down.', effects: [{ k: 'questDone', id: 'sq-spire' }, { k: 'damage', n: 2 }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 3 }], text: 'BONG. Your teeth hurt, the heart beats, and Orlo sends a tip in thanks.' },
    ],
  },
];

const campaignDeck: EncounterCard[] = [
  {
    id: 'al-wild-ash-pilgrims', deck: 'wild', title: 'Ash Pilgrims',
    text: 'A line of grey-robed pilgrims shuffles past, chanting and smearing ash on every rock. One stops and offers you a thumbful.',
    options: [
      { label: 'Accept the ash', flavor: 'You hold still while a gentle thumb draws an ash mark across your brow.', effects: [{ k: 'cleanse', n: 2 }, { k: 'power', side: 1, n: 1 }], text: 'It stings. The pilgrims nod and move on.' },
      { label: 'Ask the youngest pilgrim why she looks so sad', flavor: 'You fall into step beside the youngest pilgrim and ask softly.', test: { sigils: ['C', 'I'], diff: 1 }, effects: [{ k: 'startQuest', id: 'sq-deserter' }, { k: 'xp', n: 1 }], text: 'She whispers: her sister at Charcoal Camp wants out.', fail: [], failText: 'She only chants louder.' },
      { label: 'Step aside', flavor: 'You flatten against a boulder and let the chanting line shuffle past.', effects: [], text: 'They pass, chanting about soot.' },
    ],
  },
  {
    id: 'al-wild-tansy-crow', deck: 'wild', title: 'Tansy\'s Crow',
    text: 'A crow lands on your shoulder with a note tied to its leg: "NEED MOON-LILY. WILL PAY IN SOUP. T."',
    options: [
      { label: 'Write back "yes"', flavor: 'You scribble a reply on the back of the note and tie it on the crow.', effects: [{ k: 'startQuest', id: 'sq-moonlily' }, { k: 'heal', n: 1 }], text: 'The crow pecks you affectionately and flies off.' },
      { label: 'Feed the crow', flavor: 'You share a crust with the crow, which eyes your fingers hopefully.', effects: [{ k: 'xp', n: 1 }, { k: 'startQuest', id: 'sq-moonlily' }], text: 'It sticks around long enough to show you where the fen is.' },
    ],
  },
  {
    id: 'al-wild-burping-cart', deck: 'wild', title: 'The Burping Cart',
    text: 'An abandoned Guild cart is full of failed potions, each burping gently. A label reads: "FOR THE BARRENS. DO NOT DRINK." Below it someone has written "and the old one is still out there".',
    options: [
      { label: 'Drink one anyway', flavor: 'You pick a bottle with an interesting burp and pull the cork.', test: { sigils: ['G', 'K'], diff: 2 }, effects: [{ k: 'heal', n: 4 }, { k: 'xp', n: 1 }], text: 'Surprisingly good. Tastes of plums.', fail: [{ k: 'wild', n: 3 }], failText: 'You burp purple for a day.' },
      { label: 'Ask around about "the old one"', flavor: 'You show the label around and ask who might be called the old one.', effects: [{ k: 'startQuest', id: 'sq-bottle' }], text: 'Barrens scavengers tell of a bottle that remembers the world before.' },
      { label: 'Sell the cart for scrap', flavor: 'You strip off the Guild seals and haggle with a passing junk dealer.', effects: [{ k: 'glimmer', n: 2 }], text: 'Wheels are wheels.' },
    ],
  },
  {
    id: 'al-wild-weeping-rain', deck: 'wild', title: 'Silver Rain',
    text: 'Silver drops fall from a clear sky, all drifting from the north. They are salty. Someone, somewhere, is very sad.',
    options: [
      { label: 'Follow the tears', flavor: 'You put the wind at your back and walk north into the silver rain.', effects: [{ k: 'startQuest', id: 'sq-spire' }, { k: 'reveal', tag: 'spire' }], text: 'They lead you to a tower that weeps.' },
      { label: 'Collect them in a flask', flavor: 'You hold an open flask up to the sky and wait for the drops.', test: { sigils: ['A'], diff: 1 }, effects: [{ k: 'cleanse', n: 2 }, { k: 'glimmer', n: 1 }], text: 'Tears of a wizard are excellent for purging wildmagic.', fail: [{ k: 'wild', n: 1 }], failText: 'The tears soak your sleeve instead, and they sting with wildmagic.' },
    ],
  },
  {
    id: 'al-town-licensed-apothecary', deck: 'town', title: 'Licensed Apothecary', keep: true,
    text: 'A spotless shop with the Guild\'s seal over the door. Every bottle has a price tag, a warranty, and a disclaimer longer than the warranty.',
    options: [
      { label: 'Browse the stalls', flavor: 'You step carefully between gleaming shelves, reading every price tag.', effects: [{ k: 'shop' }], text: '"Guild quality, Guild prices," says the clerk.' },
      { label: 'Buy a brewing licence (5 glimmer)', flavor: 'You count five coins onto the polished counter and sign where shown.', req: { glimmer: 5 }, effects: [{ k: 'glimmer', n: -5 }, { k: 'item', id: 'al-guild-license' }, { k: 'power', side: 0, n: 1 }], text: 'You are now a licensed brewer. The Guild\'s grip tightens by one more signature.' },
      { label: 'Report the shop to the Wardens', flavor: 'You memorise the shop\'s address and set off toward the Warden post.', req: { aligned: 1 }, effects: [{ k: 'power', side: 1, n: 1 }, { k: 'xp', n: 1 }], text: 'By evening, the shop has grey paint on its door.' },
      { label: 'Spot the mislabelled bottle', flavor: 'You squint along the shelves, comparing every label to what is sloshing behind it.', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }], text: 'The clerk pays you a quiet reward on the strict condition that the Guild never hears of it.', fail: [{ k: 'glimmer', n: -1 }], failText: 'You accuse a perfectly honest bottle. The clerk charges you a handling fee.' },
    ],
  },
  {
    id: 'al-town-tusk-board', deck: 'town', title: 'The Tusk Notice',
    text: 'A notice on the inn door: "GLASS TUSKS WANTED. GOOD PRICES. ASK AT SALTGLASS." Underneath, a smaller note: "Boars bite."',
    options: [
      { label: 'Take the job', flavor: 'You tear down the notice, fold it into a pocket and check your boots.', effects: [{ k: 'startQuest', id: 'sq-boar' }, { k: 'xp', n: 1 }], text: 'You tear off the notice. Now it is personal.' },
      { label: 'Buy a round and hear boar stories', flavor: 'You buy a round for the bar and ask who has the best boar story.', req: { glimmer: 1 }, effects: [{ k: 'glimmer', n: -1 }, { k: 'heal', n: 2 }, { k: 'reveal', tag: 'wallows' }], text: 'Everyone has a scar and a map to the Wallows.' },
      { label: 'Ignore it', flavor: 'You walk straight past the notice without breaking stride.', effects: [], text: 'Boars do bite.' },
      { label: 'Arm-wrestle the boar-hunter for her tusk', flavor: 'You plant your elbow on the bar across from the woman with the most scars.', test: { sigils: ['M', 'G'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }], text: 'She slaps the tusk down in defeat. Saltglass buys it the same hour.', fail: [{ k: 'damage', n: 1 }], failText: 'Your knuckles meet the bar at speed. She does not even put down her drink.' },
    ],
  },
];

// ---------------------------------------------------------------------------------------------------------------
// Power events

const powerEvents: PowerEvent[] = [
  {
    side: 0, at: 3, title: 'Licensed Brewing',
    text: 'The Alembic Guild opens franchise stalls in every town. Prices rise; so does the number of glass-helmeted Enforcers collecting them.',
    effects: [{ k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'caravan-rest' }, { k: 'everyone', effects: [{ k: 'cleanse', n: 1 }] }],
  },
  {
    side: 0, at: 6, title: 'Bottled Weather',
    text: 'The Guild starts selling storms by the jar. Some jars break. The sky turns a profitable shade of violet.',
    effects: [{ k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'still-yard' }, { k: 'everyone', effects: [{ k: 'wild', n: 1 }] }],
  },
  {
    side: 0, at: 9, title: 'The Grand Distillation',
    text: 'The Great Alembic boils over with bottled magic. Bottle Golems march out to guard the supply lines, and Cauldronford is now a Guild town.',
    effects: [{ k: 'spawn', enemy: 'bottle-golem', where: 'tag', tag: 'great-alembic' }, { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'cauldronford' }, { k: 'everyone', effects: [{ k: 'wild', n: 2 }, { k: 'glimmer', n: 2 }] }],
  },
  {
    side: 1, at: 3, title: 'Smoke on the Horizon',
    text: 'Warden bonfires light up the western hills. Every Warden outpost is suddenly very busy.',
    effects: [{ k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'grey-mile' }],
  },
  {
    side: 1, at: 6, title: 'The Purge of Mossbottom',
    text: 'The Wardens march on glowing Mossbottom to "cleanse" it. The stilts are scorched and the well is filled with ash.',
    effects: [{ k: 'flag', id: 'mossbottom-purged' }, { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'mossbottom' }, { k: 'everyone', effects: [{ k: 'cleanse', n: 2 }, { k: 'damage', n: 1 }] }],
  },
  {
    side: 1, at: 9, title: 'Bonfire of the Wise',
    text: 'The Wardens burn every book and bottle they can find in one enormous night. The land is cleaner. The people are colder.',
    effects: [{ k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'cauldronford' }, { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'hollowmere' }, { k: 'everyone', effects: [{ k: 'cleanse', n: 3 }, { k: 'damage', n: 2 }] }],
  },
];

// ---------------------------------------------------------------------------------------------------------------

export const ALEMBIC: CampaignDef = {
  id: 'alembic',
  title: 'The Bottled Ember',
  blurb: 'Alchemists bottle the magic that broke the world and sell it back by the spoonful; zealots want every drop burned. Somewhere in a crater, the fire that started it all is still alive.',
  factions: [
    { name: 'The Alembic Guild', short: 'Guild', text: 'Potion-brewers who rebuilt the towns with bottled magic: cures, light, clean water, all at a reasonable price. Their prices are never reasonable.', color: 0x3fa7a0 },
    { name: 'The Ashen Wardens', short: 'Wardens', text: 'Grey-robed zealots who blame magic for the Sundering and burn anyone who uses it. Plenty of people think they have a point.', color: 0x9a9a9a },
  ],
  layout,
  tiles,
  enemies,
  items,
  encounters: [...library, ...campaignDeck],
  quests,
  startQuests: ['mq-ember', 'sq-leaky-still', 'sq-witch-trial'],
  powerEvents,
  trackLength: 12,
  intro: 'Thirty years after the Sundering cracked the sky, Cauldronford still smells of brimstone and soup. The Alembic Guild sells the wasteland its cures, bottle by expensive bottle. The Ashen Wardens burn anyone they catch with a wand. Now word has spread of an Ember, a living coal from the fire that broke the world, glowing in a crater to the north. Whoever bottles it, or burns it, will decide what kind of world grows back. Pull up a chair, wanderer. The Ember is waiting.',
  endings: [
    { side: 0, text: 'The Alembic Guild triumphs. Every town glows with bottled light, every ache has a cure, and every cure has an invoice. The world is mended, under licence. Somewhere in the Great Alembic, the Ember bubbles away, very profitably.' },
    { side: 1, text: 'The Ashen Wardens triumph. Bonfires burn on every hill, the wildmagic dims, and the sky\'s crack seems a little smaller. So do the people. Hedge-witches whisper songs in cellars, and wait.' },
    { side: 'none', text: 'Neither Guild nor Wardens win the land. The Ember\'s fate passes into legend, the factions sulk in their towers, and the wasteland belongs, for now, to the people who wander it. That is you. Mind the boars.' },
  ],
};
