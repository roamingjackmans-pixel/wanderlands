// Every tuned number the rules use. Change numbers here, never in src/core.
import type { DieFace, GameMode } from '../core/types';

/**
 * The rune die (owner's design, D16): 2 blank faces, 3 one-star faces striking different parts, 1 two-star face
 * striking every part but the head. Each part is struck by 2 faces.
 * Skill test: every star is a success. Fight: a die deals its stars to the enemy if a part it strikes is one the enemy
 * can take (one star even if it strikes two such parts); and every star showing, hit or miss, hurts you for the
 * enemy's level, less one star per point of armor. Blanks do nothing to anyone.
 */
export const DIE_FACES: DieFace[] = [
  { zones: [], stars: 0 },
  { zones: [], stars: 0 },
  { zones: ['head', 'arms'], stars: 1 },
  { zones: ['head', 'legs'], stars: 1 },
  { zones: ['body'], stars: 1 },
  { zones: ['body', 'arms', 'legs'], stars: 2 },
];

export const DICE = 3;
/**
 * Stars a skill test needs on top of the card's difficulty. With 0/1/2-star faces 3 dice show 2.5 stars on average,
 * so a printed difficulty 1/2/3 needs 2/3/4 stars (passes about 80% / 49% / 20% before rerolls).
 */
export const TEST_EXTRA_STARS = 1;
export const starsForTest = (diff: number): number => diff + TEST_EXTRA_STARS;
export const MAX_HP = 16;
export const ACTIONS_PER_TURN = 2;
/**
 * Movement one move action gives (along the space graph, src/core/spaces.ts). It need not be spent at once: what is
 * left can be used after other actions the same turn. Stride potions and the rarest trinkets raise it to 3.
 */
export const MOVE_SPACES = 2;
/** Entering a space with slow ground (red border; spaceFeatures in src/core/spaces.ts) costs this much movement. */
export const SLOW_GROUND_COST = 2;
/** Entering a space with wild ground (green border) gives this much Wildmagic (ward and traits reduce it). */
export const WILD_GROUND = 1;
export const CAMP_HEAL = 3;
export const CAMPS_PER_TURN = 2;
export const ENCOUNTERS_PER_TURN = 1;
export const START_GLIMMER = 4;
export const START_AGENDAS = 1;
/** XP for the next sigil: one per sigil held, plus one (S alone: 2; MAGI: 5). */
export const XP_PER_LEVEL = (sigilsHeld: number): number => sigilsHeld + 1;
export const MAX_SIGILS = 7;
export const LEVEL_UP_CHOICES = 2;
export const SIGIL_BAG_COPIES = 2;
export const SHOP_SIZE = 4;
export const SHOP_INTERACTIONS = 3;
/** Selling returns cost minus this (never below 0). */
export const SELL_LOSS = 1;
/** Encounter levels: 1 by the start, ENCOUNTER_LEVELS on the far border (by hex distance from the start tile). */
export const ENCOUNTER_LEVELS = 4;
/** A levelled encounter's glimmer rewards are multiplied by its level (a level 4 card's +1 glimmer gives 4). */
export const levelGlimmer = (n: number, level: number): number => (n > 0 ? n * level : n);
/** Tests are harder, and damage, Wildmagic and XP a little bigger, from level 3: +1 at levels 3 and 4. */
export const levelBump = (level: number): number => Math.floor((level - 1) / 2);
/** Starting gear (cost 0, never in the shop) still sells for this much. */
export const STARTER_SELL = 2;
export const INVENTORY = 3;
export const AGENDA_HAND = 5;
/** Agenda cards drawn when you complete a quest / pick a level-up sigil. */
export const QUEST_AGENDA_DRAW = 1;
export const LEVEL_UP_AGENDA_DRAW = 0;

/** Enemy level 'X' = X_BASE + floor(power / X_STEP), capped at X_MAX. */
export const X_BASE = 2;
export const X_STEP = 3;
export const X_MAX = 3;
/** No enemy is ever above this level (owner's rule). */
export const ENEMY_MAX_LEVEL = 3;
/** Fight: stars needed = level (+1 if armored), but never more than the dice can deal it, so every enemy is beatable. */
export const ARMORED_EXTRA = 1;
/** Fight: each star showing (less armor) deals this × enemy level damage to you. Enemy attacks are fights too. */
export const WOUND_DAMAGE_PER_LEVEL = 1;
/** A 'wild' enemy's hit that hurts you also gives this much Wildmagic, once per attack (ward reduces it). */
export const WILD_ENEMY_HIT = 1;
/**
 * Spaces an activated enemy moves toward its target (it stops on reaching a wanderer; blitz enemies attack then).
 * A whole facedown tile counts as one space. Swift enemies move SWIFT_STEPS instead.
 */
export const ENEMY_STEPS = 1;
export const SWIFT_STEPS = 2;


/**
 * When a faction agenda is drawn as the end-of-round omen, that faction gains this much power. This keeps the
 * factions marching so every game ends near the target length even if few encounters move the track.
 */
export const OMEN_FACTION_POWER = 1;
/** ...but only on rounds divisible by this (1 = every faction omen). */
export const OMEN_POWER_EVERY = 1;
/** When the agenda deck runs out: the faction with less power (both if tied) gains this. */
export const RESHUFFLE_POWER = 1;

/** Influence needed to win. */
export const SOLO_GOAL = 13;
export const RIVAL_GOALS = [11, 10, 9, 8]; // by player count 1..4
export const TEAM_GOAL_BASE = 7;
export const TEAM_GOAL_PER_PLAYER = 6;
export function goalForMode(mode: GameMode, players: number): number {
  if (mode === 'team') return TEAM_GOAL_BASE + TEAM_GOAL_PER_PLAYER * players;
  if (mode === 'solo') return SOLO_GOAL;
  return RIVAL_GOALS[Math.max(0, Math.min(RIVAL_GOALS.length - 1, players - 1))]!;
}

/** Default faction track length if a campaign leaves it unset. */
export const TRACK = 12;
export const LOG_KEEP = 200;
/** Picking a sigil you already hold: choose one of this many perks. */
export const PERK_CHOICES = 3;
/** Glimmer gained instead of a perk when the perk deck is empty. */
export const NO_PERK_GLIMMER = 2;

/** Bot tuning (simulations only). */
export const BOT_CAMP_AT = 0.55; // camp when damage+wild reaches this share of max HP
export const BOT_FIGHT_MAX_LEVEL = 2;
/** Bot route choice: how much it prefers ending a move on a space touching a hidden tile (in movement points). */
export const BOT_RIM_BONUS = 0.4;
