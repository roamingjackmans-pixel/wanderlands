// The enemy class symbols, painted the same everywhere: the lair badges on the hex tiles (regions.ts), the omen cards
// on the table (omenPile.ts) and the omen banner in the HUD (app.ts, as a cached data URL).
//
// A symbol follows the enemy's body (EnemyDef.look.body): claw marks (beast), crossed blades (humanoid), droplet (blob),
// wings (flyer), rune block (golem), skull (undead). An omen class (beast, raider, horror, faction0, faction1) shows the
// symbol of the campaign's own enemy of that id, so it matches the lairs of those enemies on the board.
import type { EnemyDef } from '../core/types';

export type EnemyBody = EnemyDef['look']['body'];
/** A class symbol: a body's symbol, or one of the two faction emblems (shield, flame). */
export type ClassSymbol = EnemyBody | 'shield' | 'flame';

/** The dark red badge face behind a lair symbol. */
export const LAIR_BG = '#3a1414';
const LAIR_RING = '#c04a2a';
const LAIR_INK = '#f0d8b0';

/**
 * The symbol of an omen class, or of any enemy id (it shows its omen class's symbol), so lairs and omen cards always
 * agree and no two classes of a campaign share one: beasts claw marks, raiders crossed blades, horrors their own
 * body's symbol (a skull if that would clash), the first faction a shield and the second a flame. undefined: claws.
 */
export function classBody(cls: string, enemies: Record<string, EnemyDef> | undefined): ClassSymbol | undefined {
  const k = enemies?.[cls]?.omenClass ?? cls;
  if (k === 'faction0') return 'shield';
  if (k === 'faction1') return 'flame';
  if (k === 'raider') return 'humanoid';
  if (k === 'beast') return undefined;
  if (k === 'horror') {
    const b = enemies?.horror?.look.body;
    return b && b !== 'humanoid' && b !== 'beast' ? b : 'undead';
  }
  return enemies?.[k]?.look.body;
}

/**
 * Just the symbol, in a 60×60 frame centred on the origin (the badge's face is radius 30 there). Ink and line style
 * are set by the caller; `bg` is the badge face colour (cut-outs such as eye sockets use it).
 */
export function drawClassSymbol(c: CanvasRenderingContext2D, body: ClassSymbol | undefined, bg = LAIR_BG): void {
  c.lineWidth = 4.5;
  switch (body) {
    case 'shield': c.beginPath(); c.moveTo(0, -17); c.lineTo(14, -11); c.quadraticCurveTo(14, 8, 0, 17); c.quadraticCurveTo(-14, 8, -14, -11); c.closePath(); c.fill(); c.fillStyle = bg; c.fillRect(-1.8, -11, 3.6, 22); c.fillRect(-9, -3, 18, 3.6); break;
    case 'flame': c.beginPath(); c.moveTo(0, -18); c.bezierCurveTo(6, -8, 14, -2, 12, 7); c.bezierCurveTo(10, 15, 3, 17, 0, 17); c.bezierCurveTo(-3, 17, -10, 15, -12, 7); c.bezierCurveTo(-13, 0, -7, -3, -5, -9); c.bezierCurveTo(-3, -4, -1, -3, 0, -18); c.fill(); c.fillStyle = bg; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(4, 6, 5, 10, 0, 13); c.bezierCurveTo(-5, 10, -4, 6, 0, 2); c.fill(); break;
    case 'undead': c.beginPath(); c.arc(0, -3, 12, 0, Math.PI * 2); c.fill(); c.fillRect(-7, 6, 14, 8); c.fillStyle = bg; c.beginPath(); c.arc(-4.5, -3, 3.5, 0, Math.PI * 2); c.arc(4.5, -3, 3.5, 0, Math.PI * 2); c.fill(); c.fillRect(-1, 8, 2, 6); break;
    case 'golem': c.fillRect(-12, -12, 24, 24); c.fillStyle = '#5ac0ff'; c.fillRect(-2, -9, 4, 18); c.fillRect(-8, -2, 16, 4); break;
    case 'blob': c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(10, -4, 14, 4, 12, 9); c.arc(0, 8, 12, 0.1, Math.PI - 0.1); c.bezierCurveTo(-14, 4, -10, -4, 0, -17); c.fill(); break;
    case 'flyer': c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(-10, -16, -20, -6); c.quadraticCurveTo(-12, -4, -10, 4); c.quadraticCurveTo(-4, 2, 0, 8); c.quadraticCurveTo(4, 2, 10, 4); c.quadraticCurveTo(12, -4, 20, -6); c.quadraticCurveTo(10, -16, 0, 4); c.fill(); break;
    case 'humanoid': for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-14 * s, -14); c.lineTo(12 * s, 12); c.stroke(); c.beginPath(); c.moveTo(-6 * s, 10); c.lineTo(8 * s, -4); c.stroke(); } break;
    default: for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-10 + i * 8, -14); c.quadraticCurveTo(-2 + i * 8, 0, 2 + i * 8, 15); c.stroke(); }
  }
}

/**
 * The round badge face shared by every tile emblem: drop shadow, dark rim, a face of `bg` with a bevel highlight and
 * a ring. Leaves the context translated to (x, y) and scaled so the face is radius 30 (call inside save/restore).
 */
export function badgeFace(c: CanvasRenderingContext2D, x: number, y: number, r: number, bg: string, ring: string): void {
  c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.arc(r * 0.08, r * 0.12, r * 1.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1e140a'; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 0.88);
  g.addColorStop(0, '#fff6dc'); g.addColorStop(0.18, bg); g.addColorStop(1, bg);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.86, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ring; c.lineWidth = r * 0.08; c.beginPath(); c.arc(0, 0, r * 0.86, 0, Math.PI * 2); c.stroke();
  const k = r / 30;
  c.scale(k, k);
}

/** An enemy's lair badge (exactly as painted on the tiles), radius r at (x, y). */
export function drawEnemyIcon(c: CanvasRenderingContext2D, body: ClassSymbol | undefined, x: number, y: number, r: number): void {
  c.save();
  badgeFace(c, x, y, r, LAIR_BG, LAIR_RING);
  c.fillStyle = LAIR_INK; c.strokeStyle = LAIR_INK; c.lineCap = 'round'; c.lineJoin = 'round';
  drawClassSymbol(c, body);
  c.restore();
}

/** An omen class's badge: the lair badge of the campaign's enemy of that id. */
export function drawClassIcon(c: CanvasRenderingContext2D, cls: string, enemies: Record<string, EnemyDef> | undefined, x: number, y: number, r: number): void {
  drawEnemyIcon(c, classBody(cls, enemies), x, y, r);
}

const urls = new Map<string, string>();
/** The badge as a PNG data URL for the DOM (cached per body and size). Empty string where there is no canvas. */
export function classIconURL(body: ClassSymbol | undefined, px = 64): string {
  const k = `${body ?? ''}|${px}`;
  const hit = urls.get(k);
  if (hit !== undefined) return hit;
  let url = '';
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas');
    cv.width = cv.height = px;
    const c = cv.getContext('2d');
    if (c) { drawEnemyIcon(c, body, px / 2, px / 2, px * 0.44); url = cv.toDataURL('image/png'); }
  }
  urls.set(k, url);
  return url;
}
