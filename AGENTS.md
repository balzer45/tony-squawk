# Tony Squawk: handover

You are taking over development of **Tony Squawk** for a while. Another assistant has built it so far and will continue afterwards. Read this whole file before you change anything, then the page in `docs/` that covers the part you are working on.

## 1. The five rules that matter most

1. **Work directly in `main`** in this repository checkout, per the user's explicit instruction (2026-12-30) so changes do not need to be cherry-picked from a separate `gemini` branch. The folder `Claude Games` next to it is the installed game the user plays. Never change anything in there.
2. **Confirm before publishing.** Whatever lands on `main` at GitHub is downloaded and run by every player's computer by itself. Do not push or publish unless the user explicitly asks you to publish (see section 10).
3. **Never touch the user's real saves.** They are in the system's application folder `tony-squawk-saves`, and every copy of the game shares it. Start the game only with `bash my-tools/play.sh`, which uses its own saves, port and settings.
4. **Never handle passwords or keys.** Do not ask for, type, store or print an API key (ElevenLabs or any other). Ask the user before you download anything or add a dependency.
5. **Finish what you start, one thing at a time.** One request is one or more small commits that pass their tests. Half-finished work goes in the handback (section 9), not in a commit that breaks the game.
6. **Always keep Cloudflare in sync with `main` (cross-play rule).** Computer players and phone players share the same `LAN_VERSION` and online rooms. Every push to `main` MUST also deploy both the `cloud/` Worker (`tony-squawk-cloud`) and the Cloudflare Pages site (`tony-squawk`, built via `node tools/build-cloudflare-pwa.mjs`). `.github/workflows/deploy-cloudflare.yml` runs this automatically on every push to `main`; if deploying manually or verifying locally, run `npm run deploy:cloudflare`.

## 2. What it is

A 3D game in the browser (HTML5 and Three.js) with a 1970s psychedelic look. Upright flamingos race like arcade cars. For one to four players in split screen, and over a LAN.

- **Campaign** with a story, bosses, and a hangout (hub) for every chapter. The last one, the Edge of the Map, is a large open city.
- **Flamingo races** in many worlds: circuits, duels, eliminations, drift, rally, Grand Tour.
- **Car games:** Formula Flamingo and Flockcar, with teams, strategy, damage and a steward.
- **Party mode:** dozens of minigames, among them basketball (Flamingsketball), college football (Flootball), baseball, soccer, tennis, golf, a shooter (Beak Ops) and a battle royale. Seasons and careers for the sports.
- **Trivia and phone games**, played with phones as controllers. Flamingo Party and Mingo Kingdom are board games.
- **A resort** to walk around in.

The user is not a programmer. They try things by playing, on a Mac with PlayStation controllers and on a Linux laptop with a GTX 1050 Ti.

## 3. How to work

| What | How |
|---|---|
| Start the game | `bash my-tools/play.sh`, then http://localhost:5290 |
| See a change | Reload the page. There is no build step |
| One test file | `node --test --test-force-exit test/phones.test.mjs` |
| Every test | `npm test` (can take ten minutes or more) |
| Debug access | http://localhost:5290/?debug gives `window.__game` in the console |

It needs Node.js 22 or newer. The only dependency is `three`, and it is already in the folder: no `npm install`.

**For every request:**

1. Read the matching page in `docs/` and search the code. The game is large, and what is asked for often exists in part.
2. Check it against sections 5 and 6. They are decisions the user has already made.
3. Make the change in the style of the code around it.
4. Add or extend a test in `test/`.
5. Look at it in the running game, also with two and four players if it is on screen. A passing test does not show that something looks right.
6. Run the tests of everything you touched, and `npm test` before you call a request finished.
7. Add a row to the table in `docs/5-roadmap.md` (use the next number), and correct any page in `docs/` that is no longer true.
8. Commit, and add an entry to `my-tools/HANDBACK.md` (section 9).

Do not raise the version number. That is done when the game is published.

If a test fails, find out why. Never weaken, skip or delete a test to make it pass. If you believe a test itself is wrong, say so in the handback.

