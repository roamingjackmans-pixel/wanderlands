// Wander Lands: the shared shapes every part of the game agrees on. Rules (src/core), content (src/data), the 3D table
// (src/scene), menus (src/ui) and online play (src/net) all build against this file. Game state is plain JSON: no
// Maps, Sets or classes, so it saves, resumes and crosses the online relay whole.

// ---------------------------------------------------------------------------------------------------------------
// Basics

/** The seven sigils (a wanderer's stats): Might, Agility, Grit, Insight, Charm, Knack (luck), Spark (magic). */
export type Sigil = 'M' | 'A' | 'G' | 'I' | 'C' | 'K' | 'S';
export const SIGILS: Sigil[] = ['M', 'A', 'G', 'I', 'C', 'K', 'S'];

/** Axial hex coordinates of a tile. Neighbours and distance live in src/core/hex.ts. */
export interface Hex { q: number; r: number }

/**
 * A space on a tile (each tile has 3–6; see src/core/spaces.ts). Wanderers and enemies stand on spaces.
 * `s: -1` (HIDDEN_TILE in engine.ts) means the whole tile: only an enemy crossing a facedown tile stands there (enemies
 * cross a facedown tile as one step). When the tile is flipped, such enemies move onto its centre-most space.
 */
export interface Pos { q: number; r: number; s: number }

/** Where a rune die can strike. Enemies are weak in some zones; a die face hitting a weak zone is a hit. */
/** Body parts a rune die can strike (each face shows a little body with the parts it hits filled in). */
export type Zone = 'head' | 'body' | 'arms' | 'legs';

/**
 * One face of a rune die: the body parts it strikes and its stars (0, 1 or 2). Stars are successes in a skill test;
 * in a fight they are damage both ways (src/core/dice.ts).
 */
export interface DieFace { zones: Zone[]; stars: number }

export type FactionSide = 0 | 1;

export type Terrain = 'plains' | 'forest' | 'ruins' | 'blighted' | 'mountain' | 'marsh' | 'crater';

/** Things a space offers. town: town encounters + shop. wild/crypt: those encounter decks. */
export type SpaceIcon = 'town' | 'wild' | 'crypt';

export type ItemSlot = 'weapon' | 'apparel' | 'familiar' | 'potion' | 'trinket';

export type GameMode = 'solo' | 'rivals' | 'team';

// ---------------------------------------------------------------------------------------------------------------
// Effects: the one small language every encounter, quest, power event and item speaks. The engine applies them in
// order to the acting player unless an effect says otherwise.

export type Effect =
  | { k: 'glimmer'; n: number } // money (can be negative; never goes below 0)
  | { k: 'xp'; n: number }
  | { k: 'heal'; n: number }
  | { k: 'damage'; n: number }
  | { k: 'wild'; n: number } // gain wildmagic
  | { k: 'cleanse'; n: number } // lose wildmagic
  | { k: 'item'; id: string } // gain a specific item
  | { k: 'itemDraw'; slot?: ItemSlot } // gain the top item of the item deck (optionally of a slot)
  | { k: 'loseItem' } // discard one unequipped item (the engine picks the cheapest)
  | { k: 'agenda'; n: number } // draw agenda cards
  | { k: 'power'; side: FactionSide; n: number } // move a faction along the power track
  | { k: 'sigil' } // gain a random sigil you lack (or a perk if you hold all)
  | { k: 'perk' } // gain a random perk
  | { k: 'trait'; id: string }
  | { k: 'startQuest'; id: string }
  | { k: 'questStep'; id: string; step: number } // set a quest's current step (objectives shown are steps[step])
  | { k: 'questDone'; id: string }
  | { k: 'questFail'; id: string }
  | { k: 'card'; id: string } // immediately resolve this library encounter card
  | { k: 'spawn'; enemy: string; where: 'here' | 'tag'; tag?: string }
  | { k: 'reveal'; tag: string } // flip face up every facedown tile with this tag
  | { k: 'teleport'; tag: string } // move the acting wanderer to the nearest tile with this tag
  | { k: 'flag'; id: string } // set a story flag on the game (shared by everyone)
  | { k: 'unflag'; id: string }
  | { k: 'shop' } // open the shop here (town encounters)
  | { k: 'movement'; n: number } // gain this much movement now (spent like a move action's, this turn only)
  | { k: 'stride'; n: number } // this turn each move action gives n movement
  | { k: 'endTurn' }
  | { k: 'everyone'; effects: Effect[] }; // apply to every wanderer (e.g. a power event)

