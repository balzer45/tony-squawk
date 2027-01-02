# 9. Hangouts and fishing

[On a LAN](7-lan.md) everybody shares it. One walkable place per chapter, and the home of the campaign: **Continue campaign** puts you there, and so does every finished event. Chat, upgrades, cosmetics, fishing, a basketball court and five lost feathers are around you, and streets with a building for every open minigame lie all around. The pause page has the **codec**, where every scene seen so far can be watched again. The **race board** opens the whole campaign page (leagues, events, garage, story so far, players) over the hangout; after a race you stand right in front of it. Leagues, cups and unlocks work as before. You go home to the furthest hangout you have travelled to.

| Chapter | Place | Only here |
|---|---|---|
| 1 | The Lily Pad | Lily pad steps, a tree to climb, daisies that bounce, the bullfrog choir |
| 2 | Joan's Yard | Pipes to walk on, tires that bounce; the pumps stop once Joan is beaten |
| 3 | The Backlot | Painted streets, stunt mattresses, a stage whose audience jumps when you dance |
| 4 | Federation Square | An ice rink that slides, a steam vent, the Contessa's bandstand |
| 5 | The Last Camp | Everybody you have raced. It starts gray, and the color returns with every podium in the Apex |

While Phoenix has the color, the first four are gray too.

## Files

| File in `src/hangout` | Job |
|---|---|
| `places.js` | Where everything stands, as plain data |
| `hang.js` | Rules: walking, talking, spots, feathers, the save field `hang`, what a catch pays |
| `people.js` | Residents, regulars and all their lines, chosen by story progress |
| `kits/` | One file per hangout with everything it is built from: props, toys, ground, lettering, court, homes and trees of its streets, its edge and its wonder |
| `kit.js` | The brush those files draw with, and the list of them |
| `scenery.js` | Puts a hangout together from its kit |
| `worlds.js` | The maps of the nine open worlds before the Edge |
| `HangSession.js` | Cameras, talk box, signs |
| `menu.js` | Going in and out, shops, pause, fish log, money. The race board's page is `raceBoard` in `main.js` |

It runs on the party engine (`PartySim`), so up to four players roam in split screen and racing upgrades count. Shops open for whoever pressed the button; the others wait.

## Shops, court and minigames

**Shops** open by talking to the shopkeeper: the last line's button opens the shop, Triangle goes straight there, Circle means not now. A resident with `shop: 'tune'` or `'wear'` is a shopkeeper.

**Sprint** with a click of the left stick, or hold Q or comma. It lasts until you stop, and nobody gets tired. The right trigger works too.

**The court**, in the hangouts that still have one, is a half court with one ball. The hoop stands over the painted key and faces the camp. The rules are the ones in `src/party/hoops.js`: Square shoots, Cross passes; everybody on the court can pass to you or steal from you. The ball goes back if you walk off with it. Your longest run of baskets is remembered.

