# 1. Architecture

HTML5 + Three.js, plain ES modules, no build step. The one dependency is `three`.

**The rule that shapes everything: the simulation never touches the renderer.** `src/sim`, `src/track`, and `src/game/Campaign.js` run in Node, so tests can play the whole campaign without a screen.

## Folders

| Path | Job |
|---|---|
| `src/core` | Maths, seeded random streams, JSON loading |
| `src/sim/tuning.js` | Every handling number and surface coefficient |
| `src/sim/FlamingoPhysics.js` | One bird: engine, tyres, drift, jumps, draft, collisions |
| `src/sim/RaceSim.js` | One race: countdown, laps, ranking, five modes, finish |
| `src/sim/AIDriver.js` | Rival brain |
| `src/track/TrackGenerator.js`, `library.js` | Seed to track; share codes |
| `src/game/Campaign.js`, `Save.js` | Rosters, points, unlocks, pay; save slots |
| `src/game/Session.js` | One race on screen: sim + world + birds + cameras |
| `src/render` | Track mesh and props, flamingo rig, cameras, garage and podium sets, art styles, shaders |
| `src/render/gear.js`, `wardrobe.js`, `dances.js` | Joining small shapes into one mesh; eyewear and shoes; the 25 dances |
| `src/party` | Party mode: rules, arenas, menus. See [6. Party mode](6-party.md) |
| `src/input`, `src/audio`, `src/ui` | Controllers and rumble; synthesised sound; HUD |
| `src/main.js` | Scene manager, menus, frame loop |
| `data/*.json` | Biomes, art styles, campaign, upgrades, AI, cosmetics |

## Class map

```
main.js (scene manager)
 ├─ InputManager ── Rumble x4
 ├─ GameAudio     HUD     TripPost
 ├─ Session ─┬─ RaceSim ─┬─ Track
 │           │           └─ flamingo state x1..10 ── AIDriver (rivals only)
 │           ├─ World (mesh, props, Weather, Particles)
 │           ├─ FlamingoModel, RainbowTrail  (one per bird)
 │           └─ ChaseCamera x4
 ├─ PartySession ── PartySim (same interface as Session, so the frame loop runs either)
 ├─ GarageStage / LineupStage / PodiumStage
 └─ Campaign functions ── save object ── SaveStore
```

A bird is a plain object. Its `human` field is 0 to 3 for a player, or -1. That single field is how a player takes over a rival mid-race and hands it back.

## Scene states

| State (your name) | Enters from | Leaves to |
|---|---|---|
| `menu` (MainMenu) | Boot, any Back | Campaign, quick race, slots, options |
| `menu` + campaign panel (CampaignMap) | Main menu, results, garage | Garage, race |
| `garage` (Garage) | Campaign, results | Where it came from |
| `race` (TrackGen, then Race) | Campaign, quick race, replay | `paused`, `results` |
| `paused` | Options button, Esc, lost controller, hidden window | `race`, menu |
| Controllers | Main menu, campaign, quick race, party, pause | Where it came from |
| `results` (Podium) | 2.6 s after the last human finishes | Next race, replay, garage, menu |

TrackGen is not a visible state: `trackFromCode` runs inside `new Session`, and the last few tracks are cached.

## Frame loop

```
frame(now):
  dt = min(now - last, 100 ms)
  poll input -> players[4], menu
  if racing:
    accumulator += dt * (slow-motion ? 0.3 : 1)
    while accumulator >= 1/120 s:   snapshot; sim.step(inputs); collect events
    view = lerp(snapshot, current, accumulator * 120)
    events -> particles, audio, rumble, HUD messages, camera shake
  for each pane: render scene into its rectangle
  post-process each pane; copy to screen; draw HUD; send rumble
```

A fixed 120 Hz step makes races repeatable and independent of frame rate. If frames stay slower than 45 fps for about a second, render resolution drops a notch; it climbs back after 8 smooth seconds.

## Split screen

One renderer, one scene, one scissored pane per player. Each player has their own camera, field of view, shake, mode and HUD clip region. `src/render/backend.js` is the only place a renderer is made. It still makes a `WebGLRenderer` by default; `?gpu=webgl|auto|webgpu|nodes` choose one, and the choice, the Three revision and the WebGPU adapter are written to the page log with a `[gpu]` prefix (which the desktop app puts in `tony-squawk.log`). `auto` becomes WebGPU once the default is turned over (Phase 6 of the migration); every art style now has a node twin (`src/render/tsl/skins.js`, `skins2.js`, `skinsSky.js`), so a `WebGPURenderer` no longer draws any world's ground black. Asking for `webgpu` before the flip says why it stayed on WebGL, and `nodes` installs Three's node bridge on the WebGL renderer so TSL materials can be checked. The factory also reports `drawing`, the backend actually in use, which is `webgl` when a `WebGPURenderer` has fallen back to its WebGL 2 backend. The hidden `?gpu=probe` page reports WebGPU capability and proves the bridge draws; see `WEBGPU_MIGRATION.md`.

