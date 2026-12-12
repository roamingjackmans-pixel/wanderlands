// Scene helpers that run without WebGL: seat layout, hex picking maths, static merging, first-person arm reach.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORE, UPPER, reach } from '../src/scene/avatar';
import { HEX, SEAT_R, SIDE_TILT, hexToWorld, mergeStatic, seatAngle, seatToWorld, setViewSeat, worldToHex } from '../src/scene/util';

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
