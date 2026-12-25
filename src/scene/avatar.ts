// A seated table avatar built from an AvatarLook: a sculpted, skinned person. The body is one mesh on arm and finger
// bones, the head one mesh on face bones (jaw, brows, mouth corners, eyelids, eyes, ears), so shoulders bend smoothly
// and faces blink, look about, talk with voice level and pull a face for every emote. The sculpting itself happens in
// workers (studio.ts): a new look is worn once all of it is ready, and the old one stays on until then.
import * as THREE from 'three';
import { isFace } from '../ui/facePhoto';
import type { AvatarLook, Emote } from '../core/types';
import { type ArmFrame, type ArmPose, BB, FP, FINGERS, HANDS, HIP, type HandKind, REST, SEAT, SIZE, THUMB, THUMBS, WAIST, digits, frameOf, knuckleAt, thumbAt } from './bodies';
import { clayMat, clearMeshCache, disposeClay, replay, shadowMat, shadowShape, unbake } from './figure';
import { HB, HEAD_BONES, SPEC, scarfed } from './heads';
import { Sway } from './loose';
import { type Cast, DETAIL, type Jobs, type Mask } from './people';
import { type PetRig, animatePet, buildPet, disposePets } from './pets';
import { closeStudio, sculpt } from './studio';
import { TABLE_Y, clamp, damp, lerp, smooth } from './util';

export const UPPER = 0.27, FORE = 0.27;
/** Head centre height: high enough on a visible neck that collars and shoulders never hide the face. */
export const HEAD_Y = 1.35;
const HEAD_Z = 0.02;
/** Where the neck turns, and the head's centre as seen from there. */
const NECK = [0, HEAD_Y - 0.2, -0.008] as const;
export { SIZE };
/** Seconds each reaction takes: broad ones need time to swing up, settle and come down again. */
export const EMOTE_TIME: Record<Emote, number> = { smack: 1.4, wave: 2.3, thumbs: 2, facepalm: 2.8, cheer: 2.2, shrug: 1.9, point: 1.9, laugh: 2.8 };

/** Two-bone reach in the arm's y/z plane → shoulder pitch and elbow bend (radians), elbow below the line. */
export function reach(dy: number, dz: number): { sx: number; ex: number } {
  const d = clamp(Math.hypot(dy, dz), 0.05, UPPER + FORE - 0.002);
  const below = Math.atan2(-dy, dz);
  const off = Math.acos(clamp((UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d), -1, 1));
  const upperBelow = below + off, foreBelow = below - off * (UPPER / FORE);
  const sx = -(Math.PI / 2 - upperBelow);
  return { sx, ex: -(Math.PI / 2 - foreBelow) - sx };
}

interface Arm { pivot: THREE.Object3D; elbow: THREE.Object3D; hand: THREE.Object3D; /** x: how far the fingers are curled */ fingers: THREE.Object3D; /** x: the index finger's curl beyond that */ index: THREE.Object3D; s: number; bones: THREE.Bone[]; /** extra curl per finger, fingers fanned out, thumb up */ bend: number[]; fan: number; up: number }
/** One arm: which way the upper arm, forearm and hand are turned, finger curl (cu), index curl (ix), thumb up (th), fingers fanned (sp). */
interface Pose { u: THREE.Quaternion; e: THREE.Quaternion; h: THREE.Quaternion; cu: number; ix: number; th: number; sp: number }
const newPose = (): Pose => ({ u: new THREE.Quaternion(), e: new THREE.Quaternion(), h: new THREE.Quaternion(), cu: 0, ix: 0, th: 0, sp: 0 });
const E3 = new THREE.Euler(), I4 = new THREE.Quaternion(), qT = new THREE.Quaternion(), qS = new THREE.Quaternion(), m4 = new THREE.Matrix4();
const v3 = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z), vX = v3(), vY = v3(), vZ = v3(), vA = v3(), vB = v3(), DOWN = v3(0, -1, 0), AX = v3(1, 0, 0), AY = v3(0, 1, 0);
/** A pose from joint angles (s mirrors it to the other side). */
function byAngle(o: Pose, s: number, sx: number, sz: number, ex: number, ez = 0, tw = 0, hx = 0, hy = 0, hz = 0): void {
  o.u.setFromEuler(E3.set(sx, 0, s * sz, 'XYZ')); o.e.setFromEuler(E3.set(ex, s * tw, s * ez, 'XZY')); o.h.setFromEuler(E3.set(hx, s * hy, s * hz, 'XYZ'));
}
/** Turn a limb so it points along d (its -y) with its +z as near `back` as it can be. */
function facing(q: THREE.Quaternion, d: THREE.Vector3, back: THREE.Vector3): THREE.Quaternion {
  vY.copy(d).negate(); vZ.copy(back).addScaledVector(vY, -back.dot(vY)).normalize(); vX.crossVectors(vY, vZ); return q.setFromRotationMatrix(m4.makeBasis(vX, vY, vZ));
}
/** A pose from directions: where the upper arm and forearm point, and where the back of the hand faces. The elbow only
 *  ever hinges; the turn of the palm is shared between forearm and wrist, as it is in a real arm. */
function byAim(o: Pose, s: number, up: readonly number[], fore: readonly number[], back: readonly number[], hx = 0, hz = 0): void {
  vA.set(up[0]! * s, up[1]!, up[2]!).normalize(); vB.set(fore[0]! * s, fore[1]!, fore[2]!).normalize();
  facing(o.u, vA, vB); const ex = -vA.angleTo(vB); qT.copy(o.u).multiply(qS.setFromAxisAngle(AX, ex));
  const w = facing(o.h, vB, vX.set(back[0]! * s, back[1]!, back[2]!).clone()); qT.invert().multiply(w); let t = 2 * Math.atan2(qT.y, qT.w); if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI;
  o.e.setFromAxisAngle(AX, ex).multiply(qS.setFromAxisAngle(AY, t * 0.55)); o.h.setFromAxisAngle(AY, t * 0.45).multiply(qS.setFromEuler(E3.set(hx, 0, s * hz, 'XYZ')));
}
/** A face: brows up/down, brow slant (+ worried, - cross), smile, eyes shut, lower lids up, jaw open, wink. */
interface Face { br: number; sl: number; sm: number; shut: number; sq: number; jaw: number; wink: number }
const FKEYS: (keyof Face)[] = ['br', 'sl', 'sm', 'shut', 'sq', 'jaw', 'wink'];
const face = (o: Partial<Face> = {}): Face => ({ br: 0, sl: 0, sm: 0, shut: 0, sq: 0, jaw: 0, wink: 0, ...o });
const FACES: Record<Emote, Face> = {
  smack: face({ br: -0.8, sl: -1, sm: -0.8, sq: 0.5, jaw: 0.35 }), wave: face({ br: 0.7, sm: 0.9, jaw: 0.25 }), thumbs: face({ br: 0.4, sm: 1, wink: 1 }),
  facepalm: face({ br: -0.2, sl: 0.9, sm: -0.6, shut: 1 }), cheer: face({ br: 1, sm: 1, jaw: 1, sq: 0.3 }), shrug: face({ br: 1, sl: 0.7, sm: -0.35 }),
  point: face({ br: 0.5, sl: -0.3, sm: 0.4, jaw: 0.35 }), laugh: face({ br: 0.6, sm: 1, shut: 0.8, sq: 0.9, jaw: 0.9 }),
};
const CALM = face({ sm: 0.12 });

