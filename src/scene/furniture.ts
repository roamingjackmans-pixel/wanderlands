// The table, chairs, candles, mugs and lamp: carved, turned and beaten rather than stacked cylinders.
import * as THREE from 'three';
import { type Paint, Figure, blend, clayMat, rgb, scale, shade } from './figure';
import { type Sd, type V, TAU, both, cap, clamp, cut, ell, fbm, fn, gauss, half, lathe, mix, mmul, noise, push, put, rbox, rnd, rotM, sph, ss, su, torus, tube, un } from './sculpt';
import { TABLE_Y, canvasTex, hash, mergeStatic } from './util';
import { glow } from './pets';

/** Wood: long grain running along `dir`, darker in the hollows, rubbed on the edges. */
export const wood = (c: number, dir: 0 | 1 | 2, o: Partial<Paint> = {}): Paint => { const deep = rgb(shade(c, 0.42)), lit = rgb(shade(c, 1.5)); return { col: c, rough: 0.5, grain: [0, 0, 0.0011, 0], uv: dir === 1 ? [26, 2.2, 26, 26] : dir === 0 ? [2.2, 26, 2.2, 26] : [2.2, 26, 26, 2.2], worn: 0.65, ao: 1.15, ...o, tint: (x, y, z, nx, ny, nz, k) => { const s = dir === 1 ? [60, 3, 60] : dir === 0 ? [3, 60, 60] : [60, 60, 3], n = noise(x * s[0]! , y * s[1]!, z * s[2]!), m = noise(x * s[0]! * 0.3 + 5, y * s[1]! * 0.4, z * s[2]! * 0.3); blend(k, deep, clamp(0.28 + n * 0.55 + m * 0.3, 0, 0.8)); blend(k, lit, clamp(-n * 0.3 + m * 0.25, 0, 0.45)); o.tint?.(x, y, z, nx, ny, nz, k); } }; };
const brass = (o: Partial<Paint> = {}): Paint => ({ col: 0xc08f3e, rough: 0.3, metal: 0.95, grain: [0, 0, 0.0002, 0], uv: 9, mot: 0.1, worn: 0.5, ao: 1.1, tint: (x, y, z, _a, _b, _c, c) => blend(c, rgb(0x6a4c20), 0.35 * ss(0.05, 0.6, fbm(x * 30, y * 30, z * 30))), ...o });
const iron: Paint = { col: 0x3c3a3a, rough: 0.5, metal: 0.8, grain: [0, 0, 0.0009, 0], uv: 9, mot: 0.2, worn: 0.7, ao: 1.2 };
export const made = (f: Figure, shadow = true): THREE.Mesh => { const m = new THREE.Mesh(f.build(), clayMat()); m.castShadow = shadow; m.receiveShadow = true; m.userData.dynamic = true; return m; };
const around = (n: number, d: (i: number, g: number) => Sd): Sd => un(...Array.from({ length: n }, (_, i) => d(i, (i / n) * TAU)));
/** Repeat one wedge of a shape n times round the y axis: cheap, however many there are. */
function ringOf(n: number, s: Sd, b: Sd['b']): Sd { const w = TAU / n; return fn((x, y, z) => { const g = Math.atan2(x, z), r = Math.hypot(x, z), q = g - Math.round(g / w) * w; return s.f(Math.sin(q) * r, y, Math.cos(q) * r); }, b); }

