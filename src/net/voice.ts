// Voice chat around the table: a WebRTC mesh (everyone connects straight to everyone else, at most 4 people, so at
// most 3 connections each). Offers, answers and ICE candidates go through the room (Room.sendSignal / watchSignals,
// which use the relay's targeted `rtc:signal`). Audio only, with echo cancellation and noise suppression.
//
//   const voice = new Voice(room);
//   voice.onLevel = (seat, level) => table.setSpeaking(seat, level);   // 0..1, your own seat too (speaking glow)
//   voice.onError = (msg) => toast(msg);                               // mic denied, no WebRTC, a peer failed...
//   await voice.start();                                                // never throws
//   voice.setMuted(true);                 // mute; push-to-talk = setMuted(false) while the key is held
//   voice.stop();                         // hang up and release the mic
//
// Without a microphone (denied or missing) you still hear everyone: onError says why and the call carries on
// listen-only. Only a STUN server is used (stun:stun.l.google.com:19302), which connects most home networks; some
// strict networks (offices, some mobile carriers, symmetric NATs) also need a TURN relay server: pass it in
// `iceServers` once one exists.
import type { Room } from './room';

export interface VoiceOptions {
  iceServers?: RTCIceServer[];
}

type Sig =
  | { k: 'offer'; sid: string; sdp: string }
  | { k: 'answer'; sid: string; sdp: string }
  | { k: 'ice'; sid: string; c: RTCIceCandidateInit }
  | { k: 'ring' } // I just started voice: the lower seat should call me
  | { k: 'bye' };

interface Peer {
  seat: number;
  sid: string;
  pc: RTCPeerConnection;
  audio: HTMLAudioElement | null;
  analyser: AnalyserNode | null;
  source: MediaStreamAudioSourceNode | null;
  queued: RTCIceCandidateInit[];
  remoteSet: boolean;
}

const LEVEL_MS = 66; // ~15 level updates a second

export class Voice {
  onLevel?: (seat: number, level: number) => void;
  onError?: (message: string, err?: unknown) => void;
  muted = false;
  /** true once the microphone is live (false when listen-only) */
  micOn = false;

  private room: Room;
  private ice: RTCIceServer[];
  private peers = new Map<number, Peer>();
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private myAnalyser: AnalyserNode | null = null;
  private mySource: MediaStreamAudioSourceNode | null = null;
  private levelTimer: ReturnType<typeof setInterval> | undefined;
  private unwatch: (() => void)[] = [];
  private running = false;
  private connectedSeats = new Set<number>();
  private buf = new Float32Array(1024);

  constructor(room: Room, opts: VoiceOptions = {}) {
    this.room = room;
    this.ice = opts.iceServers ?? [{ urls: 'stun:stun.l.google.com:19302' }];
  }

  private err(message: string, e?: unknown): void {
    try {
      this.onError?.(message, e);
    } catch {
      /* the app's handler failing must not break the call */
    }
  }