const M4 = (p: readonly number[], q?: THREE.Quaternion): THREE.Matrix4 => new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q ?? new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
const quat = (m: readonly number[]): THREE.Quaternion => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(m[0]!, m[1]!, m[2]!, 0, m[3]!, m[4]!, m[5]!, 0, m[6]!, m[7]!, m[8]!, 0, 0, 0, 0, 1));
/** Where each arm's bones sit in the pose the body was sculpted in, turned inside out for skinning. */
function binds(a: ArmFrame, look: AvatarLook): THREE.Matrix4[] {
  const out: THREE.Matrix4[] = Array.from({ length: BB.count }, () => new THREE.Matrix4()), k = HANDS[look.species];
  const flipX = new THREE.Matrix4().makeScale(-1, 1, 1);
  const h = M4(a.W, quat(a.Mh));
  out[BB.body]!.makeTranslation(-SEAT[0], -SEAT[1], -SEAT[2]); out[BB.chest]!.makeTranslation(-WAIST[0], -WAIST[1], -WAIST[2]);
  const set: [number, THREE.Matrix4][] = [[BB.sh1, M4(a.S)], [BB.sh2, M4(a.S)], [BB.up, M4(a.S, quat(a.Mu))], [BB.fo, M4(a.E, quat(a.Mf))], [BB.ha, h],
    ...digits(k).flatMap((g, i) => [0, 1, 2].map((j): [number, THREE.Matrix4] => [BB.fi + i * 3 + j, h.clone().multiply(M4(g.p[j]!, facing(new THREE.Quaternion(), new THREE.Vector3(...g.d[j]!), new THREE.Vector3(...g.up[j]!))))]))];
  for (const [b, m] of set) { out[b] = m.clone().invert(); out[b + BB.per] = flipX.clone().multiply(m).multiply(flipX).invert(); }
  return out;
}
/** The thumb's poses as joint turns, each bone within the one before. */
const TH = Object.fromEntries((Object.keys(THUMBS) as (keyof typeof THUMBS)[]).map((n) => {
  const v = (i: number): THREE.Vector3 => new THREE.Vector3(...THUMBS[n][i]!).normalize(), w = [0, 1, 2].map((j) => facing(new THREE.Quaternion(), v(j), v(j + 3)));
  return [n, [w[0]!, w[0]!.clone().invert().multiply(w[1]!), w[1]!.clone().invert().multiply(w[2]!)]];
})) as Record<keyof typeof THUMBS, THREE.Quaternion[]>;
const qA = new THREE.Quaternion(), qB = new THREE.Quaternion();

type Piece = 'body' | 'head' | 'own' | 'pet';
/** One piece of a look: what it was made for, the sculpt once it is here, and whether it is on. */
interface Order<K extends Piece> { key: string; got: Jobs[K]['out'] | null; worn: boolean }

/** When each reaction has swung up, and when it starts to come down (shares of its time). */
const IN: Record<Emote, number> = { smack: 0.27, wave: 0.17, thumbs: 0.17, facepalm: 0.21, cheer: 0.17, shrug: 0.17, point: 0.16, laugh: 0.12 };
const OUT: Record<Emote, number> = { smack: 0.7, wave: 0.8, thumbs: 0.78, facepalm: 0.8, cheer: 0.8, shrug: 0.66, point: 0.76, laugh: 0.82 };
/** How far out a hand on the belly sits, over each outfit. */
const BELLY: Record<AvatarLook['outfit'], number> = { robe: 0.172, leather: 0.168, plate: 0.192, rags: 0.166, cloak: 0.164 };
/** Where the wrist goes to prop up each chin: height on the head, and how far in front of the jaw's hinge. */
const CHIN: Record<AvatarLook['species'], readonly [number, number]> = { human: [-0.23, 0.09], elf: [-0.225, 0.086], orc: [-0.262, 0.112], goblin: [-0.238, 0.128], lizardfolk: [-0.205, 0.125], mushroom: [-0.252, 0.125] };

export class Avatar {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group(); // torso + legs (hidden in first person)
  readonly head = new THREE.Group(); // turns with setHead
  readonly headParts = new THREE.Group(); // hidden in first person
  arms: Arm[] = [];
  private bodyMesh: THREE.SkinnedMesh | null = null;
  private headMesh: THREE.SkinnedMesh | null = null;
  private fpMesh: THREE.SkinnedMesh | null = null;
  private bodyBone = new THREE.Bone();
  /** Everything above the waist hangs from this: shoulders, arms, neck and head all move with it. */
  readonly chest = new THREE.Bone();
  private hb: THREE.Bone[] = [];
  /** The look asked for. It becomes `look` once every piece of it is sculpted. */
  wants: AvatarLook;
  private orders: { [K in Piece]?: Order<K> } = {};
  /** The looks the seated person and your own arms were last dressed for (they are only shown while that is the look). */
  private onSeat: AvatarLook | null = null; private onArms: AvatarLook | null = null;
  private waiting: (() => void)[] = []; private gone = false;
  /** Your photo on the face (look.face): its own texture and material, made per look. */
  private faceMat: THREE.MeshStandardMaterial | null = null;
  private faceMesh: THREE.SkinnedMesh | null = null; private mask: Mask | null = null; private photo = '';
  private pet: PetRig | null = null;
  private headYaw = 0; private headPitch = 0; tYaw = 0; tPitch = 0;
  private speak = 0; speakTarget = 0;
  private emoteName: Emote | null = null; private emoteT = 0; private smacked = false;
  private phase: number;
  /** Called at the moment a smack hits the table. */
  onSmack?: () => void;
  /** How high this race's head sits at rest. */
  get sits(): number { const z = SIZE[this.look.species]; return SEAT[1] + HIP(z) * (WAIST[1] - SEAT[1]) + z.s * (HEAD_Y - WAIST[1]); }
  /** Head height of this seat, and how far its race lifts or lowers your own eyes (a hint only). */
  get eyeY(): number { return this.head.position.y; }
  get eyeShift(): number { return SIZE[this.wants.species].eye; }
  amp = 1;
  /** Hold one face (the model viewer uses this); null lets moods and emotes decide. */
  hold: Partial<Face> | null = null;

  constructor(public look: AvatarLook, seed = 0, public firstPerson = false, private detail = DETAIL.seat) {
    this.phase = seed * 1.7; this.wants = look;
    this.root.add(this.body, this.head); this.head.add(this.headParts); this.body.add(this.bodyBone, this.chest);
    this.head.position.set(0, HEAD_Y, HEAD_Z);
    for (const s of [-1, 1]) { // the rig: groups the game poses, with skin bones that follow them
      const pivot = new THREE.Bone(), elbow = new THREE.Bone(), hand = new THREE.Bone(), fingers = new THREE.Object3D(), index = new THREE.Object3D();
      pivot.position.set(s * REST.S[0], REST.S[1], REST.S[2]); elbow.position.y = -UPPER; hand.position.y = -FORE; elbow.rotation.order = 'XZY';
      pivot.add(elbow); elbow.add(hand); hand.add(fingers, index);
      const sh1 = new THREE.Bone(), sh2 = new THREE.Bone(), dg = Array.from({ length: 15 }, () => new THREE.Bone());
      dg.forEach((b, i) => { b.rotation.order = 'ZXY'; if (i % 3) dg[i - 1]!.add(b); else hand.add(b); }); this.root.add(sh1, sh2, pivot);
      this.arms.push({ pivot, elbow, hand, fingers, index, s, bones: [sh1, sh2, pivot, elbow, hand, ...dg], bend: [0, 0, 0, 0], fan: 0, up: 0 });
    }
    // skin bones follow the rig right before anything is drawn, whoever posed it (this class or the table's dice throw)
    // (then whatever hangs loose swings from where they ended up)
    const up = this.root.updateMatrixWorld; this.root.updateMatrixWorld = (force?: boolean): void => {
      this.follow(); up.call(this.root, force); const S = this.sways;
      if (this.firstPerson) S.own?.step(this.passed, this.still); else { S.body?.step(this.passed, this.still); S.head?.step(this.passed, this.still); } this.passed = 0;
    };
    this.rigFace(); this.dress();
  }

