// What Pep says. Pep Featherstone has read every parts catalogue there is and cannot keep it to herself. Her voice was made on a Mac, like the guest hosts'. The numbers and prices next to her words are only written, so every line can be recorded.
import { UPGRADES } from '../core/data.js';
import { WATCH } from '../game/hints.js';
import { clip } from './spoken.js';

export const PEP = 'x-pep';
/** What she noticed: a question, as if she had been waiting to ask. */
const ASK = {
  driftWall: ['Running into walls while drifting?', 'Ooh! Did that wall jump out in the middle of your drift again?'], wide: ['Running wide in the corners?', 'Is the outside of the corner pulling you in? It does that!'],
  crash: ['Meeting the walls nose first?', 'Coming in too hot? I love the courage!'], stumble: ['Stumbling when you land?', 'Big jumps, wobbly landings?'], snow: ['Slow in the deep stuff?', 'Is the snow eating your speed?'], rough: ['Feeling every bump in the road?', 'Rattled by the rough bits?'],
  hill: ['Getting passed on the way uphill?', 'Do the hills feel steeper than they look?'], start: ['Losing places right after the start?', 'Does everybody jump away at the word go?'], straight: ['Getting passed on the straights?', 'Do they just glide by when the road goes straight?'],
  short: ['Letting go of your drifts before they pay out?', 'So many lovely drifts, and hardly a boost out of them?'], dry: ['Always out of nitro?', 'Is your tank empty again? I know that feeling!'],
  pads: ['You find every single boost pad!', 'You and boost pads. What a love story!'], draft: ['You are so good at hiding in a slipstream!', 'Tucked in behind them, every time. So clever!'], air: ['Look at you, always in the air!', 'You jump like you were born for it!'],
};
const PLUG = [(n) => `Try upgrading your ${n}!`, (n) => `You want better ${n}. Trust me!`], BUILD = [(n) => `Upgrade your ${n} and make it even better!`, (n) => `Imagine that with better ${n}!`];
/** Names that are only one thing are never "better ones". */
const ONE = new Set(['gears', 'heart', 'rotor', 'crest', 'neck', 'glider', 'gullet', 'gyro', 'belt', 'diet']), spokenName = (part) => UPGRADES.stats[part].name.replace('&', 'and');
const better = (part, f, g) => (ONE.has(part) ? g : f);
/** What to do about it with the bird you have. */
const SKILL = {
  driftWall: ['Drifting into walls? Start the drift a little earlier, and let go before the road straightens!', 'If a drift runs wide, steer deeper into the corner. It tightens right up!'], wide: ['Running wide? Lift off just before the corner, then push again on the way out!', 'Corners too quick? Hop into a drift! It turns much tighter than running does!'],
  crash: ['Meeting the walls nose first? Brake before the corner, not in it!', 'Look at the little map! It shows you the next corner before the wall does!'], stumble: ['Stumbling when you land? Point your beak down the road before you touch the ground!', 'Straighten up in the air, and you will land like a feather!'],
  snow: ['Slow in the deep stuff? Stay on the clear part of the road!', 'Save a little nitro for the snow. It pulls you right through!'], rough: ['Feeling every bump? Look for the smooth line. There nearly always is one!'], hill: ['Losing places uphill? Save your nitro for the climb!'], start: ['Slow off the line? Use your nitro early! Drifting fills the tank again!'],
  straight: ['Getting passed on the straights? Tuck in behind them, and slingshot past!', 'Come out of the corner with a drift boost. Then the straight is yours!'], short: ['Hold your drifts a tiny bit longer! Wait for the color to change, then let go!', 'The longer the drift, the bigger the boost. Hold it, hold it, now!'],
  dry: ['Always out of nitro? Drift more! Every good drift gives you some back!'], hoard: ['Your nitro tank is full! Use it! Use it!', 'You are saving all that nitro. What for? Go, go, go!', 'A full tank wins nothing! Spend it on the straights!'],
  nodrift: ['Have you tried drifting? Hop, steer, hold on, and let go for a boost!', 'Try a drift in the next big corner! You are going to love it!'],
};
const WORKED = ['It worked! Did you feel that? I knew it!', 'Look at you now! That upgrade was made for you!', 'So much better! I am so proud, I could honk!', 'See? One little upgrade, and you run like a dream!'];
/** All the ways to say a tip. */
export const waysOf = (t) => { if (t.worked) return WORKED; if (!t.part) return SKILL[t.k]; const L = WATCH[t.k].good ? BUILD : PLUG, name = spokenName(t.part); return ASK[t.k].map((q, i) => `${q} ${better(t.part, L[i], L[0])(name)}`); };
export const lineOf = (text) => clip(PEP, text);
export const pepLines = () => [...new Set([...WORKED, ...Object.values(SKILL).flat(), ...Object.entries(WATCH).flatMap(([k, W]) => W.parts.flatMap((part) => waysOf({ k, part })))])].map((t) => [PEP, t]);
/** The small print under her words: what she saw, and what it costs. */
export function smallPrint(t, money) { if (t.worked) return `${UPGRADES.stats[t.part].name} did that.`; const seen = t.races > 1 ? `Noticed in ${t.races} of your last ${t.of} races.` : ''; if (!t.part) return seen; const u = UPGRADES.stats[t.part]; return `${seen}${seen ? ' ' : ''}${u.name}: ${u.role.charAt(0).toLowerCase()}${u.role.slice(1)}. Level ${t.level + 1} costs ${money(t.cost)}.`; }