/** A requirement on an encounter option. All present fields must hold. */
export interface Requirement {
  sigil?: Sigil; // you hold this sigil
  item?: string; // you carry this item id
  flag?: string; // the game has this story flag
  notFlag?: string;
  glimmer?: number; // you have at least this much (it is NOT spent unless the effects spend it)
  trait?: string;
  aligned?: FactionSide; // you have revealed an agenda aligned to this faction
}

export interface SkillTest { sigils: Sigil[]; diff: number }

export interface EncounterOption {
  label: string; // what the button says, e.g. "Bargain with the toad-priest"
  /** A line of story under the choice: how you go about it, never what comes of it. */
  flavor?: string;
  req?: Requirement; // option hidden/disabled unless met
  forced?: boolean; // must be chosen if its requirement is met
  test?: SkillTest; // roll; success → effects, failure → fail
  effects: Effect[];
  text?: string; // what happens (shown after resolving)
  fail?: Effect[];
  failText?: string;
}

export type EncounterDeck = 'wild' | 'town' | 'crypt' | 'shop' | 'library'; // shop: drawn by the shop action

export interface EncounterCard {
  id: string;
  deck: EncounterDeck; // library cards are only reached by id (quests, effects)
  title: string;
  text: string; // the story, second person, 1–4 sentences
  options: EncounterOption[]; // 2–4 options; at least one always available
  keep?: boolean; // stays in the deck after use (default: removed once resolved)
}

// ---------------------------------------------------------------------------------------------------------------
// Quests

export interface QuestObjective {
  text: string; // "Bring the moon-lily to the Hermit of Saltglass"
  /** Quest action at a tile with this tag opens a library card. */
  at?: string;
  card?: string;
  /** Or: done automatically when this happens. */
  onKill?: string; // enemy kind id
  onFlag?: string; // a story flag becomes set
  effects?: Effect[]; // applied when an automatic (onKill/onFlag) objective completes
}

export interface QuestDef {
  id: string;
  title: string;
  text: string;
  main?: boolean; // the campaign's main story line
  steps: QuestObjective[][]; // steps[i] = alternative objectives for step i; any one completes the step
}

// ---------------------------------------------------------------------------------------------------------------
// Items, enemies, agendas, perks, traits, wanderers

export interface ItemDef {
  id: string;
  name: string;
  slot: ItemSlot;
  cost: number; // glimmer
  text: string;
  /** weapon: sigils that grant rerolls in fights; ranged also reaches enemies on a touching space. */
  sigils?: Sigil[];
  ranged?: boolean;
  /** weapon: extra zones every die counts as (makes hits easier). */
  bonusZones?: Zone[];
  /** apparel: cancels this many wounds per fight. */
  armor?: number;
  /** apparel/trinket: cancels wildmagic gained (per instance). */
  ward?: number;
  /** trinket: while you carry it, each move action gives this many movement (instead of MOVE_SPACES). */
  stride?: number;
  /** potion: used from inventory (free, on your turn), then discarded. */
  use?: Effect[];
  /** familiar: grants one reroll in tests using these sigils. */
  helps?: Sigil[];
  tags?: string[]; // e.g. 'faction0', 'starter', 'rare'
}

/**
 * blitz: fights you the moment it moves onto your space, or you onto its space. ranged: attacks from a neighbouring
 * space when activated. Neither: it only attacks when activated while already on your space.
 */
