// Campaign two: "Rust and Root". The Iron Conclave (side 0, established) marches rune-golems to restart the old
// cities; the Verdant Court (side 1, challenger) wants the forest to swallow every last rivet. The map is a long
// east–west band: iron and ruin to the north-east, moss, marsh and fey to the south-west, the Engine Under Ninefold
// at the far north. Twist: the Great Engine was built around a seed, and the Moss-Wyrm sleeps curled on its warmth.
// Every id here is prefixed 'verdant-' except the five generic enemy kinds the agenda omens wake.
import type { CampaignDef } from '../../core/types';

export const VERDANT: CampaignDef = {
  id: 'verdant',
  title: 'Rust and Root',
  blurb:
    'Rune-golems clank down the Ironmarch to rebuild the old cities, and the forest is growing back faster than they can pave it. Somewhere under Ninefold, an engine and a wyrm are both waiting to wake up.',
  factions: [
    {
      name: 'The Iron Conclave',
      short: 'Conclave',
      text: 'Mage-engineers in soot-black robes who believe every ruin is just a city that has not been repaired yet. They march rune-golems, keep excellent records and have never once apologised.',
      color: 0x9aa3ad,
    },
    {
      name: 'The Verdant Court',
      short: 'Court',
      text: 'Fey nobles and mud-caked druids who think the Sundering was the land clearing its throat. They let the wild in, plant oaks in foundries and are extremely polite while doing it.',
      color: 0x4fa34a,
    },
  ],

  layout: [
    { hex: { q: 0, r: 0 }, tile: 'verdant-cogsbridge', faceUp: true },
    { hex: { q: 1, r: 0 }, tile: 'verdant-rivetfield', faceUp: true },
    { hex: { q: -1, r: 0 }, tile: 'verdant-mossgate', faceUp: true },
    { hex: { q: 0, r: -1 }, tile: 'verdant-boneyard' },
    { hex: { q: 1, r: -1 }, tile: 'verdant-foundry', faceUp: true }, // the Conclave's seat (garrisoned)
    { hex: { q: 2, r: -1 }, tile: 'verdant-aqueduct' },
    { hex: { q: 3, r: -1 }, tile: 'verdant-spire' },
    { hex: { q: 2, r: -2 }, tile: 'verdant-ninefold-gate' },
    { hex: { q: 1, r: -2 }, tile: 'verdant-surveyvault' },
    { hex: { q: 0, r: -2 }, tile: 'verdant-ironmarch' },
    { hex: { q: -1, r: -2 }, tile: 'verdant-tinkers-rest' },
    { hex: { q: -1, r: -1 }, tile: 'verdant-library' },
    { hex: { q: 1, r: -3 }, tile: 'verdant-engine' },
    { hex: { q: 2, r: -3 }, tile: 'verdant-smelter' },
    { hex: { q: 2, r: 0 }, tile: 'verdant-bridge' },
    { hex: { q: 3, r: 0 }, tile: 'verdant-rustwaste' },
    { hex: { q: -2, r: 0 }, tile: 'verdant-sporehall' },
    { hex: { q: -3, r: 0 }, tile: 'verdant-heartgrove', faceUp: true }, // the Court's seat (garrisoned)
    { hex: { q: -3, r: 1 }, tile: 'verdant-wyrmden' },
    { hex: { q: -2, r: 1 }, tile: 'verdant-bog' },
    { hex: { q: -1, r: 1 }, tile: 'verdant-orchard' },
    { hex: { q: 0, r: 1 }, tile: 'verdant-greenglass' },
    { hex: { q: 1, r: 1 }, tile: 'verdant-mill' },
    { hex: { q: -2, r: 2 }, tile: 'verdant-heroncourt' },
    { hex: { q: -1, r: 2 }, tile: 'verdant-blightfen' },
    { hex: { q: 0, r: 2 }, tile: 'verdant-thornwall' },
    { hex: { q: 1, r: 2 }, tile: 'verdant-colossus' },
    { hex: { q: -2, r: 3 }, tile: 'verdant-rootdeep' },
    { hex: { q: -1, r: 3 }, tile: 'verdant-sundermark' },
  ],

  tiles: [
    {
      id: 'verdant-cogsbridge', name: 'Cogsbridge Commons', terrain: 'plains', spaces: 5, icons: ['town'], tags: ['start', 'parley'],
      text: 'A market built inside a fallen iron bridge. Golem-wardens and druid-heralds glare at each other across the turnip stalls.',
    },
    {
      id: 'verdant-rivetfield', name: 'Rivetfield', terrain: 'plains', icons: ['wild'], tags: ['rivetfield'], spawns: ['raider'],
      text: 'A meadow where the grass grows through a carpet of rusted rivets. Walking barefoot is a mistake made once.',
    },
    {
      id: 'verdant-mossgate', name: 'Mossgate Hollow', terrain: 'forest', icons: ['wild'], tags: ['mossgate'], spawns: ['raider'],
      text: 'A city gate so overgrown it has become a hill with opinions.',
    },
    {
      id: 'verdant-boneyard', name: 'The Golem Boneyard', terrain: 'ruins', icons: ['crypt'], tags: ['scrapyard'], spawns: ['raider'],
      text: 'Where old rune-golems came to stop. Some of them only mostly stopped.',
    },
    {
      id: 'verdant-foundry', name: 'Foundry Saint-Anvil', terrain: 'ruins', icons: ['town'], tags: ['forge', 'conclave'], spawns: ['faction0'],
      text: 'The Conclave chapter-house: a cathedral of bellows, hymns sung in four-four time, and a gift shop.',
    },
    {
      id: 'verdant-aqueduct', name: 'The Weeping Aqueduct', terrain: 'ruins', icons: ['wild'], tags: ['aqueduct'], spawns: ['verdant-hydra'],
      text: 'Arches of glass and iron that still carry water to a city that is not there. Something with many necks drinks from it.',
    },
    {
      id: 'verdant-spire', name: 'The Thirteen-Bell Spire', terrain: 'mountain', icons: ['wild'], tags: ['clocktower'], spawns: ['horror'],
      text: 'A clocktower grown into the cliff. It strikes thirteen at random hours, and every thirteenth stroke something forgets its name.',
    },
    {
      id: 'verdant-ninefold-gate', name: 'Ninefold Outer Gate', terrain: 'ruins', icons: ['wild'], tags: ['ninefold'], spawns: ['faction0'],
      text: 'Nine concentric walls, each one a little more intact than the last, as if the city is still deciding whether to come back.',
    },
    {
      id: 'verdant-surveyvault', name: "The Surveyors' Vault", terrain: 'ruins', icons: ['crypt'], tags: ['vault'], spawns: ['horror'],
      text: 'Drawer after drawer of maps of a city that no longer exists, guarded by things that resent being unfiled.',
    },
    {
      id: 'verdant-ironmarch', name: 'Ironmarch Road', terrain: 'plains', icons: ['wild'], tags: ['road'], spawns: ['raider'],
      text: 'A straight paved road the Conclave relays every morning. Roots undo it every night. Nobody is winning.',
    },
    {
      id: 'verdant-tinkers-rest', name: "Tinker's Rest", terrain: 'plains', icons: ['town'], tags: ['tinkers'],
      text: 'A caravan town of tinkers who will fix anything, including things that were fine.',
    },
    {
      id: 'verdant-library', name: 'The Drowned Library', terrain: 'marsh', icons: ['crypt'], tags: ['library'], spawns: ['horror'],
      text: 'Half sunk in a bog, its shelves sprout ferns. The librarian is a heron-shaped smear of wildmagic who still charges late fees.',
    },
    {
      id: 'verdant-engine', name: 'The Engine Under Ninefold', terrain: 'crater', icons: ['crypt'], tags: ['engine'], spawns: ['faction0', 'horror'],
      text: 'A pit of brass ribs around something warm and green. The air hums like a held breath.',
    },
    {
      id: 'verdant-smelter', name: "Smelter's Grief", terrain: 'blighted', icons: ['wild'], tags: ['smelter'], spawns: ['beast'],
      text: 'A slag-field where molten wildmagic cooled into glass flowers. Pretty. Do not smell them.',
    },
    {
      id: 'verdant-bridge', name: 'Twelve-Toll Bridge', terrain: 'ruins', icons: ['wild'], tags: ['bridge'], spawns: ['raider'],
      text: 'Twelve tollbooths on one bridge, each run by a different scrap-reeve, each charging for the previous one.',
    },
    {
      id: 'verdant-rustwaste', name: 'The Rustwaste', terrain: 'blighted', icons: ['wild'], tags: ['rustwaste'], spawns: ['raider', 'beast'],
      text: 'Red dust, red sky, red rain. The golems that wander in here come out a different colour, or not at all.',
    },
    {
      id: 'verdant-sporehall', name: 'The Sporehall', terrain: 'forest', spaces: 4, icons: ['town'], tags: ['sporehall'],
      text: 'A town inside a mushroom the size of a cathedral. Rent is paid in compost and gossip.',
    },
    {
      id: 'verdant-heartgrove', name: 'The Heartgrove', terrain: 'forest', icons: ['wild'], tags: ['grove', 'court'], spawns: ['faction1'],
      text: 'The Verdant Court holds session here among trees that bow when the Thorn Queen passes. They do not bow to you.',
    },
    {
      id: 'verdant-wyrmden', name: "The Wyrm's Mattress", terrain: 'forest', icons: ['wild'], tags: ['wyrmden'], spawns: ['verdant-mosswyrm'],
      text: 'A hill of moss that breathes. Slowly. Hugely. With an occasional rumble of wet snoring.',
    },
    {
      id: 'verdant-bog', name: 'Lanternbog', terrain: 'marsh', icons: ['wild'], tags: ['bog'], spawns: ['verdant-lanternmoth'],
      text: 'Lights drift over the water. Some are moths. Some are swamp gas. Some are moths on fire from the swamp gas.',
    },
    {
      id: 'verdant-orchard', name: 'The Feral Orchard', terrain: 'forest', icons: ['wild'], tags: ['orchard'], spawns: ['beast'],
      text: 'Apple trees gone wild. The apples have teeth now, and grudges.',
    },
    {
      id: 'verdant-greenglass', name: 'Greenglass Meadow', terrain: 'plains', icons: ['wild'], tags: ['greenglass'], spawns: ['faction1'],
      text: 'A meadow growing out of a shattered glass dome. Fey knights picnic here, armed.',
    },
    {
      id: 'verdant-mill', name: 'Mill of Many Gears', terrain: 'ruins', spaces: 4, icons: ['town'], tags: ['mill'],
      text: 'A water mill bolted to a golem torso. It grinds flour, gossip and, on bad days, visitors.',
    },
    {
      id: 'verdant-heroncourt', name: 'The Heron Court', terrain: 'marsh', icons: ['town'], tags: ['marshcourt'], spawns: ['faction1'],
      text: 'A stilt-town where a heron sits as magistrate. Its rulings are final and usually about fish.',
    },
    {
      id: 'verdant-blightfen', name: 'Blightfen', terrain: 'blighted', icons: ['wild'], tags: ['blight'], spawns: ['horror'],
      text: 'A fen where the wildmagic pools like oil. The reeds hum in a key that makes your teeth itch.',
    },
    {
      id: 'verdant-thornwall', name: 'The Thornwall', terrain: 'forest', icons: ['wild'], tags: ['thornwall'], spawns: ['faction1', 'beast'],
      text: 'A hedge thirty feet high that moves a few yards every night, always towards the nearest road.',
    },
    {
      id: 'verdant-colossus', name: 'The Fallen Colossus', terrain: 'ruins', icons: ['wild'], tags: ['colossus'], spawns: ['faction0', 'raider'],
      text: 'A golem as tall as a hill, face-down in the mud since the Sundering. Its hand still twitches toward something.',
    },
    {
      id: 'verdant-rootdeep', name: 'Rootdeep Barrow', terrain: 'forest', icons: ['crypt'], tags: ['barrow'], spawns: ['horror'],
      text: 'An old tomb the roots have prised open like a clam. The dead inside are not upset about it; they are upset about everything else.',
    },
    {
      id: 'verdant-sundermark', name: 'The Sundermark', terrain: 'blighted', icons: ['wild'], tags: ['sundermark'], spawns: ['horror', 'beast'],
      text: 'A crack in the world where the Sundering bit hardest. Wildmagic rises out of it like heat off a summer road.',
    },
  ],

  enemies: [
    {
      id: 'beast', name: 'Bramblehound', level: 1, weak: ['body', 'legs'], abilities: ['blitz', 'swift'],
      text: 'A dog-shaped thicket with a bark worse than its bite. Its bite is also bad.',
      look: { body: 'beast', color: 0x5d7a2e },
    },
    {
      id: 'raider', name: 'Scrap-Reeve', level: 2, weak: ['head', 'arms'], abilities: ['loot'],
      text: 'A salvager in golem-plate held on with string, who believes everything unbolted is legally theirs.',
      look: { body: 'humanoid', color: 0x8c5a32 },
    },
    {
      id: 'horror', name: 'Hollowbark Gloam', level: 3, weak: ['body'], abilities: ['wild', 'blitz'],
      text: 'A tree that grew around a ghost and kept it. It hums lullabies in the voices of people who walked too close.',
      look: { body: 'blob', color: 0x3b3a52 },
    },
    {
      id: 'faction0', name: 'Conclave Rune-Golem', level: 'X', side: 0, weak: ['head'], abilities: ['armored'],
      text: 'Six tons of iron and one carefully worded command. It has been told to clear the road, and you are on the road.',
      look: { body: 'golem', color: 0x9aa3ad },
    },
    {
      id: 'faction1', name: 'Court Thornknight', level: 'X', side: 1, weak: ['legs', 'arms'], abilities: ['blitz', 'flee'],
      text: 'A fey knight in bark armour riding a stag that is, on closer inspection, mostly hedge.',
      look: { body: 'humanoid', color: 0x4fa34a },
    },
    {
      id: 'verdant-mosswyrm', name: 'Ondrel the Moss-Wyrm', level: 3, omenClass: 'horror', weak: ['head'], abilities: ['armored', 'wild', 'blitz'],
      text: 'A dragon made of a hillside. Flowers bloom where it exhales and wither where it inhales. It has been asleep for a century and woke up cranky.',
      look: { body: 'beast', color: 0x6f9a3a },
    },
    {
      id: 'verdant-hydra', name: 'The Clockwork Hydra', level: 3, omenClass: 'faction0', weak: ['body', 'arms'], abilities: ['armored', 'ranged'],
      text: 'A Conclave waterworks pump that was given too many heads and not enough supervision. Cut one off and two more are ordered from the catalogue.',
      look: { body: 'golem', color: 0xb5823c },
    },
    {
      id: 'verdant-lanternmoth', name: 'Lantern-Moth Swarm', level: 2, omenClass: 'beast', weak: ['head', 'legs'], abilities: ['flee', 'wild'],
      text: 'A cloud of moths that glow with soaked-up wildmagic. They are drawn to bright ideas, and you just had one.',
      look: { body: 'flyer', color: 0xe8d36a },
    },
  ],

  items: [
    {
      id: 'verdant-rivet-gauntlet', name: 'Rivet Gauntlet', slot: 'weapon', cost: 6, sigils: ['M'], bonusZones: ['arms'], tags: ['faction0'],
      text: 'A Conclave work-glove that fires rivets on a punch. Useful for construction and arguments.',
    },
    {
      id: 'verdant-golem-plate', name: 'Second-Hand Golem Plate', slot: 'apparel', cost: 7, armor: 2, tags: ['faction0'],
      text: "A rune-golem's chest plate, re-strapped for a person. Still occasionally receives orders.",
    },
    {
      id: 'verdant-brass-beetle', name: 'Brass Surveyor-Beetle', slot: 'familiar', cost: 5, helps: ['I', 'K'], tags: ['faction0'],
      text: 'A clockwork beetle that measures everything and tuts quietly at whatever is out of true.',
    },
    {
      id: 'verdant-thornbow', name: 'Thornbow', slot: 'weapon', cost: 6, sigils: ['A'], ranged: true, tags: ['faction1'],
      text: 'A living bow that grows its own arrows. Water it on Sundays.',
    },
    {
      id: 'verdant-sap-draught', name: 'Heartwood Sap', slot: 'potion', cost: 3, use: [{ k: 'heal', n: 4 }, { k: 'cleanse', n: 1 }], tags: ['faction1'],
      text: 'Thick green sap from a Heartgrove oak. Closes wounds and draws out wildmagic. Tastes like a forest floor.',
    },
    {
      id: 'verdant-acorn-ward', name: 'Acorn of Refusal', slot: 'trinket', cost: 4, ward: 1, tags: ['faction1'],
      text: 'A fey acorn on a string. Wildmagic that touches it is politely declined.',
    },
  ],

  encounters: [
    // ---- Main quest: The Seed in the Engine ----
    {
      id: 'verdant-m0', deck: 'library', title: 'The Parley Under the Bridge',
      text: 'Under the rusted span of Cogsbridge, a Conclave surveyor in a soot-black cassock and a Court herald with antlers woven from willow are both trying to hire you, loudly, at the same time. Both want the same thing: someone to go and look at what lies under Ninefold.',
      options: [
        {
          label: "Take the Conclave's survey commission",
          flavor: 'You turn to the soot-black cassock and hold out your hand for the papers.',
          effects: [{ k: 'glimmer', n: 3 }, { k: 'power', side: 0, n: 1 }, { k: 'startQuest', id: 'verdant-q-hydra' }, { k: 'questStep', id: 'verdant-main', step: 1 }],
          text: 'The surveyor hands you a brass measuring chain, a purse and a list of rules. You lose the list immediately.',
        },
        {
          label: "Accept the Court's acorn token",
          flavor: 'You turn to the willow-antlered herald and hold out an open palm.',
          effects: [{ k: 'heal', n: 2 }, { k: 'power', side: 1, n: 1 }, { k: 'startQuest', id: 'verdant-q-seeds' }, { k: 'questStep', id: 'verdant-main', step: 1 }],
          text: 'The herald presses an acorn into your palm. It is warm, and it is definitely looking at you.',
        },
        {
          label: 'Charm them both into paying you',
          flavor: 'You step between the two of them with your warmest, most reasonable smile.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'glimmer', n: 4 }, { k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-main', step: 1 }],
          text: 'You tell each of them the other offered more. Both pay up. Both suspect. Neither can prove it.',
          fail: [{ k: 'glimmer', n: -1 }, { k: 'questStep', id: 'verdant-main', step: 1 }],
          failText: 'They compare notes. You are fined a glimmer for "conduct unbecoming a hireling", then hired anyway because nobody else is stupid enough.',
        },
      ],
    },
    {
      id: 'verdant-m1', deck: 'library', title: "The Surveyors' Last Map",
      text: 'Behind a drawer labelled DO NOT you find the original plans of the Engine Under Ninefold. At the centre of all that brass, the old engineers drew a seed. The Engine was never a furnace. It was a greenhouse.',
      options: [
        {
          label: 'Copy the plans carefully',
          flavor: 'You smooth out a fresh sheet and trace every line of brass by candlelight.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'flag', id: 'verdant-plans' }, { k: 'startQuest', id: 'verdant-q-bells' }, { k: 'questStep', id: 'verdant-main', step: 2 }],
          text: 'Your copy is good enough to make a Conclave archivist weep. The plans also mention a wyrm that "keeps the seed warm". Lovely.',
          fail: [{ k: 'wild', n: 1 }],
          failText: 'The ink is laced with wildmagic and climbs up your arm, and the plans blur before you can read them. You will have to come back and try again.',
        },
        {
          label: 'Pocket the plans and run',
          flavor: 'You roll the plans up tight, tuck them under your arm and head for the door.',
          effects: [{ k: 'glimmer', n: 2 }, { k: 'startQuest', id: 'verdant-q-bells' }, { k: 'questStep', id: 'verdant-main', step: 2 }],
          text: 'The filing cabinets give chase for a dozen yards, then lose interest. On the last page: a drawing of a moss-wyrm, curled around the only way down.',
        },
        {
          label: 'Burn the plans before anyone else finds them',
          flavor: 'You strike a match and hold the old plans over the guttering flame.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 1 }, { k: 'questStep', id: 'verdant-main', step: 2 }],
          text: 'The paper burns green. Somewhere in the west, a lot of trees feel very pleased with you.',
        },
      ],
    },
    {
      id: 'verdant-m2', deck: 'library', title: 'The Wyrm on the Doorstep',
      text: 'Ondrel the Moss-Wyrm is curled around the old service tunnel to the Engine, snoring a gale of pollen. One eye, the size of a cartwheel, opens a crack.',
      options: [
        {
          label: 'Sing it back to sleep',
          flavor: 'You hum a low, slow lullaby, matching your breath to its pollen snores.',
          test: { sigils: ['C', 'S'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 1, n: 1 }, { k: 'questStep', id: 'verdant-main', step: 3 }],
          text: 'You hum something tuneless and kind. The eye closes. A tail the length of a street shifts aside to let you pass.',
          fail: [{ k: 'damage', n: 3 }],
          failText: 'It does not like your voice. It sneezes you twenty yards back up the tunnel. The way down stays shut, for now.',
        },
        {
          label: 'Wedge a Conclave stasis-rune under its chin',
          flavor: 'You creep toward its mossy chin with the stasis-rune held out before you.',
          test: { sigils: ['I', 'K'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 0, n: 1 }, { k: 'questStep', id: 'verdant-main', step: 3 }],
          text: 'The rune clicks. The wyrm goes stiff as a statue, mid-snore. The Conclave will want to hear about this.',
          fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }],
          failText: 'The rune half-works. The wyrm is frozen everywhere except its breath, which goes everywhere, including you. You stagger back out to try again later.',
        },
        {
          label: 'Tiptoe along its spine',
          flavor: 'You step onto its spine and walk the ridge of moss, arms out for balance.',
          effects: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'verdant-main', step: 3 }],
          text: 'You walk the length of a sleeping dragon on moss so thick with wildmagic your boots glow for a week. You make it.',
        },
      ],
    },
    {
      id: 'verdant-m3', deck: 'library', title: 'The Heart of the Engine',
      text: 'At the bottom of the brass pit, cradled in pipes and gears, a seed the size of a cart beats like a heart. A lever reads ENGAGE. A crack in the casing lets in one thin root. You could restart the Engine, crack the seed open, or try to wake both.',
      options: [
        {
          label: 'Throw the lever: restart the Engine',
          flavor: 'You set both hands on the brass lever marked ENGAGE and lean on it.',
          effects: [{ k: 'power', side: 0, n: 2 }, { k: 'glimmer', n: 3 }, { k: 'flag', id: 'verdant-engine-lit' }, { k: 'questStep', id: 'verdant-main', step: 4 }],
          text: 'Furnaces roar awake one by one, all the way up to the surface. On every horizon, golems turn their heads toward Ninefold.',
        },
        {
          label: 'Crack the casing: let the seed grow',
          flavor: 'You set your chisel into the crack in the casing and raise your hammer.',
          effects: [{ k: 'power', side: 1, n: 2 }, { k: 'heal', n: 3 }, { k: 'flag', id: 'verdant-seed-free' }, { k: 'questStep', id: 'verdant-main', step: 4 }],
          text: 'The brass splits. A green shoot climbs past you toward the sky at the speed of an angry horse. Ninefold will be a forest by spring.',
        },
        {
          label: 'Rewire it to grow and turn at once',
          flavor: 'You roll up your sleeves and reach into the tangle of pipes and wires.',
          test: { sigils: ['S', 'I'], diff: 3 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'power', side: 1, n: 1 }, { k: 'xp', n: 3 }, { k: 'sigil' }, { k: 'questStep', id: 'verdant-main', step: 4 }],
          text: 'Roots wind round the drive-shafts. The Engine turns, and the seed grows, and neither of them seems to mind. It is the first good idea anyone has had in a century.',
          fail: [{ k: 'damage', n: 3 }, { k: 'wild', n: 2 }],
          failText: 'The Engine coughs and the seed bites. You are thrown clear, smoking and leafy. You will have to try again.',
        },
      ],
    },
    {
      id: 'verdant-m4', deck: 'library', title: 'Who Gets to Keep Ninefold',
      text: 'Back at Cogsbridge, both factions have heard what happened under Ninefold, and both have opinions. A crowd gathers to hear which side you stand with when the story gets told.',
      options: [
        {
          label: 'Stand under the Conclave banner',
          flavor: 'You take your place beneath the soot-black banner and face the crowd.',
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'item', id: 'verdant-golem-plate' }, { k: 'questDone', id: 'verdant-main' }],
          text: 'A surveyor straps a golem chest-plate on you in place of a medal. It is heavy, cold and, frankly, a little bit magnetic.',
        },
        {
          label: 'Plant a Court acorn in the market square',
          flavor: 'You kneel in the square, dig a hole with your hands and drop the acorn in.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'item', id: 'verdant-acorn-ward' }, { k: 'questDone', id: 'verdant-main' }],
          text: 'By the time you have finished speaking, the acorn is a sapling. By supper, it has evicted a cobbler, and the herald has hung one of its acorns around your neck.',
        },
        {
          label: 'Tell the story so well neither side can argue',
          flavor: 'You climb onto a crate, clear your throat and begin at the very start.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'xp', n: 3 }, { k: 'glimmer', n: 4 }, { k: 'questDone', id: 'verdant-main' }],
          text: 'You make everyone the hero. The crowd throws coins. The surveyor and the herald, for one evening, share a bench.',
          fail: [{ k: 'glimmer', n: 1 }, { k: 'questDone', id: 'verdant-main' }],
          failText: 'Halfway through, both sides start shouting. You collect a single pity-coin and slip away while they argue.',
        },
      ],
    },

    // ---- Side: The Golem Who Wanted a Name ----
    {
      id: 'verdant-golem-1', deck: 'library', title: 'A Very Small Golem',
      text: 'Among the rusting giants of the Boneyard, a golem no bigger than a goat sits polishing a pebble. Its rune-plate reads UNIT 4471. It asks, in a voice like a kettle, whether you have a spare name.',
      options: [
        {
          label: 'Name it "Pewter" and take it along',
          flavor: 'You crouch beside the little golem and offer it a name and a hand.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-golem', step: 1 }],
          text: 'Pewter is delighted. Pewter follows you everywhere. Pewter needs to go somewhere it can be useful.',
        },
        {
          label: 'Read its rune-plate for its maker',
          flavor: 'You brush the dust from its rune-plate and squint at the maker\'s mark.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'glimmer', n: 2 }, { k: 'questStep', id: 'verdant-q-golem', step: 1 }],
          text: 'It was built at Saint-Anvil. A maker\'s bounty is still owed on it. It would also look rather nice in a garden.',
          fail: [{ k: 'questStep', id: 'verdant-q-golem', step: 1 }],
          failText: 'The runes are gibberish to you. The golem follows you anyway.',
        },
      ],
    },
    {
      id: 'verdant-golem-2a', deck: 'library', title: 'Returned to the Foundry',
      text: 'The forge-wardens of Saint-Anvil gasp at the sight of Unit 4471. It is a prototype: the first golem that ever asked a question. They would very much like it back.',
      options: [
        {
          label: 'Hand it over for the bounty',
          flavor: 'You set the little golem on the counter and hold out your hand.',
          effects: [{ k: 'glimmer', n: 4 }, { k: 'power', side: 0, n: 1 }, { k: 'startQuest', id: 'verdant-q-colossus' }, { k: 'questDone', id: 'verdant-q-golem' }],
          text: 'They pay well. Pewter waves goodbye. A warden mentions, in passing, that the Fallen Colossus has been twitching again.',
        },
        {
          label: 'Insist it be apprenticed, not dismantled',
          flavor: 'You plant yourself between the golem and the forge-wardens\' tools.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'item', id: 'verdant-brass-beetle' }, { k: 'power', side: 0, n: 1 }, { k: 'questDone', id: 'verdant-q-golem' }],
          text: 'Pewter is enrolled as an apprentice. In gratitude, it builds you a little brass beetle.',
          fail: [{ k: 'glimmer', n: 2 }, { k: 'questDone', id: 'verdant-q-golem' }],
          failText: 'They thank you, pay you a pittance and take Pewter away with a clipboard.',
        },
      ],
    },
    {
      id: 'verdant-golem-2b', deck: 'library', title: 'Planted in the Grove',
      text: 'The Court druids circle Pewter, fascinated. "A golem that wonders," says one, "is halfway to being a tree." They offer to plant it.',
      options: [
        {
          label: 'Let them plant it',
          flavor: 'You stand back as the druids lead Pewter toward a patch of soft earth.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'item', id: 'verdant-sap-draught' }, { k: 'questDone', id: 'verdant-q-golem' }],
          text: 'By morning, Pewter has moss on its shoulders and a nest in its head, and has never looked happier.',
        },
        {
          label: 'Ask what Pewter wants',
          flavor: 'You kneel down to Pewter\'s height and ask what it would like to do.',
          test: { sigils: ['C', 'S'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'perk' }, { k: 'questDone', id: 'verdant-q-golem' }],
          text: 'Pewter thinks for a very long time and says it wants to be a gardener. The Court is charmed. You learn something about choices.',
          fail: [{ k: 'power', side: 1, n: 1 }, { k: 'questDone', id: 'verdant-q-golem' }],
          failText: 'Pewter freezes up at the question and the druids plant it while it is buffering.',
        },
      ],
    },

    // ---- Side: Lanterns in the Bog ----
    {
      id: 'verdant-moths-1', deck: 'library', title: 'The Bright Idea',
      text: 'The miller wants lantern-moth dust: one pinch keeps a mill-wheel turning all winter. The swarm over Lanternbog is enormous and seems to know you are coming.',
      options: [
        {
          label: 'Net a handful at dusk',
          flavor: 'You wait for dusk, then creep toward the swarm with a fine-meshed net.',
          test: { sigils: ['A'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-moths', step: 1 }],
          text: 'You come away with a jar of glowing dust and only mild sunburn of the soul.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'verdant-q-moths', step: 1 }],
          failText: 'The swarm engulfs you. When it lifts, you are glowing faintly, and your pockets are full of dust anyway.',
        },
        {
          label: 'Scrape it off the reeds',
          flavor: 'You crouch among the reeds with a knife and an empty jar.',
          effects: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-moths', step: 1 }],
          text: 'Slow, sticky and safe-ish. The jar fills by midnight.',
        },
      ],
    },
    {
      id: 'verdant-moths-2', deck: 'library', title: 'Dust for the Mill',
      text: 'The miller takes the jar with both hands and sprinkles a pinch on the great wheel. It turns without water, without wind, and very slightly backwards.',
      options: [
        {
          label: 'Take your payment in flour and coin',
          flavor: 'You hold out one hand for coin and the other for a sack of flour.',
          effects: [{ k: 'glimmer', n: 4 }, { k: 'heal', n: 2 }, { k: 'questDone', id: 'verdant-q-moths' }],
          text: 'Fresh bread, warm glimmer and a promise to grind your enemies, should you bring any by.',
        },
        {
          label: 'Ask for something from the back room',
          flavor: 'You nod toward the miller\'s back room and ask what he keeps in there.',
          effects: [{ k: 'itemDraw' }, { k: 'questDone', id: 'verdant-q-moths' }],
          text: 'The miller rummages and comes back with something that was definitely not milled here.',
        },
      ],
    },

    // ---- Side: Seven Necks, No Manners ----
    {
      id: 'verdant-hydra-1', deck: 'library', title: "The Foreman's Problem",
      text: 'Foreman Gristle of Saint-Anvil is sweating. The aqueduct pump was "upgraded" with seven articulated heads and has started eating maintenance crews. He needs it stopped quietly, before the Court hears.',
      options: [
        {
          label: 'Take the shut-down key',
          flavor: 'You take the heavy key from the foreman\'s shaking hand.',
          effects: [{ k: 'glimmer', n: 2 }, { k: 'questStep', id: 'verdant-q-hydra', step: 1 }],
          text: 'He gives you a brass key the length of your arm and a pamphlet titled "So Your Hydra Has Opinions".',
        },
        {
          label: 'Demand hazard pay up front',
          flavor: 'You fold your arms and name a figure before you go near the pump.',
          test: { sigils: ['C', 'M'], diff: 2 },
          effects: [{ k: 'glimmer', n: 5 }, { k: 'questStep', id: 'verdant-q-hydra', step: 1 }],
          text: 'Gristle pays up, weeping softly into his ledger.',
          fail: [{ k: 'questStep', id: 'verdant-q-hydra', step: 1 }],
          failText: 'He points out that the hydra is going to eat you either way. Fair. You take the key.',
        },
      ],
    },
    {
      id: 'verdant-hydra-2', deck: 'library', title: 'The Off Switch',
      text: 'Behind the hydra, under seven swaying necks, is a maintenance hatch with a keyhole. Each head is watching a different part of you.',
      options: [
        {
          label: 'Dash for the hatch',
          flavor: 'You fix your eyes on the keyhole and sprint between the swaying necks.',
          test: { sigils: ['A', 'K'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'glimmer', n: 3 }, { k: 'questDone', id: 'verdant-q-hydra' }],
          text: 'Key in, twist, clunk. Seven heads droop like wilted tulips. The aqueduct goes quiet for the first time in a year.',
          fail: [{ k: 'damage', n: 3 }],
          failText: 'Head number four was waiting for exactly that. You limp away to try again.',
        },
        {
          label: 'Tell the Court where the Conclave hid its monster',
          flavor: 'You slip off toward the grove to whisper where the hydra hides.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'questDone', id: 'verdant-q-hydra' }],
          text: 'Within the hour, a dozen thornknights are hacking at it with pruning hooks and a great deal of smugness.',
        },
      ],
    },

    // ---- Side: The Seed Library ----
    {
      id: 'verdant-seeds-1', deck: 'library', title: 'Overdue Seeds',
      text: 'The Drowned Library kept a seed vault: thousands of packets from before the Sundering. The heron-shaped librarian of smeared light will lend you one, if you can find the card catalogue under the bog.',
      options: [
        {
          label: 'Dive for the catalogue',
          flavor: 'You take a deep breath and dive into the flooded stacks.',
          test: { sigils: ['G'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'glimmer', n: 1 }, { k: 'questStep', id: 'verdant-q-seeds', step: 1 }],
          text: 'Cold, dark and full of eels, but you surface with the drawer marked SEEDS, RARE. The librarian stamps your hand.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'verdant-q-seeds', step: 1 }],
          failText: 'The eels win the argument, but the librarian takes pity and lends you a packet anyway. With a fine.',
        },
        {
          label: 'Pay the last borrower\'s outstanding fines (2 glimmer)',
          flavor: 'You count out two coins on the librarian\'s misty desk.',
          req: { glimmer: 2 },
          effects: [{ k: 'glimmer', n: -2 }, { k: 'questStep', id: 'verdant-q-seeds', step: 1 }],
          text: 'The last borrower was the Thorn Queen, two hundred years overdue. Somehow it comes to exactly two glimmer.',
        },
        {
          label: 'Just take a packet',
          flavor: 'You snatch a packet from the nearest shelf and head for the door.',
          effects: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-seeds', step: 1 }],
          text: 'The librarian shrieks like a kettle of light. The packet is yours, along with a mild curse of unfinished reading.',
        },
      ],
    },
    {
      id: 'verdant-seeds-2', deck: 'library', title: 'What Grows From It',
      text: 'The packet reads: ORCHARD, ONE (1). Planted in the Heartgrove, it would become the Court\'s finest tree. Sold to the Conclave, it would become fuel for a very nice boiler.',
      options: [
        {
          label: 'Plant it in the grove',
          flavor: 'You kneel in the Heartgrove and press the packet into the soil.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'heal', n: 3 }, { k: 'questDone', id: 'verdant-q-seeds' }],
          text: 'It sprouts while you are still brushing off your knees, and offers you an apple without teeth. A rare kindness.',
        },
        {
          label: 'Sell it to a passing Conclave quartermaster',
          flavor: 'You flag down a Conclave quartermaster and wave the packet at him.',
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'glimmer', n: 4 }, { k: 'questDone', id: 'verdant-q-seeds' }],
          text: 'The quartermaster pays in fresh-minted glimmer and files the seed under FUEL, MISC.',
        },
      ],
    },

    // ---- Side: The Scrap-Reeves' Toll ----
    {
      id: 'verdant-toll-1', deck: 'library', title: 'Booth Number Twelve',
      text: 'The twelfth tollbooth belongs to Reeve Madlow, who wears a golem\'s faceplate as a hat. He will let the road open for everyone if someone beats him at Rivets, a game he invented this morning.',
      options: [
        {
          label: 'Play Rivets',
          flavor: 'You sit down at the reeve\'s table and shuffle the battered deck.',
          test: { sigils: ['K', 'I'], diff: 2 },
          effects: [{ k: 'glimmer', n: 3 }, { k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-toll', step: 1 }],
          text: 'You win, mostly by inventing a rule he forgot to forbid. The booths creak open.',
          fail: [{ k: 'glimmer', n: -2 }, { k: 'questStep', id: 'verdant-q-toll', step: 1 }],
          failText: 'You lose two glimmer, but Madlow is so cheered he opens the bridge anyway "for the day".',
        },
        {
          label: 'Knock the hat off his head',
          flavor: 'You eye the faceplate hat and line up your best throw.',
          test: { sigils: ['M'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'itemDraw', slot: 'apparel' }, { k: 'questStep', id: 'verdant-q-toll', step: 1 }],
          text: 'Madlow surrenders, and so does his wardrobe.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'verdant-q-toll', step: 1 }],
          failText: 'The hat is bolted on. Ow. But your nerve impresses him, and he lets you through.',
        },
      ],
    },
    {
      id: 'verdant-toll-2', deck: 'library', title: 'The Road Is Open',
      text: 'Word reaches Cogsbridge that the Twelve-Toll Bridge is free. The market cheers. The Mushroom of the Sporehall, a regular customer, sends a spore-note asking for "a discreet person".',
      options: [
        {
          label: 'Collect the market reward',
          flavor: 'You stroll into the cheering market with your hand already open.',
          effects: [{ k: 'glimmer', n: 4 }, { k: 'startQuest', id: 'verdant-q-rent' }, { k: 'questDone', id: 'verdant-q-toll' }],
          text: 'A hat is passed around. It comes back heavier than expected.',
        },
        {
          label: 'Credit the Conclave road-wardens',
          flavor: 'You send word that the Conclave road-wardens deserve all the credit.',
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 1 }, { k: 'startQuest', id: 'verdant-q-rent' }, { k: 'questDone', id: 'verdant-q-toll' }],
          text: 'The wardens are delighted to take credit for something they did not do. They are good at it.',
        },
      ],
    },

    // ---- Side: The Mushroom Who Owes Rent ----
    {
      id: 'verdant-rent-1', deck: 'library', title: 'A Fungal Debt',
      text: 'Lord Pallid, the sentient mushroom who rents the Sporehall\'s best room, owes the landlady three seasons of compost. He proposes you fetch some of the Feral Orchard\'s windfall apples, very discreetly, so he can settle up.',
      options: [
        {
          label: 'Agree, for a cut',
          flavor: 'You shake the mushroom\'s soft hand and name a fair cut.',
          effects: [{ k: 'glimmer', n: 1 }, { k: 'questStep', id: 'verdant-q-rent', step: 1 }],
          text: 'Lord Pallid releases a cloud of grateful spores. You will be sneezing for days.',
        },
        {
          label: 'Ask why the apples are so important',
          flavor: 'You lean in and ask the mushroom what makes these apples so special.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-rent', step: 1 }],
          text: 'Apples with teeth make compost with teeth, which keeps the landlady\'s cellar free of Scrap-Reeves. Ingenious and appalling.',
          fail: [{ k: 'questStep', id: 'verdant-q-rent', step: 1 }],
          failText: 'Lord Pallid only says "trust the mycelium" and you decide not to push.',
        },
      ],
    },
    {
      id: 'verdant-rent-2', deck: 'library', title: 'Windfall With Teeth',
      text: 'The orchard floor is thick with fallen apples, and every one of them is chewing on something. A sack is the obvious tool. A very thick sack.',
      options: [
        {
          label: 'Shovel them in quickly',
          flavor: 'You open the thick sack wide and start shovelling as fast as you can.',
          test: { sigils: ['A', 'G'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-rent', step: 2 }],
          text: 'A sack full of furious fruit. It wriggles the whole way back.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'verdant-q-rent', step: 2 }],
          failText: 'You get bitten many times, by many apples, but you get them.',
        },
        {
          label: 'Lure them in with a sad song',
          flavor: 'You hold the sack open and hum the saddest song you know.',
          test: { sigils: ['C', 'S'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'questStep', id: 'verdant-q-rent', step: 2 }],
          text: 'Apples, it turns out, love a ballad. They roll into the sack weeping juice.',
          fail: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-rent', step: 2 }],
          failText: 'The trees join in, harmonising in wildmagic. You leave with apples and a ringing head.',
        },
      ],
    },
    {
      id: 'verdant-rent-3', deck: 'library', title: 'Rent Day',
      text: 'The landlady of the Sporehall eyes the snapping sack, then Lord Pallid, then you. "Paid in full," she says at last. Lord Pallid lets out a spore-sigh of relief.',
      options: [
        {
          label: 'Accept Lord Pallid\'s thanks',
          flavor: 'You bow to the mushroom and accept his slightly damp gratitude.',
          effects: [{ k: 'glimmer', n: 3 }, { k: 'perk' }, { k: 'questDone', id: 'verdant-q-rent' }],
          text: 'He grows you a tiny mushroom behind your ear. It whispers useful advice, occasionally.',
        },
        {
          label: 'Ask the landlady for a room for life',
          flavor: 'You turn to the landlady with your most charming lodger\'s smile.',
          effects: [{ k: 'heal', n: 4 }, { k: 'cleanse', n: 2 }, { k: 'questDone', id: 'verdant-q-rent' }],
          text: 'You sleep in a bed of warm moss and wake up with less wildmagic and more friends.',
        },
      ],
    },

    // ---- Side: The Thirteenth Bell ----
    {
      id: 'verdant-bells-1', deck: 'library', title: 'The Bell That Should Not Be',
      text: 'The Spire has twelve bells. You count thirteen. The thirteenth is made of something pale and is ringing very softly, entirely on its own. A plaque says it was taken from Rootdeep Barrow and should be returned "before it learns all our names".',
      options: [
        {
          label: 'Unhook it and carry it off',
          flavor: 'You reach up, unhook the pale bell and hold the clapper still.',
          test: { sigils: ['M', 'G'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-bells', step: 1 }],
          text: 'It is heavier than iron and lighter than a promise. It keeps trying to say your name.',
          fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-bells', step: 1 }],
          failText: 'It falls on your foot, rings once, and you briefly forget your own mother. You carry it anyway.',
        },
        {
          label: 'Stuff it with moss so it cannot ring',
          flavor: 'You stuff handfuls of moss into the pale bell until it goes quiet.',
          effects: [{ k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-bells', step: 1 }],
          text: 'Muffled, it only hums. You can live with humming.',
        },
      ],
    },
    {
      id: 'verdant-bells-2', deck: 'library', title: 'Back to the Barrow',
      text: 'In Rootdeep Barrow, among the roots, is an empty bell-frame and a row of skeletons who all turn to look at the bell, then at you.',
      options: [
        {
          label: 'Hang it back up, respectfully',
          flavor: 'You lift the pale bell onto its frame as the skeletons watch.',
          effects: [{ k: 'cleanse', n: 2 }, { k: 'xp', n: 2 }, { k: 'questDone', id: 'verdant-q-bells' }],
          text: 'The bell goes still. The skeletons sit back down. One of them gives you a little bow.',
        },
        {
          label: 'Ask the dead what it is for',
          flavor: 'You turn to the row of skeletons and ask what the bell is meant for.',
          test: { sigils: ['S', 'I'], diff: 2 },
          effects: [{ k: 'sigil' }, { k: 'questDone', id: 'verdant-q-bells' }],
          text: 'It rings for the names the Sundering took. They teach you one of the old marks before you leave.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questDone', id: 'verdant-q-bells' }],
          failText: 'They answer all at once. It is too much. You hang the bell and stagger out, humming.',
        },
        {
          label: 'Keep it and sell it',
          flavor: 'You tighten your grip on the bell and back toward the barrow mouth.',
          effects: [{ k: 'glimmer', n: 6 }, { k: 'wild', n: 2 }, { k: 'questDone', id: 'verdant-q-bells' }],
          text: 'A Tinker\'s Rest collector pays very well. Your dreams are full of bells for a while.',
        },
      ],
    },

    // ---- Side: The Heron's Gavel ----
    {
      id: 'verdant-heron-1', deck: 'library', title: 'Court Is in Session',
      text: 'Magistrate Wade, a heron, has lost its gavel, which was a smooth river stone of great legal weight. It was last seen in the branches of a Blightfen gloam. Until it is found, no fish may be lawfully judged.',
      options: [
        {
          label: 'Swear to find it',
          flavor: 'You place a hand on your heart and swear before the heron\'s bench.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-heron', step: 1 }],
          text: 'The heron regards you with one yellow eye and says nothing, which is how herons swear people in.',
        },
        {
          label: 'Ask for a warrant first',
          flavor: 'You ask the heron, politely, for the proper paperwork first.',
          test: { sigils: ['C'], diff: 2 },
          effects: [{ k: 'glimmer', n: 2 }, { k: 'questStep', id: 'verdant-q-heron', step: 1 }],
          text: 'The warrant is a fish with a stamp on it. It also counts as expenses.',
          fail: [{ k: 'questStep', id: 'verdant-q-heron', step: 1 }],
          failText: 'The heron pecks your warrant request in half. Proceed without one.',
        },
      ],
    },
    {
      id: 'verdant-heron-2', deck: 'library', title: 'The Stone in the Fen',
      text: 'In the oily heart of Blightfen, a smooth stone sits on a stump, glowing faintly with judicial authority. The water around it boils with wildmagic.',
      options: [
        {
          label: 'Wade in and grab it',
          flavor: 'You wade into the boiling, oily water toward the glowing stump.',
          test: { sigils: ['G'], diff: 2 },
          effects: [{ k: 'questStep', id: 'verdant-q-heron', step: 2 }],
          text: 'You come out the other side with the stone and a fresh appreciation for dry land.',
          fail: [{ k: 'wild', n: 2 }, { k: 'questStep', id: 'verdant-q-heron', step: 2 }],
          failText: 'The fen soaks into you, but the gavel is in your fist.',
        },
        {
          label: 'Fish it out with a long branch',
          flavor: 'You find a long branch, lie flat on the bank and reach out.',
          test: { sigils: ['A', 'K'], diff: 2 },
          effects: [{ k: 'questStep', id: 'verdant-q-heron', step: 2 }],
          text: 'A neat flick and the stone lands in your hand. The heron would approve, if herons approved of things.',
          fail: [{ k: 'damage', n: 1 }, { k: 'wild', n: 1 }, { k: 'questStep', id: 'verdant-q-heron', step: 2 }],
          failText: 'The branch snaps, you slip, you get it anyway. Soggily.',
        },
      ],
    },
    {
      id: 'verdant-heron-3', deck: 'library', title: 'Order in the Court',
      text: 'Magistrate Wade takes the stone, raps it once on the bench, and immediately sentences a trout. The Heron Court erupts in relieved quacking.',
      options: [
        {
          label: 'Accept the Court\'s commendation',
          flavor: 'You bow low before the heron bench as the court quacks.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'item', id: 'verdant-thornbow' }, { k: 'questDone', id: 'verdant-q-heron' }],
          text: 'The thornknights attending court present you with a living bow. The heron presents you with a fish. You keep the bow.',
        },
        {
          label: 'Ask for the trout\'s fine instead',
          flavor: 'You raise a feather and ask whether the trout\'s fine could go to you.',
          effects: [{ k: 'glimmer', n: 5 }, { k: 'questDone', id: 'verdant-q-heron' }],
          text: 'The trout pays in full. You do not ask where a trout keeps glimmer.',
        },
      ],
    },

    // ---- Side: The Fallen Colossus ----
    {
      id: 'verdant-colossus-1', deck: 'library', title: 'What the Hand Reaches For',
      text: 'You climb the Colossus\'s outstretched arm. In its iron fist is a pilot\'s cabin, and in the cabin, a logbook. The last entry: "Core overheated. Dumped it in the smelter. Sorry, everybody."',
      options: [
        {
          label: 'Take the logbook and go looking',
          flavor: 'You tuck the logbook under your arm and climb down the iron arm.',
          effects: [{ k: 'xp', n: 1 }, { k: 'questStep', id: 'verdant-q-colossus', step: 1 }],
          text: 'You tuck it in your coat. The Colossus\'s fingers relax, very slightly.',
        },
        {
          label: 'Salvage the cabin first',
          flavor: 'You pull out your tools and start unscrewing everything in the cabin.',
          test: { sigils: ['K', 'M'], diff: 2 },
          effects: [{ k: 'itemDraw', slot: 'trinket' }, { k: 'questStep', id: 'verdant-q-colossus', step: 1 }],
          text: 'Behind a panel: something shiny that the pilot clearly meant to keep.',
          fail: [{ k: 'damage', n: 2 }, { k: 'questStep', id: 'verdant-q-colossus', step: 1 }],
          failText: 'The panel bites. You leave with the logbook and a cut thumb.',
        },
      ],
    },
    {
      id: 'verdant-colossus-2', deck: 'library', title: 'A Core in the Slag',
      text: 'Half sunk in glass flowers at Smelter\'s Grief, the Colossus core still glows: a rune-heart big as a barrel. Whoever carries it will decide what the giant becomes.',
      options: [
        {
          label: 'Haul it to the Conclave',
          flavor: 'You wrap the glowing core in sacking and set off toward the Conclave.',
          test: { sigils: ['M', 'G'], diff: 2 },
          effects: [{ k: 'power', side: 0, n: 1 }, { k: 'xp', n: 2 }, { k: 'questDone', id: 'verdant-q-colossus' }],
          text: 'A week later, the Colossus stands up. Every Court druid in the land hears the creak.',
          fail: [{ k: 'damage', n: 2 }, { k: 'power', side: 0, n: 1 }, { k: 'questDone', id: 'verdant-q-colossus' }],
          failText: 'You drop it twice and the Conclave has to send a cart, but it gets there.',
        },
        {
          label: 'Bury it for the roots to drink',
          flavor: 'You dig a deep hole among the glass flowers and roll the core toward it.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'wild', n: 1 }, { k: 'questDone', id: 'verdant-q-colossus' }],
          text: 'Roots wrap the core like fingers around a warm mug. Somewhere, a hedge grows forty feet.',
        },
        {
          label: 'Crack it for the glimmer inside',
          flavor: 'You set your chisel against the glowing core and lift your hammer.',
          effects: [{ k: 'glimmer', n: 6 }, { k: 'wild', n: 2 }, { k: 'questDone', id: 'verdant-q-colossus' }],
          text: 'It pops like a chestnut. Rich, and very glowy, for a while.',
        },
      ],
    },

    // ---- Campaign wild / town / crypt cards ----
    {
      id: 'verdant-w-moths', deck: 'wild', title: 'Moths at Dusk',
      text: 'A drifting cloud of lantern-moths settles on you like snow made of candle flame. A note is pinned to a nearby tree: MILLER PAYS FOR MOTH DUST.',
      options: [
        {
          label: 'Stand very still',
          flavor: 'You close your eyes and hold your breath as the moths settle on you.',
          test: { sigils: ['G'], diff: 2 },
          effects: [{ k: 'xp', n: 1 }, { k: 'startQuest', id: 'verdant-q-moths' }],
          text: 'They lose interest and drift off toward Lanternbog. You follow the glow with your eyes.',
          fail: [{ k: 'wild', n: 1 }, { k: 'startQuest', id: 'verdant-q-moths' }],
          failText: 'You sneeze. They do not like that. They leave you glowing.',
        },
        {
          label: 'Swat at them',
          flavor: 'You flap your arms wildly at the cloud of glowing wings.',
          effects: [{ k: 'wild', n: 1 }, { k: 'glimmer', n: 1 }, { k: 'startQuest', id: 'verdant-q-moths' }],
          text: 'A handful of dust comes off on your hands. It is worth something to someone.',
        },
      ],
    },
    {
      id: 'verdant-w-golem', deck: 'wild', title: 'A Golem Lost on the Road',
      text: 'A Conclave rune-golem stands in a field, turning in slow circles. Its command-plate says DELIVER TO NINEFOLD, but it was delivered, years ago, into a hedge.',
      options: [
        {
          label: 'Rewrite its command-plate',
          flavor: 'You pull out a stylus and start scratching new orders into its plate.',
          test: { sigils: ['I', 'S'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'power', side: 0, n: 1 }],
          text: 'It sets off toward Ninefold, whistling steam. The Conclave records thank you in triplicate.',
          fail: [{ k: 'damage', n: 2 }],
          failText: 'It reads your edit as an insult. It is very strong.',
        },
        {
          label: 'Let the hedge have it',
          flavor: 'You step back and let the hedge creep over the circling golem.',
          effects: [{ k: 'power', side: 1, n: 1 }],
          text: 'You walk on. By the time you look back, the golem is a hedge-shaped golem, and content.',
        },
        {
          label: 'Strip it for parts',
          flavor: 'You lay out your tools and start loosening its biggest bolts.',
          effects: [{ k: 'glimmer', n: 3 }, { k: 'wild', n: 1 }],
          text: 'Rune-copper sells well. The golem watches you do it, which is unsettling.',
        },
      ],
    },
    {
      id: 'verdant-t-tinkers', deck: 'town', title: 'Tinkers at the Gate',
      text: 'A wagon of tinkers rolls in, offering to fix, sharpen, rewind or re-enchant anything you own, payment negotiable, results not guaranteed.',
      options: [
        {
          label: 'Browse their wares',
          flavor: 'You stroll around their wagon, turning over every odd contraption.',
          effects: [{ k: 'shop' }],
          text: 'Everything rattles a little. Some of it rattles on purpose.',
        },
        {
          label: 'Let them "improve" your gear (2 glimmer)',
          flavor: 'You hand over your gear and two coins and try not to watch.',
          req: { glimmer: 2 },
          test: { sigils: ['K'], diff: 2 },
          effects: [{ k: 'glimmer', n: -2 }, { k: 'itemDraw' }],
          text: 'Somehow, you hand over two glimmer and a broken buckle and get back something better.',
          fail: [{ k: 'glimmer', n: -2 }],
          failText: 'They give it back with three extra cogs and no idea what they do.',
        },
      ],
    },
    {
      id: 'verdant-t-heron', deck: 'town', title: 'A Summons by Heron',
      text: 'A heron lands on the inn sign, glares at you and drops a soggy scroll: you are summoned to the Heron Court on "a matter of the gravest legal weight".',
      options: [
        {
          label: 'Accept the summons',
          flavor: 'You unroll the soggy scroll and tuck it in your belt.',
          effects: [{ k: 'xp', n: 1 }, { k: 'startQuest', id: 'verdant-q-heron' }],
          text: 'The heron flies south-west. You have the feeling it will know if you dawdle.',
        },
        {
          label: 'Buy the heron a fish for news',
          flavor: 'You buy a fat fish and dangle it in front of the heron.',
          req: { glimmer: 1 },
          effects: [{ k: 'glimmer', n: -1 }, { k: 'reveal', tag: 'marshcourt' }, { k: 'startQuest', id: 'verdant-q-heron' }],
          text: 'It eats the fish and taps a beak at your map. The way to the Heron Court is suddenly obvious.',
        },
        {
          label: 'Pluck a feather while it glares',
          flavor: 'You hold the heron\'s stare and ease a hand toward its tail.',
          test: { sigils: ['A'], diff: 2 },
          effects: [{ k: 'itemDraw', slot: 'trinket' }],
          text: 'A court feather, still faintly official. A passing tinker trades you a trinket for it, no questions asked.',
          fail: [{ k: 'damage', n: 1 }],
          failText: 'The heron overrules you. With its beak.',
        },
      ],
    },
    {
      id: 'verdant-c-blueprints', deck: 'crypt', title: 'The Blueprint Room',
      text: 'Racks of crumbling blueprints line the walls, each one a machine that was never built. One drawing shows a colossus reaching for something in a pit of glass flowers.',
      options: [
        {
          label: 'Study the colossus drawing',
          flavor: 'You lay the colossus drawing on a table and trace its outstretched hand.',
          test: { sigils: ['I'], diff: 2 },
          effects: [{ k: 'xp', n: 2 }, { k: 'startQuest', id: 'verdant-q-colossus' }],
          text: 'Now you know what the Fallen Colossus was reaching for.',
          fail: [{ k: 'wild', n: 1 }, { k: 'startQuest', id: 'verdant-q-colossus' }],
          failText: 'The ink is still wet with old wildmagic, but you get the gist.',
        },
        {
          label: 'Sell the lot to a collector',
          flavor: 'You bundle up the blueprints and go looking for a collector.',
          effects: [{ k: 'glimmer', n: 3 }],
          text: 'Somebody in Tinker\'s Rest will pay for anything with a diagram on it.',
        },
      ],
    },
    {
      id: 'verdant-c-rootbound', deck: 'crypt', title: 'The Rootbound Dead',
      text: 'A skeleton sits in a niche, held together entirely by roots. Its jaw creaks: "Is it spring yet?" It holds a lantern that is very much still lit.',
      options: [
        {
          label: 'Tell it yes',
          flavor: 'You lean close to the rootbound skeleton and say what it longs to hear.',
          effects: [{ k: 'power', side: 1, n: 1 }, { k: 'cleanse', n: 1 }],
          text: 'It sighs, and the roots draw it gently into the wall. The lantern goes out, and so does some of the wildmagic in you.',
        },
        {
          label: 'Tell it no, and take the lantern',
          flavor: 'You shake your head at the skeleton and reach for its lantern.',
          test: { sigils: ['A'], diff: 2 },
          effects: [{ k: 'itemDraw', slot: 'trinket' }],
          text: 'It is too slow to stop you. It does sigh, though.',
          fail: [{ k: 'damage', n: 2 }],
          failText: 'The roots are faster than the skeleton.',
        },
        {
          label: 'Search the niche behind it',
          flavor: 'You lean past the skeleton and feel into the dark behind it.',
          test: { sigils: ['K'], diff: 2 },
          effects: [{ k: 'glimmer', n: 4 }, { k: 'xp', n: 1 }],
          text: 'A burial purse, untouched by roots or reeves.',
          fail: [{ k: 'wild', n: 2 }],
          failText: 'The roots exhale a cloud of old spores straight into your face.',
        },
      ],
    },
  ],

  quests: [
    {
      id: 'verdant-main', title: 'The Seed in the Engine', main: true,
      text: 'Under the ruins of Ninefold lies the Great Engine that once powered the old city. The Conclave wants it restarted, the Court wants it buried in green. Find out what it really is, and decide who gets it.',
      steps: [
        [{ text: 'Hear both sides out at the Parley under Cogsbridge', at: 'parley', card: 'verdant-m0' }],
        [{ text: "Find the Engine's plans in the Surveyors' Vault", at: 'vault', card: 'verdant-m1' }],
        [
          { text: 'Get past Ondrel the Moss-Wyrm at its den', at: 'wyrmden', card: 'verdant-m2' },
          {
            text: 'Or defeat Ondrel the Moss-Wyrm', onKill: 'verdant-mosswyrm',
            effects: [{ k: 'xp', n: 3 }, { k: 'glimmer', n: 3 }],
          },
        ],
        [{ text: 'Descend to the Engine Under Ninefold and choose its fate', at: 'engine', card: 'verdant-m3' }],
        [{ text: 'Return to Cogsbridge and tell the tale', at: 'parley', card: 'verdant-m4' }],
      ],
    },
    {
      id: 'verdant-q-golem', title: 'The Golem Who Wanted a Name',
      text: 'Something small and curious is stirring among the dead giants of the Golem Boneyard.',
      steps: [
        [{ text: 'Search the Golem Boneyard', at: 'scrapyard', card: 'verdant-golem-1' }],
        [
          { text: 'Return the little golem to Foundry Saint-Anvil', at: 'forge', card: 'verdant-golem-2a' },
          { text: 'Or bring it to the Heartgrove', at: 'grove', card: 'verdant-golem-2b' },
        ],
      ],
    },
    {
      id: 'verdant-q-moths', title: 'Lanterns in the Bog',
      text: 'The Mill of Many Gears needs lantern-moth dust to keep turning through the winter.',
      steps: [
        [
          { text: 'Gather moth dust at Lanternbog', at: 'bog', card: 'verdant-moths-1' },
          {
            text: 'Or defeat the Lantern-Moth Swarm', onKill: 'verdant-lanternmoth',
            effects: [{ k: 'xp', n: 1 }],
          },
        ],
        [{ text: 'Bring the dust to the Mill of Many Gears', at: 'mill', card: 'verdant-moths-2' }],
      ],
    },
    {
      id: 'verdant-q-hydra', title: 'Seven Necks, No Manners',
      text: 'The Conclave\'s aqueduct pump has grown heads and appetites. The foreman wants it handled before anyone notices.',
      steps: [
        [{ text: 'Speak with Foreman Gristle at Foundry Saint-Anvil', at: 'forge', card: 'verdant-hydra-1' }],
        [
          { text: 'Shut the Clockwork Hydra down at the Weeping Aqueduct', at: 'aqueduct', card: 'verdant-hydra-2' },
          {
            text: 'Or destroy the Clockwork Hydra', onKill: 'verdant-hydra',
            effects: [{ k: 'glimmer', n: 4 }, { k: 'power', side: 0, n: 1 }],
          },
        ],
      ],
    },
    {
      id: 'verdant-q-seeds', title: 'Overdue Seeds',
      text: 'The Drowned Library kept a vault of seeds from before the Sundering. One of them could change who holds the land.',
      steps: [
        [{ text: 'Borrow a seed from the Drowned Library', at: 'library', card: 'verdant-seeds-1' }],
        [{ text: 'Decide its fate at the Heartgrove', at: 'grove', card: 'verdant-seeds-2' }],
      ],
    },
    {
      id: 'verdant-q-toll', title: "The Scrap-Reeves' Toll",
      text: 'Scrap-Reeves have choked the east road with twelve tollbooths on one bridge. Cogsbridge market wants it open.',
      steps: [
        [
          { text: 'Deal with Reeve Madlow at the Twelve-Toll Bridge', at: 'bridge', card: 'verdant-toll-1' },
          {
            text: 'Or teach a Scrap-Reeve a lesson', onKill: 'raider',
            effects: [{ k: 'glimmer', n: 2 }],
          },
        ],
        [{ text: 'Report back to Cogsbridge Commons', at: 'start', card: 'verdant-toll-2' }],
      ],
    },
    {
      id: 'verdant-q-rent', title: 'The Mushroom Who Owes Rent',
      text: 'Lord Pallid of the Sporehall is behind on rent and has a plan involving apples with teeth.',
      steps: [
        [{ text: 'Hear out Lord Pallid at the Sporehall', at: 'sporehall', card: 'verdant-rent-1' }],
        [{ text: 'Gather biting windfalls in the Feral Orchard', at: 'orchard', card: 'verdant-rent-2' }],
        [{ text: 'Pay the rent at the Sporehall', at: 'sporehall', card: 'verdant-rent-3' }],
      ],
    },
    {
      id: 'verdant-q-bells', title: 'The Thirteenth Bell',
      text: 'The Spire strikes thirteen, and it should not. The extra bell belongs in Rootdeep Barrow.',
      steps: [
        [{ text: 'Take the thirteenth bell from the Spire', at: 'clocktower', card: 'verdant-bells-1' }],
        [{ text: 'Return it to Rootdeep Barrow', at: 'barrow', card: 'verdant-bells-2' }],
      ],
    },
    {
      id: 'verdant-q-heron', title: "The Heron's Gavel",
      text: 'Magistrate Wade has lost the stone that makes its rulings lawful. Justice for fish is at a standstill.',
      steps: [
        [{ text: 'Answer the summons at the Heron Court', at: 'marshcourt', card: 'verdant-heron-1' }],
        [
          { text: 'Recover the gavel from Blightfen', at: 'blight', card: 'verdant-heron-2' },
          {
            text: 'Or defeat the gloam that stole it', onKill: 'horror',
            effects: [{ k: 'xp', n: 1 }],
          },
        ],
        [{ text: 'Return the gavel to the Heron Court', at: 'marshcourt', card: 'verdant-heron-3' }],
      ],
    },
    {
      id: 'verdant-q-colossus', title: 'What the Colossus Reaches For',
      text: 'The Fallen Colossus has twitched toward the same spot for a hundred years. Someone should find out why.',
      steps: [
        [{ text: 'Climb the Fallen Colossus', at: 'colossus', card: 'verdant-colossus-1' }],
        [{ text: "Find the Colossus core in Smelter's Grief", at: 'smelter', card: 'verdant-colossus-2' }],
      ],
    },
  ],

  startQuests: ['verdant-main', 'verdant-q-golem', 'verdant-q-toll'],

  powerEvents: [
    {
      side: 0, at: 3, title: 'Golems on the Ironmarch',
      text: 'A column of rune-golems clanks down the Ironmarch, paving as it goes. Anything in the way is now a road.',
      effects: [{ k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'road' }, { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'ninefold' }],
    },
    {
      side: 0, at: 6, title: 'The Surveyors Light Their Lamps',
      text: 'Conclave survey-lamps blaze across the north. The old vaults and the pit of the Engine are mapped for all to see, and guarded.',
      effects: [
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'colossus' },
      ],
    },
    {
      side: 0, at: 9, title: 'Ninefold Breathes Smoke',
      text: 'Chimneys that have been cold for a century begin to smoke. The air tastes of iron and wildmagic, and the Clockwork Hydra has been issued more heads.',
      effects: [
        { k: 'everyone', effects: [{ k: 'wild', n: 1 }] },
        { k: 'spawn', enemy: 'verdant-hydra', where: 'tag', tag: 'ninefold' },
        { k: 'spawn', enemy: 'faction0', where: 'tag', tag: 'bridge' },
      ],
    },
    {
      side: 1, at: 3, title: 'The Thornwall Walks',
      text: 'The great hedge uproots itself and strides north. Thornknights ride in its shadow, and the way to the Heartgrove opens.',
      effects: [{ k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'thornwall' }, ],
    },
    {
      side: 1, at: 6, title: 'Spring Without Permission',
      text: 'Overnight, flowers burst through every road and floorboard. Everyone wakes rested and slightly sprouting.',
      effects: [
        { k: 'everyone', effects: [{ k: 'heal', n: 2 }, { k: 'wild', n: 1 }] },
        { k: 'spawn', enemy: 'beast', where: 'tag', tag: 'orchard' },
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'greenglass' },
      ],
    },
    {
      side: 1, at: 9, title: 'The Wyrm Turns Over',
      text: 'Ondrel rolls over in its sleep, and the whole south-west shrugs with it. The moss creeps all the way to Cogsbridge.',
      effects: [
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'mossgate' },
        { k: 'spawn', enemy: 'faction1', where: 'tag', tag: 'rivetfield' },
      ],
    },
  ],

  trackLength: 12,

  intro:
    'A hundred years ago the Sundering cracked the world like an egg, and wildmagic has been seeping out of the cracks ever since. The great city of Ninefold fell silent. Now two powers want what is left of it. From the north march the mage-engineers of the Iron Conclave, rune-golems clanking ahead of them, determined to rebuild every rivet. From the south-west creeps the Verdant Court, fey and druids who think a ruin is just a forest that has not finished growing. Between them sits Cogsbridge, a market in a fallen bridge, and you: a wanderer with a pack, a few glimmer and no particular loyalty. Under Ninefold, something is waiting. It is warm. It has roots. It has a wyrm asleep on top of it. Choose carefully whose side you are on, or at least choose loudly.',

  endings: [
    {
      side: 0,
      text: 'The Engine Under Ninefold turns, and the old city rises around it, rivet by rivet. Roads run straight again, lamps burn all night and the golems keep marching, because nobody remembered to tell them when to stop. The Court retreats to the deep woods to sulk. Every so often, a single green shoot pushes up between two paving stones, and a Conclave warden files a report about it.',
    },
    {
      side: 1,
      text: 'The forest swallows Ninefold whole. Oaks grow through the foundries, the golems kneel and fill with nests, and the Moss-Wyrm sleeps on, snoring flowers. The Verdant Court holds its spring revels in the old council hall, now a very nice glade. The Conclave survives as a small, bitter guild of clockmakers who insist that, one day, the roots will need repairing.',
    },
    {
      side: 'none',
      text: 'Neither side wins. The golems rust where they stand, the hedges stop at the city walls, and the Engine turns slowly, half-iron and half-root, belonging to nobody. In Cogsbridge, the market goes on: rivets on one table, turnips on the other, and the occasional wanderer telling a story that both sides insist is about them.',
    },
  ],
};
