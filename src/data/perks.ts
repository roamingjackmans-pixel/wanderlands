// Wander Lands perks: two per sigil (14). Gained on level-up when a wanderer holds every sigil, or from {k:'perk'}.
// effect: an Effect[] applied when used (once per game, the engine decides spend rules), or 'reroll' (one extra reroll
// in a test/fight using that sigil) or 'ignoreWound' (cancel one star against you in a fight).
import type { PerkDef } from '../core/types';

export const PERKS: PerkDef[] = [
  { id: 'perk-m-brawler', name: 'Tavern Brawler', sigil: 'M', text: 'You have been hit by chairs. A claw is just a sharper chair. Ignore one star against you in a fight.', effect: 'ignoreWound' },
  { id: 'perk-m-heave', name: 'Mighty Heave', sigil: 'M', text: 'Put your back into it. Reroll one Might roll.', effect: 'reroll' },
  { id: 'perk-a-sidestep', name: 'Sidestep', sigil: 'A', text: 'It was right there. Then you were not. Ignore one star against you in a fight.', effect: 'ignoreWound' },
  { id: 'perk-a-quickhands', name: 'Quick Hands', sigil: 'A', text: 'Faster than the eye, slower than gossip. Reroll one Agility roll.', effect: 'reroll' },
  { id: 'perk-g-thickskin', name: 'Thick Skin', sigil: 'G', text: 'Shake it off. Heal 3 and cleanse 1.', effect: [{ k: 'heal', n: 3 }, { k: 'cleanse', n: 1 }] },
  { id: 'perk-g-grit-teeth', name: 'Grit Your Teeth', sigil: 'G', text: 'Not today. Reroll one Grit roll.', effect: 'reroll' },
  { id: 'perk-i-studied', name: 'Studied the Ruins', sigil: 'I', text: 'You read the old inscriptions. They read you back. Gain 2 xp.', effect: [{ k: 'xp', n: 2 }] },
  { id: 'perk-i-second-look', name: 'Second Look', sigil: 'I', text: 'Wait, wait, look again. Reroll one Insight roll.', effect: 'reroll' },
  { id: 'perk-c-friend-everywhere', name: 'Friends Everywhere', sigil: 'C', text: 'Someone owes you a favour, and they just paid it. Gain 3 glimmer.', effect: [{ k: 'glimmer', n: 3 }] },
  { id: 'perk-c-winning-smile', name: 'Winning Smile', sigil: 'C', text: 'That smile has ended wars. Reroll one Charm roll.', effect: 'reroll' },
  { id: 'perk-k-found-it', name: 'Found It!', sigil: 'K', text: 'Something shiny in the rubble. Draw an item.', effect: [{ k: 'itemDraw' }] },
  { id: 'perk-k-blind-luck', name: 'Blind Luck', sigil: 'K', text: 'You tripped. The arrow missed. Reroll one Knack roll.', effect: 'reroll' },
  { id: 'perk-s-drink-the-wild', name: 'Drink the Wild', sigil: 'S', text: 'Pull the wildmagic out of your blood and spit it into the dirt. Cleanse 3.', effect: [{ k: 'cleanse', n: 3 }] },
  { id: 'perk-s-sparkfinger', name: 'Sparkfinger', sigil: 'S', text: 'Your fingertips crackle. Reroll one Spark roll.', effect: 'reroll' },
];
