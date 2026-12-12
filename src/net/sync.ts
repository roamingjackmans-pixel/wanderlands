// Cloud sync of the Wander Lands profile (avatar look, settings, stats): play anywhere, offline or not; the profile is
// always written on the device first. When you're signed in and online, it goes up to your Shoallhell account
// (game id `wl`, /wl/me and /wl/profile) a moment after it changes, and when you come back online. Opening the game on
// another device brings down whichever profile is newer. If two devices both played, the newer one wins and the
// other is kept on this device as a backup (localStorage `wl.profile.backup`), so nothing is ever lost.
//
// How the app uses it (offline-first; nothing here ever blocks play):
//
//   const sync = startSync(() => app.profile, (p, why) => { app.profile = p; app.saveLocal(); toast(`Loaded ${why}.`) },
//                          { progress: (p) => p.stats.games, onStatus: (s) => showStatus(statusText(s)) });
//   // after every local save of the profile (it must bump `profile.updated = Date.now()`):
//   sync.markDirty();
//   // account screen: await sync.signIn(email, password, createAccount, name); await sync.signOut();
//   //                 sync.user, sync.signedIn, sync.status, statusText(sync.status), sync.syncNow(true)
//
// The profile can be any plain-JSON object with an `updated` timestamp (ms). `progress(p)` (optional, default 0) says
// how much has been played on it, so a fresh device never overwrites real progress. `choose` (optional) is asked once,
// on the first sync of a device with an account when both have progress; without it the newer profile wins.
// startSync also pushes the latest profile as the page hides or closes (pagehide / visibilitychange).
import { Api, ApiError, getToken, setToken, type CloudSave, type User } from './api';

export type SyncStatus = 'signed-out' | 'syncing' | 'synced' | 'waiting' | 'offline' | 'unavailable' | 'error';

/** what a profile needs to be synced: when it last changed (ms since 1970) */
export interface Syncable {
  updated: number;
}

export interface SyncOptions<P extends Syncable> {
  /** how much has been played on this profile (games finished, say); default 0 */
  progress?: (p: P) => number;
  /** first sync of this device with an account when both have progress: which one to keep? (default: the newer) */
  choose?: (local: { progress: number; updated: number }, cloud: { progress: number; updated: number }) => Promise<'local' | 'cloud'>;
  /** check and repair a profile that came down from the cloud (old versions, missing fields); default: as is */
  migrate?: (raw: unknown) => P;
  /** the sync status changed (show it on the account screen) */
  onStatus?: (s: SyncStatus) => void;
}

const DEVICE_KEY = 'wl.device';
const STATE_KEY = 'wl.sync';
const BACKUP_KEY = 'wl.profile.backup';

function store(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function deviceId(): string {
  const ls = store();
  try {
    let d = ls?.getItem(DEVICE_KEY);
    if (!d) {
      d = Math.random().toString(36).slice(2, 10);
      ls?.setItem(DEVICE_KEY, d);
    }
    return d;
  } catch {
    return 'device';
  }
}

async function gzip(text: string): Promise<string | null> {
  try {
    if (typeof CompressionStream === 'undefined') return null;
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(bin);
  } catch {
    return null;
  }
}

async function gunzip(b64: string): Promise<string> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}

export async function pack<P extends Syncable>(p: P, progress = 0): Promise<CloudSave> {
  const json = JSON.stringify(p);
  const z = await gzip(json);
  return { v: 1, ...(z ? { z } : { json }), updated: p.updated, progress, device: deviceId() };
}

export async function unpack<P extends Syncable>(c: CloudSave, migrate?: (raw: unknown) => P): Promise<P> {
  const json = c.z ? await gunzip(c.z) : (c.json ?? '{}');
  const raw: unknown = JSON.parse(json);
  return migrate ? migrate(raw) : (raw as P);
}

export interface SyncHost<P extends Syncable> {
  getProfile(): P;
  progress(p: P): number;
  migrate?: (raw: unknown) => P;
  choose(local: { progress: number; updated: number }, cloud: { progress: number; updated: number }): Promise<'local' | 'cloud'>;
  /** replace the local profile with a newer one from the cloud (the current one is backed up first) */
  adopt(p: P, why: string): void;
  notify(status: SyncStatus): void;
}

