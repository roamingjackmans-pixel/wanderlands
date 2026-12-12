// Wander Lands agenda cards (secret scoring goals, shared by every campaign). Also the omen deck: when drawn at the end
// of a round, the card's `omen` enemy kinds activate. Omens use ONLY the 5 generic enemy kinds every campaign defines:
// 'beast', 'raider', 'horror', 'faction0', 'faction1'. Faction agendas are worded by role, since names change per
// campaign: side 0 = the Old Power (the established faction), side 1 = the Rising Power (the challenger).
import type { AgendaDef, AgendaRule } from '../core/types';

const a = (id: string, title: string, text: string, points: number, rule: AgendaRule, omen: string[], minPlayers?: number): AgendaDef =>
  minPlayers ? { id, title, text, points, rule, omen, minPlayers } : { id, title, text, points, rule, omen };

export const AGENDAS: AgendaDef[] = [
  // ---- Faction loyalty: points + how far that faction leads ------------------------------------------------
  a('ag-old-1', 'Back the Old Power', 'The established order kept the lamps lit after the Sundering. Keep it that way. Scores 1 + its lead on the track.', 1, { k: 'faction', side: 0 }, ['faction0']),
  a('ag-old-2', 'Sworn to the Old Seal', 'You signed something in wax and blood. The Old Power remembers. Scores 2 + its lead on the track.', 2, { k: 'faction', side: 0 }, ['faction0', 'raider']),
  a('ag-old-3', 'Quiet Shareholder', 'You own a little piece of the Old Power. Help it grow. Scores 1 + its lead on the track.', 1, { k: 'faction', side: 0 }, ['faction0', 'beast']),
  a('ag-old-4', 'Keeper of the Old Ways', 'Better the tyrant you know. Scores 2 + the Old Power\'s lead on the track.', 2, { k: 'faction', side: 0 }, ['faction1'], 3),
  a('ag-new-1', 'Back the Rising Power', 'The old guard had its chance and broke the world. Time for new hands. Scores 1 + its lead on the track.', 1, { k: 'faction', side: 1 }, ['faction1']),
  a('ag-new-2', 'Sworn to the Uprising', 'You took the oath at a bonfire, in front of witnesses. Scores 2 + the Rising Power\'s lead on the track.', 2, { k: 'faction', side: 1 }, ['faction1', 'raider']),
  a('ag-new-3', 'Secret Sympathiser', 'You pass notes, hide fugitives, leave doors unlocked. Scores 1 + the Rising Power\'s lead on the track.', 1, { k: 'faction', side: 1 }, ['faction1', 'horror']),
  a('ag-new-4', 'Burn the Old Ledgers', 'Every debt the old order holds goes up in smoke. Scores 2 + the Rising Power\'s lead on the track.', 2, { k: 'faction', side: 1 }, ['faction0'], 3),

  // ---- Map ----------------------------------------------------------------------------------------------
  a('ag-map-80', 'Cartographer\'s Commission', 'Someone is paying good glimmer for a fresh map. 2 points if at least 80% of the tiles are face up.', 2, { k: 'mapRevealed', pct: 80 }, ['beast']),
  a('ag-map-80b', 'Charting the Scar', 'Map the wound the Sundering left. 2 points if at least 80% of the tiles are face up.', 2, { k: 'mapRevealed', pct: 80 }, ['horror']),
  a('ag-map-100', 'Every Last Hex', 'No stone unturned, no hex unflipped. 3 points if every tile is face up.', 3, { k: 'mapRevealed', pct: 100 }, ['beast', 'horror']),

  // ---- Sigils -------------------------------------------------------------------------------------------
  a('ag-all-sigils', 'Seven-Sealed', 'Master every sigil, as the old archmagi did. 3 points if you hold all seven.', 3, { k: 'allSigils' }, ['horror', 'faction0']),
  a('ag-sigils-5', 'Well-Rounded', 'A little of everything. 2 points if you hold at least 5 sigils.', 2, { k: 'sigils', n: 5 }, ['raider']),
  a('ag-sigils-5b', 'Apprentice No Longer', 'Your old master said you would never amount to much. 2 points if you hold at least 5 sigils.', 2, { k: 'sigils', n: 5 }, ['faction1']),

  // ---- Glimmer ------------------------------------------------------------------------------------------
  a('ag-glimmer-10', 'Nest Egg', 'Something put aside for the next apocalypse. 1 point if you hold at least 10 glimmer.', 1, { k: 'glimmer', n: 10 }, ['raider']),
  a('ag-glimmer-15', 'Rich in the Ruins', 'Money still talks, even here. 2 points if you hold at least 15 glimmer.', 2, { k: 'glimmer', n: 15 }, ['raider', 'faction0']),
  a('ag-glimmer-20', 'Glimmer Baron', 'Buy a town. Buy two. 3 points if you hold at least 20 glimmer.', 3, { k: 'glimmer', n: 20 }, ['raider', 'faction1']),

  // ---- Quests -------------------------------------------------------------------------------------------
  a('ag-quests-2', 'Do-Gooder', 'Help people. It is weird, but it pays. 1 point if you completed at least 2 quests.', 1, { k: 'quests', n: 2 }, ['beast']),
  a('ag-quests-3', 'Legend of the Wastes', 'They will sing about you, badly. 2 points if you completed at least 3 quests.', 2, { k: 'quests', n: 3 }, ['horror']),
  a('ag-quests-4', 'Saga in Progress', 'Your exploits need a second volume. 3 points if you completed at least 4 quests.', 3, { k: 'quests', n: 4 }, ['faction0', 'faction1'], 3),

  // ---- Kills --------------------------------------------------------------------------------------------
  a('ag-kills-3', 'Monster Hunter', 'The wastes are lousy with horrors. Thin them. 1 point if you defeated at least 3 enemies.', 1, { k: 'kills', n: 3 }, ['beast']),
  a('ag-kills-5', 'Trophy Wall', 'Antlers, fangs, a whole wing. 2 points if you defeated at least 5 enemies.', 2, { k: 'kills', n: 5 }, ['beast', 'raider']),
  a('ag-kills-7', 'Butcher of the Blight', 'Even the horrors tell stories about you. 3 points if you defeated at least 7 enemies.', 3, { k: 'kills', n: 7 }, ['horror', 'beast'], 4),

  // ---- Items --------------------------------------------------------------------------------------------
  a('ag-items-4', 'Pack Rat', 'You never know when you will need a spare kettle. 1 point if you carry at least 4 items.', 1, { k: 'items', n: 4 }, ['raider']),
  a('ag-items-5', 'Walking Armoury', 'Clank, clank, clank. 2 points if you carry at least 5 items.', 2, { k: 'items', n: 5 }, ['faction0']),
  a('ag-items-6', 'Curator of the Collapse', 'One day these will be in a museum. Yours. 3 points if you carry at least 6 items.', 3, { k: 'items', n: 6 }, ['faction1', 'horror'], 3),

  // ---- Flat: simple secret goals, scored outright ---------------------------------------------------------
  a('ag-flat-debt', 'Debt Repaid', 'You owed a hag a favour. Consider it done. Worth 1 point.', 1, { k: 'flat' }, ['horror']),
  a('ag-flat-letter', 'The Undelivered Letter', 'You finally found the address. Nobody lives there, but you left it anyway. Worth 1 point.', 1, { k: 'flat' }, ['beast']),
  a('ag-flat-grave', 'A Proper Burial', 'Your old mentor deserved better than a ditch. Now they have better. Worth 1 point.', 1, { k: 'flat' }, ['horror', 'raider']),
  a('ag-flat-recipe', 'Grandmother\'s Recipe', 'You recovered the family stew recipe from a ruin. It was worth it. Worth 1 point.', 1, { k: 'flat' }, ['faction0']),
  a('ag-flat-rumour', 'Started a Rumour', 'Everyone believes the duke is three goblins in a coat. Your work here is done. Worth 1 point.', 1, { k: 'flat' }, ['faction1']),
  a('ag-flat-star', 'Caught a Falling Star', 'A shard of the broken sky, warm in your pocket. Worth 2 points.', 2, { k: 'flat' }, ['horror', 'beast']),
  a('ag-flat-map', 'The Lost Ledger', 'You know where the old treasury\'s ledger is buried. Knowledge is points. Worth 2 points.', 2, { k: 'flat' }, ['raider', 'faction1']),
  a('ag-flat-heir', 'Hidden Heir', 'You might be royalty. Might. Worth 2 points.', 2, { k: 'flat' }, ['faction0', 'faction1'], 3),
  a('ag-flat-prophecy', 'Fulfilled Prophecy', 'A seer said you would do something great. You did something. Close enough. Worth 2 points.', 2, { k: 'flat' }, ['horror'], 4),
  a('ag-flat-wanderer', 'Born to Wander', 'Not all who wander are lost. Some are just bad at maps. Worth 1 point.', 1, { k: 'flat' }, ['beast', 'raider']),
];
