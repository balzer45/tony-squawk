# 3. Track generation

`generateTrack(seed, options)` returns the same track every time, on every computer (it uses `src/core/steady.js` for that; see [LAN](7-lan.md)). Share codes look like `VOLCANO/PINK-LAGOON-1`, with `/RALLY` for a point-to-point stage and an art style, such as `/OPART`, when it is not the map's own. Each feature draws from its own random stream (`rng.fork('ramps')`), so changing one never reshuffles the others.

## Lap length

A word such as `/40S` in the code asks for a lap of about 40 seconds (a stage, with `/RALLY`). `LAPS` in `library.js` lists the lengths, from 20 to 120 seconds. Left to the seed, `lapFor(seed)` picks: 40 seconds for one seed in three, the rest spread from 20 to 90. Every road with a length also has giant moments. A code without one makes exactly the road it always made; quick race calls those the old roads. Drift trials stay on them, because their targets were set there.

`lapTime()` in `src/track/moments.js` estimates a lap from the bends. In about 250 computer races the measured laps came out within a few percent of the length asked for, on average.

## Giant moments

One a lap, so that it stays special; two from 80 seconds up, at least a quarter of a lap apart. A cannon or a waterfall changes the height of the road, and the rest of the lap gives that back little by little. `src/track/moments.js` plans them as plain data on the track (`track.moments`), `src/render/moments.js` draws them in the colours of the map.

Every moment belongs to one world (`home`), so what you meet in one world you meet nowhere else. `giantsOf(biome)` lists them.

| World | Its giants |
|---|---|
| Neon Salt Flats | Beam (a mothership takes you up), ribbon (the road ripples through the air) |
| Tropical Boardwalk | Loop, twister (a waterspout) |
| Volcanic Lagoon | Leap over a crater, eruption (through the split mountain) |
| Concrete Jungle | Wall (the road on its side), topple (a tower falls over it) |
| Frozen Marsh | Slide down a flume of ice, the abominable flamingo (a giant at the end of a straight who hurls snowballs at you) |
| World on Fire | Meteors, phoenix (it flies ahead and lights the way) |
| World War Two | Cannon, dam (it bursts over your head) |
| Lost Temple | Falls, over a waterfall; boulder (it rolls on a track above yours) |
| The Lucky Strip | Roulette (once round the wheel), pinball (off three bumpers in the air) |
| Cloud Kingdom | Isles, from one to the next; rainbow (over it on foot) |
| Haunted Swamp | Hands out of the ground, overturn (a graveyard the other way up) |
| The Toy Room | Striders walk over you, dominoes |
| Blossom Valley | Corkscrew, dragon |
| The Sunken City | Parting, between two walls of water; gulp (through a whale) |
| Moon Base | Orbit round a planet, assemble (a road that builds itself) |
| The Clockwork Works | Climb, hammers |
| Candy Kingdom | Dive, doughnuts (through the holes) |

The later ones are drawn in `src/render/giants.js` and `giants2.js`. One that follows the player (phoenix, boulder, dragon) follows the nearest player at that screen; it is only a picture and touches nobody. The abominable flamingo is the exception: `src/track/yeti.js` holds his rules (who he aims at, where each ball lands, how rivals dodge), `src/render/yeti.js` draws him, and `test/gfx-yeti.js` films him. A new shape for the road is one line in `RIDES`: where its middle goes, and how it rolls.

- **Flights are fair.** `overGap()` is the hole in the road. At the lip `touchMoments()` finds the hop and `soar()` launches the bird; gravity and forward pull are set so that everybody reaches the far side, however slow. Steering still works in the air. A reset over a gap puts you on the run-up.
- **Curled roads are flat to the physics.** `curl()` bends the road, the birds and the camera only when they are drawn, so nobody falls off a loop, and rivals and LAN need to know nothing about it.
- Ramps, zones, split routes, sights and bombs keep clear of a moment.
- Look at any of them: `test/gfx-moments.js`.

## Every world has its own kind of road

The biome sets the limits (length, slopes, surfaces, hazards). Its art style draws the line inside them, and a biome has exactly one. Settings live under `layout` in `data/styles.json`; the outlines are in `OUTLINES` in `TrackGenerator.js`.

