# Balance report

Bot games per setup: 24 seeds (src/core/bot.ts plays every seat). Written by `npm run balance`.

| Campaign | Mode | Players | Games | Win rate | Avg rounds | Min-max rounds | Ended by goal | Avg best influence (goal) | Defeats/game |
|---|---|---|---|---|---|---|---|---|---|
| alembic | solo | 1 | 24 | 42% | 47.4 | 12-76 | 29% | 11.8 (13) | 0.0 |
| alembic | team | 2 | 24 | 71% | 40.7 | 24-61 | 58% | 18.8 (19) | 0.5 |
| alembic | team | 4 | 24 | 67% | 34.2 | 23-53 | 58% | 30.4 (31) | 0.6 |
| alembic | rivals | 2 | 24 | 96% | 28.5 | 14-41 | 96% | 10.8 (10) | 0.3 |
| alembic | rivals | 4 | 24 | 100% | 16.2 | 9-24 | 100% | 8.6 (8) | 0.2 |
| verdant | solo | 1 | 24 | 79% | 37.7 | 16-68 | 67% | 12.5 (13) | 0.4 |
| verdant | team | 2 | 24 | 67% | 37.2 | 22-62 | 67% | 18.3 (19) | 0.8 |
| verdant | team | 4 | 24 | 75% | 32.3 | 22-51 | 63% | 30.3 (31) | 2.3 |
| verdant | rivals | 2 | 24 | 92% | 24.1 | 10-36 | 92% | 10.8 (10) | 0.7 |
| verdant | rivals | 4 | 24 | 100% | 14.2 | 5-24 | 100% | 8.6 (8) | 0.2 |
| hollow | solo | 1 | 24 | 63% | 34.8 | 18-52 | 58% | 12.0 (13) | 0.2 |
| hollow | team | 2 | 24 | 38% | 28.3 | 17-56 | 29% | 16.9 (19) | 0.3 |
| hollow | team | 4 | 24 | 54% | 25.8 | 18-41 | 42% | 27.5 (31) | 0.4 |
| hollow | rivals | 2 | 24 | 92% | 21.9 | 11-36 | 92% | 10.8 (10) | 0.3 |
| hollow | rivals | 4 | 24 | 100% | 14.1 | 5-23 | 100% | 8.9 (8) | 0.1 |

## Notes (hand-written; `npm run balance` rewrites the table above)

Targets: solo 40–65% wins in ~30–50 rounds, team 45–75%, rivals someone wins ≥70%, solo defeats ~0.5–2 a game.

Changes behind this table:
- **Exploring needs a space touching the tile** (engine). The bot now plans for it: it walks (by movement cost) to a
  face-up space touching the hidden quest tile it wants, digs toward unreachable ones from the rim of the nearest hidden
  tiles, wanders toward rim spaces, and prefers ending moves on the rim (`BOT_RIM_BONUS` 0.4).
- **Enemy attacks are free fights** (an attacker can now be killed, with XP and loot), **faction bases** start face up
  with a dormant garrison, **faction troops are level 2 at power 0** (`X_BASE` 1 → 2), and **enemies cross a facedown
  tile in one step**.
- Goals: `SOLO_GOAL` 12 → 13; team `TEAM_GOAL_BASE` 7 + `TEAM_GOAL_PER_PLAYER` 5 → 6 (2p 17 → 19, 4p 27 → 31).
  `ENEMY_ATTACK_DICE_PER_LEVEL` / `ENEMY_ATTACK_EXTRA_DICE` removed (attacks are fights now). `ENEMY_STEPS` 4 and
  two-trooper garrisons were tried and dropped (no clear effect in 60 seeds).

60-seed check (win rate / avg rounds / defeats a game), before (right after the explore change) and after:

| Setup | Before (24 seeds) | After (60 seeds) |
|---|---|---|
| alembic solo | 29% / 63.5 / 0.3 | 42% / 49.6 / 0.3 |
| verdant solo | 21% / 61.5 / 1.9 | 72% / 38.3 / 0.5 |
| hollow solo | 54% / 50.1 / 0.3 | 65% / 32.8 / 0.3 |
| alembic team 2 / 4 | 17% / 58% | 67% / 72% |
| verdant team 2 / 4 | 29% / 46% | 73% / 68% |
| hollow team 2 / 4 | 50% / 46% | 55% / 48% |
| rivals 2 / 4 (all campaigns) | 58–63% / 88–100% | 92–98% / 100% |

Still out of band: verdant solo runs high (~72%) while alembic sits at the floor (~42%): the spread is per campaign,
so one global number cannot close it (a content pass on verdant's early quests would). Solo defeats run low
(0.3–0.5): a wanderer who is attacked can now fight back and often kills the attacker.