export type EnemyAbility = 'blitz' | 'armored' | 'wild' | 'ranged' | 'loot' | 'flee' | 'swift';

export interface EnemyDef {
  id: string;
  name: string;
  /** Fixed level, or 'X': level = 1 + floor(power of `side` / 3). */
  level: number | 'X';
  side?: FactionSide; // belongs to a faction (aligned wanderers are ignored by it)
  /** Which omen class it answers to (beast, raider, horror, faction0, faction1); default: its own id. Lets bosses act. */
  omenClass?: string;
  weak: Zone[]; // zones where dice faces count as hits
  abilities: EnemyAbility[];
  text: string;
  look: { body: 'beast' | 'humanoid' | 'blob' | 'flyer' | 'golem' | 'undead'; color: number };
}

export type AgendaRule =
  | { k: 'flat' } // worth `points`
  | { k: 'faction'; side: FactionSide } // `points` + how far that faction leads its rival on the power track (0 if behind)
  | { k: 'mapRevealed'; pct: number } // `points` if at least pct% of tiles are face up
  | { k: 'allSigils' } // `points` if you hold all seven sigils
  | { k: 'sigils'; n: number } // `points` if you hold at least n sigils
  | { k: 'glimmer'; n: number } // `points` if you hold at least n glimmer
  | { k: 'quests'; n: number } // `points` if you completed at least n quests
  | { k: 'kills'; n: number } // `points` if you defeated at least n enemies
  | { k: 'items'; n: number }; // `points` if you carry at least n items (equipped included)

export interface AgendaDef {
  id: string;
  title: string;
  text: string;
  points: number;
  rule: AgendaRule;
  /** End-of-round omen: enemy kinds that activate when this card is drawn as the omen. */
  omen: string[];
  minPlayers?: number; // removed from the deck with fewer players
}

export interface PerkDef { id: string; name: string; sigil: Sigil; text: string; effect: Effect[] | 'reroll' | 'ignoreWound' }

/** A trait's always-on rule (one each). */
export type TraitRule =
  | { k: 'potionHeal'; n: number } // potions you drink also heal n
  | { k: 'armor'; n: number } // +n armor in fights and enemy attacks
  | { k: 'exploreGlimmer'; n: number } // +n glimmer each time you reveal a tile
  | { k: 'deckReroll'; deck: 'wild' | 'town' | 'crypt' } // +1 reroll in skill tests on that deck's encounters
  | { k: 'ward'; n: number } // take n less Wildmagic each time
  | { k: 'maxHp'; n: number } // +n maximum health
  | { k: 'ignoredBy'; enemy: string } // that enemy kind never attacks, blocks or targets you
  | { k: 'shopDiscount'; n: number } // market prices n lower (never below 1)
  | { k: 'sellFull' } // sell items for their full price
  | { k: 'questReroll' } // +1 reroll in skill tests during quests
  | { k: 'fightReroll'; n: number }; // +n rerolls in every fight

export interface TraitDef { id: string; name: string; text: string; rule?: TraitRule }

/** A wanderer: the piece you move on the board. Chosen per game (one of 8). */
export interface WandererDef {
  id: string;
  name: string;
  species: string;
  text: string;
  sigil: Sigil; // starting sigil token
  trait: string; // trait id
  gear: string[]; // starting item ids (equipped where possible)
  look: { color: number; hat: string; body: string };
}

// ---------------------------------------------------------------------------------------------------------------
// Campaigns (3 to choose from)

export interface FactionDef {
  name: string;
  short: string;
  text: string;
  color: number;
}

export interface TileDef {
  id: string;
  name: string;
  terrain: Terrain;
  icons: SpaceIcon[];
  /** Tags quests and effects look for: e.g. 'start', 'saltglass', 'crater', 'tower'. */
  tags: string[];
  /** Enemy kinds spawned (dormant) on this tile's last spaces when it is revealed. */
  spawns?: string[];
  /** Spaces on this tile, 3–6 (default: picked from the id). Icons sit on the first spaces, in order. */
  spaces?: number;
  text?: string;
}

