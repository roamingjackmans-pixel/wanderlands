// Wander Lands traits: quirks a wanderer carries. Shared by every campaign. Encounter options can require a trait
// (req.trait) and effects can grant one ({k:'trait', id}). Ids are stable: campaign writers may reference them.
// Each trait also has one always-on rule (TraitRule in src/core/types.ts, applied by the engine).
import type { TraitDef } from '../core/types';

export const TRAITS: TraitDef[] = [
  { id: 'bottle-born', name: 'Bottle-born', text: 'You were brewed, not born. Potions recognise you as family and alchemists find you fascinating.', rule: { k: 'potionHeal', n: 2 } },
  { id: 'scorched', name: 'Scorched', text: 'You survived a burning. Fire zealots respect the scars; everyone else stares at them.', rule: { k: 'armor', n: 1 } },
  { id: 'glimmer-nose', name: 'Glimmer-nose', text: 'You can smell money through two feet of rubble. Merchants hate haggling with you.', rule: { k: 'exploreGlimmer', n: 1 } },
  { id: 'old-blood', name: 'Old Blood', text: 'Your family was important before the Sundering. Some doors still open for the name.', rule: { k: 'deckReroll', deck: 'town' } },
  { id: 'wild-touched', name: 'Wild-touched', text: 'Wildmagic got into you young and never left. It hums when ruins are near.', rule: { k: 'ward', n: 1 } },
  { id: 'unkillable', name: 'Stubbornly Alive', text: 'Death has tried three times. You keep forgetting to cooperate.', rule: { k: 'maxHp', n: 3 } },
  { id: 'beast-friend', name: 'Beast-friend', text: 'Mutated animals sniff you, sneeze, and decide you are probably not food.', rule: { k: 'ignoredBy', enemy: 'beast' } },
  { id: 'silver-tongue', name: 'Silver Tongue', text: 'You could sell a lantern to a fire-sprite and get a tip on top.', rule: { k: 'shopDiscount', n: 1 } },
  { id: 'grave-wise', name: 'Grave-wise', text: 'You know crypt etiquette: knock first, never take the second skull, and always leave by the door you came in.', rule: { k: 'deckReroll', deck: 'crypt' } },
  { id: 'tinker', name: 'Tinker', text: 'Every ruin is a parts bin. You can fix most things with wire, spit and a firm word.', rule: { k: 'sellFull' } },
  { id: 'oathbound', name: 'Oathbound', text: 'You swore something to someone once. Factions trust you a little more, and watch you a little harder.', rule: { k: 'questReroll' } },
  { id: 'lucky-scar', name: 'Lucky Scar', text: 'A shard of the Sundering is lodged in your palm. Dice seem to roll your way more than they should.', rule: { k: 'fightReroll', n: 1 } },
];
