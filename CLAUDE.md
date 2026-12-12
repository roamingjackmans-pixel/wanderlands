# CLAUDE.md — Wander Lands

A 3D first-person tabletop adventure (README.md): players sit at a candlelit table, flip hex tiles, move wanderer
pieces, take story encounters, fight with rune dice and race secret agendas while two factions rise. Desktop only.
Solo or online rooms of up to 4 (host-authoritative over Shoallhell's relay) with voice chat and emotes. Vite +
TypeScript, three.js for the table, DOM for menus and HUD. Accounts and cloud sync of the avatar/profile through
Shoallhell (game id `wl`). Hosted at `https://josephjackman.com/games/wanderlands/` (the games repo publishes this
repo's `ready` branch).

## Source of truth
1. `src/core/types.ts` — every shape the parts agree on; `docs/CONTRACTS.md` — each module's public API
2. `docs/DESIGN.md` — rules and numbers as built; `docs/DECISIONS.md` — why (D1 onward)
3. `BRIEF.md` and research notes are the owner's private notes: git-ignored, never committed.

## Rules that are easy to break
- Original content only: mechanics are inspired by a board game; no names, cards, art or text from any other game.
- No `Math.random()` in `src/core` or `src/data`: rules use the state's seeded stream (`src/core/rng.ts`) so saves
  resume exactly and every seat sees the same results. Rendering may use it for decoration.
- `GameState` and the profile stay plain JSON. Change the save shape → bump `SAVE_VERSION` and add a step in
  `migrate()` (`src/core/save.ts`). Never wipe a save that failed to load.
- `apply()` is pure (never mutates its input). Content is data (`src/data/*`); systems never special-case an id.
  Every tuned number lives in `src/data/balance.ts`.
- Online: only the host runs the rules. Guests send intents; the whole state crosses the relay.
- Emotes never move board pieces. No flashes faster than 3 a second; reduced motion respected; settings apply
  instantly and persist.
- Canvas/three.js: no per-frame allocations, one shadow light, pixel ratio capped (1.5, 1 on low quality), render
  paused when the tab is hidden.
- Cloud sync never blocks play; server routes live in `C:\dev\Shoallhell\server\index.js` (`/wl/me`, `/wl/profile`).

## Commands
```powershell
npm run dev                 # Shoallhell server :3031 (from ..\Shoallhell, if present) + Vite :5194; open /games/wanderlands/
npm run dev:client          # Vite only: plays solo offline, accounts and online rooms unavailable
npm run typecheck; npm test # unit, content, rules and bot-simulation tests
npm run test:e2e            # Playwright, desktop (npx playwright install chromium once)
npm run build
```
Dev URL flags: `?join=CODE` (join that table; also how invites from other games arrive), `?debug` (debug panel: glimmer, xp, reveal map, win, next round), `?slot=2` (second sign-in),
`?fast` (skip animations), `?autoplay` (bots play every seat: used for the games-page clip).
In development `window.__wl` is a handle: `__wl.app`, `__wl.table`, `__wl.state()`.

## Shipping
Push `main` → `.github/workflows/ready.yml` checks, builds and force-pushes `site/` to the `ready` branch → the games
repo (`C:\dev\GamesSite`) picks it up within 10 minutes, or right away with
`gh workflow run deploy.yml -R roamingjackmans-pixel/games`. Card clip recipe:
`C:\dev\GamesSite\deploy\previews\recipes\wanderlands.mjs`.
