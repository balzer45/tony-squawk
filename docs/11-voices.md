# Voices

Everything that is said out loud was recorded beforehand with ElevenLabs and comes with the game. Nothing is made while you play, and nothing has to be downloaded.

- `test/voice-lines.js` collects every line of the game. `tools/cast.mjs` says who gets which voice.
- `node tools/voices.mjs` records what is missing. Run it in a terminal; it asks for your key, keeps it only in memory, shows the cast and the cost, and starts after you type yes. `--plan` only counts.
- It records in the order of `FIRST` in `tools/cast.mjs`, one character after the other, so that it can stop when the credits run out and go on another day. Lines that are there already are skipped.
- Both narrators have one voice, so the storyteller's lines are recorded as `narrator`.
- A line without a recording is only written. Names of players are never said.

**Babble.** The hosts of the trivia shows babble questions that have no recording yet, or everything, if you choose **Hosts, Flamingo babble**. `src/audio/babble.js` strings together 70 recorded syllables for each of two voices, one for every beat of the sentence, a little higher and with the tune of a question or an exclamation. If the syllables are missing, it squawks them by itself.

`src/story/extras.js` lists who joined after the story was recorded: the Baroness and Tuck, the announcers, the voices on the race radio, Static and Moth of the pirate station, and the birds of the districts.

## The eight tempers

The birds of `bondTalk.js` share eight voices made on the Mac with Qwen3-TTS from written descriptions, no recordings of anybody: `x-ember`, `x-lush`, `x-silk`, `x-index`, `x-creak`, `x-sugar`, `x-ode` and `x-slate`, 660 lines. `pitchOf()` in `bonds.js` lets every bird speak a little higher or lower. A changed line is babbled until it has been made again.