| Players | Layout |
|---|---|
| 2 | Top/bottom or side by side, set in Options |
| 3 | Quarters. The spare one shows the whole track and the running order |
| 4 | Quarters |

Measured on the development Mac at 1536 × 1152, 8 birds: 7 ms a frame for one player, 8 for two or three, 11 for four. World on Fire is the most expensive: 12 for four. 60 fps allows 16.7.

- Camera yaw follows the direction of **travel**, not the beak, so drifts swing the bird across the frame.
- Vertical FOV = base (60, or 46 in a very wide pane) + 13 × speed/48 + 11 while boosting.

## The 1970s look

All in `psychedelia.js`. Every shader shares one set of uniforms: time, intensity, a style number, and a five-colour ink wheel supplied by the biome.

| Style | Look | Home biome |
|---|---|---|
| Liquid Light | Oil-on-water sky, soft ribbons, melting edges | Tropical Boardwalk |
| Black Light | Fluorescent lines on velvet | Neon Salt Flats |
| Rock Poster | Flat ink, drawn outlines, dot screen | Volcanic Lagoon |
| Op Art | Black and white illusions, one accent colour | Concrete Jungle |
| Stained Glass | Leaded panes, lit from behind | Frozen Marsh |
| Inferno | Airbrushed flame sky, eclipsed sun, glowing cracks, hot-rod flames along the road | World on Fire |
| War Comic | Ink outlines, dot print, speed rays, clouds like cut paper | World War Two |
| Outer Space | Stars, craters, nebulae; kept sharp to the edges, with no melt, echo or split colours | Moon Base |
| Cave Painting | Ochre, soot and charcoal on rock, animals drawn on the sky | Dawn Canyon |
| Watercolor | Wet washes with dark edges, paper showing at the rim | The Giant Garden |
| Crystal | Facets that hold light, glowing seams | Crystal Deep |
| Mosaic | Glazed tiles, eight-pointed stars, lantern light | The Lantern Bazaar |
| Gilded Deco | Gold lines on dark green, sunbursts, lit windows | The Gilded Heights |

`data/styles.json` holds each style's name, saturation, light and fog. A world is always drawn in its own style (`World.setLook`); there is nothing to choose and nothing to put in a share code. Only the arenas of the party games name a style themselves.

Legibility rules: kerbs are the brightest thing on the ground, red and white barriers mark only the outside of real bends, screen warping fades to zero at the centre, surfaces keep their own hue, colours drift and never flash.

**Graphics settings.** `src/render/quality.js` holds the presets (Ultra, High, Medium, Low), every single setting and the one rule: a setting may draw the same picture coarser, or lay gloss, glow and soft shade over it, and nothing else. View distance, fog, smoke, cover, shadows and the field of view are the same on every setting, and the rules run on their own clock, so a fast computer gives no edge. `test/quality.test.mjs` fails when somebody adds a setting without thinking about that. When the frame rate drops, the game lowers the resolution by itself, never below 60%. `test/gfx-bench.js` measures what each setting costs, `test/gfx-turns.js` compares the presets with those from before 0.47.0, and `test/gfx-look.js` opens the same moments every time.

**From scene to screen.** `TripPost` in `src/render/psychedelia.js` draws every view into one picture of raw light (32 bits a pixel, which pays for the rest; where a chip or a WebGPU adapter cannot draw that packed format, a half-float picture is used instead, and the picture is the same), then `src/render/finish.js` adds to it: contact shade from the depth (obscurance at half size), glow (five steps down and up again), sun shafts, the style's own ink and outlines, the strobe guard, a tone curve that touches only the brightest colours, edge smoothing with crispening, and an upscale to the screen: a sharp cubic, or AMD FSR 1. `TASTE` says how much of it each art style takes: flat print does not glow. Reflections come from one small picture of each place's sky (`renderer.getPMREMGenerator()`, so WebGL and WebGPU both use the generator they already have) and add gloss only, so no bird gets lighter or darker: the GLSL world marks a shiny material with the `GLOSS_ONLY` define in a patched shader chunk, and the node world gives the same material a gloss-only environment node (`src/render/tsl/lit.js`), with no chunk edited. The same chain exists twice: this GLSL one for `WebGLRenderer`, and node passes (`src/render/tsl/post.js`, driven by `src/render/tsl/postRun.js`) for `WebGPURenderer`, which cannot draw a GLSL material at all. The renderer alone chooses, every pass is scissored to the same player pane, and `src/render/kiln.js` asks `compileAsync()` so the same hold works on both. Shadows move in whole shadow pixels (`settle`), so their edges do not crawl. On WebGPU the moving edge pattern reads all three colours at one location in the current frame. Only the brightness guard needs a history of earlier frames. There is no motion blur and nothing is blended with earlier pictures to smooth edges, because both smear when the camera moves.