// ------------------------------------------------------------------------------------------------ painted surfaces
/** Oak boards seen from above: colour and height, with rays, knots and joints. */
function boards(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const N = 1024, B = 9, d = new Uint8ClampedArray(N * N * 4), h = new Uint8ClampedArray(N * N * 4);
  const knots = Array.from({ length: 9 }, (_, i) => ({ x: rnd(i, 1) * N, y: (Math.floor(rnd(i, 2) * B) + 0.3 + 0.4 * rnd(i, 4)) * (N / B), r: 6 + 9 * rnd(i, 3) }));
  for (let y = 0; y < N; y++) { const bi = Math.floor(y / (N / B)), fy = y / (N / B) - bi, tone = 0.82 + 0.34 * rnd(bi, 7), off = rnd(bi, 8) * 900, joint = rnd(bi, 9) * N; for (let x = 0; x < N; x++) {
    let py = y, dark = 0; for (const k of knots) { if (Math.floor(k.y / (N / B)) !== bi) continue; const dx = (x - k.x) * 0.45, dy = y - k.y, q = Math.hypot(dx, dy); py += Math.sign(dy || 1) * -k.r * 1.6 * Math.exp(-((q / (k.r * 2.4)) ** 2)); dark = Math.max(dark, Math.exp(-((q / k.r) ** 3))); }
    const g1 = noise((x + off) * 0.006, py * 0.11, bi * 9), g2 = noise((x + off) * 0.02, py * 0.55, bi * 7 + 3), ring = Math.sin(py * 0.34 + 5 * g1 + noise((x + off) * 0.002, py * 0.02, bi) * 14), pore = Math.max(0, noise((x + off) * 0.045, py * 1.6, bi + 20) - 0.34) * 2.2;
    const edge = ss(0, 0.028, fy) * ss(1, 0.972, fy) * ss(0, 3, Math.abs(x - joint)), v = clamp((0.62 + 0.13 * ring + 0.15 * g1 + 0.1 * g2 - pore * 0.4) * tone * (1 - 0.72 * dark), 0.08, 1.3) * mix(0.28, 1, edge), o = (y * N + x) * 4;
    d[o] = 150 * v + 10; d[o + 1] = 92 * v + 5; d[o + 2] = 50 * v + 2; d[o + 3] = 255;
    h[o] = h[o + 1] = h[o + 2] = 255 * clamp((0.74 + 0.05 * ring + 0.05 * g2 - pore * 0.35 - 0.2 * dark) * mix(0.2, 1, edge), 0, 1); h[o + 3] = 255;
  } }
  const put2 = (a: Uint8ClampedArray, srgb: boolean): THREE.CanvasTexture => { const t = canvasTex(N, N, (c) => { c.putImageData(new ImageData(a as Uint8ClampedArray<ArrayBuffer>, N, N), 0, 0); }); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  return { map: put2(d, true), bump: put2(h, false) };
}
/** Green baize: brushed wool, worn paler where arms rest, a gold braid stitched round the edge with a knotwork border. */
function baize(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const N = 2048, C = N / 2;
  const map = canvasTex(N, N, (c) => {
    const gr = c.createRadialGradient(C, C, N * 0.04, C, C, C); gr.addColorStop(0, '#35694a'); gr.addColorStop(0.62, '#28533a'); gr.addColorStop(0.9, '#1e402c'); gr.addColorStop(1, '#152c1f'); c.fillStyle = gr; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 26; i++) { const x = hash(i, 1) * N, y = hash(i, 2) * N, r = 120 + hash(i, 3) * 260, q = c.createRadialGradient(x, y, 0, x, y, r), l = hash(i, 4) > 0.5; q.addColorStop(0, l ? 'rgba(120,170,120,0.09)' : 'rgba(6,18,10,0.13)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 52000; i++) { const x = hash(i, 5) * N, y = hash(i, 6) * N, a = hash(i, 7) * 6.28, l = 3 + hash(i, 8) * 9; c.strokeStyle = hash(i, 9) > 0.52 ? `rgba(150,200,150,${0.04 + 0.08 * hash(i, 10)})` : `rgba(4,14,8,${0.06 + 0.12 * hash(i, 10)})`; c.lineWidth = 0.8 + hash(i, 11); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6 + 2, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l); c.stroke(); }
    // knotwork: two waves passing over and under each other
    const n = 44, R = C * 0.905, A = C * 0.021, seg = 1760, pt = (g: number, s: number): [number, number] => { const r = R + s * A * Math.cos(g * n / 2); return [C + Math.sin(g) * r, C + Math.cos(g) * r]; };
    const strand = (s: number, from: number, to: number): void => { for (const [w, col] of [[12, 'rgba(8,20,12,0.85)'], [7.5, '#8a6a30'], [3.2, '#d6b264']] as const) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.beginPath(); for (let i = from; i <= to; i++) { const p = pt(i / seg * TAU, s); i === from ? c.moveTo(...p) : c.lineTo(...p); } c.stroke(); } };
    const step = seg / n; for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1; strand(-s, Math.round(k * step) - 1, Math.round((k + 1) * step) + 1); } for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1; strand(s, Math.round((k + 0.12) * step), Math.round((k + 0.88) * step)); }
    for (const [r, w, col] of [[0.95, 9, '#7a5c28'], [0.95, 4, '#cfa957'], [0.86, 6, '#7a5c28'], [0.86, 2.6, '#cfa957']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(C, C, C * r, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(240,215,150,0.75)'; c.lineWidth = 3; c.setLineDash([13, 9]); c.beginPath(); c.arc(C, C, C * 0.978, 0, TAU); c.stroke(); c.setLineDash([]);
  });
  const bump = canvasTex(512, 512, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const x = hash(i, 5) * 512, y = hash(i, 6) * 512, a = hash(i, 7) * 6.28, l = 3 + hash(i, 8) * 7, v = hash(i, 9) > 0.5; c.strokeStyle = v ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)'; c.lineWidth = 1 + hash(i, 11); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
  bump.colorSpace = THREE.NoColorSpace; bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(9, 9); map.anisotropy = 4; return { map, bump };
}

/** One bend of the running vine round the rim (u along the table, v across the moulding), as colour and surface normals. */
function carving(profile: THREE.SplineCurve): { map: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const W = 1024, H = 512, REP = 24, LEN = TAU * 1.15 / REP, ACR = profile.getLength(), h = new Float32Array(W * H), yAt = Array.from({ length: H }, (_, j) => profile.getPointAt(j / (H - 1)).y - TABLE_Y);
  const per = (a: number, p: number): number => a - Math.round(a / p) * p, loop = (u: number, k: number, v: number, w: number): number => noise(u * k, v, w) * (1 - u) + noise(u * k - k, v, w) * u;
  const rAt = Array.from({ length: H }, (_, j) => profile.getPointAt(j / (H - 1)).x); let crown = 0; for (let j = 0; j < H; j++) if (rAt[j]! > rAt[crown]!) crown = j; const mid = crown / (H - 1) * ACR; // the widest line of the moulding carries the vine
  for (let j = 0; j < H; j++) { const v = j / (H - 1) * ACR, y = yAt[j]!, face = Math.abs(v - mid) < 0.04 ? ss(-0.0625, -0.0585, y) * ss(-0.0035, -0.0085, y) : 0; for (let i = 0; i < W; i++) {
    const u = i / W, x = u * LEN; let k = 0;
    if (y < -0.003 && rAt[j]! > 1.12) {
      const q = v - mid, A = 0.0125, sy = A * Math.sin(u * TAU), slope = Math.hypot(1, A * TAU / LEN * Math.cos(u * TAU)), stem = Math.max(0, 1 - ((q - sy) / slope / 0.0034) ** 2) ** 0.5;
      k = stem * 0.0034;
      for (const s of [1, -1]) for (const [cu, sz, tilt] of [[s > 0 ? 0.25 : 0.75, 1, -0.2], [s > 0 ? 0.47 : 0.97, 0.72, 0.75]] as const) { // leaves hang into each bend
        const dx = per(x - cu * LEN, LEN), dy = q + s * 0.0045 * sz, c = Math.cos(tilt * s), n = Math.sin(tilt * s), X = (dx * c + dy * n) / (0.034 * sz), Z = (-dx * n + dy * c) / (0.0115 * sz), w = Math.sqrt(Math.max(0, 1 - X * X)) * (1 - 0.35 * X) * (0.86 + 0.14 * Math.cos(X * 16)), in1 = ss(1, 0.72, Math.abs(Z) / Math.max(w, 0.02)) * (Math.abs(X) < 1 ? 1 : 0);
        const vein = 0.5 * gauss(Z, 0.1) + 0.28 * Math.max(0, Math.sin((X * 9 - Math.abs(Z) * 3.5))) ** 3, dome = 0.6 + 0.4 * Math.abs(Z);
        k = Math.max(k, in1 * (0.0044 * dome - 0.0021 * vein));
      }
      for (const s of [1, -1]) { const dx = per(x - (s > 0 ? 0.02 : 0.52) * LEN, LEN), dy = q - s * 0.0155; for (const [ox, oy] of [[0, 0], [0.0052, 0.002], [0.0026, -0.0046]] as const) { const d = Math.hypot(dx - ox, dy - oy * s) / 0.0036; if (d < 1) k = Math.max(k, 0.0048 * Math.sqrt(1 - d * d)); } } // berries
      k = k * face; if (y < -0.0695 && y > -0.0935) { const bw = LEN / 14, dx = per(x, bw), d = Math.hypot(dx, (y + 0.0815) * 1.0) / (bw * 0.4); k = d < 1 ? 0.0052 * Math.sqrt(1 - d * d) : 0; } // a string of beads below
    }
    const grain = loop(u, 9, v * 1500, 1);
    h[j * W + i] = k + 0.00016 * grain;
  } }
  const c = new Uint8ClampedArray(W * H * 4), nm = new Uint8ClampedArray(W * H * 4), at = (i: number, j: number): number => h[clamp(j, 0, H - 1) * W + ((i % W) + W) % W]!, dx = LEN / W, dy = ACR / H;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (j * W + i) * 4, z = at(i, j), gx = (at(i + 1, j) - at(i - 1, j)) / (2 * dx), gy = (at(i, j + 1) - at(i, j - 1)) / (2 * dy), l = Math.hypot(gx, gy, 1);
    nm[o] = 127.5 + 127.5 * -gx / l; nm[o + 1] = 127.5 + 127.5 * -gy / l; nm[o + 2] = 127.5 + 127.5 / l; nm[o + 3] = 255;
    let av = 0; for (const [a, b] of [[14, 0], [-14, 0], [0, 26], [0, -26], [9, 17], [-9, 17], [9, -17], [-9, -17]] as const) av += at(i + a, j + b); av /= 8;
    const hollow = clamp((av - z) / 0.0022, 0, 1), proud = clamp((z - av) / 0.0022, 0, 1), y = yAt[j]!, u = i / W, v = j / H * ACR, g1 = loop(u, 7, v * 900, 4), groove = Math.max(ss(0.004, 0, Math.abs(y + 0.0672)), ss(0.003, 0, Math.abs(y + 0.0005)) * 0) * 0.6;
    const e = (0.72 + 0.2 * g1) * (1 - 0.68 * hollow) * (1 - groove) * (1 + 0.55 * proud);
    c[o] = clamp(158 * e, 8, 255); c[o + 1] = clamp(88 * e * (1 + 0.1 * proud), 4, 255); c[o + 2] = clamp(44 * e, 2, 255); c[o + 3] = 255;
  }
  // canvas rows run downwards, texture rows upwards: write them flipped
  const tex = (a: Uint8ClampedArray, srgb: boolean): THREE.CanvasTexture => { const t = canvasTex(W, H, (g) => { const im = new ImageData(W, H); for (let j = 0; j < H; j++) im.data.set(a.subarray(j * W * 4, (j + 1) * W * 4), (H - 1 - j) * W * 4); g.putImageData(im, 0, 0); }); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(REP, 1); t.anisotropy = 4; return t; };
  return { map: tex(c, true), normal: tex(nm, false) };
}

// ------------------------------------------------------------------------------------------------ the table
export function buildTableTop(g: THREE.Group): void {
  const top = new THREE.Group(); g.add(top);
  /** marks what should mirror the room */
  const shine = <M extends THREE.Material>(m: M): M => { m.userData.shine = true; return m; };
  const B = boards(), wm = shine(new THREE.MeshStandardMaterial({ map: B.map, bumpMap: B.bump, bumpScale: 2.2, roughness: 0.5 }));
  const disc = new THREE.Mesh(new THREE.RingGeometry(1.04, 1.12, 96, 1).rotateX(-Math.PI / 2), wm); disc.position.y = TABLE_Y - 0.0052; disc.receiveShadow = true; top.add(disc);
  const F = baize(), fm = shine(new THREE.MeshStandardMaterial({ map: F.map, bumpMap: F.bump, bumpScale: 1.4, roughness: 0.97 }));
  const felt = new THREE.Mesh(new THREE.CircleGeometry(1.05, 96).rotateX(-Math.PI / 2), fm); felt.position.y = TABLE_Y; felt.receiveShadow = true; top.add(felt);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.0062, 6, 128).rotateX(Math.PI / 2), shine(new THREE.MeshStandardMaterial({ color: 0xa8843e, roughness: 0.6, metalness: 0.25 }))); lip.position.y = TABLE_Y - 0.0025; lip.receiveShadow = true; top.add(lip);

  // the rim: a turned ring, its vine carving held in the surface (crisp at any distance, no seams, few triangles)
  const Y = TABLE_Y, prof: [number, number][] = [[1.098, Y - 0.095], [1.126, Y - 0.096], [1.137, Y - 0.09], [1.141, Y - 0.08], [1.137, Y - 0.07], [1.133, Y - 0.067], [1.143, Y - 0.062], [1.153, Y - 0.05], [1.157, Y - 0.034], [1.155, Y - 0.018], [1.148, Y - 0.006], [1.138, Y + 0.0005], [1.126, Y + 0.001], [1.114, Y - 0.001], [1.107, Y - 0.006], [1.098, Y - 0.007]];
  const curveP = new THREE.SplineCurve(prof.map(([a, b]) => new THREE.Vector2(a, b))), rimG = new THREE.LatheGeometry(curveP.getSpacedPoints(26), 160), C = carving(curveP);
  const rim = new THREE.Mesh(rimG, shine(new THREE.MeshStandardMaterial({ map: C.map, normalMap: C.normal, roughness: 0.42 }))); rim.castShadow = rim.receiveShadow = true; top.add(rim);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.02, 0.06, 48, 1, false), new THREE.MeshStandardMaterial({ color: 0x3a2212, roughness: 0.8 })); under.position.y = Y - 0.085; under.castShadow = under.receiveShadow = true; top.add(under);

  // the pedestal: turned, fluted, on four carved feet
  const f = new Figure(1.9, 'pedestal');
  const post = push(lathe([[0.001, 0.12], [0.15, 0.12], [0.165, 0.15], [0.14, 0.18], [0.1, 0.21], [0.085, 0.27], [0.125, 0.36], [0.14, 0.43], [0.115, 0.51], [0.078, 0.56], [0.09, 0.585], [0.11, 0.6], [0.1, 0.62], [0.13, 0.66], [0.22, 0.705], [0.24, 0.715], [0.001, 0.715]]), 0.01, (x, y, z) => -0.0085 * Math.abs(Math.sin(Math.atan2(x, z) * 9)) ** 0.7 * ss(0.29, 0.32, y) * ss(0.52, 0.49, y));
  const foot = (g: number): Sd => { const s = Math.sin(g), k = Math.cos(g), at = (r: number, y: number): V => [s * r, y, k * r]; return su(0.02, tube([at(0.08, 0.24), at(0.2, 0.22), at(0.33, 0.11), at(0.47, 0.06), at(0.56, 0.055)], [0.058, 0.056, 0.047, 0.042, 0.046], { n: 18 }), sph(at(0.575, 0.052), 0.05), ...[-0.42, 0, 0.42].map((a) => cap([s * 0.59 + Math.sin(g + a) * 0.02, 0.04, k * 0.59 + Math.cos(g + a) * 0.02], [s * 0.6 + Math.sin(g + a) * 0.055, 0.017, k * 0.6 + Math.cos(g + a) * 0.055], 0.023, 0.013))); };
  f.part(both(su(0.03, post, ...[0, 1, 2, 3].map((i) => foot(i * Math.PI / 2 + Math.PI / 4))), half([0, 0.001, 0], [0, -1, 0])), wood(0x57321a, 1), { cell: 0.0125 });
  top.add(made(f, false));
}

