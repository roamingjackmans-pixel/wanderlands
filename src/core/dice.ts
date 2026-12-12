// Rune dice rules shared by the engine and the roll panel: stars are damage, both ways.
import type { DieFace, Zone } from './types';

/** Stars a die deals an enemy: all of its stars if a part it strikes (or a weapon's extra part) is one the enemy can take. */
export function starsDealt(face: DieFace | undefined, weak: readonly Zone[], bonus: readonly Zone[] = []): number {
  if (!face?.stars) return 0;
  return face.zones.some((z) => weak.includes(z)) || bonus.some((z) => weak.includes(z)) ? face.stars : 0;
}

/** The most stars one die can deal this enemy (caps the hits needed so every enemy can be beaten). */
export function maxDealt(faces: readonly DieFace[], weak: readonly Zone[], bonus: readonly Zone[] = []): number {
  return faces.reduce((m, f) => Math.max(m, starsDealt(f, weak, bonus)), 0);
}

/** Every star showing: a skill test's successes, and the hits the enemy lands on you in a fight. */
export function totalStars(faces: readonly DieFace[], dice: readonly number[]): number {
  return dice.reduce((n, f) => n + (faces[f]?.stars ?? 0), 0);
}

/** Stars the dice deal the enemy in a fight. */
export function dealtTotal(faces: readonly DieFace[], dice: readonly number[], weak: readonly Zone[], bonus: readonly Zone[] = []): number {
  return dice.reduce((n, f) => n + starsDealt(faces[f], weak, bonus), 0);
}

/** Hits needed to defeat an enemy: level (+armored extra), never more than the dice can deal it. */
export function hitsToKill(faces: readonly DieFace[], dice: number, weak: readonly Zone[], level: number, armoredExtra: number): number {
  return Math.max(1, Math.min(dice * maxDealt(faces, weak), level + armoredExtra));
}
