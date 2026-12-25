// Where people are sculpted. Each piece takes up to a second or two, so a few workers do it while the table keeps
// running; a worker remembers the shapes it made, so the same piece in new colours takes a moment. Without workers the
// pieces are made on the page, one per task.
import { type JobKind, type Jobs, runJob } from './people';

interface Ask { id: number; k: JobKind; o: unknown; key: string; live: () => boolean; done: (r: unknown) => void }
interface Hand { w: Worker; now: Ask | null; knows: Set<string> }

const REST_MS = 60_000; // idle this long and the workers (and the shapes they remember) are let go
let hands: Hand[] = [], queue: Ask[] = [], next = 0, broken = typeof Worker === 'undefined', resting: ReturnType<typeof setTimeout> | undefined, onPage = false;
const most = (): number => Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1));

/** What the shape depends on, whatever its colours: the worker that made it before gets it again. */
function shapeKey(k: JobKind, o: unknown): string {
  const { look: L, pet, color } = o as { look?: { species: string; outfit: string; hat: string }; pet?: string; color?: number };
  return L ? (k === 'head' ? `${k}:${L.species}:${L.hat}` : `${k}:${L.species}:${L.outfit}`) : `${k}:${pet ?? (color ?? 0) & 15}`;
}

/** Sculpt one piece. `live` is asked before it starts: false drops it (the look has moved on). Resolves null if dropped. */
export function sculpt<K extends JobKind>(k: K, o: Jobs[K]['in'], live: () => boolean = () => true): Promise<Jobs[K]['out'] | null> {
  return new Promise((res) => { queue.push({ id: ++next, k, o, key: shapeKey(k, o), live, done: res as (r: unknown) => void }); clearTimeout(resting); queueMicrotask(pump); });
}

function pump(): void {
  queue = queue.filter((a) => a.live() || (a.done(null), false));
  if (broken) { void here(); return; }
  while (queue.length) {
    const idle = hands.filter((h) => !h.now); let h = idle.find((x) => queue.some((a) => x.knows.has(a.key))), a = h && queue.find((x) => h!.knows.has(x.key));
    if (!a) { a = queue[0]!; h = idle[0] ?? hire(); }
    if (broken) { void here(); return; }
    if (!h) return;
    queue.splice(queue.indexOf(a), 1); h.now = a; h.knows.add(a.key); h.w.postMessage({ id: a.id, k: a.k, o: a.o });
  }
  if (!hands.some((h) => h.now)) { clearTimeout(resting); resting = setTimeout(closeStudio, REST_MS); }
}
function hire(): Hand | undefined {
  if (hands.length >= most()) return undefined;
  try {
    const h: Hand = { w: new Worker(new URL('./sculptor.ts', import.meta.url), { type: 'module', name: 'sculptor' }), now: null, knows: new Set() };
    h.w.onmessage = (e: MessageEvent<{ id: number; r?: unknown; err?: string }>) => {
      const a = h.now; if (!a || a.id !== e.data.id) return; h.now = null;
      if (e.data.err) { console.warn('[sculpt]', a.k, e.data.err); a.done(null); } else a.done(e.data.r); pump();
    };
    h.w.onerror = (e) => { e.preventDefault?.(); console.warn('[sculpt] no worker here, sculpting on the page', e.message); giveUp(); };
    hands.push(h); return h;
  } catch (e) { console.warn('[sculpt] no worker here, sculpting on the page', e); giveUp(); return undefined; }
}
/** Workers don't run here: whatever they had, and everything after it, is made on the page. */
function giveUp(): void {
  if (broken) return; broken = true;
  for (const h of hands) { if (h.now) queue.unshift(h.now); h.w.terminate(); } hands = []; void here();
}
async function here(): Promise<void> {
  if (onPage) return; onPage = true;
  while (queue.length) {
    await new Promise((r) => { setTimeout(r, 0); }); // let a frame through between pieces
    const a = queue.shift(); if (!a) break; if (!a.live()) { a.done(null); continue; }
    try { a.done(await runJob(a.k, a.o as never)); } catch (e) { console.warn('[sculpt]', a.k, e); a.done(null); }
  }
  onPage = false;
}

/** Let the workers go (they come back with the next piece). */
export function closeStudio(): void { clearTimeout(resting); for (const h of hands) h.w.terminate(); for (const a of queue) a.done(null); for (const h of hands) h.now?.done(null); hands = []; queue = []; }
