// Seeded random numbers (mulberry32). Rules and content never use Math.random(): the state's rngState advances
// instead, so a saved game resumes exactly and every seat in an online game sees the same results.
import type { GameState } from './types';

export function next(s: number): [value: number, state: number] {
  let t = (s + 0x6d2b79f5) | 0;
  const ns = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, ns];
}

/** A float in [0, 1) from the game's stream (advances g.rngState). */
export function rand(g: GameState): number {
  const [v, s] = next(g.rngState);
  g.rngState = s;
  return v;
}

export function randInt(g: GameState, n: number): number {
  return Math.floor(rand(g) * n);
}

export function shuffle<T>(g: GameState, list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(g, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
