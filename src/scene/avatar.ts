// A seated table avatar built from an AvatarLook: species head, eyes, hat, outfit, pet; arms that rest on the table
// and play emotes; a head that turns smoothly; idle breathing; a mouth that opens with voice level.
import * as THREE from 'three';
import type { AvatarLook, Emote } from '../core/types';
import { TABLE_Y, clamp, damp, geo, hash, lerp, mat, mesh, smooth } from './util';

const UPPER = 0.27, FORE = 0.27, SHOULDER_Y = 1.12, SHOULDER_X = 0.2;
const REST = { sx: -0.82, sz: 0.06, ex: -0.6 };

interface Arm { pivot: THREE.Group; elbow: THREE.Group; thumb: THREE.Mesh; s: number }

export const EMOTE_TIME = 1.2;

function darker(c: number, k: number): number {
  const r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k;
  return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b);
}

export class Avatar {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group(); // torso + legs (hidden in first person)
  readonly head = new THREE.Group(); // turns with setHead
  readonly headParts = new THREE.Group(); // hidden in first person
  arms: Arm[] = [];
  private mouth!: THREE.Mesh;
  private mouthMat = new THREE.MeshStandardMaterial({ color: 0x2a0a08, emissive: 0xff9a50, emissiveIntensity: 0 });
  private eyeMat!: THREE.MeshStandardMaterial;
  private pet: THREE.Object3D | null = null;
  private petKind: AvatarLook['pet'] = 'none';
  private headYaw = 0; private headPitch = 0; tYaw = 0; tPitch = 0;
  private speak = 0; speakTarget = 0;
  private emoteName: Emote | null = null; private emoteT = 0; private smacked = false;
  private phase: number;
  /** Called at the moment a smack hits the table. */
  onSmack?: () => void;
  firstPerson = false;
  amp = 1;

  constructor(public look: AvatarLook, seed = 0) {
    this.phase = seed * 1.7;
    this.root.add(this.body, this.head);
    this.head.add(this.headParts);
    this.head.position.set(0, 1.27, 0.02);
    this.build();
  }

  setLook(l: AvatarLook): void {
    this.look = l;
    for (const o of [this.body, this.headParts]) o.clear();
    for (const a of this.arms) this.root.remove(a.pivot);
    if (this.pet) this.pet.parent?.remove(this.pet);
    this.arms = []; this.pet = null;
    this.build();
    this.setFirstPerson(this.firstPerson);
  }

  setFirstPerson(on: boolean): void {
    this.firstPerson = on;
    this.body.visible = !on;
    this.head.visible = !on;
    if (this.pet && this.pet.parent === this.head) this.pet.visible = !on;
  }