  /** What hangs loose on the body, the head and your own arms; the time it has yet to swing through. */
  private sways: { body?: Sway; head?: Sway; own?: Sway } = {}; private passed = 0; private still = false;
  private bind: { third: ArmFrame; own: ArmFrame } = { third: frameOf(REST), own: frameOf(FP) };
  private qRest: [THREE.Quaternion, THREE.Quaternion] = [new THREE.Quaternion(), new THREE.Quaternion()];
  private follow(): void {
    const own = this.firstPerson;
    for (const a of this.arms) {
      const B = a.bones, sh1 = B[0]!, sh2 = B[1]!, s = a.s;
      qA.copy(a.pivot.quaternion).multiply(qB.copy(this.qRest[s > 0 ? 1 : 0]!).invert());
      sh1.position.copy(a.pivot.position); sh2.position.copy(a.pivot.position); sh1.quaternion.slerpQuaternions(own ? I4 : this.chest.quaternion, qA, 1 / 3); sh2.quaternion.slerpQuaternions(own ? I4 : this.chest.quaternion, qA, 2 / 3); sh1.scale.copy(a.pivot.scale); sh2.scale.copy(a.pivot.scale);
      // fingers: every joint shares the curl, the little finger always a touch ahead; they fan when open and close up in a fist
      const cu = a.fingers.rotation.x;
      for (let i = 0; i < 4; i++) {
        const f = FINGERS[i]!, c0 = (i ? cu : cu + a.index.rotation.x) + a.bend[i]!, k = clamp(c0 / 1.5, 0, 1), c = c0 + 0.035 * i * (1 - k);
        B[5 + i * 3]!.rotation.set(c * 0.86, 0, s * (lerp(f.rest, f.fold, k) + a.fan * (f.splay * 0.9 - f.rest) * (1 - k)));
        B[6 + i * 3]!.rotation.x = Math.max(0.02, 0.05 + c * 1.08); B[7 + i * 3]!.rotation.x = Math.max(0, 0.03 + c * 0.62);
      }
      const cl = smooth((cu - 0.65) / 0.7);
      for (let j = 0; j < 3; j++) { const q = B[17 + j]!.quaternion.slerpQuaternions(TH.rest[j]!, TH.open[j]!, a.fan).slerp(TH.fist[j]!, cl * (1 - a.up)).slerp(TH.up[j]!, a.up); if (s < 0) q.set(q.x, -q.y, -q.z, q.w); }
    }
  }
  /** Finger joints sit where this race's hands were sculpted. */
  private joints(): void {
    const k: HandKind = HANDS[this.look.species], lg = lerp(1, k.long, 0.6), t = thumbAt(k);
    for (const a of this.arms) {
      for (let i = 0; i < 4; i++) { const p = knuckleAt(i, k), l = FINGERS[i]!.len; a.bones[5 + i * 3]!.position.set(a.s * p[0], p[1], p[2]); a.bones[6 + i * 3]!.position.set(0, -l[0] * k.long, 0); a.bones[7 + i * 3]!.position.set(0, -l[1] * k.long, 0); }
      a.bones[17]!.position.set(a.s * t[0], t[1], t[2]); a.bones[18]!.position.set(0, -THUMB.len[0] * lg, 0); a.bones[19]!.position.set(0, -THUMB.len[1] * lg, 0);
    }
  }

  setLook(l: AvatarLook): void { this.wants = l; this.dress(); }
  setFirstPerson(on: boolean): void { this.firstPerson = on; this.dress(); }
  /** Still being sculpted: what shows is an older look, or nothing yet. */
  get fitting(): boolean { return (this.firstPerson ? this.onArms : this.onSeat) !== this.wants; }
  /** Resolves once the look last asked for is on (or this avatar is gone). */
  fitted(): Promise<void> { return this.fitting && !this.gone ? new Promise((r) => { this.waiting.push(r); }) : Promise.resolve(); }

