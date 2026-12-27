# 4. Campaign and data

## Structure

Five leagues, 80 races. Each league has three cups of 3 to 5 races, a drift trial, an elimination race, a rally stage and a boss.

| League | Field | Pay | Boss |
|---|---|---|---|
| Backyard Pond | 8 | ×2 | Old Greg Heron |
| Regional Marsh | 8 | ×2.7 | Swampy Joan |
| National Lagoon | 9 | ×3.5 | Duke Pelican |
| World Grand Prix | 10 | ×4.4 | Contessa Crane |
| Apex Avian Championship | 10 | ×5.6 | Disco Phoenix |

Finish in the top 3 of two cups to face the boss. Beat the boss to open the next league. Points are 15, 12, 10, 8, 6, 5, 4, 3, 2, 1. Repeating an event generates fresh tracks and rivals.

World on Fire appears in the last cup of leagues 3, 4 and 5, the league 5 elimination, and the final boss.

| Mode | Rule |
|---|---|
| Circuit | 3 laps |
| Boss duel | You against the boss; any player can win it |
| Drift trial | Reach the target score before time runs out. |
| Elimination | Last place is out each lap until one is left |
| Rally | One run, start to finish |

Drift score per second = speed × slip angle × (1 + tier).

## Two to four players

Players drop in or out from the race board or the pause menu, in order: 2, then 3, then 4. Each takes a rival's place, so fields stay the same size. Mid-race, they take over the rival nearest player 1; if they leave, a rival brain finishes for them. Duels and drift trials have nobody to take over, so there they join from the next event.

- **Versus:** separate championship points.
- **Co-op:** players pool points as Flamingo Squad against rival teams of the same size.

Each player has their own wallet, upgrades and look. Whoever joins is asked which flamingo they are, and whether they want to catch up with somebody in the party: money until their career earnings match, and that player's level.

## Pay (Shrimp Bucks, before the league multiplier)

| Item | Amount |
|---|---|
| Finish 1st to 10th | 300, 240, 200, 165, 135, 110, 90, 75, 65, 55 |
| Podium | 100, 60, 30 |
| Fastest lap / clean run | 50 / 60 |
| Overtakes | 10 each, up to 100 |
| Drifting | score ÷ 12, up to 150 |
| Boss win / drift target | 400 / 250 |
| Cup 1st, 2nd, 3rd | 500, 300, 150 |

An overtake counts once held for 0.6 s, so trading places side by side earns nothing. XP is 80% of pay plus 40. Level = floor(√(xp / 220)) + 1 and gates cosmetics.

## Upgrades

Five upgrades with 50 levels each: Engine, Grip, Aero, Boost and Balance. Every level lifts everything its upgrade is about, and the garage lists each attribute with what it is now and what the next level makes of it (`src/game/attributes.js`, worked out from the physics). Level 1 costs 170, level 50 costs 13,100, one upgrade 242,500 and everything together 1,212,500.

What a flamingo wears for them is made of the 25 pieces below, ten looks each: every level fits one more piece or swaps one for the next better (`src/core/parts.js`). Until 0.101.0 these pieces were upgrades of their own. `cleanPlayer` pays back what somebody spent on them, once, and `p.refund` says how much until they have been to the garage.

| Group | Part | Improves |
|---|---|---|
| Engine | Legs & Tendons | Top speed and acceleration |
| Engine | Thighs | Harder launches |
| Engine | Hip Gearbox | Quicker gear changes |
| Engine | Racing Heart | Top speed |
| Engine | Tail Propeller | Acceleration and a touch of top speed |
| Grip | Webbed Feet | Grip, drift control, off-road |
| Grip | Toe Claws | Sharper steering |
| Grip | Heel Rudders | Keeps your speed through slides |
| Grip | Mud Flaps | Less drag in snow and mud |
| Grip | Drift Skids | Tighter drifts that start sooner |
| Aero | Wings | Downforce, air-brake, glide |
| Aero | Head Crest | Slipstream kicks in sooner and pulls harder |
| Aero | Neck Cowl | Streamlined for top speed |
| Aero | Air Brakes | Shorter stopping distance |
| Aero | Glide Fringe | Longer, floatier jumps, and steering in the air: up to 2.4 times as quick, and twice as far to the side on the big flights |
| Boost | Diet & Lungs | Boost tank, drift charge, boost power |
| Boost | Nitro Pipes | Faster nitro |
| Boost | Fuel Gullet | Nitro lasts longer |
| Boost | Spark Plumes | Drifts charge faster |
| Boost | Shoulder Scoops | Stronger bursts and boost pads |
| Balance | Knees & Ankles | Bumps and heavy landings |
| Balance | Ankle Springs | Softer landings |
| Balance | Spine Plates | Steadier over bumps |
| Balance | Belly Gyro | Grip, and faster drift turns |
| Balance | Counterweight Belt | Climbs hills faster |

