# Wander Lands: rules as built

This describes what the engine (`src/core/engine.ts`) actually does. Every number lives in `src/data/balance.ts`;
the values below are the current ones. Bot balance results: `docs/balance/report.md` (`npm run balance`).

## Setup
- The board is the campaign layout. The start tile (tag `start`, at 0,0) and any `faceUp` tiles begin revealed; their
  enemies spawn **dormant**.
- Each wanderer starts on **space 0 of the start tile** with **16 HP**, their starting sigil, trait and gear (weapon, apparel and
  familiar equipped, anything else in the pack), **4 glimmer** and **1 agenda card**.
- Shuffled decks: wild / town / crypt encounters, items (everything with a cost above 0 that is not tagged `starter`),
  agendas (cards needing more players than are at the table are removed), perks, and a sigil bag (2 of each sigil, less
  the starting sigils). The shop row shows 4 items. The campaign's starting quests are shared by everyone.
- Both factions start at 0 power.

## Spaces
Every hex tile holds **3–6 spaces** (`src/core/spaces.ts`; a tile's `spaces` sets it, otherwise it is picked from the
tile id). Town tiles have at least 4, the start tile 5. A tile's icon sits on its **first space** (space 0); its
enemies appear on its **last spaces**. Spaces touch inside a tile by its layout (3: all touch; 4: a ring; 5–6: a centre
touching a ring), and across each tile edge the closest pair of spaces touch (often a second pair too). Wanderers and
enemies always stand on a space.