**AMD FSR 1** (`fsr` and `crisp` in `finish.js`, *Upscaling* in the graphics settings) turns the smaller picture into a large one in two steps: twelve neighbours weighed along the edge they lie on, then crispening at the screen's own size. It needs nothing from the chip but WebGL and looks at one picture at a time, so it cannot smear; that is why it is version 1 and not a later one, which blend several frames. At 100% resolution there is nothing for it to do. Measured at 60%: as much fine contrast as the full picture (the cubic keeps 70%), at about the same cost as the cubic. It is written anew for WebGL after AMD's method, which carries this notice:

> Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

**Strobe guard.** Stripes rushing past at 130 mph can flicker. Patterns are stretched along the direction of travel, and a 48 × 36 grid watches the brightness of each patch of screen: one that keeps dipping may only brighten slowly, so it settles. `test/flash-check.js` measures the result against the WCAG 2.3.1 rule of thumb: no more than three flashes a second over a quarter of any central block of the view. It is a home-made check, **not a certified photosensitivity test**. A single change passes almost at once, so moving things leave no dark ghosts, and what it holds back is spread softly. Where the player turns the camera (hangouts, Beak Ops, Beak Brawl) it steps aside while the view moves, and the edge echo is off: both remember where things were on screen, which smears a turning view. `test/smear-check.js` measures the smear, `test/flash-check.js` the flicker.

 **Mellow** cuts motion and warping to 15% and is the default for people whose system asks for reduced motion.

## HUD, per player

Position and field size, lap, current and best lap, speed with gear and cadence arc, three drift tiers, boost tank, live minimap, name tags on the three nearest rivals, wrong-way and last-place warnings. Drift trials swap position for score and time left. The minimap draws the spline itself, so it always matches the road.

## Audio

Footsteps, engines and wind are synthesised with Web Audio; music, voices and most sound effects are recordings.

**Sound effects.** `audio/sounds.js` lists every recording (what it should sound like, how long, how many takes, how loud) and which event uses it: `USUAL` for everywhere, `KITS` per minigame, `PLACE` per hangout, `WORLDS` and `GIANTS` for the races, `YULE` for the menus at Christmas. `audio/foley.js` plays them: it evens out loudness, never plays the same take twice running, and loops the sound of a place without a seam. Where a recording is missing, the synthesised sound plays instead. `tools/sounds.mjs` records what is missing; whoever runs it types their own ElevenLabs key. `party/cues.js` adds small sounds that belong to a moment rather than an event.

**Films.** `party/film.js` holds the opening of the three shows (a stage of the game itself, so it ends at the same moment on every computer), the close look at a bet and the winner's shot. `board/film.js` does the same for the party board, as pictures only. Any fresh button press skips an opening. The Christmas story scenes are in `story/yuletide.js`; `noel()` in `story/story.js` decides when one is due.

| Cue | Source |
|---|---|
| Footsteps | One thump per stride event; gradually louder, deeper and longer with speed |
| Drift squawk | Sawtooth with 27 Hz flutter; rises with tier and slip |
| Wind | Brown noise through two low-pass filters with a slow swell; volume follows speed squared |
| Nitro | Falling sine boom plus hiss |
| Music | Sixteen shuffled songs, one opera for World on Fire, a big band for World War Two and one thrash track for Beak Ops and the battle royale; tempo climbs on the final lap |
| War | Bombs whistle down and boom, guns rattle, planes pass; each gets quieter with distance from each player |
| Podium | Crowd noise, whoops, fanfare |

Each player is panned toward their side of the screen. With three or four, each one's sounds drop to 70%.