## 4. How the code is built

Plain JavaScript modules, no framework, no TypeScript, no bundler. Keep it that way.

- **The simulation never touches the screen.** Rules live in files that also run in Node (`src/sim`, `src/party/*Sim.js` and the game files, `src/hangout/hang.js`). Drawing lives apart (`src/render`, `*Set.js`, `*HUD.js`). Do not import `three` or use `document` in rule files.
- **Chance in the rules comes only from the seeded generator** (`s.rng`, `src/core/rng.js`), never `Math.random()`. Otherwise LAN games and tests fall apart. Things that are only for looks may use `Math.random()`.
- **Fixed steps.** Races run at 120 steps a second. Never tie rules to the frame rate.
- **LAN:** the host runs the only simulation, and the others get its state. If you change what is sent, raise `LAN_VERSION` in `src/net/lan.js`, and check everything that comes from the network or a phone before you use it.
- **The style is dense:** long lines, short names, short comments in plain English that say why. Inside a long line only `/* */` comments are safe. A `//` in the middle silently switches off the rest of the line.

| Folder | What is in it |
|---|---|
| `src/main.js` | Scenes, menus, options, the frame loop |
| `src/sim`, `src/track` | Race physics, computer drivers, track generator |
| `src/game` | Campaign, saves, friends and nemeses (`bonds.js`), session on screen |
| `src/party` | Party mode, all sports, trivia, phone games |
| `src/board` | Flamingo Party |
| `src/motor` | The two car games |
| `src/hangout` | Hangouts and the open city |
| `src/resort` | The resort |
| `src/story` | Scenes and script |
| `src/net` | LAN |
| `src/input`, `src/audio`, `src/ui` | Controllers, sound, screens |
| `phone.html` | The page the phones load |
| `data` | Worlds, campaign, cosmetics, and all recorded sound |
| `*.mjs` in the top folder | Launcher, server, updater, saves, chat model, voices |

| Page in `docs/` | About |
|---|---|
| 1, 2, 3, 4 | Architecture, physics and controllers, tracks, campaign and save format |
| 5 | Everything built so far, with its tests |
| 6 | Party mode, sports, car games, trivia, phones |
| 7 | LAN |
| 8, 9 | Story, hangouts and city |
| 10, 11, 12 | Updates and releases, voices, talking with birds |
| the-book | The story and its people |

**Traps others have fallen into:**

- `index.html` may not use `100vw` or `100vh`: write `calc(100*var(--vw))` and `calc(100*var(--vh))`. Menus are scaled with `zoom:var(--ui)`.
- `settled` is a function on every party simulation, not a value.
- Every minigame needs three or four how-to points, a description and a preview. Tests check it.
- Saves are read from old versions too. New fields need a default. Never rename a save key, and never change port 5178 or the address of the real game.
- A test page can be steered by a controller that is switched on. `test/browser-harness.js` emulates up to four controllers instead.
- A browser window that is hidden pauses the game.

**Helpers for looking** (in the browser console, on the `?debug` page): `test/browser-harness.js` presses buttons for you, `test/hang-look.js` puts you anywhere in a hangout or the city, `test/phone-fit.js` and `test/menu-fit.js` find squeezed text. Each explains itself in its first lines.

## 5. Decisions of the user that bind everywhere

**Screens**
- No text may ever be squeezed, cut off or covered, at any size, on the big screen or on a phone.
- Nothing may stand between the camera and what the player needs to see.
- Everything works in split screen for one to four players, each inside their own view, and on a LAN.
- Settings with more than two choices are lists with a tick at the chosen one. Two choices switch in place. Circle goes back to the same row.
- A menu never moves what is behind it. Everything that can be bought or chosen can be previewed first.
- Screens are simple. Text is plain and short.
- Names may have 48 letters.

**Look**
- Every world has one art style of its own. No restyled versions. More variety means a new world with a new kind of road.
- Nothing smears when the camera moves (no motion blur). Lines are crisp. Colors drift and never flash.
- A graphics setting never gives a competitive edge.
- All pictures and shapes are made in code. No downloaded textures.
- Christmas things appear only from December 24 to January 1 and change nothing but looks.

