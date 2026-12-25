// A greedy bot (simulations, tests, empty chairs). Deterministic: no randomness of its own.
// It always returns an action; when nothing sensible is legal it ends the turn, so games never stall.
import type { Action, Effect, EncounterOption, FactionSide, GameState, Hex, Pending, PlayerState, Pos } from './types';
import { availableActions, buyPrice, canDeclareVictory, choosableOptions, enemyLevel, getContent, iconHere, rerollsLeft, rollScore, spaceFeature, spaceGraph } from './engine';
import { agendaPoints } from './score';
import { distance, key, same } from './hex';
import { iconAt, posKey, samePos, spaceCount } from './spaces';
import * as B from '../data/balance';
import type { Content } from '../data';

/** How much the bot wants each faction to rise (+) or fall (-), from the faction agendas it holds. */
function factionStake(c: Content, p: PlayerState): [number, number] {
  const s: [number, number] = [0, 0];
  for (const id of p.agendas) {
    const r = c.agendas[id]?.rule;
    if (r?.k === 'faction') {
      s[r.side] += 1;
      s[r.side === 0 ? 1 : 0] -= 1;
    }
  }
  return s;
}

function effectValue(g: GameState, c: Content, p: PlayerState, effects: Effect[] | undefined): number {
  let v = 0;
  const stake = factionStake(c, p);
  const hp = p.maxHp - p.damage - p.wild;
  const pain = hp <= 6 ? 2 : 0.6;
  for (const e of effects ?? []) {
    switch (e.k) {
      case 'agenda': v += 4 * e.n; break;
      case 'power': v += 2.5 * e.n * stake[e.side as FactionSide]; break;
      case 'xp': v += 1.2 * e.n; break;
      case 'glimmer': v += 0.35 * e.n; break;
      case 'heal': v += 0.3 * Math.min(e.n, p.damage); break;
      case 'cleanse': v += 0.4 * Math.min(e.n, p.wild); break;
      case 'damage': v -= pain * e.n; break;
      case 'wild': v -= pain * 1.1 * e.n; break;
      case 'item': case 'itemDraw': v += 1.5; break;
      case 'loseItem': v -= 1; break;
      case 'sigil': v += 3; break;
      case 'perk': v += 1.5; break;
      case 'trait': v += 0.5; break;
      case 'startQuest': v += 2; break;
      case 'questStep': v += 3; break;
      case 'questDone': v += 5; break;
      case 'questFail': v -= 3; break;
      case 'card': v += 1.5; break;
      case 'shop': v += p.glimmer >= 2 ? 1 : 0.1; break;
      case 'spawn': v -= 1; break;
      case 'endTurn': v -= 0.5; break;
      case 'everyone': v += effectValue(g, c, p, e.effects); break;
      default: v += 0.1;
    }
  }
  return v;
}

/** Rough chance the dice show at least `need` stars, each reroll counting as a partial second chance for a blank. */
function testChance(need: number, rerolls: number): number {
  const n = B.DIE_FACES.length;
  const p = [0, 1, 2].map((s) => B.DIE_FACES.filter((f) => f.stars === s).length / n);
  const blank = Math.pow(p[0]!, 1 + Math.min(rerolls, 3) * 0.7);
  const rest = p[1]! + p[2]!;
  const die = [blank, (p[1]! / rest) * (1 - blank), (p[2]! / rest) * (1 - blank)];
  let dist = [1];
  for (let d = 0; d < B.DICE; d++) {
    const next = new Array<number>(dist.length + 2).fill(0);
    dist.forEach((w, s) => die.forEach((q, k) => { next[s + k]! += w * q; }));
    dist = next;
  }
  return Math.min(1, dist.slice(need).reduce((a, b) => a + b, 0));
}

function optionValue(g: GameState, c: Content, p: PlayerState, o: EncounterOption): number {
  const win = effectValue(g, c, p, o.effects);
  if (!o.test) return win;
  let rerolls = o.test.sigils.filter((s) => p.sigils.includes(s)).length;
  const fam = p.equipped.familiar ? c.items[p.equipped.familiar] : undefined;
  if (fam?.helps?.some((s) => o.test!.sigils.includes(s))) rerolls++;
  const ch = testChance(B.starsForTest(o.test.diff), rerolls);
  return ch * win + (1 - ch) * effectValue(g, c, p, o.fail);
}

