// Who calls whom in the voice chat: in every pair exactly one side makes the call, however their joins interleave.
import { describe, expect, it } from 'vitest';
import type { Room } from '../src/net/room';
import { Voice } from '../src/net/voice';

type Msg = { to: string; from: string; data: unknown };

/** Two players' Voice objects joined by a hand-pumped relay; calls are recorded instead of opening WebRTC. */
function table() {
  const ids = ['a', 'b'];
  const queue: Msg[] = [];
  const calls: string[] = [];
  const members = () => ids.map((userId, seat) => ({ userId, seat, connected: true }));
  const make = (id: string) => {
    const room = { myId: id, connected: true, members, sendSignal: (seat: number, data: unknown) => queue.push({ to: ids[seat]!, from: id, data }) };
    const v = new Voice(room as unknown as Room) as any;
    v.startMeters = () => {};
    v.makePeer = (uid: string, initiator: boolean, sid: string) => {
      const p = { pc: { close() {} }, initiator, sid, audio: null, pending: [], meter: null };
      v.peers.set(uid, p);
      if (initiator) calls.push(`${id}>${uid}`);
      return p;
    };
    return v;
  };
  const v: Record<string, any> = { a: make('a'), b: make('b') };
  const pump = async () => { while (queue.length) { const m = queue.shift()!; await v[m.to].handle(ids.indexOf(m.from), m.data); } };
  return { v, calls, pump };
}

describe('voice: one caller per pair', () => {
  for (const [first, second] of [['a', 'b'], ['b', 'a']] as const) {
    it(`${first} joins while ${second}'s mic is still opening, then ${second} joins right after`, async () => {
      const t = table();
      t.v[first].connect();
      await t.pump(); // lost: the other is not in the call yet
      t.v[second].connect();
      await t.pump();
      expect(t.calls).toEqual(['a>b']);
    });
    it(`both join at the same moment (${first} a hair earlier)`, async () => {
      const t = table();
      t.v[first].connect();
      t.v[second].connect();
      await t.pump();
      expect(t.calls).toEqual(['a>b']);
    });
    it(`${second} rejoins: one fresh call`, async () => {
      const t = table();
      t.v[first].connect();
      t.v[second].connect();
      await t.pump();
      t.calls.length = 0;
      t.v[second].connect();
      await t.pump();
      expect(t.calls).toEqual(['a>b']);
    });
  }
});