**Sound**
- A host, commentator or character is never cut off in the middle of a line. New lines wait (`src/party/voice.js`, or `say(id, { after: true })`).
- Voices stay clearly above music and effects.
- Text that has a voice appears together with it, with moving dots until it is ready.
- Existing recordings stay as they are and are never used as samples to clone a voice. Main characters never get a generated voice. New characters take over new lines.
- You cannot record new voices here. New written lines are babbled until they are recorded. Do not add lines for existing recorded characters. List any new line in the handback.
- Songs have no singing, except at Christmas. Engine sounds are made in code. No coughing.

**Play**
- Arcade driving must never become easier to spin. There is no move to recover from a drift.
- Every new minigame also gets its own place in the city, is unlocked by the campaign, and can be played everywhere.
- Computers can be switched off everywhere (humans only).
- Every flamingo in a Flamingo Party minigame is one from the board.
- Nothing stands in the road, except the moving hazards that are there. One giant moment per lap, two at most.
- Longer laps are for flamingo races only. Car circuits keep their real lengths and lap counts.
- No racing line in flamingo races.
- Pep gives hints only after a loss.
- The user does not want saving in the middle of a game or race.

**Names**
- Nothing in the game may use a real brand, league, team, player, commentator or another game's name. No NBA, NFL, MLB, FIFA, NASCAR, F1, FIA, 2K, Madden, GTA, Nintendo, Disney and so on. All names are invented, usually flamingo puns. The game is public.
- The trivia about the parks is about real facts. Leave the way it words them as it is.

## 6. Decisions about single parts

- **Friends and nemeses:** what a player does to one bird changes only that bird, never another one. This avoids a patent, so it is not open to change. The language model only words answers; the rules in `bonds.js` decide.
- **Basketball:** Square shoots, R1 switches the play menu on and off, computers play mostly man defense. Heavily contested jump shots almost never fall, and layups always have a real chance. 32 clubs and 82 games, and seasons are never lost.
- **Flootball:** college rules only.
- **Formula cars** follow the 2026 cars with active wings. There is no DRS.
- **Trivia:** every fact is certain and has a source, higher points are harder, nothing repeats, and no question gives its own answer away (`test/giveaway.test.mjs`). Unheard questions come first. Do not write new questions without a source you have really read.
- **Phones:** answers stand in reading order, long lists scroll, one look per player.
- **City:** walking mode walks and race mode races everywhere. Hold Triangle to switch.
- **Running in sports** has weight and pushes off the ground. It never slides.
- **Campaign:** the first boss is the easiest. Scenes can be skipped and switched off.

## 7. Good to work on, and better left alone

The list of requests is empty right now, so work on what the user asks. Do not invent large features. If they ask for ideas, these are open:

- True shortcuts: separate roads across the infield (`docs/5-roadmap.md`, "Next").
- The light bar of PlayStation controllers in the color of the player.
- Faults the user finds while playing. These always come first.

**Leave these alone unless the user asks for exactly that,** because a mistake here loses saves or breaks every player's game: `update.mjs`, `launch.mjs`, `saves.mjs`, `tools/files.mjs`, `data/files.txt`, the save format, `data/voice`, `data/music`, the starters for Mac, Windows and Linux.

**Never tried on real hardware:** steering wheels, vibration per tire, two real computers in the newest LAN features, speed on the Linux laptop. Do not claim these work. Ask the user what they saw.

## 8. How to talk to the user

- Plain words, short answers. Say what changed for the player, then how to try it, step by step.
- They want things done, not options to choose from. Take the sensible choice and mention it. Ask only when you cannot go on without them.
- Be honest: say what you tested, what you only measured and what you could not check.
- They often send a new wish while you work. Add it to the list and do not drop the first one.
- When they correct you, it holds from then on. Write it in the handback.

## 9. The handback

Keep `my-tools/HANDBACK.md` up to date after every commit, so that the work can be taken back at any moment. The folder is not published. Never write keys, addresses or personal details in it.