export interface PowerEvent { side: FactionSide; at: number; title: string; text: string; effects: Effect[] }

export interface CampaignDef {
  id: string;
  title: string;
  blurb: string;
  factions: [FactionDef, FactionDef];
  /** Board layout: each entry places a tile at a hex; faceUp tiles start revealed (the start tile always does). */
  layout: { hex: Hex; tile: string; faceUp?: boolean }[];
  tiles: TileDef[];
  enemies: EnemyDef[];
  items: ItemDef[]; // campaign-only items (added to the shared item deck)
  encounters: EncounterCard[];
  quests: QuestDef[];
  startQuests: string[];
  powerEvents: PowerEvent[];
  trackLength: number; // a faction reaching this ends the game
  intro: string; // read aloud at the start
  endings: { side: FactionSide | 'none'; text: string }[];
}

// ---------------------------------------------------------------------------------------------------------------
// Avatar: the person sitting at the table. Persistent across games; saved on the device and synced to the account.

export interface AvatarLook {
  name: string;
  species: 'human' | 'elf' | 'orc' | 'goblin' | 'lizardfolk' | 'mushroom';
  skin: number;
  eyes: number;
  hat: 'none' | 'wizard' | 'hood' | 'horned' | 'crown' | 'plague' | 'mask' | 'flowers';
  outfit: 'robe' | 'leather' | 'plate' | 'rags' | 'cloak';
  outfitColor: number;
  trimColor: number;
  pet: 'none' | 'toad' | 'raven' | 'slime' | 'cat' | 'wisp';
  tokenColor: number; // tint of your wanderer piece's base ring
  diceColor: number; // your rune dice (the faces are painted on this colour)
  /** Your own face: a small JPEG data URL wrapped onto your avatar's face (src/ui/facePhoto.ts), or absent. */
  face?: string;
}

export type Emote = 'smack' | 'wave' | 'thumbs' | 'facepalm' | 'cheer' | 'shrug' | 'point' | 'laugh';

// ---------------------------------------------------------------------------------------------------------------
// Game state (plain JSON)

export interface TileState { hex: Hex; tile: string; faceUp: boolean }

export interface EnemyState {
  uid: number;
  kind: string;
  hex: Pos; // the space it stands on
  active: boolean; // dormant enemies lie on their side and don't move or fight until an omen activates their kind
  /** The lair it came from ("q,r,i": tile hex and its spawn index), '' for one an event sent; missing in old saves.
   *  An omen refills a lair only while no living enemy holds it. */
  lair?: string;
}

export interface QuestState { id: string; step: number; done: boolean; failed: boolean; owner: number | null }

export interface PlayerState {
  seat: number; // 0..3 around the table
  name: string;
  wanderer: string;
  hex: Pos; // the space the wanderer stands on
  maxHp: number;
  damage: number; // hit points lost
  wild: number; // wildmagic absorbed; defeated when damage + wild >= maxHp
  xp: number;
  sigils: Sigil[];
  perks: string[];
  traits: string[];
  equipped: { weapon: string | null; apparel: string | null; familiar: string | null };
  inventory: string[]; // max 3 unequipped items
  glimmer: number;
  agendas: string[]; // secret hand, max 4
  revealed: string | null; // a faction agenda shown for loyalty
  kills: number;
  questsDone: number;
  bot: boolean; // only used by the simulator
  defeats: number;
  /** Well Rested (from camping): one extra reroll on any roll, spent when used; camping again restores it. */
  rested: boolean;
  /** Agenda cards won but not yet drawn: the player draws each by clicking the agenda pile. */
  agendasOwed: number;
}