// ------------------------------------------------------------------------------------------------ chairs
export function buildChairMesh(coarse = 1.9): THREE.Mesh {
  const f = new Figure(coarse, 'chair'), W = wood(0x5e371d, 1), bz = (x: number, y: number): number => -0.205 - 0.075 * ss(0.5, 1.15, y) + 0.055 * (x / 0.2) ** 2;
  const seat = push(both(su(0.02, rbox([0, 0.462, -0.005], [0.225, 0.022, 0.215], 0.02), ell([0, 0.462, 0.05], [0.235, 0.022, 0.18])), half([0, 0.435, 0], [0, -1, 0])), 0.014, (x, _y, z) => -0.0085 * (gauss(x - 0.085, 0.075) + gauss(x + 0.085, 0.075)) * gauss(z - 0.02, 0.12) + 0.001 * noise(x * 20, 0, z * 70));
  const leg = (sx: number, z: number, lean: number): Sd => { const p = (t: number): V => [sx * (0.17 + 0.025 * t), 0.45 * (1 - t), z + lean * t]; const l: Sd[] = [cap(p(0), p(1), 0.0215, 0.0165)]; for (const [t, r] of [[0.16, 0.028], [0.24, 0.0325], [0.33, 0.026], [0.62, 0.0285], [0.7, 0.024], [0.94, 0.026]] as const) l.push(ell(p(t), [r, 0.017, r])); return su(0.008, ...l); };
  const post = (sx: number): Sd => tube([[sx * 0.185, 0.45, -0.19], [sx * 0.192, 0.7, bz(0.19, 0.7)], [sx * 0.198, 0.95, bz(0.19, 0.95)], [sx * 0.2, 1.1, bz(0.19, 1.1)]], [0.023, 0.021, 0.0205, 0.0195], { n: 14 });
  const rail = (y: number, h: number, r: number, arch = 0): Sd => fn((x, Y2, z) => { const yy = y + arch * (1 - (x / 0.21) ** 2), q = Math.hypot(Math.max(0, Math.abs(Y2 - yy) - h), z - bz(x, Y2)); return Math.max(q - r, Math.abs(x) - 0.205) * 0.9; }, [-0.21, y - h - r, -0.32, 0.21, y + h + r + arch, -0.1]);
  const crest = push(rail(1.105, 0.03, 0.0175, 0.038), 0.012, (x, y, z) => {
    const u = Math.abs(x), v = y - 1.1 - 0.038 * (1 - (x / 0.21) ** 2), front = ss(-0.012, 0.006, z - bz(x, y)), R0 = Math.hypot(x, v);
    const petals = ss(0.034, 0.03, R0) * (0.35 + 0.65 * Math.abs(Math.cos(Math.atan2(x, v) * 4)) ** 0.7) * ss(0.007, 0.013, R0) + 1.2 * ss(0.0095, 0.006, R0);
    const L = (u - 0.1) / 0.062, w = 0.021 * (1 - 0.45 * L) * Math.sqrt(Math.max(0, 1 - L * L)), leaf = ss(w + 0.002, w - 0.004, Math.abs(v)) * (0.55 + 0.45 * Math.abs(Math.sin((u - Math.abs(v) * 1.1) * 210))) * (1 - 0.8 * gauss(v, 0.0022));
    return front * (0.0095 * Math.max(petals, leaf * 0.85) - 0.003);
  });
  const spl: Sd[] = [-0.108, -0.054, 0, 0.054, 0.108].map((x) => { const p: V[] = [0.566, 0.65, 0.76, 0.87, 0.98, 1.08].map((y): V => [x * (1 + 0.12 * (y - 0.5)), y, bz(x, y)]); return tube(p, [0.0115, 0.0105, 0.017, 0.0165, 0.0105, 0.0115], { n: 16 }); });
  const s = (z: number): Sd => su(0.006, cap([-0.18, 0.18, z], [0.18, 0.18, z], 0.0125), ell([0, 0.18, z], [0.03, 0.02, 0.02]));
  f.part(su(0.008, seat, leg(1, 0.165, 0.03), leg(-1, 0.165, 0.03), leg(1, -0.18, -0.04), leg(-1, -0.18, -0.04), s(0.178), s(-0.196), cap([0.183, 0.21, 0.175], [0.183, 0.21, -0.19], 0.0115), cap([-0.183, 0.21, 0.175], [-0.183, 0.21, -0.19], 0.0115)), W, { cell: 0.0098 });
  f.part(crest, W, { cell: 0.0052 });
  f.part(su(0.007, post(1), post(-1), rail(0.565, 0.014, 0.0125), ...spl, sph([0.2, 1.128, bz(0.19, 1.12)], 0.024), sph([-0.2, 1.128, bz(0.19, 1.12)], 0.024)), W, { cell: 0.0076 });
  return made(f);
}