  /** Free what this avatar owns; the workers remember its shapes for a while, for the next one like it. */
  dispose(): void {
    this.gone = true; this.bodyMesh?.geometry.dispose(); this.headMesh?.geometry.dispose(); this.fpMesh?.geometry.dispose();
    this.dropFace(); this.dropPet(); for (const r of this.waiting.splice(0)) r();
  }
  private dropPet(): void { const p = this.pet; if (!p) return; p.root.parent?.remove(p.root); p.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const m of p.own) m.dispose(); this.pet = null; }
  private dropFace(): void { this.faceMat?.map?.dispose(); this.faceMat?.dispose(); this.faceMat = null; if (this.faceMesh) { this.faceMesh.parent?.remove(this.faceMesh); this.faceMesh.geometry.dispose(); this.faceMesh = null; } }

  /** Wrap a face photo right round the front of the head, fading out towards the ears. */
  private addFace(photo: string): void {
    if (!this.mask) return;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = (this.faceMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.75, alphaTest: 0.02 }));
    const img = new Image();
    img.onload = () => {
      if (this.faceMat !== m) return; // the look changed meanwhile
      const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 128, 128);
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createRadialGradient(64, 62, 46, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); tex.needsUpdate = true;
    };
    img.src = photo;
    const M = this.mask!, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(M.pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(M.uv, 2));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(M.si), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(M.sw), 4)); geo.setIndex(M.idx); geo.computeVertexNormals();
    this.faceMesh = new THREE.SkinnedMesh(geo, m); this.faceMesh.frustumCulled = false; this.faceMesh.renderOrder = 1; this.faceMesh.receiveShadow = true;
    this.faceMesh.bind(new THREE.Skeleton(this.hb, this.faceInv), M4([0, HEAD_Y, HEAD_Z])); this.headParts.add(this.faceMesh);
  }

  /** Show the seated person, or just your own arms, whichever this seat needs; nothing that belongs to another look. */
  private show(): void {
    const on = this.firstPerson, seat = !on && this.onSeat === this.look, arms = on && this.onArms === this.look;
    this.body.visible = this.head.visible = seat; if (this.bodyMesh) this.bodyMesh.visible = seat; if (this.fpMesh) this.fpMesh.visible = arms;
    if (this.pet) { this.pet.root.visible = seat || arms; if (this.look.pet !== 'raven' && this.look.pet !== 'wisp') this.pet.root.position.set(on ? -0.46 : -0.36, TABLE_Y, on ? 0.5 : 0.6); } // clear of the next player's tankard
    this.arms.forEach((a) => { const q = quat((on ? this.bind.own : this.bind.third).Mu); if (a.s < 0) q.set(q.x, -q.y, -q.z, q.w); this.qRest[a.s > 0 ? 1 : 0]!.copy(q); });
    this.joints();
  }
  private skinned(part: 'body' | 'head' | 'own', c: Cast, bones: THREE.Bone[], inv: THREE.Matrix4[], at: THREE.Matrix4): THREE.SkinnedMesh {
    const S = (this.sways[part] = new Sway(c.loose, bones, inv, at.elements[13]!, at.elements[14]!)), g = unbake(c.mesh), m = new THREE.SkinnedMesh(g, clayMat()), sk = new THREE.Skeleton(S.bones, S.inv); m.receiveShadow = true; m.frustumCulled = false; m.bind(sk, at);
    const sg = shadowShape(g, c.shade), sh = new THREE.SkinnedMesh(sg, shadowMat()); sh.castShadow = true; sh.frustumCulled = false; sh.bind(sk, at); m.add(sh); g.addEventListener('dispose', () => sg.dispose()); return m;
  }
  private bodyBones(): THREE.Bone[] { return [this.bodyBone, ...this.arms.find((a) => a.s > 0)!.bones, ...this.arms.find((a) => a.s < 0)!.bones, this.chest]; }

  /** Order one piece unless it is here or on its way; anything ordered for a look nobody wants any more is dropped. */
  private order<K extends Piece>(k: K, key: string, o: Jobs[K]['in']): void {
    const all = this.orders as Partial<Record<Piece, Order<Piece>>>; if (all[k]?.key === key) return;
    const n: Order<Piece> = (all[k] = { key, got: null, worn: false }), live = (): boolean => !this.gone && all[k] === n && this.needs().includes(k);
    void sculpt(k, o, live).then((r) => { if (this.gone || all[k] !== n) return; if (!r) { delete all[k]; return; } n.got = r; this.dress(); });
  }
  private needs(): Piece[] { return this.firstPerson ? ['own', 'pet'] : ['body', 'head', 'pet']; }
  /** Order what the wanted look still lacks; once all of it is here, put it on in one go. */
  private dress(): void {
    const L = this.wants, photo = isFace(L.face), look: AvatarLook = { ...L, name: '', face: photo ? 'photo' : undefined }, cloth = `${L.species}|${L.skin}|${L.outfitColor}|${L.trimColor}`, O = this.orders;
    if (this.firstPerson) this.order('own', `${cloth}|${L.outfit}`, { look });
    else { this.order('body', `${cloth}|${L.outfit}|${L.hat === 'hood'}`, { look, detail: this.detail }); this.order('head', `${cloth}|${L.eyes}|${L.hat}|${photo}|${scarfed(L)}`, { look, detail: this.detail }); }
    const petDetail = DETAIL.pet * (this.detail < 1.3 ? 0.7 : 1);
    if (L.pet !== 'none') this.order('pet', L.pet, { pet: L.pet, detail: petDetail }); else if (O.pet?.key !== 'none') O.pet = { key: 'none', got: [], worn: false };
    if (this.needs().some((k) => !O[k]?.got)) { this.show(); return; }

    const own = O.own, body = O.body, head = O.head, pet = O.pet!; this.look = L;
    if (this.firstPerson) {
      if (!own!.worn) {
        own!.worn = true; const r = own!.got!; this.bind.own = r.frame;
        if (this.fpMesh) { this.root.remove(this.fpMesh); this.fpMesh.geometry.dispose(); }
        this.fpMesh = this.skinned('own', r, this.bodyBones(), binds(r.frame, L), new THREE.Matrix4()); this.root.add(this.fpMesh);
      }
      this.onArms = L;
    } else {
      if (!body!.worn) {
        body!.worn = true; const r = body!.got!; this.bind.third = r.frame;
        if (this.bodyMesh) { this.root.remove(this.bodyMesh); this.bodyMesh.geometry.dispose(); }
        this.bodyMesh = this.skinned('body', r, this.bodyBones(), binds(r.frame, L), new THREE.Matrix4()); this.root.add(this.bodyMesh);
      }
      const face = photo ? L.face! : '', turned = !head!.worn;
      if (turned) {
        head!.worn = true; const r = head!.got!; this.mask = r.mask;
        if (this.headMesh) { this.headParts.remove(this.headMesh); this.headMesh.geometry.dispose(); }
        this.rigFace(); this.headMesh = this.skinned('head', r, this.hb, this.faceInv, M4([0, HEAD_Y, HEAD_Z])); this.headParts.add(this.headMesh);
      }
      if (turned || face !== this.photo) { this.photo = face; this.dropFace(); if (face) this.addFace(face); }
      this.onSeat = L;
    }
    if (!pet.worn) { pet.worn = true; this.dropPet(); this.pet = replay(pet.got!, () => buildPet(L.pet, petDetail)); if (this.pet) this.root.add(this.pet.root); }
    if (this.pet) {
      const p = this.pet.root;
      if (L.pet === 'raven') { this.perch = [0.205, { robe: 1.183, leather: 1.203, plate: 1.222, rags: 1.18, cloak: 1.195 }[L.outfit], -0.012]; p.rotation.y = -0.25; } else if (L.pet !== 'wisp') { p.rotation.y = 0.5; p.scale.setScalar(1.05); }
    }
    this.show(); for (const r of this.waiting.splice(0)) r();
  }
  private perch: [number, number, number] = [0, 0, 0];
  private faceInv: THREE.Matrix4[] = [];
  /** Face bones for this species, and their resting places. */
  private rigFace(): void {
    const sp = SPEC[this.look.species], e = sp.eye;
    for (const b of this.hb) b.parent?.remove(b);
    this.hb = Array.from({ length: HEAD_BONES }, () => new THREE.Bone());
    const at: Partial<Record<number, [number, number, number]>> = { [HB.jaw]: [0, sp.jaw.y, sp.jaw.z] };
    for (const [l, s] of [[0, 1], [1, -1]] as const) {
      at[HB.browL + l] = [s * sp.brow[0], sp.brow[1], sp.brow[2]]; at[HB.cornerL + l] = [s * sp.mouth.w, sp.mouth.y, sp.mouth.z - 0.01]; at[HB.earL + l] = [s * sp.ear[0], sp.ear[1], sp.ear[2]];
      for (const b of [HB.lidUL, HB.lidDL, HB.eyeL]) at[b + l] = [s * e.x, e.y, e.z];
      for (const b of [HB.lidUL, HB.lidDL]) this.hb[b + l]!.rotation.set(0, e.yaw * s, e.tilt * s, 'YZX'); // hinged through the eye's corners
      this.hb[HB.eyeL + l]!.rotation.order = 'YXZ';
    }
    this.faceInv = this.hb.map((b, i) => {
      const p = at[i] ?? [0, 0, 0]; b.position.set(...p);
      if (i === HB.neck) { this.body.add(b); return M4(NECK).invert(); }
      if (i === HB.low) { this.body.add(b); return M4(WAIST).invert(); }
      this.headParts.add(b); return M4([0, HEAD_Y, HEAD_Z]).multiply(M4(p, b.quaternion)).invert();
    });
    this.base = this.hb.map((b) => b.position.clone());
  }
  private base: THREE.Vector3[] = [];

  emote(e: Emote): void { this.emoteName = e; this.emoteT = 0; this.smacked = false; }
  get busy(): boolean { return this.emoteName !== null; }

  // per-frame scratch (no allocation in update)
  private pose: [Pose, Pose] = [newPose(), newPose()]; private goal: [Pose, Pose] = [newPose(), newPose()]; private going: [number, number] = [0, 0];
  /** The elbow bends first and straightens last, so a hand clears the table; the wrist trails; `raise` lifts a resting hand off the felt. */
  private goE: [number, number] = [0, 0]; private goH: [number, number] = [0, 0]; private raise: [number, number] = [0, 0];
  private fid: { kind: 'tap' | 'lean' | 'chin' | 'roll' | 'none'; t: number; dur: number; next: number } = { kind: 'none', t: 0, dur: 1, next: 2 };
  private fx: Face = face(); private want: Face = face();
  private blink = { t: 1, next: 2 }; private gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 1 }; private mood = { v: 0, next: 5 };
  private turn = 0; private p1 = new THREE.Vector3(); private p2 = new THREE.Vector3(); private p3 = new THREE.Vector3(); private p4 = new THREE.Vector3(); private q1 = new THREE.Quaternion(); private q2 = new THREE.Quaternion();

  /** Where a sculpted point of the chest is now (in the seat's own space). */
  private onChest(x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    return out.set(x - WAIST[0], y - WAIST[1], z - WAIST[2]).multiplyScalar(SIZE[this.look.species].s).applyQuaternion(this.chest.quaternion).add(this.chest.position);
  }
  /** An arm at rest: the hand stays planted on the felt and the elbow gives as the shoulder moves. */
  private planted(o: Pose, a: Arm): void {
    const z = SIZE[this.look.species], b = this.bind.third, l = UPPER * z.s, s = a.s;
    byAngle(o, s, REST.sx, REST.sz, REST.ex, REST.ez, 0, REST.hx, REST.hy, REST.hz); o.cu = o.ix = REST.curl; o.th = o.sp = 0; const lift = this.raise[s > 0 ? 1 : 0]!;
    const hand = this.q1.copy(o.u).multiply(o.e).multiply(o.h);
    const to = this.p1.set(s * b.W[0] * lerp(1, z.s, 0.6), TABLE_Y + (b.W[1] - TABLE_Y - 0.011) * z.s + lift, b.W[2] + z.f * 0.25).sub(a.pivot.position), d = clamp(to.length(), 0.1, l * 1.985);
    const c = clamp((d * d) / (2 * l * l) - 1, -1, 1), ex = -Math.acos(clamp(c / Math.cos(REST.ez), -1, 1));
    o.e.setFromEuler(E3.set(ex, 0, s * REST.ez, 'XZY'));
    const now = this.p2.copy(DOWN).applyQuaternion(o.e).add(DOWN).applyQuaternion(o.u).normalize(); to.normalize();
    o.u.premultiply(qT.setFromUnitVectors(now, to)); if (z.el) o.u.premultiply(qT.setFromAxisAngle(to, s * z.el));
    o.h.copy(qT.copy(o.u).multiply(o.e).invert()).multiply(hand); if (lift) o.h.multiply(qT.setFromAxisAngle(AX, -lift * 3.5));
  }

  /** Fingers give way to the table: any that would sink into the felt opens until its tip lies on it. */
  private onFelt(a: Arm): void {
    const k = HANDS[this.look.species], sc = a.pivot.scale.x, q = this.q1.copy(a.pivot.quaternion), w = this.p1.copy(a.pivot.position);
    w.addScaledVector(this.p2.copy(DOWN).applyQuaternion(q), UPPER * sc); q.multiply(a.elbow.quaternion); w.addScaledVector(this.p2.copy(DOWN).applyQuaternion(q), FORE * sc); q.multiply(a.hand.quaternion);
    if (w.z < 0.31 || w.y > TABLE_Y + 0.25) return;
    const rx = 2 * (q.x * q.y + q.w * q.z), ry = 1 - 2 * (q.x * q.x + q.z * q.z), rz = 2 * (q.y * q.z - q.w * q.x); // how high each of the hand's own axes climbs
    for (let i = 0; i < 4; i++) {
      const f = FINGERS[i]!, b = knuckleAt(i, k), base = (i ? a.fingers.rotation.x : a.fingers.rotation.x + a.index.rotation.x) + a.bend[i]!, floor = TABLE_Y + f.r * k.fat * 0.8 * sc;
      const tip = (c0: number): number => { const h = clamp(c0 / 1.5, 0, 1), c = c0 + 0.035 * i * (1 - h), sp = a.s * lerp(f.rest, f.fold, h); let y = w.y + sc * (rx * a.s * b[0] + ry * b[1] + rz * b[2]), an = c * 0.86; for (let j = 0; j < 3; j++) { if (j) an += j === 1 ? Math.max(0.02, 0.05 + c * 1.08) : Math.max(0, 0.03 + c * 0.62); y += sc * f.len[j]! * k.long * (j === 2 ? 0.8 : 1) * (Math.cos(an) * (rx * Math.sin(sp) - ry * Math.cos(sp)) - Math.sin(an) * rz); } return y; };
      if (base > 1.1 || tip(base) >= floor) continue; let lo = -0.45, hi = base; if (tip(lo) < floor) { a.bend[i]! += lo - base; continue; }
      for (let n = 0; n < 9; n++) { const m = (lo + hi) / 2; if (tip(m) >= floor) lo = m; else hi = m; } a.bend[i]! += lo - base;
    }
  }
  /** Bend an arm so its wrist gets to a point, the elbow falling towards `pole`; the hand is then turned within `q`. */
  private reachTo(o: Pose, a: Arm, at: THREE.Vector3, q: THREE.Quaternion, fingers: readonly number[], back: readonly number[], pole: readonly number[]): void {
    const l = UPPER * SIZE[this.look.species].s, s = a.s, to = this.p1.copy(at).sub(a.pivot.position), d = clamp(to.length(), 0.12, l * 1.98); to.normalize();
    const c = d / 2 / l, h = Math.sqrt(1 - c * c), p = this.p2.set(pole[0]! * s, pole[1]!, pole[2]!); p.addScaledVector(to, -p.dot(to)).normalize();
    const up = [(to.x * c + p.x * h) * s, to.y * c + p.y * h, to.z * c + p.z * h], fore = [(to.x * c - p.x * h) * s, to.y * c - p.y * h, to.z * c - p.z * h];
    byAim(o, s, up, fore, back); o.h.copy(this.q1.copy(o.u).multiply(o.e).invert()).multiply(facing(this.q2, this.p2.set(fingers[0]! * s, fingers[1]!, fingers[2]!).normalize().clone(), this.p3.set(back[0]! * s, back[1]!, back[2]!)).premultiply(q));
  }
  /** The same, to a place on the head (x is towards the arm's own side). */
  private toHead(o: Pose, a: Arm, at: readonly number[], fingers: readonly number[], back: readonly number[], pole: readonly number[]): void {
    const H = this.head; this.reachTo(o, a, this.p4.set(at[0]! * a.s, at[1]!, at[2]!).multiplyScalar(H.scale.x).applyQuaternion(H.quaternion).add(H.position), H.quaternion, fingers, back, pole);
  }

  update(dt: number, t: number, reduced: boolean): void {
    const k = damp(8, dt), Z = SIZE[this.look.species], hip = HIP(Z), own = this.firstPerson; this.passed += dt; this.still = reduced;
    this.headYaw = lerp(this.headYaw, this.tYaw, k); this.headPitch = lerp(this.headPitch, this.tPitch, k);
    this.speak = lerp(this.speak, this.speakTarget, damp(14, dt));
    const calm = reduced ? 0.35 : 1, breathe = reduced ? 0 : Math.sin(t * 1.5 + this.phase);

    // idle fidgets: a slow sway always, and every few seconds a small gesture (not while emoting)
    const F = this.fid;
    if (this.emoteName) { F.kind = 'none'; F.next = Math.max(F.next, 1.5); }
    else if (F.kind === 'none') {
      F.next -= dt;
      if (F.next <= 0) { const r = Math.random(); F.kind = own ? 'tap' : r < 0.35 ? 'tap' : r < 0.6 ? 'lean' : r < 0.8 ? 'chin' : 'roll'; F.t = 0; F.dur = F.kind === 'chin' ? 2.8 : F.kind === 'lean' ? 3 : 1.8; }
    } else { F.t += dt / F.dur; if (F.t >= 1) { F.kind = 'none'; F.next = 4 + Math.random() * 6; } }
    const fw = F.kind === 'none' ? 0 : smooth(F.t / 0.24) * (1 - smooth((F.t - 0.74) / 0.26)) * calm;

    const G = this.goal, W = this.want, go = this.going; go[0] = go[1] = this.raise[0] = this.raise[1] = 0; for (const q of FKEYS) W[q] = CALM[q]; W.sm += this.mood.v;
    // the trunk: lean (forward +), roll (its +x side up +), twist, lift; head: hp (down +), hy, hr
    let hp = 0, hy = 0, hr = 0, lean = 0, roll = 0, twist = 0, lift = 0, shrug = 0, hop = 0, tap = 0;
    const fist = (o: Pose, cu: number, ix = cu, th = 0, sp = 0): void => { o.cu = cu; o.ix = ix; o.th = th; o.sp = sp; };
    let lag = 0, drag = 0;
    if (this.emoteName) {
      const E = this.emoteName; this.emoteT += dt / (EMOTE_TIME[E] * (reduced ? 0.8 : 1));
      const p = this.emoteT, A = this.amp, R = 1, L = 0, sR = 1, sL = -1, up1 = IN[E], dn = OUT[E], env = (q: number): number => smooth(q / up1) * (1 - smooth((q - dn) / (0.97 - dn))) * A, w = env(p);
      const ring = (at: number, f: number, d: number): number => (p > at ? Math.exp(-d * (p - at)) * Math.sin(f * (p - at)) : 0), step = (a: number, b: number): number => smooth((p - a) / (b - a));
      lag = 0.03;
      for (const q of FKEYS) W[q] = lerp(W[q], FACES[E][q], Math.min(1, w * 1.3));
      switch (E) {
        case 'smack': { // wind up, drive the palm down with the whole trunk behind it, and let the table answer
          const hit = 0.44, d = clamp((p - 0.33) / (hit - 0.33), 0, 1), fall = d * d, up = step(0, 0.27), g = G[R], hold = 1 - step(0.7, 1);
          if (own) byAim(g, sR, [0.25, -0.2, 0.9], [0.02, 0.95, 0.3], [0.05, 0.2, -1], -0.3); else byAim(g, sR, [0.52, 0.1, 0.62], [0.02, 0.97, 0.12], [0.1, 0.1, -1], -0.3); fist(g, 0.08, 0.04, 0, 0.35);
          go[R] = up * (1 - fall) * A; lag = 0; const jolt = p > hit ? Math.exp(-13 * (p - hit)) : 0, ringing = Math.abs(ring(hit, 34, 11));
          this.raise[R] = 0.02 * ringing * A; this.raise[L] = 0.016 * Math.abs(ring(hit + 0.015, 30, 12)) * A;
          lean = (-0.03 * up * (1 - fall) + 0.115 * fall * hold + 0.06 * jolt) * A; twist = (0.13 * up * (1 - fall) - 0.05 * fall * hold) * A; roll = (0.05 * up * (1 - fall) - 0.03 * jolt) * A; shrug = 0.012 * up * (1 - fall) * A + 0.012 * jolt * A;
          hp = (-0.05 * up * (1 - fall) + 0.05 * fall * hold + 0.12 * jolt) * A; hop = 0.02 * ringing * A; if (!this.smacked && p > hit) { this.smacked = true; this.onSmack?.(); } break;
        }
        case 'wave': { // one hand: the elbow stays low and bent, the forearm rocks from it and the wrist trails behind
          const a = clamp((p - 0.13) / 0.72, 0, 1) * Math.PI * 6.6, r = Math.sin(a) * 0.36, late = Math.sin(a - 0.8) * 0.24, g = G[L];
          if (own) byAim(g, sL, [0.3, -0.55, 0.8], [0.05 + r, 0.9, 0.5], [0.05, 0.3, -1], -0.06, late); else byAim(g, sL, [0.64 + 0.05 * r, -0.52, 0.56], [0.14 + r, 0.96, 0.24], [0.05, 0, -1], -0.06, late); fist(g, 0.05 + 0.05 * late, 0.0, 0, 0.75); go[L] = w;
          roll = -0.045 * w; twist = -0.05 * w; lean = 0.02 * w; hr = (-0.09 + 0.03 * Math.sin(a * 0.5)) * w; hp = -0.04 * w; break;
        }
        case 'cheer': { // both fists pumped from bent elbows, one a beat behind the other
          const a = clamp((p - 0.1) / 0.75, 0, 1) * Math.PI * 2 * 3; let sum = 0;
          for (const i of [R, L]) {
            const s = i ? sR : sL, b = 0.5 - 0.5 * Math.cos(a - (i ? 0 : 0.55)); sum += b * 0.5;
            if (own) byAim(G[i], s, [0.3, lerp(-0.62, -0.3, b), 0.78], [-0.08, 0.88, lerp(0.62, 0.4, b)], [0.4, 0.3, -0.85]); else byAim(G[i], s, [lerp(0.74, 0.66, b), lerp(-0.42, 0.3, b), lerp(0.5, 0.42, b)], [lerp(0.1, -0.16, b), 1, lerp(0.42, 0.1, b)], [0.5, 0.05, -0.85], lerp(0.12, -0.1, b)); fist(G[i], 1.55); go[i] = w;
          }
          lift = 0.02 * sum * w; lean = (0.03 - 0.045 * sum) * w; roll = 0.025 * Math.sin(a * 0.5) * w; hp = (-0.08 - 0.12 * sum) * w; hop = 0.022 * sum * w; break;
        }
        case 'thumbs': { // the fist comes up, the thumb springs out as it is pushed forward, then two small nods of agreement
          const out = step(0.12, 0.25), pop = out + 0.35 * ring(0.23, 20, 9), nod = Math.sin(clamp((p - 0.4) / 0.34, 0, 1) * Math.PI * 4) * (1 - step(0.7, 0.8)), g = G[R];
          byAim(g, sR, [lerp(0.42, 0.3, pop), lerp(-0.86, -0.72, pop), lerp(0.3, 0.62, pop)], [lerp(-0.22, -0.12, pop), lerp(0.75, 0.42, pop) + 0.05 * nod, lerp(0.6, 0.9, pop)], [1, 0.1, 0.05], 0.05 * nod, -0.12 * pop); fist(g, 1.55, 1.6, step(0.13, 0.24)); go[R] = w;
          lean = (0.045 * pop + 0.008 * nod) * w; twist = -0.06 * pop * w; roll = 0.015 * w; hp = (-0.03 + 0.07 * nod) * w; hr = 0.09 * w; break;
        }
        case 'facepalm': { // the head comes down to meet the hand, shakes slowly in it, and the breath goes out of the shoulders
          const meet = step(0.08, 0.23), no = Math.sin(clamp((p - 0.34) / 0.42, 0, 1) * Math.PI * 4) * (1 - step(0.7, 0.8)), g = G[R]; drag = step(0.34, 0.8);
          if (own) byAim(g, sR, [0.02, -0.5, 0.86], [-0.42, 0.9, -0.05 - 0.1 * drag], [0, 0.15, 1]); fist(g, 0.2 + 0.08 * drag, 0.14 + 0.08 * drag, 0, 0.3); go[R] = w;
          lean = (0.05 * meet + 0.035 * drag) * w; hp = (0.24 * meet + 0.07 * drag + 0.05 * ring(0.23, 24, 12)) * w; hy = (0.1 * no - 0.03) * w; hr = 0.04 * no * w; shrug = (0.014 * step(0.06, 0.2) - 0.026 * drag) * w; roll = 0.02 * w; break;
        }
        case 'shrug': { // shoulders first, then the forearms swing out and the palms roll open; a second, smaller lift; then it all drops
          const lift2 = 1 - 0.35 * step(0.3, 0.44) + 0.3 * step(0.46, 0.56) - 0.25 * step(0.6, 0.76);
          for (const i of [R, L]) { const s = i ? sR : sL, q = lift2 + (i ? 0 : 0.06 * Math.sin(p * 9)); byAim(G[i], s, own ? [0.3, -0.72, 0.62] : [0.2, -0.95, 0.22], own ? [0.25, 0.35 + 0.12 * q, 0.85] : [0.44 + 0.06 * q, 0.12 + 0.16 * q, 0.84], [-0.15, -1, 0.25], -0.18 * q); fist(G[i], 0.26, 0.12, 0, 0.6); go[i] = w; }
          this.raise[R] = this.raise[L] = 0.2 * w * (1 - w); lag = p < 0.5 ? 0.045 : 0.012; shrug = 0.04 * lift2 * w; hr = 0.17 * w; hp = (-0.03 + 0.03 * lift2) * w; hy = 0.05 * w; lean = -0.015 * w; roll = -0.02 * w; break;
        }
        case 'point': { // draw the hand back, jab it out with the shoulder behind it, then once more for good measure
          const e = step(0.15, 0.27) * (1 - 0.45 * step(0.42, 0.5) + 0.45 * step(0.5, 0.58)) + 0.16 * ring(0.26, 24, 10) + 0.12 * ring(0.57, 24, 10), g = G[R];
          byAim(g, sR, [lerp(0.4, 0.2, e), lerp(-0.82, -0.36, e), lerp(0.4, 0.92, e)], [lerp(-0.16, -0.1, e), lerp(0.42, 0.06, e), lerp(0.9, 1, e)], [0.5, 0.86, 0.1], lerp(0.12, -0.04, e)); lag = 0.012; fist(g, 1.5, 0.04 + 0.1 * (1 - e)); go[R] = w;
          twist = lerp(0.05, -0.11, e) * w; lean = lerp(-0.01, 0.07, e) * w; hp = 0.04 * e * w; hr = -0.04 * w; break;
        }
        case 'laugh': { // rocks back with a hand on the belly, doubles over, slaps the table, and runs out of breath
          const a = p * EMOTE_TIME.laugh * Math.PI * 4.4, b1 = step(0.05, 0.14) * (1 - step(0.34, 0.46)), b2 = step(0.42, 0.52) * (1 - step(0.72, 0.92)), ha = Math.abs(Math.sin(a)), sh = ha * (b1 + b2), slap = p > 0.47 && p < 0.77 ? Math.max(0, Math.sin(((p - 0.47) / 0.3) * Math.PI * 6)) : 0;
          fist(G[R], 0.3, 0.22, 0, 0.15); if (own) byAim(G[R], sR, [0.2, -0.9, 0.3], [-0.7, 0.05, 0.6], [0.2, 0.5, 0.9]); go[R] = w; this.raise[L] = 0.1 * slap * A; this.raise[R] = 0.24 * w * (1 - w); lag = 0.035;
          lift = 0.007 * sh * A; shrug = (0.018 * sh + 0.008 * (b1 + b2)) * A; lean = (-0.03 * b1 + 0.15 * b2 + 0.03 * sh * b2 + 0.012 * sh) * w; roll = 0.025 * Math.sin(a * 0.25) * w; hp = (-0.32 * b1 + 0.1 * b2 + 0.07 * sh) * w; hr = 0.07 * Math.sin(a * 0.25 + 0.6) * w; hop = 0.01 * sh * A;
          W.jaw = lerp(W.jaw, 0.3 + 0.35 * (b1 + b2) + 0.35 * ha, w); break;
        }
      }
      for (const i of [0, 1] as const) { this.goE[i] = go[i] && lag ? Math.max(env(p + lag), env(p - lag)) : go[i]; this.goH[i] = go[i] && lag ? env(p - lag * 1.7) : go[i]; }
      if (p >= 1) this.emoteName = null;
    } else if (fw > 0) {
      if (F.kind === 'lean') { lean = 0.1 * fw; hp = 0.03 * fw; W.br += 0.4 * fw; }
      else if (F.kind === 'chin') { byAngle(G[0], -1, -0.72, -0.14, -2.12, -0.62, 0.7, 0.1, 0.5); fist(G[0], 1.35); go[0] = fw; lean = 0.05 * fw; roll = 0.02 * fw; hr = 0.1 * fw; hp = 0.03 * fw; W.sl -= 0.4 * fw; W.br += 0.3 * fw; }
      else if (F.kind === 'roll') { const q = Math.sin(F.t * Math.PI * 2) * fw; hr = q * 0.11; roll = q * 0.028; shrug = 0.012 * fw; }
      else tap = fw;
      this.goE[0] = this.goH[0] = go[0]; this.goE[1] = this.goH[1] = go[1];
    }

    // hips, then chest: one slow shift of weight carries shoulders, neck and head together
    this.turn = lerp(this.turn, clamp(this.headYaw * 0.14, -0.1, 0.1), damp(3.5, dt));
    lean += (0.008 * Math.sin(t * 0.31 + this.phase) + 0.004 * breathe) * calm; roll += 0.014 * Math.sin(t * 0.37 + this.phase) * calm; twist += this.turn + 0.012 * Math.sin(t * 0.23 + this.phase * 2) * calm;
    const C = this.chest, B0 = this.bodyBone; B0.position.set(SEAT[0], SEAT[1], SEAT[2] + Z.f); B0.scale.setScalar(hip);
    C.position.set(0, SEAT[1] + hip * (WAIST[1] - SEAT[1]) + lift + 0.0015 * breathe, Z.f); C.quaternion.setFromEuler(E3.set(lean, twist, roll, 'YXZ')); C.scale.set(Z.s * (1 + 0.004 * breathe), Z.s, Z.s * (1 + 0.011 * breathe));
    // the neck takes part of every turn of the head, and the head rides on it
    const qh = this.head.quaternion.setFromEuler(E3.set(clamp(this.headPitch, -0.9, 0.6) * -1 + hp, this.headYaw + hy, hr, 'YXZ')).premultiply(this.q2.slerpQuaternions(I4, C.quaternion, 0.5));
    const n = this.hb[HB.neck]!, lo = this.hb[HB.low]!; n.quaternion.slerpQuaternions(C.quaternion, qh, 0.42); this.onChest(NECK[0], NECK[1], NECK[2], n.position); n.scale.setScalar(Z.s);
    this.head.position.set(0, HEAD_Y - NECK[1], HEAD_Z - NECK[2]).multiplyScalar(Z.s).applyQuaternion(n.quaternion).add(n.position); this.head.position.y -= shrug * 0.35; this.head.scale.setScalar(Z.head);
    lo.position.copy(C.position); lo.quaternion.copy(C.quaternion); lo.scale.copy(C.scale);

    this.root.position.y = own ? lift : 0;
    for (const a of this.arms) {
      const i = a.s > 0 ? 1 : 0, p = this.pose[i]!, g = G[i]!, w = go[i]!, chin = !this.emoteName && F.kind === 'chin' && i === 0;
      if (own) { a.pivot.position.set(a.s * FP.S[0], FP.S[1] + lift + shrug, FP.S[2]); a.pivot.scale.setScalar(1); byAngle(p, a.s, FP.sx, FP.sz, FP.ex, FP.ez, 0, FP.hx, FP.hy, FP.hz); if (this.raise[i]) p.u.premultiply(qT.setFromAxisAngle(AX, -this.raise[i]! * 2)); fist(p, FP.curl); }
      else { this.onChest(a.s * REST.S[0], REST.S[1], REST.S[2], a.pivot.position); a.pivot.position.y += shrug; a.pivot.scale.setScalar(Z.s); this.planted(p, a); }
      if (w > 0 && !own && this.emoteName === 'facepalm') this.toHead(g, a, [0.052, -0.072 - 0.03 * drag, SPEC[this.look.species].mouth.z + 0.058], [-0.4, 0.9, -0.12], [0.08, 0.1, 1], [0.75, -1, 0.3]);
      if (w > 0 && !own && this.emoteName === 'laugh' && i) this.reachTo(g, a, this.onChest(0.085, 0.85 + 0.1 * (1 - w), BELLY[this.look.outfit] + 0.012 * (1 - w), this.p4), C.quaternion, [-1, -0.16, -0.1], [-0.1, 0.12, 1], [1, -0.5, -0.1]);
      if (w > 0 && chin) this.toHead(g, a, [0.05, CHIN[this.look.species][0], SPEC[this.look.species].jaw.z + CHIN[this.look.species][1]], [-0.25, 0.95, 0.1], [0.6, -0.1, 0.75], [0.6, -1, 0.3]);
      if (w > 0) { const e = this.goE[i]!, h = this.goH[i]!; p.u.slerp(g.u, w); p.e.slerp(g.e, e); p.h.slerp(g.h, h); p.cu = lerp(p.cu, g.cu, h); p.ix = lerp(p.ix, g.ix, h); p.th = g.th * h; p.sp = g.sp * h; }
      a.pivot.quaternion.copy(p.u); a.elbow.quaternion.copy(p.e); a.hand.quaternion.copy(p.h); a.fingers.rotation.x = p.cu; a.index.rotation.x = p.ix - p.cu; a.up = p.th; a.fan = p.sp;
      // fingers are never quite still, and drum one after another when bored
      for (let q = 0; q < 4; q++) a.bend[q] = 0.018 * Math.sin(t * 0.9 + q * 0.8 + a.s + this.phase) * calm - (i && tap > 0 ? Math.max(0, Math.sin(F.t * Math.PI * 9 + q * 0.75)) * 0.34 * tap : 0);
      if (!own) this.onFelt(a);
    }
    if (this.pet) {
      const r = this.pet.root; animatePet(this.pet, t, this.phase, calm);
      if (this.pet.kind === 'wisp') r.position.set(-0.3 * Math.max(1, Z.s), this.head.position.y + 0.05 + Math.sin(t * 1.3 + this.phase) * 0.03 * calm, 0.05 + Z.f);
      else if (this.pet.kind === 'raven') { this.onChest(this.perch[0], this.perch[1], this.perch[2], r.position); r.position.y += shrug + hop; }
    }
    if (!own) this.moveFace(dt, t, reduced, damp(14, dt));
  }

  private moveFace(dt: number, t: number, reduced: boolean, k: number): void {
    const X = this.fx, W = this.want, sp = SPEC[this.look.species], e = sp.eye, h = this.hb, b0 = this.base;
    if (this.faceMesh) W.shut = 1;
    if (this.hold) { for (const q of FKEYS) W[q] = this.hold[q] ?? 0; if (this.faceMesh) W.shut = 1; }
    for (const q of FKEYS) X[q] = lerp(X[q], W[q], k);
    // blinks, small moods, eyes that wander and lead the head round
    const B = this.blink; B.next -= dt; if (B.next <= 0) { B.t = 0; B.next = 1.8 + Math.random() * 4.2; } if (B.t < 1) B.t = Math.min(1, B.t + dt / 0.17);
    const bl = B.t < 1 ? Math.sin(B.t * Math.PI) ** 0.7 : 0;
    this.mood.next -= dt; if (this.mood.next <= 0) { this.mood.next = 3 + Math.random() * 6; this.mood.v = Math.random() < 0.4 ? 0.45 : Math.random() < 0.3 ? -0.18 : 0; }
    const G = this.gaze; G.next -= dt; if (G.next <= 0) { G.next = 0.5 + Math.random() * 2.4; const a = reduced ? 0.4 : 1; G.tx = (Math.random() - 0.5) * 0.34 * a; G.ty = (Math.random() - 0.62) * 0.2 * a; if (this.hold) G.tx = G.ty = 0; }
    const lead = clamp((this.tYaw - this.headYaw) * 0.9, -0.4, 0.4); G.x = lerp(G.x, G.tx + lead, damp(26, dt)); G.y = lerp(G.y, G.ty, damp(26, dt));
    const wide = clamp(X.br, 0, 1) * 0.1 + clamp(-X.sl, 0, 1) * -0.06, talk = this.speak * (0.55 + 0.45 * Math.sin(t * 19 + 2 * Math.sin(t * 7.3)));
    const jaw = -sp.open + 0.3 * Math.max(X.jaw, talk * 0.75); h[HB.jaw]!.rotation.x = jaw;
    for (const [l, s] of [[0, 1], [1, -1]] as const) {
      const sh = Math.max(clamp(X.shut, 0, 1), bl, s < 0 ? X.wink : 0), up = e.up + e.down * 0.62;
      h[HB.lidUL + l]!.rotation.x = lerp(-wide + clamp(-G.y, -0.2, 0.3) * 0.55, up, sh); h[HB.lidDL + l]!.rotation.x = -lerp(clamp(X.sq, 0, 1) * 0.16 + Math.max(0, X.sm) * 0.06, e.down * 0.38, sh);
      h[HB.eyeL + l]!.rotation.set(-G.y, G.x, 0);
      const br = h[HB.browL + l]!; br.position.copy(b0[HB.browL + l]!); br.position.y += 0.0085 * X.br - 0.003 * sh * (1 - X.br); br.position.z += 0.0015 * X.br; br.rotation.z = -s * 0.24 * X.sl; br.position.x -= s * 0.003 * Math.max(0, -X.sl);
      const co = h[HB.cornerL + l]!; co.position.copy(b0[HB.cornerL + l]!); const ha = Math.max(0, jaw + sp.open) * clamp(X.sm, 0, 1); co.position.y += 0.0115 * X.sm - 0.012 * Math.max(0, jaw + sp.open) * (1 - clamp(X.sm, 0, 1)) + 0.038 * ha; co.position.x += s * (0.006 * X.sm + 0.016 * ha); co.position.z -= 0.004 * Math.max(0, X.sm);
      h[HB.earL + l]!.rotation.set(0, 0, s * (0.09 * X.br - 0.12 * Math.max(0, -X.sl) + 0.02 * Math.sin(t * 0.9 + this.phase + l)));
    }
  }
}

/** Sculpt someone ahead of time: the workers remember the shapes, so sitting them down later takes a moment. */
export function presculpt(L: AvatarLook, own: boolean): void {
  const look: AvatarLook = { ...L, name: '', face: isFace(L.face) ? 'photo' : undefined };
  if (own) void sculpt('own', { look }); else { void sculpt('body', { look, detail: DETAIL.seat }); void sculpt('head', { look, detail: DETAIL.seat }); }
}

/** Free everything shared by avatars (the Table owns this at the end). */
export function disposeAvatarShared(): void { closeStudio(); disposeClay(); disposePets(); clearMeshCache(); }
