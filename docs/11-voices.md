# Voices

There are three kinds of voice in the game.

**Recorded.** The story, the hangouts and the trivia show were recorded beforehand (`tools/voices.mjs`). Every main character is recorded, and none of them ever gets a computer voice. `test/speech.test.mjs` checks that.

**Studio voices.** The Baroness and Tuck of the Fibbing Parlor were invented from a written description by a bigger model (Ming-3.0-tts-0.5B, by inclusionAI, MIT), so they are nobody's voice. Every line was made beforehand on one computer, listened to by a second model, and made again if a word was wrong. They come with the game as recordings. `src/voice/cast.js` lists them under `STUDIO`; `tools/studio-voices.mjs` puts new lines in.

**Computer voices.** Newer characters speak with a voice that is made by a model on somebody's own computer: the birds of the districts, Goldie Feathers and Biscuit (who host the trivia show when the questions are your own), Static and Moth of the pirate station Radio Barnacle, and everybody on the radio in the two car games: the race manager, the spotter, the pit lane reporter, the steward and six voices for rival drivers.

- What they always say the same way was made beforehand and comes with the game. It needs no download.
- What has a name, a number or your own question in it is made on your computer, if you switch that on in Options, Computer voices. It is off until you do. The download is about 390 MB (small) or 520 MB (big), and it is checked file by file.
- Lines are made while the results are on screen, or on a loading card before the trivia show or a car race, and kept (up to 300 MB, the oldest go first). Nothing is made during a race.
- After the download the game measures how fast the computer can speak. If that is too slow to do on the spot, it says so.

The voices are kept in `tony-squawk-voices`, next to the saves: `~/Library/Application Support` on a Mac, `~/.local/share` on Linux, `%LOCALAPPDATA%` on Windows. The button "Delete the downloaded voices" empties it.

How to use the voices in another project, how to write a line, and how to add a voice: `src/voice/README.md`.

## Credits

These voices are made by a computer. They started from recordings of people who gave them away for uses like this one. The recordings were trimmed and levelled, some were made higher, lower, faster or slower, and moods were added by the model. None of these people said the lines in the game, and none of them endorses it.

- **CSTR VCTK Corpus**, by Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald, University of Edinburgh. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Biscuit, most of the birds in the districts, everybody on the radio in the car games, and the announcers of the ball games.
- **Alba MacKenna**, voice recordings. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Goldie Feathers.
- **Voice Zero**. CC0. Static and Moth.
- **Unmute Voice Donation Project**, by Kyutai and its volunteers. CC0. Two of the birds in the districts.
- **Chatterbox**, by Resemble AI. MIT. The model, in its ONNX versions (Turbo, and the Nano conversion by Masterx).
- **Ming-3.0-tts-0.5B**, by inclusionAI. MIT. Made the studio voices.
- **ONNX Runtime**, by Microsoft. MIT. What runs it in a browser.