Exact strengths are `perLevel` (levels 1 to 25, a fifth of it each) and `more` (26 to 50) under `pieces` in `data/upgrades.json`. A test checks that every level improves something, leaves nothing of its upgrade out and worsens nothing.

Upgrades never change what a flamingo wears. They only train its body: `buff()` in `src/core/parts.js` turns the levels into a number from 0 to 1, and `FlamingoModel` draws the muscles into the torso (`trained()`) and makes the thighs, calves and neck stronger. The same goes for rivals. In Quick Race everyone's **stats** match the league.

## Two kinds of money

Shrimp bucks (SB) pay for upgrades, sequins for everything you wear. `sequinsFor()` in `src/game/Campaign.js` says how many sequins come with a payment: half as many as bucks in races, just as many in party games and hangouts, none for selling fish. A save from before 0.105.0 starts with as many sequins as it had bucks, up to 20,000.

## Cosmetics

160 items: 40 feather palettes, 30 eyewear, 20 pairs of shoes, 25 decals, 20 wing trails and 25 victory dances. Levels unlock them up to level 24. Buying all of them costs about 197,000 sequins, more than a campaign pays, so there is always something left to dress up for.

## Garage previews

Highlighting an item puts it on the bird: cosmetics, trails, dances, and the piece the next level of an upgrade brings. This works for items that are locked or unaffordable too. Cosmetics take two presses to buy; moving away cancels. Nothing is spent or saved by looking.

## Rivals

Every rival is generated: a name from parts in `data/ai.json` and a face and body from the flamingo creator, dressed from the shop. A race key always gives the same field. Bosses are fixed; see `src/story/cast.js`.

Each rival thinks 8 to 55 times a second depending on league, then holds that decision.

1. **Line:** swing wide, clip the inside, unwind. The aim point is pushed out by κ·L²/8 so the path meets the apex rather than cutting it.
2. **Braking:** for 16 points over the next 90 m, `v² ≤ grip · skill · radius + 2 · a · distance`.
3. **Traffic:** tuck in for a tow, or move to whichever side has more room.
4. **Hazards:** dodge patches and geysers due to erupt; choose alley or main road once per lap.
5. **Drift:** look 130 m ahead and work out how long a slide would stay on the road, stopping short of ramps, sharp crests and the next bend the other way. Start if that is long enough for a boost. Hold for the next tier while it is in reach, and let go once the rest of the bend can be taken at boost speed. Each bend is one decision: league drift skill, plus or minus the archetype's taste for it.

| Archetype | Drifts | Corners | Straights | Nitro |
|---|---|---|---|---|
| Aggressive Drifter | Always | 0.97 | 0.99 | Whenever full enough |
| Speed Demon | Least | 0.88 | 1.03 | Straights |
| Technical Runner | Often | 1.06 | 0.985 | Corner exits |
| Draft Hunter | Often | 0.96 | 1.00 | Saves it for the last lap |

**No cheating.** Rivals use the same physics and upgrade parts as players. Heat changes how well they drive and what they can afford, never the physics. Catch-up within a race is limited to 3% of corner speed and 2% to 5% of throttle ceiling, is zero within 25 m of the leading player, and never moves anyone.

**Rivals go shopping.** They buy from the same price list as you, with a budget set when an event starts:

`budget = (league budget × (1 − follow) + average player garage value × follow) × (0.70 to 1.15, by heat)`

Each rival gets up to 18% more or less, and each archetype buys its favourite upgrades first. Upgrades bought mid-cup are therefore an edge until the next event. A full garage always beats the field's.

**Difficulty.** `save.level` picks one of `LEVELS` in `Campaign.js`: Adaptive (the default, and what every older save goes on with), Mellow, Easygoing, Groovy, Wild and Far Out. Adaptive follows `save.heat`; the others pin the heat and the share of the usual parts rivals can pay for, and there a boss does not ease off after a loss. It is asked when a campaign begins and can be changed on the race board, in the hangout and in the pause menu, by the host on a LAN. It counts from the next race, also in the middle of a cup.

