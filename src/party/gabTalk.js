// What is said out loud in the phone games. Mitzi Marabou runs all nine from her lounge, and reads the lines that have to be finished; Rex reads the questions of Flamin' Liars, which he knows from his own show. Without a recording a line is babbled. Players name their own birds, so nobody is ever called by name.
import { createVoice } from './voice.js';
import { QUIPS, THEMES, TROUBLE, TRUTHS, WHICH } from './gabBank.js';
import { FACTS, PECKS } from './gab.js';
import { clip } from '../story/spoken.js';
import { clueLine } from './quizTalk.js';
import { BUTLER, FOWL, HOST, fowlCue, moodOf } from './fowlTalk.js';

const M = 'x-mitzi', all = (L) => L.map((t) => [M, t]);
export const SAID = {
  hello: all(['Well hello, you gorgeous flock. I am Mitzi Marabou, and this is my lounge.', 'Phones out, darlings! For once it is not rude.', 'Welcome, welcome! Sit anywhere. Not on the piano.', 'Good evening! I have the microphone, you have the phones. What could go wrong?']),
  h_quip: all(['Tonight, beak to beak! Two of you finish the same line, and the rest of us decide who is funny.']), h_lies: all(['Tonight, we lie. Make up an answer so good that the truth looks silly.']), h_doodle: all(['Tonight, we draw. I have seen your handwriting, so I am excited.']), h_chain: all(['Tonight, a sentence takes a long walk. It will not come home the same.']), h_tees: all(['Tonight, fashion! You draw, you write, and somebody else has to wear it.']), h_flock: all(['Tonight, we find out how well you know each other. Better sit down.']), h_nest: all(['Tonight, you are inventors! The world has problems, and you will make them stranger.']), h_acro: all(['Tonight, letters! I give you a few, and you turn them into wisdom. Or something.']), h_peck: all(['Tonight, thumbs! Stretch them. Tiny jobs, and no time at all.']),
  round: all(['Here is how it goes.', 'Listen closely, I say it once.', 'Easy rules, hard feelings. Here we go.']), more: all(['Next round, and the points are growing.', 'More points, more trouble.', 'Now it counts for more. So do try.']), last: all(['Last chance, darlings. Make it count.', 'This is the last one. Everything can still change.', 'One more, and then we find out who buys the shrimp.']),
  work: all(['Off you go!', 'Phones, please.', 'Thumbs at the ready.', 'Think quickly, write quicker.', 'I will hum while you work.', 'No peeking at your neighbor.', 'Take your time. Not too much of it.', 'Ooh, I can hear you thinking.']), vote: all(['Vote, my lovelies!', 'Which one is it?', 'You decide.', 'Pick your favorite. No bribes. Small bribes.', 'Read them all, then follow your heart.']),
  win: all(['Oh, that is a winner!', 'We have a favorite!', 'I would frame that.', 'Take a bow, darling!', 'The flock has spoken.', 'That one got me.']), sweep: all(['Every single vote! Somebody call a doctor for the other one.', 'All of them! That is what I call a landslide.', 'Not one vote for the other side. Ouch.']), tie: all(['A tie! How diplomatic.', 'Dead even. I love you both.', 'Nobody wins, everybody sulks.']), none: all(['Oh. Well. That was quiet.', 'Nothing? I have seen livelier soup.', 'Moving on, quickly.']),
  truth: all(['One of these is true. The others are your fault.', 'Somewhere in here is the truth. Good luck.', 'Who is lying? Nearly everybody.', 'Find the real one.']), fooled: all(['Ha! Somebody made that up.', 'Lies! Beautiful lies.', 'You fell for it, darling.', 'That never happened, but it should have.']), house: all(['That one was mine. You are welcome.', 'Ha! We put that in ourselves.', 'Got you with one of our own.']), found: all(['And that is the truth!', 'Believe it or not, that is the real one.', 'Some of you were paying attention.', 'The honest answer, at last.']), nobody: all(['Nobody found it! I am so proud of your lying.', 'All of you, wrong. Magnificent.', 'The truth was right there, looking lonely.']),
  art: all(['Pencils up, or whatever your finger is.', 'Draw like nobody is watching. We are all watching.', 'Go on, make a masterpiece. Or a mess.', 'And what do we have here?', 'Hmm. Is that a hat?', 'I have seen worse. Not often.']), title: all(['One of these is what it was meant to be.', 'Which title is the real one?', 'Look hard. Harder.']),
  pageOne: all(['Start us off with a sentence. The odder the better.']), pageWrite: all(['What do you see? Write it down, and be honest.', 'Look at it. Now explain it to the next one.', 'Somebody drew this for you. Put it into words.']), pageDraw: all(['Now draw that. I know. I know.', 'Turn it into a picture.', 'You have the words. Now the art.']), story: all(['And that is how rumors start.', 'Beautiful. Not one word of it survived.', 'I followed that right up to the beginning.', 'Somebody call a librarian.']),
  slogan: all(['Now the words. Short and loud.']), shirt: all(['Time to sew! Pick a picture, pick a slogan, pick a color.']), show: all(['Music! Lights! The fashion show begins.']), duel: all(['Two shirts. One runway.', 'Next up on the runway!', 'Which one would you wear to a wedding?', 'Fashion is war, darlings.']), final: all(['The final! Hold on to your collars.']), champ: all(['The shirt of the evening! I will take three.']),
  drum: all(['Here is what you think of each other.', 'Let us see those guesses.', 'And now the truth, drum roll please.']), zero: all(['Nobody! Or somebody is fibbing.']), allin: all(['Every last one of you! You belong together.']), some: all(['Now look around, and wonder.', 'I will not say who. I know, but I will not say.', 'Interesting. Very interesting.', 'And one of you is blushing.']), flocked: all(['The flock agrees. Sorry, darling.', 'That was not even close.', 'I would have said the same.']),
  invent: all(['Draw it, name it, sell it. You have a few minutes to change the world.']), pitch: all(['The floor is yours. Sell it!', 'Stand up straight, and tell us why we need this.', 'Convince me. I have a very small purse.', 'Go on, dazzle us.']), invest: all(['Two eggs each, one golden, one silver. Spend them wisely.']), rich: all(['We have a hit! I want one for every room.']),
  go: all(['Go!', 'Now!', 'And go!']), quick: all(['Quick as a hummingbird!', 'Did you see that thumb?', 'Fastest beak in the lounge.', 'Blink, and you missed it.', 'That was hardly fair.']),
  table: all(['Let us look at the numbers.', 'And this is how we stand.', 'Somebody is getting nervous.', 'It is closer than it looks. Or not.']), prizes: all(['And now, the prizes. They are worth nothing, and mean everything.']), bye: all(['That is our show! Tip your flamingo, and get home safely.', 'What a night! Now help me with the chairs.', 'You were wonderful. Most of you. Good night!']),
  ...Object.fromEntries(Object.entries(PECKS).map(([k, [, how]]) => [`p_${k}`, all([`${how}.`])])),
};
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`), asked = (t) => [M, tail(t)], fact = (q) => clueLine(q.replace('____', 'blank'));
/** Everything Mitzi can say, for recording: [[voice, text]], each once. */
export const gabLines = () => [...new Map([...Object.values(SAID).flat(), ...[...QUIPS, ...TRUTHS].map((q) => asked(q.q)), ...[...THEMES, ...TROUBLE, ...WHICH].map(asked), ...FACTS.map((f) => fact(f.q))].map((l) => [l[1], l])).values()];
/** One of a kind, and none of them again before all the others had their turn. */
const picker = (rand = Math.random) => { const left = {}; return (k) => { const L = SAID[k] ?? FOWL[k]; if (!L) return null; const B = (left[k] ??= []); if (!B.length) B.push(...L.map((_, i) => i).sort(() => rand() - 0.5)); return L[B.pop()]; }; };
/** What belongs to this moment. '~' is a player's own answer, always babbled. */
export function cue(s, once) {
  if (s.id === 'fowl') return fowlCue(s, once);
  if (s.phase === 'countdown') return []; if (s.phase === 'done') return [once('bye')]; if (s.stage === 'cut') return []; const L = [];
  for (const c of s.step1.cue ?? []) { if (typeof c === 'string') { L.push(once(c)); if (c === 'hello') L.push(once(`h_${s.id}`)); } else if (c[0] === 'q') L.push(asked(c[1].replace(/^[A-Z](\. [A-Z])+\.  /, ''))); else if (c[0] === 'fact') L.push(fact(c[1])); else if (c[0] === '~') L.push(['~', c[1].toLowerCase()]); } return L.filter(Boolean);
}
export function gabTalk(audio, s) {
  let at = ''; const V = createVoice(audio), once = picker(), id = ([v, t]) => { const k = clip(v === '~' ? 'x-crowd' : v, t); if (v === HOST && !audio.has?.(k)) { const b = clip(BUTLER, t); if (audio.has?.(b)) return b; }   /* the butler reads a question until Velvet has recorded it */
    if (v === HOST) { const m = audio.has?.(k) ? k : audio.mumble?.(k, v, t) ?? k; return audio.mood?.(m, moodOf([v, t])) ?? m; } return v !== '~' && audio.has?.(k) ? k : audio.mumble?.(k, v === '~' ? 'x-side' : v, t) ?? k; };
  return {
    get busy() { return V.busy; },
    tick(live) {
      const now = s.phase === 'play' ? `${s.no}` : s.phase; if ((live || s.phase === 'done') && now !== at) { at = now; const more = cue(s, once).map(id).filter((k) => audio.has?.(k)); if (more.length) { if (V.busy && (s.id === 'fowl' || ['page', 'table', 'title'].includes(s.stage))) V.add(more); else V.say(more); } }
      V.tick(s.phase === 'done');
    },
    end() { V.end(); },
  };
}
