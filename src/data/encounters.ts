// Wander Lands shared encounter cards: usable in every campaign (12 wild, 10 town, 8 crypt). Campaign files add their
// own library (quest) cards and a few extra wild/town cards. Rules for every card: 2–4 options, at least one option
// with no `req`, tests use sigils with diff 1–3. Spawns use only generic enemy kinds ('beast', 'raider', 'horror').
// Town cards with a "Browse the stalls" option ({k:'shop'}) are keep:true so the shop is always reachable.
import type { EncounterCard } from '../core/types';

export const SHARED_ENCOUNTERS: EncounterCard[] = [
  // ===================================================================================================== WILD
  {
    id: 'w-singing-stones', deck: 'wild', title: 'The Singing Stones',
    text: 'A ring of standing stones hums a tune you almost recognise. The grass inside is blue and very still.',
    options: [
      { label: 'Hum along', flavor: 'You step into the ring, clear your throat and find the tune by ear.', test: { sigils: ['S', 'C'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'cleanse', n: 2 }], text: 'You hit the harmony. The stones drink the wildmagic out of you.', fail: [{ k: 'wild', n: 2 }], failText: 'You hit a sour note. The stones hit back.' },
      { label: 'Chip off a souvenir', flavor: 'You pick the loudest stone and set your chisel to its humming flank.', test: { sigils: ['M', 'K'], diff: 1 }, effects: [{ k: 'glimmer', n: 3 }], text: 'A humming chip of stone. Collectors pay well for these.', fail: [{ k: 'damage', n: 2 }], failText: 'The stone screams. So do your ears.' },
      { label: 'Walk on, briskly', flavor: 'You keep your eyes on the horizon and your feet moving, a little faster than usual.', effects: [], text: 'Some songs are better left unfinished.' },
    ],
  },
  {
    id: 'w-glassfall', deck: 'wild', title: 'Glassfall',
    text: 'It starts to rain glass. Small, tinkling, and getting bigger.',
    options: [
      { label: 'Run for the rocks', flavor: 'You sprint for the overhang with your pack held over your head like a roof.', test: { sigils: ['A'], diff: 2 }, effects: [{ k: 'xp', n: 1 }], text: 'You dive under an overhang as the big pieces land.', fail: [{ k: 'damage', n: 3 }], failText: 'You were not quite fast enough.' },
      { label: 'Hunker down and endure it', flavor: 'You curl up small, tuck your chin in and let the sky do its worst.', test: { sigils: ['G'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }], text: 'When it stops, the ground glitters. Some of the shards are worth something.', fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }], failText: 'The glass finds every gap in your guard, and some of it fizzes.' },
      { label: 'Hold up your cloak and pray', flavor: 'You lift your cloak overhead and mutter to whichever gods are listening.', effects: [{ k: 'damage', n: 1 }], text: 'A few cuts. Could have been a lot worse.' },
    ],
  },
  {
    id: 'w-two-headed-goat', deck: 'wild', title: 'A Goat of Two Minds',
    text: 'A two-headed goat blocks the path. One head looks friendly. The other is eating a boot with someone still in it. No, wait, it is just a boot.',
    options: [
      { label: 'Befriend the friendly head', flavor: 'You crouch low and offer an open palm to the head with the kinder eyes.', req: { trait: 'beast-friend' }, effects: [{ k: 'heal', n: 3 }, { k: 'itemDraw', slot: 'familiar' }], text: 'Both heads decide you are lovely. One coughs up a gift.' },
      { label: 'Wrestle it out of the way', flavor: 'You plant your feet, grab both sets of horns and push.', test: { sigils: ['M'], diff: 2 }, effects: [{ k: 'xp', n: 2 }], text: 'Goats respect strength. Both of these do.', fail: [{ k: 'damage', n: 2 }], failText: 'Two heads, two headbutts.' },
      { label: 'Tempt it with a snack', flavor: 'You rummage for something tasty and wave it under both noses at once.', test: { sigils: ['C', 'K'], diff: 1 }, effects: [{ k: 'glimmer', n: 1 }, { k: 'xp', n: 1 }], text: 'It trots off happy, leaving behind a coin it was saving.', fail: [{ k: 'loseItem' }], failText: 'It eats the snack, then your spare kit.' },
      { label: 'Go the long way round', flavor: 'You sigh, check the sun and turn off down a much longer track.', effects: [{ k: 'endTurn' }], text: 'The long way is very long.' },
    ],
  },
  {
    id: 'w-wildmagic-geyser', deck: 'wild', title: 'Wildmagic Geyser',
    text: 'The ground hiccups and a column of violet light shoots skyward. Little floating rocks orbit it, chiming.',
    options: [
      { label: 'Bathe in it (for science)', flavor: 'You wade into the violet glare with your notebook held high and dry.', test: { sigils: ['S', 'G'], diff: 2 }, effects: [{ k: 'sigil' }, { k: 'wild', n: 2 }], text: 'It hurts in a very educational way. You learn something fundamental.', fail: [{ k: 'wild', n: 4 }], failText: 'You learn that you glow now.' },
      { label: 'Bottle some of the light', flavor: 'You uncork an empty flask and creep toward the light, very slowly.', req: { sigil: 'I' }, test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'item', id: 'liquid-memory' }], text: 'Captured, corked and only slightly singed.', fail: [{ k: 'wild', n: 2 }], failText: 'The light refuses the bottle and goes into you instead.' },
      { label: 'Admire it from a safe distance', flavor: 'You find a comfortable rock well back from the glow and settle in to watch.', effects: [{ k: 'xp', n: 1 }], text: 'Pretty. Deadly. Mostly pretty.' },
    ],
  },
  {
    id: 'w-scavenger-ambush', deck: 'wild', title: 'Scavenger Ambush',
    text: 'Masked figures pop out of the rubble with rusty crossbows. "Toll road," says one. It is not a road.',
    options: [
      { label: 'Pay the toll', flavor: 'You count out your coins under the gaze of several rusty crossbows.', req: { glimmer: 3 }, effects: [{ k: 'glimmer', n: -3 }, { k: 'agenda', n: 1 }], text: 'They take your coin and, oddly, slip you a note with a rumour on it.' },
      { label: 'Fight your way through', flavor: 'You draw steel and pick the nearest masked figure to start with.', test: { sigils: ['M', 'A'], diff: 2 }, effects: [{ k: 'glimmer', n: 4 }, { k: 'xp', n: 1 }], text: 'They drop their crossbows and their purses.', fail: [{ k: 'damage', n: 3 }, { k: 'spawn', enemy: 'raider', where: 'here' }], failText: 'They wing you and one of them sticks around to finish the job.' },
      { label: 'Talk them into joining a better racket', flavor: 'You lower your weapon, smile like a salesman and start a pitch.', test: { sigils: ['C'], diff: 3 }, effects: [{ k: 'glimmer', n: 5 }, { k: 'xp', n: 2 }], text: 'By the end they are paying YOU for advice.', fail: [{ k: 'glimmer', n: -2 }, { k: 'damage', n: 1 }], failText: 'They like their own racket fine. They take a cut of your purse and a swing at you.' },
    ],
  },
  {
    id: 'w-lost-caravan', deck: 'wild', title: 'The Lost Caravan',
    text: 'Three wagons, overturned, the oxen long gone. Crates are scattered across the cracked earth. Something has been nibbling them.',
    options: [
      { label: 'Search the crates', flavor: 'You pry the lids off one by one, listening for anything still chewing.', test: { sigils: ['I', 'K'], diff: 1 }, effects: [{ k: 'itemDraw' }], text: 'Under the straw: something still usable.', fail: [{ k: 'spawn', enemy: 'beast', where: 'here' }], failText: 'The nibbler was still home.' },
      { label: 'Look for survivors', flavor: 'You call out softly and check under every wagon, behind every crate.', test: { sigils: ['G', 'I'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'A drover hiding in a barrel. He pays you in thanks and coin.', fail: [{ k: 'damage', n: 1 }], failText: 'Nobody here but a cornered rat, and it bites.' },
      { label: 'Salvage the wheels and go', flavor: 'You knock the pins out of the wheels while keeping one eye on the horizon.', effects: [{ k: 'glimmer', n: 1 }], text: 'Good wheels sell anywhere.' },
    ],
  },
  {
    id: 'w-hermit-oracle', deck: 'wild', title: 'The Hermit in the Bathtub',
    text: 'A hermit sits in a clawfoot bathtub in the middle of nowhere, steaming gently. "Ask me anything," she says, "for a price."',
    options: [
      { label: 'Ask about the future (2 glimmer)', flavor: 'You drop two coins into her soap dish and ask what lies ahead.', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'agenda', n: 1 }, { k: 'xp', n: 1 }], text: '"You will draw a card," she says. You do.' },
      { label: 'Ask about the bathtub', flavor: 'You lean on the rim and ask how a bathtub ends up out here.', test: { sigils: ['C', 'I'], diff: 1 }, effects: [{ k: 'cleanse', n: 3 }], text: 'She lets you soak. The water draws the wildmagic right out.', fail: [{ k: 'wild', n: 1 }], failText: 'She is offended. The water boils briefly.' },
      { label: 'Ask nothing; nod politely', flavor: 'You give a respectful nod to the hermit and keep a careful distance from the bubbles.', effects: [{ k: 'heal', n: 1 }], text: 'She nods back. It is a nice moment.' },
    ],
  },
  {
    id: 'w-crater-lake', deck: 'wild', title: 'Crater Lake',
    text: 'A perfectly round lake fills an old impact crater. The water is mirror-still and the reflection shows a sky without cracks.',
    options: [
      { label: 'Dive for what glints below', flavor: 'You take a deep breath, fix your eyes on the glint and dive in.', test: { sigils: ['A', 'G'], diff: 2 }, effects: [{ k: 'itemDraw', slot: 'trinket' }, { k: 'wild', n: 1 }], text: 'Something old and shiny, and a little of the lake comes with it.', fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 2 }], failText: 'The water is colder and stranger than it looks. You surface empty-handed and shaking.' },
      { label: 'Drink and rest', flavor: 'You kneel at the still water, cup your hands and sit a while.', effects: [{ k: 'heal', n: 3 }, { k: 'wild', n: 1 }], text: 'It tastes like starlight and copper.' },
      { label: 'Fill your flasks to sell', flavor: 'You line up your empty flasks along the bank and start filling.', req: { sigil: 'K' }, effects: [{ k: 'glimmer', n: 3 }], text: 'Alchemists pay well for crater water. You do not ask why.' },
    ],
  },
  {
    id: 'w-walking-tree', deck: 'wild', title: 'The Walking Tree',
    text: 'An oak is going somewhere. Slowly. It stops to ask you, in a voice like creaking floorboards, which way is south.',
    options: [
      { label: 'Give honest directions', flavor: 'You squint at the sun, think hard and point the tree the right way.', effects: [{ k: 'xp', n: 1 }, { k: 'heal', n: 2 }], text: 'It thanks you with a shower of healing acorns.' },
      { label: 'Point it north and rob its nest', flavor: 'You point firmly north and eye the bird\'s nest in its high branches.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'glimmer', n: 4 }], text: 'Magpies hoard. So, it turns out, do oaks.', fail: [{ k: 'damage', n: 3 }], failText: 'Oaks also hold grudges, and branches.' },
      { label: 'Ask where it is going', flavor: 'You fall into step beside the oak and ask about its journey.', test: { sigils: ['I', 'C'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'agenda', n: 1 }], text: 'A long, rambling, surprisingly useful answer.', fail: [{ k: 'endTurn' }], failText: 'The answer takes the rest of the day.' },
    ],
  },
  {
    id: 'w-blight-storm', deck: 'wild', title: 'Blight Storm',
    text: 'Green clouds roll in fast, crackling. The first drops sizzle where they land.',
    options: [
      { label: 'Shelter in a ruin', flavor: 'You duck toward the nearest broken walls as the first drops start to hiss.', test: { sigils: ['I', 'K'], diff: 1 }, effects: [{ k: 'xp', n: 1 }], text: 'A dry cellar, and only one skeleton.', fail: [{ k: 'wild', n: 2 }], failText: 'The roof leaks green. You spend the storm under a drip.' },
      { label: 'Push through it', flavor: 'You pull your hood tight, lower your head and march into the green.', test: { sigils: ['G'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'wild', n: 1 }], text: 'Soaked and glowing, but you made good time.', fail: [{ k: 'wild', n: 3 }], failText: 'The storm pushes back. You come out the other side glowing badly.' },
      { label: 'Catch the storm in a bottle', flavor: 'You hold an open bottle up to the crackling sky and wait for lightning.', req: { sigil: 'S' }, test: { sigils: ['S'], diff: 3 }, effects: [{ k: 'item', id: 'clarity-elixir' }, { k: 'xp', n: 1 }], text: 'Inverted and stoppered: the storm becomes its own cure.', fail: [{ k: 'wild', n: 3 }], failText: 'The storm does not fit in the bottle, but it fits in you.' },
    ],
  },
  {
    id: 'w-bone-merchant', deck: 'wild', title: 'The Bone Merchant',
    text: 'A skeleton with a pushcart rattles up. "Bones! Lovely bones! Fresh, or at least dead!" It also seems to sell potions.',
    options: [
      { label: 'Buy a mystery potion (3 glimmer)', flavor: 'You hand over three coins and pick a bottle by colour alone.', req: { glimmer: 3 }, effects: [{ k: 'glimmer', n: -3 }, { k: 'itemDraw', slot: 'potion' }], text: 'It hands you a bottle with a skull on it. That is a good sign, apparently.' },
      { label: 'Sell it your spare junk', flavor: 'You empty your pack onto its cart and talk up every bent nail.', effects: [{ k: 'loseItem' }, { k: 'glimmer', n: 4 }], text: 'It pays over the odds. Skeletons are bad at maths.' },
      { label: 'Ask what happened to its own bones', flavor: 'You ask, as delicately as you can, where its own bones came from.', test: { sigils: ['C'], diff: 1 }, effects: [{ k: 'xp', n: 1 }, { k: 'agenda', n: 1 }], text: 'A tragic tale, and a tip about buried treasure.', fail: [], failText: 'It does not want to talk about it.' },
    ],
  },
  {
    id: 'w-feral-pack', deck: 'wild', title: 'Feral Pack',
    text: 'Howls from three directions. Something with too many legs is herding you.',
    options: [
      { label: 'Stand and fight', flavor: 'You put your back to a rock and brace for whatever comes out first.', test: { sigils: ['M', 'G'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'The pack breaks. Pelts fetch a fair price.', fail: [{ k: 'damage', n: 3 }], failText: 'The pack wins the argument. You limp away.' },
      { label: 'Climb something tall', flavor: 'You scramble for the nearest tree, boulder or ruin with height to it.', test: { sigils: ['A'], diff: 1 }, effects: [{ k: 'xp', n: 1 }], text: 'They circle, bored, then wander off.', fail: [{ k: 'damage', n: 2 }, { k: 'spawn', enemy: 'beast', where: 'here' }], failText: 'The branch snaps. One of them is waiting at the bottom.' },
      { label: 'Throw them your rations and run', flavor: 'You fling your supper wide and bolt the other way.', effects: [{ k: 'damage', n: 1 }, { k: 'endTurn' }], text: 'Hungry, but alive.' },
    ],
  },

  // ===================================================================================================== TOWN
  // ---- Shop events: drawn when you visit a market; the last choice always just opens the shop ------------------
  {
    id: 's-haggler', deck: 'shop', title: "The Hagglers' Duel", keep: true,
    text: 'Two stallholders are locked in a shouting match over who undercut whom. A crowd has gathered. Bets are being taken.',
    options: [
      { label: 'Take a side and argue its case', flavor: 'You step between them, raise a finger, and begin a speech about fair pricing.', test: { sigils: ['C'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }, { k: 'xp', n: 1 }], text: 'Your side wins. The grateful stallholder presses coins into your hand.', fail: [{ k: 'glimmer', n: -1 }], failText: 'Both of them turn on you. You pay a fine to a man who is not, as far as you can tell, any kind of official.' },
      { label: 'Bet on the louder one', flavor: 'You slip a coin to the bookie and point at the one with the bigger lungs.', req: { glimmer: 1 }, test: { sigils: ['K', 'I'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }], text: 'Volume wins, as it so often does.', fail: [{ k: 'glimmer', n: -1 }], failText: 'The quiet one wins with a single devastating price list.' },
      { label: 'Just shop', flavor: 'You leave them to it and slip past to the counters.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-sample', deck: 'shop', title: "Free Samples", keep: true,
    text: 'A cheerful vendor is handing out free tastes of a tonic that smells of mint, iron and regret.',
    options: [
      { label: 'Try a sample', flavor: 'You take the thimble-sized cup and knock it back before you can think better of it.', test: { sigils: ['G'], diff: 1 }, effects: [{ k: 'heal', n: 2 }], text: 'It burns, then warms, then mends.', fail: [{ k: 'wild', n: 1 }], failText: 'Your ears hum for an hour. That was not mint.' },
      { label: 'Work out the recipe', flavor: 'You sniff the bottle, squint at the sediment, and start listing ingredients aloud.', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'itemDraw', slot: 'potion' }], text: 'The vendor pays you to stop talking, with a bottle of the real stuff.', fail: [{ k: 'damage', n: 1 }], failText: 'You guess "nettle" and are stung for your trouble. It was nettle.' },
      { label: 'Just shop', flavor: 'You decline politely and head for the shelves.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-pickpocket', deck: 'shop', title: "Light Fingers", keep: true,
    text: 'Someone bumps you in the crush between the stalls. Your purse feels lighter. A small figure is already halfway down the row.',
    options: [
      { label: 'Give chase', flavor: 'You vault a crate of turnips and tear after the little thief.', test: { sigils: ['A'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }], text: 'You catch them, take back your purse, and a little of theirs for the trouble.', fail: [{ k: 'glimmer', n: -2 }], failText: 'They vanish under a cart. Two of your coins vanish with them.' },
      { label: 'Shout for the market watch', flavor: 'You cup your hands and bellow for whoever keeps the peace around here.', test: { sigils: ['C', 'M'], diff: 1 }, effects: [{ k: 'glimmer', n: 1 }, { k: 'xp', n: 1 }], text: 'The watch returns your purse, minus a modest finder\'s fee.', fail: [{ k: 'glimmer', n: -1 }], failText: 'The watch arrives, fines you for shouting, and leaves.' },
      { label: 'Just shop', flavor: 'You check your other pocket, sigh, and go shopping anyway.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-auction', deck: 'shop', title: "Lot Number Nine", keep: true,
    text: 'An auctioneer on a barrel is selling off a dead adventurer\'s kit, one lot at a time. Nobody is bidding on the mysterious lot nine.',
    options: [
      { label: 'Bid on lot nine', flavor: 'You raise a hand before your sense can stop it.', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'itemDraw' }], text: 'You win. Inside the sack is something useful, and only slightly bloodstained.' },
      { label: 'Run the auction for him', flavor: 'The auctioneer is hoarse. You climb onto the next barrel and take over.', test: { sigils: ['C'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }], text: 'You squeeze three bids out of a crowd of skinflints. He splits the take.', fail: [{ k: 'damage', n: 1 }], failText: 'You fall off the barrel.' },
      { label: 'Just shop', flavor: 'You watch two lots go, then wander off to the stalls.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-broken-cart', deck: 'shop', title: "The Overturned Cart", keep: true,
    text: 'A trader\'s cart has tipped over in the lane, scattering crates. The trader is pinned under a wheel and very politely asking for help.',
    options: [
      { label: 'Lift the cart', flavor: 'You set your feet, grip the axle and heave.', test: { sigils: ['M'], diff: 2 }, effects: [{ k: 'itemDraw' }, { k: 'xp', n: 1 }], text: 'The trader insists you take your pick of the crates.', fail: [{ k: 'damage', n: 2 }], failText: 'The cart lifts, then lands on your foot instead.' },
      { label: 'Gather the spilled goods', flavor: 'You start stacking crates before the crowd helps itself.', test: { sigils: ['A', 'K'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }], text: 'Every crate saved. The trader pays you a stacker\'s wage.', fail: [{ k: 'glimmer', n: -1 }], failText: 'A crate splits. You pay for the eggs.' },
      { label: 'Just shop', flavor: 'Someone else is already helping. You step round and get on with your shopping.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-fortune', deck: 'shop', title: "The Fortune Teller's Booth", keep: true,
    text: 'Between a knife-grinder and a pie stall sits a booth draped in purple. A voice inside says your name before you have said it.',
    options: [
      { label: 'Have your fortune told', flavor: 'You sit, cross the palm with a coin, and try not to look impressed.', req: { glimmer: 1 }, effects: [{ k: 'glimmer', n: -1 }, { k: 'xp', n: 2 }], text: 'She tells you three true things and one you will not understand until it is too late. Very educational.' },
      { label: 'Expose the trick', flavor: 'You lean in and look for the mirror, the assistant, the hole in the tent.', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }], text: 'You find the listening tube. She pays you handsomely to keep quiet.', fail: [{ k: 'wild', n: 1 }], failText: 'There is no trick. That is much worse.' },
      { label: 'Just shop', flavor: 'You step past the booth. The voice wishes you luck with the shopping.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-mascot', deck: 'shop', title: "The Shop Cat", keep: true,
    text: 'The biggest stall in the market is guarded by an enormous cat that sits on whatever you want to buy and stares.',
    options: [
      { label: 'Win the cat over', flavor: 'You crouch, slow-blink, and offer the back of your hand.', test: { sigils: ['C', 'S'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }], text: 'The cat approves. The owner, amazed, knocks two coins off everything for you.', fail: [{ k: 'damage', n: 1 }], failText: 'The cat does not approve.' },
      { label: 'Lure it off with a pie', flavor: 'You buy a fish pie from the next stall and waft it under the cat\'s nose.', req: { glimmer: 1 }, test: { sigils: ['K'], diff: 1 }, effects: [{ k: 'glimmer', n: -1 }, { k: 'itemDraw', slot: 'trinket' }], text: 'The cat follows the pie. Underneath it was something shiny.', fail: [{ k: 'glimmer', n: -1 }], failText: 'The cat eats the pie and stays exactly where it is.' },
      { label: 'Just shop', flavor: 'You step around the cat and shop elsewhere on the stall.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 's-closing', deck: 'shop', title: "Closing Time", keep: true,
    text: 'Bells ring across the market. Stallholders begin slamming shutters and throwing the day\'s leftovers into the gutter.',
    options: [
      { label: 'Pick through the leftovers', flavor: 'You roll up your sleeves and wade into the gutter with the pigeons.', test: { sigils: ['K', 'G'], diff: 1 }, effects: [{ k: 'itemDraw' }], text: 'One person\'s rubbish is a wanderer\'s new gear.', fail: [{ k: 'damage', n: 1 }], failText: 'A shutter comes down on your fingers.' },
      { label: 'Offer to help pack up', flavor: 'You grab the end of an awning and start folding.', test: { sigils: ['M', 'A'], diff: 1 }, effects: [{ k: 'glimmer', n: 2 }], text: 'Paid in coin and leftover buns.', fail: [{ k: 'glimmer', n: -1 }], failText: 'You fold the awning with the stallholder inside it. You pay for the damage.' },
      { label: 'Just shop', flavor: 'You catch the last stall before the shutter drops.', effects: [{ k: 'shop' }], text: 'You get down to business.' },
    ],
  },
  {
    id: 't-market-day', deck: 'town', title: 'Market Day', keep: true,
    text: 'Stalls of salvaged goods line the muddy street: rusted swords, suspicious potions, a man selling a single very large egg.',
    options: [
      { label: 'Browse the stalls', flavor: 'You wander the muddy rows, poking through rust and bottles and junk.', effects: [{ k: 'shop' }], text: 'Everything is "barely used".' },
      { label: 'Haggle for a deal', flavor: 'You pick a stall, fold your arms and wear your most unimpressed face.', req: { trait: 'glimmer-nose' }, effects: [{ k: 'glimmer', n: 2 }, { k: 'shop' }], text: 'You find a merchant who undercharged a rival, and collect the difference.' },
      { label: 'Buy the egg (4 glimmer)', flavor: 'You count out four coins and eye the egg, which may be eyeing you back.', req: { glimmer: 4 }, effects: [{ k: 'glimmer', n: -4 }, { k: 'itemDraw', slot: 'familiar' }], text: 'It hatches in your hands. It seems to like you.' },
    ],
  },
  {
    id: 't-alchemist-stall', deck: 'town', title: 'The Fizzing Stall', keep: true,
    text: 'A stall of bubbling flasks run by a woman with no eyebrows and an excellent attitude.',
    options: [
      { label: 'Browse the stalls', flavor: 'You wander between the bubbling flasks, careful not to sniff too hard.', effects: [{ k: 'shop' }], text: '"Everything is mostly safe," she says.' },
      { label: 'Volunteer as a taster', flavor: 'You roll up a sleeve and hold out your hand for the first flask.', test: { sigils: ['G'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }, { k: 'heal', n: 2 }], text: 'Delicious and only mildly hallucinogenic. She pays you for your notes.', fail: [{ k: 'wild', n: 2 }], failText: 'You can hear colours now. For a while.' },
      { label: 'Have your wildmagic drawn off (2 glimmer)', flavor: 'You pay up and sit very still while she readies a long glass needle.', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'cleanse', n: 4 }], text: 'Leeches. Glowing leeches. It works.' },
    ],
  },
  {
    id: 't-rag-fair', deck: 'town', title: 'The Rag Fair', keep: true,
    text: 'Tailors and armourers trade under patched awnings. A sign reads: "WE FIX ANYTHING. EXCEPT THAT."',
    options: [
      { label: 'Browse the stalls', flavor: 'You duck beneath the patched awnings and run a thumb along the wares.', effects: [{ k: 'shop' }], text: 'Stitches, rivets, and strong opinions.' },
      { label: 'Help mend a tent in exchange for goods', flavor: 'You pick up a needle and thread and settle in beside the torn canvas.', test: { sigils: ['A', 'I'], diff: 1 }, effects: [{ k: 'itemDraw', slot: 'apparel' }], text: 'Nimble fingers, fair trade.', fail: [{ k: 'damage', n: 1 }], failText: 'You sew your sleeve to the tent.' },
      { label: 'Tinker with the broken loom', flavor: 'You crack your knuckles and crawl under the loom with a borrowed spanner.', req: { trait: 'tinker' }, effects: [{ k: 'glimmer', n: 4 }, { k: 'xp', n: 1 }], text: 'It works better than new. They pay you in coin and gratitude.' },
    ],
  },
  {
    id: 't-pawnbroker', deck: 'town', title: 'Mother Gristle\'s Pawnshop', keep: true,
    text: 'A shop crammed to the rafters with other people\'s treasures. Mother Gristle watches you over glasses made from bottle bottoms.',
    options: [
      { label: 'Browse the stalls', flavor: 'You squeeze between teetering shelves, watched over bottle-bottom glasses.', effects: [{ k: 'shop' }], text: '"Touch it, you bought it."' },
      { label: 'Pawn something', flavor: 'You lay something of yours on the counter and try to look like you need the coin.', effects: [{ k: 'loseItem' }, { k: 'glimmer', n: 3 }], text: 'She sniffs it, bites it, and pays.' },
      { label: 'Ask about the locked cabinet', flavor: 'You nod at the locked cabinet and ask in your most casual voice.', test: { sigils: ['C', 'K'], diff: 3 }, effects: [{ k: 'itemDraw' }, { k: 'xp', n: 1 }], text: 'She likes your nerve and sells you something from it at cost. Well, gives.', fail: [{ k: 'glimmer', n: -1 }], failText: 'She charges you a "nosiness fee".' },
    ],
  },
  {
    id: 't-night-bazaar', deck: 'town', title: 'The Night Bazaar', keep: true,
    text: 'After dark, lanterns of captured will-o\'-wisps light a stranger market. Prices are whispered.',
    options: [
      { label: 'Browse the stalls', flavor: 'You drift through the wisp-lit stalls, keeping your voice to a whisper.', effects: [{ k: 'shop' }], text: 'Some of the merchants have no faces. Their prices are fair, though.' },
      { label: 'Trade a secret for a secret', flavor: 'You lean close to a hooded trader and murmur something you should not.', test: { sigils: ['I', 'C'], diff: 2 }, effects: [{ k: 'agenda', n: 1 }, { k: 'xp', n: 1 }], text: 'You give a little, get a lot.', fail: [{ k: 'wild', n: 1 }], failText: 'You give a secret and get a curse whispered back.' },
      { label: 'Play the shell game', flavor: 'You put a coin down and fix your eyes on the shells as they start to dance.', test: { sigils: ['K'], diff: 2 }, effects: [{ k: 'glimmer', n: 5 }], text: 'Nobody beats the shell man. Except, today, you.', fail: [{ k: 'glimmer', n: -3 }], failText: 'Nobody beats the shell man.' },
    ],
  },
  {
    id: 't-tavern-brawl', deck: 'town', title: 'Tavern Brawl',
    text: 'You order a drink and a chair flies past your head. The tavern has chosen violence.',
    options: [
      { label: 'Join in', flavor: 'You roll up your sleeves, pick a target and wade into the fray.', test: { sigils: ['M', 'G'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'Last one standing. Drinks are on the house, and so is the house\'s purse.', fail: [{ k: 'damage', n: 3 }], failText: 'Someone hits you with a table. Then the table hits you again.' },
      { label: 'Calm everyone down', flavor: 'You climb onto a table, raise both hands and shout for calm.', test: { sigils: ['C'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'heal', n: 2 }], text: 'A rousing speech. Hugs all round.', fail: [{ k: 'damage', n: 2 }], failText: 'A rousing chair to the face.' },
      { label: 'Drink quietly in the corner', flavor: 'You tuck yourself into a corner seat and keep your head below chair level.', effects: [{ k: 'heal', n: 2 }], text: 'An island of calm in a sea of furniture.' },
    ],
  },
  {
    id: 't-wanted-board', deck: 'town', title: 'The Wanted Board',
    text: 'Bounties flap on a board by the well. One of the drawings looks a bit like you, if you squint.',
    options: [
      { label: 'Take a bounty', flavor: 'You pull down a notice and read the details twice.', effects: [{ k: 'spawn', enemy: 'raider', where: 'here' }, { k: 'glimmer', n: 2 }], text: 'An advance on the bounty, and the target is right behind you.' },
      { label: 'Tear down your own poster', flavor: 'You glance around, then reach for the poster with your face on it.', test: { sigils: ['A', 'K'], diff: 1 }, effects: [{ k: 'xp', n: 1 }], text: 'Nobody saw. Probably.', fail: [{ k: 'glimmer', n: -2 }], failText: 'The sheriff fines you for littering.' },
      { label: 'Read them for gossip', flavor: 'You lean against the well and skim the notices for juicy scraps.', effects: [{ k: 'agenda', n: 1 }], text: 'The bounties tell you who is scared of whom.' },
    ],
  },
  {
    id: 't-healer', deck: 'town', title: 'The Bonesetter',
    text: 'A bonesetter works out of an old bell tower, ringing the bell whenever she resets a joint.',
    options: [
      { label: 'Pay for treatment (3 glimmer)', flavor: 'You count out three coins and climb the tower to the bell.', req: { glimmer: 3 }, effects: [{ k: 'glimmer', n: -3 }, { k: 'heal', n: 6 }, { k: 'cleanse', n: 2 }], text: 'DONG. You feel much better.' },
      { label: 'Work off the fee', flavor: 'You offer to sweep, fetch and haul until the debt is cleared.', test: { sigils: ['G', 'M'], diff: 1 }, effects: [{ k: 'heal', n: 4 }], text: 'You haul water and ring the bell. She patches you up.', fail: [{ k: 'heal', n: 1 }], failText: 'You drop the bucket twice. She patches you up a little anyway, out of pity.' },
      { label: 'Assist with surgery', flavor: 'You wash your hands and hold the patient down while she works.', req: { sigil: 'I' }, test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'glimmer', n: 2 }], text: 'Steady hands. She offers you a job.', fail: [{ k: 'damage', n: 1 }], failText: 'Your hands shake, the patient kicks, and you take the kick.' },
      { label: 'Just watch', flavor: 'You find a stool in the corner and wince along with every bell.', effects: [{ k: 'xp', n: 1 }], text: 'Educational and loud.' },
    ],
  },
  {
    id: 't-street-preacher', deck: 'town', title: 'The Street Preacher',
    text: 'A preacher on a barrel shouts that the Sundering was a punishment, and the next one is due on Thursday.',
    options: [
      { label: 'Heckle', flavor: 'You cup your hands around your mouth and wait for a pause in the sermon.', test: { sigils: ['C', 'I'], diff: 1 }, effects: [{ k: 'xp', n: 1 }, { k: 'glimmer', n: 2 }], text: 'The crowd laughs and tosses you coins.', fail: [{ k: 'damage', n: 1 }], failText: 'The crowd throws vegetables. At you.' },
      { label: 'Listen to the whole sermon', flavor: 'You stand at the back and give the preacher your full attention.', effects: [{ k: 'cleanse', n: 1 }, { k: 'endTurn' }], text: 'Long. Surprisingly soothing.' },
      { label: 'Ask what happens on Thursday', flavor: 'You raise your hand politely and ask what exactly is planned for Thursday.', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'agenda', n: 1 }], text: 'He has no idea, but he lets slip who pays him.', fail: [], failText: 'He tells you Thursday is coming, and that is all he will say.' },
    ],
  },
  {
    id: 't-orphan-guild', deck: 'town', title: 'The Pickpocket Guild',
    text: 'A gang of grubby children circles you with practised innocence. Your purse feels lighter already.',
    options: [
      { label: 'Grab the ringleader', flavor: 'You lunge for the biggest, grubbiest one with the most confident grin.', test: { sigils: ['A'], diff: 2 }, effects: [{ k: 'glimmer', n: 2 }, { k: 'xp', n: 1 }], text: 'She grins, returns your purse, and adds a little interest.', fail: [{ k: 'glimmer', n: -2 }], failText: 'She slips your grip, and two of your coins slip away with her.' },
      { label: 'Hire them as scouts (2 glimmer)', flavor: 'You crouch to their level and offer them two coins and a job.', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'agenda', n: 1 }, { k: 'xp', n: 1 }], text: 'They know everything that happens in town.' },
      { label: 'Hold onto your purse and hurry on', flavor: 'You clamp a hand over your purse and walk very fast in a straight line.', effects: [{ k: 'glimmer', n: -1 }], text: 'You lose only one coin. Respectable.' },
    ],
  },

  // ===================================================================================================== CRYPT
  {
    id: 'c-whispering-ossuary', deck: 'crypt', title: 'The Whispering Ossuary',
    text: 'Skulls line the walls, stacked to the ceiling. They are whispering about you.',
    options: [
      { label: 'Whisper back', flavor: 'You lean toward the nearest skull and answer in a hush.', req: { trait: 'grave-wise' }, effects: [{ k: 'xp', n: 2 }, { k: 'agenda', n: 1 }], text: 'They share the gossip of the dead. Very useful.' },
      { label: 'Search for grave goods', flavor: 'You lift the skulls aside one at a time, feeling for anything buried below.', test: { sigils: ['I', 'K'], diff: 2 }, effects: [{ k: 'itemDraw' }], text: 'Tucked behind a jawbone: something good.', fail: [{ k: 'spawn', enemy: 'horror', where: 'here' }], failText: 'The skulls scream, and something answers.' },
      { label: 'Leave respectfully', flavor: 'You bow to the walls of bone and back out without a word.', effects: [{ k: 'xp', n: 1 }], text: 'The whispering follows you out, approvingly.' },
    ],
  },
  {
    id: 'c-sealed-vault', deck: 'crypt', title: 'The Sealed Vault',
    text: 'A heavy door, banded with iron, covered in warnings in four dead languages. Something behind it is still glowing.',
    options: [
      { label: 'Use your skeleton key', flavor: 'You fit the bony key into the lock and turn it slowly.', req: { item: 'skeleton-key' }, effects: [{ k: 'itemDraw' }, { k: 'glimmer', n: 3 }], text: 'Click. Inside: a dead wizard\'s pocket money.' },
      { label: 'Force the door', flavor: 'You set your shoulder to the iron bands and heave.', test: { sigils: ['M'], diff: 3 }, effects: [{ k: 'itemDraw' }, { k: 'xp', n: 1 }], text: 'The hinges give before your shoulder does.', fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 1 }], failText: 'The door wins. A ward crackles up your arm for good measure.' },
      { label: 'Pick the lock', flavor: 'You kneel at the lock with your picks and listen for the click.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'itemDraw' }], text: 'Patience. Pins. Prize.', fail: [{ k: 'wild', n: 2 }], failText: 'A ward goes off in your face.' },
      { label: 'Heed the warnings', flavor: 'You read the warnings in the dead languages, slowly, one by one.', effects: [], text: 'Four dead languages agree. That is rare.' },
    ],
  },
  {
    id: 'c-restless-knight', deck: 'crypt', title: 'The Restless Knight',
    text: 'A suit of armour sits on a tomb, polishing a sword that rusted away centuries ago. "Is it time?" it asks.',
    options: [
      { label: '"Yes, it is time."', flavor: 'You meet its empty visor and give the answer it has waited ages for.', test: { sigils: ['C', 'S'], diff: 2 }, effects: [{ k: 'item', id: 'glass-saber' }, { k: 'xp', n: 1 }], text: 'It lies down, at peace, and presses its blade into your hands.', fail: [{ k: 'damage', n: 3 }], failText: 'It can tell you are lying.' },
      { label: 'Challenge it to a duel', flavor: 'You raise your weapon and salute the old knight, as a duel demands.', test: { sigils: ['M', 'A'], diff: 3 }, effects: [{ k: 'xp', n: 3 }, { k: 'perk' }], text: 'An honourable fight. It teaches you a trick before it falls.', fail: [{ k: 'damage', n: 4 }], failText: 'Its sword may be rust, but its arm remembers every lesson. Yours does not.' },
      { label: '"Not yet. Keep polishing."', flavor: 'You pat the old armour on the shoulder and tell it to keep at it.', effects: [{ k: 'xp', n: 1 }], text: 'It nods, relieved, and goes back to work.' },
    ],
  },
  {
    id: 'c-flooded-catacomb', deck: 'crypt', title: 'The Flooded Catacomb',
    text: 'Black water, waist-deep, and coffins floating like boats. Something moves under the surface.',
    options: [
      { label: 'Wade through', flavor: 'You hold your pack overhead and push into the black water.', test: { sigils: ['G'], diff: 2 }, effects: [{ k: 'glimmer', n: 3 }, { k: 'xp', n: 1 }], text: 'You find a sunken offering box on the far side.', fail: [{ k: 'damage', n: 2 }, { k: 'spawn', enemy: 'horror', where: 'here' }], failText: 'Something grabs your leg, and when you pull free, it climbs out after you.' },
      { label: 'Ride a coffin across', flavor: 'You clamber into a drifting coffin and paddle with your hands.', test: { sigils: ['A', 'K'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'itemDraw', slot: 'trinket' }], text: 'The occupant does not mind. It even holds the paddle.', fail: [{ k: 'wild', n: 2 }], failText: 'The coffin tips you into the black water, which is thick with wildmagic.' },
      { label: 'Turn back', flavor: 'You retrace your steps, wet to the knees and glad of it.', effects: [{ k: 'endTurn' }], text: 'Not today, black water.' },
    ],
  },
  {
    id: 'c-lich-library', deck: 'crypt', title: 'A Lich\'s Reading Room',
    text: 'Shelves of books bound in things you would rather not think about. A sign says: "SILENCE OR DEATH". It is not a joke.',
    options: [
      { label: 'Read quietly', flavor: 'You pick a book with the least alarming binding and turn pages very softly.', test: { sigils: ['I'], diff: 2 }, effects: [{ k: 'xp', n: 3 }], text: 'You learn three forbidden things and one recipe for scones.', fail: [{ k: 'wild', n: 2 }], failText: 'You sneeze.' },
      { label: 'Steal a book', flavor: 'You slide a volume under your coat, holding your breath the whole time.', test: { sigils: ['A', 'S'], diff: 3 }, effects: [{ k: 'sigil' }], text: 'Its pages rewrite you a little.', fail: [{ k: 'damage', n: 2 }, { k: 'wild', n: 2 }], failText: 'The book bites, then shrieks. The silence rule is enforced.' },
      { label: 'Tiptoe out', flavor: 'You hold your breath and creep for the door one careful step at a time.', effects: [], text: 'Silence: achieved. Death: avoided.' },
    ],
  },
  {
    id: 'c-bone-pit', deck: 'crypt', title: 'The Bone Pit',
    text: 'The floor gives way and you land in a pit of bones. Some of them are standing up.',
    options: [
      { label: 'Fight your way out', flavor: 'You grab a thighbone and swing at the first skeleton to stand.', test: { sigils: ['M', 'G'], diff: 2 }, effects: [{ k: 'xp', n: 2 }], text: 'Bones everywhere, none of them yours.', fail: [{ k: 'damage', n: 3 }], failText: 'There are more bones than you have fists. You get out, bruised all over.' },
      { label: 'Climb the walls', flavor: 'You dig your fingers into the crumbling wall and start to climb.', test: { sigils: ['A'], diff: 2 }, effects: [{ k: 'xp', n: 1 }, { k: 'glimmer', n: 1 }], text: 'Up and out, with a coin from a skeleton\'s pocket.', fail: [{ k: 'damage', n: 2 }], failText: 'You slip and land hard. Twice.' },
      { label: 'Lie very still', flavor: 'You lie flat among the bones and try very hard to look like one.', effects: [{ k: 'damage', n: 1 }, { k: 'endTurn' }], text: 'They eventually lose interest. So does your leg.' },
    ],
  },
  {
    id: 'c-shrine-of-the-sundering', deck: 'crypt', title: 'Shrine of the First Crack',
    text: 'A shrine built around a crack in the floor that goes down forever. Offerings of glimmer glint along its edge.',
    options: [
      { label: 'Make an offering (2 glimmer)', flavor: 'You kneel at the crack and let two coins tumble into the dark.', req: { glimmer: 2 }, effects: [{ k: 'glimmer', n: -2 }, { k: 'cleanse', n: 4 }, { k: 'xp', n: 1 }], text: 'The crack seems to sigh. You feel lighter.' },
      { label: 'Pocket the offerings', flavor: 'You check behind you, then reach for the glinting coins on the edge.', test: { sigils: ['K'], diff: 2 }, effects: [{ k: 'glimmer', n: 5 }], text: 'Nobody was watching. Probably.', fail: [{ k: 'wild', n: 3 }, { k: 'glimmer', n: 2 }], failText: 'You grab a couple of coins before the crack notices you.' },
      { label: 'Peer into the depths', flavor: 'You lie on your belly at the edge and stare down into the forever.', test: { sigils: ['S', 'I'], diff: 2 }, effects: [{ k: 'xp', n: 2 }, { k: 'agenda', n: 1 }], text: 'The depths peer back, and show you things.', fail: [{ k: 'wild', n: 2 }], failText: 'The depths peer back, and you look away too late.' },
    ],
  },
  {
    id: 'c-mimic-sarcophagus', deck: 'crypt', title: 'The Suspiciously Nice Sarcophagus',
    text: 'In a dusty crypt sits one spotless golden sarcophagus. It has teeth marks on the inside of the lid. And the outside.',
    options: [
      { label: 'Open it anyway', flavor: 'You grip the golden lid with both hands and heave it open.', test: { sigils: ['K', 'M'], diff: 2 }, effects: [{ k: 'itemDraw' }, { k: 'glimmer', n: 2 }], text: 'It was just a sarcophagus. Full of loot.', fail: [{ k: 'damage', n: 4 }], failText: 'It was not just a sarcophagus.' },
      { label: 'Poke it with something long', flavor: 'You find a long pole and prod the sarcophagus from as far as you can.', test: { sigils: ['I', 'A'], diff: 1 }, effects: [{ k: 'xp', n: 2 }], text: 'It bites the stick and sulks. You leave, smug.', fail: [{ k: 'loseItem' }], failText: 'It eats the stick and the thing you were holding the stick with. Well, your spare kit.' },
      { label: 'Back away slowly', flavor: 'You keep your eyes on the lid and step back, one slow foot at a time.', effects: [{ k: 'xp', n: 1 }], text: 'Wisdom is knowing when a box is hungry.' },
    ],
  },
];
