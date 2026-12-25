// What hangs loose on a person: cloak edges, sleeve mouths, sash and scarf ends, hat tips, long hair. Each loose part
// (figure.ts `Loose`) is one extra skin bone, worked out here after the skeleton has been posed: a weight on a string that
// wants to hang the way its own weight takes it, arrives late when its owner moves, and settles. Nothing is allocated per
// frame, and it stays steady at any frame rate.
import * as THREE from 'three';
import type { Loose } from './figure';

const DOWN = new THREE.Vector3(0, -1, 0);
const a = new THREE.Vector3(), b = new THREE.Vector3(), d0 = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3(), from = new THREE.Vector3(), n = new THREE.Vector3(), one = new THREE.Vector3();
const m = new THREE.Matrix4(), r = new THREE.Quaternion(), r2 = new THREE.Quaternion(), arc = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3();

interface Part { l: Loose; at: THREE.Vector3; to: THREE.Vector3; d: THREE.Vector3; len: number; wall: THREE.Vector3 | null; tip: THREE.Vector3; v: THREE.Vector3; root: THREE.Vector3; new: boolean }
const vec = (p: readonly number[], up = 0): THREE.Vector3 => new THREE.Vector3(p[0], p[1]! + up, p[2]);

export class Sway {
  /** The skeleton's own bones, then one for each loose part. */
  readonly bones: THREE.Bone[]; readonly inv: THREE.Matrix4[];
  private parts: Part[];
  private readonly base: number;
  /** `up`: how far above the sculpt's own origin the skeleton was bound (heads are sculpted round their middle). */
  constructor(loose: Loose[], bones: THREE.Bone[], inv: THREE.Matrix4[], up = 0, forward = 0) {
    this.base = bones.length;
    const own = loose.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; return o; });
    this.parts = loose.map((l) => { const at = vec(l.at, up), to = vec(l.to, up); at.z += forward; to.z += forward; const d = to.clone().sub(at), len = d.length(); return { l, at, to, d: d.divideScalar(len || 1), len, wall: l.wall ? vec(l.wall.n).normalize() : null, tip: new THREE.Vector3(), v: new THREE.Vector3(), root: new THREE.Vector3(), new: true }; });
    this.bones = [...bones, ...own]; this.inv = [...inv, ...this.parts.map((p) => new THREE.Matrix4().makeTranslation(-p.at.x, -p.at.y, -p.at.z))];
  }
  /** Where a sculpted point is now if it rides on one bone. */
  private ride(i: number, p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 { return out.copy(p).applyMatrix4(m.multiplyMatrices(this.bones[i]!.matrixWorld, this.inv[i]!)); }
  /** How far a bone has turned since the sculpt, and its size. */
  private turned(i: number, q: THREE.Quaternion): number { m.multiplyMatrices(this.bones[i]!.matrixWorld, this.inv[i]!).decompose(pos, q, sc); return sc.y; }

  /** Move every loose part on by dt seconds; call it once the skeleton's own bones are in place. `calm`: no swinging, only hanging. */
  step(dt: number, calm: boolean): void {
    const h0 = Math.min(dt, 0.1), n0 = Math.max(1, Math.ceil(h0 * 100));
    for (let k = 0; k < this.parts.length; k++) {
      const p = this.parts[k]!, l = p.l, sag = l.sag ?? 0.5;
      this.ride(l.on, p.at, a); const size = this.turned(l.turn ?? l.on, r);
      if (l.also) { a.lerp(this.ride(l.also[0], p.at, b), l.also[1]); if (l.turn === undefined) { this.turned(l.also[0], r2); r.slerp(r2, l.also[1]); } }
      // where it wants to hang: its sculpted line, turned with its owner, less the pull its weight has changed by
      d0.copy(p.d).applyQuaternion(r); want.copy(DOWN).applyQuaternion(r).negate().add(DOWN).multiplyScalar(sag).add(d0).normalize(); const L = p.len * size;
      if (p.new || p.root.distanceToSquared(a) > 0.25) { p.new = false; p.root.copy(a); p.tip.copy(a).addScaledVector(want, L); p.v.set(0, 0, 0); }
      if (h0 > 0) {
        const w = Math.PI * 2 * (l.hz ?? 1.6), z = calm ? 1.1 : l.drag ?? 0.3, h = h0 / n0, c0 = Math.cos(l.max ?? 1.2); from.copy(p.root);
        for (let s = 1; s <= n0; s++) {
          one.copy(from).lerp(a, s / n0); b.copy(p.tip); // the point it hangs from moves evenly through the frame
          p.v.addScaledVector(dir.copy(one).addScaledVector(want, L).sub(p.tip), h * w * w).divideScalar(1 + 2 * z * w * h + w * w * h * h);
          dir.copy(p.tip).addScaledVector(p.v, h).sub(one).normalize();
          const c = dir.dot(want); if (c < c0) dir.addScaledVector(want, -c).normalize().multiplyScalar(Math.sqrt(1 - c0 * c0)).addScaledVector(want, c0);
          p.tip.copy(one).addScaledVector(dir, L); p.v.copy(p.tip).sub(b).divideScalar(h);
        }
      }
      p.root.copy(a);
      dir.copy(p.tip).sub(a).normalize();
      if (p.wall) { // it lies against the body, never in it
        const o = l.wall!; this.ride(o.on, p.to, b); this.turned(o.on, r2); n.copy(p.wall).applyQuaternion(r2);
        const gap = p.tip.dot(n) - b.dot(n) + (o.give ?? 0) * size; if (gap < 0) { p.tip.addScaledVector(n, -gap); dir.copy(p.tip).sub(a).normalize(); p.tip.copy(a).addScaledVector(dir, L); const into = p.v.dot(n); if (into < 0) p.v.addScaledVector(n, -into); }
      }
      if (l.slip) a.addScaledVector(dir, -l.slip * size * THREE.MathUtils.smoothstep(dir.y, p.d.y + 0.1, 0.95));
      const bone = this.bones[this.base + k]!; arc.setFromUnitVectors(d0, dir).multiply(r); bone.matrixWorld.compose(a, arc, sc.setScalar(size));
    }
  }
}