// ------------------------------------------------------------------------------------------------ candles
const FLAME_V = `varying vec2 vU; varying float vF; uniform float uT; void main(){ vU = uv; float s = uT * 7.0 + modelMatrix[3].x * 31.0 + modelMatrix[3].z * 17.0; vec3 p = position; float h = uv.y; p.x += ( sin( s ) * 0.0016 + sin( s * 1.73 ) * 0.0011 ) * h * h; p.z += cos( s * 1.31 ) * 0.0013 * h * h; p.y *= 1.0 + 0.07 * sin( s * 1.9 ); vec4 mv = modelViewMatrix * vec4( p, 1.0 ); vec3 n = normalize( normalMatrix * normal ); vF = abs( dot( n, normalize( -mv.xyz ) ) ); gl_Position = projectionMatrix * mv; }`;
const FLAME_F = `varying vec2 vU; varying float vF; void main(){ float h = vU.y; vec3 c = mix( vec3( 1.0, 0.93, 0.66 ), vec3( 1.0, 0.55, 0.13 ), smoothstep( 0.25, 1.0, h + ( 1.0 - vF ) * 0.55 ) ); c = mix( vec3( 0.16, 0.34, 1.0 ), c, smoothstep( 0.0, 0.2, h ) ); float a = smoothstep( 0.0, 0.55, vF ) * smoothstep( 0.0, 0.07, h ) * mix( 1.0, 0.5, h ); gl_FragColor = vec4( c * ( 1.15 + 0.5 * vF ), a ); }`;
let flameM: THREE.ShaderMaterial | null = null, flameG: THREE.BufferGeometry | null = null, haloM: THREE.SpriteMaterial | null = null;
/** Every flame shares one moving material; the room ticks it. */
export const flameMat = (): THREE.ShaderMaterial => (flameM ??= new THREE.ShaderMaterial({ vertexShader: FLAME_V, fragmentShader: FLAME_F, uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.NormalBlending }));
const FIRE_F = `varying vec2 vU; varying float vF; void main(){ float h = vU.y; vec3 c = mix( vec3( 1.0, 0.78, 0.3 ), vec3( 0.95, 0.24, 0.03 ), smoothstep( 0.05, 0.95, h + ( 1.0 - vF ) * 0.6 ) ); float a = smoothstep( 0.05, 0.85, vF ) * smoothstep( 0.0, 0.22, h ) * ( 1.0 - 0.55 * h ); gl_FragColor = vec4( c, a * 0.85 ); }`;
let fireM: THREE.ShaderMaterial | null = null, fireG: THREE.BufferGeometry | null = null;
/** A tongue of hearth fire: wide at the logs, licking up to a bent point. */
function tongue(): THREE.Mesh {
  fireM ??= new THREE.ShaderMaterial({ vertexShader: FLAME_V, fragmentShader: FIRE_F, uniforms: flameMat().uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  fireG ??= (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 18; i++) { const t = i / 18; p.push(new THREE.Vector2(0.0098 * (0.55 + 0.45 * Math.sin(Math.min(1, t * 3.2) * Math.PI / 2)) * (1 - t) ** 0.85 + 0.0001, t * 0.037)); } const g = new THREE.LatheGeometry(p, 14), q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) { const h = q.getY(i) / 0.037; q.setX(i, q.getX(i) + 0.0042 * Math.sin(h * 4.4) * h); } g.computeVertexNormals(); return g; })();
  const m = new THREE.Mesh(fireG, fireM); m.renderOrder = 3; return m;
}
export function flame(scaleBy = 1, halo = true): THREE.Group {
  flameG ??= (() => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push(new THREE.Vector2(0.0072 * Math.sin(Math.PI * t ** 0.62) * (1 - 0.35 * t) + 0.0001, t * 0.037)); } return new THREE.LatheGeometry(p, 12); })();
  const g = new THREE.Group(), m = new THREE.Mesh(flameG, flameMat()); m.renderOrder = 3; g.add(m);
  if (halo) { haloM ??= new THREE.SpriteMaterial({ map: glow(), color: 0xff9a3c, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }); const s = new THREE.Sprite(haloM); s.scale.setScalar(0.17); s.position.y = 0.016; s.renderOrder = 4; g.add(s); }
  g.scale.setScalar(scaleBy); g.userData.dynamic = true; return g;
}
/** Logs burning in the hearth: crossed bark logs, embers and a bank of living flames. */
export function hearthFire(): THREE.Group {
  const g = new THREE.Group(); g.userData.dynamic = true;
  const log = (a: V, b: V, r: number, k: number): Sd => push(cut(cap(a, b, r), half(b, [b[0] - a[0], b[1] - a[1], b[2] - a[2]].map((q) => -q / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) as V), 0.004), 0.012, (x, y, z) => 0.008 * noise(x * 14 + k, y * 60, z * 60));
  const f = new Figure(2, 'hearth'), ember = rgb(0xff5a14), ash = rgb(0x6a625c);
  f.part(un(log([-0.3, 0.045, -0.05], [0.3, 0.05, 0.04], 0.052, 1), log([-0.27, 0.05, 0.1], [0.28, 0.05, 0.11], 0.047, 5), log([-0.24, 0.13, 0.0], [0.2, 0.15, 0.09], 0.044, 9)), { col: 0x2c1c12, rough: 0.9, ao: 0.8, uv: [3, 20, 20, 20], grain: [0, 0, 0.0016, 0], emi: 0.35, tint: (x, y, z, _a, ny, _c, c) => { blend(c, ember, ss(0.15, 0.5, noise(x * 24, y * 30, z * 30)) * ss(0.17, 0.05, y) * (ny < 0.4 ? 1 : 0.35)); blend(c, ash, 0.5 * ss(0.1, 0.5, noise(x * 40, 3, z * 40)) * ss(0.3, 0.9, ny)); } }, { cell: 0.012 });
  const m = made(f, false); g.add(m);
  for (const [x, z, k] of [[-0.2, 0.06, 4.2], [-0.09, 0.02, 7.4], [0.01, 0.07, 9.2], [0.1, 0.0, 6.6], [0.19, 0.07, 4.8], [-0.14, 0.12, 5.2], [0.08, 0.13, 5.6]] as const) { const fl = tongue(); fl.scale.set(k * 1.25, k * 1.15, k); fl.rotation.y = k * 2.3; fl.position.set(x, 0.07, z); g.add(fl); }
  return g;
}
/** Potion bottles: a round flask, a tall wine shape and a squat jar. */
export function bottleShape(kind: number, h: number): THREE.BufferGeometry {
  const P = ([[[0, 0], [0.03, 0], [0.05, 0.12], [0.056, 0.3], [0.046, 0.48], [0.022, 0.62], [0.0135, 0.7], [0.0135, 0.92], [0.0185, 0.95], [0.017, 1], [0, 1]], [[0, 0], [0.036, 0], [0.04, 0.03], [0.04, 0.55], [0.034, 0.66], [0.015, 0.76], [0.013, 0.92], [0.0175, 0.95], [0.016, 1], [0, 1]], [[0, 0], [0.044, 0], [0.052, 0.08], [0.052, 0.62], [0.04, 0.76], [0.022, 0.82], [0.02, 0.92], [0.026, 0.95], [0.024, 1], [0, 1]]] as [number, number][][])[kind % 3]!;
  return new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y * h)), 16);
}
export function disposeFurniture(): void { flameM?.dispose(); flameG?.dispose(); haloM?.dispose(); fireM?.dispose(); fireG?.dispose(); fireM = null; fireG = null; contactM?.map?.dispose(); contactM?.dispose(); contactG?.dispose(); flameM = null; flameG = null; haloM = null; contactM = null; contactG = null; }
/** One candle: a guttering top with a lit pool, runs of wax down the side, a bent black wick. Returns where the flame sits. */
function candle(at: V, h: number, r: number, seed: number): { wax: Sd; wick: Sd; tip: V } {
  const [x, y, z] = at, l: Sd[] = [cap([x, y + 0.004, z], [x + 0.001, y + h - 0.006, z], r * 1.06, r * 0.97)], T = y + h;
  l.push(torus([x, T - 0.0015, z], r * 0.82, r * 0.26));
  for (let i = 0; i < 6; i++) { const g = rnd(i, seed) * TAU, len = h * (0.25 + 0.7 * rnd(i, seed + 1)), sx = Math.sin(g), sz = Math.cos(g), w = 0.0026 + 0.0018 * rnd(i, seed + 2); l.push(tube([[x + sx * r * 0.9, T, z + sz * r * 0.9], [x + sx * r * 1.05, T - len * 0.4, z + sz * r * 1.05], [x + sx * r * 1.08, T - len, z + sz * r * 1.08]], [w * 0.9, w * 0.8, w * 1.5], { n: 6 })); }
  for (let i = 0; i < 4; i++) { const g = rnd(i, seed + 5) * TAU; l.push(ell([x + Math.sin(g) * r * 1.1, y + 0.002, z + Math.cos(g) * r * 1.1], [r * 0.7, 0.0045, r * 0.62])); }
  const wax = cut(su(0.0045, ...l), ell([x, T + 0.003, z], [r * 0.72, 0.0075, r * 0.72]), 0.002);
  return { wax, wick: tube([[x, T - 0.007, z], [x + 0.0004, T + 0.002, z], [x + 0.0022, T + 0.007, z + 0.0008]], [0.0011, 0.001, 0.0008]), tip: [x + 0.0012, T + 0.0025, z] };
}
const waxPaint = (tops: { x: number; z: number; T: number }[]): Paint => ({ col: 0xe0cfa8, rough: 0.42, soft: 0.12, emi: 0.07, mot: 0.02, grain: [0, 0, 0.00012, 0], ao: 0.3, tint: (x, y, z, _a, _b, _c, c) => { let k = 0; for (const t of tops) k = Math.max(k, Math.exp(-Math.max(0, t.T - y) / 0.026) * gauss(Math.hypot(x - t.x, z - t.z), 0.03)); c[0] = Math.min(1, c[0] * (1 + 0.5 * k)); c[1] = c[1] * (1 + 0.12 * k); c[2] = c[2] * (1 - 0.35 * k); } });

