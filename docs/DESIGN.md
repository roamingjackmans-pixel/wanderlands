# Wander Lands: rules as built

This describes what the engine (`src/core/engine.ts`) actually does. Every number lives in `src/data/balance.ts`;
the values below are the current ones. Bot balance results: `docs/balance/report.md` (`npm run balance`).

## Setup
- The board is the campaign layout. The start tile (tag `start`, at 0,0) and any `faceUp` tiles begin revealed; their
  enemies spawn **dormant**.
- Each faction's **main base** begins face up, garrisoned by one dormant faction trooper on its lair (the first omen
  naming that faction wakes them), and quests send wanderers there: alembic the Great Alembic (Guild) and Ashford
  (Wardens); verdant Foundry Saint-Anvil (Conclave) and the Heartgrove (Court); hollow Fallowkeep (Hearthbound) and the
  Crown Crater (Crown).
- Each wanderer starts on **space 0 of the start tile** with **16 HP**, their starting sigil, trait and gear (weapon, apparel and
  familiar equipped, anything else in the pack), **4 glimmer** and **1 agenda card**.
- Shuffled decks: wild / town / crypt encounters, items (everything with a cost above 0 that is not tagged `starter`),
  agendas (cards needing more players than are at the table are removed), perks, and a sigil bag (2 of each sigil, less
  the starting sigils). The shop row shows 4 items. The campaign's starting quests are shared by everyone.
- Both factions start at 0 power.

## Spaces
Every hex tile is carved into **3–6 spaces** (`src/core/spaces.ts`; a tile's `spaces` sets the count, otherwise it is
picked from the tile id): irregular regions with curving borders, unique to each tile and the same in every game. Town
tiles have at least 4 spaces, the start tile 5. Two spaces **touch** when their regions share a border, inside a tile
or across a tile edge. Wanderers always stand on a space of a face-up tile. Enemies stand on a space too, except while
crossing a **facedown** tile: then they stand on the whole tile (`s: -1`; see Enemies).

**What is on a space** (`spaceFeatures`). Every space holds something:
- an **encounter**: a city (town deck), wild or crypt. A tile's icons fill its first spaces (space 0 first);
- a **shop** (a market): a town tile's city is followed by its shop space;
- an **enemy lair**: each enemy the tile spawns gets a lair, on the last free spaces; some lairs share a space with an
  encounter or shop (an enemy guarding it);
- any space still empty gets the tile's main encounter.

**Ground** (the border colour):
- **slow** (red): entering it costs 2 movement;
- **wild** (green): entering it gives 1 Wildmagic (ward and traits reduce it);
- normal: nothing.
The tile's terrain sets the odds: mountains and marshes are mostly slow, blighted land and craters mostly wild. City,
shop and start-tile spaces are always normal ground.

