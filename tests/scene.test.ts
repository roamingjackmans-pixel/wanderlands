// Scene helpers that run without WebGL: seat layout, hex picking maths, static merging, first-person arm reach.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORE, UPPER, reach } from '../src/scene/avatar';
import { HEX, SEAT_R, SIDE_TILT, hexToWorld, mergeStatic, nearestSpace, seatAngle, seatToWorld, setViewSeat, spaceToWorld, spaceUnder, worldToHex } from '../src/scene/util';
import { localSpaces, regionAt, spaceCount } from '../src/core/spaces';
import { regionMap } from '../src/scene/regions';
import { classBody, drawClassIcon, drawEnemyIcon } from '../src/scene/classIcons';
import { omenView } from '../src/scene/omenPile';
import { newGame } from '../src/core/engine';
import { CAMPAIGNS, WANDERERS, contentFor } from '../src/data';

describe('seat layout', () => {
  it('keeps you and the far seat opposite and pulls the side seats toward the far side', () => {
    for (let me = 0; me < 4; me++) {
      setViewSeat(me);
      const a = (s: number) => seatAngle((me + s) % 4) - seatAngle(me);
      const norm = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
      expect(Math.abs(norm(a(2)))).toBeCloseTo(Math.PI, 6);
      expect(norm(a(1))).toBeCloseTo(Math.PI / 2 + SIDE_TILT, 6);
      expect(norm(a(3))).toBeCloseTo(-(Math.PI / 2 + SIDE_TILT), 6);
    }
    setViewSeat(0);
  });
  it('seat-local +z points at the table centre', () => {
    for (let s = 0; s < 4; s++) {
      const o = seatToWorld(s, 0, 0, 0, new THREE.Vector3());
      const f = seatToWorld(s, 0, 0, SEAT_R, new THREE.Vector3());
      expect(o.length()).toBeCloseTo(SEAT_R, 6);
      expect(f.length()).toBeLessThan(1e-9);
    }
  });
});

describe('hex maths', () => {
  it('round-trips every hex of a radius-3 board, also off-centre within a tile', () => {
    const v = new THREE.Vector3();
    for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
      if (Math.abs(q + r) > 3) continue;
      hexToWorld({ q, r }, v);
      expect(worldToHex(v.x, v.z)).toEqual({ q, r });
      expect(worldToHex(v.x + HEX * 0.6, v.z + HEX * 0.3)).toEqual({ q, r });
    }
  });
  it('the radius-3 board stays inside the felt', () => {
    const v = new THREE.Vector3();
    hexToWorld({ q: 3, r: 0 }, v);
    expect(Math.hypot(v.x, v.z) + HEX).toBeLessThan(0.8);
  });
});

describe('spaces on the board', () => {
  const defs = Array.from({ length: 40 }, (_, i) => ({ id: `tile-${i}` }));
  it('each space stands inside its own painted region, clear of the tile edge', () => {
    for (const d of defs) {
      const sp = localSpaces(d);
      expect(sp.length).toBe(spaceCount(d));
      sp.forEach((a, s) => {
        expect(regionAt(d, a.x, a.y)).toBe(s);
        expect(Math.hypot(a.x, a.y)).toBeLessThan(0.82); // the drawn tile's inradius
      });
    }
  });
  it('badges sit in their own region, away from the piece at its centre', () => {
    for (const d of defs.slice(0, 12)) {
      const m = regionMap(d, 0.95, 64);
      m.badges.forEach((b, s) => {
        expect(regionAt(d, b.x, b.y)).toBe(s);
        const c = localSpaces(d)[s]!;
        expect(Math.hypot(b.x - c.x, b.y - c.y)).toBeGreaterThan(0.15);
      });
    }
  });
  it('world spot of a space is its tile centre plus the layout offset, and picking finds it again', () => {
    const v = new THREE.Vector3(), c = new THREE.Vector3();
    const at = new Map<string, { id: string }>();
    let i = 0;
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2) at.set(`${q},${r}`, defs[i++ % defs.length]!);
    const defOf = (h: { q: number; r: number }) => at.get(`${h.q},${h.r}`);
    for (const [k, d] of at) {
      const [q, r] = k.split(',').map(Number) as [number, number];
      localSpaces(d).forEach((l, s) => {
        spaceToWorld({ q, r, s }, d, v);
        hexToWorld({ q, r }, c);
        expect(v.x - c.x).toBeCloseTo(l.x * HEX, 9);
        expect(v.z - c.z).toBeCloseTo(l.y * HEX, 9);
        const hit = nearestSpace(v.x + HEX * 0.05, v.z - HEX * 0.04, defOf)!;
        expect(hit.pos).toEqual({ q, r, s });
        // clicks and drops pick the painted region under the pointer
        expect(spaceUnder(v.x, v.z, defOf)).toEqual({ q, r, s });
      });
    }
    expect(nearestSpace(5, 5, defOf)).toBeNull();
    // a filter limits picking to (say) highlighted spaces
    const only = nearestSpace(0, 0, defOf, (p) => p.q === 1 && p.r === 0)!;
    expect(only.pos.q).toBe(1);
  });
});

