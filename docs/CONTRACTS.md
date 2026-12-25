# Module contracts

Every part builds against `src/core/types.ts`. These are the public APIs each module exports. Keep to them; add
extras freely, never rename these.

## Rules: `src/core/engine.ts` (+ `score.ts`, `save.ts`, `bot.ts`, `src/data/balance.ts`)

```ts
import type { Content } from '../data';
newGame(opts: SetupOptions): GameState                 // uses contentFor(opts.campaign)
apply(g: GameState, seat: number, act: Action): { ok: true; state: GameState } | { ok: false; error: string }
  // pure: never mutates g (structuredClone first). Clears state.events then fills them for this action.
  // End of a turn → next seat; after the last seat → end of round: draw the omen; only enemies of its classes act
  // (wake, then attack or move ENEMY_STEPS — SWIFT_STEPS if swift — toward their target); events omen → enemyMove/enemyAttack/dice; round++.
// Positions: wanderers and enemies stand on a space, Pos = { q, r, s } (tile hex + space index; src/core/spaces.ts).
legalMoves(g, seat): Pos[]            // spaces one move action reaches (≤ MOVE_SPACES along the space graph, face-up only,
                                      // a slow-ground space costs SLOW_GROUND_COST, awake enemies stop you)
spaceFeature(g, p: Pos): SpaceFeature | null    // what is on a space: { icon, shop, lair, ground } (spaces.ts spaceFeatures)
explorable(g, seat): Hex[]            // facedown tiles next to the tile you stand on
spaceGraph(g): SpaceGraph             // Map<posKey, Pos[]>: which spaces touch (whole board); cached per layout
fightable(g, seat): number[]          // enemy uids: on your space (dormant too), or awake on a touching space with a ranged weapon
iconHere(g, seat): 'wild'|'town'|'crypt'|null   // the icon on your space (encounters need it)
isSpace(g, p: Pos): boolean           // p is a real space of a board tile
enemyTarget(g, uid): { seat, distance } | null  // who that enemy goes for at its next activation (nearest, then least HP left)
omenClassOf(g, kind): string          // the omen class an enemy kind answers to (EnemyDef.omenClass ?? kind)
buyPrice(g, seat, item): number; sellPrice(g, seat, item): number   // market prices after traits
availableActions(g, seat): { move: Pos[], explore: Hex[], encounter: ('wild'|'town'|'crypt')[], quests: string[], fight: number[], camp: boolean, shop: boolean }
  // encounter: only the icon on your space; shop: a shop on your space → send { a: 'shop' } (opens the market).
  // An encounter and a shop visit share one limit per turn (usedEncounterThisTurn).
influence(g, seat): number            // current points from that player's agenda hand (rules in types AgendaRule)
teamInfluence(g): number; goalFor(g): number   // rivals/solo: per-player goal; team: pooled goal
enemyLevel(g, enemyKind): number
isDefeated(p): boolean                // damage + wild >= maxHp
botAction(g, seat): Action            // simple sensible bot (for sims and tests; seeded, no Math.random)
```
`src/core/save.ts`: `SAVE_VERSION` (2: positions are spaces; v1 tile positions migrate to space 0), `migrate(raw): GameState | null` (never throws, never wipes).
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
  playEvents(events: GameEvent[]): Promise<void>                    // animate flips, moves (spot to spot), dice, damage,
                                                                    // enemy moves/attacks (lunge, or a spark if ranged),
                                                                    // omen (named enemies stand up and glow), deaths (fall over)
  settleEvents(): void                // show the last setGame state as is, skipping its events (fast mode / timeouts)
  rollDice(faces: number[], seat: number, rerolled?: number[]): Promise<void>  // throw + settle on these faces
  setDiceSelectable(on: boolean): void; onDieClick?: (index: number) => void
  setHighlights(move: Pos[], explore: Hex[]): void  // reachable regions tinted gold with a glowing edge; blue rings round flippable tiles
  onSpaceClick?: (p: Pos) => void     // a space's painted region on a face-up tile (or a piece standing on a highlighted one) was clicked
  onHexClick?: (h: Hex) => void       // a face-down tile was clicked (explore), or your piece
                                      // was dropped on a highlighted face-down tile
  onEnemyClick?: (uid: number) => void
  onEnemyHover?: (uid: number | null) => void  // pointer moved onto an enemy token (its uid) or off it (null): enemy card
  onPieceDrop?: (p: Pos) => void      // you dragged your own piece; it snaps to the nearest highlighted space (your turn only)
  setDragEnabled(on: boolean): void
  emote(seat: number, e: Emote): void // body animation; never moves board pieces (smack shakes cups/candles only)
  setHead(seat: number, yaw: number, pitch: number): void           // other players' head look
  myHead(): { yaw: number; pitch: number }
  setSpeaking(seat: number, level: number): void                    // 0..1 mouth/voice glow
  setMode(m: 'menu' | 'table' | 'mirror'): void   // menu: slow orbit backdrop; mirror: look at your own avatar to dress it
  previewLook(look: AvatarLook): Promise<void>    // the avatar shown in mirror mode; resolves once it is sculpted and on
  warm(look: AvatarLook, own: boolean): void      // sculpt someone ahead of time (own: just your arms)
  setQuality(q: 'low' | 'high'): void; dispose(): void
}
```
Input: left mouse picks/drags; hold right mouse to look (yaw ±100°, pitch limited). `window.__wl.table`.
Board: each face-up tile's top is painted per tile (`src/scene/regions.ts`): its terrain, the curvy cream borders of its
3–6 regions (`regionAt` from `src/core/spaces.ts`), a red band inside slow regions and a green band inside wild ones,
and round emblem badges for what each space holds (city, shop, wild, crypt, enemy lair with the lair enemy's class
symbol; two side by side when a space holds two). Pieces stand at the region centres (`localSpaces` × HEX); props are
small and kept off centres and badges. Clicks and drops pick the region under the pointer (`spaceUnder`). Face-down
tiles show their rune back. Several pieces on a space fan out. A new state's events hold whatever they animate (moving
pieces/enemies, flips, deaths, spawns, enemies an omen wakes) until `playEvents` animates it; `settleEvents()` releases
whatever is left, once per state. An enemy's consecutive `enemyMove` steps play as one continuous route of hops
(`board.moveEnemyRoute`); enemies on a face-down tile (`s: -1`) stand at the centre of its back.
Miniatures (`src/scene/minis.ts`): every enemy kind and wanderer is a procedurally sculpted mini (swept / lathed /
noise-deformed parts, vertex-painted, merged), built once per kind and detail level and cached; three shared materials
(skin with a bump map, unlit glow + atlas, glass). Detailed versions (≤ 6k triangles) while zoomed in (zoom > ~0.45),
simple ones (≤ ~1.2k) from the seat. Each enemy base has a faction / gold (boss) / dark red rim and a small bronze plate
on its front: a body silhouette with its weak zones lit. Enemies stand upright while active and lie on their side
(dimmer) while dormant. Gallery: `scene-demo.html?lineup=verdant|alembic|hollow|wanderers` (`&far`, `&from=4&n=4`).
People and furniture (`src/scene/`): shapes are signed-distance sculpts (`sculpt.ts`: shapes, blends, sweeps, the
mesher). A `Figure` (`figure.ts`) meshes its parts, thins them (meshoptimizer; every triangle is kept where WebAssembly
is blocked), bakes shading and worn edges into the vertices and says which bones move each part. Everything sculpted
shares one material, `clayMat()`. `bodies.ts`, `heads.ts`, `hats.ts`, `pets.ts` and `furniture.ts` hold the shapes;
`SIZE` in `bodies.ts` holds each species' build and `DETAIL` in `people.ts` how fine people are.
- `new Avatar(look, seed, firstPerson)` (`avatar.ts`) poses and animates. A look is *ordered*: body, head, own arms and
  pet are sculpted by up to 3 workers (`studio.ts` → `sculptor.ts` → `people.ts`) and worn together once all are here.
  `wants` is the look asked for, `look` the one on; `fitting` / `fitted()` tell them apart. In first person only the
  arms and pet are made. Without workers the pieces are made on the page, one per task.
- `people.ts` and what it imports run in a worker: no DOM there. Pets and tankards build whole groups, so the worker
  records their meshes and the page replays them (`record` / `replay` in `figure.ts`): both must make the same figures
  in the same order.
- Clothes hang and swing: `f.hang(Loose)` adds a loose part (cloak side, sleeve mouth, scarf end, hat tip, ponytail) as
  one more skin bone, `hung(baseSkin, [bone, weight], …)` shares cloth with it, and `Sway` (`loose.ts`) moves them after
  the skeleton is posed. Nothing is allocated per frame; reduced motion lets them hang without swinging.
- Sewing rules. Hems, seams and straps are laid on the cloth (`strap`, `ribbon`, `edgeLines`), not cut into it. Hollow
  cloth passes its thickness as `shell`, or thin places tear at seat detail. Noise that runs round a body uses `around`,
  or it leaves a seam at the back. A part's box must hold all of it: what sticks out is sliced off flat.
  `tests/sculpt.test.ts` fails if any part of an outfit has a hole.
- The room is baked once into a small reflection map (`table.bakeLight()`) for `clayMat()` and materials with
  `userData.shine`. The board, cards, dice and minis keep their own look.
- Slow machines and low quality: from auto level 2 on, `plainClay(true)` drops the fabric grain and `reflect(false)` takes
  the reflections, bump and normal maps off (with the shadows and candle lights). Broken numbers (NaN) in the baked room
  turn everything that reflects it black, so never divide by a screen-space slope in a shader without a guard;
  `util.ts` guards three's bumps.
Helpers in `src/scene/util.ts`: `spaceToWorld(pos, tileDef, out)`, `spaceUnder(x, z, defOf)`, `nearestSpace(x, z, defOf, ok?)`.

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

### Dice by hand (Table extras)
`awaitThrow(seat, faces, opts)` lays your fresh dice out unrevealed and resolves when you throw; `autoThrow()` (Space /
Throw button), `cancelThrow()`, `resetThrow()`; `handThrow` (the setting); callbacks `onThrow(dice)` (a reroll thrown by
hand: send it), `onHold(held)` (fade the card while the dice are in your hand), `onDiceSound(kind, strength)`. Results
always come from the engine; the throw only reveals them.

### Omen pile (Table extras)
An omen pile sits in front of your own seat (face-down stack sized by `g.decks.agendas.length`, face-up discard beside
it). `showOmen(view, instant)` plays the end-of-round draw (lift, flip, hover ~3 s, land on the discard); `omenView(e, g,
content)` (src/scene/omenPile.ts) builds what the card shows; `onOmenHover` fires over the pile/discard. Creature sprites
come from src/scene/classIcons.ts, the same painter the hex lair badges use.

### Enemy attacks are fights; hidden tiles (rules)
Every enemy attack (omen activation, ranged, blitz) is queued in `GameState.pendingAttacks` and resolved one at a time as
a free fight roll for that wanderer (`pending.roll` with `ambush: true`), both sides can be hurt or killed. Enemies may
stand on a face-down tile as a whole (`Pos.s === HIDDEN_TILE` = -1) and cross it in one step; `isEnemySpot(g, pos)`
validates enemy positions. `SAVE_VERSION` 3.
