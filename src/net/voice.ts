// Voice chat at the table: the same design as Roleplay20's voice chat (client/src/lib/voice.js), which works really
// well at the owner's table. Everyone in the call hears everyone else directly, browser to browser (WebRTC, one
// connection per pair: at most 3 each at a table of 4). Connection setup goes through the room (Room.sendSignal /
// watchSignals, the relay's targeted `rtc:signal`).
//
// How a call comes together (Roleplay20's rules, with the room standing in for its server's call list):
// - Joining sends {join} to everyone at the table. In each pair the lower user id always makes the call: on a {join}
//   it calls at once, the higher id answers {here} and is called. So two people never call each other, and never both
//   wait, however close together they join (a {join} sent while the other's mic was still opening is simply lost).
// - Each join is a fresh session id; an offer from a new session replaces that person's old connection (they reloaded
//   or rejoined), and stale signals from an old session are dropped.
// - A connection that fails is restarted by the side that called (ICE restart).
// - No microphone (blocked or missing): you join with a silent track and listen.
// - The mic and speaker picked in Settings are used (src/net/audioDevices.ts); a mic unplugged or changed mid-call is
//   swapped in under the running call without reconnecting anyone.
// - Each player's volume is remembered on this device.
//
//   const voice = new Voice(room);
//   voice.onLevel = (seat, level) => table.setSpeaking(seat, level);   // 0..1, your own seat too
//   voice.onError = (msg) => toast(msg);
//   await voice.start();                     // never throws
//   voice.setMuted(true);                    // push-to-talk = setMuted(false) while the key is held
//   voice.setVolume(v); voice.setPeerVolume(seat, v);
//   voice.stop();
import type { Room } from './room';
import { onMicChange, onSpeakerChange, openMic, routeElement } from './audioDevices';

const MIC_OPTS: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
const STUN: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
const VOL_KEY = 'wl.voiceVolumes';
const METER_MS = 160;

export interface VoiceOptions { iceServers?: RTCIceServer[] }

type Sig =
  | { k: 'join'; sid: string }
  | { k: 'here'; sid: string }
  | { k: 'bye'; sid: string }
  | { sid: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };

interface Peer {
  pc: RTCPeerConnection;
  initiator: boolean;
  sid: string | null; // their session
  audio: HTMLAudioElement | null;
  pending: RTCIceCandidateInit[];
  meter: { an: AnalyserNode; buf: Uint8Array<ArrayBuffer> } | null;
}

export class Voice {
  onLevel?: (seat: number, level: number) => void;
  onError?: (message: string, err?: unknown) => void;
  muted = false;
  /** true once a real microphone is in the call (false when listen-only) */
  micOn = false;
  joined = false;
  listenOnly = false;

  private room: Room;
  private ice: RTCIceServer[];
  private sid = '';
  private local: MediaStream | null = null;
  private peers = new Map<string, Peer>(); // by userId
  private ctx: AudioContext | null = null;
  private meterTimer: ReturnType<typeof setInterval> | undefined;
  private mine: Peer['meter'] = null;
  private master = 1;
  private volumes: Record<string, number> = (() => {
    try {
      return JSON.parse(localStorage.getItem(VOL_KEY) || '{}') as Record<string, number>;
    } catch {
      return {};
    }
  })();
  private unwatch: (() => void)[] = [];
  private switching: Promise<void> = Promise.resolve();
  private wasConnected = true;

  constructor(room: Room, opts: VoiceOptions = {}) {
    this.room = room;
    this.ice = opts.iceServers?.length ? opts.iceServers : STUN;
  }

