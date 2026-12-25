// Reads a text the way somebody would who has to say it out loud: which mood each sentence is in, and what the numbers and signs are called.
//   Tags at the start of a sentence set the mood until the next one: [plain] [excited] [angry] [sad] [whisper]. Sounds go where they are heard: [laugh] [chuckle] [sigh] [gasp] [groan] [cough] [sniff] [shush] [clear throat].
//   Without a tag the words decide. [plain] switches that off.
export const SOUNDS = ['laugh', 'chuckle', 'sigh', 'gasp', 'groan', 'cough', 'sniff', 'shush', 'clear throat'];
const TAG = { plain: 'plain', calm: 'plain', normal: 'plain', excited: 'excited', happy: 'excited', cheering: 'excited', angry: 'angry', shouting: 'angry', sad: 'sad', crying: 'sad', whisper: 'whisper', whispering: 'whisper', auto: null };
/** Tones the model only hints at: they are passed on as they are. */
const HINT = { sarcastic: '[sarcastic]', surprised: '[surprised]', scared: '[fear]', dramatic: '[dramatic]' };
export const TAGS = [...new Set(Object.values(TAG).filter(Boolean)), ...Object.keys(HINT), ...SOUNDS];
const SIGNS = {
  excited: [[/\b(yes|yay|woo+|hooray|wow|bravo|we won|you won|champions?|congratulations|incredible|amazing|unbelievable|fantastic|what a (race|finish|night|move)|correct|absolutely right|here we go)\b/gi, 2], [/!/g, 0.8], [/!{2,}/g, 1]],
  angry: [[/\b(how dare|get out|shut up|liar|cheat(er|ed|ing)?|furious|outrage(ous)?|enough|hate|your fault|robbed|ruined|disgrace|unacceptable|rammed|stole)\b/gi, 2.2], [/!/g, 0.5]],
  sad: [[/\b(sorry|goodbye|gone|lost everything|alone|cry|crying|tears|heartbroken|never came back|passed away|used to|i wish|it is over|it's over)\b/gi, 1.6], [/\bmiss(ed)? (him|her|you|them)\b/gi, 2], [/\.\.\.|…/g, 0.7]],
  whisper: [[/\b(shh+|psst|quiet(ly)?|keep it down|do not tell|don't tell|between you and me|our secret|nobody must know|they('re| are) listening)\b/gi, 2.4]],
};
/** The mood the words themselves are in. It takes more than one exclamation mark to raise the voice. */
export function moodOf(text) {
  let best = 'plain', most = 1.9; const loud = (text.match(/\b[A-Z]{3,}\b/g) ?? []).length; for (const [m, L] of Object.entries(SIGNS)) { let n = m === 'angry' || m === 'excited' ? loud * 0.6 : 0; for (const [r, w] of L) n += (text.match(r) ?? []).length * w; if (n > most) { most = n; best = m; } } return best;
}
const ONE = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TEN = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export function number(n) {
  if (n < 20) return ONE[n]; if (n < 100) return TEN[Math.floor(n / 10)] + (n % 10 ? `-${ONE[n % 10]}` : ''); if (n < 1000) return `${ONE[Math.floor(n / 100)]} hundred${n % 100 ? ` ${number(n % 100)}` : ''}`;
  for (const [u, w] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= u) return `${number(Math.floor(n / u))} ${w}${n % u ? ` ${number(n % u)}` : ''}`; return `${n}`;
}
const year = (n) => (n % 1000 < 10 ? number(n) : `${number(Math.floor(n / 100))} ${n % 100 === 0 ? 'hundred' : n % 100 < 10 ? `oh ${ONE[n % 100]}` : number(n % 100)}`);
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' }, nth = (n) => number(n).replace(/[a-z]+$/, (w) => ORD[w] ?? (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));
/** Figures and signs as words. */
export const spell = (t) => t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/\s*[—–]\s*/g, ', ').replace(/&/g, ' and ').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\$(\d+(?:\.\d\d)?)(?: (million|billion|thousand))?/g, (_, n, u) => { const [d, c] = n.split('.'); return `${number(+d)}${u ? ` ${u}` : ''} dollar${+d === 1 && !u ? '' : 's'}${+c ? ` and ${number(+c)} cents` : ''}`; })
  .replace(/\b(\d+)(st|nd|rd|th)\b/g, (_, n) => nth(+n)).replace(/\b((?:1[1-9]|20)\d0)s\b/g, (_, n) => year(+n).replace(/[a-z]+$/, (w) => (w.endsWith('y') ? `${w.slice(0, -1)}ies` : `${w}s`))).replace(/\b(\d+)\.(\d+)\b/g, (_, a, b) => `${number(+a)} point ${[...b].map((c) => ONE[c]).join(' ')}`).replace(/\b(1[1-9]|20)\d\d\b/g, (n) => year(+n)).replace(/(\d)%/g, '$1 percent').replace(/\d+/g, (n) => (n.length > 12 ? [...n].map((c) => ONE[c]).join(' ') : number(+n))).replace(/#(?=\w)/g, 'number ').replace(/\s+/g, ' ').trim();
/** A text as the pieces it is said in: [{ text, mood, rest }], rest = seconds of quiet after it. mood: for all of it, unless a tag says otherwise. */
export function pieces(raw, { mood = null } = {}) {
  let now = mood; const out = [], add = (t) => {
    for (const s of t.match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) ?? []) { const x = s.trim(); if (!/[a-z0-9]/i.test(x)) { if (out.length) out.at(-1).text += x.trim(); continue; } const m = now ?? moodOf(x), was = out.at(-1); if (was && was.mood === m && was.text.length < 34 && was.text.length + x.length < 190) was.text += ` ${x}`; else out.push({ text: x, mood: m }); }
  };
  const S = new Set(SOUNDS); let held = ''; for (const part of `${raw}`.split(/(\[[a-z ]+\]|\((?:whispering|shouting|excited|angry|sad|crying)\))/i)) { const k = /^[[(]([a-z ]+)[\])]$/i.exec(part)?.[1].toLowerCase(); if (k && k in TAG) { add(held); held = ''; now = TAG[k]; } else if (k && HINT[k]) held += HINT[k]; else if (k && S.has(k)) held += `[${k}]`; else held += part; } add(held);
  // A shout is a sentence, not a word in capitals; the model reads capitals letter by letter.
  return out.map((p, i) => ({ mood: p.mood, rest: i === out.length - 1 ? 0 : /[…]|\.\.\.$/.test(p.text) ? 0.5 : 0.22, text: finish(spell(p.text.replace(/\b[A-Z]{2,}(?:[ ,]+[A-Z]{2,})+\b|\b[A-Z]{4,}\b/g, (w) => w.toLowerCase()))) }));
}
const finish = (t) => { const s = t.replace(/^((?:\[[a-z ]+\]\s*)*)([a-z])/, (_, a, b) => a + b.toUpperCase()); return /[.!?…,\]"']$/.test(s) ? s : `${s}.`; };