let contactM: THREE.MeshBasicMaterial | null = null, contactG: THREE.PlaneGeometry | null = null;
/** The soft dark ring where something stands on the felt. */
function contact(r: number): THREE.Mesh {
  contactM ??= new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(0.78, 'rgba(255,255,255,0.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, 128, 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }) });
  contactG ??= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2) as THREE.PlaneGeometry;
  const m = new THREE.Mesh(contactG, contactM); m.scale.setScalar(r); m.position.y = 0.0012; m.renderOrder = 1; m.userData.dynamic = true; return m;
}

/** A dish of candles that have been burning all evening. */
export function candleDish(n: number, seed: number): { group: THREE.Group; flames: THREE.Object3D[] } {
  const g = new THREE.Group(), f = new Figure(1.4, `candles:${n}:${seed}`), R = n > 1 ? 0.082 : 0.062;
  const dish = push(fn((x, y, z) => { const r = Math.hypot(x, z), u = r / R, h = 0.0045 + 0.011 * ss(0.72, 1, u) ** 1.4; return Math.max(y - h - 0.0024, -y, r - R - 0.0018 * Math.cos(Math.atan2(x, z) * 16)) * 0.75; }, [-R * 1.05, 0, -R * 1.05, R * 1.05, 0.02, R * 1.05]), 0.002, (x, _y, z) => 0.0009 * noise(x * 70, 1, z * 70));
  const ring = su(0.003, put(torus([0, 0, 0], 0.0165, 0.0036), [R + 0.014, 0.012, 0], rotM(0, 0, 0.25)), rbox([R + 0.001, 0.0125, 0], [0.007, 0.0022, 0.0085], 0.002));
  f.part(un(dish, torus([0, 0.0165, 0], R * 0.985, 0.0036), ring, torus([0, 0.0032, 0], R * 0.6, 0.0036)), brass(), { cell: 0.0034 });
  const cs = Array.from({ length: n }, (_, i) => { const h = 0.05 + hash(seed, i) * 0.085, a = (i / n) * TAU + seed, r = n > 1 ? 0.034 : 0; return candle([Math.cos(a) * r, 0.008, Math.sin(a) * r], h, 0.0165 + 0.003 * hash(seed, i + 9), seed * 7 + i * 13); });
  const pool = push(ell([0, 0.0075, 0], [R * 0.72, 0.0052, R * 0.66]), 0.003, (x, _y, z) => 0.002 * noise(x * 60, 2, z * 60));
  const paint = waxPaint(cs.map((c) => ({ x: c.tip[0], z: c.tip[2], T: c.tip[1] })));
  f.part(su(0.005, pool, ...cs.map((c) => c.wax)), paint, { cell: 0.0034 }); f.part(un(...cs.map((c) => c.wick)), { col: 0x140c08, rough: 0.9 }, { cell: 0.0014 }, null, false);
  const m = made(f); m.receiveShadow = false; g.add(m); // wax lets light through: the lamp's shadow would only speckle it
  g.add(contact(R * 1.5));
  const flames = cs.map((c) => { const fl = flame(0.85 + 0.3 * hash(seed, 31)); fl.position.set(...c.tip); g.add(fl); return fl; });
  return { group: g, flames };
}

