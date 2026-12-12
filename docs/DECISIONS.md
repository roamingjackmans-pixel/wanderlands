# Decisions

- **D1 Mechanics, not content.** The owner asked for play like a well-known post-apocalyptic hex-tile board game.
  Wander Lands copies the shape of play (2 actions a turn, flip hex tiles, encounter decks, secret agenda scoring,
  a two-faction power track, a health track that fills from the other end) and nothing else: every name, card,
  monster, story and piece of art is original, in a post-apocalyptic fantasy world (the Sundering).
- **D2 Stats are the seven sigils**: Might, Agility, Grit, Insight, Charm, Knack, Spark. Radiation is **Wildmagic**
  (owner's pick). Money is **glimmer**.
- **D3 Rune dice.** Three d6 with zones (crown, heart, hands, feet), hit stars and wound fangs. Tests count hits;
  fights count faces landing on the enemy's weak zones. Matching sigils grant rerolls. The rules roll the dice with
  the seeded RNG; the table animates the throw to land on those faces.
- **D4 Modes.** Solo (empty chairs, goal 11). Online the host picks Rivals (first to their own goal) or Team (pooled
  points toward 8 + 4 per player). Up to 4 seats.
- **D5 Two characters per player.** The person at the table (avatar: species, skin, hat, outfit, pet, token tint)
  is persistent and synced to the account. The wanderer piece (1 of 8, with trait, gear and starting sigil) is
  picked per game.
- **D6 Online is host-authoritative** over the Shoallhell Socket.IO relay: guests send intents, the host's engine
  applies them and broadcasts the whole state. Voice chat is a WebRTC mesh signalled through the same room (STUN
  only; a TURN server would help players on strict networks).
- **D7 Desktop only**, look A (candlelit tavern). Hold right mouse to look; wheel or Z zooms onto the board.
- **D8 Not in the FlashGames rotation** (a 90-minute board game doesn't fit 5- or 15-minute runs).
- **D9 Ports** 5194 (Vite) / 4194 (preview); e2e uses 5195.