**Minigames** are played in buildings of their own, out in the streets: see [The open worlds](#the-open-worlds). There are no arcade machines anywhere. A door opens the normal party screens for one game (`visit` in `src/party/menu.js`), with the usual pay, and then puts you back in front of it. `games` in `places.js` lists which of the long games are open in each chapter; the short ones are open from the start.

## Who is there

Story characters talk about where the plot has got to. Al never appears before Reedmouth, and a test guards that and a few other spoilers. Five regulars get a random name and face, new after every event. In the middle of a cup, two of its rivals drop by. Pickles is there when you play alone.

One bird in each place asks a favor: a certain fish from that water.

## Money

| What | Pays |
|---|---|
| A new kind of fish | 60 SB plus 30 for each of its points |
| Selling a catch to Skipper Gill | 6 to 98 SB, by kind and size |
| A feather, all five | 30 SB, then 200 more, to every player |
| A favor | 250 SB to every player |

A test keeps everything there is to find under 12% of a full garage, so racing stays the way to get rich.

## Fishing

`src/party/fishing.js` holds the fish, the rod and the minigame **Flamingone Fishing**; `fishingSet.js` draws them. A catch goes into the catcher's basket (60 at most). Skipper Gill stands by every pond and buys the lot. Rarer and harder kinds are worth more, and the biggest of a kind is worth about three times the smallest (`fishPrice` in `hang.js`); the fish log shows the range.

Aim, cast, press when it bites, then hold to reel and let go while it pulls. Bigger fish pull longer. Reach casts further and aims faster, balance slows the strain, recharge reels faster.

## Adding to it

A new line goes in `PEOPLE` or `CHAT`; one starting with `>` is the player's. A new object goes in `solids` with a skin from `scenery.js`. `test/hangouts.test.mjs` then checks that nobody stands in a wall, that every feather can be reached without upgrades, and that every line fits.

## Attractions

Each hangout gets one big thing you can only do there, and they grow with the story. All ten are in. Walk to the sign that says Attraction and press Square. Everybody in the hangout can take part at once, on one screen or over a LAN. Hold L1 to leave early.

| Place | Attraction | What you do |
|---|---|---|
| The Lily Pad | Bullfrog Rodeo | 60 seconds on a giant frog. Hold Cross to leap, Square for the tongue, Circle in the air for a belly flop that leaves flies dizzy and worth double. Flies caught without touching the ground build a combo up to ten; the lily pads, branches and roofs do not count as ground. The last 15 seconds count double |
| Joan's Yard | The Pump Cannon | Three shots. Fire when the pressure is in the red, steer through sixteen rings, bounce off tires, land on one of four targets. Rings give speed and wing flaps; the golden ring is the next one in order and counts double |
| The Backlot | Monster Movie | Three scenes on Stage Nine: flatten a cardboard city, fight off tanks and helicopters, then beat Shrimpzilla. Kick, charge, ground pound, and a beam that wrecking things charges. The red circle is where a claw lands, and the yellow ring has to be jumped |
| Federation Square | Snowball Season | 90 seconds with a very small snowball. Anything smaller than the ball sticks and makes it bigger: baubles, penguins, presents, snowmen, trees, sleighs, cabins, towers, and at last the Ice Palace in the middle. A yeti wakes up and kicks small balls about, until yours is big enough to roll him up too. A much bigger ball steals snow from a smaller one. Small things come back after a while |
| The Last Camp | Star Swing | 50 seconds of swinging from star to star. Hold Cross to throw the line, let go on the way up for a perfect release, flip with Square, and pick up stardust. The chain multiplies everything up to five times. Then a comet comes by, and you ride it through the rings for 26 seconds. Rocks break the chain |
| The Halfway Motel | Room Forty Pinball | 110 seconds as the ball in a giant pinball machine. L2 and R2 are the flippers, and everybody's buttons work the same two. Sky loops raise the multiplier, M-O-T-E-L makes everything count double, making all twelve beds pays a bonus, and eight knocks wake the guest in room forty, after which every hit on him is a jackpot |
| Pigeon Post | The Last Post | Fly a biplane for a minute over sixteen houses: drop mail with Triangle or L2 on the lit ones, shoot down the hawks with Square, roll out of trouble with Circle. Then a zeppelin comes, with six engines to take out and flak to dodge. Deliveries, hawks and engines build one chain; a hit ends it |
| The Rooftops | The Neon Run | A road of light, 3.7 km long, over and through the city: loops, corkscrews, a dive down the side of a tower, holes, bars, walls and rails to grind. Tricks in the air on Square, Triangle and Circle fill the boost, but have to be finished before landing. First home gets a bonus |
| Lighthouse Point | The Big One | A small boat in a growing storm. Pull castaways out of the water and jump the waves, then harpoon the arms (red strips show where one comes down; hop, or be elsewhere). Then the head rises in a whirlpool. Its eyes are only sometimes open, but when the lighthouse beam crosses it they stay open and everything counts double |
| The Edge of the Map | Here Be Dragons | Ride a dragon over all ten lands of the story as a paper map. Hold Square and sweep the ring over the ink to mark up to eight, let go to fire; more at once are worth far more. Past the last land the Map Eater comes: burn off its lights, then hit the open mouth before it grows them back |

A run pays 5 to 25 SB, and each medal pays once: 40, 70 and 120 SB. The save keeps the best score of each place (`hang.fun`).

Rules are in `src/hangout/acts.js` and `acts2.js`, looks in `actSets.js` and `actSets2.js` to `actSets4.js`, and what they share in `actKit.js` and `actDraw.js`. A bird taking part has `b.act`; what everybody shares is in `s.fun`. To add one, give it `name`, `call`, `at`, `medals`, `how`, `keys`, `enter`, `ride`, `play`, `hud` and `eye` in `ACTS`, and something to look at in `SETS`. `test/act-bots.js` holds stand-in players for the tests and for watching it in the browser.

## Districts

Around the old middle of each hangout lie districts, and each hangout is larger than the one before: from 6 districts on 80 m at The Lily Pad to 21 on 176 m at Lighthouse Point. In them are things to do: balloons to pop, bells and chests up high, zip lines, a ball and two goals, gate runs, a strongman hammer, a big wheel, digging, songs to repeat, animals to round up, snacks and seats. The first time pays 40 SB to everybody, after that 4 SB. Shrimps lie about everywhere, 3 SB each, once. The round map shows what is left in pink and what is done in gray.

`src/hangout/grow.js` lays it all out from templates, `things.js` has the rules, `outskirts.js` draws them from the kit of the place, and `bricks.js` draws many simple shapes at once. The save keeps what is done in `hang.done` and `hang.shrimp`.

**No district twice.** A hangout never has the same kind of district twice, and no two districts anywhere share a name; `test/fresh.test.mjs` checks it. `hangout/fresh.js` holds the fourteen kinds that took the place of the repeats: creep up on a guard, step on every tile once, catch what falls, seek the hiders, dodge rolling barrels, deliver parcels, chase the lights, back a racer, land on a target, find the pairs, ride warm air, walk a wire, cover a floor, skittles. `LAYOUT` places them, `PLAY` has their rules, `drawFresh` shows them. The test sends a bird through every one of them in every hangout, and checks that standing still wins none. `WAS` lists what stood there before, so that old saves keep the shrimps and jobs that still exist.

**One of a kind.** Every attraction stands in one hangout only: nothing but fishing, the shops and the upgrade spots is ever met twice. `hangout/fun.js` lists what stands where, and each hangout has a file in `hangout/fun/` with its attractions. An attraction is one object: what it lays out, its rules, its camera, its words and its drawing, all in its own coordinates. `test/fun.test.mjs` plays every one of them with a bird that knows how, and checks that standing still wins none. `PLAN` in `grow.js` counts the times the districts were moved, so that old saves keep what still exists.

## The open worlds

Every hangout stands in the middle of an open world: streets, houses you can walk into, shops, traffic, police, birds with a day of their own, street races, gas stations, and one building for every minigame that is open by then. Each world is bigger than the last, and The Edge of the Map is the biggest.

| Chapter | World | Blocks of 72 m | Birds | Buildings for minigames | Street races |
|---|---|---|---|---|---|
| 1 | The Lily Pad | 8 by 8 | 75 | 10 | 1 |
| 2 | Joan's Yard | 9 by 9 | 97 | 13 | 1 |
| 3 | The Backlot | 10 by 11 | 150 | 18 | 2 |
| 4 | Federation Square | 12 by 12 | 204 | 24 | 2 |
| 5 | The Last Camp | 13 by 14 | 268 | 32 | 3 |
| 6 | The Halfway Motel | 15 by 15 | 356 | 32 | 3 |
| 7 | Pigeon Post | 16 by 17 | 452 | 32 | 4 |
| 8 | The Rooftops | 18 by 18 | 608 | 32 | 5 |
| 9 | Lighthouse Point | 20 by 20 | 762 | 32 | 6 |
| 10 | The Edge of the Map | 23 by 30 | 1330 | 32 | 14 |

- **`worlds.js`** holds the nine worlds before the Edge as plain data: a map with one letter per block, where each minigame stands (`lots`), jumps, races, names and colors. Its first lines explain the letters. H is the hangout itself, which kept its ground, its districts and everything to do; its circle is the safe zone.
- **One world at a time.** `cityGrid.js` knows which world is meant. `useWorld(id)` turns to another one, `inWorld(id, f)` looks something up in one and comes back, and `perWorld(make)` keeps what was worked out for each. Everything that `city.js`, `venues.js`, `citySpots.js` and `townsfolk.js` export about the streets changes with it, so never copy such a value into a constant of a module.
- **Drawing.** `buildTown` in `citySet.js` draws the streets, in the colors of `worlds.js`. What only this place has (homes `z`, the green `u`, the trees round the hangout) comes from the kit, so the look stays its own. What the city builds for it stands in `own`.
- **Only what can be seen.** `Bricks` with a `thin` list (`bricks.js`) sorts the pieces of every lot by size. Before each view is drawn, `thinOut` leaves off the pieces that would be smaller than a speck on that screen and takes the version with fewer sides for lots far away; `thinBird` does the same for the small parts of the locals. `test/thin.test.mjs` checks it.
- **Birds in few pieces.** `fuse()` (`src/render/fuse.js`) makes one skinned mesh out of all pieces of a bird that share a material, with every piece as a joint, so poses and hidden pieces work as before. It needs the node materials; with `?gpu=webgl` birds are drawn piece by piece.
- **Nothing hides your bird.** Treetops, lamps and parasols are put with `see` or `through` (`bricks.js`) and get `seeThrough()` (`src/render/gear.js`): what of them is between the camera and its bird is left out. Crates, counters, steps and the like (`see` or `peep`) get a narrower hole, and nothing at the height of the bird's feet is ever cut, so floors stay whole. `seeTo()` tells each view where its bird is. Mark a tower or a tank with `wall: true`. A local right in between is left out of that one view (`covers()`).
- **Birds.** A bird at the Edge is `c12`, as in older saves, and elsewhere `pond-c12`. Friends and nemeses work in every world, and a nemesis lives in the world where you met.
- **Old saves** keep what they had: the new races and shrimps were put after the old ones in `things` and `shrimps`. Only ever add at the end.
- **A new minigame** needs a lot in every world of `worlds.js` from the chapter on where it is open, besides its place at the Edge. `test/worlds.test.mjs` fails until it has one, and checks that every street, door and race can be used.

## The city at the Edge of the Map

The last and biggest world, around the old plaza. What follows about modes, birds, guns, police and minigames holds in every world; the airport, the highways, the far shops and the secrets are only here: downtown, midtown, old town, the hills, a beach, the docks, a cannery, an airport, a stadium, a farm and a big park, with two raised highways.

**Walking mode and race mode.** You arrive in walking mode, which walks and sprints as in the other hangouts, on streets too. Hold Triangle for race mode: `hangout/drive.js` then runs the real race model everywhere, on streets, grass, sand and up Mount Flockmore, with gears, drift, boost, jumps and the racing upgrades. Hold it again to walk. A street race switches to race mode and back by itself. Little jobs, the basketball court and a gun are always on foot.

**Everybody has a day.** `hangout/townsfolk.js` gives 900 birds on foot a name, a home, a job, a place for lunch and somewhere to go afterwards, and 100 more run in the traffic. Where somebody is follows from the clock alone, so a LAN message carries only the birds that have been disturbed. Square stops somebody and asks what they are up to.

**They react.** They jump out of the way, complain if bumped, stare, cheer at big jumps, join a dance, flinch at a honk, and wait impatiently behind you. Afterwards they go back to their day, as late as the trouble made them.

`hangout/city.js` holds the streets, blocks and buildings, `citySet.js` and `crowdSet.js` draw them, and `cityHUD.js` draws the map and dials.

**Guns and police.** `hangout/trouble.js`, drawn by `troubleSet.js`. Eleven guns from Beak Ops, grenades, hot sauce and a disco ball that makes the street dance.

| | Controller | Keyboard, first player |
|---|---|---|
| Take out or put away | D-pad up | T; past the last gun it goes away |
| Change gun | D-pad left or right | T |
| Aim, fire | L2, R2 | Q (finds a target by itself), E |
| Punch with empty wings | L1 | F |
| Throw with a gun out, change what to throw | L1, D-pad down | F to throw |
| Shoot while racing | L1, aims by itself | F |

With a gun out you are on foot. Put it away to go on in race mode. Birds plead when aimed at and run when they hear a shot. Knocked out or caught, you are back some streets away, at most 40 SB poorer. The blood option of Beak Ops counts here too. Player damage is off by default.

**Fighting.** Walk up to a pedestrian, put the gun away, face them and tap L1 (F or /). Each press swings the other wing. A hit lands once at 0.18 seconds within 1.9 metres. Running into a bird no longer knocks them over. Starting a fight upsets that bird and may attract police. Three regular punches put them down temporarily. Street conversations reach 3.6 metres, and resident conversations reach 3.5.

A Hothead at full nemesis can start a fight on sight (60%). A Schemer can draw a handgun (35%). Only that player's own full foe can do this. Safe zones, walls and peace offers prevent it. Leaving their range gives them another chance next time.

**City PvP (host)** in Options enables player damage in split screen and LAN. Set punch and weapon damage independently to Off, 25%, 50%, 75%, 100%, 150% or 200%. Weapons include bullets, rockets, grenades and fire. A player knockout has no knockout fine. The usual rules for self damage and police still apply.

**The police** are in `hangout/police.js`.

- **Witnesses.** A crime counts only if an officer sees it. Two or three walk a beat near every player and look ahead of them; the small map shows how far. They call it in first, which takes 1.4 seconds. Stop them in time, with a disco ball for instance, and nobody knows. Whoever only heard something comes to look and goes back to work.
- **Stars.** One: they want to catch you and never shoot. Two: pistols, and some take other streets to come out ahead of you. Three: barriers across the road you are on, always with a way past. Four: the helicopter. Five: up to ten officers and the best runners.
- **Working together.** All of them know only the last place where one of them saw you (`b.seen`). In a fight they spread out round you and hold their fire when a colleague is in the way. Put the gun away and stand still, and they arrest you instead.
- **Getting away.** Out of sight for 2.5 seconds, they search, each a corner of their own, inside the circle on the map. Stay hidden for 12 to 42 seconds, the longer the more stars, and it is over. Leaving the circle halves the time.

**Playtown.** The ten northern rows of the map. `hangout/venues.js` has thirty-two places, and between them they hold every minigame: stadiums for the ball games, a bar for the quiz, friends' houses for the party and phone games. Each has a building of its own, an arch with its name, a picture on the map and a ring to press the button in. One game opens at once, several open a list. **A new minigame must get a place in `VENUES`;** `test/venues.test.mjs` fails until it has one. The size of the grid is in `cityGrid.js`. New rows are laid after everything else, so that saved shrimps and jobs keep their numbers. Two plots by the Grand Prix House (columns 6 and 7) are still free.

**Gas stations, far shops and secrets.** `hangout/citySpots.js` has all three. Nine Gulp & Go stations fill the boost of whoever is on the forecourt, in about a second, running or on foot. Five shops are each shaped like what they are about: a top hat downtown, a diving helmet in the Featherbones, a toadstool in the swamp, a boot in Sweetgrass and a kettle in Pine Hollow. Each sells four things that no other shop has (`map` in `data/cosmetics.json`, drawn by `render/hatsCity.js`). Both are on the map. Eight secrets are not: each is something to press or a place to dance, gives everybody in the crew something to wear and 150 SB, and all eight together give The Golden Goose and 1,000 SB more. The keepers of the far shops drop hints. The sixth shop, The Almanac, stands on the plaza and sells what the time of year brings; the tree on its roof and the light over the door change with the month. The same shelf is a tab in every garage and clothes shop.

## A look of its own

The things you can do are the same kinds everywhere, but no two hangouts share a drawing. Each kit draws its own lamps, seats, shops, trees, fences, stage, court, ball, net, homes, balloons, bells, goals and so on, and a test compares all of them.

Each one is larger and grander than the last, and each has a wonder you see from far away. None of them stops at an empty plain: `border` in the kit draws what lies past the last step you can take, such as a reed bed with water and willows behind it at The Lily Pad, and a horizon beyond that. The far part is left out for a camera high above it.

## Pirate radio

Radio Barnacle comes on a few seconds after you walk in from a campaign race, with the words in a box at the top. `src/story/pirate.js` has all the lines and decides what is news: `noteRace` keeps the facts of the last race in the save (`save.radio`: result, gap, walls, overtakes, the rivals you keep meeting, a new best fish), and `broadcast` puts a show together from an opening, the news, one or two remarks, an advert and a goodbye. Every remark is written twice, with names and numbers and without them; the second is what was recorded. `src/story/pirateShow.js` puts it on the air, and waits while somebody is in a conversation. It is off in a LAN campaign, and can be switched off in Options.

## Friends and nemeses

`src/game/bonds.js` holds the rules, `src/game/bondTalk.js` the words of the eight tempers. There is no screen in either.

- Every bird somebody has talked to, punched, shot at or raced closely is remembered in `save.bonds`: a temper, its own morale (0 to 100), how it feels about each player (-100 to 100), up to eight memories, and a story it tells in three parts.
- What you do to one bird changes that bird and nobody else. A friend can tell you the weak spot of a nemesis, but nothing passes from one bird to another. Keep it that way: it is what makes this a design of its own.
- The neutral bar fills from the center. The friend end is +55 and the nemesis end is -100. Each player sees their own green hearts and red skulls on the radar and race maps. The nearest offscreen bird of each kind stays on the rim.
- At -100 a bird becomes a nemesis, three at a time at most. It gets a title from what happened, marks that can be seen, a rank that rises when it beats you, and a weak spot: a loud honk, somebody right behind, or being passed. Beaten often enough it offers peace, and an old nemesis makes a good friend.
- `hang.js` runs the talks, `bondHUD.js` draws them, `HangSession.js` points the camera. `hangout/menu.js` spends the money, starts the challenge race and shows the page "Friends and nemeses".
- The option "Friends and nemeses" is On, Friends only (nobody turns into a nemesis) or Off. On a LAN the host's choice counts, and there are no challenge races.

### In races and careers

- Campaign races: `runnersFor()` picks who takes a place on the grid, always the same for the same race. `raceFilm.js` shows them before the start and after the finish.
- Seasons, careers and tours of all six sports: `src/party/careerFoe.js`. `S.guest` says who has moved in and into whose place. A nemesis comes first, then a friend, and in a career else the rival the career came with. Before a match against them there is a word to be had (`createFaceOff`), and what you say moves their morale, which moves how well they play. A nemesis you would not meet again soon asks for a trade, twice a year at most. Switched off, the place goes back to whoever had it.
- Car races: `behindWheel()` gives one computer car to somebody you know.
- `test/bonds.test.mjs` and `test/career-foe.test.mjs` check the rules.
