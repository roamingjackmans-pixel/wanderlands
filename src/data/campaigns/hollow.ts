// Campaign three: "Kettles and Crowns". The Hearthbound (side 0, established) are a league of walled potion-trading
// towns grown rich on crater-brine; the Hollow Crown (side 1, challenger) is the legion of King Vauldric the
// Unfinished, an undead sorcerer-king climbing out of the crater in the north-east corner. The map is a half-disc:
// kettle-towns and marsh in the west and south, blight and bone crowding in toward the crater. Twist: the League's
// Founders' Seal on every town gate was cast from the melted Hollow Crown, and crater-brine is the king himself
// leaking out. Every id here is prefixed 'hollow-' except the five generic enemy kinds the agenda omens wake.
import type { CampaignDef } from '../../core/types';

export const HOLLOW: CampaignDef = {
  id: 'hollow',
  title: 'Kettles and Crowns',
  blurb:
    'The walled potion-towns of the Hearthbound brew their fortunes from crater-brine. Something at the bottom of the crater would like its brine back, and its crown, and possibly your skull for the choir.',
  factions: [
    {
      name: 'The Hearthbound',
      short: 'Hearth',
      text: 'A league of walled market-towns that survived the Sundering by brewing potions and charging for them. They keep the gates barred, the kettles hot and the ledgers balanced, in that order.',
      color: 0xd98a2b,
    },
    {
      name: 'The Hollow Crown',
      short: 'Crown',
      text: 'The risen legion of King Vauldric the Unfinished, a sorcerer-king who died halfway through a spell and has been trying to finish ever since. His soldiers are very loyal. They have nothing else to do.',
      color: 0x7b5fb0,
    },
  ],

  layout: [
    { hex: { q: 0, r: 0 }, tile: 'hollow-kettlewick', faceUp: true },
    { hex: { q: -1, r: 0 }, tile: 'hollow-longwall', faceUp: true },
    { hex: { q: 1, r: 0 }, tile: 'hollow-brineflats', faceUp: true },
    { hex: { q: 0, r: -1 }, tile: 'hollow-sallowmere' },
    { hex: { q: -1, r: -1 }, tile: 'hollow-tallowfield' },
    { hex: { q: -1, r: -2 }, tile: 'hollow-ledger' },
    { hex: { q: 0, r: -2 }, tile: 'hollow-picklewood' },
    { hex: { q: 0, r: -3 }, tile: 'hollow-gallowstor' },
    { hex: { q: 1, r: -3 }, tile: 'hollow-ossuary' },
    { hex: { q: 2, r: -3 }, tile: 'hollow-singingrim' },
    { hex: { q: 3, r: -3 }, tile: 'hollow-crater', faceUp: true }, // the Crown's seat (garrisoned)
    { hex: { q: 1, r: -2 }, tile: 'hollow-ashroad' },
    { hex: { q: 2, r: -2 }, tile: 'hollow-mourning' },
    { hex: { q: 3, r: -2 }, tile: 'hollow-cinderslope' },
    { hex: { q: 1, r: -1 }, tile: 'hollow-fallowkeep', faceUp: true }, // the Hearthbound seat (garrisoned)
    { hex: { q: 2, r: -1 }, tile: 'hollow-rut' },
    { hex: { q: 3, r: -1 }, tile: 'hollow-catacombs' },
    { hex: { q: 3, r: 0 }, tile: 'hollow-gallowsgrass' },
    { hex: { q: 2, r: 0 }, tile: 'hollow-vats' },
    { hex: { q: 2, r: 1 }, tile: 'hollow-bitterwell' },
    { hex: { q: 1, r: 1 }, tile: 'hollow-ladle' },
    { hex: { q: 1, r: 2 }, tile: 'hollow-ferrow' },
    { hex: { q: 0, r: 1 }, tile: 'hollow-hayfield' },
    { hex: { q: 0, r: 2 }, tile: 'hollow-sinkholes' },
    { hex: { q: 0, r: 3 }, tile: 'hollow-still' },
    { hex: { q: -1, r: 1 }, tile: 'hollow-gibbet' },
    { hex: { q: -1, r: 2 }, tile: 'hollow-candlemire' },
  ],

  tiles: [
    {
      id: 'hollow-kettlewick', name: 'Kettlewick', terrain: 'plains', spaces: 5, icons: ['town'], tags: ['start', 'kettlewick'],
      text: 'The first and loudest of the Hearthbound towns: a ring of walls around a ring of kettles around a council that never stops arguing about prices.',
    },
    {
      id: 'hollow-longwall', name: 'The Long Wall', terrain: 'plains', icons: ['wild'], tags: ['wall'], spawns: ['faction0'],
      text: 'A wall that runs from nowhere to nowhere, built in a panic after the crater first coughed. The wardens patrol it anyway.',
    },
    {
      id: 'hollow-brineflats', name: 'The Brine Flats', terrain: 'marsh', icons: ['wild'], tags: ['brine'], spawns: ['beast'],
      text: 'Salt pans where the crater runoff dries into crusts of pale, faintly humming brine. The Hearthbound scrape it up by the cartload.',
    },
    {
      id: 'hollow-sallowmere', name: 'Sallowmere', terrain: 'plains', spaces: 4, icons: ['town'], tags: ['sallowmere'],
      text: 'A lakeside market-town famous for its tonics, its grandmothers and its grandmothers\' tonics.',
    },
    {
      id: 'hollow-tallowfield', name: 'Tallowfield', terrain: 'plains', icons: ['wild'], tags: ['tallowfield'], spawns: ['beast'],
      text: 'A field of half-melted candles as tall as people. Some of them used to be people. Some of them still flicker when you pass.',
    },
    {
      id: 'hollow-ledger', name: 'The Ledger Vault', terrain: 'ruins', icons: ['crypt'], tags: ['ledger'], spawns: ['raider'],
      text: 'Where the Hearthbound keep the accounts of the founding. Sealed, guarded and, they say, haunted by a debt.',
    },
    {
      id: 'hollow-picklewood', name: 'Picklewood', terrain: 'forest', icons: ['wild'], tags: ['picklewood'], spawns: ['beast'],
      text: 'A wood around an abandoned brine-cannery. The trees are preserved, the birds are preserved, and something large is grumbling in the vats.',
    },
    {
      id: 'hollow-gallowstor', name: 'Gallows Tor', terrain: 'mountain', icons: ['wild'], tags: ['gallows'], spawns: ['raider'],
      text: 'A bald hill with one crooked gallows on top. The rope moves when there is no wind.',
    },
    {
      id: 'hollow-ossuary', name: 'The Upside-Down Ossuary', terrain: 'ruins', icons: ['crypt'], tags: ['ossuary'], spawns: ['faction1'],
      text: 'A bone-chapel the Sundering flipped on its head. The skulls on the ceiling are now on the floor, and resent it.',
    },
    {
      id: 'hollow-singingrim', name: 'The Singing Rim', terrain: 'crater', icons: ['wild'], tags: ['choir', 'rim'], spawns: ['hollow-skullchoir'],
      text: 'The lip of the crater, where the wind blows across a thousand skull-sockets and makes a sound like a hymn with no hope in it.',
    },
    {
      id: 'hollow-crater', name: 'The Crown Crater', terrain: 'crater', icons: ['crypt'], tags: ['crater'], spawns: ['faction1', 'horror'],
      text: 'A wound in the world, a mile wide, glowing violet at the bottom. Something down there is putting itself back together, one bone at a time.',
    },
    {
      id: 'hollow-ashroad', name: 'Ash Pilgrim Road', terrain: 'blighted', icons: ['wild'], tags: ['pilgrims'], spawns: ['faction1'],
      text: 'A grey road worn smooth by the feet of pilgrims walking toward the crater. None of them walk back.',
    },
    {
      id: 'hollow-mourning', name: 'The Mourning Field', terrain: 'blighted', icons: ['wild'], tags: ['mourning'], spawns: ['faction1'],
      text: 'An old battlefield where the dead are getting up, dusting off and forming neat lines.',
    },
    {
      id: 'hollow-cinderslope', name: 'Cinder Slope', terrain: 'mountain', icons: ['wild'], tags: ['cinder'], spawns: ['horror'],
      text: 'A slope of warm black glass. Footprints melt into it and stay, so the whole hill is a record of everyone who ever fled the crater.',
    },
    {
      id: 'hollow-fallowkeep', name: 'Fallowkeep', terrain: 'plains', icons: ['town'], tags: ['fallowkeep'], spawns: ['faction0'],
      text: 'The Hearthbound town nearest the crater: walls doubled, kettles weaponised, every citizen sleeping with a ladle under the pillow.',
    },
    {
      id: 'hollow-rut', name: 'Gravewheel Rut', terrain: 'blighted', icons: ['wild'], tags: ['rut'], spawns: ['hollow-gravewheel'],
      text: 'A deep, curving groove gouged across the land, lined with crushed headstones. Something rolls through here every night.',
    },
    {
      id: 'hollow-catacombs', name: 'The Salt Catacombs', terrain: 'mountain', icons: ['crypt'], tags: ['catacombs'], spawns: ['raider'],
      text: 'Old salt mines turned into tombs, then into a smugglers\' warehouse, then back into tombs. Nobody filed the paperwork.',
    },
    {
      id: 'hollow-gallowsgrass', name: 'Gallowsgrass Marsh', terrain: 'marsh', icons: ['wild'], tags: ['gallowsgrass'], spawns: ['beast'],
      text: 'Reeds that grow in the shape of nooses. The frogs here croak in Old Royal.',
    },
    {
      id: 'hollow-vats', name: 'The Spoiled Vats', terrain: 'ruins', icons: ['wild'], tags: ['vats'], spawns: ['hollow-cauldron'],
      text: 'Where the Hearthbound pour their failed batches. A hundred years of bad potions has learned to walk.',
    },
    {
      id: 'hollow-bitterwell', name: 'Bitterwell', terrain: 'plains', icons: ['town'], tags: ['bitterwell'],
      text: 'A cannery town that bottles anything, preserves anything and asks no questions about the label.',
    },
    {
      id: 'hollow-ladle', name: "Smugglers' Ladle", terrain: 'marsh', icons: ['wild'], tags: ['ladle'], spawns: ['raider'],
      text: 'A spoon-shaped inlet where untaxed potions change hands by lantern-light.',
    },
    {
      id: 'hollow-ferrow', name: 'Tollhouse Ferrow', terrain: 'plains', icons: ['town'], tags: ['ferrow'],
      text: 'A river-crossing town where the ferryman is a skeleton under contract to the League. He is very punctual.',
    },
    {
      id: 'hollow-hayfield', name: 'The Last Hayfield', terrain: 'plains', icons: ['wild'], tags: ['hayfield'], spawns: ['beast'],
      text: 'The only field of ordinary hay for fifty miles. The scarecrow is armed.',
    },
    {
      id: 'hollow-sinkholes', name: 'Sinkhole Downs', terrain: 'blighted', icons: ['wild'], tags: ['sinkholes'], spawns: ['horror'],
      text: 'Rolling downs riddled with holes that go straight down to somewhere violet. Occasionally one of them burps.',
    },
    {
      id: 'hollow-still', name: "The Brewhermit's Still", terrain: 'mountain', icons: ['wild'], tags: ['still'],
      text: 'A copper still the size of a house on a crag. The hermit who runs it was thrown out of the League for brewing too well.',
    },
    {
      id: 'hollow-gibbet', name: 'Gibbet Crossing', terrain: 'plains', icons: ['wild'], tags: ['gibbet'], spawns: ['raider'],
      text: 'A crossroads with an iron cage hanging over it. The cage is empty, and the lock is on the inside.',
    },
    {
      id: 'hollow-candlemire', name: 'Candlemire', terrain: 'marsh', icons: ['wild'], tags: ['candlemire'], spawns: ['horror'],
      text: 'A bog lit by candles floating on the water. Each one marks somebody who drowned here. There are a lot of candles.',
    },
  ],

  enemies: [
    {
      id: 'beast', name: 'Pickled Bear', level: 1, weak: ['body', 'head'], abilities: ['blitz', 'swift'],
      text: 'A bear that fell into a brine vat and came out preserved, glassy-eyed and furious about it. It sloshes.',
      look: { body: 'beast', color: 0x9aa65a },
    },
    {
      id: 'raider', name: 'Ladle Brigand', level: 2, weak: ['arms', 'legs'], abilities: ['loot', 'flee'],
      text: 'A potion-smuggler with a bandolier of unlabelled bottles and no fear of what is in them.',
      look: { body: 'humanoid', color: 0x7a4a3a },
    },
    {
      id: 'horror', name: 'Tallow Wretch', level: 3, weak: ['head'], abilities: ['wild', 'blitz'],
      text: 'A candle that remembers being a person. It drips toward you, wick lit, weeping wax, hungry for warmth.',
      look: { body: 'blob', color: 0xe8dcb0 },
    },
    {
      id: 'faction0', name: 'Hearthbound Warden', level: 'X', side: 0, weak: ['legs', 'body'], abilities: ['ranged'],
      text: 'A wall-guard in a waxed coat with a flask-mortar on one shoulder. Polite, armed and very interested in your import licence.',
      look: { body: 'humanoid', color: 0xd98a2b },
    },
    {
      id: 'faction1', name: 'Crownsworn Dead', level: 'X', side: 1, weak: ['head', 'arms'], abilities: ['armored'],
      text: 'A skeleton in rusted royal livery who has been marching in step for three hundred years and sees no reason to stop now.',
      look: { body: 'undead', color: 0x7b5fb0 },
    },
    {
      id: 'hollow-skullchoir', name: 'The Choir of Skulls', level: 3, omenClass: 'faction1', weak: ['body'], abilities: ['ranged', 'wild', 'blitz'],
      text: 'Two hundred skulls stacked into a tower, singing the king\'s name in perfect harmony. The conductor is a skull on a stick. It does not need a stick.',
      look: { body: 'undead', color: 0xc9c2e8 },
    },
    {
      id: 'hollow-cauldron', name: 'Mother Cauldron', level: 3, omenClass: 'horror', weak: ['legs', 'arms'], abilities: ['wild', 'loot'],
      text: 'A walking iron pot brimming with a century of failed potions. It ladles itself at you. It has never once been washed.',
      look: { body: 'blob', color: 0x4f7a5a },
    },
    {
      id: 'hollow-gravewheel', name: 'The Gravewheel', level: 2, omenClass: 'horror', weak: ['head', 'body'], abilities: ['blitz', 'armored'],
      text: 'A wheel of bones and headstones twenty feet high, rolling endlessly in search of its cart. Everything in its path becomes part of the rim.',
      look: { body: 'golem', color: 0x8d8478 },
    },
  ],

  items: [
    {
      id: 'hollow-flask-mortar', name: 'Flask Mortar', slot: 'weapon', cost: 7, sigils: ['K'], ranged: true, tags: ['faction0'],
      text: 'A Hearthbound shoulder-tube that lobs corked fire-tonic over walls. Point away from face.',
    },
    {
      id: 'hollow-wax-coat', name: "Warden's Wax Coat", slot: 'apparel', cost: 6, armor: 1, ward: 1, tags: ['faction0'],
      text: 'Layered waxed leather. Turns blades, sheds wildmagic and smells powerfully of candles.',
    },
    {
      id: 'hollow-brine-tonic', name: 'Kettlewick Brine Tonic', slot: 'potion', cost: 3, use: [{ k: 'heal', n: 3 }, { k: 'cleanse', n: 2 }], tags: ['faction0'],
      text: 'The League\'s bestseller. Clears the blood of wildmagic. Do not read the ingredients.',
    },
    {
      id: 'hollow-grave-candle', name: 'A Candle That Remembers', slot: 'familiar', cost: 5, helps: ['S', 'I'], tags: ['faction1'],
      text: 'A little lit candle with a face in the flame. It whispers the answers it knew in life, and some it learned after.',
    },
    {
      id: 'hollow-crownsworn-blade', name: 'Crownsworn Notched Sword', slot: 'weapon', cost: 7, sigils: ['M', 'S'], bonusZones: ['body'], tags: ['faction1'],
      text: 'A royal guard\'s sword with a notch for every century of service. It still knows where the heart is.',
    },
    {
      id: 'hollow-marrow-draught', name: 'Marrow Draught', slot: 'potion', cost: 3, use: [{ k: 'xp', n: 2 }, { k: 'wild', n: 1 }], tags: ['faction1'],
      text: 'Brewed by the Crown\'s bone-alchemists. You learn a great deal very quickly, some of it from the dead.',
    },
  ],

  encounters: [
    // ---- Main quest: The Unfinished King ----
    {
      id: 'hollow-m0', deck: 'library', title: 'The Council of Kettles',
      text: 'The Brewmasters\' Council of Kettlewick is in emergency session: the crater coughed violet smoke last night and the dead on the Mourning Field stood up. They want someone expendable to find out why. Meanwhile, at the council-hall window, a skeletal hand is tapping, politely.',
      options: [
        {
          label: "Take the Council's warrant",
          flavor: 'You step up to the council table and hold out your hand for the paper.',
          effects: [{ k: 'glimmer', n: 3 }, { k: 'power', side: 0, n: 1 }, { k: 'startQuest', id: 'hollow-q-cauldron' }, { k: 'questStep', id: 'hollow-main', step: 1 }],
          text: 'You are given a warrant, a purse and a stern lecture on the price of brine. The Ledger Vault, they admit, might have answers.',
        },
        {
          label: 'Open the window for the hand',
          flavor: 'You cross to the window, ignore the gasps and lift the latch.',
          effects: [{ k: 'wild', n: 1 }, { k: 'xp', n: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'startQuest', id: 'hollow-q-pilgrims' }, { k: 'questStep', id: 'hollow-main', step: 1 }],
          text: 'The hand writes on the glass in frost: ASK THEM WHERE THE SEAL CAME FROM. Then it waves, and leaves.',
        },
        {
          label: 'Negotiate a better fee',
          flavor: 'You lean on the council table and open your own copy of the price tables.',
          test: { sigils: ['C', 'I'], diff: 2 },
          effects: [{ k: 'glimmer', n: 5 }, { k: 'questStep', id: 'hollow-main', step: 1 }],
          text: 'You quote their own price tables back at them. They pay, sourly. Merchants respect a fellow merchant.',
          fail: [{ k: 'questStep', id: 'hollow-main', step: 1 }],
          failText: 'They remind you that the alternative is staying inside the walls with the price of bread. You take the job at the standard rate: nothing.',
        },
      ],
    },
    {
      id: 'hollow-m1', deck: 'library', title: 'The Founding Ledger',
      text: 'In the oldest ledger, in a founder\'s cramped hand: "Item: one crown, royal, recovered from the crater. Melted down for the Founders\' Seal. Item: crater-brine, first barrel. Note: the king is not quite dead, but the brine sells well." Every Hearthbound gate bears that seal.',
      options: [
        {
          label: 'Copy the entry as evidence',
          flavor: 'You spread fresh paper beside the ledger and copy each crabbed letter.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'agenda', n: 1 }, { k: 'xp', n: 2 }, { k: 'flag', id: 'hollow-truth' }, { k: 'startQuest', id: 'hollow-q-wheel' }, { k: 'questStep', id: 'hollow-main', step: 2 }],
          text: 'A perfect copy. A footnote warns that the Choir of Skulls on the crater rim "sings for its crown". You start to see the shape of it.',
          fail: [{ k: 'damage', n: 1 }, { k: 'questStep', id: 'hollow-main', step: 2 }],
          failText: 'The ledger\'s guardian, a ghost of compound interest, chases you out. You remember enough.',
        },
        {
          label: 'Tear out the page',
          flavor: 'You grip the old page between finger and thumb and pull.',
          effects: [{ k: 'agenda', n: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'startQuest', id: 'hollow-q-wheel' }, { k: 'questStep', id: 'hollow-main', step: 2 }],
          text: 'The tear echoes all the way to the crater. Far off, a choir hits a high note.',
        },
        {
          label: 'Leave it be and keep the League\'s secret',
          flavor: 'You close the ledger softly and set it back exactly where it was.',
          effects: [{ k: 'agenda', n: 1 }, { k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 2 }, { k: 'questStep', id: 'hollow-main', step: 2 }],
          text: 'On the way out, an archivist slips you a coin "for discretion". You were not discreet enough to stop wondering.',
        },
      ],
    },
    {
      id: 'hollow-m2', deck: 'library', title: 'The Choir on the Rim',
      text: 'The Choir of Skulls fills the crater rim with a single endless note: the king\'s name, sung by two hundred voices with no throats. The path down runs straight through the altos.',
      options: [
        {
          label: 'Join in the harmony',
          flavor: 'You fill your lungs, find the note and add your voice to the choir.',
          test: { sigils: ['C', 'S'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 1, n: 1 }, { k: 'questStep', id: 'hollow-main', step: 3 }],
          text: 'You find the note. The skulls part for you like a congregation. One of the basses winks, which is a remarkable trick without eyelids.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'hollow-main', step: 3 }],
          failText: 'You are flat. Two hundred skulls turn to stare, and the sheer disapproval blows you down the slope into the crater.',
        },
        {
          label: 'Knock the conductor off its stick',
          flavor: 'You pick out the skull waving the baton and take aim.',
          test: { sigils: ['M', 'A'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 0, n: 1 }, { k: 'questStep', id: 'hollow-main', step: 3 }],
          text: 'Without a conductor the choir dissolves into bickering sections. You walk down while they argue about tempo.',
          fail: [{ k: 'damage', n: 3 }, { k: 'questStep', id: 'hollow-main', step: 3 }],
          failText: 'The conductor dodges, and the whole choir sings at you. It hurts, but you slide down into the crater anyway.',
        },
        {
          label: 'Stuff your ears with wax and run',
          flavor: 'You plug your ears with warm wax, duck your head and dash for the path.',
          effects: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'hollow-main', step: 3 }],
          text: 'You hear nothing, which is the point. You feel everything, which is the price.',
        },
      ],
    },
    {
      id: 'hollow-m3', deck: 'library', title: 'King Vauldric the Unfinished',
      text: 'At the bottom of the crater, on a throne of fused salt, sits a king made of three-quarters of a skeleton and a great deal of violet light. "They melted my crown," he says, "and they bottle my blood. Give me back the Seal and I will finish dying, and take my legion with me. Probably." A Hearthbound brine-barrel sits by the throne, ready to bind him again.',
      options: [
        {
          label: 'Pour the brine and bind him again',
          flavor: 'You uncork the brine barrel and begin the old binding words.',
          effects: [{ k: 'power', side: 0, n: 3 }, { k: 'cleanse', n: 2 }, { k: 'flag', id: 'hollow-king-bound' }, { k: 'questStep', id: 'hollow-main', step: 4 }],
          text: 'The brine hisses into the light and the king slumps, cursing in a language that died before he did. The League\'s kettles will run for another hundred years.',
        },
        {
          label: 'Promise him the Seal',
          flavor: 'You kneel before the salt throne and speak of the gate and its gleam.',
          effects: [{ k: 'power', side: 1, n: 3 }, { k: 'item', id: 'hollow-crownsworn-blade' }, { k: 'flag', id: 'hollow-king-promised' }, { k: 'questStep', id: 'hollow-main', step: 4 }],
          text: 'He laughs, a sound like a crypt door, and hands you a sword from his own guard. "Then we march to fetch it," he says. That was not quite the deal.',
        },
        {
          label: 'Help him finish the spell he died in',
          flavor: 'You step up beside the king and ask him where the spell broke off.',
          test: { sigils: ['S', 'I'], diff: 3 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'xp', n: 3 }, { k: 'sigil' }, { k: 'questStep', id: 'hollow-main', step: 4 }],
          text: 'Together you speak the last line of a three-hundred-year-old incantation. The king sighs, smiles and grows quiet. Half the legion lies down with him. The other half look very confused.',
          fail: [{ k: 'damage', n: 3 }, { k: 'wild', n: 2 }],
          failText: 'You mispronounce the final word and the crater lights up like a struck match. You will have to try again.',
        },
      ],
    },
    {
      id: 'hollow-m4', deck: 'library', title: 'The Seal on the Gate',
      text: 'Back at Kettlewick, a crowd has gathered under the great gate, where the Founders\' Seal gleams. Everyone has heard some version of what you found in the crater. Everyone wants to hear yours.',
      options: [
        {
          label: 'Swear the Seal is the League\'s by right',
          flavor: 'You climb onto a barrel beneath the gate and raise your voice for the League.',
          effects: [{ k: 'power', side: 0, n: 2 }, { k: 'item', id: 'hollow-wax-coat' }, { k: 'questDone', id: 'hollow-main' }],
          text: 'The Council cheers, the wardens salute and somebody hands you a coat that smells reassuringly of candles.',
        },
        {
          label: 'Pry the Seal off the gate',
          flavor: 'You set a crowbar under the gleaming Seal and look for a good grip.',
          test: { sigils: ['M', 'K'], diff: 2 },
          effects: [{ k: 'power', side: 1, n: 2 }, { k: 'item', id: 'hollow-grave-candle' }, { k: 'questDone', id: 'hollow-main' }],
          text: 'It comes away in your hands with a groan of old iron. In the far crater, two hundred skulls start singing a victory hymn.',
          fail: [{ k: 'damage', n: 2 }, { k: 'power', side: 1, n: 1 }, { k: 'questDone', id: 'hollow-main' }],
          failText: 'The wardens drag you off it before it comes loose, but the crowd has seen you try, and some of them start to wonder.',
        },
        {
          label: 'Tell the plain truth and let the town decide',
          flavor: 'You face the crowd under the gate and start at the very beginning.',
          effects: [{ k: 'xp', n: 3 }, { k: 'glimmer', n: 3 }, { k: 'questDone', id: 'hollow-main' }],
          text: 'There is a long silence, then the loudest argument in Kettlewick history. Somebody tips you on the way out.',
        },
      ],
    },

    // ---- Side: The Pickled Bear ----
    {
      id: 'hollow-bear-1', deck: 'library', title: 'Something in the Vats',
      text: 'In the derelict Picklewood cannery, the biggest vat is sloshing. A brine-soaked bear heaves itself over the rim, preserved to perfection and in a filthy mood. Then it lumbers off into the wood.',
      options: [
        {
          label: 'Follow its trail',
          flavor: 'You follow the brine-wet prints through the dark rows of rusted vats.',
          test: { sigils: ['I', 'A'], diff: 1 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-bear', step: 1 }],
          text: 'Briny footprints, broken branches and a smell of vinegar. Easy. Too easy?',
          fail: [{ k: 'damage', n: 1 }, { k: 'questStep', id: 'hollow-q-bear', step: 1 }],
          failText: 'You follow the trail straight into a low branch. The bear is long gone, but you know which way.',
        },
        {
          label: 'Bottle some of the vat for later',
          flavor: 'You dip an empty flask into the sloshing vat, keeping one eye on the rim.',
          effects: [{ k: 'wild', n: 1 }, { k: 'glimmer', n: 2 }, { k: 'questStep', id: 'hollow-q-bear', step: 1 }],
          text: 'Bitterwell\'s canners will pay for bear-brine. They will pay even more for the bear.',
        },
      ],
    },
    {
      id: 'hollow-bear-2', deck: 'library', title: 'The Cannery Fair',
      text: 'The canners of Bitterwell are holding their yearly fair. First prize, for the finest preserved specimen, is a purse of glimmer and a lifetime supply of jam. You know exactly where there is a preserved specimen.',
      options: [
        {
          label: 'Lure the bear to the fair with jam',
          flavor: 'You set a pot of jam on the road and back away toward the fairground.',
          test: { sigils: ['C', 'K'], diff: 2 },
          effects: [{ k: 'glimmer', n: 5 }, { k: 'xp', n: 1 }, { k: 'questDone', id: 'hollow-q-bear' }],
          text: 'The bear follows the jam all the way to the judging table and sits down, beaming. It wins. You collect.',
          fail: [{ k: 'damage', n: 2 }, { k: 'glimmer', n: 2 }, { k: 'questDone', id: 'hollow-q-bear' }],
          failText: 'The bear eats the jam, the table and part of the judge, but still places third.',
        },
        {
          label: 'Sell the canners directions to the bear',
          flavor: 'You find the head canner and lean in with a sly offer of directions.',
          effects: [{ k: 'glimmer', n: 3 }, { k: 'power', side: 0, n: 1 }, { k: 'questDone', id: 'hollow-q-bear' }],
          text: 'Let the professionals handle it. They have very large jars.',
        },
      ],
    },

    // ---- Side: Grandmother Sallow's Recipe ----
    {
      id: 'hollow-recipe-1', deck: 'library', title: 'Grandmother Sallow',
      text: 'Grandmother Sallow, ninety-four and terrifying, has had her famous tonic recipe stolen by Ladle Brigands. Without it, Sallowmere\'s winter batch will be merely good, and she would rather die.',
      options: [
        {
          label: 'Promise to get it back',
          flavor: 'You take the old woman\'s bony hand and give her your solemn word.',
          effects: [{ k: 'heal', n: 2 }, { k: 'questStep', id: 'hollow-q-recipe', step: 1 }],
          text: 'She gives you a slice of cake that cures a cold you did not know you had, and the name of the inlet where the brigands meet.',
        },
        {
          label: 'Ask what is actually in it',
          flavor: 'You lean across her kitchen table and ask what makes the tonic work.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'questStep', id: 'hollow-q-recipe', step: 1 }],
          text: 'She tells you one ingredient. It is the most disturbing thing you have ever heard. You respect her enormously.',
          fail: [{ k: 'questStep', id: 'hollow-q-recipe', step: 1 }],
          failText: 'She hits you with her walking stick. Fair. Off you go.',
        },
      ],
    },
    {
      id: 'hollow-recipe-2', deck: 'library', title: 'Midnight at the Ladle',
      text: 'By lantern-light, the brigands are auctioning the recipe to a hooded buyer. The parchment is pinned to a barrel of very flammable contraband.',
      options: [
        {
          label: 'Outbid the buyer (3 glimmer)',
          flavor: 'You raise your hand and call out a figure over the brigands\' patter.',
          req: { glimmer: 3 },
          effects: [{ k: 'glimmer', n: -3 }, { k: 'questStep', id: 'hollow-q-recipe', step: 2 }],
          text: 'Sold, to the wanderer with the honest face. The brigands are a little disappointed you did not try anything.',
        },
        {
          label: 'Snatch it and run',
          flavor: 'You eye the pinned parchment, the lanterns and the nearest exit.',
          test: { sigils: ['A'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-recipe', step: 2 }],
          text: 'You vault the barrel, grab the parchment and are gone before anyone uncorks a bottle.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'hollow-q-recipe', step: 2 }],
          failText: 'Somebody uncorks a bottle. You run, singed, with the recipe smoking in your fist.',
        },
        {
          label: 'Reveal that the hooded buyer is a Crown bone-alchemist',
          flavor: 'You step into the lantern-light and point straight at the hooded buyer.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'item', id: 'hollow-marrow-draught' }, { k: 'questStep', id: 'hollow-q-recipe', step: 2 }],
          text: 'The brigands scatter in horror. The alchemist bows, leaves you a potion for your trouble and vanishes into the reeds.',
          fail: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'hollow-q-recipe', step: 2 }],
          failText: 'Wrong: it is the brigands\' mum. In the confusion, you pocket the recipe anyway.',
        },
      ],
    },
    {
      id: 'hollow-recipe-3', deck: 'library', title: 'The Winter Batch',
      text: 'Grandmother Sallow reads the recipe, sniffs it, and declares it intact. The great kettles of Sallowmere are lit within the hour. She mentions that the Brewhermit, up at the still, was the one who taught her.',
      options: [
        {
          label: 'Take a share of the batch',
          flavor: 'You hold out an empty jug toward the steaming kettles.',
          effects: [{ k: 'item', id: 'hollow-brine-tonic' }, { k: 'power', side: 0, n: 1 }, { k: 'startQuest', id: 'hollow-q-hermit' }, { k: 'questDone', id: 'hollow-q-recipe' }],
          text: 'Warm, bitter and alive. The League\'s market price rises a whole glimmer by morning.',
        },
        {
          label: 'Ask her to teach you instead',
          flavor: 'You pull up a stool by the kettles and ask to learn the stirring.',
          effects: [{ k: 'xp', n: 2 }, { k: 'perk' }, { k: 'startQuest', id: 'hollow-q-hermit' }, { k: 'questDone', id: 'hollow-q-recipe' }],
          text: 'One long, frightening afternoon later, you know things about kettles that cannot be unknown.',
        },
      ],
    },

    // ---- Side: Fallowkeep Holds ----
    {
      id: 'hollow-siege-1', deck: 'library', title: 'The Doubled Walls',
      text: 'Captain Breda of Fallowkeep has six wardens, four kettles and one plan: thin out the Crownsworn forming up on the Mourning Field before they reach the gates.',
      options: [
        {
          label: 'Volunteer for the sortie',
          flavor: 'You step forward, tighten your belt and ask where to stand.',
          effects: [{ k: 'glimmer', n: 2 }, { k: 'questStep', id: 'hollow-q-siege', step: 1 }],
          text: 'Breda claps you on the shoulder hard enough to bruise and hands you a flask of something that fizzes.',
        },
        {
          label: 'Teach the wardens a better plan',
          flavor: 'You spread a map across the barrel head and start drawing arrows.',
          test: { sigils: ['I', 'C'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 0, n: 1 }, { k: 'questStep', id: 'hollow-q-siege', step: 1 }],
          text: 'Boiling brine poured from the walls, followed by a sortie. Breda calls it "the wanderer\'s kettle". You feel oddly proud.',
          fail: [{ k: 'questStep', id: 'hollow-q-siege', step: 1 }],
          failText: 'Breda listens politely and then does it her way.',
        },
      ],
    },
    {
      id: 'hollow-siege-2', deck: 'library', title: 'Lines on the Mourning Field',
      text: 'The dead stand in rank after silent rank on the Mourning Field, waiting for an order that has not come. Their standard-bearer holds a banner with the Hollow Crown upon it.',
      options: [
        {
          label: 'Steal the standard',
          flavor: 'You creep between the silent ranks toward the banner at the front.',
          test: { sigils: ['A', 'K'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 2 }, { k: 'xp', n: 1 }, { k: 'questDone', id: 'hollow-q-siege' }],
          text: 'Without their standard, the ranks shuffle about, confused, and drift back into the earth. Fallowkeep rings every bell it has.',
          fail: [{ k: 'damage', n: 3 }],
          failText: 'The standard-bearer is quicker than he looks. Retreat and try again.',
        },
        {
          label: 'Salute the dead and walk away',
          flavor: 'You raise a hand to your brow, hold it a moment, then turn for home.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 1 }, { k: 'questDone', id: 'hollow-q-siege' }],
          text: 'The standard dips in return. You have the oddest feeling of having been spared. Breda will not be pleased.',
        },
        {
          label: 'Hurl a fizzing Fallowkeep flask into their ranks',
          flavor: 'You light the fuse on a fizzing flask and wind up your throw.',
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'wild', n: 1 }, { k: 'questDone', id: 'hollow-q-siege' }],
          text: 'It goes up in a violet bloom. Several hundred skeletons are briefly airborne. So, briefly, are you.',
        },
      ],
    },

    // ---- Side: The Ash Pilgrims ----
    {
      id: 'hollow-pilgrims-1', deck: 'library', title: 'Walkers in Grey',
      text: 'A line of ash-smeared pilgrims shuffles toward the crater, chanting. One of them, a girl with a Kettlewick accent, falls out of step and grabs your sleeve. "My brother went ahead. To the Ossuary. Please."',
      options: [
        {
          label: 'Promise to find him',
          flavor: 'You take the girl\'s ashy hands and promise to look for her brother.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-pilgrims', step: 1 }],
          text: 'She shows you the little brass kettle-charm at her throat. "He wears one just like it. Tell him you are from home."',
        },
        {
          label: 'Join the chanting to learn the way',
          flavor: 'You smear ash on your cheeks and fall in at the back of the chanting line.',
          test: { sigils: ['S', 'G'], diff: 1 },
          effects: [{ k: 'xp', n: 1 }, { k: 'reveal', tag: 'ossuary' }, { k: 'questStep', id: 'hollow-q-pilgrims', step: 1 }],
          text: 'The chant has a map in it, if you listen. The Ossuary looms out of the ash.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'hollow-q-pilgrims', step: 1 }],
          failText: 'The chant gets into your head and starts rearranging the furniture. You shake it out eventually.',
        },
      ],
    },
    {
      id: 'hollow-pilgrims-2', deck: 'library', title: 'The Brother Below',
      text: 'In the Upside-Down Ossuary, the girl\'s brother kneels among the skulls, half-turned to bone already, smiling peacefully. "The king needs soldiers," he says. "It does not hurt. It is like going home."',
      options: [
        {
          label: 'Drag him out by the collar',
          flavor: 'You grab the brother\'s collar with both hands and start to haul.',
          test: { sigils: ['M', 'G'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }, { k: 'questDone', id: 'hollow-q-pilgrims' }],
          text: 'He kicks the whole way. Outside, the bone retreats from his skin. His sister cries and pays you everything she has.',
          fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }],
          failText: 'The skulls on the floor bite your ankles until you let go. Try again.',
        },
        {
          label: 'Let him choose',
          flavor: 'You crouch beside him among the skulls and ask what he really wants.',
          effects: [{ k: 'power', side: 1, n: 2 }, { k: 'item', id: 'hollow-grave-candle' }, { k: 'questDone', id: 'hollow-q-pilgrims' }],
          text: 'He stays. As you leave, he hands you a candle with a little face in its flame. "For my sister. So she can still talk to me."',
        },
      ],
    },

    // ---- Side: Mother Cauldron ----
    {
      id: 'hollow-cauldron-1', deck: 'library', title: 'A Century of Bad Batches',
      text: 'At the Spoiled Vats, the dregs of a hundred years of failed Hearthbound potions have congealed into something that walks on three iron legs and gurgles. The League wants it gone, quietly. The Brewhermit, apparently, knows a counter-brew.',
      options: [
        {
          label: 'Take a sample for the Brewhermit',
          flavor: 'You hold out a long-handled jar and approach the three-legged mass.',
          test: { sigils: ['A', 'K'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-cauldron', step: 1 }],
          text: 'A quick dip of a flask and you are away before it notices. The sample is bubbling. Angrily.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'hollow-q-cauldron', step: 1 }],
          failText: 'It notices. It ladles. You have your sample and a coating of it too.',
        },
        {
          label: 'Scrape the crust off the edge',
          flavor: 'You crouch at the edge of the vat with a knife and a steady hand.',
          effects: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'hollow-q-cauldron', step: 1 }],
          text: 'Crust will do. It sticks to everything and smells of burnt hope.',
        },
      ],
    },
    {
      id: 'hollow-cauldron-2', deck: 'library', title: 'The Counter-Brew',
      text: 'The Brewhermit, a lanky woman with copper-stained arms, sniffs your sample and cackles. "Oh, that is my batch from forty years ago. I wondered where it went." She can brew a counter, but it will take your help at the still.',
      options: [
        {
          label: 'Work the bellows',
          flavor: 'You take the bellows handles and settle into a steady rhythm.',
          test: { sigils: ['G', 'M'], diff: 1 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'item', id: 'hollow-brine-tonic' }, { k: 'questDone', id: 'hollow-q-cauldron' }],
          text: 'The counter-brew is poured into the Vats from upwind. Mother Cauldron settles down into a quiet, sullen soup. The League sends a thank-you note, unsigned.',
          fail: [{ k: 'damage', n: 1 }, { k: 'power', side: 0, n: 1 }, { k: 'questDone', id: 'hollow-q-cauldron' }],
          failText: 'You singe your eyebrows off, but the brew is good.',
        },
        {
          label: 'Ask her to brew it stronger',
          flavor: 'You lean over her still and ask, very nicely, for extra strength.',
          effects: [{ k: 'itemDraw', slot: 'potion' }, { k: 'wild', n: 1 }, { k: 'questDone', id: 'hollow-q-cauldron' }],
          text: 'The cauldron is dealt with. So is a small hill. She gives you the leftovers in an unmarked bottle.',
        },
      ],
    },

    // ---- Side: The Gravewheel ----
    {
      id: 'hollow-wheel-1', deck: 'library', title: 'The Rut and the Wheel',
      text: 'In the Gravewheel Rut you find a carved axle-pin as long as your arm, inscribed: PROPERTY OF THE ROYAL HEARSE, SALT CATACOMBS. The wheel is not hunting. It is looking for its cart.',
      options: [
        {
          label: 'Shoulder the axle-pin',
          flavor: 'You heave the long pin onto your shoulder and set off at a march.',
          test: { sigils: ['M', 'G'], diff: 1 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-wheel', step: 1 }],
          text: 'It is heavy and cold, and in the distance you hear something enormous change direction.',
          fail: [{ k: 'damage', n: 1 }, { k: 'questStep', id: 'hollow-q-wheel', step: 1 }],
          failText: 'You drop it on your foot. Twice. Then you get it on your shoulder.',
        },
        {
          label: 'Drag it on a rope',
          flavor: 'You loop a rope around the pin and lean into the haul.',
          effects: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'hollow-q-wheel', step: 1 }],
          text: 'It leaves its own small rut behind you, and the land hums where it scrapes.',
        },
      ],
    },
    {
      id: 'hollow-wheel-2', deck: 'library', title: 'The Royal Hearse',
      text: 'Deep in the Salt Catacombs, behind a wall of smugglers\' crates, stands the royal hearse of King Vauldric: three wheels and an empty axle. Fit the pin and the Gravewheel will come home.',
      options: [
        {
          label: 'Fit the pin and let the wheel come home',
          flavor: 'You kneel at the bare axle, line up the pin and push.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'xp', n: 2 }, { k: 'questDone', id: 'hollow-q-wheel' }],
          text: 'With a thunder of bone the Gravewheel rolls in and settles onto the axle. The hearse is ready. Someone, somewhere, is going to need it.',
        },
        {
          label: 'Smash the axle so it never rolls again',
          flavor: 'You lift a heavy mallet over the hearse\'s bare axle.',
          test: { sigils: ['M'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }, { k: 'questDone', id: 'hollow-q-wheel' }],
          text: 'The axle cracks. Far away, the Gravewheel shudders to a stop and topples over into a very large pile of headstones.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questDone', id: 'hollow-q-wheel' }],
          failText: 'The axle is royal-grade. You break your hammer and leave the pin wedged badly, which is almost as good.',
        },
        {
          label: 'Sell the smugglers\' crates instead',
          flavor: 'You turn your back on the hearse and size up the stacked crates.',
          effects: [{ k: 'glimmer', n: 4 }, { k: 'questDone', id: 'hollow-q-wheel' }],
          text: 'Not your hearse, not your problem. The crates, however, are very much your profit.',
        },
      ],
    },

    // ---- Side: Candlemire Lights ----
    {
      id: 'hollow-candles-1', deck: 'library', title: 'One Candle Too Many',
      text: 'Among the drowned-candles of Candlemire, one is not floating. It is walking, on tiny wax legs, toward Gibbet Crossing. It is carrying a very small key.',
      options: [
        {
          label: 'Follow it at a respectful distance',
          flavor: 'You keep ten paces behind the little candle and match its waddling pace.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-candles', step: 1 }],
          text: 'It is slow. It is determined. It knows exactly where it is going.',
        },
        {
          label: 'Pick it up and carry it',
          flavor: 'You scoop up the walking candle and cup a hand around its flame.',
          test: { sigils: ['A', 'C'], diff: 1 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-candles', step: 1 }],
          text: 'It allows this, and points the way with its flame.',
          fail: [{ k: 'damage', n: 1 }, { k: 'questStep', id: 'hollow-q-candles', step: 1 }],
          failText: 'It burns you on principle, then lets you carry it anyway.',
        },
      ],
    },
    {
      id: 'hollow-candles-2', deck: 'library', title: 'The Cage at the Crossing',
      text: 'The candle climbs to the iron cage over Gibbet Crossing and holds up its key. The lock is on the inside. Inside, faintly, there is someone: a ghost who locked herself in, long ago, to keep from walking to the crater.',
      options: [
        {
          label: 'Let the candle unlock it',
          flavor: 'You stand aside as the candle reaches up with its tiny key.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 2 }, { k: 'questDone', id: 'hollow-q-candles' }],
          text: 'The ghost and the candle drift off together toward the crater, hand in wick. Some reunions are strange.',
        },
        {
          label: 'Take the key and keep her safe',
          flavor: 'You pluck the key from the candle\'s grip and tuck it inside your coat.',
          test: { sigils: ['C', 'S'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'sigil' }, { k: 'questDone', id: 'hollow-q-candles' }],
          text: 'She thanks you, and the candle gutters out content. Before she fades, she teaches you something the living forgot.',
          fail: [{ k: 'wild', n: 1 }, { k: 'questDone', id: 'hollow-q-candles' }],
          failText: 'She does not trust you, and fades to nothing. The candle sulks itself out.',
        },
      ],
    },

    // ---- Side: The Ferrow Toll ----
    {
      id: 'hollow-ferry-1', deck: 'library', title: 'The Punctual Ferryman',
      text: 'The skeleton ferryman of Ferrow has stopped running. His contract with the League says he is owed "one coin per crossing, paid in full", and somebody has been paying in pickled frogs. The frogs came from Gallowsgrass Marsh.',
      options: [
        {
          label: 'Promise to sort out the frog problem',
          flavor: 'You sit down on the dock beside the skeleton and ask about the frogs.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'hollow-q-ferry', step: 1 }],
          text: 'He nods slowly, which is a clatter. He will wait. He is very good at waiting.',
        },
        {
          label: 'Pay his back-wages yourself (3 glimmer)',
          flavor: 'You count out three coins into the ferryman\'s bony palm.',
          req: { glimmer: 3 },
          effects: [{ k: 'glimmer', n: -3 }, { k: 'power', side: 0, n: 1 }, { k: 'questStep', id: 'hollow-q-ferry', step: 1 }],
          text: 'The ferry starts running again at once. You still want to know who is paying in frogs.',
        },
      ],
    },
    {
      id: 'hollow-ferry-2', deck: 'library', title: 'Frogs That Speak Old Royal',
      text: 'In Gallowsgrass Marsh, the frogs croak in Old Royal, and their king, a frog wearing a thimble, admits everything: they have been riding the ferry to the crater to swear fealty to King Vauldric.',
      options: [
        {
          label: 'Negotiate proper fares',
          flavor: 'You crouch at the marsh edge and address the thimbled king formally.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'glimmer', n: 4 }, { k: 'power', side: 0, n: 1 }, { k: 'questDone', id: 'hollow-q-ferry' }],
          text: 'The frogs agree to pay in real coin, dredged from the marsh. The ferryman is so happy he almost smiles. He was already smiling. Skulls do.',
          fail: [{ k: 'glimmer', n: 1 }, { k: 'questDone', id: 'hollow-q-ferry' }],
          failText: 'The negotiation collapses into croaking. You are paid one damp coin to go away.',
        },
        {
          label: 'Escort the frogs to the crater yourself',
          flavor: 'You hold open your pack so the frogs can climb in for the trip.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'wild', n: 1 }, { k: 'xp', n: 2 }, { k: 'questDone', id: 'hollow-q-ferry' }],
          text: 'A grateful frog king knights you with a reed. Somewhere in the crater, a very small army has been delivered.',
        },
      ],
    },

    // ---- Side: The Brewhermit's Last Batch ----
    {
      id: 'hollow-hermit-1', deck: 'library', title: 'The Brewhermit',
      text: 'The Brewhermit leans out of her house-sized still. "Sallow sent you? Good. My last batch needs tallow from a wretch, a proper one, from Tallowfield. Do not ask what it is for. It is for everything."',
      options: [
        {
          label: 'Agree to fetch the tallow',
          flavor: 'You crane up at the dripping still and nod toward Tallowfield.',
          effects: [{ k: 'heal', n: 2 }, { k: 'questStep', id: 'hollow-q-hermit', step: 1 }],
          text: 'She hands you a tin and a ladle and something to drink that makes your toes warm for a week.',
        },
        {
          label: 'Ask what it is for anyway',
          flavor: 'You ask the Brewhermit, carefully, what the batch is actually meant to do.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'questStep', id: 'hollow-q-hermit', step: 1 }],
          text: 'A potion to make a ghost forget it is a ghost. The League banned it. The League bans everything good.',
          fail: [{ k: 'questStep', id: 'hollow-q-hermit', step: 1 }],
          failText: 'She throws a boot at you. Message received.',
        },
      ],
    },
    {
      id: 'hollow-hermit-2', deck: 'library', title: 'Tallow From a Wretch',
      text: 'Among the giant candles of Tallowfield, one Tallow Wretch has fallen asleep mid-drip. A tin of its wax would do nicely. It is snoring a little wisp of smoke.',
      options: [
        {
          label: 'Scrape it gently',
          flavor: 'You tiptoe up to the snoring wretch with a tin and a butter knife.',
          test: { sigils: ['A', 'K'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'itemDraw', slot: 'potion' }, { k: 'questDone', id: 'hollow-q-hermit' }],
          text: 'A full tin, and the wretch never stirs. The Brewhermit sends back a bottle of the finished batch. It is, frankly, extraordinary.',
          fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }],
          failText: 'It wakes up and drips on you. Retreat, cool off, try again.',
        },
        {
          label: 'Gather fallen drippings instead',
          flavor: 'You crouch among the candle roots and pick up cold drips of wax.',
          effects: [{ k: 'wild', n: 1 }, { k: 'glimmer', n: 3 }, { k: 'questDone', id: 'hollow-q-hermit' }],
          text: 'Not as good, but the Brewhermit pays anyway, muttering about quality.',
        },
      ],
    },

    // ---- Campaign wild / town / crypt cards ----
    {
      id: 'hollow-w-sloshing', deck: 'wild', title: 'Something Sloshing',
      text: 'Wet pawprints smelling of vinegar cross the road ahead. Something large, preserved and grumpy came this way from the direction of Picklewood.',
      options: [
        {
          label: 'Follow the pawprints',
          flavor: 'You follow the vinegar-wet pawprints toward the trees.',
          effects: [{ k: 'xp', n: 1 }, { k: 'startQuest', id: 'hollow-q-bear' }],
          text: 'They lead toward the old cannery in Picklewood.',
        },
        {
          label: 'Mop up the brine and sell it',
          flavor: 'You fetch a mop and bucket and start soaking up the puddles.',
          test: { sigils: ['K'], diff: 1 },
          effects: [{ k: 'glimmer', n: 3 }],
          text: 'Pure bear-brine. Somebody in Bitterwell will want it.',
          fail: [{ k: 'wild', n: 1 }],
          failText: 'It is mostly crater-brine. It soaks through your gloves and hums.',
        },
      ],
    },
    {
      id: 'hollow-w-procession', deck: 'wild', title: 'The Funeral That Walks Itself',
      text: 'A funeral procession passes, coffin and all. The mourners are skeletons. The person in the coffin is alive, very annoyed and banging on the lid.',
      options: [
        {
          label: 'Free the person in the coffin',
          flavor: 'You step in front of the coffin and grab its rattling lid.',
          test: { sigils: ['M', 'A'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 3 }, { k: 'xp', n: 1 }],
          text: 'A Hearthbound merchant tumbles out, swearing, and pays you on the spot for your trouble.',
          fail: [{ k: 'damage', n: 2 }],
          failText: 'The pallbearers object strenuously.',
        },
        {
          label: 'Bow your head and let it pass',
          flavor: 'You stand aside at the roadside and lower your eyes as they pass.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 1 }],
          text: 'The procession nods to you as it goes by. Good manners are remembered, even by the dead.',
        },
        {
          label: 'Ask the dead where they are going',
          flavor: 'You fall into step beside a mourner and ask where they are headed.',
          test: { sigils: ['S'], diff: 1 },
          effects: [{ k: 'reveal', tag: 'crater' }, { k: 'xp', n: 1 }],
          text: 'A bony finger points north-east. You suddenly know exactly where the crater is.',
          fail: [{ k: 'wild', n: 1 }],
          failText: 'They answer in a chord you feel in your teeth.',
        },
      ],
    },
    {
      id: 'hollow-t-market', deck: 'town', title: 'Kettle Market',
      text: 'The market square steams with a hundred kettles. Hawkers cry tonics for every ailment, including several that do not exist yet.',
      options: [
        {
          label: 'Browse the stalls',
          flavor: 'You weave between the steaming kettles, reading every hand-lettered label.',
          effects: [{ k: 'shop' }],
          text: 'Everything is bottled, labelled, and slightly warm.',
        },
        {
          label: 'Volunteer to taste-test',
          flavor: 'You hold out a cup to the nearest hawker and brace yourself.',
          test: { sigils: ['G'], diff: 2 },
          effects: [{ k: 'glimmer', n: 3 }, { k: 'cleanse', n: 1 }],
          text: 'Seven tonics, one after another. You feel incredible, and slightly see-through, but you are paid.',
          fail: [{ k: 'damage', n: 1 }, { k: 'wild', n: 1 }, { k: 'glimmer', n: 1 }],
          failText: 'Tonic number five disagrees with tonic number three. You are paid a pity-glimmer.',
        },
      ],
    },
    {
      id: 'hollow-t-ferry', deck: 'town', title: 'A Notice on the Wall',
      text: 'Pinned to the town wall: TOLLHOUSE FERROW FERRY SUSPENDED. FARE DISPUTE. CONTACT THE FERRYMAN. HE WILL BE THERE. HE IS ALWAYS THERE.',
      options: [
        {
          label: 'Take the notice',
          flavor: 'You peel the notice off the wall and fold it into your coat.',
          effects: [{ k: 'startQuest', id: 'hollow-q-ferry' }],
          text: 'Somebody has scribbled a frog in the margin.',
        },
        {
          label: 'Ask the wardens about it',
          flavor: 'You find the wardens at the gate and wave the notice at them.',
          effects: [{ k: 'reveal', tag: 'ferrow' }, { k: 'startQuest', id: 'hollow-q-ferry' }],
          text: 'A bored warden points you south and tells you to "bring coin, he hates frogs".',
        },
        {
          label: 'Run a wager on when the ferry reopens',
          flavor: 'You chalk a column of dates under the notice and start taking bets.',
          test: { sigils: ['K', 'C'], diff: 2 },
          effects: [{ k: 'glimmer', n: 3 }],
          text: 'Nobody picks "never". You keep every stake and a reputation for honest odds.',
          fail: [{ k: 'glimmer', n: -1 }],
          failText: 'A warden confiscates your chalk and one coin for "public gambling on public walls".',
        },
      ],
    },
    {
      id: 'hollow-c-candle', deck: 'crypt', title: 'A Candle in the Dark',
      text: 'In a niche among the bones, a candle is burning that nobody lit. It flickers toward the south-west, where the bog-lights of Candlemire drift.',
      options: [
        {
          label: 'Follow the flicker',
          flavor: 'You cup a hand around the flame and follow where it leans.',
          effects: [{ k: 'startQuest', id: 'hollow-q-candles' }, { k: 'xp', n: 1 }],
          text: 'It is trying to tell you something. You will find out what in Candlemire.',
        },
        {
          label: 'Pinch it out and search the niche',
          flavor: 'You lick your fingers, snuff the candle and reach into the niche.',
          test: { sigils: ['K'], diff: 2 },
          effects: [{ k: 'itemDraw', slot: 'trinket' }],
          text: 'Behind it: a little bone-carved charm, warm to the touch.',
          fail: [{ k: 'wild', n: 2 }],
          failText: 'The dark rushes in where the light was, and so does a chill that lingers.',
        },
      ],
    },
    {
      id: 'hollow-c-sentry', deck: 'crypt', title: 'The Sleeping Sentry',
      text: 'A Crownsworn soldier stands at attention in an alcove, dust on his helmet, a sword across his knees. He has been asleep on duty for three hundred years and is about to wake up.',
      options: [
        {
          label: 'Sneak past',
          flavor: 'You hold your breath and tiptoe past the sleeping soldier on soft feet.',
          test: { sigils: ['A'], diff: 1 },
          effects: [{ k: 'glimmer', n: 2 }, { k: 'xp', n: 1 }],
          text: 'Past the sentry is a little pile of offerings left by pilgrims. They will not miss it.',
          fail: [{ k: 'spawn', enemy: 'faction1', where: 'here' }],
          failText: 'Your boot scrapes. A skull turns. A sword rises.',
        },
        {
          label: 'Salute him',
          flavor: 'You stand up straight, click your heels and give the sentry a salute.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'xp', n: 1 }],
          text: 'He salutes back in his sleep and murmurs "pass, friend". The legion will hear of it.',
        },
        {
          label: 'Take his sword while he sleeps',
          flavor: 'You reach very slowly for the sword across his dusty knees.',
          test: { sigils: ['K', 'A'], diff: 3 },
          effects: [{ k: 'item', id: 'hollow-crownsworn-blade' }],
          text: 'Silently, carefully, it is yours. He snores on, unarmed and unbothered.',
          fail: [{ k: 'damage', n: 2 }, { k: 'spawn', enemy: 'faction1', where: 'here' }],
          failText: 'His hand closes on the hilt at the same moment yours does.',
        },
      ],
    },
  ],

  quests: [
    {
      id: 'hollow-main', title: 'The Unfinished King', main: true,
      text: 'The crater is waking and the dead are standing up. The Hearthbound want to know why. So, it turns out, does the king at the bottom of the crater.',
      steps: [
        [{ text: 'Answer the summons of the Council of Kettles in Kettlewick', at: 'start', card: 'hollow-m0' }],
        [{ text: 'Search the founding accounts in the Ledger Vault', at: 'ledger', card: 'hollow-m1' }],
        [
          { text: 'Get past the Choir of Skulls on the Singing Rim', at: 'choir', card: 'hollow-m2' },
          {
            text: 'Or silence the Choir of Skulls for good', onKill: 'hollow-skullchoir',
            effects: [{ k: 'xp', n: 3 }, { k: 'glimmer', n: 3 }],
          },
        ],
        [{ text: 'Descend into the Crown Crater and face King Vauldric', at: 'crater', card: 'hollow-m3' }],
        [{ text: 'Return to Kettlewick and stand before the Seal', at: 'start', card: 'hollow-m4' }],
      ],
    },
    {
      id: 'hollow-q-bear', title: 'The Pickled Bear',
      text: 'Something enormous and preserved has climbed out of the Picklewood cannery vats.',
      steps: [
        [{ text: 'Investigate the cannery in Picklewood', at: 'picklewood', card: 'hollow-bear-1' }],
        [
          { text: 'Take the bear to the Bitterwell cannery fair', at: 'bitterwell', card: 'hollow-bear-2' },
          {
            text: 'Or put down a Pickled Bear', onKill: 'beast',
            effects: [{ k: 'glimmer', n: 3 }, { k: 'xp', n: 1 }],
          },
        ],
      ],
    },
    {
      id: 'hollow-q-recipe', title: "Grandmother Sallow's Recipe",
      text: 'Sallowmere\'s most famous tonic recipe has been stolen, and its author is ninety-four and furious.',
      steps: [
        [{ text: 'Visit Grandmother Sallow in Sallowmere', at: 'sallowmere', card: 'hollow-recipe-1' }],
        [{ text: "Recover the recipe at Smugglers' Ladle", at: 'ladle', card: 'hollow-recipe-2' }],
        [{ text: 'Bring the recipe home to Sallowmere', at: 'sallowmere', card: 'hollow-recipe-3' }],
      ],
    },
    {
      id: 'hollow-q-siege', title: 'Fallowkeep Holds',
      text: 'The town nearest the crater is bracing for the Crownsworn. Its captain needs help.',
      steps: [
        [{ text: 'Report to Captain Breda at Fallowkeep', at: 'fallowkeep', card: 'hollow-siege-1' }],
        [
          { text: 'Break the ranks on the Mourning Field', at: 'mourning', card: 'hollow-siege-2' },
          {
            text: 'Or cut down one of the Crownsworn Dead', onKill: 'faction1',
            effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 1 }],
          },
        ],
      ],
    },
    {
      id: 'hollow-q-pilgrims', title: 'The Ash Pilgrims',
      text: 'Pilgrims walk toward the crater and do not come back. One of them has a sister who wants him home.',
      steps: [
        [{ text: 'Meet the pilgrims on the Ash Pilgrim Road', at: 'pilgrims', card: 'hollow-pilgrims-1' }],
        [{ text: 'Find the brother in the Upside-Down Ossuary', at: 'ossuary', card: 'hollow-pilgrims-2' }],
      ],
    },
    {
      id: 'hollow-q-cauldron', title: 'Mother Cauldron',
      text: 'A century of failed potions has learned to walk. The League wants it dealt with, quietly.',
      steps: [
        [{ text: 'Take a sample at the Spoiled Vats', at: 'vats', card: 'hollow-cauldron-1' }],
        [
          { text: "Brew a counter at the Brewhermit's Still", at: 'still', card: 'hollow-cauldron-2' },
          {
            text: 'Or destroy Mother Cauldron', onKill: 'hollow-cauldron',
            effects: [{ k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 3 }],
          },
        ],
      ],
    },
    {
      id: 'hollow-q-wheel', title: 'The Gravewheel',
      text: 'A wheel of bones rolls the land at night. It is not hunting. It is lost.',
      steps: [
        [{ text: 'Search the Gravewheel Rut', at: 'rut', card: 'hollow-wheel-1' }],
        [{ text: 'Find the royal hearse in the Salt Catacombs', at: 'catacombs', card: 'hollow-wheel-2' }],
      ],
    },
    {
      id: 'hollow-q-candles', title: 'Candlemire Lights',
      text: 'One of the drowned-candles of Candlemire has got up and is walking somewhere.',
      steps: [
        [{ text: 'Find the walking candle in Candlemire', at: 'candlemire', card: 'hollow-candles-1' }],
        [{ text: 'Follow it to Gibbet Crossing', at: 'gibbet', card: 'hollow-candles-2' }],
      ],
    },
    {
      id: 'hollow-q-ferry', title: 'The Ferrow Toll',
      text: 'The skeleton ferryman has stopped running over a fare dispute involving pickled frogs.',
      steps: [
        [{ text: 'Speak to the ferryman at Tollhouse Ferrow', at: 'ferrow', card: 'hollow-ferry-1' }],
        [{ text: 'Confront the frogs of Gallowsgrass Marsh', at: 'gallowsgrass', card: 'hollow-ferry-2' }],
      ],
    },
    {
      id: 'hollow-q-hermit', title: "The Brewhermit's Last Batch",
      text: 'The League\'s most banned brewer needs one last ingredient.',
      steps: [
        [{ text: "Visit the Brewhermit's Still", at: 'still', card: 'hollow-hermit-1' }],
        [{ text: 'Gather wretch-tallow in Tallowfield', at: 'tallowfield', card: 'hollow-hermit-2' }],
      ],
    },
  ],

  startQuests: ['hollow-main', 'hollow-q-recipe', 'hollow-q-siege'],

  powerEvents: [
    {
      side: 0, at: 3, title: 'Gates Barred at Dusk',
      text: 'The League doubles the watch. Wardens with flask-mortars patrol the Long Wall and the crossroads, and every caravan pays an extra levy.',
      effects: [
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'wall' },
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'gibbet' },
        { k: 'everyone', effects: [{ k: 'glimmer', n: -1 }] },
      ],
    },
    {
      side: 0, at: 6, title: 'The Brine Tithe',
      text: 'The League pours brine into every well to keep the dead down. Everyone feels cleaner and slightly salty. The Ledger Vault is opened for an audit.',
      effects: [
        { k: 'everyone', effects: [{ k: 'cleanse', n: 2 }] },
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'pilgrims' },
      ],
    },
    {
      side: 0, at: 9, title: 'The Great Kettle Is Lit',
      text: 'The League hauls a kettle the size of a chapel to the crater\'s edge and starts boiling brine down into it. The whole north-east glows, and the wardens march to the rim.',
      effects: [
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'rim' },
        { k: 'everyone', effects: [{ k: 'heal', n: 3 }] },
      ],
    },
    {
      side: 1, at: 3, title: 'The Crater Exhales',
      text: 'A violet breath rolls out of the crater and across the land. Everyone tastes salt and grave-dirt, and the pilgrims start walking faster.',
      effects: [
        { k: 'everyone', effects: [{ k: 'wild', n: 1 }] },
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'pilgrims' },
      ],
    },
    {
      side: 1, at: 6, title: 'Bells Without Ringers',
      text: 'Every bell in the League rings at midnight with no hand on the rope. The dead of the Mourning Field march, and the candles of Tallowfield stand up to join them.',
      effects: [
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'mourning' },
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'tallowfield' },
      ],
    },
    {
      side: 1, at: 9, title: 'The Unfinished King Stands',
      text: 'King Vauldric rises from his salt throne and the whole crater sings. The Choir swells, the legion marches on Kettlewick, and wildmagic falls like snow.',
      effects: [
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'start' },
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'fallowkeep' },
        { k: 'everyone', effects: [{ k: 'wild', n: 1 }] },
      ],
    },
  ],

  trackLength: 12,

  intro:
    'When the Sundering broke the world, it punched a crater a mile wide into the north-east, and at the bottom of it lay a dead king and a lot of very useful brine. The towns that learned to bottle that brine grew rich and built walls; they call themselves the Hearthbound, and they sell a tonic for everything. For three hundred years the crater was quiet. Last night it coughed. Violet smoke rolled over the Mourning Field, and the dead there stood up, formed ranks and saluted something in the distance. Now the legion of the Hollow Crown is gathering at the rim, pilgrims are walking toward it with their eyes closed, and the Brewmasters\' Council of Kettlewick is looking for someone brave, cheap and expendable. You qualify on at least two counts.',

  endings: [
    {
      side: 0,
      text: 'The Great Kettle boils the crater down to a crust of salt, and King Vauldric sleeps again, bound and bottled. The Hearthbound gates stay barred, the kettles stay hot and the ledgers balance beautifully. Brine prices have never been better. On quiet nights, if you hold a bottle of Kettlewick Tonic to your ear, you can hear someone very far away, humming a hymn with no hope in it.',
    },
    {
      side: 1,
      text: 'The Founders\' Seal is torn from the last gate and carried down into the crater, and King Vauldric wears his crown again. The legion marches into the Hearthbound towns, very politely, and stands guard over them, forever. Trade continues. The kettles are lit by skeletons now. The tonic tastes the same, which, everyone agrees, is the most unsettling part.',
    },
    {
      side: 'none',
      text: 'Neither the walls nor the dead prevail. The legion halts at the rim, the wardens halt at the walls, and the two sides settle into a long, wary truce of trading insults and, eventually, potions. The king at the bottom of the crater stays unfinished. Somebody puts up a sign at the crater\'s edge: PLEASE DO NOT FEED THE MONARCH.',
    },
  ],
};
