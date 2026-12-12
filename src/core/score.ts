// Influence: points from a player's secret agenda hand, and the goals that win the game.
import type { AgendaDef, GameState } from './types';
import { getContent } from './engine';
import { goalForMode } from '../data/balance';

/** Points one agenda card is worth to this player right now. */
export function agendaPoints(g: GameState, seat: number, a: AgendaDef): number {
  const p = g.players[seat];
  if (!p) return 0;
  const r = a.rule;
  switch (r.k) {
    case 'flat':
      return a.points;
    case 'faction': {
      const lead = g.power[r.side] - g.power[r.side === 0 ? 1 : 0];
      return lead < 0 ? 0 : a.points + lead;
    }
    case 'mapRevealed': {
      const up = g.tiles.filter((t) => t.faceUp).length;
      return g.tiles.length && (up * 100) / g.tiles.length >= r.pct ? a.points : 0;
    }
    case 'allSigils':
      return p.sigils.length >= 7 ? a.points : 0;
    case 'sigils':
      return p.sigils.length >= r.n ? a.points : 0;
    case 'glimmer':
      return p.glimmer >= r.n ? a.points : 0;
    case 'quests':
      return p.questsDone >= r.n ? a.points : 0;
    case 'kills':
      return p.kills >= r.n ? a.points : 0;
    case 'items': {
      const eq = Object.values(p.equipped).filter((x) => x !== null).length;
      return eq + p.inventory.length >= r.n ? a.points : 0;
    }
  }
}

/** Current influence of one player (sum over their agenda hand). */
export function influence(g: GameState, seat: number): number {
  const p = g.players[seat];
  if (!p) return 0;
  const agendas = getContent(g.campaign).agendas;
  let sum = 0;
  for (const id of p.agendas) {
    const a = agendas[id];
    if (a) sum += agendaPoints(g, seat, a);
  }
  return sum;
}

/** Pooled influence of the whole table (team mode). */
export function teamInfluence(g: GameState): number {
  return g.players.reduce((s, p) => s + influence(g, p.seat), 0);
}

/** rivals/solo: the per-player goal; team: the pooled goal. */
export function goalFor(g: GameState): number {
  return goalForMode(g.mode, g.players.length);
}
