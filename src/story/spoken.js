// Which recording belongs to a line. Every line is one small file in data/voice, named after who says it and what is said; data/voice/list.json has the names of all there are. A line without a recording is chirped as before.
//   Players name their own birds, so a recording never says a player's name: it says the line without it.
const FIX = [[/To \{p1\}/g, 'To you'], [/of: \{p1\}!/g, 'of: this flamingo!'], [/See you on the grid, \{me\}\./g, 'See you on the grid.'], [/pair of \{wearing\}|\{wearing\}/g, 'outfit']];
export function spoken(raw, { crew = 1 } = {}) {
  let t = raw; for (const [a, b] of FIX) t = t.replace(a, b); t = t.replace(/\{buddy\}/g, crew > 1 ? 'your friend' : 'Pickles');
  t = t.replace(/, \{(p1|p3|p4|me)\}(?=[,.!?:;])/g, '').replace(/\{(p1|p3|p4|me)\}[.!,] /g, '').replace(/\{(p1|p3|p4|me)\}/g, 'my friend'); t = t.replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase()); return t.trim();
}
/** Sales talk has sums in it that nobody could have recorded. */
export const deal = (t) => (/^Best of the lot/.test(t) ? 'Best of the lot, this one.' : /Deal\?$/.test(t) ? 'I\'ll take the lot off your wings. Deal?' : t);
/** Whose voice: the two names of one bird share one, and a second player is not Pickles. */
export const speaker = (who, crew = 1) => ({ radio: 'al', tony: 'al', buddy: crew > 1 ? 'p2' : 'pickles', wayward: 'x-wayward', crumple: 'x-crumple' })[who] ?? who;
export function clip(voice, text) { let a = 0x811c9dc5, b = 0x1b873593; for (const c of `${voice}|${text}`) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x5bd1e995); b ^= b >>> 13; } return (a >>> 0).toString(36).padStart(7, '0') + (b >>> 0).toString(36).padStart(7, '0'); }
export const clipOf = (who, raw, crew = 1) => clip(speaker(who, crew), spoken(raw, { crew }));
/** What you answer is written in quotes on the button. */
export const answer = (t) => (/^".*"$/.test(t) ? t.slice(1, -1) : null);
