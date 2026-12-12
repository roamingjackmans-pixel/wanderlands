// Wander Lands shared items (every campaign). Campaign-only items live in each campaign file and are appended.
// Conventions: starting gear is cost 0 and tagged 'starter' (the engine keeps 'starter' items out of the shop deck);
// shop items cost 2–12 glimmer. Weapons: `sigils` grant fight rerolls, `ranged` hits adjacent tiles, `bonusZones`
// count on every die. Apparel: `armor` blocks stars against you per fight, `ward` cancels wildmagic. Familiars: `helps` gives a
// reroll in tests using those sigils. Potions: `use` effects, then discarded. Trinkets: mostly `ward`, some are keys
// that encounter options ask for (req.item): 'skeleton-key', 'dowsing-rod', 'saltglass-charm'.
import type { ItemDef } from '../core/types';

const starter = ['starter'];

export const ITEMS: ItemDef[] = [
  // ---- Starting gear (one wanderer's kit each; never in the shop) ------------------------------------------
  { id: 'cane-blade', name: 'Cane-blade', slot: 'weapon', cost: 0, sigils: ['C'], tags: starter, text: 'A gentleman\'s walking stick hiding a gentleman\'s knife. Mostly used for pointing at things.' },
  { id: 'patched-coat', name: 'Patched Coat', slot: 'apparel', cost: 0, armor: 1, tags: starter, text: 'Forty patches, three of them original. Stops the occasional claw.' },
  { id: 'crooked-wand', name: 'Crooked Wand', slot: 'weapon', cost: 0, sigils: ['S'], ranged: true, tags: starter, text: 'It was straight before the Sundering. Now it bends toward whatever it wants to hit.' },
  { id: 'weak-tonic', name: 'Weak Tonic', slot: 'potion', cost: 0, use: [{ k: 'heal', n: 2 }], tags: starter, text: 'Mostly river water. The rest is optimism. Heal 2.' },
  { id: 'iron-ladle', name: 'Iron Ladle', slot: 'weapon', cost: 0, sigils: ['M', 'G'], tags: starter, text: 'Serves soup. Serves justice. Does not wash well between the two.' },
  { id: 'kettle-helm', name: 'Kettle Helm', slot: 'apparel', cost: 0, armor: 1, tags: starter, text: 'A dented kettle worn spout-forward. Whistles when you charge.' },
  { id: 'sling', name: 'Rag Sling', slot: 'weapon', cost: 0, sigils: ['A'], ranged: true, tags: starter, text: 'A strip of old banner and a pocket of pebbles. Surprisingly rude at range.' },
  { id: 'lucky-button', name: 'Lucky Button', slot: 'trinket', cost: 0, ward: 1, tags: starter, text: 'Off the coat of a wizard who survived the Sundering. Some of his luck stayed in the thread.' },
  { id: 'bone-spear', name: 'Bone Spear', slot: 'weapon', cost: 0, sigils: ['A'], bonusZones: ['legs'], tags: starter, text: 'Carved from something long, sharp and no longer arguing. Good for tripping things.' },
  { id: 'mire-toad', name: 'Mire Toad', slot: 'familiar', cost: 0, helps: ['A', 'K'], tags: starter, text: 'Fat, warty, and croaks right before trouble. Usually right before.' },
  { id: 'spore-lantern', name: 'Spore Lantern', slot: 'trinket', cost: 0, ward: 1, tags: starter, text: 'Glowing mould in a jar. It eats stray wildmagic and burps blue light.' },
  { id: 'digging-trowel', name: 'Grave Trowel', slot: 'weapon', cost: 0, sigils: ['I', 'G'], tags: starter, text: 'For planting, unplanting, and persuading the unplanted to lie back down.' },
  { id: 'piston-fist', name: 'Piston Fist', slot: 'weapon', cost: 0, sigils: ['M'], bonusZones: ['arms'], tags: starter, text: 'A bolt-on fist that punches with a hiss of steam. Disarms by removing the arm.' },
  { id: 'riveted-plate', name: 'Riveted Plating', slot: 'apparel', cost: 0, armor: 1, tags: starter, text: 'Spare boiler sheets riveted on wherever they fit. Clanks with dignity.' },
  { id: 'grave-veil', name: 'Grave Veil', slot: 'apparel', cost: 0, ward: 1, tags: starter, text: 'The shroud you were buried in. Wildmagic slides off it like rain off a coffin lid.' },
  { id: 'echo-raven', name: 'Echo Raven', slot: 'familiar', cost: 0, helps: ['I', 'S'], tags: starter, text: 'A raven that died the same night you did. It repeats the last clever thing anyone said.' },

  // ---- Weapons ------------------------------------------------------------------------------------------
  { id: 'chain-flail', name: 'Chain Flail', slot: 'weapon', cost: 5, sigils: ['M', 'G'], bonusZones: ['arms'], text: 'A wagon chain with a padlock on the end. The key was lost years ago, on purpose.' },
  { id: 'stinger-whip', name: 'Stinger Whip', slot: 'weapon', cost: 4, sigils: ['A', 'C'], text: 'Braided from wasp-hound tails. Cracks loud enough to end most arguments.' },
  { id: 'glass-saber', name: 'Glass-edged Saber', slot: 'weapon', cost: 6, sigils: ['M', 'A'], text: 'The edge is fused Sundering glass. Never dulls; sometimes sings.' },
  { id: 'warpick', name: 'Ruin-breaker Pick', slot: 'weapon', cost: 7, sigils: ['G', 'M'], bonusZones: ['body'], text: 'Built to crack enchanted masonry. Cracks other things just as happily.' },
  { id: 'hex-crossbow', name: 'Hex Crossbow', slot: 'weapon', cost: 7, sigils: ['A', 'I'], ranged: true, text: 'Every bolt has a tiny curse scratched on it. Most say "ow".' },
  { id: 'thunder-blunderbuss', name: 'Thunder Blunderbuss', slot: 'weapon', cost: 8, sigils: ['A', 'K'], ranged: true, bonusZones: ['legs'], text: 'Loaded with bottled lightning and old nails. Aim is a suggestion.' },
  { id: 'runeblade', name: 'Runeblade', slot: 'weapon', cost: 10, sigils: ['S', 'M'], bonusZones: ['head'], text: 'A pre-Sundering sword that still remembers its oath. It will tell you about it at length.' },
  { id: 'witchfire-staff', name: 'Witchfire Staff', slot: 'weapon', cost: 12, sigils: ['S', 'I'], ranged: true, bonusZones: ['head'], text: 'Green fire that burns only what you are angry at. Try not to be angry at your boots.' },

  // ---- Apparel ------------------------------------------------------------------------------------------
  { id: 'boiled-leather', name: 'Boiled Leather', slot: 'apparel', cost: 4, armor: 1, text: 'Smells like soup. Stops teeth.' },
  { id: 'salt-cloak', name: 'Salt-lined Cloak', slot: 'apparel', cost: 4, ward: 1, text: 'Rock salt sewn into the hem. Wildmagic hates salt almost as much as slugs do.' },
  { id: 'patchwork-robe', name: 'Patchwork Robe of Wards', slot: 'apparel', cost: 7, ward: 2, text: 'Every square was cut from a different dead wizard\'s robe. They do not get along, which is the point.' },
  { id: 'leaden-apron', name: 'Leaden Apron', slot: 'apparel', cost: 8, armor: 1, ward: 1, text: 'A brewer\'s apron lined with lead. Heavy, ugly and wonderfully unbothered.' },
  { id: 'scavenged-plate', name: 'Scavenged Plate', slot: 'apparel', cost: 9, armor: 2, text: 'Six knights\' worth of armour, none of it matching. All of it works.' },
  { id: 'mirrorscale-coat', name: 'Mirrorscale Coat', slot: 'apparel', cost: 12, armor: 2, ward: 1, text: 'Scales of a basilisk that saw itself. Turns blows and bad magic alike.' },

  // ---- Familiars ----------------------------------------------------------------------------------------
  { id: 'gossip-rat', name: 'Gossip Rat', slot: 'familiar', cost: 4, helps: ['C', 'K'], text: 'Hears everything, tells you most of it, sells the rest.' },
  { id: 'ember-newt', name: 'Ember Newt', slot: 'familiar', cost: 5, helps: ['S', 'G'], text: 'Lives in your pocket, keeps your hands warm, sets your pocket on fire twice a week.' },
  { id: 'clockwork-owl', name: 'Clockwork Owl', slot: 'familiar', cost: 6, helps: ['I', 'K'], text: 'Ticks when it thinks. Hoots when it is right. Ticks a lot.' },
  { id: 'pocket-wyrm', name: 'Pocket Wyrm', slot: 'familiar', cost: 7, helps: ['M', 'S'], text: 'A dragon the size of a sausage, with the ego of a full-sized one.' },
  { id: 'shadow-hare', name: 'Shadow Hare', slot: 'familiar', cost: 6, helps: ['A', 'C'], text: 'A rabbit made of dusk. Shows you the quick way out, and the charming way back in.' },

  // ---- Potions ------------------------------------------------------------------------------------------
  { id: 'dragonsweat', name: 'Dragonsweat', slot: 'potion', cost: 2, use: [{ k: 'heal', n: 4 }, { k: 'wild', n: 1 }], text: 'Cheap, strong, faintly glowing. Heal 4, gain 1 wildmagic. Do not ask whose sweat.' },
  { id: 'mending-tincture', name: 'Tincture of Mending', slot: 'potion', cost: 3, use: [{ k: 'heal', n: 4 }], text: 'Stitches flesh from the inside. Itches like nobody\'s business. Heal 4.' },
  { id: 'saltwater-purge', name: 'Saltwater Purge', slot: 'potion', cost: 3, use: [{ k: 'cleanse', n: 3 }], text: 'You will not enjoy the next ten minutes. Neither will the wildmagic. Cleanse 3.' },
  { id: 'smoke-jar', name: 'Smoke in a Jar', slot: 'potion', cost: 4, use: [{ k: 'heal', n: 2 }, { k: 'cleanse', n: 2 }], text: 'Uncork and breathe deep. Tastes like a campfire apologising. Heal 2, cleanse 2.' },
  { id: 'wanderers-brew', name: 'Wanderer\'s Brew', slot: 'potion', cost: 4, use: [{ k: 'heal', n: 2 }, { k: 'xp', n: 1 }], text: 'Road dust, strong tea and a memory of home. Heal 2, gain 1 xp.' },
  { id: 'liquid-memory', name: 'Liquid Memory', slot: 'potion', cost: 5, use: [{ k: 'xp', n: 3 }], text: 'Someone else\'s lessons, bottled. You will dream of their mother. Gain 3 xp.' },
  { id: 'greater-draught', name: 'Greater Draught', slot: 'potion', cost: 6, use: [{ k: 'heal', n: 8 }], text: 'Thick as gravy and twice as reassuring. Heal 8.' },
  { id: 'clarity-elixir', name: 'Elixir of Clarity', slot: 'potion', cost: 6, use: [{ k: 'cleanse', n: 6 }], text: 'One sip and the wildmagic in your blood packs its bags. Cleanse 6.' },
  { id: 'hasteroot-tea', name: 'Hasteroot Tea', slot: 'potion', cost: 3, use: [{ k: 'movement', n: 2 }], text: 'Brewed from a root that grows sideways to get away from things. +2 movement right now, to spend this turn.' },
  { id: 'quicksilver-draught', name: 'Quicksilver Draught', slot: 'potion', cost: 5, use: [{ k: 'stride', n: 3 }], text: 'Your feet go somewhere first and you follow. For the rest of this turn each move action gives 3 movement.' },
  { id: 'bottled-epiphany', name: 'Bottled Epiphany', slot: 'potion', cost: 11, use: [{ k: 'sigil' }], tags: ['rare'], text: 'A genius\'s best idea, distilled. Gain a sigil you lack.' },

  // ---- Trinkets -----------------------------------------------------------------------------------------
  { id: 'saltglass-charm', name: 'Saltglass Charm', slot: 'trinket', cost: 3, ward: 1, text: 'A bead of salt fused to Sundering glass. Hums at ruins and soaks up stray magic.' },
  { id: 'skeleton-key', name: 'Skeleton Key', slot: 'trinket', cost: 4, text: 'An actual skeleton\'s finger, filed to fit most locks. Opens crypt doors without asking.' },
  { id: 'dowsing-rod', name: 'Dowsing Rod', slot: 'trinket', cost: 4, text: 'A forked twig that twitches toward hidden things: water, treasure, trouble. Mostly trouble.' },
  { id: 'hollow-idol', name: 'Hollow Idol', slot: 'trinket', cost: 7, ward: 2, text: 'A little clay god with an empty belly. It swallows wildmagic and asks for nothing. Yet.' },
  { id: 'league-laces', name: 'Seven-League Laces', slot: 'trinket', cost: 12, stride: 3, tags: ['rare'], text: 'Bootlaces cut from a giant\'s shoe. Tie them on and the road folds up politely. Each move action gives 3 movement, always.' },
  { id: 'cracked-crown', name: 'Cracked Crown', slot: 'trinket', cost: 9, ward: 1, tags: ['rare'], text: 'Worn by a king of somewhere that is now a crater. Commoners still bow by reflex.' },
];
