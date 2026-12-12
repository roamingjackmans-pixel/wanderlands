import { expect, test } from '@playwright/test';

// End-of-round enemy moves, animated (not ?fast): every enemy route plays as hops spot to spot along its spaces, never
// a teleport or a jump back; enemies that don't move stay put (at most a small fan-out glide).
test('enemy moves hop smoothly along their route', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1280, height: 720 });
  // sample every enemy token each frame; note each route as it starts (its spaces' world spots). An init script, so a
  // reload (the dev server reloading on a source change) starts a fresh record instead of losing it.
  await page.addInitScript(() => {
    const w = window as any;
    const install = (): void => {
      const board = w.__wl?.table?.board;
      if (!board) { setTimeout(install, 100); return; }
      const rec: any = (w.__hops = { samples: [], routes: [], t0: performance.now() });
      const orig = board.moveEnemyRoute.bind(board);
      board.moveEnemyRoute = (uid: number, route: any[]) => {
        const o = board.enemies.get(uid);
        const at = o ? { ...o.at } : null;
        const p = orig(uid, route);
        if (o && at) {
          const spots = [at, ...route].map((s: any) => { const v = board.spotPos(s, board.tmpVec().clone()); return [v.x, v.z]; });
          const r: any = { uid, t: performance.now() - rec.t0, spots };
          rec.routes.push(r);
          p.then(() => { r.end = performance.now() - rec.t0; });
        }
        return p;
      };
      const tick = (): void => {
        const t = performance.now() - rec.t0;
        for (const o of board.enemies.values()) rec.samples.push([t, o.uid, o.root.position.x, o.root.position.z, o.anim ? 1 : 0, o.dying ? 1 : 0]);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    install();
  });
  await page.goto('?autoplay=2&campaign=verdant&seed=5');
  // play until a couple of enemy routes have played
  await page.waitForFunction(() => ((window as any).__hops?.routes ?? []).filter((r: any) => r.end !== undefined && r.spots.length > 2).length >= 2, null, { timeout: 170_000 });
  const rec = await page.evaluate(() => (window as any).__hops);
  const byUid = new Map<number, number[][]>();
  for (const s of rec.samples as number[][]) { const a = byUid.get(s[1]!) ?? []; a.push(s); byUid.set(s[1]!, a); }
  const hops = (rec.routes as any[]).flatMap((r) => r.spots.slice(1).map((p: number[], i: number) => Math.hypot(p[0]! - r.spots[i][0], p[1]! - r.spots[i][1])).filter((d: number) => d > 1e-4));
  const hopLen = Math.min(...hops);
  // a hop onto (or off) a face-down tile's back runs to the tile's centre: longer, so faster per frame while animating
  const hopMax = Math.max(...hops);
  // no token ever jumps: frame to frame it moves less than half a hop (a hop takes ~0.3 s, frames are ≤ 50 ms apart)
  for (const [uid, ss] of byUid) {
    for (let i = 1; i < ss.length; i++) {
      const a = ss[i - 1]!, b = ss[i]!;
      if (b[0]! - a[0]! > 120) continue; // the page stalled (no frames): not an animation step
      const d = Math.hypot(b[2]! - a[2]!, b[3]! - a[3]!);
      const lim = (a[4] || b[4] ? hopMax : hopLen) * 0.5; // still tokens may only glide a little; hopping ones by their hop
      expect(d, `enemy ${uid} jumped ${d.toFixed(4)} at ${b[0]!.toFixed(0)} ms (hop ${hopLen.toFixed(4)}–${hopMax.toFixed(4)})`).toBeLessThan(lim);
    }
  }
  // along each route the token only goes forward: its progress along the route's spaces never drops back
  for (const r of rec.routes as any[]) {
    if (r.end === undefined || r.spots.length < 2) continue;
    const ss = (byUid.get(r.uid) ?? []).filter((s) => s[0]! >= r.t && s[0]! <= r.end);
    const seg = r.spots as number[][];
    const along = (x: number, z: number): number => {
      let best = Infinity, at = 0, acc = 0;
      for (let i = 1; i < seg.length; i++) {
        const [ax, az] = seg[i - 1]!, [bx, bz] = seg[i]!;
        const L = Math.hypot(bx - ax, bz - az);
        const u = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))) : 0;
        const d = Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z);
        if (d < best - 1e-6) { best = d; at = acc + u * L; }
        acc += L;
      }
      return at;
    };
    let last = -Infinity;
    for (const s of ss) {
      const a = along(s[2]!, s[3]!);
      expect(a, `enemy ${r.uid} went back along its route at ${s[0]!.toFixed(0)} ms`).toBeGreaterThan(last - hopLen * 0.12);
      last = Math.max(last, a);
    }
  }
  // a look mid-hop (kept with the test's output)
  const hopping = await page.waitForFunction(() => [...(window as any).__wl.table.board.enemies.values()].some((o: any) => o.anim && !o.dying), null, { timeout: 60_000, polling: 16 }).then(() => true, () => false);
  if (hopping) await page.screenshot({ path: test.info().outputPath('mid-hop.png') });
  expect(errors).toEqual([]);
});