## A turn
**2 actions**, in any mix, repeats allowed. An action is spent the moment it starts. When the actions (and any
movement left) run out the turn passes by itself.
- **Move**: a move action gives **2 movement** along touching spaces, face-up tiles only. Each space costs 1, or 2 if
  its ground is slow. You need not spend it at once: move 1, explore, then move the other 1 (movement left is lost
  when the turn ends). Two move actions: up to 4. A space your leftover movement cannot pay for starts your next
  move action mid-move (1 left + 2 = 3); with no action to spare it is refused ("Only one movement left."). Hasteroot Tea gives +2 movement now; Quicksilver Draught makes this turn's move actions give 3;
  the rare Seven-League Laces make every move action give 3 while carried. You may step onto a space with an awake hostile enemy, but you stop there (you can't pass through it). Every
  wild-ground space you enter gives 1 Wildmagic. **Blitz** enemies attack as soon as you arrive on their space (a free
  fight, see Enemy attacks).
- **Explore**: flip a hidden tile that **touches the space you stand on** (a space of it shares a border with yours).
  Standing in the middle of a tile, touching no edge, you must first move to its rim. Its enemies appear dormant on
  their lairs; an enemy that was crossing it steps onto its centre-most space.
- **Encounter**: stand on the space holding that deck's icon, with no awake hostile enemy on that space. Draws the top
  card of that deck.
- **Shop**: stand on a shop space with no awake hostile enemy on it. Opens the market (3 interactions, as below).
- **One visit a turn**: an encounter and a shop visit share one limit: one of them per turn.
- **Quest**: anywhere on a tile whose tag matches the current step of an open quest; opens that quest's library card.
- **Fight**: any enemy on your space (a dormant one wakes up), or an awake enemy on a touching space if your weapon is
  ranged.
- **Camp**: no unallied enemy on your space. Heals 3 and makes you **Well Rested**: one extra reroll on any later roll (used after the roll's own rerolls), spent when used; camping again restores it (it never stacks). At most twice a turn. After camping, you can trade items and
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
3 dice. Each face shows a little standing figure (head, body, arms, legs as separate shapes): the **body parts that
face strikes** are painted blue, the rest are a faint outline. A gold **star** in the corner marks a skill-test
success; a red **claw slash** marks a wound. Every part is struck by 3 of the 6 faces.

| Face | Strikes | Star (test success) | Claw (wound) |
|---|---|---|---|
| 0 | head | yes | |
| 1 | body + arms | yes | |
| 2 | arms + legs | yes | |
| 3 | legs | | yes |
| 4 | head + body + arms | | |
| 5 | head + body + legs | | yes |

Each enemy shows the **body parts you can hit** (its `weak` zones: on its hover card and in the fight panel). Chance a
die hits: open in 1 part 3/6; in 2 parts 4/6 (head+body, body+arms) or 5/6 (the rest); in 3 parts 6/6. So a level-1
enemy open in 2 parts almost always falls to 3 dice (96–99.5% before rerolls); a level-3 enemy open in 1 part needs all
three dice (12.5% before rerolls).

- **Skill test**: success = number of success faces ≥ the difficulty. Rerolls: one per tested sigil you hold, +1 if your
  familiar helps with one of those sigils, +1 per reroll perk of a tested sigil. Each reroll lets you reroll any dice
  you pick.
- **Fight**: a die hits if any part it strikes (plus your weapon's bonus parts: "every die also strikes the body") is one
  the enemy can take. Hits needed = enemy level, +1 if armored, never more than 3. Rerolls: one per weapon sigil you
  hold, plus matching reroll perks. When you accept the roll:
  - you take (wound faces − armor − ignore-wound perks) × enemy level damage; if any gets through and the
    enemy is `wild`, you also take **1 Wildmagic** for that attack (ward cancels it; none if the damage dropped you);
  - if you scored enough hits the enemy dies, and you gain XP equal to its level and +1 kill. `loot` enemies drop an
    item.
  - a survivor with `flee` goes dormant.

## Enemies and omens
- Enemy level is fixed, or **X** = 2 + floor(that faction's power / 3); no enemy is ever above **level 3** (faction
  troops: 2 at the start, 3 from power 3).
- **Enemy movement graph**: face-up spaces as on the space graph, plus each **facedown tile as one node** that touches
  every face-up space touching any of its spaces, and its facedown neighbours. So an enemy crosses a whole hidden tile in
  one step, and flipping tiles slows them down (they must then walk space by space). Wanderers never enter facedown
  tiles; ranged enemies never shoot from one.
- **End of round** (after every seat has played): an **activation**.
  1. Draw the top agenda card as the **omen**. Its omen list names enemy classes: beast, raider, horror, faction0,
     faction1. Campaign specials answer to one of them (`omenClass`: bosses mostly horror). Every enemy of those classes on
     the board wakes (stands up) and acts; **no other enemy acts**, awake or not. First, every **empty lair** of those
     kinds on a face-up tile (one whose own enemy has died, wherever it wandered: a lair holds one enemy at a time) gets a new enemy, awake, which acts with the rest. If none of those kinds are on the
     board, nothing happens, but the omen is still shown (`Omen: … — no Glass-tusk Boars on the board`).
  2. Each of them, oldest first, picks a **target**: the nearest wanderer it does not ignore, counted in steps on the
     enemy movement graph (enemies ignore terrain costs). Ties go to the wanderer with the **least HP left** (max HP −
     damage − Wildmagic), then to seat order from the first player.
  3. Then: a **ranged** enemy 0–1 steps from its target attacks it (without moving). Any enemy on its target's space
     attacks it. Otherwise it moves **1 step** (2 if **swift**; a whole facedown tile is one step) along the shortest
     path toward the target, stopping on the first
     space with a wanderer it does not ignore. A **blitz** enemy that steps onto wanderers attacks each of them at once;
     a **ranged** enemy that comes within 1 space of its target shoots it at once; others wait on the wanderer's space
     and attack at their next activation.
  4. The omen goes to the agenda discard. If it was a faction agenda, that faction gains **+1 power**.
  5. All enemies move first; their attacks wait in a queue (`pendingAttacks`) and are then fought one at a time, oldest
     first. The next turn starts when the queue is empty.
- **Blitz** enemies also attack a wanderer who moves onto their space (see Move).
- **Swift** enemies (the beast class in each campaign) move 2 steps per activation instead of 1. The hover card lists it.
- **Enemy attacks are fights.** Any attack (omen activation, ranged shot, blitz) opens a **free fight** for the wanderer
  attacked (no action spent): the same roll, rerolls and resolution as the Fight action, so wounds hurt you and enough
  hits kill the enemy (XP, kill, loot, quest kill objectives as usual), and either side may fall. An attack is dropped
  if its enemy is already dead (or fled back to sleep) or its wanderer is no longer where it was attacked (e.g. sent
  back to the start by an earlier fight). A wanderer defeated in an end-of-round fight still takes their coming turn; one
  defeated by a blitz on their own move loses the rest of the turn.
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
- falling gives no Wildmagic: the blow that dropped you adds none, and the Wildmagic you already had stays.

Ward (on apparel and trinkets) cancels that much of each Wildmagic gain.

## Experience, sigils, perks
- XP needed for the next level = sigils held + 1 (one sigil: 2; four: 5). On reaching it, XP resets and you choose between **2 random sigils**
  from the bag. Picking one you already hold lets you **choose one of 3 perks** instead: that
  sigil's perks still in the deck first, then others; the two you leave go to the bottom of the deck. At most 7 sigils.
- If the perk deck is empty, you gain **2 glimmer** instead of a perk.
- Perks:
  - **reroll** perks (passive): +1 reroll when their sigil is used.
  - **ignore wound** perks (passive): cancel 1 wound in each fight or attack.
  - **effect** perks: used once, for free.

## Shop
Opened by a shop space (the Shop action) or by town encounters. 3 interactions:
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
| Solo | 13 |
| Rivals | 11 / 10 / 9 / 8 for 1 / 2 / 3 / 4 players, each on their own |
| Team | 7 + 6 × players, pooled (2p 19, 3p 25, 4p 31) |

Reaching the goal does not end the game by itself: on your turn, while at or past it, a **Declare victory** button
ends the game. You may wait (to let others catch up); if you drop back below the goal you must climb back before you
can declare. Everyone at or past their goal when it is declared wins together; in team play the whole table wins.
Bots declare at once.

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

## Bots (simulations, empty chairs)
`src/core/bot.ts`, greedy and deterministic. It answers every roll (including the free fights enemy attacks open),
routes by movement cost (slow ground costs 2, wild ground is avoided a little), and plans exploring: to flip a hidden
quest tile it walks to a face-up space touching that tile, and if none can be reached it digs toward it from the rim
of the nearest hidden tiles; when wandering it heads for rim spaces, and among equally good moves it prefers ending on
a space that touches a hidden tile (`BOT_RIM_BONUS`) so the next action can explore.