export function botAction(g: GameState, seat: number): Action {
  const c = getContent(g.campaign);
  const p = g.players[seat]!;
  const pend = g.pending;
  const score = (id: string): number => {
    const a = c.agendas[id];
    if (!a) return 0;
    // value what it scores now, plus a little for what it could still score
    return agendaPoints(g, seat, a) + a.points * 0.3;
  };

  if (pend.kind !== 'none' && pend.kind !== 'gameOver') {
    if (pend.player !== seat) return { a: 'endTurn' };
    switch (pend.kind) {
      case 'encounter': {
        const card = c.encounters[pend.card];
        const ok = card ? choosableOptions(g, seat, card) : [];
        let best = ok[0] ?? 0;
        let bv = -Infinity;
        for (const i of ok) {
          const v = optionValue(g, c, p, card!.options[i]!);
          if (v > bv) {
            bv = v;
            best = i;
          }
        }
        return { a: 'choose', option: best };
      }
      case 'roll': {
        const r = pend as Extract<Pending, { kind: 'roll' }>;
        if (rerollsLeft(g) > 0) {
          const score = rollScore(g, r);
          const each = r.dice.map((f, i) => ({ i, dealt: rollScore(g, { ...r, dice: [f] }), stars: B.DIE_FACES[f]!.stars }));
          if (score < r.need) {
            // short: throw again everything that deals nothing
            const bad = each.filter((d) => d.dealt === 0).map((d) => d.i);
            if (bad.length) return { a: 'reroll', dice: bad };
          } else if (r.purpose === 'fight') {
            // enough already: every extra star only hurts you, so rethrow stars the kill does not need
            let spare = score - r.need;
            const extra: number[] = [];
            for (const d of [...each].sort((a, b) => b.stars - a.stars)) {
              if (d.stars === 0) continue;
              if (d.dealt === 0 || (d.dealt <= spare && d.stars >= 2)) {
                extra.push(d.i);
                spare -= d.dealt;
              }
            }
            if (extra.length) return { a: 'reroll', dice: extra };
          }
        }
        return { a: 'acceptRoll' };
      }
      case 'result':
        return { a: 'continue' };
      case 'shop': {
        if (pend.interactions > 0) {
          const want = shopWant(g, c, p);
          if (want) return { a: 'buy', item: want };
        }
        return { a: 'leaveShop' };
      }
      case 'drawAgenda':
        return { a: 'drawAgenda' };
      case 'levelUp':
        return { a: 'pickSigil', sigil: pend.choices.find((s) => !p.sigils.includes(s)) ?? pend.choices[0]! };
      case 'perkPick':
        // the first one is of the sigil it chose; a lasting perk beats a one-off
        return { a: 'pickPerk', perk: pend.choices.find((id) => !Array.isArray(c.perks[id]?.effect)) ?? pend.choices[0]! };
      case 'discard': {
        if (pend.what === 'item') {
          const worst = [...p.inventory].sort((a, b) => (c.items[a]?.cost ?? 0) - (c.items[b]?.cost ?? 0))[0]!;
          return { a: 'discard', id: worst };
        }
        const worst = [...p.agendas].filter((id) => id !== p.revealed).sort((a, b) => score(a) - score(b))[0] ?? p.agendas[0]!;
        return { a: 'discard', id: worst };
      }
    }
  }
  if (g.turn !== seat || pend.kind !== 'none') return { a: 'endTurn' };

  // at the goal: a bot ends the game at once
  if (canDeclareVictory(g, seat)) return { a: 'declareVictory' };
  // free actions: equip into empty slots, drink a potion when in trouble, pledge to a leading faction
  for (const id of p.inventory) {
    const d = c.items[id];
    if (d && (d.slot === 'weapon' || d.slot === 'apparel' || d.slot === 'familiar') && !p.equipped[d.slot]) return { a: 'equip', item: id };
  }
  const hurtShare = (p.damage + p.wild) / p.maxHp;
  if (hurtShare >= 0.7) {
    const potion = p.inventory.find((id) => c.items[id]?.use?.some((e) => e.k === 'heal' || e.k === 'cleanse'));
    if (potion) return { a: 'usePotion', item: potion };
  }
  if (!p.revealed) {
    const stake = factionStake(c, p);
    const pledge = p.agendas.find((id) => {
      const r = c.agendas[id]?.rule;
      return r?.k === 'faction' && stake[r.side] > 0 && g.power[r.side] >= g.power[r.side === 0 ? 1 : 0];
    });
    if (pledge) return { a: 'revealAgenda', id: pledge };
  }
  if (g.actionsLeft <= 0) return { a: 'endTurn' };

  const av = availableActions(g, seat);
  if (av.camp && hurtShare >= B.BOT_CAMP_AT && p.damage > 0) return { a: 'camp' };
  if (av.quests.length) return { a: 'quest', questId: av.quests[0]! };
  const hp = p.maxHp - p.damage - p.wild;
  const killTargets = questKillTargets(g, seat);
  const fightable = av.fight
    .map((uid) => g.enemies.find((e) => e.uid === uid)!)
    .filter((e) => {
      if (!e) return false;
      const lvl = enemyLevel(g, e.kind);
      const wanted = killTargets.includes(e.kind);
      if (!e.active && !wanted) return false;
      return (lvl <= B.BOT_FIGHT_MAX_LEVEL || wanted) && hp > lvl * 4;
    });
  if (fightable.length) return { a: 'fight', enemy: fightable[0]!.uid };
  if (av.encounter.length) return { a: 'encounter', deck: av.encounter[0]! };
  // a market on our space and something useful we can afford
  if (av.shop && shopWant(g, c, p)) return { a: 'shop' };

  const board = tileMap(g);
  const quest = questGoals(g, seat, board);
  if (quest.hidden.length) {
    // a quest tile is still facedown: flip it if it is next to us
    const ex = av.explore.find((h) => quest.hidden.some((q) => same(q, h)));
    if (ex) return { a: 'explore', hex: ex };
  }
  if (quest.goals.length) {
    const step = moveToward(g, av.move, p.hex, quest.goals, board);
    if (step) return { a: 'move', to: step };
  }
  if (quest.hidden.length) {
    // no rim space of a quest tile can be reached: uncover the hidden tile nearest the target, from a space touching it
    const goal = nearestHex(p.hex, quest.hidden)!;
    const ex = [...av.explore].sort((a, b) => distance(a, goal) - distance(b, goal))[0];
    if (ex && distance(ex, goal) < distance(p.hex, goal)) return { a: 'explore', hex: ex };
    const toward = frontierToward(g, board, quest.hidden);
    if (toward.length) {
      const step = moveToward(g, av.move, p.hex, toward, board);
      if (step) return { a: 'move', to: step };
    }
  }
  // an encounter space within one move, while this turn's encounter is unused
  if (!g.usedEncounterThisTurn && !iconHere(g, seat)) {
    const icon = av.move.find((m) => {
      const t = board.get(key(m));
      const def = t ? c.tiles[t.tile] : undefined;
      const i = def ? iconAt(def, m.s) : null;
      return !!i && g.decks[i].length > 0 && !g.enemies.some((e) => e.active && samePos(e.hex, m));
    });
    if (icon) return { a: 'move', to: icon };
  }
  if (av.explore.length) return { a: 'explore', hex: av.explore[0]! };
  const target = wanderGoals(g, seat, board);
  if (target.length) {
    const step = moveToward(g, av.move, p.hex, target, board);
    if (step) return { a: 'move', to: step };
  }
  if (av.camp && p.damage > 0) return { a: 'camp' };
  if (av.move.length) return { a: 'move', to: av.move[(g.round + seat) % av.move.length]! };
  return { a: 'endTurn' };
}