  private build(): void {
    const L = this.look;
    const skin = mat(L.skin, { rough: 0.65 });
    const out = mat(L.outfitColor, { rough: 0.85 });
    const trim = mat(L.trimColor, { rough: 0.5, metal: 0.2 });
    const dark = mat(darker(L.outfitColor, 0.45), { rough: 0.9 });
    const B = this.body;

    // legs (seated: thighs forward, shins down)
    for (const s of [-1, 1]) {
      const th = mesh(geo('a:thigh', () => new THREE.CapsuleGeometry(0.07, 0.3, 4, 8)), dark, s * 0.1, 0.52, 0.18, B);
      th.rotation.x = Math.PI / 2;
      mesh(geo('a:shin', () => new THREE.CapsuleGeometry(0.06, 0.34, 4, 8)), dark, s * 0.1, 0.26, 0.36, B);
      mesh(geo('a:boot', () => new THREE.BoxGeometry(0.11, 0.08, 0.18)), mat(0x2a1a10), s * 0.1, 0.04, 0.4, B);
    }
    // torso by outfit
    const torsoProfile = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 18);
    if (L.outfit === 'robe') {
      mesh(geo('a:robeT', () => torsoProfile([[0.001, 0.42], [0.27, 0.44], [0.24, 0.6], [0.19, 0.85], [0.21, 1.05], [0.17, 1.16], [0.07, 1.2], [0.001, 1.2]])), out, 0, 0, 0, B);
      mesh(geo('a:robeHem', () => new THREE.TorusGeometry(0.265, 0.018, 6, 20).rotateX(Math.PI / 2)), trim, 0, 0.45, 0, B, false);
      mesh(geo('a:belt', () => new THREE.TorusGeometry(0.195, 0.016, 6, 20).rotateX(Math.PI / 2)), trim, 0, 0.82, 0, B, false);
      mesh(geo('a:stole', () => new THREE.BoxGeometry(0.06, 0.4, 0.02)), trim, -0.07, 0.98, 0.19, B, false).rotation.z = 0.1;
      mesh(geo('a:stole', () => new THREE.BoxGeometry(0.06, 0.4, 0.02)), trim, 0.07, 0.98, 0.19, B, false).rotation.z = -0.1;
    } else if (L.outfit === 'leather') {
      mesh(geo('a:leatherT', () => torsoProfile([[0.001, 0.46], [0.19, 0.47], [0.18, 0.7], [0.2, 1.0], [0.18, 1.15], [0.07, 1.2], [0.001, 1.2]])), out, 0, 0, 0, B);
      mesh(geo('a:belt2', () => new THREE.TorusGeometry(0.185, 0.022, 6, 20).rotateX(Math.PI / 2)), trim, 0, 0.66, 0, B, false);
      const strap = mesh(geo('a:strap', () => new THREE.BoxGeometry(0.05, 0.62, 0.42)), trim, 0, 0.92, 0, B, false); strap.rotation.z = 0.7; strap.scale.z = 1.02;
      mesh(geo('a:buckle', () => new THREE.BoxGeometry(0.05, 0.04, 0.02)), mat(0xd8b050, { metal: 0.8, rough: 0.3 }), 0, 0.66, 0.2, B, false);
    } else if (L.outfit === 'plate') {
      const metal = mat(L.outfitColor, { metal: 0.75, rough: 0.35 });
      mesh(geo('a:plateT', () => torsoProfile([[0.001, 0.46], [0.2, 0.47], [0.2, 0.68], [0.23, 0.95], [0.21, 1.12], [0.08, 1.2], [0.001, 1.2]])), metal, 0, 0, 0, B);
      for (const s of [-1, 1]) {
        const p = mesh(geo('a:pauldron', () => new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), metal, s * 0.2, 1.1, 0, B);
        p.rotation.z = -s * 0.35;
      }
      mesh(geo('a:gorget', () => new THREE.TorusGeometry(0.09, 0.025, 6, 16).rotateX(Math.PI / 2)), trim, 0, 1.18, 0, B, false);
      mesh(geo('a:plateBelt', () => new THREE.TorusGeometry(0.205, 0.02, 6, 20).rotateX(Math.PI / 2)), trim, 0, 0.68, 0, B, false);
      mesh(geo('a:crest', () => new THREE.CircleGeometry(0.06, 6)), trim, 0, 0.96, 0.226, B, false);
    } else if (L.outfit === 'rags') {
      const rag = mat(L.outfitColor, { rough: 1, flat: true });
      mesh(geo('a:ragT', () => torsoProfile([[0.001, 0.4], [0.24, 0.42], [0.21, 0.6], [0.18, 0.85], [0.2, 1.06], [0.16, 1.16], [0.07, 1.2], [0.001, 1.2]])), rag, 0, 0, 0, B);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const t = mesh(geo('a:ragTip', () => new THREE.ConeGeometry(0.05, 0.1, 3)), rag, Math.sin(a) * 0.235, 0.37, Math.cos(a) * 0.235, B, false);
        t.rotation.x = Math.PI;
      }
      mesh(geo('a:patch', () => new THREE.BoxGeometry(0.08, 0.08, 0.01)), trim, 0.08, 0.9, 0.2, B, false).rotation.z = 0.3;
      mesh(geo('a:rope', () => new THREE.TorusGeometry(0.19, 0.012, 5, 18).rotateX(Math.PI / 2)), mat(0x9a8050), 0, 0.72, 0, B, false);
    } else { // cloak
      mesh(geo('a:leatherT', () => torsoProfile([[0.001, 0.46], [0.19, 0.47], [0.18, 0.7], [0.2, 1.0], [0.18, 1.15], [0.07, 1.2], [0.001, 1.2]])), dark, 0, 0, 0, B);
      const cloak = mesh(geo('a:cloak', () => new THREE.CylinderGeometry(0.21, 0.32, 0.78, 18, 1, true, Math.PI / 2 + 0.25, Math.PI - 0.5)), mat(L.outfitColor, { side: THREE.DoubleSide, rough: 0.95 }), 0, 0.8, -0.03, B);
      cloak.rotation.y = 0;
      mesh(geo('a:cloakCollar', () => new THREE.TorusGeometry(0.12, 0.035, 6, 16).rotateX(Math.PI / 2)), mat(L.outfitColor), 0, 1.17, 0, B, false);
      mesh(geo('a:clasp', () => new THREE.SphereGeometry(0.025, 8, 6)), mat(L.trimColor, { metal: 0.8, rough: 0.3 }), 0, 1.13, 0.13, B, false);
    }
    mesh(geo('a:neck', () => new THREE.CylinderGeometry(0.05, 0.06, 0.12, 10)), skin, 0, 1.2, 0.01, B);

    // arms
    const sleeve = L.outfit === 'plate' ? mat(L.outfitColor, { metal: 0.7, rough: 0.4 }) : out;
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * SHOULDER_X, SHOULDER_Y, 0);
      mesh(geo('a:upper', () => new THREE.CapsuleGeometry(0.055, UPPER - 0.04, 4, 10).translate(0, -UPPER / 2, 0)), sleeve, 0, 0, 0, pivot);
      const elbow = new THREE.Group(); elbow.position.y = -UPPER; pivot.add(elbow);
      const fore = L.outfit === 'robe' ? geo('a:foreRobe', () => new THREE.CylinderGeometry(0.05, 0.075, FORE, 10, 1, true).translate(0, -FORE / 2, 0)) : geo('a:fore', () => new THREE.CapsuleGeometry(0.05, FORE - 0.05, 4, 10).translate(0, -FORE / 2, 0));
      mesh(fore, L.outfit === 'robe' ? mat(L.outfitColor, { side: THREE.DoubleSide }) : sleeve, 0, 0, 0, elbow);
      mesh(geo('a:cuff', () => new THREE.TorusGeometry(0.052, 0.014, 6, 12).rotateX(Math.PI / 2)), trim, 0, -FORE + 0.03, 0, elbow, false);
      const hand = mesh(geo('a:hand', () => new THREE.SphereGeometry(0.042, 12, 10).scale(1, 1.2, 0.8)), skin, 0, -FORE - 0.035, 0.005, elbow);
      const thumb = mesh(geo('a:thumb', () => new THREE.CapsuleGeometry(0.014, 0.04, 3, 6)), skin, 0, 0.05, 0.03, hand, false);
      thumb.visible = false;
      this.root.add(pivot);
      this.arms.push({ pivot, elbow, thumb, s });
    }

    // head
    const H = this.headParts;
    const sp = L.species;
    let hatY = 0.13, hatS = 1;
    const eyeM = (this.eyeMat = new THREE.MeshStandardMaterial({ color: L.eyes, emissive: L.eyes, emissiveIntensity: 0.35, roughness: 0.3 }));
    const white = mat(0xf4efe4, { rough: 0.4 });
    let eyeY = 0.02, eyeX = 0.048, eyeZ = 0.112;
    if (sp === 'mushroom') {
      mesh(geo('a:mStem', () => new THREE.CylinderGeometry(0.1, 0.12, 0.2, 14)), skin, 0, 0, 0, H);
      const cap = mesh(geo('a:mCap', () => new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1)), mat(0xb8402e, { rough: 0.6 }), 0, 0.07, 0, H);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2, el = 0.35 + hash(i, 3) * 0.6;
        mesh(geo('a:spot', () => new THREE.SphereGeometry(0.022, 6, 4).scale(1, 0.4, 1)), mat(0xf4ecd8), Math.cos(a) * Math.cos(el) * 0.19, Math.sin(el) * 0.145, Math.sin(a) * Math.cos(el) * 0.19, cap, false);
      }
      eyeY = -0.01; eyeZ = 0.1; hatY = 0.2; hatS = 1.25;
    } else {
      const sc: Record<string, [number, number, number]> = { human: [1, 1.05, 1], elf: [0.9, 1.12, 0.95], orc: [1.15, 1, 1.05], goblin: [1.05, 0.92, 1], lizardfolk: [0.95, 0.95, 1.05] };
      const s3 = sc[sp] ?? [1, 1, 1];
      mesh(geo('a:headS', () => new THREE.SphereGeometry(0.13, 20, 16)), skin, 0, 0, 0, H).scale.set(...s3);
      if (sp === 'human' || sp === 'elf') {
        mesh(geo('a:nose', () => new THREE.SphereGeometry(0.022, 8, 6)), skin, 0, -0.01, 0.13, H, false);
        // hair
        mesh(geo('a:hair', () => new THREE.SphereGeometry(0.137, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)), mat(sp === 'elf' ? 0xe8d8a0 : 0x3a2414, { rough: 0.9 }), 0, 0.012, -0.01, H, false).rotation.x = -0.25;
      }
      if (sp === 'human') for (const s of [-1, 1]) mesh(geo('a:ear', () => new THREE.SphereGeometry(0.03, 8, 6).scale(0.5, 1, 0.8)), skin, s * 0.128, 0, 0, H, false);
      if (sp === 'elf') for (const s of [-1, 1]) {
        const e = mesh(geo('a:elfEar', () => new THREE.ConeGeometry(0.03, 0.17, 6)), skin, s * 0.14, 0.04, -0.01, H, false);
        e.rotation.z = -s * 1.05; e.scale.z = 0.45;
      }
      if (sp === 'orc') {
        mesh(geo('a:jaw', () => new THREE.BoxGeometry(0.2, 0.08, 0.12)), skin, 0, -0.075, 0.05, H);
        for (const s of [-1, 1]) {
          const t = mesh(geo('a:tusk', () => new THREE.ConeGeometry(0.014, 0.06, 6)), mat(0xf0e8d0), s * 0.06, -0.04, 0.12, H, false);
          t.rotation.z = -s * 0.2;
          mesh(geo('a:ear', () => new THREE.SphereGeometry(0.03, 8, 6).scale(0.5, 1, 0.8)), skin, s * 0.148, 0.01, 0, H, false);
        }
        mesh(geo('a:brow', () => new THREE.BoxGeometry(0.18, 0.025, 0.04)), mat(darker(L.skin, 0.7)), 0, 0.055, 0.115, H, false);
        mesh(geo('a:nose', () => new THREE.SphereGeometry(0.022, 8, 6)), skin, 0, -0.005, 0.14, H, false).scale.set(1.4, 1, 1);
      }
      if (sp === 'goblin') {
        for (const s of [-1, 1]) {
          const e = mesh(geo('a:gobEar', () => new THREE.ConeGeometry(0.06, 0.2, 4)), skin, s * 0.17, 0.02, -0.01, H, false);
          e.rotation.z = -s * 1.45; e.scale.z = 0.25;
        }
        const n = mesh(geo('a:gobNose', () => new THREE.ConeGeometry(0.025, 0.09, 6)), skin, 0, -0.01, 0.16, H, false); n.rotation.x = Math.PI / 2 + 0.25;
        eyeX = 0.055; eyeZ = 0.105;
      }
      if (sp === 'lizardfolk') {
        mesh(geo('a:snout', () => new THREE.CapsuleGeometry(0.06, 0.08, 4, 10).rotateX(Math.PI / 2).scale(1.1, 0.75, 1)), skin, 0, -0.035, 0.12, H);
        for (let i = 0; i < 4; i++) {
          const c = mesh(geo('a:crest', () => new THREE.ConeGeometry(0.02, 0.07, 4)), mat(L.trimColor), 0, 0.13 - i * 0.01, 0.03 - i * 0.055, H, false);
          c.rotation.x = -0.4 - i * 0.2;
        }
        eyeX = 0.08; eyeZ = 0.09; eyeY = 0.04;
      }
    }
    for (const s of [-1, 1]) {
      mesh(geo('a:eyeW', () => new THREE.SphereGeometry(0.026, 10, 8)), white, s * eyeX, eyeY, eyeZ, H, false);
      mesh(geo('a:pupil', () => new THREE.SphereGeometry(0.014, 8, 6)), eyeM, s * eyeX, eyeY, eyeZ + 0.018, H, false);
    }
    this.mouth = mesh(geo('a:mouth', () => new THREE.BoxGeometry(0.05, 0.016, 0.02)), this.mouthMat, 0, sp === 'mushroom' ? -0.06 : -0.055, sp === 'lizardfolk' ? 0.19 : sp === 'mushroom' ? 0.105 : 0.118, H, false);

    // hats
    const hg = new THREE.Group(); hg.position.y = hatY; hg.scale.setScalar(hatS); H.add(hg);
    switch (L.hat) {
      case 'wizard': {
        const hm = mat(darker(L.outfitColor, 0.75));
        mesh(geo('a:brim', () => new THREE.CylinderGeometry(0.24, 0.24, 0.015, 24)), hm, 0, -0.02, 0, hg);
        const c = mesh(geo('a:wizCone', () => new THREE.ConeGeometry(0.13, 0.36, 16)), hm, 0, 0.16, -0.02, hg); c.rotation.x = -0.18;
        mesh(geo('a:hatBand', () => new THREE.TorusGeometry(0.125, 0.014, 6, 18).rotateX(Math.PI / 2)), trim, 0, 0.0, 0, hg, false);
        break;
      }
      case 'hood': {
        const hood = mesh(geo('a:hood', () => new THREE.SphereGeometry(0.165, 18, 12, Math.PI * 0.18, Math.PI * 1.64, 0, Math.PI * 0.62)), mat(L.outfitColor, { side: THREE.DoubleSide, rough: 0.95 }), 0, -0.1, -0.015, hg);
        hood.rotation.y = Math.PI / 2 + Math.PI; // opening faces forward (+z)
        hood.scale.set(1, 1.15, 1.05);
        break;
      }
      case 'horned': {
        const metal = mat(0x8a8a90, { metal: 0.7, rough: 0.35 });
        mesh(geo('a:helm', () => new THREE.SphereGeometry(0.142, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)), metal, 0, -0.05, 0, hg);
        mesh(geo('a:helmRim', () => new THREE.TorusGeometry(0.142, 0.014, 6, 20).rotateX(Math.PI / 2)), trim, 0, -0.05, 0, hg, false);
        for (const s of [-1, 1]) {
          const h = mesh(geo('a:horn', () => new THREE.ConeGeometry(0.035, 0.18, 8)), mat(0xece0c0), s * 0.15, 0.03, 0, hg);
          h.rotation.z = -s * 0.9;
        }
        break;
      }
      case 'crown': {
        const gold = mat(0xe0b040, { metal: 0.85, rough: 0.25 });
        mesh(geo('a:crownBand', () => new THREE.CylinderGeometry(0.11, 0.105, 0.05, 16, 1, true)), mat(0xe0b040, { metal: 0.85, rough: 0.25, side: THREE.DoubleSide }), 0, 0.0, 0, hg);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          mesh(geo('a:crownSpike', () => new THREE.ConeGeometry(0.018, 0.05, 4)), gold, Math.sin(a) * 0.105, 0.045, Math.cos(a) * 0.105, hg, false);
        }
        mesh(geo('a:gem', () => new THREE.OctahedronGeometry(0.016)), mat(L.trimColor, { emissive: L.trimColor, ei: 0.4 }), 0, 0.005, 0.11, hg, false);
        break;
      }
      case 'plague': {
        const blk = mat(0x1e1a18, { rough: 0.8 });
        mesh(geo('a:pBrim', () => new THREE.CylinderGeometry(0.22, 0.22, 0.014, 22)), blk, 0, 0.0, 0, hg);
        mesh(geo('a:pCrown', () => new THREE.CylinderGeometry(0.11, 0.12, 0.13, 16)), blk, 0, 0.07, 0, hg);
        const beak = mesh(geo('a:beak', () => new THREE.ConeGeometry(0.045, 0.2, 10)), mat(0x5a4030, { rough: 0.6 }), 0, -0.165, 0.2, hg);
        beak.rotation.x = Math.PI / 2 + 0.35;
        for (const s of [-1, 1]) mesh(geo('a:lens', () => new THREE.TorusGeometry(0.03, 0.008, 6, 12)), mat(0x9a8040, { metal: 0.7 }), s * 0.05, -0.11, 0.125, hg, false);
        break;
      }
      case 'mask': {
        const m = mesh(geo('a:mask', () => new THREE.SphereGeometry(0.135, 16, 12, -Math.PI / 2.4, Math.PI / 1.2 * 1, Math.PI * 0.2, Math.PI * 0.55)), mat(0xeee6da, { rough: 0.3, side: THREE.DoubleSide }), 0, -0.13, 0.008, hg);
        m.rotation.y = Math.PI / 2 - Math.PI / 2; m.scale.z = 1.06;
        mesh(geo('a:maskLine', () => new THREE.BoxGeometry(0.012, 0.12, 0.01)), trim, 0, -0.13, 0.145, hg, false);
        break;
      }
      case 'flowers': {
        mesh(geo('a:wreath', () => new THREE.TorusGeometry(0.12, 0.018, 6, 20).rotateX(Math.PI / 2)), mat(0x3f7a3a), 0, -0.04, 0, hg, false);
        const cols = [0xff9ac0, 0xfff0a0, L.trimColor, 0xffffff, 0xd08aff];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          mesh(geo('a:flower', () => new THREE.SphereGeometry(0.022, 8, 6).scale(1, 0.6, 1)), mat(cols[i % cols.length]!), Math.sin(a) * 0.12, -0.03, Math.cos(a) * 0.12, hg, false);
        }
        break;
      }
      default: break;
    }

    // pet
    this.petKind = L.pet;
    if (L.pet !== 'none') {
      const p = new THREE.Group();
      if (L.pet === 'raven') {
        const bm = mat(0x18181f, { rough: 0.5 });
        mesh(geo('a:ravenB', () => new THREE.SphereGeometry(0.05, 10, 8).scale(0.8, 0.9, 1.4)), bm, 0, 0, 0, p);
        mesh(geo('a:ravenH', () => new THREE.SphereGeometry(0.034, 10, 8)), bm, 0, 0.05, 0.05, p);
        const bk = mesh(geo('a:ravenBeak', () => new THREE.ConeGeometry(0.012, 0.05, 6)), mat(0x3a3020), 0, 0.045, 0.095, p, false); bk.rotation.x = Math.PI / 2;
        const tl = mesh(geo('a:ravenTail', () => new THREE.BoxGeometry(0.05, 0.01, 0.08)), bm, 0, -0.02, -0.08, p, false); tl.rotation.x = 0.4;
        for (const s of [-1, 1]) mesh(geo('a:ravenEye', () => new THREE.SphereGeometry(0.007, 6, 4)), mat(0xffd040, { emissive: 0xffa000, ei: 0.6 }), s * 0.022, 0.058, 0.078, p, false);
        p.position.set(0.22, 1.2, -0.02); this.root.add(p);
      } else if (L.pet === 'wisp') {
        mesh(geo('a:wisp', () => new THREE.SphereGeometry(0.035, 12, 10)), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }), 0, 0, 0, p, false);
        mesh(geo('a:wispHalo', () => new THREE.SphereGeometry(0.06, 12, 10)), new THREE.MeshBasicMaterial({ color: 0x4ab0ff, transparent: true, opacity: 0.25, depthWrite: false }), 0, 0, 0, p, false);
        p.position.set(-0.3, 1.4, 0.05); this.root.add(p);
      } else {
        // table pets sit on the table in front of the avatar, opposite the mug
        if (L.pet === 'toad') {
          const tm = mat(0x6a8f3a, { rough: 0.6 });
          mesh(geo('a:toadB', () => new THREE.SphereGeometry(0.045, 12, 8).scale(1.2, 0.7, 1)), tm, 0, 0.03, 0, p);
          for (const s of [-1, 1]) {
            mesh(geo('a:toadEye', () => new THREE.SphereGeometry(0.014, 8, 6)), tm, s * 0.025, 0.06, 0.02, p, false);
            mesh(geo('a:toadPupil', () => new THREE.SphereGeometry(0.007, 6, 4)), mat(0x111111), s * 0.027, 0.066, 0.03, p, false);
          }
        } else if (L.pet === 'slime') {
          mesh(geo('a:slime', () => new THREE.SphereGeometry(0.05, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1)), new THREE.MeshStandardMaterial({ color: 0x5aff9a, emissive: 0x1a8a4a, emissiveIntensity: 0.6, transparent: true, opacity: 0.8, roughness: 0.1 }), 0, 0, 0, p);
          for (const s of [-1, 1]) mesh(geo('a:slimeEye', () => new THREE.SphereGeometry(0.008, 6, 4)), mat(0x111111), s * 0.017, 0.035, 0.04, p, false);
        } else if (L.pet === 'cat') {
          const cm = mat(0x3a3a40, { rough: 0.8 });
          mesh(geo('a:catB', () => new THREE.SphereGeometry(0.045, 10, 8).scale(0.9, 0.8, 1.3)), cm, 0, 0.035, 0, p);
          mesh(geo('a:catH', () => new THREE.SphereGeometry(0.032, 10, 8)), cm, 0, 0.075, 0.05, p);
          for (const s of [-1, 1]) {
            mesh(geo('a:catEar', () => new THREE.ConeGeometry(0.012, 0.028, 4)), cm, s * 0.018, 0.105, 0.05, p, false);
            mesh(geo('a:catEye', () => new THREE.SphereGeometry(0.006, 6, 4)), mat(0xc8ff50, { emissive: 0x88cc20, ei: 0.8 }), s * 0.013, 0.08, 0.078, p, false);
          }
          const tl = mesh(geo('a:catTail', () => new THREE.CapsuleGeometry(0.008, 0.08, 3, 6)), cm, 0, 0.06, -0.07, p, false); tl.rotation.x = -0.6;
        }
        p.position.set(-0.36, TABLE_Y, 0.47); p.rotation.y = 0.5; this.root.add(p);
      }
      this.pet = p;
    }
  }

  emote(e: Emote): void { this.emoteName = e; this.emoteT = 0; this.smacked = false; }
  get busy(): boolean { return this.emoteName !== null; }

  update(dt: number, t: number, reduced: boolean): void {
    const k = damp(8, dt);
    this.headYaw = lerp(this.headYaw, this.tYaw, k);
    this.headPitch = lerp(this.headPitch, this.tPitch, k);
    this.speak = lerp(this.speak, this.speakTarget, damp(14, dt));
    const breathe = reduced ? 0 : Math.sin(t * 1.5 + this.phase);
    this.body.scale.y = 1 + breathe * 0.008;
    this.head.position.y = 1.27 + breathe * 0.004;
    this.mouth.scale.y = 0.6 + this.speak * 3.2;
    this.mouthMat.emissiveIntensity = this.speak * 1.2;
    this.eyeMat.emissiveIntensity = 0.35 + this.speak * 0.4;

    // pets
    if (this.pet) {
      if (this.petKind === 'wisp') this.pet.position.y = 1.4 + Math.sin(t * 1.3 + this.phase) * 0.03;
      else if (this.petKind === 'slime') this.pet.scale.y = 1 + Math.sin(t * 2 + this.phase) * 0.06;
      else if (this.petKind === 'raven') this.pet.rotation.y = Math.sin(t * 0.4 + this.phase) * 0.5;
    }

    // emote pose layered over rest
    let hp = 0, hy = 0, hr = 0, bodyY = 0, lean = 0;
    const pose = [{ ...REST }, { ...REST }]; // [left(-1), right(+1)]
    for (const a of this.arms) a.thumb.visible = false;
    if (this.emoteName) {
      const dur = reduced ? EMOTE_TIME * 0.75 : EMOTE_TIME;
      this.emoteT += dt / dur;
      const p = this.emoteT;
      const w = smooth(p / 0.15) * (1 - smooth((p - 0.82) / 0.18)) * this.amp;
      const set = (i: number, sx: number, sz: number, ex: number) => {
        pose[i]!.sx = lerp(REST.sx, sx, w); pose[i]!.sz = lerp(REST.sz, sz, w); pose[i]!.ex = lerp(REST.ex, ex, w);
      };
      const R = 1, Lh = 0;
      switch (this.emoteName) {
        case 'smack': {
          // raise (0..0.38), slam (0.38..0.46), hold, return
          const up = smooth(p / 0.32), down = smooth((p - 0.36) / 0.08);
          const sx = lerp(lerp(REST.sx, -2.0, up), -0.85, down);
          const ex = lerp(lerp(REST.ex, -1.3, up), -0.55, down);
          set(R, sx, 0.15, ex);
          lean = 0.08 * w; hp = 0.12 * w;
          if (!this.smacked && p > 0.44) { this.smacked = true; this.onSmack?.(); }
          break;
        }
        case 'wave': {
          const wv = Math.sin(p * Math.PI * 6) * 0.35;
          set(R, -2.75, 0.45 + wv, -0.35); set(Lh, -2.75, 0.45 - wv, -0.35);
          hr = Math.sin(p * Math.PI * 3) * 0.1 * w; hp = -0.15 * w;
          break;
        }
        case 'thumbs': set(R, -1.2, 0.1, -1.35); for (const a of this.arms) if (a.s > 0) a.thumb.visible = w > 0.3; hp = -0.05 * w; break;
        case 'facepalm': set(R, -0.7, -0.42, -2.45); hp = 0.28 * w; hy = 0.08 * w; break;
        case 'cheer': {
          const b = Math.abs(Math.sin(p * Math.PI * 4)) * 0.2;
          set(R, -2.95 + b, 0.3, -0.1); set(Lh, -2.95 + b, 0.3, -0.1); hp = -0.25 * w;
          bodyY = Math.abs(Math.sin(p * Math.PI * 4)) * 0.02 * w;
          break;
        }
        case 'shrug': set(R, -0.35, 0.55, -1.5); set(Lh, -0.35, 0.55, -1.5); bodyY = 0.03 * w; hr = 0.18 * w; break;
        case 'point': set(R, -1.36, -0.05, -0.05); hp = 0.12 * w; break;
        case 'laugh': {
          set(R, -0.3, -0.15, -1.4); set(Lh, -0.3, -0.15, -1.4);
          bodyY = Math.abs(Math.sin(p * Math.PI * 9)) * 0.022 * w; hp = -0.28 * w;
          break;
        }
      }
      if (p >= 1) this.emoteName = null;
    }
    this.root.position.y = bodyY;
    this.body.rotation.x = lean;
    this.head.rotation.set(clamp(this.headPitch, -0.9, 0.6) * -1 + hp, this.headYaw + hy, hr, 'YXZ');
    for (const a of this.arms) {
      const ps = pose[a.s > 0 ? 1 : 0]!;
      a.pivot.position.y = SHOULDER_Y + (this.emoteName === 'shrug' ? bodyY : 0);
      a.pivot.rotation.set(ps.sx, 0, -a.s * ps.sz * -1, 'XYZ');
      a.elbow.rotation.x = ps.ex;
    }
  }
}