// ------------------------------------------------------------------------------------------------ mugs
/** A coopered tankard: oak staves, iron hoops, a carved handle and a head of foam. */
export function tankard(color: number, seed = 1): THREE.Group {
  const g = new THREE.Group(), f = new Figure(1.5, `mug:${seed}`), H = 0.112, N = 11, R = (y: number): number => 0.0465 - 0.0052 * clamp(y / H, 0, 1) + 0.0016 * Math.sin(clamp(y / H, 0, 1) * Math.PI);
  const stave = push(fn((x, y, z) => { const r = Math.hypot(x, z); return Math.max(r - R(y), -y, y - H) * 0.96; }, [-0.05, 0, -0.05, 0.05, H, 0.05]), 0.003, (x, _y, z) => -0.0022 * Math.exp(-Math.abs(Math.sin(Math.atan2(x, z) * N / 2)) / 0.09));
  const bowl = fn((x, y, z) => Math.max(Math.hypot(x, z) - R(y) + 0.0062, H - 0.017 - y), [-0.05, H - 0.02, -0.05, 0.05, H + 0.01, 0.05]);
  const handle = su(0.004, tube([[R(0.088) - 0.002, 0.09, 0], [0.066, 0.098, 0], [0.08, 0.08, 0], [0.078, 0.05, 0], [0.064, 0.027, 0], [R(0.026) - 0.002, 0.027, 0]], [0.0082, 0.0078, 0.0072, 0.007, 0.0072, 0.0082], { n: 20 }), sph([0.071, 0.101, 0], 0.0078));
  f.part(su(0.003, cut(stave, bowl, 0.0025), handle), wood(color, 1, { rough: 0.55 }), { cell: 0.0033 });
  const hoop = (y: number): Sd => both(fn((x, yy, z) => Math.hypot(x, z) - R(yy) - 0.0026, [-0.052, y - 0.008, -0.052, 0.052, y + 0.008, 0.052]), fn((_x, yy) => Math.abs(yy - y) - 0.0058, [-1, y - 0.008, -1, 1, y + 0.008, 1]), 0.0012);
  f.part(un(hoop(0.019), hoop(0.087), ...[0.019, 0.087].flatMap((y) => [0.9, -0.9].map((a) => sph([Math.sin(a) * (R(y) + 0.0022), y, Math.cos(a) * (R(y) + 0.0022)], 0.0024)))), iron, { cell: 0.0027 });
  const bub: Sd[] = []; for (let i = 0; i < 46; i++) { const a = rnd(i, seed) * TAU, r = 0.0375 * Math.sqrt(rnd(i, seed + 1)), q = 0.0036 + 0.0056 * rnd(i, seed + 2); bub.push(sph([Math.cos(a) * r, H - 0.006 + 0.0075 * (1 - (r / 0.0375) ** 2) + 0.003 * rnd(i, seed + 3), Math.sin(a) * r], q)); }
  bub.push(tube([[Math.sin(2.2) * 0.037, H + 0.002, Math.cos(2.2) * 0.037], [Math.sin(2.2) * 0.0445, H - 0.004, Math.cos(2.2) * 0.0445], [Math.sin(2.2) * 0.0455, H - 0.032, Math.cos(2.2) * 0.0455]], [0.0068, 0.0058, 0.0036]));
  f.part(su(0.003, ell([0, H - 0.007, 0], [0.0385, 0.0085, 0.0385]), ...bub), { col: 0xf2e4c0, rough: 0.7, soft: 0.8, ao: 1.1, tint: (x, _y, z, _a, ny, _c, c) => blend(c, rgb(0xc08a3a), 0.5 * ss(0.5, -0.3, ny) + 0.2 * ss(0.03, 0.04, Math.hypot(x, z))) }, { cell: 0.0031 });
  g.add(made(f), contact(0.082)); return g;
}