/** The item the bot would buy from the shop row (most expensive useful one it can afford), or null. */
function shopWant(g: GameState, c: Content, p: PlayerState): string | null {
  const want = g.shopRow
    .map((id) => c.items[id]!)
    .filter((d) => d && buyPrice(g, p.seat, d.id) <= p.glimmer)
    .filter((d) => d.slot === 'potion' || d.slot === 'trinket' || !p.equipped[d.slot as 'weapon'])
    .sort((a, b) => b.cost - a.cost)[0];
  return want?.id ?? null;
}

type Board = Map<string, GameState['tiles'][number]>;
function tileMap(g: GameState): Board {
  const m: Board = new Map();
  for (const t of g.tiles) m.set(key(t.hex), t);
  return m;
}

/** Every space of a tile. */
function spacesOf(g: GameState, t: GameState['tiles'][number]): Pos[] {
  const def = getContent(g.campaign).tiles[t.tile] ?? { id: t.tile };
  return Array.from({ length: spaceCount(def) }, (_, s) => ({ q: t.hex.q, r: t.hex.r, s }));
}

/** Movement it costs to enter a space (slow ground costs more; wild ground is avoided a little: it gives Wildmagic). */
function entryCost(g: GameState, s: Pos): number {
  const ground = spaceFeature(g, s)?.ground;
  return ground === 'slow' ? B.SLOW_GROUND_COST : ground === 'wild' ? 1.5 : 1;
}

