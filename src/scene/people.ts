// What it takes to sculpt one piece of a person (or their pet, or their tankard), as plain data. Runs in a worker
// (sculptor.ts), or on the page where there are none, so nothing here may touch the DOM.
import * as THREE from 'three';
import type { AvatarLook } from '../core/types';
import { type ArmFrame, BB, FP, REST, buildBody, chestK } from './bodies';
import { type Baked, Figure, type Loose, type W, record, sculptReady, settle, shadeIndex, unbake } from './figure';
import { tankard } from './furniture';
import { buildHat, fitOf } from './hats';
import { HEAD_BONES, buildHead, photoMask, scarfed } from './heads';
import { buildPet } from './pets';

/** How finely people are sculpted: seen across the table, and your own hands. Larger is coarser. */
export const DETAIL = { seat: 1.75, own: 1.15, pet: 1.5 };

/** A skinned mesh, the thinner one that only casts its shadow, and the parts of it that hang loose. */
export interface Cast { mesh: Baked; shade: Uint32Array<ArrayBuffer>; loose: Loose[] }
export type Mask = ReturnType<typeof photoMask>;
export interface Jobs {
  body: { in: { look: AvatarLook; detail: number }; out: Cast & { frame: ArmFrame } };
  own: { in: { look: AvatarLook }; out: Cast & { frame: ArmFrame } };
  head: { in: { look: AvatarLook; detail: number }; out: Cast & { mask: Mask | null } };
  pet: { in: { pet: AvatarLook['pet']; detail: number }; out: Baked[] };
  mug: { in: { color: number }; out: Baked[] };
}
export type JobKind = keyof Jobs;

/** The trunk bends: whatever the body was glued to is shared between the hips and the chest by its height. */
function spine(g: THREE.BufferGeometry): void {
  const p = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), t: [number, number][] = [], o: W = { i: [0, 0, 0, 0], w: [0, 0, 0, 0] };
  for (let v = 0; v < p.count; v++) {
    const k = chestK(p.getY(v)); if (k <= 0) continue; let body = 0; t.length = 0;
    for (let j = 0; j < 4; j++) { const w = sw.getComponent(v, j), i = si.getComponent(v, j); if (w <= 0) continue; if (i === BB.body) body += w; else t.push([i, w]); }
    if (!body) continue; t.push([BB.chest, body * k]); if (k < 1) t.push([BB.body, body * (1 - k)]);
    settle(t, o); si.setXYZW(v, ...o.i); sw.setXYZW(v, ...o.w);
  }
}
const cast = (f: Figure): Cast => { const mesh = f.bake(); return { mesh, shade: shadeIndex(mesh), loose: f.loose }; };

const RUN: { [K in JobKind]: (o: Jobs[K]['in']) => Jobs[K]['out'] } = {
  body({ look: L, detail }) {
    const f = new Figure(detail, `body:${L.outfit}:${L.species}${L.hat === 'hood' ? '|hood' : ''}`, BB.count), frame = buildBody(f, L, REST, false), c = cast(f);
    spine(unbake(c.mesh)); return { ...c, frame };
  },
  own({ look: L }) { const f = new Figure(DETAIL.own, `own:${L.outfit}:${L.species}`, BB.count), frame = buildBody(f, L, FP, true); return { ...cast(f), frame }; },
  head({ look: L, detail }) {
    const f = new Figure(detail, `head:${L.species}:${L.hat}${L.face ? '|photo' : ''}${scarfed(L) ? '|scarf' : ''}`, HEAD_BONES), h = buildHead(f, L, fitOf(L.hat)); buildHat(f, L, h);
    return { ...cast(f), mask: L.face ? photoMask(h) : null };
  },
  pet: ({ pet, detail }) => record(() => buildPet(pet, detail)),
  mug: ({ color }) => record(() => tankard(color, color & 15)),
};
export async function runJob<K extends JobKind>(k: K, o: Jobs[K]['in']): Promise<Jobs[K]['out']> { await sculptReady; return RUN[k](o); }