  /** ask for the mic and connect to everyone at the table; never throws */
  async start(): Promise<void> {
    if (this.running) return;
    if (typeof RTCPeerConnection === 'undefined') {
      this.err('Voice chat is not supported in this browser.');
      return;
    }
    this.running = true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      this.micOn = true;
      for (const t of this.stream.getAudioTracks()) t.enabled = !this.muted;
    } catch (e) {
      this.stream = null;
      this.micOn = false;
      const name = (e as { name?: string })?.name;
      this.err(name === 'NotAllowedError' || name === 'SecurityError' ? 'Microphone blocked: you can hear the table but not talk. Allow the mic in your browser to talk.' : 'No microphone found: you can hear the table but not talk.', e);
    }
    if (!this.running) {
      // stop() was called while the browser was asking for the mic
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = null;
      return;
    }
    try {
      const AC = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        void this.ctx.resume().catch(() => {});
        if (this.stream) {
          this.mySource = this.ctx.createMediaStreamSource(this.stream);
          this.myAnalyser = this.analyser();
          this.mySource.connect(this.myAnalyser);
        }
      }
    } catch (e) {
      this.ctx = null;
      this.err('Speaking glow is unavailable (no audio analysis).', e);
    }
    this.unwatch.push(this.room.watchSignals((seat, d) => void this.onSignal(seat, d as Sig)));
    this.unwatch.push(this.room.watchMembers(() => this.sync()));
    this.levelTimer = setInterval(() => this.levels(), LEVEL_MS);
    this.sync();
  }

  /** mute or unmute your mic (push-to-talk: unmute while the key is held) */
  setMuted(m: boolean): void {
    this.muted = m;
    for (const t of this.stream?.getAudioTracks() ?? []) t.enabled = !m;
    if (m) this.onLevel?.(this.room.mySeat, 0);
  }

  /** hang up, release the mic and free everything */
  stop(): void {
    if (!this.running) return;
    this.running = false;
    for (const u of this.unwatch) u();
    this.unwatch = [];
    clearInterval(this.levelTimer);
    for (const seat of [...this.peers.keys()]) {
      this.room.sendSignal(seat, { k: 'bye' } satisfies Sig);
      this.close(seat);
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.micOn = false;
    try {
      this.mySource?.disconnect();
    } catch {
      /* gone */
    }
    this.mySource = null;
    this.myAnalyser = null;
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.connectedSeats.clear();
  }

  // ------------------------------------------------------------------ peers

  /** connect to members who are here, drop those who left; the lower seat makes the offer */
  private sync(): void {
    if (!this.running) return;
    const me = this.room.mySeat;
    if (me < 0) return;
    const here = new Set<number>();
    for (const m of this.room.members()) {
      if (m.seat === me || !m.connected) continue;
      here.add(m.seat);
      const wasConnected = this.connectedSeats.has(m.seat);
      if (!this.peers.has(m.seat) || !wasConnected) {
        // new, or came back after a drop: a fresh connection (the lower seat calls; the higher one rings to ask)
        if (me < m.seat) void this.call(m.seat);
        else this.room.sendSignal(m.seat, { k: 'ring' } satisfies Sig);
      }
    }
    for (const seat of [...this.peers.keys()]) if (!here.has(seat)) this.close(seat);
    this.connectedSeats = here;
  }

  private newPeer(seat: number, sid: string): Peer {
    this.close(seat);
    const pc = new RTCPeerConnection({ iceServers: this.ice });
    const peer: Peer = { seat, sid, pc, audio: null, analyser: null, source: null, queued: [], remoteSet: false };
    this.peers.set(seat, peer);
    pc.onicecandidate = (e) => {
      if (e.candidate) this.room.sendSignal(seat, { k: 'ice', sid, c: e.candidate.toJSON() } satisfies Sig);
    };
    pc.ontrack = (e) => this.hear(peer, e.streams[0] ?? new MediaStream([e.track]));
    pc.onconnectionstatechange = () => {
      if (pc.connectionState !== 'failed' || this.peers.get(seat) !== peer) return;
      this.err(`Voice to seat ${seat + 1} failed (a strict network may need a TURN server). Retrying…`);
      if (this.room.mySeat < seat) setTimeout(() => this.running && this.peers.get(seat) === peer && void this.call(seat), 2000);
    };
    return peer;
  }

  private addMic(pc: RTCPeerConnection): void {
    if (this.stream) for (const t of this.stream.getAudioTracks()) pc.addTrack(t, this.stream);
    else pc.addTransceiver('audio', { direction: 'recvonly' });
  }

  private async call(seat: number): Promise<void> {
    const sid = Math.random().toString(36).slice(2, 10);
    const peer = this.newPeer(seat, sid);
    try {
      this.addMic(peer.pc);
      const offer = await peer.pc.createOffer();
      await peer.pc.setLocalDescription(offer);
      this.room.sendSignal(seat, { k: 'offer', sid, sdp: offer.sdp ?? '' } satisfies Sig);
    } catch (e) {
      this.err(`Could not start voice with seat ${seat + 1}.`, e);
    }
  }

  private async onSignal(seat: number, s: Sig): Promise<void> {
    if (!this.running || !s || typeof s !== 'object') return;
    try {
      if (s.k === 'ring') {
        if (this.room.mySeat < seat) void this.call(seat);
        return;
      }
      if (s.k === 'bye') {
        this.close(seat);
        return;
      }
      if (s.k === 'offer') {
        const peer = this.newPeer(seat, s.sid);
        await peer.pc.setRemoteDescription({ type: 'offer', sdp: s.sdp });
        peer.remoteSet = true;
        this.addMic(peer.pc);
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        this.room.sendSignal(seat, { k: 'answer', sid: s.sid, sdp: answer.sdp ?? '' } satisfies Sig);
        await this.drain(peer);
        return;
      }
      const peer = this.peers.get(seat);
      if (!peer || peer.sid !== s.sid) return; // for a connection that has been replaced
      if (s.k === 'answer') {
        if (peer.pc.signalingState !== 'have-local-offer') return;
        await peer.pc.setRemoteDescription({ type: 'answer', sdp: s.sdp });
        peer.remoteSet = true;
        await this.drain(peer);
      } else if (s.k === 'ice') {
        if (peer.remoteSet) await peer.pc.addIceCandidate(s.c);
        else peer.queued.push(s.c);
      }
    } catch (e) {
      this.err(`Voice signaling with seat ${seat + 1} went wrong.`, e);
    }
  }

  private async drain(peer: Peer): Promise<void> {
    const q = peer.queued;
    peer.queued = [];
    for (const c of q) {
      try {
        await peer.pc.addIceCandidate(c);
      } catch {
        /* a stale candidate */
      }
    }
  }

  /** play a peer's audio and measure it for the speaking glow */
  private hear(peer: Peer, stream: MediaStream): void {
    if (typeof document !== 'undefined') {
      if (!peer.audio) {
        peer.audio = document.createElement('audio');
        peer.audio.autoplay = true;
        peer.audio.dataset.seat = String(peer.seat);
        peer.audio.style.display = 'none';
        document.body.appendChild(peer.audio);
      }
      peer.audio.srcObject = stream;
      void peer.audio.play().catch(() => {
        // autoplay blocked until the player clicks: try again on the next click
        const retry = (): void => void peer.audio?.play().catch(() => {});
        document.addEventListener('pointerdown', retry, { once: true });
      });
    }
    if (this.ctx) {
      try {
        peer.source?.disconnect();
        peer.source = this.ctx.createMediaStreamSource(stream);
        peer.analyser = this.analyser();
        peer.source.connect(peer.analyser);
      } catch {
        peer.analyser = null;
      }
    }
  }

  private close(seat: number): void {
    const p = this.peers.get(seat);
    if (!p) return;
    this.peers.delete(seat);
    p.pc.onicecandidate = null;
    p.pc.ontrack = null;
    p.pc.onconnectionstatechange = null;
    try {
      p.pc.close();
    } catch {
      /* closed */
    }
    try {
      p.source?.disconnect();
    } catch {
      /* gone */
    }
    if (p.audio) {
      p.audio.srcObject = null;
      p.audio.remove();
    }
    this.onLevel?.(seat, 0);
  }

  // ------------------------------------------------------------------ speaking levels

  private analyser(): AnalyserNode {
    const a = this.ctx!.createAnalyser();
    a.fftSize = 1024;
    a.smoothingTimeConstant = 0.5;
    return a;
  }

  private level(a: AnalyserNode | null): number {
    if (!a) return 0;
    a.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    const rms = Math.sqrt(sum / this.buf.length);
    // speech is roughly 0.01..0.2 RMS: map that onto 0..1 with a small noise gate
    return Math.max(0, Math.min(1, (rms - 0.01) * 6));
  }

  private levels(): void {
    if (!this.onLevel) return;
    if (this.room.mySeat >= 0) this.onLevel(this.room.mySeat, this.muted ? 0 : this.level(this.myAnalyser));
    for (const p of this.peers.values()) this.onLevel(p.seat, this.level(p.analyser));
  }
}
