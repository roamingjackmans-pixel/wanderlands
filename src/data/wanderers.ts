// Wander Lands: the 8 premade wanderers (exactly 8). Every sigil appears as a starting sigil at least once; trait ids
// come from traits.ts; gear ids are 'starter' items in items.ts. look.hat / look.body use the avatar vocabulary
// (hat: none|wizard|hood|horned|crown|plague|mask|flowers; body: robe|leather|plate|rags|cloak) so the 3D piece can
// reuse avatar parts; species is free text for the card.
import type { WandererDef } from '../core/types';

export const WANDERERS: WandererDef[] = [
  {
    id: 'pell', name: 'Pell Marrowby', species: 'Human', sigil: 'C', trait: 'silver-tongue', gear: ['cane-blade', 'patched-coat'],
    text: 'A travelling auctioneer who sold the same bridge to three warlords. Talks fast, walks faster.',
    look: { color: 0xc8a165, hat: 'none', body: 'cloak' },
  },
  {
    id: 'sirelle', name: 'Sirelle Ashvane', species: 'Elf', sigil: 'S', trait: 'wild-touched', gear: ['crooked-wand', 'weak-tonic'],
    text: 'An elven hedge-witch whose hair turned silver the night the sky broke. She hears the wildmagic hum and hums back.',
    look: { color: 0x8fb8e8, hat: 'wizard', body: 'robe' },
  },
  {
    id: 'grukka', name: 'Grukka Two-Kettles', species: 'Orc', sigil: 'G', trait: 'unkillable', gear: ['iron-ladle', 'kettle-helm'],
    text: 'Former army cook, current army of one. Wears one kettle, carries the other for soup.',
    look: { color: 0x6f9a4a, hat: 'horned', body: 'plate' },
  },
  {
    id: 'nib', name: 'Nib Quickfingers', species: 'Goblin', sigil: 'K', trait: 'glimmer-nose', gear: ['sling', 'lucky-button'],
    text: 'A goblin scrapper with a nose for glimmer and no notion of ownership. Somehow always lands on her feet.',
    look: { color: 0x9cc23a, hat: 'hood', body: 'rags' },
  },
  {
    id: 'ossk', name: 'Ossk Mirewalker', species: 'Lizardfolk', sigil: 'A', trait: 'beast-friend', gear: ['bone-spear', 'mire-toad'],
    text: 'A marsh hunter who tracks mutated beasts for the fun of it and talks to his toad for the company.',
    look: { color: 0x3f8f7a, hat: 'none', body: 'leather' },
  },
  {
    id: 'fennick', name: 'Fennick Puffcap', species: 'Mushroom-folk', sigil: 'I', trait: 'grave-wise', gear: ['digging-trowel', 'spore-lantern'],
    text: 'A gentle fungus scholar who grew up in a crypt and finds the dead very good listeners.',
    look: { color: 0xb5523b, hat: 'flowers', body: 'robe' },
  },
  {
    id: 'hinge', name: 'Hinge', species: 'Golem', sigil: 'M', trait: 'tinker', gear: ['piston-fist', 'riveted-plate'],
    text: 'A boiler-golem built to guard a wizard\'s tower. The tower fell; Hinge kept the job and lost the wizard.',
    look: { color: 0x8a8f99, hat: 'mask', body: 'plate' },
  },
  {
    id: 'vesper', name: 'Lady Vesper Gloam', species: 'Ghost', sigil: 'S', trait: 'old-blood', gear: ['grave-veil', 'echo-raven'],
    text: 'A noblewoman who died during the Sundering and refuses to accept it as a valid excuse for missing anything.',
    look: { color: 0xc9d6ff, hat: 'crown', body: 'cloak' },
  },
];
