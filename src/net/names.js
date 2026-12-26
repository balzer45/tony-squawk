// Names of up to 48 letters, emoji counted as one. Loads nothing else, so any file may use it.
const signs = globalThis.Intl?.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
/** What a person counts as letters: an emoji is one, however many pieces it is made of (a family, a flag, a skin color). */
export const letters = (t) => (signs ? [...signs.segment(String(t))].map((q) => q.segment) : [...String(t)]);
/** Text from outside, cut after so many letters and never through the middle of an emoji. */
export const short = (v, n) => letters(String(v ?? '').slice(0, n * 40).replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '')).filter((q) => q.length <= 32).slice(0, n).join('');
