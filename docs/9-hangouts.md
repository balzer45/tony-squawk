# 9. Hangouts and fishing

[On a LAN](7-lan.md) everybody shares it. One walkable place per chapter, and the home of the campaign: **Continue campaign** puts you there, and so does every finished event. Chat, upgrades, cosmetics, fishing, a basketball court, an arcade of party games and five lost feathers are around you. The pause page has the **codec**, where every scene seen so far can be watched again. The **race board** opens the whole campaign page (leagues, events, garage, story so far, players) over the hangout; after a race you stand right in front of it. Leagues, cups and unlocks work as before. You go home to the furthest hangout you have travelled to.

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
| `scenery.js` | How each kind of thing is drawn, and each place's flourishes |
| `HangSession.js` | Cameras, talk box, signs |
| `menu.js` | Going in and out, shops, pause, fish log, money. The race board's page is `raceBoard` in `main.js` |

It runs on the party engine (`PartySim`), so up to four players roam in split screen and racing upgrades count. Shops open for whoever pressed the button; the others wait.

## Shops, court and arcade

**Shops** open by talking to the shopkeeper: the last line's button opens the shop, Triangle goes straight there, Circle means not now. A resident with `shop: 'tune'` or `'wear'` is a shopkeeper.

**Sprint** with a click of the left stick, or hold Q or comma. It lasts until you stop, and nobody gets tired. The right trigger works too.

**The court** is a half court with one ball. The hoop stands over the painted key and faces the camp. The rules are the ones in `src/party/hoops.js`: Square shoots, Cross passes; everybody on the court can pass to you or steal from you. The ball goes back if you walk off with it. Your longest run of baskets is remembered.

**The arcade** has a cabinet per party game: 3 at The Lily Pad, then 6, 10, 14, and all 18 at The Last Camp (`games` in `places.js`). A cabinet opens the normal party screens for one game (`visit` in `src/party/menu.js`), with the usual pay, and then puts you back in front of it.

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

`src/party/fishing.js` holds the fish, the rod and the minigame **Gone Fishing**; `fishingSet.js` draws them. A catch goes into the catcher's basket (60 at most). Skipper Gill stands by every pond and buys the lot. Rarer and harder kinds are worth more, and the biggest of a kind is worth about three times the smallest (`fishPrice` in `hang.js`); the fish log shows the range.

Aim, cast, press when it bites, then hold to reel and let go while it pulls. Bigger fish pull longer. Reach casts further and aims faster, balance slows the strain, recharge reels faster.

## Adding to it

A new line goes in `PEOPLE` or `CHAT`; one starting with `>` is the player's. A new object goes in `solids` with a skin from `scenery.js`. `test/hangouts.test.mjs` then checks that nobody stands in a wall, that every feather can be reached without upgrades, and that every line fits.
