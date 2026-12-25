// The tavern: plank floor, timber walls, ceiling beams, a stone hearth, shelves of bottles, the round table with
// felt, a hanging lamp (the one shadow-casting light), candles and flickering fills.
import * as THREE from 'three';
import { bottleShape, buildTableTop, candleDish, chandelier, hearthFire, tankard } from './furniture';
import { canvasTex, geo, hash, mat, mergeStatic, mesh } from './util';

export interface Room {
  group: THREE.Group;
  lamp: THREE.SpotLight;
  fill: THREE.PointLight;
  flickers: { light: THREE.PointLight; base: number; f1: number; f2: number; p: number; flame?: THREE.Object3D }[];
  /** Small table props that hop when someone smacks the table (never board pieces). */
  candleSpots: THREE.Group[];
}

function planks(base: string, line: string, w = 512, h = 512, n = 8, vertical = false): THREE.CanvasTexture {
  return canvasTex(w, h, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const s = vertical ? w / n : h / n;
      for (let k = 0; k < 60; k++) { // grain
        c.strokeStyle = `rgba(0,0,0,${0.04 + hash(i, k) * 0.08})`; c.lineWidth = 1 + hash(k, i) * 2;
        c.beginPath();
        const o = i * s + hash(i, k, 3) * s;
        if (vertical) { c.moveTo(o, 0); c.bezierCurveTo(o + 6, h * 0.3, o - 6, h * 0.6, o + 3, h); }
        else { c.moveTo(0, o); c.bezierCurveTo(w * 0.3, o + 5, w * 0.6, o - 5, w, o + 2); }
        c.stroke();
      }
      c.fillStyle = `rgba(255,220,170,${hash(i, 9) * 0.06})`;
      if (vertical) c.fillRect(i * s, 0, s, h); else c.fillRect(0, i * s, w, s);
      c.fillStyle = line;
      if (vertical) c.fillRect(i * s, 0, 3, h); else c.fillRect(0, i * s, w, 3);
      // plank end joints
      c.fillStyle = line;
      const j = hash(i, 2) * (vertical ? h : w);
      if (vertical) c.fillRect(i * s, j, s, 2); else c.fillRect(j, i * s, 2, s);
    }
  });
}

