# Decisions

- **D1 Mechanics, not content.** The owner asked for play like a well-known post-apocalyptic hex-tile board game.
  Wander Lands copies the shape of play (2 actions a turn, flip hex tiles, encounter decks, secret agenda scoring,
  a two-faction power track, a health track that fills from the other end) and nothing else: every name, card,
  monster, story and piece of art is original, in a post-apocalyptic fantasy world (the Sundering).
- **D2 Stats are the seven sigils**: Might, Agility, Grit, Insight, Charm, Knack, Spark. Radiation is **Wildmagic**
  (owner's pick). Money is **glimmer**.
- **D3 Rune dice.** Three d6 with body parts (head, body, arms, legs; drawn as a figure, D14), hit stars and wound claws. Tests count hits;
  fights count faces landing on the enemy's weak zones. Matching sigils grant rerolls. The rules roll the dice with
  the seeded RNG; the table animates the throw to land on those faces.
- **D4 Modes.** Solo (empty chairs, goal 11). Online the host picks Rivals (first to their own goal) or Team (pooled
  points toward 8 + 4 per player). Up to 4 seats.
- **D5 Two characters per player.** The person at the table (avatar: species, skin, hat, outfit, pet, token tint)
  is persistent and synced to the account. The wanderer piece (1 of 8, with trait, gear and starting sigil) is
  picked per game.
- **D6 Online is host-authoritative** over the Shoallhell Socket.IO relay: guests send intents, the host's engine
  applies them and broadcasts the whole state. Voice chat is Roleplay20's design (owner's request, 2026-12-11):
  a WebRTC mesh where the newcomer calls everyone already in the call, a fresh session per join, ICE restart on
  failure, listen-only with a silent track when there is no mic, mic/speaker pickers with mid-call mic swap, and a
  volume per player. Signalling goes through the room; STUN from Cloudflare and Google (no TURN, like Roleplay20).
