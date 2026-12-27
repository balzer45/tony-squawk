// What the Flockfinder says. Marguerite Wayward reads it: she has never been lost, only early. Her voice was made on a Mac, like the guest hosts'.
import { clip } from '../story/spoken.js';
import { ALL_STREETS } from './city.js';

export const GUIDE = 'x-wayward';
export const TALK = {
  start: ['Route found. Off we go!', 'I know a way. I always know a way.', 'Destination set. Beak forward, please.', 'Oh, I love it there. Follow me!', 'Right then. Let us be fabulous, and on time.', 'Plotting. Plotting. Got it!'],
  back: ['It is behind you, darling. Turn around when you can.', 'Lovely speed. Wrong way. Turn around.', 'Make a U-turn. With feeling!'],
  again: ['Finding another way.', 'That was not the turn. No matter!', 'A scenic choice. New route.', 'I said one thing, you did another. We move on.', 'Recalculating. My favorite word.', 'Bold. Let me redraw that.', 'New route. I adore a challenge.', 'Were you listening? Never mind. New route.'],
  left: ['Left here!', 'Now, left!', 'This one. Left!'], right: ['Right here!', 'Now, right!', 'This one. Right!'],
  there: ['And we have arrived!', 'Here we are. You may applaud.', 'You have arrived. I was never worried.', 'Destination! Mind your feathers on the way out.', 'There. Not lost even once.', 'We made it, darling!'],
  footleft: ['It is on your left. The rest is on foot.', 'Off to the left now, on your own two feet.'], footright: ['It is on your right. The rest is on foot.', 'Off to the right now, on your own two feet.'],
  gone: ['Route cleared. Wander freely.', 'No more route. How brave.'],
  cops: ['I see flashing lights. I am saying nothing.', 'The police would like a word. I would keep moving.', 'Sirens. How exciting. Stay on the route!'],
  safe: ['Safe ground. They can look, but they cannot touch.', 'You are home. Let them stand out there and sulk.', 'Safe zone. Wings down, guns away.'],
};
const onto = (way, street) => `Turn ${way} on ${street}.`;
/** The words for something the guide reported, as a list to pick from. */
export const wordsFor = ([what, a, b]) => (what === 'turn' ? [b && ALL_STREETS.includes(b) ? onto(a, b) : TALK[a][0]] : what === 'now' ? TALK[a] : what === 'foot' ? TALK[`foot${a}`] : TALK[what]);
export const lineOf = (text) => clip(GUIDE, text);
export const gpsLines = () => [...Object.values(TALK).flat(), ...ALL_STREETS.flatMap((s) => [onto('left', s), onto('right', s)])].map((t) => [GUIDE, t]);
