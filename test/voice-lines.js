// Every line that can be spoken, for recording them and for checking that nothing is missing. [{ id, voice, text }], each once.
import { RADIO, SCENES } from '../src/story/script.js';
import { hangLines } from '../src/hangout/people.js';
import { quizLines } from '../src/party/quizTalk.js';
import { radioLines } from '../src/story/pirate.js';
import { raceLines } from '../src/motor/raceTalk.js';
import { boothLines } from '../src/party/boothTalk.js';
import { CLUBS } from '../src/party/hoopsTeams.js';
import { AI_DATA } from '../src/core/data.js';
import { santaLines } from '../src/story/santa.js';
import { babbleLines } from '../src/audio/babble.js';
import { boardLines } from '../src/board/film.js';
import { fakeLines } from '../src/party/fakeTalk.js';
import { gabLines } from '../src/party/gabTalk.js';
import { pepLines } from '../src/story/pepTalk.js';
import { gpsLines } from '../src/hangout/gpsTalk.js';
import { butlerLines, fowlLines } from '../src/party/fowlTalk.js';
import { bondLines } from '../src/game/bondTalk.js';
import { atlasLines } from '../src/story/atlas.js';
import { tellerLines } from '../src/story/guide.js';
import { answer, clip, speaker, spoken } from '../src/story/spoken.js';
/** Every first name a computer bird can have. */
export const firstNames = () => [...new Set([...AI_DATA.first, ...AI_DATA.names.start.flatMap((a) => AI_DATA.names.end.map((b) => a + b))])];
export function voiceLines() {
  const all = new Map(), add = (voice, text) => { const id = clip(voice, text); const was = all.get(id); if (was && (was.voice !== voice || was.text !== text)) throw new Error(`two lines, one name: ${text}`); all.set(id, { id, voice, text }); };
  const line = (who, raw, crews) => { for (const crew of crews) add(speaker(who, crew), spoken(raw, { crew })); };
  for (const S of Object.values(SCENES)) for (const l of S.lines) { const o = Array.isArray(l) ? l[2] ?? {} : l, crews = o.solo ? [1] : o.crew ? [2] : [1, 2]; if (Array.isArray(l)) line(l[0], l[1], crews); else for (const k of ['a', 'b']) { const t = answer(l[k][0]); if (t) line('p1', t, crews); line(l[k][1], l[k][2], crews); } }
  for (const t of Object.values(RADIO).flat()) line('radio', t, [1, 2]); for (const [v, t] of [...hangLines(), ...quizLines(), ...radioLines(), ...raceLines(), ...fakeLines(), ...gabLines(), ...fowlLines(), ...butlerLines(), ...gpsLines(), ...pepLines(), ...atlasLines(), ...bondLines(), ...tellerLines().map(([, t]) => ['narrator', t]), ...babbleLines(), ...santaLines(), ...boardLines(), ...boothLines(firstNames(), ['Pink', 'Blue', ...Object.values(CLUBS).map((c) => `The ${c.nick}`)])]) add(v, t); return [...all.values()];
}