/**
 * Movement cost to reach any goal space, from every face-up space (multi-source Dijkstra on the space graph, walking
 * the edges backwards: stepping from n onto cur costs cur's entry cost).
 */
function goalField(g: GameState, goals: Pos[], board: Board): Map<string, number> {
  const graph = spaceGraph(g);
  const out = new Map<string, number>();
  const done = new Set<string>();
  const queue: { pos: Pos; d: number }[] = [];
  for (const s of goals) {
    const k = posKey(s);
    if (out.has(k)) continue;
    out.set(k, 0);
    queue.push({ pos: s, d: 0 });
  }
  while (queue.length) {
    // small graphs: a linear pick of the cheapest is fine
    let bi = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i]!.d < queue[bi]!.d) bi = i;
    const { pos: cur, d } = queue[bi]!;
    queue[bi] = queue[queue.length - 1]!;
    queue.pop();
    const ck = posKey(cur);
    if (done.has(ck)) continue;
    done.add(ck);
    const step = entryCost(g, cur);
    for (const n of graph.get(ck) ?? []) {
      const k = posKey(n);
      if (done.has(k) || !board.get(key(n))?.faceUp) continue;
      const nd = d + step;
      if (nd >= (out.get(k) ?? Infinity)) continue;
      out.set(k, nd);
      queue.push({ pos: n, d: nd });
    }
  }
  return out;
}

/** Does this face-up space touch a facedown tile (so an explore can be taken from it)? */
function onRim(g: GameState, s: Pos, board: Board): boolean {
  return (spaceGraph(g).get(posKey(s)) ?? []).some((n) => board.get(key(n))?.faceUp === false);
}

/**
 * The legal move that gets closest to the goals (by movement cost; strictly closer than standing still), avoiding
 * awake enemies, and among near-equal moves preferring to stop where the next action has a use.
 */
function moveToward(g: GameState, moves: Pos[], from: Pos, goals: Pos[], board: Board): Pos | null {
  const field = goalField(g, goals, board);
  const here = field.get(posKey(from)) ?? Infinity;
  let best: Pos | null = null;
  let bd = Infinity;
  for (const m of moves) {
    const d = field.get(posKey(m));
    if (d === undefined || d >= here) continue;
    const danger = d > 0 && g.enemies.some((e) => e.active && samePos(e.hex, m)) ? 0.5 : 0;
    // on the way, prefer stopping on a space with an encounter left (it may be taken next action)
    const t = board.get(key(m));
    const def = t ? getContent(g.campaign).tiles[t.tile] : undefined;
    const icon = def ? iconAt(def, m.s) : null;
    let bonus = icon && g.decks[icon].length && !g.usedEncounterThisTurn ? 0.3 : 0;
    // ...or on the rim of the unknown, so a later action can explore from there
    if (d > 0 && onRim(g, m, board)) bonus += B.BOT_RIM_BONUS;
    if (d + danger - bonus < bd) {
      bd = d + danger - bonus;
      best = m;
    }
  }
  return best;
}

