// Standalone table demo: open /games/wanderlands/scene-demo.html (or any page importing this with ?scene-demo).
// Builds a hand-made GameState-like board and content so the table can be viewed without the rest of the game.
// Dev handle: window.__demo = { table, game, content, look } for screenshots and poking from the console.
import type { AvatarLook, CampaignDef, EnemyDef, GameState, Pos, Terrain, TileDef, WandererDef } from '../core/types';
import { buildSpaceGraph, posKey } from '../core/spaces';
import type { Content } from '../data';
import { Table } from './table';

const TERRAINS: Terrain[] = ['plains', 'forest', 'ruins', 'blighted', 'mountain', 'marsh', 'crater'];
const NAMES = ['Cogsbridge Commons', 'Mossgate Hollow', 'The Golem Boneyard', 'Blightfen', 'Thirteen-Bell Spire', 'Lanternbog', 'The Sundermark Crater'];

export function demoContent(): Content {
  const tiles: TileDef[] = [];
  const layout: CampaignDef['layout'] = [];
  let i = 0;
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) {
    if (Math.abs(q + r) > 3) continue;
    const t = TERRAINS[(i * 5 + (q + 7) * 3) % TERRAINS.length]!;
    const id = `t${i}`;
    const icons: TileDef['icons'] = i % 7 === 0 ? ['town'] : i % 5 === 1 ? ['crypt'] : i % 3 === 0 ? ['wild'] : i % 11 === 2 ? ['town', 'wild'] : [];
    tiles.push({ id, name: `${NAMES[TERRAINS.indexOf(t)]} ${i}`, terrain: t, icons, tags: [] });
    layout.push({ hex: { q, r }, tile: id, faceUp: Math.abs(q) + Math.abs(r) + Math.abs(q + r) <= 4 || i % 4 === 0 });
    i++;
  }
  tiles[layout.findIndex((l) => l.hex.q === 0 && l.hex.r === 0)]!.icons = ['town'];
  const enemies: EnemyDef[] = (['beast', 'humanoid', 'blob', 'flyer', 'golem', 'undead'] as const).map((body, k) => ({
    id: `e-${body}`, name: `A ${body}`, level: 1 + (k % 3), weak: ['head'], abilities: [], text: '',
    look: { body, color: [0x8a5a2a, 0x8c3a32, 0x5a3a92, 0xe8d36a, 0x9aa3ad, 0x3a5a4a][k]! },
  }));
  const wanderers: WandererDef[] = [
    { id: 'sirelle', name: 'Sirelle', species: 'Elf', text: '', sigil: 'S', trait: '', gear: [], look: { color: 0x8fb8e8, hat: 'wizard', body: 'robe' } },
    { id: 'grukka', name: 'Grukka', species: 'Orc', text: '', sigil: 'G', trait: '', gear: [], look: { color: 0x6f9a4a, hat: 'horned', body: 'plate' } },
    { id: 'nib', name: 'Nib', species: 'Goblin', text: '', sigil: 'K', trait: '', gear: [], look: { color: 0x9cc23a, hat: 'hood', body: 'rags' } },
    { id: 'pell', name: 'Pell', species: 'Human', text: '', sigil: 'C', trait: '', gear: [], look: { color: 0xc8a165, hat: 'none', body: 'cloak' } },
  ];
  const campaign = {
    id: 'demo', title: 'Demo', blurb: '', trackLength: 12, layout, tiles, enemies, items: [], encounters: [], quests: [], startQuests: [], powerEvents: [], intro: '', endings: [],
    factions: [{ name: 'Iron Conclave', short: 'Conclave', text: '', color: 0x9aa3ad }, { name: 'Verdant Court', short: 'Court', text: '', color: 0x4fa34a }],
  } as CampaignDef;
  const byId = <T extends { id: string }>(l: T[]) => Object.fromEntries(l.map((x) => [x.id, x])) as Record<string, T>;
  return { campaign, tiles: byId(tiles), enemies: byId(enemies), items: {}, encounters: {}, quests: {}, agendas: {}, perks: {}, traits: {}, wanderers: byId(wanderers) };
}

