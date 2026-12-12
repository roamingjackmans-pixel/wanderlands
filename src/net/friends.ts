// Friends and invites through Shoallhell (one friends list across all the owner's games). While you're signed in, a
// light "presence" connection stays open so friends see you online, and so their invites reach you anywhere in the
// game (menus included), not only inside a room. Inviting happens from the room you're in (Room.invite), because the
// server sends your room's code along with it.
//
//   friends.start()                          // after sign-in (safe to call again; does nothing when signed out)
//   friends.onInvite = (inv) => …            // { fromName, code, game, gameName } from any of the owner's games
//   friends.onChange = () => …               // the list or someone's status changed: call friends.list() again
//   await friends.list()                     // { code, friends: [{ id, name, online, game, lobby }], incoming, outgoing }
//   await friends.lobbyOf(userId)            // the Wander Lands room code a friend sits at (throws if none)
import type { Socket } from 'socket.io-client';
import { Api, getToken, serverBase, type FriendsView } from './api';

export interface Invite { fromId: string; fromName: string; code: string; game: string; gameName?: string }

/** Where each of the owner's games lives, for invites to a different game (game id → URL folder). */
export const GAME_FOLDERS: Record<string, string> = {
  wl: 'wanderlands', sx: 'SkiSnowboardXtreme', sl: 'scaredyloafs', sak: 'shesakeeper', bd: 'bakersdozen', nx: 'nixies',
  rt: 'RelentlessTear', syb: 'smashyourbros', shoallhell: 'shoallhell',
};

class Friends {
  onInvite?: (inv: Invite) => void;
  onChange?: () => void;
  private socket: Socket | null = null;
  private starting: Promise<void> | null = null;

  /** Open the presence connection (signed in only). Never throws. */
  start(): Promise<void> {
    if (this.socket || this.starting) return this.starting ?? Promise.resolve(); // one connection (it reconnects by itself)
    const token = getToken();
    if (!token) return Promise.resolve();
    this.starting = (async () => {
      try {
        const base = await serverBase();
        const { io } = await import('socket.io-client');
        const s = io(base || location.origin, { path: '/games/shoallhell/socket.io', auth: { token, game: 'wl' }, transports: ['websocket', 'polling'], reconnection: true });
        this.socket = s;
        s.on('friends:update', () => this.onChange?.());
        s.on('friend:invite', (m: Invite) => this.onInvite?.(m));
        s.on('connect_error', (e: Error) => {
          if (e?.message === 'Please sign in.') this.stop(); // signed out elsewhere
        });
      } catch (e) {
        console.warn('[friends]', e);
      } finally {
        this.starting = null;
      }
    })();
    return this.starting;
  }

  stop(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  list(): Promise<FriendsView> {
    return Api.friends();
  }

  add(code: string): Promise<{ ok: boolean; friends: boolean }> {
    return Api.addFriend(code);
  }

  accept(id: string): Promise<unknown> {
    return Api.acceptFriend(id);
  }

  remove(id: string): Promise<unknown> {
    return Api.removeFriend(id);
  }

  /** The Wander Lands room a friend is at (throws with a readable reason if none). */
  lobbyOf(userId: string): Promise<string> {
    const s = this.socket;
    if (!s?.connected) return Promise.reject(new Error('Not connected to the server.'));
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('The server did not answer.')), 8000);
      s.emit('friend:lobby', { userId }, (r: { ok?: boolean; code?: string; error?: string }) => {
        clearTimeout(t);
        if (r?.code && r.ok) res(r.code);
        else rej(new Error(r?.error || 'They are not at a table right now.'));
      });
    });
  }
}

export const friends = new Friends();
