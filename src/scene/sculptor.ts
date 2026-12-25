// The worker side of studio.ts: sculpts one piece at a time and hands the arrays over.
import { type JobKind, runJob } from './people';

const post = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void };
/** Every buffer inside a result, so it moves to the page instead of being copied. */
function buffers(x: unknown, out: Set<ArrayBuffer>): Set<ArrayBuffer> {
  if (ArrayBuffer.isView(x)) out.add(x.buffer as ArrayBuffer);
  else if (x && typeof x === 'object') for (const v of Object.values(x)) buffers(v, out);
  return out;
}
self.onmessage = (e: MessageEvent<{ id: number; k: JobKind; o: never }>): void => {
  const { id, k, o } = e.data;
  runJob(k, o).then((r) => post.postMessage({ id, r }, [...buffers(r, new Set())]), (err: unknown) => post.postMessage({ id, err: String(err) }));
};