| Style | Roads | Time spent bending | Tight bends (under 45 m) |
|---|---|---|---|
| Liquid Light | Long sweeping bends | 42% | 0% |
| Black Light | Fast straights and hairpins | 36% | 22% |
| Rock Poster | Rhythmic scallops, like a poster sun | 69% | 1% |
| Op Art | Right angles around city blocks | 38% | 27% |
| Stained Glass | Straights and sharp kinks | 23% | 13% |
| Outer Space | Vast orbits, S-shaped or single, with two extra ramps and bigger hills | 86% | 10% |
| Inferno | Wild, twisting tongues of flame | 54% | 8% |
| War Comic | Zigzags, like a trench line | 48% | 16% |
| Pop-Up Book | A folded star: long straights to needle points; hills like creased card | 40% | 27% |
| Great Wave | Swell after swell, one enormous curl, a long straight home | 71% | 29% |
| Starry Oils | A spiral into the middle and back out beside yourself, in a bowl | 82% | 10% |
| Mirror Ball | A speedway: two colossal banked ends, twice the usual width | 38% | 0% |
| Deep Reef | A string of bubbles, bend into bend, with one long dive and climb | 60% | 4% |
| Blueprint | A cogwheel, tooth after square tooth | 46% | 32% |
| Woolly World | Fat loops on narrow necks | 89% | 30% |
| Cave Painting | A river winding through a canyon, on flat terraces | 81% | 0% |
| Watercolor | Round a leaf: soft lobes, over long swells | 52% | 3% |
| Crystal | Around the cells of a honeycomb: short straights, sharp corners, one long dive | 33% | 19% |
| Mosaic | Arcs that meet in points, over dunes | 28% | 1% |
| Gilded Deco | One fan behind another, up and down | 43% | 1% |

Measured on six Volcanic Lagoon seeds (bends under 200 m count as bending for the last eight); `npm test` prints the current figures.

Those from Pop-Up Book on draw their outlines and hill profiles in `src/track/outlines.js`. Their shaders are in `src/render/skins.js` and `skins2.js`, their roadside in `styleProps.js`, `landProps.js` and `freshProps.js`.

**Original roads.** `/CLASSIC` gives exactly the road a seed made before styles had a say. Quick race offers it as Road shape: Original. Older saves have their best times and favorites moved to `/CLASSIC` codes once, marked by `layouts: 2`, so every time still belongs to the road it was set on.

## Pipeline

1. **Control points.** 8 to 16 points around a stretched ellipse with random radius. This is the outline for Liquid Light and `/CLASSIC` roads. Op Art walks the outline of random city blocks, which gives true right angles, and rounds each corner into an arc. The other styles draw their own outline, turned to a random angle and sometimes mirrored, and skip step 2.
2. **Spline.** Closed centripetal Catmull-Rom (α = 0.5), which cannot loop or cusp inside a segment.
3. **Even spacing.** Resample to one point every 2 m, so index × 2 m is distance along the track.
4. **Relax tight bends.** Wherever curvature exceeds 1/minRadius, pull points toward the midpoint of neighbours 6 samples away, up to 500 passes. Gentle bends are untouched.
5. **Clearance check.** Any two points more than 66 m apart along the road must be at least 44 m apart in space (50 on Salt Flats). A spatial hash keeps it fast. This is stricter than a crossing test, so passing it rules out self-intersection.
6. **Retry** with the next sub-seed if anything fails, up to 300 times. Most combinations of style and biome average 1 to 3 tries. Salt Flats with Liquid Light or Outer Space average about 7.
7. **Smooth.** Eight light filter passes remove the sawtooth that resampling leaves in the curvature.

## Hanging features on the line

| Feature | Rule |
|---|---|
| Start | Straightest stretch, rotated to s = 0 |
| Elevation | Five periodic sine waves, scaled down until the steepest slope is legal |
| Width | Periodic noise plus one or two bottlenecks on straights |
| Banking | 7 × curvature, capped at 0.24 rad, blurred |
| Split route | A long bend wide enough to hold an island. The inside alley is 4.6 m, shorter, with two boost pads |
| Ramps | 16 m long, 1.3 to 2 m high, only with a straight approach and landing |
| Surface zones | 50 to 150 m, never on ramps or the start |
| Patches, pads, geysers | Placed clear of ramps and islands |
| Rally | Cut the last 16% from a longer loop, which leaves an open road |

Split routes fork **within** the road corridor. They are not separate roads across the infield.

## Track space

Everything works in (s, d). One `Track` object answers for physics, AI, mesh and minimap:

```
project(x, z)    nearest sample within ±20 m of the last known s, refined 3 times
heightAt(s, d)   = y(s) + d · tan(bank) + ramp(s)
surfaceAt(s, d)  shoulder, else patch, else zone
islandAt(s)      island centre and half-width, or null
```

Searching only near the last known position means nobody can gain a lap by cutting the infield.

## Mesh

For each 2 m step, extrude a cross-section: embankment, barrier, 6 m run-off, kerb, eight lanes, and the mirror image. Heights come from `heightAt`, so what you see is what you hit. Each vertex carries (s, d, surface kind, half-width) and the shader paints patterns from that. The whole track is one draw call.

## Biomes