export function demoGame(c: Content): GameState {
  const P = (seat: number, w: string, hex: Pos) => ({
    seat, name: ['You', 'Brakka', 'Quill', 'Moss'][seat]!, wanderer: w, hex, maxHp: 16, damage: 0, wild: 0, xp: 0, sigils: [], perks: [], traits: [],
    equipped: { weapon: null, apparel: null, familiar: null }, inventory: [], glimmer: 4, agendas: [], revealed: null, kills: 0, questsDone: 0, bot: false, defeats: 0, rested: false, agendasOwed: 0,
  });
  return {
    version: 1, seed: 1, rngState: 1, campaign: 'demo', mode: 'rivals', round: 2, turn: 0, trade: null, first: 0, rotateFirst: false, actionsLeft: 2, moveLeft: 0, turnStride: 0, usedEncounterThisTurn: false, campsThisTurn: 0,
    players: [P(0, 'sirelle', { q: 0, r: 1, s: 0 }), P(1, 'grukka', { q: 1, r: 0, s: 1 }), P(2, 'nib', { q: 0, r: 0, s: 1 }), P(3, 'pell', { q: 0, r: 0, s: 1 })],
    tiles: c.campaign.layout.map((l) => ({ hex: l.hex, tile: l.tile, faceUp: !!l.faceUp })),
    enemies: [
      { uid: 1, kind: 'e-beast', hex: { q: 1, r: -1, s: 0 }, active: true },
      { uid: 2, kind: 'e-humanoid', hex: { q: -1, r: 2, s: 1 }, active: true },
      { uid: 3, kind: 'e-blob', hex: { q: 1, r: 0, s: 2 }, active: false },
      { uid: 4, kind: 'e-flyer', hex: { q: -1, r: 1, s: 0 }, active: true },
      { uid: 5, kind: 'e-golem', hex: { q: 0, r: -1, s: 2 }, active: false },
      { uid: 6, kind: 'e-undead', hex: { q: 1, r: 0, s: 1 }, active: true },
    ],
    nextUid: 7, power: [4, 7], firedPowerEvents: [], quests: [], flags: [],
    decks: { wild: [], town: [], crypt: [], shop: [], items: [], agendas: [], perks: [], sigils: [] }, discards: { agendas: [], items: [] }, shopRow: [],
    pending: { kind: 'none' }, pendingAttacks: [], log: [], events: [],
  };
}

export const DEMO_LOOKS: AvatarLook[] = [
  { name: 'You', species: 'elf', skin: 0xe8c8a8, eyes: 0x4ab0ff, hat: 'wizard', outfit: 'robe', outfitColor: 0x4a3a8a, trimColor: 0xe0b040, pet: 'toad', tokenColor: 0x6ab0ff, diceColor: 0xf4e8cc },
  { name: 'Brakka', species: 'orc', skin: 0x7fae6a, eyes: 0xffc040, hat: 'horned', outfit: 'plate', outfitColor: 0x8a5a3a, trimColor: 0xc89a3a, pet: 'raven', tokenColor: 0xe05a4a, diceColor: 0xf4e8cc },
  { name: 'Quill', species: 'lizardfolk', skin: 0x5a9a7a, eyes: 0xffe060, hat: 'plague', outfit: 'leather', outfitColor: 0x6a4428, trimColor: 0xb0402a, pet: 'slime', tokenColor: 0x6ad05a, diceColor: 0xf4e8cc },
  { name: 'Moss', species: 'mushroom', skin: 0xe8dcc8, eyes: 0x2a2a2a, hat: 'flowers', outfit: 'cloak', outfitColor: 0x3a6a4a, trimColor: 0xd8b050, pet: 'wisp', tokenColor: 0xe0c04a, diceColor: 0xf4e8cc },
];

export function startDemo(canvas: HTMLCanvasElement): Table {
  const content = demoContent();
  const game = demoGame(content);
  const table = new Table(canvas);
  table.setSeats(DEMO_LOOKS, 0);
  table.setGame(game, content);
  // reachable: up to 2 spaces from my piece over face-up tiles; flippable: face-down tiles next to my tile
  const graph = buildSpaceGraph(game.tiles, content.tiles);
  const up = (p: Pos) => game.tiles.some((t) => t.faceUp && t.hex.q === p.q && t.hex.r === p.r);
  const reach = (from: Pos): Pos[] => {
    const seen = new Map<string, Pos>([[posKey(from), from]]);
    let front = [from];
    for (let d = 0; d < 2; d++) front = front.flatMap((p) => (graph.get(posKey(p)) ?? []).filter((n) => up(n) && !seen.has(posKey(n)) && (seen.set(posKey(n), n), true)));
    seen.delete(posKey(from));
    return [...seen.values()];
  };
  const me = game.players[0]!.hex;
  const flippable = game.tiles.filter((t) => !t.faceUp && Math.abs(t.hex.q - me.q) + Math.abs(t.hex.r - me.r) + Math.abs(t.hex.q + t.hex.r - me.q - me.r) <= 4).map((t) => t.hex);
  table.setHighlights(reach(me), flippable);
  table.setDragEnabled(true);
  table.onHexClick = (h) => console.log('hex', h.q, h.r);
  table.onSpaceClick = (p) => { console.log('space', p.q, p.r, p.s); game.players[0]!.hex = p; table.setGame(game, content); table.setHighlights(reach(p), flippable); };
  table.onEnemyClick = (u) => console.log('enemy', u);
  table.onDieClick = (i) => console.log('die', i);
  table.onPieceDrop = (p) => {
    game.players[0]!.hex = p;
    table.setGame(game, content);
    table.setHighlights(reach(p), flippable);
  };
  (window as unknown as { __demo: unknown }).__demo = { table, game, content, looks: DEMO_LOOKS };
  return table;
}