  /** Join the call. Asks for the microphone; without one you can still listen. Never throws. */
  async start(): Promise<void> {
    if (this.joined) return;
    if (typeof RTCPeerConnection === 'undefined') {
      this.onError?.('Voice chat needs a browser with WebRTC (Chrome, Edge, Firefox or Safari).');
      return;
    }
    try {
      try {
        this.local = await openMic(MIC_OPTS);
        this.watchTrack(this.local);
        this.listenOnly = false;
      } catch (e) {
        this.local = this.silentStream(); // no mic, or it was blocked: join to listen
        this.listenOnly = true;
        const name = (e as { name?: string })?.name;
        this.onError?.(name === 'NotAllowedError'
          ? 'The microphone is blocked, so you can listen but not talk. Allow it in the address bar, then click the mic again.'
          : 'No microphone found: you can listen but not talk.', e);
      }
      this.micOn = !this.listenOnly;
      this.unwatch.push(
        this.room.watchSignals((seat, d) => void this.handle(seat, d as Sig).catch((e) => console.warn('[voice] signal', e))),
        this.room.watchMembers(() => this.membersChanged()),
        onMicChange(() => void this.switchMic()),
        onSpeakerChange((id) => { for (const p of this.peers.values()) if (p.audio) void routeElement(p.audio, id); }),
      );
      this.connect();
    } catch (e) {
      this.onError?.(`Voice chat failed: ${(e as Error)?.message || e}`, e);
      this.stop();
    }
  }

  /** (Re)join: a fresh session, and everyone already in the call is asked to answer so we can call them. */
  private connect(): void {
    for (const uid of [...this.peers.keys()]) this.closePeer(uid);
    this.sid = Math.random().toString(36).slice(2, 10);
    this.joined = true;
    this.applyMic();
    this.startMeters();
    for (const m of this.room.members()) if (m.userId !== this.room.myId && m.connected) this.room.sendSignal(m.seat, { k: 'join', sid: this.sid });
  }