**The recorded soundtrack** is in `data/music`: ten long instrumentals for the menus and one tune for each of the sixteen art styles, made with Suno, and one for each of the ten maps of 0.59.0, made with Google Gemini. Those are AI-generated music. The songs of the five maps of 0.101.0 are composed by `tools/worldmusic.py`. `tunes.js` names them and holds the `Jukebox`. Menus open with the theme, then play every piece once before any repeats, and pick up where they left off. A race plays the tune of its art style; World on Fire always gets its opera overture and World War Two its big band; a map with a tune under its own key, such as `temple`, plays that in its home style. The next time in the same world one of its two relatives comes on (`KIN`), then its own again. A piece may have several versions (`reef`, `reef-2`), which take turns. To add recordings, put the downloads in a folder and run `node tools/music.mjs <folder>`: it levels, trims and shrinks them and writes `list.json`. Anything without a recording is played by the band below. `SIDES` in the same file is the running order of the **soundtrack** album, 36 pieces on four sides; **Soundtrack** on the main menu lists them, and playing one makes the menus play on from there.

**The Christmas shelf.** Seasonal cosmetics stand under `yule` in `data/cosmetics.json`, apart from the rest, so rivals never draw them. `wares()` and `wareOf()` in `core/data.js` see both lists; `shelf()` in `game/Campaign.js` decides what the shop shows. What was bought stays.

**The seasonal shop.** `year` in `data/cosmetics.json` holds what comes and goes; `when` says with what: a month (`m1` to `m12`), a season or a holiday of `core/season.js`, which also knows the holidays that move. `almanac()` in `game/Campaign.js` is what is in stock today, `render/hatsYear.js` draws the hats and `render/lively.js` moves their parts in the shader. `?day=07-04` in the address pretends it is that day.

**Halloween** is from October 18 to 31 (`?season=spook`). `render/spook.js` has the pieces; they stand on the spots `render/yule.js` and `hangout/yule.js` found for Christmas, so nothing is ever in the way. The menus get lanterns and cobwebs from `ui/tinsel.js`.

**Christmas** is in `src/core/season.js`: from December 24 up to and including January 1, by the clock of the computer (`?season=xmas` or `?season=off` in the address overrules it). Then every flamingo that is not a player's wears a hat (`render/santa.js`), a little snow falls and lies about (`render/flurry.js`, `uSnow`), tracks, hangouts and arenas are decorated (`render/yule.js`, `hangout/yule.js`, `party/yuleSet.js`), the menus wear a garland and snow (`ui/tinsel.js`) and play nothing but carols (`CAROLS` in `audio/tunes.js`), and the Santa Flamingo flies past in every mode and hides in every hangout (`render/sleigh.js`, words in `story/santa.js`). Only the looks change, never the rules. Six of the carols are recordings by bands of the United States Air Force, which are in the public domain: the Airmen of Note, the Diplomats, and Starlifter with Roots in Blue, from Wikimedia Commons.

**Volume.** `LEVELS` in `Audio.js` lists the sliders. Each scales one of the engine's `lanes`.

**Songs** are data in `songs.js`; `Band.js` plays them. Shuffle plays all sixteen before repeating. A song with a `home` plays only there. Options can fix one song or turn music off.

Wah-Wah Wetland, Disco Beaktrix, Autobahn Lagoon, Raga of the Reeds, Fuzzbeak, Moon Over Shrimpsea, Mudbank Dub, Plumage Boogaloo.

**Flamingötterdämmerung** is World on Fire's own song: choir, horns, cellos, timpani and a soprano, all synthesised. It always plays there, whatever Music is set to, unless music is off. It never comes up in the shuffle, but can be picked in Options for every map. A biome claims a song with `"song"` in `biomes.json`. Voices are sawtooth waves through vowel-shaped filters, in a synthetic hall. World War Two claims **Sing, Squawk, Swing** the same way: whistles, piano, walking bass and brass.

**Looks before choosing.** `src/ui/previews.js`: anything in a menu with `data-see="kind:id"` shows `data/previews/<kind>-<id>.webp` while it is highlighted or under the mouse; `song:<key>` plays the song (`audio.taste`, `untaste`). Rows of a list take `see` in their fourth part. A list with `look(value)` shows a row in its own way, as the guns do. New map, style, board or minigame: take its picture with `tools/previews.mjs` and `test/gfx-previews.js`; `test/scale.test.mjs` fails while one is missing.

**Sizes.** `src/ui/scale.js` is the only place that decides how big things are. Menus are laid out for 1280 x 800 and zoomed (`--ui`); in the CSS use `var(--vw)` and `var(--vh)`, never `vw` and `vh`. The overlay grows by itself up to 1.4 times, then gets a drawing area with larger points. Positions of menu elements come from `boxOf`.
