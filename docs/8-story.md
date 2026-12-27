# 8. Story

The plot itself is in [the book](the-book.md), which spoils everything.

## Files

| File | Job |
|---|---|
| `src/story/script.js` | Every scene, chapter, reason to race and radio line, as plain data |
| `src/story/cast.js` | The fixed cast: names, creator forms, clothes, voices. `BOSS` says who guards which league |
| `src/story/story.js` | What plays when, what to do next, who stands in for the buddy. Pure functions over a save |
| `src/story/state.js` | What a save remembers: `seen`, `picks`, `runs`, `crib`, `pending` |
| `src/story/player.js` | Words, voices, answers, skipping, and the frame for cutaways |
| `src/story/things.js` | What the cutaways show: the radio, the stakes, the newspaper and forty-odd more |
| `src/story/SceneStage.js`, `sets.js` | Actors, camera and the nine sets |
| `src/story/crib.js` | The Beak Ops night |

## When scenes play

Race results decide, so closing the game never loses a scene. `due(save)` compares results with `seen` every time you go home to the hangout.

| Scene | Plays |
|---|---|
| `prologue`, `<league>.arrive` | On a new campaign, or when you travel to the league or start a race there |
| `<league>.cup1`, `.cup2`, `.cup3` | At your first, second and third cup podium, whichever cups they are |
| `<league>.drift`, `.elimination`, `.rally` | After winning the first two, or a podium in the rally |
| `<league>.boss.pre`, `.boss.lost`, `.boss.won` | Before the first try, after the first loss, after the win |
| `crib.in` | After one of the first seven finished events that follow the first boss, drawn at random. Then again every 6 to 11 events, as a rematch |

A side scene earned after its boss is beaten is titled "Earlier". Leagues, cups and unlock rules are unchanged.

Saves from before the story ask once whether to watch the story so far or pick it up from there.

## Cutaways

When a line brings up a company, an object or a place, a gold frame at the top right shows it for that line, with a caption. It is a second picture beside the scene, never instead of it: the speaker moves over to make room, and the name and words stay where they always are. The frame takes at most two fifths of the width.

- In the script, add `show: 'id'` to a line. Lines from the radio show the radio unless they show something else.
- In `things.js`, give the id a `name` (the caption), a camera (`eye`, `look`) and `build(G)`, which may return a function that moves it. `live` aims a second camera at the set itself. `bright` keeps its color when the world has gone gray.
- The same thing on the next line stays up without starting over.
- `things([...ids])` in `/test/story-sheet.js` draws a contact sheet of them. The tests check that every id exists, that none is unused, and that the big names are shown the first time they come up.

## Codec

Pause in a hangout, or open the race board, and choose **Codec**. It lists every scene that has played, by chapter, to watch alone or a chapter in a row. Scenes that have not played are not listed at all, and nothing says how many are left. `album(save)` in `story.js` builds the list from `seen`.

## Split screen

Scenes use the whole window. Everybody's created flamingo is on set, players three and four in the nearest free spot, and anyone can press Next. Skip needs two presses. The buddy is player 2, or Pickles when you are alone.

## Adding a scene

Add it to `SCENES`, then a row in `chapterScenes` in `story.js`. `test/story.test.mjs` checks names, sets, lengths and choices, and plays 160 whole campaigns by following the pointer. In the browser, `/test/story-sheet.js` draws a contact sheet of any shots.

## Recorded voices

Every line can have a recording in `data/voice`, named after who says it and what is said (`src/story/spoken.js`). `list.json` names the ones there are; a line without one is chirped. `node tools/voices.mjs --plan` counts what is missing, and `node tools/voices.mjs` records it with ElevenLabs. It asks for a key and keeps it only in memory. Who has which voice stands at the top of that file. If a line is rewritten, it needs a new recording. Names of players are never recorded: the spoken line leaves them out.

## Marguerite's quest

The scenes of the Grand Tour quest are in `src/story/atlas.js`, their pictures in `atlasThings.js`. They come after `homecoming`: one to begin with, then for each sheet one after two runs, one before the duel and one after it, and two around the great run. Marguerite tells them herself, so Pemberton is not in them: `toldOf` puts her words before and after, with `aside` for the line beside her name. She is also the voice on the grid (`gridVoice`). Her lines and Crumple's were made on a Mac with Qwen3-TTS; `tools/voices.mjs` leaves both alone.