// ------------------------------------------------------------------------------------------------ the lamp
/** An iron wheel on chains with eight candles and a glowing horn lantern below it. */
export function chandelier(drop: number): THREE.Group {
  const g = new THREE.Group(), f = new Figure(2, 'lamp'), R = 0.44, tips: V[] = [], waxes: Sd[] = [], tops: { x: number; z: number; T: number }[] = [];
  const rimR = push(fn((x, y, z) => { const r = Math.hypot(x, z) - R; return Math.hypot(Math.max(0, Math.abs(r) - 0.004), Math.max(0, Math.abs(y - 0.14) - 0.017)) - 0.0055; }, [-0.46, 0.11, -0.46, 0.46, 0.17, 0.46]), 0.002, (x, y, z) => 0.0007 * noise(x * 40, y * 40, z * 40));
  const arms = around(4, (_i, a) => cap([0, 0.14, 0], [Math.sin(a) * R, 0.14, Math.cos(a) * R], 0.0105)), hub = lathe([[0.001, 0.08], [0.02, 0.085], [0.045, 0.12], [0.05, 0.15], [0.03, 0.18], [0.022, 0.22], [0.001, 0.225]]);
  const holders: Sd[] = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.PI / 8, x = Math.sin(a) * R, z = Math.cos(a) * R; holders.push(put(lathe([[0.001, 0], [0.012, 0.0], [0.03, 0.016], [0.031, 0.021], [0.001, 0.014]]), [x, 0.158, z]), sph([x, 0.118, z], 0.012)); const c = candle([x, 0.172, z], 0.05 + 0.035 * rnd(i, 8), 0.0145, i * 17 + 3); waxes.push(c.wax); tips.push(c.tip); tops.push({ x: c.tip[0], z: c.tip[2], T: c.tip[1] }); }
  const rivets = ringOf(32, sph([0, 0.14, R + 0.0095], 0.0052), [-0.46, 0.13, -0.46, 0.46, 0.15, 0.46]);
  f.part(un(rimR, arms, hub, ...holders, rivets), iron, { cell: 0.0064 });
  const link: Sd[] = [], n = Math.floor(drop / 0.046); for (let i = 0; i < n; i++) { const yc = 0.24 + i * drop / n, o = i % 2; link.push(fn((x, y, z) => { const a = o ? z : x, b = o ? x : z, l = Math.hypot(a, Math.max(0, Math.abs(y - yc) - 0.0135)) - 0.0145; return Math.hypot(l, b) - 0.0056; }, [-0.022, yc - 0.036, -0.022, 0.022, yc + 0.036, 0.022])); }
  f.part(un(...link), iron, { cell: 0.0046 }, null, false);
  f.part(un(...waxes), waxPaint(tops), { cell: 0.0056 }); g.add(made(f, false));
  // the lantern: brass ribs over warm horn panes
  const l = new Figure(1.6, 'lantern'), body: [number, number][] = [[0.001, -0.1], [0.04, -0.095], [0.066, -0.05], [0.07, 0.0], [0.054, 0.045], [0.026, 0.07], [0.001, 0.072]];
  l.part(un(ringOf(6, tube([[0, -0.098, 0.03], [0, -0.05, 0.07], [0, 0, 0.074], [0, 0.046, 0.057], [0, 0.075, 0.026]], 0.0055), [-0.09, -0.11, -0.09, 0.09, 0.09, 0.09]), torus([0, -0.05, 0], 0.069, 0.0045), torus([0, 0.012, 0], 0.0715, 0.0045), lathe([[0.001, 0.066], [0.034, 0.066], [0.03, 0.08], [0.012, 0.095], [0.001, 0.095]]), sph([0, -0.108, 0], 0.0135)), brass(), { cell: 0.0046 });
  g.add(made(l, false));
  const pane = new THREE.Mesh(new THREE.LatheGeometry(body.map(([a, b]) => new THREE.Vector2(a, b)), 24), new THREE.MeshBasicMaterial({ color: 0xffc27a })); pane.userData.dynamic = true; g.add(pane);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffa24a, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.62); s.userData.dynamic = true; g.add(s);
  for (const t of tips) { const fl = flame(1.05); fl.position.set(...t); g.add(fl); }
  return g;
}
void mergeStatic; void scale;
