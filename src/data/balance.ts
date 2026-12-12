// Every tuned number the rules use. Change numbers here, never in src/core.
import type { DieFace, GameMode, Terrain } from '../core/types';

/**
 * The rune die: six faces. Three faces are skill-test successes (`hit`), two faces wound you in a fight.
 * Fight hits come from zones instead: a face hits when any of its zones is one of the enemy's weak zones.
 */
export const DIE_FACES: DieFace[] = [
  { zones: ['crown'], hit: true, wound: false },
  { zones: ['heart'], hit: true, wound: false },
  { zones: ['hands', 'feet'], hit: true, wound: false },
  { zones: ['feet'], hit: false, wound: true },
  { zones: ['hands'], hit: false, wound: false },
  { zones: ['crown', 'heart'], hit: false, wound: true },
];

export const DICE = 3;
export const MAX_HP = 16;
export const ACTIONS_PER_TURN = 2;
/** Spaces a wanderer may move with one move action (along the space graph, src/core/spaces.ts). */
export const MOVE_SPACES = 3;
/** Terrain whose spaces cost HEAVY_TERRAIN_COST to enter from another tile. */
export const HEAVY_TERRAIN: Terrain[] = ['mountain', 'marsh'];
export const HEAVY_TERRAIN_COST = 2;
/** Terrain that gives wildmagic when entered (unless warded). */
export const BLIGHT_TERRAIN: Terrain[] = ['blighted'];
export const BLIGHT_WILD = 1;
export const CAMP_HEAL = 3;
export const CAMPS_PER_TURN = 2;
export const ENCOUNTERS_PER_TURN = 1;
export const START_GLIMMER = 4;
export const START_AGENDAS = 1;
export const XP_PER_LEVEL = (sigilsHeld: number): number => 3 + sigilsHeld;
export const MAX_SIGILS = 7;
export const LEVEL_UP_CHOICES = 2;
export const SIGIL_BAG_COPIES = 2;
export const SHOP_SIZE = 4;
export const SHOP_INTERACTIONS = 3;
/** Selling returns cost minus this (never below 0). */
export const SELL_LOSS = 1;
export const INVENTORY = 3;
export const AGENDA_HAND = 5;
/** Agenda cards drawn when you complete a quest / pick a level-up sigil. */
export const QUEST_AGENDA_DRAW = 1;
export const LEVEL_UP_AGENDA_DRAW = 0;

/** Enemy level 'X' = X_BASE + floor(power / X_STEP), capped at X_MAX. */
export const X_BASE = 1;
export const X_STEP = 3;
export const X_MAX = 4;
/** Fight: hits needed = level (+1 if armored), but never more than the dice rolled, so every enemy is beatable. */
export const ARMORED_EXTRA = 1;
/** Fight: each un-armored wound deals this × enemy level damage. */
export const WOUND_DAMAGE_PER_LEVEL = 1;
/** Enemy attack (activation or blitz ambush): dice = level × this + ENEMY_ATTACK_EXTRA_DICE; each wound = 1 damage. */
export const ENEMY_ATTACK_DICE_PER_LEVEL = 1;
/** ...plus this many dice on every enemy attack. */
export const ENEMY_ATTACK_EXTRA_DICE = 1;
/** Spaces an activated enemy moves toward its target (it stops on reaching a wanderer; blitz enemies attack then). */
export const ENEMY_STEPS = 3;

/** After a defeat, if wildmagic alone would still fill the bar, it drops to maxHp − this (keeps the game friendly). */
export const DEFEAT_WILD_GAP = 4;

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
export const SOLO_GOAL = 12;
export const RIVAL_GOALS = [11, 10, 9, 8]; // by player count 1..4
export const TEAM_GOAL_BASE = 7;
export const TEAM_GOAL_PER_PLAYER = 5;
export function goalForMode(mode: GameMode, players: number): number {
  if (mode === 'team') return TEAM_GOAL_BASE + TEAM_GOAL_PER_PLAYER * players;
  if (mode === 'solo') return SOLO_GOAL;
  return RIVAL_GOALS[Math.max(0, Math.min(RIVAL_GOALS.length - 1, players - 1))]!;
}

/** Default faction track length if a campaign leaves it unset. */
export const TRACK = 12;
export const LOG_KEEP = 200;
/** Glimmer gained instead of a perk when the perk deck is empty. */
export const NO_PERK_GLIMMER = 2;

/** Bot tuning (simulations only). */
export const BOT_CAMP_AT = 0.55; // camp when damage+wild reaches this share of max HP
export const BOT_FIGHT_MAX_LEVEL = 2;
