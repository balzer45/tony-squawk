// What Mortimer Crane says in Murder Most Fowl. He is the butler of Feathermoor Manor: very polite, very dry, and a little too pleased when a candle goes out. Players name their own birds, so nobody is ever called by name.
import { READS } from './fowlBank.js';
export const BUTLER = 'x-mortimer';
const all = (L) => L.map((t) => [BUTLER, t]);
/** The first of each list is recorded first, in case the credits run out. */
export const FOWL = {
  f_hello: all(['Good evening. I am Mortimer Crane, the butler. Do come in. Everyone always does.', 'Welcome to Feathermoor Manor. The doors have locked themselves again. How rude of them.', 'Ah, guests. Wipe your feet. Those of you who still have them at dawn may keep them.']),
  f_case: all(['His Lordship was found at midnight, stiff as a garden ornament. One of the portraits did it.', 'Somebody has murdered his Lordship. Who, with what, and in which room? Do find out.']),
  f_rules: all(['Answer correctly, and you shall have a clue. Answer wrongly, and you shall have an accident.']),
  f_ask: all(['Another question. Think carefully. The house is listening.', 'Do answer. The candles are not getting any longer.', 'Here is one that finished the last party.', 'Quietly now. The next question.', 'This one is a favorite of mine.', 'Take your time. You have so little of it.']),
  f_right: all(['Correct. How disappointing.', 'You live. For now.', 'Quite right. A clue, as promised.', 'Correct. Do not get used to it.']),
  f_wrong: all(['Oh dear. Would the clever ones look away, please?', 'Wrong. This way, if you would.', 'I am so sorry. No, I am not.', 'What a pity. I had just learned your names.', 'Incorrect. The house is delighted.']),
  f_all: all(['Everybody was right. The house is sulking.', 'Not one mistake. I shall have to put the coffins back.']),
  f_none: all(['All of you were wrong. We shall need a bigger cellar.', 'Not one of you. Remarkable. Follow me, everybody.']),
  f_safe: all(['You survived. I will clear away the flowers, then.', 'Still breathing? Very well.', 'Saved by a feather.']),
  f_hurt: all(['And out goes a candle.', 'That will leave a mark. On the carpet, mostly.', 'Mind the feathers, please.', 'Ouch. I felt that, and I feel nothing.']),
  f_dead: all(['And that was the last candle. Do haunt us sometime.', 'Gone. But the hat was lovely.', 'Another empty chair. More soup for the others.', 'Dead. It happens to the best of us, and also to you.']),
  f_ghost: all(['Ghosts may still answer. The dead have so much time to read.', 'I do believe there is somebody standing behind you.']),
  f_back: all(['Back from the dead? I have already given away your room.', 'A ghost has found its candle. How very irregular.']),
  p_goblets: all(['A toast. Three of these goblets are quite harmless. More or less.', 'Do have a drink. One of them is to die for.']), p_floor: all(['Mind the floor. Watch where I step, and then do the same.', 'Some of these tiles are only painted on. Follow me closely.']), p_blade: all(['Stop the pendulum, if you would. Not with your neck.', 'The clock is a little sharp tonight.']),
  p_bats: all(['The bats have left their supper lying about. Count it, before you are added to it.', 'Do count the shrimp. The bats will want to know if one is missing.']), p_sums: all(['The late accountant left some sums. They were the death of him.', 'A little arithmetic, before bed.']), p_keys: all(['Two of these belong together. The ceiling is coming down, so do not dawdle.', 'Find the pair. The last guest was so close.']),
  p_coffins: all(['Do choose a coffin. There is room for only one in each, and I have already lain down.', 'Bedtime. One bird to a coffin, please.']), p_mirror: all(['The mirror shows everything backward. Read it, before it reads you.', 'Last letter first, please. The mirrors are very particular.']), p_portrait: all(['One of these is not like the others. Which one is watching you?', 'They all look alike, until one of them blinks.']), p_bells: all(['The bells ring in a certain order. Do remember it.', 'Listen to the bells. They are ringing for you.']),
  f_half: all(['What a night. The storm is getting worse, and so is the company.', 'Halfway to dawn. I am honestly surprised.']),
  f_clue: all(['Look at your phone. Alone, please. That clue is yours.', 'I would write that down, before somebody writes your obituary.']),
  f_accuse: all(['Dawn is coming. Now tell me. Who was it, with what, and where?', 'The hour has come to point a wing at somebody.']),
  f_culprit: all(['And the murderer of Feathermoor Manor is...', 'Would the guilty portrait please step out of its frame?']),
  f_solved: all(['Solved! The front door is open. I shall miss some of you.', 'How clever. The constable will need a very large net.']),
  f_unsolved: all(['Nobody knew. Then the murderer will be joining us for breakfast.', 'No? Well. It was not the butler, in any case. Ask anyone.']),
  f_seance: all(['Join wings, close your eyes, and let your neighbor read your notes.', 'The spirits are here. So are the thieves. Do hold on to your notebooks.']),
  f_grim: all(['The storm has got in. From now on, every mistake costs two candles.', 'It is drafty now. I am afraid the candles will go out in pairs.']),
  f_prizes: all(['A few honors, before you go. His Lordship would have hated this.', 'And now the medals. They were his Lordship\'s, but he will not be needing them.']),
  f_drum: all(['Quiet, please. The house is about to confess.', 'Drum roll, if the drummer is still alive.', 'And now, the next piece of the puzzle.', 'Hush. The portraits want to hear this too.']),
  f_candles: all(['Let us see whose candles are still burning.', 'I shall now count the living. This will not take long.']),
  f_run: all(['The door is open, and the house does not like it. Run!', 'I would run, if I were you. I am so glad that I am not.']),
  f_out: all(['Out you go. The gravel is lovely at this hour.', 'So quick. Nobody ever stays for breakfast.']),
  f_bye: all(['Dawn, at last. Mind the step on your way out. The last guest did not.', 'Do come again. There is always room in the garden.']),
};
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`), asks = (q) => [BUTLER, tail(q)];
/** Every line, the ones that matter most first, and then every question he can ask. */
export const fowlLines = () => { const L = Object.values(FOWL), out = []; for (let i = 0; i < Math.max(...L.map((l) => l.length)); i++) for (const l of L) if (l[i]) out.push(l[i]); return [...out, ...READS.map(asks)]; };
/** What belongs to this moment. Nothing new during a film without a line of its own, so whatever he is saying goes on. */
export function fowlCue(s, once) {
  if (s.phase === 'countdown') return []; if (s.phase === 'done') return [once('f_bye')]; if (s.stage === 'hello') return [once('f_hello')];
  return (s.step1.cue ?? []).map((c) => (typeof c === 'string' ? once(FOWL[c] ? c : `f_${c}`) : asks(c[1]))).filter(Boolean);
}