export class CloudSync<P extends Syncable> {
  user: User | null = null;
  status: SyncStatus = 'signed-out';
  private rev = 0;
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private busy = false;
  private host: SyncHost<P>;
  /** the last profile we know the cloud has (so unchanged ones aren't re-sent) */
  private lastSent = 0;
  private lastPush = 0;
  /** a sync was asked for while one was running: run again straight after */
  private again = false;
  private againPull = false;
  /** the game is closing: send with keepalive */
  private leaving = false;
  /** resolves once the first check with the account is done (or failed) */
  ready: Promise<void>;
  settled = false;
  private resolveReady: () => void = () => {};

  constructor(host: SyncHost<P>) {
    this.host = host;
    this.ready = new Promise((r) => (this.resolveReady = r));
    try {
      const s = JSON.parse(store()?.getItem(STATE_KEY) ?? '{}') as { rev?: number; lastSent?: number; user?: User };
      this.rev = s.rev ?? 0;
      this.lastSent = s.lastSent ?? 0;
      this.user = s.user ?? null;
    } catch {
      /* fresh */
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => void this.syncNow());
      window.addEventListener('offline', () => this.set('offline'));
    }
  }

  private remember(): void {
    try {
      store()?.setItem(STATE_KEY, JSON.stringify({ rev: this.rev, lastSent: this.lastSent, user: this.user }));
    } catch {
      /* fine */
    }
  }

  private set(s: SyncStatus): void {
    this.status = getToken() ? s : 'signed-out';
    this.host.notify(this.status);
  }

  get signedIn(): boolean {
    return !!getToken();
  }

  private adopt(p: P, updated: number, why: string): void {
    this.lastSent = updated;
    this.remember();
    this.host.adopt(p, why);
    this.dirty = false;
  }

  /** at start-up and on sign-in: pull, compare, and push or adopt */
  async start(): Promise<void> {
    try {
      if (!getToken()) {
        this.set('signed-out');
        return;
      }
      await this.syncNow(true);
    } finally {
      this.settled = true;
      this.resolveReady();
    }
  }

  /** the game is being hidden or closed: send the latest profile now, in a way that survives the page closing */
  flush(): void {
    if (!getToken()) return;
    this.leaving = true;
    clearTimeout(this.timer);
    void this.syncNow();
  }

  /** the profile changed (and was saved on the device): push it soon */
  markDirty(): void {
    if (!getToken()) return;
    this.dirty = true;
    if (this.status === 'synced') this.set('waiting');
    // at most about every 15 seconds while playing (hiding the game pushes straight away)
    const wait = Math.max(4000, 15000 - (Date.now() - this.lastPush));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.syncNow(), wait);
  }

  async syncNow(pull = false): Promise<void> {
    if (!getToken()) return;
    if (this.busy) {
      this.again = true;
      this.againPull ||= pull;
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.set('offline');
      return;
    }
    this.busy = true;
    this.set('syncing');
    try {
      const local = this.host.getProfile();
      const localProgress = this.host.progress(local);
      if (pull || this.rev === 0) {
        const me = await Api.wlMe();
        this.user = me.user;
        this.rev = me.rev;
        const first = this.lastSent === 0;
        const cloud = me.profile;
        const cloudProgress = cloud?.progress ?? 0;
        if (cloud && first && localProgress > 0 && cloudProgress > 0 && cloud.updated !== local.updated) {
          // this device and the account both have progress: the player decides, and the other copy is kept as a backup
          const keep = await this.host.choose({ progress: localProgress, updated: local.updated }, { progress: cloudProgress, updated: cloud.updated });
          if (keep === 'cloud') {
            this.adopt(await unpack(cloud, this.host.migrate), cloud.updated, 'the profile from your account');
            this.set('synced');
            return;
          }
          await this.push(local);
          this.set('synced');
          return;
        }
        if (cloud && first && localProgress === 0 && cloudProgress > 0) {
          // a fresh device never overwrites real progress
          this.adopt(await unpack(cloud, this.host.migrate), cloud.updated, 'your profile from your account');
          this.set('synced');
          return;
        }
        if (cloud && (cloud.updated ?? 0) > local.updated && (cloud.updated ?? 0) !== this.lastSent) {
          // the cloud has a newer profile (another device played)
          this.adopt(await unpack(cloud, this.host.migrate), cloud.updated, cloud.device === deviceId() ? 'your newest profile' : 'the profile from your other device');
          this.set('synced');
          return;
        }
        if (cloud && cloud.updated === local.updated) {
          this.dirty = false;
          this.lastSent = local.updated;
          this.remember();
          this.set('synced');
          return;
        }
        this.dirty = true;
      }
      if (this.dirty || local.updated !== this.lastSent) await this.push(local);
      this.set('synced');
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 401) {
        setToken(null);
        this.user = null;
        this.remember();
        this.set('signed-out');
      } else if (err.status === 404) this.set('unavailable');
      else if (err.status === 0) this.set('offline');
      else this.set('error');
      if (err.status === 0 || err.status >= 500) {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => void this.syncNow(), 15000);
      }
    } finally {
      this.busy = false;
      if (this.again) {
        const p = this.againPull;
        this.again = false;
        this.againPull = false;
        void this.syncNow(p);
      } else this.leaving = false;
    }
  }

  private async push(local: P): Promise<void> {
    const packed = await pack(local, this.host.progress(local));
    this.lastPush = Date.now();
    try {
      const r = await Api.wlSave(packed, this.rev, this.leaving);
      this.rev = r.rev;
      this.lastSent = local.updated;
      this.dirty = false;
      this.remember();
    } catch (e) {
      const err = e as ApiError;
      if (err.status !== 409) throw e;
      // another device saved in between: the newer profile wins, the other is kept as a backup on this device
      const theirs = err.body.profile as CloudSave | undefined;
      this.rev = Number(err.body.rev ?? this.rev);
      if (theirs && (theirs.updated ?? 0) > local.updated) {
        this.adopt(await unpack(theirs, this.host.migrate), theirs.updated, 'the newer profile from your other device');
      } else {
        const r = await Api.wlSave(packed, this.rev);
        this.rev = r.rev;
        this.lastSent = local.updated;
        this.dirty = false;
        this.remember();
      }
    }
  }

  async signIn(email: string, password: string, create: boolean, name?: string): Promise<void> {
    const r = create ? await Api.signup(email, password, name) : await Api.login(email, password);
    setToken(r.token);
    this.user = r.user;
    this.rev = 0;
    this.lastSent = 0;
    this.remember();
    await this.syncNow(true);
  }

  async signOut(): Promise<void> {
    try {
      await this.syncNow();
      await Api.logout();
    } catch {
      /* offline: the token is forgotten here anyway */
    }
    setToken(null);
    this.user = null;
    this.rev = 0;
    this.lastSent = 0;
    this.remember();
    this.set('signed-out');
  }
}

