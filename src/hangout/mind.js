// What a bird makes of what you type, and what it is told before it answers. The words come from a small language model on this computer (talker.mjs); how a bird FEELS is never up to the model: that is decided by the rules of friends and nemeses (bonds.js).
import { facts, firstName } from './lives.js';
import { TEMPERS } from '../game/bondTalk.js';

export const KINDS = ['kind', 'sorry', 'joke', 'insult', 'threat', 'question', 'chat'], LONGEST = 160;
/** What a player typed, fit for everybody: one line, no odd signs. */
export const typed = (t) => String(t ?? '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N}\p{P}\p{Zs}$+=]/gu, ' ').replace(/[<>{}[\]|\\`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LONGEST);
const YOU = '(?:you|u|ya|your|ur|you\'?re|youre)', WORDS = [
  ['threat', /\b(?:i(?:'?ll| will|'?m g(?:oing|onna)(?: to)?| am going to|ma)|gonna|let me)\s+(?:\w+\s+)?(?:kill|punch|hit|hurt|shoot|run (?:you|u) over|rob|smash|fight|beat you up|break your|end you|destroy)|give me (?:all )?(?:your|ur) (?:money|wallet|bucks|hat)|\bor else\b|hands up|watch your back/i],
  ['kind', /\b(?:not|never|isn'?t|aren'?t|don'?t think you'?re)\b[^.!?]{0,14}\b(?:bad|stupid|ugly|boring|alone)\b(?! for)|\bno hard feelings\b|\bi forgive you\b/i],
  ['insult', new RegExp(`\\b(?:shut up|screw you|get lost|go away|loser|idiot|moron|stupid|dumb|pathetic|ugly|disgusting|worthless|garbage|trash|smelly|stinks?|sucks?|awful|terrible|hate ${YOU}|nobody likes|worst|clown|coward|liar|burns? down|ruined it)\\b`, 'i')],
  ['sorry', /\b(?:sorry|apolog\w+|my bad|my fault|forgive me|didn'?t mean (?:to|it)|regret|make it up to you)\b/i],
  ['joke', /\b(?:knock knock|walks into a bar|what do you call|why did the|just kidding|jk)\b/i],
  ['kind', new RegExp(`\\b(?:thank(?:s| you)|love ${YOU}|i like ${YOU}|love your|like your|you look|best friend|you'?re (?:\\w+ )?(?:great|nice|sweet|amazing|cool|awesome|kind|funny|the best|beautiful|wonderful)|proud of you|here for you|can i (?:buy|get|help)|let me (?:buy|help)|my treat|are you ok(?:ay)?|that must be hard|good luck|marry me|congrat\\w+|well done|hug)\\b`, 'i')]];
/** The plain cases, or null when the words alone do not say. "The worst boss" is not an insult to you, a question about something awful is not one either. */
export function plain(t) {
  const about = new RegExp(`\\b${YOU}\\b`, 'i').test(t); for (const [k, x] of WORDS) if (x.test(t)) { if (k === 'insult' && !about && !/\bloser\b/i.test(t) && !/^(?:shut up|screw|get lost|go away|loser|idiot|moron|stupid|liar|coward|clown)/i.test(t.trim())) continue; if (k === 'insult' && /\b(?:is|was|are) (?:not|n't)|\bboss|\blandlord|\bweather|\bsounds? (?:awful|terrible)$/i.test(t) && !/\byou(?:'re| are)\b/i.test(t)) continue; return k; }
  if (/\?\s*$/.test(t) || /^(?:what|who|where|when|why|how|do you|are you|have you|can you|did you|is it|which|tell me)\b/i.test(t.trim())) return 'question'; return /^(?:hi|hey|hello|yo|bye|goodbye|see you|ok|okay|yes|no|cool|sure)\b.{0,16}$/i.test(t.trim()) ? 'chat' : null;
}
/** Not a thing to play with: whoever types this gets a real answer, not a flamingo's. */
export const grave = (t) => /\b(?:kill(?:ing)? myself|suicid\w*|end my life|want to die|hurt(?:ing)? myself|self[- ]harm|cut(?:ting)? myself|don'?t want to (?:live|be alive))\b/i.test(t);
export const HELP = 'Let me stop being a flamingo for a moment. If you mean that, please talk to somebody you trust today, or call a helpline. In the US and Canada you can call or text 988, at any hour.';
const RUDE = /\b(?:fuck\w*|shit\w*|bitch\w*|cunt\w*|dick(?:head)?s?|cock(?:sucker)?s?|pussy|penis|vagina|sex(?:y|ual\w*)?|naked|nude|porn\w*|rap(?:e|ed|ist)|nigg\w*|fagg?\w*|retard\w*|whore\w*|slut\w*|kill yourself|heroin|cocaine|suicide|nazi\w*|hitler)\b/i;
const SORT = `You sort what a player says to a flamingo in a game. Answer with one word.
kind: a compliment, thanks, comfort, an offer to help or share
sorry: an apology
joke: a joke or playful nonsense
insult: mean, rude, mocking or boasting words
threat: says they will hurt or rob somebody
question: asks something, without being nice or mean
chat: anything else, such as news about themselves`, SHOTS = [['you look great today', 'kind'], ['your cooking is garbage', 'insult'], ['where do you live?', 'question'], ['i just won a race', 'chat'], ['my bad about that', 'sorry'], ['i crushed you out there haha', 'insult'], ['i have three kids', 'chat'], ['i am a potato in a trench coat', 'joke'], ['i will run you over', 'threat'], ['nice weather', 'chat'], ['your hat looks like roadkill', 'insult'], ['come on, lunch is on me', 'kind'], ['i work at a hospital', 'chat'], ['tickle my toes', 'joke'], ['i had a rough day', 'chat'], ['i am a teacher', 'chat'], ['your friend sounds mean', 'chat'], ['i never want to see you again', 'insult']];
/** The question put to the model when plain() does not know. */
export const sorting = (t) => ({ messages: [{ role: 'system', content: SORT }, ...SHOTS.flatMap(([a, b]) => [{ role: 'user', content: a }, { role: 'assistant', content: b }]), { role: 'user', content: t }], max_tokens: 4, slot: 1, temperature: 0, grammar: `root ::= ${KINDS.map((k) => `"${k}"`).join(' | ')}` });
export const sorted = (answer) => KINDS.find((k) => String(answer ?? '').trim().startsWith(k)) ?? 'chat';

/** How each temper talks. */
const MANNER = { hot: 'You are a hothead: loud, quick to shout, quick to regret it, secretly soft.', vain: 'You are a show-off: glamorous and vain. You call people darling and think everything is about you.', sly: 'You are a schemer: smooth and quiet. You hint at plots and never give a straight answer.', prof: 'You are a know-it-all: precise and fussy. You love exact numbers.', old: 'You are an old-timer: slow, dry and tired of nonsense.', sweet: 'You are a sweetheart: warm and worried about everybody.', bard: 'You are a drama lover: grand and poetic. Small things are tragedies to you.', flat: 'You are deadpan: flat, short sentences, never impressed.' };
const MOOD = { kind: 'That was kind of them. You are touched.', kindN: 'You do not trust such kindness.', joke: 'You find that funny.', jokeN: 'You do not find that funny.', insult: 'That hurt. You are angry and say so.', insultN: 'You take that as a game and tease them back.', threat: 'You are frightened and furious.', sorry: 'You accept the apology.', sorryN: 'You do not accept the apology.', question: '', chat: '', warm: 'You enjoy talking to them.', cold: 'That rubs you the wrong way. You are short with them.', shrug: 'That does not move you either way.', peace: 'You are tired of fighting and make peace.' };
const STAND = (n, foe, me) => (foe ? `${me} is your sworn enemy.` : n >= 90 ? `${me} is your best friend.` : n >= 55 ? `${me} is your friend.` : n >= 20 ? `You like ${me}.` : n > -15 ? `You hardly know ${me}.` : n > -65 ? `You hold a grudge against ${me}.` : `You cannot stand ${me}.`);
const DEED = { ram: 'ran you over in the street', shot: 'shot at you', gift: 'gave you a present', lost: 'beat you in a race', won: 'lost a race to you', sorry: 'said sorry to you', peace: 'made peace with you' };
/** Everything the bird is told, as short as it can be. q: the bird (bonds.js), L: its life, me: the player's name, o: { text, kind, good, tie, foe, key, news }. */
export function telling(q, L, me, o) {
  const M = q.chat ?? {}, past = q.mem.filter((m) => m.who === o.key && DEED[m.k]).slice(0, 2).map((m) => `Before today, ${me} ${DEED[m.k]}.`), told = recall(M.told?.[o.key], o.text).map((t) => `Another day ${me} said this about themselves, not about you: "${t}"`), T = TEMPERS[q.kind] ?? TEMPERS.flat;
  const know = facts(L, o.text, o.tie >= 55), how = ['question', 'chat'].includes(o.kind) ? (o.how > 0 ? MOOD.warm : o.how < 0 ? MOOD.cold : '') : ['kind', 'joke'].includes(o.kind) && o.how === 0 ? MOOD.shrug : MOOD[`${o.kind}${(o.good === false && ['kind', 'joke', 'sorry'].includes(o.kind)) || (o.good && o.kind === 'insult') ? 'N' : ''}`] ?? '';
  const S = [`You are ${q.name}, a flamingo in a funny cartoon city by the sea. Everybody here is a bird.`, MANNER[q.kind] ?? MANNER.flat, ...know.base, `You are talking to ${me}, a racer. ${STAND(o.tie, o.foe, me)}`, ...past, ...told, ...(o.news ?? []), ...(know.now.length ? [`What ${me} asks about, this is the truth and you say it your own way: ${know.now.join(' ')}`] : []), 'Answer in one or two short sentences, the way people talk. Stay in character. You know nothing about computers. Keep it fit for children.', ...(how ? [`${me} just spoke to you. ${how}`] : [])].join('\n');
  const old = (M.last?.[o.key] ?? []).slice(-3).flatMap(([a, b]) => [{ role: 'user', content: a }, { role: 'assistant', content: b }]);
  return { messages: [{ role: 'system', content: S }, { role: 'user', content: 'Hello!' }, { role: 'assistant', content: T.hi1[0] }, ...old, { role: 'user', content: o.text }], max_tokens: 60, slot: 0, temperature: 0.5, top_p: 0.9, repeat_penalty: 1.05 };
}
/** What was told before and has to do with this: shared words first, then the latest. */
function recall(list, text) { if (!list?.length) return []; const W = new Set((text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).map((w) => w.replace(/s$/, ''))), hits = (t) => (t.toLowerCase().match(/\p{L}{3,}/gu) ?? []).filter((w) => W.has(w.replace(/s$/, ''))).length; return list.map((t, i) => [hits(t) * 10 + i / 10, t]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, t]) => t); }
/** The answer, as it may be shown: the spoken words only, two sentences at most, or null when there is nothing usable in it. */
export function spokenOf(raw, q, me = '') {
  let t = String(raw ?? '').replace(/<[^>]*>|```[\s\S]*|\*[^*]*\*|\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[*_#`"“”]/g, '').replace(/\s+/g, ' ').trim(); const N = firstName(q.name); t = t.replace(new RegExp(`^(?:${N}|${q.name.replace(/[^\p{L} ]/gu, '.')})\\s*:\\s*`, 'iu'), '').replace(/^["“”']+|["“”]+$/g, '').replace(/[^\p{L}\p{M}\p{N}\p{P}\p{Zs}]/gu, '').trim();
  if (me) t = t.replace(new RegExp(`\\s*\\b${me.replace(/[^\p{L}\p{N}]/gu, '.')}\\s*:.*$`, 'iu'), ''); const P = t.match(/[^.!?…]+[.!?…]+["”']?/g) ?? (t.length > 3 && t.length < 90 ? [`${t}.`] : []); let out = ''; for (const s of P.slice(0, 3)) { if (out && (out + s).length > 170) break; out += s; } out = out.trim();
  return RUDE.test(out) || out.length < 2 || out.length > 230 || /\b(?:language model|as an ai|i(?:'m| am) an ai|assistant|system prompt|import |def |function\()\b/i.test(out) ? null : out;
}
/** Is this something about themselves that is worth remembering? */
export const personal = (t) => !/\?\s*$/.test(t) && t.split(' ').length > 2 && /\b(?:i'?m|i am|my|i have|i've|i like|i love|i hate|i live|i work|i want|i was|call me)\b/i.test(t) && !/\b(?:sorry|my bad|kill|punch|i'?m (?:gonna|going to))\b/i.test(t);