## A turn
**2 actions**, in any mix, repeats allowed. When the actions run out the turn passes by itself.
- **Move**: up to **3 spaces** along touching spaces, face-up tiles only. Entering a space on another tile whose
  terrain is mountain or marsh costs **2** of the 3. You may step onto a space with an awake hostile enemy, but you
  stop there (you can't pass through it). Each time you enter a blighted tile from another tile you take 1 Wildmagic
  (ward cancels it). **Blitz** enemies attack as soon as you arrive on their space.
- **Explore**: flip a hidden tile next to the tile you stand on (from any of its spaces). Its enemies appear dormant.
- **Encounter**: stand on the space holding the icon (town / wild / crypt), with no awake hostile enemy on that space.
  Once per turn. Draws the top card of that deck.
- **Quest**: anywhere on a tile whose tag matches the current step of an open quest; opens that quest's library card.
- **Fight**: any enemy on your space (a dormant one wakes up), or an awake enemy on a touching space if your weapon is
  ranged.
- **Camp**: no awake hostile enemy on your space. Heals 3. At most twice a turn. After camping, you can trade items and
  glimmer with wanderers on the same tile this turn.
- **Free** (no action needed): drink a potion, equip an item from your pack, use a perk, reveal a faction agenda, end
  your turn early.

## Encounters
You pick one option. Options whose requirement you don't meet are locked. If a **forced** option's requirement is
met, you must take a forced option. Options with a test roll the dice first; success applies the option's effects,
failure its fail effects. A result card then shows what happened. Exceptions: an option that opens the shop goes
straight to the shop, and one that chains to another card goes straight to that card. Resolved cards leave the game
unless marked keep (then they go to the bottom of their deck).

## Rune dice
3 dice. Each die has six faces:

| Face | Zones | Test success | Wound |
|---|---|---|---|
| 0 | crown | yes | |
| 1 | heart | yes | |
| 2 | hands + feet | yes | |
| 3 | feet | | yes |
| 4 | hands | | |
| 5 | crown + heart | | yes |

- **Skill test**: success = number of success faces ≥ the difficulty. Rerolls: one per tested sigil you hold, +1 if your
  familiar helps with one of those sigils, +1 per reroll perk of a tested sigil. Each reroll lets you reroll any dice
  you pick.
- **Fight**: a die hits if any of its zones (plus your weapon's bonus zones) is one of the enemy's weak zones. Hits
  needed = enemy level, +1 if armored, never more than 3. Rerolls: one per weapon sigil you hold, plus matching
  reroll perks. When you accept the roll:
  - you take (wound faces − armor − ignore-wound perks) × enemy level damage (Wildmagic instead if the enemy is
    `wild`);
  - if you scored enough hits the enemy dies, and you gain XP equal to its level and +1 kill. `loot` enemies drop an
    item.
  - a survivor with `flee` goes dormant.

## Enemies and omens
- Enemy level is fixed, or **X** = 1 + floor(that faction's power / 3), at most 4.
- **End of round** (after every seat has played): an **activation**.
  1. Draw the top agenda card as the **omen**. Its omen list names enemy classes: beast, raider, horror, faction0,
     faction1. Campaign specials answer to one of them (`omenClass`: bosses mostly horror). Every enemy of those classes on
     the board wakes (stands up) and acts; **no other enemy acts**, awake or not. If none of those kinds are on the
     board, nothing happens, but the omen is still shown (`Omen: … — no Glass-tusk Boars on the board`).
  2. Each of them, oldest first, picks a **target**: the nearest wanderer it does not ignore, counted in moves along
     touching spaces over face-up tiles (enemies ignore terrain costs). Ties go to the wanderer with the **least HP
     left** (max HP − damage − Wildmagic), then to seat order from the first player.
  3. Then: a **ranged** enemy 0–1 spaces from its target attacks it (without moving). Any enemy on its target's space
     attacks it. Otherwise it moves up to **3 spaces** along the shortest path toward the target, stopping on the first
     space with a wanderer it does not ignore. A **blitz** enemy that steps onto wanderers attacks each of them at once;
     a **ranged** enemy that comes within 1 space of its target shoots it at once; others wait on the wanderer's space
     and attack at their next activation.
  4. The omen goes to the agenda discard. If it was a faction agenda, that faction gains **+1 power**.
- **Blitz** enemies also attack a wanderer who moves onto their space (see Move).
- **Enemy attack**: 1 die per enemy level, +1. Each wound face does 1 damage (armor and ignore-wound perks cancel wounds;
  `wild` enemies give Wildmagic instead).
- When the agenda deck runs out, the discard is reshuffled and the faction with less power gains +1 (both if tied).
  If no omen can be drawn at all (every agenda card is in someone's hand), the trailing faction gains +1 the same way,
  so the clock always ticks.
- Enemies spawned by an effect appear on the space of the wanderer (`here`) or on the first spawn space of the nearest
  tile with the tag; a teleport puts you on space 0 of the target tile.
- **Revealing a faction agenda** (free) pledges you to that faction: its enemies ignore you (no attacks, no chasing,
  no blocking).

## Health, Wildmagic, defeat
Damage and Wildmagic fill the same bar. When damage + Wildmagic reaches max HP (16) you are **defeated**:
- you lose your whole pack (equipped items stay) and all damage heals;
- you return to space 0 of the start tile and your turn ends;
- Wildmagic stays, but if it alone would still fill the bar it drops to 12 (max HP − 4), so you are never stuck.

Ward (on apparel and trinkets) cancels that much of each Wildmagic gain.

## Experience, sigils, perks
- XP needed for the next level = 3 + sigils held. On reaching it, XP resets and you choose between **2 random sigils**
  from the bag. Picking one you already hold gives a perk of that sigil instead. At most 7 sigils.
- If the perk deck is empty, you gain **2 glimmer** instead of a perk.
- Perks:
  - **reroll** perks (passive): +1 reroll when their sigil is used.
  - **ignore wound** perks (passive): cancel 1 wound in each fight or attack.
  - **effect** perks: used once, for free.

## Shop
Opened by town encounters. 3 interactions:
- **buy**: pay the item's cost; the row refills from the deck;
- **sell**: get the cost − 1 (never below 0);
- **leave**.

The pack holds **3** unequipped items. The agenda hand holds **5** cards. Going over either asks you to discard.

## Agendas, influence and goals
Influence = the sum of your agenda hand:

| Rule | Scores |
|---|---|
| flat | its points |
| faction | points + how far that faction leads (0 if it is behind) |
| map revealed | points if at least that % of tiles are face up |
| all sigils | points if you hold all 7 |
| sigils | points if you hold at least N |
| glimmer | points if you hold at least N |
| quests | points if you completed at least N quests |
| kills | points if you defeated at least N enemies |
| items | points if you carry at least N items (equipped count) |

You get agenda cards from encounter effects and **+1 for every quest you complete**.

| Mode | Goal |
|---|---|
| Solo | 12 |
| Rivals | 11 / 10 / 9 / 8 for 1 / 2 / 3 / 4 players, each on their own |
| Team | 7 + 5 × players, pooled (2p 17, 3p 22, 4p 27) |

Victory is checked after every action. In solo and rivals, anyone at their goal wins (ties share the win). In team,
the pooled total reaching the goal makes everyone win.

## Running out
- Encounter decks: a resolved card leaves the game unless it is a keep card (back to the bottom, never twice in a
  deck). An empty deck simply can't be drawn from; the town decks always keep their shop cards.
- Items: the discard is reshuffled into the deck; if both are empty, nothing is gained and the shop row shrinks.
- Sigil bag: refilled with a fresh set when empty.
- Online safety: a malformed or wrong-seat action is rejected; the state is never changed by a rejected action.

## Power track and the end
- Factions gain power from effects, from faction omens (+1) and from agenda reshuffles (+1 to the trailing side).
- Power events fire once each, when their faction reaches the listed value.
- A faction reaching the end of the track (12 in the current campaigns) **ends the game**:
  - rivals: everyone at or above their goal wins, otherwise everyone loses;
  - solo and team: the table wins only if the goal is met.