**Heat.** `save.heat`, -0.65 to 1.2, is how hard rivals try on Adaptive. It starts at 0.25. Winning by more than an eighth of a lap adds 0.14, a close win 0.02 to 0.07; third place takes a little off, and a bad result up to 0.16. Each value below slides from its cool end (0) to its hot end (1) with it, and goes on below the cool end after a run of bad days. Quick races and LAN races have three levels (`RIVALS` in `Campaign.js`): Chill at -0.65 with 40% of the usual parts, Groovy at 0.3, Wild at 1 with 15% more. A Chill winner needs about a quarter more time than a Groovy one. Saves from before heat start between 0.35 and 0.70, by the share of events won.

| League | Corner skill | Drift skill | Pace | Reaction | League budget | Follow |
|---|---|---|---|---|---|---|
| 1 | 0.58 to 0.95 | 0.70 to 1 | 0.89 to 1.02 | 0.18 to 0.05 s | 1,200 | 60% |
| 2 | 0.65 to 1.00 | 0.80 to 1 | 0.91 to 1.02 | 0.15 to 0.05 s | 6,000 | 65% |
| 3 | 0.72 to 1.05 | 0.86 to 1 | 0.93 to 1.02 | 0.12 to 0.05 s | 14,000 | 70% |
| 4 | 0.77 to 1.10 | 0.92 to 1 | 0.94 to 1.02 | 0.09 to 0.05 s | 28,000 | 72% |
| 5 | 0.84 to 1.11 | 1 | 0.96 to 1.02 | 0.06 to 0.05 s | 50,000 | 75% |

**Bosses** follow the whole of your garage, with an `edge` in parts and a `sharp` step in heat that make Greg the easiest and each one after him harder. Every loss to a boss takes 0.2 off his heat, for him alone, until you win; a rematch after that is at full strength.

### Birds you know