describe('mergeStatic', () => {
  it('merges per material, keeps dynamic meshes and world positions', () => {
    const root = new THREE.Group();
    const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial();
    const box = new THREE.BoxGeometry(1, 1, 1);
    const sub = new THREE.Group(); sub.position.set(5, 0, 0); root.add(sub);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(box, a); m.position.set(i, 0, 0); sub.add(m); }
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(box, b); m.position.set(0, i, 0); root.add(m); }
    const dyn = new THREE.Mesh(box, a); dyn.userData.dynamic = true; root.add(dyn);
    mergeStatic(root);
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    expect(meshes.length).toBe(3); // merged a, merged b, the dynamic one
    const ma = meshes.find((m) => m.material === a && m.userData.merged)!;
    ma.geometry.computeBoundingBox();
    expect(ma.geometry.boundingBox!.min.x).toBeCloseTo(4.5);
    expect(ma.geometry.boundingBox!.max.x).toBeCloseTo(7.5);
    expect(ma.geometry.attributes.position!.count).toBe(36 * 3);
    expect(meshes.includes(dyn)).toBe(true);
  });
});

describe('first-person arm reach', () => {
  it('puts the wrist on the target for reachable points', () => {
    for (const [dy, dz] of [[-0.2, 0.45], [-0.3, 0.3], [-0.1, 0.5]] as const) {
      const { sx, ex } = reach(dy, dz);
      // forward kinematics: a limb hanging along -y, rotated about x
      const e = { y: -Math.cos(sx) * UPPER, z: -Math.sin(sx) * UPPER };
      const w = { y: e.y - Math.cos(sx + ex) * FORE, z: e.z - Math.sin(sx + ex) * FORE };
      expect(w.y).toBeCloseTo(dy, 4);
      expect(w.z).toBeCloseTo(dz, 4);
      expect(e.y).toBeLessThan(Math.max(dy, 0)); // elbow hangs below the shoulder
    }
  });
});

describe('sculpted miniatures', async () => {
  const { contentFor } = await import('../src/data');
  const { enemyMini, wandererMini, recipeOf, weakMask } = await import('../src/scene/minis');
  const camps = ['verdant', 'alembic', 'hollow'].map((id) => contentFor(id));
  it('every campaign enemy has its own sculpt, within the triangle budgets, cached per kind', () => {
    for (const c of camps) {
      const seen = new Set<string>();
      for (const e of c.campaign.enemies) {
        const r = recipeOf(e);
        expect(r, e.name).not.toBeNull();
        expect(seen.has(r!), `${e.name} shares a sculpt`).toBe(false);
        seen.add(r!);
        const hi = enemyMini(e, 0x7a2418, true), lo = enemyMini(e, 0x7a2418, false);
        expect(hi.tris, `${e.name} detailed`).toBeLessThanOrEqual(6000);
        expect(lo.tris, `${e.name} far`).toBeLessThanOrEqual(1250);
        expect(hi.body.attributes.color).toBeDefined();
        expect(hi.glow, 'weak plate').not.toBeNull();
        expect(enemyMini(e, 0x7a2418, true)).toBe(hi);
        hi.body.computeBoundingBox();
        const bb = hi.body.boundingBox!;
        expect(bb.min.y).toBeGreaterThanOrEqual(-0.003);
        expect(bb.max.y).toBeLessThan(0.11); // stays a small mini on its space
      }
    }
  });
  it('wanderers are sculpted from their look and stay within budget', () => {
    for (const w of Object.values(camps[0]!.wanderers)) {
      const hi = wandererMini(w, true), lo = wandererMini(w, false);
      expect(hi.tris, w.name).toBeLessThanOrEqual(6000);
      expect(lo.tris, w.name).toBeLessThanOrEqual(1000);
      expect(hi.height).toBeGreaterThan(0.04);
    }
  });
  it('weak masks map zones to plate cells', () => {
    expect(weakMask(['head'])).toBe(1);
    expect(weakMask(['head', 'body', 'arms', 'legs'])).toBe(15);
  });
});

