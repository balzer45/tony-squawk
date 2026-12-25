# Computer voices for any web page

Text in, speech out, in voices you choose, on the computer the page is open on. No account, no key, and nothing is sent anywhere. This folder and `speech.mjs` do not know anything about the game, so you can copy them into another project.

It uses the [Chatterbox](https://github.com/resemble-ai/chatterbox) model by Resemble AI, run on the graphics chip by ONNX Runtime Web.

## What it needs

- A browser with WebGPU (Chrome, Edge) and a graphics chip.
- A page served from `localhost` or over https. Browsers only allow WebGPU there.
- One download: about 390 MB for the small voices or 520 MB for the big ones. Whoever has one gets the other for about 110 to 240 MB more, because they share their largest file.

## Put it in a project

1. Copy `src/voice/`, `speech.mjs` and the profiles you want from `data/speakers/`.
2. In your Node server, hand every request that starts with `/speech` to the store:

```js
import { createSpeech } from './speech.mjs';
const speech = createSpeech({ dir: '/where/to/keep/it', mark: ['x-my-app', 'speech'] });
http.createServer((req, res) => (req.url.startsWith('/speech') ? speech.serve(req, res) : yours(req, res)));
```

3. Ask for the download once: `POST /speech` with the header `x-my-app: speech` and `{ "get": "small" }`. `GET /speech` tells you how far it is.
4. In the page:

```js
import { createVoices, wav } from './src/voice/index.js';
const V = createVoices({ files: '/speech/files/', people: '/data/speakers/', tester: 'x-goldie' });
await V.start('small');                       // or 'big'
const line = await V.make('x-goldie', '[excited] We have a winner!');   // { sound: Float32Array, rate: 24000 }, or null
const file = wav(line);                       // a WAV file, if you want to keep it
```

- `V.make(who, text, { mood, part, first, seed, signal })`. `part(sound, i, of)` hands you every sentence as soon as it is ready, so you can start playing before the rest exists. `first` jumps the queue. Another `seed` is another take. `signal` calls it off.
- `await V.test()` lets the computer talk once and returns how many seconds of speech it makes in a second. `V.live` is true when that is enough to speak on the spot (1.25 or more). If it is not, tell people, and make your lines beforehand.
- `V.state` is `off`, `loading`, `ready` or `failed`, and `V.why` says what went wrong.

## How to write a line

Punctuation does most of the work: `!` lifts the voice, `...` leaves a gap, a comma is a breath. Without a tag, the words decide the mood. A tag holds until the next one.

| Write | What it does | Example |
| --- | --- | --- |
| `[plain]` | Calm, and no guessing | `[plain] What a race!` |
| `[excited]` | Higher, quicker, wider | `[excited] We won! We actually won!` |
| `[angry]` | Louder and harder | `[angry] Who touched my caravan?` |
| `[sad]` | Lower and slower | `[sad] That was our last lap.` |
| `[whisper]` | Under the breath | `[whisper] They are right behind you.` |
| `[dramatic]` `[sarcastic]` `[surprised]` `[scared]` | A hint. Subtle, and not the same every time | `[sarcastic] Oh, lovely. Rain.` |
| `[laugh]` `[chuckle]` `[sigh]` `[gasp]` `[groan]` `[cough]` `[sniff]` `[shush]` `[clear throat]` | A sound, where you put it | `[sigh] Not again.` |

You can change the mood in the middle: `Good evening. [whisper] Is this thing on? [excited] It is!`

Also understood: `[happy]` `[cheering]` (excited), `[shouting]` (angry), `[crying]` (sad), `[whispering]`, `[calm]` `[normal]` (plain), and `[auto]` to let the words decide again.

Years, prices, percentages, ordinals and large numbers are read as words. Names with an odd spelling are best written the way they sound.

## Add a voice

A profile (`.voice`, about 200 KB) holds one voice in five moods. It is made from 6 to 10 seconds of clean speech by one person, with the model's own speech encoder. **Only use a voice when the person it belongs to has agreed to that**, or when the recording was given away for the purpose. Do not use the output of another speech service: most of them forbid it.

1. Load the big model with `engine()` from `engine.js`. The first `hear` also opens `speech_encoder_q4.onnx`, which is not part of the download above: fetch it from the same model repository.
2. `const plain = await E.hear(sound)` gives the calm voice.
3. For each mood, let that voice act: `E.say('[angry] No! Absolutely not! ...', plain)`, then `E.hear()` what came out, and keep the speaker numbers (`who`) of the calm one, so that it stays the same person.
4. `pack(name, moods)` in `profile.js` writes the file.

## Good to know

- The model reads English.
- It can slip on a word. Every sentence is checked for length and silence, and tried up to three times, but nothing listens to whether each word is right.
- The original model marks its output with an inaudible watermark. This version of it does not, so say in your project that the voices are made by a computer.
- Licenses: Chatterbox is MIT, ONNX Runtime is MIT. The voices are credited in `docs/11-voices.md`. If you copy the profiles, copy the credits too.