if (typeof location !== 'undefined' && (location.search.includes('scene-demo') || location.pathname.endsWith('scene-demo.html'))) {
  let canvas = document.querySelector<HTMLCanvasElement>('canvas#scene');
  if (!canvas) {
    canvas = document.createElement('canvas'); canvas.id = 'scene';
    document.body.appendChild(canvas);
  }
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', display: 'block' });
  const lineup = new URLSearchParams(location.search).get('lineup');
  if (lineup) void startLineup(canvas, lineup); else startDemo(canvas);
}

/**
 * Miniature gallery: /games/wanderlands/scene-demo.html?lineup=verdant (or alembic, hollow, wanderers; add &far for
 * the simple far-view versions, &angle=0.6 to turn them). Every mini of that set stands in a row under studio light,
 * named underneath, so each sculpt can be checked close up.
 */
export async function startLineup(canvas: HTMLCanvasElement, which: string): Promise<void> {
  const THREE = await import('three');
  const { contentFor } = await import('../data');
  const { enemyMini, wandererMini, makeMiniMats } = await import('./minis');
  const q = new URLSearchParams(location.search);
  const hi = !q.has('far'), ang = Number(q.get('angle') ?? 0.35);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a1612);
  scene.add(new THREE.HemisphereLight(0xfff0dd, 0x403428, 1.6));
  const key = new THREE.DirectionalLight(0xffe8c8, 2.6); key.position.set(-0.3, 0.8, 0.6); key.castShadow = true; scene.add(key);
  const fill = new THREE.DirectionalLight(0x8ab0ff, 0.7); fill.position.set(0.6, 0.3, -0.4); scene.add(fill);
  const M = makeMiniMats();
  const c = contentFor(which === 'wanderers' ? 'verdant' : which);
  const minis = which === 'wanderers'
    ? Object.values(c.wanderers).map((w) => ({ name: w.name, g: wandererMini(w, hi), s: 1.2 }))
    : c.campaign.enemies.map((e) => ({ name: `${e.name} [${e.weak.join(',')}]`, g: enemyMini(e, e.side !== undefined ? c.campaign.factions[e.side]!.color : 0x7a2418, hi), s: 1 }));
  const from = Number(q.get('from') ?? 0), n = Number(q.get('n') ?? minis.length);
  minis.splice(0, from); minis.splice(n);
  const cols = Math.min(4, minis.length), rows = Math.ceil(minis.length / cols), gap = 0.11;
  const labels = document.createElement('div');
  Object.assign(labels.style, { position: 'fixed', inset: '0', pointerEvents: 'none', font: '12px Georgia, serif', color: '#f4e4c0' });
  document.body.appendChild(labels);
  let tris = 0;
  minis.forEach((m, i) => {
    const g = new THREE.Group();
    const parts = [[m.g.body, M.skin], [m.g.glow, M.glow], [m.g.glass, M.glass]] as const;
    for (const [geo, mat] of parts) if (geo) { const me = new THREE.Mesh(geo, mat); me.castShadow = me.receiveShadow = true; g.add(me); }
    tris += m.g.tris;
    g.scale.setScalar(m.s);
    g.rotation.y = ang;
    g.position.set(((i % cols) - (cols - 1) / 2) * gap, 0, (Math.floor(i / cols) - (rows - 1) / 2) * gap * 1.1);
    g.userData.label = m.name + ` · ${m.g.tris} tris`;
    scene.add(g);
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 }));
  floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 10);
  const span = Math.max(cols * gap, rows * gap * 1.1);
  cam.position.set(0, span * 0.5, span * 1.05); cam.lookAt(0, 0.035, 0);
  key.shadow.camera.left = key.shadow.camera.bottom = -0.4; key.shadow.camera.right = key.shadow.camera.top = 0.4; key.shadow.mapSize.set(2048, 2048);
  renderer.render(scene, cam);
  const v = new THREE.Vector3();
  for (const o of scene.children) {
    if (!o.userData.label) continue;
    v.copy(o.position); v.z += 0.045; v.project(cam);
    const d = document.createElement('div'); d.textContent = o.userData.label as string;
    Object.assign(d.style, { position: 'absolute', left: `${(v.x * 0.5 + 0.5) * innerWidth}px`, top: `${(-v.y * 0.5 + 0.5) * innerHeight}px`, transform: 'translateX(-50%)', whiteSpace: 'nowrap', textShadow: '0 1px 2px #000' });
    labels.appendChild(d);
  }
  (window as unknown as { __lineup: unknown }).__lineup = { tris, count: minis.length, render: () => renderer.render(scene, cam) };
}
