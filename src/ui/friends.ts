// Friends in the menus: the "Invite friends" box in an online lobby, the Friends screen (your friend code, add by
// code, requests, who's online and where, join a friend's table), and the invite pop-up.
import type { Friend, FriendsView } from '../net/api';
import { friends, GAME_FOLDERS, type Invite } from '../net/friends';
import { btn, h } from './dom';

const GAME_NAME: Record<string, string> = {
  wl: 'Wander Lands', sx: 'Ski Snowboard Xtreme', sl: 'Scaredy Loafs', sak: 'She’s A Keeper', bd: 'Baker’s Dozen', nx: 'Nixies',
  rt: 'Relentless Tear', syb: 'Smash Your Bros', shoallhell: 'Shoallhell',
};

type F = Friend & { lobby?: string | null };

function status(f: F): string {
  if (!f.online) return 'offline';
  if (f.lobby) return f.game === 'wl' ? 'at a Wander Lands table' : `in a ${GAME_NAME[f.game ?? ''] ?? 'game'} lobby`;
  return f.game ? `online · ${GAME_NAME[f.game] ?? f.game}` : 'online';
}

/** Online friends first (those already here first of all), then the rest by name. */
function sorted(list: F[]): F[] {
  const rank = (f: F): number => (f.online ? (f.game === 'wl' ? 0 : 1) : 2);
  return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

function addByCode(after: () => void): HTMLElement {
  const input = h('input', { type: 'text', inputmode: 'numeric', placeholder: 'Friend code', 'aria-label': 'Friend code', maxlength: '12' }) as HTMLInputElement;
  const msg = h('span', { class: 'small muted', 'aria-live': 'polite' });
  const go = async (): Promise<void> => {
    const code = input.value.trim();
    if (!code) return;
    msg.textContent = 'Sending…';
    try {
      const r = await friends.add(code);
      msg.textContent = r.friends ? 'You’re friends now.' : 'Request sent. They’ll see it in their Friends list.';
      input.value = '';
      after();
    } catch (e) {
      msg.textContent = (e as Error).message;
    }
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') void go(); });
  return h('div', { class: 'row wrap add-friend' }, input, btn('Add friend', () => void go(), { cls: 'small' }), msg);
}

/**
 * The lobby's "Invite friends" box. One element kept for the whole lobby (the lobby screen re-renders often), so the
 * list and the "Invited" marks survive. `invite(userId)` sends the invite from the room you're in.
 */
export function invitePanel(invite: (userId: string) => Promise<void>, seatedIds: () => string[]): { el: HTMLElement; refresh(): void } {
  const list = h('ul', { class: 'friend-list' });
  const note = h('p', { class: 'small muted' });
  const invited = new Set<string>();
  let view: FriendsView | null = null;
  const draw = (): void => {
    const here = new Set(seatedIds());
    const fs = sorted((view?.friends ?? []) as F[]);
    list.replaceChildren(...fs.map((f) => {
      const seated = here.has(f.id);
      const b = btn(seated ? 'At the table' : invited.has(f.id) ? 'Invited ✓' : 'Invite', async () => {
        b.disabled = true;
        try {
          await invite(f.id);
          invited.add(f.id);
          b.textContent = 'Invited ✓';
          note.textContent = `${f.name} got a pop-up to join you.`;
        } catch (e) {
          note.textContent = `Couldn’t invite ${f.name}: ${(e as Error).message}`;
          b.disabled = false;
        }
      }, { cls: 'small', disabled: seated || !f.online });
      return h('li', { class: f.online ? 'on' : 'off' }, h('span', { class: 'dot' }), h('span', { class: 'fname' }, f.name), h('span', { class: 'small muted' }, status(f)), b);
    }));
    if (!view) note.textContent = 'Loading your friends…';
    else if (note.textContent === 'Loading your friends…') note.textContent = '';
    else if (!fs.length) note.textContent = 'No friends yet: add one by their friend code (they find it in Friends on the main menu of any of these games).';
    else if (!fs.some((f) => f.online)) note.textContent = 'None of your friends are online right now. You can still share the room code.';
  };
  const refresh = (): void => {
    friends.list().then((v) => { view = v; draw(); }).catch((e) => { note.textContent = `Couldn’t load friends: ${(e as Error).message}`; });
  };
  const el = h('section', { class: 'invite-box' }, h('h2', null, 'Invite friends'), list, note, addByCode(refresh));
  draw();
  refresh();
  return { el, refresh: () => { draw(); refresh(); } };
}

/** The Friends screen (main menu). */
export function friendsScreen(o: { onBack(): void; onJoin(code: string): void; signedIn: boolean; onSignIn(): void }): { el: HTMLElement; refresh(): void } {
  const body = h('div', { class: 'friends-body' });
  const msg = h('p', { class: 'small muted', 'aria-live': 'polite' });
  const el = h('div', { class: 'screen' }, h('div', { class: 'panel wood friends' }, h('h1', { class: 'display' }, 'Friends'), body, msg,
    h('div', { class: 'row' }, btn('Back', o.onBack, { cls: 'primary' }))));
  if (!o.signedIn) {
    body.append(h('p', null, 'Sign in (free) to add friends, see who’s online and invite them to your table.'), btn('Sign in', o.onSignIn, { cls: 'primary' }));
    return { el, refresh: () => {} };
  }
  const draw = (v: FriendsView): void => {
    const row = (f: F, ...actions: HTMLElement[]): HTMLElement =>
      h('li', { class: f.online ? 'on' : 'off' }, h('span', { class: 'dot' }), h('span', { class: 'fname' }, f.name), h('span', { class: 'small muted' }, status(f)), ...actions);
    const act = (p: Promise<unknown>): void => void p.then(refresh).catch((e) => { msg.textContent = (e as Error).message; });
    body.replaceChildren(...[
      h('div', { class: 'code' }, 'Your friend code ', h('strong', null, v.code),
        btn('Copy', () => void navigator.clipboard?.writeText(v.code), { cls: 'small' })),
      h('p', { class: 'small muted' }, 'Give it to a friend, or add theirs below. One friends list works across all of these games.'),
      addByCode(refresh),
      v.incoming.length ? h('section', null, h('h2', null, 'Requests'), h('ul', { class: 'friend-list' }, ...v.incoming.map((f) => row(f,
        btn('Accept', () => act(friends.accept(f.id)), { cls: 'small primary' }),
        btn('Decline', () => act(friends.remove(f.id)), { cls: 'small' }))))) : null,
      h('section', null, h('h2', null, 'Your friends'),
        v.friends.length
          ? h('ul', { class: 'friend-list' }, ...sorted(v.friends as F[]).map((f) => row(f,
            ...(f.online && f.lobby && f.game === 'wl' ? [btn('Join', () => {
              friends.lobbyOf(f.id).then(o.onJoin).catch((e) => { msg.textContent = (e as Error).message; });
            }, { cls: 'small primary' })] : []),
            btn('Remove', () => { if (confirm(`Remove ${f.name} from your friends?`)) act(friends.remove(f.id)); }, { cls: 'small' }))))
          : h('p', { class: 'muted' }, 'No friends yet.')),
      v.outgoing.length ? h('section', null, h('h2', null, 'Waiting for them to accept'),
        h('ul', { class: 'friend-list' }, ...v.outgoing.map((f) => row(f, btn('Cancel', () => act(friends.remove(f.id)), { cls: 'small' }))))) : null,
    ].filter((x): x is HTMLElement => !!x));
  };
  const refresh = (): void => {
    friends.list().then(draw).catch((e) => { msg.textContent = `Couldn’t load friends: ${(e as Error).message}`; });
  };
  body.append(h('p', { class: 'muted' }, 'Loading…'));
  refresh();
  return { el, refresh };
}

/** The pop-up when a friend invites you. Wander Lands invites join here; other games open that game. */
export function invitePopup(inv: Invite, o: { busy: boolean; onJoin(code: string): void; onClose(): void }): HTMLElement {
  const here = inv.game === 'wl';
  const folder = GAME_FOLDERS[inv.game];
  const name = inv.gameName ?? GAME_NAME[inv.game] ?? 'another game';
  return h('div', { class: 'modal-back', 'data-esc': '1' }, h('div', { class: 'card parchment invite-pop', 'data-code': inv.code, role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Invite' },
    h('h2', { class: 'display' }, 'An invitation'),
    h('p', null, h('b', null, inv.fromName), here ? ' invites you to their Wander Lands table.' : ` invites you to ${name}.`),
    here && o.busy ? h('p', { class: 'small muted' }, `You’re in a game right now. Joining leaves it (solo games are saved). Room code ${inv.code}.`) : null,
    h('div', { class: 'row' },
      here
        ? btn('Join', () => o.onJoin(inv.code), { cls: 'primary' })
        : folder ? h('a', { class: 'btn primary', href: `/games/${folder}/?join=${encodeURIComponent(inv.code)}`, target: '_blank', rel: 'noopener' }, `Open ${name}`) : null,
      btn('Not now', o.onClose))));
}
