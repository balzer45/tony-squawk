# Voices

Everything the characters say was recorded beforehand and comes with the game: most of it with ElevenLabs, some with Qwen3-TTS on the Mac from written descriptions. Nothing has to be downloaded. Two things are made while you play, and only on a computer that has VoxForge Studio, or on the web version by a player who has fetched the voices: the town crier and the city birds' own voices (below).

- `test/voice-lines.js` collects every line of the game. `tools/cast.mjs` says who gets which voice.
- `node tools/voices.mjs` records what is missing. Run it in a terminal; it asks for your key, keeps it only in memory, shows the cast and the cost, and starts after you type yes. `--plan` only counts.
- It records in the order of `FIRST` in `tools/cast.mjs`, one character after the other, so that it can stop when the credits run out and go on another day. Lines that are there already are skipped.
- Both narrators have one voice, so the storyteller's lines are recorded as `narrator`.
- A line without a recording is only written. Names of players are only said by the town crier.

**Babble.** The hosts of the trivia shows babble questions that have no recording yet, or everything, if you choose **Hosts, Flamingo babble**. `src/audio/babble.js` strings together 70 recorded syllables for each of two voices, one for every beat of the sentence, a little higher and with the tune of a question or an exclamation. If the syllables are missing, it squawks them by itself.

`src/story/extras.js` lists who joined after the story was recorded: the Baroness and Tuck, the announcers, the voices on the race radio, Static and Moth of the pirate station, and the birds of the districts.

## The eight tempers

The birds of `bondTalk.js` share eight voices made on the Mac with Qwen3-TTS from written descriptions, no recordings of anybody: `x-ember`, `x-lush`, `x-silk`, `x-index`, `x-creak`, `x-sugar`, `x-ode` and `x-slate`, 660 lines. `pitchOf()` in `bonds.js` lets every bird speak a little higher or lower. A changed line is babbled until it has been made again.

## VoxForge Studio

[VoxForge Studio](https://github.com/balzer45/voxforge-studio) (Apache 2.0) is a voice studio that runs on the player's own computer. The game does not contain it and does not need it. `voxforge.mjs` looks for it beside the game, behind the command `voxforge` and in the usual folders (`VOXFORGE_DIR` names another one, or `off`), starts it when the game's page first asks, and stops it with the game. It takes about 620 MB of memory.

- **The town crier.** `src/audio/crier.js`: Barnaby Bellows says who won, by name, after races and party games. He waits for whoever is talking and leaves a line out rather than being late.
- **A voice for every bird.** `voiceOf()` in `src/hangout/lives.js` mixes two of the studio's 28 English voices and adds a pitch and a pace, always the same for the same bird. `src/audio/birdVoice.js` has the lines made one at a time. Repeated lines reuse audio only for the same bird and mood. Without the studio the birds keep the recorded voice of their temper, and what the language model writes is babbled.
- **Cast from its descriptions.** Peregrine Velvet and six shopkeepers were cast from VoxForge's written descriptions and recorded with Qwen3-TTS, so everybody hears them. No voice is a copy of a real person.
- **Custom Mingo Kingdom packs.** Questions dragged into Mingo Kingdom as a CSV are voiced live on demand through `/voice` (`src/audio/Audio.js` `live()`, wired in `src/party/quizTalk.js`) whenever VoxForge Studio is running, or pre-baked offline into `data/custom-packs/<slug>/` with `node tools/kingdom-pack.mjs <file.csv> --voice=voxforge|qwen`. Without either, the host falls back to Flamingo babble.

## On the web version

The studio is a program, so a browser cannot start it. It runs the same voice model instead: Kokoro-82M (Apache 2.0, 92 MB in 8 bits), with ONNX Runtime Web (MIT). Players fetch it under Options or in Mingo Kingdom; until then the birds keep their recorded tempers and squawks.

- `src/ai/voice.js` answers the questions that `voxforge.mjs` answers on a computer, `src/ai/voiceWorker.js` runs the model beside the game, and `src/ai/speech.js` has the numbers taken from the studio: mixes, pace, height, feelings and the polish at the end. Change them in both places.
- The studio reads words with eSpeak, which is GPL. The web version uses the reader of HeadTTS (MIT) with the CMU dictionary instead, so a rare name can sound different. British voices read American sounds.
- `tools/web-ai.mjs` puts the programs, the dictionary and the 28 voices into the web build, from the npm registry, pinned and checked. They are not in the repository.
- The `_headers` file of the build lets the page use several processor cores. Without it a voice takes twice as long. Nothing may be loaded from another site without thinking of it.
- A device that needs more than 1.25 seconds for a second of speech switches the voices off by itself. On a phone they also sleep while the page is not looked at, and stay off after the page was closed by force, until the player asks for them again.