describe('omen cards and class badges', () => {
  const c = contentFor('hollow');
  const g = newGame({ seed: 5, campaign: 'hollow', mode: 'rivals', players: [{ name: 'A', wanderer: WANDERERS[0]!.id }, { name: 'B', wanderer: WANDERERS[1]!.id }] });
  it('every omen class has its own symbol in every campaign; specials and lairs show their class symbol', () => {
    for (const camp of CAMPAIGNS.map((x) => contentFor(x.id))) {
      const syms = ['beast', 'raider', 'horror', 'faction0', 'faction1'].map((k) => classBody(k, camp.enemies) ?? 'claws');
      expect(new Set(syms).size, camp.campaign.id).toBe(5);
      for (const e of Object.values(camp.enemies)) expect(classBody(e.id, camp.enemies)).toBe(classBody(e.omenClass ?? e.id, camp.enemies));
    }
    expect(classBody('faction0', c.enemies)).toBe('shield');
    expect(classBody('faction1', c.enemies)).toBe('flame');
  });
  it('drawClassIcon paints exactly the lair badge of that class', () => {
    const rec = (): { calls: string[]; ctx: CanvasRenderingContext2D } => {
      const calls: string[] = [];
      const ctx = new Proxy({} as Record<string, unknown>, {
        get: (_t, p) => (p === 'createRadialGradient' ? () => ({ addColorStop: () => {} }) : (...a: unknown[]) => { calls.push(`${String(p)}(${a.join(',')})`); }),
        set: (_t, p, v) => { calls.push(`${String(p)}=${String(v)}`); return true; },
      }) as unknown as CanvasRenderingContext2D;
      return { calls, ctx };
    };
    const a = rec(), b = rec(), d = rec();
    drawClassIcon(a.ctx, 'faction1', c.enemies, 10, 20, 30);
    drawEnemyIcon(b.ctx, 'flame', 10, 20, 30);
    drawEnemyIcon(d.ctx, 'blob', 10, 20, 30);
    expect(a.calls).toEqual(b.calls);
    expect(a.calls).not.toEqual(d.calls);
  });
  it('omenView lists each class it names; none on the board = none (specials count for their class)', () => {
    const agenda = Object.values(c.agendas).find((x) => x.omen.length >= 1)!;
    const empty = { ...g, enemies: [] };
    const v = omenView({ agenda: agenda.id, kinds: agenda.omen, activates: [] }, empty, c);
    expect(v.title).toBe(agenda.title);
    expect(v.text).toBe(agenda.text);
    expect(v.classes.map((k) => k.cls)).toEqual(agenda.omen);
    expect(v.classes.every((k) => k.none)).toBe(true);
    // a special enemy that answers to horror makes horror present
    const withSpecial = { ...g, enemies: [{ uid: 1, kind: 'hollow-cauldron', hex: { q: 0, r: 0, s: 0 }, active: false }] };
    const h = omenView({ agenda: agenda.id, kinds: ['horror', 'beast'], activates: [] }, withSpecial, c);
    expect(h.classes.map((k) => [k.cls, k.none])).toEqual([['horror', false], ['beast', true]]);
    expect(h.classes[0]!.body).toBe('blob');
    // faction classes carry their faction's colour
    const f = omenView({ agenda: agenda.id, kinds: ['faction0'], activates: [] }, empty, c);
    expect(f.classes[0]!.faction).toMatch(/^#[0-9a-f]{6}$/);
  });
});