export function buildRoom(): Room {
  const g = new THREE.Group();
  const flickers: Room['flickers'] = [];
  const candleSpots: THREE.Group[] = [];

  // floor
  const floorTex = planks('#3a2618', '#150b06', 512, 512, 8); floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(4, 4);
  const floorM = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 });
  mesh(new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), floorM, 0, 0, 0, g, false);
  // walls: plank upper, stone-ish wainscot lower
  const wallTex = planks('#4a3020', '#1a0e07', 512, 512, 10, true); wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.repeat.set(3, 1);
  const wallM = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
  const stoneTex = canvasTex(512, 128, (c) => {
    c.fillStyle = '#2b2522'; c.fillRect(0, 0, 512, 128);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) {
      const x = i * 60 + (row % 2) * 30 - 20, y = row * 32;
      const v = 50 + hash(row, i) * 30;
      c.fillStyle = `rgb(${v},${v * 0.9},${v * 0.82})`; c.fillRect(x + 2, y + 2, 56, 28);
    }
  });
  stoneTex.wrapS = THREE.RepeatWrapping; stoneTex.repeat.set(4, 1);
  const stoneM = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.95 });
  const RW = 4.6, H = 3.3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const wall = new THREE.Group(); wall.rotation.y = a; g.add(wall);
    mesh(geo('r:wall', () => new THREE.PlaneGeometry(RW * 2, H)), wallM, 0, H / 2, -RW, wall, false);
    mesh(geo('r:wains', () => new THREE.BoxGeometry(RW * 2, 0.9, 0.08)), stoneM, 0, 0.45, -RW + 0.04, wall, false);
    // posts and a rail
    for (const x of [-RW + 0.15, -1.6, 1.6, RW - 0.15]) mesh(geo('r:post', () => new THREE.BoxGeometry(0.22, H, 0.22)), mat(0x24160c, { rough: 0.9 }), x, H / 2, -RW + 0.11, wall);
    mesh(geo('r:rail', () => new THREE.BoxGeometry(RW * 2, 0.08, 0.1)), mat(0x24160c), 0, 0.92, -RW + 0.1, wall, false);
  }
  // ceiling + beams
  mesh(new THREE.PlaneGeometry(RW * 2, RW * 2).rotateX(Math.PI / 2), mat(0x1c120b, { rough: 1 }), 0, H, 0, g, false);
  for (let i = -2; i <= 2; i++) {
    mesh(geo('r:beam', () => new THREE.BoxGeometry(RW * 2, 0.24, 0.22)), mat(0x2a190e, { rough: 0.9 }), 0, H - 0.14, i * 1.7, g, false);
  }
  mesh(geo('r:beamx', () => new THREE.BoxGeometry(0.22, 0.24, RW * 2)), mat(0x2a190e), 0, H - 0.38, 0, g, false);

  // hearth on the -z wall (behind seat 2)
  const hearth = new THREE.Group(); hearth.position.set(1.4, 0, -RW + 0.35); g.add(hearth);
  mesh(geo('r:hearthBody', () => new THREE.BoxGeometry(1.7, 1.35, 0.6)), stoneM, 0, 0.675, 0, hearth);
  mesh(geo('r:hearthChim', () => new THREE.BoxGeometry(1.1, H - 1.35, 0.45)), stoneM, 0, 1.35 + (H - 1.35) / 2, -0.05, hearth, false);
  mesh(geo('r:mantel', () => new THREE.BoxGeometry(1.9, 0.1, 0.72)), mat(0x2e1c10), 0, 1.38, 0.02, hearth);
  mesh(geo('r:hearthHole', () => new THREE.BoxGeometry(0.95, 0.75, 0.1)), mat(0x080402, { rough: 1 }), 0, 0.45, 0.26, hearth, false);
  const fire = hearthFire(); fire.position.set(0, 0.12, 0.28); hearth.add(fire);
  const fireLight = new THREE.PointLight(0xff7a30, 5, 6.5, 1.6); fireLight.position.set(1.4, 0.6, -RW + 0.9); g.add(fireLight);
  flickers.push({ light: fireLight, base: 5, f1: 1.7, f2: 2.6, p: 0.3, flame: fire });
  // mantel bits
  for (let i = 0; i < 4; i++) mesh(geo('r:jar', () => new THREE.CylinderGeometry(0.05, 0.06, 0.16, 10)), mat([0x6a8f4a, 0x8a5a3a, 0x405a7a, 0x9a8a5a][i]!), -0.7 + i * 0.42, 1.51, 0, hearth);

  // shelves on the +x wall with glowing potion bottles
  const shelf = new THREE.Group(); shelf.position.set(RW - 0.25, 0, -0.6); shelf.rotation.y = -Math.PI / 2; g.add(shelf);
  const potionCols = [0x66ffc8, 0xff6aa0, 0x8a7aff, 0xffc45a, 0x7ad0ff, 0xb0ff5a];
  for (let row = 0; row < 3; row++) {
    const y = 1.0 + row * 0.5;
    mesh(geo('r:shelfBoard', () => new THREE.BoxGeometry(2.2, 0.05, 0.3)), mat(0x3a2414), 0, y, 0, shelf);
    for (let i = 0; i < 7; i++) {
      const pc = potionCols[(row * 7 + i) % potionCols.length]!;
      const h = 0.12 + hash(row, i) * 0.12;
      const b = mesh(geo(`r:bottle${row}:${i}`, () => bottleShape(i % 3, h)), mat(pc, { emissive: pc, ei: 0.22, rough: 0.12 }), -0.95 + i * 0.3 + hash(i, row) * 0.08, y + 0.025, 0, shelf, false);
      const ck = mesh(geo('r:cork', () => new THREE.CylinderGeometry(0.0125, 0.0105, 0.03, 8)), mat(0x8a6238), b.position.x, y + 0.025 + h + 0.008, 0, shelf, false);
      if (hash(i, row, 5) > 0.6) b.visible = ck.visible = false;
    }
  }
  // barrels in a corner
  for (let i = 0; i < 3; i++) {
    const b = mesh(geo('r:barrel', () => new THREE.LatheGeometry(Array.from({ length: 9 }, (_, j) => new THREE.Vector2(0.255 + 0.062 * Math.sin((j / 8) * Math.PI), (j / 8 - 0.5) * 0.75)).concat([new THREE.Vector2(0.23, 0.375), new THREE.Vector2(0.23, 0.345), new THREE.Vector2(0.001, 0.345)]), 22)), mat(0x4a2e18), -RW + 0.5 + (i % 2) * 0.6, 0.375 + (i === 2 ? 0.75 : 0), -RW + 0.5 + (i === 2 ? 0.3 : 0), g);
    mesh(geo('r:hoop', () => new THREE.TorusGeometry(0.305, 0.015, 6, 20).rotateX(Math.PI / 2)), mat(0x222222, { metal: 0.6 }), 0, 0.22, 0, b, false);
    mesh(geo('r:hoop', () => new THREE.TorusGeometry(0.305, 0.015, 6, 20).rotateX(Math.PI / 2)), mat(0x222222, { metal: 0.6 }), 0, -0.22, 0, b, false);
  }
  // a moonlit window on the -x wall
  const win = new THREE.Group(); win.position.set(-RW + 0.02, 1.7, 0.8); win.rotation.y = Math.PI / 2; g.add(win);
  mesh(geo('r:winGlass', () => new THREE.PlaneGeometry(0.9, 1.1)), new THREE.MeshBasicMaterial({ color: 0x2a3d66 }), 0, 0, 0.01, win, false);
  for (const [w, h, x, y] of [[1.0, 0.08, 0, 0.55], [1.0, 0.08, 0, -0.55], [0.08, 1.18, 0.46, 0], [0.08, 1.18, -0.46, 0], [0.05, 1.1, 0, 0], [0.9, 0.05, 0, 0]] as const)
    mesh(new THREE.BoxGeometry(w, h, 0.06), mat(0x1e120a), x, y, 0.03, win, false);
  const moon = new THREE.PointLight(0x6a86d0, 0.8, 4, 2); moon.position.set(-RW + 0.8, 1.7, 0.8); g.add(moon);

  // hanging banners on +z wall
  for (const [x, c] of [[-1.5, 0x6a1c1c], [1.5, 0x1c3a5a]] as const) {
    const b = mesh(geo('r:banner', () => new THREE.PlaneGeometry(0.7, 1.3)), mat(c, { side: THREE.DoubleSide, rough: 1 }), x, 2.2, RW - 0.06, g, false);
    b.rotation.y = Math.PI;
  }

  // ---- the table
  buildTableTop(g);

  // ---- hanging lamp (the one shadow light)
  const lampG = chandelier(H - 2.05 - 0.36); lampG.position.set(0, 2.05, 0); g.add(lampG);
  const lamp = new THREE.SpotLight(0xffc27a, 9, 6, Math.PI / 3.2, 0.6, 1.4);
  lamp.position.set(0, 2.0, 0); lamp.target.position.set(0, 0, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.01;
  lamp.shadow.camera.near = 0.5; lamp.shadow.camera.far = 4;
  g.add(lamp, lamp.target);
  // a soft light at candle height, so faces are lit from the table as they would be, not from the ceiling
  const fill = new THREE.PointLight(0xffc490, 1.9, 7, 1.2); fill.position.set(0, 1.22, 0); g.add(fill);
  flickers.push({ light: fill, base: 1.9, f1: 0.9, f2: 1.4, p: 1.2 });

  g.add(new THREE.HemisphereLight(0xffc89a, 0x1a0d06, 0.55));
  // the whole room is static apart from the fire: one mesh per material (~150 meshes → ~40)
  mergeStatic(g);
  return { group: g, lamp, fill, flickers, candleSpots };
}

/** A cluster of candles on a little brass dish. `light` adds a flickering point light (keep these few). */
export function candleCluster(n: number, light: boolean, flickers: Room['flickers'], seed: number): THREE.Group {
  const { group: cg, flames } = candleDish(n, seed);
  if (light) {
    const l = new THREE.PointLight(0xffa150, 1.4, 2.6, 1.6); l.position.set(0, 0.2, 0); cg.add(l);
    flickers.push({ light: l, base: 1.4, f1: 1.1 + hash(seed, 7), f2: 2.3, p: seed, flame: flames[0] });
  }
  return cg;
}

export const mug = (color: number): THREE.Group => tankard(color, color & 15);