export interface TradeState {
  from: number;
  to: number;
  open: boolean; // the asked player agreed
  offer: [string | null, string | null]; // [from's item, to's item]
  ok: [boolean, boolean]; // [from accepted, to accepted]
}

/** What the table is waiting on. Only the `player` named may answer (any seat for 'none'). */
export type Pending =
  | { kind: 'none' }
  | { kind: 'encounter'; player: number; card: string; questId?: string; level?: number } // level 1–4 (missing: 1)
  | { kind: 'result'; player: number; title: string; text: string; effects?: Effect[] } // a story result and what it gave or cost
  | { kind: 'drawAgenda'; player: number } // an agenda card was won: click the agenda pile to draw it
  | {
      kind: 'roll';
      player: number;
      purpose: 'test' | 'fight';
      dice: number[]; // face indices into balance DIE_FACES
      rerolls: number;
      /** test: the option being tested. fight: the enemy uid. */
      card?: string;
      option?: number;
      questId?: string;
      /** test only: the encounter's level (missing: 1) */
      level?: number;
      enemy?: number;
      need: number; // successes (test) or hits (fight) needed
      /** fight only: the enemy attacked first, so the fight is free (no action). 'round': end of round; 'move': a blitz enemy as you arrived */
      ambush?: 'round' | 'move';
    }
  | { kind: 'shop'; player: number; interactions: number }
  | { kind: 'levelUp'; player: number; choices: Sigil[] }
  | { kind: 'perkPick'; player: number; choices: string[] } // a sigil you already hold: pick one of these perks (still in the deck)
  | { kind: 'discard'; player: number; what: 'agenda' | 'item' }
  | { kind: 'gameOver'; winners: number[]; reason: string };

export interface LogEntry { t: number; seat: number; text: string }

/** An enemy attack waiting to be fought (GameState.pendingAttacks). */
export interface PendingAttack {
  uid: number;
  seat: number;
  /** a ranged enemy shooting from a touching space */
  ranged: boolean;
  /** where the wanderer stood when attacked: if they are no longer there (e.g. sent back to the start), it is dropped */
  at: Pos;
  /** 'round': an end-of-round omen activation; 'move': a blitz enemy as the wanderer arrived on its space */
  when: 'round' | 'move';
}

export interface GameState {
  version: number;
  seed: number;
  rngState: number; // seeded RNG position (src/core/rng.ts)
  campaign: string;
  mode: GameMode;
  round: number;
  turn: number; // seat index whose turn it is
  /** The seat that starts each round. Passes left (to the next seat) at the end of a round in which the agenda deck
   *  ran out and was reshuffled (`rotateFirst`). */
  first: number;
  rotateFirst: boolean;
  actionsLeft: number; // 2 at the start of each turn
  /** Movement still to spend from the move action you started (or a potion) this turn; lost when the turn ends. */
  moveLeft: number;
  /** This turn each move action gives this many movement (a potion), 0 = the usual. */
  turnStride: number;
  usedEncounterThisTurn: boolean;
  campsThisTurn: number;
  players: PlayerState[];
  tiles: TileState[];
  enemies: EnemyState[];
  nextUid: number;
  power: [number, number];
  firedPowerEvents: string[]; // "side:at"
  quests: QuestState[];
  flags: string[];
  decks: { wild: string[]; town: string[]; crypt: string[]; shop: string[]; items: string[]; agendas: string[]; perks: string[]; sigils: Sigil[] };
  discards: { agendas: string[]; items: string[] };
  shopRow: string[]; // 4 item ids
  pending: Pending;
  /** An item trade between two wanderers on one space (no enemies there): `from` asked, `to` answers; once open each
   *  offers one item (or none) and both accept. Free: no action, any number of times. */
  trade: TradeState | null;
  /**
   * Enemy attacks waiting to be resolved, oldest first. Every attack is a real fight: each becomes a free fight roll
   * for that wanderer, one at a time, once nothing else is pending. Plain JSON.
   */
  pendingAttacks: PendingAttack[];
  log: LogEntry[];
  /** Short-lived events for the table to animate (dice, tile flips, damage numbers). Cleared at the start of each action. */
  events: GameEvent[];
}