/**
 * Start syncing the profile: returns the CloudSync (call `markDirty()` after each local save). `setProfile` gets a
 * newer profile from the account; the one it replaces has already been copied to `wl.profile.backup`.
 */
export function startSync<P extends Syncable>(getProfile: () => P, setProfile: (p: P, why: string) => void, opts: SyncOptions<P> = {}): CloudSync<P> {
  const sync = new CloudSync<P>({
    getProfile,
    progress: (p) => {
      try {
        return Math.max(0, Number(opts.progress?.(p) ?? 0) || 0);
      } catch {
        return 0;
      }
    },
    migrate: opts.migrate,
    choose: opts.choose ?? (async (local, cloud) => (cloud.updated > local.updated ? 'cloud' : 'local')),
    adopt: (p, why) => {
      try {
        store()?.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), profile: getProfile() }));
      } catch {
        /* storage full or blocked: the swap still happens */
      }
      setProfile(p, why);
    },
    notify: (s) => opts.onStatus?.(s),
  });
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => sync.flush());
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.hidden && sync.flush());
  }
  setTimeout(() => void sync.start(), 150);
  return sync;
}

export function statusText(s: SyncStatus): string {
  return {
    'signed-out': 'Not signed in: your avatar and settings stay on this device',
    syncing: 'Syncing…',
    synced: 'Synced to your account',
    waiting: 'Will sync in a moment',
    offline: "Offline: saved here, will sync when you're back online",
    unavailable: "Signed in. Cloud saves aren't switched on on the server yet: saved on this device",
    error: "Couldn't sync just now: saved here, will try again",
  }[s];
}