  stop(): void {
    if (this.joined) for (const m of this.room.members()) if (m.userId !== this.room.myId && m.connected) this.room.sendSignal(m.seat, { k: 'bye', sid: this.sid });
    for (const uid of [...this.peers.keys()]) this.closePeer(uid);
    for (const u of this.unwatch.splice(0)) u();
    for (const t of this.local?.getTracks() ?? []) t.stop();
    this.local = null;
    clearInterval(this.meterTimer);
    this.meterTimer = undefined;
    this.joined = false;
    this.micOn = false;
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  setMuted(m: boolean): void {
    this.muted = !!m;
    this.applyMic();
  }

  /** Overall volume of everyone's voices (the Voice volume setting × master). */
  setVolume(v: number): void {
    this.master = Math.max(0, Math.min(1, v));
    for (const [uid, p] of this.peers) if (p.audio) p.audio.volume = this.volumeFor(uid);
  }

  /** One player's volume (remembered on this device). */
  setPeerVolume(seat: number, v: number): void {
    const uid = this.room.members().find((m) => m.seat === seat)?.userId;
    if (!uid) return;
    this.volumes = { ...this.volumes, [uid]: Math.max(0, Math.min(1, v)) };
    try {
      localStorage.setItem(VOL_KEY, JSON.stringify(this.volumes));
    } catch {
      /* ignore */
    }
    const p = this.peers.get(uid);
    if (p?.audio) p.audio.volume = this.volumeFor(uid);
  }

  peerVolume(seat: number): number {
    const uid = this.room.members().find((m) => m.seat === seat)?.userId;
    return uid ? this.volumes[uid] ?? 1 : 1;
  }

  /** seat → 'connecting' | 'connected' | 'failed' for everyone this device has a connection with */
  peerStates(): Record<number, string> {
    const out: Record<number, string> = {};
    for (const [uid, p] of this.peers) {
      const seat = this.seatOf(uid);
      if (seat === null) continue;
      const st = p.pc.connectionState;
      out[seat] = st === 'connected' ? 'connected' : st === 'failed' ? 'failed' : 'connecting';
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------

  private volumeFor(uid: string): number {
    return (this.volumes[uid] ?? 1) * this.master;
  }

  private seatOf(uid: string): number | null {
    return this.room.members().find((m) => m.userId === uid)?.seat ?? null;
  }

  private uidOf(seat: number): string | null {
    return this.room.members().find((m) => m.seat === seat)?.userId ?? null;
  }

  /** Whether your voice goes out right now. */
  private micLive(): boolean {
    return this.joined && !this.listenOnly && !this.muted;
  }

  private applyMic(): void {
    const live = this.micLive();
    for (const t of this.local?.getAudioTracks() ?? []) t.enabled = live;
  }

  /** People leaving the table end their connection; when our own connection comes back, rejoin the call. */
  private membersChanged(): void {
    if (!this.joined) return;
    const present = new Set(this.room.members().filter((m) => m.connected).map((m) => m.userId));
    for (const uid of [...this.peers.keys()]) if (!present.has(uid)) this.closePeer(uid);
    const now = this.room.connected;
    if (now && !this.wasConnected) this.connect(); // a dropped connection drops everyone: start the call afresh
    this.wasConnected = now;
  }

  private signal(seat: number, data: Sig): void {
    this.room.sendSignal(seat, { ...data, sid: this.sid });
  }

  private ctxFor(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /** A track of silence, so a listener without a microphone still connects. */
  private silentStream(): MediaStream {
    return this.ctxFor().createMediaStreamDestination().stream;
  }

  private makePeer(uid: string, initiator: boolean, remoteSid: string | null = null): Peer {
    this.closePeer(uid);
    const pc = new RTCPeerConnection({ iceServers: this.ice });
    const p: Peer = { pc, initiator, sid: remoteSid, audio: null, pending: [], meter: null };
    this.peers.set(uid, p);
    for (const t of this.local?.getTracks() ?? []) pc.addTrack(t, this.local!);
    pc.onicecandidate = (e) => {
      const seat = this.seatOf(uid);
      if (e.candidate && seat !== null) this.signal(seat, { sid: this.sid, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0] || new MediaStream([e.track]);
      if (!p.audio) {
        p.audio = new Audio();
        p.audio.autoplay = true;
        void routeElement(p.audio); // the speaker picked in Settings
      }
      p.audio.srcObject = stream;
      p.audio.volume = this.volumeFor(uid);
      void p.audio.play().catch(() => {});
      p.meter = this.meterFor(stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' && p.initiator) pc.restartIce?.(); // try again
    };
    if (initiator) {
      pc.onnegotiationneeded = async () => {
        try {
          await pc.setLocalDescription();
          const seat = this.seatOf(uid);
          if (seat !== null && pc.localDescription) this.signal(seat, { sid: this.sid, sdp: pc.localDescription.toJSON() });
        } catch (e) {
          console.warn('[voice] offer', e);
        }
      };
    }
    return p;
  }

  /** Call someone in the call, unless we already are calling this session of theirs. */
  private call(uid: string, sid: string): void {
    if (this.peers.get(uid)?.sid !== sid) this.makePeer(uid, true, sid);
  }

  private async handle(seat: number, data: Sig): Promise<void> {
    if (!this.joined || !data || typeof data !== 'object') return;
    const from = this.uidOf(seat);
    if (!from || from === this.room.myId) return;
    if ('k' in data) {
      if (data.k === 'join') {
        // someone (re)joined: the lower id calls them (once per session), the higher drops any old connection and says
        // it is here, to be called
        if (this.room.myId < from) this.call(from, data.sid);
        else {
          this.closePeer(from);
          this.signal(seat, { k: 'here', sid: this.sid });
        }
      } else if (data.k === 'here') {
        this.call(from, data.sid);
      } else if (data.k === 'bye') {
        const p = this.peers.get(from);
        if (p && (!p.sid || p.sid === data.sid)) this.closePeer(from);
      }
      return;
    }
    let p = this.peers.get(from);
    // a new offer from someone who (re)joined the call: start a fresh connection with them
    if (data.sdp?.type === 'offer' && (!p || p.sid !== data.sid)) p = this.makePeer(from, false, data.sid);
    if (!p || (p.sid && data.sid && p.sid !== data.sid && !p.initiator)) return;
    if (p.initiator && data.sid) p.sid = data.sid;
    const { pc } = p;
    if (data.sdp) {
      await pc.setRemoteDescription(data.sdp);
      if (data.sdp.type === 'offer') {
        await pc.setLocalDescription();
        if (pc.localDescription) this.signal(seat, { sid: this.sid, sdp: pc.localDescription.toJSON() });
      }
      for (const cand of p.pending.splice(0)) await pc.addIceCandidate(cand).catch(() => {});
    } else if (data.candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(data.candidate).catch(() => {});
      else p.pending.push(data.candidate);
    }
  }

  private closePeer(uid: string): void {
    const p = this.peers.get(uid);
    if (!p) return;
    this.peers.delete(uid);
    try {
      p.pc.close();
    } catch {
      /* already closed */
    }
    if (p.audio) {
      p.audio.pause();
      p.audio.srcObject = null;
    }
    const seat = this.seatOf(uid);
    if (seat !== null) this.onLevel?.(seat, 0);
  }

  // ---- the microphone picked in Settings

  /** A mic unplugged mid-call ends its track: carry on with the next best one (the computer's default). */
  private watchTrack(stream: MediaStream): void {
    for (const t of stream.getAudioTracks()) t.addEventListener('ended', () => { if (this.local === stream) void this.switchMic(); });
  }

  /** Swap the mic under a running call without reconnecting anyone (each connection just gets the new track). */
  private switchMic(): Promise<void> {
    if (!this.joined) return Promise.resolve();
    this.switching = this.switching.then(async () => {
      if (!this.joined) return;
      let next: MediaStream;
      try {
        next = await openMic(MIC_OPTS);
      } catch (e) {
        console.warn('[voice] mic', e);
        return;
      }
      if (!this.joined) {
        for (const t of next.getTracks()) t.stop();
        return;
      }
      const old = this.local;
      this.local = next;
      this.watchTrack(next);
      this.listenOnly = false;
      this.micOn = true;
      const track = next.getAudioTracks()[0];
      for (const p of this.peers.values()) {
        const sender = p.pc.getSenders().find((s) => s.track?.kind === 'audio' || (!s.track && track));
        if (sender) await sender.replaceTrack(track ?? null).catch((e) => console.warn('[voice] replaceTrack', e));
        else if (track) p.pc.addTrack(track, next);
      }
      for (const t of old?.getTracks() ?? []) t.stop();
      this.applyMic();
      this.startMeters();
    });
    return this.switching;
  }

  // ---- who is talking (the speaking glow on their avatar)

  private meterFor(stream: MediaStream): Peer['meter'] {
    try {
      const ctx = this.ctxFor();
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      return { an, buf: new Uint8Array(an.fftSize) };
    } catch {
      return null;
    }
  }

  private static level(m: Peer['meter']): number {
    if (!m) return 0;
    m.an.getByteTimeDomainData(m.buf);
    let sum = 0;
    for (let i = 0; i < m.buf.length; i++) {
      const v = (m.buf[i]! - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / m.buf.length);
  }

  private startMeters(): void {
    clearInterval(this.meterTimer);
    this.mine = this.local && !this.listenOnly ? this.meterFor(this.local) : null;
    const shown = new Map<number, number>();
    const report = (seat: number | null, rms: number): void => {
      if (seat === null) return;
      const lv = rms > 0.04 ? Math.min(1, rms * 5) : 0; // Roleplay20's "talking" threshold
      if ((shown.get(seat) ?? -1) === lv) return;
      shown.set(seat, lv);
      this.onLevel?.(seat, lv);
    };
    this.meterTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      for (const [uid, p] of this.peers) report(this.seatOf(uid), Voice.level(p.meter));
      report(this.room.mySeat, this.micLive() ? Voice.level(this.mine) : 0);
    }, METER_MS);
  }
}