| Biome | Shape | Hazards | Props | Weather | Art style |
|---|---|---|---|---|---|
| Neon Salt Flats | 50 m bends, up to 3 km, flat | Sand | Neon arches, lava lamps, crystals | Fireflies | Black Light |
| Tropical Boardwalk | 26 m bends, up to 3 ramps | Lagoon pools | Mushrooms, daisies, palms | Petals | Liquid Light |
| Volcanic Lagoon | 17% slopes | Geysers, mud | Volcanoes, crystals | Glowing ash | Rock Poster |
| Concrete Jungle | Right angles, two alleys | Puddles | Op-art towers, billboards | None | Op Art |
| Frozen Marsh | 34 m bends | Ice, snowbanks | Peppermint pines, crystals | Snow | Stained Glass |
| World on Fire | 30 m bends, 15% slopes | Lava pools, ash, fire fountains | Burning opera houses, columns, braziers, charred trees | Firestorm | Inferno |
| World War Two | Zigzag, some mud and hills | Bombs, strafing planes, a tank | Tank traps, splintered trees, ruins, crates | Embers | War Comic |

Geysers erupt for 1.1 s every 4 to 6.5 s and bubble for 0.9 s first. They throw you up at 9.5 m/s and cost 12% speed.

**Prop placement:** pick random spots in the bounds plus 170 m, reject any closer to the centreline than the prop's gap (27 m for small ones, 62 m for volcanoes), keep large props apart, stop at 420. Each prop type is instanced.

## Sights

`src/track/wonders.js` plans them from the track's seed and `src/render/wonders/` draws them, so the same code always gives the same sights. Each biome has its own set.

| Part | What it does |
|---|---|
| Passages | Sections you race through: neon hoops, a giant wave, ribs, an ice cave, an opera house |
| Landmarks | Giants beside the road, always clear of it |
| Launchers and rings | Throw you up through a line of rings. Sized to land before the next sharp bend |
| Movers | Hazards that cross the road on a fixed path. Rivals dodge them |
| Fauna | What flies, swims or hangs in the sky |

Original roads get scenery only. Nothing regular passes overhead more often than every 20 m, or it would strobe. `test/bench.js` measures frame rate and strobe for any map.

## True shortcuts

The word `/SHORTCUT` in a share code adds a second road across the infield, if there is room for one. `src/track/shortcut.js` finds the place, draws the road and holds the rules. One road is offered in the menus (`SHORTCUT` in `library.js`); any other code is untried.

- **Two laps.** `track.cuts[0].road` is a whole lap of its own: the main road up to `s0`, the shortcut, and the main road again from `s1`. So rivals look ahead along it like along any road.
- **Which road a bird is on** is `f.via`: 0 for the main road, 1 for the shortcut. `roadOf(track, f)` gives the road, and `f.s` and `f.d` belong to it. Ask `roadOf`, never the track itself, whenever you use a bird's `s`.
- **Mouths.** Where the two overlap, `takeWay()` puts a bird on the road it is deeper inside, so there is no edge to hit between them. The main road is laid flat there, and the barriers, kerbs and Christmas lights leave a gap (`openAt`).
- **Distance.** `progress()` turns a place on either road into metres of the main road. `dist`, laps and ranking use only that. Going back and forth through a mouth earns nothing.
- A shortcut never skips a giant moment, and its mouths keep clear of ramps, pads and everything else on the road.

## World War Two

`src/track/war.js` holds the rules, `src/render/war.js` draws them. Two flamingo armies, pink and blue. No real flags, insignia or gore.

| Part | What happens |
|---|---|
| Bombs | The road is divided into stretches of about 74 m, and each gets a bomb every 9 to 13 s, sometimes three in a row. A red target shows for 2.6 s first. A hit throws you up; the crater slows you for 6 s |
| Strafing planes | Red dashes mark the lane 1.6 s ahead, then bullets run 290 m along the road. A hit costs about a quarter of your speed, once per run |
| Dogfights | Three pairs overhead. The one in front goes down in smoke, always clear of the road |
| Trenches | Both sides, wherever there is open ground. Birds duck, pop up, fire and lob grenades over the road. Scenery only: they cannot hit you |

Nothing lands in the first 7 s. Everything that can touch a racer is worked out from the track's seed and the race clock, so LAN computers agree without sending anything, and rivals can look ahead: `takeCover` weighs every lane and picks the safest. In the tests they are hit about a third as often as a bird that never looks up.

Smoke and the BOOM! stars shrink away from any camera that comes close, so a blast never hides the road. Original roads (`/CLASSIC`) get the scenery without the bombs.

## Grand Tour

