// The questions of Murder Most Fowl: about eight hundred from the trivia banks, always the same ones, because the butler has recorded every one of them.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';
import { HARDER } from './quizHarder.js';
import { MORE } from './quizMore.js';
import { NEW } from './quizNew.js';
import { TOUGH } from './quizTough.js';
import { GONE } from './quizTwice.js';
import { about } from './quizAbout.js';
const DARK = /mansion|ghost|haunt|pirate|villain|witch|curse|dead|foolish|hatbox|headless|night|jack moves|nightmare|halloween|hook|ursula|maleficent|cruella|scar\b|evil|poison|secret|skelet|tower|terror|myth|shadow|cemet|bride|séance|spook|dark|monster|dragon/i;
/** Fits on a phone, has four short choices, and can be asked without the rest of its column. */
export const CAN = ([q, a, wrong]) => Array.isArray(wrong) && wrong.length > 2 && a.length < 36 && wrong.every((t) => t.length < 40) && q.length < 115 && !GONE.has(q) && !/\b(which of|these|this one|true|false|neither|all of)\b/i.test(q) && !/^(true|false|yes|no|both|neither|all )/i.test(a);
export const MOST = 800;
/** [{ q, a, wrong, cat, sub }], the darkest first. Of every other category only the clues in the middle: not the easiest, not the ones nobody knows. */
export function shelf() {
  const dark = [], rest = []; [[BANK, 0], [MORE, 0], [NEW, 0], [DEEP, 1], [TOUGH, 1], [HARDER, 1]].forEach(([bank, hard]) => bank.forEach((c) => c[2].forEach((row, k) => { if (!CAN(row)) return; const f = { q: row[0], a: row[1], wrong: row[2], cat: c[0], sub: about(row, c[0]) }; if (DARK.test(c[0]) || DARK.test(row[0])) dark.push(f); else if (hard ? k < 2 : k > 1) rest.push(f); })));
  const D = dark.slice(0, MOST), n = Math.max(0, MOST - D.length), step = rest.length / n; return [...D, ...Array.from({ length: Math.min(n, rest.length) }, (_, i) => rest[Math.floor(i * Math.max(1, step))])];
}