function openQuests(g: GameState, seat: number) {
  return g.quests.filter((q) => !q.done && !q.failed && (q.owner === null || q.owner === seat));
}

function questKillTargets(g: GameState, seat: number): string[] {
  const c = getContent(g.campaign);
  const out: string[] = [];
  for (const q of openQuests(g, seat)) for (const o of c.quests[q.id]?.steps[q.step] ?? []) if (o.onKill) out.push(o.onKill);
  return out;
}

/**
 * Where the bot could take a quest action (any space of a face-up quest tile) or fight a quest kill target; facedown
 * quest tiles are listed apart (to explore), and the face-up tiles next to them become goals too.
 */
function questGoals(g: GameState, seat: number, board: Board): { goals: Pos[]; hidden: Hex[] } {
  const c = getContent(g.campaign);
  const goals: Pos[] = [];
  const hidden: Hex[] = [];
  for (const q of openQuests(g, seat)) {
    for (const o of c.quests[q.id]?.steps[q.step] ?? []) {
      if (o.at) {
        for (const t of g.tiles) {
          if (!c.tiles[t.tile]?.tags.includes(o.at)) continue;
          if (t.faceUp) goals.push(...spacesOf(g, t));
          else hidden.push(t.hex);
        }
      }
      if (o.onKill) for (const e of g.enemies) if (e.kind === o.onKill && board.get(key(e.hex))?.faceUp) goals.push(e.hex);
    }
  }
  // a hidden quest tile is flipped from a face-up space that touches it: those rim spaces are goals too
  if (hidden.length) goals.push(...rimSpaces(g, board, new Set(hidden.map(key))));
  return { goals, hidden };
}

/**
 * Face-up spaces that touch a facedown tile (on the space graph): where an explore action can be taken. With `only`,
 * just the spaces touching those facedown tiles (hex keys).
 */
function rimSpaces(g: GameState, board: Board, only?: Set<string>): Pos[] {
  const graph = spaceGraph(g);
  const out: Pos[] = [];
  for (const t of g.tiles) {
    if (!t.faceUp) continue;
    for (const s of spacesOf(g, t)) {
      const touches = (graph.get(posKey(s)) ?? []).some((n) => {
        const k = key(n);
        return board.get(k)?.faceUp === false && (!only || only.has(k));
      });
      if (touches) out.push(s);
    }
  }
  return out;
}

/** The rim spaces touching the facedown tiles nearest to these targets (to dig toward a quest tile nobody can reach yet). */
function frontierToward(g: GameState, board: Board, targets: Hex[]): Pos[] {
  const near = new Set<string>();
  let bd = Infinity;
  for (const t of g.tiles) {
    if (t.faceUp) continue;
    const d = Math.min(...targets.map((h) => distance(h, t.hex)));
    if (d < bd) {
      bd = d;
      near.clear();
    }
    if (d === bd) near.add(key(t.hex));
  }
  // only facedown tiles that some face-up space touches can be flipped: widen until one can
  for (let widen = 0; widen < 4; widen++) {
    const rim = rimSpaces(g, board, near);
    if (rim.length) return rim;
    bd++;
    for (const t of g.tiles) if (!t.faceUp && Math.min(...targets.map((h) => distance(h, t.hex))) <= bd) near.add(key(t.hex));
  }
  return [];
}

/** Nothing to quest: head for the edge of the map (spaces touching hidden tiles), then for encounter spaces with cards left. */
function wanderGoals(g: GameState, seat: number, board: Board): Pos[] {
  const c = getContent(g.campaign);
  const p = g.players[seat]!;
  const goals = rimSpaces(g, board);
  if (goals.length) return goals;
  for (const t of g.tiles) {
    const def = c.tiles[t.tile];
    if (!t.faceUp || !def) continue;
    for (const s of spacesOf(g, t)) {
      const icon = iconAt(def, s.s);
      if (icon && g.decks[icon].length && !samePos(s, p.hex)) goals.push(s);
    }
  }
  return goals;
}

function nearestHex(from: Hex, cands: Hex[]): Hex | null {
  let best: Hex | null = null;
  let bd = Infinity;
  for (const h of cands) {
    const d = distance(h, from);
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  return best;
}