`TOUR/SEED/ALL` is five to seven rally stages in a row, dealt from all twenty-two maps, no two of which look alike (`/WORLDS` deals from the first seventeen), with one giant moment in each. `/WILD` in its place deals from the first seven maps only, as tours did before 0.59.0, and `TOUR/SEED` is that without giant moments, as before 0.55.0. `planTour(seed)` in `library.js` deals out the biomes and art styles, no two alike; `joinLegs()` in `src/track/tour.js` strings the finished stages together.

`TOUR/SEED/BY-SALT-DAWN-BAZAAR` goes through the worlds it names, in that order, at most seven. The runs of the Grand Tour quest are made this way (`4-campaign-and-data.md`).

- Each leg is an ordinary track with its own coordinates. A bird has a `leg`, and its `s`, `d` and position belong to that leg. Only `dist` runs on through the whole tour, so ranking and the finish work as in any race. Ask `roadOf(track, bird)` for the road a bird is on, and `together(a, b)` before two birds affect each other.
- `takePortal()` moves a bird at the end of its leg to the start of the next: same share of the road's width, same height above it, same speed, turned to the new road.
- The way through takes `WARP` seconds (2.3), the same for everybody. `startWarp()` holds the bird, `inWarp()` lets the time pass and then calls `takePortal()`. Nothing can touch it on the way, and birds in the jump keep the order in which they went in (`farOf`).
- During the jump the pane shows `src/render/warp.js`: a tunnel of light that turns from the old world's colours into the new one's, with the next world growing at the far end. It has the same picture as the portal, so coming out is seamless. The sounds are `lightspeed()` and `burst()` in `Audio.js`. With calm visuals there is less zoom and no roll.
- On screen every leg is a `World` of its own, all built before the start (about three seconds). Each split-screen pane draws the world its player is in, in that world's colours, so four players in four worlds cost no more than four in one.
- A portal shows the lightspeed tunnel behind it, drawn by the pane's own camera (`Session.peek`, `Warp.peek`), so running in changes nothing. The far end of the tunnel is a real hole: the next world is drawn first, from the exact place, direction and camera the race will go on with (`Warp.enter` asks `takePortal` for them), and the tunnel is laid over it (`Warp.over`). Nothing on the way is a picture, so nothing jumps.
- Look at any spot with `test/tour-look.js`, and run `tour('SEED')` in `test/tour-strobe.js` for the strobe check at every portal.

## Adding a biome

A bare seed such as `PINK-LAGOON-1` picks its own biome. World on Fire was added later and takes one seed in six; World War Two then took one in seven. Every other seed keeps the biome it always had. The ten maps of 0.59.0 never turn up from a bare seed; only `Any map` and the tours deal them, so no old seed changed. Do the same for the next one, in `library.js`.

Add a block to `data/biomes.json` with generator limits, five ink colours, lights, props, weather and a home `style` from `data/styles.json`. No code needed unless it uses a new prop. Its sights go into `WONDERS` in `src/track/wonders.js`; `test/gfx-lands.js` puts all of them on one page to look at.

The ten of 0.59.0 have their sights in `src/render/wonders/lands.js` and `giants.js`, and their roadside in `src/render/landProps.js`. The five of 0.101.0 have theirs in `src/render/wonders/fresh.js`, `src/render/giants3.js` and `src/render/freshProps.js`; `test/gfx-worlds.js` shows worlds and giant moments side by side.

| Map | Key | Home style | Giants |
|---|---|---|---|
| Lost Temple | `temple` | Oils | Ziggurat, plumed serpent, stone king |
| The Lucky Strip | `casino` | Mirror ball | Roulette wheel, slot machine, dice |
| Cloud Kingdom | `clouds` | Pop-up book | Castle, sky ship, moon swing |
| Haunted Swamp | `swamp` | Blacklight | Mansion, pumpkin, grabbing tree |
| The Toy Room | `toys` | Wool | Tin robot, rocking horse, ring stacker |
| Blossom Valley | `blossom` | Woodblock | Paper dragon, teapot, nine-tier tower |
| The Sunken City | `sunken` | Reef | Palace, sea aunt, galleon |
| Moon Base | `moon` | Outer space | Rocket, Earth, big dish |
| The Clockwork Works | `works` | Blueprint | Clock tower, engine, cuckoo clock |
| Candy Kingdom | `candy` | Liquid light | Cake, sundae, gumball machine |
| Dawn Canyon | `dawn` | Cave painting | Mammoth, long necks, egg nest |
| The Giant Garden | `garden` | Watercolor | Snail, daisies, watering can, mill |
| Crystal Deep | `cavern` | Crystal | Split stone, gem wheel, crystal queen |
| The Lantern Bazaar | `bazaar` | Mosaic | Camel, wishing lamp, blue domes |
| The Gilded Heights | `metro` | Gilded deco | Sun tower, gramophone, bird with a globe |