export type GameEvent =
  | { e: 'move'; seat: number; path: Pos[] }
  | { e: 'flip'; hex: Hex }
  | { e: 'dice'; seat: number; dice: number[]; rerolled?: number[] }
  | { e: 'damage'; seat: number; n: number; wild?: boolean }
  | { e: 'heal'; seat: number; n: number }
  | { e: 'enemyMove'; uid: number; from: Pos; to: Pos }
  | { e: 'enemyAttack'; uid: number; seat: number; ranged: boolean } // an enemy strikes a wanderer (its dice follow as a 'dice' event or damage)
  | { e: 'enemySpawn'; uid: number }
  | { e: 'enemyDie'; uid: number }
  /** A fight resolved: `dealt` of the enemy's `need` HP lost (its bar refills if it lives); `struck`: it hurt you back. */
  | { e: 'fightHit'; uid: number; seat: number; dealt: number; need: number; struck: boolean; killed: boolean }
  | { e: 'defeated'; seat: number }
  | { e: 'agendaDrawn'; seat: number }
  | { e: 'power'; side: FactionSide; to: number }
  | { e: 'levelUp'; seat: number }
  | { e: 'item'; seat: number; id: string }
  | { e: 'quest'; id: string; done: boolean }
  /** End of round: the omen names enemy kinds; every one of them on the board activates (none on the board: still shown). */
  | { e: 'omen'; agenda: string; kinds: string[]; activates: string[]; acted: number[] }
  | { e: 'story'; title: string; text: string };

/** What a player (or a guest over the network) asks the rules to do. Only the host's engine applies these. */
export type Action =
  | { a: 'move'; to: Pos } // spends movement left this turn, else starts a move action (path checked by the engine)
  | { a: 'explore'; hex: Hex } // flip an adjacent facedown tile
  | { a: 'encounter'; deck: 'wild' | 'town' | 'crypt' }
  | { a: 'shop' } // open the market on a shop space (one encounter or shop visit per turn)
  | { a: 'quest'; questId: string } // quest action at your tile
  | { a: 'fight'; enemy: number }
  | { a: 'camp' } // recover, trade-ready
  | { a: 'choose'; option: number } // answer an encounter
  | { a: 'drawAgenda' } // draw an owed agenda card from the pile
  | { a: 'reroll'; dice: number[] } // reroll these dice indices (spends rerolls)
  | { a: 'acceptRoll' }
  | { a: 'continue' } // dismiss a result
  | { a: 'buy'; item: string }
  | { a: 'sell'; item: string }
  | { a: 'leaveShop' }
  | { a: 'equip'; item: string }
  | { a: 'usePotion'; item: string }
  | { a: 'usePerk'; perk: string }
  | { a: 'pickSigil'; sigil: Sigil }
  | { a: 'pickPerk'; perk: string }
  | { a: 'discard'; id: string }
  | { a: 'revealAgenda'; id: string }
  | { a: 'give'; to: number; item?: string; glimmer?: number } // give to a wanderer on the same tile (while camping)
  | { a: 'tradeAsk'; to: number } // ask a wanderer on your space to trade items
  | { a: 'tradeAnswer'; yes: boolean } // the asked player agrees or declines
  | { a: 'tradeOffer'; item: string | null } // put one of your items up (or take your offer back)
  | { a: 'tradeAccept' } // agree to the trade as it stands; it happens when both have
  | { a: 'tradeCancel' } // either side calls it off
  | { a: 'endTurn' }
  | { a: 'declareVictory' }; // at or past the goal, on your turn: end the game now (or keep playing)

export interface SetupOptions {
  seed: number;
  campaign: string;
  mode: GameMode;
  players: { name: string; wanderer: string; bot?: boolean }[]; // 1–4, in seat order
}