`save.bonds` is described in [9. Hangouts](9-hangouts.md#friends-and-nemeses). `startEvent()` gives them a place in the field, `afterRace()` books what the race meant to them, and `nextDay()` moves their morale on.

## Balance, measured

`node test/play-campaign.mjs <start skill> <end skill> [all]` plays the campaign with a stand-in driver.

| Driver | Pond | Marsh | Lagoon | World |
|---|---|---|---|---|
| 0.62 → 0.80 | 1 | 3 | 2 | 3 |
| 0.75 → 0.92 | 1 | 3 | 1 | 3 |
| 0.90 → 1.00 | 1 | 3 | 1 | 4 |

The table is the number of tries each boss took. Tried on its own with four garages each, the last boss took 1 to 5 tries for drivers from 0.7 to 1.15. All of them came through in 70 to 100 races.

At heat 0.7 the strongest stand-in beats the five bosses in 15, 13, 12, 11 and 5 of 16 races. Before heat it beat every boss it met, by a third to half a lap, and won every cup race in leagues 1 to 3.

The stand-in drifts as well as a top rival. Drifting is what wins the late game: rivals drift about a third of the time, and nearly nine in ten of those drifts earn a boost.

These are computer drivers. Heat is there because real players differ from them.

## Save format

Three slots in `localStorage`, saved after every race and purchase, with a text code for backups.

Flamingos have a list of their own, up to 30, shared by all slots (`src/game/flock.js`, key `flamingo-gp/flock`, on disk `flamingos.json`). The four `players` of a slot are working copies with the same `id`. Every save copies them to the list; opening a slot takes the newer of the two. A backup that is restored never writes over a flamingo that has moved on since: it comes back as another one.

```json
{
  "version": 1, "updated": 0, "crew": 1, "team": "versus", "champion": false,
  "players": [{
    "name": "Player 1", "bucks": 520, "earned": 520, "xp": 456, "joined": true,
    "upgrades": { "engine": 3, "grip": 1, "aero": 0, "boost": 0, "balance": 0 },
    "owned": ["eyewear:hearts"],
    "look": { "palette": "pink", "eyewear": "hearts", "shoes": "none", "decal": "none", "trail": "rainbow", "dance": "hop", "form": { "neck": 0.4, "eyes": "cat", "cBody": "#3b5fa8" } }
  }],
  "events": { "pond-cup1": { "runs": 1, "best": 2 } },
  "active": { "id": "pond-cup2", "run": 1, "race": 1, "field": [], "points": { "P1": 15 } },
  "layouts": 2,
  "story": { "seen": { "prologue": 1 }, "picks": { "greg": "a" }, "runs": 0, "crib": null, "pending": null },
  "records": { "BOARDWALK/POND-CUP1-1": 26.22 },
  "favorites": ["BOARDWALK/POND-CUP1-1"]
}
```

`look.form` is the created flamingo: sliders within the reach `rangeOf` gives each one (so every bird keeps long legs, a long neck and a hooked beak), patterns and other kinds by name, colours as hex. Only what differs from standard is stored, so older saves load unchanged. `src/core/form.js` lists every slider and drops anything it does not know. Shape never changes how a bird performs.

`crew` is the number of players, 1 to 4; `players` always holds four. Older saves with `p2`, or with the 25 old upgrades, still load; what those cost is paid back. `heat` is how hard rivals try. `active.budget` holds the rivals' budget for a running event. Storage keys and backup codes still say `flamingo-gp` and `FGP1`, the game's old name, so existing saves keep working.

`normalise()` checks every load: bad numbers reset, unknown fields drop, and saves from a newer version are refused rather than damaged.

## Longer campaign, from 0.23.0

There are ten leagues, each with its own hangout. The first five chapters are unchanged. Chapters 6 to 10 follow the road on from there. Old saves keep everything and carry on.

## Pep's hints

`src/game/hints.js` watches the players of every flamingo race (`RaceWatch`) and keeps what stood out in their last ten races in the save (`p.pep`). `WATCH` lists what she looks for and which upgrades help, best first; `test/hints.test.mjs` checks against the physics that each named upgrade really changes that thing. A pattern in three of the last five races brings her out every third race at most; without one she waits six. The same hint rests for five races. Bought upgrades do not count in quick races, so there she talks about the driving. She appears only on the results, and only for a player who has lost (`lost`). Options has `pep` (on or off) and `pepVoice` (cards without the voice). Her words are in `src/story/pepTalk.js`, her card in `src/ui/pep.js`.

## The storyteller

Pemberton Plume (`src/ui/teller.js`, words in `BEFORE` and `AFTER` of `src/story/guide.js`) opens every scene and sums up the big ones. He sits beside the text box and looks out of the screen, and he speaks to the person playing: he says "your flamingo" and never uses a name the player chose, so one recording fits everybody. Nobody in a scene sees or hears him. He has the voice of the narrator, so his lines are recorded under `narrator`.

## The Grand Tour quest

When the last race of the story is won, Marguerite Wayward unrolls her map: five sheets with four runs each, and one great run at the end, through all twenty-two worlds. It is on the race board, under **The Grand Tour**.

- The runs are plain data in `src/game/atlasPlan.js`. `ATLAS` looks like one more league, which `findEvent` also knows, but no tab shows it. Its rivals are as good as those of the last five chapters, sheet by sheet.
- The rules are in `src/game/atlas.js`: `atlasOpen`, `sheetOpen`, `runOpen`, `passed`, `nextRun`, `clears`, `reward`. The first three runs of a sheet are open at once. Two of them bring out the duel, and winning the duel opens the next sheet.
- Before 0.111.0 every one of the last five chapters had a Grand Tour of its own. Those five are now the first run of each sheet, with the same ids, so nobody lost a result.

| Kind | What it wants | Where it lives |
|---|---|---|
| `race`, `final` | the podium | an ordinary tour; in the great run everybody is somebody you have beaten |
| `stamps` | `need` golden stamps and the finish | `stampsOf` and `touchStamps` in `src/track/quest.js`, drawn by `src/render/stamps.js`. Three in every world, always on the road, never near a jump, a split or a passage. One bird picks them up for the whole crew |
| `doors` | to be through the last door | `doorsFor` and `throughDoor`. Each portal closes behind a certain number, down to three |
| `duel` | to beat Cornelius Crumple | a boss race, which gets easier after every defeat unless the level is set by hand |

Beating Crumple on a sheet brings something to wear, and so does the great run. They carry `quest` in `data/cosmetics.json`: no shop sells them, and they are secret until won. On a LAN every guest takes the reward home (`cleanReward`, `hand`).

`test/play-atlas.mjs` plays every sheet with a stand-in driver. Set `LOOK=1` to see all the results without stopping at a failure.