```
## <what the user asked for, in their words>
- Commit: <number>
- Changed: <files, and what they do now>
- Tests: <which ones, passed or failed; was npm test complete?>
- Looked at in the game: <how, how many players, what I saw>
- Not checked, or not finished: <...>
- New lines without a recording: <...>
- Decisions of the user: <...>
```

**When you are done,** or when the user says they are switching back, or when you notice that you are running out of room:

1. Everything is committed on `gemini`, `git status` is clean, and the last `npm test` result is in the handback.
2. Put a summary at the very top of `my-tools/HANDBACK.md`: what was added, what is unfinished, what the other assistant has to check first.
3. End your last message to the user with this, filled in. Do it without being asked:

```
Here is what I added: <one line for each change>
Not finished or not checked: <or "nothing">
The full handback is in: <full path of this folder>/my-tools/HANDBACK.md
To go on with Claude, paste this there:
"Gemini is done. Its work is in <full path of this folder>, on the branch gemini. Read my-tools/HANDBACK.md in there, check everything, and publish it."
```

## 10. If the user wants to publish without waiting

Explain first that every player gets it at their next start and that it cannot be taken back quietly. Recommend waiting. Go on only if they then clearly say to publish this version, and stop at the first thing that is not as described:

1. `npm test` is complete and shows `fail 0`, and `git status` is clean.
2. `git fetch origin` and `git log --oneline HEAD..origin/main` shows nothing. If it shows something, somebody else has published: stop and leave it to the other assistant.
3. Raise the version in `data/version.json`, `package.json` (once) and `package-lock.json` (twice), and add or update a row in `docs/5-roadmap.md` that includes the new version number (`test/update.test.mjs` enforces this).
4. `git add -A`, `node tools/files.mjs`, `git add data/files.txt`, `node tools/files.mjs --check`.
5. Read `git diff --cached`. There may be no key, email address, home folder path or home network address in it, and no file that does not belong to the game.
6. Commit, with the version and a short sentence as the message.
7. Give the user this command to run themselves. You do not run it:
   `git push https://github.com/balzer45/tony-squawk.git main`
8. Verify `.github/workflows/deploy-cloudflare.yml` succeeds (deploying both `cloud/` Worker and `cloudflare-pwa/` Pages so computer and phone players stay on the exact same version), or run `npm run deploy:cloudflare` if deploying manually.
9. Write the version in the handback.

Never use `--force`.

## WebGPU migration addendum (applies to webgpu-migration branch work)

- Phase 4 MUST be executed as separate commits, each passing npm test before the next:
  4a post-pipeline PASSTHROUGH (scene -> RenderTarget -> straight blit, no shader math;
  defers depth input but keeps the legacy strobe-guard material active so photosafety
  never lapses) -> 4b depth-texture outline -> 4c film/ACES copy pass (verify gamma is
  applied exactly once end-to-end) -> 4d strobe-guard feedback loop (calm/soft, keep
  constants in one shared module imported by both backends; ping-pong swap order and
  uDt preserved exactly) -> 4e surroundings mesh + Finish -> 4f Kiln compileAsync gate.
- If one sub-problem in 4b or 4d burns more than 90 minutes without progress, ship a
  documented visual fallback and record it in my-tools/webgpu-migration-notes.md
  instead of grinding.
- If npm test fails ~10 consecutive attempts on a step, STOP, write the exact errors
  to my-tools/webgpu-migration-notes.md, and move on only if the next step is
  independent.
- Strobe-guard constants (cell size 80x60, recovery rates, thresholds) are
  safety-critical: any change to them is a BLOCKING finding, never cosmetic.
- Do not widen scope into milestone-1/ or non-render layers to fix render problems.

- When a migration session resolves findings from my-tools/webgpu-migration-notes.md,
  mark each fixed line in that file with "RESOLVED <commit-hash>" and reference the
  finding in the commit message ("fixes notes: photoSky mesh/uniform"). Never delete
  a finding line - resolving it means marking it, so the file stays a complete ledger
  of every reported defect and its outcome.
