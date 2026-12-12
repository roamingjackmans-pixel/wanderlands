# Module contracts

Every part builds against `src/core/types.ts`. These are the public APIs each module exports. Keep to them; add
extras freely, never rename these.

## Rules: `src/core/engine.ts` (+ `score.ts`, `save.ts`, `bot.ts`, `src/data/balance.ts`)

```ts
import type { Content } from '../data';
newGame(opts: SetupOptions): GameState                 // uses contentFor(opts.campaign)
apply(g: GameState, seat: number, act: Action): { ok: true; state: GameState } | { ok: false; error: string }
  // pure: never mutates g (structuredClone first). Clears state.events then fills them for this action.
  // End of a turn → next seat; after the last seat → end of round: omen (draw agenda as omen, activate enemies), round++.
legalMoves(g, seat): Hex[]            // tiles reachable this action (≤ 2 steps, face-up tiles only, mountain costs 2)
explorable(g, seat): Hex[]            // adjacent facedown tiles
availableActions(g, seat): { move, explore, encounter: ('wild'|'town'|'crypt')[], quests: string[], fight: number[], camp: boolean }
influence(g, seat): number            // current points from that player's agenda hand (rules in types AgendaRule)
teamInfluence(g): number; goalFor(g): number   // rivals/solo: per-player goal; team: pooled goal
enemyLevel(g, enemyKind): number
isDefeated(p): boolean                // damage + wild >= maxHp
botAction(g, seat): Action            // simple sensible bot (for sims and tests; seeded, no Math.random)
```
`src/core/save.ts`: `SAVE_VERSION`, `migrate(raw): GameState | null` (never throws, never wipes).
`src/data/balance.ts`: `DIE_FACES: DieFace[]` (6 faces), `DICE = 3`, `MAX_HP = 16`, influence goals by player count,
team goal, `TRACK`, `CAMP_HEAL`, `XP_PER_LEVEL(sigilsHeld)`, `SHOP_SIZE = 4`, `INVENTORY = 3`, `AGENDA_HAND = 4`, etc.

## Content: `src/data/*`

`index.ts` (written) merges: `items.ts` → `ITEMS`, `agendas.ts` → `AGENDAS`, `perks.ts` → `PERKS`, `traits.ts` →
`TRAITS`, `wanderers.ts` → `WANDERERS` (exactly 8), `encounters.ts` → `SHARED_ENCOUNTERS`,
`campaigns/alembic.ts` → `ALEMBIC`, `campaigns/verdant.ts` → `VERDANT`, `campaigns/hollow.ts` → `HOLLOW`.
`contentFor(id)` gives a `Content` record. `tests/content.test.ts` checks every id reference resolves.

## 3D table: `src/scene/table.ts`

```ts
class Table {
  constructor(canvas: HTMLCanvasElement)
  setSeats(seats: (AvatarLook | null)[], mySeat: number): void     // 4 chairs; null = empty chair; you sit at mySeat
  setGame(g: GameState | null, content: Content | null): void       // full sync of board, pieces, enemies, track
  playEvents(events: GameEvent[]): Promise<void>                    // animate flips, moves, dice, damage, deaths
  rollDice(faces: number[], seat: number, rerolled?: number[]): Promise<void>  // throw + settle on these faces
  setDiceSelectable(on: boolean): void; onDieClick?: (index: number) => void
  setHighlights(move: Hex[], explore: Hex[]): void                  // glowing rings on reachable / flippable tiles
  onHexClick?: (h: Hex) => void; onEnemyClick?: (uid: number) => void
  onPieceDrop?: (h: Hex) => void      // you dragged your own piece onto a hex (only your piece; only on your turn)
  setDragEnabled(on: boolean): void
  emote(seat: number, e: Emote): void // body animation; never moves board pieces (smack shakes cups/candles only)
  setHead(seat: number, yaw: number, pitch: number): void           // other players' head look
  myHead(): { yaw: number; pitch: number }
  setSpeaking(seat: number, level: number): void                    // 0..1 mouth/voice glow
  setMode(m: 'menu' | 'table' | 'mirror'): void   // menu: slow orbit backdrop; mirror: look at your own avatar to dress it
  previewLook(look: AvatarLook): void             // the avatar shown in mirror mode
  setQuality(q: 'low' | 'high'): void; dispose(): void
}
```
Input: left mouse picks/drags; hold right mouse to look (yaw ±100°, pitch limited). `window.__wl.table`.

## Menus and HUD: `src/ui/*` + `src/app.ts` + `src/main.ts`

`main.ts` boots `App` (`src/app.ts`) which owns the flow: title → (first time) avatar creator → menu (Solo / Host
online / Join with code / Continue / Avatar / Settings / Account) → lobby (campaign, mode, wanderer pick) → game →
game over. The app runs `apply()` locally in solo or as host, or sends intents as a guest (`src/net/room.ts`).
Saves: avatar + settings + solo game in progress in localStorage (`wl.profile`, `wl.game`), cloud sync of the profile
via `src/net/sync.ts`. Dev handle `window.__wl = { app, table, state() }`.

## Online: `src/net/*`

```ts
// api.ts / sync.ts: copied from Scaredy Loafs, game id 'wl', routes /wl/me and /wl/profile.
class Room {
  static host(name: string, look: AvatarLook): Promise<Room>        // creates a room, returns code
  static join(code: string, name: string, look: AvatarLook): Promise<Room>
  code: string; mySeat: number; isHost: boolean
  members(): { seat: number; name: string; look: AvatarLook; connected: boolean }[]
  sendIntent(act: Action): void                 // guest → host
  onIntent?: (seat: number, act: Action) => void // host receives
  sendState(g: GameState, lobby?: unknown): void // host → all (whole state)
  onState?: (g: GameState | null, lobby: unknown) => void
  sendPresence(p: { head?: { yaw: number; pitch: number }; emote?: Emote; look?: AvatarLook }): void
  onPresence?: (seat: number, p: {...}) => void
  onMembers?: () => void
  sendReject(seat, error) / onReject?: (error) => void   // host tells one guest its action was refused
  // lobby.bots: game seats a bot is playing while that player is away (host only)
  invite(userId): Promise<void>               // a friend gets a pop-up to join this table (Shoallhell friend:invite)
  leave(): void
}
class Voice { constructor(room: Room); start(): Promise<void>; setMuted(m: boolean); stop(); onLevel?: (seat, level) => void }
```