- **D7 Desktop only**, look A (candlelit tavern). Hold right mouse to look; wheel or Z zooms onto the board.
- **D8 Not in the FlashGames rotation** (a 90-minute board game doesn't fit 5- or 15-minute runs).
- **D9 Ports** 5194 (Vite) / 4194 (preview); e2e uses 5195.
- **D10 Goals as tuned by the bot sims**: solo 13, rivals 11/10/9/8, team 7 + 5 per player; finishing a quest draws
  an agenda; hand limit 5. Each faction agenda drawn as the end-of-round omen gives that faction +1 power, so every
  game ends. Bot sims: solo wins 46–63% in about 39–44 rounds (≈90 minutes for people). See docs/balance/report.md.
- **D11 Dropped online players**: after 20 s away the host's bot plays their seat; it hands it back the moment they
  return. Online play needs a Shoallhell account (the relay refuses connections without one).
- **D12 Auto quality**: the table steps itself down (pixel ratio, then shadows and candle lights) if frames average
  over 36 ms for about 3 s; it never steps back up during a session.
- **D13 Friends and invites** (owner's request): one Shoallhell friends list for all the owner's games. A signed-in
  player keeps a light presence connection, so friends see them online and invites reach them in any menu. The
  lobby shows "Invite friends" at the top (online friends get an Invite button; the room code stays for anyone
  else). An invite is a pop-up with Join; the Friends screen (main menu) has your friend code, add by code,
  requests, who's online and where, and Join for a friend already at a table. `?join=CODE` joins a table from a
  link (invites from other games open here that way).
- **D14 Body-part hit markers** (owner's request, 2026-12-11): every die face is a small standing figure with the parts
  it strikes painted in (own art: a plain peg figure drawn from src/ui/body.ts, a gold star, a red claw slash); every
  enemy shows the parts you can hit, and a die counts only if it strikes one of them. The same figure is used on the
  3D dice, the fight panel and the enemy cards. Faces rebalanced so each part is struck by 3 of 6 faces.
- **D15 Enemies move 1 space** (owner's request, 2026-12-12): an activated enemy moves 1 space toward its target (a
  whole facedown tile still counts as one). Only enemies with the **Swift** ability, shown on their hover card, move 2;
  each campaign's beast class (boar, hound, bear) is swift, fitting a charging animal.
- **D16 Star dice** (owner's design, 2026-12-12): each die has 2 blank sides, 3 one-star sides striking different parts
  (head+arms, head+legs, body) and 1 two-star side striking body, arms and legs. Stars are damage both ways: a die
  deals its stars to the enemy if a part it strikes (or the weapon's extra part) is one the enemy can take, once even
  if it strikes two such parts; and every star showing, hit or miss, hurts you for the enemy's level, armor blocking
  one star per point. Blanks do nothing. So players aim for just enough. Stars needed = level (+1 armored), capped at
  what the dice can deal (3 for a head-only enemy). Skill tests count stars and need the card's difficulty + 1
  (`TEST_EXTRA_STARS`), which keeps pass rates close to the old dice. Choices: every star hurts you, not only
  matching ones (the owner's "however many stars there are"); the fight strip shows no tally or dice chips (players
  read the dice); after Accept the wanderer strikes, the enemy's HP bar drains, and if it hurt you it strikes back; a
  survivor is back to full HP next fight (enemies keep no wounds).
- **D17 Split movement** (owner's request, 2026-12-12): a move action gives 2 movement and is spent as it starts;
  what is left (`moveLeft`) can be used after other actions the same turn, and is lost at the turn's end. While
  movement is left, a move spends only that (no new action), so with 1 left a slow space is refused with "Only one
  movement left." rather than quietly starting a second move action; use the 1 (or end the turn) first. A turn with
  movement left does not pass by itself. Items: Hasteroot Tea (+2 movement now), Quicksilver Draught (this turn's
  move actions give 3), Seven-League Laces (rare trinket: always 3). Save v4.
- **D18 Your face** (owner's request, 2026-12-12): a photo from the camera or a file, cropped to its centre square
  and shrunk to a 128 px JPEG data URL (a few KB) in the avatar look, so it syncs with the profile and crosses the
  room with the look. It is wrapped onto a patch of sphere over the front of the head, fading at the edge, replacing
  the painted eyes and mouth. Anything that is not a small JPEG data URL is dropped on load.
- **D19 Choices hide their outcomes** (owner's request, 2026-12-12): an encounter choice shows its label, a line of
  story (`flavor`), the stars and sigils a test needs, any requirement and any glimmer price; what passing or
  failing brings shows only afterwards.
- **D20 Dice colour** (owner's request): each avatar picks a dice colour; the shared dice repaint in the roller's
  colour (one atlas per colour, made once). After a roll is accepted the dice slide back in front of the roller.
- **D21 Omens fill empty lairs; no automatic flips; enemies block your space** (owner's requests, 2026-12-12):
  an omen first spawns, awake, an enemy at every lair of the kinds it names on a face-up tile where none of that kind
  stands on the tile (while fewer than OMEN_SPAWN_CAP of the kind are out), then all of them act. Tiles are never
  flipped by the game itself: faction power events lost their reveals, and an event that sends an enemy to a facedown
  tile stands it on the tile's back. Only a player's explore, story choice or teleport flips tiles. Each omen class
  has its own lair symbol in every campaign (beasts claws, raiders blades, horrors their body's symbol, the first
  faction a shield, the second a flame): before, raiders and both factions shared the crossed blades. Any unallied
  enemy on your space, awake or dormant, blocks camp, the market, encounters and quest actions; you can still fight
  or move away.
- **D22 Falling gives no Wildmagic; scenery is named** (owner's requests, 2026-12-12): when your bar fills you lose
  your unequipped items, every wound heals and you wake on the start space; the blow that dropped you adds no
  Wildmagic (you keep what you carried before it), so the old "drop to max HP − 4" rule is gone. Tile models (the
  crater pit, trees, peaks…) are decoration: the crater now lies flat in the tile and every hover card says what the
  tile's scenery is and that it does nothing. The fight strip drops its rules note (How to play keeps it).
- **D23 Everyone sees story cards** (owner's request, 2026-12-12): another player's encounter, quest event or result
  card opens in full on every seat, read-only, labelled with whose it is ("Ossk is deciding…"). Only private business
  (their market visit, level up, pack sorting) stays a small note under the tracker.
- **D24 Pings; gentler quick zoom** (owner's requests, 2026-12-12): a quick right click (under 0.45 s, under 6 px of
  movement; a longer press still looks around) on a space or tile pings it for everyone: a pin in your token colour
  with rings spreading every 0.8 s for 2.4 s (one still ring with reduced motion), a soft chime, and a "Name pings
  Tile, space N" toast for the others. At most 2 pings a second; pings ride the presence channel like emotes and never
  touch the game state. A double click (or Z) zooms to 0.68 instead of 0.85.
- **D25 Well Rested** (owner's request, 2026-12-12): camping heals 3 and makes you Well Rested (`PlayerState.rested`,
  SAVE_VERSION 5). It is one extra reroll on any roll, used only after that roll's own rerolls run out, then spent;
  camping again restores it, never more than one. Shown as a blue badge by your traits and in the reroll button
  ("2 left, 1 from Well Rested"). Bots use it like any reroll.
- **D26 Result cards list gains and costs; agendas are drawn by hand; read your hand** (owner's requests,
  2026-12-12): a result card keeps the effects it ran (`pending.result.effects`) and lists them under the story,
  gains in green and costs in red. Agenda cards won (quests, encounters) are owed (`PlayerState.agendasOwed`,
  SAVE_VERSION 6) and become a `drawAgenda` prompt after the result: the agenda pile by your right hand glows and a
  click on it draws one (the log steps aside while you draw, since it can cover the pile). Bots draw at once.
  Clicking your agenda hand lays every card out large to read (Esc, Close or a click outside closes it).
- **D27 Starter gear sells; two encounters a turn; the first player rotates; town cards pay** (owner's requests,
  2026-12-12): starting gear sells for `STARTER_SELL` (2) glimmer. The once-a-turn limit on encounters and market
  visits is gone: each costs an action, so a turn can take the same space's encounter twice. The first player
  (`GameState.first`, SAVE_VERSION 7) passes to the next seat at the end of any round in which the agenda deck ran
  out and was reshuffled (or no omen could be drawn); the round now ends when play comes back to the first player.
  Every town card has a choice that pays glimmer or draws an item on success.
- **D28 Encounter levels; shop events; levelled markets; XP per sigil** (owner's requests, 2026-12-12): every
  encounter has a level from 1 (the start tile) to 4 (the far border): `1 + floor(4·d / (farthest + 1))`, d the hex
  distance from the start tile. Positive glimmer is multiplied by the level; from level 3 tests need one more star
  and damage, Wildmagic and XP gains are 1 bigger (`levelBump`). Quest cards stay unlevelled. Shown on the tile's
  hover card and the encounter card. The shop action now draws a shop event (a new `shop` deck of 8 cards, each kept
  and reshuffled when empty) whose last choice is always "Just shop"; a market allows as many buys or sells as its
  level, and anything you carry sells, equipped gear included. XP for the next sigil is sigils held + 1.
- **D29 Item trades; dice land past your hands** (owner's requests, 2026-12-12): two wanderers on one space with no
  unallied enemy there can trade items (`GameState.trade`, SAVE_VERSION 8): one asks ("Trade with X" in the action
  bar, on or off their turn), the other accepts or denies, each puts up one item (pack or equipped) or none, and the
  swap happens only once both accept; changing an offer clears both accepts. Free, any number of times; it is called
  off if they part or an enemy arrives. The old camp-only gift panel is now "Give". Thrown dice always come to rest
  past your hands (seat-local z ≥ 0.84): a die still short of that line keeps rolling forward.
- **D30 Leftover movement runs into the next move action** (owner's request, 2026-12-12): with movement left from a
  move action and another action to spare, a space your leftover cannot pay for (slow ground, or further) is still
  highlighted, and clicking it starts the next move action mid-move: its movement adds to what was left (1 + 2 = 3).
  "Only one movement left" now applies only when no action is left to start another move.
- **D31 One enemy per lair** (owner's request, 2026-12-12): each enemy remembers its lair (`EnemyState.lair`, optional,
  so old saves load; theirs fall back to "none of its kind on the tile"). An omen refills a lair only once that lair's
  own enemy has died, wherever it wandered: three boar lairs never put more than three omen boars on the board. The
  per-kind cap (OMEN_SPAWN_CAP) is gone. Event-sent enemies hold no lair.
- **D32 Enemies top out at level 3** (owner's request, 2026-12-12): `ENEMY_MAX_LEVEL = 3` caps fixed and X levels
  (X_MAX 3); the two level-4 wyrm bosses are now level 3.
- **D33 Victory is declared** (owner's request, 2026-12-12): at or past the goal on your turn, a Declare victory button
  ({a:'declareVictory'}) ends the game; you may wait, and dropping below the goal takes the option away until you
  climb back. Everyone at their goal when it is declared shares the win (team play: the whole table). Bots declare at
  once, so simulations still end. Track end is unchanged.
- **D34 Level numbers on the board** (owner's request, 2026-12-12): every town and market badge painted on a tile
  carries a small numbered pip with its encounter level (green 1 … red 4), from the same formula the rules use
  (`levelOn`, shared by `encounterLevel` and the table, which paints tiles before the rules' content is loaded).
- **D35 Wild enemies hit like the rest, plus 1 Wildmagic** (owner's request, 2026-12-24): their stars deal normal damage
  (stars × level), and each attack that gets any through also gives `WILD_ENEMY_HIT` = 1 Wildmagic. Armor that stops
  every star stops both; ward cancels the Wildmagic; a blow whose damage drops you adds none.
- **D36 A repeat sigil offers three perks** (owner's request, 2026-12-24): picking a sigil you hold opens a `perkPick`
  prompt (SAVE_VERSION 9) with 3 perks: that sigil's own still in the deck first, then the next in the deck. The two
  you leave go to the bottom. With one perk left you just learn it, with none you get glimmer. Perks from story
  results are still random.
- **D37 Voice: the lower user id always calls** (2026-12-24): two players turning voice on within 4 seconds could each
  wait for the other's call and never connect (a join sent while the other's mic was still opening is lost). Now one
  side of each pair always makes the call, with no timing rule (`tests/voice.test.ts`).
- **D38 Sculpted people and table** (owner's request, 2026-12-25; models approved on a viewer page first): people, pets,
  chairs, tabletop, candles, tankards and the lamp were basic shapes stuck together; they are now carved from smoothly
  blended shapes, each person one skinned mesh. Species differ in height and build, photos wrap the whole face, faces
  blink, talk and react, and reactions last 1.4 to 2.8 s. Faces are lit from candle height and surfaces reflect the
  room. Board, cards, dice, minis and rules are unchanged. Sculpting a person takes 1 to 3 s, so workers do it and the
  old look stays on meanwhile; people join the table as they are ready. No model files: everything is still code.
- **D39 Clothes that fall and move** (owner's request, 2026-12-25): every outfit, hat and pet was gone through on every
  species. Collars, hems, straps and masks follow the body they lie on; the cloak drapes over the arms and round the
  chair; rags are torn cloth with a real hem. Cloak sides, sleeves, sash and scarf ends, pouches, shoulder plates, hat
  tips and brims, hoods, earrings and long hair are weights on springs: they lag, swing and settle within about half a
  second. Springs rather than a cloth simulation: cheap, steady at any frame rate, and never tangled.
- **D40 The new look steps down on slow machines** (2026-12-25): on a computer without a graphics chip the sculpted table
  took over twice as long to draw as the old one, and dice took too long to settle. The automatic steps now also drop
  reflections, carved relief and fabric grain, skip a step when frames take over 80 ms, act sooner when they crawl, and
  count frames of up to half a second (those over a quarter used to be ignored, so the slowest machines never
  got help).
