# 12. Talks with the birds of the city

Choose **Say something yourself** in a talk and type. It works without any download: the bird then answers with a written line that fits. With one download of 1.3 GB, offered in the typing box, it answers in its own words.

**The language model.** `talker.mjs` fetches llama.cpp (MIT) and Qwen3.5 2B (Apache 2.0) once, checks both against their fingerprints and keeps them in `tony-squawk-chat`, beside the saves. It runs on this computer only, listens to this computer only, starts when a talk begins and stops after ten quiet minutes. Nothing that is typed leaves the computer; on a LAN the words go to the host. Options has a button that deletes it. `TONY_CHAT` names another folder.

**The model never decides anything.** What was typed is sorted into kind, sorry, joke, insult, threat, question or chat, by plain words first (`plain()` in `src/hangout/mind.js`) and by the model only when those do not say. Then `heard()` in `src/game/bonds.js` decides by temper, morale and luck whether it went well, badly or neither. Only after that is the answer written, knowing how the bird feels. Whatever is not fit to be shown is replaced by a written line. Somebody who types that they want to hurt themselves gets a serious answer and a helpline.

**Lives.** `src/hangout/lives.js` works out a life from who the bird already is: home and job from its daily round, relatives and colleagues who agree about each other, food, pet, past, worry, dream, secret. Only what bears on the question is told to the model.

**Memory.** With each bird: the last four exchanges, up to eight things you told it about yourself, and the worst thing you said. It may bring one up the next time.

**What you learn.** `src/game/learned.js`: every other exchange that did not go badly tells you something about the bird, and after 2, 5, 9, 14 and 20 exchanges with birds of one temper you learn how that kind takes things. The answers you can choose then say what they like and hate. It is all listed under Friends and nemeses.

**Each other.** `src/hangout/ties.js`: friends, rivals, relatives and colleagues are fixed and the same in every game. They greet, make up or argue when they meet, and react when something happens to somebody they know. What a player does to one bird never changes another one.

**Looks.** `src/hangout/folkLook.js` gives each of the 1,330 its build, feathers, clothes, hat, glasses and hair, from age, job and temper. `crowdSet.js` draws them all in one go.

**In the minigames.** `src/party/oldFriends.js` seats a friend or a foe in the place of a computer bird, with the skill and parts of the bird it replaces. `src/game/saga.js` writes the scenes, `src/party/sagaFilm.js` draws them. Big ones are for foes, first meetings and offers that are waiting; otherwise there is one line. In a party of several games only the first and the last have scenes, and the total counts once. Not in: Flamingo Party, trivia and phone games. Basketball, golf, the Beakathlon and the island have openings of their own and keep them, so there the bird speaks only afterwards.

**Words and voice.** `src/ui/dots.js` holds a line back until its voice starts (at most 12 seconds) and then shows it at the pace of the voice. A press while the dots are there shows the words at once. A scene in a minigame stands still meanwhile. `src/ui/keys.js` is the keyboard on the screen; it writes into the ordinary text field, so a real keyboard works next to it. The voice studio needs ffmpeg to move a voice up or down; without it, it speaks in the plain mix.
