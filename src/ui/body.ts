// The body-part figure: a little standing silhouette (head, body, arms, legs as separate shapes) used everywhere a
// die face or an enemy's hittable parts are shown: painted on the 3D dice (src/scene/dice.ts draws these paths on a
// canvas), on the dice in the fight panel, and on enemy cards. Our own art: a plain peg figure in a 100×100 box.
import type { DieFace, Zone } from '../core/types';

export const ZONES: Zone[] = ['head', 'body', 'arms', 'legs'];

/** SVG path data per part, in a 100×100 box. Gaps between the parts keep them readable as separate pieces. */
export const BODY_PATHS: Record<Zone, string[]> = {
  head: ['M39 17a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z'],
  body: ['M39 32h22q4 0 4 4l-3 24q0 3-3 3h-18q-3 0-3-3l-3-24q0-4 4-4Z'],
  arms: ['M32 33l-6 0q-2 0-3 2l-8 24q-1 3 2 4l3 1q3 1 4-2l9-25Z', 'M68 33l6 0q2 0 3 2l8 24q1 3-2 4l-3 1q-3 1-4-2l-9-25Z'],
  legs: ['M38 66h10l-1 27q0 2-2 2h-6q-2 0-2-2Z', 'M52 66h10l-1 27q0 2-2 2h-6q-2 0-2-2Z'],
};

/** Paint colours shared by the dice and the panels. */
export const BODY_COLORS = {
  lit: '#1f6fe0', // a part this face strikes / this enemy can take
  litEdge: '#0d3a80',
  bonus: '#17a398', // struck only thanks to the weapon's bonus parts
  bonusEdge: '#0b5c55',
  match: '#f0b419', // struck AND the enemy can take it: a hit
  matchEdge: '#7a4f00',
  off: 'rgba(59,38,20,0.08)',
  offEdge: 'rgba(59,38,20,0.45)',
};

export type PartState = 'lit' | 'bonus' | 'match' | 'off';

export function partName(z: Zone): string {
  return z;
}

/** "head, arms and legs" */
export function partsText(zs: readonly Zone[]): string {
  const names = ZONES.filter((z) => zs.includes(z)).map(partName);
  if (names.length <= 1) return names[0] ?? 'nothing';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The figure as SVG markup (pure: unit-tested in node). Parts not named are drawn as a faint outline. */
export function bodyMarkup(parts: Partial<Record<Zone, PartState>>, opts: { size?: number; label?: string } = {}): string {
  const size = opts.size ?? 40;
  const shapes = ZONES.map((z) => {
    const st = parts[z] ?? 'off';
    const fill = BODY_COLORS[st];
    const edge = BODY_COLORS[`${st}Edge` as keyof typeof BODY_COLORS];
    const w = st === 'off' ? 2 : 2.5;
    const dash = st === 'off' ? ' stroke-dasharray="4 3"' : '';
    return BODY_PATHS[z].map((d) => `<path class="part ${z} ${st}" d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${w}" stroke-linejoin="round"${dash}/>`).join('');
  }).join('');
  const label = opts.label ? `<title>${opts.label.replace(/[<&>"]/g, '')}</title>` : '';
  return `<svg class="body-fig" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img"${opts.label ? ` aria-label="${opts.label.replace(/[<&>"]/g, '')}"` : ' aria-hidden="true"'}>${label}${shapes}</svg>`;
}

/** Parts helper: every zone in `zs` set to `st`. */
export function partsOf(zs: readonly Zone[], st: PartState = 'lit'): Partial<Record<Zone, PartState>> {
  const out: Partial<Record<Zone, PartState>> = {};
  for (const z of zs) out[z] = st;
  return out;
}

/** The figure as a DOM node (a span holding the inline SVG). */
export function bodyFigure(parts: Partial<Record<Zone, PartState>>, opts: { size?: number; label?: string; cls?: string } = {}): HTMLElement {
  const span = document.createElement('span');
  span.className = `body-wrap ${opts.cls ?? ''}`.trim();
  span.innerHTML = bodyMarkup(parts, opts);
  return span;
}

/** One die in the panel: the face's figure, its stars, and how many of them it deals the enemy. */
export interface DieView { parts: Partial<Record<Zone, PartState>>; good: boolean; viaWeapon: boolean; stars: number; dealt: number; label: string }

const starWord = (n: number): string => `${n} star${n === 1 ? '' : 's'}`;

/**
 * How each rolled die reads in a fight (rules: src/core/dice.ts): a starred die whose struck parts (or weapon part)
 * the enemy can take deals its stars (gold); every star also hurts you; a blank does nothing.
 */
export function fightDieView(face: DieFace, weak: readonly Zone[], bonus: readonly Zone[]): DieView {
  const parts: Partial<Record<Zone, PartState>> = {};
  if (face.stars) for (const z of bonus) parts[z] = 'bonus';
  for (const z of face.zones) parts[z] = weak.includes(z) ? 'match' : 'lit';
  const byFace = face.stars > 0 && face.zones.some((z) => weak.includes(z));
  const byWeapon = face.stars > 0 && !byFace && bonus.some((z) => weak.includes(z));
  if (byWeapon) for (const z of bonus) if (weak.includes(z)) parts[z] = 'match';
  const good = byFace || byWeapon;
  const dealt = good ? face.stars : 0;
  const label = !face.stars ? 'Blank: does nothing'
    : good
      ? `${starWord(face.stars)} to the enemy${byWeapon ? `, thanks to your weapon (${partsText(bonus.filter((z) => weak.includes(z)))})` : ` (strikes the ${partsText(face.zones.filter((z) => weak.includes(z)))})`} · and to you`
      : `Miss: strikes the ${partsText(face.zones)} · its ${starWord(face.stars)} still hurt${face.stars === 1 ? 's' : ''} you`;
  return { parts, good, viaWeapon: byWeapon, stars: face.stars, dealt, label };
}
